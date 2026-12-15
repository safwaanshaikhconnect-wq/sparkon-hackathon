"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronRight, Github, Instagram, Linkedin, Mail } from "lucide-react";
import { EVENT, HOSTS, CONTACTS, SOCIALS } from "@/lib/data";
import { useLenis } from "@/components/layout/SmoothScroll";
import {
  AiSparkPlaceholderLogo,
  DeptAiDsPlaceholderLogo,
  RotaractPlaceholderLogo,
  SparkonLogoMark,
} from "@/components/shared/Logos";
import { RulebookDownloadButton } from "@/components/shared/RulebookDownloadButton";
import { SafiiSignature } from "@/components/shared/SafiiSignature";

const FOOTER_LINKS = [
  { label: "Home", id: "hero", href: "/#hero" },
  { label: "About", id: "about", href: "/#about" },
  { label: "Day 1 Events", id: "events", href: "/#events" },
  { label: "Day 2 Expo", id: "expo", href: "/#expo" },
  { label: "Schedule", id: "schedule", href: "/#schedule" },
  { label: "Prizes", id: "prizes", href: "/#prizes" },
  { label: "Register", id: "register-page", href: "/register" },
  { label: "FAQs", id: "faqs", href: "/#faqs" },
];

function HostLogo({ id }: { id: "rotaract" | "aispark" | "aids" }) {
  if (id === "rotaract") {
    return <RotaractPlaceholderLogo className="w-10 h-10 shrink-0" />;
  }
  if (id === "aispark") {
    return <AiSparkPlaceholderLogo className="w-10 h-10 shrink-0" />;
  }
  return <DeptAiDsPlaceholderLogo className="w-10 h-10 shrink-0" />;
}

export function Footer() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { scrollTo } = useLenis();
  const footerRef = useRef<HTMLElement>(null);
  const col1Ref = useRef<HTMLDivElement>(null);
  const col2Ref = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const cols = [col1Ref.current, col2Ref.current].filter(Boolean);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: footerRef.current,
          start: "top 86%",
          toggleActions: "play none none none",
        },
      });

      if (cols.length > 0) {
        tl.fromTo(
          cols,
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.14,
            ease: "power3.out",
          }
        );
      }

      if (wordmarkRef.current) {
        tl.fromTo(
          wordmarkRef.current,
          { yPercent: 90, opacity: 0.15 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.95,
            ease: "power3.out",
          },
          "-=0.4"
        );
      }
    }, footerRef);

    return () => ctx.revert();
  }, []);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    link: (typeof FOOTER_LINKS)[number]
  ) => {
    if (isHome && link.href.startsWith("/#")) {
      e.preventDefault();
      scrollTo(link.id);
    }
  };

  return (
    <footer
      ref={footerRef}
      className="relative bg-[var(--bg)] border-t border-[var(--border)] pt-14 sm:pt-16 pb-0 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
            <div
              ref={col1Ref}
              className="md:col-span-6 flex flex-col justify-between gap-8"
            >
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <SparkonLogoMark className="w-9 h-9" />
                  <div>
                    <p className="font-display font-bold text-sm tracking-tight text-[var(--fg)]">
                      {EVENT.name}
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      {EVENT.format} &bull; {EVENT.dateLabel}
                    </p>
                  </div>
                </div>

                <ul className="grid grid-cols-2 gap-y-2.5 gap-x-4 max-w-xs">
                  {FOOTER_LINKS.map((link) => (
                    <li key={link.id}>
                      <Link
                        href={link.href}
                        onClick={(e) => handleLinkClick(e, link)}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[var(--muted)] hover:text-[var(--lime)] transition-colors group"
                      >
                        <ChevronRight
                          size={13}
                          className="text-[var(--lime)] transition-transform group-hover:translate-x-0.5"
                        />
                        <span>{link.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <RulebookDownloadButton
                    variant="pill"
                    label="Rulebook (PDF)"
                  />
                </div>
                <div className="text-xs text-[var(--muted)] space-y-1">
                  <p className="font-semibold text-[var(--fg)]">
                    Coordinators &amp; Queries
                  </p>
                  <p>
                    {CONTACTS.coordinators.map((c) => `${c.name}: ${c.phone}`).join(" • ")}
                  </p>
                  <p>
                    <a
                      href={SOCIALS.email}
                      className="text-[var(--lime)] hover:underline"
                    >
                      {CONTACTS.email}
                    </a>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                <a
                  href={SOCIALS.instagram}
                  aria-label="Instagram"
                  className="w-9 h-9 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--lime)] hover:border-[var(--border-lime)] transition-colors"
                >
                  <Instagram size={16} />
                </a>
                <a
                  href={SOCIALS.linkedin}
                  aria-label="LinkedIn"
                  className="w-9 h-9 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--lime)] hover:border-[var(--border-lime)] transition-colors"
                >
                  <Linkedin size={16} />
                </a>
                <a
                  href={SOCIALS.github}
                  aria-label="GitHub"
                  className="w-9 h-9 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--lime)] hover:border-[var(--border-lime)] transition-colors"
                >
                  <Github size={16} />
                </a>
                <a
                  href={SOCIALS.email}
                  aria-label="Email"
                  className="w-9 h-9 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--lime)] hover:border-[var(--border-lime)] transition-colors"
                >
                    <Mail size={16} />
                  </a>
                </div>
              </div>
            </div>

            <div
              ref={col2Ref}
              className="md:col-span-6 md:text-right flex flex-col md:items-end justify-between gap-4"
            >
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)] font-medium">
                Organised By
              </p>

              <div className="flex flex-col gap-3 w-full max-w-md">
                {HOSTS.map((host) => (
                  <div
                    key={host.id}
                    className={`flex items-center gap-3.5 md:flex-row-reverse rounded-xl border p-3.5 text-left md:text-right ${
                      host.id === "rotaract"
                        ? "border-[var(--border-lime)] bg-[var(--surface-2)]"
                        : "border-[var(--border)] bg-[var(--surface-2)]/70"
                    }`}
                  >
                    <HostLogo id={host.id} />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[var(--fg)] leading-snug">
                        {host.name}
                      </p>
                      <p className="text-[11px] text-[var(--muted)] mt-0.5">
                        {host.tagline}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[var(--muted)]">
            <span>
              &copy; 2026 {EVENT.name} &bull; Rotaract KAHE &times; AI Spark
              Club &times; Dept. of AI &amp; DS
            </span>
            <SafiiSignature />
          </div>
        </div>
      </div>

      <div className="mt-8 sm:mt-10 w-full select-none pointer-events-none px-2 overflow-hidden">
        <div ref={wordmarkRef}>
          <svg
            viewBox="0 0 1200 185"
            className="w-full h-auto block"
            aria-hidden="true"
          >
            <text
              x="50%"
              y="156"
              textAnchor="middle"
              fill="#C8FF2E"
              fontSize="174"
              fontWeight="900"
              letterSpacing="-4"
              style={{ fontFamily: "var(--font-display), sans-serif" }}
            >
              SPARKON
            </text>
          </svg>
        </div>
      </div>
    </footer>
  );
}
