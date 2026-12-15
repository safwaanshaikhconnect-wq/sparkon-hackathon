import {
  EVENT_MAP,
  getFeePerPersonInr,
  REGISTRATION_CONFIG,
  type EventId,
  type EventSelection,
  type PaymentMode,
  type RegistrationEventCategory,
} from "./registration-config";

export type YearOfStudy = (typeof REGISTRATION_CONFIG.yearOptions)[number];
export type RotaractorChoice = "yes" | "no" | "";
export type PaymentMimeType = "image/jpeg" | "image/png";

export interface PersonInput {
  fullName: string;
  phone: string;
  email: string;
}

export interface MemberEntry extends PersonInput {
  id: string;
}

export interface PaymentProofInput {
  fileName: string;
  mimeType: PaymentMimeType;
  base64: string;
  dataUrl: string;
  sizeBytes: number;
}

export interface RegistrationFormData {
  eventId: EventSelection;
  expoProjectTitle: string;
  teamName: string;
  isRotaractor: RotaractorChoice;
  rotaractClubName: string;
  college: string;
  department: string;
  yearOfStudy: YearOfStudy | "";
  leader: PersonInput;
  members: MemberEntry[];
  transactionId: string;
  paymentProof: PaymentProofInput | null;
  consent: boolean;
}

export type FieldErrors = Record<string, string>;

export interface RegistrationPayload {
  action: "register";
  paymentMode: PaymentMode;
  token: string;
  submissionKey: string;
  elapsedMs: number;
  honeypot: string;
  eventId: EventId;
  eventName: string;
  eventCategory: RegistrationEventCategory;
  expoProjectTitle: string;
  teamName: string;
  rotaractor: "Yes" | "No";
  rotaractClubName: string;
  college: string;
  department: string;
  yearOfStudy: YearOfStudy;
  teamSize: number;
  feePerPerson: number;
  totalAmountInr: number;
  transactionId: string;
  paymentProof: {
    fileName: string;
    mimeType: PaymentMimeType;
    base64: string;
  } | null;
  leader: PersonInput;
  members: PersonInput[];
  consent: boolean;
}

export interface PaymentConfirmFormData {
  registrationId: string;
  leaderEmail: string;
  transactionId: string;
  paymentProof: PaymentProofInput | null;
}

export interface PaymentConfirmPayload {
  action: "confirm_payment";
  token: string;
  elapsedMs: number;
  honeypot: string;
  registrationId: string;
  leaderEmail: string;
  transactionId: string;
  paymentProof: {
    fileName: string;
    mimeType: PaymentMimeType;
    base64: string;
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INDIAN_PHONE_RE = /^(?:\+91)?([6-9]\d{9})$/;
const TRANSACTION_ID_RE = /^[A-Za-z0-9\-_/]{6,64}$/;
const REGISTRATION_ID_RE = /^SPK-\d{4,}$/i;

export function isValidEventId(val: string): val is EventId {
  return Object.prototype.hasOwnProperty.call(EVENT_MAP, val);
}

export function getAllowedTeamSizeBounds(
  eventId: EventSelection
): { min: number; max: number } {
  if (isValidEventId(eventId)) {
    const meta = EVENT_MAP[eventId];
    return { min: meta.minTeamSize, max: meta.maxTeamSize };
  }
  return {
    min: REGISTRATION_CONFIG.minTeamSize,
    max: REGISTRATION_CONFIG.maxTeamSize,
  };
}

export function normalizeIndianPhone(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s()-]/g, "");
  const match = INDIAN_PHONE_RE.exec(cleaned);
  return match ? match[1] : null;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  return EMAIL_RE.test(raw.trim());
}

export function normalizeTransactionId(raw: string): string {
  return raw.trim().replace(/\s+/g, "");
}

export function normalizeRegistrationId(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isMemberFilled(member: PersonInput): boolean {
  return (
    member.fullName.trim().length > 0 ||
    member.phone.trim().length > 0 ||
    member.email.trim().length > 0
  );
}

export function createEmptyMember(id: string): MemberEntry {
  return { id, fullName: "", phone: "", email: "" };
}

function validateName(
  label: string,
  raw: string,
  maxLen = 80
): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length < 2) return `${label} must be at least 2 characters.`;
  if (trimmed.length > maxLen)
    return `${label} must be ${maxLen} characters or less.`;
  return undefined;
}

function validatePaymentFields(
  transactionId: string,
  paymentProof: PaymentProofInput | null
): FieldErrors {
  const errors: FieldErrors = {};
  const txnNorm = normalizeTransactionId(transactionId);
  if (!txnNorm) {
    errors.transactionId = "Transaction ID / UTR number is required.";
  } else if (!TRANSACTION_ID_RE.test(txnNorm)) {
    errors.transactionId =
      "Enter a valid Transaction ID (6–64 letters, numbers, -, _, or /).";
  }

  if (!paymentProof || !paymentProof.base64) {
    errors.paymentProof = "Please upload your payment screenshot (JPG or PNG).";
  } else if (
    paymentProof.mimeType !== "image/jpeg" &&
    paymentProof.mimeType !== "image/png"
  ) {
    errors.paymentProof = "Only JPG or PNG screenshots are allowed.";
  }

  return errors;
}

export function validateRegistrationForm(
  data: RegistrationFormData,
  options?: { requirePayment?: boolean }
): FieldErrors {
  const errors: FieldErrors = {};
  const requirePayment =
    options?.requirePayment ?? REGISTRATION_CONFIG.paymentMode === "required";

  if (!data.eventId || !isValidEventId(data.eventId)) {
    errors.eventId =
      "Please select one event (either a Day 1 competition or the Day 2 Expo).";
  }

  const isExpo = data.eventId === "expo";

  if (isExpo) {
    const proj = data.expoProjectTitle.trim();
    if (!proj) {
      errors.expoProjectTitle =
        "Expo project / working model title is required.";
    } else if (proj.length < 3 || proj.length > 100) {
      errors.expoProjectTitle =
        "Project title must be between 3 and 100 characters.";
    }
  }

  const bounds = getAllowedTeamSizeBounds(data.eventId);
  const teamSize = data.members.length + 1;

  if (teamSize < bounds.min || teamSize > bounds.max) {
    errors.teamSize =
      bounds.min === bounds.max
        ? `This event requires ${bounds.min} ${
            bounds.min === 1 ? "participant (Solo)" : "members"
          }.`
        : `This event allows ${bounds.min} to ${bounds.max} participants.`;
  }

  const teamTrimmed = data.teamName.trim();
  if (teamSize >= 2) {
    if (!teamTrimmed) {
      errors.teamName = "Team name is required for teams of 2 or more.";
    } else if (teamTrimmed.length < 3 || teamTrimmed.length > 40) {
      errors.teamName = "Team name must be between 3 and 40 characters.";
    }
  } else if (
    teamTrimmed.length > 0 &&
    (teamTrimmed.length < 3 || teamTrimmed.length > 40)
  ) {
    errors.teamName =
      "If provided, team / alias name must be between 3 and 40 characters.";
  }

  if (data.isRotaractor !== "yes" && data.isRotaractor !== "no") {
    errors.isRotaractor = "Please select Yes or No.";
  }

  if (data.isRotaractor === "yes") {
    const clubTrimmed = data.rotaractClubName.trim();
    if (!clubTrimmed) {
      errors.rotaractClubName = "Rotaract club name is required.";
    } else if (clubTrimmed.length < 2 || clubTrimmed.length > 100) {
      errors.rotaractClubName =
        "Rotaract club name must be 2 to 100 characters.";
    }
  }

  const collegeErr = validateName("College / Institution", data.college, 120);
  if (collegeErr) errors.college = collegeErr;

  const deptErr = validateName("Department", data.department, 100);
  if (deptErr) errors.department = deptErr;

  if (
    !data.yearOfStudy ||
    !REGISTRATION_CONFIG.yearOptions.includes(data.yearOfStudy)
  ) {
    errors.yearOfStudy = "Please select your year of study.";
  }

  const primaryLabel =
    teamSize === 1 ? "Participant name" : "Team leader name";
  const leaderNameErr = validateName(primaryLabel, data.leader.fullName);
  if (leaderNameErr) errors["leader.fullName"] = leaderNameErr;

  const leaderPhone = normalizeIndianPhone(data.leader.phone);
  if (!data.leader.phone.trim()) {
    errors["leader.phone"] = "Contact number is required.";
  } else if (!leaderPhone) {
    errors["leader.phone"] =
      "Enter a valid 10-digit Indian mobile number (optional +91).";
  }

  if (!data.leader.email.trim()) {
    errors["leader.email"] = "Email address is required.";
  } else if (!isValidEmail(data.leader.email)) {
    errors["leader.email"] = "Enter a valid email address.";
  }

  data.members.forEach((member, idx) => {
    const labelPrefix = `Member ${idx + 2}`;
    const nameErr = validateName(`${labelPrefix} name`, member.fullName);
    if (nameErr) errors[`members.${idx}.fullName`] = nameErr;

    const memberPhone = normalizeIndianPhone(member.phone);
    if (!member.phone.trim()) {
      errors[`members.${idx}.phone`] = "Contact number is required.";
    } else if (!memberPhone) {
      errors[`members.${idx}.phone`] =
        "Enter a valid 10-digit Indian mobile number (optional +91).";
    }

    if (!member.email.trim()) {
      errors[`members.${idx}.email`] = "Email address is required.";
    } else if (!isValidEmail(member.email)) {
      errors[`members.${idx}.email`] = "Enter a valid email address.";
    }
  });

  // Cross-team duplicate email detection
  const emailOwners = new Map<string, string[]>();
  const addEmail = (key: string, raw: string) => {
    if (!isValidEmail(raw)) return;
    const norm = normalizeEmail(raw);
    const list = emailOwners.get(norm) ?? [];
    list.push(key);
    emailOwners.set(norm, list);
  };
  addEmail("leader.email", data.leader.email);
  data.members.forEach((m, idx) => addEmail(`members.${idx}.email`, m.email));

  for (const keys of emailOwners.values()) {
    if (keys.length > 1) {
      for (const k of keys) {
        errors[k] =
          "Duplicate email within the team. Each member needs a unique email.";
      }
    }
  }

  // Cross-team duplicate phone detection
  const phoneOwners = new Map<string, string[]>();
  const addPhone = (key: string, raw: string) => {
    const norm = normalizeIndianPhone(raw);
    if (!norm) return;
    const list = phoneOwners.get(norm) ?? [];
    list.push(key);
    phoneOwners.set(norm, list);
  };
  addPhone("leader.phone", data.leader.phone);
  data.members.forEach((m, idx) => addPhone(`members.${idx}.phone`, m.phone));

  for (const keys of phoneOwners.values()) {
    if (keys.length > 1) {
      for (const k of keys) {
        errors[k] =
          "Duplicate contact number within the team. Each member needs a unique number.";
      }
    }
  }

  const hasPartialPayment =
    normalizeTransactionId(data.transactionId).length > 0 ||
    data.paymentProof !== null;

  if (requirePayment || hasPartialPayment) {
    Object.assign(
      errors,
      validatePaymentFields(data.transactionId, data.paymentProof)
    );
  }

  if (!data.consent) {
    errors.consent =
      "You must confirm participant agreement and information accuracy.";
  }

  return errors;
}

export function validatePaymentConfirmForm(
  data: PaymentConfirmFormData
): FieldErrors {
  const errors: FieldErrors = {};

  const regId = normalizeRegistrationId(data.registrationId);
  if (!regId) {
    errors.registrationId = "Registration ID is required (e.g. SPK-0001).";
  } else if (!REGISTRATION_ID_RE.test(regId)) {
    errors.registrationId =
      "Enter a valid Registration ID like SPK-0001 from your confirmation.";
  }

  if (!data.leaderEmail.trim()) {
    errors.leaderEmail = "Registered email address is required.";
  } else if (!isValidEmail(data.leaderEmail)) {
    errors.leaderEmail = "Enter a valid email address.";
  }

  Object.assign(
    errors,
    validatePaymentFields(data.transactionId, data.paymentProof)
  );

  return errors;
}

export function getOrderedFieldKeys(memberCount: number): string[] {
  const keys = [
    "eventId",
    "leader.fullName",
    "leader.phone",
    "leader.email",
    "college",
    "department",
    "yearOfStudy",
    "isRotaractor",
    "rotaractClubName",
    "teamName",
    "teamSize",
  ];
  for (let i = 0; i < memberCount; i++) {
    keys.push(
      `members.${i}.fullName`,
      `members.${i}.phone`,
      `members.${i}.email`
    );
  }
  keys.push("expoProjectTitle", "transactionId", "paymentProof", "consent");
  return keys;
}

export function buildSubmissionPayload(
  data: RegistrationFormData,
  meta: {
    token: string;
    submissionKey: string;
    elapsedMs: number;
    honeypot: string;
  },
  options?: { requirePayment?: boolean }
): RegistrationPayload {
  const requirePayment =
    options?.requirePayment ?? REGISTRATION_CONFIG.paymentMode === "required";
  const isRot = data.isRotaractor === "yes";
  const eventId: EventId = isValidEventId(data.eventId)
    ? data.eventId
    : "hackathon";
  const eventMeta = EVENT_MAP[eventId];
  const isExpo = eventId === "expo";

  const teamSize = data.members.length + 1;
  const rawTeam = data.teamName.trim();
  const normalizedTeamName =
    rawTeam || (teamSize === 1 ? `Solo — ${data.leader.fullName.trim()}` : "");
  const feePerPerson = getFeePerPersonInr(eventId);

  const includePayment = requirePayment || data.paymentProof !== null;

  return {
    action: "register",
    paymentMode: requirePayment ? "required" : "deferred",
    token: meta.token,
    submissionKey: meta.submissionKey,
    elapsedMs: meta.elapsedMs,
    honeypot: meta.honeypot,
    eventId,
    eventName: eventMeta.title,
    eventCategory: eventMeta.sheetCategory,
    expoProjectTitle: isExpo ? data.expoProjectTitle.trim() : "",
    teamName: normalizedTeamName,
    rotaractor: isRot ? "Yes" : "No",
    rotaractClubName: isRot ? data.rotaractClubName.trim() : "",
    college: data.college.trim(),
    department: data.department.trim(),
    yearOfStudy: (data.yearOfStudy || "1st") as YearOfStudy,
    teamSize,
    feePerPerson,
    totalAmountInr: teamSize * feePerPerson,
    transactionId: includePayment
      ? normalizeTransactionId(data.transactionId)
      : "",
    paymentProof:
      includePayment && data.paymentProof
        ? {
            fileName: data.paymentProof.fileName,
            mimeType: data.paymentProof.mimeType,
            base64: data.paymentProof.base64,
          }
        : null,
    leader: {
      fullName: data.leader.fullName.trim(),
      phone:
        normalizeIndianPhone(data.leader.phone) ?? data.leader.phone.trim(),
      email: normalizeEmail(data.leader.email),
    },
    members: data.members.map((m) => ({
      fullName: m.fullName.trim(),
      phone: normalizeIndianPhone(m.phone) ?? m.phone.trim(),
      email: normalizeEmail(m.email),
    })),
    consent: Boolean(data.consent),
  };
}

export function buildPaymentConfirmPayload(
  data: PaymentConfirmFormData,
  meta: {
    token: string;
    elapsedMs: number;
    honeypot: string;
  }
): PaymentConfirmPayload {
  return {
    action: "confirm_payment",
    token: meta.token,
    elapsedMs: meta.elapsedMs,
    honeypot: meta.honeypot,
    registrationId: normalizeRegistrationId(data.registrationId),
    leaderEmail: normalizeEmail(data.leaderEmail),
    transactionId: normalizeTransactionId(data.transactionId),
    paymentProof: data.paymentProof
      ? {
          fileName: data.paymentProof.fileName,
          mimeType: data.paymentProof.mimeType,
          base64: data.paymentProof.base64,
        }
      : {
          fileName: "",
          mimeType: "image/jpeg",
          base64: "",
        },
  };
}
