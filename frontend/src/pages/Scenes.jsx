import React, { useEffect, useState } from "react";
import api, { formatApiErrorDetail } from "@/lib/api";
import { toast } from "sonner";
import { Plus, Trash2, Play } from "lucide-react";
import { SceneIconMap } from "@/lib/icons";
import SceneDialog from "@/components/SceneDialog";

const ICON_KEYS = Object.keys(SceneIconMap);

export default function Scenes() {
  const [scenes, setScenes] = useState([]);
  const [devices, setDevices] = useState([]);
  const [show, setShow] = useState(false);

  const load = async () => {
    const [s, d] = await Promise.all([api.get("/scenes"), api.get("/devices")]);
    setScenes(s.data);
    setDevices(d.data);
  };
  useEffect(() => { load(); }, []);

  const activate = async (id) => {
    try {
      const { data } = await api.post(`/scenes/${id}/activate`);
      toast.success(`Szene aktiviert (${data.affected} Geräte)`);
    } catch (err) {
      toast.error(formatApiErrorDetail(err?.response?.data?.detail));
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Szene löschen?")) return;
    await api.delete(`/scenes/${id}`);
    setScenes((p) => p.filter((s) => s.id !== id));
    toast.success("Szene gelöscht");
  };

  return (
    <div className="space-y-8 max-w-7xl">
      <header className="flex items-end justify-between gap-3">
        <div>
          <div className="text-eyebrow">Automation</div>
          <h1 className="font-heading text-4xl sm:text-5xl font-light tracking-tight mt-2">Szenen</h1>
          <p className="text-sm text-zinc-400 mt-2">Mehrere Geräte mit einem Klick auf eine vordefinierte Stimmung bringen.</p>
        </div>
        <button
          data-testid="add-scene-btn"
          onClick={() => setShow(true)}
          className="px-4 py-2.5 rounded-xl bg-primary text-black text-sm font-semibold hover:brightness-110 active:scale-95 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Szene
        </button>
      </header>

      {scenes.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center text-zinc-500">
          Noch keine Szenen erstellt.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenes.map((s) => {
            const Icon = SceneIconMap[s.icon] || SceneIconMap.sparkles;
            return (
              <div key={s.id} data-testid={`scene-card-${s.id}`} className="surface-card rounded-2xl p-5 relative group overflow-hidden">
                <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-primary/10 blur-3xl" />
                <div className="relative">
                  <div className="w-12 h-12 rounded-xl bg-primary/15 border border-primary/30 grid place-items-center mb-4">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <div className="font-heading text-xl">{s.name}</div>
                  <div className="text-xs text-zinc-500 mt-1 font-mono">
                    {s.actions.length} {s.actions.length === 1 ? "Aktion" : "Aktionen"}
                  </div>

                  <div className="mt-5 flex gap-2">
                    <button
                      data-testid={`activate-scene-${s.id}`}
                      onClick={() => activate(s.id)}
                      className="flex-1 py-2.5 rounded-xl bg-primary text-black text-sm font-semibold hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                    >
                      <Play className="w-4 h-4" /> Aktivieren
                    </button>
                    <button
                      data-testid={`delete-scene-${s.id}`}
                      onClick={() => remove(s.id)}
                      className="p-2.5 rounded-xl border border-white/10 text-zinc-400 hover:text-rose-400 hover:bg-white/5"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {show && (
        <SceneDialog
          devices={devices}
          iconKeys={ICON_KEYS}
          onClose={() => setShow(false)}
          onCreated={(scene) => {
            setScenes((p) => [scene, ...p]);
            setShow(false);
          }}
        />
      )}
    </div>
  );
}
