import React from "react";
import { Link } from "react-router-dom";
import "./css/PrivacyPolicy.css";

const PrivacyPolicy = () => {
  return (
    <div className="pp-container">
      <div className="pp-orb pp-orb-1" />
      <div className="pp-orb pp-orb-2" />

      <header className="pp-header">
        <Link to="/" className="pp-logo">
          <span className="logo-icon">⚖️</span> Trial Desk
        </Link>
        <Link to="/" className="btn btn-outline pp-back-btn">← Back to Home</Link>
      </header>

      <main className="pp-main">

        <section className="pp-hero animate-fade-in-up">
          <div className="pp-hero-badge">Legal Document</div>
          <h1>Privacy Policy</h1>
          <p className="pp-hero-sub">
            Your privacy is the foundation of everything we build. This policy explains how
            Trial Desk collects, uses, and protects your information.
          </p>
          <p className="pp-effective-date">
            Effective: <strong>April 22, 2025</strong> &nbsp;|&nbsp; Updated: <strong>April 22, 2026</strong>
          </p>
        </section>

        <aside className="pp-toc animate-fade-in-up delay-1">
          <h2>Table of Contents</h2>
          <ol>
            <li><a href="#information-we-collect">Information We Collect</a></li>
            <li><a href="#how-we-use">How We Use Your Information</a></li>
            <li><a href="#data-sharing">Data Sharing &amp; Disclosure</a></li>
            <li><a href="#data-security">Data Security</a></li>
            <li><a href="#data-retention">Data Retention</a></li>
            <li><a href="#your-rights">Your Rights &amp; Choices</a></li>
            <li><a href="#cookies">Cookies &amp; Tracking</a></li>
            <li><a href="#ai-data">AI &amp; Machine Learning</a></li>
            <li><a href="#children">Children's Privacy</a></li>
            <li><a href="#changes">Changes to This Policy</a></li>
          </ol>
        </aside>

        <div className="pp-body">

          <section id="information-we-collect" className="pp-section animate-slide-up delay-1">
            <h2>1. Information We Collect</h2>
            <h3>Information You Provide</h3>
            <ul>
              <li><strong>Account:</strong> Name, email, password (hashed), and professional role.</li>
              <li><strong>Case &amp; Client Data:</strong> Cases, documents, hearing schedules, and client records you create.</li>
              <li><strong>Documents:</strong> Files you upload for AI summarisation or chat.</li>
            </ul>
            <h3>Information Collected Automatically</h3>
            <ul>
              <li><strong>Usage Data:</strong> Pages visited, features used, and session duration.</li>
              <li><strong>Device &amp; Log Data:</strong> IP address, browser type, and request timestamps.</li>
              <li><strong>AI Interaction Logs:</strong> Queries and responses, retained temporarily for quality assurance.</li>
            </ul>
          </section>

          <section id="how-we-use" className="pp-section animate-slide-up delay-2">
            <h2>2. How We Use Your Information</h2>
            <ul>
              <li>To authenticate your identity and manage your account securely.</li>
              <li>To power AI features including document summarisation and case-file chat.</li>
              <li>To send transactional notifications (OTPs, password resets, hearing reminders).</li>
              <li>To monitor platform health, debug errors, and prevent fraud.</li>
              <li>To understand aggregate usage patterns and improve features (anonymised data only).</li>
            </ul>
            <div className="pp-highlight-box">
              <p>We will <strong>never</strong> sell your data or share it with third parties for their marketing purposes.</p>
            </div>
          </section>

          <section id="data-sharing" className="pp-section animate-slide-up delay-1">
            <h2>3. Data Sharing &amp; Disclosure</h2>
            <p>We do not sell or rent your personal data. We share information only in these limited cases:</p>
            <ul>
              <li><strong>Service Providers:</strong> Trusted vendors under strict confidentiality agreements (cloud hosting, email, AI providers).</li>
              <li><strong>Legal Requirements:</strong> When required by law, court order, or government authority.</li>
              <li><strong>Business Transfers:</strong> If Trial Desk is acquired, your data transfers under the same protections.</li>
              <li><strong>With Your Consent:</strong> Any other sharing requires your explicit permission.</li>
            </ul>
          </section>

          <section id="data-security" className="pp-section animate-slide-up delay-2">
            <h2>4. Data Security</h2>
            <ul>
              <li><strong>In Transit:</strong> All communications encrypted with TLS 1.3.</li>
              <li><strong>At Rest:</strong> Sensitive data encrypted with AES-256.</li>
              <li><strong>Passwords:</strong> Hashed with bcrypt — never stored in plaintext.</li>
              <li><strong>Access Controls:</strong> Role-based access limits data to authorised personnel only.</li>
            </ul>
            <p>In the event of a data breach, we will notify affected users promptly in accordance with applicable law.</p>
          </section>

          <section id="data-retention" className="pp-section animate-slide-up delay-1">
            <h2>5. Data Retention</h2>
            <ul>
              <li><strong>Active Accounts:</strong> Retained for the lifetime of your account.</li>
              <li><strong>Deleted Accounts:</strong> Permanently purged within <strong>30 days</strong>.</li>
              <li><strong>AI Interaction Logs:</strong> Deleted automatically after <strong>90 days</strong>.</li>
              <li><strong>Uploaded Documents:</strong> Retained until you delete them or close your account.</li>
            </ul>
          </section>

          <section id="your-rights" className="pp-section animate-slide-up delay-2">
            <h2>6. Your Rights &amp; Choices</h2>
            <ul>
              <li><strong>Access:</strong> Request a copy of your personal data.</li>
              <li><strong>Correction:</strong> Update inaccurate information via your profile settings.</li>
              <li><strong>Deletion:</strong> Request deletion of your account and all associated data.</li>
              <li><strong>Portability:</strong> Request your data in a machine-readable format.</li>
              <li><strong>Withdraw Consent:</strong> Withdraw consent for optional processing at any time.</li>
            </ul>
            <p>To exercise any right, email us at <strong>privacy@trialdesk.ai</strong>. We will respond within 30 days.</p>
          </section>

          <section id="cookies" className="pp-section animate-slide-up delay-1">
            <h2>7. Cookies &amp; Tracking</h2>
            <p>We use only essential cookies:</p>
            <ul>
              <li><strong>Authentication Tokens:</strong> Secure, HttpOnly tokens to keep you signed in.</li>
              <li><strong>CSRF Tokens:</strong> Protection against cross-site request forgery.</li>
              <li><strong>Session Preferences:</strong> Storing your UI preferences.</li>
            </ul>
            <p>We do <strong>not</strong> use advertising, tracking, or third-party analytics cookies.</p>
          </section>

          <section id="ai-data" className="pp-section animate-slide-up delay-2">
            <h2>8. AI &amp; Machine Learning</h2>
            <ul>
              <li>Documents are processed through our AI pipeline solely to provide features to you.</li>
              <li>Your data is <strong>never</strong> used to train shared models without explicit consent.</li>
              <li>AI providers are under data processing agreements prohibiting them from using your data for training.</li>
              <li>AI outputs are yours to delete at any time.</li>
            </ul>
          </section>

          <section id="children" className="pp-section animate-slide-up delay-1">
            <h2>9. Children's Privacy</h2>
            <p>
              Trial Desk is a professional platform intended for adults aged <strong>18 and over</strong>. We do not
              knowingly collect data from minors. If you believe a minor has provided us with their
              information, contact us at <strong>privacy@trialdesk.ai</strong> and we will delete it promptly.
            </p>
          </section>

          <section id="changes" className="pp-section animate-slide-up delay-2">
            <h2>10. Changes to This Policy</h2>
            <ul>
              <li>We will update the "Last Updated" date at the top of this page when changes occur.</li>
              <li>For material changes, we will notify you via email or in-app notification at least <strong>14 days</strong> in advance.</li>
              <li>Continued use of the platform after the effective date constitutes acceptance.</li>
            </ul>
          </section>

        </div>
      </main>

      <footer className="pp-footer">
        <div className="pp-footer-inner">
          <span className="pp-footer-logo"><span>⚖️</span> Trial Desk</span>
          <p>© {new Date().getFullYear()} Trial Desk. All rights reserved.</p>
          <Link to="/" className="pp-footer-back">← Return to Homepage</Link>
        </div>
      </footer>
    </div>
  );
};

export default PrivacyPolicy;
