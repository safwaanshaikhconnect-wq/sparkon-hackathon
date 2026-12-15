import { REGISTRATION_CONFIG } from "./registration-config";
import type {
  PaymentConfirmPayload,
  RegistrationPayload,
} from "./registration-validation";

export interface RegistrationStatusResponse {
  ok: boolean;
  registered: number;
  capacity: number;
  spotsLeft: number;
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
    if (
      typeof json.registered !== "number" ||
      typeof json.capacity !== "number" ||
      typeof json.open !== "boolean"
    ) {
      return {
        state: "error",
        message: "Received an unexpected status response from server.",
      };
    }

    const spotsLeft =
      typeof json.spotsLeft === "number"
        ? json.spotsLeft
        : Math.max(0, json.capacity - json.registered);

    const reason: "OPEN" | "FULL" | "CLOSED" =
      json.reason === "FULL" || json.reason === "CLOSED" || json.reason === "OPEN"
        ? json.reason
        : json.open
          ? "OPEN"
          : spotsLeft <= 0
            ? "FULL"
            : "CLOSED";

    const fullEvents = Array.isArray(json.fullEvents)
      ? json.fullEvents.filter((item): item is string => typeof item === "string")
      : [];

    return {
      state: "ready",
      data: {
        ok: Boolean(json.ok),
        registered: json.registered,
        capacity: json.capacity,
        spotsLeft,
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

async function postToAppsScript(
  payload: RegistrationPayload | PaymentConfirmPayload
): Promise<RegistrationSubmitResponse> {
  const url = REGISTRATION_CONFIG.scriptUrl;
  if (!url) {
    return {
      ok: false,
      code: "UNCONFIGURED",
      message:
        "Registration backend URL is not configured yet. Please contact the organizers.",
    };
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
    let parsed: RegistrationSubmitResponse;
    try {
      parsed = JSON.parse(text) as RegistrationSubmitResponse;
    } catch {
      return {
        ok: false,
        code: "INVALID_RESPONSE",
        message:
          "Server returned an unexpected response. Please try again in a moment.",
      };
    }

    return parsed;
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message:
        "Network error while submitting. Your entered details are preserved — please retry.",
    };
  }
}

export async function submitRegistration(
  payload: RegistrationPayload
): Promise<RegistrationSubmitResponse> {
  return postToAppsScript(payload);
}

export async function submitPaymentConfirmation(
  payload: PaymentConfirmPayload
): Promise<RegistrationSubmitResponse> {
  return postToAppsScript(payload);
}
