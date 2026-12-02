"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle } from "lucide-react";

interface DiscardConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DiscardConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Discard Member Data",
  onConfirm,
  onCancel,
}: DiscardConfirmModalProps) {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    cancelBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="discard-modal-title"
      aria-describedby="discard-modal-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-lime)] bg-[var(--surface)] p-6 shadow-2xl">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl border border-amber-400/30 bg-amber-400/10 flex items-center justify-center text-amber-300 shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h2
              id="discard-modal-title"
              className="font-display text-base sm:text-lg font-bold text-[var(--fg)]"
            >
              {title}
            </h2>
            <p
              id="discard-modal-desc"
              className="mt-2 text-xs sm:text-sm text-[var(--muted)] leading-relaxed"
            >
              {description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] hover:border-white/30 px-4 py-2 text-xs font-semibold text-[var(--fg)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)] cursor-pointer"
          >
            Keep Member
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-full bg-red-500/90 hover:bg-red-500 px-4 py-2 text-xs font-display font-bold text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lime)] cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
