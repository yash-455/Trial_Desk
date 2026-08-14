import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { clearForgotPasswordFlow, loadForgotPasswordFlow } from "./utils/forgotPasswordApi";
import api from "./utils/api";
import "./css/resetpassword.css";
import { validatePassword } from "./utils/passwordValidator";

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

export default function ResetPassword() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const savedFlow = loadForgotPasswordFlow();
  const flow = { ...(savedFlow || {}), ...(state || {}) };
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const hasResetCredential = Boolean(flow?.otp || flow?.resetToken || flow?.verificationToken);
    if (!flow?.email) {
      navigate("/forgot-password", { replace: true });
      return;
    }
    if (!hasResetCredential) {
      navigate("/verify-otp", { replace: true, state: { email: flow.email, requestId: flow.requestId } });
    }
  }, [flow?.email, flow?.otp, flow?.requestId, flow?.resetToken, flow?.verificationToken, navigate]);

  const handleSubmit = async () => {
    const passwordError = validatePassword(password);
    if (passwordError) {
      setMsg({ type: "error", text: passwordError });
      return;
    }

    if (password !== confirmPassword) {
      setMsg({ type: "error", text: "Confirm password does not match." });
      return;
    }

    setLoading(true);
    setMsg(null);

    try {
      const response = await api.post("/auth/forgot_password/reset", {
        email: flow.email,
        otp: flow.otp,
        request_id: flow.requestId,
        requestId: flow.requestId,
        reset_token: flow.resetToken,
        resetToken: flow.resetToken,
        verification_token: flow.verificationToken,
        verificationToken: flow.verificationToken,
        new_password: password,
        newPassword: password,
        password,
        confirm_password: confirmPassword,
        confirmPassword,
      });

      const data = response.data.data || response.data;

      clearForgotPasswordFlow();
      setMsg({ type: "success", text: data.message || "Password reset successful. Redirecting to login..." });

      setTimeout(() => {
        navigate("/login");
      }, 900);
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.response?.data?.error || "Password reset failed. Please try again.";
      setMsg({
        type: "error",
        text: errorMsg,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSubmit();
  };

  return (
    <div className="page">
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
            Create a New<br />Secure Password
          </div>
          <div className="features">
            {["Strong Password Protection", "Confirm and Save", "Back to Secure Access"].map((f) => (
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

      <div className="right-panel">
        <div className="form-card">
          <div className="form-title">Reset Password</div>

          {flow?.email && (
            <p className="modal-desc" style={{ marginBottom: 20 }}>
              Resetting password for {flow.email}
            </p>
          )}

          {msg && (
            <div className={msg.type === "error" ? "global-error" : "global-success"}>
              {msg.type === "error" ? "! " : "OK "}{msg.text}
            </div>
          )}

          <div className="field-group">
            <div className="field">
              <label htmlFor="new-password">New Password</label>
              <div className="input-wrap">
                <span className="input-icon"><IconLock /></span>
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter new password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setMsg(null);
                  }}
                  onKeyDown={handleKeyDown}
                />
                <span className="input-focus-line" />
                <button className="eye-btn" onClick={() => setShowPassword((v) => !v)} type="button" tabIndex={-1}>
                  {showPassword ? <IconEyeOff /> : <IconEye />}
                </button>
              </div>
            </div>

            <div className="field">
              <label htmlFor="confirm-password">Confirm Password</label>
              <div className="input-wrap">
                <span className="input-icon"><IconLock /></span>
                <input
                  id="confirm-password"
                  type={showConfirm ? "text" : "password"}
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setMsg(null);
                  }}
                  onKeyDown={handleKeyDown}
                />
                <span className="input-focus-line" />
                <button className="eye-btn" onClick={() => setShowConfirm((v) => !v)} type="button" tabIndex={-1}>
                  {showConfirm ? <IconEyeOff /> : <IconEye />}
                </button>
              </div>
            </div>
          </div>

          <button className="submit-btn" onClick={handleSubmit} disabled={loading} style={{ marginTop: 20 }}>
            {loading ? "Resetting..." : "Reset Password"}
          </button>

          <div className="footer-note">
            Back to sign in <button onClick={() => navigate("/login")}>Login</button>
          </div>
        </div>
      </div>
    </div>
  );
}
