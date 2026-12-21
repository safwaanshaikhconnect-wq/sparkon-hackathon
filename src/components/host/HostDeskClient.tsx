"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Smartphone,
  Users,
  X,
} from "lucide-react";
import {
  fetchHostTeams,
  verifyHostPayment,
  type HostPaymentMethod,
  type HostTeamRecord,
} from "@/lib/registration-api";

const SESSION_KEY = "sparkon_host_desk_session_v1";

type StatusFilter = "all" | "unverified" | "verified";

function isVerifiedStatus(status: string): boolean {
  const s = status.trim().toLowerCase();
  return s === "payment verified" || s === "verified";
}

function isCashPayment(ref: string): boolean {
  return ref.trim().toLowerCase().startsWith("cash");
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function HostDeskClient() {
  const [unlocked, setUnlocked] = useState(false);
  const [hostPin, setHostPin] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [hostName, setHostName] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [teams, setTeams] = useState<HostTeamRecord[]>([]);
  const [syncedAtIst, setSyncedAtIst] = useState("");
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [eventFilter, setEventFilter] = useState("all");

  const [refNotes, setRefNotes] = useState<Record<string, string>>({});
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmUndoId, setConfirmUndoId] = useState<string | null>(null);

  const loadRoster = useCallback(
    async (pin: string, volunteerName: string, isInitialUnlock = false) => {
      if (isInitialUnlock) {
        setUnlocking(true);
        setAuthError(null);
      } else {
        setLoading(true);
        setBanner(null);
      }

      const res = await fetchHostTeams(pin);

      if (isInitialUnlock) setUnlocking(false);
      else setLoading(false);

      if (!res.ok || !Array.isArray(res.teams)) {
        const msg = res.message || "Could not load registrations roster.";
        if (isInitialUnlock) {
          setAuthError(msg);
        } else {
          setBanner({ kind: "error", text: msg });
          if (res.code === "INVALID_PIN" || res.code === "HOST_PIN_NOT_SET") {
            setUnlocked(false);
            setHostPin("");
            setAuthError(msg);
            try {
              window.sessionStorage.removeItem(SESSION_KEY);
            } catch {
              // ignore
            }
          }
        }
        return false;
      }

      setTeams(res.teams);
      setSyncedAtIst(res.syncedAtIst ?? "");
      setHostPin(pin);
      setUnlocked(true);
      setAuthError(null);

      try {
        window.sessionStorage.setItem(
          SESSION_KEY,
          JSON.stringify({ pin, hostName: volunteerName })
        );
      } catch {
        // ignore
      }
      return true;
    },
    []
  );

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(SESSION_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { pin?: string; hostName?: string };
      if (parsed.pin) {
        setPinInput(parsed.pin);
        setHostName(parsed.hostName ?? "");
        void loadRoster(parsed.pin, parsed.hostName ?? "", true);
      }
    } catch {
      // ignore
    }
  }, [loadRoster]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) {
      setAuthError("Please enter the Host PIN.");
      return;
    }
    await loadRoster(pinInput.trim(), hostName.trim(), true);
  };

  const handleLock = () => {
    setUnlocked(false);
    setHostPin("");
    setPinInput("");
    setTeams([]);
    setBanner(null);
    setQuery("");
    setConfirmUndoId(null);
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  };

  const handleVerify = async (
    team: HostTeamRecord,
    method: HostPaymentMethod,
    undo = false,
    overrideAmount?: number
  ) => {
    setBusyId(team.registrationId);
    setBanner(null);
    setConfirmUndoId(null);
    setCardErrors((prev) => {
      const next = { ...prev };
      delete next[team.registrationId];
      return next;
    });

    const res = await verifyHostPayment({
      hostPin,
      registrationId: team.registrationId,
      paymentMethod: method,
      amountInr: undo ? undefined : overrideAmount,
      referenceNote: undo ? "" : refNotes[team.registrationId] ?? "",
      hostName: hostName.trim(),
      undo,
    });

    setBusyId(null);

    if (!res.ok) {
      const errMsg = res.message || `Failed to update ${team.registrationId}.`;
      setBanner({
        kind: "error",
        text: errMsg,
      });
      setCardErrors((prev) => ({
        ...prev,
        [team.registrationId]: errMsg,
      }));
      return;
    }

    setTeams((prev) =>
      prev.map((item) =>
        item.registrationId === team.registrationId
          ? {
              ...item,
              amountInr:
                typeof res.amountInr === "number"
                  ? res.amountInr
                  : !undo && typeof overrideAmount === "number"
                    ? overrideAmount
                    : item.amountInr,
              paymentStatus: res.paymentStatus ?? item.paymentStatus,
              paymentRef: res.paymentRef ?? item.paymentRef,
              notes: res.notes ?? item.notes,
            }
          : item
      )
    );

    if (!undo) {
      setRefNotes((prev) => {
        const next = { ...prev };
        delete next[team.registrationId];
        return next;
      });
      setCustomAmounts((prev) => {
        const next = { ...prev };
        delete next[team.registrationId];
        return next;
      });
    }

    setBanner({
      kind: "success",
      text: res.message || `Updated ${team.registrationId}.`,
    });
  };

  const eventOptions = useMemo(() => {
    const names = new Set<string>();
    teams.forEach((t) => {
      if (t.eventName) names.add(t.eventName);
    });
    return Array.from(names).sort();
  }, [teams]);

  const stats = useMemo(() => {
    let verifiedCount = 0;
    let cashTotal = 0;
    let upiTotal = 0;

    for (const t of teams) {
      if (isVerifiedStatus(t.paymentStatus)) {
        verifiedCount++;
        if (isCashPayment(t.paymentRef)) {
          cashTotal += t.amountInr;
        } else {
          upiTotal += t.amountInr;
        }
      }
    }

    return {
      total: teams.length,
      verifiedCount,
      pendingCount: teams.length - verifiedCount,
      cashTotal,
      upiTotal,
      grandTotal: cashTotal + upiTotal,
    };
  }, [teams]);

  const filteredTeams = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teams.filter((t) => {
      const verified = isVerifiedStatus(t.paymentStatus);
      if (statusFilter === "verified" && !verified) return false;
      if (statusFilter === "unverified" && verified) return false;
      if (eventFilter !== "all" && t.eventName !== eventFilter) return false;

      if (!q) return true;
      return (
        t.registrationId.toLowerCase().includes(q) ||
        t.leaderName.toLowerCase().includes(q) ||
        t.leaderPhone.toLowerCase().includes(q) ||
        t.teamName.toLowerCase().includes(q) ||
        t.college.toLowerCase().includes(q) ||
        t.leaderEmail.toLowerCase().includes(q)
      );
    });
  }, [teams, query, statusFilter, eventFilter]);

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[var(--bg)] pt-28 pb-20 px-4 sm:px-8 flex items-start justify-center">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7 sm:p-9">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-xl bg-[var(--lime)]/10 border border-[var(--border-lime)] flex items-center justify-center text-[var(--lime)]">
              <Lock size={20} />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--lime)]">
                Organizer Only
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--fg)]">
                Host Payment Desk
              </h1>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed mb-6">
            Enter your Host PIN to search registrations by Team ID, leader name,
            or phone number and mark on-spot Cash / UPI payments as verified.
          </p>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label
                htmlFor="host-pin"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5"
              >
                Host PIN
              </label>
              <input
                id="host-pin"
                type="password"
                autoComplete="off"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter secret desk PIN"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/50 focus:outline-none focus:border-[var(--lime)]"
              />
            </div>

            <div>
              <label
                htmlFor="host-name"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5"
              >
                Your Name (optional, for audit log)
              </label>
              <input
                id="host-name"
                type="text"
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="e.g. Safwaan / Desk A"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/50 focus:outline-none focus:border-[var(--lime)]"
              />
            </div>

            {authError && (
              <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 flex items-start gap-2.5 text-xs text-red-200">
                <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-300" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={unlocking}
              className="w-full rounded-xl bg-[var(--lime)] hover:brightness-105 disabled:opacity-60 text-[#111111] font-bold text-sm uppercase tracking-wider py-3.5 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {unlocking ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Unlocking Desk...</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={17} />
                  <span>Unlock Desk</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-28 pb-24 px-4 sm:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--lime)] mb-1">
              SPARKON 2K26 &bull; Organizer Desk
              {hostName ? ` • ${hostName}` : ""}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--fg)]">
              On-Spot Payment Verification Desk
            </h1>
            {syncedAtIst && (
              <p className="text-xs text-[var(--muted)] mt-1">
                Last synced from Google Sheet at {syncedAtIst} IST
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadRoster(hostPin, hostName, false)}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--lime)] px-4 py-2.5 text-xs font-semibold text-[var(--fg)] transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleLock}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-red-400/60 hover:text-red-300 px-4 py-2.5 text-xs font-semibold text-[var(--muted)] transition cursor-pointer"
            >
              <LogOut size={14} />
              <span>Lock Desk</span>
            </button>
          </div>
        </div>

        {/* Live Totals Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Verified Teams
            </p>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-emerald-300 mt-1">
              {stats.verifiedCount}
              <span className="text-sm font-normal text-[var(--muted)]">
                /{stats.total}
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Pending
            </p>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-amber-300 mt-1">
              {stats.pendingCount}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Cash Collected
            </p>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-[var(--fg)] mt-1">
              {formatInr(stats.cashTotal)}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
              UPI Collected
            </p>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-[var(--fg)] mt-1">
              {formatInr(stats.upiTotal)}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-xl border border-[var(--border-lime)] bg-[var(--lime)]/10 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--lime)]">
              Total Verified
            </p>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-[var(--lime)] mt-1">
              {formatInr(stats.grandTotal)}
            </p>
          </div>
        </div>

        {/* Status Toast Banner */}
        {banner && (
          <div
            className={`mb-5 rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm ${
              banner.kind === "success"
                ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                : "border-red-400/40 bg-red-500/10 text-red-200"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {banner.kind === "success" ? (
                <CheckCircle2 size={16} className="shrink-0 text-emerald-300" />
              ) : (
                <AlertCircle size={16} className="shrink-0 text-red-300" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss notification"
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Search & Filters */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 mb-6 space-y-3">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)] pointer-events-none"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Team ID (SPK26-...), Leader Name, Phone, Team Name, or College..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-11 pr-10 py-3.5 text-sm sm:text-base text-[var(--fg)] placeholder:text-[var(--muted)]/55 focus:outline-none focus:border-[var(--lime)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "all", label: `All (${stats.total})` },
                  { id: "unverified", label: `Unverified (${stats.pendingCount})` },
                  { id: "verified", label: `Payment Verified (${stats.verifiedCount})` },
                ] as const
              ).map((pill) => {
                const active = statusFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStatusFilter(pill.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider border transition cursor-pointer ${
                      active
                        ? "bg-[var(--lime)] text-[#111111] border-[var(--lime)]"
                        : "bg-[var(--bg)] text-[var(--muted)] border-[var(--border)] hover:border-white/25 hover:text-[var(--fg)]"
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              aria-label="Filter by event"
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] focus:outline-none focus:border-[var(--lime)]"
            >
              <option value="all">All Events</option>
              {eventOptions.map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Team Cards */}
        {filteredTeams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 p-10 text-center">
            <p className="text-sm font-semibold text-[var(--fg)] mb-1">
              No matching teams found
            </p>
            <p className="text-xs text-[var(--muted)]">
              Try clearing your search filter or clicking Refresh.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTeams.map((team) => {
              const verified = isVerifiedStatus(team.paymentStatus);
              const isPendingProof =
                !verified &&
                team.paymentStatus.trim().toLowerCase() ===
                  "pending verification";
              const isBusy = busyId === team.registrationId;
              const rawAmount =
                customAmounts[team.registrationId] ?? String(team.amountInr);
              const parsedNum = Number(rawAmount);
              const effectiveAmount =
                rawAmount.trim() !== "" &&
                Number.isFinite(parsedNum) &&
                parsedNum >= 0 &&
                parsedNum <= 100000
                  ? Math.round(parsedNum)
                  : null;
              const isAdjusted =
                effectiveAmount !== null && effectiveAmount !== team.amountInr;

              return (
                <article
                  key={team.registrationId}
                  className={`rounded-2xl border p-5 sm:p-6 transition ${
                    verified
                      ? "border-emerald-400/35 bg-emerald-500/[0.04]"
                      : isPendingProof
                        ? "border-amber-400/40 bg-amber-500/[0.04]"
                        : "border-[var(--border)] bg-[var(--surface)]"
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                    {/* Left: Identity & Roster */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-[var(--lime)]/15 border border-[var(--border-lime)] text-[var(--lime)]">
                          {team.registrationId}
                        </span>
                        <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[var(--bg)] border border-[var(--border)] text-[var(--fg)]">
                          {team.eventName}
                        </span>
                        <span
                          className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border ${
                            verified
                              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                              : isPendingProof
                                ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
                                : "border-red-400/35 bg-red-500/10 text-red-300"
                          }`}
                        >
                          {verified ? "Payment Verified" : team.paymentStatus}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-2">
                        <h2 className="font-display text-lg sm:text-xl font-extrabold text-[var(--fg)]">
                          {team.leaderName || "Unnamed Leader"}
                        </h2>
                        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                          Leader &bull; Team: {team.teamName}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--muted)]">
                        {team.leaderPhone && (
                          <a
                            href={`tel:${team.leaderPhone}`}
                            className="inline-flex items-center gap-1.5 text-[var(--fg)] hover:text-[var(--lime)] font-mono"
                          >
                            <Phone size={12} className="text-[var(--lime)]" />
                            {team.leaderPhone}
                          </a>
                        )}
                        <span className="inline-flex items-center gap-1.5">
                          <Users size={12} className="text-[var(--lime)]" />
                          {team.teamSize} {team.teamSize === 1 ? "Member" : "Members"}
                        </span>
                        {team.college && <span>{team.college}</span>}
                      </div>

                      {team.members.length > 0 && (
                        <p className="mt-2 text-xs text-[var(--muted)]">
                          Members: {team.members.join(", ")}
                        </p>
                      )}

                      {team.paymentProofUrl && (
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <a
                            href={team.paymentProofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-amber-200 underline underline-offset-4"
                          >
                            <ExternalLink size={13} />
                            <span>View Online Payment Proof</span>
                          </a>
                          {team.paymentRef && (
                            <span className="font-mono text-[11px] text-[var(--muted)]">
                              Ref: {team.paymentRef}
                            </span>
                          )}
                        </div>
                      )}

                      {verified && (team.paymentRef || team.notes) && (
                        <div className="mt-3 pt-3 border-t border-emerald-400/20 text-xs text-emerald-200/85 space-y-1">
                          {team.paymentRef && (
                            <p className="font-mono">Ref: {team.paymentRef}</p>
                          )}
                          {team.notes && (
                            <p className="text-[11px] text-[var(--muted)]">
                              Audit: {team.notes}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right: Amount & 1-Tap Action */}
                    <div className="lg:w-72 shrink-0 flex flex-col gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-[var(--border)] lg:pl-5">
                      <div className="flex items-baseline justify-between lg:flex-col lg:items-end">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                          {verified ? "Amount Paid" : "Amount Payable"}
                        </span>
                        {verified ? (
                          <span className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--lime)]">
                            {formatInr(team.amountInr)}
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="font-display text-xl font-extrabold text-[var(--lime)]">
                              ₹
                            </span>
                            <input
                              type="number"
                              min={0}
                              max={100000}
                              step={10}
                              inputMode="numeric"
                              aria-label={`Payment amount for ${team.registrationId}`}
                              value={rawAmount}
                              onChange={(e) =>
                                setCustomAmounts((prev) => ({
                                  ...prev,
                                  [team.registrationId]: e.target.value,
                                }))
                              }
                              className="w-28 rounded-lg border border-[var(--border-lime)] bg-[var(--bg)] px-2.5 py-1.5 text-right font-display text-xl font-extrabold text-[var(--lime)] focus:outline-none focus:border-[var(--lime)]"
                            />
                          </div>
                        )}
                      </div>

                      {cardErrors[team.registrationId] && (
                        <div className="rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-2 text-[11px] text-red-200 flex items-start gap-2">
                          <AlertCircle size={13} className="shrink-0 mt-0.5 text-red-300" />
                          <span>{cardErrors[team.registrationId]}</span>
                        </div>
                      )}

                      {!verified ? (
                        <>
                          {team.amountInr > 0 && (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomAmounts((prev) => ({
                                    ...prev,
                                    [team.registrationId]: String(
                                      Math.max(0, (effectiveAmount ?? team.amountInr) - 100)
                                    ),
                                  }))
                                }
                                className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[10px] font-bold text-[var(--muted)] hover:border-[var(--lime)] hover:text-[var(--lime)] cursor-pointer"
                              >
                                -₹100
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomAmounts((prev) => ({
                                    ...prev,
                                    [team.registrationId]: String(
                                      Math.max(0, (effectiveAmount ?? team.amountInr) - 50)
                                    ),
                                  }))
                                }
                                className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[10px] font-bold text-[var(--muted)] hover:border-[var(--lime)] hover:text-[var(--lime)] cursor-pointer"
                              >
                                -₹50
                              </button>
                              {isAdjusted && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCustomAmounts((prev) => {
                                      const next = { ...prev };
                                      delete next[team.registrationId];
                                      return next;
                                    })
                                  }
                                  className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[10px] font-bold text-amber-300 hover:border-amber-300 cursor-pointer"
                                >
                                  Reset
                                </button>
                              )}
                            </div>
                          )}

                          {isAdjusted && (
                            <p className="text-[11px] text-amber-300/90 text-right">
                              Adjusted from {formatInr(team.amountInr)}
                            </p>
                          )}

                          <input
                            type="text"
                            value={refNotes[team.registrationId] ?? ""}
                            onChange={(e) =>
                              setRefNotes((prev) => ({
                                ...prev,
                                [team.registrationId]: e.target.value,
                              }))
                            }
                            placeholder="UTR / Ref note (optional)"
                            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] placeholder:text-[var(--muted)]/50 focus:outline-none focus:border-[var(--lime)]"
                          />
                          <div className="grid grid-cols-1 gap-2">
                            <button
                              type="button"
                              disabled={isBusy || effectiveAmount === null}
                              onClick={() =>
                                effectiveAmount !== null &&
                                void handleVerify(team, "Cash", false, effectiveAmount)
                              }
                              className="w-full rounded-xl bg-[var(--lime)] hover:brightness-105 disabled:opacity-60 text-[#111111] font-bold text-xs uppercase tracking-wider py-2.5 px-3 inline-flex items-center justify-center gap-2 transition cursor-pointer"
                            >
                              {isBusy ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Banknote size={15} />
                              )}
                              <span>
                                Verify Cash (
                                {effectiveAmount !== null
                                  ? formatInr(effectiveAmount)
                                  : "—"}
                                )
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || effectiveAmount === null}
                              onClick={() =>
                                effectiveAmount !== null &&
                                void handleVerify(
                                  team,
                                  team.paymentProofUrl ? "Online UPI" : "UPI",
                                  false,
                                  effectiveAmount
                                )
                              }
                              className="w-full rounded-xl border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-60 text-emerald-200 font-bold text-xs uppercase tracking-wider py-2.5 px-3 inline-flex items-center justify-center gap-2 transition cursor-pointer"
                            >
                              {isBusy ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Smartphone size={15} />
                              )}
                              <span>
                                {team.paymentProofUrl
                                  ? `Approve Online UPI (${effectiveAmount !== null ? formatInr(effectiveAmount) : "—"})`
                                  : `Verify UPI (${effectiveAmount !== null ? formatInr(effectiveAmount) : "—"})`}
                              </span>
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-col gap-2">
                          <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2.5 px-3 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                            <CheckCircle2 size={15} />
                            <span>Payment Verified</span>
                          </div>

                          {confirmUndoId === team.registrationId ? (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleVerify(team, "Cash", true)
                                }
                                className="flex-1 rounded-lg border border-red-400/50 bg-red-500/20 text-red-200 text-[11px] font-bold uppercase py-1.5 cursor-pointer disabled:opacity-60"
                              >
                                Confirm Undo
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmUndoId(null)}
                                className="rounded-lg border border-[var(--border)] text-[var(--muted)] text-[11px] font-semibold px-3 py-1.5 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmUndoId(team.registrationId)}
                              className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[var(--muted)] hover:text-red-300 py-1 cursor-pointer"
                            >
                              <RotateCcw size={12} />
                              <span>Undo</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
