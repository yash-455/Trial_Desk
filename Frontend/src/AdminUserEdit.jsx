import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AdminLayout from "./components/AdminLayout";
import api from "./utils/api";

const normalize = (payload) => payload?.data?.data ?? payload?.data ?? payload ?? {};

export default function AdminUserEdit() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", firm_name: "", role: "", status: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await api.get(`/admin/users/${userId}`);
        if (!mounted) return;
        const user = normalize(res);
        setForm({
          name: user.name || "",
          email: user.email || "",
          firm_name: user.firm_name || "",
          role: user.role || "user",
          status: user.status || "active",
        });
      } catch {
        if (!mounted) return;
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [userId]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.put(`/admin/users/${userId}`, form);
      navigate(`/admin/users/${userId}`);
    } catch {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <div className="admin-panel-title">Edit User</div>
            <div className="admin-panel-subtitle">Admin-managed account settings</div>
          </div>
        </div>

        <form className="admin-form" onSubmit={onSubmit}>
          <label className="admin-field">
            <span>Full Name</span>
            <input name="name" value={form.name} onChange={onChange} />
          </label>
          <label className="admin-field">
            <span>Email</span>
            <input name="email" type="email" value={form.email} onChange={onChange} />
          </label>
          <label className="admin-field">
            <span>Firm Name</span>
            <input name="firm_name" value={form.firm_name} onChange={onChange} />
          </label>
          <label className="admin-field">
            <span>Role</span>
            <select name="role" value={form.role} onChange={onChange}>
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <label className="admin-field">
            <span>Status</span>
            <select name="status" value={form.status} onChange={onChange}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>

          <div className="admin-actions">
            <button className="admin-btn admin-btn-secondary" type="button" onClick={() => navigate(-1)}>
              Cancel
            </button>
            <button className="admin-btn admin-btn-primary" type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}
