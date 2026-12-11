"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EVENT } from "@/lib/data";

interface TimeLeft {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

const DEFAULT_TIME: TimeLeft = {
  days: "--",
  hours: "--",
  minutes: "--",
  seconds: "--",
};

function computeTimeLeft(targetIso: string): TimeLeft {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: "00", hours: "00", minutes: "00", seconds: "00" };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
  };
}

export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const paragraphsRef = useRef<(HTMLParagraphElement | null)[]>([]);
  const countdownBoxRef = useRef<HTMLDivElement>(null);
  const blockRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(DEFAULT_TIME);

  useEffect(() => {
    if (!EVENT.targetDateIso) {
      return;
    }

    const iso = EVENT.targetDateIso;
    const sync = () => setTimeLeft(computeTimeLeft(iso));
    sync();
    const timer = window.setInterval(sync, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const paras = paragraphsRef.current.filter(Boolean);
      const blocks = blockRefs.current.filter(Boolean);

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

      if (paras.length > 0) {
        tl.fromTo(
          paras,
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.11,
            ease: "power3.out",
          },
          "-=0.4"
        );
      }

      if (countdownBoxRef.current) {
        tl.fromTo(
          countdownBoxRef.current,
          {
            clipPath: "inset(16% 0% 0% 0% round 16px)",
            y: 26,
            opacity: 0,
          },
          {
            clipPath: "inset(0% 0% 0% 0% round 16px)",
            y: 0,
            opacity: 1,
            duration: 0.9,
            ease: "power3.out",
          },
          "-=0.35"
        );
      }

      if (blocks.length > 0) {
        tl.fromTo(
          blocks,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.08,
            ease: "power2.out",
          },
          "-=0.45"
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const blocks = [
    { value: timeLeft.days, label: "DAYS" },
    { value: timeLeft.hours, label: "HOURS" },
    { value: timeLeft.minutes, label: "MINUTES" },
    { value: timeLeft.seconds, label: "SECONDS" },
  ];

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 bg-[var(--bg)]"
      aria-label="About SPARKON 2K26"
    >
      <div className="max-w-5xl mx-auto">
        <div ref={headerRef} className="mb-10">
          <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)] leading-none mb-1">
            ABOUT
          </p>
          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-[var(--fg)]">
            {EVENT.name}
          </h2>
        </div>

        <div className="space-y-5 text-sm sm:text-base md:text-lg text-[var(--fg)]/85 leading-relaxed max-w-4xl">
          <p
            ref={(el) => {
              paragraphsRef.current[0] = el;
            }}
          >
            SPARKON 2K26 is a{" "}
            <span className="text-[var(--lime)] font-semibold">
              two-day inter-college programme (December 21 &amp; 22, 2026)
            </span>{" "}
            featuring six technical and non-technical competitions on Day 1,
            followed by a vibrant Student Innovation &amp; Development Expo on
            Day 2.
          </p>
          <p
            ref={(el) => {
              paragraphsRef.current[1] = el;
            }}
          >
            Built around{" "}
            <span className="text-[var(--fg)] font-semibold">
              Innovation, Creativity &amp; Competition
            </span>
            , SPARKON 2K26 brings together builders, analysts, speakers, and
            creators across AI, Data Science, and Computer Science—with{" "}
            <span className="text-[var(--lime)] font-medium">
              food stalls open on campus throughout both days
            </span>
            .
          </p>
          <p
            ref={(el) => {
              paragraphsRef.current[2] = el;
            }}
            className="text-[var(--muted)]"
          >
            Jointly organised by the{" "}
            <span className="text-[var(--fg)] font-medium">
              Rotaract Club of Karpagam Academy of Higher Education
            </span>
            ,{" "}
            <span className="text-[var(--fg)] font-medium">AI Spark Club</span>,
            and the{" "}
            <span className="text-[var(--fg)] font-medium">
              Department of AI &amp; Data Science
            </span>
            , KAHE.
          </p>
        </div>

        {/* Framed Countdown Box */}
        <div
          ref={countdownBoxRef}
          className="mt-12 sm:mt-16 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 mb-6 border-b border-[var(--border)]">
            <span className="text-xs uppercase tracking-[0.2em] text-[var(--muted)] font-medium">
              Countdown to Day 1 Kickoff
            </span>
            <span className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full border border-[var(--border-lime)] bg-[var(--lime)]/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--lime)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--lime)] animate-pulse" />
              Live Countdown &bull; Dec 21, 9:00 AM IST
            </span>
          </div>

          <div className="grid grid-cols-4 items-center text-center gap-1 sm:gap-4">
            {blocks.map((block, index) => (
              <div
                key={block.label}
                ref={(el) => {
                  blockRefs.current[index] = el;
                }}
                className="relative flex flex-col items-center"
              >
                <div className="flex items-center justify-center w-full">
                  <span className="font-display text-3xl sm:text-6xl md:text-7xl font-black tracking-tight text-[var(--fg)] tabular-nums">
                    {block.value}
                  </span>
                  {index < blocks.length - 1 && (
                    <span
                      className="font-display text-2xl sm:text-5xl md:text-6xl font-black text-[var(--lime)] ml-auto -mr-1 sm:-mr-3 select-none"
                      aria-hidden="true"
                    >
                      :
                    </span>
                  )}
                </div>
                <span className="mt-2 sm:mt-3 text-[10px] sm:text-xs font-medium tracking-[0.2em] text-[var(--muted)] uppercase">
                  {block.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
