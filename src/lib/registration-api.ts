import { REGISTRATION_CONFIG } from "./registration-config";
import type {
  PaymentConfirmPayload,
  RegistrationPayload,
} from "./registration-validation";

export interface RegistrationStatusResponse {
  ok: boolean;
  registered?: number;
  capacity?: number;
  spotsLeft?: number;
  open: boolean;
  reason: "OPEN" | "FULL" | "CLOSED";
  fullEvents: string[];
  deadlineIst?: string;
}

export interface RegistrationSubmitResponse {
  ok: boolean;
  registrationId?: string;
  teamName?: string;
  eventId?: string;
  eventName?: string;
  amountInr?: number;
  transactionId?: string;
  paymentStatus?: string;
  participationType?: string;
  day1EventName?: string;
  day2Expo?: string;
  expoProjectTitle?: string;
  message: string;
  code?: string;
  field?: string;
  fieldErrors?: Record<string, string>;
  registered?: number;
  capacity?: number;
  spotsLeft?: number;
  fullEvents?: string[];
  deduped?: boolean;
}

export type StatusFetchResult =
  | { state: "ready"; data: RegistrationStatusResponse }
  | { state: "unconfigured" }
  | { state: "error"; message: string };

export async function fetchRegistrationStatus(): Promise<StatusFetchResult> {
  const url = REGISTRATION_CONFIG.scriptUrl;
  if (!url) {
    return { state: "unconfigured" };
  }

  try {
    const separator = url.includes("?") ? "&" : "?";
    const res = await fetch(`${url}${separator}_t=${Date.now()}`, {
      method: "GET",
      cache: "no-store",
      redirect: "follow",
    });

    if (!res.ok) {
      return {
        state: "error",
        message: "Unable to verify live spot availability right now.",
      };
    }

    const json = (await res.json()) as Partial<RegistrationStatusResponse>;
    if (typeof json.open !== "boolean") {
      return {
        state: "error",
        message: "Received an unexpected status response from server.",
      };
    }

    const reason: "OPEN" | "FULL" | "CLOSED" =
      json.reason === "FULL" || json.reason === "CLOSED" || json.reason === "OPEN"
        ? json.reason
        : json.open
          ? "OPEN"
          : "CLOSED";

    const fullEvents = Array.isArray(json.fullEvents)
      ? json.fullEvents.filter((item): item is string => typeof item === "string")
      : [];

    return {
      state: "ready",
      data: {
        ok: Boolean(json.ok),
        open: json.open,
        reason,
        fullEvents,
        deadlineIst: json.deadlineIst,
      },
    };
  } catch {
    return {
      state: "error",
      message: "Could not reach registration server to check live spots.",
    };
  }
}

export type HostPaymentMethod = "Cash" | "UPI" | "Online UPI";

export interface HostTeamRecord {
  registrationId: string;
  eventCategory: string;
  eventName: string;
  expoProjectTitle: string;
  teamName: string;
  college: string;
  department: string;
  year: string;
  teamSize: number;
  leaderName: string;
  leaderPhone: string;
  leaderEmail: string;
  members: string[];
  amountInr: number;
  paymentStatus: string;
  paymentRef: string;
  paymentProofUrl: string;
  notes: string;
}

export interface HostListResponse {
  ok: boolean;
  code?: string;
  message?: string;
  syncedAtIst?: string;
  teams?: HostTeamRecord[];
}

export interface HostVerifyResponse {
  ok: boolean;
  code?: string;
  message?: string;
  alreadyVerified?: boolean;
  registrationId?: string;
  amountInr?: number;
  paymentStatus?: string;
  paymentRef?: string;
  notes?: string;
}

async function postToAppsScript<T>(payload: Record<string, unknown>): Promise<T> {
  const url = REGISTRATION_CONFIG.scriptUrl;
  if (!url) {
    return {
      ok: false,
      code: "UNCONFIGURED",
      message:
        "Registration backend URL is not configured yet. Please contact the organizers.",
    } as T;
  }

  try {
    // Google Apps Script Web Apps do not support CORS preflight (OPTIONS) requests.
    // Using "text/plain;charset=utf-8" keeps this a CORS-safelisted simple request
    // (never use "application/json") while still delivering a JSON string in e.postData.contents.
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(payload),
      redirect: "follow",
    });

    const text = await res.text();
    let parsed: T;
    try {
      parsed = JSON.parse(text) as T;
    } catch {
      return {
        ok: false,
        code: "INVALID_RESPONSE",
        message:
          "Server returned an unexpected response. Please try again in a moment.",
      } as T;
    }

    return parsed;
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message:
        "Network error while submitting. Your entered details are preserved — please retry.",
    } as T;
  }
}

export async function submitRegistration(
  payload: RegistrationPayload
): Promise<RegistrationSubmitResponse> {
  return postToAppsScript<RegistrationSubmitResponse>(
    payload as unknown as Record<string, unknown>
  );
}

export async function submitPaymentConfirmation(
  payload: PaymentConfirmPayload
): Promise<RegistrationSubmitResponse> {
  return postToAppsScript<RegistrationSubmitResponse>(
    payload as unknown as Record<string, unknown>
  );
}

export async function fetchHostTeams(hostPin: string): Promise<HostListResponse> {
  return postToAppsScript<HostListResponse>({
    token: REGISTRATION_CONFIG.sharedToken,
    action: "host_list",
    hostPin: hostPin.trim(),
  });
}

export async function verifyHostPayment(params: {
  hostPin: string;
  registrationId: string;
  paymentMethod: HostPaymentMethod;
  amountInr?: number;
  referenceNote?: string;
  hostName?: string;
  undo?: boolean;
}): Promise<HostVerifyResponse> {
  const body: Record<string, unknown> = {
    token: REGISTRATION_CONFIG.sharedToken,
    action: "host_verify",
    hostPin: params.hostPin.trim(),
    registrationId: params.registrationId,
    paymentMethod: params.paymentMethod,
    referenceNote: params.referenceNote?.trim() ?? "",
    hostName: params.hostName?.trim() ?? "",
    undo: Boolean(params.undo),
  };
  if (typeof params.amountInr === "number" && Number.isFinite(params.amountInr)) {
    body.amountInr = Math.round(params.amountInr);
  }
  return postToAppsScript<HostVerifyResponse>(body);
}
