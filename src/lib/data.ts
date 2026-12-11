export interface HostOrg {
  id: "rotaract" | "aispark" | "aids";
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

export type CompetitionCategory = "Technical" | "Non-Technical";

export type Day1CompetitionId =
  | "datathon"
  | "ai-quiz"
  | "hackathon"
  | "esports"
  | "reel-making"
  | "debate";

export interface CompetitionEvent {
  id: Day1CompetitionId;
  number: string;
  title: string;
  category: CompetitionCategory;
  minTeamSize: number;
  maxTeamSize: number;
  teamSizeLabel: string;
  duration: string;
  summary: string;
  rules: string[];
}

export interface SchedulePhase {
  number: string;
  day: string;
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
  name: "SPARKON 2K26",
  shortName: "SPARKON 2K26",
  duration: "2 Days",
  format: "Two-Day Inter-College Events & Expo",
  theme: "Innovation • Creativity • Competition",
  dateLabel: "Dec 21 & 22, 2026",
  dateSublabel: "21 & 22 December 2026",
  venueLabel: "KAHE",
  venueSublabel: "Coimbatore",
  // Day 1 Kickoff: 21 December 2026, 9:00 AM IST (+05:30)
  targetDateIso: "2026-12-21T09:00:00+05:30" as string | null,
  registrationUrl: null as string | null,
};

export const HOSTS: HostOrg[] = [
  {
    id: "rotaract",
    name: "Rotaract Club of Karpagam Academy of Higher Education",
    shortName: "Rotaract KAHE",
    tagline: "Co-Organiser • RI District 3206",
  },
  {
    id: "aispark",
    name: "AI Spark Club",
    shortName: "AI Spark Club",
    tagline: "Co-Organiser • Student AI Association, KAHE",
  },
  {
    id: "aids",
    name: "Department of AI & Data Science",
    shortName: "Dept. of AI & DS",
    tagline: "Academic Host • Karpagam Academy of Higher Education",
  },
];

export const MARQUEE_TOKENS = [
  "SPARKON 2K26",
  "INNOVATION • CREATIVITY • COMPETITION",
  "DEC 21 & 22 • TWO-DAY INTER-COLLEGE FEST",
  "TECHNICAL & NON-TECHNICAL EVENTS",
  "STUDENT INNOVATION EXPO",
  "ROTARACT KAHE × AI SPARK × DEPT. OF AI & DS",
];

export const JOURNEY_STEPS: JourneyStep[] = [
  {
    id: "choose",
    title: "CHOOSE",
    description:
      "Pick any 1 of 7 SPARKON 2K26 events—either one of the 6 Day-1 competitions or the Day-2 Student Expo.",
    rotationClass: "lg:-rotate-6 lg:translate-y-4",
  },
  {
    id: "compete",
    title: "COMPETE",
    description:
      "Battle across Datathon, AI Quiz, Hackathon, E-Sports, Reels, or Debate on December 21.",
    rotationClass: "lg:rotate-3 lg:-translate-y-3",
  },
  {
    id: "exhibit",
    title: "EXHIBIT",
    description:
      "Showcase working models and AI innovations at the Day-2 Student Expo on December 22.",
    rotationClass: "lg:-rotate-3 lg:translate-y-2",
  },
  {
    id: "win",
    title: "WIN",
    description:
      "Take home cash prizes, merit honours, and official participation certificates.",
    rotationClass: "lg:rotate-6 lg:-translate-y-2",
  },
];

export const COMPETITIONS: CompetitionEvent[] = [
  {
    id: "datathon",
    number: "01",
    title: "Datathon",
    category: "Technical",
    minTeamSize: 1,
    maxTeamSize: 4,
    teamSizeLabel: "1–4 Members",
    duration: "4 Hours",
    summary:
      "Analyze an on-spot dataset, uncover actionable insights, and present crisp analytical storytelling within a focused 4-hour sprint.",
    rules: [
      "Team size: 1–4 members",
      "Dataset will be provided on the spot",
      "Tools permitted: SQL, Power BI, Excel, and Python",
      "Laptop is mandatory • Proposed duration: 4 hours",
    ],
  },
  {
    id: "ai-quiz",
    number: "02",
    title: "AI Quiz (AIQ)",
    category: "Technical",
    minTeamSize: 1,
    maxTeamSize: 2,
    teamSizeLabel: "1–2 Members",
    duration: "Prelims (30m) + Buzzer Final",
    summary:
      "Test your speed and depth across AI tools, AI companies, and core computer science through rapid preliminary and buzzer final rounds.",
    rules: [
      "Team size: 1–2 members",
      "Preliminary round (~30 mins) followed by Top-5 Buzzer Final",
      "Quiz topics: AI tools, AI companies, and computer science",
    ],
  },
  {
    id: "hackathon",
    number: "03",
    title: "Hackathon",
    category: "Technical",
    minTeamSize: 1,
    maxTeamSize: 4,
    teamSizeLabel: "1–4 Members",
    duration: "3 Hours",
    summary:
      "Bring your own problem statement and ship a working prototype in 3 high-energy hours—judged on creativity, relevance, and live output.",
    rules: [
      "Team size: 1–4 members • Time allotted: 3 hours",
      "Participants can choose their own problem statement",
      "Must build a working prototype or solution within the allotted time",
      "Judged on creativity, practical relevance, and working output",
    ],
  },
  {
    id: "esports",
    number: "04",
    title: "E-Sports",
    category: "Non-Technical",
    minTeamSize: 2,
    maxTeamSize: 2,
    teamSizeLabel: "2 Members (Duo)",
    duration: "Day 1 Brackets",
    summary:
      "Lock in your duo and compete head-to-head in high-stakes knockout brackets alongside SPARKON 2K26’s technical showcase.",
    rules: [
      "Team size: strictly 2 members",
      "Game title is yet to be decided",
      "Further game-specific rules and brackets will be announced soon",
    ],
  },
  {
    id: "reel-making",
    number: "05",
    title: "Video Creation — Reel-Making",
    category: "Non-Technical",
    minTeamSize: 1,
    maxTeamSize: 1,
    teamSizeLabel: "Solo (1 Member)",
    duration: "3 Hours",
    summary:
      "Craft a punchy 30–60 second animated reel on an on-spot topic across Computer Science, AI, and Data Science.",
    rules: [
      "Solo participation (1 member) • Event duration: 3 hours",
      "Video length: 30–60 seconds on an on-spot CS / AI / DS topic",
      "Realistic AI-generated video content is NOT permitted — animated content only",
    ],
  },
  {
    id: "debate",
    number: "06",
    title: "Debate Competition",
    category: "Non-Technical",
    minTeamSize: 1,
    maxTeamSize: 1,
    teamSizeLabel: "Solo (1 Member)",
    duration: "Day 1 Rounds",
    summary:
      "Articulate sharp arguments and counterpoints on timely Artificial Intelligence debates shaping society and technology.",
    rules: [
      "Solo participation (1 member)",
      "Debate topics centred on Artificial Intelligence",
      "Specific topics and round time limits will be announced soon",
    ],
  },
];

export const EXPO_INFO = {
  title: "Student Innovation & Development Expo",
  dateLabel: "December 22, 2026",
  timeLabel: "9:00 AM – 3:00 PM",
  teamSizeLabel: "1–4 Members • Single Project",
  minTeamSize: 1,
  maxTeamSize: 4,
  summary:
    "Day 2 opens the floor for students to showcase working prototypes, models, and AI-driven innovations to fellow participants, faculty, and visitors across campus.",
  rules: [
    "Dedicated booth area will be allocated to each approved student or team.",
    "Each student or team may display one project per slot (1–4 members).",
    "Participants must attend the expo and follow event coordinators’ instructions.",
    "Prior registration must be completed before the event closes.",
  ],
  foodNote: "Food stalls will be available on campus throughout both days of SPARKON 2K26.",
};

export const SCHEDULE_PHASES: SchedulePhase[] = [
  {
    number: "01",
    day: "Day 1 • Dec 21",
    phase: "Technical Events (Datathon, AI Quiz, Hackathon)",
    time: "Dec 21",
    detail:
      "Check-in and Day-1 technical competitions across analytics, AI quizzing, and 3-hour rapid prototyping.",
  },
  {
    number: "02",
    day: "Day 1 • Dec 21",
    phase: "Non-Technical Events (E-Sports, Reel-Making, Debate)",
    time: "Dec 21",
    detail:
      "Parallel non-technical brackets, animated reel sprint, and AI-themed debate rounds. Food stalls open all day.",
  },
  {
    number: "03",
    day: "Day 2 • Dec 22",
    phase: "Student Innovation & Development Expo",
    time: "9:00 AM – 3:00 PM",
    detail:
      "Live booth showcase of student projects, working models, and practical AI applications for visitors and evaluators.",
  },
  {
    number: "04",
    day: "Day 2 • Dec 22",
    phase: "Prize Distribution & Closing Ceremony",
    time: "1:30 PM – 3:00 PM",
    detail:
      "Tentative prize distribution for cash award winners and certificates for winners and participants.",
  },
];

export const PRIZES: PrizeTier[] = [
  {
    rank: "Cash Prizes",
    amount: "₹21,000 TOTAL",
    ringLabel: "₹21,000 POOL • ₹21,000 POOL • ",
    subtitle: "Cash awards across Day-1 & Day-2 winners",
    align: "right",
  },
  {
    rank: "Winner Honours",
    amount: "MERIT CERTIFICATES",
    ringLabel: "WINNER HONOURS • WINNER HONOURS • ",
    subtitle: "Official merit certificates & recognition (Day 2, 1:30–3:00 PM)",
    align: "left",
  },
  {
    rank: "All Participants",
    amount: "CERTIFICATES",
    ringLabel: "PARTICIPATION • PARTICIPATION • ",
    subtitle: "Official participation certificates for every registered builder",
    align: "right",
  },
];

export const FAQS: FaqItem[] = [
  {
    number: "01",
    question: "Can I join multiple competitions or combine one with the Day 2 Expo?",
    answer:
      "No—the Day-2 Student Innovation Expo counts as an official SPARKON 2K26 event alongside the 6 Day-1 competitions. Each participant can register for only 1 of the 7 events (either one Day-1 competition or the Day-2 Expo).",
  },
  {
    number: "02",
    question: "What are the team size limits for each event?",
    answer:
      "Datathon, Hackathon, and the Day-2 Student Expo allow 1–4 members; AI Quiz allows 1–2 members; E-Sports requires strictly 2 members; Reel-Making and Debate are solo (1 member).",
  },
  {
    number: "03",
    question: "Who is organising SPARKON 2K26?",
    answer:
      "SPARKON 2K26 is jointly organised by the Rotaract Club of Karpagam Academy of Higher Education (RI District 3206), AI Spark Club, and the Department of AI & Data Science at KAHE, Coimbatore.",
  },
  {
    number: "04",
    question: "What should I bring for Datathon, Hackathon, and Reel-Making?",
    answer:
      "A laptop is mandatory for Datathon (SQL, Power BI, Excel, Python permitted) and recommended for Hackathon. For Reel-Making, realistic AI-generated video content is not permitted—animated content only (30–60s).",
  },
  {
    number: "05",
    question: "Will food be available on campus during both days?",
    answer:
      "Yes! Food stalls will be available on campus throughout both event days (December 21 & 22, 2026).",
  },
  {
    number: "06",
    question: "When do registrations close and when are prizes awarded?",
    answer:
      "Online registrations close on 19 December 2026. Cash prizes are proposed for winners, and certificates are provided to winners and participants during Day 2 prize distribution (tentatively 1:30 PM – 3:00 PM on Dec 22).",
  },
];

export const SOCIALS = {
  instagram: "#partners",
  linkedin: "#partners",
  github: "#partners",
  email: "mailto:hello@sparkon-kahe.example",
};
