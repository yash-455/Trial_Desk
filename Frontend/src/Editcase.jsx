import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.min.css";
import Sidebar from "./components/Sidebar";
import UserAvatarButton from "./components/UserAvatarButton";
import notify from "./utils/notify";
import api from "./utils/api";
import "./css/addclient.css";
import "./css/editcase.css";

const CASE_STAGES = [
    "filing", "discovery", "pre_trial", "trial",
    "verdict", "appeal", "enforcement", "closed"
];

const CASE_STATUSES = ["open", "pending", "closed"];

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

const IconSave = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
        <polyline points="17 21 17 13 7 13 7 21" />
        <polyline points="7 3 7 8 15 8" />
    </svg>
);

export default function EditCase() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [filingDate, setFilingDate] = useState(null);
    const [dateDisplay, setDateDisplay] = useState("");
    const dateInputRef = useRef(null);
    const fpInstance = useRef(null);

    const session = JSON.parse(localStorage.getItem("trialdesk_session") || "null");
    const token = session?.token;

    const [form, setForm] = useState({
        case_name: "",
        status: "open",
        current_stage: "filing",
        court: "",
        notes: "",
    });

    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (!session) navigate("/", { replace: true });
    }, [session, navigate]);

    useEffect(() => {
        const fetchCase = async () => {
            setFetching(true);
            try {
                const res = await api.get(`/cases/get/${id}`);
                const data = res.data.data || res.data;
                setForm({
                    case_name: data.case_name || "",
                    status: data.status || "open",
                    current_stage: data.current_stage || "filing",
                    court: data.court || "",
                    notes: data.notes || "",
                });
                if (data.filing_date) {
                    const d = new Date(data.filing_date);
                    setFilingDate(d);
                    setDateDisplay(d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }));
                }
            } catch (err) {
                if (err.response?.status === 404) {
                    setError("Case not found.");
                } else {
                    setError("Could not connect to server.");
                }
            }
            setFetching(false);
        };
        if (token && id) fetchCase();
    }, [id, token]);

    // ── Init flatpickr after fetching is done ──
    useEffect(() => {
        if (fetching || !dateInputRef.current) return;

        fpInstance.current = flatpickr(dateInputRef.current, {
            dateFormat: "d M Y",
            disableMobile: true,
            defaultDate: filingDate || undefined,
            onChange: (selectedDates, dateStr) => {
                setFilingDate(selectedDates[0] || null);
                setDateDisplay(dateStr);
            },
        });

        return () => {
            if (fpInstance.current) fpInstance.current.destroy();
        };
    }, [fetching]);

    const setField = (key) => (e) => {
        setForm((p) => ({ ...p, [key]: e.target.value }));
        setErrors((p) => ({ ...p, [key]: undefined }));
        setError(null);
    };

    const validate = () => {
        const errs = {};
        if (!form.case_name.trim()) errs.case_name = "Case name is required";
        if (!filingDate) errs.filing_date = "Filing date is required";
        return errs;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const errs = validate();
        if (Object.keys(errs).length) {
            setErrors(errs);
            notify.warning("Please fill all required fields.");
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const payload = {
                case_name: form.case_name,
                status: form.status,
                current_stage: form.current_stage,
                court: form.court || null,
                filing_date: filingDate ? filingDate.toISOString() : null,
                notes: form.notes || null,
            };
            const res = await api.put(`/cases/update/${id}`, payload);
            const data = res.data.data || res.data;
            if (data.message === "Case updated successfully." || res.status === 200) {
                setSuccess(true);
                notify.success("Case updated successfully.");
                setTimeout(() => navigate("/cases"), 1200);
            } else {
                const message = data.detail || data.error || "Failed to update case.";
                setError(message);
                notify.error(message);
            }
        } catch (err) {
            const message = err.response?.data?.message || "Could not connect to server.";
            setError(message);
            notify.error(message);
        }
        setLoading(false);
    };

    const getInitials = (name) => {
        if (!name) return "U";
        return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
    };

    if (!session) return null;

    if (fetching) return (
        <div className="dash-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(v => !v)} session={session} />
            <main className="dash-main"><div className="editcase-loading">Loading case details...</div></main>
        </div>
    );

    return (
        <div className="dash-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(v => !v)} session={session} />

            <main className="dash-main">
                <header className="dash-topbar">
                    <div className="topbar-left">
                        <div>
                            <h1 className="topbar-title">Update Case</h1>
                            <span className="topbar-subtitle">Edit the details of the selected legal matter</span>
                        </div>
                    </div>
                    <div className="topbar-right">
                        <UserAvatarButton session={session} />
                    </div>
                </header>

                <div className="add-client-content">
                    <button className="content-back-btn" onClick={() => navigate("/cases")}>
                        <IconArrowLeft />
                        <span>Back to Cases</span>
                    </button>

                    <div className="addclient-form-card">
                        <div className="form-header">
                            <h2>Update Case Details</h2>
                            <p>Edit the information for this legal matter.</p>
                        </div>

                        {error && <div className="error-banner">{error}</div>}
                        {success && <div className="success-banner">Case updated successfully. Redirecting...</div>}

                        <form onSubmit={handleSubmit} className="client-form">
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Case Name <span className="required-asterisk">*</span></label>
                                    <input
                                        type="text"
                                        placeholder="e.g. State vs. John Doe"
                                        value={form.case_name}
                                        onChange={setField("case_name")}
                                        className={errors.case_name ? "field-error" : ""}
                                    />
                                    {errors.case_name && <span className="field-error-msg">{errors.case_name}</span>}
                                </div>

                                <div className="form-group">
                                    <label>Court <span className="optional-tag">(Optional)</span></label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Ahmedabad Sessions Court"
                                        value={form.court}
                                        onChange={setField("court")}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Status</label>
                                    <select value={form.status} onChange={setField("status")}>
                                        {CASE_STATUSES.map((s) => (
                                            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label>Current Stage</label>
                                    <select value={form.current_stage} onChange={setField("current_stage")}>
                                        {CASE_STAGES.map((s) => (
                                            <option key={s} value={s}>{s.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label>Filing Date <span className="required-asterisk">*</span></label>
                                    <div className="fp-input-wrap">
                                        <input
                                            ref={dateInputRef}
                                            type="text"
                                            placeholder="Select filing date"
                                            value={dateDisplay}
                                            readOnly
                                            className={`fp-input ${errors.filing_date ? 'field-error' : ''}`}
                                        />
                                        <span className="fp-icon"><CalendarIcon /></span>
                                    </div>
                                    {errors.filing_date && <span className="field-error-msg">{errors.filing_date}</span>}
                                </div>

                                <div className="form-group full-width">
                                    <label>Notes <span className="optional-tag">(Optional)</span></label>
                                    <textarea
                                        placeholder="Any additional notes about the case..."
                                        value={form.notes}
                                        onChange={setField("notes")}
                                        rows={4}
                                    />
                                </div>
                            </div>

                            <div className="form-actions">
                                <button
                                    type="button"
                                    className="addclient-cancel-btn"
                                    onClick={() => navigate("/cases")}
                                    disabled={loading}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="addclient-submit-btn" disabled={loading}>
                                    <IconSave />
                                    <span>{loading ? "Saving..." : "Update Case"}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </main>
        </div>
    );
}