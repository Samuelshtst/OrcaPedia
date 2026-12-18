import { NextResponse } from "next/server";
import { prisma } from "@/shared/lib/prisma";
import { hashOpaqueToken, hashPassword } from "@/shared/lib/auth";
import { maskContact, normalizeContact } from "@/shared/lib/contact";
import { recordAuditLog } from "@/shared/lib/audit";
import {
  registerSchema,
  resendRegistrationOtpSchema,
  verifyRegistrationOtpSchema,
} from "../schemas/registration";

// Kode OTP demo lokal sesuai PRD §6.2 & DT-02 (hanya di lingkungan non-produksi/demo)
const DEMO_OTP_CODE = "123456";
const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

export async function handleRegister(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Data pendaftaran belum valid.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const normalized = normalizeContact(parsed.data.contact);
    if (!normalized) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_CONTACT",
          message: "Masukkan alamat email atau nomor HP Indonesia (08...) yang valid.",
        },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: {
        contactType_contactValue: {
          contactType: normalized.contactType,
          contactValue: normalized.contactValue,
        },
      },
    });

    const now = new Date();
    const expiresAt = new Date(now.getTime() + OTP_TTL_MS);
    const channel = normalized.contactType === "EMAIL" ? "EMAIL" : "SMS";

    if (existing) {
      if (existing.accountStatus === "PENDING_VERIFICATION") {
        // Lanjutkan verifikasi akun PENDING tanpa membuat akun duplikat (DT-02)
        const challenge = await prisma.$transaction(async (tx) => {
          await tx.verificationChallenge.updateMany({
            where: {
              userId: existing.id,
              purpose: "REGISTRATION",
              consumedAt: null,
              invalidatedAt: null,
            },
            data: { invalidatedAt: now },
          });

          return tx.verificationChallenge.create({
            data: {
              userId: existing.id,
              purpose: "REGISTRATION",
              channel,
              otpHash: hashOpaqueToken(DEMO_OTP_CODE),
              expiresAt,
              maxAttempts: 5,
              sentAt: now,
            },
          });
        });

        return NextResponse.json({
          ok: true,
          resumedPending: true,
          userId: existing.id,
          challengeId: challenge.id,
          maskedContact: maskContact(existing.contactType, existing.contactValue),
          expiresAt: challenge.expiresAt.toISOString(),
          demoHint:
            process.env.NODE_ENV !== "production"
              ? "Mode demo aktif: gunakan kode OTP 123456."
              : undefined,
        });
      }

      return NextResponse.json(
        {
          ok: false,
          code: "CONTACT_ALREADY_REGISTERED",
          message:
            "Kontak ini sudah terdaftar di OrcaPedia. Silakan masuk menggunakan akun Anda.",
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);

    const { user, challenge } = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          fullName: parsed.data.fullName,
          contactType: normalized.contactType,
          contactValue: normalized.contactValue,
          passwordHash,
          accountStatus: "PENDING_VERIFICATION",
        },
      });

      await tx.userConsent.createMany({
        data: [
          {
            userId: createdUser.id,
            consentType: "TERMS_OF_SERVICE",
            documentVersion: parsed.data.documentVersion,
            accepted: true,
            acceptedAt: now,
            actionAt: now,
          },
          {
            userId: createdUser.id,
            consentType: "PRIVACY_NOTICE_ACKNOWLEDGEMENT",
            documentVersion: parsed.data.documentVersion,
            accepted: true,
            acceptedAt: now,
            actionAt: now,
          },
        ],
      });

      const createdChallenge = await tx.verificationChallenge.create({
        data: {
          userId: createdUser.id,
          purpose: "REGISTRATION",
          channel,
          otpHash: hashOpaqueToken(DEMO_OTP_CODE),
          expiresAt,
          maxAttempts: 5,
          sentAt: now,
        },
      });

      return { user: createdUser, challenge: createdChallenge };
    });

    await recordAuditLog({
      eventType: "USER_REGISTERED_PENDING",
      moduleCode: "PB-02",
      actorUserId: user.id,
      targetEntity: "users",
      targetId: user.id,
      metadata: { contactType: user.contactType },
    });

    return NextResponse.json(
      {
        ok: true,
        resumedPending: false,
        userId: user.id,
        challengeId: challenge.id,
        maskedContact: maskContact(user.contactType, user.contactValue),
        expiresAt: challenge.expiresAt.toISOString(),
        demoHint:
          process.env.NODE_ENV !== "production"
            ? "Mode demo aktif: gunakan kode OTP 123456."
            : undefined,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "REGISTRATION_SYSTEM_ERROR",
        message: "Registrasi belum selesai karena gangguan sistem. Silakan coba lagi.",
      },
      { status: 500 }
    );
  }
}

export async function handleVerifyRegistrationOtp(req: Request) {
  try {
    const body = await req.json();
    const parsed = verifyRegistrationOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Format OTP tidak valid.",
        },
        { status: 400 }
      );
    }

    const challenge = await prisma.verificationChallenge.findUnique({
      where: { id: parsed.data.challengeId },
      include: { user: true },
    });

    if (
      !challenge ||
      challenge.purpose !== "REGISTRATION" ||
      challenge.consumedAt ||
      challenge.invalidatedAt
    ) {
      return NextResponse.json(
        {
          ok: false,
          code: "CHALLENGE_INVALID",
          message: "Kode verifikasi tidak valid atau sudah diganti. Silakan kirim ulang kode.",
        },
        { status: 400 }
      );
    }

    const now = new Date();
    if (challenge.expiresAt <= now) {
      return NextResponse.json(
        {
          ok: false,
          code: "OTP_EXPIRED",
          message: "Kode OTP sudah kedaluwarsa. Silakan minta kode baru.",
        },
        { status: 400 }
      );
    }

    if (challenge.attemptsUsed >= challenge.maxAttempts) {
      return NextResponse.json(
        {
          ok: false,
          code: "MAX_ATTEMPTS_EXCEEDED",
          message: "Batas percobaan OTP tercapai. Silakan minta kode verifikasi baru.",
        },
        { status: 429 }
      );
    }

    const submittedHash = hashOpaqueToken(parsed.data.otpCode);
    if (submittedHash !== challenge.otpHash) {
      const updated = await prisma.verificationChallenge.update({
        where: { id: challenge.id },
        data: { attemptsUsed: { increment: 1 } },
      });
      const remaining = Math.max(0, updated.maxAttempts - updated.attemptsUsed);
      return NextResponse.json(
        {
          ok: false,
          code: "OTP_MISMATCH",
          message: `Kode OTP tidak sesuai. Sisa percobaan: ${remaining}.`,
          remainingAttempts: remaining,
        },
        { status: 400 }
      );
    }

    // Aktivasi atomik: DT-02 menegaskan registrasi TIDAK otomatis membuat sesi login
    await prisma.$transaction([
      prisma.verificationChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: now },
      }),
      prisma.user.update({
        where: { id: challenge.userId },
        data: {
          accountStatus: "ACTIVE",
          contactVerifiedAt: now,
        },
      }),
    ]);

    await recordAuditLog({
      eventType: "USER_REGISTRATION_VERIFIED",
      moduleCode: "PB-02",
      actorUserId: challenge.userId,
      targetEntity: "users",
      targetId: challenge.userId,
    });

    return NextResponse.json({
      ok: true,
      message: "Verifikasi berhasil! Akun Anda kini aktif. Silakan masuk untuk melanjutkan.",
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "VERIFY_SYSTEM_ERROR",
        message: "Gagal memverifikasi kode OTP. Silakan coba lagi.",
      },
      { status: 500 }
    );
  }
}

export async function handleResendRegistrationOtp(req: Request) {
  try {
    const body = await req.json();
    const parsed = resendRegistrationOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: "Permintaan kirim ulang tidak valid." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id: parsed.data.userId } });
    if (!user || user.accountStatus !== "PENDING_VERIFICATION") {
      return NextResponse.json(
        { ok: false, message: "Akun tidak dalam status Menunggu Verifikasi." },
        { status: 400 }
      );
    }

    const latest = await prisma.verificationChallenge.findFirst({
      where: { userId: user.id, purpose: "REGISTRATION" },
      orderBy: { createdAt: "desc" },
    });

    const now = new Date();
    if (latest?.sentAt && now.getTime() - latest.sentAt.getTime() < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil(
        (RESEND_COOLDOWN_MS - (now.getTime() - latest.sentAt.getTime())) / 1000
      );
      return NextResponse.json(
        {
          ok: false,
          code: "RESEND_COOLDOWN",
          message: `Tunggu ${waitSec} detik sebelum mengirim ulang kode OTP.`,
          retryAfterSeconds: waitSec,
        },
        { status: 429 }
      );
    }

    const expiresAt = new Date(now.getTime() + OTP_TTL_MS);
    const challenge = await prisma.$transaction(async (tx) => {
      await tx.verificationChallenge.updateMany({
        where: {
          userId: user.id,
          purpose: "REGISTRATION",
          consumedAt: null,
          invalidatedAt: null,
        },
        data: { invalidatedAt: now },
      });

      return tx.verificationChallenge.create({
        data: {
          userId: user.id,
          purpose: "REGISTRATION",
          channel: user.contactType === "EMAIL" ? "EMAIL" : "SMS",
          otpHash: hashOpaqueToken(DEMO_OTP_CODE),
          expiresAt,
          maxAttempts: 5,
          resendCount: (latest?.resendCount ?? 0) + 1,
          sentAt: now,
        },
      });
    });

    return NextResponse.json({
      ok: true,
      challengeId: challenge.id,
      expiresAt: challenge.expiresAt.toISOString(),
      maskedContact: maskContact(user.contactType, user.contactValue),
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Gagal mengirim ulang kode OTP." },
      { status: 500 }
    );
  }
}
