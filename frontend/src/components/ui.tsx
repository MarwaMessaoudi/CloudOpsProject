"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import type { Paginated } from "@/lib/types";

/* ---------- layout ---------- */

export function PageHeading({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="cloud-page-heading">
      <div>
        {eyebrow && <div className="cloud-eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  icon,
  actions,
  children,
}: {
  title?: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="cloud-panel">
      {title && (
        <div className="cloud-panel-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="panel-tools">
            {actions}
            {icon}
          </div>
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({
  title,
  value,
  detail,
  icon,
  color = "blue",
}: {
  title: string;
  value: ReactNode;
  detail?: string;
  icon: ReactNode;
  color?: "blue" | "purple" | "cyan" | "orange" | "green" | "red";
}) {
  return (
    <article className="cloud-stat-card">
      <div className="cloud-stat-top">
        <div className={`cloud-stat-icon ${color}`}>{icon}</div>
      </div>
      <p>{title}</p>
      <h3>{value}</h3>
      {detail && <small>{detail}</small>}
    </article>
  );
}

export function Loading({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="state-box">
      <div className="cloud-spinner" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state-box error">
      <strong>Something went wrong</strong>
      <span>{message}</span>
      {onRetry && (
        <button className="btn btn-ghost btn-sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ children = "Nothing here yet." }: { children?: ReactNode }) {
  return <div className="state-box">{children}</div>;
}

/* ---------- badges ---------- */

type Tone = "green" | "red" | "orange" | "blue" | "gray" | "purple";

export function Badge({ tone = "gray", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

const TONES: Record<string, Tone> = {
  ONLINE: "green",
  RUNNING: "green",
  RESOLVED: "green",
  OFFLINE: "red",
  FAILED: "red",
  CRITICAL: "red",
  OPEN: "red",
  MAINTENANCE: "orange",
  DEPLOYING: "orange",
  WARNING: "orange",
  ACKNOWLEDGED: "orange",
  STOPPED: "gray",
  INFO: "blue",
  ADMIN: "purple",
  DEVOPS: "blue",
  VIEWER: "gray",
  prod: "red",
  staging: "orange",
  dev: "blue",
};

/** Colored badge for any status / severity / role / environment value. */
export function StatusBadge({ value }: { value: string }) {
  return <Badge tone={TONES[value] ?? "gray"}>{value}</Badge>;
}

/* ---------- forms ---------- */

export function Field({
  label,
  hint,
  children,
  wide,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={`field ${wide ? "wide" : ""}`}>
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Modal with a form: handles the submit state and shows the API error. */
export function FormModal({
  open,
  title,
  onClose,
  onSubmit,
  submitLabel = "Save",
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onSubmit: () => Promise<void>;
  submitLabel?: string;
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) setError("");
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSubmit();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} title={title} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">{children}</div>
        {error && <div className="form-error">{error}</div>}
        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving..." : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function Pagination({
  meta,
  onPage,
}: {
  meta?: Paginated<unknown>["meta"];
  onPage: (page: number) => void;
}) {
  if (!meta || meta.pages <= 1) return null;
  return (
    <div className="pagination">
      <span>
        Page {meta.page} of {meta.pages} · {meta.total} results
      </span>
      <div>
        <button className="btn btn-ghost btn-sm" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
          Previous
        </button>
        <button className="btn btn-ghost btn-sm" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

export function ProgressBar({ value, color = "blue" }: { value: number | null; color?: "blue" | "purple" | "cyan" }) {
  const pct = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div className="cloud-progress">
      <div className={`progress-${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="tabs">
      {tabs.map((t) => (
        <button key={t.id} className={t.id === value ? "active" : ""} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- toasts ---------- */

type ToastTone = "success" | "error" | "warning";
const ToastContext = createContext<(message: string, tone?: ToastTone) => void>(() => undefined);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; message: string; tone: ToastTone }[]>([]);

  const toast = useCallback((message: string, tone: ToastTone = "success") => {
    const id = Date.now() + Math.random();
    setItems((list) => [...list.slice(-3), { id, message, tone }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 4500);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts">
        {items.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ---------- helpers ---------- */

export const fullName = (u?: { firstName: string; lastName: string } | null) => (u ? `${u.firstName} ${u.lastName}` : "");

export const formatDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "-";

export const pct = (v: number | null | undefined) => (v === null || v === undefined ? "-" : `${v}%`);