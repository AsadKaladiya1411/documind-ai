import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Document, Message } from "@/lib/models";
import { buildAuthHeaders, getAuthUserFromRequest } from "@/lib/auth";

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

export async function POST(req: NextRequest) {
  try {
    const authUser = getAuthUserFromRequest(req);
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const { docId, question, docName } = await req.json();

    if (!docId || !question) {
      return NextResponse.json({ error: "docId and question are required" }, { status: 400 });
    }

    const trimmedQuestion = String(question).trim();
    if (!trimmedQuestion || trimmedQuestion.length > 2000) {
      return NextResponse.json({ error: "Question must be 1–2000 characters" }, { status: 400 });
    }

    const document = await Document.findOne({ docId, userId: authUser.userId });
    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    if (document.status !== "ready") {
      return NextResponse.json({ error: "Document is still processing. Please try again shortly." }, { status: 409 });
    }

    // Save user message to MongoDB
    await Message.create({ docId, userId: authUser.userId, role: "user", content: trimmedQuestion });

    // Ask the FastAPI RAG service
    const aiResponse = await fetch(`${AI_SERVICE_URL}/query/ask`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...buildAuthHeaders(req.cookies.get("documind_token")?.value || null),
      },
      body: JSON.stringify({ doc_id: docId, question: trimmedQuestion, doc_name: docName || document.fileName, top_k: 5 }),
    });

    if (!aiResponse.ok) {
      const err = await aiResponse.json().catch(() => ({ detail: "AI service unavailable" }));
      return NextResponse.json({ error: err.detail || "AI service error" }, { status: 500 });
    }

    const result = await aiResponse.json();

    // Save assistant reply to MongoDB
    await Message.create({
      docId,
      userId: authUser.userId,
      role: "assistant",
      content: result.answer,
      sources: result.sources,
    });

    return NextResponse.json({ success: true, answer: result.answer, sources: result.sources });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET — fetch chat history for a document
export async function GET(req: NextRequest) {
  try {
    const authUser = getAuthUserFromRequest(req);
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const docId = req.nextUrl.searchParams.get("docId");
    if (!docId) return NextResponse.json({ error: "docId required" }, { status: 400 });

    const document = await Document.findOne({ docId, userId: authUser.userId });
    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // Filter by userId to prevent cross-user data leaks
    const messages = await Message.find({ docId, userId: authUser.userId })
      .sort({ createdAt: 1 })
      .lean();

    // Clean MongoDB internal fields
    const cleanMessages = messages.map((msg: any) => ({
      role: msg.role,
      content: msg.content,
      sources: msg.sources || [],
    }));

    return NextResponse.json({ messages: cleanMessages });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
