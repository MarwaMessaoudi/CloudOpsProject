"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Send, Trash2 } from "lucide-react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { LineChart } from "@/components/charts";
import { ServerForm } from "@/components/forms";
import { Empty, ErrorBox, Field, FormModal, Loading, PageHeading, Panel, StatCard, StatusBadge, formatDate, pct, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { changes, useFetch, useLive } from "@/lib/hooks";
import type { Alert, Application, Availability, Metric, Paginated, Server } from "@/lib/types";

const PERIODS = [
  { hours: 1, label: "Last hour" },
  { hours: 6, label: "Last 6 hours" },
  { hours: 24, label: "Last 24 hours" },
];
const since = (hours: number) => new Date(Date.now() - hours * 3600 * 1000).toISOString();

export default function ServerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { canWrite } = useAuth();
  const [hours, setHours] = useState(1);
  const [from, setFrom] = useState(() => since(1));
  const [editOpen, setEditOpen] = useState(false);
  const [pushOpen, setPushOpen] = useState(false);
  const [points, setPoints] = useState<Metric[]>([]);

  const server = useFetch<Server>(`/servers/${id}`);
  const history = useFetch<Metric[]>(`/monitoring/servers/${id}/metrics`, { from, limit: 500 });
  const availability = useFetch<Availability>(`/monitoring/servers/${id}/availability`, { from });
  const apps = useFetch<Paginated<Application>>("/applications", { serverId: id, limit: 50 });
  const alerts = useFetch<Paginated<Alert>>("/alerts", { serverId: id, limit: 8 });

  useEffect(() => {
    if (history.data) setPoints(history.data);
  }, [history.data]);

  // Real-time: the chart grows with every new measure of this server
  useLive(
    ["metric:new"],
    (_e, m: Metric) => {
      if (m.serverId !== id) return;
      setPoints((prev) => [...prev.filter((p) => p.id !== m.id), m].slice(-500));
    },
    0,
  );
  useLive(["metric:new", "alert:created", "alert:updated"], () => {
    availability.reload();
    alerts.reload();
  }, 2500);
  useLive(changes("servers", "applications"), () => {
    server.reload();
    apps.reload();
  });

  const latest = points[points.length - 1];
  const series = useMemo(
    () => [
      { name: "CPU", color: "#2563eb", points: points.map((p) => ({ t: Date.parse(p.recordedAt), v: p.isAvailable ? p.cpuUsage : null })) },
      { name: "RAM", color: "#8b5cf6", points: points.map((p) => ({ t: Date.parse(p.recordedAt), v: p.isAvailable ? p.ramUsage : null })) },
    ],
    [points],
  );

  async function remove() {
    if (!server.data || !confirm(`Delete server "${server.data.name}"?`)) return;
    try {
      await api(`/servers/${id}`, { method: "DELETE" });
      toast("Server deleted");
      router.replace("/servers");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Delete failed", "error");
    }
  }

  if (server.loading && !server.data) return <CloudOpsShell title="Server"><Loading /></CloudOpsShell>;
  if (server.error || !server.data) return <CloudOpsShell title="Server"><ErrorBox message={server.error ?? "Server not found"} /></CloudOpsShell>;
  const s = server.data;

  return (
    <CloudOpsShell title={s.name}>
      <Link href="/servers" className="back-link"><ArrowLeft size={14} /> All servers</Link>
      <PageHeading
        eyebrow={`${s.provider.toUpperCase()} · ${s.region}`}
        title={s.name}
        subtitle={`${s.cpu} vCPU · ${s.ramGb} GB RAM · ${s.storageGb} GB storage · ${s.ipAddress ?? "no IP"}`}
        actions={
          <>
            <StatusBadge value={s.status} />
            {canWrite && (
              <>
                <button className="btn btn-ghost" onClick={() => setPushOpen(true)}><Send size={15} /> Push a measure</button>
                <button className="btn btn-ghost" onClick={() => setEditOpen(true)}><Pencil size={15} /> Edit</button>
                <button className="btn btn-danger" onClick={remove}><Trash2 size={15} /> Delete</button>
              </>
            )}
          </>
        }
      />

      <section className="cloud-stat-grid">
        <StatCard title="CPU now" value={latest ? (latest.isAvailable ? pct(latest.cpuUsage) : "down") : "-"} detail={latest ? `at ${new Date(latest.recordedAt).toLocaleTimeString()}` : "No measure yet"} icon={<span>CPU</span>} color="blue" />
        <StatCard title="RAM now" value={latest ? (latest.isAvailable ? pct(latest.ramUsage) : "down") : "-"} detail="Latest measure" icon={<span>RAM</span>} color="purple" />
        <StatCard title="Availability" value={pct(availability.data?.availabilityPercent)} detail={`${availability.data?.samples ?? 0} measures in the period`} icon={<span>UP</span>} color="green" />
        <StatCard title="Peak CPU" value={pct(availability.data?.maxCpu)} detail={`Average ${pct(availability.data?.avgCpu)}`} icon={<span>MAX</span>} color="orange" />
      </section>

      <Panel
        title="CPU and RAM"
        subtitle="Live: the chart updates with each new measure"
        actions={
          <select className="select" value={hours} onChange={(e) => { const h = Number(e.target.value); setHours(h); setFrom(since(h)); }}>
            {PERIODS.map((p) => <option key={p.hours} value={p.hours}>{p.label}</option>)}
          </select>
        }
      >
        {history.loading && !points.length ? <Loading /> : <LineChart series={series} />}
      </Panel>

      <section className="cloud-two-columns">
        <Panel title="Applications on this server">
          {!apps.data?.data.length ? (
            <Empty>No application deployed here.</Empty>
          ) : (
            <div className="cloud-table-container">
              <table className="cloud-table">
                <thead><tr><th>NAME</th><th>VERSION</th><th>ENVIRONMENT</th><th>STATUS</th></tr></thead>
                <tbody>
                  {apps.data.data.map((a) => (
                    <tr key={a.id}>
                      <td><strong>{a.name}</strong></td>
                      <td>{a.version}</td>
                      <td>{a.environment ? <StatusBadge value={a.environment.type} /> : "-"}</td>
                      <td><StatusBadge value={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Incidents">
          {!alerts.data?.data.length ? (
            <Empty>No incident on this server.</Empty>
          ) : (
            <div className="cloud-activity-list">
              {alerts.data.data.map((a) => (
                <div className="cloud-activity-item" key={a.id}>
                  <StatusBadge value={a.severity} />
                  <div className="cloud-activity-info">
                    <strong>{a.message}</strong>
                    <small>{formatDate(a.triggeredAt)}</small>
                  </div>
                  <StatusBadge value={a.status} />
                </div>
              ))}
            </div>
          )}
        </Panel>
      </section>

      <ServerForm open={editOpen} item={s} onClose={() => setEditOpen(false)} onSaved={server.reload} />
      <PushMetricForm open={pushOpen} serverId={id} onClose={() => setPushOpen(false)} />
    </CloudOpsShell>
  );
}

/** Manual measure, handy to test the alerts and the live chart. */
function PushMetricForm({ open, serverId, onClose }: { open: boolean; serverId: string; onClose: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ cpuUsage: "50", ramUsage: "50", isAvailable: "true" });

  async function submit() {
    await api(`/monitoring/servers/${serverId}/metrics`, {
      method: "POST",
      body: { cpuUsage: Number(f.cpuUsage), ramUsage: Number(f.ramUsage), isAvailable: f.isAvailable === "true" },
    });
    toast("Measure recorded");
    onClose();
  }

  return (
    <FormModal open={open} onClose={onClose} onSubmit={submit} title="Push a measure" submitLabel="Send">
      <Field label="CPU usage (%)"><input className="input" type="number" min={0} max={100} step="0.1" required value={f.cpuUsage} onChange={(e) => setF({ ...f, cpuUsage: e.target.value })} /></Field>
      <Field label="RAM usage (%)"><input className="input" type="number" min={0} max={100} step="0.1" required value={f.ramUsage} onChange={(e) => setF({ ...f, ramUsage: e.target.value })} /></Field>
      <Field label="Server" wide>
        <select className="select" value={f.isAvailable} onChange={(e) => setF({ ...f, isAvailable: e.target.value })}>
          <option value="true">Available</option>
          <option value="false">Unavailable (down)</option>
        </select>
      </Field>
    </FormModal>
  );
}