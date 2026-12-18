import { NextResponse } from "next/server";
import { prisma } from "@/shared/lib/prisma";
import {
  createUserSession,
  getCurrentSession,
  revokeCurrentSession,
  toSessionUserDTO,
  verifyPassword,
} from "@/shared/lib/auth";
import { normalizeContact } from "@/shared/lib/contact";
import { recordAuditLog } from "@/shared/lib/audit";
import { loginSchema } from "../schemas/auth";

// Rate limit ringan per identifier di memori server (5 gagal -> jeda 60 dtk)
const loginAttempts = new Map<string, { count: number; blockedUntil: number }>();
const MAX_FAILED_ATTEMPTS = 5;
const BLOCK_DURATION_MS = 60 * 1000;

export async function handleLogin(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Data masuk belum lengkap.",
        },
        { status: 400 }
      );
    }

    const normalized = normalizeContact(parsed.data.contact);
    if (!normalized) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_CREDENTIALS",
          message: "Email/nomor HP atau kata sandi tidak sesuai.",
        },
        { status: 401 }
      );
    }

    const key = `${normalized.contactType}:${normalized.contactValue}`;
    const nowMs = Date.now();
    const bucket = loginAttempts.get(key);
    if (bucket && bucket.blockedUntil > nowMs) {
      const waitSec = Math.ceil((bucket.blockedUntil - nowMs) / 1000);
      await recordAuditLog({
        eventType: "RATE_LIMITED",
        moduleCode: "PB-03",
        result: "BLOCKED",
        metadata: { contactType: normalized.contactType },
      });
      return NextResponse.json(
        {
          ok: false,
          code: "RATE_LIMITED",
          message: `Terlalu banyak percobaan masuk. Coba lagi dalam ${waitSec} detik.`,
          retryAfterSeconds: waitSec,
        },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: {
        contactType_contactValue: {
          contactType: normalized.contactType,
          contactValue: normalized.contactValue,
        },
      },
    });

    if (!user) {
      recordFailure(key, nowMs);
      await recordAuditLog({
        eventType: "LOGIN_FAILED",
        moduleCode: "PB-03",
        result: "FAILED",
        metadata: { reason: "INVALID_CREDENTIALS" },
      });
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_CREDENTIALS",
          message: "Email/nomor HP atau kata sandi tidak sesuai.",
        },
        { status: 401 }
      );
    }

    const validPassword = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!validPassword) {
      recordFailure(key, nowMs);
      await recordAuditLog({
        eventType: "LOGIN_FAILED",
        moduleCode: "PB-03",
        actorUserId: user.id,
        result: "FAILED",
        metadata: { reason: "INVALID_CREDENTIALS" },
      });
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_CREDENTIALS",
          message: "Email/nomor HP atau kata sandi tidak sesuai.",
        },
        { status: 401 }
      );
    }

    if (user.accountStatus === "PENDING_VERIFICATION") {
      await recordAuditLog({
        eventType: "LOGIN_FAILED",
        moduleCode: "PB-03",
        actorUserId: user.id,
        result: "BLOCKED",
        metadata: { reason: "PENDING_VERIFICATION" },
      });
      return NextResponse.json(
        {
          ok: false,
          code: "ACCOUNT_PENDING_VERIFICATION",
          message:
            "Akun Anda masih berstatus Menunggu Verifikasi. Selesaikan verifikasi OTP pada halaman Daftar.",
        },
        { status: 403 }
      );
    }

    if (user.accountStatus === "SUSPENDED") {
      await recordAuditLog({
        eventType: "LOGIN_FAILED",
        moduleCode: "PB-03",
        actorUserId: user.id,
        result: "BLOCKED",
        metadata: { reason: "SUSPENDED" },
      });
      return NextResponse.json(
        {
          ok: false,
          code: "ACCOUNT_SUSPENDED",
          message:
            "Akun Anda sedang ditangguhkan sementara. Hubungi tim dukungan OrcaPedia untuk informasi lebih lanjut.",
        },
        { status: 403 }
      );
    }

    loginAttempts.delete(key);
    const { expiresAt } = await createUserSession(user);

    await recordAuditLog({
      eventType: "LOGIN_SUCCESS",
      moduleCode: "PB-03",
      actorUserId: user.id,
      targetEntity: "users",
      targetId: user.id,
      result: "SUCCESS",
    });

    return NextResponse.json({
      ok: true,
      user: toSessionUserDTO(user),
      expiresAt: expiresAt.toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "LOGIN_SYSTEM_ERROR",
        message: "Terjadi gangguan sistem saat memproses masuk. Silakan coba lagi.",
      },
      { status: 500 }
    );
  }
}

function recordFailure(key: string, nowMs: number) {
  const prev = loginAttempts.get(key) ?? { count: 0, blockedUntil: 0 };
  const nextCount = prev.count + 1;
  loginAttempts.set(key, {
    count: nextCount,
    blockedUntil: nextCount >= MAX_FAILED_ATTEMPTS ? nowMs + BLOCK_DURATION_MS : 0,
  });
}

export async function handleLogout() {
  const { userId } = await revokeCurrentSession("USER_LOGOUT");
  await recordAuditLog({
    eventType: "LOGOUT",
    moduleCode: "PB-03",
    actorUserId: userId,
    result: "SUCCESS",
  });
  return NextResponse.json({
    ok: true,
    message: "Anda telah keluar akun dengan aman.",
  });
}

export async function handleGetSession() {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
  return NextResponse.json({
    authenticated: true,
    sessionId: ctx.sessionId,
    expiresAt: ctx.expiresAt.toISOString(),
    user: toSessionUserDTO(ctx.user),
  });
}
