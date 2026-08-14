import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "./utils/api";
import "./css/login.css";

// ── SVG Icons ──────────────────────────────────────────────────
const IconEmail = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <polyline points="2,4 12,13 22,4" />
  </svg>
);

const IconLock = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const IconEye = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const IconEyeOff = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

const IconCheck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const ScalesLogo = () => (
  <svg width="36" height="36" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="48" y="10" width="4" height="55" fill="#D4AF37" />
    <circle cx="50" cy="10" r="4" fill="#D4AF37" />
    <rect x="15" y="28" width="70" height="3" rx="1.5" fill="#D4AF37" />
    <line x1="25" y1="31" x2="22" y2="52" stroke="#D4AF37" strokeWidth="2" />
    <line x1="75" y1="31" x2="78" y2="52" stroke="#D4AF37" strokeWidth="2" />
    <path d="M10 52 Q22 58 34 52" stroke="#D4AF37" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <line x1="10" y1="52" x2="34" y2="52" stroke="#D4AF37" strokeWidth="1.5" />
    <path d="M66 52 Q78 58 90 52" stroke="#D4AF37" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <line x1="66" y1="52" x2="90" y2="52" stroke="#D4AF37" strokeWidth="1.5" />
    <ellipse cx="50" cy="68" rx="22" ry="5" fill="#D4AF37" opacity="0.9" />
    <rect x="29" y="63" width="42" height="8" rx="2" fill="#D4AF37" opacity="0.8" />
    <line x1="50" y1="63" x2="50" y2="71" stroke="#0B1320" strokeWidth="1.5" opacity="0.5" />
  </svg>
);

// ── Validation ──
function validate(fields) {
  const errs = {};
  if (!fields.email) errs.email = "Email is required";
  else if (!/\S+@\S+\.\S+/.test(fields.email)) errs.email = "Enter a valid email";
  if (!fields.password) errs.password = "Password is required";
  else if (fields.password.length < 6) errs.password = "Minimum 6 characters";
  return errs;
}

const INVALID_LOGIN_MESSAGE = "Invalid email or password.";

export default function Login() {
  const navigate = useNavigate();
  const [fields, setFields] = useState({ email: "", password: "" });
  const [loginMode, setLoginMode] = useState("user");
  const [errors, setErrors] = useState({});
  const [globalMsg, setGlobalMsg] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(false);

  const setField = (key) => (e) => {
    setFields((p) => ({ ...p, [key]: e.target.value }));
    setErrors((p) => ({ ...p, [key]: undefined }));
    setGlobalMsg(null);
  };

  const handleSubmit = async () => {
    const errs = validate(fields);
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);

    // ── LOGIN ──
    try {
      // Step 1: get token
      const loginRes = await api.post("/auth/login", {
        email: fields.email,
        password: fields.password,
      });

      const loginData = loginRes.data.data;

      if (loginData.message === "User not found" || loginData.message === "Invalid password") {
        setGlobalMsg({ type: "error", text: INVALID_LOGIN_MESSAGE });
        setLoading(false);
        return;
      }

      if (!loginData.token) {
        setGlobalMsg({ type: "error", text: loginData.error || "Login failed. Please try again." });
        setLoading(false);
        return;
      }

      const token = loginData.token;

      // Step 2: fetch full user profile using the token
      const meRes = await api.get("/users/me", {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      const meData = meRes.data?.data ?? meRes.data;
      const userRole = String(meData.role || meData.user_role || "user").toLowerCase();

      if (!meData?.id) {
        throw new Error("Failed to load user profile from /users/me");
      }

      if (loginMode === "admin" && userRole !== "admin") {
        setGlobalMsg({ type: "error", text: "This account is not an admin account." });
        setLoading(false);
        return;
      }

      // Step 3: save token + full user info to localStorage
      localStorage.setItem("trialdesk_token", token);
      localStorage.setItem(
        "trialdesk_session",
        JSON.stringify({
          id: meData.id,
          name: meData.name,
          email: meData.email,
          firm: meData.firm_name || "",
          role: userRole,
          token: token,
        })
      );

      setLoading(false);
      navigate(loginMode === "admin" ? "/admin/dashboard" : "/dashboard");

    } catch (err) {
      const isNetworkError =
        err.code === "ERR_NETWORK" ||
        err.message === "Network Error" ||
        !err.response;

      const message = isNetworkError
        ? "Unable to connect to server. Please try again later."
        : err.response?.data?.message || err.message || "Could not connect to server.";

      setGlobalMsg({ type: "error", text: message });
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => { if (e.key === "Enter") handleSubmit(); };

  return (
    <div className="page">

      {/* ── LEFT PANEL ── */}
      <div className="left-panel">
        <div className="left-bg" />
        <div className="gold-line" />
        <div className="grid-overlay" />

        <div className="courthouse-wrap">
          <svg viewBox="0 0 500 400" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", maxWidth: 520 }}>
            <polygon points="250,30 50,130 450,130" fill="#D4AF37" />
            <rect x="50" y="130" width="400" height="20" fill="#D4AF37" />
            {[90, 150, 210, 270, 330, 390].map((x, i) => (
              <rect key={i} x={x} y="150" width="22" height="200" rx="3" fill="#D4AF37" />
            ))}
            <rect x="30" y="350" width="440" height="14" rx="2" fill="#D4AF37" />
            <rect x="15" y="364" width="470" height="12" rx="2" fill="#D4AF37" />
          </svg>
        </div>

        <div className="gavel-wrap">
          <div className="gavel-head" />
          <div className="gavel-handle" />
        </div>

        <div className="left-content">
          <div className="brand-row">
            <ScalesLogo />
            <span className="brand-name">TrialDesk</span>
          </div>
          <div className="hero-title">
            Workspace<br />for Modern Law Firms
          </div>
          <div className="features">
            {["Manage Cases", "Track Hearings", "Secure Documents", "AI Legal Assistant"].map((f) => (
              <div className="feature-item" key={f}>
                <svg className="feature-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                {f}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="right-panel">
        <div className="form-card">
          <div className="auth-mode-switch" role="tablist" aria-label="Login mode">
            <button
              type="button"
              className={`auth-mode-btn ${loginMode === "user" ? "active" : ""}`}
              onClick={() => setLoginMode("user")}
            >
              User
            </button>
            <button
              type="button"
              className={`auth-mode-btn ${loginMode === "admin" ? "active" : ""}`}
              onClick={() => setLoginMode("admin")}
            >
              Admin
            </button>
          </div>

          <div className="form-title">{loginMode === "admin" ? "Admin Panel" : "Sign in to TrialDesk"}</div>

          {globalMsg && (
            <div className={globalMsg.type === "error" ? "global-error" : "global-success"}>
              {globalMsg.type === "error" ? "⚠ " : "✓ "}{globalMsg.text}
            </div>
          )}

          <div className="field-group">
            <div className="field">
              <label htmlFor="email">Email Address</label>
              <div className="input-wrap">
                <span className="input-icon"><IconEmail /></span>
                <input id="email" type="email" placeholder="demo@trialdesk.law" value={fields.email} onChange={setField("email")} className={errors.email ? "error-field" : ""} onKeyDown={handleKeyDown} />
                <span className="input-focus-line" />
              </div>
              {errors.email && <span className="error-msg">⚠ {errors.email}</span>}
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="input-wrap">
                <span className="input-icon"><IconLock /></span>
                <input id="password" type={showPass ? "text" : "password"} placeholder="Enter your password" value={fields.password} onChange={setField("password")} className={errors.password ? "error-field" : ""} onKeyDown={handleKeyDown} />
                <span className="input-focus-line" />
                <button className="eye-btn" onClick={() => setShowPass((v) => !v)} type="button" tabIndex={-1}>
                  {showPass ? <IconEyeOff /> : <IconEye />}
                </button>
              </div>
              {errors.password && <span className="error-msg">⚠ {errors.password}</span>}
            </div>
          </div>

          <div className="meta-row">
            <div className="remember-wrap" onClick={() => setRemember((v) => !v)}>
              <div className={`custom-checkbox ${remember ? "checked" : ""}`}>
                {remember && <IconCheck />}
              </div>
              <span className="remember-label">Remember me</span>
            </div>
            <button className="forgot-link" onClick={() => navigate("/forgot-password")}>Forgot password?</button>
          </div>

          <button
            className="submit-btn"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading && <span className="spinner" />}
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <div className="footer-note">
            Don&apos;t have an account? <button onClick={() => navigate("/register")}>Register</button>
          </div>

        </div>

      </div>
    </div>
  );
}
