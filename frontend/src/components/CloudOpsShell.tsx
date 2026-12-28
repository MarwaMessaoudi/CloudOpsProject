"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AppWindow,
  Bell,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Server,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useLive } from "@/lib/hooks";
import { getSocket } from "@/lib/realtime";
import type { Alert, Role } from "@/lib/types";
import { Loading, Panel, useToast } from "./ui";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles?: Role[];
}

const NAVIGATION: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Servers", href: "/servers", icon: Server },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Applications", href: "/applications", icon: AppWindow },
  { label: "Teams", href: "/teams", icon: Users },
  { label: "Alerts", href: "/alerts", icon: Bell },
  { label: "Users", href: "/users", icon: UserCog, roles: ["ADMIN"] },
];

/** Connection state of the real-time channel. */
function useLiveStatus() {
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    const socket = getSocket();
    setConnected(socket.connected);
    const on = () => setConnected(true);
    const off = () => setConnected(false);
    socket.on("connect", on);
    socket.on("disconnect", off);
    return () => {
      socket.off("connect", on);
      socket.off("disconnect", off);
    };
  }, []);
  return connected;
}

export default function CloudOpsShell({
  children,
  title,
  roles,
}: {
  children: ReactNode;
  title?: string;
  /** Restrict the page to these roles (the API enforces it too) */
  roles?: Role[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { user, loading, logout, hasRole } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const live = useLiveStatus();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  // A new incident pops up wherever the user is
  useLive(
    ["alert:created"],
    (_event, alert: Alert) => toast(`${alert.severity}: ${alert.message} (${alert.server?.name ?? "server"})`, "warning"),
    0,
  );

  if (loading || !user) {
    return (
      <div className="cloud-loading">
        <div className="cloud-spinner" />
        Loading CloudOps...
      </div>
    );
  }

  const items = NAVIGATION.filter((item) => !item.roles || hasRole(...item.roles));
  const allowed = !roles || hasRole(...roles);
  const initial = (user.firstName?.[0] ?? user.email[0]).toUpperCase();

  return (
    <main className="cloud-dashboard">
      {menuOpen && <div className="cloud-overlay" onClick={() => setMenuOpen(false)} />}

      <aside className={`cloud-sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="cloud-brand">
          <div className="cloud-logo">C</div>
          <div>
            <strong>CloudOps</strong>
            <small>INFRASTRUCTURE</small>
          </div>
          <button className="cloud-close" onClick={() => setMenuOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="cloud-menu-label">MAIN MENU</div>

        <nav className="cloud-navigation">
          {items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`cloud-nav-link ${active ? "active" : ""}`}
              >
                <Icon size={19} />
                <span>{item.label}</span>
                {active && <span className="cloud-active-mark" />}
              </Link>
            );
          })}
        </nav>

        <div className="cloud-sidebar-bottom">
          <div className="cloud-sidebar-status">
            <div className="cloud-status-icon">
              <Activity size={19} />
            </div>
            <div>
              <strong>Live updates</strong>
              <small>{live ? "Connected" : "Reconnecting..."}</small>
            </div>
            <span className="cloud-green-dot" style={live ? undefined : { background: "#e05252" }} />
          </div>

          <div className="cloud-profile">
            <Link href="/profile" className="cloud-avatar" title="My profile">
              {initial}
            </Link>
            <div className="cloud-profile-info">
              <strong>
                {user.firstName} {user.lastName}
              </strong>
              <small>{user.role}</small>
            </div>
            <button className="cloud-logout-icon" onClick={logout} title="Logout">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      <section className="cloud-main">
        <header className="cloud-topbar">
          <div className="cloud-topbar-left">
            <button className="cloud-menu-button" onClick={() => setMenuOpen(true)}>
              <Menu size={22} />
            </button>
            <div>
              <span>Cloud Infrastructure Platform</span>
              <small>Management Console{title ? ` / ${title}` : ""}</small>
            </div>
          </div>

          <div className="cloud-topbar-right">
            <div className="cloud-online-badge" style={live ? undefined : { color: "#d34b4b" }}>
              <span style={live ? undefined : { background: "#e05252" }} />
              {live ? "Live" : "Offline"}
            </div>
            <Link href="/profile" className="cloud-topbar-avatar">
              {initial}
            </Link>
          </div>
        </header>

        <div className="cloud-content">
          {allowed ? (
            children
          ) : (
            <Panel title="Access denied" subtitle="Your role does not allow you to see this page.">
              <Loading label="Ask an administrator if you need access." />
            </Panel>
          )}
        </div>
      </section>
    </main>
  );
}