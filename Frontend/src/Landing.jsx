import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import "./css/Landing.css";

/* ── Scroll-reveal hook ─────────────────────────────────────
   Adds .visible to every .scroll-reveal element as it enters
   the viewport, triggering the CSS pop-in animation.
──────────────────────────────────────────────────────────── */
function useScrollReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target); // fire once
          }
        });
      },
      { threshold: 0.15 }
    );
    document.querySelectorAll(".scroll-reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

const Landing = () => {
  useScrollReveal();

  return (
    <div className="landing-container">
      {/* Ambient Background Orbs */}
      <div className="landing-orb landing-orb-1" />
      <div className="landing-orb landing-orb-2" />
      <div className="landing-orb landing-orb-3" />
      <div className="landing-orb landing-orb-4" />
      <div className="landing-orb landing-orb-5" />

      {/* ── Header ── */}
      <header className="landing-header">
        <div className="logo">
          <span className="logo-icon">⚖️</span> Trial Desk
        </div>
        <div className="header-actions">
          <Link to="/login"    className="btn btn-outline">Login</Link>
          <Link to="/register" className="btn btn-primary">Register</Link>
        </div>
      </header>

      <main className="landing-main">

        {/* ── 1. Hero ── */}
        <section className="hero-section">
          <div className="hero-badge animate-fade-in-up">✦ AI-Powered Legal Platform</div>
          <h1 className="animate-fade-in-up delay-1">Your Intelligent Legal Companion</h1>
          <p className="subtitle animate-fade-in-up delay-2">
            Streamline your legal practice with an advanced digital assistant. Manage records,
            summarize lengthy documents, and chat securely with your case files using our personalized AI.
          </p>
          <div className="hero-buttons animate-fade-in-up delay-3">
            <Link to="/register" className="btn btn-large">Get Started Now</Link>
            <Link to="/login"    className="btn btn-outline btn-large-outline">Sign In →</Link>
          </div>
        </section>


        {/* ── 3. Features ── */}
        <section className="features-section">
          <h2 className="scroll-reveal">Everything you need to win your case</h2>
          <div className="features-grid">
            {[
              { title: "Digital Record Keeping", icon: "",
                desc: "Keep a pristine, organized record of all your cases, associated documents, and upcoming hearing schedules in one unified dashboard." },
              { title: "Document Summarization", icon: "",
                desc: "Save hours of reading. Instantly generate highly accurate, concise summaries of lengthy legal documents, contracts, and case files." },
              { title: "Personalized AI Assistant", icon: "",
                desc: "Experience the power of RAG technology. Chat directly with your uploaded case data to find precedents, extract facts, and build arguments faster." },
            ].map((f, i) => (
              <div key={i} className={`feature-card scroll-reveal sr-delay-${i + 1}`}>
                <div className="feature-header">
                  <div className="feature-icon-wrap">{f.icon}</div>
                  <h3>{f.title}</h3>
                </div>
                <div className="feature-details">
                  <div className="feature-details-inner">
                    <p>{f.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── 4. How It Works ── */}
        <section className="how-section">
          <h2 className="scroll-reveal">How It Works</h2>
          <p className="how-subtitle scroll-reveal sr-delay-1">Up and running in three simple steps</p>
          <div className="how-grid">
            {[
              { step: "01", icon: "", title: "Create Your Account",
                desc: "Register in seconds. No credit card required. Instantly access your secure, private workspace." },
              { step: "02", icon: "", title: "Upload Your Cases & Docs",
                desc: "Import case files, client records, and legal documents. Our system organises everything automatically." },
              { step: "03", icon: "", title: "Let AI Do the Heavy Lifting",
                desc: "Get instant summaries, intelligent answers, and proactive hearing reminders — all powered by your own data." },
            ].map((item, i) => (
              <div key={i} className={`how-card scroll-reveal sr-delay-${i + 1}`}>
                <div className="how-step-num">{item.step}</div>
                <div className="how-icon">{item.icon}</div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
                {i < 2 && <div className="how-connector" />}
              </div>
            ))}
          </div>
        </section>

        {/* ── 5. Testimonials ── */}
        <section className="testimonials-section">
          <h2 className="scroll-reveal">Trusted by Legal Professionals</h2>
          <div className="testimonials-grid">
            {[
              { quote: "LegalAssist AI cut my document review time by 70%. The AI summaries are incredibly accurate and save me hours every week.",
                name: "Priya Sharma", role: "Senior Advocate, Mumbai High Court", avatar: "PS" },
              { quote: "The case-file chat feature is a game changer. I can ask questions about a 300-page contract and get pinpoint answers in seconds.",
                name: "Arjun Mehta", role: "Corporate Counsel, Bangalore", avatar: "AM" },
              { quote: "Finally a tool built for Indian legal practice. The hearing scheduler alone has prevented two missed dates for my firm.",
                name: "Riya Nair", role: "Partner, Nair & Associates", avatar: "RN" },
            ].map((t, i) => (
              <div key={i} className={`testimonial-card scroll-reveal sr-delay-${i + 1}`}>
                <div className="testimonial-quote-icon">"</div>
                <p className="testimonial-text">{t.quote}</p>
                <div className="testimonial-author">
                  <div className="testimonial-avatar">{t.avatar}</div>
                  <div>
                    <div className="testimonial-name">{t.name}</div>
                    <div className="testimonial-role">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── 6. Final CTA Banner ── */}
        <section className="cta-banner scroll-reveal">
          {/* Title — slides up on hover (mirrors .feature-header) */}
          <div className="cta-title">
            <h2>Ready to Transform Your Practice?</h2>
          </div>
          {/* Details — fades in on hover (mirrors .feature-details) */}
          <div className="cta-reveal">
            <p>Join thousands of legal professionals who already work smarter with LegalAssist AI.</p>
            <div className="cta-buttons">
              <Link to="/register" className="btn btn-large">Start for Free</Link>
              <Link to="/login"    className="btn btn-outline">Sign In</Link>
            </div>
          </div>
        </section>

      </main>

      {/* ── Footer ── */}
      <footer className="landing-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <span className="logo-icon">⚖️</span> Trial Desk
            <p className="copyright">&copy; {new Date().getFullYear()} All rights reserved.</p>
          </div>
          <div className="footer-links">
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/terms-of-service">Terms of Service</Link>
            <Link to="/contact">Contact Us</Link>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default Landing;