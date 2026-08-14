import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import UserAvatarButton from "./components/UserAvatarButton";
import "./css/clients.css";
import { createPortal } from "react-dom";
import notify from "./utils/notify";
import api from "./utils/api";

const normalizeList = (response) => {
    const payload = response?.data?.data ?? response?.data ?? [];
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.results)) return payload.results;
    if (Array.isArray(payload?.items)) return payload.items;
    if (Array.isArray(payload?.clients)) return payload.clients;
    return [];
};

// ── SVG Icons ──
const IconSearch = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);
const IconPlus = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
);

export default function Clients() {
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [clients, setClients] = useState([]);
    const [allClients, setAllClients] = useState([]);
    const [caseCountByClientId, setCaseCountByClientId] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showDropdown, setShowDropdown] = useState(false);
    const [openMenuId, setOpenMenuId] = useState(null);
    const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
    const searchRef = useRef(null);
    const menuRef = useRef(null);

    const session = JSON.parse(localStorage.getItem("trialdesk_session") || "null");
    const token = session?.token;

    useEffect(() => {
        if (!session) navigate("/", { replace: true });
    }, [session, navigate]);

    // ── Fetch all clients ──
    const fetchClients = async () => {
        setLoading(true);
        setError(null);
        try {
            const params = {};
            if (searchQuery) params.search = searchQuery;

            const res = await api.get("/clients/get_all", { params });
            const data = normalizeList(res);

            setClients(data);
            if (!searchQuery) setAllClients(data);
        } catch (err) {
            setError(err.response?.data?.message || "Could not connect to server.");
            setClients([]);
        }
        setLoading(false);
    };

    useEffect(() => {
        if (token) fetchClients();
    }, [searchQuery, token]);

    useEffect(() => {
        const fetchCaseCounts = async () => {
            try {
                const res = await api.get("/cases/get_all");
                const data = normalizeList(res);

                if (!data.length) {
                    setCaseCountByClientId({});
                    return;
                }

                const counts = {};
                data.forEach((item) => {
                    if (!item?.client_id) return;
                    counts[item.client_id] = (counts[item.client_id] || 0) + 1;
                });
                setCaseCountByClientId(counts);
            } catch {
                setCaseCountByClientId({});
            }
        };

        if (token) fetchCaseCounts();
    }, [token]);

    // ── Close dropdowns on outside click ──
    useEffect(() => {
        const handleClick = (e) => {
            if (searchRef.current && !searchRef.current.contains(e.target)) {
                setShowDropdown(false);
            }
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setOpenMenuId(null);
            }
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    // ── Delete client ──
    const handleDelete = async (clientId) => {
        try {
            await api.delete(`/clients/delete/${clientId}`);
            setOpenMenuId(null);
            await fetchClients();
            notify.danger("Client deleted successfully.");
        } catch (err) {
            notify.error(err.response?.data?.message || "Could not delete client.");
        }
    };

    if (!session) return null;

    const getInitials = (name) => {
        if (!name) return "U";
        return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
    };

    const dropdownSuggestions = allClients.filter((c) =>
        searchQuery
            ? c.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
              c.email?.toLowerCase().includes(searchQuery.toLowerCase())
            : true
    );

    return (
        <div className="dash-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(v => !v)} session={session} />

            <main className="dash-main">
                <header className="dash-topbar">
                    <div className="topbar-left">
                        <h1 className="topbar-title">Client Management</h1>
                        <span className="topbar-subtitle">View and manage your client database</span>
                    </div>
                    <div className="topbar-right">
                        <UserAvatarButton session={session} />
                    </div>
                </header>

                <div className="clients-content">
                    <div className="clients-toolbar">
                        <div className="toolbar-left">
                            {/* Search with dropdown */}
                            <div className="search-bar" ref={searchRef} style={{ position: "relative" }}>
                                <span className="search-icon"><IconSearch /></span>
                                <input
                                    type="text"
                                    placeholder="Search by client name or email..."
                                    value={searchQuery}
                                    onChange={(e) => { setSearchQuery(e.target.value); setShowDropdown(true); }}
                                    onFocus={() => setShowDropdown(true)}
                                />
                                {showDropdown && dropdownSuggestions.length > 0 && (
                                    <div className="search-dropdown">
                                        {dropdownSuggestions.map((c) => (
                                            <div
                                                key={c.id}
                                                className="search-dropdown-item"
                                                onMouseDown={() => { setShowDropdown(false); navigate(`/clients/${c.id}`); }}
                                            >
                                                <span className="dropdown-client-name">{c.name}</span>
                                                <span className="dropdown-client-email">{c.email}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                        <button className="new-client-btn" onClick={() => navigate("/clients/add")}>
                            <IconPlus />
                            <span>Add Client</span>
                        </button>
                    </div>

                    {/* Clients Table */}
                    <div className="clients-table-card">
                        <div className="table-responsive">
                            <table className="clients-table">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Email</th>
                                        <th>Phone</th>
                                        <th>No. of Cases</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr><td colSpan="5" className="no-results">Loading clients...</td></tr>
                                    ) : error ? (
                                        <tr><td colSpan="5" className="no-results">{error}</td></tr>
                                    ) : clients.length > 0 ? (
                                        clients.map((c) => (
                                            <tr key={c.id} onClick={() => navigate(`/clients/${c.id}`)} style={{ cursor: "pointer" }}>
                                                <td>
                                                    <div className="client-name-cell">{c.name}</div>
                                                </td>
                                                <td className="detail-cell">{c.email || "—"}</td>
                                                <td className="detail-cell">{c.phone || "—"}</td>
                                                <td className="detail-cell">{caseCountByClientId[c.id] || 0}</td>
                                                <td>
                                                    <button
                                                        className="action-dots"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            const rect = e.currentTarget.getBoundingClientRect();
                                                            setMenuPos({
                                                                top: rect.bottom + 4,
                                                                left: rect.right - 140,
                                                            });
                                                            setOpenMenuId(openMenuId === c.id ? null : c.id);
                                                        }}
                                                    >
                                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                            <circle cx="12" cy="12" r="1" /><circle cx="12" cy="5" r="1" /><circle cx="12" cy="19" r="1" />
                                                        </svg>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr><td colSpan="5" className="no-results">No clients found.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Action Menu */}
                    {openMenuId && createPortal(
                        <div
                            className="action-menu"
                            ref={menuRef}
                            style={{ position: "fixed", top: menuPos.top, left: menuPos.left, zIndex: 9999 }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                className="action-menu-item"
                                onClick={() => { setOpenMenuId(null); navigate(`/clients/edit/${openMenuId}`); }}
                            >
                                ✏️ Update
                            </button>
                            <button
                                className="action-menu-item action-menu-delete"
                                onClick={async () => {
                                    const clientId = openMenuId;
                                    setOpenMenuId(null);
                                    const confirmed = await notify.confirm({
                                        title: "Delete client?",
                                        text: "This action cannot be undone and may affect linked cases.",
                                        confirmText: "Delete client",
                                        cancelText: "Cancel",
                                    });
                                    if (!confirmed) return;
                                    await handleDelete(clientId);
                                }}
                            >
                                🗑️ Delete
                            </button>
                        </div>,
                        document.body
                    )}
                </div>
            </main>

        </div>
    );
}