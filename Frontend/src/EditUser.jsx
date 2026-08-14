import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import UserAvatarButton from "./components/UserAvatarButton";
import notify from "./utils/notify";
import api from "./utils/api";
import "./css/userdetail.css";


const IconArrowLeft = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="19" y1="12" x2="5" y2="12" />
        <polyline points="12 19 5 12 12 5" />
    </svg>
);

const IconSave = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
        <polyline points="17 21 17 13 7 13 7 21" />
        <polyline points="7 3 7 8 15 8" />
    </svg>
);

function normalizeUser(payload, session) {
    const user = payload?.user || payload?.data || payload || {};

    return {
        id: user.id ?? session?.id ?? "",
        name: user.name ?? session?.name ?? "",
        email: user.email ?? session?.email ?? "",
        firm_name: user.firm_name ?? session?.firm ?? "",
    };
}

export default function EditUser() {
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [form, setForm] = useState({ name: "", email: "", firm_name: "" });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    const [session] = useState(() => JSON.parse(localStorage.getItem("trialdesk_session") || "null"));
    const token = session?.token;

    useEffect(() => {
        if (!session) navigate("/", { replace: true });
    }, [session, navigate]);

    useEffect(() => {
        const fetchProfile = async () => {
            if (!token) return;

            try {
                const res = await api.get("/users/me");
                const payload = res.data.data || res.data;
                const user = normalizeUser(payload, session);
                setForm({
                    name: user.name,
                    email: user.email,
                    firm_name: user.firm_name,
                });
                setLoading(false);
            } catch {
                setForm({
                    name: session?.name || "",
                    email: session?.email || "",
                    firm_name: session?.firm || "",
                });
            }

            setLoading(false);
        };

        fetchProfile();
    }, [token, session?.id, session?.email, session?.firm, session?.name]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!token) return;

        setSaving(true);
        setError(null);

        const payload = {
            name: form.name.trim(),
            email: form.email.trim(),
            firm_name: form.firm_name.trim() || null,
        };

        try {
            const res = await api.put("/users/me", payload);
            const responsePayload = res.data.data || res.data;
            const updatedUser = normalizeUser(responsePayload, session);

            localStorage.setItem(
                "trialdesk_session",
                JSON.stringify({
                    ...session,
                    name: updatedUser.name,
                    email: updatedUser.email,
                    firm: updatedUser.firm_name || "",
                })
            );

            notify.success("Profile updated successfully.");
            navigate("/profile");
        } catch (err) {
            const message = err.response?.data?.message || err?.message || "Could not update profile.";
            setError(message);
            notify.error(message);
            setSaving(false);
        }
    };

    if (!session) return null;

    return (
        <div className="dash-layout user-profile-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen((value) => !value)} session={session} />

            <main className="dash-main user-profile-main">
                <header className="dash-topbar">
                    <div className="topbar-left">
                        <div>
                            <h1 className="topbar-title">Update Profile</h1>
                            <span className="topbar-subtitle">Edit your account details</span>
                        </div>
                    </div>
                    <div className="topbar-right">
                        <UserAvatarButton session={session} />
                    </div>
                </header>

                <div className="user-profile-content">
                    <button className="content-back-btn" type="button" onClick={() => navigate("/profile")}>
                        <IconArrowLeft />
                        <span>Back to Profile</span>
                    </button>

                    {loading ? (
                        <div className="loading-state">Loading account details...</div>
                    ) : (
                        <section className="profile-form-card">
                            <div className="profile-form-header">
                                <h2>Account Information</h2>
                                <p>Update your name, email, and firm information here.</p>
                            </div>

                            {error && <div className="error-banner">{error}</div>}

                            <form className="profile-form" onSubmit={handleSubmit}>
                                <div className="profile-form-grid">
                                    <label className="profile-field">
                                        <span>Full Name</span>
                                        <input name="name" value={form.name} onChange={handleChange} placeholder="Enter full name" required />
                                    </label>
                                    <label className="profile-field">
                                        <span>Email Address</span>
                                        <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="user@example.com" required />
                                    </label>
                                    <label className="profile-field profile-field--wide">
                                        <span>Firm Name</span>
                                        <input name="firm_name" value={form.firm_name} onChange={handleChange} placeholder="Enter firm name" />
                                    </label>
                                </div>

                                <div className="profile-form-actions">
                                    <button type="button" className="profile-action-btn profile-action-btn--secondary" onClick={() => navigate("/profile")} disabled={saving}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="profile-action-btn profile-action-btn--primary" disabled={saving}>
                                        <IconSave />
                                        <span>{saving ? "Saving..." : "Save Changes"}</span>
                                    </button>
                                </div>
                            </form>
                        </section>
                    )}
                </div>
            </main>
        </div>
    );
}