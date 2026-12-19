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
export type PaymentMode = "deferred" | "required";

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
  feePerPersonInr: number;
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
    minTeamSize: 2,
    maxTeamSize: 2,
    feePerPersonInr: 100,
    teamSizeLabel: "2 Members (Fixed)",
    duration: "3 Hours Build",
    highlightRule:
      "Fixed 2-member team • Day 1 (10:15 AM–1:15 PM build, table pitch 1:30–2:30 PM) • SQL, Power BI (Windows), Excel & Python • Laptop mandatory.",
  },
  {
    id: "ai-quiz",
    title: "AI Quiz (AIQ)",
    category: "Technical",
    sheetCategory: "Day 1 — Technical",
    minTeamSize: 1,
    maxTeamSize: 1,
    feePerPersonInr: 100,
    teamSizeLabel: "Solo (1 Member)",
    duration: "Day 1 + Day 2 Final",
    highlightRule:
      "Solo participation only • Day 1 3:00 PM MCQ prelims → Top 5 Day 2 11:00 AM buzzer final • Devices & AI tools banned.",
  },
  {
    id: "hackathon",
    title: "Hackathon",
    category: "Technical",
    sheetCategory: "Day 1 — Technical",
    minTeamSize: 2,
    maxTeamSize: 4,
    feePerPersonInr: 100,
    teamSizeLabel: "2–4 Members",
    duration: "7 Hours Build",
    highlightRule:
      "6 sealed SDG problem statements revealed at 10:15 AM • Repo created after 10:15 AM • AI coding tools allowed with disclosure.",
  },
  {
    id: "esports",
    title: "E-Sports: Free Fire MAX",
    category: "Non-Technical",
    sheetCategory: "Day 1 — Non-Technical",
    minTeamSize: 4,
    maxTeamSize: 4,
    feePerPersonInr: 50,
    teamSizeLabel: "4 Players (Fixed)",
    duration: "Day 1 + Day 2 Final",
    highlightRule:
      "₹50 per player (₹200/squad) • Clash Squad 4v4 (strictly 4 players) • Dedicated organiser network • No emulators or hacks.",
  },
  {
    id: "reel-making",
    title: "Video Creation — Reel-Making",
    category: "Non-Technical",
    sheetCategory: "Day 1 — Non-Technical",
    minTeamSize: 1,
    maxTeamSize: 2,
    feePerPersonInr: 100,
    teamSizeLabel: "1–2 Members (Solo or Duo)",
    duration: "Day 1 Shoot • Day 2 Submit",
    highlightRule:
      "Solo or 2-member team • Capture videos across the entire Day 1 event, submit your reel on Day 2 — winning reels will be screened at Prize Distribution.",
  },
  {
    id: "debate",
    title: "Debate Competition",
    category: "Non-Technical",
    sheetCategory: "Day 1 — Non-Technical",
    minTeamSize: 1,
    maxTeamSize: 1,
    feePerPersonInr: 100,
    teamSizeLabel: "Solo (1 Member)",
    duration: "Day 1 (4:00–6:00 PM)",
    highlightRule:
      "Solo (1 member) • Proposition vs Opposition knockout • Handwritten notes only; devices & AI tools banned.",
  },
] as const;

export const EXPO_META = {
  id: "expo" as const,
  title: "Project Expo",
  category: "Expo" as const,
  sheetCategory: "Day 2 — Expo" as const,
  dateLabel: "December 22, 2026",
  timeLabel: "9:00 AM – 12:00 PM",
  minTeamSize: 1,
  maxTeamSize: 5,
  feePerPersonInr: 100,
  teamSizeLabel: "1–5 Members • Existing Project",
  duration: "9:00 AM – 12:00 PM",
  highlightRule:
    "Showcase existing software, hardware, AI or design work at your stall • Judging 9:30–11:00 AM.",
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

export const CLOSED_EVENTS: readonly EventId[] = [
  "esports",
  "reel-making",
  "hackathon",
];

export function isEventClosed(id: EventSelection): boolean {
  return Boolean(id && (CLOSED_EVENTS as readonly string[]).includes(id));
}

export function getFeePerPersonInr(eventId: EventSelection): number {
  if (eventId && Object.prototype.hasOwnProperty.call(EVENT_MAP, eventId)) {
    return EVENT_MAP[eventId as EventId].feePerPersonInr;
  }
  return REGISTRATION_CONFIG.feePerPersonInr;
}

const TEMPORARY_PAYMENT_LINK = "https://example.com/sparkon-2k26-payment";
const PAYMENT_MODE: PaymentMode =
  (process.env.NEXT_PUBLIC_PAYMENT_MODE ?? "").trim().toLowerCase() ===
  "required"
    ? "required"
    : "deferred";

export const REGISTRATION_CONFIG = {
  scriptUrl: (process.env.NEXT_PUBLIC_REGISTRATION_SCRIPT_URL ?? "").trim(),
  sharedToken: (process.env.NEXT_PUBLIC_REGISTRATION_TOKEN ?? "").trim(),
  paymentMode: PAYMENT_MODE,
  isPaymentDeferred: PAYMENT_MODE === "deferred",
  paymentLinkUrl:
    (process.env.NEXT_PUBLIC_PAYMENT_LINK_URL ?? "").trim() ||
    TEMPORARY_PAYMENT_LINK,
  whatsappGroupUrl:
    "https://chat.whatsapp.com/JKOzyfNJech3YB8Zh51tOt?s=qt&p=a&iam=2",
  whatsappGroupQrUrl: "/whatsapp-group-qr.jpg",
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
  maxTeamSize: 5,
  minSubmitDelayMs: 3000,
  yearOptions: ["1st", "2nd", "3rd", "4th", "Other"] as const,
  contextStrip:
    "SPARKON 2K26 | 21 & 22 December 2026 | KAHE, Coimbatore | Events & Project Expo",
  closingDateText: "Online & On-Spot Registrations Open",
  consentLabel:
    "I confirm all participants listed have read the SPARKON 2K26 Official Rulebook (v1.2), agreed to participate in only this 1 event, and entered accurate information.",
  successSessionKey: "sparkon_2k26_registration_receipt_v4",
} as const;
