import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard, Home, Boxes, Sparkles, Activity, LogOut, Zap, Link2, MapPin,
} from "lucide-react";

const NAV = [
  { to: "/dashboard",    label: "Dashboard",     icon: LayoutDashboard, testId: "nav-dashboard" },
  { to: "/rooms",        label: "Räume",         icon: Home,            testId: "nav-rooms" },
  { to: "/devices",      label: "Geräte",        icon: Boxes,           testId: "nav-devices" },
  { to: "/scenes",       label: "Szenen",        icon: Sparkles,        testId: "nav-scenes" },
  { to: "/map",          label: "Karte",         icon: MapPin,          testId: "nav-map" },
  { to: "/integrations", label: "Integrationen", icon: Link2,           testId: "nav-integrations" },
  { to: "/activity",     label: "Aktivität",     icon: Activity,        testId: "nav-activity" },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-obsidian text-white flex">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex w-64 flex-col border-r border-white/5 bg-[#0c0c0e] px-5 py-7 sticky top-0 h-screen">
        <div className="flex items-center gap-2 mb-10">
          <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/30 grid place-items-center">
            <Zap className="w-5 h-5 text-primary" />
          </div>
          <div>
            <div className="font-heading text-lg leading-none">SmartHome</div>
            <div className="text-eyebrow mt-1">Control Center</div>
          </div>
        </div>

        <nav className="space-y-1 flex-1">
          {NAV.map(({ to, label, icon: Icon, testId }) => (
            <NavLink
              key={to}
              to={to}
              data-testid={testId}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-300 ${
                  isActive
                    ? "bg-[#1C1C21] text-white border border-primary/30 shadow-[0_0_18px_rgba(251,191,36,0.12)]"
                    : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span className="font-medium">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="pt-6 border-t border-white/5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-amber-700 grid place-items-center text-black font-bold">
              {(user?.name || user?.email || "?").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-sm truncate" data-testid="user-name">{user?.name}</div>
              <div className="text-xs text-zinc-500 truncate">{user?.email}</div>
            </div>
          </div>
          <button
            data-testid="logout-btn"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-xl border border-white/10 text-zinc-300 hover:bg-white/5 transition-all"
          >
            <LogOut className="w-4 h-4" /> Abmelden
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar (mobile) */}
        <header className="lg:hidden flex items-center justify-between px-5 py-4 border-b border-white/5 sticky top-0 bg-obsidian/80 backdrop-blur-xl z-30">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/30 grid place-items-center">
              <Zap className="w-4 h-4 text-primary" />
            </div>
            <div className="font-heading text-base">SmartHome</div>
          </div>
          <button
            data-testid="logout-btn-mobile"
            onClick={handleLogout}
            className="p-2 rounded-lg border border-white/10"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </header>

        <main className="flex-1 px-5 lg:px-12 py-8 lg:py-12 pb-28 lg:pb-12 animate-fade-up">
          <Outlet />
        </main>

        {/* Bottom Nav (mobile) */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 surface-glass border-t border-white/10 px-2 py-2 flex justify-between">
          {NAV.map(({ to, label, icon: Icon, testId }) => (
            <NavLink
              key={to}
              to={to}
              data-testid={`${testId}-mobile`}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center gap-0.5 py-2 rounded-xl text-[10px] uppercase tracking-wider ${
                  isActive ? "text-primary" : "text-zinc-500"
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
