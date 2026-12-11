"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Menu, X } from "lucide-react";
import { useLenis } from "@/components/layout/SmoothScroll";
import { SparkonLogoMark } from "@/components/shared/Logos";
import { KineticButton } from "@/components/shared/KineticButton";

const NAV_ITEMS = [
  { label: "About", id: "about" },
  { label: "Events", id: "events" },
  { label: "Expo", id: "expo" },
  { label: "Schedule", id: "schedule" },
  { label: "Prizes", id: "prizes" },
  { label: "FAQs", id: "faqs" },
];

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isRegister = pathname === "/register";
  const { scrollTo } = useLenis();
  const headerRef = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        headerRef.current,
        { y: -20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7, ease: "power3.out" }
      );
    }, headerRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!isHome) return;

    const sectionIds = [
      "hero",
      "about",
      "manifesto",
      "journey",
      "events",
      "expo",
      "schedule",
      "prizes",
      "register",
      "partners",
      "faqs",
    ];
    const observers: IntersectionObserver[] = [];

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveSection(id);
            }
          });
        },
        { rootMargin: "-30% 0px -55% 0px" }
      );

      observer.observe(el);
      observers.push(observer);
    });

    return () => {
      observers.forEach((obs) => obs.disconnect());
    };
  }, [isHome]);

  const handleAnchor = (
    e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    sectionId: string
  ) => {
    setMenuOpen(false);
    if (isHome) {
      e.preventDefault();
      setActiveSection(sectionId);
      scrollTo(sectionId);
    }
  };

  return (
    <header
      ref={headerRef}
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-[#111111]/90 backdrop-blur-md border-b border-[var(--border)] py-3 shadow-lg shadow-black/50"
          : "bg-transparent py-4 sm:py-5"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-2 lg:grid-cols-3 items-center gap-4">
        {/* Left: Sparkon Mark */}
        <div className="flex items-center">
          <Link
            href={isHome ? "#hero" : "/"}
            onClick={(e) => handleAnchor(e, "hero")}
            className="inline-flex items-center gap-2.5 group focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lime)] rounded"
            aria-label="SPARKON 2K26 — Back to home"
          >
            <SparkonLogoMark className="w-8 h-8 transition-transform duration-200 group-hover:scale-105" />
            <span className="font-display font-extrabold text-sm tracking-tight text-[var(--fg)] group-hover:text-[var(--lime)] transition-colors">
              SPARKON 2K26
            </span>
          </Link>
        </div>

        {/* Center: Floating Pill Nav Capsule */}
        <nav
          className="hidden lg:flex items-center justify-self-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-md px-2 py-1 shadow-md shadow-black/30"
          aria-label="Primary Navigation"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = isHome && activeSection === item.id;
            return (
              <Link
                key={item.id}
                href={`/#${item.id}`}
                onClick={(e) => handleAnchor(e, item.id)}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all duration-200 ${
                  isActive
                    ? "bg-[var(--lime)] text-[#111111] font-semibold"
                    : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Kinetic Register Pill + Mobile Menu Toggle */}
        <div className="flex items-center justify-end gap-3">
          <div className="hidden sm:block">
            <KineticButton
              variant="nav"
              href="/register"
              className={
                isRegister
                  ? "border-[var(--lime)] bg-[var(--lime)]/15 text-[var(--lime)]"
                  : ""
              }
            >
              Register Now
            </KineticButton>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]/80 text-[var(--fg)] hover:border-[var(--lime)] hover:text-[var(--lime)] transition-colors"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="lg:hidden bg-[#141414]/95 backdrop-blur-xl border-b border-[var(--border)] px-6 py-6 mt-3">
          <nav className="flex flex-col gap-2" aria-label="Mobile Navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = isHome && activeSection === item.id;
              return (
                <Link
                  key={item.id}
                  href={`/#${item.id}`}
                  onClick={(e) => handleAnchor(e, item.id)}
                  className={`py-2.5 border-b border-[var(--border)] text-sm uppercase tracking-wider flex items-center justify-between transition-colors ${
                    isActive
                      ? "text-[var(--lime)] font-semibold"
                      : "text-[var(--muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--lime)]" />
                  )}
                </Link>
              );
            })}
            <Link
              href="/register"
              onClick={() => setMenuOpen(false)}
              className="mt-4 inline-flex items-center justify-center rounded-full bg-[var(--lime)] hover:bg-[var(--lime-bright)] text-[#111111] px-5 py-3 text-xs font-display font-bold uppercase tracking-wider transition-colors"
            >
              Register Now
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
