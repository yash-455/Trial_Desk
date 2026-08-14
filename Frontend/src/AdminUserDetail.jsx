import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AdminLayout from "./components/AdminLayout";
import api from "./utils/api";

const normalize = (payload) => payload?.data?.data ?? payload?.data ?? payload ?? {};

export default function AdminUserDetail() {
  const { userId } = useParams();
  const [user, setUser] = useState(null);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const [detailRes, summaryRes] = await Promise.all([
          api.get(`/admin/users/${userId}`),
          api.get(`/admin/users/${userId}/summary`),
        ]);
        if (!mounted) return;
        setUser(normalize(detailRes));
        setSummary(normalize(summaryRes));
      } catch {
        if (!mounted) return;
        setUser(null);
        setSummary(null);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [userId]);

  return (
    <AdminLayout>
      <Link className="admin-back-link" to="/admin/users">← Back to Users</Link>

      <div className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <div className="admin-panel-title">User Detail</div>
            <div className="admin-panel-subtitle">Overview and usage counts only</div>
          </div>
          <Link className="admin-btn admin-btn-primary" to={`/admin/users/${userId}/edit`}>Edit User</Link>
        </div>

        <div className="admin-detail-grid admin-detail-grid--user">
          <div className="admin-mini-stat">
            Name<strong className="admin-mini-stat-value">{user?.name || "—"}</strong>
          </div>
          <div className="admin-mini-stat">
            Email<strong className="admin-mini-stat-value">{user?.email || "—"}</strong>
          </div>
          <div className="admin-mini-stat">
            Role<strong className="admin-mini-stat-value">{user?.role || "user"}</strong>
          </div>
          <div className="admin-mini-stat">
            Status<strong className="admin-mini-stat-value">{user?.status || "—"}</strong>
          </div>
        </div>
      </div>

      <div style={{ height: 20 }} />

      <div className="admin-split">
        <div className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <div className="admin-panel-title">Workspace Counts</div>
              <div className="admin-panel-subtitle">No raw data, only numbers</div>
            </div>
          </div>

          <div className="admin-detail-grid">
            <div className="admin-mini-stat">
              Clients<strong>{summary?.clients_count ?? 0}</strong>
            </div>
            <div className="admin-mini-stat">
              Cases<strong>{summary?.cases_count ?? 0}</strong>
            </div>
            <div className="admin-mini-stat">
              Documents<strong>{summary?.documents_count ?? 0}</strong>
            </div>
            <div className="admin-mini-stat">
              Hearings<strong>{summary?.hearings_count ?? 0}</strong>
            </div>
          </div>
        </div>

        <div className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <div className="admin-panel-title">Quick Actions</div>
              <div className="admin-panel-subtitle">Edit or inspect user status</div>
            </div>
          </div>
          <div className="admin-empty">
            Use this page to review the user and their summary counts. All detailed records stay out of this view.
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
