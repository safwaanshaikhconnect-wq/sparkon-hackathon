import { REGISTRATION_CONFIG } from "./registration-config";

export type YearOfStudy = (typeof REGISTRATION_CONFIG.yearOptions)[number];
export type RotaractorChoice = "yes" | "no" | "";

export interface PersonInput {
  fullName: string;
  phone: string;
  email: string;
}

export interface MemberEntry extends PersonInput {
  id: string;
}

export interface RegistrationFormData {
  teamName: string;
  isRotaractor: RotaractorChoice;
  rotaractClubName: string;
  college: string;
  department: string;
  yearOfStudy: YearOfStudy | "";
  leader: PersonInput;
  members: MemberEntry[];
  consent: boolean;
}

export type FieldErrors = Record<string, string>;

export interface RegistrationPayload {
  token: string;
  submissionKey: string;
  elapsedMs: number;
  honeypot: string;
  teamName: string;
  rotaractor: "Yes" | "No";
  rotaractClubName: string;
  college: string;
  department: string;
  yearOfStudy: YearOfStudy;
  teamSize: number;
  leader: PersonInput;
  members: PersonInput[];
  consent: boolean;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INDIAN_PHONE_RE = /^(?:\+91)?([6-9]\d{9})$/;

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

function validateName(label: string, raw: string, maxLen = 80): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length < 2) return `${label} must be at least 2 characters.`;
  if (trimmed.length > maxLen) return `${label} must be ${maxLen} characters or less.`;
  return undefined;
}

export function validateRegistrationForm(data: RegistrationFormData): FieldErrors {
  const errors: FieldErrors = {};

  const teamTrimmed = data.teamName.trim();
  if (!teamTrimmed) {
    errors.teamName = "Team name is required.";
  } else if (teamTrimmed.length < 3 || teamTrimmed.length > 40) {
    errors.teamName = "Team name must be between 3 and 40 characters.";
  }

  if (data.isRotaractor !== "yes" && data.isRotaractor !== "no") {
    errors.isRotaractor = "Please select Yes or No.";
  }

  if (data.isRotaractor === "yes") {
    const clubTrimmed = data.rotaractClubName.trim();
    if (!clubTrimmed) {
      errors.rotaractClubName = "Rotaract club name is required.";
    } else if (clubTrimmed.length < 2 || clubTrimmed.length > 100) {
      errors.rotaractClubName = "Rotaract club name must be 2 to 100 characters.";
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

  const teamSize = data.members.length + 1;
  if (
    teamSize < REGISTRATION_CONFIG.minTeamSize ||
    teamSize > REGISTRATION_CONFIG.maxTeamSize
  ) {
    errors.teamSize = "Team size must be between 2 and 4 members.";
  }

  const leaderNameErr = validateName("Team leader name", data.leader.fullName);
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
        errors[k] = "Duplicate email within the team. Each member needs a unique email.";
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

  if (!data.consent) {
    errors.consent =
      "You must confirm all team members agreed to participate and details are accurate.";
  }

  return errors;
}

export function validateField(
  fieldKey: string,
  data: RegistrationFormData
): string | undefined {
  const allErrors = validateRegistrationForm(data);
  return allErrors[fieldKey];
}

export function getOrderedFieldKeys(memberCount: number): string[] {
  const keys = [
    "teamName",
    "isRotaractor",
    "rotaractClubName",
    "college",
    "department",
    "yearOfStudy",
    "teamSize",
    "leader.fullName",
    "leader.phone",
    "leader.email",
  ];
  for (let i = 0; i < memberCount; i++) {
    keys.push(`members.${i}.fullName`, `members.${i}.phone`, `members.${i}.email`);
  }
  keys.push("consent");
  return keys;
}

export function buildSubmissionPayload(
  data: RegistrationFormData,
  meta: {
    token: string;
    submissionKey: string;
    elapsedMs: number;
    honeypot: string;
  }
): RegistrationPayload {
  const isRot = data.isRotaractor === "yes";
  return {
    token: meta.token,
    submissionKey: meta.submissionKey,
    elapsedMs: meta.elapsedMs,
    honeypot: meta.honeypot,
    teamName: data.teamName.trim(),
    rotaractor: isRot ? "Yes" : "No",
    rotaractClubName: isRot ? data.rotaractClubName.trim() : "",
    college: data.college.trim(),
    department: data.department.trim(),
    yearOfStudy: (data.yearOfStudy || "1st") as YearOfStudy,
    teamSize: data.members.length + 1,
    leader: {
      fullName: data.leader.fullName.trim(),
      phone: normalizeIndianPhone(data.leader.phone) ?? data.leader.phone.trim(),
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
