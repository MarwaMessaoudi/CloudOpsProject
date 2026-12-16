
"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Cloud,
  LayoutDashboard,
  Users,
  Server,
  Activity,
  ShieldCheck,
  FileText,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
} from "lucide-react";

type Props = {
  children: ReactNode;
};

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Users", href: "/users", icon: Users },
  { label: "Infrastructure", href: "/infrastructure", icon: Server },
  { label: "Monitoring", href: "/monitoring", icon: Activity },
  { label: "Security", href: "/security", icon: ShieldCheck },
  { label: "Activity Logs", href: "/logs", icon: FileText },
];

export default function CloudOpsShell({ children }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const [authorized, setAuthorized] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(true);

  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      router.replace("/login");
      return;
    }

    const savedTheme = localStorage.getItem("cloudops-theme");
    if (savedTheme === "light") setDark(false);

    setAuthorized(true);
  }, [router]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("cloudops-theme", next ? "dark" : "light");
  }

  function logout() {
    sessionStorage.removeItem("accessToken");
    router.replace("/login");
  }

  if (!authorized) {
    return <div style={{ padding: 40 }}>Loading CloudOps...</div>;
  }

  return (
    <div className={`co-shell ${dark ? "dark" : "light"}`}>
      <aside className={`co-sidebar ${menuOpen ? "open" : ""}`}>
        <div className="co-brand">
          <Cloud size={27} />
          <span>CloudOps</span>
          <button className="co-mobile-close" onClick={() => setMenuOpen(false)}>
            <X />
          </button>
        </div>

        <p className="co-nav-label">MAIN MENU</p>

        <nav className="co-nav">
          {navigation.map((item) => {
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
          <div className="co-profile">
            <div className="co-avatar">S</div>
            <div>
              <strong>Safa</strong>
              <small>CloudOps User</small>
            </div>
          </div>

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

          <div>
            <strong>Cloud Infrastructure Platform</strong>
          </div>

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
