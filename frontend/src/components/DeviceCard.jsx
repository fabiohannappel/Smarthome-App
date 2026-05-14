import React from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { DeviceIcon, TYPE_LABEL } from "@/lib/icons";
import { Trash2, Power, Wifi, WifiOff } from "lucide-react";

export default function DeviceCard({ device, room, onChange, onDelete, showDelete }) {
  const Icon = DeviceIcon[device.type] || Power;
  const active = isActive(device);

  const update = async (patch) => {
    try {
      const { data } = await api.patch(`/devices/${device.id}`, { state: patch });
      onChange && onChange(data);
    } catch (err) {
      toast.error("Update fehlgeschlagen");
    }
  };

  const togglePower = () => update({ power: !device.state.power });
  const toggleLock = () => update({ locked: !device.state.locked });

  const remove = async () => {
    if (!window.confirm(`"${device.name}" entfernen?`)) return;
    await api.delete(`/devices/${device.id}`);
    onDelete && onDelete(device.id);
    toast.success("Gerät entfernt");
  };

  return (
    <div
      data-testid={`device-card-${device.id}`}
      className={`relative rounded-2xl p-5 transition-all duration-300 ${
        active ? "surface-card-active" : "surface-card"
      }`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-11 h-11 rounded-xl grid place-items-center border transition-all ${
          active ? "bg-primary/15 border-primary/50 text-primary" : "bg-white/5 border-white/10 text-zinc-300"
        }`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase">
          {device.is_online ? (
            <><Wifi className="w-3 h-3 text-emerald-400" /><span className="text-emerald-400">Online</span></>
          ) : (
            <><WifiOff className="w-3 h-3 text-zinc-500" /><span className="text-zinc-500">Offline</span></>
          )}
        </div>
      </div>

      <div className="font-heading text-lg leading-tight">{device.name}</div>
      <div className="text-xs text-zinc-500 mt-0.5">
        {TYPE_LABEL[device.type]} · {device.brand}{room ? ` · ${room.name}` : ""}
      </div>

      <div className="mt-5">{renderControls(device, update)}</div>

      <div className="mt-4 flex items-center justify-between">
        {device.type === "lock" ? (
          <button
            data-testid={`lock-toggle-${device.id}`}
            onClick={toggleLock}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
              device.state.locked
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
            }`}
          >
            {device.state.locked ? "Verriegelt" : "Entriegelt"}
          </button>
        ) : (device.type === "sensor" || device.type === "camera") ? (
          <div className="text-[11px] text-zinc-500 font-mono">{statusLabel(device)}</div>
        ) : (device.type === "tile_tracker" || device.type === "apple_device") ? (
          <div className="text-[11px] text-zinc-500 font-mono">{statusLabel(device)}</div>
        ) : (
          <button
            data-testid={`power-toggle-${device.id}`}
            onClick={togglePower}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
              device.state.power
                ? "bg-primary text-black"
                : "bg-white/5 text-zinc-400 border border-white/10"
            }`}
          >
            <Power className="w-3 h-3" /> {device.state.power ? "An" : "Aus"}
          </button>
        )}

        {showDelete && (
          <button
            data-testid={`delete-device-${device.id}`}
            onClick={remove}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
            title="Entfernen"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}

function isActive(d) {
  if (d.type === "lock") return !d.state.locked;
  if (d.type === "sensor") return d.state.online;
  if (d.type === "camera") return d.state.recording;
  if (d.type === "tile_tracker" || d.type === "apple_device") return d.state.latitude != null;
  return !!d.state.power;
}

function statusLabel(d) {
  if (d.type === "sensor") return `${d.state.value}${d.state.unit || ""}`;
  if (d.type === "camera") return d.state.recording ? "Aufzeichnung läuft" : "Bereitschaft";
  if (d.type === "tile_tracker" || d.type === "apple_device") {
    if (d.state.latitude != null && d.state.longitude != null) {
      return `📍 ${Number(d.state.latitude).toFixed(3)}, ${Number(d.state.longitude).toFixed(3)}`;
    }
    return "Standort unbekannt";
  }
  return "";
}

function renderControls(device, update) {
  const { type, state } = device;

  if (type === "light" && state.power) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-zinc-500 font-mono uppercase tracking-wider">
          <span>Helligkeit</span>
          <span>{state.brightness}%</span>
        </div>
        <input
          data-testid={`brightness-${device.id}`}
          type="range" min="0" max="100" step="1"
          value={state.brightness}
          onChange={(e) => update({ brightness: Number(e.target.value) })}
          className="w-full accent-primary"
        />
      </div>
    );
  }

  if (type === "thermostat") {
    return (
      <div className="flex items-center gap-3">
        <button
          data-testid={`temp-down-${device.id}`}
          onClick={() => update({ target_temp: Math.max(10, state.target_temp - 1) })}
          className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10"
        >−</button>
        <div className="flex-1 text-center">
          <div className="font-heading text-3xl text-primary">{state.target_temp}°</div>
          <div className="text-[10px] text-zinc-500 font-mono uppercase">aktuell {state.current_temp}°</div>
        </div>
        <button
          data-testid={`temp-up-${device.id}`}
          onClick={() => update({ target_temp: Math.min(32, state.target_temp + 1) })}
          className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10"
        >+</button>
      </div>
    );
  }

  if (type === "tv" && state.power) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-zinc-500 font-mono uppercase tracking-wider">
          <span>Lautstärke</span>
          <span>{state.volume}</span>
        </div>
        <input
          data-testid={`volume-${device.id}`}
          type="range" min="0" max="100" step="1"
          value={state.volume}
          onChange={(e) => update({ volume: Number(e.target.value) })}
          className="w-full accent-primary"
        />
      </div>
    );
  }

  if (type === "speaker" && state.power) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-zinc-500 font-mono uppercase tracking-wider">
          <span>Volume</span>
          <span>{state.volume}</span>
        </div>
        <input
          data-testid={`speaker-volume-${device.id}`}
          type="range" min="0" max="100" step="1"
          value={state.volume}
          onChange={(e) => update({ volume: Number(e.target.value) })}
          className="w-full accent-primary"
        />
      </div>
    );
  }

  if (type === "camera") {
    return (
      <button
        data-testid={`camera-toggle-${device.id}`}
        onClick={() => update({ recording: !state.recording })}
        className={`w-full py-2 rounded-xl text-xs font-semibold transition-all ${
          state.recording ? "bg-rose-500/15 text-rose-300 border border-rose-500/30" : "bg-white/5 text-zinc-300 border border-white/10"
        }`}
      >
        {state.recording ? "Aufzeichnung stoppen" : "Aufzeichnung starten"}
      </button>
    );
  }

  if (type === "sensor") {
    return (
      <div className="font-mono text-xs text-zinc-400">
        Wert: <span className="text-white text-base">{state.value}{state.unit}</span>
      </div>
    );
  }

  if (type === "tile_tracker" || type === "apple_device") {
    const hasLoc = state.latitude != null && state.longitude != null;
    return (
      <div className="space-y-1 text-xs">
        {state.battery != null && (
          <div className="flex justify-between text-zinc-500 font-mono uppercase tracking-wider">
            <span>Batterie</span><span className="text-white">{state.battery}%</span>
          </div>
        )}
        {state.model && (
          <div className="flex justify-between text-zinc-500 font-mono uppercase tracking-wider">
            <span>Modell</span><span className="text-white truncate ml-2">{state.model}</span>
          </div>
        )}
        {state.last_seen && (
          <div className="flex justify-between text-zinc-500 font-mono uppercase tracking-wider">
            <span>Zuletzt</span>
            <span className="text-zinc-300">{new Date(state.last_seen).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })}</span>
          </div>
        )}
        {!hasLoc && <div className="text-zinc-600 italic mt-2">Noch kein Standort empfangen.</div>}
      </div>
    );
  }

  return <div className="text-xs text-zinc-600 italic">Ausgeschaltet</div>;
}
