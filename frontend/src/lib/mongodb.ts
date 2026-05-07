import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error(
    "❌ MONGODB_URI is not defined. Add it to frontend/.env.local"
  );
}

// Append database name if not already in the URI
const connectionString = MONGODB_URI.includes("/documind")
  ? MONGODB_URI
  : MONGODB_URI.replace(/\/(\?|$)/, "/documind$1");

// Cache connection across hot-reloads in dev
let cached = (global as any).mongoose || { conn: null, promise: null };
(global as any).mongoose = cached;

export async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    console.log("[MongoDB] Connecting to Atlas...");
    cached.promise = mongoose
      .connect(connectionString, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
      })
      .then((conn) => {
        console.log("[MongoDB] ✅ Connected successfully to:", conn.connection.name);
        return conn;
      })
      .catch((err) => {
        console.error("[MongoDB] ❌ Connection failed:", err.message);
        cached.promise = null; // Allow retry on next call
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
