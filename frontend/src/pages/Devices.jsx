import React, { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import DeviceCard from "@/components/DeviceCard";
import AddDeviceDialog from "@/components/AddDeviceDialog";
import { Plus } from "lucide-react";
import { TYPE_LABEL } from "@/lib/icons";

const FILTERS = [
  { key: "all", label: "Alle" },
  { key: "light", label: "Beleuchtung" },
  { key: "thermostat", label: "Klima" },
  { key: "camera", label: "Kameras" },
  { key: "lock", label: "Schlösser" },
  { key: "tv", label: "Multimedia" },
  { key: "speaker", label: "Audio" },
  { key: "sensor", label: "Sensoren" },
  { key: "tuya_device", label: "Tuya" },
  { key: "tapo_device", label: "Tapo" },
  { key: "tile_tracker", label: "Tile" },
  { key: "apple_device", label: "Apple" },
];

export default function Devices() {
  const [devices, setDevices] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [filter, setFilter] = useState("all");
  const [show, setShow] = useState(false);

  const load = async () => {
    const [d, r] = await Promise.all([api.get("/devices"), api.get("/rooms")]);
    setDevices(d.data);
    setRooms(r.data);
  };
  useEffect(() => { load(); }, []);

  const visible = useMemo(
    () => (filter === "all" ? devices : devices.filter((d) => d.type === filter || (filter === "tv" && d.type === "tv"))),
    [devices, filter]
  );

  const onChange = (updated) => setDevices((p) => p.map((d) => (d.id === updated.id ? updated : d)));
  const onDelete = (id) => setDevices((p) => p.filter((d) => d.id !== id));

  return (
    <div className="space-y-8 max-w-7xl">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="text-eyebrow">Geräte</div>
          <h1 className="font-heading text-4xl sm:text-5xl font-light tracking-tight mt-2">Mein Setup</h1>
          <p className="text-sm text-zinc-400 mt-2">Alle verbundenen Geräte – Steuerung in Echtzeit.</p>
        </div>
        <button
          data-testid="add-device-btn"
          onClick={() => setShow(true)}
          className="px-4 py-2.5 rounded-xl bg-primary text-black text-sm font-semibold hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 w-fit"
        >
          <Plus className="w-4 h-4" /> Gerät verbinden
        </button>
      </header>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            data-testid={`filter-${f.key}`}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap border transition-all ${
              filter === f.key
                ? "bg-primary text-black border-primary"
                : "border-white/10 text-zinc-400 hover:bg-white/5"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center">
          <p className="text-zinc-500">Keine Geräte gefunden.</p>
          <button
            onClick={() => setShow(true)}
            className="mt-4 px-4 py-2 rounded-xl bg-primary text-black text-sm font-semibold"
          >
            Erstes Gerät hinzufügen
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visible.map((d) => (
            <DeviceCard
              key={d.id}
              device={d}
              room={rooms.find((r) => r.id === d.room_id)}
              onChange={onChange}
              onDelete={onDelete}
              showDelete
            />
          ))}
        </div>
      )}

      {show && (
        <AddDeviceDialog
          rooms={rooms}
          onClose={() => setShow(false)}
          onCreated={(newDevice) => {
            setDevices((p) => [newDevice, ...p]);
            setShow(false);
          }}
        />
      )}

      <p className="text-xs text-zinc-600 mt-8 max-w-2xl">
        <span className="text-eyebrow inline-block mr-2">Hinweis</span>
        Geräteverbindungen werden sicher in deinem Hub gespeichert. Tatsächliche physische Hardware-Kommandos
        werden über deinen lokalen Gateway ausgeführt, der App-Zustand bleibt synchron.
      </p>
    </div>
  );
}
