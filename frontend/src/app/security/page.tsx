"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { KeyRound, ShieldCheck as ShieldIcon, UserCheck } from "lucide-react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { apiFetch, errorMessage, type User } from "@/lib/api";

export default function SecurityPage() {
  const [profile, setProfile] = useState<User | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<User>("/users/me")
      .then(setProfile)
      .catch((loadError: unknown) => setError(errorMessage(loadError)));
  }, []);

  return (
    <CloudOpsShell>
      <section className="co-page">
        <div className="co-page-heading">
          <div>
            <p className="co-eyebrow">IDENTITY & ACCESS</p>
            <h1>Security</h1>
            <p>Your authenticated account and access level.</p>
          </div>
        </div>

        {error && <div className="co-alert co-alert-error" role="alert">{error}</div>}

        <div className="co-security-layout">
          <div className="co-card co-security-card">
            <div className="co-section-heading">
              <div><h2>Signed-in account</h2><p>Identity and authorization details.</p></div>
              <UserCheck size={20} className="co-section-icon" />
            </div>
            {profile ? (
              <dl className="co-details">
                <div><dt>Name</dt><dd>{profile.firstName} {profile.lastName}</dd></div>
                <div><dt>Email</dt><dd>{profile.email}</dd></div>
                <div><dt>Role</dt><dd><span className={`co-role-chip role-${profile.role.toLowerCase()}`}>{profile.role}</span></dd></div>
                <div><dt>Account status</dt><dd><span className={`co-badge ${profile.isActive ? "co-badge-online" : "co-badge-offline"}`}>{profile.isActive ? "Active" : "Inactive"}</span></dd></div>
              </dl>
            ) : !error ? <p className="co-state-inline">Loading account...</p> : null}
          </div>

          <aside className="co-card co-security-summary">
            <div className="co-security-icon"><ShieldIcon size={24} /></div>
            <h2>Protected workspace</h2>
            <p>Access is validated for every API request using your authenticated role.</p>
            <div className="co-security-feature"><KeyRound size={15} /><span>Session authentication</span><strong>Enabled</strong></div>
          </aside>
        </div>

        <div className="co-alert co-alert-info">
          The backend enforces access by role. User role and activation management are available to administrators.
          Password policy, audit events, and security configuration endpoints are not currently provided by this API.
        </div>

        {profile?.role === "ADMIN" && (
          <Link className="co-button" href="/users">Manage users and roles</Link>
        )}
      </section>
    </CloudOpsShell>
  );
}
