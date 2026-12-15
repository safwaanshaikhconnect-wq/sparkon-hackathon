"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  ImageIcon,
  MessageCircle,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import { REGISTRATION_CONFIG } from "@/lib/registration-config";
import { processPaymentScreenshot } from "@/lib/payment-image";
import {
  buildPaymentConfirmPayload,
  validatePaymentConfirmForm,
  type FieldErrors,
  type PaymentConfirmFormData,
} from "@/lib/registration-validation";
import { submitPaymentConfirmation } from "@/lib/registration-api";
import { KineticButton } from "@/components/shared/KineticButton";

interface ConfirmReceipt {
  registrationId: string;
  teamName: string;
  eventName: string;
  amountInr: number;
  transactionId: string;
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

const LABEL_CLASS =
  "block text-xs font-semibold uppercase tracking-wider text-[var(--fg)] mb-2";

const ORDERED_KEYS = [
  "registrationId",
  "leaderEmail",
  "transactionId",
  "paymentProof",
] as const;

export function ConfirmPaymentClient() {
  const pageRef = useRef<HTMLDivElement>(null);
  const loadedAtRef = useRef<number>(Date.now());
  const proofInputRef = useRef<HTMLInputElement>(null);
  const fieldRefs = useRef<Record<string, HTMLElement | null>>({});

  const [formData, setFormData] = useState<PaymentConfirmFormData>({
    registrationId: "",
    leaderEmail: "",
    transactionId: "",
    paymentProof: null,
  });
  const [honeypot, setHoneypot] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [proofUploadError, setProofUploadError] = useState<string | null>(null);
  const [isProcessingProof, setIsProcessingProof] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bannerError, setBannerError] = useState<{
    message: string;
    canRetry: boolean;
  } | null>(null);
  const [receipt, setReceipt] = useState<ConfirmReceipt | null>(null);

  const registerFieldRef = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      fieldRefs.current[key] = el;
    },
    []
  );

  // Prefill ?id=SPK-0001&email=... without useSearchParams so static build stays clean
  useEffect(() => {
    loadedAtRef.current = Date.now();
    const params = new URLSearchParams(window.location.search);
    const idParam = params.get("id")?.trim().toUpperCase() ?? "";
    const emailParam = params.get("email")?.trim() ?? "";
    if (idParam || emailParam) {
      setFormData((prev) => ({
        ...prev,
        registrationId: idParam || prev.registrationId,
        leaderEmail: emailParam || prev.leaderEmail,
      }));
    }
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        pageRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }
      );
    }, pageRef);
    return () => ctx.revert();
  }, []);

  const clientErrors = useMemo(
    () => validatePaymentConfirmForm(formData),
    [formData]
  );

  const visibleErrors: FieldErrors = useMemo(() => {
    const out: FieldErrors = {};
    for (const [k, v] of Object.entries(clientErrors)) {
      if (submitAttempted || touched[k]) out[k] = v;
    }
    for (const [k, v] of Object.entries(serverErrors)) {
      out[k] = v;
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
  };

  const markTouched = (key: string) => {
    setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const focusFirstError = (errors: FieldErrors) => {
    const firstKey =
      ORDERED_KEYS.find((k) => Boolean(errors[k])) ?? Object.keys(errors)[0];
    if (!firstKey) return;
    const target = fieldRefs.current[firstKey];
    if (target) {
      const behavior: ScrollBehavior = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
        ? "auto"
        : "smooth";
      target.scrollIntoView({ behavior, block: "center" });
      window.setTimeout(() => target.focus({ preventScroll: true }), 150);
    }
  };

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
      if (proofInputRef.current) proofInputRef.current.value = "";
    } finally {
      setIsProcessingProof(false);
    }
  };

  const handleRemoveProof = () => {
    setProofUploadError(null);
    clearServerField("paymentProof");
    markTouched("paymentProof");
    setFormData((prev) => ({ ...prev, paymentProof: null }));
    if (proofInputRef.current) proofInputRef.current.value = "";
  };

  const executeSubmit = async () => {
    setSubmitAttempted(true);
    setBannerError(null);
    setServerErrors({});

    const errors = validatePaymentConfirmForm(formData);
    if (Object.keys(errors).length > 0) {
      focusFirstError(errors);
      return;
    }

    const elapsedMs = Math.max(0, Date.now() - loadedAtRef.current);
    const payload = buildPaymentConfirmPayload(formData, {
      token: REGISTRATION_CONFIG.sharedToken,
      elapsedMs,
      honeypot,
    });

    setIsSubmitting(true);
    const res = await submitPaymentConfirmation(payload);
    setIsSubmitting(false);

    if (res.ok && res.registrationId) {
      setReceipt({
        registrationId: res.registrationId,
        teamName: res.teamName ?? "Registered Entry",
        eventName: res.eventName ?? "SPARKON 2K26",
        amountInr:
          typeof res.amountInr === "number"
            ? res.amountInr
            : REGISTRATION_CONFIG.feePerPersonInr,
        transactionId: res.transactionId ?? payload.transactionId,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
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
      res.code === "UPLOAD_ERROR" ||
      res.code === "INVALID_RESPONSE";
    setBannerError({
      message:
        res.message || "Could not submit payment proof. Please try again.",
      canRetry: retryable,
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    void executeSubmit();
  };

  const err = (k: string) => visibleErrors[k];

  return (
    <div
      ref={pageRef}
      className="relative min-h-screen bg-[var(--bg)] pt-28 sm:pt-32 pb-24 px-4 sm:px-8"
    >
      <div className="max-w-2xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)] hover:text-[var(--lime)] transition-colors mb-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)] rounded"
        >
          <ArrowLeft size={14} />
          <span>Back to Home</span>
        </Link>

        <div className="mb-6">
          <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)] leading-none mb-1">
            SPARKON 2K26 &bull; PAYMENT PROOF
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-[var(--fg)]">
            CONFIRM PAYMENT
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[var(--muted)]">
            Already registered? Complete your payment and attach your Transaction
            ID &amp; screenshot below to confirm your seat.
          </p>
        </div>

        {receipt ? (
          <section
            aria-label="Payment Proof Submitted"
            className="rounded-2xl border border-[var(--border-lime)] bg-[var(--surface)] p-7 sm:p-10 text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-[var(--lime)] text-[#111111] flex items-center justify-center mx-auto mb-5 shadow-[0_10px_30px_rgba(200,255,46,0.25)]">
              <CheckCircle2 size={28} />
            </div>

            <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)]">
              Proof received!
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[var(--fg)] mt-1">
              Pending Verification
            </h2>

            <div className="mt-6 space-y-1.5 text-sm text-[var(--muted)]">
              <p className="text-[var(--fg)]">
                Registration ID:{" "}
                <span className="font-display font-bold text-[var(--lime)]">
                  {receipt.registrationId}
                </span>
              </p>
              <p>
                {receipt.teamName} &bull; {receipt.eventName}
              </p>
              <p>
                Amount:{" "}
                <span className="text-[var(--fg)] font-semibold">
                  ₹{receipt.amountInr}
                </span>{" "}
                &bull; Txn ID:{" "}
                <span className="font-mono text-[var(--fg)]">
                  {receipt.transactionId}
                </span>
              </p>
            </div>

            <p className="mt-4 text-sm text-[var(--muted)] max-w-md mx-auto leading-relaxed">
              Your payment proof is now saved and pending verification by our
              organising team.
            </p>

            <div className="mt-6 rounded-2xl border border-[var(--border-lime)] bg-[var(--bg)]/80 p-5 max-w-md mx-auto">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--lime)]">
                Official Participants Group
              </p>
              <div className="mt-3 flex flex-col items-center">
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
                    className="w-44 sm:w-48 h-auto rounded-xl object-contain"
                  />
                </a>
                <p className="mt-2 text-[11px] text-[var(--muted)]">
                  Scan QR with WhatsApp or tap below to join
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
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="confirm-website-hp">Leave this field blank</label>
              <input
                id="confirm-website-hp"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="new-password"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {/* Fee & Payment Link Card */}
            <div className="rounded-2xl border border-[var(--border-lime)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Registration Fee
                  </p>
                  <p className="text-sm font-semibold text-[var(--fg)] mt-0.5">
                    ₹{REGISTRATION_CONFIG.feePerPersonInr} per person{" "}
                    <span className="text-[var(--lime)]">
                      (E-Sports: ₹50 per player)
                    </span>
                    <span className="block text-xs font-normal text-[var(--muted)] mt-0.5">
                      Other events: ₹100–₹500 (1–5 members) &bull; E-Sports: ₹200
                      (4 players)
                    </span>
                  </p>
                </div>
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
            </div>

            {/* Form Card */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-8 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="registrationId" className={LABEL_CLASS}>
                    Registration ID{" "}
                    <span className="text-[var(--lime)]">*</span>
                  </label>
                  <input
                    id="registrationId"
                    ref={registerFieldRef("registrationId")}
                    type="text"
                    placeholder="SPK-0001"
                    value={formData.registrationId}
                    onChange={(e) => {
                      clearServerField("registrationId");
                      setFormData((prev) => ({
                        ...prev,
                        registrationId: e.target.value.toUpperCase(),
                      }));
                    }}
                    onBlur={() => markTouched("registrationId")}
                    aria-invalid={Boolean(err("registrationId"))}
                    aria-describedby={
                      err("registrationId")
                        ? "registrationId-error"
                        : undefined
                    }
                    className={getInputClass(Boolean(err("registrationId")))}
                  />
                  {err("registrationId") && (
                    <p
                      id="registrationId-error"
                      role="alert"
                      className="mt-1.5 text-xs text-red-400"
                    >
                      {err("registrationId")}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="leaderEmail" className={LABEL_CLASS}>
                    Registered Email{" "}
                    <span className="text-[var(--lime)]">*</span>
                  </label>
                  <input
                    id="leaderEmail"
                    ref={registerFieldRef("leaderEmail")}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@college.edu"
                    value={formData.leaderEmail}
                    onChange={(e) => {
                      clearServerField("leaderEmail");
                      setFormData((prev) => ({
                        ...prev,
                        leaderEmail: e.target.value,
                      }));
                    }}
                    onBlur={() => markTouched("leaderEmail")}
                    aria-invalid={Boolean(err("leaderEmail"))}
                    aria-describedby={
                      err("leaderEmail") ? "leaderEmail-error" : undefined
                    }
                    className={getInputClass(Boolean(err("leaderEmail")))}
                  />
                  {err("leaderEmail") && (
                    <p
                      id="leaderEmail-error"
                      role="alert"
                      className="mt-1.5 text-xs text-red-400"
                    >
                      {err("leaderEmail")}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="transactionId" className={LABEL_CLASS}>
                  Transaction ID / UTR{" "}
                  <span className="text-[var(--lime)]">*</span>
                </label>
                <input
                  id="transactionId"
                  ref={registerFieldRef("transactionId")}
                  type="text"
                  maxLength={64}
                  autoComplete="off"
                  placeholder="e.g. 432198765432 or TXN123456"
                  value={formData.transactionId}
                  onChange={(e) => {
                    clearServerField("transactionId");
                    setFormData((prev) => ({
                      ...prev,
                      transactionId: e.target.value,
                    }));
                  }}
                  onBlur={() => markTouched("transactionId")}
                  aria-invalid={Boolean(err("transactionId"))}
                  aria-describedby={
                    err("transactionId") ? "transactionId-error" : undefined
                  }
                  className={getInputClass(Boolean(err("transactionId")))}
                />
                {err("transactionId") && (
                  <p
                    id="transactionId-error"
                    role="alert"
                    className="mt-1.5 text-xs text-red-400"
                  >
                    {err("transactionId")}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="confirmPaymentProof" className={LABEL_CLASS}>
                  Payment Screenshot{" "}
                  <span className="text-[var(--lime)]">*</span>
                </label>
                <input
                  ref={(el) => {
                    proofInputRef.current = el;
                    registerFieldRef("paymentProof")(el);
                  }}
                  id="confirmPaymentProof"
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  onChange={(e) => void handleProofFileChange(e)}
                  aria-invalid={Boolean(
                    proofUploadError || err("paymentProof")
                  )}
                  aria-describedby={
                    proofUploadError || err("paymentProof")
                      ? "confirmPaymentProof-error"
                      : "confirmPaymentProof-hint"
                  }
                  className="sr-only"
                />

                {!formData.paymentProof ? (
                  <label
                    htmlFor="confirmPaymentProof"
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
                      id="confirmPaymentProof-hint"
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
                            Math.round(formData.paymentProof.sizeBytes / 1024)
                          )}{" "}
                          KB &bull; Ready to upload
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <label
                        htmlFor="confirmPaymentProof"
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
                    id="confirmPaymentProof-error"
                    role="alert"
                    className="mt-1.5 text-xs text-red-400"
                  >
                    {proofUploadError || err("paymentProof")}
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
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-[11px] text-[var(--muted)]">
                  Uploading your proof can take a few seconds &mdash; please
                  wait once submitted.
                </p>
                <KineticButton
                  type="submit"
                  variant="primary"
                  disabled={isSubmitting}
                  loading={isSubmitting}
                >
                  {isSubmitting ? "Submitting..." : "Submit Payment Proof"}
                </KineticButton>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
