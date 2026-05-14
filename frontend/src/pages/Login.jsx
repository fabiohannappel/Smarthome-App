import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatApiErrorDetail } from "@/lib/api";
import { Zap } from "lucide-react";
import { toast } from "sonner";

const AUTH_BG = "https://static.prod-images.emergentagent.com/jobs/ffb6264c-ad93-4218-813f-d83788e4003a/images/8aecef91a343c1d2a4797125836661af313e2091bf7748934fd0a67b2070bed0.png";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@smarthome.app");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Willkommen zurück");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const msg = formatApiErrorDetail(err?.response?.data?.detail) || err.message;
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative grain-overlay flex items-center justify-center px-5 py-10">
      <img src={AUTH_BG} alt="" className="absolute inset-0 w-full h-full object-cover opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-br from-obsidian via-obsidian/80 to-obsidian/95" />

      <div className="relative z-10 w-full max-w-md">
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-primary/15 border border-primary/30 grid place-items-center">
            <Zap className="w-6 h-6 text-primary" />
          </div>
          <div>
            <div className="font-heading text-2xl">SmartHome</div>
            <div className="text-eyebrow">Control Center</div>
          </div>
        </div>

        <div className="surface-glass rounded-3xl p-8">
          <h1 className="font-heading text-3xl font-light tracking-tight">Anmelden</h1>
          <p className="text-sm text-zinc-400 mt-1">Steuere dein Zuhause aus einer App.</p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <div>
              <label className="text-eyebrow block mb-2">E-Mail</label>
              <input
                data-testid="login-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all"
                required
              />
            </div>
            <div>
              <label className="text-eyebrow block mb-2">Passwort</label>
              <input
                data-testid="login-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#0e0e10] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all"
                required
                minLength={6}
              />
            </div>

            {error && (
              <div data-testid="login-error" className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <button
              data-testid="login-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-primary text-black font-semibold hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loading ? "Anmelden…" : "Anmelden"}
            </button>
          </form>

          <div className="mt-6 text-sm text-zinc-400 text-center">
            Noch keinen Account?{" "}
            <Link data-testid="register-link" to="/register" className="text-primary hover:underline">
              Registrieren
            </Link>
          </div>
        </div>

        <p className="text-xs text-zinc-600 text-center mt-6 font-mono">
          DEMO • admin@smarthome.app / admin123
        </p>
      </div>
    </div>
  );
}
