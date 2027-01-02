"use client";

import { useEffect, useState } from "react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { apiFetch, errorMessage, type PageResult, type Server } from "@/lib/api";

export default function MonitoringPage() {
  const [servers, setServers] = useState<Server[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const load = () => {
      apiFetch<PageResult<Server>>("/servers?page=1&limit=100")
        .then((result) => {
          if (!active) return;
          setError("");
          setServers(result.data);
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
    const timer = window.setInterval(load, 10000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [refreshKey]);

  const onlineCount = servers.filter((server) => server.status === "ONLINE").length;
  const offlineCount = servers.filter((server) => server.status === "OFFLINE").length;
  const maintenanceCount = servers.filter((server) => server.status === "MAINTENANCE").length;

  return (
    <CloudOpsShell>
      <section className="co-page">
        <div className="co-page-heading">
          <div>
            <p className="co-eyebrow">OBSERVABILITY</p>
            <h1>Monitoring</h1>
            <p>Server availability from the backend, refreshed every 10 seconds.</p>
          </div>
          <button className="co-button co-button-secondary" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>
            Refresh now
          </button>
        </div>

        {error && <div className="co-alert co-alert-error" role="alert">{error}</div>}
        {updatedAt && <p className="co-updated">Last update: {updatedAt.toLocaleTimeString()}</p>}

        <div className="co-stats-grid co-stats-three">
          <article className="co-stat-card"><p>Online</p><strong>{loading ? "…" : onlineCount}</strong><span>Servers reporting online</span></article>
          <article className="co-stat-card"><p>Offline</p><strong>{loading ? "…" : offlineCount}</strong><span>Servers reporting offline</span></article>
          <article className="co-stat-card"><p>Maintenance</p><strong>{loading ? "…" : maintenanceCount}</strong><span>Servers in maintenance</span></article>
        </div>

        <div className="co-alert co-alert-info">
          CPU/RAM utilization history and a live metrics stream are not exposed by the current backend API.
          This page therefore reports availability only and does not display simulated metrics.
        </div>

        <div className="co-card">
          <div className="co-section-heading"><div><h2>Server availability</h2><p>Live status values from the servers API.</p></div></div>
          {loading ? <p className="co-state-inline">Loading server status...</p> : servers.length === 0 ? <p className="co-state-inline">No servers are registered.</p> : (
            <div className="co-table-wrap"><table className="co-table">
              <thead><tr><th>Server</th><th>Provider</th><th>Region</th><th>Last API check</th><th>Status</th></tr></thead>
              <tbody>{servers.map((server) => <tr key={server.id}>
                <td>{server.name}</td><td>{server.provider}</td><td>{server.region}</td>
                <td>{updatedAt?.toLocaleTimeString() ?? "—"}</td>
                <td><span className={`co-badge ${server.status === "ONLINE" ? "co-badge-online" : server.status === "MAINTENANCE" ? "co-badge-maintenance" : "co-badge-offline"}`}>{server.status}</span></td>
              </tr>)}</tbody>
            </table></div>
          )}
        </div>
      </section>
    </CloudOpsShell>
  );
}
