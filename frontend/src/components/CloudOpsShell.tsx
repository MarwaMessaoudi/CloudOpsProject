"use client";

import type { ReactNode } from "react";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  CircleUserRound,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Server,
  ShieldCheck,
  Sun,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useLive } from "@/lib/hooks";
import { getSocket } from "@/lib/realtime";
import type { Alert, Role } from "@/lib/types";
import { Panel, useToast } from "./ui";

function subscribeToTheme(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("cloudops-theme-change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("cloudops-theme-change", onChange);
  };
}

function getThemeSnapshot() {
  return localStorage.getItem("cloudops-theme") !== "light";
}

function getServerThemeSnapshot() {
  return true;
}

function subscribeToLive(onChange: () => void) {
  const socket = getSocket();
  socket.on("connect", onChange);
  socket.on("disconnect", onChange);
  return () => {
    socket.off("connect", onChange);
    socket.off("disconnect", onChange);
  };
}

function getLiveSnapshot() {
  return getSocket().connected;
}

function getServerLiveSnapshot() {
  return false;
}

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Servers", href: "/servers", icon: Server },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Monitoring", href: "/monitoring", icon: Activity },
  { label: "Infrastructure", href: "/infrastructure", icon: Server },
  { label: "Alerts", href: "/alerts", icon: Bell },
  { label: "Security", href: "/security", icon: ShieldCheck },
  { label: "Users", href: "/users", icon: Users, roles: ["ADMIN"] as Role[] },
];

export default function CloudOpsShell({
  children,
  title,
  roles,
}: {
  children: ReactNode;
  title?: string;
  roles?: Role[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { user, loading, logout, hasRole } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const dark = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerThemeSnapshot);
  const live = useSyncExternalStore(subscribeToLive, getLiveSnapshot, getServerLiveSnapshot);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useLive(
    ["alert:created"],
    (_event, alert: Alert) =>
      toast(`${alert.severity}: ${alert.message} (${alert.server?.name ?? "server"})`, "warning"),
    0,
  );

  function toggleTheme() {
    localStorage.setItem("cloudops-theme", dark ? "light" : "dark");
    window.dispatchEvent(new Event("cloudops-theme-change"));
  }

  if (loading || !user) {
    return (
      <main className="co-state">
        <h1>Loading CloudOps...</h1>
        <p>Checking your account...</p>
      </main>
    );
  }

  const visibleNavigation = navigation.filter(
    (item) => !item.roles || hasRole(...item.roles),
  );
  const allowed = !roles || hasRole(...roles);
  const initial = (user.firstName?.[0] || user.email[0]).toUpperCase();

  return (
    <div className={`co-shell ${dark ? "dark" : "light"}`}>
      {menuOpen && (
        <button className="co-overlay" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />
      )}
      <aside className={`co-sidebar ${menuOpen ? "open" : ""}`}>
        <div className="co-brand">
          <div className="co-brand-mark">C</div>
          <div>
            <span>CloudOps</span>
            <small>Control plane</small>
          </div>
          <button className="co-mobile-close" aria-label="Close navigation" onClick={() => setMenuOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="co-nav-label">PLATFORM</div>
        <nav className="co-nav" aria-label="Main navigation">
          {visibleNavigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`co-nav-link ${active ? "active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="co-sidebar-bottom">
          <div className="co-live-status">
            <span className={live ? "co-live-dot" : "co-live-dot offline"} />
            <div>
              <strong>Live updates</strong>
              <small>{live ? "Connected" : "Reconnecting..."}</small>
            </div>
          </div>
          <Link className="co-profile" href="/profile" onClick={() => setMenuOpen(false)}>
            <div className="co-avatar">{initial}</div>
            <div>
              <strong>{user.firstName} {user.lastName}</strong>
              <small>{user.email}</small>
              <span className={`co-role-chip role-${user.role.toLowerCase()}`}>{user.role}</span>
            </div>
          </Link>
          <button className="co-logout" onClick={() => void logout()}>
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="co-main">
        <header className="co-topbar">
          <button className="co-mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}>
            <Menu size={20} />
          </button>
          <div className="co-topbar-title">
            <strong>Cloud Infrastructure Platform{title ? ` / ${title}` : ""}</strong>
            <span><i /> {live ? "Platform operational" : "Realtime connection offline"}</span>
          </div>
          <span className={`co-topbar-role role-${user.role.toLowerCase()}`}>{user.role}</span>
          <Link className="co-profile-shortcut" href="/profile" aria-label="My profile">
            <CircleUserRound size={18} />
          </Link>
          <button className="co-theme-button" onClick={toggleTheme} aria-label={`Switch to ${dark ? "light" : "dark"} mode`}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
            {dark ? "Light mode" : "Dark mode"}
          </button>
        </header>

        <div className="cloud-content">
          {allowed ? children : (
            <Panel title="Access denied" subtitle="Your role does not allow access to this page.">
              <p>Ask an administrator if you need access.</p>
            </Panel>
          )}
        </div>
      </main>
    </div>
  );
}
