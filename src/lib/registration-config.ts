const parsedFallback = Number.parseInt(
  process.env.NEXT_PUBLIC_REGISTRATION_CAPACITY_FALLBACK ?? "",
  10
);

export const REGISTRATION_CONFIG = {
  scriptUrl: (process.env.NEXT_PUBLIC_REGISTRATION_SCRIPT_URL ?? "").trim(),
  sharedToken: (process.env.NEXT_PUBLIC_REGISTRATION_TOKEN ?? "").trim(),
  capacityFallback:
    Number.isFinite(parsedFallback) && parsedFallback > 0 ? parsedFallback : 30,
  minTeamSize: 2,
  maxTeamSize: 4,
  lowSpotsThreshold: 5,
  minSubmitDelayMs: 3000,
  yearOptions: ["1st", "2nd", "3rd", "4th", "Other"] as const,
  contextStrip:
    "Sparkon | 14 December 2026 | KAHE, Coimbatore | Theme: Sustainable Development Goals",
  closingDateText: "Registration closes 12 December",
  consentLabel:
    "I confirm all team members have agreed to participate and the information provided is accurate.",
  successSessionKey: "sparkon_registration_receipt_v1",
} as const;
