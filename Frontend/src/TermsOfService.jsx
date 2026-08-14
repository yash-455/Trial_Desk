import React from "react";
import { Link } from "react-router-dom";
import "./css/PrivacyPolicy.css";

const TermsOfService = () => {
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
          <h1>Terms of Service</h1>
          <p className="pp-hero-sub">
            By accessing or using Trial Desk you agree to be bound by these Terms. Please read
            them carefully before using our platform.
          </p>
          <p className="pp-effective-date">
            Effective: <strong>April 22, 2025</strong> &nbsp;|&nbsp; Updated: <strong>April 22, 2026</strong>
          </p>
        </section>

        <aside className="pp-toc animate-fade-in-up delay-1">
          <h2>Table of Contents</h2>
          <ol>
            <li><a href="#acceptance">Acceptance of Terms</a></li>
            <li><a href="#eligibility">Eligibility</a></li>
            <li><a href="#accounts">User Accounts</a></li>
            <li><a href="#acceptable-use">Acceptable Use</a></li>
            <li><a href="#intellectual-property">Intellectual Property</a></li>
            <li><a href="#user-content">User Content &amp; Data</a></li>
            <li><a href="#ai-features">AI Features &amp; Limitations</a></li>
            <li><a href="#termination">Termination</a></li>
            <li><a href="#disclaimers">Disclaimers &amp; Liability</a></li>
            <li><a href="#governing-law">Governing Law</a></li>
            <li><a href="#changes">Changes to Terms</a></li>
          </ol>
        </aside>

        <div className="pp-body">

          <section id="acceptance" className="pp-section animate-slide-up delay-1">
            <h2>1. Acceptance of Terms</h2>
            <p>
              By creating an account or otherwise accessing Trial Desk, you confirm that you have
              read, understood, and agree to be bound by these Terms and our{" "}
              <Link to="/privacy-policy" style={{ color: "#a78bfa" }}>Privacy Policy</Link>.
            </p>
            <p>
              If you are using the Service on behalf of an organisation, you represent that you
              have the authority to bind that organisation to these Terms.
            </p>
          </section>

          <section id="eligibility" className="pp-section animate-slide-up delay-2">
            <h2>2. Eligibility</h2>
            <ul>
              <li>Be at least <strong>18 years of age</strong>.</li>
              <li>Be a licensed legal professional, law student, or authorised support staff.</li>
              <li>Have the legal capacity to enter into a binding agreement in your jurisdiction.</li>
              <li>Not be prohibited from using the Service under applicable law.</li>
            </ul>
          </section>

          <section id="accounts" className="pp-section animate-slide-up delay-1">
            <h2>3. User Accounts</h2>
            <ul>
              <li>Provide accurate and complete information during registration and keep it updated.</li>
              <li>Maintain the confidentiality of your login credentials.</li>
              <li>You are fully responsible for all activities that occur under your account.</li>
              <li>Notify us immediately at <strong>support@trialdesk.ai</strong> if you suspect unauthorised access.</li>
              <li>Each individual may maintain only one active account.</li>
            </ul>
          </section>

          <section id="acceptable-use" className="pp-section animate-slide-up delay-2">
            <h2>4. Acceptable Use</h2>
            <p>You agree <strong>not</strong> to:</p>
            <ul>
              <li>Upload data you do not have lawful rights to use.</li>
              <li>Violate any applicable local, national, or international law.</li>
              <li>Impersonate any person or misrepresent your identity.</li>
              <li>Reverse-engineer, decompile, or extract the platform's source code.</li>
              <li>Use bots or scrapers to access or extract data.</li>
              <li>Transmit malware or otherwise interfere with the Service.</li>
            </ul>
            <div className="pp-highlight-box">
              <p>Violations may result in <strong>immediate account termination</strong> and referral to legal authorities.</p>
            </div>
          </section>

          <section id="intellectual-property" className="pp-section animate-slide-up delay-1">
            <h2>5. Intellectual Property</h2>
            <p>
              The Service, its design, software, AI models, and all content produced by Trial Desk
              are owned by us or our licensors and protected by applicable intellectual property laws.
              You receive a limited, non-exclusive, non-transferable licence to use the Service for
              your own lawful purposes only.
            </p>
            <p>
              Feedback or suggestions you provide grant us a perpetual, royalty-free licence to use
              them without obligation to you.
            </p>
          </section>

          <section id="user-content" className="pp-section animate-slide-up delay-2">
            <h2>6. User Content &amp; Data</h2>
            <p>You retain full ownership of all case files, documents, and data you upload ("User Content").</p>
            <ul>
              <li>By uploading, you grant us a limited licence to process and store it solely to provide the Service.</li>
              <li>You are responsible for ensuring you have lawful rights to upload all User Content.</li>
              <li>We do not use your User Content to train shared AI models without your explicit consent.</li>
            </ul>
          </section>

          <section id="ai-features" className="pp-section animate-slide-up delay-1">
            <h2>7. AI Features &amp; Limitations</h2>
            <ul>
              <li>AI-generated outputs are <strong>not legal advice</strong> and do not substitute qualified professional judgment.</li>
              <li>Outputs may be incomplete or inaccurate — you are responsible for verifying them before use.</li>
              <li>We make no warranty that AI outputs are accurate, complete, or fit for any legal purpose.</li>
            </ul>
            <div className="pp-highlight-box">
              <p>AI features are <strong>tools to assist</strong> legal professionals — not to replace them.</p>
            </div>
          </section>

          <section id="termination" className="pp-section animate-slide-up delay-2">
            <h2>8. Termination</h2>
            <p>
              You may close your account at any time from account settings. Your data will be deleted within 30 days.
            </p>
            <p>We may suspend or terminate your account immediately if you:</p>
            <ul>
              <li>Breach any provision of these Terms.</li>
              <li>Engage in conduct harmful to the Service, other users, or third parties.</li>
              <li>Fail to pay applicable fees.</li>
            </ul>
          </section>

          <section id="disclaimers" className="pp-section animate-slide-up delay-1">
            <h2>9. Disclaimers &amp; Limitation of Liability</h2>
            <p>
              The Service is provided <strong>"as is"</strong> without warranties of any kind. We do not warrant
              that the Service will be uninterrupted, error-free, or that AI outputs will be accurate.
              Nothing in the Service constitutes legal advice.
            </p>
            <p>
              To the maximum extent permitted by law, our total aggregate liability shall not exceed the greater
              of <strong>₹5,000</strong> or the amount you paid us in the preceding <strong>12 months</strong>.
              We are not liable for indirect, incidental, or consequential damages of any kind.
            </p>
          </section>

          <section id="governing-law" className="pp-section animate-slide-up delay-2">
            <h2>10. Governing Law</h2>
            <p>
              These Terms are governed by the laws of <strong>India</strong>. Any disputes shall be subject to
              the exclusive jurisdiction of the courts of <strong>Mumbai, Maharashtra</strong>. If any provision
              is found invalid, the remaining provisions continue in full effect.
            </p>
          </section>

          <section id="changes" className="pp-section animate-slide-up delay-1">
            <h2>11. Changes to Terms</h2>
            <ul>
              <li>We will update the "Last Updated" date when changes are made.</li>
              <li>For material changes, we will notify you at least <strong>14 days</strong> before they take effect.</li>
              <li>Continued use after the effective date constitutes acceptance of the revised Terms.</li>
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

export default TermsOfService;
