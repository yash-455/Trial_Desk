import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { getSession, isAdminSession } from "../utils/session";
import "../css/admin.css";

const IconDashboard = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
  </svg>
);
const IconUsers = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);
const IconAI = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="5" width="14" height="14" rx="3" />
    <path d="M9 9h6" />
    <path d="M9 12h6" />
    <path d="M9 15h4" />
  </svg>
);
const IconLogout = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);
const IconSun = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" />
    <line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" />
    <line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </svg>
);
const IconMoon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

const navItems = [
  { label: "Dashboard", to: "/admin/dashboard", icon: IconDashboard },
  { label: "Users", to: "/admin/users", icon: IconUsers },
  { label: "AI Management", to: "/admin/ai", icon: IconAI },
];

export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const session = useMemo(() => getSession(), []);
  const [theme, setTheme] = useState(() => localStorage.getItem("admin_theme") || "light");
  const [isCollapsed, setIsCollapsed] = useState(() => localStorage.getItem("admin_sidebar_collapsed") === "true");

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("admin_theme", next);
  };

  const toggleSidebar = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    localStorage.setItem("admin_sidebar_collapsed", next);
  };

  useEffect(() => {
    if (!session) return;
    if (!isAdminSession(session)) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate, session]);

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdminSession(session)) {
    return <Navigate to="/dashboard" replace />;
  }

  const initials = String(session?.name || session?.email || "A")
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const handleLogout = () => {
    localStorage.removeItem("trialdesk_session");
    localStorage.removeItem("trialdesk_token");
    navigate("/login");
  };

  return (
    <div className={`admin-shell ${isCollapsed ? "admin-shell--collapsed" : ""}`} data-theme={theme}>
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-main">
            <div className="admin-brand-mark">TD</div>
            {!isCollapsed && (
              <div>
                <div className="admin-brand-title">TrialDesk</div>
                <div className="admin-brand-subtitle">Admin Panel</div>
              </div>
            )}
          </div>
          <button className="admin-sidebar-toggle" type="button" onClick={toggleSidebar}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>

        <nav className="admin-nav">
          {navItems.map((item) => {
            const active = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
            return (
              <Link key={item.to} to={item.to} className={`admin-nav-item ${active ? "is-active" : ""}`}>
                <span className="admin-nav-icon"><item.icon /></span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <button className="admin-logout" type="button" onClick={handleLogout}>
          <span className="admin-nav-icon"><IconLogout /></span>
          <span>Sign Out</span>
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <div className="admin-topbar-kicker">Workspace oversight</div>
            <h1>TrialDesk Admin</h1>
          </div>
          <div className="admin-topbar-actions">
            <button
              className={`admin-theme-toggle-switch ${theme}`}
              type="button"
              onClick={toggleTheme}
              title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            >
              <span className="toggle-icon sun"><IconSun /></span>
              <span className="toggle-icon moon"><IconMoon /></span>
              <div className="toggle-thumb"></div>
            </button>

            <div className="admin-topbar-user">
              <div className="admin-user-meta">
                <span className="admin-user-name">{session?.name || "Admin"}</span>
                <span className="admin-user-email">{session?.email || ""}</span>
              </div>
              <div className="admin-avatar">{initials}</div>
            </div>
          </div>
        </header>

        <section className="admin-content">
          {children}
        </section>
      </main>
    </div>
  );
}
