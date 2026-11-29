import { distance, point } from "@turf/turf";
import { CONFIG } from "./config.ts";
import { findNearestRiskSegment } from "./pipes.ts";
import type {
  AlertLevel,
  AlertRecord,
  ComplaintRecord,
  ComputedAlert,
  RiskSegment,
} from "./types";

function complaintWeight(c: ComplaintRecord): number {
  if (c.illness_reported || c.issue_types.includes("illness")) {
    return CONFIG.WEIGHT_ILLNESS;
  }
  if (
    c.issue_types.includes("discolouration") ||
    c.issue_types.includes("turbidity")
  ) {
    return CONFIG.WEIGHT_VISIBLE;
  }
  return CONFIG.WEIGHT_OTHER;
}

function levelFromScore(score: number): AlertLevel {
  if (score >= CONFIG.LEVEL_CRITICAL_SCORE) {
    return "critical";
  }
  if (score >= CONFIG.LEVEL_WARNING_SCORE) {
    return "warning";
  }
  return "watch";
}

function buildReason(
  cluster: ComplaintRecord[],
  spanHours: number,
  nearestRisk: { segment: RiskSegment; distanceMeters: number } | null,
  nearRiskSegment: boolean
): string {
  const count = cluster.length;
  const roundedHours = Math.max(1, Math.round(spanHours));
  const parts: string[] = [
    `${count} reports within ${CONFIG.CLUSTER_RADIUS_M} m in ${roundedHours} h`,
  ];

  const illnessCount = cluster.filter(
    (c) => c.illness_reported || c.issue_types.includes("illness")
  ).length;

  const symptomCounts = new Map<string, number>();
  for (const c of cluster) {
    for (const sym of c.symptoms) {
      symptomCounts.set(sym, (symptomCounts.get(sym) ?? 0) + 1);
    }
  }

  const topSymptoms = Array.from(symptomCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([sym]) => sym.replace("_", " "));

  if (illnessCount > 0) {
    if (topSymptoms.length > 0) {
      parts.push(`${illnessCount} mention ${topSymptoms.join("/")}`);
    } else {
      parts.push(`${illnessCount} report illness`);
    }
  } else {
    const visibleCount = cluster.filter(
      (c) =>
        c.issue_types.includes("discolouration") ||
        c.issue_types.includes("turbidity")
    ).length;
    if (visibleCount > 0) {
      parts.push(`${visibleCount} report visible discolouration/turbidity`);
    } else {
      parts.push("odour/taste complaints clustered");
    }
  }

  if (nearRiskSegment && nearestRisk) {
    const gap = Math.max(1, Math.round(nearestRisk.segment.minGapMeters));
    parts.push(
      `simulated sewer line runs within ${gap} m of a water main ~${nearestRisk.distanceMeters} m away`
    );
  }

  return `${parts.join("; ")}.`;
}

/**
 * Pure spatio-temporal clustering and alert scoring engine.
 * No I/O, deterministic output, all thresholds sourced from CONFIG.
 */
export function computeAlerts(
  complaints: ComplaintRecord[],
  now: Date = new Date(),
  existingAlerts: AlertRecord[] = [],
  riskSegments: RiskSegment[] = []
): ComputedAlert[] {
  const nowMs = now.getTime();
  const windowMs = CONFIG.CLUSTER_WINDOW_HOURS * 60 * 60 * 1000;
  const maxFutureSkewMs = 5 * 60 * 1000;

  // 1. Keep complaints within the rolling time window (inclusive of boundary)
  const recent = complaints.filter((c) => {
    const ts = new Date(c.created_at).getTime();
    if (Number.isNaN(ts)) return false;
    const ageMs = nowMs - ts;
    return ageMs >= -maxFutureSkewMs && ageMs <= windowMs;
  });

  if (recent.length < CONFIG.MIN_REPORTS_FOR_ALERT) {
    return [];
  }

  // 2. Single-linkage clustering using haversine distance <= CLUSTER_RADIUS_M
  const visited = new Array<boolean>(recent.length).fill(false);
  const clusters: ComplaintRecord[][] = [];

  for (let i = 0; i < recent.length; i++) {
    if (visited[i]) continue;
    visited[i] = true;
    const queue: number[] = [i];
    const component: ComplaintRecord[] = [];

    while (queue.length > 0) {
      const currIdx = queue.shift()!;
      const curr = recent[currIdx];
      component.push(curr);

      const ptA = point([curr.lng, curr.lat]);
      for (let j = 0; j < recent.length; j++) {
        if (visited[j]) continue;
        const other = recent[j];
        const ptB = point([other.lng, other.lat]);
        const dMeters = distance(ptA, ptB, { units: "meters" });
        if (dMeters <= CONFIG.CLUSTER_RADIUS_M) {
          visited[j] = true;
          queue.push(j);
        }
      }
    }

    if (component.length >= CONFIG.MIN_REPORTS_FOR_ALERT) {
      clusters.push(component);
    }
  }

  const activeExisting = existingAlerts.filter((a) => a.status !== "resolved");
  const usedExistingIds = new Set<string>();
  const results: ComputedAlert[] = [];

  for (const cluster of clusters) {
    // Centroid
    const sumLat = cluster.reduce((acc, c) => acc + c.lat, 0);
    const sumLng = cluster.reduce((acc, c) => acc + c.lng, 0);
    const centroidLat = Math.round((sumLat / cluster.length) * 10000) / 10000;
    const centroidLng = Math.round((sumLng / cluster.length) * 10000) / 10000;

    // Time window
    const timestamps = cluster.map((c) => new Date(c.created_at).getTime());
    const minTs = Math.min(...timestamps);
    const maxTs = Math.max(...timestamps);
    const spanHours = (maxTs - minTs) / (60 * 60 * 1000);

    // Base score: sum of highest applicable weight * severity multiplier
    let score = 0;
    for (const c of cluster) {
      const weight = complaintWeight(c);
      const mult = CONFIG.SEVERITY_MULTIPLIER[c.severity];
      score += weight * mult;
    }

    // Risk-segment proximity boost
    const nearestRisk = findNearestRiskSegment(
      centroidLat,
      centroidLng,
      riskSegments
    );
    const nearRiskSegment = Boolean(
      nearestRisk &&
        nearestRisk.distanceMeters <= CONFIG.RISK_SEGMENT_DISTANCE_M
    );

    if (nearRiskSegment) {
      score *= CONFIG.RISK_SCORE_BOOST;
    }

    const roundedScore = Math.round(score * 100) / 100;
    const level = levelFromScore(roundedScore);
    const complaintIds = cluster.map((c) => c.id);
    const reason = buildReason(
      cluster,
      spanHours,
      nearestRisk,
      nearRiskSegment
    );

    // Match existing open/acknowledged alert to update rather than duplicate
    const clusterIdSet = new Set(complaintIds);
    const centroidPt = point([centroidLng, centroidLat]);
    let matchedId: string | undefined;

    for (const existing of activeExisting) {
      if (usedExistingIds.has(existing.id)) continue;
      const hasOverlap = existing.complaint_ids.some((id) =>
        clusterIdSet.has(id)
      );
      const distToExisting = distance(
        centroidPt,
        point([existing.centroid_lng, existing.centroid_lat]),
        { units: "meters" }
      );

      if (hasOverlap || distToExisting <= CONFIG.CLUSTER_RADIUS_M) {
        matchedId = existing.id;
        usedExistingIds.add(existing.id);
        break;
      }
    }

    results.push({
      existingId: matchedId,
      centroid_lat: centroidLat,
      centroid_lng: centroidLng,
      radius_m: CONFIG.CLUSTER_RADIUS_M,
      complaint_ids: complaintIds,
      score: roundedScore,
      level,
      reason,
      near_risk_segment: nearRiskSegment,
      window_start: new Date(minTs).toISOString(),
      window_end: new Date(maxTs).toISOString(),
    });
  }

  return results;
}
