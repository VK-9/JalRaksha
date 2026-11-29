"use client";

import { useState } from "react";
import { CONFIG } from "@/lib/config";

interface SimInfoBadgeProps {
  simText?: string;
  disclaimerText?: string;
}

/**
 * Clean floating 'i' circle button opening the simulated-data and decision-support notice.
 */
export function SimInfoBadge({
  simText = CONFIG.SIM_BADGE_TEXT,
  disclaimerText = CONFIG.DISCLAIMER_TEXT,
}: SimInfoBadgeProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Simulated data and disclaimer information"
        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-ink bg-surface/95 font-serif text-base font-bold text-ink shadow-xs transition-colors hover:bg-accent-yellow"
      >
        i
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Simulation and disclaimer notice"
          className="absolute right-0 z-50 mt-2 w-72 rounded-xl border-[1.5px] border-ink bg-surface p-3.5 text-left text-xs leading-relaxed text-ink shadow-md"
        >
          <p className="font-semibold text-ink">{simText}</p>
          <p className="mt-1.5 border-t border-ink/15 pt-1.5 text-ink-muted">
            {disclaimerText}
          </p>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-2.5 cursor-pointer text-xs font-bold text-ink underline underline-offset-2"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
