import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "documind_token";

export type AuthUser = {
  userId: string;
  email: string;
  name: string;
};

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    console.warn("[auth] JWT_SECRET is not set — using insecure dev fallback");
    return "documind-dev-secret-change-me";
  }
  return secret;
}

export function signAuthToken(user: AuthUser) {
  return jwt.sign(
    { email: user.email, name: user.name },
    jwtSecret(),
    {
      subject: user.userId,
      expiresIn: "7d",
    }
  );
}

export function verifyAuthToken(token: string | undefined | null): AuthUser | null {
  if (!token) return null;

  try {
    const payload = jwt.verify(token, jwtSecret()) as {
      sub?: unknown;
      email?: unknown;
      name?: unknown;
    };
    const userId = payload.sub;
    const email = payload.email;
    const name = payload.name;

    if (typeof userId !== "string" || typeof email !== "string") return null;

    return {
      userId,
      email,
      name: typeof name === "string" ? name : email,
    };
  } catch {
    return null;
  }
}

export function getAuthUserFromRequest(request: NextRequest): AuthUser | null {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  return verifyAuthToken(token);
}

export function setAuthCookie(response: NextResponse, token: string) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearAuthCookie(response: NextResponse) {
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function buildAuthHeaders(token: string | null): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}