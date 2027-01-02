"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Activity, AppWindow, Bell, Cpu, Database, RefreshCw, Server, ShieldCheck } from "lucide-react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { AlertBars, LineChart } from "@/components/charts";
import {
  Empty,
  ErrorBox,
  Loading,
  PageHeading,
  Panel,
  ProgressBar,
  StatCard,
  StatusBadge,
  formatDate,
  pct,
} from "@/components/ui";
import { changes, useFetch, useLive } from "@/lib/hooks";
import type {
  AlertDay,
  DashboardSummary,
  Paginated,
  Project,
  Server as ServerType,
  ServerStat,
  UsagePoint,
} from "@/lib/types";

const periods = [
  { hours: 1, label: "Last hour" },
  { hours: 6, label: "Last 6 hours" },
  { hours: 24, label: "Last 24 hours" },
  { hours: 168, label: "Last 7 days" },
];

export default function DashboardPage() {
  const [projectId, setProjectId] = useState("");
  const [environmentType, setEnvironmentType] = useState("");
  const [provider, setProvider] = useState("");
  const [region, setRegion] = useState("");
  const [hours, setHours] = useState(24);
  const [refreshing, setRefreshing] = useState(false);
  const filters = { projectId, environmentType, provider, region };

  const summary = useFetch<DashboardSummary>("/dashboard/summary", filters);
  const usage = useFetch<{ points: UsagePoint[] }>("/dashboard/charts/usage", { ...filters, hours });
  const serverStats = useFetch<ServerStat[]>("/dashboard/servers", { ...filters, hours });
  const alertDays = useFetch<AlertDay[]>("/dashboard/charts/alerts", { ...filters, days: 7 });
  const projects = useFetch<Paginated<Project>>("/projects", { limit: 100 });
  const servers = useFetch<Paginated<ServerType>>("/servers", { limit: 100 });

  const providers = useMemo(
    () => [...new Set(servers.data?.data.map((server) => server.provider))].sort(),
    [servers.data],
  );
  const regions = useMemo(
    () => [...new Set(servers.data?.data.map((server) => server.region))].sort(),
    [servers.data],
  );

  useLive(
    ["metric:new", "alert:created", "alert:updated", ...changes("servers", "applications", "projects", "environments")],
    () => {
      summary.reload();
      usage.reload();
      serverStats.reload();
      alertDays.reload();
    },
    2000,
  );

  const data = summary.data;
  const hasFilters = Boolean(projectId || environmentType || provider || region || hours !== 24);
  const chartSeries = useMemo(() => {
    const points = usage.data?.points ?? [];
    return [
      { name: "CPU", color: "#2563eb", points: points.map((point) => ({ t: Date.parse(point.time), v: point.avgCpu })) },
      { name: "RAM", color: "#8b5cf6", points: points.map((point) => ({ t: Date.parse(point.time), v: point.avgRam })) },
    ];
  }, [usage.data]);

  async function refreshDashboard() {
    setRefreshing(true);
    try {
      await Promise.all([
        summary.reload(),
        usage.reload(),
        serverStats.reload(),
        alertDays.reload(),
        projects.reload(),
        servers.reload(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }

  function resetFilters() {
    setProjectId("");
    setEnvironmentType("");
    setProvider("");
    setRegion("");
    setHours(24);
  }

  return (
    <CloudOpsShell title="Dashboard">
      <PageHeading
        eyebrow="OPERATIONS OVERVIEW"
        title="Dashboard"
        subtitle={data
          ? `${data.counters.projects} projects in scope · Live view of infrastructure and service health.`
          : "Live view of your cloud infrastructure and service health."}
        actions={
          <div className="dashboard-header-actions">
            {hasFilters && (
              <button className="btn btn-ghost btn-sm" onClick={resetFilters}>
                Reset filters
              </button>
            )}
            <button className="btn btn-primary btn-sm" onClick={() => void refreshDashboard()} disabled={refreshing}>
              <RefreshCw size={14} className={refreshing ? "dashboard-refreshing" : ""} />
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        }
      />

      <div className="toolbar dashboard-filters">
        <select className="select" aria-label="Filter by project" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
          <option value="">All projects</option>
          {projects.data?.data.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
        <select className="select" aria-label="Filter by environment" value={environmentType} onChange={(event) => setEnvironmentType(event.target.value)}>
          <option value="">All environments</option>
          <option value="dev">Development</option>
          <option value="staging">Staging</option>
          <option value="prod">Production</option>
        </select>
        <select className="select" aria-label="Filter by provider" value={provider} onChange={(event) => setProvider(event.target.value)}>
          <option value="">All providers</option>
          {providers.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select className="select" aria-label="Filter by region" value={region} onChange={(event) => setRegion(event.target.value)}>
          <option value="">All regions</option>
          {regions.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select className="select" aria-label="Metrics time range" value={hours} onChange={(event) => setHours(Number(event.target.value))}>
          {periods.map((period) => <option key={period.hours} value={period.hours}>{period.label}</option>)}
        </select>
      </div>

      {summary.loading && !data ? (
        <Loading />
      ) : summary.error || !data ? (
        <ErrorBox message={summary.error ?? "Dashboard data is unavailable."} onRetry={summary.reload} />
      ) : (
        <>
          <section className="cloud-stat-grid">
            <StatCard
              title="Online servers"
              value={data.counters.servers.online}
              detail={`${data.counters.servers.total} total · ${data.counters.servers.offline} offline · ${data.counters.servers.maintenance} maintenance`}
              icon={<Server size={21} />}
              color="purple"
            />
            <StatCard
              title="Running applications"
              value={data.counters.applications.running}
              detail={`${data.counters.applications.total} total · ${data.counters.applications.failed} failed`}
              icon={<AppWindow size={21} />}
              color="blue"
            />
            <StatCard
              title="Availability · 24 h"
              value={pct(data.availabilityLast24h)}
              detail={`${data.usage.reportingServers} reporting · ${data.usage.unavailableServers} unavailable`}
              icon={<ShieldCheck size={21} />}
              color="cyan"
            />
            <StatCard
              title="Unresolved alerts"
              value={data.counters.alerts.unresolved}
              detail={`${data.counters.alerts.triggeredLast24h} triggered in 24 h · ${data.counters.alerts.critical} critical`}
              icon={<Bell size={21} />}
              color={data.counters.alerts.critical ? "red" : "orange"}
            />
          </section>

          <section className="cloud-two-columns">
            <Panel title="Infrastructure health" subtitle="Current utilization and availability" icon={<Activity size={20} />}>
              <div className="cloud-resource">
                <div className="cloud-resource-label"><span><Cpu size={16} /> CPU usage</span><strong>{pct(data.usage.avgCpu)}</strong></div>
                <ProgressBar value={data.usage.avgCpu} color="blue" />
              </div>
              <div className="cloud-resource">
                <div className="cloud-resource-label"><span><Database size={16} /> Memory usage</span><strong>{pct(data.usage.avgRam)}</strong></div>
                <ProgressBar value={data.usage.avgRam} color="purple" />
              </div>
              <div className="cloud-resource">
                <div className="cloud-resource-label"><span><ShieldCheck size={16} /> Availability (24 h)</span><strong>{pct(data.availabilityLast24h)}</strong></div>
                <ProgressBar value={data.availabilityLast24h} color="cyan" />
                <small>{data.usage.reportingServers} reporting · {data.usage.unavailableServers} unavailable</small>
              </div>
            </Panel>

            <Panel title="Recent alerts" subtitle="Unresolved incidents" icon={<Bell size={20} />}>
              {data.recentAlerts.length === 0 ? (
                <Empty>No unresolved incidents. All systems are clear.</Empty>
              ) : (
                <div className="cloud-activity-list">
                  {data.recentAlerts.map((alert) => (
                    <div className="cloud-activity-item" key={alert.id}>
                      <StatusBadge value={alert.severity} />
                      <div className="cloud-activity-info">
                        <strong>{alert.message}</strong>
                        <small>{alert.server?.name ?? "Server"} · {formatDate(alert.triggeredAt)}</small>
                      </div>
                      <StatusBadge value={alert.status} />
                    </div>
                  ))}
                </div>
              )}
              <p className="dashboard-panel-link"><Link href="/alerts" className="link">View all alerts <span aria-hidden="true">→</span></Link></p>
            </Panel>
          </section>

          <Panel title="Resource usage" subtitle="Average CPU and memory across reporting servers for the selected period" icon={<Activity size={20} />}>
            {usage.loading && !usage.data ? <Loading /> : usage.error ? <ErrorBox message={usage.error} onRetry={usage.reload} /> : <LineChart series={chartSeries} />}
          </Panel>

          <section className="cloud-two-columns">
            <Panel title="Alerts over time" subtitle="Last 7 days by severity">
              {alertDays.data ? <AlertBars days={alertDays.data} /> : alertDays.error ? <ErrorBox message={alertDays.error} onRetry={alertDays.reload} /> : <Loading />}
            </Panel>
            <Panel title="Application status" subtitle="Current distribution">
              {([
                ["Running", data.counters.applications.running, "green"],
                ["Deploying", data.counters.applications.deploying, "orange"],
                ["Stopped", data.counters.applications.stopped, "gray"],
                ["Failed", data.counters.applications.failed, "red"],
              ] as const).map(([label, count, tone]) => (
                <div className="cloud-health-item" key={label}>
                  <span className={`badge badge-${tone}`}>{label}</span>
                  <span className="dashboard-health-spacer" />
                  <strong>{count}</strong>
                </div>
              ))}
            </Panel>
          </section>
        </>
      )}

      <Panel title="Server performance" subtitle="Averages over the selected period" icon={<Server size={20} />}>
        {serverStats.loading && !serverStats.data ? (
          <Loading />
        ) : serverStats.error ? (
          <ErrorBox message={serverStats.error} onRetry={serverStats.reload} />
        ) : !serverStats.data?.length ? (
          <Empty>No server matches the selected filters.</Empty>
        ) : (
          <div className="cloud-table-container">
            <table className="cloud-table">
              <thead><tr><th>Server</th><th>Provider</th><th>Status</th><th>Avg CPU</th><th>Avg RAM</th><th>Availability</th><th>Alerts</th></tr></thead>
              <tbody>
                {serverStats.data.map((server) => (
                  <tr key={server.id}>
                    <td><Link href={`/servers/${server.id}`} className="link">{server.name}</Link><small>{server.region}</small></td>
                    <td>{server.provider}</td>
                    <td><StatusBadge value={server.status} /></td>
                    <td>{pct(server.avgCpu)}</td>
                    <td>{pct(server.avgRam)}</td>
                    <td>{pct(server.availabilityPercent)}</td>
                    <td>{server.unresolvedAlerts ? <span className="badge badge-red">{server.unresolvedAlerts}</span> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </CloudOpsShell>
  );
}
