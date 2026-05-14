import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import DeviceCard from "@/components/DeviceCard";
import { Wifi, Lightbulb, Home, Sparkles, Activity as ActivityIcon } from "lucide-react";
import { Link } from "react-router-dom";

const Stat = ({ label, value, icon: Icon, accent, testId }) => (
  <div data-testid={testId} className="surface-card rounded-2xl p-5 flex items-start gap-4">
    <div className={`w-11 h-11 rounded-xl grid place-items-center ${accent}`}>
      <Icon className="w-5 h-5" />
    </div>
    <div>
      <div className="text-eyebrow">{label}</div>
      <div className="font-heading text-3xl mt-1">{value}</div>
    </div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [devices, setDevices] = useState([]);
  const [activity, setActivity] = useState([]);

  const load = async () => {
    const [s, d, a] = await Promise.all([
      api.get("/summary"),
      api.get("/devices"),
      api.get("/activity"),
    ]);
    setSummary(s.data);
    setDevices(d.data);
    setActivity(a.data);
  };

  useEffect(() => { load(); }, []);

  const onChange = (updated) => {
    setDevices((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    api.get("/summary").then((r) => setSummary(r.data));
    api.get("/activity").then((r) => setActivity(r.data));
  };

  const featured = devices.filter((d) => ["light", "thermostat", "tv"].includes(d.type)).slice(0, 4);

  return (
    <div className="space-y-10 max-w-7xl">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="text-eyebrow">Willkommen zurück</div>
          <h1 className="font-heading text-4xl sm:text-5xl tracking-tight font-light mt-2">
            Hallo {user?.name?.split(" ")[0] || "Smart Home"} 👋
          </h1>
          <p className="text-zinc-400 mt-2 text-sm">Hier ist die aktuelle Lage deines Zuhauses.</p>
        </div>
        <Link
          to="/devices"
          data-testid="dashboard-manage-btn"
          className="px-4 py-2.5 rounded-xl border border-primary/40 bg-primary/10 text-primary text-sm hover:bg-primary/15 transition-all w-fit"
        >
          Geräte verwalten →
        </Link>
      </header>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat testId="stat-devices" label="Geräte" value={summary?.total_devices ?? 0} icon={Wifi} accent="bg-primary/15 text-primary border border-primary/30" />
        <Stat testId="stat-online" label="Online" value={summary?.online_devices ?? 0} icon={ActivityIcon} accent="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" />
        <Stat testId="stat-lights" label="Lichter an" value={summary?.lights_on ?? 0} icon={Lightbulb} accent="bg-amber-500/15 text-amber-300 border border-amber-500/30" />
        <Stat testId="stat-rooms" label="Räume" value={summary?.rooms ?? 0} icon={Home} accent="bg-blue-500/15 text-blue-300 border border-blue-500/30" />
      </section>

      <section>
        <div className="flex items-end justify-between mb-4">
          <div>
            <div className="text-eyebrow">Quick Controls</div>
            <h2 className="font-heading text-2xl sm:text-3xl mt-1">Schnellzugriff</h2>
          </div>
          <Link to="/devices" className="text-xs text-primary hover:underline">Alle Geräte</Link>
        </div>
        {featured.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center text-zinc-500">
            Keine Geräte gefunden. <Link to="/devices" className="text-primary">Gerät hinzufügen</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featured.map((d) => (
              <DeviceCard key={d.id} device={d} onChange={onChange} />
            ))}
          </div>
        )}
      </section>

      <section className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 surface-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-eyebrow">Aktivität</div>
              <h3 className="font-heading text-xl mt-1">Letzte Ereignisse</h3>
            </div>
            <Link to="/activity" className="text-xs text-primary hover:underline">Alle anzeigen</Link>
          </div>
          {activity.length === 0 ? (
            <div className="text-zinc-500 text-sm py-6 text-center">Noch keine Aktivität.</div>
          ) : (
            <ul className="space-y-3">
              {activity.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-start gap-3 py-2 border-b border-white/5 last:border-0">
                  <div className="w-2 h-2 mt-2 rounded-full bg-primary" />
                  <div className="flex-1">
                    <div className="text-sm">{a.message}</div>
                    <div className="text-xs text-zinc-500 font-mono mt-0.5">
                      {new Date(a.created_at).toLocaleString("de-DE")}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="surface-card rounded-2xl p-6">
          <div className="text-eyebrow">Szenen</div>
          <h3 className="font-heading text-xl mt-1">Aktiv: {summary?.scenes ?? 0}</h3>
          <p className="text-sm text-zinc-400 mt-3">
            Erstelle Szenen wie "Guten Morgen" oder "Filmabend", um mehrere Geräte mit einem Klick zu steuern.
          </p>
          <Link
            to="/scenes"
            data-testid="dashboard-scenes-link"
            className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-black font-semibold text-sm hover:brightness-110 transition-all"
          >
            <Sparkles className="w-4 h-4" /> Szenen öffnen
          </Link>
        </div>
      </section>
    </div>
  );
}
