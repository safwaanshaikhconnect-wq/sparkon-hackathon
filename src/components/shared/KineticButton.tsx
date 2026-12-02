"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Loader2 } from "lucide-react";

interface KineticButtonProps {
  children: ReactNode;
  variant?: "primary" | "outline" | "nav";
  href?: string;
  external?: boolean;
  onClick?: (e: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
  className?: string;
  ariaLabel?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  loading?: boolean;
}

export function KineticButton({
  children,
  variant = "primary",
  href,
  external = false,
  onClick,
  className = "",
  ariaLabel,
  type = "button",
  disabled = false,
  loading = false,
}: KineticButtonProps) {
  const isNav = variant === "nav";
  const isOutline = variant === "outline";
  const isDisabled = disabled || loading;

  const rootClasses = [
    "group inline-flex items-center justify-center gap-2.5 rounded-full font-display font-bold tracking-wide transition-all duration-300 select-none",
    isDisabled
      ? "opacity-60 pointer-events-none cursor-not-allowed"
      : "cursor-pointer hover:scale-[1.02] active:scale-[0.98]",
    isNav
      ? "border border-[var(--border)] bg-[var(--surface)]/85 hover:border-[var(--lime)] pl-4 pr-1.5 py-1.5 text-xs text-[var(--fg)]"
      : isOutline
        ? "border border-[var(--border-lime)] bg-[var(--surface)]/85 hover:bg-[var(--lime)]/10 pl-5 pr-2 py-2 text-xs sm:text-sm text-[var(--fg)]"
        : "bg-[var(--fg)] hover:bg-[var(--lime)] text-[#111111] pl-6 pr-2 py-2 text-xs sm:text-sm shadow-[0_12px_36px_rgba(0,0,0,0.45)]",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const circleClasses = [
    "kinetic-arrow-wrap rounded-full transition-colors duration-300 shrink-0",
    isNav ? "w-7 h-7" : "w-9 h-9 sm:w-10 sm:h-10",
    isNav
      ? "bg-[var(--lime)] text-[#111111] group-hover:bg-[var(--lime-bright)]"
      : isOutline
        ? "bg-[var(--lime)] text-[#111111]"
        : "bg-[#111111] text-[var(--lime)] group-hover:bg-[#111111] group-hover:text-[var(--lime-bright)]",
  ].join(" ");

  const iconSize = isNav ? 14 : 16;
  const Icon = isOutline ? ArrowRight : ArrowUpRight;

  const innerContent = (
    <>
      <span>{children}</span>
      <span className={circleClasses} aria-hidden="true">
        {loading ? (
          <Loader2 size={iconSize} className="animate-spin" />
        ) : (
          <>
            <Icon size={iconSize} className="kinetic-arrow-primary" />
            <Icon size={iconSize} className="kinetic-arrow-secondary" />
          </>
        )}
      </span>
    </>
  );

  if (href) {
    if (href.startsWith("/") && !external) {
      return (
        <Link
          href={href}
          onClick={onClick}
          aria-label={ariaLabel}
          className={rootClasses}
        >
          {innerContent}
        </Link>
      );
    }

    return (
      <a
        href={href}
        onClick={onClick}
        aria-label={ariaLabel}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        className={rootClasses}
      >
        {innerContent}
      </a>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={isDisabled}
      className={rootClasses}
    >
      {innerContent}
    </button>
  );
}
