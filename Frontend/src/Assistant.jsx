import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import UserAvatarButton from "./components/UserAvatarButton";
import notify from "./utils/notify";
import api from "./utils/api";
import "./css/assistant.css";

// ── Icons ──
const IconSend = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <path
            fill="currentColor"
            d="M12 4l6.5 6.5-1.4 1.4L13 7.8V20h-2V7.8L6.9 11.9 5.5 10.5 12 4z"
        />
    </svg>
);
const IconBot = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
        <rect x="3" y="11" width="18" height="10" rx="2" /><circle cx="12" cy="5" r="2" /><line x1="12" y1="7" x2="12" y2="11" />
        <circle cx="8" cy="16" r="1" fill="currentColor" /><circle cx="16" cy="16" r="1" fill="currentColor" />
    </svg>
);
const IconUser = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
);
const IconFile = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
    </svg>
);
const IconPlus = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
        <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
);
const IconSearch = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);

const QUICK_PROMPTS = [
    "Summarize all my active cases",
    "List upcoming hearings",
    "Which cases are in trial stage?",
    "Show pending documents",
];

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

const mapDocumentRow = (doc, idx = 0) => ({
    ...doc,
    doc_id: doc?.doc_id || doc?.id || doc?.document_id || doc?.documentId || `doc-${idx}`,
    filename: doc?.filename || doc?.file_name || doc?.name || doc?.original_name || `Document ${idx + 1}`,
});

function TypingDots() {
    return (
        <div className="typing-dots">
            <span /><span /><span />
        </div>
    );
}

function MessageBubble({ msg }) {
    const isUser = msg.sender === "user";
    return (
        <div className={`msg-row ${isUser ? "msg-row--user" : "msg-row--ai"}`}>
            <div className={`msg-avatar ${isUser ? "msg-avatar--user" : "msg-avatar--ai"}`}>
                {isUser ? <IconUser /> : <IconBot />}
            </div>
            <div className={`msg-bubble ${isUser ? "msg-bubble--user" : "msg-bubble--ai"}`}>
                {msg.typing ? (
                    <TypingDots />
                ) : (
                    <div className="msg-text" style={{ whiteSpace: "pre-wrap" }}>{msg.text}</div>
                )}
                {!msg.typing && msg.timestamp && (
                    <div className="msg-time">{msg.timestamp}</div>
                )}
            </div>
        </div>
    );
}

const nowTime = () =>
    new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

const welcomeMessage = () => ({
    id: Date.now(),
    sender: "ai",
    text: "Hello! I'm your TrialDesk AI Assistant.\n\nI have access to all your cases, clients, hearings, and documents. Ask me anything — case summaries, hearing dates, document queries, or anything about your legal work.",
    timestamp: nowTime(),
});

const formatServerTime = (value) => {
    if (!value) return nowTime();
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return nowTime();
    return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
};

const toUiMessages = (apiMessages) => {
    if (!Array.isArray(apiMessages) || apiMessages.length === 0) return [welcomeMessage()];

    return apiMessages.map((m, i) => ({
        id: `${m.timestamp || Date.now()}-${i}`,
        sender: m.role === "user" ? "user" : "ai",
        text: m.content || "",
        timestamp: formatServerTime(m.timestamp),
    }));
};

export default function Assistant() {
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);

    // ── Chat State ──
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState([welcomeMessage()]);
    const [loading, setLoading] = useState(false);

    // ── Case & Doc Context State ──
    const [cases, setCases] = useState([]);
    const [selectedCase, setSelectedCase] = useState(null);
    const [caseDocs, setCaseDocs] = useState([]);
    const [selectedDoc, setSelectedDoc] = useState(null);
    const [mode, setMode] = useState("chat"); // "chat" | "doc"
    const [caseSearch, setCaseSearch] = useState("");

    // ── Sessions (backend) ──
    const [sessions, setSessions] = useState([]);
    const [activeSession, setActiveSession] = useState(null);
    const [openSessionMenu, setOpenSessionMenu] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);

    const authSession = JSON.parse(localStorage.getItem("trialdesk_session") || "null");
    const token = authSession?.token;

    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);
    const leftPanelRef = useRef(null);

    useEffect(() => {
        if (!authSession) navigate("/", { replace: true });
    }, [authSession, navigate]);

    useEffect(() => {
        const handlePointerDown = (event) => {
            if (!openSessionMenu) return;

            const target = event.target;
            if (!(target instanceof Element)) return;

            // Keep menu open when interacting with the menu itself or the 3-dots button.
            if (target.closest(".asst-session-menu") || target.closest(".asst-session-more")) return;

            // Close for any other click (including within the left panel).
            setOpenSessionMenu(null);
        };

        document.addEventListener("pointerdown", handlePointerDown);
        return () => document.removeEventListener("pointerdown", handlePointerDown);
    }, [openSessionMenu]);

    // ── Auto-scroll ──
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const getAuthHeaders = () => ({
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    });

    const createConversation = async (title) => {
        const res = await api.post("/conversations/create", { title });
        return res.data.data || res.data;
    };

    const fetchConversations = async () => {
        const res = await api.get("/conversations/list");
        return res.data.data || res.data;
    };

    const fetchConversationDetail = async (conversationId) => {
        const res = await api.get(`/conversations/${conversationId}`);
        return res.data.data || res.data;
    };

    const deleteConversationById = async (conversationId) => {
        await api.delete(`/conversations/${conversationId}`);
        return true;
    };

    const clearAllConversations = async () => {
        try {
            await api.delete("/conversations/clear");
            return true;
        } catch (_) {
            return false;
        }
    };


    const loadConversation = async (conversationId) => {
        try {
            const data = await fetchConversationDetail(conversationId);
            setActiveSession(data.id);
            setMessages(toUiMessages(data.messages));
            setMode("chat");
            setSelectedDoc(null);
        } catch (_) {
            setMessages([{
                id: Date.now(),
                sender: "ai",
                text: "Could not load this conversation.",
                timestamp: nowTime(),
            }]);
        }
    };

    // ── bootstrap conversations ──
    useEffect(() => {
        const bootstrap = async () => {
            if (!token) return;
            try {
                const list = await fetchConversations();

                if (Array.isArray(list) && list.length > 0) {
                    setSessions(list);
                    await loadConversation(list[0].id);
                    return;
                }

                const first = await createConversation("Session 1");
                setSessions([first]);
                setActiveSession(first.id);
                setMessages([welcomeMessage()]);
            } catch (_) {
                setMessages([{
                    id: Date.now(),
                    sender: "ai",
                    text: "Failed to initialize conversations. Please refresh or check backend.",
                    timestamp: nowTime(),
                }]);
            }
        };

        bootstrap();
    }, [token]);

    // ── Fetch cases ──
    useEffect(() => {
        const fetchCases = async () => {
            try {
                const res = await api.get("/cases/get_all");
                const data = normalizeList(res);
                setCases(data);
            } catch (_) {}
        };
        if (token) fetchCases();
    }, [token]);

    // ── Fetch docs when case selected ──
    useEffect(() => {
        if (!selectedCase) { setCaseDocs([]); setSelectedDoc(null); return; }

        const fetchCaseDetail = async () => {
            let documents = [];

            try {
                const res = await api.get(`/cases/get/${selectedCase.id}`);
                const data = res.data.data || res.data;
                documents = normalizeDocumentList({
                    data:
                        data?.documents ??
                        data?.docs ??
                        data?.documents_list ??
                        data?.attachments ??
                        data?.files ??
                        [],
                });
            } catch (_) {
                documents = [];
            }

            if (!documents.length) {
                try {
                    const res = await api.get("/docs/get", { params: { case_id: selectedCase.id } });
                    const list = normalizeDocumentList(res);
                    if (list.length) {
                        documents = list;
                    }
                } catch {
                    documents = [];
                }
            }

            const normalizedDocs = documents.map((doc, idx) => mapDocumentRow(doc, idx));
            setCaseDocs(normalizedDocs);
            setSelectedDoc((prev) => {
                if (!prev) return null;
                const stillExists = normalizedDocs.some((d) => String(d.doc_id) === String(prev.doc_id));
                return stillExists ? prev : null;
            });
        };

        fetchCaseDetail();
    }, [selectedCase, token]);

    const addMessage = (sender, text, typing = false) => {
        const msg = { id: Date.now() + Math.random(), sender, text, typing, timestamp: nowTime() };
        setMessages(prev => [...prev, msg]);
        return msg.id;
    };

    const resolveTyping = (id, text) => {
        setMessages(prev =>
            prev.map(m => m.id === id ? { ...m, text, typing: false, timestamp: nowTime() } : m)
        );
    };

    const ensureActiveConversation = async () => {
        if (activeSession) return activeSession;
        const created = await createConversation(`Session ${sessions.length + 1}`);
        setSessions(prev => [created, ...prev]);
        setActiveSession(created.id);
        return created.id;
    };

    // ── Send message ──
    const handleSend = async (overrideInput) => {
        const question = (overrideInput || input).trim();
        if (!question || loading) return;

        setInput("");
        addMessage("user", question);
        setLoading(true);

        const typingId = addMessage("ai", "", true);

        try {
            // ── Doc RAG mode: query specific document ──
            if (mode === "doc" && selectedDoc) {
                const res = await api.post("/query/query", {
                    doc_id: selectedDoc.doc_id,
                    query: question,
                });
                const data = res.data.data || res.data;
                resolveTyping(typingId, data.answer || "No answer found in the selected document.");
            } else {
                const conversationId = await ensureActiveConversation();

                const res = await api.post(`/chat/${conversationId}/message`, { question });
                const text = res.data;

                resolveTyping(typingId, text || "Sorry, I couldn't find an answer.");

                // Refresh list so most recently updated conversation appears first.
                const updatedList = await fetchConversations();
                if (Array.isArray(updatedList)) setSessions(updatedList);
            }
        } catch (_) {
            resolveTyping(typingId, "Could not connect to the server. Please check if the backend is running.");
        }

        setLoading(false);
        inputRef.current?.focus();
    };

    // ── Case summary shortcut ──
    const handleCaseSummary = async (c) => {
        setLoading(true);
        addMessage("user", `Summarize case: ${c.case_name}`);
        const typingId = addMessage("ai", "", true);
        try {
            const res = await api.get(`/query/summary/${c.id}`);
            const data = res.data.data || res.data;
            resolveTyping(typingId, data.ai_summary || "No summary available for this case.");
        } catch (_) {
            resolveTyping(typingId, "Failed to generate case summary.");
        }
        setLoading(false);
    };

    // ── New session ──
    const handleNewSession = async () => {
        try {
            // No longer forcing a delete! Just create. 
            // The Top 3 most recent will be active, and older ones read-only.
            const nextNumber = sessions.length + 1;
            const created = await createConversation(`Session ${nextNumber}`);
            
            setSessions(prev => [created, ...prev]);
            setActiveSession(created.id);
            setMessages([{
                id: Date.now(),
                sender: "ai",
                text: `New session started: Session ${nextNumber}. What would you like to work on?`,
                timestamp: nowTime(),
            }]);
            setSelectedCase(null);
            setSelectedDoc(null);
            setMode("chat");
            notify.success(`Created Session ${nextNumber}`);
        } catch (err) {
            console.error("Session Create Error:", err);
            notify.error("Could not create a new session. Please check your backend connection.");
        }
    };

    const handleOpenSession = async (sessionId) => {
        if (sessionId === activeSession) return;
        setOpenSessionMenu(null);
        await loadConversation(sessionId);
    };

    const handleDeleteSession = async (sessionId) => {
        if (actionLoading) return;

        const confirmed = await notify.confirm({
            title: "Remove this chat?",
            text: "This conversation history will be permanently deleted.",
            confirmText: "Remove",
            cancelText: "Cancel",
        });
        if (!confirmed) return;

        setActionLoading(true);
        setOpenSessionMenu(null);

        try {
            await deleteConversationById(sessionId);
            const updated = await fetchConversations();

            if (Array.isArray(updated) && updated.length > 0) {
                setSessions(updated);

                if (sessionId === activeSession) {
                    await loadConversation(updated[0].id);
                }
            } else {
                const created = await createConversation("Session 1");
                setSessions([created]);
                setActiveSession(created.id);
                setMessages([welcomeMessage()]);
                setMode("chat");
                setSelectedDoc(null);
            }

            notify.danger("Chat removed.");
        } catch (_) {
            notify.error("Could not remove this chat.");
            setMessages(prev => [...prev, {
                id: Date.now(),
                sender: "ai",
                text: "Could not remove this chat.",
                timestamp: nowTime(),
            }]);
        }

        setActionLoading(false);
    };

    const handleClearAllChats = async () => {
        if (actionLoading || sessions.length === 0) return;

        const confirmed = await notify.confirm({
            title: "Clear all chats?",
            text: "All conversations will be deleted.",
            confirmText: "Clear all",
            cancelText: "Cancel",
        });
        if (!confirmed) return;

        setActionLoading(true);
        setOpenSessionMenu(null);

        try {
            let cleared = await clearAllConversations();

            if (!cleared) {
                for (const s of sessions) {
                    await deleteConversationById(s.id);
                }
                cleared = true;
            }

            if (cleared) {
                const created = await createConversation("Session 1");
                setSessions([created]);
                setActiveSession(created.id);
                setMessages([welcomeMessage()]);
                setMode("chat");
                setSelectedCase(null);
                setSelectedDoc(null);
                notify.danger("All chats cleared.");
            }
        } catch (_) {
            notify.error("Could not clear chats right now.");
            setMessages(prev => [...prev, {
                id: Date.now(),
                sender: "ai",
                text: "Could not clear chats right now.",
                timestamp: nowTime(),
            }]);
        }

        setActionLoading(false);
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const getInitials = (name) => {
        if (!name) return "U";
        return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
    };

    const filteredCases = cases.filter(c =>
        !caseSearch ||
        c.case_name.toLowerCase().includes(caseSearch.toLowerCase()) ||
        c.case_number.toLowerCase().includes(caseSearch.toLowerCase())
    );

    const showChatSuggestions =
        mode === "chat" &&
        !loading &&
        messages.filter((m) => !m.typing).length === 1 &&
        messages[0]?.sender === "ai";

    if (!authSession) return null;

    return (
        <div className="dash-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(v => !v)} session={authSession} />

            <main className="dash-main assistant-main">
                <div className="assistant-wrapper">

                    {/* ── LEFT: Session History ── */}
                    <aside className="asst-left" ref={leftPanelRef}>
                        <div className="asst-left-header">
                            <span className="asst-left-title">Conversations</span>
                            <button className="asst-new-btn" onClick={handleNewSession}>
                                <IconPlus /> New
                            </button>
                        </div>

                        <div className="asst-sessions">
                            {sessions.map((s, index) => {
                                const isReadOnly = index >= 3;
                                return (
                                    <div key={s.id} className={`asst-session-row ${activeSession === s.id ? "active" : ""} ${isReadOnly ? "asst-readonly-item" : ""}`}>
                                        <button
                                            className={`asst-session-item ${activeSession === s.id ? "active" : ""}`}
                                            onClick={() => handleOpenSession(s.id)}
                                            title={s.title + (isReadOnly ? " (Read-Only)" : "")}
                                        >
                                            <IconBot />
                                            <span>{s.title || "New Chat"}</span>
                                            {isReadOnly && <span className="asst-readonly-tag">Read-Only</span>}
                                        </button>
                                        <button
                                            className="asst-session-more"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setOpenSessionMenu((prev) => (prev === s.id ? null : s.id));
                                            }}
                                            title="Session actions"
                                            disabled={actionLoading}
                                        >
                                            ...
                                        </button>
                                        {openSessionMenu === s.id && (
                                            <div className="asst-session-menu">
                                                <button
                                                    className="asst-session-menu-item asst-session-menu-item--danger"
                                                    onClick={() => handleDeleteSession(s.id)}
                                                    disabled={actionLoading}
                                                >
                                                    Remove chat
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <button
                            className="asst-clear-btn"
                            onClick={handleClearAllChats}
                            disabled={actionLoading || sessions.length === 0}
                        >
                            Clear All Chats
                        </button>
                    </aside>

                    {/* ── CENTER: Chat ── */}
                    <section className="asst-chat">
                        {/* Header */}
                        <div className="asst-chat-header">
                            <div className="asst-chat-header-left">
                                <div className="asst-chat-title">
                                    <IconBot />
                                    <span>AI Legal Assistant</span>
                                </div>
                                <div className="asst-mode-pills">
                                    <button
                                        className={`asst-mode-pill ${mode === "chat" ? "active" : ""}`}
                                        onClick={() => { setMode("chat"); setSelectedDoc(null); }}
                                    >
                                        Full Context
                                    </button>
                                    <button
                                        className={`asst-mode-pill ${mode === "doc" ? "active" : ""}`}
                                        onClick={() => setMode("doc")}
                                        disabled={!selectedDoc}
                                        title={!selectedDoc ? "Select a document from the right panel first" : "Query selected document"}
                                    >
                                        Document RAG
                                    </button>
                                </div>
                            </div>
                            <UserAvatarButton session={authSession} />
                        </div>

                        {/* Mode Banner */}
                        {mode === "doc" && selectedDoc && (
                            <div className="asst-doc-banner">
                                <IconFile />
                                <span>Querying: <strong>{selectedDoc.filename}</strong></span>
                                <button onClick={() => { setMode("chat"); setSelectedDoc(null); }}>✕</button>
                            </div>
                        )}

                        {/* Messages */}
                        <div className="asst-messages">
                            {messages.map(msg => (
                                <MessageBubble key={msg.id} msg={msg} />
                            ))}
                            {showChatSuggestions && (
                                <div className="asst-chat-suggestions">
                                    <div className="asst-chat-suggestions-label">Suggestions</div>
                                    <div className="asst-chat-suggestions-list">
                                        {QUICK_PROMPTS.map((prompt, i) => (
                                            <button
                                                key={i}
                                                className="asst-chat-suggestion-chip"
                                                onClick={() => handleSend(prompt)}
                                            >
                                                {prompt}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area (Conditionally Read-Only) */}
                        {(() => {
                            const currentIdx = sessions.findIndex(s => s.id === activeSession);
                            const isReadOnly = currentIdx >= 3;
                            
                            return (
                                <div className={`asst-input-area ${isReadOnly ? "asst-input-area--disabled" : ""}`}>
                                    {isReadOnly && (
                                        <div className="asst-readonly-banner">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                            </svg>
                                            <span>This conversation is read-only as it exceeds your active memory limit of 3 sessions.</span>
                                        </div>
                                    )}
                                    <div className="asst-input-wrap">
                                        <textarea
                                            ref={inputRef}
                                            className="asst-input"
                                            rows={1}
                                            placeholder={
                                                isReadOnly 
                                                    ? "Conversation Archived (Read-Only)"
                                                    : mode === "doc" && selectedDoc
                                                        ? `Ask about "${selectedDoc.filename}"...`
                                                        : "Ask anything about your cases, hearings, clients..."
                                            }
                                            value={input}
                                            onChange={e => setInput(e.target.value)}
                                            onKeyDown={handleKeyDown}
                                            disabled={loading || isReadOnly}
                                        />
                                        <button
                                            className="asst-send-btn"
                                            onClick={() => handleSend()}
                                            disabled={loading || !input.trim() || isReadOnly}
                                        >
                                            <IconSend />
                                        </button>
                                    </div>
                                    {!isReadOnly && (
                                        <div className="asst-input-hint">
                                            Press Enter to send · Shift+Enter for new line ·
                                            {mode === "doc" ? " Document RAG mode active" : " Full database context active"}
                                        </div>
                                    )}
                                </div>
                            );
                        })()}
                    </section>

                    {/* ── RIGHT: Case & Doc Context ── */}
                    <aside className="asst-right">
                        <div className="asst-section-label" style={{ marginBottom: 12 }}>Case Context</div>

                        {/* Case Search */}
                        <div className="asst-case-search">
                            <IconSearch />
                            <input
                                type="text"
                                placeholder="Search cases..."
                                value={caseSearch}
                                onChange={e => setCaseSearch(e.target.value)}
                            />
                        </div>

                        {/* Case List */}
                        <div className="asst-case-list">
                            {filteredCases.length === 0 ? (
                                <div className="asst-empty">No cases found</div>
                            ) : filteredCases.map(c => (
                                <div
                                    key={c.id}
                                    className={`asst-case-item ${selectedCase?.id === c.id ? "active" : ""}`}
                                    onClick={() => setSelectedCase(selectedCase?.id === c.id ? null : c)}
                                >
                                    <div className="asst-case-item-top">
                                        <span className="asst-case-number">{c.case_number}</span>
                                        <span className={`asst-case-status asst-case-status--${c.status}`}>
                                            {c.status}
                                        </span>
                                    </div>
                                    <div className="asst-case-name">{c.case_name}</div>
                                    {selectedCase?.id === c.id && (
                                        <button
                                            className="asst-summarize-btn"
                                            onClick={(e) => { e.stopPropagation(); handleCaseSummary(c); }}
                                            disabled={loading}
                                        >
                                            🤖 AI Summary
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Documents for selected case */}
                        {selectedCase && (
                            <>
                                <div className="asst-section-label" style={{ margin: "16px 0 10px" }}>
                                    <IconFile /> Documents
                                </div>
                                <div className="asst-doc-list">
                                    {caseDocs.length === 0 ? (
                                        <div className="asst-empty">No documents for this case</div>
                                    ) : caseDocs.map((doc, i) => (
                                        <div
                                            key={doc.doc_id || i}
                                            className={`asst-doc-item ${selectedDoc?.doc_id === doc.doc_id ? "active" : ""}`}
                                            onClick={() => {
                                                if (selectedDoc?.doc_id === doc.doc_id) {
                                                    setSelectedDoc(null);
                                                    setMode("chat");
                                                } else {
                                                    setSelectedDoc(doc);
                                                    setMode("doc");
                                                }
                                            }}
                                        >
                                            <IconFile />
                                            <div className="asst-doc-info">
                                                <span className="asst-doc-name">{doc.filename}</span>
                                                <span className="asst-doc-hint">
                                                    {selectedDoc?.doc_id === doc.doc_id ? "Active for RAG" : "Click to query"}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </aside>

                </div>
            </main>
        </div>
    );
}
