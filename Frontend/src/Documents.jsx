import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import UserAvatarButton from "./components/UserAvatarButton";
import "./css/document.css";
import { createPortal } from "react-dom";
import { useRef } from "react";
import { Fragment } from "react";
import notify from "./utils/notify";
import api from "./utils/api";

const normalizeList = (response) => {
    const payload = response?.data?.data ?? response?.data ?? [];
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.results)) return payload.results;
    if (Array.isArray(payload?.items)) return payload.items;
    if (Array.isArray(payload?.cases)) return payload.cases;
    if (Array.isArray(payload?.documents)) return payload.documents;
    return [];
};

const normalizeDocumentList = (response) => {
    const payload = response?.data?.data ?? response?.data ?? [];
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.results)) return payload.results;
    if (Array.isArray(payload?.items)) return payload.items;
    if (Array.isArray(payload?.documents)) return payload.documents;
    if (Array.isArray(payload?.docs)) return payload.docs;
    if (Array.isArray(payload?.case_documents)) return payload.case_documents;
    if (Array.isArray(payload?.document_list)) return payload.document_list;
    return [];
};

const mapDocumentRow = (doc, fallbackCase = {}, idx = 0) => {
    const caseId =
        doc.case_id ??
        doc.caseId ??
        doc.case?.id ??
        fallbackCase.id ??
        fallbackCase.case_id ??
        null;

    return {
        row_id:
            doc.doc_id ||
            doc.id ||
            doc.document_id ||
            doc.documentId ||
            `${caseId || "doc"}-${idx}`,
        doc_id: doc.doc_id || doc.id || doc.document_id || doc.documentId,
        filename:
            doc.filename ||
            doc.file_name ||
            doc.name ||
            doc.original_name ||
            "Untitled document",
        uploaded_at:
            doc.uploaded_at ||
            doc.uploadedAt ||
            doc.created_at ||
            doc.createdAt ||
            doc.created ||
            null,
        description: doc.description || doc.summary || "",
        case_id: caseId,
        case_number:
            doc.case_number ||
            doc.caseNumber ||
            fallbackCase.case_number ||
            "—",
        case_name:
            doc.case_name ||
            doc.caseName ||
            fallbackCase.case_name ||
            "—",
    };
};

const IconSearch = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);

const IconFilter = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
);

const IconPlus = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
);

export default function Documents() {
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCase, setSelectedCase] = useState("All");
    const [cases, setCases] = useState([]);
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [summaryByDocId, setSummaryByDocId] = useState({});
    const [summaryLoadingId, setSummaryLoadingId] = useState(null);
    const [expandedSummaryId, setExpandedSummaryId] = useState(null);
    const [openMenuId, setOpenMenuId] = useState(null);
    const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
    const menuRef = useRef(null);

    const session = JSON.parse(localStorage.getItem("trialdesk_session") || "null");
    const token = session?.token;

    useEffect(() => {
        if (!session) navigate("/", { replace: true });
    }, [session, navigate]);

    useEffect(() => {
        const fetchDocuments = async () => {
            setLoading(true);
            setError(null);
            try {
                const [casesRes, documentsRes] = await Promise.allSettled([
                    api.get("/cases/get_all"),
                    api.get("/docs/get_all"),
                ]);

                const allCases = casesRes.status === "fulfilled" ? normalizeList(casesRes.value) : [];
                setCases(allCases);

                const caseMap = allCases.reduce((map, caseItem) => {
                    map[caseItem.id] = {
                        case_number: caseItem.case_number || "—",
                        case_name: caseItem.case_name || "—",
                    };
                    return map;
                }, {});

                const documentSource = documentsRes.status === "fulfilled" ? documentsRes.value : { data: [] };

                const dedupedDocs = new Map();
                const pushDoc = (row) => {
                    const key = String(row.doc_id || row.row_id || "");
                    if (!key) return;
                    if (!dedupedDocs.has(key)) {
                        dedupedDocs.set(key, row);
                    }
                };

                if (documentSource) {
                    const documentList = normalizeDocumentList(documentSource);
                    documentList.forEach((doc, idx) => {
                        const caseId = doc.case_id ?? doc.caseId ?? doc.case?.id ?? null;
                        const mappedCase = caseId ? { ...(caseMap[caseId] || {}), id: caseId } : {};
                        pushDoc(mapDocumentRow(doc, mappedCase, idx));
                    });
                }

                setDocuments(Array.from(dedupedDocs.values()));
            } catch {
                setError("Could not load documents.");
                setDocuments([]);
            }
            setLoading(false);
        };

        if (token) fetchDocuments();
    }, [token]);

    useEffect(() => {
        const handleClick = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setOpenMenuId(null);
            }
        };

        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    if (!session) return null;

    const getInitials = (name) => {
        if (!name) return "U";
        return name
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return "—";
        try {
            return new Date(dateStr).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            });
        } catch {
            return "—";
        }
    };

    const filteredDocuments = useMemo(() => {
        return documents.filter((d) => {
            const matchSearch =
                !searchQuery ||
                d.case_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
                d.filename.toLowerCase().includes(searchQuery.toLowerCase());

            const matchCase = selectedCase === "All" || String(d.case_id) === String(selectedCase);
            return matchSearch && matchCase;
        });
    }, [documents, searchQuery, selectedCase]);

    const handleDeleteDocument = async (doc) => {
        if (!doc?.doc_id) {
            const message = "Unable to delete: missing document ID.";
            setError(message);
            notify.error(message);
            return;
        }

        try {
            await api.delete(`/docs/delete/${doc.doc_id}`);
            setDocuments((prev) => prev.filter((d) => d.row_id !== doc.row_id));
            setError(null);
            notify.danger("Document deleted successfully.");
        } catch {
            notify.error("Failed to delete document.");
        }
    };

    const handleDownloadDocument = async (doc) => {
        if (!doc?.doc_id) {
            setError("Unable to download: missing document ID.");
            return;
        }

        try {
            const res = await api.get(`/docs/download/${doc.doc_id}`, { responseType: "blob" });
            const fileBlob = res.data;

            if (!fileBlob || fileBlob.size === 0) {
                setError("Failed to download document.");
                return;
            }

            const url = window.URL.createObjectURL(fileBlob);
            const link = document.createElement("a");
            const baseName = (doc.filename || doc.doc_id || "document").trim();
            const downloadName = baseName.toLowerCase().endsWith(".pdf") ? baseName : `${baseName}.pdf`;

            link.href = url;
            link.download = downloadName;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch {
            setError("Could not download document.");
        }
    };

    const handleSummarize = async (doc) => {
        if (summaryLoadingId === doc?.row_id) return;

        if (expandedSummaryId === doc?.row_id) {
            setExpandedSummaryId(null);
            return;
        }

        setExpandedSummaryId(doc?.row_id || null);

        if (summaryByDocId[doc?.row_id]) return;

        if (!doc?.doc_id) {
            setSummaryByDocId((p) => ({
                ...p,
                [doc.row_id]: "Unable to summarize because this document has no doc_id.",
            }));
            return;
        }

        setSummaryLoadingId(doc.row_id);

        try {
            const res = await api.get(`/query/summary/doc/${doc.doc_id}`);
            const data = res.data.data || res.data;

            const summaryText = data.ai_summary || data.summary || data.message || "No summary available for this document.";

            setSummaryByDocId((p) => ({
                ...p,
                [doc.row_id]: summaryText,
            }));
        } catch (err) {
            const errorMsg = err.response?.status ? `Failed to generate summary (${err.response.status}).` : "Failed to generate summary.";
            setSummaryByDocId((p) => ({
                ...p,
                [doc.row_id]: errorMsg,
            }));
        }

        setSummaryLoadingId(null);
    };

    const menuDocument = documents.find((d) => d.row_id === openMenuId);

    return (
        <div className="dash-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen((v) => !v)} session={session} />

            <main className="dash-main">
                <header className="dash-topbar">
                    <div className="topbar-left">
                        <h1 className="topbar-title">Documents</h1>
                        <span className="topbar-subtitle">Search, filter, download, and summarize case documents</span>
                    </div>
                    <div className="topbar-right">
                        <UserAvatarButton session={session} />
                    </div>
                </header>

                <div className="documents-content">
                    <div className="documents-toolbar">
                        <div className="toolbar-left">
                            <div className="search-bar docs-search">
                                <span className="search-icon">
                                    <IconSearch />
                                </span>
                                <input
                                    type="text"
                                    placeholder="Search by case no. or document name..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>

                            <div className="filter-group docs-filter">
                                <span className="filter-icon">
                                    <IconFilter />
                                </span>
                                <select
                                    value={selectedCase}
                                    onChange={(e) => setSelectedCase(e.target.value)}
                                    className="status-select"
                                >
                                    <option value="All">All Cases</option>
                                    {cases.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.case_number}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <button className="new-doc-btn" onClick={() => navigate("/documents/adddocument")}>
                            <IconPlus />
                            <span>Add Docs</span>
                        </button>
                    </div>

                    <div className="documents-table-card">
                        <div className="table-responsive">
                            <table className="documents-table">
                                <thead>
                                    <tr>
                                        <th>Case</th>
                                        <th>Document</th>
                                        <th>Uploaded</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="4" className="no-results">Loading documents...</td>
                                        </tr>
                                    ) : error ? (
                                        <tr>
                                            <td colSpan="4" className="no-results">{error}</td>
                                        </tr>
                                    ) : filteredDocuments.length > 0 ? (
                                        filteredDocuments.map((doc) => (
                                            <Fragment key={doc.row_id}>
                                                <tr>
                                                    <td>
                                                        <div className="doc-case-number">{doc.case_number}</div>
                                                        <div className="doc-case-name">{doc.case_name}</div>
                                                    </td>
                                                    <td>
                                                        <div className="doc-file-name">{doc.filename}</div>
                                                        {doc.description ? (
                                                            <div className="doc-file-desc">{doc.description}</div>
                                                        ) : (
                                                            <div className="doc-file-desc">No description</div>
                                                        )}
                                                    </td>
                                                    <td>{formatDate(doc.uploaded_at)}</td>
                                                    <td>
                                                        <div className="doc-actions">
                                                            <button
                                                                className="doc-summary-btn"
                                                                onClick={() => handleSummarize(doc)}
                                                                disabled={summaryLoadingId === doc.row_id}
                                                            >
                                                                {summaryLoadingId === doc.row_id
                                                                    ? "Summarizing..."
                                                                    : expandedSummaryId === doc.row_id
                                                                        ? "Hide Summary"
                                                                        : "AI Summary"}
                                                            </button>
                                                            <button
                                                                className="action-dots"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    const rect = e.currentTarget.getBoundingClientRect();
                                                                    setMenuPos({
                                                                        top: rect.bottom + 4,
                                                                        left: rect.right - 140,
                                                                    });
                                                                    setOpenMenuId(openMenuId === doc.row_id ? null : doc.row_id);
                                                                }}
                                                            >
                                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                                    <circle cx="12" cy="12" r="1" />
                                                                    <circle cx="12" cy="5" r="1" />
                                                                    <circle cx="12" cy="19" r="1" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>

                                                {expandedSummaryId === doc.row_id && (
                                                    <tr className="doc-summary-row">
                                                        <td colSpan="4">
                                                            <div className="doc-summary-panel">
                                                                <div className="doc-summary-head">
                                                                    <span className="doc-summary-title">AI Summary</span>
                                                                    <button className="doc-summary-close" onClick={() => setExpandedSummaryId(null)}>
                                                                        Close
                                                                    </button>
                                                                </div>
                                                                <div className="doc-summary-text">
                                                                    {summaryLoadingId === doc.row_id
                                                                        ? "Generating summary..."
                                                                        : summaryByDocId[doc.row_id] || "No summary available for this document."}
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </Fragment>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4" className="no-results">No documents found.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {openMenuId && createPortal(
                        <div
                            className="action-menu"
                            ref={menuRef}
                            style={{ position: "fixed", top: menuPos.top, left: menuPos.left, zIndex: 9999 }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                className="action-menu-item"
                                onClick={() => {
                                    handleDownloadDocument(menuDocument || null);
                                    setOpenMenuId(null);
                                }}
                            >
                                Download
                            </button>
                            <button
                                className="action-menu-item action-menu-delete"
                                onClick={async () => {
                                    const selectedDoc = menuDocument || null;
                                    setOpenMenuId(null);
                                    const confirmed = await notify.confirm({
                                        title: "Delete document?",
                                        text: "This action cannot be undone.",
                                        confirmText: "Delete document",
                                        cancelText: "Cancel",
                                    });
                                    if (!confirmed) return;
                                    await handleDeleteDocument(selectedDoc);
                                }}
                            >
                                Delete
                            </button>
                        </div>,
                        document.body
                    )}
                </div>
            </main>

        </div>
    );
}
