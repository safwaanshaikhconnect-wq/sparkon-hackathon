"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HOSTS } from "@/lib/data";
import {
  AiSparkPlaceholderLogo,
  DeptAiDsPlaceholderLogo,
  RotaractPlaceholderLogo,
} from "@/components/shared/Logos";

function HostBadgeLogo({ id }: { id: "rotaract" | "aispark" | "aids" }) {
  if (id === "rotaract") {
    return <RotaractPlaceholderLogo className="w-14 h-14 shrink-0" />;
  }
  if (id === "aispark") {
    return <AiSparkPlaceholderLogo className="w-14 h-14 shrink-0" />;
  }
  return <DeptAiDsPlaceholderLogo className="w-14 h-14 shrink-0" />;
}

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

      if (validHosts.length > 0) {
        tl.fromTo(
          validHosts,
          {
            y: (idx) => 28 + idx * 12,
            scale: 0.96,
            opacity: 0,
          },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.8,
            stagger: 0.12,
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

  const primaryHost = HOSTS[0];
  const partnerHosts = HOSTS.slice(1);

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

        {/* Featured Top Organiser: Rotaract Club of KAHE */}
        {primaryHost && (
          <div className="mb-4">
            <div
              ref={(el) => {
                hostRefs.current[0] = el;
              }}
              className="rounded-2xl border border-[var(--border-lime)] bg-[var(--surface)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-200"
            >
              <div className="flex items-center gap-4">
                <HostBadgeLogo id={primaryHost.id} />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--lime)] mb-1">
                    Lead Organising Partner
                  </p>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[var(--fg)] leading-snug">
                    {primaryHost.name}
                  </h3>
                  <p className="text-xs text-[var(--muted)] mt-1">
                    {primaryHost.tagline}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Co-Organisers: AI Spark Club & Dept. of AI & DS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
          {partnerHosts.map((host, idx) => (
            <div
              key={host.id}
              ref={(el) => {
                hostRefs.current[idx + 1] = el;
              }}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-lime)] p-6 sm:p-7 flex items-center gap-4 transition-colors duration-200"
            >
              <HostBadgeLogo id={host.id} />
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

        {/* Sponsors Slot */}
        <div ref={sponsorRef}>
          <p className="text-center text-xs uppercase tracking-[0.2em] text-[var(--muted)] font-medium mb-4">
            Sponsors &amp; Community Partners
          </p>

          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 p-8 sm:p-10 text-center">
            <p className="font-display text-base sm:text-lg font-bold uppercase tracking-wide text-[var(--fg)]">
              Sponsors Revealing Soon
            </p>
            <p className="text-xs sm:text-sm text-[var(--muted)] mt-2 max-w-md mx-auto">
              Partner with SPARKON 2K26 to support inter-college competitors and
              student innovators at KAHE.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
