"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EVENT } from "@/lib/data";
import { KineticButton } from "@/components/shared/KineticButton";

export function RegisterCTASection() {
  const sectionRef = useRef<HTMLElement>(null);
  const badge1Ref = useRef<HTMLDivElement>(null);
  const badge2Ref = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLParagraphElement>(null);
  const equalizerRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          toggleActions: "play none none none",
        },
      });

      if (badge1Ref.current) {
        tl.fromTo(
          badge1Ref.current,
          { scale: 0.72, y: 20, opacity: 0 },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: "back.out(1.6)",
          }
        );
      }

      if (badge2Ref.current) {
        tl.fromTo(
          badge2Ref.current,
          { scale: 0.72, y: 20, opacity: 0 },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: "back.out(1.6)",
          },
          "-=0.35"
        );
      }

      if (copyRef.current) {
        tl.fromTo(
          copyRef.current,
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" },
          "-=0.3"
        );
      }

      if (ctaRef.current) {
        tl.fromTo(
          ctaRef.current,
          { y: 20, opacity: 0, scale: 0.96 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.65,
            ease: "power3.out",
          },
          "-=0.35"
        );
      }

      if (equalizerRef.current) {
        gsap.fromTo(
          equalizerRef.current,
          { scale: 1.08 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 1,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="register"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--border)] bg-[var(--bg)] overflow-hidden"
      aria-label="Perks and Registration"
    >
      <div className="max-w-5xl mx-auto relative z-10 text-center">
        {/* Stacked Tilted Badges with Spring Pop */}
        <div className="relative inline-flex flex-col items-center mb-8 select-none">
          <div
            ref={badge1Ref}
            className="-rotate-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-6 py-2.5 shadow-lg"
          >
            <span className="font-accent text-2xl sm:text-3xl font-bold text-[var(--fg)]">
              Is that all?
            </span>
          </div>
          <div
            ref={badge2Ref}
            className="rotate-3 -mt-2 rounded-xl border border-[var(--border-lime)] bg-[var(--surface)] px-7 py-2 shadow-xl"
          >
            <span className="font-accent text-3xl sm:text-4xl font-bold text-[var(--lime)]">
              NOPE!
            </span>
          </div>
        </div>

        <p
          ref={copyRef}
          className="text-sm sm:text-base text-[var(--muted)] max-w-md mx-auto leading-relaxed mb-12"
        >
          Every participant receives official certificates, cash prize
          opportunities, and access to the two-day fest &amp; campus food
          stalls!
        </p>
      </div>

      {/* Full-width Equalizer Lime Glow Band + Kinetic Register CTA */}
      <div className="relative w-full py-16 sm:py-20 my-2">
        <div
          ref={equalizerRef}
          className="pointer-events-none absolute inset-0 cta-equalizer-bg"
          aria-hidden="true"
        />

        <div
          ref={ctaRef}
          className="relative z-10 max-w-3xl mx-auto px-4 flex flex-col items-center text-center"
        >
          <KineticButton
            variant="primary"
            href={EVENT.registrationUrl ?? "/register"}
            external={Boolean(EVENT.registrationUrl)}
          >
            Register Now
          </KineticButton>

          <p className="mt-4 text-xs sm:text-sm font-medium text-[var(--fg)]/85 drop-shadow">
            Dec 21 &amp; 22, 2026 &bull; Common registration for all events &amp;
            Day 2 Expo
          </p>
        </div>
      </div>
    </section>
  );
}
