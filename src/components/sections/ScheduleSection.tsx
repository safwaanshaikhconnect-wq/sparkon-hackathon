"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Clock } from "lucide-react";
import { SCHEDULE_PHASES } from "@/lib/data";

export function ScheduleSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const topLineRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<(HTMLDivElement | null)[]>([]);
  const rowLinesRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const validRows = rowsRef.current.filter(Boolean);
      const validLines = [
        topLineRef.current,
        ...rowLinesRef.current.filter(Boolean),
      ].filter(Boolean);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 82%",
          toggleActions: "play none none none",
        },
      });

      if (validLines.length > 0) {
        tl.fromTo(
          validLines,
          { scaleX: 0, transformOrigin: "left center" },
          {
            scaleX: 1,
            duration: 0.7,
            stagger: 0.08,
            ease: "power3.out",
          }
        );
      }

      if (validRows.length > 0) {
        tl.fromTo(
          validRows,
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            stagger: 0.1,
            ease: "power3.out",
          },
          "-=0.6"
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="schedule"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--border)] bg-[var(--bg)]"
      aria-label="SPARKON 2K26 Two-Day Schedule"
    >
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)] leading-none mb-1">
              December 21 &amp; 22, 2026
            </p>
            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-[var(--fg)]">
              SCHEDULE
            </h2>
          </div>

          <span className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full border border-[var(--border-lime)] bg-[var(--lime)]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--lime)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--lime)] animate-pulse" />
            Food Stalls Open Both Days
          </span>
        </div>

        <div>
          <div ref={topLineRef} className="h-px w-full bg-[var(--border)]" />
          {SCHEDULE_PHASES.map((item, idx) => (
            <div key={item.number}>
              <div
                ref={(el) => {
                  rowsRef.current[idx] = el;
                }}
                className="py-6 sm:py-7 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-start group hover:bg-[var(--surface)]/50 px-3 -mx-3 rounded-lg transition-colors"
              >
                <div className="md:col-span-3 flex items-center gap-3">
                  <span className="font-display text-xl sm:text-2xl font-black text-[var(--lime)]">
                    {item.number}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    <Clock size={12} className="text-[var(--lime)]" />
                    {item.time}
                  </span>
                </div>

                <div className="md:col-span-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--lime)] mb-1">
                    {item.day}
                  </p>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[var(--fg)] group-hover:text-[var(--lime)] transition-colors">
                    {item.phase}
                  </h3>
                </div>

                <div className="md:col-span-5">
                  <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </div>
              <div
                ref={(el) => {
                  rowLinesRef.current[idx] = el;
                }}
                className="h-px w-full bg-[var(--border)]"
              />
            </div>
          ))}
        </div>

        <p className="mt-6 text-xs text-[var(--muted)]">
          Detailed Day-1 round slots and room allocations will be shared with
          registered participants ahead of December 21.
        </p>
      </div>
    </section>
  );
}
