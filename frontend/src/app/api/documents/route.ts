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

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const allowedExtensions = [".pdf", ".docx", ".txt"];
    const fileExtension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!allowedExtensions.includes(fileExtension)) {
      return NextResponse.json({ error: "Supported file types are PDF, DOCX, and TXT" }, { status: 400 });
    }

    if (file.size > 25 * 1024 * 1024) {
      return NextResponse.json({ error: "File must be smaller than 25 MB" }, { status: 413 });
    }

    // Generate unique document ID
    const docId = crypto.randomUUID();

    // Save document metadata to MongoDB (status: queued)
    await Document.create({
      userId: authUser.userId,
      userEmail: authUser.email,
      docId,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type || fileExtension,
      status: "queued",
    });

    // Forward file to FastAPI AI service
    const aiFormData = new FormData();
    aiFormData.append("file", file);
    aiFormData.append("doc_id", docId);

    const aiResponse = await fetch(`${AI_SERVICE_URL}/ingest/upload`, {
      method: "POST",
      headers: {
        ...buildAuthHeaders(req.cookies.get("documind_token")?.value || null),
      },
      body: aiFormData,
    });

    if (!aiResponse.ok) {
      const err = await aiResponse.json().catch(() => ({ detail: "AI service unavailable" }));
      await Document.findOneAndUpdate({ docId, userId: authUser.userId }, { status: "error", errorMessage: err.detail || "Upload failed" });
      return NextResponse.json({ error: err.detail || "Upload failed" }, { status: 500 });
    }

    const aiResult = await aiResponse.json();

    return NextResponse.json({
      success: true,
      docId,
      fileName: file.name,
      status: aiResult.status || "queued",
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET — list all documents for a user, or get single document details
export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const authUser = getAuthUserFromRequest(req);
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const docId = req.nextUrl.searchParams.get("docId");
    if (docId) {
      const doc = await Document.findOne({ docId, userId: authUser.userId }).lean();
      if (!doc) {
        return NextResponse.json({ error: "Document not found" }, { status: 404 });
      }
      // Clean response
      const cleaned = {
        docId: (doc as any).docId,
        fileName: (doc as any).fileName,
        fileSize: (doc as any).fileSize,
        totalPages: (doc as any).totalPages,
        totalChunks: (doc as any).totalChunks,
        status: (doc as any).status,
        errorMessage: (doc as any).errorMessage,
        createdAt: (doc as any).createdAt,
      };
      return NextResponse.json({ document: cleaned });
    }

    const docs = await Document.find({ userId: authUser.userId }).sort({ createdAt: -1 }).lean();
    const cleanDocs = docs.map((d: any) => ({
      docId: d.docId,
      fileName: d.fileName,
      fileSize: d.fileSize,
      totalPages: d.totalPages,
      totalChunks: d.totalChunks,
      status: d.status,
      errorMessage: d.errorMessage,
      createdAt: d.createdAt,
    }));
    return NextResponse.json({ documents: cleanDocs });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE — remove a document
export async function DELETE(req: NextRequest) {
  try {
    const authUser = getAuthUserFromRequest(req);
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const docId = req.nextUrl.searchParams.get("docId");
    if (!docId) {
      return NextResponse.json({ error: "docId required" }, { status: 400 });
    }

    const doc = await Document.findOne({ docId, userId: authUser.userId });
    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // Delete from MongoDB
    await Document.deleteOne({ docId, userId: authUser.userId });
    await Message.deleteMany({ docId, userId: authUser.userId });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
