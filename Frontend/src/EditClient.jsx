import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import UserAvatarButton from "./components/UserAvatarButton";
import notify from "./utils/notify";
import api from "./utils/api";
import "./css/editclient.css";

// ── SVG Icons ──
const IconArrowLeft = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
    </svg>
);
const IconSave = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
        <polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" />
    </svg>
);

export default function EditClient() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    
    const [formData, setFormData] = useState({ name: "", email: "", phone: "", address: "" });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    const session = JSON.parse(localStorage.getItem("trialdesk_session") || "null");
    const token = session?.token;

    useEffect(() => {
        if (!session) navigate("/", { replace: true });
    }, [session, navigate]);

    // Fetch existing client data
    useEffect(() => {
        const fetchClient = async () => {
            if (!token) return;
            try {
                const res = await api.get(`/clients/get/${id}`);
                const data = res.data.data || res.data;
                setFormData({
                    name: data.name || "",
                    email: data.email || "",
                    phone: data.phone || "",
                    address: data.address || "",
                });
            } catch (err) {
                setError(err.response?.data?.message || err.message || "Failed to load client details.");
            } finally {
                setLoading(false);
            }
        };
        fetchClient();
    }, [id, token]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);

        try {
            const res = await api.put(`/clients/update/${id}`, formData);
            notify.success("Client updated successfully.");
            navigate(`/clients/${id}`);
        } catch (err) {
            const message = err.response?.data?.message || err.message || "Failed to update client.";
            setError(message);
            notify.error(message);
            setSaving(false);
        }
    };

    if (!session) return null;

    return (
        <div className="dash-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(v => !v)} session={session} />

            <main className="dash-main">
                <header className="dash-topbar">
                    <div className="topbar-left">
                        <div>
                            <h1 className="topbar-title">Edit Client Details</h1>
                            <span className="topbar-subtitle">Update information for Client #{id}</span>
                        </div>
                    </div>
                    <div className="topbar-right">
                        <UserAvatarButton session={session} />
                    </div>
                </header>

                <div className="edit-client-content">
                    {/* The new upgraded back button */}
                    <button className="content-back-btn" onClick={() => navigate(`/clients/${id}`)}>
                        <IconArrowLeft />
                        <span>Back to Profile</span>
                    </button>

                    {loading ? (
                        <div className="loading-state">Loading client data...</div>
                    ) : (
                        <div className="editclient-form-card">
                            <div className="form-header">
                                <h2>Update Information</h2>
                                <p>Modify the fields below to update the client's record.</p>
                            </div>

                            {error && <div className="error-banner">{error}</div>}

                            <form onSubmit={handleUpdate} className="client-form">
                                <div className="form-grid">
                                    <div className="form-group">
                                        <label>Full Name <span className="required-asterisk">*</span></label>
                                        <input 
                                            type="text" 
                                            name="name" 
                                            value={formData.name} 
                                            onChange={handleChange} 
                                            placeholder="Enter full name"
                                            required 
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label>Email Address <span className="required-asterisk">*</span></label>
                                        <input 
                                            type="email" 
                                            name="email" 
                                            value={formData.email} 
                                            onChange={handleChange} 
                                            placeholder="client@example.com"
                                            required
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label>Phone Number <span className="required-asterisk">*</span></label>
                                        <input 
                                            type="text" 
                                            name="phone" 
                                            value={formData.phone} 
                                            onChange={handleChange} 
                                            placeholder="+91 98765 43210"
                                            required
                                        />
                                    </div>

                                    <div className="form-group full-width">
                                        <label>Residential / Business Address</label>
                                        <textarea 
                                            name="address" 
                                            value={formData.address} 
                                            onChange={handleChange} 
                                            placeholder="Enter complete address"
                                            rows="3"
                                        />
                                    </div>
                                </div>

                                <div className="form-actions">
                                    <button 
                                        type="button" 
                                        className="editclient-cancel-btn" 
                                        onClick={() => navigate(`/clients/${id}`)}
                                        disabled={saving}
                                    >
                                        Cancel
                                    </button>
                                    <button type="submit" className="editclient-submit-btn" disabled={saving}>
                                        <IconSave />
                                        <span>{saving ? "Saving Changes..." : "Update Client"}</span>
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}