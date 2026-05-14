import React, { useEffect, useState } from "react";
import api, { formatApiErrorDetail } from "@/lib/api";
import { toast } from "sonner";
import { Plus, Trash2, Home, Sofa, Bed, UtensilsCrossed, Bath } from "lucide-react";

const ICON_OPTIONS = [
  { value: "home", icon: Home, label: "Allgemein" },
  { value: "sofa", icon: Sofa, label: "Wohnen" },
  { value: "bed", icon: Bed, label: "Schlafen" },
  { value: "utensils", icon: UtensilsCrossed, label: "Küche" },
  { value: "bath", icon: Bath, label: "Bad" },
];

const ICONS = Object.fromEntries(ICON_OPTIONS.map((o) => [o.value, o.icon]));

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [show, setShow] = useState(false);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("home");

  const load = async () => {
    const { data } = await api.get("/rooms");
    setRooms(data);
  };
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try {
      await api.post("/rooms", { name, icon });
      setName(""); setIcon("home"); setShow(false);
      toast.success("Raum erstellt");
      load();
    } catch (err) {
      toast.error(formatApiErrorDetail(err?.response?.data?.detail));
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Raum wirklich löschen?")) return;
    await api.delete(`/rooms/${id}`);
    toast.success("Raum gelöscht");
    load();
  };

  return (
    <div className="space-y-8 max-w-7xl">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-eyebrow">Bereiche</div>
          <h1 className="font-heading text-4xl sm:text-5xl font-light tracking-tight mt-2">Räume</h1>
          <p className="text-sm text-zinc-400 mt-2">Organisiere deine Geräte nach Zimmer.</p>
        </div>
        <button
          data-testid="add-room-btn"
          onClick={() => setShow(true)}
          className="px-4 py-2.5 rounded-xl bg-primary text-black text-sm font-semibold hover:brightness-110 active:scale-95 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Raum
        </button>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {rooms.map((r) => {
          const Icon = ICONS[r.icon] || Home;
          return (
            <div key={r.id} data-testid={`room-card-${r.id}`} className="surface-card rounded-2xl p-5 group relative overflow-hidden transition-all hover:border-primary/30">
              <div className="absolute -top-8 -right-8 w-28 h-28 rounded-full bg-primary/5 blur-2xl" />
              <div className="relative">
                <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 grid place-items-center mb-4">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <div className="font-heading text-lg">{r.name}</div>
                <div className="text-xs text-zinc-500 mt-1 font-mono">
                  {r.device_count} {r.device_count === 1 ? "Gerät" : "Geräte"}
                </div>
                <button
                  data-testid={`delete-room-${r.id}`}
                  onClick={() => remove(r.id)}
                  className="absolute top-0 right-0 p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all"
                  title="Löschen"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
        {rooms.length === 0 && (
          <div className="col-span-full surface-card rounded-2xl p-10 text-center text-zinc-500">
            Noch keine Räume. Lege deinen ersten an.
          </div>
        )}
      </div>

      {show && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm grid place-items-center z-50 p-4" onClick={() => setShow(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={add} className="surface-glass rounded-3xl p-6 w-full max-w-md">
            <div className="text-eyebrow">Neu</div>
            <h2 className="font-heading text-2xl mt-1 mb-5">Raum hinzufügen</h2>

            <label className="text-eyebrow block mb-2">Name</label>
            <input
              data-testid="room-name-input"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 mb-5"
              required
            />

            <label className="text-eyebrow block mb-2">Symbol</label>
            <div className="grid grid-cols-5 gap-2 mb-6">
              {ICON_OPTIONS.map(({ value, icon: I, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setIcon(value)}
                  data-testid={`room-icon-${value}`}
                  className={`aspect-square rounded-xl flex flex-col items-center justify-center gap-1 border text-[10px] transition-all ${
                    icon === value
                      ? "bg-primary/15 border-primary/50 text-primary"
                      : "border-white/10 text-zinc-400 hover:bg-white/5"
                  }`}
                >
                  <I className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShow(false)} className="px-4 py-2.5 rounded-xl text-sm text-zinc-400 hover:bg-white/5">
                Abbrechen
              </button>
              <button data-testid="room-save-btn" type="submit" className="px-4 py-2.5 rounded-xl bg-primary text-black text-sm font-semibold">
                Speichern
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
