"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Plus } from "lucide-react";
import { FAQS } from "@/lib/data";

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const valid = cardsRef.current.filter(Boolean);
      if (valid.length > 0) {
        gsap.fromTo(
          valid,
          { scale: 0.94, y: 26, opacity: 0 },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: "power3.out",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 82%",
              toggleActions: "play none none none",
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const toggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="faqs"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--border)] bg-[var(--bg)]"
      aria-label="Frequently Asked Questions"
    >
      <div className="max-w-5xl mx-auto">
        <div className="mb-12">
          <p className="font-accent text-2xl sm:text-3xl text-[var(--lime)] leading-none mb-1">
            Frequently Asked
          </p>
          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-[var(--fg)]">
            QUESTIONS
          </h2>
        </div>

        {/* 2-Column Mosaic Grid with Smooth CSS Grid Accordion (00:14-00:16) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.number}
                ref={(el) => {
                  cardsRef.current[idx] = el;
                }}
                className={`rounded-2xl border bg-[var(--surface)] transition-colors duration-200 overflow-hidden ${
                  isOpen
                    ? "border-[var(--border-lime)]"
                    : "border-[var(--border)] hover:border-white/25"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  aria-expanded={isOpen}
                  className="w-full text-left p-5 sm:p-6 flex items-end justify-between gap-4 min-h-[124px] cursor-pointer"
                >
                  <span className="font-display text-5xl sm:text-6xl font-black leading-none text-[var(--lime)] select-none shrink-0">
                    {faq.number}
                  </span>

                  <div className="flex-1 flex flex-col justify-between items-end text-right gap-3 self-stretch">
                    <span className="w-7 h-7 rounded-full border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--lime)] shrink-0">
                      <Plus
                        size={14}
                        className={`transition-transform duration-300 ${
                          isOpen ? "rotate-45" : "rotate-0"
                        }`}
                      />
                    </span>
                    <span className="text-sm sm:text-base font-semibold text-[var(--fg)] leading-snug">
                      {faq.question}
                    </span>
                  </div>
                </button>

                <div
                  className={`accordion-grid ${
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-3 border-t border-[var(--border)]">
                      <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
