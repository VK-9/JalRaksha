import { CONFIG } from "@/lib/config";

interface SimBadgeProps {
  text?: string;
}

export function SimBadge({ text }: SimBadgeProps) {
  return (
    <div
      role="status"
      className="w-full shrink-0 border-b-[1.5px] border-ink bg-accent-yellow px-3 py-1.5 text-center font-mono text-xs font-semibold leading-tight text-ink"
    >
      <span aria-hidden="true" className="mr-1 inline-block font-bold">
        [SIM]
      </span>
      {text ?? CONFIG.SIM_BADGE_TEXT}
    </div>
  );
}
