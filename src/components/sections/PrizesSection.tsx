"use client";

import { useEffect, useId, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PRIZES, type PrizeTier } from "@/lib/data";

function PrizePedestal({ tier }: { tier: PrizeTier }) {
  const pathId = useId();
  const isRight = tier.align === "right";

  return (
    <div
      className={`flex flex-col md:flex-row items-center gap-6 md:gap-10 ${
        isRight ? "md:justify-end" : "md:flex-row-reverse md:justify-end"
      }`}
    >
      {/* Hairline Pointer Label */}
      <div
        className={`flex items-center gap-4 w-full md:w-auto max-w-xs ${
          isRight
            ? "justify-center md:justify-end"
            : "justify-center md:justify-start"
        }`}
      >
        {!isRight && (
          <span
            data-prize-line
            className="hidden md:block w-24 lg:w-36 h-px bg-[var(--lime)]/45 origin-right"
            aria-hidden="true"
          />
        )}
        <div className={isRight ? "md:text-right" : "md:text-left"}>
          <p className="font-display text-xs sm:text-sm font-bold uppercase tracking-widest text-[var(--fg)]">
            {tier.rank}
          </p>
          <p className="text-xs text-[var(--muted)] mt-0.5">{tier.subtitle}</p>
        </div>
        {isRight && (
          <span
            data-prize-line
            className="hidden md:block w-24 lg:w-36 h-px bg-[var(--lime)]/45 origin-left"
            aria-hidden="true"
          />
        )}
      </div>

      {/* Glowing Light Pedestal with scroll-linked float */}
      <div
        data-prize-pedestal
        className="relative flex flex-col items-center justify-center w-64 sm:w-72 py-6"
      >
        {/* Amount / Revealing Soon Readout */}
        <p className="relative z-10 font-display text-xl sm:text-2xl font-black uppercase tracking-tight text-center text-[var(--fg)] drop-shadow-[0_0_24px_rgba(200,255,46,0.28)] mb-3">
          {tier.amount}
        </p>

        {/* Pedestal Disc + Rotating Circular Ring Label */}
        <div className="relative w-56 h-24 sm:w-64 sm:h-28 flex items-center justify-center">
          <div className="absolute inset-0 pedestal-glow rounded-full" />

          {/* Perspective Elliptical Ring SVG */}
          <svg
            viewBox="0 0 260 110"
            className="relative z-10 w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <path
                id={pathId}
                d="M 22,55 A 108,34 0 1,1 238,55 A 108,34 0 1,1 22,55"
              />
            </defs>
            <ellipse
              cx="130"
              cy="55"
              rx="108"
              ry="34"
              fill="rgba(200, 255, 46, 0.08)"
              stroke="rgba(200, 255, 46, 0.45)"
              strokeWidth="1.2"
            />
            <ellipse
              cx="130"
              cy="55"
              rx="66"
              ry="20"
              fill="rgba(200, 255, 46, 0.22)"
            />
            <g className="spin-slow">
              <text
                fill="#F4F4F0"
                fillOpacity="0.72"
                fontSize="11"
                fontWeight="700"
                letterSpacing="3"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                <textPath href={`#${pathId}`} startOffset="0%">
                  {tier.ringLabel}
                  {tier.ringLabel}
                </textPath>
              </text>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}

export function PrizesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const itemsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const valid = itemsRef.current.filter(Boolean);

      valid.forEach((row) => {
        if (!row) return;
        const line = row.querySelector("[data-prize-line]");
        const pedestal = row.querySelector("[data-prize-pedestal]");

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: row,
            start: "top 85%",
            toggleActions: "play none none none",
          },
        });

        if (line) {
          tl.fromTo(
            line,
            { scaleX: 0 },
            { scaleX: 1, duration: 0.6, ease: "power3.out" }
          );
        }

        if (pedestal) {
          tl.fromTo(
            pedestal,
            { scale: 0.88, y: 30, opacity: 0 },
            {
              scale: 1,
              y: 0,
              opacity: 1,
              duration: 0.75,
              ease: "power3.out",
            },
            "-=0.45"
          );

          // Gentle scroll-scrubbed float (00:12-00:14)
          gsap.fromTo(
            pedestal,
            { y: 14 },
            {
              y: -14,
              ease: "none",
              scrollTrigger: {
                trigger: row,
                start: "top bottom",
                end: "bottom top",
                scrub: 1.1,
              },
            }
          );
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="prizes"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--border)] bg-[var(--bg)] overflow-hidden"
      aria-label="Sparkon Hackathon Prizes"
    >
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-14 sm:mb-16">
          <div>
            <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)] leading-none mb-1">
              OUR
            </p>
            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-[var(--fg)]">
              PRIZES
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[var(--muted)] max-w-sm">
            Total prize pool and special SDG track recognitions will be revealed
            soon.
          </p>
        </div>

        {/* Staggered Zigzag Pedestals */}
        <div className="space-y-10 sm:space-y-12">
          {PRIZES.map((tier, idx) => (
            <div
              key={tier.rank}
              ref={(el) => {
                itemsRef.current[idx] = el;
              }}
            >
              <PrizePedestal tier={tier} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
