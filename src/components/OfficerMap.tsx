"use client";

import L from "leaflet";
import { useMemo } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  Popup,
  TileLayer,
  useMapEvents,
} from "react-leaflet";
import { CONFIG } from "@/lib/config";
import type { PipeFeatureCollection } from "@/lib/pipes";
import type { AlertRecord, ComplaintRecord, RiskSegment } from "@/lib/types";

interface OfficerMapProps {
  wardPolygon: [number, number][];
  complaints: ComplaintRecord[];
  alerts: AlertRecord[];
  waterMains: PipeFeatureCollection;
  sewerLines: PipeFeatureCollection;
  riskSegments: RiskSegment[];
  showWaterMains: boolean;
  showSewerLines: boolean;
  showRiskSegments: boolean;
  simulatePoint: { lat: number; lng: number };
  onSelectSimulatePoint: (lat: number, lng: number) => void;
}

function MapClickHandler({
  onSelect,
}: {
  onSelect: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function severityIcon(severity: 1 | 2 | 3): L.DivIcon {
  if (severity === 3) {
    return L.divIcon({
      className: "jr-marker-s3",
      html: `<div style="width:22px;height:22px;background:#C9342B;border:2px solid #1A1A1A;color:#FFFFFF;font-family:monospace;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;border-radius:2px;">!</div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
  }
  if (severity === 2) {
    return L.divIcon({
      className: "jr-marker-s2",
      html: `<div style="width:20px;height:20px;background:#E8682C;border:2px solid #1A1A1A;color:#1A1A1A;font-family:monospace;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;border-radius:2px;">2</div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });
  }
  return L.divIcon({
    className: "jr-marker-s1",
    html: `<div style="width:18px;height:18px;background:#F4D844;border:1.5px solid #1A1A1A;color:#1A1A1A;font-family:monospace;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;border-radius:50%;">1</div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function alertCircleStyle(level: AlertRecord["level"]) {
  if (level === "critical") {
    return {
      color: "#C9342B",
      fillColor: "#C9342B",
      fillOpacity: 0.2,
      weight: 2.5,
    };
  }
  if (level === "warning") {
    return {
      color: "#E8682C",
      fillColor: "#E8682C",
      fillOpacity: 0.18,
      weight: 2,
    };
  }
  return {
    color: "#B48A00",
    fillColor: "#F4D844",
    fillOpacity: 0.2,
    weight: 2,
  };
}

export default function OfficerMap({
  wardPolygon,
  complaints,
  alerts,
  waterMains,
  sewerLines,
  riskSegments,
  showWaterMains,
  showSewerLines,
  showRiskSegments,
  simulatePoint,
  onSelectSimulatePoint,
}: OfficerMapProps) {
  const icons = useMemo(
    () => ({
      1: severityIcon(1),
      2: severityIcon(2),
      3: severityIcon(3),
    }),
    []
  );

  const simTargetIcon = useMemo(
    () =>
      L.divIcon({
        className: "jr-sim-target",
        html: `<div style="width:24px;height:24px;border:2px dashed #1A1A1A;background:rgba(244,216,68,0.65);border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:monospace;font-size:12px;font-weight:700;color:#1A1A1A;">+</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      }),
    []
  );

  return (
    <div className="h-full w-full overflow-hidden rounded-xl border-[1.5px] border-ink bg-surface">
      <MapContainer
        center={[CONFIG.WARD_CENTER.lat, CONFIG.WARD_CENTER.lng]}
        zoom={15}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Synthetic Ward Boundary */}
        <Polygon
          positions={wardPolygon}
          pathOptions={{
            color: "#1A1A1A",
            weight: 2,
            dashArray: "6 5",
            fillColor: "#FAF3E3",
            fillOpacity: 0.08,
          }}
        />

        {/* Simulated Water Mains */}
        {showWaterMains &&
          waterMains.features.map((f) => (
            <Polyline
              key={f.properties.id}
              positions={f.geometry.coordinates.map(([lng, lat]) => [lat, lng])}
              pathOptions={{ color: "#2563EB", weight: 3, opacity: 0.85 }}
            >
              <Popup>
                <div className="font-mono text-xs">
                  <strong>{f.properties.id}</strong> — {f.properties.label}
                </div>
              </Popup>
            </Polyline>
          ))}

        {/* Simulated Sewer Lines */}
        {showSewerLines &&
          sewerLines.features.map((f) => (
            <Polyline
              key={f.properties.id}
              positions={f.geometry.coordinates.map(([lng, lat]) => [lat, lng])}
              pathOptions={{
                color: "#7C4A21",
                weight: 3,
                dashArray: "4 4",
                opacity: 0.9,
              }}
            >
              <Popup>
                <div className="font-mono text-xs">
                  <strong>{f.properties.id}</strong> — {f.properties.label}
                </div>
              </Popup>
            </Polyline>
          ))}

        {/* Cross-connection risk segments */}
        {showRiskSegments &&
          riskSegments.map((seg) => (
            <Polyline
              key={seg.id}
              positions={seg.coordinates.map(([lng, lat]) => [lat, lng])}
              pathOptions={{
                color: "#C9342B",
                weight: 6,
                opacity: 0.85,
              }}
            >
              <Popup>
                <div className="font-mono text-xs">
                  <strong>Cross-connection risk (Simulated)</strong>
                  <div className="mt-1">
                    {seg.waterMainId} &amp; {seg.sewerLineId} (~{seg.minGapMeters}{" "}
                    m gap)
                  </div>
                </div>
              </Popup>
            </Polyline>
          ))}

        {/* Alert Circles */}
        {alerts
          .filter((a) => a.status !== "resolved")
          .map((alert) => (
            <Circle
              key={alert.id}
              center={[alert.centroid_lat, alert.centroid_lng]}
              radius={alert.radius_m}
              pathOptions={alertCircleStyle(alert.level)}
            >
              <Popup>
                <div className="max-w-xs text-xs">
                  <div className="font-mono font-bold uppercase">
                    {alert.level} · Score {alert.score}
                  </div>
                  <p className="mt-1">{alert.reason}</p>
                </div>
              </Popup>
            </Circle>
          ))}

        {/* Complaint Markers */}
        {complaints.map((c) => (
          <Marker
            key={c.id}
            position={[c.lat, c.lng]}
            icon={icons[c.severity]}
          >
            <Popup>
              <div className="max-w-xs text-xs">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-semibold">
                  <span>SEV {c.severity}</span>
                  <span>
                    {c.lang.toUpperCase()} · {c.parse_source}
                  </span>
                </div>
                <p className="mt-1.5 text-ink">{c.raw_text}</p>
                {c.symptoms.length > 0 && (
                  <p className="mt-1 font-mono text-[11px] text-accent-crimson">
                    Symptoms: {c.symptoms.join(", ")}
                  </p>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Outbreak simulation target pin */}
        <Marker
          position={[simulatePoint.lat, simulatePoint.lng]}
          icon={simTargetIcon}
        >
          <Popup>
            <div className="font-mono text-xs">
              Simulation target ({simulatePoint.lat.toFixed(4)},{" "}
              {simulatePoint.lng.toFixed(4)})
            </div>
          </Popup>
        </Marker>

        <MapClickHandler onSelect={onSelectSimulatePoint} />
      </MapContainer>
    </div>
  );
}
