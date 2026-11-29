import { readFileSync } from "node:fs";
import path from "node:path";
import { findRiskSegments, type PipeFeatureCollection } from "./pipes";
import type { RiskSegment } from "./types";

export interface WardGeoJSON {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    properties: {
      id: string;
      name: string;
      description: string;
      synthetic: boolean;
    };
    geometry: {
      type: "Polygon";
      coordinates: number[][][];
    };
  }>;
}

export interface SyntheticGeoBundle {
  ward: WardGeoJSON;
  waterMains: PipeFeatureCollection;
  sewerLines: PipeFeatureCollection;
  riskSegments: RiskSegment[];
}

let cachedBundle: SyntheticGeoBundle | null = null;

export function getSyntheticGeoBundle(): SyntheticGeoBundle {
  if (cachedBundle) {
    return cachedBundle;
  }

  const dataDir = path.join(process.cwd(), "data");
  const ward = JSON.parse(
    readFileSync(path.join(dataDir, "ward.geojson"), "utf-8")
  ) as WardGeoJSON;
  const waterMains = JSON.parse(
    readFileSync(path.join(dataDir, "water_mains.geojson"), "utf-8")
  ) as PipeFeatureCollection;
  const sewerLines = JSON.parse(
    readFileSync(path.join(dataDir, "sewer_lines.geojson"), "utf-8")
  ) as PipeFeatureCollection;
  const riskSegments = findRiskSegments(waterMains, sewerLines);

  cachedBundle = { ward, waterMains, sewerLines, riskSegments };
  return cachedBundle;
}
