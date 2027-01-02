"use client";

import { type FormEvent, useEffect, useState } from "react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { apiFetch, errorMessage, type PageResult, type Project, type Server, type User } from "@/lib/api";

const emptyServer = {
  name: "",
  provider: "",
  region: "",
  cpu: "2",
  ramGb: "4",
  storageGb: "50",
  ipAddress: "",
};

export default function InfrastructurePage() {
  const [servers, setServers] = useState<Server[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [profile, setProfile] = useState<User | null>(null);
  const [serverForm, setServerForm] = useState(emptyServer);
  const [projectForm, setProjectForm] = useState({ name: "", client: "", description: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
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
      })
      .catch((loadError: unknown) => {
        if (active) setError(errorMessage(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const canManage = profile?.role === "ADMIN" || profile?.role === "DEVOPS";

  async function createServer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await apiFetch<Server>("/servers", {
        method: "POST",
        body: JSON.stringify({
          name: serverForm.name,
          provider: serverForm.provider,
          region: serverForm.region,
          cpu: Number(serverForm.cpu),
          ramGb: Number(serverForm.ramGb),
          storageGb: Number(serverForm.storageGb),
          ...(serverForm.ipAddress ? { ipAddress: serverForm.ipAddress } : {}),
        }),
      });
      setServerForm(emptyServer);
      setNotice("Server created.");
      setRefreshKey((key) => key + 1);
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await apiFetch<Project>("/projects", {
        method: "POST",
        body: JSON.stringify(projectForm),
      });
      setProjectForm({ name: "", client: "", description: "" });
      setNotice("Project created.");
      setRefreshKey((key) => key + 1);
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <CloudOpsShell>
      <section className="co-page">
        <div className="co-page-heading">
          <div>
            <p className="co-eyebrow">CLOUD RESOURCES</p>
            <h1>Infrastructure</h1>
            <p>Servers and projects loaded from the CloudOps API.</p>
          </div>
          <button className="co-button co-button-secondary" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>
            Refresh
          </button>
        </div>

        {error && <div className="co-alert co-alert-error" role="alert">{error}</div>}
        {notice && <div className="co-alert co-alert-success" role="status">{notice}</div>}

        {canManage && (
          <div className="co-grid-two">
            <form className="co-card co-form-card" onSubmit={createServer}>
              <div className="co-form-heading">
                <div>
                  <h2>Add server</h2>
                  <p>Register a cloud resource.</p>
                </div>
              </div>
              <div className="co-form-grid">
                <label>Name<input className="co-input" required maxLength={100} value={serverForm.name} onChange={(event) => setServerForm({ ...serverForm, name: event.target.value })} /></label>
                <label>Provider<input className="co-input" required maxLength={50} placeholder="AWS" value={serverForm.provider} onChange={(event) => setServerForm({ ...serverForm, provider: event.target.value })} /></label>
                <label>Region<input className="co-input" required maxLength={50} placeholder="eu-west-3" value={serverForm.region} onChange={(event) => setServerForm({ ...serverForm, region: event.target.value })} /></label>
                <label>IP address<input className="co-input" type="text" placeholder="Optional" value={serverForm.ipAddress} onChange={(event) => setServerForm({ ...serverForm, ipAddress: event.target.value })} /></label>
                <label>vCPU<input className="co-input" type="number" required min={1} value={serverForm.cpu} onChange={(event) => setServerForm({ ...serverForm, cpu: event.target.value })} /></label>
                <label>RAM (GB)<input className="co-input" type="number" required min={1} value={serverForm.ramGb} onChange={(event) => setServerForm({ ...serverForm, ramGb: event.target.value })} /></label>
                <label>Storage (GB)<input className="co-input" type="number" required min={1} value={serverForm.storageGb} onChange={(event) => setServerForm({ ...serverForm, storageGb: event.target.value })} /></label>
              </div>
              <button className="co-button" type="submit" disabled={saving}>{saving ? "Saving..." : "Create server"}</button>
            </form>

            <form className="co-card co-form-card" onSubmit={createProject}>
              <div className="co-form-heading">
                <div>
                  <h2>Add project</h2>
                  <p>Create a project workspace.</p>
                </div>
              </div>
              <label>Name<input className="co-input" required maxLength={100} value={projectForm.name} onChange={(event) => setProjectForm({ ...projectForm, name: event.target.value })} /></label>
              <label>Client<input className="co-input" maxLength={100} value={projectForm.client} onChange={(event) => setProjectForm({ ...projectForm, client: event.target.value })} /></label>
              <label>Description<textarea className="co-input" rows={3} value={projectForm.description} onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })} /></label>
              <button className="co-button" type="submit" disabled={saving}>{saving ? "Saving..." : "Create project"}</button>
            </form>
          </div>
        )}

        <div className="co-card">
          <div className="co-section-heading"><div><h2>Servers</h2><p>{servers.length} registered</p></div></div>
          {loading ? <p className="co-state-inline">Loading servers...</p> : servers.length === 0 ? <p className="co-state-inline">No servers are registered yet.</p> : (
            <div className="co-table-wrap"><table className="co-table">
              <thead><tr><th>Name</th><th>Provider</th><th>Region</th><th>IP address</th><th>Resources</th><th>Status</th></tr></thead>
              <tbody>{servers.map((server) => <tr key={server.id}>
                <td>{server.name}</td><td>{server.provider}</td><td>{server.region}</td><td>{server.ipAddress || "—"}</td>
                <td>{server.cpu} vCPU · {server.ramGb} GB RAM · {server.storageGb} GB disk</td>
                <td><span className={`co-badge ${server.status === "ONLINE" ? "co-badge-online" : server.status === "MAINTENANCE" ? "co-badge-maintenance" : "co-badge-offline"}`}>{server.status}</span></td>
              </tr>)}</tbody>
            </table></div>
          )}
        </div>

        <div className="co-card">
          <div className="co-section-heading"><div><h2>Projects</h2><p>{projects.length} registered</p></div></div>
          {loading ? <p className="co-state-inline">Loading projects...</p> : projects.length === 0 ? <p className="co-state-inline">No projects are registered yet.</p> : (
            <div className="co-table-wrap"><table className="co-table">
              <thead><tr><th>Name</th><th>Client</th><th>Description</th><th>Created</th></tr></thead>
              <tbody>{projects.map((project) => <tr key={project.id}>
                <td>{project.name}</td><td>{project.client || "—"}</td><td>{project.description || "—"}</td>
                <td>{new Date(project.createdAt).toLocaleDateString()}</td>
              </tr>)}</tbody>
            </table></div>
          )}
        </div>
      </section>
    </CloudOpsShell>
  );
}
