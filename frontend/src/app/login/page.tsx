"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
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
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Login failed");

      router.push("/dashboard");
    } catch (error: any) {
      toast.error(error.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="card auth-card">
        <h1 className="hero-title" style={{ fontSize: 42, marginBottom: 12 }}>Welcome back</h1>
        <p className="feature-desc" style={{ marginBottom: 24 }}>Sign in to your DocuMind workspace.</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: "100%", justifyContent: "center", padding: "12px 20px" }}>{loading ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Signing in…</> : "Sign in"}</button>
        </form>
        <p style={{ marginTop: 16, color: "var(--text-muted)", fontSize: 14 }}>
          New here? <Link href="/register" style={{ color: "var(--accent-purple)" }}>Create an account</Link>
        </p>
      </section>
    </main>
  );
}