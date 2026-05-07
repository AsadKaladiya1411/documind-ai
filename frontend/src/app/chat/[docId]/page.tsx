"use client";
import { useState, useRef, useEffect, type KeyboardEvent } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: { page_number: number; excerpt: string; relevance_score: number }[];
}

interface DocumentInfo {
  fileName: string;
  status: "queued" | "processing" | "ready" | "error";
  totalPages?: number;
  totalChunks?: number;
  errorMessage?: string;
}

export default function ChatPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const docId = params.docId as string;
  const docName = searchParams.get("name") || "Document";

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingDocument, setLoadingDocument] = useState(true);
  const [documentInfo, setDocumentInfo] = useState<DocumentInfo | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Load document info
  useEffect(() => {
    const loadDocument = async () => {
      const response = await fetch(`/api/documents?docId=${docId}`, { cache: "no-store" });
      if (response.status === 401) {
        window.location.href = "/login";
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || "Failed to load document");
        return;
      }

      setDocumentInfo(data.document);
    };

    const loadMessages = async () => {
      const response = await fetch(`/api/chat?docId=${docId}`, { cache: "no-store" });
      if (response.status === 401) {
        window.location.href = "/login";
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || "Failed to load chat history");
        return;
      }

      setMessages(data.messages || []);
    };

    Promise.all([loadDocument(), loadMessages()]).finally(() => setLoadingDocument(false));
  }, [docId]);

  // Poll document status only while processing/queued
  useEffect(() => {
    if (!documentInfo) return;
    if (documentInfo.status === "ready" || documentInfo.status === "error") return;

    const interval = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/documents?docId=${docId}`, { cache: "no-store" });
        if (response.ok) {
          const data = await response.json();
          setDocumentInfo(data.document);
        }
      } catch {
        // ignore polling errors
      }
    }, 3000);

    return () => window.clearInterval(interval);
  }, [docId, documentInfo?.status]);

  const sendMessage = async () => {
    const question = input.trim();
    if (!question || loading || documentInfo?.status !== "ready") return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docId, question, docName }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to get answer");

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.answer, sources: data.sources },
      ]);
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "❌ Sorry, I encountered an error. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const suggestedQuestions = [
    "What is the main topic of this document?",
    "Summarize the key findings",
    "What are the main conclusions?",
    "List the most important points",
  ];

  const isProcessing = documentInfo?.status === "queued" || documentInfo?.status === "processing" || loadingDocument;
  const isError = documentInfo?.status === "error";

  const statusBadge = () => {
    if (documentInfo?.status === "ready") return { cls: "badge-ready", label: "✓ Ready" };
    if (documentInfo?.status === "error") return { cls: "badge-error", label: "✗ Error" };
    return { cls: "badge-processing", label: "⏳ Processing" };
  };
  const badge = statusBadge();

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", paddingTop: 64 }}>
      {/* Navbar */}
      <nav className="navbar">
        <Link href="/dashboard" style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text-muted)", fontSize: 14 }}>
          ← Back
        </Link>
        <span className="navbar-logo" style={{ margin: "0 auto" }}>🧠 DocuMind AI</span>
        <div style={{ width: 60 }} />
      </nav>

      {/* Chat Header */}
      <div className="chat-header">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 28 }}>📄</span>
          <div>
            <div style={{ fontWeight: 600, fontSize: 16 }}>{docName}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              RAG-powered Q&A · Groq LLaMA · ChromaDB
            </div>
          </div>
          <span className={`doc-card-badge ${badge.cls}`} style={{ marginLeft: "auto" }}>
            {badge.label}
          </span>
        </div>
        {documentInfo?.errorMessage && (
          <div style={{ marginTop: 8, color: "var(--accent-red)", fontSize: 13 }}>
            {documentInfo.errorMessage}
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="chat-messages" style={{ flex: 1 }}>

        {/* Suggested questions (only when no user messages yet and document is ready) */}
        {messages.length === 0 && !isProcessing && !isError && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                className="btn btn-secondary"
                style={{ fontSize: 13, padding: "8px 14px" }}
                onClick={() => { setInput(q); textareaRef.current?.focus(); }}
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {isProcessing && (
          <div className="card" style={{ marginBottom: 16, background: "rgba(137,180,250,0.08)" }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>Processing your document</div>
            <div style={{ color: "var(--text-secondary)", fontSize: 14 }}>
              We are extracting text, chunking it, and building embeddings. This usually takes a few seconds.
            </div>
          </div>
        )}

        {isError && (
          <div className="card" style={{ marginBottom: 16, background: "rgba(243,139,168,0.08)", borderColor: "rgba(243,139,168,0.3)" }}>
            <div style={{ fontWeight: 600, marginBottom: 6, color: "var(--accent-red)" }}>Processing failed</div>
            <div style={{ color: "var(--text-secondary)", fontSize: 14 }}>
              {documentInfo?.errorMessage || "Something went wrong while processing this document. Try re-uploading."}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`message ${msg.role}`}>
            <div className="message-avatar">
              {msg.role === "user" ? "👤" : "🧠"}
            </div>
            <div>
              <div className="message-bubble">
                {msg.content.split("\n").map((line, j) => (
                  <span key={j}>
                    {line}
                    {j < msg.content.split("\n").length - 1 && <br />}
                  </span>
                ))}
              </div>

              {/* Source References */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="sources" style={{ marginLeft: 0, marginTop: 8 }}>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>
                    📚 Sources:
                  </div>
                  {msg.sources.slice(0, 3).map((s, si) => (
                    <details key={si} style={{ cursor: "pointer" }}>
                      <summary>
                        <span className="source-tag">
                          📖 Page {s.page_number} · {Math.round(s.relevance_score * 100)}% match
                        </span>
                      </summary>
                      <div
                        style={{
                          marginTop: 6,
                          padding: "10px 14px",
                          background: "var(--bg-overlay)",
                          borderRadius: "var(--radius-md)",
                          fontSize: 12,
                          color: "var(--text-secondary)",
                          lineHeight: 1.6,
                          borderLeft: "3px solid var(--accent-blue)",
                        }}
                      >
                        &quot;{s.excerpt}&quot;
                      </div>
                    </details>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div className="message assistant">
            <div className="message-avatar">🧠</div>
            <div className="message-bubble" style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <div className="spinner" />
              <span style={{ color: "var(--text-muted)", fontSize: 13 }}>Searching document…</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div className="chat-input-area">
        <div className="chat-input-wrap">
          <textarea
            ref={textareaRef}
            className="chat-textarea"
            placeholder={documentInfo?.status === "ready" ? "Ask anything about this document… (Enter to send, Shift+Enter for new line)" : "Wait until processing finishes…"}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={documentInfo?.status !== "ready"}
          />
          <button
            className="send-btn"
            onClick={sendMessage}
            disabled={loading || !input.trim() || documentInfo?.status !== "ready"}
            title="Send message"
          >
            ➤
          </button>
        </div>
        <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 8, textAlign: "center" }}>
          Answers are grounded in your document only · Powered by Groq LLaMA 3.1
        </div>
      </div>
    </div>
  );
}
