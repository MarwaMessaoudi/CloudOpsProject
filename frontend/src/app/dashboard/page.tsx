"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Activity, AppWindow, Bell, Cpu, Database, FolderKanban, Server, ShieldCheck } from "lucide-react";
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

const PERIODS = [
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

  const filters = { projectId, environmentType, provider, region };

  const summary = useFetch<DashboardSummary>("/dashboard/summary", filters);
  const usage = useFetch<{ points: UsagePoint[] }>("/dashboard/charts/usage", { ...filters, hours });
  const stats = useFetch<ServerStat[]>("/dashboard/servers", { ...filters, hours });
  const alertDays = useFetch<AlertDay[]>("/dashboard/charts/alerts", { ...filters, days: 7 });

  // Options of the filters
  const projects = useFetch<Paginated<Project>>("/projects", { limit: 100 });
  const servers = useFetch<Paginated<ServerType>>("/servers", { limit: 100 });
  const providers = useMemo(() => [...new Set(servers.data?.data.map((s) => s.provider))].sort(), [servers.data]);
  const regions = useMemo(() => [...new Set(servers.data?.data.map((s) => s.region))].sort(), [servers.data]);

  // Real-time: new measures, alerts and any change of the infrastructure refresh the page
  useLive(
    ["metric:new", "alert:created", "alert:updated", ...changes("servers", "applications", "projects", "environments")],
    () => {
      summary.reload();
      usage.reload();
      stats.reload();
      alertDays.reload();
    },
    2000,
  );

  const s = summary.data;
  const chartSeries = useMemo(() => {
    const points = usage.data?.points ?? [];
    return [
      { name: "CPU", color: "#2563eb", points: points.map((p) => ({ t: Date.parse(p.time), v: p.avgCpu })) },
      { name: "RAM", color: "#8b5cf6", points: points.map((p) => ({ t: Date.parse(p.time), v: p.avgRam })) },
    ];
  }, [usage.data]);

  return (
    <CloudOpsShell title="Dashboard">
      <PageHeading
        eyebrow="OVERVIEW"
        title="Dashboard"
        subtitle="Live view of your infrastructure. Everything updates in real time."
      />

      <div className="toolbar">
        <select className="select" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          <option value="">All projects</option>
          {projects.data?.data.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select className="select" value={environmentType} onChange={(e) => setEnvironmentType(e.target.value)}>
          <option value="">All environments</option>
          <option value="dev">dev</option>
          <option value="staging">staging</option>
          <option value="prod">prod</option>
        </select>
        <select className="select" value={provider} onChange={(e) => setProvider(e.target.value)}>
          <option value="">All providers</option>
          {providers.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <select className="select" value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="">All regions</option>
          {regions.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <select className="select" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
          {PERIODS.map((p) => (
            <option key={p.hours} value={p.hours}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {summary.loading && !s ? (
        <Loading />
      ) : summary.error || !s ? (
        <ErrorBox message={summary.error ?? "No data"} onRetry={summary.reload} />
      ) : (
        <>
          <section className="cloud-stat-grid">
            <StatCard
              title="Servers"
              value={s.counters.servers.total}
              detail={`${s.counters.servers.online} online · ${s.counters.servers.offline} offline · ${s.counters.servers.maintenance} maintenance`}
              icon={<Server size={21} />}
              color="purple"
            />
            <StatCard
              title="Applications"
              value={s.counters.applications.total}
              detail={`${s.counters.applications.running} running · ${s.counters.applications.failed} failed`}
              icon={<AppWindow size={21} />}
              color="blue"
            />
            <StatCard
              title="Projects"
              value={s.counters.projects}
              detail="Matching the filters"
              icon={<FolderKanban size={21} />}
              color="cyan"
            />
            <StatCard
              title="Unresolved alerts"
              value={s.counters.alerts.unresolved}
              detail={`${s.counters.alerts.critical} critical · ${s.counters.alerts.warning} warning · ${s.counters.alerts.info} info`}
              icon={<Bell size={21} />}
              color={s.counters.alerts.critical ? "red" : "orange"}
            />
          </section>

          <section className="cloud-two-columns">
            <Panel title="Resource utilization" subtitle="Average of the servers currently reporting" icon={<Activity size={21} />}>
              <div className="cloud-resource">
                <div className="cloud-resource-label">
                  <span>
                    <Cpu size={17} /> CPU usage
                  </span>
                  <strong>{pct(s.usage.avgCpu)}</strong>
                </div>
                <ProgressBar value={s.usage.avgCpu} color="blue" />
              </div>
              <div className="cloud-resource">
                <div className="cloud-resource-label">
                  <span>
                    <Database size={17} /> Memory usage
                  </span>
                  <strong>{pct(s.usage.avgRam)}</strong>
                </div>
                <ProgressBar value={s.usage.avgRam} color="purple" />
              </div>
              <div className="cloud-resource">
                <div className="cloud-resource-label">
                  <span>
                    <ShieldCheck size={17} /> Availability (24 h)
                  </span>
                  <strong>{pct(s.availabilityLast24h)}</strong>
                </div>
                <ProgressBar value={s.availabilityLast24h} color="cyan" />
                <small>
                  {s.usage.reportingServers} server(s) reporting · {s.usage.unavailableServers} unavailable
                </small>
              </div>
            </Panel>

            <Panel title="Unresolved alerts" subtitle="Most recent incidents" icon={<Bell size={21} />}>
              {s.recentAlerts.length === 0 ? (
                <Empty>No open incident. All good.</Empty>
              ) : (
                <div className="cloud-activity-list">
                  {s.recentAlerts.map((a) => (
                    <div className="cloud-activity-item" key={a.id}>
                      <StatusBadge value={a.severity} />
                      <div className="cloud-activity-info">
                        <strong>{a.message}</strong>
                        <small>
                          {a.server?.name} · {formatDate(a.triggeredAt)}
                        </small>
                      </div>
                      <StatusBadge value={a.status} />
                    </div>
                  ))}
                </div>
              )}
              <p style={{ marginTop: 14 }}>
                <Link href="/alerts" className="link">
                  See all alerts →
                </Link>
              </p>
            </Panel>
          </section>

          <Panel title="CPU and RAM over time" subtitle="Average of the selected servers" icon={<Activity size={21} />}>
            {usage.loading && !usage.data ? <Loading /> : <LineChart series={chartSeries} />}
          </Panel>

          <section className="cloud-two-columns">
            <Panel title="Alerts per day" subtitle="Last 7 days, by severity">
              {alertDays.data ? <AlertBars days={alertDays.data} /> : <Loading />}
            </Panel>
            <Panel title="Applications" subtitle="By status">
              {(
                [
                  ["Running", s.counters.applications.running, "green"],
                  ["Deploying", s.counters.applications.deploying, "orange"],
                  ["Stopped", s.counters.applications.stopped, "gray"],
                  ["Failed", s.counters.applications.failed, "red"],
                ] as const
              ).map(([label, value, tone]) => (
                <div className="cloud-health-item" key={label}>
                  <span className={`badge badge-${tone}`}>{label}</span>
                  <span style={{ flex: 1 }} />
                  <strong>{value}</strong>
                </div>
              ))}
            </Panel>
          </section>
        </>
      )}

      <Panel title="Servers" subtitle={`Averages over the selected period`} icon={<Server size={21} />}>
        {stats.loading && !stats.data ? (
          <Loading />
        ) : stats.error ? (
          <ErrorBox message={stats.error} onRetry={stats.reload} />
        ) : !stats.data?.length ? (
          <Empty>No server matches these filters.</Empty>
        ) : (
          <div className="cloud-table-container">
            <table className="cloud-table">
              <thead>
                <tr>
                  <th>SERVER</th>
                  <th>PROVIDER</th>
                  <th>STATUS</th>
                  <th>AVG CPU</th>
                  <th>AVG RAM</th>
                  <th>AVAILABILITY</th>
                  <th>ALERTS</th>
                </tr>
              </thead>
              <tbody>
                {stats.data.map((srv) => (
                  <tr key={srv.id}>
                    <td>
                      <Link href={`/servers/${srv.id}`} className="link">
                        {srv.name}
                      </Link>
                      <small>{srv.region}</small>
                    </td>
                    <td>{srv.provider}</td>
                    <td>
                      <StatusBadge value={srv.status} />
                    </td>
                    <td>{pct(srv.avgCpu)}</td>
                    <td>{pct(srv.avgRam)}</td>
                    <td>{pct(srv.availabilityPercent)}</td>
                    <td>{srv.unresolvedAlerts ? <span className="badge badge-red">{srv.unresolvedAlerts}</span> : "-"}</td>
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