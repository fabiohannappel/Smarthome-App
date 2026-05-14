import React, { useState } from "react";
import api, { formatApiErrorDetail } from "@/lib/api";
import { toast } from "sonner";
import { SceneIconMap, DeviceIcon, TYPE_LABEL } from "@/lib/icons";
import { Trash2, Plus } from "lucide-react";

const ICON_KEYS = Object.keys(SceneIconMap);

export default function SceneDialog({ devices, onClose, onCreated }) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("sparkles");
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(false);

  const addAction = () => {
    if (!devices.length) return;
    setActions((p) => [...p, { device_id: devices[0].id, power: true, brightness: 80, target_temp: 21, volume: 30 }]);
  };
  const removeAction = (i) => setActions((p) => p.filter((_, idx) => idx !== i));
  const updateAction = (i, patch) => setActions((p) => p.map((a, idx) => (idx === i ? { ...a, ...patch } : a)));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const apiActions = actions.map((a) => {
        const dev = devices.find((d) => d.id === a.device_id);
        const state = {};
        if (!dev) return { device_id: a.device_id, state };
        if (["light", "tv", "speaker"].includes(dev.type)) {
          state.power = a.power;
          if (dev.type === "light" && a.power) state.brightness = a.brightness;
          if ((dev.type === "tv" || dev.type === "speaker") && a.power) state.volume = a.volume;
        } else if (dev.type === "thermostat") {
          state.target_temp = a.target_temp;
        } else if (dev.type === "lock") {
          state.locked = a.power;
        } else if (dev.type === "camera") {
          state.recording = a.power;
        }
        return { device_id: a.device_id, state };
      });
      const { data } = await api.post("/scenes", { name, icon, actions: apiActions });
      toast.success("Szene erstellt");
      onCreated && onCreated(data);
    } catch (err) {
      toast.error(formatApiErrorDetail(err?.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm grid place-items-center z-50 p-4" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} className="surface-glass rounded-3xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="text-eyebrow">Neue</div>
        <h2 className="font-heading text-2xl mt-1 mb-6">Szene erstellen</h2>

        <label className="text-eyebrow block mb-2">Name</label>
        <input
          data-testid="scene-name-input"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="z. B. Guten Morgen"
          className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-primary/40"
          required
        />

        <label className="text-eyebrow block mb-2">Symbol</label>
        <div className="flex flex-wrap gap-2 mb-6">
          {ICON_KEYS.map((k) => {
            const I = SceneIconMap[k];
            return (
              <button
                key={k}
                type="button"
                data-testid={`scene-icon-${k}`}
                onClick={() => setIcon(k)}
                className={`w-11 h-11 rounded-xl border grid place-items-center transition-all ${
                  icon === k
                    ? "bg-primary/15 border-primary/50 text-primary"
                    : "border-white/10 text-zinc-400 hover:bg-white/5"
                }`}
              >
                <I className="w-4 h-4" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between mb-3">
          <label className="text-eyebrow">Aktionen</label>
          <button
            type="button"
            data-testid="add-action-btn"
            onClick={addAction}
            disabled={!devices.length}
            className="text-xs text-primary hover:underline disabled:opacity-50 flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> Aktion
          </button>
        </div>

        <div className="space-y-2 mb-6">
          {actions.length === 0 && (
            <div className="text-xs text-zinc-500 italic">Noch keine Aktionen – füge oben mindestens eine hinzu.</div>
          )}
          {actions.map((a, i) => {
            const dev = devices.find((d) => d.id === a.device_id);
            const Icon = dev ? DeviceIcon[dev.type] : null;
            return (
              <div key={i} className="flex items-center gap-2 surface-card rounded-xl p-3">
                {Icon && <Icon className="w-4 h-4 text-primary flex-shrink-0" />}
                <select
                  data-testid={`action-device-${i}`}
                  value={a.device_id}
                  onChange={(e) => updateAction(i, { device_id: e.target.value })}
                  className="bg-[#0e0e10] border border-white/10 rounded-lg px-2 py-1.5 text-xs flex-1 min-w-0"
                >
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>{d.name} ({TYPE_LABEL[d.type]})</option>
                  ))}
                </select>

                {dev && (dev.type === "thermostat" ? (
                  <input
                    type="number" min="10" max="32"
                    value={a.target_temp}
                    onChange={(e) => updateAction(i, { target_temp: Number(e.target.value) })}
                    className="w-16 bg-[#0e0e10] border border-white/10 rounded-lg px-2 py-1.5 text-xs"
                  />
                ) : dev.type === "light" ? (
                  <>
                    <select
                      value={a.power ? "on" : "off"}
                      onChange={(e) => updateAction(i, { power: e.target.value === "on" })}
                      className="bg-[#0e0e10] border border-white/10 rounded-lg px-2 py-1.5 text-xs"
                    >
                      <option value="on">An</option>
                      <option value="off">Aus</option>
                    </select>
                    {a.power && (
                      <input
                        type="number" min="1" max="100"
                        value={a.brightness}
                        onChange={(e) => updateAction(i, { brightness: Number(e.target.value) })}
                        className="w-16 bg-[#0e0e10] border border-white/10 rounded-lg px-2 py-1.5 text-xs"
                      />
                    )}
                  </>
                ) : (
                  <select
                    value={a.power ? "on" : "off"}
                    onChange={(e) => updateAction(i, { power: e.target.value === "on" })}
                    className="bg-[#0e0e10] border border-white/10 rounded-lg px-2 py-1.5 text-xs"
                  >
                    <option value="on">An / Aktiv</option>
                    <option value="off">Aus / Inaktiv</option>
                  </select>
                ))}

                <button
                  type="button"
                  data-testid={`remove-action-${i}`}
                  onClick={() => removeAction(i)}
                  className="p-1.5 text-zinc-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm text-zinc-400 hover:bg-white/5">
            Abbrechen
          </button>
          <button
            data-testid="scene-save-btn"
            type="submit"
            disabled={loading || !name}
            className="px-4 py-2.5 rounded-xl bg-primary text-black text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Speichern…" : "Speichern"}
          </button>
        </div>
      </form>
    </div>
  );
}
