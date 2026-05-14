import React, { useEffect, useState, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import api from "@/lib/api";
import { DeviceIcon, TYPE_LABEL } from "@/lib/icons";
import { MapPin } from "lucide-react";

// Use a custom HTML icon (Leaflet default markers fail with CRA's webpack)
const makeIcon = (color) =>
  L.divIcon({
    className: "smarthome-marker",
    html: `<div style="
      width:32px;height:32px;border-radius:50%;
      background:${color};display:grid;place-items:center;
      box-shadow:0 0 0 4px rgba(0,0,0,0.5),0 0 20px ${color}55;
      border:2px solid #fff;color:#000;font-weight:700;font-size:14px;
    ">📍</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });

const ICONS = {
  tile_tracker: makeIcon("#3B82F6"),
  apple_device: makeIcon("#FBBF24"),
};

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 14);
    } else {
      map.fitBounds(points.map((p) => [p.lat, p.lng]), { padding: [40, 40] });
    }
  }, [points, map]);
  return null;
}

export default function MapPage() {
  const [devices, setDevices] = useState([]);
  useEffect(() => { api.get("/devices").then((r) => setDevices(r.data)); }, []);

  const points = useMemo(
    () =>
      devices
        .filter((d) => ["tile_tracker", "apple_device"].includes(d.type))
        .filter((d) => d.state?.latitude != null && d.state?.longitude != null)
        .map((d) => ({
          id: d.id,
          name: d.name,
          type: d.type,
          lat: Number(d.state.latitude),
          lng: Number(d.state.longitude),
          last_seen: d.state.last_seen,
          model: d.state.model,
          battery: d.state.battery,
        })),
    [devices]
  );

  const center = points[0] ? [points[0].lat, points[0].lng] : [52.52, 13.405]; // Berlin default

  return (
    <div className="space-y-6 max-w-7xl">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="text-eyebrow">Standort</div>
          <h1 className="font-heading text-4xl sm:text-5xl font-light tracking-tight mt-2">Karte</h1>
          <p className="text-sm text-zinc-400 mt-2">Alle Tile- und Apple-Geräte mit Standort.</p>
        </div>
        <div className="text-xs text-zinc-500 font-mono" data-testid="map-points-count">
          {points.length} {points.length === 1 ? "Punkt" : "Punkte"}
        </div>
      </header>

      <div className="surface-card rounded-2xl p-2 overflow-hidden">
        <div className="rounded-xl overflow-hidden" style={{ height: "560px" }}>
          <MapContainer
            center={center}
            zoom={points.length ? 12 : 4}
            scrollWheelZoom
            style={{ height: "100%", width: "100%", background: "#0A0A0C" }}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; OpenStreetMap &copy; CARTO'
              subdomains="abcd"
            />
            <FitBounds points={points} />
            {points.map((p) => (
              <Marker key={p.id} position={[p.lat, p.lng]} icon={ICONS[p.type] || ICONS.tile_tracker}>
                <Popup>
                  <div style={{ minWidth: 180, color: "#000" }}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>{p.name}</div>
                    <div style={{ fontSize: 12, color: "#444" }}>{TYPE_LABEL[p.type]}{p.model ? ` · ${p.model}` : ""}</div>
                    {p.battery != null && <div style={{ fontSize: 12 }}>Batterie: {p.battery}%</div>}
                    {p.last_seen && (
                      <div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>
                        {new Date(p.last_seen).toLocaleString("de-DE")}
                      </div>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>

      {points.length === 0 && (
        <div className="surface-card rounded-2xl p-8 text-center text-zinc-500">
          <MapPin className="w-8 h-8 mx-auto text-zinc-700 mb-3" />
          <p>Noch keine Tracker mit Standort.</p>
          <p className="text-xs mt-2">Verbinde Tile oder iCloud unter <span className="text-primary">Integrationen</span> und führe einen Sync aus.</p>
        </div>
      )}
    </div>
  );
}
