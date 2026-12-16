
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Server,
  Activity,
  Shield,
  FileText,
  Cpu,
  Database,
  HardDrive,
  Bell,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  Zap,
  Cloud,
  ArrowUpRight,
} from "lucide-react";

import {
  stats,
  servers,
  activities,
  cpuHistory,
} from "@/data/mockData";

type Profile = {
  email?: string;
  role?: string;
};

export default function DashboardPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      const token = sessionStorage.getItem("accessToken");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const response = await fetch("http://localhost:4000/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          sessionStorage.removeItem("accessToken");
          router.replace("/login");
          return;
        }

        const data = await response.json();
        setProfile(data.user ?? data);
      } catch {
        setProfile(null);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [router]);

  function logout() {
    sessionStorage.removeItem("accessToken");
    router.replace("/login");
  }

  const navigation = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Users", href: "/users", icon: Users },
    { label: "Infrastructure", href: "/infrastructure", icon: Server },
    { label: "Monitoring", href: "/monitoring", icon: Activity },
    { label: "Security", href: "/security", icon: Shield },
    { label: "Activity Logs", href: "/logs", icon: FileText },
  ];

  const health = [
    { name: "Web Services", status: "Operational", online: true },
    { name: "Database", status: "Operational", online: true },
    { name: "Monitoring Server", status: "Offline", online: false },
  ];

  const cards = [
    {
      title: "Total Users",
      value: stats.totalUsers,
      detail: `${stats.activeUsers} active users`,
      icon: Users,
      color: "blue",
    },
    {
      title: "Total Servers",
      value: stats.totalServers,
      detail: `${stats.onlineServers} servers online`,
      icon: Server,
      color: "purple",
    },
    {
      title: "CPU Usage",
      value: `${stats.cpuUsage}%`,
      detail: "Current utilization",
      icon: Cpu,
      color: "cyan",
    },
    {
      title: "Active Alerts",
      value: stats.alerts,
      detail: "Require attention",
      icon: Bell,
      color: "orange",
    },
  ];

  if (loading) {
    return (
      <div className="cloud-loading">
        <div className="cloud-spinner" />
        <p>Loading CloudOps dashboard...</p>
      </div>
    );
  }

  return (
    <main className="cloud-dashboard">

      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <div
          className="cloud-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`cloud-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="cloud-brand">
          <div className="cloud-logo">C</div>
          <div>
            <strong>CloudOps</strong>
            <small>INFRASTRUCTURE</small>
          </div>
          <button
            className="cloud-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="cloud-menu-label">MAIN MENU</div>

        <nav className="cloud-navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/dashboard";

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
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
              <Cloud size={19} />
            </div>
            <div>
              <strong>Cloud Environment</strong>
              <small>Demo environment</small>
            </div>
            <span className="cloud-green-dot" />
          </div>

          <div className="cloud-profile">
            <div className="cloud-avatar">
              {(profile?.email?.[0] || "U").toUpperCase()}
            </div>
            <div className="cloud-profile-info">
              <strong>{profile?.email || "CloudOps User"}</strong>
              <small>{profile?.role || "User"}</small>
            </div>
            <button
              className="cloud-logout-icon"
              onClick={logout}
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <section className="cloud-main">

        {/* TOPBAR */}
        <header className="cloud-topbar">
          <div className="cloud-topbar-left">
            <button
              className="cloud-menu-button"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>
            <div>
              <span>Cloud Infrastructure Platform</span>
              <small>Management Console / Dashboard</small>
            </div>
          </div>

          <div className="cloud-topbar-right">
            <div className="cloud-online-badge">
              <span />
              System Online
            </div>
            <div className="cloud-topbar-avatar">
              {(profile?.email?.[0] || "U").toUpperCase()}
            </div>
          </div>
        </header>

        <div className="cloud-content">

          {/* PAGE TITLE */}
          <div className="cloud-page-heading">
            <div>
              <div className="cloud-eyebrow">OVERVIEW</div>
              <h1>Dashboard</h1>
              <p>
                Welcome back! Here is what's happening with your infrastructure.
              </p>
            </div>

            <div className="cloud-date-badge">
              <Activity size={17} />
              Infrastructure Overview
            </div>
          </div>

          {/* WELCOME BANNER */}
          <section className="cloud-welcome">
            <div className="cloud-welcome-text">
              <span>CLOUDOPS CONTROL CENTER</span>
              <h2>Manage your cloud infrastructure</h2>
              <p>
                Monitor your servers, manage your resources and keep
                your platform running smoothly.
              </p>
              <div className="cloud-welcome-check">
                <CheckCircle2 size={17} />
                Your dashboard is ready
              </div>
            </div>

            <div className="cloud-welcome-visual">
              <div className="cloud-circle circle-one" />
              <div className="cloud-circle circle-two" />
              <Cloud size={90} strokeWidth={1.3} />
            </div>
          </section>

          {/* STATISTICS */}
          <section className="cloud-stat-grid">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <article className="cloud-stat-card" key={card.title}>
                  <div className="cloud-stat-top">
                    <div className={`cloud-stat-icon ${card.color}`}>
                      <Icon size={21} />
                    </div>
                    <ArrowUpRight size={18} className="cloud-stat-arrow" />
                  </div>

                  <p>{card.title}</p>
                  <h3>{card.value}</h3>
                  <small>{card.detail}</small>
                </article>
              );
            })}
          </section>

          {/* RESOURCE AND HEALTH */}
          <section className="cloud-two-columns">

            <article className="cloud-panel">
              <div className="cloud-panel-heading">
                <div>
                  <h2>Resource Utilization</h2>
                  <p>Infrastructure resource consumption</p>
                </div>
                <Activity size={21} />
              </div>

              <div className="cloud-resource">
                <div className="cloud-resource-label">
                  <span><Cpu size={17} /> CPU Usage</span>
                  <strong>{stats.cpuUsage}%</strong>
                </div>
                <div className="cloud-progress">
                  <div
                    className="progress-blue"
                    style={{ width: `${stats.cpuUsage}%` }}
                  />
                </div>
                <small>Processor utilization</small>
              </div>

              <div className="cloud-resource">
                <div className="cloud-resource-label">
                  <span><Database size={17} /> Memory Usage</span>
                  <strong>{stats.ramUsage}%</strong>
                </div>
                <div className="cloud-progress">
                  <div
                    className="progress-purple"
                    style={{ width: `${stats.ramUsage}%` }}
                  />
                </div>
                <small>RAM consumption</small>
              </div>

              <div className="cloud-resource">
                <div className="cloud-resource-label">
                  <span><HardDrive size={17} /> Storage Usage</span>
                  <strong>{stats.storageUsage}%</strong>
                </div>
                <div className="cloud-progress">
                  <div
                    className="progress-cyan"
                    style={{ width: `${stats.storageUsage}%` }}
                  />
                </div>
                <small>Disk space utilization</small>
              </div>
            </article>

            <article className="cloud-panel">
              <div className="cloud-panel-heading">
                <div>
                  <h2>System Health</h2>
                  <p>Service availability</p>
                </div>
                <Shield size={21} />
              </div>

              <div className="cloud-health-summary">
                <div className="cloud-health-number">
                  {health.filter((item) => item.online).length}
                  <span>/{health.length}</span>
                </div>
                <div>
                  <strong>Services operational</strong>
                  <small>Demo information</small>
                </div>
              </div>

              <div className="cloud-health-list">
                {health.map((item) => (
                  <div className="cloud-health-item" key={item.name}>
                    {item.online ? (
                      <CheckCircle2 size={18} className="health-green" />
                    ) : (
                      <XCircle size={18} className="health-red" />
                    )}
                    <span>{item.name}</span>
                    <strong className={item.online ? "health-green" : "health-red"}>
                      {item.status}
                    </strong>
                  </div>
                ))}
              </div>
            </article>
          </section>

          {/* CPU CHART */}
          <section className="cloud-panel">
            <div className="cloud-panel-heading">
              <div>
                <h2>CPU Performance</h2>
                <p>Historical processor utilization</p>
              </div>
              <span className="cloud-demo-label">DEMO DATA</span>
            </div>

            <div className="cloud-chart">
              {cpuHistory.map((point, index) => (
                <div className="cloud-chart-column" key={`${point.time}-${index}`}>
                  <strong>{point.value}%</strong>
                  <div className="cloud-chart-track">
                    <div
                      className="cloud-chart-bar"
                      style={{ height: `${point.value}%` }}
                    />
                  </div>
                  <small>{point.time}</small>
                </div>
              ))}
            </div>
          </section>

          {/* SERVERS TABLE */}
          <section className="cloud-panel">
            <div className="cloud-panel-heading">
              <div>
                <h2>Infrastructure Servers</h2>
                <p>Overview of registered servers</p>
              </div>
              <Server size={21} />
            </div>

            <div className="cloud-table-container">
              <table className="cloud-table">
                <thead>
                  <tr>
                    <th>SERVER</th>
                    <th>IP ADDRESS</th>
                    <th>TYPE</th>
                    <th>CPU</th>
                    <th>RAM</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {servers.map((server) => (
                    <tr key={server.id}>
                      <td>
                        <div className="cloud-server-name">
                          <div className="cloud-server-icon">
                            <Server size={17} />
                          </div>
                          <div>
                            <strong>{server.name}</strong>
                            <small>{server.id}</small>
                          </div>
                        </div>
                      </td>
                      <td>{server.ip}</td>
                      <td>{server.type}</td>
                      <td>{server.cpu}%</td>
                      <td>{server.ram}%</td>
                      <td>
                        <span className={`cloud-server-status ${
                          server.status === "Online" ? "online" : "offline"
                        }`}>
                          <span />
                          {server.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ACTIVITY */}
          <section className="cloud-panel">
            <div className="cloud-panel-heading">
              <div>
                <h2>Recent Activity</h2>
                <p>Latest platform events</p>
              </div>
              <Clock size={21} />
            </div>

            <div className="cloud-activity-list">
              {activities.map((item) => (
                <div className="cloud-activity-item" key={item.id}>
                  <div className="cloud-activity-icon">
                    <Zap size={18} />
                  </div>
                  <div className="cloud-activity-info">
                    <strong>{item.action}</strong>
                    <small>{item.user} · {item.target}</small>
                  </div>
                  <span>{item.time}</span>
                </div>
              ))}
            </div>
          </section>

          <footer className="cloud-footer">
            <span>© 2026 CloudOps Platform</span>
            <span>Infrastructure Management Console</span>
          </footer>

        </div>
      </section>

      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          font-family: Arial, Helvetica, sans-serif;
          background: #f4f7fb;
          color: #17233d;
        }

        .cloud-dashboard {
          min-height: 100vh;
          display: flex;
          background: #f4f7fb;
        }

        .cloud-loading {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 15px;
          color: #64748b;
          background: #f4f7fb;
        }

        .cloud-spinner {
          width: 38px;
          height: 38px;
          border: 4px solid #dbeafe;
          border-top-color: #2563eb;
          border-radius: 50%;
          animation: cloud-spin 0.8s linear infinite;
        }

        @keyframes cloud-spin {
          to { transform: rotate(360deg); }
        }

        .cloud-sidebar {
          width: 255px;
          flex-shrink: 0;
          min-height: 100vh;
          background: #101c35;
          color: white;
          display: flex;
          flex-direction: column;
          padding: 25px 17px;
          position: sticky;
          top: 0;
          height: 100vh;
          z-index: 20;
        }

        .cloud-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0 8px 30px;
          border-bottom: 1px solid #ffffff15;
        }

        .cloud-logo {
          width: 43px;
          height: 43px;
          border-radius: 12px;
          background: linear-gradient(135deg, #3189f5, #1752c1);
          display: grid;
          place-items: center;
          font-size: 24px;
          font-weight: bold;
          box-shadow: 0 5px 18px #1674e944;
        }

        .cloud-brand strong,
        .cloud-brand small {
          display: block;
        }

        .cloud-brand strong {
          font-size: 20px;
        }

        .cloud-brand small {
          color: #8fa9d0;
          font-size: 9px;
          letter-spacing: 2px;
          margin-top: 4px;
        }

        .cloud-close {
          display: none;
          margin-left: auto;
          background: transparent;
          border: 0;
          color: white;
        }

        .cloud-menu-label {
          color: #7186a9;
          font-size: 10px;
          letter-spacing: 2px;
          font-weight: bold;
          padding: 30px 12px 13px;
        }

        .cloud-navigation {
          display: grid;
          gap: 7px;
        }

        .cloud-nav-link {
          min-height: 47px;
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 0 13px;
          border-radius: 9px;
          color: #aebdd5;
          text-decoration: none;
          font-size: 13px;
          transition: 0.2s;
        }

        .cloud-nav-link:hover {
          background: #ffffff0d;
          color: white;
        }

        .cloud-nav-link.active {
          background: linear-gradient(100deg, #2369d2, #277fe8);
          color: white;
          box-shadow: 0 5px 16px #1260c344;
        }

        .cloud-active-mark {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: white;
          margin-left: auto;
        }

        .cloud-sidebar-bottom {
          margin-top: auto;
        }

        .cloud-sidebar-status {
          background: #ffffff0a;
          border: 1px solid #ffffff12;
          border-radius: 12px;
          padding: 13px 10px;
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 18px;
        }

        .cloud-status-icon {
          width: 35px;
          height: 35px;
          border-radius: 9px;
          display: grid;
          place-items: center;
          background: #2563eb30;
          color: #69a9ff;
        }

        .cloud-sidebar-status strong,
        .cloud-sidebar-status small {
          display: block;
        }

        .cloud-sidebar-status strong {
          font-size: 10px;
        }

        .cloud-sidebar-status small {
          font-size: 9px;
          color: #8fa1bd;
          margin-top: 4px;
        }

        .cloud-green-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #22c55e;
          margin-left: auto;
        }

        .cloud-profile {
          border-top: 1px solid #ffffff15;
          padding: 18px 3px 0;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .cloud-avatar,
        .cloud-topbar-avatar {
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: #286bd0;
          color: white;
          font-weight: bold;
        }

        .cloud-profile-info {
          min-width: 0;
          flex: 1;
        }

        .cloud-profile-info strong,
        .cloud-profile-info small {
          display: block;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .cloud-profile-info strong {
          font-size: 11px;
        }

        .cloud-profile-info small {
          font-size: 10px;
          color: #91a5c5;
          margin-top: 5px;
        }

        .cloud-logout-icon {
          background: transparent;
          border: 0;
          color: #91a5c5;
          cursor: pointer;
          padding: 7px;
        }

        .cloud-logout-icon:hover {
          color: white;
        }

        .cloud-main {
          flex: 1;
          min-width: 0;
        }

        .cloud-topbar {
          height: 78px;
          background: white;
          border-bottom: 1px solid #e8edf4;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 35px;
        }

        .cloud-topbar-left {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .cloud-topbar-left span,
        .cloud-topbar-left small {
          display: block;
        }

        .cloud-topbar-left span {
          font-size: 13px;
          font-weight: bold;
        }

        .cloud-topbar-left small {
          font-size: 11px;
          color: #94a0b3;
          margin-top: 5px;
        }

        .cloud-topbar-right {
          display: flex;
          align-items: center;
          gap: 20px;
        }

        .cloud-online-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #ecfdf3;
          color: #16834a;
          border-radius: 20px;
          padding: 9px 13px;
          font-size: 11px;
          font-weight: bold;
        }

        .cloud-online-badge span {
          width: 7px;
          height: 7px;
          background: #22c55e;
          border-radius: 50%;
        }

        .cloud-topbar-avatar {
          width: 36px;
          height: 36px;
        }

        .cloud-menu-button {
          display: none;
          background: transparent;
          border: 0;
          color: #334155;
        }

        .cloud-content {
          max-width: 1600px;
          margin: auto;
          padding: 32px 35px;
        }

        .cloud-page-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 25px;
        }

        .cloud-eyebrow {
          color: #2878df;
          font-size: 10px;
          letter-spacing: 2px;
          font-weight: bold;
          margin-bottom: 9px;
        }

        .cloud-page-heading h1 {
          font-size: 28px;
          margin: 0;
          color: #14213b;
        }

        .cloud-page-heading p {
          color: #8491a5;
          font-size: 13px;
          margin: 9px 0 0;
        }

        .cloud-date-badge {
          display: flex;
          align-items: center;
          gap: 9px;
          border: 1px solid #e2e9f2;
          border-radius: 9px;
          padding: 11px 14px;
          background: white;
          color: #53647d;
          font-size: 11px;
        }

        .cloud-welcome {
          min-height: 220px;
          border-radius: 16px;
          padding: 30px 35px;
          color: white;
          background: linear-gradient(110deg, #123875, #176bd0 65%, #278be8);
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: relative;
          overflow: hidden;
          margin-bottom: 24px;
        }

        .cloud-welcome-text {
          max-width: 650px;
          position: relative;
          z-index: 2;
        }

        .cloud-welcome-text > span {
          font-size: 10px;
          letter-spacing: 2px;
          color: #b5d8ff;
        }

        .cloud-welcome h2 {
          font-size: 27px;
          margin: 15px 0 10px;
        }

        .cloud-welcome p {
          max-width: 550px;
          font-size: 13px;
          line-height: 1.7;
          color: #d5e7ff;
        }

        .cloud-welcome-check {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #ffffff20;
          padding: 9px 12px;
          border-radius: 8px;
          margin-top: 8px;
          font-size: 11px;
        }

        .cloud-welcome-visual {
          position: relative;
          width: 190px;
          height: 160px;
          display: grid;
          place-items: center;
          color: #c4e4ff;
          margin-right: 35px;
        }

        .cloud-circle {
          position: absolute;
          border: 1px solid #ffffff35;
          border-radius: 50%;
        }

        .circle-one {
          width: 145px;
          height: 145px;
        }

        .circle-two {
          width: 190px;
          height: 190px;
        }

        .cloud-welcome-visual > svg {
          z-index: 1;
          filter: drop-shadow(0 8px 15px #061d4c66);
        }

        .cloud-stat-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 24px;
        }

        .cloud-stat-card {
          background: white;
          border: 1px solid #e8edf4;
          border-radius: 13px;
          padding: 20px;
          box-shadow: 0 4px 15px #1b376008;
        }

        .cloud-stat-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .cloud-stat-icon {
          width: 43px;
          height: 43px;
          display: grid;
          place-items: center;
          border-radius: 11px;
        }

        .cloud-stat-icon.blue {
          background: #eaf2ff;
          color: #2878df;
        }

        .cloud-stat-icon.purple {
          background: #f1eaff;
          color: #8056d9;
        }

        .cloud-stat-icon.cyan {
          background: #e3f9ff;
          color: #139bb8;
        }

        .cloud-stat-icon.orange {
          background: #fff2e6;
          color: #ed8b30;
        }

        .cloud-stat-arrow {
          color: #9ba9bc;
        }

        .cloud-stat-card > p {
          color: #7d8ba0;
          font-size: 12px;
          margin: 18px 0 7px;
        }

        .cloud-stat-card h3 {
          font-size: 28px;
          margin: 0;
          color: #182641;
        }

        .cloud-stat-card > small {
          display: block;
          color: #98a4b6;
          font-size: 10px;
          margin-top: 8px;
        }

        .cloud-two-columns {
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 20px;
          margin-bottom: 20px;
        }

        .cloud-panel {
          background: white;
          border: 1px solid #e8edf4;
          border-radius: 13px;
          padding: 23px;
          margin-bottom: 20px;
          box-shadow: 0 4px 15px #1b376008;
          min-width: 0;
        }

        .cloud-panel-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 25px;
          color: #397fd1;
        }

        .cloud-panel-heading h2 {
          font-size: 15px;
          color: #1b2942;
          margin: 0;
        }

        .cloud-panel-heading p {
          color: #98a4b5;
          font-size: 11px;
          margin: 6px 0 0;
        }

        .cloud-resource {
          margin-bottom: 23px;
        }

        .cloud-resource:last-child {
          margin-bottom: 0;
        }

        .cloud-resource-label {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 11px;
        }

        .cloud-resource-label span {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #58677f;
          font-size: 12px;
        }

        .cloud-resource-label strong {
          font-size: 13px;
          color: #263752;
        }

        .cloud-progress {
          height: 8px;
          background: #edf1f7;
          border-radius: 20px;
          overflow: hidden;
        }

        .cloud-progress > div {
          height: 100%;
          border-radius: 20px;
        }

        .progress-blue {
          background: linear-gradient(90deg, #2563eb, #60a5fa);
        }

        .progress-purple {
          background: linear-gradient(90deg, #8056d9, #b28cf5);
        }

        .progress-cyan {
          background: linear-gradient(90deg, #0e9bbd, #5bd5e7);
        }

        .cloud-resource > small {
          display: block;
          margin-top: 7px;
          color: #a0aabd;
          font-size: 10px;
        }

        .cloud-health-summary {
          display: flex;
          align-items: center;
          gap: 15px;
          background: #f5f9ff;
          border-radius: 11px;
          padding: 15px;
          margin-bottom: 17px;
        }

        .cloud-health-number {
          font-size: 30px;
          font-weight: bold;
          color: #18834c;
        }

        .cloud-health-number span {
          color: #9aa7ba;
          font-size: 17px;
        }

        .cloud-health-summary strong,
        .cloud-health-summary small {
          display: block;
        }

        .cloud-health-summary strong {
          font-size: 12px;
        }

        .cloud-health-summary small {
          color: #9aa7ba;
          font-size: 10px;
          margin-top: 5px;
        }

        .cloud-health-list {
          display: grid;
          gap: 17px;
        }

        .cloud-health-item {
          display: flex;
          align-items: center;
          gap: 9px;
          font-size: 11px;
        }

        .cloud-health-item > span {
          flex: 1;
          color: #53647c;
        }

        .cloud-health-item strong {
          font-size: 10px;
        }

        .health-green {
          color: #16a05a;
        }

        .health-red {
          color: #e05252;
        }

        .cloud-demo-label {
          background: #fff6e9;
          color: #d58a2b;
          padding: 7px 10px;
          border-radius: 6px;
          font-size: 9px;
          font-weight: bold;
        }

        .cloud-chart {
          height: 220px;
          display: flex;
          align-items: flex-end;
          justify-content: space-around;
          gap: 12px;
          border-bottom: 1px solid #e8edf4;
          padding: 15px 5px 0;
        }

        .cloud-chart-column {
          flex: 1;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
          gap: 7px;
          min-width: 0;
        }

        .cloud-chart-column > strong {
          font-size: 10px;
          color: #61728b;
        }

        .cloud-chart-track {
          height: 145px;
          width: min(35px, 75%);
          background: #edf3fc;
          border-radius: 7px 7px 0 0;
          display: flex;
          align-items: flex-end;
          overflow: hidden;
        }

        .cloud-chart-bar {
          width: 100%;
          min-height: 3px;
          background: linear-gradient(180deg, #64b5ff, #236bd5);
          border-radius: 6px 6px 0 0;
        }

        .cloud-chart-column small {
          font-size: 9px;
          color: #8998ac;
          padding-bottom: 8px;
          white-space: nowrap;
        }

        .cloud-table-container {
          overflow-x: auto;
        }

        .cloud-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .cloud-table th {
          color: #8b99ad;
          font-size: 9px;
          letter-spacing: 1px;
          font-weight: bold;
          padding: 12px;
          background: #f8fafd;
        }

        .cloud-table td {
          border-bottom: 1px solid #edf1f6;
          padding: 14px 12px;
          color: #586981;
          font-size: 11px;
        }

        .cloud-server-name {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .cloud-server-icon {
          width: 34px;
          height: 34px;
          border-radius: 8px;
          background: #edf4ff;
          color: #2878df;
          display: grid;
          place-items: center;
        }

        .cloud-server-name strong,
        .cloud-server-name small {
          display: block;
        }

        .cloud-server-name strong {
          color: #253550;
          font-size: 11px;
        }

        .cloud-server-name small {
          color: #9aa7b9;
          font-size: 9px;
          margin-top: 4px;
        }

        .cloud-server-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: bold;
        }

        .cloud-server-status > span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
        }

        .cloud-server-status.online {
          background: #eafaf1;
          color: #18834c;
        }

        .cloud-server-status.online > span {
          background: #16a05a;
        }

        .cloud-server-status.offline {
          background: #fff0f0;
          color: #d34b4b;
        }

        .cloud-server-status.offline > span {
          background: #e05252;
        }

        .cloud-activity-list {
          display: grid;
        }

        .cloud-activity-item {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 13px 0;
          border-bottom: 1px solid #edf1f6;
        }

        .cloud-activity-item:last-child {
          border-bottom: 0;
        }

        .cloud-activity-icon {
          width: 37px;
          height: 37px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          background: #edf4ff;
          color: #2878df;
          border-radius: 10px;
        }

        .cloud-activity-info {
          flex: 1;
          min-width: 0;
        }

        .cloud-activity-info strong,
        .cloud-activity-info small {
          display: block;
        }

        .cloud-activity-info strong {
          color: #2b3a53;
          font-size: 11px;
        }

        .cloud-activity-info small {
          color: #98a5b7;
          font-size: 10px;
          margin-top: 5px;
        }

        .cloud-activity-item > span {
          color: #94a1b4;
          font-size: 10px;
        }

        .cloud-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 8px 0 20px;
          color: #99a5b6;
          font-size: 10px;
        }

        .cloud-overlay {
          display: none;
        }

        @media (max-width: 1100px) {
          .cloud-stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .cloud-content {
            padding: 25px 22px;
          }

          .cloud-topbar {
            padding: 0 22px;
          }
        }

        @media (max-width: 850px) {
          .cloud-sidebar {
            position: fixed;
            left: -270px;
            top: 0;
            transition: left 0.25s;
          }

          .cloud-sidebar.sidebar-open {
            left: 0;
          }

          .cloud-close,
          .cloud-menu-button {
            display: block;
          }

          .cloud-overlay {
            display: block;
            position: fixed;
            inset: 0;
            z-index: 15;
            background: #07152f80;
          }

          .cloud-two-columns {
            grid-template-columns: 1fr;
            gap: 0;
          }

          .cloud-welcome-visual {
            margin-right: 0;
          }
        }

        @media (max-width: 600px) {
          .cloud-content {
            padding: 23px 14px;
          }

          .cloud-topbar {
            height: 68px;
            padding: 0 14px;
          }

          .cloud-topbar-left span {
            font-size: 11px;
          }

          .cloud-topbar-left small {
            font-size: 9px;
          }

          .cloud-online-badge {
            font-size: 0;
            padding: 10px;
          }

          .cloud-online-badge span {
            width: 8px;
            height: 8px;
          }

          .cloud-topbar-right {
            gap: 10px;
          }

          .cloud-page-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .cloud-page-heading h1 {
            font-size: 24px;
          }

          .cloud-date-badge {
            font-size: 10px;
          }

          .cloud-welcome {
            padding: 25px 20px;
            min-height: 200px;
          }

          .cloud-welcome h2 {
            font-size: 21px;
          }

          .cloud-welcome-visual {
            display: none;
          }

          .cloud-stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 11px;
          }

          .cloud-stat-card {
            padding: 14px;
          }

          .cloud-stat-card h3 {
            font-size: 23px;
          }

          .cloud-stat-card > p {
            font-size: 11px;
          }

          .cloud-panel {
            padding: 17px 13px;
          }

          .cloud-panel-heading h2 {
            font-size: 13px;
          }

          .cloud-chart {
            gap: 5px;
          }

          .cloud-chart-column small {
            font-size: 8px;
          }

          .cloud-activity-item > span {
            font-size: 9px;
          }

          .cloud-footer {
            flex-direction: column;
          }
        }
      `}</style>
    </main>
  );
}
