"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  Cpu,
  FolderKanban,
  HardDrive,
  Layers3,
  RefreshCw,
  Search,
  Server as ServerIcon,
  ShieldCheck,
} from "lucide-react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { apiFetch, errorMessage, type PageResult, type Project, type Server, type User } from "@/lib/api";

export default function DashboardPage() {
  const [servers, setServers] = useState<Server[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [profile, setProfile] = useState<User | null>(null);
  const [serverSearch, setServerSearch] = useState("");
  const [serverStatusFilter, setServerStatusFilter] = useState("");
  const [providerFilter, setProviderFilter] = useState("");

  useEffect(() => {
    let active = true;
    const load = () => {
      Promise.all([
        apiFetch<PageResult<Server>>("/servers?page=1&limit=100"),
        apiFetch<PageResult<Project>>("/projects?page=1&limit=100"),
        apiFetch<User>("/users/me"),
      ])
        .then(([serverResult, projectResult, currentUser]) => {
          if (!active) return;
          setError("");
          setServers(serverResult.data);
          setProjects(projectResult.data);
          setProfile(currentUser);
          setUpdatedAt(new Date());
        })
        .catch((loadError: unknown) => {
          if (active) setError(errorMessage(loadError));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    load();
    const timer = window.setInterval(load, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [refreshKey]);

  const onlineCount = servers.filter((server) => server.status === "ONLINE").length;
  const offlineCount = servers.filter((server) => server.status === "OFFLINE").length;
  const maintenanceCount = servers.filter((server) => server.status === "MAINTENANCE").length;
  const availability = servers.length === 0 ? 0 : Math.round((onlineCount / servers.length) * 100);
  const totalCpu = servers.reduce((total, server) => total + server.cpu, 0);
  const totalRam = servers.reduce((total, server) => total + server.ramGb, 0);
  const totalStorage = servers.reduce((total, server) => total + server.storageGb, 0);
  const providerCount = new Set(servers.map((server) => server.provider)).size;
  const providers = Array.from(new Set(servers.map((server) => server.provider))).sort();
  const visibleServers = servers.filter((server) => {
    const matchesSearch = `${server.name} ${server.provider} ${server.region}`
      .toLowerCase()
      .includes(serverSearch.trim().toLowerCase());
    const matchesStatus = !serverStatusFilter || server.status === serverStatusFilter;
    const matchesProvider = !providerFilter || server.provider === providerFilter;
    return matchesSearch && matchesStatus && matchesProvider;
  });
  const capacityByStatus = servers.reduce(
    (totals, server) => {
      const state = server.status === "ONLINE"
        ? "online"
        : server.status === "OFFLINE"
          ? "offline"
          : "maintenance";
      totals.cpu[state] += server.cpu;
      totals.ram[state] += server.ramGb;
      totals.storage[state] += server.storageGb;
      return totals;
    },
    {
      cpu: { online: 0, offline: 0, maintenance: 0 },
      ram: { online: 0, offline: 0, maintenance: 0 },
      storage: { online: 0, offline: 0, maintenance: 0 },
    },
  );
  const onlineShare = servers.length ? (onlineCount / servers.length) * 100 : 0;
  const offlineEnd = servers.length ? ((onlineCount + offlineCount) / servers.length) * 100 : 0;
  const fleetGradient = servers.length
    ? `conic-gradient(#31a77d 0% ${onlineShare}%, #d95e64 ${onlineShare}% ${offlineEnd}%, #dfa746 ${offlineEnd}% 100%)`
    : undefined;
  const capacityItems = [
    { key: "cpu", label: "CPU", unit: "vCPU", total: totalCpu, icon: Cpu },
    { key: "ram", label: "Memory", unit: "GB", total: totalRam, icon: Layers3 },
    { key: "storage", label: "Storage", unit: "GB", total: totalStorage, icon: HardDrive },
  ] as const;
  const cards = [
    { label: "Managed servers", value: loading ? "…" : servers.length, detail: `${providerCount} provider${providerCount === 1 ? "" : "s"} connected`, icon: ServerIcon, tone: "blue" },
    { label: "Availability", value: loading ? "…" : `${availability}%`, detail: `${onlineCount} of ${servers.length} servers online`, icon: Activity, tone: "green" },
    { label: "Projects", value: loading ? "…" : projects.length, detail: "Registered workspaces", icon: FolderKanban, tone: "violet" },
    { label: "Compute capacity", value: loading ? "…" : `${totalCpu} vCPU`, detail: `${totalRam} GB memory provisioned`, icon: Cpu, tone: "cyan" },
  ];

  return (
    <CloudOpsShell>
      <section className="co-page">
        <div className="co-page-heading">
          <div>
            <p className="co-eyebrow">OPERATIONS OVERVIEW</p>
            <h1>{profile ? `Welcome, ${profile.firstName}` : "Dashboard"}</h1>
            <p>
              {profile?.role === "ADMIN"
                ? "Full platform visibility and administrative control."
                : profile?.role === "DEVOPS"
                  ? "Infrastructure health, resources and deployment operations."
                  : "Operational status and infrastructure visibility."}
            </p>
          </div>
          <div className="co-dashboard-toolbar">
            <span className={`co-api-status ${error ? "error" : loading ? "loading" : "ready"}`}>
              <i />
              {error ? "API connection issue" : loading ? "Syncing inventory" : "Inventory synced"}
            </span>
            <span className="co-dashboard-updated">
              {updatedAt ? `Updated ${updatedAt.toLocaleTimeString()}` : "Automatic sync · 30 sec"}
            </span>
            <button className="co-button co-button-secondary" onClick={() => {
              setLoading(true);
              setRefreshKey((key) => key + 1);
            }} disabled={loading}>
            <RefreshCw size={15} />
              Refresh
            </button>
          </div>
        </div>

        {error && <div className="co-alert co-alert-error" role="alert">{error}</div>}

        <div className="co-dashboard-banner">
          <div>
            <span className="co-dashboard-kicker">PLATFORM STATUS</span>
            <h2>{loading ? "Checking your infrastructure" : error ? "Unable to refresh inventory" : onlineCount === servers.length && servers.length > 0 ? "All managed servers are online" : servers.length === 0 ? "Your infrastructure workspace" : "Infrastructure needs attention"}</h2>
            <p>
              {loading
                ? "Retrieving the latest server and project data."
                : `${onlineCount} online · ${offlineCount} offline · ${maintenanceCount} in maintenance`}
              {updatedAt && !loading ? ` · Last API check ${updatedAt.toLocaleTimeString()}` : ""}
            </p>
          </div>
          <div className={`co-platform-indicator ${loading ? "loading" : error ? "error" : onlineCount === servers.length ? "healthy" : "attention"}`}>
            <i />
            <span>{loading ? "Checking status" : error ? "API issue" : onlineCount === servers.length && servers.length ? "Operational" : "Review status"}</span>
          </div>
        </div>

        <div className="co-stats-grid">
          {cards.map(({ label, value, detail, icon: Icon, tone }) => (
            <article className="co-stat-card" key={label}>
              <div className={`co-stat-icon co-stat-icon-${tone}`}><Icon size={19} /></div>
              <div>
                <p>{label}</p>
                <strong>{value}</strong>
                <span>{detail}</span>
              </div>
            </article>
          ))}
        </div>

        <div className="co-dashboard-grid co-dashboard-analytics">
          <section className="co-card co-fleet-panel">
            <div className="co-section-heading">
              <div><h2>Fleet health</h2><p>Current status snapshot from the servers API.</p></div>
              <Link className="co-text-link" href="/monitoring">Monitoring <ArrowRight size={13} /></Link>
            </div>
            <div className="co-fleet-content">
              <div className="co-fleet-chart">
                <div className="co-fleet-ring" style={{ background: fleetGradient }}>
                  <div>
                    <strong>{loading ? "…" : `${availability}%`}</strong>
                    <span>online</span>
                  </div>
                </div>
                <p>{loading ? "Loading server status" : `${onlineCount} of ${servers.length} servers online`}</p>
              </div>
              <div className="co-fleet-legend">
                <div><span><i className="online" />Online</span><strong>{loading ? "…" : onlineCount}</strong></div>
                <div><span><i className="offline" />Offline</span><strong>{loading ? "…" : offlineCount}</strong></div>
                <div><span><i className="maintenance" />Maintenance</span><strong>{loading ? "…" : maintenanceCount}</strong></div>
                {!loading && servers.length === 0 && <p>No server status has been reported yet.</p>}
              </div>
            </div>
          </section>

          <section className="co-card co-capacity-panel">
            <div className="co-section-heading">
              <div><h2>Provisioned capacity</h2><p>Allocated resources by server state.</p></div>
              <HardDrive size={19} className="co-section-icon" />
            </div>
            <div className="co-capacity-legend">
              <span><i className="online" />Online</span>
              <span><i className="offline" />Offline</span>
              <span><i className="maintenance" />Maintenance</span>
            </div>
            <div className="co-capacity-list">
              {capacityItems.map(({ key, label, unit, total, icon: Icon }) => {
                const breakdown = capacityByStatus[key];
                const onlineWidth = total ? (breakdown.online / total) * 100 : 0;
                const offlineWidth = total ? (breakdown.offline / total) * 100 : 0;
                const maintenanceWidth = total ? (breakdown.maintenance / total) * 100 : 0;
                return (
                  <div className="co-capacity-row" key={key}>
                    <div className="co-capacity-heading">
                      <span><Icon size={14} />{label}</span>
                      <strong>{loading ? "…" : `${total} ${unit}`}</strong>
                    </div>
                    <div className="co-capacity-bar" aria-label={`${label} provisioned by server status`}>
                      <i className="online" style={{ width: `${onlineWidth}%` }} />
                      <i className="offline" style={{ width: `${offlineWidth}%` }} />
                      <i className="maintenance" style={{ width: `${maintenanceWidth}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="co-capacity-note">
              <ShieldCheck size={15} />
              <span>Capacity is provisioned inventory, not live utilization.</span>
            </div>
          </section>
        </div>

        <div className="co-dashboard-grid co-dashboard-lower">
          <section className="co-card co-dashboard-table">
            <div className="co-section-heading">
              <div><h2>Infrastructure servers</h2><p>{Math.min(visibleServers.length, 6)} shown · {visibleServers.length} matching · {servers.length} total</p></div>
              <Link className="co-text-link" href="/infrastructure">View infrastructure <ArrowRight size={13} /></Link>
            </div>
            {loading ? <p className="co-state-inline">Loading infrastructure...</p> : servers.length === 0 ? (
              <div className="co-dashboard-empty">
                <ServerIcon size={25} />
                <div><strong>No servers registered</strong><p>Add your first resource from Infrastructure.</p></div>
                <Link className="co-button" href="/infrastructure">Add server</Link>
              </div>
            ) : (
              <>
                <div className="co-dashboard-filters">
                  <label className="co-dashboard-search">
                    <Search size={15} />
                    <input
                      aria-label="Search servers"
                      placeholder="Search name, provider or region"
                      value={serverSearch}
                      onChange={(event) => setServerSearch(event.target.value)}
                    />
                  </label>
                  <label>
                    <span className="co-sr-only">Filter by status</span>
                    <select className="co-input co-input-compact" value={serverStatusFilter} onChange={(event) => setServerStatusFilter(event.target.value)}>
                      <option value="">All statuses</option>
                      <option value="ONLINE">Online</option>
                      <option value="OFFLINE">Offline</option>
                      <option value="MAINTENANCE">Maintenance</option>
                    </select>
                  </label>
                  <label>
                    <span className="co-sr-only">Filter by provider</span>
                    <select className="co-input co-input-compact" value={providerFilter} onChange={(event) => setProviderFilter(event.target.value)}>
                      <option value="">All providers</option>
                      {providers.map((provider) => <option key={provider} value={provider}>{provider}</option>)}
                    </select>
                  </label>
                </div>
                {visibleServers.length === 0 ? (
                  <div className="co-dashboard-filter-empty">
                    <Search size={19} />
                    <p>No servers match these filters.</p>
                    <button className="co-text-link" onClick={() => {
                      setServerSearch("");
                      setServerStatusFilter("");
                      setProviderFilter("");
                    }}>Clear filters</button>
                  </div>
                ) : (
                  <div className="co-table-wrap"><table className="co-table">
                    <thead><tr><th>Server</th><th>Provider</th><th>Region</th><th>Capacity</th><th>Status</th></tr></thead>
                    <tbody>{visibleServers.slice(0, 6).map((server) => <tr key={server.id}>
                      <td>
                        <div className="co-server-name">
                          <span><ServerIcon size={14} /></span>
                          <strong>{server.name}</strong>
                        </div>
                      </td>
                      <td>{server.provider}</td>
                      <td>{server.region}</td>
                      <td>{server.cpu} vCPU · {server.ramGb} GB</td>
                      <td><span className={`co-badge ${server.status === "ONLINE" ? "co-badge-online" : server.status === "MAINTENANCE" ? "co-badge-maintenance" : "co-badge-offline"}`}>{server.status}</span></td>
                    </tr>)}</tbody>
                  </table></div>
                )}
              </>
            )}
          </section>

          <section className="co-card co-projects-panel">
            <div className="co-section-heading">
              <div><h2>Projects</h2><p>{projects.length} registered workspace{projects.length === 1 ? "" : "s"}</p></div>
              <Link className="co-text-link" href="/infrastructure">View <ArrowRight size={13} /></Link>
            </div>
            {loading ? <p className="co-state-inline">Loading projects...</p> : projects.length === 0 ? (
              <div className="co-projects-empty">
                <FolderKanban size={22} />
                <p>No projects registered yet.</p>
              </div>
            ) : (
              <div className="co-project-list">
                {projects.slice(0, 5).map((project) => (
                  <div className="co-project-row" key={project.id}>
                    <span><FolderKanban size={15} /></span>
                    <div><strong>{project.name}</strong><small>{project.client || "No client specified"}</small></div>
                    <ArrowRight size={14} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="co-dashboard-note">
          <ShieldCheck size={14} />
          <span>Performance history, cloud spend and incident records aren’t provided by the current API.</span>
        </div>
      </section>
    </CloudOpsShell>
  );
}
