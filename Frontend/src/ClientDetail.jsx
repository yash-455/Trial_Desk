import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import UserAvatarButton from "./components/UserAvatarButton";
import api from "./utils/api";
import "./css/clientdetail.css";

// ── SVG Icons ──
const IconArrowLeft = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
    </svg>
);
const IconEdit = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
);
const IconMail = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <polyline points="22,6 12,13 2,6" />
    </svg>
);
const IconPhone = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
);

export default function ClientDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    
    const [client, setClient] = useState(null);
    const [clientCases, setClientCases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const session = JSON.parse(localStorage.getItem("trialdesk_session") || "null");
    const token = session?.token;

    useEffect(() => {
        if (!session) navigate("/", { replace: true });
    }, [session, navigate]);

    useEffect(() => {
        const fetchDetails = async () => {
            if (!token) return;
            setLoading(true);
            try {
                // 1. Fetch Client Details
                const clientRes = await api.get(`/clients/get/${id}`);
                const clientData = clientRes.data.data || clientRes.data;
                setClient(clientData);

                // 2. Fetch Associated Cases 
                try {
                    const casesRes = await api.get(`/clients/get/${id}/cases`);
                    const casesData = casesRes.data.data || casesRes.data;
                    setClientCases(casesData || []);
                } catch (casesErr) {
                    if (casesErr.response?.status === 404) {
                        setClientCases([]);
                    } else {
                        throw casesErr;
                    }
                }
            } catch (err) {
                setError(err.response?.data?.message || err.message || "Failed to load client details.");
            } finally {
                setLoading(false);
            }
        };

        fetchDetails();
    }, [id, token]);

    if (!session) return null;

    const getInitials = (nameStr) => {
        if (!nameStr) return "U";
        return nameStr.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return "—";
        try {
            return new Date(dateStr).toLocaleDateString("en-IN", {
                day: "2-digit", month: "short", year: "numeric"
            });
        } catch {
            return dateStr;
        }
    };

    return (
        <div className="dash-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(v => !v)} session={session} />

            <main className="dash-main">
                <header className="dash-topbar">
                    <div className="topbar-left">
                        {/* Title area now cleanly left-aligned */}
                        <div>
                            <h1 className="topbar-title">Client Profile</h1>
                            <span className="topbar-subtitle">Overview and associated matters</span>
                        </div>
                    </div>
                    <div className="topbar-right">
                        <UserAvatarButton session={session} />
                    </div>
                </header>

                <div className="client-detail-content">
                    {/* New standalone back button placement */}
                    <button className="content-back-btn" onClick={() => navigate("/clients")}>
                        <IconArrowLeft />
                        <span>Back to Clients</span>
                    </button>

                    {loading ? (
                        <div className="loading-state">Loading profile...</div>
                    ) : error ? (
                        <div className="error-state">{error}</div>
                    ) : client ? (
                        <>
                            {/* Client Info Card */}
                            <div className="profile-card">
                                <div className="profile-header">
                                    <div className="profile-avatar-large">
                                        {getInitials(client.name)}
                                    </div>
                                    <div className="profile-title-area">
                                        <h2 className="profile-name">{client.name}</h2>
                                    </div>
                                    <button 
                                        className="edit-profile-btn"
                                        onClick={() => navigate(`/clients/edit/${client.id}`)}
                                    >
                                        <IconEdit />
                                        <span>Edit Details</span>
                                    </button>
                                </div>
                                
                                <div className="profile-details-grid">
                                    <div className="detail-item">
                                        <div className="detail-icon"><IconMail /></div>
                                        <div>
                                            <div className="detail-label">Email Address</div>
                                            <div className="detail-value">{client.email || "Not provided"}</div>
                                        </div>
                                    </div>
                                    <div className="detail-item">
                                        <div className="detail-icon"><IconPhone /></div>
                                        <div>
                                            <div className="detail-label">Phone Number</div>
                                            <div className="detail-value">{client.phone || "Not provided"}</div>
                                        </div>
                                    </div>
                                    <div className="detail-item">
                                        <div className="detail-icon">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                                <rect x="3" y="4" width="18" height="16" rx="2" />
                                                <path d="M8 9h8" />
                                                <path d="M8 13h8" />
                                            </svg>
                                        </div>
                                        <div>
                                            <div className="detail-label">No. of Cases</div>
                                            <div className="detail-value">{clientCases.length}</div>
                                        </div>
                                    </div>
                                    <div className="detail-item">
                                        <div className="detail-icon">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
                                            </svg>
                                        </div>
                                        <div>
                                            <div className="detail-label">Address</div>
                                            <div className="detail-value">{client.address || "Not provided"}</div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Associated Cases Section */}
                            <div className="client-cases-section">
                                <h3 className="section-title">Associated Cases ({clientCases.length})</h3>
                                
                                <div className="cases-table-card">
                                    <div className="table-responsive">
                                        <table className="cases-table">
                                            <thead>
                                                <tr>
                                                    <th>Case No.</th>
                                                    <th>Matter Name</th>
                                                    <th>Type</th>
                                                    <th>Date Opened</th>
                                                    <th>Status</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {clientCases.length > 0 ? (
                                                    clientCases.map((c) => (
                                                        <tr key={c.id} onClick={() => navigate(`/cases/${c.id}`)} style={{ cursor: "pointer" }}>
                                                            <td className="case-id">{c.case_number}</td>
                                                            <td className="matter-name">{c.case_name}</td>
                                                            <td className="type-cell">{c.case_type}</td>
                                                            <td className="date-cell">{formatDate(c.filing_date)}</td>
                                                            <td>
                                                                <span className={`status-pill ${c.status?.toLowerCase()}`}>{c.status}</span>
                                                            </td>
                                                        </tr>
                                                    ))
                                                ) : (
                                                    <tr>
                                                        <td colSpan="5" className="no-results">
                                                            No cases found for this client.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : null}
                </div>
            </main>
        </div>
    );
}