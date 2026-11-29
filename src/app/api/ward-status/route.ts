import { NextResponse } from "next/server";
import { CONFIG } from "@/lib/config";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { AlertLevel, ComplaintRecord, IssueType } from "@/lib/types";

export interface WardStatusPin {
  lat: number;
  lng: number;
  primaryIssue: "illness" | "odour" | "discolouration" | "taste" | "other";
  severity: 1 | 2 | 3;
}

export interface WardStatusResponse {
  windowHours: number;
  totalReports: number;
  distressLevel: "normal" | AlertLevel;
  breakdown: {
    odour: number;
    discolouration: number;
    taste: number;
    illness: number;
  };
  pins: WardStatusPin[];
}

function pickPrimaryIssue(
  issueTypes: IssueType[],
  illnessReported: boolean
): WardStatusPin["primaryIssue"] {
  if (illnessReported || issueTypes.includes("illness")) return "illness";
  if (
    issueTypes.includes("discolouration") ||
    issueTypes.includes("turbidity")
  ) {
    return "discolouration";
  }
  if (issueTypes.includes("odour")) return "odour";
  if (issueTypes.includes("taste")) return "taste";
  return "other";
}

const LEVEL_PRIORITY: Record<AlertLevel, number> = {
  critical: 3,
  warning: 2,
  watch: 1,
};

/**
 * Public read-only aggregated ward water status endpoint.
 * Returns only anonymised 3-dp coordinates, issue counts, and distress level (no raw text or PII).
 */
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const sinceIso = new Date(
      Date.now() - CONFIG.CLUSTER_WINDOW_HOURS * 60 * 60 * 1000
    ).toISOString();

    const [{ data: complaintsData, error: cErr }, { data: alertsData, error: aErr }] =
      await Promise.all([
        supabase
          .from("complaints")
          .select("lat, lng, issue_types, severity, illness_reported")
          .gte("created_at", sinceIso)
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("alerts")
          .select("level, status")
          .neq("status", "resolved"),
      ]);

    if (cErr || aErr) {
      return NextResponse.json(
        { error: "Unable to load ward water status." },
        { status: 500 }
      );
    }

    const rows = (complaintsData ?? []) as Pick<
      ComplaintRecord,
      "lat" | "lng" | "issue_types" | "severity" | "illness_reported"
    >[];

    const breakdown = {
      odour: 0,
      discolouration: 0,
      taste: 0,
      illness: 0,
    };

    const pins: WardStatusPin[] = rows.map((r) => {
      if (r.issue_types.includes("odour")) breakdown.odour++;
      if (
        r.issue_types.includes("discolouration") ||
        r.issue_types.includes("turbidity")
      ) {
        breakdown.discolouration++;
      }
      if (r.issue_types.includes("taste")) breakdown.taste++;
      if (r.illness_reported || r.issue_types.includes("illness")) {
        breakdown.illness++;
      }

      return {
        lat: r.lat,
        lng: r.lng,
        primaryIssue: pickPrimaryIssue(r.issue_types, r.illness_reported),
        severity: r.severity,
      };
    });

    let distressLevel: WardStatusResponse["distressLevel"] = "normal";
    let bestRank = 0;
    for (const a of (alertsData ?? []) as Array<{ level: AlertLevel }>) {
      const rank = LEVEL_PRIORITY[a.level] ?? 0;
      if (rank > bestRank) {
        bestRank = rank;
        distressLevel = a.level;
      }
    }

    const payload: WardStatusResponse = {
      windowHours: CONFIG.CLUSTER_WINDOW_HOURS,
      totalReports: rows.length,
      distressLevel,
      breakdown,
      pins,
    };

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { error: "Unable to load ward water status." },
      { status: 500 }
    );
  }
}
