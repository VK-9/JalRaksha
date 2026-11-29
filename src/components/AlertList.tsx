"use client";

import { useState } from "react";
import type { AlertRecord, AlertStatus, ComplaintRecord } from "@/lib/types";

interface AlertListProps {
  alerts: AlertRecord[];
  complaints: ComplaintRecord[];
  updatingId: string | null;
  onUpdateStatus: (id: string, status: AlertStatus) => void;
}

function levelBadge(level: AlertRecord["level"]) {
  if (level === "critical") {
    return {
      label: "[!] CRITICAL",
      className: "bg-accent-crimson text-white border-ink",
    };
  }
  if (level === "warning") {
    return {
      label: "[▲] WARNING",
      className: "bg-accent-orange text-ink border-ink",
    };
  }
  return {
    label: "[●] WATCH",
    className: "bg-accent-yellow text-ink border-ink",
  };
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function AlertList({
  alerts,
  complaints,
  updatingId,
  onUpdateStatus,
}: AlertListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const complaintMap = new Map(complaints.map((c) => [c.id, c]));

  return (
    <section className="flex h-full min-h-0 flex-col bg-surface">
      {alerts.length === 0 ? (
        <div className="p-5 text-sm leading-relaxed text-ink-muted">
          No cluster alerts yet. Submit 3+ nearby reports or tap{" "}
          <strong className="font-mono text-ink">Simulate outbreak</strong> to
          test alert detection.
        </div>
      ) : (
        <ul className="min-h-0 flex-1 divide-y-[1.5px] divide-ink overflow-y-auto">
          {alerts.map((alert) => {
            const badge = levelBadge(alert.level);
            const isExpanded = expandedId === alert.id;
            const matchedComplaints = alert.complaint_ids
              .map((id) => complaintMap.get(id))
              .filter((c): c is ComplaintRecord => Boolean(c));
            const illnessCount = matchedComplaints.filter(
              (c) => c.illness_reported
            ).length;
            const symptoms = Array.from(
              new Set(matchedComplaints.flatMap((c) => c.symptoms))
            );

            return (
              <li
                key={alert.id}
                className={`p-4 ${
                  alert.status === "resolved" ? "bg-cream/60 opacity-75" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-block rounded-lg border-[1.5px] px-2.5 py-0.5 font-mono text-xs font-bold ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="rounded-lg border border-ink/50 bg-cream px-2 py-0.5 font-bold">
                      Score {alert.score}
                    </span>
                    <span className="font-semibold uppercase text-ink-muted">
                      {alert.status}
                    </span>
                  </div>
                </div>

                <p className="mt-2.5 text-base font-medium leading-snug text-ink">
                  {alert.reason}
                </p>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-ink-muted">
                  <span>
                    {formatTime(alert.window_start)} –{" "}
                    {formatTime(alert.window_end)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : alert.id)
                    }
                    className="cursor-pointer font-semibold text-ink underline underline-offset-2"
                  >
                    {isExpanded ? "Hide details" : "Why this fired"}
                  </button>
                </div>

                {isExpanded && (
                  <div className="mt-2.5 space-y-1 rounded-[2px] border border-ink bg-cream p-3 font-mono text-xs text-ink">
                    <div>Reports in cluster: {alert.complaint_ids.length}</div>
                    <div>Illness reports: {illnessCount}</div>
                    <div>
                      Symptoms:{" "}
                      {symptoms.length > 0
                        ? symptoms.map((s) => s.replace("_", " ")).join(", ")
                        : "None listed"}
                    </div>
                    <div>
                      Near risk pipe segment:{" "}
                      {alert.near_risk_segment ? "Yes (1.5× score boost)" : "No"}
                    </div>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {alert.status === "open" && (
                    <button
                      type="button"
                      disabled={updatingId === alert.id}
                      onClick={() => onUpdateStatus(alert.id, "acknowledged")}
                      className="min-h-[46px] flex-1 cursor-pointer rounded-xl border-[1.5px] border-ink bg-accent-yellow px-3 py-2 text-sm font-bold text-ink hover:bg-[#f2d35a] disabled:opacity-50"
                    >
                      Acknowledge
                    </button>
                  )}
                  {alert.status !== "resolved" && (
                    <button
                      type="button"
                      disabled={updatingId === alert.id}
                      onClick={() => onUpdateStatus(alert.id, "resolved")}
                      className="min-h-[46px] flex-1 cursor-pointer rounded-xl border-[1.5px] border-ink bg-surface px-3 py-2 text-sm font-bold text-ink hover:bg-cream disabled:opacity-50"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
