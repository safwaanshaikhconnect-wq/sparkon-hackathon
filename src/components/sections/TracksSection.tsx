"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import { SDG_TRACKS } from "@/lib/data";

export function TracksSection() {
  const [activeId, setActiveId] = useState<string>(SDG_TRACKS[0].id);
  const [mobileOpenId, setMobileOpenId] = useState<string | null>(null);
  const activeTrack =
    SDG_TRACKS.find((t) => t.id === activeId) ?? SDG_TRACKS[0];

  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<(HTMLDivElement | null)[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelInnerRef = useRef<HTMLDivElement>(null);
  const ideasListRef = useRef<HTMLUListElement>(null);
  const hasMountedRef = useRef(false);

  // ScrollTrigger entrance animation (00:05-00:06 & 00:09-00:10)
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
            stagger: 0.07,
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

  // Animate desktop detail panel & MVP ideas on track selection change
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
          { opacity: 1, y: 0, duration: 0.38, ease: "power2.out" }
        );
      }
      if (ideasListRef.current) {
        gsap.fromTo(
          ideasListRef.current.children,
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.35,
            stagger: 0.06,
            ease: "power2.out",
            delay: 0.08,
          }
        );
      }
    }, panelRef);

    return () => ctx.revert();
  }, [activeId]);

  const handleTrackClick = (trackId: string) => {
    setActiveId(trackId);
    setMobileOpenId((prev) => (prev === trackId ? null : trackId));
  };

  return (
    <section
      id="tracks"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--border)] bg-[var(--surface)]/30"
      aria-label="Sustainable Development Goals Tracks"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Heading */}
        <div
          ref={headerRef}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-14"
        >
          <div>
            <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)] leading-none mb-1">
              Sustainable Development Goals
            </p>
            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-[var(--fg)]">
              SDG TRACKS
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[var(--muted)] max-w-md leading-relaxed">
            Pick one of five focused UN SDG tracks designed specifically for an
            8-hour rapid prototype sprint.
          </p>
        </div>

        {/* Asymmetrical 12-Column Track Explorer (Desktop split, Mobile inline accordion) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: 5 Selectable Track Rows (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            {SDG_TRACKS.map((track, idx) => {
              const isDesktopSelected = track.id === activeTrack.id;
              const isMobileOpen = mobileOpenId === track.id;

              return (
                <div
                  key={track.id}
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
                    onClick={() => handleTrackClick(track.id)}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span
                        className={`font-display text-sm font-black mt-0.5 shrink-0 ${
                          isMobileOpen ? "text-[var(--lime)]" : "text-[var(--muted)]"
                        } ${
                          isDesktopSelected
                            ? "lg:text-[var(--lime)]"
                            : "lg:text-[var(--muted)]"
                        }`}
                      >
                        {track.number}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`font-display text-sm sm:text-base font-bold tracking-tight leading-snug lg:truncate ${
                            isMobileOpen ? "text-[var(--fg)]" : "text-[var(--fg)]/85"
                          } ${
                            isDesktopSelected
                              ? "lg:text-[var(--fg)]"
                              : "lg:text-[var(--fg)]/80"
                          }`}
                        >
                          {track.title}
                        </p>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {track.sdgBadges.map((badge) => (
                            <span
                              key={badge}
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
                              {badge}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Mobile chevron rotates down/up; Desktop arrow slides right */}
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

                  {/* Mobile Inline Expandable Content Directly Under Track Box */}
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
                          <p className="text-sm text-[var(--fg)]/85 leading-relaxed mb-5">
                            {track.summary}
                          </p>

                          <div className="pt-4 border-t border-[var(--border)]">
                            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--lime)] mb-3">
                              <Sparkles size={13} />
                              <span>8-Hour Rapid MVP Starter Ideas</span>
                            </div>
                            <ul className="space-y-2.5">
                              {track.mvpIdeas.map((idea) => (
                                <li
                                  key={idea}
                                  className="flex items-start gap-2.5 text-xs text-[var(--muted)] leading-relaxed"
                                >
                                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--lime)] shrink-0" />
                                  <span>{idea}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Desktop Active Track Detail Panel (7 cols) */}
          <div
            ref={panelRef}
            className="hidden lg:block lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10 relative overflow-hidden"
          >
            <div ref={panelInnerRef}>
              {/* Giant watermark number */}
              <span
                className="pointer-events-none select-none absolute -top-4 right-5 font-display text-8xl sm:text-9xl font-black text-[var(--lime)]/10 leading-none"
                aria-hidden="true"
              >
                {activeTrack.number}
              </span>

              <div className="relative z-10">
                <div className="flex flex-wrap items-center gap-2 mb-5">
                  {activeTrack.sdgBadges.map((badge) => (
                    <span
                      key={badge}
                      className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[var(--lime)] text-[#111111]"
                    >
                      {badge}
                    </span>
                  ))}
                </div>

                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--fg)] tracking-tight mb-4">
                  {activeTrack.title}
                </h3>

                <p className="text-sm sm:text-base text-[var(--fg)]/85 leading-relaxed mb-8">
                  {activeTrack.summary}
                </p>

                <div className="pt-6 border-t border-[var(--border)]">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--lime)] mb-4">
                    <Sparkles size={14} />
                    <span>8-Hour Rapid MVP Starter Ideas</span>
                  </div>
                  <ul ref={ideasListRef} className="space-y-3">
                    {activeTrack.mvpIdeas.map((idea) => (
                      <li
                        key={idea}
                        className="flex items-start gap-3 text-xs sm:text-sm text-[var(--muted)] leading-relaxed"
                      >
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--lime)] shrink-0" />
                        <span>{idea}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
