"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { EnvironmentForm, ProjectForm } from "@/components/forms";
import { Empty, ErrorBox, Loading, PageHeading, Panel, StatusBadge, formatDate, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { changes, useFetch, useLive } from "@/lib/hooks";
import type { Application, Environment, Paginated, Project } from "@/lib/types";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { canWrite } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [envOpen, setEnvOpen] = useState(false);
  const [envEditing, setEnvEditing] = useState<Environment | null>(null);

  const project = useFetch<Project>(`/projects/${id}`);
  const apps = useFetch<Paginated<Application>>("/applications", { projectId: id, limit: 100 });

  useLive(changes("projects", "environments", "applications", "teams"), () => {
    project.reload();
    apps.reload();
  });

  async function removeProject() {
    if (!project.data || !confirm(`Delete project "${project.data.name}"?`)) return;
    try {
      await api(`/projects/${id}`, { method: "DELETE" });
      toast("Project deleted");
      router.replace("/projects");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Delete failed", "error");
    }
  }

  async function removeEnv(env: Environment) {
    if (!confirm(`Delete the ${env.type} environment? Applications deployed in it are deleted too.`)) return;
    try {
      await api(`/projects/${id}/environments/${env.id}`, { method: "DELETE" });
      toast("Environment deleted");
      project.reload();
      apps.reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Delete failed", "error");
    }
  }

  if (project.loading && !project.data) return <CloudOpsShell title="Project"><Loading /></CloudOpsShell>;
  if (project.error || !project.data) return <CloudOpsShell title="Project"><ErrorBox message={project.error ?? "Project not found"} /></CloudOpsShell>;
  const p = project.data;
  const environments = p.environments ?? [];
  const appsOf = (envId: string) => apps.data?.data.filter((a) => a.environmentId === envId) ?? [];

  return (
    <CloudOpsShell title={p.name}>
      <Link href="/projects" className="back-link"><ArrowLeft size={14} /> All projects</Link>
      <PageHeading
        eyebrow={p.client ? `CLIENT · ${p.client.toUpperCase()}` : "PROJECT"}
        title={p.name}
        subtitle={p.description ?? "No description"}
        actions={
          canWrite && (
            <>
              <button className="btn btn-ghost" onClick={() => setEditOpen(true)}><Pencil size={15} /> Edit</button>
              <button className="btn btn-danger" onClick={removeProject}><Trash2 size={15} /> Delete</button>
            </>
          )
        }
      />

      <Panel title="Details">
        <div className="kv">
          <div><span>CLIENT</span><strong>{p.client ?? "-"}</strong></div>
          <div><span>TEAM</span><strong>{p.team ? <Link href={`/teams/${p.team.id}`} className="link">{p.team.name}</Link> : "No team"}</strong></div>
          <div><span>ENVIRONMENTS</span><strong>{environments.length} / 3</strong></div>
          <div><span>CREATED</span><strong>{formatDate(p.createdAt)}</strong></div>
        </div>
      </Panel>

      <Panel
        title="Environments"
        subtitle="dev, staging and prod: one of each at most"
        actions={
          canWrite && environments.length < 3 && (
            <button className="btn btn-primary btn-sm" onClick={() => { setEnvEditing(null); setEnvOpen(true); }}>
              <Plus size={14} /> Add environment
            </button>
          )
        }
      >
        {!environments.length ? (
          <Empty>No environment yet.</Empty>
        ) : (
          <div className="cloud-table-container">
            <table className="cloud-table">
              <thead>
                <tr><th>TYPE</th><th>URL</th><th>APPLICATIONS</th>{canWrite && <th />}</tr>
              </thead>
              <tbody>
                {environments.map((env) => (
                  <tr key={env.id}>
                    <td><StatusBadge value={env.type} /></td>
                    <td>
                      {env.url ? (
                        <a href={env.url} target="_blank" rel="noreferrer" className="link">
                          {env.url} <ExternalLink size={11} />
                        </a>
                      ) : "-"}
                    </td>
                    <td>
                      {appsOf(env.id).length ? (
                        appsOf(env.id).map((a) => (
                          <span key={a.id} style={{ display: "inline-flex", gap: 6, alignItems: "center", marginRight: 10 }}>
                            <strong>{a.name}</strong> <StatusBadge value={a.status} />
                          </span>
                        ))
                      ) : "-"}
                    </td>
                    {canWrite && (
                      <td>
                        <div className="row-actions">
                          <button className="btn btn-ghost btn-sm" onClick={() => { setEnvEditing(env); setEnvOpen(true); }}><Pencil size={13} /></button>
                          <button className="btn btn-danger btn-sm" onClick={() => removeEnv(env)}><Trash2 size={13} /></button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <ProjectForm open={editOpen} item={p} onClose={() => setEditOpen(false)} onSaved={project.reload} />
      <EnvironmentForm open={envOpen} item={envEditing} projectId={id} onClose={() => setEnvOpen(false)} onSaved={project.reload} />
    </CloudOpsShell>
  );
}