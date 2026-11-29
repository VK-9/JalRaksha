import { ComplaintForm } from "@/components/ComplaintForm";
import { getSyntheticGeoBundle } from "@/lib/geoData";

export default function CitizenHomePage() {
  const { ward } = getSyntheticGeoBundle();
  const ring = ward.features[0]?.geometry.coordinates[0] ?? [];
  const wardPolygon: [number, number][] = ring.map(([lng, lat]) => [lat, lng]);

  return <ComplaintForm wardPolygon={wardPolygon} />;
}
