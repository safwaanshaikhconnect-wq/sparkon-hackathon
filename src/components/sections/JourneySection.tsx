"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { JOURNEY_STEPS } from "@/lib/data";
import { SparkonLogoMark } from "@/components/shared/Logos";

export function JourneySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const headlineLines = [line1Ref.current, line2Ref.current].filter(Boolean);
      const validCards = cardsRef.current.filter(Boolean);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          toggleActions: "play none none none",
        },
      });

      if (headlineLines.length > 0) {
        tl.fromTo(
          headlineLines,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.8,
            stagger: 0.12,
            ease: "power3.out",
          }
        );
      }

      // Left-to-right sequential card sweep (00:11-00:12)
      if (validCards.length > 0) {
        tl.fromTo(
          validCards,
          { x: -24, y: 36, scale: 0.92, opacity: 0 },
          {
            x: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.78,
            stagger: 0.11,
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
      id="journey"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 bg-[var(--bg)] overflow-hidden"
      aria-label="Hackathon Journey"
    >
      <div className="max-w-7xl mx-auto">
        {/* Bold Split-Color Tagline with Masked Reveal */}
        <h2 className="font-display text-3xl sm:text-5xl md:text-6xl font-extrabold uppercase tracking-tight leading-[1.02] mb-14 sm:mb-20">
          <span className="overflow-hidden block">
            <span ref={line1Ref} className="block">
              SPARK <span className="text-[var(--lime)]">IDEAS.</span>
            </span>
          </span>
          <span className="overflow-hidden block">
            <span ref={line2Ref} className="block">
              SUSTAIN <span className="text-[var(--lime)]">FUTURES.</span>
            </span>
          </span>
        </h2>

        {/* 4 Fanned Tilted Cards matching refrence_1.webp + corner arrow badge (00:05-00:06) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-5 pt-2 pb-6">
          {JOURNEY_STEPS.map((step, i) => (
            <div
              key={step.id}
              ref={(el) => {
                cardsRef.current[i] = el;
              }}
              className={`group relative rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-lime)] p-6 sm:p-7 min-h-[265px] flex flex-col justify-between transition-all duration-300 hover:rotate-0 hover:-translate-y-2 hover:shadow-[0_18px_42px_rgba(200,255,46,0.12)] ${step.rotationClass}`}
            >
              {/* Thin orbital lime swoosh accent SVG */}
              <svg
                viewBox="0 0 240 240"
                fill="none"
                className="pointer-events-none absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] opacity-45 group-hover:opacity-90 transition-opacity duration-300"
                aria-hidden="true"
              >
                <ellipse
                  cx="120"
                  cy="120"
                  rx="108"
                  ry="52"
                  transform={`rotate(${i % 2 === 0 ? -24 : 24} 120 120)`}
                  stroke="#C8FF2E"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
              </svg>

              {/* Card Header */}
              <div className="relative z-10 flex items-center justify-between">
                <h3 className="font-accent text-3xl sm:text-4xl font-bold text-[var(--lime)] tracking-wide">
                  {step.title}
                </h3>
                <span className="font-display text-xs text-[var(--muted)] font-bold">
                  0{i + 1}
                </span>
              </div>

              {/* Center Emblem */}
              <div className="relative z-10 my-5 flex justify-center">
                <div className="w-12 h-12 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center group-hover:border-[var(--border-lime)] group-hover:scale-105 transition-all duration-300">
                  <SparkonLogoMark className="w-7 h-7" />
                </div>
              </div>

              {/* Description + Corner Hover Arrow Badge */}
              <div className="relative z-10 flex items-end justify-between gap-3">
                <p className="text-xs sm:text-sm text-[var(--muted)] group-hover:text-[var(--fg)]/90 leading-relaxed transition-colors">
                  {step.description}
                </p>
                <span
                  className="w-8 h-8 rounded-full border border-[var(--border)] bg-[var(--surface-2)] group-hover:bg-[var(--lime)] group-hover:border-[var(--lime)] flex items-center justify-center text-[var(--muted)] group-hover:text-[#111111] transition-all duration-300 shrink-0"
                  aria-hidden="true"
                >
                  <ArrowUpRight
                    size={14}
                    className="transition-transform duration-300 group-hover:rotate-12"
                  />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
