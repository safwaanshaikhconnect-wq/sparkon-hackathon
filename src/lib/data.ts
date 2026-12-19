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

export const RULEBOOK_PDF = {
  href: "/SPARKON_2K26_Rulebook_Main.pdf",
  downloadName: "SPARKON_2K26_Official_Rulebook_v1.2.pdf",
  version: "Version 1.2",
} as const;

export const CONTACTS = {
  coordinators: [
    { name: "Rtr. Sajad", phone: "69007 04801" },
    { name: "Rtr. Deepak", phone: "88386 67523" },
  ],
  email: "rackahe@gmail.com",
} as const;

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
  // Day 1 Inauguration: 21 December 2026, 9:00 AM IST (+05:30)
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
  "ONE EVENT PER PARTICIPANT",
  "PROJECT INNOVATION EXPO",
  "ROTARACT KAHE × AI SPARK × DEPT. OF AI & DS",
];

export const JOURNEY_STEPS: JourneyStep[] = [
  {
    id: "choose",
    title: "CHOOSE",
    description:
      "Pick any 1 of 7 SPARKON 2K26 events—either one of the 6 Day-1 competitions or the Day-2 Project Expo.",
    rotationClass: "lg:-rotate-6 lg:translate-y-4",
  },
  {
    id: "compete",
    title: "COMPETE",
    description:
      "Battle across Datathon, AI Quiz, Hackathon, Free Fire MAX, Video Creation, or AI Debate on December 21.",
    rotationClass: "lg:rotate-3 lg:-translate-y-3",
  },
  {
    id: "exhibit",
    title: "EXHIBIT",
    description:
      "Showcase working software, hardware, AI, or design projects at the Day-2 Project Expo on December 22.",
    rotationClass: "lg:-rotate-3 lg:translate-y-2",
  },
  {
    id: "win",
    title: "WIN",
    description:
      "Compete for the ₹14,500 prize pool, merit honours, and official participation certificates at 1:00 PM on Day 2.",
    rotationClass: "lg:rotate-6 lg:-translate-y-2",
  },
];

export const COMPETITIONS: CompetitionEvent[] = [
  {
    id: "datathon",
    number: "01",
    title: "Datathon",
    category: "Technical",
    minTeamSize: 2,
    maxTeamSize: 2,
    teamSizeLabel: "2 Members (Fixed)",
    duration: "3 Hours Build (10:15 AM–1:15 PM)",
    summary:
      "Clean an imperfect on-spot dataset, answer two guided questions plus one open question, and pitch your findings directly to judges at your table.",
    rules: [
      "Team size: strictly 2 members • One event per participant across SPARKON 2K26",
      "Day 1 build 10:15 AM–1:15 PM (hard end); table presentations 1:30–2:30 PM (3m pitch + 1m Q&A)",
      "Tools allowed: SQL, Power BI (Windows only), Excel & Python • Charged laptop mandatory",
      "AI assistants allowed with disclosure • Submit dashboard/notebook + 1-page insight summary before 1:15 PM",
    ],
  },
  {
    id: "ai-quiz",
    number: "02",
    title: "AI Quiz (AIQ)",
    category: "Technical",
    minTeamSize: 1,
    maxTeamSize: 1,
    teamSizeLabel: "Solo (1 Member)",
    duration: "Day 1 Prelim + Day 2 Final",
    summary:
      "Individual knowledge showdown across AI tools, AI companies, and computer science—30 written MCQs in prelims leading to a Top-5 live buzzer final.",
    rules: [
      "Individual participation only (teams and pairs are not allowed)",
      "Day 1 Preliminary: 3:00–3:30 PM (30 MCQs, 1 mark each, no negative marking; report 2:45 PM)",
      "Day 2 Main-Stage Final: Top 5 only at 11:00 AM (Rotation 10/5/2 pts + Buzzer +10/−5 pts)",
      "All electronic devices, notes, and AI tools are strictly banned in both rounds",
    ],
  },
  {
    id: "hackathon",
    number: "03",
    title: "Hackathon",
    category: "Technical",
    minTeamSize: 2,
    maxTeamSize: 4,
    teamSizeLabel: "2–4 Members",
    duration: "7 Hours (10:15 AM–5:15 PM)",
    summary:
      "Build a working prototype linked to the UN Sustainable Development Goals from 6 sealed problem statements released on the spot.",
    rules: [
      "Team size: 2–4 members • Theme: Technology for the Sustainable Development Goals (SDGs)",
      "6 sealed SDG problem statements released at 10:15 AM (lock 1 choice within 10 mins); demos & judging 5:30–7:00 PM",
      "Mandatory charged laptop & GitHub account (repo & commits must start after 10:15 AM; 2:15 PM checkpoint)",
      "AI coding tools, open-source libraries & public datasets allowed with disclosure; deliver repo + 3-slide deck + 3m demo",
    ],
  },
  {
    id: "esports",
    number: "04",
    title: "E-Sports: Free Fire MAX",
    category: "Non-Technical",
    minTeamSize: 4,
    maxTeamSize: 4,
    teamSizeLabel: "4 Players (Fixed)",
    duration: "Day 1 Bracket + Day 2 Final",
    summary:
      "16 squads clash 4v4 in Free Fire MAX Clash Squad organiser custom rooms across a single-elimination bracket leading to Day 2's big-screen final.",
    rules: [
      "Squad of strictly 4 players (no substitutes) • Registration fee: ₹50 per player (₹200/squad)",
      "Single elimination Clash Squad 4v4: Round of 16–Semifinals on Day 1 (Bo3, from 10:30 AM); Final Day 2 at 9:30 AM (Bo5)",
      "Runs only on organisers' dedicated network (no college Wi-Fi) • Bring updated Free Fire MAX phone, power bank & college ID",
      "Emulators, hacks, scripts, assist software, account sharing, and spectator coaching are strictly banned",
    ],
  },
  {
    id: "reel-making",
    number: "05",
    title: "Video Creation — Reel-Making",
    category: "Non-Technical",
    minTeamSize: 1,
    maxTeamSize: 2,
    teamSizeLabel: "1–2 Members (Solo or Duo)",
    duration: "Day 1 Shoot • Day 2 Submission",
    summary:
      "Capture the energy of SPARKON 2K26 across the entire first day, craft an engaging event reel, submit it on Day 2, and see the winning reels screened live at Prize Distribution.",
    rules: [
      "Team size: 1–2 members (solo or duo) • One event per participant across SPARKON 2K26",
      "Filming: Capture video footage across the entire SPARKON 2K26 event on Day 1 (December 21)",
      "Submission: Edit into a 30–60s reel and submit by 10:30 AM on Day 2 (December 22); judging 10:30–11:45 AM",
      "Winning reels will be displayed on the big screen during the Day 2 Prize Distribution ceremony (1:00 PM)",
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
    duration: "Day 1 (4:00–6:00 PM)",
    summary:
      "Solo speakers argue Proposition vs Opposition in a rapid single-elimination knockout on Artificial Intelligence motions released 5 minutes prior.",
    rules: [
      "Participation: Solo (1 member only) • Proposition vs Opposition single-elimination knockout",
      "Motions announced 5 minutes before each debate round (report by 3:45 PM)",
      "Handwritten notes only (paper and pens provided) • Phones, electronic devices, and AI tools banned",
      "No personal attacks, interruptions, or fabricated statistics • Not present within 5 mins of call = walkover",
    ],
  },
];

export const EXPO_INFO = {
  title: "Project Expo",
  dateLabel: "December 22, 2026",
  timeLabel: "9:00 AM – 12:00 PM",
  setupLabel: "Setup 8:00–8:45 AM",
  teamSizeLabel: "1–5 Members • Existing Project",
  minTeamSize: 1,
  maxTeamSize: 5,
  summary:
    "Showcase an existing software, AI/ML, data, hardware/IoT, research, or design project you have already built at your own Day-2 stall and compete for the dedicated Expo prize pool.",
  rules: [
    "Student teams of 1–5 showcase their own existing project (coursework or prior builds allowed; at least 1 member at stall 9:00 AM–12:00 PM).",
    "We provide 1 table, 2 chairs, power point, shared internet & stall card; bring demo device, A2 poster/standee, backup demo video & 1-page project sheet.",
    "Judges visit stalls 9:30–11:00 AM (3-minute live demo + 2-minute Q&A); AI tools & open-source code/models allowed with disclosure.",
    "Project Expo counts as a participant's 1 permitted SPARKON 2K26 event (companies & food stalls exhibit only and do not compete).",
  ],
  foodNote: "Food stalls will be open on campus across both event days (keep allotted walkways and areas clean).",
};

export const SCHEDULE_PHASES: SchedulePhase[] = [
  {
    number: "01",
    day: "Day 1 • Dec 21",
    phase: "Reporting, Inauguration & Briefings",
    time: "8:30 – 10:00 AM",
    detail:
      "8:30–9:00 AM reporting & mandatory college ID check at event halls; 9:00–9:50 AM inauguration; 10:00 AM hall briefings.",
  },
  {
    number: "02",
    day: "Day 1 • Dec 21",
    phase: "Day 1 Competitions & Judging",
    time: "10:15 AM – 7:00 PM",
    detail:
      "Datathon 10:15 AM–1:15 PM (table pitches 1:30–2:30 PM); Video Creation full-day event shoot; Free Fire MAX from 10:30 AM; AI Quiz prelim 3:00–3:30 PM; AI Debate 4:00–6:00 PM; Hackathon 10:15 AM–5:15 PM (demos 5:30–7:00 PM).",
  },
  {
    number: "03",
    day: "Day 2 • Dec 22",
    phase: "Project Expo & Live Finals",
    time: "8:00 AM – 12:00 PM",
    detail:
      "Exhibitor setup 8:00–8:45 AM; Video Creation reel submission by 10:30 AM (judging 10:30–11:45 AM); Project Expo 9:00 AM–12:00 PM (judging 9:30–11:00 AM); E-Sports Final 9:30–10:30 AM; AI Quiz Final 11:00–11:45 AM.",
  },
  {
    number: "04",
    day: "Day 2 • Dec 22",
    phase: "Prize Distribution & Closing Ceremony",
    time: "1:00 PM Onwards",
    detail:
      "12:00–1:00 PM lunch & sealed winners' lists handed over; 1:00 PM in-person prizes, certificates, and live screening of winning Video Creation reels (absent winners forfeit).",
  },
];

export const PRIZES: PrizeTier[] = [
  {
    rank: "Cash Prizes",
    amount: "₹14,500 TOTAL",
    ringLabel: "₹14,500 POOL • ₹14,500 POOL • ",
    subtitle: "Cash awards across all 6 Day-1 competitions & Project Expo",
    align: "right",
  },
  {
    rank: "Winner Honours",
    amount: "MERIT CERTIFICATES",
    ringLabel: "WINNER HONOURS • WINNER HONOURS • ",
    subtitle: "Awarded in person at the 1:00 PM Day-2 ceremony",
    align: "left",
  },
  {
    rank: "All Participants",
    amount: "CERTIFICATES",
    ringLabel: "PARTICIPATION • PARTICIPATION • ",
    subtitle: "Official participation certificates printed from registration data",
    align: "right",
  },
];

export const FAQS: FaqItem[] = [
  {
    number: "01",
    question: "Can I enter multiple events or combine a competition with Project Expo?",
    answer:
      "No — each participant may enter ONLY ONE of the 7 SPARKON 2K26 events (Datathon, AI Quiz, Hackathon, E-Sports: Free Fire MAX, Video Creation, AI Debate, or Project Expo), even if schedules do not overlap. Cross-college teams are welcome, and a valid physical or digital photo college ID is mandatory at reporting (8:30–9:00 AM).",
  },
  {
    number: "02",
    question: "What are the team size limits for each event?",
    answer:
      "Datathon: 2 members (fixed) • AI Quiz (AIQ): Solo (1 member) • Hackathon: 2–4 members • E-Sports (Free Fire MAX): 4 players fixed (₹50/player) • Video Creation — Reel-Making: 1–2 members (solo or duo) • Debate Competition: Solo (1 member) • Project Expo: 1–5 members.",
  },
  {
    number: "03",
    question: "Who is organising SPARKON 2K26 and whom should we contact?",
    answer:
      "SPARKON 2K26 is jointly organised by the Rotaract Club of Karpagam Academy of Higher Education (RI District 3206), AI Spark Club, and the Department of AI & Data Science at KAHE. Coordinators: Rtr. Sajad (69007 04801) and Rtr. Deepak (88386 67523), or email rackahe@gmail.com.",
  },
  {
    number: "04",
    question: "What is the official AI tools policy across events?",
    answer:
      "Datathon, Hackathon & Project Expo: AI tools allowed with mandatory disclosure (no pre-written competition code in Hackathon/Datathon). Video Creation: capture real event coverage across Day 1 and submit your edited reel on Day 2 (any AI assets used must be disclosed). AI Quiz & AI Debate: electronic devices and AI tools are strictly banned. Hacks/scripts are banned in E-Sports.",
  },
  {
    number: "05",
    question: "What do we need to bring on event days and will food be available?",
    answer:
      "Bring your college ID, charged laptops/chargers/extension boards & mobile hotspot backup for Datathon, Hackathon, Video Creation, or Project Expo (Power BI Desktop requires Windows). E-Sports squads bring phones with updated Free Fire MAX & power banks. Food stalls will be open on campus on both days.",
  },
  {
    number: "06",
    question: "What is the registration fee, deadline, and Day 2 prize rule?",
    answer:
      "Online and on-spot registrations are open (excluding closed events). The fee is ₹100 per participant (₹50 per player for E-Sports: Free Fire MAX) with a ₹14,500 total prize pool. Prize distribution starts at 1:00 PM on Day 2 (December 22) — finalists must report on time and winners must be present in person, or prizes forfeit to the next-ranked team.",
  },
];

export const SOCIALS = {
  instagram: "#partners",
  linkedin: "#partners",
  github: "#partners",
  email: "mailto:rackahe@gmail.com",
};
