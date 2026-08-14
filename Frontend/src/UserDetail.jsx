import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import Sidebar from "./components/Sidebar";
import UserAvatarButton from "./components/UserAvatarButton";
import notify from "./utils/notify";
import api from "./utils/api";
import "./css/userdetail.css";
import { validatePassword } from "./utils/passwordValidator";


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

const IconTrash = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3 6 5 6 21 6" />
        <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
        <line x1="10" y1="11" x2="10" y2="17" />
        <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
);

const IconKey = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="8" cy="15" r="4" />
        <path d="M12 15h9" />
        <path d="M18 12v6" />
        <path d="M21 12v6" />
    </svg>
);

const FIELD_LABELS = [
    { key: "name", label: "Full Name" },
    { key: "email", label: "Email Address" },
    { key: "firm_name", label: "Firm Name" },
    { key: "id", label: "User ID" },
];

function normalizeUser(payload, session) {
    const user = payload?.user || payload?.data || payload || {};

    return {
        id: user.id ?? session?.id ?? "—",
        name: user.name ?? session?.name ?? "Account Holder",
        email: user.email ?? session?.email ?? "—",
        firm_name: user.firm_name ?? session?.firm ?? "—",
        created_at: user.created_at ?? user.createdAt ?? null,
    };
}

function formatDate(value) {
    if (!value) return "—";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return "—";
    return parsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

export default function UserDetail() {
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [session] = useState(() => JSON.parse(localStorage.getItem("trialdesk_session") || "null"));
    const token = session?.token;

    useEffect(() => {
        if (!session) navigate("/", { replace: true });
    }, [session, navigate]);

    useEffect(() => {
        const fetchProfile = async () => {
            if (!token) return;

            setLoading(true);
            setError(null);

            try {
                const res = await api.get("/users/me");
                const payload = res.data.data || res.data;
                setUser(normalizeUser(payload, session));
                setLoading(false);
            } catch {
                setUser(normalizeUser({}, session));
                setError("Could not load account details.");
            }

            setLoading(false);
        };

        fetchProfile();
    }, [token, session?.id, session?.email, session?.firm, session?.name]);

    const initials = useMemo(() => {
        const source = user?.name || session?.name || session?.email || "U";
        return String(source)
            .trim()
            .split(/\s+/)
            .map((part) => part[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);
    }, [session?.email, session?.name, user?.name]);

    const handleDeleteAccount = async () => {
        if (!token) return;

        const result = await Swal.fire({
            title: "Delete account?",
            text: "This action is permanent and cannot be undone. Enter your password to confirm.",
            icon: "warning",
            input: "password",
            inputPlaceholder: "Current password",
            inputAttributes: {
                autocapitalize: "off",
                autocomplete: "current-password",
            },
            showCancelButton: true,
            confirmButtonText: "Delete Permanently",
            cancelButtonText: "Cancel",
            reverseButtons: true,
            showLoaderOnConfirm: true,
            customClass: {
                popup: "glass-swal-popup",
                title: "glass-swal-title",
                htmlContainer: "glass-swal-html",
                input: "glass-swal-input",
                confirmButton: "glass-swal-confirm",
                cancelButton: "glass-swal-cancel",
                actions: "glass-swal-actions",
                icon: "glass-swal-icon",
                validationMessage: "glass-swal-validation-message",
                backdrop: "glass-swal-backdrop",
            },
            preConfirm: (password) => {
                if (!password || !password.trim()) {
                    Swal.showValidationMessage("Password is required.");
                    return false;
                }

                return password.trim();
            },
        });

        if (!result.isConfirmed || !result.value) return;

        const password = result.value;

        try {
            await api.delete("/users/me", { data: { password } });
            localStorage.removeItem("trialdesk_session");
            localStorage.removeItem("trialdesk_token");
            notify.success("Account deleted successfully.");
            navigate("/", { replace: true });
        } catch {
            notify.error("Failed to delete account. Please check your password.");
        }
    };

    const handleChangePassword = async () => {
        if (!token) return;

        const result = await Swal.fire({
            title: "Change Password",
            html: `
                <div class="swal-password-form">
                    <div class="swal-password-row">
                        <input id="swal-old-password" type="password" class="swal2-input glass-swal-input swal-password-input" placeholder="Old password" autocomplete="current-password" />
                        <button id="swal-toggle-old-password" type="button" class="swal-password-toggle">Show</button>
                    </div>
                    <div class="swal-password-row">
                        <input id="swal-new-password" type="password" class="swal2-input glass-swal-input swal-password-input" placeholder="New password" autocomplete="new-password" />
                        <button id="swal-toggle-new-password" type="button" class="swal-password-toggle">Show</button>
                    </div>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: "Update Password",
            cancelButtonText: "Cancel",
            reverseButtons: true,
            focusConfirm: false,
            customClass: {
                popup: "glass-swal-popup",
                title: "glass-swal-title",
                htmlContainer: "glass-swal-html",
                input: "glass-swal-input",
                confirmButton: "glass-swal-confirm",
                cancelButton: "glass-swal-cancel",
                actions: "glass-swal-actions",
                icon: "glass-swal-icon",
                validationMessage: "glass-swal-validation-message",
                backdrop: "glass-swal-backdrop",
            },
            didOpen: () => {
                const bindToggle = (inputId, buttonId) => {
                    const input = document.getElementById(inputId);
                    const button = document.getElementById(buttonId);
                    if (!input || !button) return;

                    button.addEventListener("click", () => {
                        const showPassword = input.type === "password";
                        input.type = showPassword ? "text" : "password";
                        button.textContent = showPassword ? "Hide" : "Show";
                    });
                };

                bindToggle("swal-old-password", "swal-toggle-old-password");
                bindToggle("swal-new-password", "swal-toggle-new-password");
            },
            preConfirm: () => {
                const oldPassword = document.getElementById("swal-old-password")?.value?.trim();
                const newPassword = document.getElementById("swal-new-password")?.value?.trim();

                if (!oldPassword || !newPassword) {
                    Swal.showValidationMessage("Old password and new password are required.");
                    return false;
                }

                const passwordError = validatePassword(newPassword);
                if (passwordError) {
                    Swal.showValidationMessage(passwordError);
                    return false;
                }

                return { oldPassword, newPassword };
            },
            showLoaderOnConfirm: true,
            allowOutsideClick: () => !Swal.isLoading(),
        });

        if (!result.isConfirmed || !result.value) return;

        const email = user?.email || session?.email;
        if (!email) {
            notify.error("Could not determine account email.");
            return;
        }

        const oldPassword = result.value.oldPassword;
        const newPassword = result.value.newPassword;

        try {
            await api.post("/auth/change_password", {
                email,
                old_password: oldPassword,
                new_password: newPassword,
            });
            notify.success("Password updated successfully.");
        } catch (err) {
            const message = err.response?.data?.message || err.response?.data?.error || "Could not update password.";
            notify.error(message);
        }
    };

    return (
        <div className="dash-layout user-profile-layout">
            <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen((value) => !value)} session={session} />

            <main className="dash-main user-profile-main">
                <header className="dash-topbar">
                    <div className="topbar-left">
                        <div>
                            <h1 className="topbar-title">User Profile</h1>
                            <span className="topbar-subtitle">Review your account details and manage access</span>
                        </div>
                    </div>
                    <div className="topbar-right">
                        <UserAvatarButton session={session} />
                    </div>
                </header>

                <div className="user-profile-content">
                    <button className="content-back-btn" type="button" onClick={() => navigate("/dashboard")}>
                        <IconArrowLeft />
                        <span>Back to Dashboard</span>
                    </button>

                    {loading ? (
                        <div className="loading-state">Loading account details...</div>
                    ) : error ? (
                        <div className="error-state">{error}</div>
                    ) : user ? (
                        <>
                            <section className="profile-hero-card">
                                <div className="profile-hero-left">
                                    <div className="profile-avatar-large">{initials}</div>
                                    <div className="profile-hero-copy">
                                        <h2>{user.name}</h2>
                                        <p>Account overview for your TrialDesk workspace.</p>
                                    </div>
                                </div>
                                <div className="profile-hero-actions">
                                    <button className="profile-action-btn profile-action-btn--secondary" type="button" onClick={() => navigate("/profile/edit")}>
                                        <IconEdit />
                                        <span>Update Profile</span>
                                    </button>
                                    <button className="profile-action-btn profile-action-btn--secondary" type="button" onClick={handleChangePassword}>
                                        <IconKey />
                                        <span>Change Password</span>
                                    </button>
                                    <button className="profile-action-btn profile-action-btn--danger" type="button" onClick={handleDeleteAccount}>
                                        <IconTrash />
                                        <span>Delete Account</span>
                                    </button>
                                </div>
                            </section>

                            <section className="profile-details-grid">
                                {FIELD_LABELS.map((field) => (
                                    <article className="profile-detail-card" key={field.key}>
                                        <span className="profile-detail-label">{field.label}</span>
                                        <span className="profile-detail-value">
                                            {field.key === "id" ? String(user.id ?? "—") : String(user[field.key] ?? "—")}
                                        </span>
                                    </article>
                                ))}
                                <article className="profile-detail-card profile-detail-card--wide">
                                    <span className="profile-detail-label">Account Created</span>
                                    <span className="profile-detail-value">{formatDate(user.created_at)}</span>
                                </article>
                            </section>
                        </>
                    ) : null}
                </div>
            </main>
        </div>
    );
}