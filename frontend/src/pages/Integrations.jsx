import React, { useEffect, useState } from "react";
import api, { formatApiErrorDetail } from "@/lib/api";
import { toast } from "sonner";
import { PROVIDER_META } from "@/lib/icons";
import { Link2, RefreshCw, Trash2, ShieldCheck, X } from "lucide-react";

export default function Integrations() {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null); // provider key
  const [twoFA, setTwoFA] = useState(null); // { provider }
  const load = async () => {
    const { data } = await api.get("/integrations");
    setItems(data);
  };
  useEffect(() => { load(); }, []);

  const byProvider = Object.fromEntries(items.map((i) => [i.provider, i]));

  const sync = async (provider) => {
    toast.loading("Synchronisiere…", { id: `sync-${provider}` });
    try {
      const { data } = await api.post(`/integrations/${provider}/sync`);
      toast.dismiss(`sync-${provider}`);
      if (data?.requires_2fa) {
        setTwoFA({ provider });
        toast.info("Bitte 2FA-Code eingeben");
      } else {
        toast.success(`${PROVIDER_META[provider].label}: ${data.count} neue Geräte`);
      }
      load();
    } catch (err) {
      toast.dismiss(`sync-${provider}`);
      toast.error(formatApiErrorDetail(err?.response?.data?.detail) || err.message);
    }
  };

  const disconnect = async (provider) => {
    if (!window.confirm(`${PROVIDER_META[provider].label} trennen?`)) return;
    await api.delete(`/integrations/${provider}`);
    toast.success("Getrennt");
    load();
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <header>
        <div className="text-eyebrow">Plattformen</div>
        <h1 className="font-heading text-4xl sm:text-5xl font-light tracking-tight mt-2">Integrationen</h1>
        <p className="text-sm text-zinc-400 mt-2 max-w-2xl">
          Verbinde deine Smart-Home-Konten – Geräte werden automatisch in deine App importiert.
          Deine Zugangsdaten werden verschlüsselt gespeichert.
        </p>
      </header>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.entries(PROVIDER_META).map(([key, meta]) => {
          const Icon = meta.icon;
          const conn = byProvider[key];
          const isConnected = !!conn;
          return (
            <div key={key} data-testid={`integration-card-${key}`} className={`relative rounded-2xl p-6 ${isConnected ? "surface-card-active" : "surface-card"}`}>
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl grid place-items-center border ${isConnected ? "bg-primary/15 border-primary/50 text-primary" : "bg-white/5 border-white/10 text-zinc-300"}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-heading text-xl">{meta.label}</div>
                  <p className="text-sm text-zinc-400 mt-1">{meta.description}</p>
                  {isConnected && (
                    <div className="mt-3 flex items-center gap-2 text-xs font-mono">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">{conn.status === "needs_2fa" ? "2FA erforderlich" : "verbunden"}</span>
                      {conn.last_sync && <span className="text-zinc-500"> · letzter Sync {new Date(conn.last_sync).toLocaleString("de-DE")}</span>}
                    </div>
                  )}
                  {conn?.last_error && (
                    <div className="mt-2 text-xs text-rose-400 break-words" data-testid={`integration-error-${key}`}>⚠ {conn.last_error}</div>
                  )}
                </div>
              </div>

              <div className="mt-5 flex gap-2 flex-wrap">
                {!isConnected ? (
                  <button
                    data-testid={`connect-${key}-btn`}
                    onClick={() => setEditing(key)}
                    className="px-4 py-2 rounded-xl bg-primary text-black text-sm font-semibold flex items-center gap-2"
                  >
                    <Link2 className="w-4 h-4" /> Verbinden
                  </button>
                ) : (
                  <>
                    <button
                      data-testid={`sync-${key}-btn`}
                      onClick={() => sync(key)}
                      className="px-4 py-2 rounded-xl bg-primary text-black text-sm font-semibold flex items-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" /> Synchronisieren
                    </button>
                    <button
                      data-testid={`reconnect-${key}-btn`}
                      onClick={() => setEditing(key)}
                      className="px-4 py-2 rounded-xl border border-white/10 text-sm hover:bg-white/5"
                    >
                      Bearbeiten
                    </button>
                    <button
                      data-testid={`disconnect-${key}-btn`}
                      onClick={() => disconnect(key)}
                      className="px-4 py-2 rounded-xl border border-white/10 text-sm text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 flex items-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <CredentialsDialog
          provider={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}
      {twoFA && (
        <TwoFADialog provider={twoFA.provider} onClose={() => setTwoFA(null)} onDone={() => { setTwoFA(null); load(); }} />
      )}
    </div>
  );
}

function CredentialsDialog({ provider, onClose, onSaved }) {
  const meta = PROVIDER_META[provider];
  const [vals, setVals] = useState(Object.fromEntries(meta.fields.map((f) => [f.key, ""])));
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post(`/integrations/${provider}`, { credentials: vals });
      toast.success(`${meta.label} gespeichert`);
      onSaved && onSaved();
    } catch (err) {
      toast.error(formatApiErrorDetail(err?.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm grid place-items-center z-50 p-4" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} className="surface-glass rounded-3xl p-6 w-full max-w-md">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-eyebrow">{meta.label}</div>
            <h2 className="font-heading text-2xl mt-1">Verbindungsdaten</h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-white/5"><X className="w-4 h-4" /></button>
        </div>
        <p className="text-xs text-zinc-500 mt-2">{meta.help}</p>

        <div className="mt-5 space-y-4">
          {meta.fields.map((f) => (
            <div key={f.key}>
              <label className="text-eyebrow block mb-2">{f.label}</label>
              <input
                data-testid={`field-${provider}-${f.key}`}
                type={f.type}
                value={vals[f.key]}
                placeholder={f.placeholder}
                onChange={(e) => setVals((v) => ({ ...v, [f.key]: e.target.value }))}
                className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                required={f.key !== "ip"}
              />
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm text-zinc-400 hover:bg-white/5">Abbrechen</button>
          <button
            data-testid={`save-${provider}-btn`}
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-primary text-black text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Speichere…" : "Speichern"}
          </button>
        </div>
      </form>
    </div>
  );
}

function TwoFADialog({ provider, onClose, onDone }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post(`/integrations/${provider}/2fa`, { code });
      toast.success(`Verifiziert · ${data.count} Geräte`);
      onDone && onDone();
    } catch (err) {
      toast.error(formatApiErrorDetail(err?.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm grid place-items-center z-50 p-4" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} className="surface-glass rounded-3xl p-6 w-full max-w-sm">
        <div className="text-eyebrow">2-Faktor</div>
        <h2 className="font-heading text-2xl mt-1 mb-4">Code eingeben</h2>
        <p className="text-xs text-zinc-500 mb-4">
          Schau auf dein Apple-Gerät – der Code wurde dort angezeigt.
        </p>
        <input
          data-testid={`twofa-${provider}-input`}
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-center text-2xl font-mono tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-primary/40"
          placeholder="000000"
          maxLength={6}
          required
        />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm text-zinc-400 hover:bg-white/5">Abbrechen</button>
          <button data-testid={`twofa-${provider}-submit`} type="submit" disabled={loading} className="px-4 py-2.5 rounded-xl bg-primary text-black text-sm font-semibold disabled:opacity-50">
            {loading ? "Prüfe…" : "Bestätigen"}
          </button>
        </div>
      </form>
    </div>
  );
}
