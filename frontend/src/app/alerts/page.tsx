"use client";

import { useState } from "react";
import { Bell } from "lucide-react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { Empty, ErrorBox, Loading, PageHeading, Panel, StatusBadge, formatDate } from "@/components/ui";
import { useFetch } from "@/lib/hooks";
import type { Alert, AlertStatus, Paginated, Severity } from "@/lib/types";

export default function AlertsPage() {
  const [status, setStatus] = useState<AlertStatus | "">("");
  const [severity, setSeverity] = useState<Severity | "">("");
  const [page, setPage] = useState(1);
  const result = useFetch<Paginated<Alert>>("/alerts", {
    page,
    limit: 10,
    status: status || undefined,
    severity: severity || undefined,
  });

  return (
    <CloudOpsShell title="Alerts">
      <PageHeading
        eyebrow="OPERATIONS"
        title="Alerts"
        subtitle="Review and filter infrastructure alerts by status and severity."
      />
      <div className="toolbar">
        <select
          className="select"
          aria-label="Filter by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as AlertStatus | "");
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="ACKNOWLEDGED">Acknowledged</option>
          <option value="RESOLVED">Resolved</option>
        </select>
        <select
          className="select"
          aria-label="Filter by severity"
          value={severity}
          onChange={(event) => {
            setSeverity(event.target.value as Severity | "");
            setPage(1);
          }}
        >
          <option value="">All severities</option>
          <option value="CRITICAL">Critical</option>
          <option value="WARNING">Warning</option>
          <option value="INFO">Info</option>
        </select>
      </div>
      <Panel title="Alert history" subtitle="Most recent alerts first" icon={<Bell size={20} />}>
        {result.loading && !result.data ? (
          <Loading />
        ) : result.error ? (
          <ErrorBox message={result.error} onRetry={result.reload} />
        ) : !result.data?.data.length ? (
          <Empty>No alerts match the selected filters.</Empty>
        ) : (
          <>
            <div className="cloud-table-container">
              <table className="cloud-table">
                <thead>
                  <tr><th>Severity</th><th>Alert</th><th>Server</th><th>Status</th><th>Triggered</th></tr>
                </thead>
                <tbody>
                  {result.data.data.map((alert) => (
                    <tr key={alert.id}>
                      <td><StatusBadge value={alert.severity} /></td>
                      <td><strong>{alert.message}</strong></td>
                      <td>{alert.server?.name ?? "Unknown server"}</td>
                      <td><StatusBadge value={alert.status} /></td>
                      <td>{formatDate(alert.triggeredAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>{result.data.meta.total} alerts · Page {page} of {Math.max(result.data.meta.pages, 1)}</span>
              <div>
                <button className="btn btn-ghost btn-sm" disabled={page <= 1 || result.loading} onClick={() => setPage((value) => value - 1)}>Previous</button>
                <button className="btn btn-ghost btn-sm" disabled={page >= result.data.meta.pages || result.loading} onClick={() => setPage((value) => value + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </Panel>
    </CloudOpsShell>
  );
}
