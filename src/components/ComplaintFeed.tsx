"use client";

import type { ComplaintRecord, IssueType } from "@/lib/types";

interface ComplaintFeedProps {
  complaints: ComplaintRecord[];
}

const ISSUE_DISPLAY: Record<IssueType, string> = {
  odour: "Bad Smell",
  discolouration: "Dirty Colour",
  taste: "Bad Taste",
  turbidity: "Muddy Water",
  illness: "Illness",
  no_supply: "No Supply",
  other: "General Issue",
};

const SYMPTOM_DISPLAY: Record<string, string> = {
  diarrhoea: "Diarrhoea",
  vomiting: "Vomiting",
  fever: "Fever",
  stomach_pain: "Stomach Pain",
};

function severityBadge(severity: 1 | 2 | 3) {
  if (severity === 3) {
    return {
      label: "High Risk",
      className: "bg-accent-crimson text-white",
    };
  }
  if (severity === 2) {
    return {
      label: "Visible Issue",
      className: "bg-accent-orange text-ink",
    };
  }
  return {
    label: "Low",
    className: "bg-accent-yellow text-ink",
  };
}

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ComplaintFeed({ complaints }: ComplaintFeedProps) {
  return (
    <section className="flex h-full min-h-0 flex-col bg-surface">
      {complaints.length === 0 ? (
        <div className="p-5 text-sm text-ink-muted">
          No citizen complaints recorded yet.
        </div>
      ) : (
        <ul className="min-h-0 flex-1 divide-y-[1.5px] divide-ink/25 overflow-y-auto">
          {complaints.map((c) => {
            const sev = severityBadge(c.severity);
            return (
              <li key={c.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span
                    className={`rounded-lg border-[1.5px] border-ink px-2.5 py-0.5 text-xs font-bold ${sev.className}`}
                  >
                    {sev.label}
                  </span>
                  <span className="text-ink-muted">
                    {formatTimestamp(c.created_at)}
                  </span>
                </div>

                <p className="mt-2.5 text-base leading-snug text-ink">
                  {c.raw_text}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-xs">
                  {c.issue_types.map((t) => (
                    <span
                      key={t}
                      className="rounded-lg border border-ink/40 bg-cream px-2.5 py-0.5 font-medium text-ink"
                    >
                      {ISSUE_DISPLAY[t] ?? t}
                    </span>
                  ))}
                  {c.symptoms.map((s) => (
                    <span
                      key={s}
                      className="rounded-lg border border-accent-crimson bg-[#fdf0ef] px-2.5 py-0.5 font-semibold text-accent-crimson"
                    >
                      {SYMPTOM_DISPLAY[s] ?? s.replace("_", " ")}
                    </span>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
