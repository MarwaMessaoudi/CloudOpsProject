"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { ServerForm } from "@/components/forms";
import { Empty, ErrorBox, Loading, PageHeading, Pagination, Panel, StatusBadge, pct, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { changes, useFetch, useLive } from "@/lib/hooks";
import type { Metric, Paginated, Server } from "@/lib/types";

type ServerWithMetric = Server & { latestMetric?: Metric | null };

export default function ServersPage() {
  const { canWrite } = useAuth();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [provider, setProvider] = useState("");
  const [region, setRegion] = useState("");
  const [editing, setEditing] = useState<Server | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [live, setLive] = useState<Record<string, Metric>>({});

  const list = useFetch<Paginated<Server>>("/servers", { page, limit: 10, search, status, provider, region });
  const all = useFetch<Paginated<Server>>("/servers", { limit: 100 });
  const overview = useFetch<ServerWithMetric[]>("/monitoring/overview");

  const providers = useMemo(() => [...new Set(all.data?.data.map((s) => s.provider))].sort(), [all.data]);
  const regions = useMemo(() => [...new Set(all.data?.data.map((s) => s.region))].sort(), [all.data]);

  // Real-time: the list follows server changes, the CPU / RAM columns follow every new measure
  useLive(changes("servers"), () => {
    list.reload();
    all.reload();
    overview.reload();
  });
  useLive(["metric:new"], (_e, m: Metric) => setLive((prev) => ({ ...prev, [m.serverId]: m })), 0);

  const latest = (id: string): Metric | null | undefined =>
    live[id] ?? overview.data?.find((s) => s.id === id)?.latestMetric;

  async function remove(server: Server) {
    if (!confirm(`Delete server "${server.name}"? Its applications, measures and alerts are deleted too.`)) return;
    try {
      await api(`/servers/${server.id}`, { method: "DELETE" });
      toast("Server deleted");
      list.reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Delete failed", "error");
    }
  }

  return (
    <CloudOpsShell title="Servers">
      <PageHeading
        eyebrow="INFRASTRUCTURE"
        title="Servers"
        subtitle="VPS and virtual machines, with their live CPU and RAM usage."
        actions={
          canWrite && (
            <button className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus size={16} /> New server
            </button>
          )
        }
      />

      <Panel>
        <div className="toolbar">
          <input className="input" placeholder="Search by name or IP..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select className="select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            <option>ONLINE</option>
            <option>OFFLINE</option>
            <option>MAINTENANCE</option>
          </select>
          <select className="select" value={provider} onChange={(e) => { setProvider(e.target.value); setPage(1); }}>
            <option value="">All providers</option>
            {providers.map((p) => <option key={p}>{p}</option>)}
          </select>
          <select className="select" value={region} onChange={(e) => { setRegion(e.target.value); setPage(1); }}>
            <option value="">All regions</option>
            {regions.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>

        {list.loading && !list.data ? (
          <Loading />
        ) : list.error ? (
          <ErrorBox message={list.error} onRetry={list.reload} />
        ) : !list.data?.data.length ? (
          <Empty>No server found.</Empty>
        ) : (
          <div className="cloud-table-container">
            <table className="cloud-table">
              <thead>
                <tr>
                  <th>SERVER</th>
                  <th>PROVIDER / REGION</th>
                  <th>SPECS</th>
                  <th>IP ADDRESS</th>
                  <th>CPU</th>
                  <th>RAM</th>
                  <th>STATUS</th>
                  {canWrite && <th />}
                </tr>
              </thead>
              <tbody>
                {list.data.data.map((s) => {
                  const m = latest(s.id);
                  return (
                    <tr key={s.id}>
                      <td><Link href={`/servers/${s.id}`} className="link">{s.name}</Link></td>
                      <td>{s.provider}<small>{s.region}</small></td>
                      <td>{s.cpu} vCPU · {s.ramGb} GB · {s.storageGb} GB</td>
                      <td>{s.ipAddress ?? "-"}</td>
                      <td>{m ? (m.isAvailable ? pct(m.cpuUsage) : "down") : "-"}</td>
                      <td>{m ? (m.isAvailable ? pct(m.ramUsage) : "down") : "-"}</td>
                      <td><StatusBadge value={s.status} /></td>
                      {canWrite && (
                        <td>
                          <div className="row-actions">
                            <button className="btn btn-ghost btn-sm" onClick={() => { setEditing(s); setFormOpen(true); }}><Pencil size={13} /></button>
                            <button className="btn btn-danger btn-sm" onClick={() => remove(s)}><Trash2 size={13} /></button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={list.data?.meta} onPage={setPage} />
      </Panel>

      <ServerForm open={formOpen} item={editing} onClose={() => setFormOpen(false)} onSaved={list.reload} />
    </CloudOpsShell>
  );
}