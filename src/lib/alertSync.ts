import { computeAlerts } from "./cluster";
import { CONFIG } from "./config";
import { getSyntheticGeoBundle } from "./geoData";
import { getSupabaseAdmin } from "./supabase";
import type { AlertRecord, ComplaintRecord } from "./types";

export function getDemoRiskSegments() {
  return getSyntheticGeoBundle().riskSegments;
}

/**
 * Recomputes alerts from recent complaints in Supabase and upserts them.
 * Removes stale open alerts that no longer have qualifying clusters (e.g., after reset).
 */
export async function syncAlertsFromDatabase(): Promise<void> {
  const supabase = getSupabaseAdmin();
  const now = new Date();
  const sinceIso = new Date(
    now.getTime() - CONFIG.CLUSTER_WINDOW_HOURS * 60 * 60 * 1000
  ).toISOString();

  const [{ data: complaintsData, error: cErr }, { data: alertsData, error: aErr }] =
    await Promise.all([
      supabase
        .from("complaints")
        .select("*")
        .gte("created_at", sinceIso)
        .order("created_at", { ascending: false })
        .limit(500),
      supabase.from("alerts").select("*"),
    ]);

  if (cErr) {
    throw new Error(`Failed to fetch complaints for clustering: ${cErr.message}`);
  }
  if (aErr) {
    throw new Error(`Failed to fetch existing alerts: ${aErr.message}`);
  }

  const complaints = (complaintsData ?? []) as ComplaintRecord[];
  const existingAlerts = (alertsData ?? []) as AlertRecord[];

  const computed = computeAlerts(
    complaints,
    now,
    existingAlerts,
    getDemoRiskSegments()
  );

  const matchedExistingIds = new Set<string>();
  const nowIso = now.toISOString();

  for (const item of computed) {
    if (item.existingId) {
      matchedExistingIds.add(item.existingId);
      const { error } = await supabase
        .from("alerts")
        .update({
          updated_at: nowIso,
          centroid_lat: item.centroid_lat,
          centroid_lng: item.centroid_lng,
          radius_m: item.radius_m,
          complaint_ids: item.complaint_ids,
          score: item.score,
          level: item.level,
          reason: item.reason,
          near_risk_segment: item.near_risk_segment,
          window_start: item.window_start,
          window_end: item.window_end,
        })
        .eq("id", item.existingId);
      if (error) {
        throw new Error(`Failed to update alert: ${error.message}`);
      }
    } else {
      const { error } = await supabase.from("alerts").insert({
        centroid_lat: item.centroid_lat,
        centroid_lng: item.centroid_lng,
        radius_m: item.radius_m,
        complaint_ids: item.complaint_ids,
        score: item.score,
        level: item.level,
        reason: item.reason,
        near_risk_segment: item.near_risk_segment,
        status: "open",
        window_start: item.window_start,
        window_end: item.window_end,
      });
      if (error) {
        throw new Error(`Failed to insert alert: ${error.message}`);
      }
    }
  }

  // Clean up open alerts whose complaints were deleted (e.g., reset demo data)
  const existingComplaintIds = new Set(complaints.map((c) => c.id));
  const orphanedAlertIds = existingAlerts
    .filter((a) => {
      if (matchedExistingIds.has(a.id)) return false;
      const stillHasComplaints = a.complaint_ids.some((id) =>
        existingComplaintIds.has(id)
      );
      return !stillHasComplaints;
    })
    .map((a) => a.id);

  if (orphanedAlertIds.length > 0) {
    const { error } = await supabase
      .from("alerts")
      .delete()
      .in("id", orphanedAlertIds);
    if (error) {
      throw new Error(`Failed to clean up orphaned alerts: ${error.message}`);
    }
  }
}
