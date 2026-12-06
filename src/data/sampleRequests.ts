export interface SampleRequest {
  id: string;
  title: string;
  category: "ultra-vague" | "partially-clear" | "detail-free" | "edge-case";
  projectType: "website" | "mobile-app" | "design" | "content" | "general";
  text: string;
  expected: {
    confirmed: string[];
    unclear: string[];
    missing: string[];
  };
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  // 1. ULTRA-VAGUE (The brief's exact example)
  {
    id: "vague-1",
    title: "The Classic Vague Website",
    category: "ultra-vague",
    projectType: "website",
    text: "Build a modern website quickly.",
    expected: {
      confirmed: ["Deliverable: a website ('Build a ... website')"],
      unclear: [
        "Visual style ('modern' is subjective)",
        "Timeline ('quickly' has no date)",
      ],
      missing: [
        "Number of pages",
        "Required features",
        "Who provides content",
        "Definition of done",
      ],
    },
  },

  // 2. ULTRA-VAGUE (Mobile app with buzzwords)
  {
    id: "vague-2",
    title: "Buzzword Mobile App",
    category: "ultra-vague",
    projectType: "mobile-app",
    text: "We need a simple, user-friendly mobile app for our bakery ASAP. Make it look nice and clean.",
    expected: {
      confirmed: ["Deliverable: mobile app ('mobile app for our bakery')"],
      unclear: [
        "Complexity ('simple' is subjective)",
        "UX ('user-friendly' has no measurable criteria)",
        "Timeline ('ASAP' has no date)",
        "Visual style ('nice and clean' is subjective)",
      ],
      missing: [
        "Target platform (iOS, Android, or both)",
        "Core features (ordering, menu, payments?)",
        "Who provides photos and menu text",
      ],
    },
  },

  // 3. PARTIALLY CLEAR (Concrete numbers + vague design)
  {
    id: "partial-1",
    title: "Portfolio Site with Real Deadline",
    category: "partially-clear",
    projectType: "website",
    text: "I need a 5-page portfolio website with a contact form and Instagram gallery. Launch date is October 15. Keep the design minimal and fresh.",
    expected: {
      confirmed: [
        "Deliverable: 5-page portfolio website",
        "Features: contact form, Instagram gallery",
        "Deadline: October 15",
      ],
      unclear: ["Visual style ('minimal and fresh' is subjective)"],
      missing: [
        "Who provides the text and photos",
        "Hosting and domain responsibility",
        "Exact list of the 5 pages",
      ],
    },
  },

  // 4. PARTIALLY CLEAR (Logo/Design with clear deliverables, missing timeline)
  {
    id: "partial-2",
    title: "Startup Logo & Brand Kit",
    category: "partially-clear",
    projectType: "design",
    text: "Design a logo for our cycle-rental startup. We need SVG and PNG files in dark and light versions. Should feel energetic and youthful. We will share our brand name tomorrow.",
    expected: {
      confirmed: [
        "Deliverable: logo",
        "File formats: SVG and PNG (dark and light versions)",
        "Client responsibility: client shares brand name tomorrow",
      ],
      unclear: ["Visual tone ('energetic and youthful' is subjective)"],
      missing: [
        "Final delivery deadline",
        "Number of revision rounds",
        "Color palette or reference logos",
      ],
    },
  },

  // 5. PARTIALLY CLEAR (Content writing with word count & deadline)
  {
    id: "partial-3",
    title: "Blog Posts for SaaS",
    category: "partially-clear",
    projectType: "content",
    text: "Write 4 SEO blog posts of 1,000 words each by November 30. Our marketing team will provide the keywords. Tone should be professional but engaging.",
    expected: {
      confirmed: [
        "Deliverable: 4 SEO blog posts (1,000 words each)",
        "Deadline: November 30",
        "Client responsibility: marketing team provides keywords",
      ],
      unclear: ["Tone ('professional but engaging' is subjective)"],
      missing: [
        "Target audience",
        "Whether images or formatting are included",
        "Approval and revision process",
      ],
    },
  },

  // 6. PARTIALLY CLEAR (E-commerce with budget constraint)
  {
    id: "partial-4",
    title: "Small Shop Online Store",
    category: "partially-clear",
    projectType: "website",
    text: "Create an online store for my handmade candles with Razorpay checkout and WhatsApp chat button. Budget is ₹15,000 max. Needs to work smoothly on phones.",
    expected: {
      confirmed: [
        "Deliverable: online store",
        "Features: Razorpay checkout, WhatsApp chat button",
        "Budget constraint: ₹15,000 max",
        "Requirement: mobile compatibility ('work ... on phones')",
      ],
      unclear: ["Performance ('smoothly' has no measurable metric)"],
      missing: [
        "Number of products to upload",
        "Who provides product photos and descriptions",
        "Launch deadline",
      ],
    },
  },

  // 7. DETAIL-FREE (Polite chat message with zero project details)
  {
    id: "detail-free-1",
    title: "Empty Inquiry",
    category: "detail-free",
    projectType: "general",
    text: "Hi! Got your number from Rahul. We are planning something exciting for our business next month and would love to work with you. Let me know your charges.",
    expected: {
      confirmed: [],
      unclear: ["Timeline ('next month' has no exact date)"],
      missing: [
        "Deliverable / what is being built",
        "Required features or scope",
        "Who provides content",
        "Definition of done",
      ],
    },
  },

  // 8. DETAIL-FREE (Purely emotional / no specs)
  {
    id: "detail-free-2",
    title: "Vibes Only",
    category: "detail-free",
    projectType: "general",
    text: "We want to upgrade our digital presence so we look like a big brand and beat our competitors.",
    expected: {
      confirmed: [],
      unclear: [
        "Goal ('upgrade our digital presence' is vague)",
        "Style ('look like a big brand' is subjective)",
      ],
      missing: [
        "Specific deliverable (website, social media, branding?)",
        "Timeline",
        "Budget",
        "Success criteria",
      ],
    },
  },

  // 9. EDGE CASE (Very short input — should trigger a helpful hint)
  {
    id: "edge-short",
    title: "Edge Case: Too Short",
    category: "edge-case",
    projectType: "website",
    text: "Need a site",
    expected: {
      confirmed: ["Deliverable: a site (if processed, or show 'too short' hint)"],
      unclear: [],
      missing: ["All project decisions — should trigger short-input hint"],
    },
  },

  // 10. EDGE CASE (Long rambling client message with buried facts)
  {
    id: "edge-long",
    title: "Edge Case: Rambling WhatsApp Message",
    category: "edge-case",
    projectType: "website",
    text: "Hey sorry for the late reply, was super busy with the shop opening! So basically we had a guy make a site last year and it was terrible, super slow and looked outdated. We want to redo the whole thing properly this time. It needs to have a Home page, About Us, Menu, and a Table Booking page. People should be able to book a table and get an email confirmation. Don't make it cluttered like the old one, keep it classy and modern. We are launching our new winter menu on December 20 so it definitely has to be live before then. My brother will send you the menu PDF next week, not sure about the photos yet maybe you can use some nice stock ones? Anyway let me know if you can do this quickly!",
    expected: {
      confirmed: [
        "Pages: Home, About Us, Menu, Table Booking",
        "Feature: table booking with email confirmation",
        "Deadline: before December 20",
        "Client responsibility: brother sends menu PDF next week",
      ],
      unclear: [
        "Visual style ('classy', 'modern', 'not cluttered')",
        "Timeline ('quickly')",
        "Photos ('maybe you can use some nice stock ones' is undecided)",
      ],
      missing: [
        "Domain and hosting ownership",
        "Who pays for stock photos if needed",
        "Exact table booking rules (time slots, max guests)",
      ],
    },
  },
];