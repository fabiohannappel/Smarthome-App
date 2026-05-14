import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatApiErrorDetail } from "@/lib/api";
import { Zap } from "lucide-react";
import { toast } from "sonner";

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(email, password, name);
      toast.success("Konto erstellt – willkommen!");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(formatApiErrorDetail(err?.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative grain-overlay flex items-center justify-center px-5 py-10">
      <div className="absolute inset-0 bg-gradient-to-br from-obsidian via-[#0a0a0c] to-[#100a06]" />

      <div className="relative z-10 w-full max-w-md">
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-primary/15 border border-primary/30 grid place-items-center">
            <Zap className="w-6 h-6 text-primary" />
          </div>
          <div>
            <div className="font-heading text-2xl">SmartHome</div>
            <div className="text-eyebrow">Konto erstellen</div>
          </div>
        </div>

        <div className="surface-glass rounded-3xl p-8">
          <h1 className="font-heading text-3xl font-light tracking-tight">Registrieren</h1>
          <p className="text-sm text-zinc-400 mt-1">Wir richten dir einen vollständig vorbereiteten Smart-Home Hub ein.</p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <div>
              <label className="text-eyebrow block mb-2">Name</label>
              <input
                data-testid="register-name-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                required
              />
            </div>
            <div>
              <label className="text-eyebrow block mb-2">E-Mail</label>
              <input
                data-testid="register-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                required
              />
            </div>
            <div>
              <label className="text-eyebrow block mb-2">Passwort</label>
              <input
                data-testid="register-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                minLength={6}
                required
              />
            </div>

            {error && (
              <div data-testid="register-error" className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <button
              data-testid="register-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-primary text-black font-semibold hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loading ? "Erstellen…" : "Konto erstellen"}
            </button>
          </form>

          <div className="mt-6 text-sm text-zinc-400 text-center">
            Schon ein Konto?{" "}
            <Link data-testid="login-link" to="/login" className="text-primary hover:underline">
              Anmelden
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
