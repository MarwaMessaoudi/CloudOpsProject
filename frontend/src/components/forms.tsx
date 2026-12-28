"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import type { Environment, Paginated, Project, Server, ServerStatus, Team } from "@/lib/types";
import { Field, FormModal, useToast } from "./ui";

interface FormProps<T> {
  open: boolean;
  onClose: () => void;
  item?: T | null;
  onSaved: () => void;
}

/* ---------------- Server ---------------- */

export function ServerForm({ open, onClose, item, onSaved }: FormProps<Server>) {
  const toast = useToast();
  const [f, setF] = useState({ name: "", provider: "AWS", region: "", cpu: "2", ramGb: "4", storageGb: "50", ipAddress: "", status: "ONLINE" as ServerStatus });

  useEffect(() => {
    if (!open) return;
    setF(
      item
        ? { name: item.name, provider: item.provider, region: item.region, cpu: String(item.cpu), ramGb: String(item.ramGb), storageGb: String(item.storageGb), ipAddress: item.ipAddress ?? "", status: item.status }
        : { name: "", provider: "AWS", region: "", cpu: "2", ramGb: "4", storageGb: "50", ipAddress: "", status: "ONLINE" },
    );
  }, [open, item]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function submit() {
    const body = {
      name: f.name,
      provider: f.provider,
      region: f.region,
      cpu: Number(f.cpu),
      ramGb: Number(f.ramGb),
      storageGb: Number(f.storageGb),
      ipAddress: f.ipAddress || null,
      status: f.status,
    };
    if (item) await api(`/servers/${item.id}`, { method: "PATCH", body });
    else await api("/servers", { method: "POST", body });
    toast(item ? "Server updated" : "Server created");
    onSaved();
    onClose();
  }

  return (
    <FormModal open={open} onClose={onClose} onSubmit={submit} title={item ? "Edit server" : "New server"}>
      <Field label="Name" wide><input className="input" required value={f.name} onChange={set("name")} placeholder="srv-01" /></Field>
      <Field label="Provider"><input className="input" required value={f.provider} onChange={set("provider")} placeholder="AWS, Azure, OVH..." /></Field>
      <Field label="Region"><input className="input" required value={f.region} onChange={set("region")} placeholder="eu-west-3" /></Field>
      <Field label="vCPU"><input className="input" type="number" min={1} required value={f.cpu} onChange={set("cpu")} /></Field>
      <Field label="RAM (GB)"><input className="input" type="number" min={1} required value={f.ramGb} onChange={set("ramGb")} /></Field>
      <Field label="Storage (GB)"><input className="input" type="number" min={1} required value={f.storageGb} onChange={set("storageGb")} /></Field>
      <Field label="IP address"><input className="input" value={f.ipAddress} onChange={set("ipAddress")} placeholder="10.0.1.15" /></Field>
      <Field label="Status" wide>
        <select className="select" value={f.status} onChange={set("status")}>
          <option value="ONLINE">ONLINE</option>
          <option value="OFFLINE">OFFLINE</option>
          <option value="MAINTENANCE">MAINTENANCE</option>
        </select>
      </Field>
    </FormModal>
  );
}

/* ---------------- Project ---------------- */

export function ProjectForm({ open, onClose, item, onSaved }: FormProps<Project>) {
  const toast = useToast();
  const teams = useFetch<Paginated<Team>>(open ? "/teams" : null, { limit: 100 });
  const [f, setF] = useState({ name: "", client: "", description: "", teamId: "" });

  useEffect(() => {
    if (open) setF({ name: item?.name ?? "", client: item?.client ?? "", description: item?.description ?? "", teamId: item?.teamId ?? "" });
  }, [open, item]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function submit() {
    const body = { name: f.name, client: f.client || null, description: f.description || null, teamId: f.teamId || null };
    if (item) await api(`/projects/${item.id}`, { method: "PATCH", body });
    else await api("/projects", { method: "POST", body });
    toast(item ? "Project updated" : "Project created");
    onSaved();
    onClose();
  }

  return (
    <FormModal open={open} onClose={onClose} onSubmit={submit} title={item ? "Edit project" : "New project"}>
      <Field label="Name" wide><input className="input" required value={f.name} onChange={set("name")} placeholder="Acme website" /></Field>
      <Field label="Client"><input className="input" value={f.client} onChange={set("client")} placeholder="Acme Corp" /></Field>
      <Field label="Assigned team">
        <select className="select" value={f.teamId} onChange={set("teamId")}>
          <option value="">No team</option>
          {teams.data?.data.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </Field>
      <Field label="Description" wide><textarea className="textarea" value={f.description} onChange={set("description")} /></Field>
    </FormModal>
  );
}

/* ---------------- Environment (belongs to a project) ---------------- */

export function EnvironmentForm({ open, onClose, item, projectId, onSaved }: FormProps<Environment> & { projectId: string }) {
  const toast = useToast();
  const [f, setF] = useState({ type: "dev", url: "" });

  useEffect(() => {
    if (open) setF({ type: item?.type ?? "dev", url: item?.url ?? "" });
  }, [open, item]);

  async function submit() {
    if (item) await api(`/projects/${projectId}/environments/${item.id}`, { method: "PATCH", body: { url: f.url || null } });
    else await api(`/projects/${projectId}/environments`, { method: "POST", body: { type: f.type, url: f.url || undefined } });
    toast(item ? "Environment updated" : "Environment added");
    onSaved();
    onClose();
  }

  return (
    <FormModal open={open} onClose={onClose} onSubmit={submit} title={item ? `Edit ${item.type} environment` : "New environment"}>
      <Field label="Type" hint={item ? "The type cannot be changed" : "One environment of each type per project"}>
        <select className="select" disabled={!!item} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
          <option value="dev">dev</option>
          <option value="staging">staging</option>
          <option value="prod">prod</option>
        </select>
      </Field>
      <Field label="URL"><input className="input" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://staging.acme.com" /></Field>
    </FormModal>
  );
}