import { OfficerDashboard } from "@/components/OfficerDashboard";
import { getSyntheticGeoBundle } from "@/lib/geoData";

export const dynamic = "force-dynamic";

export default function OfficerPage() {
  const { ward, waterMains, sewerLines, riskSegments } =
    getSyntheticGeoBundle();
  const ring = ward.features[0]?.geometry.coordinates[0] ?? [];
  const wardPolygon: [number, number][] = ring.map(([lng, lat]) => [lat, lng]);

  return (
    <OfficerDashboard
      wardPolygon={wardPolygon}
      waterMains={waterMains}
      sewerLines={sewerLines}
      riskSegments={riskSegments}
    />
  );
}
