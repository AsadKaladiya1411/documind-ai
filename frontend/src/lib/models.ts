import mongoose, { Schema, models, model } from "mongoose";

const UserSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

// ===== Document Schema =====
const DocumentSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    userEmail: { type: String, required: true, index: true },
    docId: { type: String, required: true, unique: true },
    fileName: { type: String, required: true },
    fileSize: { type: Number },
    fileType: { type: String },
    totalPages: { type: Number },
    totalChunks: { type: Number },
    status: {
      type: String,
      enum: ["queued", "processing", "ready", "error"],
      default: "queued",
    },
    errorMessage: { type: String },
  },
  { timestamps: true }
);

// ===== Message Schema (for chat history) =====
const MessageSchema = new Schema(
  {
    docId: { type: String, required: true, index: true },
    userId: { type: String, required: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    sources: [
      {
        page_number: Number,
        excerpt: String,
        relevance_score: Number,
      },
    ],
  },
  { timestamps: true }
);

export const Document = models.Document || model("Document", DocumentSchema);
export const Message = models.Message || model("Message", MessageSchema);
export const User = models.User || model("User", UserSchema);
