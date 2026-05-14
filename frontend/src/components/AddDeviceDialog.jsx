import React, { useState } from "react";
import api, { formatApiErrorDetail } from "@/lib/api";
import { toast } from "sonner";
import { DeviceIcon, TYPE_LABEL } from "@/lib/icons";

const TYPES = ["light", "thermostat", "camera", "lock", "sensor", "tv", "speaker", "tuya_device", "tapo_device", "tile_tracker", "apple_device"];

const BRANDS = {
  light: ["Philips Hue", "IKEA Tradfri", "LIFX", "Yeelight", "Tuya / Smart Life", "TP-Link Tapo"],
  thermostat: ["Tado", "Nest", "Bosch", "Honeywell", "Tuya / Smart Life"],
  camera: ["Eufy", "Arlo", "Ring", "Reolink", "TP-Link Tapo", "Tuya / Smart Life"],
  lock: ["Nuki", "Yale", "August", "Bosch", "Tuya / Smart Life"],
  sensor: ["Aqara", "Shelly", "Bosch", "Sonoff", "Tuya / Smart Life", "TP-Link Tapo"],
  tv: ["Samsung", "LG", "Sony", "Philips"],
  speaker: ["Sonos", "Bose", "Apple HomePod", "Amazon Echo"],
  tuya_device: ["Tuya / Smart Life"],
  tapo_device: ["TP-Link Tapo"],
  tile_tracker: ["Tile"],
  apple_device: ["Apple"],
};

export default function AddDeviceDialog({ rooms, onClose, onCreated }) {
  const [step, setStep] = useState(1);
  const [type, setType] = useState("light");
  const [brand, setBrand] = useState("");
  const [name, setName] = useState("");
  const [roomId, setRoomId] = useState("");
  const [ip, setIp] = useState("");
  const [credentials, setCredentials] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        name: name || `${TYPE_LABEL[type]}`,
        type,
        brand: brand || BRANDS[type][0],
        room_id: roomId || null,
        ip_address: ip,
        credentials,
      };
      const { data } = await api.post("/devices", payload);
      toast.success(`${data.name} verbunden`);
      onCreated && onCreated(data);
    } catch (err) {
      toast.error(formatApiErrorDetail(err?.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm grid place-items-center z-50 p-4" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="surface-glass rounded-3xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="text-eyebrow">Schritt {step} / 2</div>
        <h2 className="font-heading text-2xl mt-1 mb-6">
          {step === 1 ? "Gerätetyp wählen" : "Verbindungsdaten"}
        </h2>

        {step === 1 ? (
          <>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-6">
              {TYPES.map((t) => {
                const Icon = DeviceIcon[t];
                return (
                  <button
                    key={t}
                    type="button"
                    data-testid={`type-${t}`}
                    onClick={() => { setType(t); setBrand(""); }}
                    className={`aspect-square rounded-xl flex flex-col items-center justify-center gap-1.5 border text-[11px] font-medium transition-all ${
                      type === t
                        ? "bg-primary/15 border-primary/50 text-primary"
                        : "border-white/10 text-zinc-400 hover:bg-white/5"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {TYPE_LABEL[t]}
                  </button>
                );
              })}
            </div>

            <label className="text-eyebrow block mb-2">Hersteller</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {BRANDS[type].map((b) => (
                <button
                  key={b}
                  type="button"
                  data-testid={`brand-${b}`}
                  onClick={() => setBrand(b)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition-all ${
                    brand === b
                      ? "bg-primary text-black border-primary"
                      : "border-white/10 text-zinc-400 hover:bg-white/5"
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>

            <div className="mt-8 flex justify-end gap-2">
              <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm text-zinc-400 hover:bg-white/5">
                Abbrechen
              </button>
              <button
                type="button"
                data-testid="next-step-btn"
                onClick={() => setStep(2)}
                className="px-4 py-2.5 rounded-xl bg-primary text-black text-sm font-semibold"
              >
                Weiter
              </button>
            </div>
          </>
        ) : (
          <>
            <label className="text-eyebrow block mb-2">Name</label>
            <input
              data-testid="device-name-input"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`z. B. ${TYPE_LABEL[type]} Wohnzimmer`}
              className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 mb-4"
              required
            />

            <label className="text-eyebrow block mb-2">Raum</label>
            <select
              data-testid="device-room-select"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-sm mb-4"
            >
              <option value="">— Kein Raum —</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>

            <label className="text-eyebrow block mb-2">Lokale IP-Adresse (optional)</label>
            <input
              data-testid="device-ip-input"
              value={ip}
              onChange={(e) => setIp(e.target.value)}
              placeholder="192.168.1.42"
              className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-sm mb-4 font-mono"
            />

            <label className="text-eyebrow block mb-2">API-Schlüssel / Token (optional)</label>
            <input
              data-testid="device-credentials-input"
              value={credentials}
              onChange={(e) => setCredentials(e.target.value)}
              type="password"
              placeholder="••••••••"
              className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-sm mb-6 font-mono"
            />

            <div className="flex justify-between gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2.5 rounded-xl text-sm text-zinc-400 hover:bg-white/5"
              >
                ← Zurück
              </button>
              <button
                data-testid="device-save-btn"
                type="submit"
                disabled={loading}
                className="px-4 py-2.5 rounded-xl bg-primary text-black text-sm font-semibold disabled:opacity-50"
              >
                {loading ? "Verbinde…" : "Verbinden"}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
