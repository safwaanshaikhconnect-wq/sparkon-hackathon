"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Globe, Sprout, Zap } from "lucide-react";

export function KineticManifesto() {
  const sectionRef = useRef<HTMLElement>(null);
  const tokensRef = useRef<(HTMLSpanElement | null)[]>([]);
  const chipsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const pillsRef = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const tokens = tokensRef.current.filter(Boolean);
      const chips = chipsRef.current.filter(Boolean);
      const pills = pillsRef.current.filter(Boolean);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 82%",
          toggleActions: "play none none none",
        },
      });

      tl.fromTo(
        tokens,
        { y: 18, opacity: 0.15 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.05,
          ease: "power3.out",
        }
      );

      // Horizontal chip expansion physically parting words apart (00:07 -> 00:08)
      tl.fromTo(
        chips,
        {
          maxWidth: 0,
          scale: 0.35,
          opacity: 0,
          marginLeft: 0,
          marginRight: 0,
        },
        {
          maxWidth: 64,
          scale: 1,
          opacity: 1,
          marginLeft: 4,
          marginRight: 4,
          duration: 0.75,
          stagger: 0.16,
          ease: "power3.inOut",
        },
        "-=0.4"
      );

      // Pill-outlined phrases pop cleanly into lime border glow
      tl.fromTo(
        pills,
        {
          scale: 0.94,
          borderColor: "rgba(255, 255, 255, 0.08)",
          backgroundColor: "rgba(200, 255, 46, 0)",
        },
        {
          scale: 1,
          borderColor: "rgba(200, 255, 46, 0.38)",
          backgroundColor: "rgba(200, 255, 46, 0.10)",
          duration: 0.55,
          stagger: 0.12,
          ease: "back.out(1.4)",
        },
        "-=0.5"
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const setTokenRef = (idx: number) => (el: HTMLSpanElement | null) => {
    tokensRef.current[idx] = el;
  };
  const setChipRef = (idx: number) => (el: HTMLSpanElement | null) => {
    chipsRef.current[idx] = el;
  };
  const setPillRef = (idx: number) => (el: HTMLSpanElement | null) => {
    pillsRef.current[idx] = el;
  };

  return (
    <section
      id="manifesto"
      ref={sectionRef}
      className="relative py-16 sm:py-24 px-4 sm:px-8 border-y border-[var(--border)] bg-[#0B0B0B] overflow-hidden"
      aria-label="Sparkon Rapid Sprint Pillars"
    >
      <div className="max-w-5xl mx-auto flex flex-col items-center gap-4 sm:gap-5 text-center font-display text-lg sm:text-3xl md:text-4xl font-bold tracking-tight text-[var(--fg)]">
        {/* Row 1 */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2.5">
          <span ref={setTokenRef(0)} className="inline-block">
            8-Hour Sprint
          </span>

          <span
            ref={setChipRef(0)}
            className="inline-flex items-center justify-center overflow-hidden shrink-0 align-middle"
            aria-hidden="true"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-[var(--lime)] text-[#111111] shadow-[0_6px_22px_rgba(200,255,46,0.28)]">
              <Zap size={20} className="fill-current" />
            </span>
          </span>

          <span ref={setTokenRef(1)} className="inline-block text-[var(--muted)]">
            Rapid Ideation
          </span>
          <span ref={setTokenRef(2)} className="inline-block">
            UN SDGs
          </span>
        </div>

        {/* Row 2 */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2.5">
          <span ref={setTokenRef(3)} className="inline-block text-[var(--muted)]">
            Student Builders
          </span>

          <span
            ref={setChipRef(1)}
            className="inline-flex items-center justify-center overflow-hidden shrink-0 align-middle"
            aria-hidden="true"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 sm:w-12 sm:h-12 rounded-xl border border-[var(--border-lime)] bg-[var(--surface-2)] text-[var(--lime)] shadow-[0_6px_22px_rgba(200,255,46,0.16)]">
              <Globe size={20} />
            </span>
          </span>

          <span
            ref={setPillRef(0)}
            className="inline-flex items-center rounded-full border border-[var(--border-lime)] bg-[var(--lime)]/10 px-4 py-1 sm:px-5 sm:py-1.5 text-base sm:text-2xl md:text-3xl text-[var(--fg)]"
          >
            Mentor Check-ins
          </span>

          <span ref={setTokenRef(4)} className="inline-block text-[var(--muted)]">
            Live Pitches
          </span>
        </div>

        {/* Row 3 */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2.5">
          <span
            ref={setPillRef(1)}
            className="inline-flex items-center rounded-full border border-[var(--border-lime)] bg-[var(--lime)]/10 px-4 py-1 sm:px-5 sm:py-1.5 text-base sm:text-2xl md:text-3xl text-[var(--lime)]"
          >
            Rotaract KAHE
          </span>

          <span
            ref={setPillRef(2)}
            className="inline-flex items-center rounded-full border border-[var(--border-lime)] bg-[var(--lime)]/10 px-4 py-1 sm:px-5 sm:py-1.5 text-base sm:text-2xl md:text-3xl text-[var(--fg)]"
          >
            AI Spark
          </span>

          <span
            ref={setChipRef(2)}
            className="inline-flex items-center justify-center overflow-hidden shrink-0 align-middle"
            aria-hidden="true"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-[var(--lime)] text-[#111111] shadow-[0_6px_22px_rgba(200,255,46,0.28)]">
              <Sprout size={20} />
            </span>
          </span>

          <span ref={setTokenRef(5)} className="inline-block">
            Real Impact
          </span>
        </div>
      </div>
    </section>
  );
}
