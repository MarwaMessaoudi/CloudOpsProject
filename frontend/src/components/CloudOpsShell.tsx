
"use client";

import type { ReactNode } from "react";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Cloud,
  LayoutDashboard,
  Users,
  Server,
  Activity,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  CircleUserRound,
} from "lucide-react";
import { ApiError, apiFetch, type User } from "@/lib/api";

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

type Props = {
  children: ReactNode;
};

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, adminOnly: false },
  { label: "Users", href: "/users", icon: Users, adminOnly: true },
  { label: "Infrastructure", href: "/infrastructure", icon: Server, adminOnly: false },
  { label: "Monitoring", href: "/monitoring", icon: Activity, adminOnly: false },
  { label: "Security", href: "/security", icon: ShieldCheck, adminOnly: false },
  { label: "Profile", href: "/profile", icon: CircleUserRound, adminOnly: false },
];

export default function CloudOpsShell({ children }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const [authorized, setAuthorized] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dark = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerThemeSnapshot);
  const [profile, setProfile] = useState<User | null>(null);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      router.replace("/login");
      return;
    }

    apiFetch<User>("/users/me")
      .then((user) => {
        setProfile(user);
        setAuthorized(true);
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          sessionStorage.removeItem("accessToken");
          router.replace("/login");
          return;
        }
        setAuthError(error instanceof Error ? error.message : "Unable to load your profile.");
      });
  }, [router]);

  function toggleTheme() {
    const next = !dark;
    localStorage.setItem("cloudops-theme", next ? "dark" : "light");
    window.dispatchEvent(new Event("cloudops-theme-change"));
  }

  function logout() {
    sessionStorage.removeItem("accessToken");
    router.replace("/login");
  }

  if (!authorized) {
    return (
      <main className="co-state">
        <h1>{authError ? "Unable to load CloudOps" : "Loading CloudOps..."}</h1>
        {authError ? (
          <>
            <p>{authError}</p>
            <button className="co-button" onClick={() => window.location.reload()}>
              Retry
            </button>
          </>
        ) : (
          <p>Checking your account...</p>
        )}
      </main>
    );
  }

  const visibleNavigation = navigation.filter((item) => !item.adminOnly || profile?.role === "ADMIN");

  return (
    <div className={`co-shell ${dark ? "dark" : "light"}`}>
      {menuOpen && <button className="co-overlay" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
      <aside className={`co-sidebar ${menuOpen ? "open" : ""}`}>
        <div className="co-brand">
          <Cloud size={27} />
          <div>
            <span>CloudOps</span>
            <small>Control plane</small>
          </div>
          <button className="co-mobile-close" onClick={() => setMenuOpen(false)}>
            <X />
          </button>
        </div>

        <p className="co-nav-label">MAIN MENU</p>

        <nav className="co-nav">
          {visibleNavigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`co-nav-link ${active ? "active" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="co-sidebar-bottom">
          <Link className="co-profile" href="/profile" onClick={() => setMenuOpen(false)}>
            <div className="co-avatar">
              {(profile?.firstName?.[0] || profile?.email?.[0] || "U").toUpperCase()}
            </div>
            <div>
              <strong>{profile?.firstName} {profile?.lastName}</strong>
              <small>{profile?.email}</small>
              {profile?.role && <span className={`co-role-chip role-${profile.role.toLowerCase()}`}>{profile.role}</span>}
            </div>
          </Link>

          <button className="co-logout" onClick={logout}>
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      <main className="co-main">
        <header className="co-topbar">
          <button
            className="co-mobile-menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu />
          </button>

          <div className="co-topbar-title">
            <strong>Cloud Infrastructure Platform</strong>
            <span><i /> Platform operational</span>
          </div>

          {profile?.role && (
            <span className={`co-topbar-role role-${profile.role.toLowerCase()}`}>
              {profile.role}
            </span>
          )}

          <button className="co-theme-button" onClick={toggleTheme}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
            {dark ? "Light mode" : "Dark mode"}
          </button>
        </header>

        {children}
      </main>
    </div>
  );
}
