import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { SessionRevocationReason, User, UserRole } from "@prisma/client";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "orcapedia_session";
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 jam absolut

function shouldUseSecureCookie(): boolean {
  return process.env.VERCEL === "1" || process.env.COOKIE_SECURE === "true";
}

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "orcapedia-local-dev-jwt-secret-key-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plaintext: string): Promise<string> {
  return bcrypt.hash(plaintext, 10);
}

export async function verifyPassword(
  plaintext: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plaintext, hash);
}

export function hashOpaqueToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export interface SessionUserDTO {
  id: string;
  fullName: string;
  contactType: "EMAIL" | "PHONE";
  contactValue: string;
  role: UserRole;
  accountStatus: "PENDING_VERIFICATION" | "ACTIVE" | "SUSPENDED";
  contactVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export function toSessionUserDTO(user: User): SessionUserDTO {
  return {
    id: user.id,
    fullName: user.fullName,
    contactType: user.contactType,
    contactValue: user.contactValue,
    role: user.role,
    accountStatus: user.accountStatus,
    contactVerifiedAt: user.contactVerifiedAt
      ? user.contactVerifiedAt.toISOString()
      : null,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function createUserSession(user: User) {
  const rawToken = generateOpaqueToken();
  const tokenHash = hashOpaqueToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);

  const session = await prisma.$transaction(async (tx) => {
    const created = await tx.userSession.create({
      data: {
        userId: user.id,
        sessionTokenHash: tokenHash,
        status: "ACTIVE",
        issuedAt: now,
        lastActivityAt: now,
        expiresAt,
      },
    });
    await tx.user.update({
      where: { id: user.id },
      data: { lastLoginAt: now },
    });
    return created;
  });

  const jwt = await new SignJWT({
    sid: session.id,
    sub: user.id,
    role: user.role,
    tok: rawToken,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(getJwtSecret());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, jwt, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    expires: expiresAt,
  });

  return { session, expiresAt };
}

export interface AuthenticatedContext {
  sessionId: string;
  expiresAt: Date;
  user: User;
}

export async function getCurrentSession(): Promise<AuthenticatedContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const sid = typeof payload.sid === "string" ? payload.sid : null;
    const rawTok = typeof payload.tok === "string" ? payload.tok : null;
    if (!sid || !rawTok) return null;

    const tokenHash = hashOpaqueToken(rawTok);
    const session = await prisma.userSession.findUnique({
      where: { id: sid },
      include: { user: true },
    });

    if (!session) return null;
    if (session.sessionTokenHash !== tokenHash) return null;
    if (session.status !== "ACTIVE") return null;
    if (session.user.accountStatus !== "ACTIVE") return null;

    const now = new Date();
    if (session.expiresAt <= now) {
      await prisma.userSession.update({
        where: { id: session.id },
        data: { status: "EXPIRED" },
      });
      return null;
    }

    // Perbarui lastActivityAt secara ringan jika lewat 60 detik
    if (now.getTime() - session.lastActivityAt.getTime() > 60_000) {
      await prisma.userSession.update({
        where: { id: session.id },
        data: { lastActivityAt: now },
      });
    }

    return {
      sessionId: session.id,
      expiresAt: session.expiresAt,
      user: session.user,
    };
  } catch {
    return null;
  }
}

export async function revokeCurrentSession(
  reason: SessionRevocationReason = "USER_LOGOUT"
): Promise<{ revoked: boolean; userId: string | null }> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  let userId: string | null = null;
  let revoked = false;

  if (token) {
    try {
      const { payload } = await jwtVerify(token, getJwtSecret());
      const sid = typeof payload.sid === "string" ? payload.sid : null;
      if (sid) {
        const existing = await prisma.userSession.findUnique({
          where: { id: sid },
        });
        if (existing && existing.status === "ACTIVE") {
          await prisma.userSession.update({
            where: { id: sid },
            data: {
              status: "REVOKED",
              revokedAt: new Date(),
              revocationReason: reason,
            },
          });
          userId = existing.userId;
          revoked = true;
        }
      }
    } catch {
      // Abaikan token tidak valid; tetap bersihkan cookie
    }
  }

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 0,
  });

  return { revoked, userId };
}

export function hasRole(user: Pick<User, "role">, allowed: UserRole[]): boolean {
  return allowed.includes(user.role);
}
