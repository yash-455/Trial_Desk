import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.min.css";
import Sidebar from "./components/Sidebar";
import UserAvatarButton from "./components/UserAvatarButton";
import notify from "./utils/notify";
import api from "./utils/api";
import "./css/addclient.css";
import "./css/addcase.css";

const OUTCOMES = ["Adjourned", "Pending", "Arguments heard", "Decided — Plaintiff", "Decided — Defendant", "Settled", "Dismissed"];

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

export default function ScheduleHearing() {
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [cases, setCases] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [lastHearingDate, setLastHearingDate] = useState(null);
    const [nextTime, setNextTime] = useState("10:00");


    const nextDateRef = useRef(null);
    const fpNextDate = useRef(null);
    const [nextDateVal, setNextDateVal] = useState(null);
    const [nextDateDisplay, setNextDateDisplay] = useState("");

    const session = JSON.parse(localStorage.getItem("trialdesk_session") || "null");
    const token = session?.token;

    const [form, setForm] = useState({
        case_id: "",
        judge: "",
        outcome: "",
        notes: "",
    });
    const [formErrors, setFormErrors] = useState({});
    const editHearing = location.state?.editHearing || null;
    const isEditMode = Boolean(editHearing?.id);

    useEffect(() => {
        if (!session) navigate("/", { replace: true });
    }, [session, navigate]);

    useEffect(() => {
        const fetchCases = async () => {
            try {
                const res = await api.get("/cases/get_all");
                const data = res.data.data || res.data;
                if (Array.isArray(data)) setCases(data);
            } catch (_) {}
        };
        if (token) fetchCases();
    }, [token]);

    useEffect(() => {
        if (nextDateRef.current) {
            fpNextDate.current = flatpickr(nextDateRef.current, {
                dateFormat: "d M Y",
                disableMobile: true,
                onChange: (dates, str) => { setNextDateVal(dates[0] || null); setNextDateDisplay(str); },
            });
        }
        return () => { if (fpNextDate.current) fpNextDate.current.destroy(); };
    }, []);

    useEffect(() => {
        if (!isEditMode || !editHearing) return;

        const nextDate = editHearing.next_date ? new Date(editHearing.next_date) : null;
        const validNextDate = nextDate && !Number.isNaN(nextDate.getTime()) ? nextDate : null;

        setForm({
            case_id: editHearing.case_id ? String(editHearing.case_id) : "",
            judge: editHearing.judge || "",
            outcome: editHearing.outcome || "",
            notes: editHearing.notes || "",
        });
        setLastHearingDate(editHearing.date || null);
        setNextDateVal(validNextDate);
        setNextDateDisplay(validNextDate ? validNextDate.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "");

        if (validNextDate) {
            const hours = String(validNextDate.getHours()).padStart(2, "0");
            const minutes = String(validNextDate.getMinutes()).padStart(2, "0");
            setNextTime(`${hours}:${minutes}`);
            if (fpNextDate.current) fpNextDate.current.setDate(validNextDate, false, "d M Y");
        }
    }, [editHearing, isEditMode]);

    useEffect(() => {
        if (isEditMode) return;
        if (!form.case_id) {
            setLastHearingDate(null);
            setForm(p => ({ ...p, judge: "" }));
            return;
        }
        const fetchLastHearing = async () => {
            try {
                const res = await api.get(`/hearings/get?case_id=${form.case_id}`);
                const data = res.data.data || res.data;
                if (Array.isArray(data) && data.length > 0) {
                    const sorted = [...data]
                        .filter(h => h.next_date)
                        .sort((a, b) => new Date(b.next_date) - new Date(a.next_date));
                    const last = sorted[0];
                    setLastHearingDate(last ? last.next_date : null);
                    if (last?.judge) setForm(p => ({ ...p, judge: last.judge }));
                } else {
                    setLastHearingDate(null);
                    setForm(p => ({ ...p, judge: "" }));
                }
            } catch (_) { setLastHearingDate(null); }
        };
        fetchLastHearing();
    }, [form.case_id, token, isEditMode]);

    const setField = (key) => (e) => {
        setForm((p) => ({ ...p, [key]: e.target.value }));
        setFormErrors((p) => ({ ...p, [key]: undefined }));
        setError(null);
    };

    const validate = () => {
        const errs = {};
        if (!form.case_id) errs.case_id = "Case is required";
        if (!form.outcome) errs.outcome = "Outcome is required";
        if (!nextDateVal) errs.next_date = "Next date is required";
        return errs;
    };

    const combineDateTime = (date, time) => {
        if (!date || !time) return null;
        const [hours, minutes] = time.split(":").map(Number);
        const d = new Date(date);
        d.setHours(hours, minutes, 0, 0);
        return d.toISOString();
    };
    const handleSubmit = async () => {
        const errs = validate();
        if (Object.keys(errs).length) {
            setFormErrors(errs);
            notify.warning("Please fill all required hearing details.");
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const payload = {
                case_id: form.case_id,
                judge: form.judge || null,
                outcome: form.outcome,
                date: isEditMode
                    ? (editHearing.date || (lastHearingDate ? new Date(lastHearingDate).toISOString() : null))
                    : (lastHearingDate ? new Date(lastHearingDate).toISOString() : null),
                next_date: combineDateTime(nextDateVal, nextTime),
                notes: form.notes || null,
            };

            if (isEditMode) {
                const endpoints = [
                    async () => api.put(`/hearings/update/${editHearing.id}`, payload),
                    async () => api.patch(`/hearings/update/${editHearing.id}`, payload),
                    async () => api.put(`/hearings/edit/${editHearing.id}`, payload),
                    async () => api.put(`/hearings/${editHearing.id}`, payload),
                    async () => api.patch(`/hearings/${editHearing.id}`, payload),
                ];

                let updated = false;
                for (const request of endpoints) {
                    try {
                        await request();
                        updated = true;
                        break;
                    } catch {
                        continue;
                    }
                }

                if (updated) {
                    setSuccess(true);
                    notify.success("Hearing updated successfully.");
                    setTimeout(() => navigate("/hearings"), 1200);
                } else {
                    const message = "Failed to update hearing.";
                    setError(message);
                    notify.error(message);
                }
            } else {
                const res = await api.post("/hearings/add", payload);
                const data = res.data.data || res.data;
                if (res.status === 201 || data.id) {
                    setSuccess(true);
                    notify.success("Hearing scheduled successfully.");
                    setTimeout(() => navigate("/hearings"), 1200);
                } else {
                    const message = data.detail || data.error || "Failed to schedule hearing.";
                    setError(message);
                    notify.error(message);
                }
            }
        } catch (_) {
            const message = "Could not connect to server.";
            setError(message);
            notify.error(message);
        }
        setLoading(false);
    };

    const getInitials = (name) => {
        if (!name) return "U";
        return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return null;
        return new Date(dateStr).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    };

    if (!session) return null;

    return (
        <div className="dash-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(v => !v)} session={session} />

            <main className="dash-main">
                <header className="dash-topbar">
                    <div className="topbar-left">
                        <div>
                            <h1 className="topbar-title">{isEditMode ? "Update Hearing" : "Schedule Hearing"}</h1>
                            <span className="topbar-subtitle">{isEditMode ? "Modify hearing details" : "Add a new court hearing for a case"}</span>
                        </div>
                    </div>
                    <div className="topbar-right">
                        <UserAvatarButton session={session} />
                    </div>
                </header>

                <div className="add-client-content">
                    <button className="content-back-btn" onClick={() => navigate("/hearings")}>
                        <IconArrowLeft />
                        <span>Back to Hearings</span>
                    </button>

                    <div className="addclient-form-card">
                        <div className="form-header">
                            <h2>{isEditMode ? "Update Hearing" : "Schedule New Hearing"}</h2>
                            <p>{isEditMode ? "Modify the hearing details below." : "Fill in the details below to schedule a new court hearing."}</p>
                        </div>

                        {error && <div className="error-banner">{error}</div>}
                        {success && <div className="success-banner">Hearing scheduled successfully. Redirecting...</div>}

                        <form className="client-form">
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Case <span className="required-asterisk">*</span></label>
                                    <select value={form.case_id} onChange={setField("case_id")} className={formErrors.case_id ? "field-error" : ""}>
                                        <option value="">Select case</option>
                                        {cases.map((c) => (
                                            <option key={c.id} value={c.id}>{c.case_number} — {c.case_name}</option>
                                        ))}
                                    </select>
                                    {formErrors.case_id && <span className="field-error-msg">{formErrors.case_id}</span>}
                                </div>

                                <div className="form-group">
                                    <label>
                                        Judge
                                        {lastHearingDate && form.judge && (
                                            <span className="optional-tag"> (from last hearing)</span>
                                        )}
                                    </label>
                                    <input type="text" placeholder="e.g. Justice Mehta" value={form.judge} onChange={setField("judge")} />
                                </div>

                                <div className="form-group">
                                    <label>Outcome <span className="required-asterisk">*</span></label>
                                    <select value={form.outcome} onChange={setField("outcome")} className={formErrors.outcome ? "field-error" : ""}>
                                        <option value="">Select outcome</option>
                                        {OUTCOMES.map(o => <option key={o} value={o}>{o}</option>)}
                                    </select>
                                    {formErrors.outcome && <span className="field-error-msg">{formErrors.outcome}</span>}
                                </div>

                                <div className="form-group">
                                    <label>Last Hearing Date</label>
                                    <div className={`sh-last-date-box ${!lastHearingDate ? "sh-no-hearing" : ""}`}>
                                        {lastHearingDate ? formatDate(lastHearingDate) : "No previous hearing"}
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label>Next Date <span className="required-asterisk">*</span></label>
                                    <div className="fp-input-wrap">
                                        <input
                                            ref={nextDateRef}
                                            type="text"
                                            placeholder="Select next date"
                                            value={nextDateDisplay}
                                            readOnly
                                            className={`fp-input ${formErrors.next_date ? "field-error" : ""}`}
                                        />
                                        <span className="fp-icon"><CalendarIcon /></span>
                                    </div>
                                    {formErrors.next_date && <span className="field-error-msg">{formErrors.next_date}</span>}
                                </div>

                                <div className="form-group">
                                    <label>Time <span className="required-asterisk">*</span></label>
                                    <input
                                        type="time"
                                        value={nextTime}
                                        onChange={(e) => setNextTime(e.target.value)}
                                    />
                                </div>

                                <div className="form-group full-width">
                                    <label>Notes <span className="optional-tag">(Optional)</span></label>
                                    <textarea placeholder="Any additional notes about the hearing..." value={form.notes} onChange={setField("notes")} rows={4} />
                                </div>
                            </div>

                            <div className="form-actions">
                                <button
                                    type="button"
                                    className="addclient-cancel-btn"
                                    onClick={() => navigate("/hearings")}
                                    disabled={loading}
                                >
                                    Cancel
                                </button>
                                <button type="button" className="addclient-submit-btn" onClick={handleSubmit} disabled={loading}>
                                    <IconSave />
                                    <span>{loading ? (isEditMode ? "Updating..." : "Scheduling...") : (isEditMode ? "Update Hearing" : "Schedule Hearing")}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </main>
        </div>
    );
}