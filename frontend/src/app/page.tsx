"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import LoginModal from "./components/LoginModal";

export default function Home() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Check if user is already logged in
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => {
        if (res.ok) setIsLoggedIn(true);
      })
      .catch(() => undefined)
      .finally(() => setCheckingAuth(false));
  }, []);

  // This runs when user clicks "Get Started", "Try DocuMind Free", etc.
  const handleGetStarted = useCallback(() => {
    if (isLoggedIn) {
      router.push("/dashboard");
    } else {
      setShowLoginModal(true);
    }
  }, [isLoggedIn, router]);

  const handleLoginSuccess = useCallback(() => {
    setShowLoginModal(false);
    setIsLoggedIn(true);
    router.push("/dashboard");
  }, [router]);

  return (
    <main>
      {/* Login Modal */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={handleLoginSuccess}
      />

      {/* Navbar */}
      <nav className="navbar">
        <span className="navbar-logo">🧠 DocuMind AI</span>
        <div className="navbar-links">
          {checkingAuth ? null : isLoggedIn ? (
            <Link href="/dashboard" className="btn btn-primary">
              Dashboard →
            </Link>
          ) : (
            <>
              <button className="btn btn-secondary" onClick={() => setShowLoginModal(true)}>
                Sign in
              </button>
              <button className="btn btn-primary" onClick={handleGetStarted}>
                Get Started →
              </button>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section className="hero">
        <div style={{ position: "relative", zIndex: 1 }}>
          <div className="animate-fade-in">
            <span className="hero-badge">✨ Powered by RAG + Groq LLaMA</span>
          </div>

          <h1 className="hero-title animate-fade-in" style={{ animationDelay: "0.1s" }}>
            Talk to any
            <br />
            <span className="gradient-text">document using AI</span>
          </h1>

          <p className="hero-subtitle animate-fade-in" style={{ animationDelay: "0.2s" }}>
            Upload a PDF, DOCX, or TXT file → Ask questions in plain English → Get instant,
            accurate answers with exact source references.
          </p>

          <div className="hero-actions animate-fade-in" style={{ animationDelay: "0.3s" }}>
            <button
              className="btn btn-primary"
              style={{ padding: "14px 32px", fontSize: "16px" }}
              onClick={handleGetStarted}
            >
              🚀 Try DocuMind Free
            </button>
            <a href="#how-it-works" className="btn btn-secondary" style={{ padding: "14px 32px", fontSize: "16px" }}>
              See How It Works
            </a>
          </div>

          {/* Floating demo card */}
          <div
            className="card animate-float"
            style={{ maxWidth: 480, margin: "60px auto 0", textAlign: "left" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <span style={{ fontSize: 24 }}>📄</span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>research_paper.pdf</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>42 pages · 1,200 chunks indexed</div>
              </div>
              <span className="doc-card-badge badge-ready" style={{ marginLeft: "auto" }}>Ready</span>
            </div>

            <div style={{ background: "var(--bg-overlay)", borderRadius: "var(--radius-md)", padding: 14, marginBottom: 12 }}>
              <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 6 }}>You asked:</div>
              <div style={{ fontSize: 14 }}>What is the main conclusion of this paper?</div>
            </div>

            <div style={{ background: "rgba(203,166,247,0.05)", border: "1px solid rgba(203,166,247,0.2)", borderRadius: "var(--radius-md)", padding: 14 }}>
              <div style={{ fontSize: 13, color: "var(--accent-purple)", marginBottom: 6 }}>🧠 DocuMind:</div>
              <div style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                The study concludes that transformer-based models achieve 34% better accuracy on long-document tasks when using hierarchical attention mechanisms...
              </div>
              <div style={{ marginTop: 10 }}>
                <span className="source-tag">📖 Page 38</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: "100px 0", background: "var(--bg-surface)" }}>
        <div className="container">
          <h2 className="steps-title">Everything you need to <span className="gradient-text">understand any document</span></h2>
          <div className="features-grid">
            {[
              { icon: "⚡", title: "Instant Answers", desc: "Get answers in seconds, not hours of reading. Our RAG pipeline finds the most relevant sections instantly." },
              { icon: "🎯", title: "Source References", desc: "Every answer comes with exact page numbers and text excerpts so you can verify instantly." },
              { icon: "🔒", title: "Your Data is Safe", desc: "Documents are processed securely. We never use your data to train AI models." },
              { icon: "🧠", title: "Understands Context", desc: "Not just keyword search — true semantic understanding of meaning and intent." },
              { icon: "📚", title: "Any Document", desc: "Research papers, legal contracts, financial reports, textbooks — PDF, DOCX, and TXT all work." },
              { icon: "📜", title: "Chat History", desc: "Every conversation is saved. Pick up where you left off anytime." },
            ].map((f) => (
              <div key={f.title} className="feature-card">
                <div className="feature-icon">{f.icon}</div>
                <div className="feature-title">{f.title}</div>
                <div className="feature-desc">{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="steps-section">
        <div className="container">
          <h2 className="steps-title">How it <span className="gradient-text">works</span></h2>
          <div className="steps-grid">
            {[
              { n: "1", title: "Upload Your Document", desc: "Drag and drop any PDF, DOCX, or TXT file. We extract and index every word." },
              { n: "2", title: "Ask Anything", desc: "Type your question in plain English, just like talking to a person." },
              { n: "3", title: "Get Answers", desc: "AI finds the most relevant sections and gives you a precise answer with sources." },
            ].map((s) => (
              <div key={s.n} className="card step-card">
                <div className="step-number">{s.n}</div>
                <div className="feature-title" style={{ marginBottom: 8 }}>{s.title}</div>
                <div className="feature-desc">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: "80px 0", textAlign: "center", background: "var(--bg-surface)" }}>
        <div className="container">
          <h2 style={{ fontSize: 40, fontWeight: 800, marginBottom: 16 }}>
            Ready to <span className="gradient-text">talk to your documents?</span>
          </h2>
          <p style={{ color: "var(--text-secondary)", marginBottom: 32, fontSize: 18 }}>
            Free to start. No credit card required.
          </p>
          <button
            className="btn btn-primary"
            style={{ padding: "16px 40px", fontSize: 18 }}
            onClick={handleGetStarted}
          >
            🚀 Get Started Free
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: "32px 0", borderTop: "1px solid var(--border)", textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>
        <div className="container">
          <span>🧠 DocuMind AI — Built with Next.js, FastAPI, ChromaDB & Groq LLaMA</span>
        </div>
      </footer>
    </main>
  );
}
