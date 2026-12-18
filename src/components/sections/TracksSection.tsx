"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Sparkles,
  Users,
} from "lucide-react";
import { COMPETITIONS, type CompetitionCategory } from "@/lib/data";
import { isEventClosed } from "@/lib/registration-config";
import { KineticButton } from "@/components/shared/KineticButton";
import { RulebookDownloadButton } from "@/components/shared/RulebookDownloadButton";

type FilterOption = "All" | CompetitionCategory;

export function TracksSection() {
  const [filter, setFilter] = useState<FilterOption>("All");
  const filteredCompetitions = useMemo(
    () =>
      filter === "All"
        ? COMPETITIONS
        : COMPETITIONS.filter((c) => c.category === filter),
    [filter]
  );

  const [activeId, setActiveId] = useState<string>(COMPETITIONS[0].id);
  const [mobileOpenId, setMobileOpenId] = useState<string | null>(null);

  const activeComp =
    filteredCompetitions.find((c) => c.id === activeId) ??
    filteredCompetitions[0] ??
    COMPETITIONS[0];

  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<(HTMLDivElement | null)[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelInnerRef = useRef<HTMLDivElement>(null);
  const rulesListRef = useRef<HTMLUListElement>(null);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const validItems = itemsRef.current.filter(Boolean);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 82%",
          toggleActions: "play none none none",
        },
      });

      if (headerRef.current) {
        tl.fromTo(
          headerRef.current,
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }
        );
      }

      if (validItems.length > 0) {
        tl.fromTo(
          validItems,
          { x: -18, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.06,
            ease: "power3.out",
          },
          "-=0.35"
        );
      }

      if (panelRef.current) {
        tl.fromTo(
          panelRef.current,
          {
            clipPath: "inset(10% 0% 0% 0% round 16px)",
            opacity: 0,
            y: 16,
          },
          {
            clipPath: "inset(0% 0% 0% 0% round 16px)",
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power3.out",
          },
          "-=0.45"
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const ctx = gsap.context(() => {
      if (panelInnerRef.current) {
        gsap.fromTo(
          panelInnerRef.current,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.36, ease: "power2.out" }
        );
      }
      if (rulesListRef.current) {
        gsap.fromTo(
          rulesListRef.current.children,
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.34,
            stagger: 0.06,
            ease: "power2.out",
            delay: 0.06,
          }
        );
      }
    }, panelRef);

    return () => ctx.revert();
  }, [activeComp.id]);

  const handleFilterChange = (nextFilter: FilterOption) => {
    setFilter(nextFilter);
    const nextList =
      nextFilter === "All"
        ? COMPETITIONS
        : COMPETITIONS.filter((c) => c.category === nextFilter);
    if (nextList.length > 0 && !nextList.some((c) => c.id === activeId)) {
      setActiveId(nextList[0].id);
    }
    setMobileOpenId(null);
  };

  const handleTrackClick = (compId: string) => {
    setActiveId(compId);
    setMobileOpenId((prev) => (prev === compId ? null : compId));
  };

  return (
    <section
      id="events"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--border)] bg-[var(--surface)]/30"
      aria-label="Day 1 Competitions"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Heading + Filter Pills */}
        <div
          ref={headerRef}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-12"
        >
          <div>
            <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)] leading-none mb-1">
              Day 1 &mdash; December 21, 2026
            </p>
            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-[var(--fg)]">
              COMPETITIONS
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-[var(--muted)] max-w-sm leading-relaxed">
              Choose{" "}
              <span className="text-[var(--fg)] font-semibold">1 of 7</span>{" "}
              SPARKON 2K26 events — either one Day-1 competition or the Day-2
              Project Expo.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
              <div
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1"
                role="group"
                aria-label="Filter Day 1 events by category"
              >
                {(["All", "Technical", "Non-Technical"] as const).map((opt) => {
                  const count =
                    opt === "All"
                      ? COMPETITIONS.length
                      : COMPETITIONS.filter((c) => c.category === opt).length;
                  const active = filter === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleFilterChange(opt)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "bg-[var(--lime)] text-[#111111]"
                          : "text-[var(--muted)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {opt} ({count})
                    </button>
                  );
                })}
              </div>
              <RulebookDownloadButton variant="pill" label="Rulebook PDF" />
            </div>
          </div>
        </div>

        {/* Asymmetrical 12-Column Explorer (Desktop split, Mobile inline accordion) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Selectable Event Rows */}
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            {filteredCompetitions.map((comp, idx) => {
              const isDesktopSelected = comp.id === activeComp.id;
              const isMobileOpen = mobileOpenId === comp.id;

              return (
                <div
                  key={comp.id}
                  ref={(el) => {
                    itemsRef.current[idx] = el;
                  }}
                  className={`rounded-xl border transition-all duration-200 overflow-hidden ${
                    isMobileOpen
                      ? "bg-[var(--surface-2)] border-[var(--border-lime)] shadow-[0_0_0_1px_rgba(200,255,46,0.18)]"
                      : "bg-[var(--surface)] border-[var(--border)]"
                  } ${
                    isDesktopSelected
                      ? "lg:bg-[var(--surface-2)] lg:border-[var(--border-lime)] lg:shadow-[0_0_0_1px_rgba(200,255,46,0.18)]"
                      : "lg:bg-[var(--surface)] lg:border-[var(--border)] lg:hover:border-white/25 lg:hover:bg-[var(--surface-2)]/50"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isMobileOpen}
                    onClick={() => handleTrackClick(comp.id)}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span
                        className={`font-display text-sm font-black mt-0.5 shrink-0 ${
                          isMobileOpen
                            ? "text-[var(--lime)]"
                            : "text-[var(--muted)]"
                        } ${
                          isDesktopSelected
                            ? "lg:text-[var(--lime)]"
                            : "lg:text-[var(--muted)]"
                        }`}
                      >
                        {comp.number}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`font-display text-sm sm:text-base font-bold tracking-tight leading-snug lg:truncate ${
                            isMobileOpen
                              ? "text-[var(--fg)]"
                              : "text-[var(--fg)]/85"
                          } ${
                            isDesktopSelected
                              ? "lg:text-[var(--fg)]"
                              : "lg:text-[var(--fg)]/80"
                          }`}
                        >
                          {comp.title}
                        </p>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                              isMobileOpen
                                ? "border-[var(--border-lime)] bg-[var(--lime)]/10 text-[var(--lime)]"
                                : "border-[var(--border)] bg-[var(--bg)]/60 text-[var(--muted)]"
                            } ${
                              isDesktopSelected
                                ? "lg:border-[var(--border-lime)] lg:bg-[var(--lime)]/10 lg:text-[var(--lime)]"
                                : "lg:border-[var(--border)] lg:bg-[var(--bg)]/60 lg:text-[var(--muted)]"
                            }`}
                          >
                            {comp.category}
                          </span>
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--bg)]/60 text-[var(--muted)]">
                            {comp.teamSizeLabel}
                          </span>
                          {isEventClosed(comp.id) && (
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-red-400/40 bg-red-500/15 text-red-300">
                              Registrations Closed
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <ChevronDown
                      size={18}
                      className={`lg:hidden shrink-0 transition-transform duration-300 ${
                        isMobileOpen
                          ? "rotate-180 text-[var(--lime)]"
                          : "rotate-0 text-[var(--muted)]"
                      }`}
                      aria-hidden="true"
                    />
                    <ArrowRight
                      size={16}
                      className={`hidden lg:block shrink-0 transition-transform ${
                        isDesktopSelected
                          ? "text-[var(--lime)] translate-x-0.5"
                          : "text-[var(--muted)]"
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {/* Mobile Inline Expandable Content Directly Under Card */}
                  <div className="lg:hidden">
                    <div
                      className={`accordion-grid ${
                        isMobileOpen
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-5 pb-5 pt-4 border-t border-[var(--border)] bg-[var(--surface)]/80">
                          <div className="flex flex-wrap gap-2 mb-3 text-[11px] text-[var(--lime)] font-semibold">
                            <span className="inline-flex items-center gap-1">
                              <Clock size={12} /> {comp.duration}
                            </span>
                            <span>&bull;</span>
                            <span className="inline-flex items-center gap-1">
                              <Users size={12} /> {comp.teamSizeLabel}
                            </span>
                          </div>

                          <p className="text-sm text-[var(--fg)]/85 leading-relaxed mb-5">
                            {comp.summary}
                          </p>

                          <div className="pt-4 border-t border-[var(--border)]">
                            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--lime)] mb-3">
                              <Sparkles size={13} />
                              <span>Format &amp; Rules</span>
                            </div>
                            <ul className="space-y-2.5 mb-5">
                              {comp.rules.map((rule) => (
                                <li
                                  key={rule}
                                  className="flex items-start gap-2.5 text-xs text-[var(--muted)] leading-relaxed"
                                >
                                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--lime)] shrink-0" />
                                  <span>{rule}</span>
                                </li>
                              ))}
                            </ul>

                            {isEventClosed(comp.id) ? (
                              <div className="w-full rounded-xl border border-red-400/40 bg-red-500/10 px-5 py-3 text-xs font-bold uppercase tracking-wider text-red-300 text-center">
                                Registrations Closed for {comp.title}
                              </div>
                            ) : (
                              <KineticButton
                                variant="outline"
                                href={`/register?event=${comp.id}`}
                                className="w-full"
                              >
                                Register for {comp.title}
                              </KineticButton>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Desktop Active Competition Detail Panel */}
          <div
            ref={panelRef}
            className="hidden lg:block lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-10 relative overflow-hidden"
          >
            <div ref={panelInnerRef}>
              <span
                className="pointer-events-none select-none absolute -top-4 right-5 font-display text-8xl sm:text-9xl font-black text-[var(--lime)]/10 leading-none"
                aria-hidden="true"
              >
                {activeComp.number}
              </span>

              <div className="relative z-10">
                <div className="flex flex-wrap items-center gap-2 mb-5">
                  <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[var(--lime)] text-[#111111]">
                    {activeComp.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border border-[var(--border-lime)] bg-[var(--lime)]/10 text-[var(--lime)]">
                    <Users size={13} />
                    {activeComp.teamSizeLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[var(--fg)]">
                    <Clock size={13} className="text-[var(--lime)]" />
                    {activeComp.duration}
                  </span>
                </div>

                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--fg)] tracking-tight mb-4">
                  {activeComp.title}
                </h3>

                <p className="text-sm sm:text-base text-[var(--fg)]/85 leading-relaxed mb-8">
                  {activeComp.summary}
                </p>

                <div className="pt-6 border-t border-[var(--border)]">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--lime)] mb-4">
                    <Sparkles size={14} />
                    <span>Event Format &amp; Rules</span>
                  </div>
                  <ul ref={rulesListRef} className="space-y-3 mb-8">
                    {activeComp.rules.map((rule) => (
                      <li
                        key={rule}
                        className="flex items-start gap-3 text-xs sm:text-sm text-[var(--muted)] leading-relaxed"
                      >
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--lime)] shrink-0" />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>

                  {isEventClosed(activeComp.id) ? (
                    <div className="inline-flex items-center justify-center rounded-xl border border-red-400/40 bg-red-500/10 px-6 py-3 text-xs font-bold uppercase tracking-wider text-red-300 text-center">
                      Registrations Closed for {activeComp.title}
                    </div>
                  ) : (
                    <KineticButton
                      variant="outline"
                      href={`/register?event=${activeComp.id}`}
                    >
                      Register for {activeComp.title}
                    </KineticButton>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
