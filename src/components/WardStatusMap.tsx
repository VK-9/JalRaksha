"use client";

import L from "leaflet";
import { useMemo } from "react";
import { MapContainer, Marker, Polygon, Popup, TileLayer } from "react-leaflet";
import type { WardStatusPin } from "@/app/api/ward-status/route";
import { CONFIG } from "@/lib/config";

interface WardStatusMapProps {
  wardPolygon: [number, number][];
  pins: WardStatusPin[];
}

function issuePinIcon(issue: WardStatusPin["primaryIssue"]): L.DivIcon {
  if (issue === "illness") {
    return L.divIcon({
      className: "jr-status-illness",
      html: `<div style="width:22px;height:22px;border-radius:3px;background:#C9342B;border:2px solid #1A1A1A;color:#FFFFFF;font-family:monospace;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;">+</div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
  }
  if (issue === "discolouration") {
    return L.divIcon({
      className: "jr-status-colour",
      html: `<div style="width:20px;height:20px;border-radius:3px;background:#E8682C;border:2px solid #1A1A1A;color:#1A1A1A;font-family:monospace;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;">C</div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });
  }
  return L.divIcon({
    className: "jr-status-smell",
    html: `<div style="width:20px;height:20px;border-radius:50%;background:#F4D844;border:1.8px solid #1A1A1A;color:#1A1A1A;font-family:monospace;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;">~</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

const ISSUE_LABEL: Record<WardStatusPin["primaryIssue"], string> = {
  illness: "Stomach Illness",
  discolouration: "Dirty / Discoloured Water",
  odour: "Bad Smell",
  taste: "Bad Taste",
  other: "Water Issue",
};

export default function WardStatusMap({
  wardPolygon,
  pins,
}: WardStatusMapProps) {
  const icons = useMemo(
    () => ({
      illness: issuePinIcon("illness"),
      discolouration: issuePinIcon("discolouration"),
      odour: issuePinIcon("odour"),
      taste: issuePinIcon("taste"),
      other: issuePinIcon("other"),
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
        <Polygon
          positions={wardPolygon}
          pathOptions={{
            color: "#1A1A1A",
            weight: 2,
            dashArray: "5 5",
            fillColor: "#F4D844",
            fillOpacity: 0.08,
          }}
        />
        {pins.map((p, idx) => (
          <Marker
            key={`${p.lat}-${p.lng}-${idx}`}
            position={[p.lat, p.lng]}
            icon={icons[p.primaryIssue]}
          >
            <Popup>
              <span className="font-mono text-xs font-bold">
                {ISSUE_LABEL[p.primaryIssue]}
              </span>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
