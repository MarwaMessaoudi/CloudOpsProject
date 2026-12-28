
"use client";

import { useState } from "react";
import CloudOpsShell from "@/components/CloudOpsShell";
import { users as initialUsers } from "@/data/mockData";

export default function UsersPage() {
  const [search, setSearch] = useState("");

  const filteredUsers = initialUsers.filter((user) =>
    `${user.name} ${user.email} ${user.role}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
<CloudOpsShell title="Users" roles={["ADMIN"]}>      <div className="co-content">
        <div className="co-page-heading">
          <div>
            <h1>Users Management</h1>
            <p>Manage and monitor CloudOps platform users.</p>
          </div>
        </div>

        <div className="co-card">
          <h2>All Users ({filteredUsers.length})</h2>

          <input
            className="co-input"
            type="text"
            placeholder="Search by name, email or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="co-table-wrap">
            <table className="co-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.email}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.role}</td>
                    <td>{user.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredUsers.length === 0 && (
              <p>No users found.</p>
            )}
          </div>
        </div>
      </div>
    </CloudOpsShell>
  );
}
