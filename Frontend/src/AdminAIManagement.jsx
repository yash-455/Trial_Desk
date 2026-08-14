import { useEffect, useMemo, useState } from "react";
import AdminLayout from "./components/AdminLayout";
import api from "./utils/api";

const normalize = (payload) => payload?.data?.data ?? payload?.data ?? payload ?? [];

export default function AdminAIManagement() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get("/admin/ai/usage");
        if (!mounted) return;
        setItems(Array.isArray(normalize(res)) ? normalize(res) : []);
      } catch {
        if (!mounted) return;
        setItems([]);
      }
      if (mounted) setLoading(false);
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const totalUsage = useMemo(
    () =>
      items.reduce((sum, item) => {
        return sum + (item?.counts?.total ?? 0);
      }, 0),
    [items]
  );

  return (
    <AdminLayout>
      <div className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <div className="admin-panel-title">AI Management</div>
            <div className="admin-panel-subtitle">Usage counts for document summary, case summary and chatbot</div>
          </div>
          <div className="admin-pill">Total AI Uses: {totalUsage}</div>
        </div>

        {loading ? (
          <div className="admin-empty">Loading AI usage...</div>
        ) : items.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Doc Summary</th>
                <th>Case Summary</th>
                <th>Chatbot</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.user_id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{item.name || "—"}</div>
                    <div style={{ color: "var(--admin-muted)", fontSize: 12 }}>{item.email || ""}</div>
                  </td>
                  <td>{item?.counts?.doc_summary ?? 0}</td>
                  <td>{item?.counts?.case_summary ?? 0}</td>
                  <td>{item?.counts?.chatbot ?? 0}</td>
                  <td><span className="admin-pill">{item?.counts?.total ?? 0}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="admin-empty">No AI usage found.</div>
        )}
      </div>
    </AdminLayout>
  );
}
