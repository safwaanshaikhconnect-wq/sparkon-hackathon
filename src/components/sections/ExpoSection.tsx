"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Calendar, Clock, Layers, Utensils } from "lucide-react";
import { EXPO_INFO } from "@/lib/data";
import { KineticButton } from "@/components/shared/KineticButton";
import { RulebookDownloadButton } from "@/components/shared/RulebookDownloadButton";

export function ExpoSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 82%",
          toggleActions: "play none none none",
        },
      });

      if (leftRef.current) {
        tl.fromTo(
          leftRef.current,
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.75, ease: "power3.out" }
        );
      }

      if (rightRef.current) {
        tl.fromTo(
          rightRef.current,
          {
            clipPath: "inset(12% 0% 0% 0% round 16px)",
            opacity: 0,
            y: 22,
          },
          {
            clipPath: "inset(0% 0% 0% 0% round 16px)",
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: "power3.out",
          },
          "-=0.45"
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="expo"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--border)] bg-[var(--bg)]"
      aria-label="Day 2 Student Innovation and Development Expo"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: Overview & Exhibitor CTA */}
        <div ref={leftRef} className="lg:col-span-6">
          <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)] leading-none mb-1">
            Day 2 &mdash; {EXPO_INFO.dateLabel}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-[var(--fg)] mb-6">
            INNOVATION EXPO
          </h2>

          <div className="flex flex-wrap gap-2 mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-lime)] bg-[var(--lime)]/10 px-3.5 py-1 text-xs font-semibold text-[var(--lime)]">
              <Calendar size={13} />
              {EXPO_INFO.dateLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 text-xs font-semibold text-[var(--fg)]">
              <Clock size={13} className="text-[var(--lime)]" />
              {EXPO_INFO.timeLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 text-xs font-semibold text-[var(--fg)]">
              <Layers size={13} className="text-[var(--lime)]" />
              {EXPO_INFO.teamSizeLabel}
            </span>
          </div>

          <p className="text-sm sm:text-base text-[var(--fg)]/85 leading-relaxed mb-6">
            {EXPO_INFO.summary}
          </p>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 px-4 py-3 flex items-center gap-3 text-xs sm:text-sm text-[var(--muted)] mb-8">
            <Utensils size={16} className="text-[var(--lime)] shrink-0" />
            <span>{EXPO_INFO.foodNote}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <KineticButton variant="primary" href="/register?event=expo">
              Register as Expo Exhibitor
            </KineticButton>
            <RulebookDownloadButton variant="outline" label="Download Rulebook" />
          </div>
        </div>

        {/* Right: Student Exhibitor Guidelines Card */}
        <div
          ref={rightRef}
          className="lg:col-span-6 rounded-2xl border border-[var(--border-lime)] bg-[var(--surface)] p-6 sm:p-9"
        >
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--lime)] mb-2">
            For Student Exhibitors
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--fg)] mb-6">
            {EXPO_INFO.title}
          </h3>

          <ul className="space-y-4">
            {EXPO_INFO.rules.map((rule, idx) => (
              <li
                key={rule}
                className="flex items-start gap-3.5 pb-4 border-b border-[var(--border)] last:border-b-0 last:pb-0"
              >
                <span className="font-display text-sm font-black text-[var(--lime)] mt-0.5 shrink-0">
                  0{idx + 1}
                </span>
                <p className="text-xs sm:text-sm text-[var(--fg)]/85 leading-relaxed">
                  {rule}
                </p>
              </li>
            ))}
          </ul>

          <p className="mt-6 pt-5 border-t border-[var(--border)] text-xs text-[var(--muted)] leading-relaxed">
            The Student Innovation Expo counts as an official SPARKON 2K26 event
            &mdash; participants choose either 1 of the 6 Day-1 competitions or
            the Day-2 Expo.
          </p>
        </div>
      </div>
    </section>
  );
}
