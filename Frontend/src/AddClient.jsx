import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import UserAvatarButton from "./components/UserAvatarButton";
import notify from "./utils/notify";
import api from "./utils/api";
import "./css/addclient.css";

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

export default function AddClient() {
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    
    // Form State (Added Address)
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    
    // UI State
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const session = JSON.parse(localStorage.getItem("trialdesk_session") || "null");
    const token = session?.token;

    useEffect(() => {
        if (!session) navigate("/", { replace: true });
    }, [session, navigate]);

    if (!session) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim()) {
            const message = "Client Name is required.";
            setError(message);
            notify.warning(message);
            return;
        }
        if (!email.trim()) {
            const message = "Email Address is required.";
            setError(message);
            notify.warning(message);
            return;
        }
        if (!phone.trim()) {
            const message = "Phone Number is required.";
            setError(message);
            notify.warning(message);
            return;
        }

        setIsSubmitting(true);
        setError(null);

        // Added address to payload
        const payload = {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            address: address.trim() || null
        };

        try {
            const res = await api.post("/clients/add", payload);

            if (res.status === 201 || res.data.success) {
                notify.success("Client added successfully.");
                navigate("/clients");
            } else {
                const message = res.data.message || "Failed to add client. Please try again.";
                setError(message);
                notify.error(message);
            }
        } catch (err) {
            const message = err.response?.data?.message || "Could not connect to the server.";
            setError(message);
            notify.error(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="dash-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(v => !v)} session={session} />

            <main className="dash-main">
                <header className="dash-topbar">
                    <div className="topbar-left">
                        {/* Title area cleanly left-aligned */}
                        <div>
                            <h1 className="topbar-title">Add New Client</h1>
                            <span className="topbar-subtitle">Enter client details to create a new profile</span>
                        </div>
                    </div>
                    <div className="topbar-right">
                        <UserAvatarButton session={session} />
                    </div>
                </header>

                <div className="add-client-content">
                    {/* New standalone back button placement matching Edit Client */}
                    <button className="content-back-btn" onClick={() => navigate("/clients")}>
                        <IconArrowLeft />
                        <span>Back to Clients</span>
                    </button>

                    <div className="addclient-form-card">
                        <div className="form-header">
                            <h2>Create New Profile</h2>
                            <p>Fill in the details below to add a new client to the system.</p>
                        </div>

                        {error && <div className="error-banner">{error}</div>}
                        
                        <form onSubmit={handleSubmit} className="client-form">
                            <div className="form-grid">
                                {/* Required Name Field */}
                                <div className="form-group full-width">
                                    <label>Client Name <span className="required-asterisk">*</span></label>
                                    <input
                                        type="text"
                                        placeholder="Enter full name or company name"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required
                                    />
                                </div>

                                {/* Required Contact Fields */}
                                <div className="form-group">
                                    <label>Email Address <span className="required-asterisk">*</span></label>
                                    <input
                                        type="email"
                                        placeholder="client@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Phone Number <span className="required-asterisk">*</span></label>
                                    <input
                                        type="tel"
                                        placeholder="+91 98765 43210"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        required
                                    />
                                </div>

                                {/* New Optional Address Field */}
                                <div className="form-group full-width">
                                    <label>Residential / Business Address <span className="optional-tag">(Optional)</span></label>
                                    <textarea
                                        placeholder="Enter complete address"
                                        value={address}
                                        onChange={(e) => setAddress(e.target.value)}
                                        rows="3"
                                    />
                                </div>
                            </div>

                            <div className="form-actions">
                                <button 
                                    type="button" 
                                    className="addclient-cancel-btn" 
                                    onClick={() => navigate("/clients")}
                                    disabled={isSubmitting}
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    className="addclient-submit-btn"
                                    disabled={isSubmitting}
                                >
                                    <IconSave />
                                    <span>{isSubmitting ? "Saving..." : "Save Client"}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </main>
        </div>
    );
}