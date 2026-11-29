import {
  along,
  length,
  lineString,
  point,
  pointToLineDistance,
} from "@turf/turf";
import { CONFIG } from "./config.ts";
import type { RiskSegment } from "./types.ts";

export interface PipeFeature {
  type: "Feature";
  properties: {
    id: string;
    label: string;
    type: string;
    synthetic: boolean;
  };
  geometry: {
    type: "LineString";
    coordinates: [number, number][];
  };
}

export interface PipeFeatureCollection {
  type: "FeatureCollection";
  features: PipeFeature[];
}

/**
 * Pure geo calculation: identifies portions of simulated water mains that run
 * within `minGapMeters` of any simulated sewer line.
 */
export function findRiskSegments(
  waterMains: PipeFeatureCollection,
  sewerLines: PipeFeatureCollection,
  minGapMeters: number = CONFIG.SEWER_WATER_MIN_GAP_M
): RiskSegment[] {
  const segments: RiskSegment[] = [];
  const stepMeters = 20;

  for (const wm of waterMains.features) {
    const wmLine = lineString(wm.geometry.coordinates);
    const totalMeters = length(wmLine, { units: "meters" });
    const steps = Math.max(2, Math.ceil(totalMeters / stepMeters));

    for (const sl of sewerLines.features) {
      const slLine = lineString(sl.geometry.coordinates);
      const closeCoords: [number, number][] = [];
      let minDist = Infinity;

      for (let i = 0; i <= steps; i++) {
        const distAlong = Math.min(totalMeters, (i / steps) * totalMeters);
        const samplePt = along(wmLine, distAlong, { units: "meters" });
        const d = pointToLineDistance(samplePt, slLine, { units: "meters" });
        if (d <= minGapMeters) {
          const [lng, lat] = samplePt.geometry.coordinates;
          closeCoords.push([lng, lat]);
          if (d < minDist) {
            minDist = d;
          }
        }
      }

      if (closeCoords.length >= 2) {
        segments.push({
          id: `${wm.properties.id}_${sl.properties.id}`,
          waterMainId: wm.properties.id,
          sewerLineId: sl.properties.id,
          minGapMeters: Math.round(minDist * 10) / 10,
          coordinates: closeCoords,
        });
      }
    }
  }

  return segments;
}

/**
 * Pure geo calculation: returns distance (meters) from a coordinate to the
 * nearest cross-connection risk segment.
 */
export function findNearestRiskSegment(
  lat: number,
  lng: number,
  riskSegments: RiskSegment[]
): { segment: RiskSegment; distanceMeters: number } | null {
  if (riskSegments.length === 0) {
    return null;
  }

  const target = point([lng, lat]);
  let best: { segment: RiskSegment; distanceMeters: number } | null = null;

  for (const seg of riskSegments) {
    if (seg.coordinates.length < 2) continue;
    const segLine = lineString(seg.coordinates);
    const d = pointToLineDistance(target, segLine, { units: "meters" });
    if (!best || d < best.distanceMeters) {
      best = {
        segment: seg,
        distanceMeters: Math.round(d),
      };
    }
  }

  return best;
}
