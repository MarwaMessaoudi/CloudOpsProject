"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { ProjectForm } from "@/components/forms";
import { Empty, ErrorBox, Loading, PageHeading, Pagination, Panel, formatDate, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { changes, useFetch, useLive } from "@/lib/hooks";
import type { Paginated, Project, Team } from "@/lib/types";

export default function ProjectsPage() {
  const { canWrite } = useAuth();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [teamId, setTeamId] = useState("");
  const [mine, setMine] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const list = useFetch<Paginated<Project>>("/projects", { page, limit: 10, search, teamId, mine: mine ? "true" : undefined });
  const teams = useFetch<Paginated<Team>>("/teams", { limit: 100 });
  const teamName = useMemo(() => new Map(teams.data?.data.map((t) => [t.id, t.name])), [teams.data]);

  useLive([...changes("projects", "environments", "teams")], () => {
    list.reload();
    teams.reload();
  });

  async function remove(project: Project) {
    if (!confirm(`Delete project "${project.name}"? Its environments and applications are deleted too.`)) return;
    try {
      await api(`/projects/${project.id}`, { method: "DELETE" });
      toast("Project deleted");
      list.reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Delete failed", "error");
    }
  }

  return (
    <CloudOpsShell title="Projects">
      <PageHeading
        eyebrow="CLIENTS"
        title="Projects"
        subtitle="Client projects, their environments and the team in charge."
        actions={
          canWrite && (
            <button className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus size={16} /> New project
            </button>
          )
        }
      />

      <Panel>
        <div className="toolbar">
          <input className="input" placeholder="Search by name or client..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select className="select" value={teamId} onChange={(e) => { setTeamId(e.target.value); setPage(1); }}>
            <option value="">All teams</option>
            {teams.data?.data.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, fontWeight: "bold", color: "#41536d" }}>
            <input type="checkbox" checked={mine} onChange={(e) => { setMine(e.target.checked); setPage(1); }} />
            My projects only
          </label>
        </div>

        {list.loading && !list.data ? (
          <Loading />
        ) : list.error ? (
          <ErrorBox message={list.error} onRetry={list.reload} />
        ) : !list.data?.data.length ? (
          <Empty>No project found.</Empty>
        ) : (
          <div className="cloud-table-container">
            <table className="cloud-table">
              <thead>
                <tr>
                  <th>PROJECT</th>
                  <th>CLIENT</th>
                  <th>TEAM</th>
                  <th>CREATED</th>
                  {canWrite && <th />}
                </tr>
              </thead>
              <tbody>
                {list.data.data.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/projects/${p.id}`} className="link">{p.name}</Link>
                      {p.description && <small>{p.description.slice(0, 70)}</small>}
                    </td>
                    <td>{p.client ?? "-"}</td>
                    <td>{p.teamId ? (teamName.get(p.teamId) ?? "-") : "-"}</td>
                    <td>{formatDate(p.createdAt)}</td>
                    {canWrite && (
                      <td>
                        <div className="row-actions">
                          <button className="btn btn-ghost btn-sm" onClick={() => { setEditing(p); setFormOpen(true); }}><Pencil size={13} /></button>
                          <button className="btn btn-danger btn-sm" onClick={() => remove(p)}><Trash2 size={13} /></button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={list.data?.meta} onPage={setPage} />
      </Panel>

      <ProjectForm open={formOpen} item={editing} onClose={() => setFormOpen(false)} onSaved={list.reload} />
    </CloudOpsShell>
  );
}