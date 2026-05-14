import React, { useEffect, useState } from "react";
import api from "@/lib/api";

export default function Activity() {
  const [items, setItems] = useState([]);
  useEffect(() => { api.get("/activity").then((r) => setItems(r.data)); }, []);

  return (
    <div className="space-y-8 max-w-3xl">
      <header>
        <div className="text-eyebrow">Verlauf</div>
        <h1 className="font-heading text-4xl sm:text-5xl font-light tracking-tight mt-2">Aktivität</h1>
        <p className="text-sm text-zinc-400 mt-2">Alle Ereignisse deines Smart-Home in chronologischer Reihenfolge.</p>
      </header>

      {items.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center text-zinc-500">Noch keine Aktivitäten.</div>
      ) : (
        <ol className="relative border-l border-white/10 ml-3 space-y-6 pl-6">
          {items.map((a) => (
            <li key={a.id} data-testid={`activity-${a.id}`} className="relative">
              <span className="absolute -left-[31px] top-1 w-3 h-3 rounded-full bg-primary border-4 border-obsidian" />
              <div className="surface-card rounded-xl p-4">
                <div className="text-sm">{a.message}</div>
                <div className="text-xs text-zinc-500 font-mono mt-1.5">
                  {new Date(a.created_at).toLocaleString("de-DE")} · {a.kind}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
