import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./css/PrivacyPolicy.css";
import "./css/ContactUs.css";

const ContactUs = () => {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sent, setSent] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    /* Demo only — no real submission */
    setSent(true);
    setForm({ name: "", email: "", subject: "", message: "" });
    setTimeout(() => setSent(false), 5000);
  };

  return (
    <div className="pp-container">
      <div className="pp-orb pp-orb-1" />
      <div className="pp-orb pp-orb-2" />

      {/* Header */}
      <header className="pp-header">
        <Link to="/" className="pp-logo">
          <span className="logo-icon">⚖️</span> Trial Desk
        </Link>
        <Link to="/" className="btn btn-outline pp-back-btn">← Back to Home</Link>
      </header>

      <main className="pp-main">

        {/* Hero */}
        <section className="pp-hero animate-fade-in-up">
          <div className="pp-hero-badge">Get in Touch</div>
          <h1>Contact Us</h1>
          <p className="pp-hero-sub">
            Have a question, need help, or want to learn more about Trial Desk?
            Our team is here for you — reach out any time.
          </p>
        </section>

        {/* Contact Info Cards */}
        <div className="cu-cards animate-fade-in-up delay-1">
          <div className="cu-card">
            <div className="cu-card-icon">📍</div>
            <h3>Our Office</h3>
            <p>123 Legal Lane, Suite 400</p>
            <p>Nariman Point, Mumbai</p>
            <p>Maharashtra — 400 021, India</p>
          </div>

          <div className="cu-card">
            <div className="cu-card-icon">✉️</div>
            <h3>Email Us</h3>
            <a href="mailto:support@trialdesk.ai" className="cu-link">support@trialdesk.ai</a>
            <p className="cu-sub">General enquiries</p>
            <a href="mailto:legal@trialdesk.ai" className="cu-link">legal@trialdesk.ai</a>
            <p className="cu-sub">Legal &amp; compliance</p>
          </div>

          <div className="cu-card">
            <div className="cu-card-icon">📞</div>
            <h3>Call Us</h3>
            <a href="tel:+919876543210" className="cu-link">+91 98765 43210</a>
            <p className="cu-sub">Mon – Fri &nbsp;·&nbsp; 9 AM – 6 PM IST</p>
            <a href="tel:+911800123456" className="cu-link">1800-123-456</a>
            <p className="cu-sub">Toll-free helpline</p>
          </div>
        </div>

        {/* Office Hours Banner */}
        <div className="cu-hours animate-fade-in-up delay-2">
          <div className="cu-hours-item">
            <span className="cu-hours-label">Monday – Friday</span>
            <span className="cu-hours-value">9:00 AM – 6:00 PM IST</span>
          </div>
          <div className="cu-hours-divider" />
          <div className="cu-hours-item">
            <span className="cu-hours-label">Saturday</span>
            <span className="cu-hours-value">10:00 AM – 2:00 PM IST</span>
          </div>
          <div className="cu-hours-divider" />
          <div className="cu-hours-item">
            <span className="cu-hours-label">Sunday &amp; Holidays</span>
            <span className="cu-hours-value">Closed</span>
          </div>
        </div>

        {/* Contact Form */}
        <section className="cu-form-section animate-fade-in-up delay-1">
          <div className="cu-form-header">
            <h2>Send Us a Message</h2>
            <p>Fill in the form below and we'll get back to you within <strong>1–2 business days</strong>.</p>
          </div>

          {sent && (
            <div className="cu-success">
              ✅ &nbsp;Your message has been sent! We'll be in touch soon.
            </div>
          )}

          <form className="cu-form" onSubmit={handleSubmit} noValidate>
            <div className="cu-form-row">
              <div className="cu-form-group">
                <label htmlFor="cu-name">Full Name</label>
                <input
                  id="cu-name"
                  type="text"
                  name="name"
                  placeholder="Priya Sharma"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="cu-form-group">
                <label htmlFor="cu-email">Email Address</label>
                <input
                  id="cu-email"
                  type="email"
                  name="email"
                  placeholder="priya@lawfirm.com"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="cu-form-group">
              <label htmlFor="cu-subject">Subject</label>
              <input
                id="cu-subject"
                type="text"
                name="subject"
                placeholder="How can we help you?"
                value={form.subject}
                onChange={handleChange}
                required
              />
            </div>

            <div className="cu-form-group">
              <label htmlFor="cu-message">Message</label>
              <textarea
                id="cu-message"
                name="message"
                rows={5}
                placeholder="Describe your question or issue in detail..."
                value={form.message}
                onChange={handleChange}
                required
              />
            </div>

            <button type="submit" className="cu-submit">
              Send Message →
            </button>
          </form>
        </section>

      </main>

      {/* Footer */}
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

export default ContactUs;
