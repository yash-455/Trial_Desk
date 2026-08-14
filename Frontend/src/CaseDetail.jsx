import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import UserAvatarButton from "./components/UserAvatarButton";
import api from "./utils/api";
import "./css/casedetail.css";

const CalendarIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2"/>
        <line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/>
        <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
);


const IconArrowLeft = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="19" y1="12" x2="5" y2="12" />
        <polyline points="12 19 5 12 12 5" />
    </svg>
);

const IconEdit = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
);

const StatusBadge = ({ status }) => {
    const map = {
        open: { color: "#4ade80", bg: "rgba(74,222,128,0.1)", border: "rgba(74,222,128,0.3)" },
        pending: { color: "#facc15", bg: "rgba(250,204,21,0.1)", border: "rgba(250,204,21,0.3)" },
        closed: { color: "#888888", bg: "rgba(136,136,136,0.1)", border: "rgba(136,136,136,0.3)" },
    };
    const s = map[status?.toLowerCase()] || map.closed;
    return (
        <span className="status-badge" style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
            {status}
        </span>
    );
};

const Card = ({ children, style = {} }) => <div className="card" style={style}>{children}</div>;
const Label = ({ children }) => <div className="label">{children}</div>;
const Empty = ({ msg }) => <div className="empty"><div className="empty-icon">📭</div>{msg}</div>;

export default function CaseDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [tab, setTab] = useState("overview");

    const [caseData, setCaseData] = useState(null);
    const [hearings, setHearings] = useState([]);
    const [docs, setDocs] = useState([]);
    const [clientName, setClientName] = useState("—");
    const [aiSummary, setAiSummary] = useState(null);
    const [loadingSummary, setLoadingSummary] = useState(false);
    const [pageLoading, setPageLoading] = useState(true);
    const [error, setError] = useState(null);

    const session = JSON.parse(localStorage.getItem("trialdesk_session") || "null");
    const token = session?.token;

    useEffect(() => {
        if (!session) navigate("/", { replace: true });
    }, [session, navigate]);

    // ── Fetch case ──
    const fetchAll = async () => {
        setPageLoading(true);
        setError(null);
        try {
            const res = await api.get(`/cases/get/${id}`);
            const json = res.data.data || res.data;

            setCaseData(json);
            setHearings(json.hearings || []);
            setDocs(json.documents || []);

            if (json.client_id) {
                try {
                    const clientRes = await api.get(`/clients/get/${json.client_id}`);
                    const clientJson = clientRes.data.data || clientRes.data;
                    if (clientJson.name) setClientName(clientJson.name);
                } catch {
                    // Client not found, continue
                }
            }
        } catch (err) {
            if (err.response?.status === 404) {
                setError("Case not found.");
            } else {
                setError("Could not connect to server.");
            }
        }
        setPageLoading(false);
    };

    useEffect(() => {
        if (token && id) fetchAll();
    }, [id, token]);

    // ── AI Summary ──
    const handleSummarize = async () => {
        setLoadingSummary(true);
        try {
            const res = await api.get(`/query/summary/${id}`);
            const data = res.data.data || res.data;
            setAiSummary(data.ai_summary || "No summary available.");
        } catch {
            setAiSummary("Failed to generate summary.");
        }
        setLoadingSummary(false);
    };

    const handleDownloadDoc = async (doc) => {
        const docId = doc?.doc_id;
        if (!docId) return;

        try {
            const res = await api.get(`/docs/download/${docId}`, {
                responseType: "blob",
            });

            const blob = res.data;
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = doc.filename || `document-${docId}`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch {
            setError("Unable to download document.");
        }
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return "—";
        try {
            return new Date(dateStr).toLocaleDateString("en-IN", {
                day: "2-digit", month: "short", year: "numeric"
            });
        } catch { return dateStr; }
    };

    const getInitials = (name) => {
        if (!name) return "U";
        return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
    };

    if (!session) return null;

    if (pageLoading) return (
        <div className="dash-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(v => !v)} session={session} />
            <main className="dash-main"><div className="no-case">Loading case details...</div></main>
        </div>
    );

    if (error) return (
        <div className="dash-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(v => !v)} session={session} />
            <main className="dash-main">
                <div className="case-detail-content">
                    <button className="content-back-btn" onClick={() => navigate("/cases")}>
                        <IconArrowLeft />
                        <span>Back to Cases</span>
                    </button>
                    <div className="no-case">{error}</div>
                </div>
            </main>
        </div>
    );

    return (
        <div className="dash-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(v => !v)} session={session} />

            <main className="dash-main">
                <header className="dash-topbar">
                    <div className="topbar-left">
                        <div>
                            <h1 className="topbar-title">Case Profile</h1>
                            <span className="topbar-subtitle">Overview and complete matter details</span>
                        </div>
                    </div>
                    <div className="topbar-right">
                        <UserAvatarButton session={session} />
                    </div>
                </header>

                <div className="case-detail-content fade-in">
                    <button className="content-back-btn" onClick={() => navigate("/cases")}>
                        <IconArrowLeft />
                        <span>Back to Cases</span>
                    </button>

                    <div className="profile-card">
                        <div className="profile-header">
                            <div className="profile-avatar-large">{getInitials(caseData.case_name)}</div>
                            <div className="profile-title-area">
                                <h2 className="profile-name">{caseData.case_name}</h2>
                                <p className="profile-id">Case No: {caseData.case_number}</p>
                            </div>
                            <div className="profile-action-group">
                                <button className="edit-profile-btn" onClick={() => navigate(`/cases/edit/${caseData.id}`)}>
                                    <IconEdit />
                                    <span>Edit Case</span>
                                </button>
                                <button className="btn btn-primary" onClick={handleSummarize} disabled={loadingSummary} style={{ whiteSpace: "nowrap" }}>
                                    {loadingSummary ? "⏳ Summarizing..." : "🤖 AI Summary"}
                                </button>
                            </div>
                        </div>

                        <div className="profile-details-grid">
                            <div className="detail-item">
                                <div className="detail-icon">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="3" y="4" width="18" height="16" rx="2" />
                                        <path d="M8 9h8" />
                                        <path d="M8 13h8" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="detail-label">Case Number</div>
                                    <div className="detail-value">{caseData.case_number || "—"}</div>
                                </div>
                            </div>
                            <div className="detail-item">
                                <div className="detail-icon">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                        <circle cx="12" cy="7" r="4" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="detail-label">Client</div>
                                    <div className="detail-value">{clientName}</div>
                                </div>
                            </div>
                            <div className="detail-item">
                                <div className="detail-icon">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M3 21h18" />
                                        <path d="M5 21V7l8-4 8 4v14" />
                                        <path d="M9 10h.01" />
                                        <path d="M13 10h.01" />
                                        <path d="M17 10h.01" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="detail-label">Court</div>
                                    <div className="detail-value">{caseData.court || "—"}</div>
                                </div>
                            </div>
                            <div className="detail-item">
                                <div className="detail-icon">
                                    <CalendarIcon />
                                </div>
                                <div>
                                    <div className="detail-label">Filing Date</div>
                                    <div className="detail-value">{formatDate(caseData.filing_date)}</div>
                                </div>
                            </div>
                            <div className="detail-item">
                                <div className="detail-icon">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M9 11l3 3L22 4" />
                                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="detail-label">Status</div>
                                    <div className="detail-value"><StatusBadge status={caseData.status} /></div>
                                </div>
                            </div>
                            <div className="detail-item">
                                <div className="detail-icon">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M8 6h13" />
                                        <path d="M8 12h13" />
                                        <path d="M8 18h13" />
                                        <path d="M3 6h.01" />
                                        <path d="M3 12h.01" />
                                        <path d="M3 18h.01" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="detail-label">Case Type</div>
                                    <div className="detail-value">{caseData.case_type?.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()) || "—"}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {aiSummary && (
                        <div className="ai-summary-box">
                            <div className="ai-summary-label">🤖 AI GENERATED SUMMARY</div>
                            <div className="ai-summary-text">{aiSummary}</div>
                            <div className="ai-summary-note">⚠️ AI-generated draft — verify before use.</div>
                        </div>
                    )}

                    <div className="client-cases-section">
                        <h3 className="section-title">Case Records</h3>

                    <div className="tabs">
                        {["overview", "hearings", "documents"].map(t => (
                            <div key={t} className={`tab ${tab === t ? "tab-active" : ""}`} onClick={() => setTab(t)}>{t}</div>
                        ))}
                    </div>

                    {tab === "overview" && (
                        <Card>
                            <Label>Case Type</Label>
                            <div className="notes-text" style={{ marginBottom: 12 }}>
                                {caseData.case_type?.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()) || "—"}
                            </div>
                            <Label>Current Stage</Label>
                            <div className="notes-text" style={{ marginBottom: 12 }}>
                                {caseData.current_stage?.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()) || "—"}
                            </div>
                            <Label>Case Notes</Label>
                            <div className="notes-text">{caseData.notes || "No notes added."}</div>
                        </Card>
                    )}

                    {tab === "hearings" && (
                        <div>
                            {hearings.length === 0 ? <Empty msg="No hearings recorded" /> : hearings.map(h => (
                                <Card key={h.id} style={{ marginBottom: 10 }}>
                                    <div className="hearing-header">
                                        <div className="hearing-date-mono">{formatDate(h.date)}</div>
                                        <StatusBadge status={
                                            h.outcome?.toLowerCase().includes("decided") ? "closed" :
                                            h.outcome?.toLowerCase().includes("pending") ? "pending" : "open"
                                        } />
                                    </div>
                                    <div className="hearing-grid">
                                        <div><Label>Judge</Label><div className="hearing-text">{h.judge || "—"}</div></div>
                                        <div><Label>Next Date</Label><div className="hearing-next">{formatDate(h.next_date)}</div></div>
                                    </div>
                                    <div style={{ marginTop: 8 }}>
                                        <Label>Outcome & Notes</Label>
                                        <div className="hearing-notes">{h.outcome} {h.notes ? `— ${h.notes}` : ""}</div>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}

                    {tab === "documents" && (
                        <div>
                            {docs.length === 0 ? <Empty msg="No documents uploaded" /> : docs.map(d => (
                                <Card key={d.id} style={{ marginBottom: 10 }}>
                                    <div className="doc-row">
                                        <div className="doc-left">
                                            <span className="doc-icon">📕</span>
                                            <div>
                                                <div className="doc-name">{d.filename}</div>
                                                <div className="doc-date">Uploaded: {formatDate(d.uploaded_at)}</div>
                                            </div>
                                        </div>
                                        <button
                                            className="btn btn-outline"
                                            style={{ fontSize: 11 }}
                                            onClick={() => handleDownloadDoc(d)}
                                        >
                                            Download
                                        </button>
                                    </div>
                                    {d.description && (
                                        <div style={{ marginTop: 8 }}>
                                            <Label>Description</Label>
                                            <div className="hearing-notes">{d.description}</div>
                                        </div>
                                    )}
                                </Card>
                            ))}
                        </div>
                    )}

                    </div>

                </div>
            </main>
        </div>
    );
}