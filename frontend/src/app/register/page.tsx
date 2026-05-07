"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => response.ok && router.replace("/dashboard"))
      .catch(() => undefined);
  }, [router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Registration failed");

      router.push("/dashboard");
    } catch (error: any) {
      toast.error(error.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="card auth-card">
        <h1 className="hero-title" style={{ fontSize: 42, marginBottom: 12 }}>Create account</h1>
        <p className="feature-desc" style={{ marginBottom: 24 }}>Start a private document Q&A workspace.</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <input className="input" type="text" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="input" type="password" placeholder="Password (min 8 characters)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: "100%", justifyContent: "center", padding: "12px 20px" }}>{loading ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Creating…</> : "Create account"}</button>
        </form>
        <p style={{ marginTop: 16, color: "var(--text-muted)", fontSize: 14 }}>
          Already have an account? <Link href="/login" style={{ color: "var(--accent-purple)" }}>Sign in</Link>
        </p>
      </section>
    </main>
  );
}