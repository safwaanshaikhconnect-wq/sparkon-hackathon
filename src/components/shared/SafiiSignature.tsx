import Image from "next/image";

interface SafiiSignatureProps {
  label?: string;
  href?: string;
  className?: string;
}

export function SafiiSignature({
  label = "Crafted by",
  href = "https://www.instagram.com/ig.safii/",
  className = "",
}: SafiiSignatureProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} Safii on Instagram`}
      className={`group inline-flex items-center gap-2 text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)] rounded-lg px-1.5 py-0.5 ${className}`}
    >
      <span className="tracking-wide">{label}</span>
      <span className="relative inline-flex items-center">
        {/* Soft ambient warm glow halo behind the signature */}
        <span
          className="pointer-events-none absolute inset-x-1 inset-y-1.5 rounded-full bg-amber-300/15 blur-md opacity-70 group-hover:opacity-100 group-hover:bg-amber-300/25 transition-opacity duration-300"
          aria-hidden="true"
        />
        <Image
          src="/assets/safii-signature.png"
          alt="Safii"
          width={542}
          height={268}
          className="relative h-8 sm:h-9 w-auto object-contain mix-blend-screen signature-glow group-hover:scale-105"
        />
      </span>
    </a>
  );
}
