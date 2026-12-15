"use client";

import { Download } from "lucide-react";
import { RULEBOOK_PDF } from "@/lib/data";

interface RulebookDownloadButtonProps {
  variant?: "outline" | "pill" | "subtle";
  label?: string;
  className?: string;
}

export function RulebookDownloadButton({
  variant = "outline",
  label = "Official Rulebook (PDF)",
  className = "",
}: RulebookDownloadButtonProps) {
  const variantClasses =
    variant === "pill"
      ? "inline-flex items-center gap-2 rounded-full border border-[var(--border-lime)] bg-[var(--lime)]/10 hover:bg-[var(--lime)] hover:text-[#111111] px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[var(--lime)] transition-colors"
      : variant === "subtle"
        ? "inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--lime)] hover:underline transition-colors"
        : "inline-flex items-center justify-center gap-2.5 rounded-full border border-[var(--border-lime)] bg-[var(--surface)]/80 hover:border-[var(--lime)] hover:bg-[var(--lime)]/10 px-6 py-3.5 text-xs sm:text-sm font-display font-bold uppercase tracking-wide text-[var(--fg)] hover:text-[var(--lime)] transition-all";

  return (
    <a
      href={RULEBOOK_PDF.href}
      download={RULEBOOK_PDF.downloadName}
      className={`${variantClasses} ${className} focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)]`}
    >
      <Download size={15} className="shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}
