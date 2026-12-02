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
  Lock,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from "lucide-react";
import { REGISTRATION_CONFIG } from "@/lib/registration-config";
import {
  buildSubmissionPayload,
  createEmptyMember,
  getOrderedFieldKeys,
  isMemberFilled,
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
import { DiscardConfirmModal } from "@/components/register/DiscardConfirmModal";

interface SuccessReceipt {
  registrationId: string;
  teamName: string;
}

type PendingDiscardAction =
  | { type: "remove-index"; index: number; label: string }
  | { type: "resize"; targetSize: number; removedLabels: string[] };

const INITIAL_FORM: RegistrationFormData = {
  teamName: "",
  isRotaractor: "",
  rotaractClubName: "",
  college: "",
  department: "",
  yearOfStudy: "",
  leader: { fullName: "", phone: "", email: "" },
  members: [createEmptyMember("m-1")],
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

export function RegistrationPageClient() {
  const pageRef = useRef<HTMLDivElement>(null);
  const memberSeqRef = useRef(2);
  const loadedAtRef = useRef<number>(Date.now());
  const submissionKeyRef = useRef<string | null>(null);
  const fieldRefs = useRef<Record<string, HTMLElement | null>>({});

  const [formData, setFormData] = useState<RegistrationFormData>(INITIAL_FORM);
  const [honeypot, setHoneypot] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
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
        registered: number;
        capacity: number;
        spotsLeft: number;
        open: boolean;
        reason: "OPEN" | "FULL" | "CLOSED";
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

  // Restore ONLY the saved registration receipt across refreshes (never form inputs)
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
          });
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const loadStatus = useCallback(async () => {
    setStatusState({ kind: "loading" });
    const result: StatusFetchResult = await fetchRegistrationStatus();
    if (result.state === "ready") {
      setStatusState({
        kind: "ready",
        registered: result.data.registered,
        capacity: result.data.capacity,
        spotsLeft: result.data.spotsLeft,
        open: result.data.open,
        reason: result.data.reason,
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

  // Subtle entrance motion respecting prefers-reduced-motion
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

  // Warn user on leaving if there are unsaved entries and submission hasn't succeeded
  const isDirty = useMemo(() => {
    if (receipt) return false;
    return (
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

  const clientErrors = useMemo(
    () => validateRegistrationForm(formData),
    [formData]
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
    // Reset idempotency key when user intentionally edits form after a server rejection
    if (Object.keys(serverErrors).length > 0) {
      submissionKeyRef.current = null;
    }
  };

  const markTouched = (key: string) => {
    setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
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
    const targetMembersCount = targetSize - 1;
    setFormData((prev) => {
      if (targetMembersCount === prev.members.length) return prev;
      if (targetMembersCount > prev.members.length) {
        const toAdd = targetMembersCount - prev.members.length;
        const added: MemberEntry[] = [];
        for (let i = 0; i < toAdd; i++) {
          added.push(createEmptyMember(`m-${memberSeqRef.current++}`));
        }
        return { ...prev, members: [...prev.members, ...added] };
      }
      return { ...prev, members: prev.members.slice(0, targetMembersCount) };
    });
  };

  const handleTeamSizeSelect = (nextSize: number) => {
    if (
      nextSize < REGISTRATION_CONFIG.minTeamSize ||
      nextSize > REGISTRATION_CONFIG.maxTeamSize
    ) {
      return;
    }

    const currentSize = formData.members.length + 1;
    if (nextSize === currentSize) return;

    if (nextSize < currentSize) {
      const targetMembersCount = nextSize - 1;
      const toRemove = formData.members.slice(targetMembersCount);
      const filledLabels = toRemove
        .map((m, offset) =>
          isMemberFilled(m) ? `Member ${targetMembersCount + offset + 2}` : null
        )
        .filter((x): x is string => Boolean(x));

      if (filledLabels.length > 0) {
        setPendingDiscard({
          type: "resize",
          targetSize: nextSize,
          removedLabels: filledLabels,
        });
        return;
      }
    }

    applyTeamResize(nextSize);
  };

  const handleAddMember = () => {
    const currentSize = formData.members.length + 1;
    if (currentSize >= REGISTRATION_CONFIG.maxTeamSize) return;
    applyTeamResize(currentSize + 1);
  };

  const applyRemoveMemberIndex = (idx: number) => {
    setFormData((prev) => {
      if (prev.members.length + 1 <= REGISTRATION_CONFIG.minTeamSize) {
        return prev;
      }
      return {
        ...prev,
        members: prev.members.filter((_, i) => i !== idx),
      };
    });
    // Reset member-indexed touched/serverErrors cleanly so stale indices don't leak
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
    if (formData.members.length + 1 <= REGISTRATION_CONFIG.minTeamSize) return;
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

  const focusFirstError = (errors: FieldErrors) => {
    const orderedKeys = getOrderedFieldKeys(formData.members.length);
    const firstKey =
      orderedKeys.find((k) => Boolean(errors[k])) ?? Object.keys(errors)[0];
    if (!firstKey) return;

    const target = fieldRefs.current[firstKey];
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => {
        target.focus({ preventScroll: true });
      }, 150);
    }
  };

  const executeSubmit = async () => {
    setSubmitAttempted(true);
    setBannerError(null);
    setServerErrors({});

    const errors = validateRegistrationForm(formData);
    if (Object.keys(errors).length > 0) {
      focusFirstError(errors);
      return;
    }

    if (!submissionKeyRef.current) {
      submissionKeyRef.current = generateSubmissionKey();
    }

    const elapsedMs = Math.max(0, Date.now() - loadedAtRef.current);
    const payload = buildSubmissionPayload(formData, {
      token: REGISTRATION_CONFIG.sharedToken,
      submissionKey: submissionKeyRef.current,
      elapsedMs,
      honeypot,
    });

    setIsSubmitting(true);
    const res = await submitRegistration(payload);
    setIsSubmitting(false);

    if (res.ok && res.registrationId) {
      const savedReceipt: SuccessReceipt = {
        registrationId: res.registrationId,
        teamName: res.teamName ?? payload.teamName,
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
      if (
        typeof res.registered === "number" &&
        typeof res.capacity === "number"
      ) {
        const spotsLeft =
          typeof res.spotsLeft === "number"
            ? res.spotsLeft
            : Math.max(0, res.capacity - res.registered);
        setStatusState({
          kind: "ready",
          registered: res.registered,
          capacity: res.capacity,
          spotsLeft,
          open: spotsLeft > 0,
          reason: spotsLeft > 0 ? "OPEN" : "FULL",
        });
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (res.code === "FULL" || res.code === "CLOSED") {
      setStatusState({
        kind: "ready",
        registered: res.registered ?? REGISTRATION_CONFIG.capacityFallback,
        capacity: res.capacity ?? REGISTRATION_CONFIG.capacityFallback,
        spotsLeft: res.spotsLeft ?? 0,
        open: false,
        reason: res.code,
      });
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

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    void executeSubmit();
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
  const isClosed =
    !receipt && statusState.kind === "ready" && statusState.reason === "CLOSED";
  const isFull =
    !receipt && statusState.kind === "ready" && statusState.reason === "FULL";

  const isLowSpots =
    statusState.kind === "ready" &&
    statusState.open &&
    statusState.spotsLeft > 0 &&
    statusState.spotsLeft <= REGISTRATION_CONFIG.lowSpotsThreshold;

  return (
    <div
      ref={pageRef}
      className="relative min-h-screen bg-[var(--bg)] pt-28 sm:pt-32 pb-24 px-4 sm:px-8"
    >
      <div className="max-w-4xl mx-auto">
        {/* Back Link */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)] hover:text-[var(--lime)] transition-colors mb-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)] rounded"
        >
          <ArrowLeft size={14} />
          <span>Back to Home</span>
        </Link>

        {/* Page Title matching site heading hierarchy */}
        <div className="mb-6">
          <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)] leading-none mb-1">
            TEAM REGISTRATION
          </p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold uppercase tracking-tight text-[var(--fg)]">
            REGISTER
          </h1>
        </div>

        {/* Context Strip */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 mb-5">
          <p className="text-xs sm:text-sm font-medium text-[var(--fg)] leading-relaxed">
            {REGISTRATION_CONFIG.contextStrip}
          </p>
          <p className="text-xs text-[var(--muted)] mt-1">
            Problem statements are released on hackathon day &mdash; register your
            team of 2 to 4 builders now.
          </p>
        </div>

        {/* Live Capacity & Deadline Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/80 px-5 py-3.5 mb-10">
          <div className="flex items-center gap-2.5 flex-wrap">
            {statusState.kind === "loading" && (
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--muted)]">
                <span className="w-2 h-2 rounded-full bg-[var(--lime)] animate-pulse" />
                Checking live spots&hellip;
              </span>
            )}

            {statusState.kind === "ready" && (
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold ${
                  !statusState.open
                    ? "border-red-400/40 bg-red-500/10 text-red-300"
                    : isLowSpots
                      ? "border-[var(--lime)] bg-[var(--lime)]/15 text-[var(--lime)] shadow-[0_0_20px_rgba(200,255,46,0.18)]"
                      : "border-[var(--border-lime)] bg-[var(--lime)]/10 text-[var(--lime)]"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    !statusState.open
                      ? "bg-red-400"
                      : isLowSpots
                        ? "bg-[var(--lime)] animate-ping"
                        : "bg-[var(--lime)]"
                  }`}
                />
                <span className="tabular-nums">
                  Spots left: {statusState.spotsLeft} / {statusState.capacity}
                </span>
                {isLowSpots && (
                  <span className="uppercase tracking-wider text-[10px] font-bold">
                    &bull; Filling Fast
                  </span>
                )}
              </div>
            )}

            {(statusState.kind === "unconfigured" ||
              statusState.kind === "error") && (
              <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <Users size={14} className="text-[var(--lime)] shrink-0" />
                <span>
                  Capacity: {REGISTRATION_CONFIG.capacityFallback} teams &bull;{" "}
                  {statusState.kind === "error"
                    ? "Live count unavailable"
                    : "Backend URL pending configuration"}
                </span>
                {statusState.kind === "error" && (
                  <button
                    type="button"
                    onClick={() => void loadStatus()}
                    className="inline-flex items-center gap-1 text-[var(--lime)] hover:underline ml-1 cursor-pointer"
                  >
                    <RefreshCw size={12} />
                    <span>Retry</span>
                  </button>
                )}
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

            <p className="mt-6 text-sm sm:text-base text-[var(--fg)]">
              Team:{" "}
              <span className="font-display font-bold text-[var(--lime)]">
                {receipt.teamName}
              </span>
            </p>

            <p className="mt-3 text-sm text-[var(--muted)] max-w-md mx-auto leading-relaxed">
              Payment details will be shared with the team leader soon.
            </p>

            <div className="mt-8 flex justify-center">
              <KineticButton variant="primary" href="/">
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
              All{" "}
              {statusState.kind === "ready"
                ? statusState.capacity
                : REGISTRATION_CONFIG.capacityFallback}{" "}
              team spots for Sparkon Hackathon have been claimed. Thank you for
              the overwhelming response!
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
              Registrations for Sparkon Hackathon closed on 12 December 2026 at
              11:59 PM IST. See registered builders on 14 December at KAHE,
              Coimbatore!
            </p>
            <div className="mt-8 flex justify-center">
              <KineticButton variant="outline" href="/">
                Back to Home
              </KineticButton>
            </div>
          </section>
        )}

        {/* Open Registration Form */}
        {!receipt && !isFull && !isClosed && (
          <form onSubmit={handleFormSubmit} noValidate className="space-y-8">
            {/* Hidden Honeypot Trap */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="website-company-hp">
                Leave this field blank
              </label>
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

            {/* Section 1: Team Details */}
            <section
              aria-labelledby="sec-team-details"
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
            >
              <div className="flex items-center gap-3 mb-6">
                <span className="font-display text-lg font-black text-[var(--lime)]">
                  01
                </span>
                <h2
                  id="sec-team-details"
                  className="font-display text-lg sm:text-xl font-bold uppercase tracking-tight text-[var(--fg)]"
                >
                  Team Details
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Team Name */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="teamName"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                  >
                    Team Name <span className="text-[var(--lime)]">*</span>
                  </label>
                  <input
                    id="teamName"
                    ref={registerFieldRef("teamName")}
                    type="text"
                    required
                    maxLength={40}
                    placeholder="e.g. GreenPulse Builders"
                    value={formData.teamName}
                    onChange={(e) => {
                      clearServerField("teamName");
                      setFormData((prev) => ({
                        ...prev,
                        teamName: e.target.value,
                      }));
                    }}
                    onBlur={() => markTouched("teamName")}
                    aria-invalid={Boolean(visibleErrors.teamName)}
                    aria-describedby={
                      visibleErrors.teamName ? "teamName-error" : "teamName-hint"
                    }
                    className={getInputClass(Boolean(visibleErrors.teamName))}
                  />
                  {visibleErrors.teamName ? (
                    <p
                      id="teamName-error"
                      role="alert"
                      className="mt-1.5 text-xs text-red-400"
                    >
                      {visibleErrors.teamName}
                    </p>
                  ) : (
                    <p
                      id="teamName-hint"
                      className="mt-1.5 text-[11px] text-[var(--muted)]"
                    >
                      3 to 40 characters. Must be unique across teams.
                    </p>
                  )}
                </div>

                {/* Rotaractor Toggle */}
                <div className="sm:col-span-2">
                  <span
                    id="isRotaractor-label"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                  >
                    Are you a Rotaractor?{" "}
                    <span className="text-[var(--lime)]">*</span>
                  </span>
                  <div
                    ref={registerFieldRef("isRotaractor")}
                    tabIndex={-1}
                    role="radiogroup"
                    aria-labelledby="isRotaractor-label"
                    aria-invalid={Boolean(visibleErrors.isRotaractor)}
                    aria-describedby={
                      visibleErrors.isRotaractor
                        ? "isRotaractor-error"
                        : undefined
                    }
                    className="grid grid-cols-2 gap-3 max-w-xs focus:outline-none"
                  >
                    {(["yes", "no"] as const).map((choice) => {
                      const active = formData.isRotaractor === choice;
                      return (
                        <button
                          key={choice}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => handleRotaractorChange(choice)}
                          className={`rounded-xl border px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)] ${
                            active
                              ? "border-[var(--lime)] bg-[var(--lime)] text-[#111111]"
                              : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--fg)] hover:border-white/25"
                          }`}
                        >
                          {choice === "yes" ? "Yes" : "No"}
                        </button>
                      );
                    })}
                  </div>
                  {visibleErrors.isRotaractor && (
                    <p
                      id="isRotaractor-error"
                      role="alert"
                      className="mt-1.5 text-xs text-red-400"
                    >
                      {visibleErrors.isRotaractor}
                    </p>
                  )}
                </div>

                {/* Conditional Rotaract Club Name */}
                {formData.isRotaractor === "yes" && (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="rotaractClubName"
                      className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                    >
                      Rotaract Club Name{" "}
                      <span className="text-[var(--lime)]">*</span>
                    </label>
                    <input
                      id="rotaractClubName"
                      ref={registerFieldRef("rotaractClubName")}
                      type="text"
                      required
                      maxLength={100}
                      placeholder="e.g. Rotaract Club of KAHE"
                      value={formData.rotaractClubName}
                      onChange={(e) => {
                        clearServerField("rotaractClubName");
                        setFormData((prev) => ({
                          ...prev,
                          rotaractClubName: e.target.value,
                        }));
                      }}
                      onBlur={() => markTouched("rotaractClubName")}
                      aria-invalid={Boolean(visibleErrors.rotaractClubName)}
                      aria-describedby={
                        visibleErrors.rotaractClubName
                          ? "rotaractClubName-error"
                          : undefined
                      }
                      className={getInputClass(
                        Boolean(visibleErrors.rotaractClubName)
                      )}
                    />
                    {visibleErrors.rotaractClubName && (
                      <p
                        id="rotaractClubName-error"
                        role="alert"
                        className="mt-1.5 text-xs text-red-400"
                      >
                        {visibleErrors.rotaractClubName}
                      </p>
                    )}
                  </div>
                )}

                {/* College / Institution */}
                <div>
                  <label
                    htmlFor="college"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                  >
                    College / Institution{" "}
                    <span className="text-[var(--lime)]">*</span>
                  </label>
                  <input
                    id="college"
                    ref={registerFieldRef("college")}
                    type="text"
                    required
                    maxLength={120}
                    placeholder="e.g. Karpagam Academy of Higher Education"
                    value={formData.college}
                    onChange={(e) => {
                      clearServerField("college");
                      setFormData((prev) => ({
                        ...prev,
                        college: e.target.value,
                      }));
                    }}
                    onBlur={() => markTouched("college")}
                    aria-invalid={Boolean(visibleErrors.college)}
                    aria-describedby={
                      visibleErrors.college ? "college-error" : undefined
                    }
                    className={getInputClass(Boolean(visibleErrors.college))}
                  />
                  {visibleErrors.college && (
                    <p
                      id="college-error"
                      role="alert"
                      className="mt-1.5 text-xs text-red-400"
                    >
                      {visibleErrors.college}
                    </p>
                  )}
                </div>

                {/* Department */}
                <div>
                  <label
                    htmlFor="department"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                  >
                    Department <span className="text-[var(--lime)]">*</span>
                  </label>
                  <input
                    id="department"
                    ref={registerFieldRef("department")}
                    type="text"
                    required
                    maxLength={100}
                    placeholder="e.g. AI & Data Science"
                    value={formData.department}
                    onChange={(e) => {
                      clearServerField("department");
                      setFormData((prev) => ({
                        ...prev,
                        department: e.target.value,
                      }));
                    }}
                    onBlur={() => markTouched("department")}
                    aria-invalid={Boolean(visibleErrors.department)}
                    aria-describedby={
                      visibleErrors.department ? "department-error" : undefined
                    }
                    className={getInputClass(Boolean(visibleErrors.department))}
                  />
                  {visibleErrors.department && (
                    <p
                      id="department-error"
                      role="alert"
                      className="mt-1.5 text-xs text-red-400"
                    >
                      {visibleErrors.department}
                    </p>
                  )}
                </div>

                {/* Year of Study */}
                <div>
                  <label
                    htmlFor="yearOfStudy"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                  >
                    Year of Study <span className="text-[var(--lime)]">*</span>
                  </label>
                  <select
                    id="yearOfStudy"
                    ref={registerFieldRef("yearOfStudy")}
                    required
                    value={formData.yearOfStudy}
                    onChange={(e) => {
                      clearServerField("yearOfStudy");
                      setFormData((prev) => ({
                        ...prev,
                        yearOfStudy: e.target.value as YearOfStudy | "",
                      }));
                    }}
                    onBlur={() => markTouched("yearOfStudy")}
                    aria-invalid={Boolean(visibleErrors.yearOfStudy)}
                    aria-describedby={
                      visibleErrors.yearOfStudy
                        ? "yearOfStudy-error"
                        : undefined
                    }
                    className={getInputClass(Boolean(visibleErrors.yearOfStudy))}
                  >
                    <option value="">Select year</option>
                    {REGISTRATION_CONFIG.yearOptions.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                  {visibleErrors.yearOfStudy && (
                    <p
                      id="yearOfStudy-error"
                      role="alert"
                      className="mt-1.5 text-xs text-red-400"
                    >
                      {visibleErrors.yearOfStudy}
                    </p>
                  )}
                </div>

                {/* Number of Team Members */}
                <div>
                  <label
                    htmlFor="teamSize"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                  >
                    Number of Team Members{" "}
                    <span className="text-[var(--lime)]">*</span>
                  </label>
                  <select
                    id="teamSize"
                    ref={registerFieldRef("teamSize")}
                    value={teamSize}
                    onChange={(e) =>
                      handleTeamSizeSelect(Number.parseInt(e.target.value, 10))
                    }
                    aria-invalid={Boolean(visibleErrors.teamSize)}
                    aria-describedby="teamSize-hint"
                    className={getInputClass(Boolean(visibleErrors.teamSize))}
                  >
                    <option value={2}>2 Members (Leader + 1)</option>
                    <option value={3}>3 Members (Leader + 2)</option>
                    <option value={4}>4 Members (Leader + 3)</option>
                  </select>
                  <p
                    id="teamSize-hint"
                    className="mt-1.5 text-[11px] text-[var(--muted)]"
                  >
                    Includes the team leader. Synced with member cards below.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 2: Team Leader */}
            <section
              aria-labelledby="sec-leader-details"
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
            >
              <div className="flex items-center gap-3 mb-6">
                <span className="font-display text-lg font-black text-[var(--lime)]">
                  02
                </span>
                <h2
                  id="sec-leader-details"
                  className="font-display text-lg sm:text-xl font-bold uppercase tracking-tight text-[var(--fg)]"
                >
                  Team Leader
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label
                    htmlFor="leader.fullName"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                  >
                    Full Name <span className="text-[var(--lime)]">*</span>
                  </label>
                  <input
                    id="leader.fullName"
                    ref={registerFieldRef("leader.fullName")}
                    type="text"
                    required
                    placeholder="Leader full name"
                    value={formData.leader.fullName}
                    onChange={(e) => {
                      clearServerField("leader.fullName");
                      setFormData((prev) => ({
                        ...prev,
                        leader: { ...prev.leader, fullName: e.target.value },
                      }));
                    }}
                    onBlur={() => markTouched("leader.fullName")}
                    aria-invalid={Boolean(visibleErrors["leader.fullName"])}
                    aria-describedby={
                      visibleErrors["leader.fullName"]
                        ? "leader-fullName-error"
                        : undefined
                    }
                    className={getInputClass(
                      Boolean(visibleErrors["leader.fullName"])
                    )}
                  />
                  {visibleErrors["leader.fullName"] && (
                    <p
                      id="leader-fullName-error"
                      role="alert"
                      className="mt-1.5 text-xs text-red-400"
                    >
                      {visibleErrors["leader.fullName"]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="leader.phone"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                  >
                    Contact Number <span className="text-[var(--lime)]">*</span>
                  </label>
                  <input
                    id="leader.phone"
                    ref={registerFieldRef("leader.phone")}
                    type="tel"
                    inputMode="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={formData.leader.phone}
                    onChange={(e) => {
                      clearServerField("leader.phone");
                      setFormData((prev) => ({
                        ...prev,
                        leader: { ...prev.leader, phone: e.target.value },
                      }));
                    }}
                    onBlur={() => markTouched("leader.phone")}
                    aria-invalid={Boolean(visibleErrors["leader.phone"])}
                    aria-describedby={
                      visibleErrors["leader.phone"]
                        ? "leader-phone-error"
                        : undefined
                    }
                    className={getInputClass(
                      Boolean(visibleErrors["leader.phone"])
                    )}
                  />
                  {visibleErrors["leader.phone"] && (
                    <p
                      id="leader-phone-error"
                      role="alert"
                      className="mt-1.5 text-xs text-red-400"
                    >
                      {visibleErrors["leader.phone"]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="leader.email"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                  >
                    Email <span className="text-[var(--lime)]">*</span>
                  </label>
                  <input
                    id="leader.email"
                    ref={registerFieldRef("leader.email")}
                    type="email"
                    required
                    placeholder="leader@college.edu"
                    value={formData.leader.email}
                    onChange={(e) => {
                      clearServerField("leader.email");
                      setFormData((prev) => ({
                        ...prev,
                        leader: { ...prev.leader, email: e.target.value },
                      }));
                    }}
                    onBlur={() => markTouched("leader.email")}
                    aria-invalid={Boolean(visibleErrors["leader.email"])}
                    aria-describedby={
                      visibleErrors["leader.email"]
                        ? "leader-email-error"
                        : undefined
                    }
                    className={getInputClass(
                      Boolean(visibleErrors["leader.email"])
                    )}
                  />
                  {visibleErrors["leader.email"] && (
                    <p
                      id="leader-email-error"
                      role="alert"
                      className="mt-1.5 text-xs text-red-400"
                    >
                      {visibleErrors["leader.email"]}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Section 3: Team Members (Dynamic) */}
            <section
              aria-labelledby="sec-members-details"
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <span className="font-display text-lg font-black text-[var(--lime)]">
                    03
                  </span>
                  <div>
                    <h2
                      id="sec-members-details"
                      className="font-display text-lg sm:text-xl font-bold uppercase tracking-tight text-[var(--fg)]"
                    >
                      Team Members
                    </h2>
                    <p className="text-xs text-[var(--muted)]">
                      Showing {formData.members.length} additional{" "}
                      {formData.members.length === 1 ? "member" : "members"}{" "}
                      (Team size: {teamSize} /{" "}
                      {REGISTRATION_CONFIG.maxTeamSize})
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddMember}
                  disabled={teamSize >= REGISTRATION_CONFIG.maxTeamSize}
                  className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-full border border-[var(--border-lime)] bg-[var(--lime)]/10 hover:bg-[var(--lime)] hover:text-[#111111] disabled:opacity-40 disabled:pointer-events-none px-4 py-2 text-xs font-display font-bold uppercase tracking-wider text-[var(--lime)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)]"
                >
                  <Plus size={14} />
                  <span>Add Member</span>
                </button>
              </div>

              <div className="space-y-5">
                {formData.members.map((member, idx) => {
                  const memberNum = idx + 2;
                  const nameKey = `members.${idx}.fullName`;
                  const phoneKey = `members.${idx}.phone`;
                  const emailKey = `members.${idx}.email`;

                  return (
                    <div
                      key={member.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--bg)]/70 p-5 sm:p-6"
                    >
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <h3 className="font-display text-sm sm:text-base font-bold uppercase tracking-wide text-[var(--lime)]">
                          Member {memberNum}
                        </h3>

                        {teamSize > REGISTRATION_CONFIG.minTeamSize && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(idx)}
                            aria-label={`Remove Member ${memberNum}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] hover:border-red-400/60 hover:text-red-300 px-3 py-1 text-xs font-medium text-[var(--muted)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)]"
                          >
                            <Trash2 size={13} />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label
                            htmlFor={nameKey}
                            className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                          >
                            Full Name{" "}
                            <span className="text-[var(--lime)]">*</span>
                          </label>
                          <input
                            id={nameKey}
                            ref={registerFieldRef(nameKey)}
                            type="text"
                            required
                            placeholder={`Member ${memberNum} name`}
                            value={member.fullName}
                            onChange={(e) => {
                              clearServerField(nameKey);
                              const val = e.target.value;
                              setFormData((prev) => ({
                                ...prev,
                                members: prev.members.map((m, i) =>
                                  i === idx ? { ...m, fullName: val } : m
                                ),
                              }));
                            }}
                            onBlur={() => markTouched(nameKey)}
                            aria-invalid={Boolean(visibleErrors[nameKey])}
                            aria-describedby={
                              visibleErrors[nameKey]
                                ? `${nameKey}-error`
                                : undefined
                            }
                            className={getInputClass(
                              Boolean(visibleErrors[nameKey])
                            )}
                          />
                          {visibleErrors[nameKey] && (
                            <p
                              id={`${nameKey}-error`}
                              role="alert"
                              className="mt-1.5 text-xs text-red-400"
                            >
                              {visibleErrors[nameKey]}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor={phoneKey}
                            className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                          >
                            Contact Number{" "}
                            <span className="text-[var(--lime)]">*</span>
                          </label>
                          <input
                            id={phoneKey}
                            ref={registerFieldRef(phoneKey)}
                            type="tel"
                            inputMode="tel"
                            required
                            placeholder="10-digit mobile"
                            value={member.phone}
                            onChange={(e) => {
                              clearServerField(phoneKey);
                              const val = e.target.value;
                              setFormData((prev) => ({
                                ...prev,
                                members: prev.members.map((m, i) =>
                                  i === idx ? { ...m, phone: val } : m
                                ),
                              }));
                            }}
                            onBlur={() => markTouched(phoneKey)}
                            aria-invalid={Boolean(visibleErrors[phoneKey])}
                            aria-describedby={
                              visibleErrors[phoneKey]
                                ? `${phoneKey}-error`
                                : undefined
                            }
                            className={getInputClass(
                              Boolean(visibleErrors[phoneKey])
                            )}
                          />
                          {visibleErrors[phoneKey] && (
                            <p
                              id={`${phoneKey}-error`}
                              role="alert"
                              className="mt-1.5 text-xs text-red-400"
                            >
                              {visibleErrors[phoneKey]}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor={emailKey}
                            className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2"
                          >
                            Email <span className="text-[var(--lime)]">*</span>
                          </label>
                          <input
                            id={emailKey}
                            ref={registerFieldRef(emailKey)}
                            type="email"
                            required
                            placeholder={`member${memberNum}@college.edu`}
                            value={member.email}
                            onChange={(e) => {
                              clearServerField(emailKey);
                              const val = e.target.value;
                              setFormData((prev) => ({
                                ...prev,
                                members: prev.members.map((m, i) =>
                                  i === idx ? { ...m, email: val } : m
                                ),
                              }));
                            }}
                            onBlur={() => markTouched(emailKey)}
                            aria-invalid={Boolean(visibleErrors[emailKey])}
                            aria-describedby={
                              visibleErrors[emailKey]
                                ? `${emailKey}-error`
                                : undefined
                            }
                            className={getInputClass(
                              Boolean(visibleErrors[emailKey])
                            )}
                          />
                          {visibleErrors[emailKey] && (
                            <p
                              id={`${emailKey}-error`}
                              role="alert"
                              className="mt-1.5 text-xs text-red-400"
                            >
                              {visibleErrors[emailKey]}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Consent & Submit */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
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
                  aria-invalid={Boolean(visibleErrors.consent)}
                  aria-describedby={
                    visibleErrors.consent ? "consent-error" : undefined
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
              {visibleErrors.consent && (
                <p
                  id="consent-error"
                  role="alert"
                  className="mt-2 text-xs text-red-400"
                >
                  {visibleErrors.consent}
                </p>
              )}

              {bannerError && (
                <div
                  role="alert"
                  className="mt-6 rounded-xl border border-red-400/50 bg-red-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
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

              <div className="mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-[var(--muted)]">
                  Saving to Google Sheets can take a few seconds &mdash; please
                  wait once submitted.
                </p>

                <KineticButton
                  type="submit"
                  variant="primary"
                  disabled={isSubmitting}
                  loading={isSubmitting}
                >
                  {isSubmitting
                    ? "Submitting Registration..."
                    : "Submit Team Registration"}
                </KineticButton>
              </div>
            </section>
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
            : pendingDiscard?.type === "resize"
              ? `Reducing the team size to ${pendingDiscard.targetSize} will discard the details entered for ${pendingDiscard.removedLabels.join(", ")}.`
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
            applyTeamResize(action.targetSize);
          }
        }}
      />
    </div>
  );
}
