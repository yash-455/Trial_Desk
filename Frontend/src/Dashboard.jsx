import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import UserAvatarButton from "./components/UserAvatarButton";
import api from "./utils/api";
import "./css/dashboard.css";

// ── SVG Icons (Dashboard Specific) ──
const IconBriefcase = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
    </svg>
);
const IconCalendar = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);
const IconFile = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
    </svg>
);
const IconBot = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="10" rx="2" /><circle cx="12" cy="5" r="2" /><line x1="12" y1="7" x2="12" y2="11" />
        <circle cx="8" cy="16" r="1" fill="currentColor" /><circle cx="16" cy="16" r="1" fill="currentColor" />
    </svg>
);
const IconUserPlus = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <line x1="19" y1="8" x2="19" y2="14" />
        <line x1="16" y1="11" x2="22" y2="11" />
    </svg>
);
const IconBell = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
);
const IconPlus = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
);
const IconSearch = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);
const IconTrendUp = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" />
    </svg>
);

const formatActivityDate = (dateValue) => {
    if (!dateValue) return "-";
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return "-";
    return parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const isValidDate = (value) => {
    if (!value) return false;
    const parsed = new Date(value);
    return !Number.isNaN(parsed.getTime());
};

const normalizeArrayPayload = (response) => {
    const payload = response?.data?.data ?? response?.data ?? [];
    return Array.isArray(payload) ? payload : [];
};

const normalizeObjectPayload = (response) => {
    const payload = response?.data?.data ?? response?.data ?? {};
    return payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {};
};

const mapApiActivity = (activityPayload) => {
    return (Array.isArray(activityPayload) ? activityPayload : []).map((event, index) => {
        const rawDate = event.date || event.created_at || event.createdAt || event.updated_at || event.updatedAt || null;
        const normalizedStatus = String(event.status || "").toLowerCase();
        const isCompleted = normalizedStatus === "completed" || normalizedStatus === "closed";

        return {
            id: event.id || `activity-${index}`,
            case: event.case_name || event.case || event.case_number || "-",
            action: event.action || "Updated",
            type: event.type || "General",
            status: isCompleted ? "completed" : "upcoming",
            date: formatActivityDate(rawDate),
            dateRaw: rawDate,
        };
    });
};

const buildFallbackActivity = ({ cases, hearings }) => {
    const caseEvents = (Array.isArray(cases) ? cases : []).map((item, index) => {
        const rawDate = item.updated_at || item.updatedAt || item.created_at || item.createdAt || item.filing_date || null;
        const status = String(item.status || "").toLowerCase();
        const isCompleted = status === "closed";

        return {
            id: `case-${item.id || index}`,
            case: item.case_name || item.case_number || "-",
            action: "Case updated",
            type: "Case",
            status: isCompleted ? "completed" : "upcoming",
            date: formatActivityDate(rawDate),
            dateRaw: rawDate,
        };
    });

    const hearingEvents = (Array.isArray(hearings) ? hearings : []).map((item, index) => ({
        id: `hearing-${item.id || index}`,
        case: item.case_name || item.case_number || "-",
        action: "Hearing scheduled",
        type: "Hearing",
        status: isValidDate(item.next_date) && new Date(item.next_date) < new Date() ? "completed" : "upcoming",
        date: formatActivityDate(item.next_date),
        dateRaw: item.next_date,
    }));

    return [...caseEvents, ...hearingEvents]
        .sort((a, b) => {
            const aTime = isValidDate(a.dateRaw) ? new Date(a.dateRaw).getTime() : 0;
            const bTime = isValidDate(b.dateRaw) ? new Date(b.dateRaw).getTime() : 0;
            return bTime - aTime;
        })
        .slice(0, 5)
        .map(({ dateRaw, ...rest }) => rest);
};

export default function Dashboard() {
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [statsData, setStatsData] = useState({
        activeCases: 0,
        totalCases: 0,
        upcomingHearings: 0,
        pendingDocuments: 0,
        clients: 0,
    });
    const [recentActivity, setRecentActivity] = useState([]);
    const [dashboardLoading, setDashboardLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [showDropdown, setShowDropdown] = useState(false);
    const [allCases, setAllCases] = useState([]);
    const [allDocuments, setAllDocuments] = useState([]);
    const [upcomingHearingsList, setUpcomingHearingsList] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const searchRef = useRef(null);
    const notificationRef = useRef(null);

    // Get logged-in user
    const session = JSON.parse(localStorage.getItem("trialdesk_session") || "null");
    const token = session?.token;

    useEffect(() => {
        if (!session) {
            navigate("/", { replace: true });
        }
    }, [session, navigate]);

    useEffect(() => {
        const fetchDashboardData = async () => {
            if (!token) return;

            setDashboardLoading(true);

            try {
                const [
                    statsRes,
                    activityRes,
                    clientsRes,
                    casesRes,
                    hearingsRes,
                    docsRes,
                ] = await Promise.allSettled([
                    api.get("/dashboard/stats"),
                    api.get("/dashboard/recent-activity", { params: { limit: 5 } }),
                    api.get("/clients/get_all"),
                    api.get("/cases/get_all"),
                    api.get("/hearings/get"),
                    api.get("/docs/get_all"),
                ]);

                const statsPayload = statsRes.status === "fulfilled"
                    ? normalizeObjectPayload(statsRes.value)
                    : {};

                const activityPayload = activityRes.status === "fulfilled"
                    ? normalizeArrayPayload(activityRes.value)
                    : [];

                const clientsPayload = clientsRes.status === "fulfilled"
                    ? normalizeArrayPayload(clientsRes.value)
                    : [];

                const casesPayload = casesRes.status === "fulfilled"
                    ? normalizeArrayPayload(casesRes.value)
                    : [];

                const hearingsPayload = hearingsRes.status === "fulfilled"
                    ? normalizeArrayPayload(hearingsRes.value)
                    : [];

                const docsPayload = docsRes?.status === "fulfilled"
                    ? normalizeArrayPayload(docsRes.value)
                    : [];

                setAllCases(casesPayload);
                setAllDocuments(docsPayload);

                const clientsCountFromList = Array.isArray(clientsPayload)
                    ? clientsPayload.length
                    : 0;

                const activeCasesFromList = (Array.isArray(casesPayload) ? casesPayload : []).filter((c) => {
                    const normalized = String(c?.status || "").toLowerCase();
                    return normalized !== "closed";
                }).length;

                const totalCasesFromList = Array.isArray(casesPayload)
                    ? casesPayload.length
                    : 0;

                const upcomingHearingsData = (Array.isArray(hearingsPayload) ? hearingsPayload : []).filter((h) => {
                    if (!isValidDate(h?.next_date)) return false;
                    return new Date(h.next_date) >= new Date();
                }).sort((a, b) => new Date(a.next_date) - new Date(b.next_date));

                setUpcomingHearingsList(upcomingHearingsData);
                const upcomingHearingsFromList = upcomingHearingsData.length;

                let pendingDocumentsFromCases = 0;
                const hasPendingDocumentsInStats =
                    statsPayload.pending_documents !== undefined &&
                    statsPayload.pending_documents !== null;
                const hasPendingDocumentsCamelInStats =
                    statsPayload.pendingDocuments !== undefined &&
                    statsPayload.pendingDocuments !== null;

                if (!hasPendingDocumentsInStats && !hasPendingDocumentsCamelInStats && casesPayload.length > 0) {
                    const caseDetailResponses = await Promise.allSettled(
                        casesPayload
                            .filter((item) => item?.id)
                            .map((item) => api.get(`/cases/get/${item.id}`))
                    );

                    pendingDocumentsFromCases = caseDetailResponses.reduce((count, result) => {
                        if (result.status !== "fulfilled") return count;
                        const detailPayload = result.value?.data?.data ?? result.value?.data ?? {};
                        const documents = Array.isArray(detailPayload?.documents) ? detailPayload.documents : [];
                        return count + documents.length;
                    }, 0);
                }

                const mappedStats = {
                    activeCases: statsPayload.active_cases ?? statsPayload.activeCases ?? activeCasesFromList,
                    totalCases: statsPayload.total_cases ?? statsPayload.totalCases ?? statsPayload.active_cases ?? statsPayload.activeCases ?? totalCasesFromList,
                    upcomingHearings: statsPayload.upcoming_hearings ?? statsPayload.upcomingHearings ?? upcomingHearingsFromList,
                    pendingDocuments: statsPayload.pending_documents ?? statsPayload.pendingDocuments ?? pendingDocumentsFromCases,
                    clients:
                        statsPayload.total_clients ??
                        statsPayload.totalClients ??
                        statsPayload.clients_count ??
                        statsPayload.clientCount ??
                        statsPayload.clients ??
                        clientsCountFromList,
                };

                const mappedApiActivity = mapApiActivity(activityPayload)
                    .sort((a, b) => {
                        const aTime = isValidDate(a.dateRaw) ? new Date(a.dateRaw).getTime() : 0;
                        const bTime = isValidDate(b.dateRaw) ? new Date(b.dateRaw).getTime() : 0;
                        return bTime - aTime;
                    })
                    .slice(0, 5)
                    .map(({ dateRaw, ...rest }) => rest);

                const mappedActivity = mappedApiActivity.length > 0
                    ? mappedApiActivity
                    : buildFallbackActivity({ cases: casesPayload, hearings: hearingsPayload });

                setStatsData(mappedStats);
                setRecentActivity(mappedActivity);
            } catch (_) {
                setStatsData({
                    activeCases: 0,
                    totalCases: 0,
                    upcomingHearings: 0,
                    pendingDocuments: 0,
                    clients: 0,
                });
                setRecentActivity([]);
            }

            setDashboardLoading(false);
        };

        if (token) {
            fetchDashboardData();
        }
    }, [token]);

    // ── Close search dropdown on outside click ──
    useEffect(() => {
        const handleClick = (e) => {
            if (searchRef.current && !searchRef.current.contains(e.target)) {
                setShowDropdown(false);
            }
            if (notificationRef.current && !notificationRef.current.contains(e.target)) {
                setShowNotifications(false);
            }
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    const dropdownSuggestions = {
        cases: allCases.filter(c =>
            searchQuery && (
                (c.case_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                (c.case_name || "").toLowerCase().includes(searchQuery.toLowerCase())
            )
        ).slice(0, 5),
        documents: allDocuments.filter(d =>
            searchQuery && (
                (d.filename || d.name || "").toLowerCase().includes(searchQuery.toLowerCase())
            )
        ).slice(0, 5)
    };

    const hasSuggestions = dropdownSuggestions.cases.length > 0 || dropdownSuggestions.documents.length > 0;

    if (!session) return null;

    const stats = [
        { label: "Active Cases", value: String(statsData.activeCases), icon: IconBriefcase, color: "#D4AF37" },
        { label: "Upcoming Hearings", value: String(statsData.upcomingHearings), icon: IconCalendar, color: "#60A5FA" },
        { label: "Pending Documents", value: String(statsData.pendingDocuments), icon: IconFile, color: "#34D399" },
    ];

    const getInitials = (name) => {
        return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
    };

    return (
        <div className="dash-layout">
            <Sidebar
                isOpen={sidebarOpen}
                toggleSidebar={() => setSidebarOpen(v => !v)}
                session={session}
            />

            {/* ── MAIN CONTENT ── */}
            <main className="dash-main">
                {/* Top Bar */}
                <header className="dash-topbar">
                    <div className="topbar-left">
                        <h1 className="topbar-title">Dashboard</h1>
                        <span className="topbar-subtitle">Welcome back, {session.name}</span>
                    </div>
                    <div className="topbar-right">
                        <div className="search-bar" ref={searchRef}>
                            <span className="search-icon"><IconSearch /></span>
                            <input
                                type="text"
                                placeholder="Search cases, documents..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setShowDropdown(true);
                                }}
                                onFocus={() => setShowDropdown(true)}
                            />
                            {showDropdown && searchQuery && (
                                <div className="search-dropdown">
                                    {hasSuggestions ? (
                                        <>
                                            {dropdownSuggestions.cases.length > 0 && (
                                                <div className="dropdown-section">
                                                    <div className="dropdown-section-title">Cases</div>
                                                    {dropdownSuggestions.cases.map(c => (
                                                        <div
                                                            key={c.id}
                                                            className="search-dropdown-item"
                                                            onClick={() => {
                                                                setShowDropdown(false);
                                                                navigate(`/cases/${c.id}`);
                                                            }}
                                                        >
                                                            <span className="dropdown-item-id">{c.case_number}</span>
                                                            <span className="dropdown-item-name">{c.case_name}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            {dropdownSuggestions.documents.length > 0 && (
                                                <div className="dropdown-section">
                                                    <div className="dropdown-section-title">Documents</div>
                                                    {dropdownSuggestions.documents.map(d => (
                                                        <div
                                                            key={d.id}
                                                            className="search-dropdown-item"
                                                            onClick={() => {
                                                                setShowDropdown(false);
                                                                navigate("/documents");
                                                            }}
                                                        >
                                                            <span className="dropdown-item-name">{d.filename || d.name}</span>
                                                            <span className="dropdown-item-sub">{d.case_number || ""}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <div className="no-suggestions">No matches found for "{searchQuery}"</div>
                                    )}
                                </div>
                            )}
                        </div>
                        <div className="notification-wrapper" ref={notificationRef}>
                            <button 
                                className={`topbar-icon-btn notification-btn ${showNotifications ? 'active' : ''}`}
                                onClick={() => setShowNotifications(!showNotifications)}
                            >
                                <IconBell />
                                {upcomingHearingsList.length > 0 && <span className="notification-dot" />}
                            </button>
                            
                            {showNotifications && (
                                <div className="notification-dropdown">
                                    <div className="notification-header">
                                        <h3>Upcoming Hearings</h3>
                                        <span className="count-badge">{upcomingHearingsList.length}</span>
                                    </div>
                                    <div className="notification-body">
                                        {upcomingHearingsList.length > 0 ? (
                                            upcomingHearingsList.map((h, idx) => (
                                                <div 
                                                    key={h.id || idx} 
                                                    className="notification-item"
                                                    onClick={() => {
                                                        setShowNotifications(false);
                                                        navigate("/hearings");
                                                    }}
                                                >
                                                    <div className="noti-icon-box">
                                                        <IconCalendar />
                                                    </div>
                                                    <div className="noti-content">
                                                        <div className="noti-title">{h.case_name || "Hearing"}</div>
                                                        <div className="noti-desc">Next Date: {formatActivityDate(h.next_date)}</div>
                                                        {h.purpose && <div className="noti-purpose">{h.purpose}</div>}
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="noti-empty">
                                                <IconBell />
                                                <p>No upcoming hearings</p>
                                            </div>
                                        )}
                                    </div>
                                    <div className="notification-footer" onClick={() => navigate("/hearings")}>
                                        View All Hearings
                                    </div>
                                </div>
                            )}
                        </div>
                        <UserAvatarButton session={session} />
                    </div>
                </header>

                {/* Stats Grid */}
                <section className="stats-grid">
                    {stats.map((s, i) => (
                        <div className="stat-card" key={i}>
                            <div className="stat-icon-wrap" style={{ background: `${s.color}15`, color: s.color }}>
                                <s.icon />
                            </div>
                            <div className="stat-info">
                                <span className="stat-value">{s.value}</span>
                                <span className="stat-label">{s.label}</span>
                                {s.change ? (
                                    <span className="stat-change">
                                        <IconTrendUp />
                                        {s.change}
                                    </span>
                                ) : null}
                            </div>
                        </div>
                    ))}
                </section>

                {/* Content Grid */}
                <div className="content-grid">
                    {/* Recent Activity */}
                    <section className="activity-section">
                        <div className="section-header">
                            <h2 className="section-title">Recent Activity</h2>
                        </div>
                        <div className="activity-table-wrap">
                            <table className="activity-table">
                                <thead>
                                    <tr>
                                        <th>Case</th>
                                        <th>Action</th>
                                        <th>Type</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {dashboardLoading ? (
                                        <tr>
                                            <td colSpan="5" className="date-cell">Loading activity...</td>
                                        </tr>
                                    ) : recentActivity.length > 0 ? (
                                        recentActivity.map((row) => (
                                            <tr key={row.id}>
                                                <td className="case-name">{row.case}</td>
                                                <td>{row.action}</td>
                                                <td><span className="type-badge">{row.type}</span></td>
                                                <td className="date-cell">{row.date}</td>
                                                <td>
                                                    <span className={`status-badge ${row.status}`}>
                                                        {row.status === "completed" ? "✓ Completed" : "◷ Upcoming"}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="5" className="date-cell">No recent activity found.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Quick Actions */}
                    <section className="quick-actions-section">
                        <h2 className="section-title">Quick Actions</h2>
                        <div className="quick-actions-grid">
                            {[
                                { label: "New Case", icon: IconBriefcase, path: "/cases/add" },
                                { label: "Schedule Hearing", icon: IconCalendar, path: "/hearings/schedule" },
                                { label: "Upload Document", icon: IconFile, path: "/documents/adddocument" },
                                { label: "Add Client", icon: IconUserPlus, path: "/clients/add" },
                                { label: "Ask AI Assistant", icon: IconBot, path: "/assistant" },
                            ].map((action, i) => (
                                <button
                                    className="quick-action-card"
                                    key={i}
                                    onClick={() => action.path && navigate(action.path)}
                                >
                                    <span className="quick-action-icon"><action.icon /></span>
                                    <span className="quick-action-plus"><IconPlus /></span>
                                    <span className="quick-action-label">{action.label}</span>
                                </button>
                            ))}
                        </div>

                        {/* Firm Info Card */}
                        <div className="firm-card">
                            <div className="firm-card-header">
                                <div className="firm-avatar">{getInitials(session.firm || "TF")}</div>
                                <div>
                                    <div className="firm-name">{session.firm}</div>
                                    <div className="firm-email">{session.email}</div>
                                </div>
                            </div>
                            <div className="firm-stats">
                                <div className="firm-stat">
                                    <span className="firm-stat-value">{statsData.totalCases}</span>
                                    <span className="firm-stat-label">Cases</span>
                                </div>
                                <div className="firm-stat">
                                    <span className="firm-stat-value">{statsData.clients}</span>
                                    <span className="firm-stat-label">Clients</span>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
}