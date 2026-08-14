import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "./components/AdminLayout";
import api from "./utils/api";
import notify from "./utils/notify";

const normalize = (payload) => payload?.data?.data ?? payload?.data ?? payload ?? [];

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const handleDeleteUser = async (userId) => {
    const confirmed = await notify.confirm({
      title: "Delete this user?",
      text: "This action cannot be undone.",
      confirmText: "Delete",
      cancelText: "Cancel",
      icon: "warning",
    });

    if (!confirmed) return;

    try {
      await api.delete(`/admin/users/${userId}`);
      setUsers((prev) => prev.filter((user) => user.id !== userId));
      notify.danger("User deleted successfully.");
    } catch (err) {
      notify.error(err.response?.data?.message || "Could not delete user.");
    }
  };

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get("/admin/users");
        if (!mounted) return;
        setUsers(Array.isArray(normalize(res)) ? normalize(res) : []);
      } catch {
        if (!mounted) return;
        setUsers([]);
      }
      if (mounted) setLoading(false);
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <AdminLayout>
      <div className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <div className="admin-panel-title">Users</div>
            <div className="admin-panel-subtitle">Manage trialdesk users from the admin panel</div>
          </div>
        </div>

        {loading ? (
          <div className="admin-empty">Loading users...</div>
        ) : users.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name || "—"}</td>
                  <td>{user.email || "—"}</td>
                  <td><span className="admin-pill">{user.role || "user"}</span></td>
                  <td>{user.status || "—"}</td>
                  <td>
                    <div className="admin-actions" style={{ justifyContent: "flex-start" }}>
                      <Link className="admin-btn admin-btn-secondary" to={`/admin/users/${user.id}`}>
                        Detail
                      </Link>
                      <Link className="admin-btn admin-btn-primary" to={`/admin/users/${user.id}/edit`}>
                        Edit
                      </Link>
                      <button
                        className="admin-btn admin-btn-danger"
                        type="button"
                        onClick={() => handleDeleteUser(user.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="admin-empty">No users found.</div>
        )}
      </div>
    </AdminLayout>
  );
}
