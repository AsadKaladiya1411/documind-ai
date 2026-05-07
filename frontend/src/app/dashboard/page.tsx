"use client";
import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import toast from "react-hot-toast";

interface Document {
  docId: string;
  fileName: string;
  totalPages?: number;
  totalChunks?: number;
  status: "queued" | "processing" | "ready" | "error";
  errorMessage?: string;
  createdAt: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState("Account");

  const loadDocuments = useCallback(async () => {
    const response = await fetch("/api/documents", { cache: "no-store" });
    if (response.status === 401) {
      router.replace("/login");
      return;
    }

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to load documents");
    setDocuments(data.documents || []);
  }, [router]);

  const loadUser = useCallback(async () => {
    const response = await fetch("/api/auth/me", { cache: "no-store" });
    if (response.status === 401) {
      router.replace("/login");
      return;
    }

    const data = await response.json();
    if (response.ok && data.user?.name) {
      setUserName(data.user.name);
    }
  }, [router]);

  useEffect(() => {
    Promise.all([loadDocuments(), loadUser()]).finally(() => setLoading(false));
  }, [loadDocuments, loadUser]);

  // Poll only when there are processing/queued documents
  useEffect(() => {
    const hasProcessing = documents.some((d) => d.status === "queued" || d.status === "processing");
    if (!hasProcessing) return;

    const interval = window.setInterval(() => {
      loadDocuments().catch(() => undefined);
    }, 4000);
    return () => window.clearInterval(interval);
  }, [documents, loadDocuments]);

  const deleteDocument = useCallback(async (docId: string, fileName: string) => {
    if (!confirm(`Delete "${fileName}"? This cannot be undone.`)) return;

    try {
      const res = await fetch(`/api/documents?docId=${docId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Delete failed");
      }
      setDocuments((prev) => prev.filter((d) => d.docId !== docId));
      toast.success(`Deleted "${fileName}"`);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete document");
    }
  }, []);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    const allowedExtensions = [".pdf", ".docx", ".txt"];
    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!allowedExtensions.includes(extension)) {
      toast.error("Only PDF, DOCX, and TXT files are supported.");
      return;
    }

    setUploading(true);
    setUploadProgress(10);

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploadProgress(40);
      const res = await fetch("/api/documents", { method: "POST", body: formData });
      setUploadProgress(80);
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Upload failed");

      setUploadProgress(100);
      toast.success(data.status === "queued" ? `✅ "${file.name}" queued for processing.` : `✅ "${file.name}" uploaded.`);

      const newDoc: Document = {
        docId: data.docId,
        fileName: file.name,
        totalPages: undefined,
        totalChunks: undefined,
        status: data.status || "queued",
        createdAt: new Date().toISOString(),
      };
      setDocuments((prev) => [newDoc, ...prev]);

      setTimeout(() => router.push(`/chat/${data.docId}?name=${encodeURIComponent(file.name)}`), 800);
    } catch (err: any) {
      toast.error(err.message || "Upload failed. Is the AI service running?");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }, [router]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/plain": [".txt"],
    },
    maxFiles: 1,
    disabled: uploading,
  });

  const statusBadge = (doc: Document) => {
    if (doc.status === "ready") return { cls: "badge-ready", label: "✓ Ready" };
    if (doc.status === "error") return { cls: "badge-error", label: "✗ Error" };
    return { cls: "badge-processing", label: "⏳ Processing" };
  };

  return (
    <div style={{ minHeight: "100vh", paddingTop: 64 }}>
      {/* Navbar */}
      <nav className="navbar">
        <span className="navbar-logo">🧠 DocuMind AI</span>
        <div className="navbar-links">
          <span style={{ fontSize: 13, color: "var(--text-muted)" }}>{userName}</span>
          <button
            className="btn btn-secondary"
            style={{ padding: "8px 14px", fontSize: 13 }}
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              router.push("/login");
            }}
          >
            Logout
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "48px 24px" }}>
        {/* Header */}
        <div style={{ marginBottom: 40 }}>
          <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}>
            Your <span className="gradient-text">Documents</span>
          </h1>
          <p style={{ color: "var(--text-secondary)" }}>
            Upload PDFs, DOCX, or TXT files to start chatting with them instantly.
          </p>
        </div>

        {/* Upload Zone */}
        <div
          {...getRootProps()}
          className={`upload-zone ${isDragActive ? "active" : ""}`}
          style={{ marginBottom: 40, opacity: uploading ? 0.7 : 1 }}
        >
          <input {...getInputProps()} />
          <div className="upload-icon">{uploading ? "⏳" : isDragActive ? "📂" : "📤"}</div>
          <div className="upload-title">
            {uploading ? "Processing your document…" : isDragActive ? "Drop your file here!" : "Upload a document"}
          </div>
          <div className="upload-hint">
            {uploading ? "Extracting text, creating embeddings, indexing in ChromaDB…" : "Drag & drop or click to browse · PDF, DOCX, or TXT"}
          </div>

          {uploading && (
            <div className="progress-bar-wrap" style={{ maxWidth: 300, margin: "20px auto 0" }}>
              <div className="progress-bar-fill" style={{ width: `${uploadProgress}%` }} />
            </div>
          )}
        </div>

        {/* Documents Grid */}
        {loading ? (
          <div className="empty-state">
            <div className="empty-state-title">Loading your workspace…</div>
          </div>
        ) : documents.length > 0 ? (
          <>
            <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 20 }}>Recent Documents</h2>
            <div className="features-grid">
              {documents.map((doc) => {
                const badge = statusBadge(doc);
                return (
                  <div
                    key={doc.docId}
                    className="doc-card"
                    onClick={() => router.push(`/chat/${doc.docId}?name=${encodeURIComponent(doc.fileName)}`)}
                  >
                    <div style={{ fontSize: 32 }}>📄</div>
                    <div className="doc-card-name">{doc.fileName}</div>
                    <div className="doc-card-meta">
                      {doc.totalPages && <span>📖 {doc.totalPages} pages</span>}
                      {doc.totalChunks && <span>🔢 {doc.totalChunks} chunks</span>}
                    </div>

                    {doc.status === "error" && doc.errorMessage && (
                      <div style={{ fontSize: 12, color: "var(--accent-red)", lineHeight: 1.4 }}>
                        {doc.errorMessage}
                      </div>
                    )}

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className={`doc-card-badge ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: "4px 10px", fontSize: 11 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteDocument(doc.docId, doc.fileName);
                          }}
                        >
                          🗑 Delete
                        </button>
                        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          Chat →
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">📭</div>
            <div className="empty-state-title">No documents yet</div>
            <div className="empty-state-desc">Upload your first file above to get started</div>
          </div>
        )}

        {/* Tech Stack Info */}
        <div className="card" style={{ marginTop: 48, background: "rgba(203,166,247,0.04)", borderColor: "rgba(203,166,247,0.2)" }}>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>
            🛠 Powered by
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {[
              "Next.js 14",
              "FastAPI",
              "ChromaDB",
              "Groq LLaMA 3.1",
              "MongoDB Atlas",
              "JWT Auth",
            ].map((t) => (
              <span key={t} className="source-tag" style={{ color: "var(--accent-purple)", borderColor: "rgba(203,166,247,0.3)" }}>
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

