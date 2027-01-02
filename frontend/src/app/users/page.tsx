"use client";

import { useCallback, useEffect, useState } from "react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { apiFetch, errorMessage, type PageResult, type Role, type User } from "@/lib/api";

const roles: Role[] = ["ADMIN", "DEVOPS", "VIEWER"];

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    apiFetch<User>("/users/me")
      .then((currentUser) => setCurrentUserId(currentUser.id))
      .catch((profileError: unknown) => setError(errorMessage(profileError)));
  }, []);

  const loadUsers = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search) params.set("search", search);
    if (roleFilter) params.set("role", roleFilter);

    try {
      const result = await apiFetch<PageResult<User>>(`/users?${params.toString()}`);
      setError("");
      setUsers(result.data);
      setPages(Math.max(result.meta.pages, 1));
    } catch (loadError) {
      setError(errorMessage(loadError));
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, search]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search) params.set("search", search);
    if (roleFilter) params.set("role", roleFilter);

    apiFetch<PageResult<User>>(`/users?${params.toString()}`)
      .then((result) => {
        if (!active) return;
        setError("");
        setUsers(result.data);
        setPages(Math.max(result.meta.pages, 1));
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(errorMessage(loadError));
          setUsers([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, roleFilter, search]);

  async function updateRole(user: User, role: Role) {
    setError("");
    setNotice("");
    try {
      await apiFetch<User>(`/users/${user.id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      setNotice(`Role updated for ${user.email}.`);
      await loadUsers();
    } catch (updateError) {
      setError(errorMessage(updateError));
    }
  }

  async function toggleActive(user: User) {
    setError("");
    setNotice("");
    try {
      await apiFetch<User>(`/users/${user.id}/${user.isActive ? "deactivate" : "activate"}`, {
        method: "PATCH",
      });
      setNotice(`Account ${user.isActive ? "deactivated" : "activated"} for ${user.email}.`);
      await loadUsers();
    } catch (updateError) {
      setError(errorMessage(updateError));
    }
  }

  return (
    <CloudOpsShell title="Users" roles={["ADMIN"]}>
      <section className="co-page">
        <div className="co-page-heading">
          <div>
            <p className="co-eyebrow">ACCESS MANAGEMENT</p>
            <h1>Users</h1>
            <p>Manage user roles and account access.</p>
          </div>
          <span className="co-count">{users.length} shown</span>
        </div>

        <div className="co-toolbar">
          <label className="co-search">
            <span className="co-sr-only">Search users</span>
            <input
              className="co-input"
              placeholder="Search name or email"
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value);
                setPage(1);
                setSearch(event.target.value.trim());
              }}
            />
          </label>
          <label>
            <span className="co-sr-only">Filter by role</span>
            <select
              className="co-input"
              value={roleFilter}
              onChange={(event) => {
                setRoleFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All roles</option>
              {roles.map((role) => <option key={role} value={role}>{role}</option>)}
            </select>
          </label>
          <button className="co-button co-button-secondary" onClick={() => void loadUsers()}>
            Refresh
          </button>
        </div>

        <div className="co-role-legend" aria-label="Role descriptions">
          <span><i className="role-admin-dot" /><strong>Admin</strong> Full platform access</span>
          <span><i className="role-devops-dot" /><strong>DevOps</strong> Infrastructure management</span>
          <span><i className="role-viewer-dot" /><strong>Viewer</strong> Read-only operations</span>
        </div>

        {error && <div className="co-alert co-alert-error" role="alert">{error}</div>}
        {notice && <div className="co-alert co-alert-success" role="status">{notice}</div>}

        <div className="co-card co-table-card">
          {loading ? (
            <p className="co-state-inline">Loading users...</p>
          ) : users.length === 0 ? (
            <p className="co-state-inline">No users found.</p>
          ) : (
            <div className="co-table-wrap">
              <table className="co-table">
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>{user.firstName} {user.lastName}</td>
                      <td>{user.email}</td>
                      <td>
                        <select
                          className={`co-input co-input-compact co-role-select role-${user.role.toLowerCase()}`}
                          aria-label={`Role for ${user.email}`}
                          value={user.role}
                          disabled={user.id === currentUserId}
                          onChange={(event) => void updateRole(user, event.target.value as Role)}
                        >
                          {roles.map((role) => <option key={role} value={role}>{role}</option>)}
                        </select>
                      </td>
                      <td>
                        <span className={`co-badge ${user.isActive ? "co-badge-online" : "co-badge-offline"}`}>
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="co-button co-button-secondary"
                          disabled={user.id === currentUserId}
                          onClick={() => void toggleActive(user)}
                        >
                          {user.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="co-pagination">
          <span>Page {page} of {pages}</span>
          <div>
            <button className="co-button co-button-secondary" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</button>
            <button className="co-button co-button-secondary" disabled={page >= pages || loading} onClick={() => setPage((value) => value + 1)}>Next</button>
          </div>
        </div>
      </section>
    </CloudOpsShell>
  );
}
