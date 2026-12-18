"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  ImageIcon,
  Lock,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  CLOSED_EVENTS,
  DAY1_EVENTS,
  EVENT_MAP,
  EXPO_META,
  getFeePerPersonInr,
  isEventClosed,
  REGISTRATION_CONFIG,
  type EventId,
  type EventSelection,
  type RegistrationEventMeta,
} from "@/lib/registration-config";
import {
  buildSubmissionPayload,
  createEmptyMember,
  getAllowedTeamSizeBounds,
  getOrderedFieldKeys,
  isMemberFilled,
  isValidEventId,
  validateRegistrationForm,
  type FieldErrors,
  type MemberEntry,
  type RegistrationFormData,
  type RotaractorChoice,
  type YearOfStudy,
} from "@/lib/registration-validation";
import {
  fetchRegistrationStatus,
  submitRegistration,
  type StatusFetchResult,
} from "@/lib/registration-api";
import { KineticButton } from "@/components/shared/KineticButton";
import { RulebookDownloadButton } from "@/components/shared/RulebookDownloadButton";
import { DiscardConfirmModal } from "@/components/register/DiscardConfirmModal";
import { processPaymentScreenshot } from "@/lib/payment-image";

interface SuccessReceipt {
  registrationId: string;
  teamName: string;
  participationSummary: string;
  transactionId: string;
  totalAmountInr: number;
  paymentStatus: "Awaiting Payment" | "Pending Verification";
}

type PendingDiscardAction =
  | { type: "remove-index"; index: number; label: string }
  | {
      type: "event-change";
      nextEventId: EventSelection;
      targetSize: number;
      removedLabels: string[];
    };

const INITIAL_FORM: RegistrationFormData = {
  eventId: "",
  expoProjectTitle: "",
  teamName: "",
  isRotaractor: "",
  rotaractClubName: "",
  college: "",
  department: "",
  yearOfStudy: "",
  leader: { fullName: "", phone: "", email: "" },
  members: [],
  transactionId: "",
  paymentProof: null,
  consent: false,
};

function generateSubmissionKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `spk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const INPUT_BASE =
  "w-full rounded-xl border bg-[var(--surface-2)]/80 px-4 py-3 text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)]";

function getInputClass(hasError: boolean): string {
  return `${INPUT_BASE} ${
    hasError
      ? "border-red-400/80 focus:border-red-400"
      : "border-[var(--border)] hover:border-white/25 focus:border-[var(--lime)]"
  }`;
}

type StepId = "event" | "you" | "team" | "expo" | "payment" | "review";

const STEP_LABELS: Record<StepId, string> = {
  event: "Choose event",
  you: "Your details",
  team: "Your team",
  expo: "Expo project",
  payment: "Payment",
  review: "Review & submit",
};

const LABEL_CLASS =
  "block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2";

function stepOfKey(key: string, steps: StepId[]): StepId {
  let s: StepId = "review";
  if (key === "eventId") s = "event";
  else if (
    key.startsWith("leader.") ||
    [
      "college",
      "department",
      "yearOfStudy",
      "isRotaractor",
      "rotaractClubName",
    ].includes(key)
  ) {
    s = "you";
  } else if (
    key === "teamName" ||
    key === "teamSize" ||
    key.startsWith("members.")
  ) {
    s = "team";
  } else if (key === "expoProjectTitle") {
    s = "expo";
  } else if (key === "transactionId" || key === "paymentProof") {
    s = "payment";
  }

  if (steps.includes(s)) return s;
  return s === "team" ? "event" : "review";
}

function scrollBehavior(): ScrollBehavior {
  return typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error?: string;
  hint?: string;
  type?: string;
  inputMode?: "text" | "tel" | "email" | "numeric";
  placeholder?: string;
  autoComplete?: string;
  maxLength?: number;
  inputRef?: (el: HTMLInputElement | null) => void;
}

function TextField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  type = "text",
  inputMode,
  placeholder,
  autoComplete,
  maxLength,
  inputRef,
}: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>
        {label} <span className="text-[var(--lime)]">*</span>
      </label>
      <input
        id={id}
        ref={inputRef}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${id}-error` : hint ? `${id}-hint` : undefined
        }
        className={getInputClass(Boolean(error))}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[11px] text-[var(--muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function cardClass(active: boolean): string {
  return `w-full text-left rounded-xl border p-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)] cursor-pointer ${
    active
      ? "border-[var(--lime)] bg-[var(--lime)]/10"
      : "border-[var(--border)] bg-[var(--surface-2)]/60 hover:border-white/30"
  }`;
}

export function RegistrationPageClient() {
  const pageRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const proofInputRef = useRef<HTMLInputElement>(null);
  const memberSeqRef = useRef(2);
  const loadedAtRef = useRef<number>(Date.now());
  const submissionKeyRef = useRef<string | null>(null);
  const fieldRefs = useRef<Record<string, HTMLElement | null>>({});

  const [formData, setFormData] = useState<RegistrationFormData>(INITIAL_FORM);
  const [honeypot, setHoneypot] = useState("");
  const [step, setStep] = useState<StepId>("event");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [proofUploadError, setProofUploadError] = useState<string | null>(null);
  const [isProcessingProof, setIsProcessingProof] = useState(false);
  const [bannerError, setBannerError] = useState<{
    message: string;
    canRetry: boolean;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingDiscard, setPendingDiscard] =
    useState<PendingDiscardAction | null>(null);

  const [statusState, setStatusState] = useState<
    | { kind: "loading" }
    | {
        kind: "ready";
        open: boolean;
        reason: "OPEN" | "FULL" | "CLOSED";
        fullEvents: string[];
      }
    | { kind: "unconfigured" }
    | { kind: "error"; message: string }
  >({ kind: "loading" });

  const [receipt, setReceipt] = useState<SuccessReceipt | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const registerFieldRef = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      fieldRefs.current[key] = el;
    },
    []
  );

  // Restore ONLY the saved confirmation receipt across refreshes & handle ?event= prefill
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(
        REGISTRATION_CONFIG.successSessionKey
      );
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SuccessReceipt>;
        if (parsed.registrationId && parsed.teamName) {
          setReceipt({
            registrationId: parsed.registrationId,
            teamName: parsed.teamName,
            participationSummary: parsed.participationSummary ?? "SPARKON 2K26",
            transactionId: parsed.transactionId ?? "",
            totalAmountInr:
              typeof parsed.totalAmountInr === "number"
                ? parsed.totalAmountInr
                : 0,
            paymentStatus:
              parsed.paymentStatus ??
              (parsed.transactionId
                ? "Pending Verification"
                : "Awaiting Payment"),
          });
          return;
        }
      }
    } catch {
      // Ignore storage access errors
    }

    const params = new URLSearchParams(window.location.search);
    const eventParam = params.get("event")?.trim().toLowerCase();
    if (!eventParam || !isValidEventId(eventParam)) return;

    const meta = EVENT_MAP[eventParam];
    if (isEventClosed(eventParam)) {
      setTouched((prev) => ({ ...prev, eventId: true }));
      setServerErrors((prev) => ({
        ...prev,
        eventId: `Registrations for ${meta.title} are now closed. Please choose another event.`,
      }));
      return;
    }

    const initialMembers: MemberEntry[] = [];
    for (let i = 1; i < meta.minTeamSize; i++) {
      initialMembers.push(createEmptyMember(`m-${memberSeqRef.current++}`));
    }
    setFormData((prev) => ({
      ...prev,
      eventId: eventParam,
      members: initialMembers,
    }));
  }, []);

  const loadStatus = useCallback(async () => {
    setStatusState({ kind: "loading" });
    const result: StatusFetchResult = await fetchRegistrationStatus();
    if (result.state === "ready") {
      setStatusState({
        kind: "ready",
        open: result.data.open,
        reason: result.data.reason,
        fullEvents: result.data.fullEvents,
      });
    } else if (result.state === "unconfigured") {
      setStatusState({ kind: "unconfigured" });
    } else {
      setStatusState({ kind: "error", message: result.message });
    }
  }, []);

  useEffect(() => {
    loadedAtRef.current = Date.now();
    void loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        pageRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.65, ease: "power3.out" }
      );
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const isDirty = useMemo(() => {
    if (receipt) return false;
    return (
      formData.eventId !== "" ||
      formData.expoProjectTitle.trim().length > 0 ||
      formData.teamName.trim().length > 0 ||
      formData.isRotaractor !== "" ||
      formData.rotaractClubName.trim().length > 0 ||
      formData.college.trim().length > 0 ||
      formData.department.trim().length > 0 ||
      formData.yearOfStudy !== "" ||
      formData.leader.fullName.trim().length > 0 ||
      formData.leader.phone.trim().length > 0 ||
      formData.leader.email.trim().length > 0 ||
      formData.members.some((m) => isMemberFilled(m)) ||
      formData.transactionId.trim().length > 0 ||
      formData.paymentProof !== null ||
      formData.consent
    );
  }, [formData, receipt]);

  useEffect(() => {
    if (!isDirty) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const bounds = useMemo(
    () => getAllowedTeamSizeBounds(formData.eventId),
    [formData.eventId]
  );

  const isExpo = formData.eventId === "expo";
  const requirePayment = REGISTRATION_CONFIG.paymentMode === "required";

  const steps = useMemo<StepId[]>(() => {
    const list: StepId[] = ["event", "you"];
    if (bounds.max > 1) list.push("team");
    if (isExpo) list.push("expo");
    if (requirePayment) list.push("payment");
    list.push("review");
    return list;
  }, [bounds.max, isExpo, requirePayment]);

  const clientErrors = useMemo(
    () => validateRegistrationForm(formData, { requirePayment }),
    [formData, requirePayment]
  );

  const visibleErrors: FieldErrors = useMemo(() => {
    const out: FieldErrors = {};
    for (const [key, msg] of Object.entries(clientErrors)) {
      if (submitAttempted || touched[key]) {
        out[key] = msg;
      }
    }
    for (const [key, msg] of Object.entries(serverErrors)) {
      out[key] = msg;
    }
    return out;
  }, [clientErrors, serverErrors, submitAttempted, touched]);

  const clearServerField = (key: string) => {
    if (serverErrors[key]) {
      setServerErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (bannerError && !bannerError.canRetry) {
      setBannerError(null);
    }
    if (Object.keys(serverErrors).length > 0) {
      submissionKeyRef.current = null;
    }
  };

  const markTouched = (key: string) => {
    setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const resizeMembersArray = (
    members: MemberEntry[],
    targetSize: number
  ): MemberEntry[] => {
    const targetCount = Math.max(0, targetSize - 1);
    if (targetCount === members.length) return members;
    if (targetCount > members.length) {
      const added: MemberEntry[] = [];
      for (let i = members.length; i < targetCount; i++) {
        added.push(createEmptyMember(`m-${memberSeqRef.current++}`));
      }
      return [...members, ...added];
    }
    return members.slice(0, targetCount);
  };

  const applyEventChange = (nextEventId: EventSelection, targetSize: number) => {
    clearServerField("eventId");
    clearServerField("teamSize");
    clearServerField("expoProjectTitle");
    setFormData((prev) => ({
      ...prev,
      eventId: nextEventId,
      expoProjectTitle: nextEventId === "expo" ? prev.expoProjectTitle : "",
      members: resizeMembersArray(prev.members, targetSize),
    }));
  };

  const fullEvents = useMemo(() => {
    const serverFull =
      statusState.kind === "ready" ? statusState.fullEvents : [];
    return Array.from(new Set([...CLOSED_EVENTS, ...serverFull]));
  }, [statusState]);

  const isEventFull = useCallback(
    (id: EventSelection): boolean => Boolean(id && fullEvents.includes(id)),
    [fullEvents]
  );

  const getUnavailableEventMessage = useCallback((id: EventId): string => {
    const title = EVENT_MAP[id].title;
    return isEventClosed(id)
      ? `Registrations for ${title} are now closed. Please choose another event.`
      : `Maximum registrations reached for ${title}. Please choose another event.`;
  }, []);

  useEffect(() => {
    if (formData.eventId && fullEvents.includes(formData.eventId)) {
      const msg = getUnavailableEventMessage(formData.eventId as EventId);
      setServerErrors((prev) =>
        prev.eventId ? prev : { ...prev, eventId: msg }
      );
    }
  }, [formData.eventId, fullEvents, getUnavailableEventMessage]);

  const handleSelectEvent = (id: EventId) => {
    markTouched("eventId");
    if (isEventFull(id)) {
      setServerErrors((prev) => ({
        ...prev,
        eventId: getUnavailableEventMessage(id),
      }));
      return;
    }
    if (id === formData.eventId) return;

    const nextBounds = getAllowedTeamSizeBounds(id);
    const currentSize = formData.members.length + 1;
    const clampedSize = Math.min(
      Math.max(currentSize, nextBounds.min),
      nextBounds.max
    );

    if (clampedSize < currentSize) {
      const targetMembersCount = clampedSize - 1;
      const toRemove = formData.members.slice(targetMembersCount);
      const filledLabels = toRemove
        .map((m, offset) =>
          isMemberFilled(m) ? `Member ${targetMembersCount + offset + 2}` : null
        )
        .filter((x): x is string => Boolean(x));

      if (filledLabels.length > 0) {
        setPendingDiscard({
          type: "event-change",
          nextEventId: id,
          targetSize: clampedSize,
          removedLabels: filledLabels,
        });
        return;
      }
    }

    applyEventChange(id, clampedSize);
  };

  const handleRotaractorChange = (choice: Exclude<RotaractorChoice, "">) => {
    markTouched("isRotaractor");
    clearServerField("isRotaractor");
    clearServerField("rotaractClubName");
    setFormData((prev) => ({
      ...prev,
      isRotaractor: choice,
      rotaractClubName: choice === "no" ? "" : prev.rotaractClubName,
    }));
    if (choice === "no") {
      setTouched((prev) => {
        const next = { ...prev };
        delete next.rotaractClubName;
        return next;
      });
    }
  };

  const applyTeamResize = (targetSize: number) => {
    clearServerField("teamSize");
    setFormData((prev) => ({
      ...prev,
      members: resizeMembersArray(prev.members, targetSize),
    }));
  };

  const handleAddMember = () => {
    const currentSize = formData.members.length + 1;
    if (currentSize >= bounds.max) return;
    applyTeamResize(currentSize + 1);
  };

  const applyRemoveMemberIndex = (idx: number) => {
    setFormData((prev) => {
      if (prev.members.length + 1 <= bounds.min) {
        return prev;
      }
      return {
        ...prev,
        members: prev.members.filter((_, i) => i !== idx),
      };
    });
    setTouched((prev) => {
      const next: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!k.startsWith("members.")) next[k] = v;
      }
      return next;
    });
    setServerErrors((prev) => {
      const next: FieldErrors = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!k.startsWith("members.")) next[k] = v;
      }
      return next;
    });
  };

  const handleRemoveMember = (idx: number) => {
    if (formData.members.length + 1 <= bounds.min) return;
    const member = formData.members[idx];
    if (member && isMemberFilled(member)) {
      setPendingDiscard({
        type: "remove-index",
        index: idx,
        label: `Member ${idx + 2}`,
      });
      return;
    }
    applyRemoveMemberIndex(idx);
  };

  const focusKeys = (keys: string[]) => {
    const orderedKeys = getOrderedFieldKeys(formData.members.length);
    const firstKey = orderedKeys.find((k) => keys.includes(k)) ?? keys[0];
    if (!firstKey) return;
    const target = fieldRefs.current[firstKey];
    if (target) {
      target.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
      window.setTimeout(() => {
        target.focus({ preventScroll: true });
      }, 150);
    }
  };

  const changeStep = (next: StepId) => {
    setStep(next);
    window.setTimeout(() => {
      topRef.current?.scrollIntoView({
        behavior: scrollBehavior(),
        block: "start",
      });
    }, 30);
  };

  const focusFirstError = (errors: FieldErrors) => {
    const keys = Object.keys(errors);
    if (keys.length === 0) return;
    const targetStep = steps.find((s) =>
      keys.some((k) => stepOfKey(k, steps) === s)
    );
    if (!targetStep) return;
    const stepKeys = keys.filter((k) => stepOfKey(k, steps) === targetStep);
    setTouched((prev) => {
      const next = { ...prev };
      stepKeys.forEach((k) => {
        next[k] = true;
      });
      return next;
    });
    setStep(targetStep);
    window.setTimeout(() => focusKeys(stepKeys), 200);
  };

  const executeSubmit = async () => {
    setSubmitAttempted(true);
    setBannerError(null);
    setServerErrors({});

    if (formData.eventId && isEventFull(formData.eventId)) {
      const msg = getUnavailableEventMessage(formData.eventId as EventId);
      setServerErrors({ eventId: msg });
      focusFirstError({ eventId: msg });
      return;
    }

    const errors = validateRegistrationForm(formData, { requirePayment });
    if (Object.keys(errors).length > 0) {
      focusFirstError(errors);
      return;
    }

    if (!submissionKeyRef.current) {
      submissionKeyRef.current = generateSubmissionKey();
    }

    const elapsedMs = Math.max(0, Date.now() - loadedAtRef.current);
    const payload = buildSubmissionPayload(
      formData,
      {
        token: REGISTRATION_CONFIG.sharedToken,
        submissionKey: submissionKeyRef.current,
        elapsedMs,
        honeypot,
      },
      { requirePayment }
    );

    setIsSubmitting(true);
    const res = await submitRegistration(payload);
    setIsSubmitting(false);

    if (res.ok && res.registrationId) {
      const summary =
        payload.eventId === "expo"
          ? `${payload.eventName} • ${payload.expoProjectTitle} (${payload.teamSize} ${payload.teamSize === 1 ? "member" : "members"})`
          : `${payload.eventCategory}: ${payload.eventName}`;

      const resolvedStatus: "Awaiting Payment" | "Pending Verification" =
        res.paymentStatus === "Pending Verification" ||
        Boolean(payload.transactionId)
          ? "Pending Verification"
          : "Awaiting Payment";

      const savedReceipt: SuccessReceipt = {
        registrationId: res.registrationId,
        teamName: res.teamName ?? payload.teamName,
        participationSummary: summary,
        transactionId: payload.transactionId,
        totalAmountInr: payload.totalAmountInr,
        paymentStatus: resolvedStatus,
      };
      try {
        window.sessionStorage.setItem(
          REGISTRATION_CONFIG.successSessionKey,
          JSON.stringify(savedReceipt)
        );
      } catch {
        // Ignore sessionStorage failures
      }
      setReceipt(savedReceipt);
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
      return;
    }

    if (res.code === "FULL" || res.code === "CLOSED") {
      setStatusState({
        kind: "ready",
        open: false,
        reason: res.code,
        fullEvents: statusState.kind === "ready" ? statusState.fullEvents : [],
      });
      return;
    }

    if (res.code === "EVENT_FULL") {
      const fullId = res.eventId || payload.eventId;
      setStatusState((prev) => {
        const existing = prev.kind === "ready" ? prev.fullEvents : [];
        const merged = Array.from(
          new Set([...existing, ...(res.fullEvents ?? []), fullId])
        ).filter(Boolean);
        if (prev.kind === "ready") {
          return { ...prev, fullEvents: merged };
        }
        return {
          kind: "ready",
          open: true,
          reason: "OPEN",
          fullEvents: merged,
        };
      });
      submissionKeyRef.current = null;
      const msg =
        res.message ||
        "Maximum registrations reached for this event. Please choose another event.";
      setServerErrors({ eventId: msg });
      focusFirstError({ eventId: msg });
      return;
    }

    if (res.fieldErrors && Object.keys(res.fieldErrors).length > 0) {
      setServerErrors(res.fieldErrors);
      focusFirstError(res.fieldErrors);
      return;
    }

    if (res.field) {
      const nextErrs = { [res.field]: res.message };
      setServerErrors(nextErrs);
      focusFirstError(nextErrs);
      return;
    }

    const retryable =
      res.code === "NETWORK_ERROR" ||
      res.code === "BUSY" ||
      res.code === "INVALID_RESPONSE";
    setBannerError({
      message:
        res.message || "Could not complete registration. Please try again.",
      canRetry: retryable,
    });
  };

  const handleCopyId = async () => {
    if (!receipt) return;
    try {
      await navigator.clipboard.writeText(receipt.registrationId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const teamSize = formData.members.length + 1;
  const selectedEventMeta: RegistrationEventMeta | null = isValidEventId(
    formData.eventId
  )
    ? EVENT_MAP[formData.eventId]
    : null;

  const isClosed =
    !receipt && statusState.kind === "ready" && statusState.reason === "CLOSED";
  const isFull =
    !receipt && statusState.kind === "ready" && statusState.reason === "FULL";

  const activeStep: StepId = steps.includes(step) ? step : "event";
  const stepIndex = steps.indexOf(activeStep);
  const isLastStep = activeStep === "review";

  const eventSummary = selectedEventMeta
    ? `${selectedEventMeta.sheetCategory}: ${selectedEventMeta.title}`
    : "Nothing selected yet";

  const validateStep = (id: StepId): boolean => {
    if (id === "event" && formData.eventId && isEventFull(formData.eventId)) {
      const msg = getUnavailableEventMessage(formData.eventId as EventId);
      setTouched((prev) => ({ ...prev, eventId: true }));
      setServerErrors((prev) => ({ ...prev, eventId: msg }));
      focusKeys(["eventId"]);
      return false;
    }
    const errs = validateRegistrationForm(formData, { requirePayment });
    const stepKeys = Object.keys(errs).filter(
      (k) => stepOfKey(k, steps) === id
    );
    if (stepKeys.length === 0) return true;
    setTouched((prev) => {
      const next = { ...prev };
      stepKeys.forEach((k) => {
        next[k] = true;
      });
      return next;
    });
    focusKeys(stepKeys);
    return false;
  };

  const handleNext = () => {
    if (!validateStep(activeStep)) return;
    const nextStep = steps[stepIndex + 1];
    if (nextStep) changeStep(nextStep);
  };

  const handleBack = () => {
    const prevStep = steps[stepIndex - 1];
    if (prevStep) changeStep(prevStep);
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!isLastStep) {
      handleNext();
      return;
    }
    void executeSubmit();
  };

  const err = (key: string) => visibleErrors[key];

  const memberField = (
    idx: number,
    field: "fullName" | "phone" | "email",
    label: string,
    extra: Partial<TextFieldProps>
  ) => {
    const key = `members.${idx}.${field}`;
    return (
      <TextField
        id={key}
        label={label}
        value={formData.members[idx][field]}
        onChange={(val) => {
          clearServerField(key);
          setFormData((prev) => ({
            ...prev,
            members: prev.members.map((m, i) =>
              i === idx ? { ...m, [field]: val } : m
            ),
          }));
        }}
        onBlur={() => markTouched(key)}
        error={err(key)}
        inputRef={registerFieldRef(key)}
        {...extra}
      />
    );
  };

  const leaderField = (
    field: "fullName" | "phone" | "email",
    label: string,
    extra: Partial<TextFieldProps>
  ) => {
    const key = `leader.${field}`;
    return (
      <TextField
        id={key}
        label={label}
        value={formData.leader[field]}
        onChange={(val) => {
          clearServerField(key);
          setFormData((prev) => ({
            ...prev,
            leader: { ...prev.leader, [field]: val },
          }));
        }}
        onBlur={() => markTouched(key)}
        error={err(key)}
        inputRef={registerFieldRef(key)}
        {...extra}
      />
    );
  };

  const feePerPersonInr = getFeePerPersonInr(formData.eventId);
  const totalAmountInr = teamSize * feePerPersonInr;

  const handleProofFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofUploadError(null);
    clearServerField("paymentProof");
    markTouched("paymentProof");
    setIsProcessingProof(true);
    try {
      const processed = await processPaymentScreenshot(file);
      setFormData((prev) => ({ ...prev, paymentProof: processed }));
    } catch (uploadErr) {
      setProofUploadError(
        uploadErr instanceof Error
          ? uploadErr.message
          : "Could not process the selected image."
      );
      setFormData((prev) => ({ ...prev, paymentProof: null }));
      if (proofInputRef.current) {
        proofInputRef.current.value = "";
      }
    } finally {
      setIsProcessingProof(false);
    }
  };

  const handleRemoveProof = () => {
    setProofUploadError(null);
    clearServerField("paymentProof");
    markTouched("paymentProof");
    setFormData((prev) => ({ ...prev, paymentProof: null }));
    if (proofInputRef.current) {
      proofInputRef.current.value = "";
    }
  };

  const reviewRows: { label: string; value: string; step?: StepId }[] = [
    { label: "Event", value: eventSummary, step: "event" },
    {
      label: "Contact",
      value: `${formData.leader.fullName.trim()} • ${formData.leader.phone.trim()} • ${formData.leader.email.trim()}`,
      step: "you",
    },
    {
      label: "College",
      value: `${formData.college.trim()} • ${formData.department.trim()} • ${formData.yearOfStudy || "-"} year`,
      step: "you",
    },
    {
      label: "Rotaractor",
      value:
        formData.isRotaractor === "yes"
          ? `Yes — ${formData.rotaractClubName.trim()}`
          : "No",
      step: "you",
    },
  ];
  if (formData.members.length > 0) {
    reviewRows.push({
      label: `Team${formData.teamName.trim() ? `: ${formData.teamName.trim()}` : ""}`,
      value: [
        formData.leader.fullName.trim(),
        ...formData.members.map((m) => m.fullName.trim()),
      ]
        .filter(Boolean)
        .join(", "),
      step: "team",
    });
  }
  if (isExpo) {
    reviewRows.push({
      label: "Expo project",
      value: `${formData.expoProjectTitle.trim()} (${teamSize} ${teamSize === 1 ? "member" : "members"})`,
      step: "expo",
    });
  }
  if (requirePayment) {
    reviewRows.push({
      label: "Payment",
      value: `₹${totalAmountInr} • Txn ID: ${formData.transactionId.trim()} • ${formData.paymentProof?.fileName ?? "No screenshot"}`,
      step: "payment",
    });
  } else {
    reviewRows.push({
      label: "Registration fee",
      value: `₹${totalAmountInr} (₹${feePerPersonInr} × ${teamSize}) • Payment link will be sent via email & WhatsApp`,
    });
  }

  const technical = DAY1_EVENTS.filter((e) => e.category === "Technical");
  const nonTechnical = DAY1_EVENTS.filter(
    (e) => e.category === "Non-Technical"
  );

  const renderEventCard = (ev: RegistrationEventMeta) => {
    const eventClosed = isEventClosed(ev.id);
    const eventFull = isEventFull(ev.id);
    const active = !eventFull && formData.eventId === ev.id;
    return (
      <button
        key={ev.id}
        type="button"
        role="radio"
        aria-checked={active}
        aria-disabled={eventFull}
        disabled={eventFull}
        onClick={() => handleSelectEvent(ev.id)}
        className={
          eventFull
            ? "w-full text-left rounded-xl border border-red-400/35 bg-red-500/5 p-4 opacity-75 cursor-not-allowed focus:outline-none"
            : cardClass(active)
        }
      >
        <div className="flex items-start justify-between gap-2">
          <span className="font-display text-sm font-bold text-[var(--fg)]">
            {ev.title}
          </span>
          {eventFull ? (
            <span className="shrink-0 rounded-full border border-red-400/40 bg-red-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
              {eventClosed ? "Registrations Closed" : "Maximum registrations reached"}
            </span>
          ) : (
            active && (
              <span className="shrink-0 w-5 h-5 rounded-full bg-[var(--lime)] text-[#111111] flex items-center justify-center">
                <Check size={13} />
              </span>
            )
          )}
        </div>
        <p className="mt-1 text-xs text-[var(--muted)]">
          {ev.teamSizeLabel} &bull; {ev.duration}
        </p>
        {eventFull ? (
          <p className="mt-2 text-[11px] leading-relaxed text-red-300/90">
            {eventClosed
              ? "Registrations for this event are now closed."
              : "Maximum registrations reached for this event."}
          </p>
        ) : (
          active && (
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--lime)]/90">
              {ev.highlightRule}
            </p>
          )
        )}
      </button>
    );
  };

  return (
    <div
      ref={pageRef}
      className="relative min-h-screen bg-[var(--bg)] pt-28 sm:pt-32 pb-24 px-4 sm:px-8"
    >
      <div className="max-w-3xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)] hover:text-[var(--lime)] transition-colors mb-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)] rounded"
        >
          <ArrowLeft size={14} />
          <span>Back to Home</span>
        </Link>

        <div className="mb-6">
          <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)] leading-none mb-1">
            COMMON PORTAL &bull; EVENTS &amp; EXPO
          </p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold uppercase tracking-tight text-[var(--fg)]">
            REGISTER
          </h1>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-medium text-[var(--fg)] leading-relaxed">
            {REGISTRATION_CONFIG.contextStrip}
          </p>
          <RulebookDownloadButton
            variant="pill"
            label="Read Official Rulebook (PDF)"
            className="self-start sm:self-auto shrink-0"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/80 px-5 py-3.5 mb-8">
          <div className="flex items-center gap-2.5 flex-wrap">
            {isFull || isClosed ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-red-400/40 bg-red-500/10 px-3.5 py-1 text-xs font-semibold text-red-300">
                <span className="w-2 h-2 rounded-full bg-red-400" />
                <span>{isFull ? "Registrations Full" : "Registrations Closed"}</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-lime)] bg-[var(--lime)]/10 px-3.5 py-1 text-xs font-semibold text-[var(--lime)]">
                <span className="w-2 h-2 rounded-full bg-[var(--lime)] animate-pulse" />
                <span>Limited Seats &bull; Register Early</span>
              </div>
            )}
          </div>

          <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--muted)]">
            <CalendarClock size={14} className="text-[var(--lime)] shrink-0" />
            <span>{REGISTRATION_CONFIG.closingDateText}</span>
          </div>
        </div>

        {/* Success View */}
        {receipt && (
          <section
            aria-label="Registration Confirmation"
            className="rounded-2xl border border-[var(--border-lime)] bg-[var(--surface)] p-7 sm:p-10 text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-[var(--lime)] text-[#111111] flex items-center justify-center mx-auto mb-5 shadow-[0_10px_30px_rgba(200,255,46,0.25)]">
              <CheckCircle2 size={28} />
            </div>

            <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)]">
              You&apos;re in!
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[var(--fg)] mt-1">
              Registration Confirmed
            </h2>

            <div className="mt-7 inline-flex flex-col sm:flex-row items-center gap-3 rounded-2xl border border-[var(--border-lime)] bg-[var(--bg)] px-6 py-4">
              <div className="text-center sm:text-left">
                <p className="text-[11px] uppercase tracking-widest text-[var(--muted)]">
                  Registration ID
                </p>
                <p className="font-display text-2xl sm:text-3xl font-black text-[var(--lime)] tracking-wide tabular-nums">
                  {receipt.registrationId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyId()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--lime)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg)] transition-colors cursor-pointer"
              >
                {copiedId ? (
                  <>
                    <Check size={13} className="text-[var(--lime)]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy ID</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-6 space-y-1.5">
              <p className="text-sm sm:text-base text-[var(--fg)]">
                Entry:{" "}
                <span className="font-display font-bold text-[var(--lime)]">
                  {receipt.teamName}
                </span>
              </p>
              <p className="text-xs sm:text-sm text-[var(--muted)]">
                {receipt.participationSummary}
              </p>
              {receipt.paymentStatus === "Awaiting Payment" ? (
                <p className="text-xs sm:text-sm text-[var(--muted)]">
                  Fee:{" "}
                  <span className="text-[var(--fg)] font-semibold">
                    ₹{receipt.totalAmountInr}
                  </span>{" "}
                  &bull; Status:{" "}
                  <span className="text-[var(--lime)] font-semibold">
                    Awaiting Payment
                  </span>
                </p>
              ) : (
                receipt.transactionId && (
                  <p className="text-xs sm:text-sm text-[var(--muted)]">
                    Amount:{" "}
                    <span className="text-[var(--fg)] font-semibold">
                      ₹{receipt.totalAmountInr}
                    </span>{" "}
                    &bull; Txn ID:{" "}
                    <span className="font-mono text-[var(--fg)]">
                      {receipt.transactionId}
                    </span>
                  </p>
                )
              )}
            </div>

            {receipt.paymentStatus === "Awaiting Payment" ? (
              <p className="mt-4 text-sm text-[var(--muted)] max-w-md mx-auto leading-relaxed">
                Your registration is recorded! As soon as the payment link is
                ready, we will send it via email &amp; WhatsApp along with a quick
                link to upload your payment proof using your Registration ID.
              </p>
            ) : (
              <p className="mt-4 text-sm text-[var(--muted)] max-w-md mx-auto leading-relaxed">
                Payment proof received &mdash; your payment is pending
                verification.
              </p>
            )}

            <div className="mt-6 rounded-2xl border border-[var(--border-lime)] bg-[var(--bg)]/80 p-5 max-w-md mx-auto">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--lime)]">
                Next Step &bull; Mandatory
              </p>
              <p className="mt-1.5 text-xs sm:text-sm text-[var(--fg)]/90 leading-relaxed">
                Join the official SPARKON 2K26 WhatsApp group for payment link
                updates, schedules, and hall allocations.
              </p>
              <div className="mt-4 flex flex-col items-center">
                <a
                  href={REGISTRATION_CONFIG.whatsappGroupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Scan or tap to join SPARKON Participants WhatsApp group"
                  className="block overflow-hidden rounded-2xl border border-[var(--border)] bg-white p-1.5 shadow-sm transition-transform hover:scale-[1.02]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={REGISTRATION_CONFIG.whatsappGroupQrUrl}
                    alt="SPARKON - Participants WhatsApp group QR code"
                    className="w-48 sm:w-52 h-auto rounded-xl object-contain"
                  />
                </a>
                <p className="mt-2 text-[11px] text-[var(--muted)]">
                  Scan QR with WhatsApp or tap the button below
                </p>
              </div>
              <a
                href={REGISTRATION_CONFIG.whatsappGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--lime)] hover:bg-[var(--lime-bright)] text-[#111111] px-6 py-3 text-xs sm:text-sm font-display font-bold uppercase tracking-wide transition-all hover:scale-[1.02] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)]"
              >
                <MessageCircle size={16} />
                <span>Join WhatsApp Group</span>
                <ExternalLink size={14} />
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <KineticButton variant="outline" href="/">
                Back to Home
              </KineticButton>
            </div>
          </section>
        )}

        {/* Full State */}
        {isFull && (
          <section
            aria-label="Registrations Full"
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-12 text-center"
          >
            <div className="w-12 h-12 rounded-2xl border border-red-400/30 bg-red-500/10 text-red-300 flex items-center justify-center mx-auto mb-5">
              <Lock size={22} />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[var(--fg)]">
              Registrations Full
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--muted)] max-w-md mx-auto leading-relaxed">
              Registrations for SPARKON 2K26 are now full. Thank you for the
              overwhelming response!
            </p>
            <div className="mt-8 flex justify-center">
              <KineticButton variant="outline" href="/">
                Back to Home
              </KineticButton>
            </div>
          </section>
        )}

        {/* Closed State */}
        {isClosed && (
          <section
            aria-label="Registrations Closed"
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-12 text-center"
          >
            <div className="w-12 h-12 rounded-2xl border border-amber-400/30 bg-amber-400/10 text-amber-300 flex items-center justify-center mx-auto mb-5">
              <CalendarClock size={22} />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[var(--fg)]">
              Registrations Closed
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--muted)] max-w-md mx-auto leading-relaxed">
              Registrations for SPARKON 2K26 are now closed. See registered
              participants on December 21 &amp; 22 at KAHE, Coimbatore!
            </p>
            <div className="mt-8 flex justify-center">
              <KineticButton variant="outline" href="/">
                Back to Home
              </KineticButton>
            </div>
          </section>
        )}

        {/* Step-by-step registration wizard */}
        {!receipt && !isFull && !isClosed && (
          <form onSubmit={handleFormSubmit} noValidate>
            {/* Hidden Honeypot Trap */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="website-company-hp">Leave this field blank</label>
              <input
                id="website-company-hp"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="new-password"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {/* Progress */}
            <div ref={topRef} className="scroll-mt-28 mb-5">
              <ol className="flex gap-1.5" aria-hidden="true">
                {steps.map((s, i) => (
                  <li
                    key={s}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      i <= stepIndex ? "bg-[var(--lime)]" : "bg-white/10"
                    }`}
                  />
                ))}
              </ol>
              <p
                className="mt-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
                aria-live="polite"
              >
                Step {stepIndex + 1} of {steps.length} &middot;{" "}
                <span className="text-[var(--fg)]">
                  {STEP_LABELS[activeStep]}
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-8">
              {/* STEP: Events (1 of 7 mutually exclusive) */}
              {activeStep === "event" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight text-[var(--fg)]">
                      What are you joining?
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
                      Choose any one event &mdash; either 1 of the 6 Day-1
                      competitions or the Day-2 Student Innovation Expo.
                    </p>
                  </div>

                  <div
                    ref={registerFieldRef("eventId")}
                    tabIndex={-1}
                    role="radiogroup"
                    aria-label="Event selection"
                    className="space-y-6 focus:outline-none"
                  >
                    <div>
                      <p className={LABEL_CLASS}>
                        Day 1 &middot; Technical (Dec 21)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {technical.map(renderEventCard)}
                      </div>
                    </div>
                    <div>
                      <p className={LABEL_CLASS}>
                        Day 1 &middot; Non-Technical (Dec 21)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {nonTechnical.map(renderEventCard)}
                      </div>
                    </div>
                    <div>
                      <p className={LABEL_CLASS}>
                        Day 2 &middot; Expo (Dec 22)
                      </p>
                      {renderEventCard(EXPO_META)}
                    </div>
                  </div>

                  {err("eventId") && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-200 flex items-start gap-2.5"
                    >
                      <AlertCircle
                        size={16}
                        className="text-red-400 shrink-0 mt-0.5"
                      />
                      <span>{err("eventId")}</span>
                    </div>
                  )}

                  <p className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 px-4 py-3 text-xs sm:text-sm text-[var(--muted)]">
                    <span className="text-[var(--fg)] font-semibold">
                      Your selection:
                    </span>{" "}
                    {eventSummary}
                  </p>
                </div>
              )}

              {/* STEP: Your details */}
              {activeStep === "you" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight text-[var(--fg)]">
                      Tell us about you
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
                      You&apos;ll be the contact person for your entry.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="sm:col-span-2">
                      {leaderField("fullName", "Your full name", {
                        autoComplete: "name",
                        placeholder: "Full name",
                      })}
                    </div>
                    {leaderField("phone", "Mobile number", {
                      type: "tel",
                      inputMode: "tel",
                      autoComplete: "tel",
                      placeholder: "10-digit mobile",
                    })}
                    {leaderField("email", "Email", {
                      type: "email",
                      inputMode: "email",
                      autoComplete: "email",
                      placeholder: "you@college.edu",
                    })}

                    <TextField
                      id="college"
                      label="College / Institution"
                      value={formData.college}
                      onChange={(val) => {
                        clearServerField("college");
                        setFormData((prev) => ({ ...prev, college: val }));
                      }}
                      onBlur={() => markTouched("college")}
                      error={err("college")}
                      inputRef={registerFieldRef("college")}
                      autoComplete="organization"
                    />
                    <TextField
                      id="department"
                      label="Department"
                      value={formData.department}
                      onChange={(val) => {
                        clearServerField("department");
                        setFormData((prev) => ({ ...prev, department: val }));
                      }}
                      onBlur={() => markTouched("department")}
                      error={err("department")}
                      inputRef={registerFieldRef("department")}
                      placeholder="e.g. AI & Data Science"
                    />

                    <div>
                      <label htmlFor="yearOfStudy" className={LABEL_CLASS}>
                        Year of study{" "}
                        <span className="text-[var(--lime)]">*</span>
                      </label>
                      <select
                        id="yearOfStudy"
                        ref={registerFieldRef("yearOfStudy")}
                        value={formData.yearOfStudy}
                        onChange={(e) => {
                          clearServerField("yearOfStudy");
                          setFormData((prev) => ({
                            ...prev,
                            yearOfStudy: e.target.value as YearOfStudy | "",
                          }));
                        }}
                        onBlur={() => markTouched("yearOfStudy")}
                        aria-invalid={Boolean(err("yearOfStudy"))}
                        aria-describedby={
                          err("yearOfStudy") ? "yearOfStudy-error" : undefined
                        }
                        className={getInputClass(Boolean(err("yearOfStudy")))}
                      >
                        <option value="">Select year</option>
                        {REGISTRATION_CONFIG.yearOptions.map((y) => (
                          <option key={y} value={y}>
                            {y === "Other" ? "Other" : `${y} year`}
                          </option>
                        ))}
                      </select>
                      {err("yearOfStudy") && (
                        <p
                          id="yearOfStudy-error"
                          role="alert"
                          className="mt-1.5 text-xs text-red-400"
                        >
                          {err("yearOfStudy")}
                        </p>
                      )}
                    </div>

                    <div>
                      <p id="isRotaractor-label" className={LABEL_CLASS}>
                        Are you a Rotaractor?{" "}
                        <span className="text-[var(--lime)]">*</span>
                      </p>
                      <div
                        ref={registerFieldRef("isRotaractor")}
                        tabIndex={-1}
                        role="group"
                        aria-labelledby="isRotaractor-label"
                        className="grid grid-cols-2 gap-2 focus:outline-none"
                      >
                        {(["yes", "no"] as const).map((choice) => {
                          const active = formData.isRotaractor === choice;
                          return (
                            <button
                              key={choice}
                              type="button"
                              aria-pressed={active}
                              onClick={() => handleRotaractorChange(choice)}
                              className={`rounded-xl border px-4 py-3 text-sm font-bold uppercase transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)] ${
                                active
                                  ? "bg-[var(--lime)] text-[#111111] border-[var(--lime)]"
                                  : "bg-[var(--surface-2)]/60 text-[var(--fg)] border-[var(--border)] hover:border-white/30"
                              }`}
                            >
                              {choice === "yes" ? "Yes" : "No"}
                            </button>
                          );
                        })}
                      </div>
                      {err("isRotaractor") && (
                        <p role="alert" className="mt-1.5 text-xs text-red-400">
                          {err("isRotaractor")}
                        </p>
                      )}
                    </div>

                    {formData.isRotaractor === "yes" && (
                      <div className="sm:col-span-2">
                        <TextField
                          id="rotaractClubName"
                          label="Rotaract club name"
                          value={formData.rotaractClubName}
                          onChange={(val) => {
                            clearServerField("rotaractClubName");
                            setFormData((prev) => ({
                              ...prev,
                              rotaractClubName: val,
                            }));
                          }}
                          onBlur={() => markTouched("rotaractClubName")}
                          error={err("rotaractClubName")}
                          inputRef={registerFieldRef("rotaractClubName")}
                          placeholder="e.g. Rotaract Club of KAHE"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP: Team */}
              {activeStep === "team" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight text-[var(--fg)]">
                      Your team
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
                      {bounds.min === bounds.max
                        ? `${selectedEventMeta?.title ?? "This event"} needs exactly ${bounds.max} members including you.`
                        : bounds.min > 1
                          ? `Teams of ${bounds.min}–${bounds.max} members including you.`
                          : `Going solo is fine. Or add up to ${bounds.max - 1} teammate${bounds.max - 1 === 1 ? "" : "s"}.`}
                    </p>
                  </div>

                  {formData.members.length > 0 ? (
                    <TextField
                      id="teamName"
                      label="Team name"
                      value={formData.teamName}
                      onChange={(val) => {
                        clearServerField("teamName");
                        setFormData((prev) => ({ ...prev, teamName: val }));
                      }}
                      onBlur={() => markTouched("teamName")}
                      error={err("teamName")}
                      inputRef={registerFieldRef("teamName")}
                      maxLength={40}
                      placeholder="3-40 characters"
                    />
                  ) : (
                    <p className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 px-4 py-3 text-xs sm:text-sm text-[var(--muted)]">
                      Registering solo &mdash; no team name needed.
                    </p>
                  )}

                  {formData.members.map((member, idx) => {
                    const canRemove = teamSize > bounds.min;
                    return (
                      <div
                        key={member.id}
                        className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 p-4 sm:p-5"
                      >
                        <div className="flex items-center justify-between mb-4">
                          <p className="font-display text-sm font-bold uppercase tracking-wide text-[var(--lime)]">
                            Member {idx + 2}
                          </p>
                          {canRemove && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(idx)}
                              aria-label={`Remove Member ${idx + 2}`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:border-red-400/60 hover:text-red-300 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)]"
                            >
                              <Trash2 size={13} />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="sm:col-span-2">
                            {memberField(idx, "fullName", "Full name", {
                              autoComplete: "off",
                              placeholder: "Full name",
                            })}
                          </div>
                          {memberField(idx, "phone", "Mobile number", {
                            type: "tel",
                            inputMode: "tel",
                            autoComplete: "off",
                            placeholder: "10-digit mobile",
                          })}
                          {memberField(idx, "email", "Email", {
                            type: "email",
                            inputMode: "email",
                            autoComplete: "off",
                            placeholder: `member${idx + 2}@college.edu`,
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {teamSize < bounds.max && (
                    <button
                      type="button"
                      onClick={handleAddMember}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-lime)] bg-[var(--lime)]/5 hover:bg-[var(--lime)]/10 px-4 py-3.5 text-sm font-bold uppercase tracking-wide text-[var(--lime)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)]"
                    >
                      <Plus size={16} />
                      <span>
                        Add teammate ({teamSize}/{bounds.max})
                      </span>
                    </button>
                  )}
                  {err("teamSize") && (
                    <p role="alert" className="text-xs text-red-400">
                      {err("teamSize")}
                    </p>
                  )}
                </div>
              )}

              {/* STEP: Expo project */}
              {activeStep === "expo" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight text-[var(--fg)]">
                      Your Expo project
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
                      {EXPO_META.dateLabel} &bull; {EXPO_META.timeLabel} &bull;
                      one project per team
                    </p>
                  </div>

                  <TextField
                    id="expoProjectTitle"
                    label="Project / working model title"
                    value={formData.expoProjectTitle}
                    onChange={(val) => {
                      clearServerField("expoProjectTitle");
                      setFormData((prev) => ({
                        ...prev,
                        expoProjectTitle: val,
                      }));
                    }}
                    onBlur={() => markTouched("expoProjectTitle")}
                    error={err("expoProjectTitle")}
                    inputRef={registerFieldRef("expoProjectTitle")}
                    maxLength={100}
                    placeholder="e.g. Smart Campus Energy Optimizer"
                  />

                  <p className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 px-4 py-3 text-xs sm:text-sm text-[var(--muted)]">
                    Team size for this Expo project:{" "}
                    <span className="text-[var(--fg)] font-semibold">
                      {teamSize} {teamSize === 1 ? "member (Solo)" : "members"}
                    </span>
                    .
                  </p>
                </div>
              )}

              {/* STEP: Payment */}
              {activeStep === "payment" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight text-[var(--fg)]">
                      Registration payment
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
                      ₹{feePerPersonInr} per person &bull;{" "}
                      enter your Transaction ID and upload proof below.
                    </p>
                  </div>

                  {/* Fee Breakdown & Payment Link */}
                  <div className="rounded-xl border border-[var(--border-lime)] bg-[var(--bg)]/70 p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                          Total payable
                        </p>
                        <p className="text-xs text-[var(--muted)] mt-0.5">
                          ₹{feePerPersonInr} &times;{" "}
                          {teamSize}{" "}
                          {teamSize === 1 ? "participant" : "participants"}
                        </p>
                      </div>
                      <p className="font-display text-3xl font-black text-[var(--lime)] tabular-nums">
                        ₹{totalAmountInr}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <a
                        href={REGISTRATION_CONFIG.paymentLinkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--lime)] px-5 py-2.5 text-xs sm:text-sm font-display font-bold uppercase tracking-wide text-[#111111] hover:bg-[var(--lime-bright)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)]"
                      >
                        <span>Open Payment Link</span>
                        <ExternalLink size={14} />
                      </a>
                      {REGISTRATION_CONFIG.isTemporaryPaymentLink && (
                        <span className="inline-flex items-center self-start sm:self-auto rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold text-amber-300">
                          Temporary link &bull; Final link updating soon
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[var(--muted)] leading-relaxed">
                      Complete your payment of{" "}
                      <span className="text-[var(--fg)] font-semibold">
                        ₹{totalAmountInr}
                      </span>{" "}
                      using the link above, then enter your Transaction ID and
                      upload the screenshot below.
                    </p>
                  </div>

                  {/* Transaction ID */}
                  <TextField
                    id="transactionId"
                    label="Transaction ID / UTR"
                    value={formData.transactionId}
                    onChange={(val) => {
                      clearServerField("transactionId");
                      setFormData((prev) => ({
                        ...prev,
                        transactionId: val,
                      }));
                    }}
                    onBlur={() => markTouched("transactionId")}
                    error={err("transactionId")}
                    inputRef={registerFieldRef("transactionId")}
                    maxLength={64}
                    autoComplete="off"
                    placeholder="e.g. 432198765432 or TXN123456"
                    hint="6–64 characters as shown on your payment receipt."
                  />

                  {/* Payment Screenshot Upload (JPG or PNG only) */}
                  <div>
                    <label htmlFor="paymentProof" className={LABEL_CLASS}>
                      Payment screenshot{" "}
                      <span className="text-[var(--lime)]">*</span>
                    </label>

                    <input
                      ref={(el) => {
                        proofInputRef.current = el;
                        registerFieldRef("paymentProof")(el);
                      }}
                      id="paymentProof"
                      type="file"
                      accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                      onChange={(e) => void handleProofFileChange(e)}
                      aria-invalid={Boolean(
                        proofUploadError || err("paymentProof")
                      )}
                      aria-describedby={
                        proofUploadError || err("paymentProof")
                          ? "paymentProof-error"
                          : "paymentProof-hint"
                      }
                      className="sr-only"
                    />

                    {!formData.paymentProof ? (
                      <label
                        htmlFor="paymentProof"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            proofInputRef.current?.click();
                          }
                        }}
                        className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)] ${
                          proofUploadError || err("paymentProof")
                            ? "border-red-400/80 bg-red-500/5"
                            : "border-[var(--border-lime)] bg-[var(--bg)]/50 hover:bg-[var(--lime)]/5"
                        }`}
                      >
                        <div className="w-10 h-10 rounded-full bg-[var(--lime)]/15 text-[var(--lime)] flex items-center justify-center">
                          <Upload size={18} />
                        </div>
                        <p className="text-sm font-semibold text-[var(--fg)]">
                          {isProcessingProof
                            ? "Processing screenshot..."
                            : "Tap to upload payment screenshot"}
                        </p>
                        <p
                          id="paymentProof-hint"
                          className="text-[11px] text-[var(--muted)]"
                        >
                          JPG or PNG only &bull; Max 5 MB
                        </p>
                      </label>
                    ) : (
                      <div className="rounded-xl border border-[var(--border-lime)] bg-[var(--bg)]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={formData.paymentProof.dataUrl}
                            alt="Uploaded payment screenshot preview"
                            className="w-16 h-16 rounded-lg object-cover border border-[var(--border)] shrink-0 bg-black"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[var(--fg)] truncate flex items-center gap-1.5">
                              <ImageIcon
                                size={14}
                                className="text-[var(--lime)] shrink-0"
                              />
                              <span className="truncate">
                                {formData.paymentProof.fileName}
                              </span>
                            </p>
                            <p className="text-xs text-[var(--muted)] mt-0.5">
                              {Math.max(
                                1,
                                Math.round(
                                  formData.paymentProof.sizeBytes / 1024
                                )
                              )}{" "}
                              KB &bull; Ready to upload
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <label
                            htmlFor="paymentProof"
                            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--lime)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg)] transition-colors cursor-pointer"
                          >
                            Replace
                          </label>
                          <button
                            type="button"
                            onClick={handleRemoveProof}
                            aria-label="Remove payment screenshot"
                            className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:border-red-400/60 hover:text-red-300 transition-colors cursor-pointer"
                          >
                            <X size={13} />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {(proofUploadError || err("paymentProof")) && (
                      <p
                        id="paymentProof-error"
                        role="alert"
                        className="mt-1.5 text-xs text-red-400"
                      >
                        {proofUploadError || err("paymentProof")}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* STEP: Review */}
              {activeStep === "review" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight text-[var(--fg)]">
                      Review &amp; submit
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
                      Check everything once. Tap Edit to change anything.
                    </p>
                  </div>

                  <dl className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg)]/50">
                    {reviewRows.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-start justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <dt className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                            {row.label}
                          </dt>
                          <dd className="mt-0.5 text-sm text-[var(--fg)] break-words">
                            {row.value}
                          </dd>
                        </div>
                        {row.step && (
                          <button
                            type="button"
                            onClick={() => changeStep(row.step!)}
                            aria-label={`Edit ${row.label}`}
                            className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1 text-xs font-semibold text-[var(--lime)] hover:border-[var(--lime)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)]"
                          >
                            <Pencil size={12} />
                            <span>Edit</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </dl>

                  <div>
                    <div className="flex items-start gap-3">
                      <input
                        id="consent"
                        ref={registerFieldRef("consent")}
                        type="checkbox"
                        checked={formData.consent}
                        onChange={(e) => {
                          clearServerField("consent");
                          markTouched("consent");
                          setFormData((prev) => ({
                            ...prev,
                            consent: e.target.checked,
                          }));
                        }}
                        aria-invalid={Boolean(err("consent"))}
                        aria-describedby={
                          err("consent") ? "consent-error" : undefined
                        }
                        className="mt-1 h-4 w-4 rounded border-[var(--border)] bg-[var(--surface-2)] accent-[var(--lime)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)] cursor-pointer shrink-0"
                      />
                      <label
                        htmlFor="consent"
                        className="text-xs sm:text-sm text-[var(--fg)]/90 leading-relaxed cursor-pointer"
                      >
                        {REGISTRATION_CONFIG.consentLabel}{" "}
                        <span className="text-[var(--lime)]">*</span>
                      </label>
                    </div>
                    {err("consent") && (
                      <p
                        id="consent-error"
                        role="alert"
                        className="mt-2 text-xs text-red-400"
                      >
                        {err("consent")}
                      </p>
                    )}
                  </div>

                  {bannerError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-400/50 bg-red-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 text-xs sm:text-sm text-red-200">
                        <AlertCircle size={18} className="shrink-0 mt-0.5" />
                        <span>{bannerError.message}</span>
                      </div>
                      {bannerError.canRetry && (
                        <button
                          type="button"
                          onClick={() => void executeSubmit()}
                          disabled={isSubmitting}
                          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto rounded-full bg-red-400/20 hover:bg-red-400/30 border border-red-300/40 px-4 py-1.5 text-xs font-semibold text-red-100 transition-colors cursor-pointer shrink-0"
                        >
                          <RefreshCw size={13} />
                          <span>Retry Submission</span>
                        </button>
                      )}
                    </div>
                  )}

                  <p className="text-[11px] text-[var(--muted)]">
                    Saving can take a few seconds &mdash; please wait after you
                    submit.
                  </p>
                </div>
              )}
            </div>

            {/* Sticky navigation bar */}
            <div className="sticky bottom-3 z-20 mt-5 flex items-center justify-between gap-3 rounded-full border border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur px-3 py-2 shadow-[0_8px_30px_rgba(0,0,0,0.45)]">
              {stepIndex > 0 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)]"
                >
                  <ArrowLeft size={15} />
                  <span>Back</span>
                </button>
              ) : (
                <span />
              )}

              <KineticButton
                type="submit"
                variant="primary"
                disabled={isSubmitting}
                loading={isSubmitting}
              >
                {isLastStep
                  ? isSubmitting
                    ? "Submitting..."
                    : "Submit Registration"
                  : "Next"}
              </KineticButton>
            </div>
          </form>
        )}
      </div>

      {/* Discard Confirmation Dialog */}
      <DiscardConfirmModal
        open={Boolean(pendingDiscard)}
        title="Discard entered member details?"
        description={
          pendingDiscard?.type === "remove-index"
            ? `Removing ${pendingDiscard.label} will discard the details you entered in that card.`
            : pendingDiscard?.type === "event-change"
              ? `The selected event allows fewer members, which will discard the details entered for ${pendingDiscard.removedLabels.join(", ")}.`
              : ""
        }
        onCancel={() => setPendingDiscard(null)}
        onConfirm={() => {
          const action = pendingDiscard;
          setPendingDiscard(null);
          if (!action) return;
          if (action.type === "remove-index") {
            applyRemoveMemberIndex(action.index);
          } else {
            applyEventChange(action.nextEventId, action.targetSize);
          }
        }}
      />
    </div>
  );
}
