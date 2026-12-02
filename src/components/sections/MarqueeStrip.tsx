import { MARQUEE_TOKENS } from "@/lib/data";

export function MarqueeStrip() {
  const repeated = [...MARQUEE_TOKENS, ...MARQUEE_TOKENS];

  return (
    <div
      className="relative w-full border-y border-[var(--border)] bg-[var(--surface)] py-3.5 sm:py-4 overflow-hidden select-none"
      aria-label="Sparkon Hackathon Event Highlights Ticker"
    >
      {/* Edge fade masks */}
      <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-12 sm:w-24 bg-gradient-to-r from-[var(--bg)] to-transparent z-10" />
      <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-12 sm:w-24 bg-gradient-to-l from-[var(--bg)] to-transparent z-10" />

      <div className="marquee-track items-center">
        {repeated.map((token, idx) => (
          <div key={`${token}-${idx}`} className="flex items-center shrink-0">
            <span
              className={`font-display text-base sm:text-xl md:text-2xl font-extrabold uppercase tracking-wider px-4 sm:px-6 ${
                idx % 2 === 0 ? "text-[var(--fg)]" : "text-stroke-fg"
              }`}
            >
              {token}
            </span>
            <span className="font-accent text-2xl sm:text-3xl text-[var(--lime)] leading-none">
              ~
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
