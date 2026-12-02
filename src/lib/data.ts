export interface HostOrg {
  id: "rotaract" | "aispark";
  name: string;
  shortName: string;
  tagline: string;
}

export interface JourneyStep {
  id: string;
  title: string;
  description: string;
  rotationClass: string;
}

export interface SdgTrack {
  id: string;
  number: string;
  title: string;
  sdgBadges: string[];
  summary: string;
  mvpIdeas: string[];
}

export interface SchedulePhase {
  number: string;
  phase: string;
  time: string;
  detail: string;
}

export interface PrizeTier {
  rank: string;
  amount: string;
  ringLabel: string;
  subtitle: string;
  align: "right" | "left";
}

export interface FaqItem {
  number: string;
  question: string;
  answer: string;
}

export const EVENT = {
  name: "Sparkon Hackathon",
  shortName: "SPARKON",
  duration: "8 Hours",
  format: "8-Hour Rapid Hackathon",
  theme: "Sustainable Development Goals (UN SDGs)",
  dateLabel: "TBA",
  dateSublabel: "Date Revealing Soon",
  venueLabel: "KAHE",
  venueSublabel: "Coimbatore",
  // Set an ISO timestamp like "2027-02-14T09:00:00+05:30" when the date is confirmed to activate the live countdown.
  targetDateIso: null as string | null,
  // Set your registration link (Devfolio, Unstop, Google Form, Luma, etc.) when ready.
  registrationUrl: null as string | null,
};

export const HOSTS: HostOrg[] = [
  {
    id: "rotaract",
    name: "Rotaract Club of Karpagam Academy of Higher Education",
    shortName: "Rotaract KAHE",
    tagline: "Community & Youth Leadership Co-Host • RI District 3206",
  },
  {
    id: "aispark",
    name: "AI Spark",
    shortName: "AI Spark",
    tagline: "Department AI Club • Technical Co-Host",
  },
];

export const MARQUEE_TOKENS = [
  "SPARKON HACKATHON",
  "8-HOUR RAPID SPRINT",
  "SUSTAINABLE DEVELOPMENT GOALS",
  "ROTARACT KAHE × AI SPARK",
];

export const JOURNEY_STEPS: JourneyStep[] = [
  {
    id: "register",
    title: "REGISTER",
    description:
      "Form your squad and lock in your slot for the 8-hour rapid SDG sprint.",
    rotationClass: "lg:-rotate-6 lg:translate-y-4",
  },
  {
    id: "ideate",
    title: "IDEATE",
    description:
      "Pick an SDG problem track and zero in on a real-world campus or civic challenge.",
    rotationClass: "lg:rotate-3 lg:-translate-y-3",
  },
  {
    id: "build",
    title: "BUILD",
    description:
      "Code, prototype, and ship a focused working MVP under rapid-fire mentorship.",
    rotationClass: "lg:-rotate-3 lg:translate-y-2",
  },
  {
    id: "impact",
    title: "IMPACT",
    description:
      "Pitch your prototype live to judges and spark measurable sustainable change.",
    rotationClass: "lg:rotate-6 lg:-translate-y-2",
  },
];

export const SDG_TRACKS: SdgTrack[] = [
  {
    id: "climate-energy",
    number: "01",
    title: "Climate Action & Clean Energy",
    sdgBadges: ["SDG 7", "SDG 13", "SDG 15"],
    summary:
      "Build rapid digital tools that measure carbon footprints, optimize clean energy usage, or protect local ecosystems and green cover.",
    mvpIdeas: [
      "Campus energy & e-waste tracker with actionable reduction nudges",
      "Hyperlocal heat-island or air-quality alert dashboard using open data",
      "Smart solar microgrid load estimator for small communities",
    ],
  },
  {
    id: "health-hunger",
    number: "02",
    title: "Good Health & Zero Hunger",
    sdgBadges: ["SDG 2", "SDG 3"],
    summary:
      "Create accessible solutions that connect surplus food to shelters, improve preventive wellness, or streamline emergency health support.",
    mvpIdeas: [
      "Real-time hostel/canteen surplus food rescue matching app",
      "Multilingual medication & preventive screening reminder assistant",
      "AI-assisted triage & symptom guidance portal for rural clinics",
    ],
  },
  {
    id: "education-inclusion",
    number: "03",
    title: "Quality Education & Inclusion",
    sdgBadges: ["SDG 4", "SDG 5", "SDG 10"],
    summary:
      "Design assistive tech, adaptive learning tools, and inclusive platforms that widen access to skills, mentorship, and safe opportunities.",
    mvpIdeas: [
      "Voice-first study companion for regional-language & visually impaired learners",
      "Peer skill-exchange and micro-mentorship matcher for first-gen students",
      "Accessible sign-to-text or captioning helper for classroom lectures",
    ],
  },
  {
    id: "cities-water",
    number: "04",
    title: "Sustainable Cities & Clean Water",
    sdgBadges: ["SDG 6", "SDG 9", "SDG 11", "SDG 12"],
    summary:
      "Engineer smart civic utilities for waste circularity, water conservation, safer public transit, and resilient urban neighborhoods.",
    mvpIdeas: [
      "Smart waste-segregation verifier using lightweight computer vision",
      "Campus rainwater harvesting & leak-reporting civic map",
      "Carpool and last-mile public transit optimizer for daily commuters",
    ],
  },
  {
    id: "open-sdg",
    number: "05",
    title: "Open SDG Innovation",
    sdgBadges: ["All 17 Goals"],
    summary:
      "Have a bold idea spanning multiple UN Sustainable Development Goals? Bring any software, AI, or hardware-simulated prototype that drives impact.",
    mvpIdeas: [
      "AI misinformation & climate-scam fact checker for local communities",
      "Transparent micro-volunteering & impact verification ledger",
      "Small-farmer crop advisory & fair-price marketplace prototype",
    ],
  },
];

export const SCHEDULE_PHASES: SchedulePhase[] = [
  {
    number: "01",
    phase: "Check-in, Opening Brief & Track Kickoff",
    time: "TBA",
    detail:
      "Team verification, SDG track orientation, and rapid-sprint rules briefing.",
  },
  {
    number: "02",
    phase: "Rapid Build Sprint — Ideate & Prototype",
    time: "TBA",
    detail:
      "Heads-down hacking to validate your SDG problem and build a working MVP.",
  },
  {
    number: "03",
    phase: "Mentor Check-in & Prototype Freeze",
    time: "TBA",
    detail:
      "Quick technical & pitch feedback from mentors before final code submission.",
  },
  {
    number: "04",
    phase: "Live Demos, Judging & Closing Ceremony",
    time: "TBA",
    detail:
      "Crisp 3-minute live pitches to the jury, winner announcement, and wrap-up.",
  },
];

export const PRIZES: PrizeTier[] = [
  {
    rank: "1st Prize",
    amount: "REVEALING SOON",
    ringLabel: "FIRST PRIZE • FIRST PRIZE • ",
    subtitle: "Grand Winner + Official Certificates & Perks",
    align: "right",
  },
  {
    rank: "2nd Prize",
    amount: "REVEALING SOON",
    ringLabel: "SECOND PRIZE • SECOND PRIZE • ",
    subtitle: "First Runner-Up + Official Certificates & Perks",
    align: "left",
  },
  {
    rank: "3rd Prize",
    amount: "REVEALING SOON",
    ringLabel: "THIRD PRIZE • THIRD PRIZE • ",
    subtitle: "Second Runner-Up + Official Certificates & Perks",
    align: "right",
  },
];

export const FAQS: FaqItem[] = [
  {
    number: "01",
    question: "What is the theme of Sparkon Hackathon?",
    answer:
      "Sparkon is centered on the United Nations Sustainable Development Goals (SDGs). Teams pick one of our 5 focused SDG tracks and build a practical prototype addressing real-world sustainability, social, or civic challenges.",
  },
  {
    number: "02",
    question: "How does an 8-hour rapid hackathon work?",
    answer:
      "Unlike multi-day marathons, Sparkon packs ideation, rapid prototyping, mentor feedback, and live judging into one high-energy 8-hour sprint. Focus on a sharp core problem and a working demo rather than bloated features.",
  },
  {
    number: "03",
    question: "Who is hosting Sparkon Hackathon?",
    answer:
      "Sparkon Hackathon is jointly hosted by the Rotaract Club of Karpagam Academy of Higher Education (RI District 3206) and AI Spark, our department AI club.",
  },
  {
    number: "04",
    question: "When will the exact date, schedule, and prizes be announced?",
    answer:
      "The exact date, hour-by-hour schedule, and prize pool are being finalized and will be revealed soon. Keep an eye on this page and our club channels for the official drop.",
  },
  {
    number: "05",
    question: "I have never participated in a hackathon before. Can I join?",
    answer:
      "Yes. First-time builders are encouraged to join. An 8-hour rapid format with dedicated SDG tracks and mentor check-ins is one of the best ways to ship your very first project.",
  },
  {
    number: "06",
    question: "What are the team size rules and prerequisites?",
    answer:
      "Exact team size limits and registration guidelines will be published when registrations open (TBA). Bring your laptop, charger, student ID, and a builder mindset — any tech stack or AI tool is welcome.",
  },
];

export const SOCIALS = {
  instagram: "#partners",
  linkedin: "#partners",
  github: "#partners",
  email: "mailto:hello@sparkon-hackathon.example",
};
