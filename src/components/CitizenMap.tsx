"use client";

import L from "leaflet";
import { useEffect, useMemo } from "react";
import {
  MapContainer,
  Marker,
  Polygon,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { CONFIG } from "@/lib/config";

interface CitizenMapProps {
  lat: number;
  lng: number;
  wardPolygon: [number, number][];
  onPickLocation: (lat: number, lng: number) => void;
}

function ClickPicker({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function MapRecenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.panTo([lat, lng], { animate: true });
  }, [lat, lng, map]);
  return null;
}

export default function CitizenMap({
  lat,
  lng,
  wardPolygon,
  onPickLocation,
}: CitizenMapProps) {
  const pinIcon = useMemo(
    () =>
      L.divIcon({
        className: "jr-citizen-pin",
        html: `<div style="width:24px;height:24px;border-radius:50%;background:#E8682C;border:2.5px solid #1A1A1A;display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-weight:700;font-size:12px;font-family:monospace;">●</div>`,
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
        <Marker position={[lat, lng]} icon={pinIcon} />
        <MapRecenter lat={lat} lng={lng} />
        <ClickPicker onPick={onPickLocation} />
      </MapContainer>
    </div>
  );
}
