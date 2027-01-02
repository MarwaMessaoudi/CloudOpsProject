"use client";

import { type FormEvent, useEffect, useState } from "react";
import { Check, Mail, ShieldCheck, UserRound } from "lucide-react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { apiFetch, errorMessage, type User } from "@/lib/api";

export default function ProfilePage() {
  const [profile, setProfile] = useState<User | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    apiFetch<User>("/users/me")
      .then((user) => {
        setProfile(user);
        setFirstName(user.firstName);
        setLastName(user.lastName);
      })
      .catch((loadError: unknown) => setError(errorMessage(loadError)))
      .finally(() => setLoading(false));
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const updated = await apiFetch<User>("/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
        }),
      });
      setProfile(updated);
      setFirstName(updated.firstName);
      setLastName(updated.lastName);
      setNotice("Your profile has been updated.");
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  const initials = `${profile?.firstName?.[0] || ""}${profile?.lastName?.[0] || ""}`.toUpperCase() || "U";

  return (
    <CloudOpsShell>
      <section className="co-page co-profile-page">
        <div className="co-page-heading">
          <div>
            <p className="co-eyebrow">ACCOUNT SETTINGS</p>
            <h1>My profile</h1>
            <p>Manage your personal information and account details.</p>
          </div>
        </div>

        {error && <div className="co-alert co-alert-error" role="alert">{error}</div>}
        {notice && <div className="co-alert co-alert-success" role="status">{notice}</div>}

        {loading ? (
          <div className="co-card"><p className="co-state-inline">Loading profile...</p></div>
        ) : profile ? (
          <div className="co-profile-layout">
            <aside className="co-card co-profile-summary">
              <div className="co-profile-avatar">{initials}</div>
              <h2>{profile.firstName} {profile.lastName}</h2>
              <p>{profile.email}</p>
              <span className={`co-role-chip role-${profile.role.toLowerCase()}`}>{profile.role}</span>
              <div className="co-profile-summary-status">
                <span className={`co-status-dot ${profile.isActive ? "active" : "inactive"}`} />
                {profile.isActive ? "Active account" : "Inactive account"}
              </div>
            </aside>

            <div className="co-profile-content">
              <form className="co-card co-profile-form" onSubmit={saveProfile}>
                <div className="co-section-heading">
                  <div>
                    <h2>Personal information</h2>
                    <p>Update the name displayed across CloudOps.</p>
                  </div>
                  <UserRound size={20} className="co-section-icon" />
                </div>

                <div className="co-profile-fields">
                  <label>
                    First name
                    <input
                      className="co-input"
                      required
                      maxLength={100}
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                    />
                  </label>
                  <label>
                    Last name
                    <input
                      className="co-input"
                      required
                      maxLength={100}
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                    />
                  </label>
                </div>

                <div className="co-profile-form-actions">
                  <button
                    className="co-button co-button-secondary"
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setFirstName(profile.firstName);
                      setLastName(profile.lastName);
                      setNotice("");
                      setError("");
                    }}
                  >
                    Cancel
                  </button>
                  <button className="co-button" type="submit" disabled={saving || (
                    firstName.trim() === profile.firstName &&
                    lastName.trim() === profile.lastName
                  )}>
                    <Check size={15} />
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </form>

              <section className="co-card co-profile-account">
                <div className="co-section-heading">
                  <div>
                    <h2>Account information</h2>
                    <p>Managed security details for this account.</p>
                  </div>
                  <ShieldCheck size={20} className="co-section-icon" />
                </div>
                <dl className="co-profile-details">
                  <div>
                    <dt><Mail size={16} /> Email address</dt>
                    <dd>{profile.email}</dd>
                  </div>
                  <div>
                    <dt><ShieldCheck size={16} /> Access role</dt>
                    <dd>{profile.role}</dd>
                  </div>
                  <div>
                    <dt><span className={`co-status-dot ${profile.isActive ? "active" : "inactive"}`} /> Account status</dt>
                    <dd>{profile.isActive ? "Active" : "Inactive"}</dd>
                  </div>
                </dl>
              </section>
            </div>
          </div>
        ) : null}
      </section>
    </CloudOpsShell>
  );
}
