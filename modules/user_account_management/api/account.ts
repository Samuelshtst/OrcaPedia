import { NextResponse } from "next/server";
import { prisma } from "@/shared/lib/prisma";
import {
  getCurrentSession,
  hashOpaqueToken,
  toSessionUserDTO,
} from "@/shared/lib/auth";
import { maskContact, normalizeContact } from "@/shared/lib/contact";
import { recordAuditLog } from "@/shared/lib/audit";
import {
  cancelContactChangeSchema,
  requestContactChangeSchema,
  resendContactChangeSchema,
  updateConsentSchema,
  updateProfileSchema,
  verifyContactChangeSchema,
} from "../schemas/account";

const DEMO_OTP_CODE = "123456";
const CONTACT_CHANGE_TTL_MS = 5 * 60 * 1000;

export async function handleGetAccount() {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  const [consents, pendingRequest, latestReadiness] = await Promise.all([
    prisma.userConsent.findMany({
      where: { userId: ctx.user.id },
      orderBy: { actionAt: "desc" },
      take: 25,
    }),
    prisma.userContactChangeRequest.findFirst({
      where: { userId: ctx.user.id, status: "PENDING_VERIFICATION" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.financialReadinessResult.findFirst({
      where: { userId: ctx.user.id },
      orderBy: { evaluatedAt: "desc" },
      include: { riskAssessmentResult: true },
    }),
  ]);

  const latestMarketing = consents.find((c) => c.consentType === "MARKETING_COMMUNICATION");

  return NextResponse.json({
    ok: true,
    user: toSessionUserDTO(ctx.user),
    maskedContact: maskContact(ctx.user.contactType, ctx.user.contactValue),
    marketingOptIn: latestMarketing ? latestMarketing.accepted : false,
    consentHistory: consents.map((c) => ({
      id: c.id,
      consentType: c.consentType,
      documentVersion: c.documentVersion,
      accepted: c.accepted,
      actionAt: c.actionAt.toISOString(),
    })),
    pendingContactChange: pendingRequest
      ? {
          id: pendingRequest.id,
          newContactType: pendingRequest.newContactType,
          maskedNewContact: maskContact(
            pendingRequest.newContactType,
            pendingRequest.newContactValue
          ),
          expiresAt: pendingRequest.expiresAt.toISOString(),
          status: pendingRequest.status,
        }
      : null,
    riskProfileSummary: latestReadiness
      ? {
          riskCategory: latestReadiness.riskAssessmentResult.riskCategory,
          readinessStatus: latestReadiness.readinessStatus,
          evaluatedAt: latestReadiness.evaluatedAt.toISOString(),
        }
      : null,
  });
}

export async function handleUpdateProfile(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Nama tidak valid." },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: ctx.user.id },
    data: { fullName: parsed.data.fullName },
  });

  await recordAuditLog({
    eventType: "ACCOUNT_PROFILE_UPDATED",
    moduleCode: "PB-04",
    actorUserId: ctx.user.id,
    targetEntity: "users",
    targetId: ctx.user.id,
  });

  return NextResponse.json({ ok: true, user: toSessionUserDTO(updated) });
}

export async function handleRequestContactChange(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = requestContactChangeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Kontak baru tidak valid." },
      { status: 400 }
    );
  }

  const normalized = normalizeContact(parsed.data.newContact);
  if (!normalized) {
    return NextResponse.json(
      { ok: false, message: "Format email atau nomor HP baru tidak valid." },
      { status: 400 }
    );
  }

  if (
    normalized.contactType === ctx.user.contactType &&
    normalized.contactValue === ctx.user.contactValue
  ) {
    return NextResponse.json(
      { ok: false, message: "Kontak baru sama dengan kontak utama Anda saat ini." },
      { status: 400 }
    );
  }

  const conflict = await prisma.user.findUnique({
    where: {
      contactType_contactValue: {
        contactType: normalized.contactType,
        contactValue: normalized.contactValue,
      },
    },
  });
  if (conflict) {
    return NextResponse.json(
      { ok: false, code: "CONTACT_IN_USE", message: "Kontak baru sudah digunakan akun lain." },
      { status: 409 }
    );
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + CONTACT_CHANGE_TTL_MS);

  const changeRequest = await prisma.$transaction(async (tx) => {
    // Batalkan pending request lama agar maks 1 PENDING per user (DT-04)
    const oldPending = await tx.userContactChangeRequest.findMany({
      where: { userId: ctx.user.id, status: "PENDING_VERIFICATION" },
    });
    if (oldPending.length > 0) {
      await tx.userContactChangeRequest.updateMany({
        where: { id: { in: oldPending.map((r) => r.id) } },
        data: { status: "CANCELED", canceledAt: now },
      });
      await tx.verificationChallenge.updateMany({
        where: {
          contactChangeRequestId: { in: oldPending.map((r) => r.id) },
          invalidatedAt: null,
          consumedAt: null,
        },
        data: { invalidatedAt: now },
      });
    }

    const reqRow = await tx.userContactChangeRequest.create({
      data: {
        userId: ctx.user.id,
        newContactType: normalized.contactType,
        newContactValue: normalized.contactValue,
        status: "PENDING_VERIFICATION",
        expiresAt,
      },
    });

    await tx.verificationChallenge.create({
      data: {
        userId: ctx.user.id,
        purpose: "CONTACT_CHANGE",
        contactChangeRequestId: reqRow.id,
        channel: normalized.contactType === "EMAIL" ? "EMAIL" : "SMS",
        otpHash: hashOpaqueToken(DEMO_OTP_CODE),
        expiresAt,
        maxAttempts: 5,
        sentAt: now,
      },
    });

    return reqRow;
  });

  await recordAuditLog({
    eventType: "ACCOUNT_CONTACT_CHANGE_REQUESTED",
    moduleCode: "PB-04",
    actorUserId: ctx.user.id,
    targetEntity: "user_contact_change_requests",
    targetId: changeRequest.id,
  });

  return NextResponse.json({
    ok: true,
    requestId: changeRequest.id,
    maskedNewContact: maskContact(changeRequest.newContactType, changeRequest.newContactValue),
    expiresAt: changeRequest.expiresAt.toISOString(),
    demoHint:
      process.env.NODE_ENV !== "production"
        ? "Mode demo aktif: gunakan kode OTP 123456."
        : undefined,
  });
}

export async function handleVerifyContactChange(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = verifyContactChangeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Kode OTP tidak valid." },
      { status: 400 }
    );
  }

  const changeReq = await prisma.userContactChangeRequest.findUnique({
    where: { id: parsed.data.requestId },
    include: {
      challenges: {
        where: { consumedAt: null, invalidatedAt: null },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (
    !changeReq ||
    changeReq.userId !== ctx.user.id ||
    changeReq.status !== "PENDING_VERIFICATION"
  ) {
    return NextResponse.json(
      { ok: false, message: "Permintaan perubahan kontak tidak ditemukan atau sudah berakhir." },
      { status: 400 }
    );
  }

  const now = new Date();
  const challenge = changeReq.challenges[0];
  if (!challenge || changeReq.expiresAt <= now || challenge.expiresAt <= now) {
    await prisma.userContactChangeRequest.update({
      where: { id: changeReq.id },
      data: { status: "EXPIRED" },
    });
    return NextResponse.json(
      { ok: false, message: "Kode verifikasi telah kedaluwarsa. Ajukan ulang perubahan kontak." },
      { status: 400 }
    );
  }

  if (challenge.attemptsUsed >= challenge.maxAttempts) {
    return NextResponse.json(
      { ok: false, message: "Batas percobaan OTP tercapai." },
      { status: 429 }
    );
  }

  if (hashOpaqueToken(parsed.data.otpCode) !== challenge.otpHash) {
    await prisma.verificationChallenge.update({
      where: { id: challenge.id },
      data: { attemptsUsed: { increment: 1 } },
    });
    return NextResponse.json(
      { ok: false, message: "Kode OTP tidak sesuai." },
      { status: 400 }
    );
  }

  // Re-check uniqueness tepat saat commit atomik (mencegah race condition DT-04)
  const conflict = await prisma.user.findUnique({
    where: {
      contactType_contactValue: {
        contactType: changeReq.newContactType,
        contactValue: changeReq.newContactValue,
      },
    },
  });
  if (conflict && conflict.id !== ctx.user.id) {
    await prisma.userContactChangeRequest.update({
      where: { id: changeReq.id },
      data: { status: "REJECTED" },
    });
    await recordAuditLog({
      eventType: "ACCOUNT_CONTACT_CHANGE_REJECTED",
      moduleCode: "PB-04",
      actorUserId: ctx.user.id,
      targetEntity: "user_contact_change_requests",
      targetId: changeReq.id,
      result: "BLOCKED",
    });
    return NextResponse.json(
      { ok: false, message: "Kontak baru sudah digunakan akun lain." },
      { status: 409 }
    );
  }

  const updatedUser = await prisma.$transaction(async (tx) => {
    await tx.verificationChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: now },
    });
    await tx.userContactChangeRequest.update({
      where: { id: changeReq.id },
      data: { status: "VERIFIED", verifiedAt: now },
    });
    return tx.user.update({
      where: { id: ctx.user.id },
      data: {
        contactType: changeReq.newContactType,
        contactValue: changeReq.newContactValue,
        contactVerifiedAt: now,
      },
    });
  });

  await recordAuditLog({
    eventType: "ACCOUNT_CONTACT_CHANGE_VERIFIED",
    moduleCode: "PB-04",
    actorUserId: ctx.user.id,
    targetEntity: "users",
    targetId: ctx.user.id,
  });

  return NextResponse.json({
    ok: true,
    user: toSessionUserDTO(updatedUser),
    maskedContact: maskContact(updatedUser.contactType, updatedUser.contactValue),
  });
}

export async function handleResendContactChange(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = resendContactChangeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "ID permintaan tidak valid." },
      { status: 400 }
    );
  }

  const changeReq = await prisma.userContactChangeRequest.findFirst({
    where: {
      id: parsed.data.requestId,
      userId: ctx.user.id,
      status: "PENDING_VERIFICATION",
    },
    include: {
      challenges: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!changeReq) {
    return NextResponse.json(
      {
        ok: false,
        message: "Permintaan perubahan kontak tidak ditemukan atau sudah tidak aktif.",
      },
      { status: 400 }
    );
  }

  const now = new Date();
  const latestChallenge = changeReq.challenges[0];
  if (
    latestChallenge?.sentAt &&
    now.getTime() - latestChallenge.sentAt.getTime() < 60_000
  ) {
    return NextResponse.json(
      {
        ok: false,
        message: "Tunggu sebentar sebelum mengirim ulang kode verifikasi.",
      },
      { status: 429 }
    );
  }

  const newExpiresAt = new Date(now.getTime() + CONTACT_CHANGE_TTL_MS);

  await prisma.$transaction(async (tx) => {
    await tx.verificationChallenge.updateMany({
      where: {
        contactChangeRequestId: changeReq.id,
        userId: ctx.user.id,
        consumedAt: null,
        invalidatedAt: null,
      },
      data: { invalidatedAt: now },
    });

    await tx.userContactChangeRequest.update({
      where: { id: changeReq.id },
      data: { expiresAt: newExpiresAt },
    });

    await tx.verificationChallenge.create({
      data: {
        userId: ctx.user.id,
        purpose: "CONTACT_CHANGE",
        contactChangeRequestId: changeReq.id,
        channel: changeReq.newContactType === "EMAIL" ? "EMAIL" : "SMS",
        otpHash: hashOpaqueToken(DEMO_OTP_CODE),
        expiresAt: newExpiresAt,
        maxAttempts: 5,
        attemptsUsed: 0,
        resendCount: (latestChallenge?.resendCount ?? 0) + 1,
        sentAt: now,
      },
    });
  });

  await recordAuditLog({
    eventType: "ACCOUNT_CONTACT_CHANGE_REQUESTED",
    moduleCode: "PB-04",
    actorUserId: ctx.user.id,
    targetEntity: "user_contact_change_requests",
    targetId: changeReq.id,
    metadata: { action: "RESEND" },
  });

  return NextResponse.json({
    ok: true,
    requestId: changeReq.id,
    maskedNewContact: maskContact(changeReq.newContactType, changeReq.newContactValue),
    expiresAt: newExpiresAt.toISOString(),
  });
}

export async function handleCancelContactChange(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = cancelContactChangeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "ID permintaan tidak valid." }, { status: 400 });
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.userContactChangeRequest.updateMany({
      where: {
        id: parsed.data.requestId,
        userId: ctx.user.id,
        status: "PENDING_VERIFICATION",
      },
      data: { status: "CANCELED", canceledAt: now },
    }),
    prisma.verificationChallenge.updateMany({
      where: {
        contactChangeRequestId: parsed.data.requestId,
        userId: ctx.user.id,
        consumedAt: null,
        invalidatedAt: null,
      },
      data: { invalidatedAt: now },
    }),
  ]);

  await recordAuditLog({
    eventType: "ACCOUNT_CONTACT_CHANGE_CANCELED",
    moduleCode: "PB-04",
    actorUserId: ctx.user.id,
    targetEntity: "user_contact_change_requests",
    targetId: parsed.data.requestId,
  });

  return NextResponse.json({ ok: true });
}

export async function handleUpdateCommunicationConsent(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = updateConsentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Payload preferensi tidak valid." }, { status: 400 });
  }

  const now = new Date();
  const record = await prisma.userConsent.create({
    data: {
      userId: ctx.user.id,
      consentType: "MARKETING_COMMUNICATION",
      documentVersion: parsed.data.documentVersion,
      accepted: parsed.data.accepted,
      acceptedAt: parsed.data.accepted ? now : null,
      actionAt: now,
    },
  });

  await recordAuditLog({
    eventType: "ACCOUNT_COMMUNICATION_CONSENT_UPDATED",
    moduleCode: "PB-04",
    actorUserId: ctx.user.id,
    targetEntity: "user_consents",
    targetId: record.id,
    metadata: { accepted: parsed.data.accepted },
  });

  return NextResponse.json({
    ok: true,
    consent: {
      id: record.id,
      consentType: record.consentType,
      documentVersion: record.documentVersion,
      accepted: record.accepted,
      actionAt: record.actionAt.toISOString(),
    },
  });
}
