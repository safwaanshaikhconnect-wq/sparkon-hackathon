"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HOSTS } from "@/lib/data";
import {
  AiSparkPlaceholderLogo,
  RotaractPlaceholderLogo,
} from "@/components/shared/Logos";

export function OrganizersSponsorsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const hostRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sponsorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const validHosts = hostRefs.current.filter(Boolean);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 82%",
          toggleActions: "play none none none",
        },
      });

      // Staggered dual-card lift (00:12-00:14)
      if (validHosts.length > 0) {
        tl.fromTo(
          validHosts,
          {
            y: (idx) => (idx === 0 ? 34 : 52),
            scale: 0.96,
            opacity: 0,
          },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.8,
            stagger: 0.14,
            ease: "power3.out",
          }
        );
      }

      if (sponsorRef.current) {
        tl.fromTo(
          sponsorRef.current,
          { y: 26, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7, ease: "power3.out" },
          "-=0.4"
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="partners"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--border)] bg-[var(--bg)]"
      aria-label="Organizers and Sponsors"
    >
      <div className="max-w-5xl mx-auto">
        <div className="mb-12">
          <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)] leading-none mb-1">
            HOSTED BY
          </p>
          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-[var(--fg)]">
            ORGANISERS &amp; PARTNERS
          </h2>
        </div>

        {/* Co-Hosts Tier */}
        <div className="mb-10">
          <p className="text-center text-xs uppercase tracking-[0.2em] text-[var(--muted)] font-medium mb-4">
            Jointly Hosted By
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {HOSTS.map((host, idx) => (
              <div
                key={host.id}
                ref={(el) => {
                  hostRefs.current[idx] = el;
                }}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-lime)] p-6 sm:p-7 flex items-center gap-4 transition-colors duration-200"
              >
                {host.id === "rotaract" ? (
                  <RotaractPlaceholderLogo className="w-14 h-14 shrink-0" />
                ) : (
                  <AiSparkPlaceholderLogo className="w-14 h-14 shrink-0" />
                )}
                <div className="min-w-0">
                  <h3 className="font-display text-sm sm:text-base font-bold text-[var(--fg)] leading-snug">
                    {host.name}
                  </h3>
                  <p className="text-xs text-[var(--muted)] mt-1">
                    {host.tagline}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sponsors Slot (Ready for Title / Associate Sponsor Logos) */}
        <div ref={sponsorRef}>
          <p className="text-center text-xs uppercase tracking-[0.2em] text-[var(--muted)] font-medium mb-4">
            Sponsors &amp; Community Partners
          </p>

          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 p-8 sm:p-10 text-center">
            <p className="font-display text-base sm:text-lg font-bold uppercase tracking-wide text-[var(--fg)]">
              Sponsors Revealing Soon
            </p>
            <p className="text-xs sm:text-sm text-[var(--muted)] mt-2 max-w-md mx-auto">
              Partner with Sparkon Hackathon to support student innovators
              building sustainable solutions.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
