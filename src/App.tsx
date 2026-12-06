import { useState } from "react";
import { SAMPLE_REQUESTS } from "./data/sampleRequests";

type Status = "Confirmed" | "Unclear" | "Missing";
type Priority = "High" | "Medium" | "Low";

interface ReviewItem {
  label: string;
  detail: string;
  quote?: string;
  status: Status;
}

interface QuestionItem {
  priority: Priority;
  question: string;
  reason: string;
}

interface HighlightSpan {
  start: number;
  end: number;
  type: "Confirmed" | "Unclear";
}

const VAGUE_LEXICON: { word: string; reason: string; priority: Priority; ask: string }[] = [
  { word: "quickly", reason: "No target date or timeframe", priority: "High", ask: "What is your exact target launch date?" },
  { word: "asap", reason: "No target date or timeframe", priority: "High", ask: "What specific deadline are you aiming for?" },
  { word: "modern", reason: "Visual style is subjective", priority: "Medium", ask: "Could you share 2–3 reference sites you consider 'modern'?" },
  { word: "simple", reason: "Scope and layout complexity are subjective", priority: "Medium", ask: "What makes the project 'simple' to you (fewer pages, minimal features)?" },
  { word: "nice", reason: "Visual style is subjective", priority: "Medium", ask: "What visual style or examples match what you mean by 'nice'?" },
  { word: "clean", reason: "Visual style is subjective", priority: "Medium", ask: "Do you have examples of 'clean' designs you like?" },
  { word: "minimal", reason: "Visual style is subjective", priority: "Medium", ask: "Could you share a couple of 'minimal' reference links?" },
  { word: "classy", reason: "Visual tone is subjective", priority: "Medium", ask: "What colours, fonts, or reference sites feel 'classy' to you?" },
  { word: "user-friendly", reason: "No measurable UX criteria", priority: "Low", ask: "Are there specific user flows that must be especially easy?" },
  { word: "smoothly", reason: "No measurable performance metric", priority: "Low", ask: "Which devices or browsers do we need to test for?" },
  { word: "professional", reason: "Tone/style is subjective", priority: "Low", ask: "Do you have brand guidelines or examples of a 'professional' tone?" },
];

const CONFIRMED_RULES: { label: string; regex: RegExp; missingPriority: Priority; missingAsk: string }[] = [
  {
    label: "Deliverable",
    regex: /\b(website|site|online store|mobile app|app|logo|blog posts?)\b/i,
    missingPriority: "High",
    missingAsk: "What exact deliverable do you want built (e.g., website, app, logo)?",
  },
  {
    label: "Number of pages / scope",
    regex: /\b(\d+\s*-?\s*pages?|home page|about us|menu|booking page|\d+\s*seo blog posts?)\b/i,
    missingPriority: "Medium",
    missingAsk: "How many pages or screens do you need, and what are they?",
  },
  {
    label: "Timeline / Deadline",
    regex: /\b((?:by|before|on|is)\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}|\d+\s+(?:days?|weeks?|months?))\b/i,
    missingPriority: "High",
    missingAsk: "What is the exact delivery deadline?",
  },
  {
    label: "Required features",
    regex: /\b(contact form|instagram gallery|razorpay checkout|whatsapp chat|table booking|email confirmation|login|payment)\b/i,
    missingPriority: "High",
    missingAsk: "Which specific features must be included in version 1?",
  },
  {
    label: "Content responsibility",
    regex: /\b(provide the keywords|send you the menu|share our brand name|provide.*(?:content|text|images|photos))\b/i,
    missingPriority: "Medium",
    missingAsk: "Who will provide the text, images, and other content?",
  },
];

function renderHighlightedText(text: string, spans: HighlightSpan[], dark: boolean) {
  if (spans.length === 0) return <span>{text}</span>;

  const sorted = [...spans].sort((a, b) => a.start - b.start);
  const merged: HighlightSpan[] = [];
  for (const span of sorted) {
    const prev = merged[merged.length - 1];
    if (!prev || span.start >= prev.end) {
      merged.push(span);
    }
  }

  const parts: React.ReactNode[] = [];
  let cursor = 0;

  merged.forEach((span, i) => {
    if (span.start > cursor) {
      parts.push(<span key={`t-${i}`}>{text.slice(cursor, span.start)}</span>);
    }
    const cls =
      span.type === "Confirmed"
        ? dark
          ? "bg-emerald-500/20 text-emerald-300 border-b-2 border-emerald-400 px-1.5 py-0.5 rounded font-medium"
          : "bg-emerald-100 text-emerald-900 border-b-2 border-emerald-500 px-1.5 py-0.5 rounded font-medium"
        : dark
        ? "bg-amber-500/20 text-amber-300 border-b-2 border-amber-400 px-1.5 py-0.5 rounded font-medium"
        : "bg-amber-100 text-amber-900 border-b-2 border-amber-500 px-1.5 py-0.5 rounded font-medium";

    parts.push(
      <mark key={`m-${i}`} className={cls} title={span.type}>
        {text.slice(span.start, span.end)}
      </mark>
    );
    cursor = span.end;
  });

  if (cursor < text.length) {
    parts.push(<span key="tail">{text.slice(cursor)}</span>);
  }
  return parts;
}

export default function App() {
  const [dark, setDark] = useState(false);
  const [request, setRequest] = useState("");
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [analysed, setAnalysed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [confirmed, setConfirmed] = useState<ReviewItem[]>([]);
  const [unclear, setUnclear] = useState<ReviewItem[]>([]);
  const [missing, setMissing] = useState<ReviewItem[]>([]);
  const [spans, setSpans] = useState<HighlightSpan[]>([]);

  const [brief, setBrief] = useState("");
  const [checklist, setChecklist] = useState<string[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const checklistText =
    checklist.length > 0
      ? checklist.map((item) => `- [ ] ${item}`).join("\n")
      : "- [ ] To be confirmed (no explicit deliverables stated)";

  const questionsText = questions
    .map((q, i) => `${i + 1}. [${q.priority}] ${q.question}\n   (${q.reason})`)
    .join("\n\n");

  function copyText(key: string, text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    });
  }

  function downloadMarkdown() {
    const content = `${brief}\n\n## Deliverables Checklist\n${checklistText}\n\n## Client Questions\n${questionsText}`;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "BriefReady-Project-Brief.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadText() {
    const plainBrief = brief.replace(/\*\*/g, "").replace(/^#+\s?/gm, "");
    const content = `${plainBrief}\n\nDELIVERABLES CHECKLIST\n${checklistText}\n\nCLIENT QUESTIONS\n${questionsText}`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "BriefReady-Project-Brief.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPDF() {
    const win = window.open("", "_blank");
    if (!win) return;
    const html = `
      <html>
        <head>
          <title>BriefReady - Project Brief</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 36px; color: #0f172a; line-height: 1.6; max-width: 780px; margin: auto; }
            h1 { border-bottom: 2px solid #4f46e5; padding-bottom: 8px; }
            h2 { margin-top: 24px; color: #1e293b; }
            pre { white-space: pre-wrap; font-family: inherit; background: #f8fafc; padding: 14px; border-radius: 8px; border: 1px solid #e2e8f0; }
          </style>
        </head>
        <body>
          <h1>BriefReady — Project Brief</h1>
          <h2>Draft Brief</h2>
          <pre>${brief.replace(/</g, "&lt;")}</pre>
          <h2>Deliverables Checklist</h2>
          <pre>${checklistText.replace(/</g, "&lt;")}</pre>
          <h2>Prioritised Client Questions</h2>
          <pre>${questionsText.replace(/</g, "&lt;")}</pre>
        </body>
      </html>
    `;
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  }

  function analyseRequest(inputText = request) {
    const trimmed = inputText.trim();
    setNotice(null);

    if (!trimmed) {
      setAnalysed(false);
      setNotice("Please paste a client request or pick a sample below before analysing.");
      return;
    }
    if (trimmed.length < 15) {
      setNotice("This request is very short—most details are marked 'To be confirmed' so nothing is assumed.");
    } else if (trimmed.length > 2000) {
      setAnalysed(false);
      setNotice("Request is over 2,000 characters. Please shorten it to a single project message.");
      return;
    }

    const foundConfirmed: ReviewItem[] = [];
    const foundUnclear: ReviewItem[] = [];
    const foundMissing: ReviewItem[] = [];
    const foundSpans: HighlightSpan[] = [];
    const foundQuestions: QuestionItem[] = [];

    for (const rule of CONFIRMED_RULES) {
      const match = rule.regex.exec(trimmed);
      if (match && match.index !== undefined) {
        const quote = match[0];
        foundConfirmed.push({ label: rule.label, detail: quote, quote, status: "Confirmed" });
        foundSpans.push({ start: match.index, end: match.index + quote.length, type: "Confirmed" });
      } else {
        foundMissing.push({ label: rule.label, detail: "To be confirmed", status: "Missing" });
        foundQuestions.push({
          priority: rule.missingPriority,
          question: rule.missingAsk,
          reason: `Missing decision: ${rule.label} was not stated.`,
        });
      }
    }

    for (const entry of VAGUE_LEXICON) {
      const regex = new RegExp(`\\b${entry.word}\\b`, "i");
      const match = regex.exec(trimmed);
      if (match && match.index !== undefined) {
        const quote = match[0];
        foundUnclear.push({ label: `Vague wording: "${quote}"`, detail: entry.reason, quote, status: "Unclear" });
        foundSpans.push({ start: match.index, end: match.index + quote.length, type: "Unclear" });
        foundQuestions.push({
          priority: entry.priority,
          question: entry.ask,
          reason: `Client wrote "${quote}" — ${entry.reason.toLowerCase()}.`,
        });
      }
    }

    const rank: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };
    foundQuestions.sort((a, b) => rank[a.priority] - rank[b.priority]);

    const briefLines = CONFIRMED_RULES.map((rule) => {
      const match = foundConfirmed.find((c) => c.label === rule.label);
      return match
        ? `- **${rule.label}:** ${match.detail} *(Client wrote: "${match.quote}")*`
        : `- **${rule.label}:** To be confirmed`;
    });

    setConfirmed(foundConfirmed);
    setUnclear(foundUnclear);
    setMissing(foundMissing);
    setSpans(foundSpans);
    setQuestions(foundQuestions);
    setChecklist(foundConfirmed.map((c) => `${c.label}: ${c.detail}`));
    setBrief(
      `# Project Brief (Draft)\n\n${briefLines.join("\n")}\n\n> *Note: Items marked "To be confirmed" require client confirmation before work starts.*`
    );
    setAnalysed(true);
  }

  const totalSignals = confirmed.length + unclear.length + missing.length || 1;
  const confirmedPct = Math.round((confirmed.length / totalSignals) * 100);
  const unclearPct = Math.round((unclear.length / totalSignals) * 100);
  const missingPct = Math.max(0, 100 - confirmedPct - unclearPct);

  // Theme tokens
  const pageBg = dark
    ? "bg-slate-950 text-slate-100"
    : "bg-gradient-to-br from-slate-50 via-indigo-50/40 to-emerald-50/30 text-slate-900";
  const cardBg = dark
    ? "bg-slate-900/90 border-slate-800 shadow-lg shadow-black/20"
    : "bg-white/95 border-slate-200/80 shadow-md shadow-slate-200/50";
  const subText = dark ? "text-slate-400" : "text-slate-600";
  const inputBg = dark
    ? "bg-slate-950 border-slate-700 text-slate-100 placeholder-slate-500 focus:ring-indigo-500"
    : "bg-slate-50/70 border-slate-300 text-slate-900 placeholder-slate-400 focus:ring-indigo-600";

  return (
    <div className={`min-h-screen transition-colors duration-300 ${pageBg} p-4 md:p-8`}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Navbar / Hero */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 to-emerald-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-600 to-emerald-600 bg-clip-text text-transparent">
                  BriefReady
                </h1>
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
                  Zero-Hallucination
                </span>
              </div>
              <p className={`text-sm ${subText}`}>
                Turn vague client requests into honest, evidence-backed project briefs.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            {analysed && (
              <>
                <button
                  onClick={exportPDF}
                  className="text-xs font-semibold px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white shadow-sm transition cursor-pointer"
                >
                  Save PDF
                </button>
                <button
                  onClick={downloadText}
                  className="text-xs font-semibold px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition cursor-pointer"
                >
                  Export .txt
                </button>
                <button
                  onClick={downloadMarkdown}
                  className="text-xs font-semibold px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition cursor-pointer"
                >
                  Export .md
                </button>
              </>
            )}
            <button
              onClick={() => setDark(!dark)}
              className={`flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl border transition cursor-pointer ${
                dark
                  ? "bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {dark ? "☀️ Light" : "🌙 Dark"}
            </button>
          </div>
        </header>

        {/* Sample Requests Strip */}
        <section className={`rounded-2xl border p-4 ${cardBg} space-y-2.5`}>
          <div className="flex items-center justify-between">
            <p className={`text-xs font-bold uppercase tracking-wider ${subText}`}>
              Try a Real-World Sample Request
            </p>
            <span className={`text-xs ${subText}`}>{SAMPLE_REQUESTS.length} presets</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_REQUESTS.map((sample) => {
              const isActive = activeSampleId === sample.id;
              return (
                <button
                  key={sample.id}
                  onClick={() => {
                    setActiveSampleId(sample.id);
                    setRequest(sample.text);
                    analyseRequest(sample.text);
                  }}
                  className={`text-xs font-medium px-3 py-1.5 rounded-full border transition cursor-pointer ${
                    isActive
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/30"
                      : dark
                      ? "bg-slate-800/80 border-slate-700 text-slate-300 hover:border-indigo-400 hover:text-white"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/60"
                  }`}
                >
                  {sample.title}
                </button>
              );
            })}
          </div>
        </section>

        {/* Input Card */}
        <section className={`rounded-2xl border p-5 ${cardBg} space-y-4`}>
          <div className="flex items-center justify-between">
            <label htmlFor="client-request" className="text-sm font-bold">
              Client Request Message
            </label>
            <span className={`text-xs ${subText}`}>{request.length} / 2000 chars</span>
          </div>

          <textarea
            id="client-request"
            rows={4}
            value={request}
            onChange={(e) => {
              setRequest(e.target.value);
              setActiveSampleId(null);
              setAnalysed(false);
            }}
            placeholder='Paste a client email or WhatsApp message, e.g. "Build a modern website quickly."'
            className={`w-full rounded-xl border p-3.5 text-sm leading-relaxed focus:outline-none focus:ring-2 transition ${inputBg}`}
          />

          {notice && (
            <div className="text-sm bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 px-4 py-2.5 rounded-xl font-medium">
              ⚠️ {notice}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              onClick={() => analyseRequest()}
              className="bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-sm font-semibold px-6 py-2.5 rounded-xl shadow-md shadow-indigo-500/25 transition cursor-pointer"
            >
              Analyse Request →
            </button>
            <button
              onClick={() => {
                setRequest("");
                setActiveSampleId(null);
                setAnalysed(false);
                setNotice(null);
              }}
              className={`text-sm font-medium px-4 py-2.5 rounded-xl transition cursor-pointer ${
                dark ? "text-slate-400 hover:bg-slate-800" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Clear
            </button>
          </div>
        </section>

        {/* Results Section */}
        {analysed && (
          <div className="space-y-6">
            {/* Clarity Meter KPI Bar */}
            <section className={`rounded-2xl border p-5 ${cardBg} space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold uppercase tracking-wider">Request Clarity Breakdown</h2>
                <div className="flex flex-wrap gap-3 text-xs font-semibold">
                  <span className="text-emerald-600">● {confirmed.length} Confirmed</span>
                  <span className="text-amber-600">● {unclear.length} Unclear</span>
                  <span className="text-rose-600">● {missing.length} Missing</span>
                </div>
              </div>
              <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
                <div style={{ width: `${confirmedPct}%` }} className="bg-emerald-500 transition-all duration-500" />
                <div style={{ width: `${unclearPct}%` }} className="bg-amber-400 transition-all duration-500" />
                <div style={{ width: `${missingPct}%` }} className="bg-rose-500 transition-all duration-500" />
              </div>
            </section>

            {/* Split-View: Evidence Left, Status Cards Right */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left: Highlighted Original Request */}
              <div className={`rounded-2xl border p-5 ${cardBg} flex flex-col space-y-4`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">Original Request (Evidence View)</h2>
                  <div className="flex gap-1.5 text-xs font-semibold">
                    <span className="bg-emerald-500/15 text-emerald-600 px-2.5 py-0.5 rounded-full">Confirmed</span>
                    <span className="bg-amber-500/15 text-amber-600 px-2.5 py-0.5 rounded-full">Unclear</span>
                  </div>
                </div>
                <div
                  className={`flex-1 p-4 rounded-xl border text-sm leading-7 whitespace-pre-wrap ${
                    dark ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-200"
                  }`}
                >
                  {renderHighlightedText(request.trim(), spans, dark)}
                </div>
              </div>

              {/* Right: Status Cards */}
              <div className="space-y-4">
                {/* Confirmed Card */}
                <div className={`rounded-2xl border border-l-4 border-l-emerald-500 p-4 ${cardBg}`}>
                  <div className="flex items-center justify-between mb-2.5">
                    <h3 className="text-sm font-bold text-emerald-600">Confirmed Facts</h3>
                    <span className="text-xs font-semibold bg-emerald-500/15 text-emerald-600 px-2.5 py-0.5 rounded-full">
                      Confirmed ({confirmed.length})
                    </span>
                  </div>
                  {confirmed.length > 0 ? (
                    <ul className="space-y-1.5 text-sm">
                      {confirmed.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-emerald-500 font-bold">✓</span>
                          <span>
                            <strong>{item.label}:</strong> "{item.quote}"
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={`text-sm ${subText}`}>No confirmed details found.</p>
                  )}
                </div>

                {/* Unclear Card */}
                <div className={`rounded-2xl border border-l-4 border-l-amber-400 p-4 ${cardBg}`}>
                  <div className="flex items-center justify-between mb-2.5">
                    <h3 className="text-sm font-bold text-amber-600">Unclear Wording</h3>
                    <span className="text-xs font-semibold bg-amber-500/15 text-amber-600 px-2.5 py-0.5 rounded-full">
                      Unclear ({unclear.length})
                    </span>
                  </div>
                  {unclear.length > 0 ? (
                    <ul className="space-y-1.5 text-sm">
                      {unclear.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-amber-500 font-bold">⚠</span>
                          <span>
                            <strong>"{item.quote}"</strong> — {item.detail}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={`text-sm ${subText}`}>No vague wording detected.</p>
                  )}
                </div>

                {/* Missing Card */}
                <div className={`rounded-2xl border border-l-4 border-l-rose-500 p-4 ${cardBg}`}>
                  <div className="flex items-center justify-between mb-2.5">
                    <h3 className="text-sm font-bold text-rose-600">Missing Decisions</h3>
                    <span className="text-xs font-semibold bg-rose-500/15 text-rose-600 px-2.5 py-0.5 rounded-full">
                      Missing ({missing.length})
                    </span>
                  </div>
                  {missing.length > 0 ? (
                    <ul className="space-y-1.5 text-sm">
                      {missing.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-rose-500 font-bold">!</span>
                          <span>
                            <strong>{item.label}:</strong>{" "}
                            <span className="text-rose-500 font-semibold">To be confirmed</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={`text-sm ${subText}`}>No missing decisions detected.</p>
                  )}
                </div>
              </div>
            </section>

            {/* Bottom Outputs: Editable Brief & Checklist + Prioritised Questions */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Editable Brief + Checklist */}
              <div className={`rounded-2xl border p-5 ${cardBg} space-y-4`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">Editable Draft Brief</h2>
                  <button
                    onClick={() => copyText("brief", brief)}
                    className="text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    {copiedKey === "brief" ? "✓ Copied!" : "Copy Brief"}
                  </button>
                </div>

                <textarea
                  rows={8}
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  className={`w-full rounded-xl border p-3.5 text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 ${inputBg}`}
                />

                <div className={`pt-4 border-t ${dark ? "border-slate-800" : "border-slate-200"} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">Deliverables Checklist</h3>
                    <button
                      onClick={() => copyText("checklist", checklistText)}
                      className={`text-xs font-semibold px-3 py-1 rounded-lg border transition cursor-pointer ${
                        dark
                          ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                          : "border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {copiedKey === "checklist" ? "✓ Copied!" : "Copy Checklist"}
                    </button>
                  </div>
                  {checklist.length > 0 ? (
                    <div className="space-y-2">
                      {checklist.map((item, idx) => (
                        <label key={idx} className="flex items-center gap-2.5 text-sm cursor-pointer">
                          <input type="checkbox" className="w-4 h-4 accent-indigo-600 rounded" />
                          <span>{item}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className={`text-sm ${subText}`}>To be confirmed (no explicit deliverables stated).</p>
                  )}
                </div>
              </div>

              {/* Prioritised Client Questions */}
              <div className={`rounded-2xl border p-5 ${cardBg} space-y-4`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">Prioritised Client Questions</h2>
                  <button
                    onClick={() => copyText("questions", questionsText)}
                    className="text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    {copiedKey === "questions" ? "✓ Copied!" : "Copy Questions"}
                  </button>
                </div>

                {questions.length > 0 ? (
                  <ul className="space-y-3">
                    {questions.map((q, i) => {
                      const badgeCls =
                        q.priority === "High"
                          ? "bg-rose-500/15 text-rose-600 border border-rose-500/20"
                          : q.priority === "Medium"
                          ? "bg-amber-500/15 text-amber-600 border border-amber-500/20"
                          : "bg-slate-500/15 text-slate-500 border border-slate-500/20";
                      return (
                        <li
                          key={i}
                          className={`p-3.5 rounded-xl border space-y-1.5 ${
                            dark ? "bg-slate-950/70 border-slate-800" : "bg-slate-50/80 border-slate-200"
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 mt-0.5 ${badgeCls}`}>
                              {q.priority}
                            </span>
                            <span className="text-sm font-semibold leading-snug">{q.question}</span>
                          </div>
                          <p className={`text-xs pl-1 ${subText}`}>{q.reason}</p>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className={`text-sm ${subText}`}>No questions needed—the request is clear.</p>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}