const parsedFallback = Number.parseInt(
  process.env.NEXT_PUBLIC_REGISTRATION_CAPACITY_FALLBACK ?? "",
  10
);

export type Day1CompetitionId =
  | "datathon"
  | "ai-quiz"
  | "hackathon"
  | "esports"
  | "reel-making"
  | "debate";

export type EventId = Day1CompetitionId | "expo";
export type EventSelection = EventId | "";

export type RegistrationEventCategory =
  | "Day 1 — Technical"
  | "Day 1 — Non-Technical"
  | "Day 2 — Expo";

export interface RegistrationEventMeta {
  id: EventId;
  title: string;
  category: "Technical" | "Non-Technical" | "Expo";
  sheetCategory: RegistrationEventCategory;
  minTeamSize: number;
  maxTeamSize: number;
  teamSizeLabel: string;
  duration: string;
  highlightRule: string;
}

export const DAY1_EVENTS: readonly RegistrationEventMeta[] = [
  {
    id: "datathon",
    title: "Datathon",
    category: "Technical",
    sheetCategory: "Day 1 — Technical",
    minTeamSize: 1,
    maxTeamSize: 4,
    teamSizeLabel: "1–4 Members",
    duration: "4 Hours",
    highlightRule:
      "Dataset provided on the spot • SQL, Power BI, Excel & Python permitted • Laptop mandatory.",
  },
  {
    id: "ai-quiz",
    title: "AI Quiz (AIQ)",
    category: "Technical",
    sheetCategory: "Day 1 — Technical",
    minTeamSize: 1,
    maxTeamSize: 2,
    teamSizeLabel: "1–2 Members",
    duration: "Prelims + Final",
    highlightRule:
      "30m prelims + Top-5 buzzer final • Topics: AI tools, AI companies & CS.",
  },
  {
    id: "hackathon",
    title: "Hackathon",
    category: "Technical",
    sheetCategory: "Day 1 — Technical",
    minTeamSize: 1,
    maxTeamSize: 4,
    teamSizeLabel: "1–4 Members",
    duration: "3 Hours",
    highlightRule:
      "Participants choose their own problem statement • Build a working prototype in 3 hours.",
  },
  {
    id: "esports",
    title: "E-Sports",
    category: "Non-Technical",
    sheetCategory: "Day 1 — Non-Technical",
    minTeamSize: 2,
    maxTeamSize: 2,
    teamSizeLabel: "2 Members",
    duration: "Day 1 Brackets",
    highlightRule:
      "Strictly 2-member duo • Game title and match rules will be announced soon.",
  },
  {
    id: "reel-making",
    title: "Video Creation — Reel-Making",
    category: "Non-Technical",
    sheetCategory: "Day 1 — Non-Technical",
    minTeamSize: 1,
    maxTeamSize: 1,
    teamSizeLabel: "Solo (1 Member)",
    duration: "3 Hours",
    highlightRule:
      "30–60s video on an on-spot CS/AI/DS topic • Animated content only (no realistic AI video).",
  },
  {
    id: "debate",
    title: "Debate Competition",
    category: "Non-Technical",
    sheetCategory: "Day 1 — Non-Technical",
    minTeamSize: 1,
    maxTeamSize: 1,
    teamSizeLabel: "Solo (1 Member)",
    duration: "Day 1 Rounds",
    highlightRule:
      "Solo speaker • AI-centred debate topics and round limits announcing soon.",
  },
] as const;

export const EXPO_META = {
  id: "expo" as const,
  title: "Student Innovation & Development Expo",
  category: "Expo" as const,
  sheetCategory: "Day 2 — Expo" as const,
  dateLabel: "December 22, 2026",
  timeLabel: "9:00 AM – 3:00 PM",
  minTeamSize: 1,
  maxTeamSize: 4,
  teamSizeLabel: "1–4 Members • Single Project per Slot",
  duration: "9:00 AM – 3:00 PM",
  highlightRule:
    "Showcase one working prototype or model per team • Dedicated booth allocated on Day 2.",
} as const;

export const ALL_EVENTS: readonly RegistrationEventMeta[] = [
  ...DAY1_EVENTS,
  EXPO_META,
] as const;

export const EVENT_MAP: Record<EventId, RegistrationEventMeta> = {
  datathon: DAY1_EVENTS[0],
  "ai-quiz": DAY1_EVENTS[1],
  hackathon: DAY1_EVENTS[2],
  esports: DAY1_EVENTS[3],
  "reel-making": DAY1_EVENTS[4],
  debate: DAY1_EVENTS[5],
  expo: EXPO_META,
};

const TEMPORARY_PAYMENT_LINK = "https://example.com/sparkon-2k26-payment";

export const REGISTRATION_CONFIG = {
  scriptUrl: (process.env.NEXT_PUBLIC_REGISTRATION_SCRIPT_URL ?? "").trim(),
  sharedToken: (process.env.NEXT_PUBLIC_REGISTRATION_TOKEN ?? "").trim(),
  paymentLinkUrl:
    (process.env.NEXT_PUBLIC_PAYMENT_LINK_URL ?? "").trim() ||
    TEMPORARY_PAYMENT_LINK,
  isTemporaryPaymentLink:
    !(process.env.NEXT_PUBLIC_PAYMENT_LINK_URL ?? "").trim() ||
    (process.env.NEXT_PUBLIC_PAYMENT_LINK_URL ?? "").trim() ===
      TEMPORARY_PAYMENT_LINK,
  feePerPersonInr: 100,
  allowedPaymentMimeTypes: ["image/jpeg", "image/png"] as const,
  maxPaymentFileBytes: 5 * 1024 * 1024,
  capacityFallback:
    Number.isFinite(parsedFallback) && parsedFallback > 0
      ? parsedFallback
      : 200,
  minTeamSize: 1,
  maxTeamSize: 4,
  minSubmitDelayMs: 3000,
  yearOptions: ["1st", "2nd", "3rd", "4th", "Other"] as const,
  contextStrip:
    "SPARKON 2K26 | 21 & 22 December 2026 | KAHE, Coimbatore | Events & Student Innovation Expo",
  closingDateText: "Registration closes 19 December",
  consentLabel:
    "I confirm all participants listed have agreed to follow SPARKON 2K26 rules and the information provided is accurate.",
  successSessionKey: "sparkon_2k26_registration_receipt_v4",
} as const;
