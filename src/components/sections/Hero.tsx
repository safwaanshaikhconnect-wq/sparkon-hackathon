"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Zap } from "lucide-react";
import { EVENT } from "@/lib/data";
import { HeroSparkonCube } from "@/components/shared/Logos";
import { KineticButton } from "@/components/shared/KineticButton";
import { RulebookDownloadButton } from "@/components/shared/RulebookDownloadButton";
import { useLenis } from "@/components/layout/SmoothScroll";

export function Hero() {
  const { scrollTo } = useLenis();
  const containerRef = useRef<HTMLElement>(null);
  const bgGridRef = useRef<HTMLDivElement>(null);
  const floorGridRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const line3Ref = useRef<HTMLSpanElement>(null);
  const badgePopRef = useRef<HTMLSpanElement>(null);
  const cubeWrapRef = useRef<HTMLDivElement>(null);
  const ctaWrapRef = useRef<HTMLDivElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);
  const cornersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const lines = [
      line1Ref.current,
      line2Ref.current,
      line3Ref.current,
    ].filter(Boolean);

    if (prefersReduced) {
      gsap.set(lines, { yPercent: 0, x: 0, opacity: 1 });
      if (badgePopRef.current) {
        gsap.set(badgePopRef.current, {
          width: "auto",
          marginRight: "0.5rem",
          scale: 1,
          rotate: 0,
          opacity: 1,
        });
      }
      if (cubeWrapRef.current) gsap.set(cubeWrapRef.current, { opacity: 1, scale: 1 });
      if (ctaWrapRef.current) gsap.set(ctaWrapRef.current, { opacity: 1, y: 0 });
      if (metaRef.current) gsap.set(metaRef.current, { opacity: 1, y: 0 });
      if (cornersRef.current) gsap.set(cornersRef.current, { opacity: 1, y: 0 });
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        delay: 0.08,
      });

      if (bgGridRef.current) {
        tl.fromTo(
          bgGridRef.current,
          { scale: 1.08, opacity: 0.6 },
          { scale: 1, opacity: 1, duration: 1.3, ease: "power2.out" },
          0
        );
      }

      if (metaRef.current) {
        tl.fromTo(
          metaRef.current,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.6 },
          0.1
        );
      }

      tl.fromTo(
        lines,
        { yPercent: 105, x: -12, opacity: 0 },
        {
          yPercent: 0,
          x: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.13,
        },
        0.18
      );

      if (badgePopRef.current) {
        tl.fromTo(
          badgePopRef.current,
          {
            width: 0,
            marginRight: 0,
            scale: 0,
            rotate: -24,
            opacity: 0,
          },
          {
            width: "auto",
            marginRight: "0.5rem",
            scale: 1,
            rotate: 0,
            opacity: 1,
            duration: 0.65,
            ease: "back.out(1.7)",
          },
          "-=0.45"
        );
      }

      if (cubeWrapRef.current) {
        tl.fromTo(
          cubeWrapRef.current,
          { opacity: 0, scale: 0.88, y: 18 },
          { opacity: 1, scale: 1, y: 0, duration: 0.85 },
          "-=0.5"
        );
      }

      if (ctaWrapRef.current) {
        tl.fromTo(
          ctaWrapRef.current,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.6 },
          "-=0.45"
        );
      }

      if (cornersRef.current) {
        tl.fromTo(
          cornersRef.current.children,
          { opacity: 0, y: 22 },
          { opacity: 1, y: 0, duration: 0.65, stagger: 0.12 },
          "-=0.4"
        );
      }

      if (cubeWrapRef.current) {
        gsap.to(cubeWrapRef.current, {
          yPercent: -12,
          ease: "none",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 1,
          },
        });
      }

      if (floorGridRef.current) {
        gsap.to(floorGridRef.current, {
          scale: 1.08,
          ease: "none",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 1,
          },
        });
      }
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="hero"
      ref={containerRef}
      className="relative w-full min-h-screen flex flex-col justify-between overflow-hidden bg-[var(--bg)] pt-28 pb-10 sm:pb-12 px-4 sm:px-8"
      aria-label="SPARKON 2K26 Hero"
    >
      {/* Perspective wireframe grid + zenith lime haze */}
      <div
        ref={bgGridRef}
        className="absolute inset-0 hero-grid-bg pointer-events-none"
      />
      <div className="absolute inset-x-0 bottom-0 h-56 overflow-hidden pointer-events-none">
        <div ref={floorGridRef} className="w-full h-full hero-floor-grid" />
      </div>

      {/* Top Organisers Identifier — Rotaract KAHE showcased prominently on top */}
      <div className="relative z-10 max-w-7xl w-full mx-auto flex justify-center">
        <div
          ref={metaRef}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-lime)] bg-[var(--surface)]/85 px-4 py-1.5 text-[10px] sm:text-xs uppercase tracking-[0.14em] text-[var(--muted)] text-center"
        >
          <span className="w-2 h-2 rounded-full bg-[var(--lime)] animate-pulse shrink-0" />
          <span className="text-[var(--fg)] font-semibold">
            <span className="text-[var(--lime)]">Rotaract Club of KAHE</span>{" "}
            &times; AI Spark Club &times; Dept. of AI &amp; DS
          </span>
        </div>
      </div>

      {/* Centerpiece Headline + Floating Cube + Kinetic CTA */}
      <div className="relative z-10 max-w-7xl w-full mx-auto my-auto py-8 flex flex-col items-center text-center">
        <h1 className="font-display hero-headline uppercase text-[var(--fg)] flex flex-col items-center">
          <span className="overflow-hidden block py-0.5">
            <span ref={line1Ref} className="block will-change-transform">
              Two-Day Inter-College
            </span>
          </span>
          <span className="overflow-hidden block py-0.5">
            <span ref={line2Ref} className="block will-change-transform">
              SPARKON 2K26
            </span>
          </span>
          <span className="overflow-hidden block pt-1 pb-2">
            <span
              ref={line3Ref}
              className="inline-flex items-center justify-center will-change-transform font-accent text-[var(--lime)] lowercase sm:normal-case text-4xl sm:text-6xl md:text-7xl tracking-normal -rotate-2"
            >
              <span
                ref={badgePopRef}
                className="inline-flex items-center justify-center overflow-hidden align-middle mr-2"
                aria-hidden="true"
              >
                <span className="inline-flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[var(--lime)] text-[#111111] shadow-[0_6px_20px_rgba(200,255,46,0.35)]">
                  <Zap size={18} className="fill-current" />
                </span>
              </span>
              <span>Events &amp; Innovation Expo.</span>
            </span>
          </span>
        </h1>

        {/* Floating Isometric Cube Centerpiece */}
        <div ref={cubeWrapRef} className="mt-4 sm:mt-6">
          <div className="float-cube">
            <HeroSparkonCube className="w-36 h-36 sm:w-48 sm:h-48 drop-shadow-[0_18px_40px_rgba(200,255,46,0.18)]" />
          </div>
        </div>

        {/* Hero Action Pill with Kinetic Arrow Swap */}
        <div ref={ctaWrapRef} className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <KineticButton
            variant="outline"
            href="#events"
            onClick={(e) => {
              e.preventDefault();
              scrollTo("events");
            }}
          >
            Explore Events &amp; Expo
          </KineticButton>
          <KineticButton variant="primary" href="/register">
            Register Now
          </KineticButton>
          <RulebookDownloadButton variant="outline" label="Rulebook PDF" />
        </div>
      </div>

      {/* Bottom Corner Metadata Boxes */}
      <div
        ref={cornersRef}
        className="relative z-10 max-w-7xl w-full mx-auto flex items-end justify-between gap-4"
      >
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-sm px-4 py-3 sm:px-5 sm:py-3.5 min-w-[130px] sm:min-w-[165px]">
          <p className="font-display text-base sm:text-xl font-extrabold text-[var(--fg)] leading-none">
            DEC 21–22
          </p>
          <p className="text-[11px] sm:text-xs text-[var(--muted)] mt-1.5">
            Two-Day Events &amp; Expo
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-sm px-4 py-3 sm:px-5 sm:py-3.5 text-right min-w-[130px] sm:min-w-[165px]">
          <p className="font-display text-base sm:text-xl font-extrabold text-[var(--fg)] leading-none">
            {EVENT.venueLabel}
          </p>
          <p className="text-[11px] sm:text-xs text-[var(--muted)] mt-1.5">
            Join Us At {EVENT.venueSublabel}
          </p>
        </div>
      </div>
    </section>
  );
}
