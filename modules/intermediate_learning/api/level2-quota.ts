import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";
import { ensureDemoCurriculumSeeded } from "@/shared/lib/demo-curriculum-bootstrap";
import { buildUnitProgressBySlug } from "@/shared/lib/learning-progress";
import { getActiveSubscriptionSnapshot } from "@/modules/subscription_activation_lifecycle_management/lib/lifecycle-engine";

const LEVEL2_QUOTA_LIMIT = 3;
const LEVEL2_COOLDOWN_MS = 5 * 60 * 60 * 1000; // 5 jam mulai setelah unit ke-3 (DEC-12-01)

const consumeSchema = z.object({
  learningUnitId: z.string().uuid("ID learning unit tidak valid."),
  idempotencyKey: z.string().min(8).max(120).optional(),
});

async function expireStaleWindows(userId: string, now: Date) {
  await prisma.learningLevel2QuotaWindow.updateMany({
    where: {
      userId,
      windowStatus: "ACTIVE",
      windowExpiresAt: { lte: now },
    },
    data: { windowStatus: "EXPIRED" },
  });
}

async function hasActivePaidSubscription(userId: string): Promise<boolean> {
  const subSnap = await getActiveSubscriptionSnapshot({ userId });
  return subSnap.level2Unlimited;
}

export async function handleGetLevel2Quota() {
  await ensureDemoCurriculumSeeded();
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const now = new Date();
  await expireStaleWindows(ctx.user.id, now);

  const subSnap = await getActiveSubscriptionSnapshot({ userId: ctx.user.id, now });
  const unlimited = subSnap.level2Unlimited;
  const [activeWindow, level2Units, progressRows, activeAssignment] = await Promise.all([
    prisma.learningLevel2QuotaWindow.findFirst({
      where: { userId: ctx.user.id, windowStatus: "ACTIVE" },
      include: {
        consumptions: {
          where: { consumptionStatus: "CONSUMED" },
          orderBy: { consumedAt: "asc" },
          include: {
            learningUnit: { select: { slug: true } },
          },
        },
      },
    }),
    prisma.learningUnit.findMany({
      where: { levelCode: "LEVEL_2", publicationStatus: "PUBLISHED" },
      select: { id: true, slug: true, unitCode: true },
      orderBy: { unitCode: "asc" },
    }),
    prisma.userLearningUnitProgress.findMany({
      where: {
        userId: ctx.user.id,
        learningUnit: { levelCode: "LEVEL_2" },
      },
      orderBy: { lastActivityAt: "desc" },
      include: {
        learningUnit: {
          select: { slug: true, currentPublishedVersionId: true },
        },
      },
    }),
    prisma.userLearningPathAssignment.findFirst({
      where: { userId: ctx.user.id, assignmentStatus: "ACTIVE" },
      orderBy: { assignedAt: "desc" },
      include: {
        template: {
          include: {
            items: {
              include: { learningUnit: { select: { slug: true, levelCode: true } } },
            },
          },
        },
      },
    }),
  ]);

  const progressBySlug = buildUnitProgressBySlug(progressRows);
  const learningPathUnitSlugs = activeAssignment
    ? activeAssignment.template.items
        .filter((it) => it.learningUnit.levelCode === "LEVEL_2")
        .map((it) => it.learningUnit.slug)
    : ["membaca-fund-fact-sheet-bagian-utamanya", "membaca-nab-aum-expense-ratio"];
  const consumedUnitIds = activeWindow?.consumptions.map((c) => c.learningUnitId) ?? [];
  const consumedUnitSlugs =
    activeWindow?.consumptions.map((c) => c.learningUnit.slug) ?? [];
  const limit = activeWindow?.quotaLimit ?? LEVEL2_QUOTA_LIMIT;

  return NextResponse.json({
    ok: true,
    serverNow: now.toISOString(),
    accessPath: unlimited ? "SUBSCRIPTION_UNLIMITED" : "FREE_QUOTA",
    packageCode: subSnap.effectivePackageCode,
    packageName: subSnap.packageName,
    isPaidActive: subSnap.isPaidActive,
    limit,
    used: consumedUnitIds.length,
    remaining: unlimited ? null : Math.max(0, limit - consumedUnitIds.length),
    consumedUnitIds,
    consumedUnitSlugs,
    units: level2Units,
    learningPathUnitSlugs,
    progressBySlug,
    windowExpiresAt: activeWindow?.windowExpiresAt?.toISOString() ?? null,
  });
}

export async function handleConsumeLevel2Quota(req: Request) {
  await ensureDemoCurriculumSeeded();
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = consumeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Payload tidak valid." },
      { status: 400 }
    );
  }

  const unit = await prisma.learningUnit.findUnique({
    where: { id: parsed.data.learningUnitId },
  });

  if (
    !unit ||
    unit.levelCode !== "LEVEL_2" ||
    unit.publicationStatus !== "PUBLISHED" ||
    !unit.currentPublishedVersionId
  ) {
    return NextResponse.json(
      { ok: false, code: "NOT_PUBLISHED", message: "Unit Level 2 tidak tersedia." },
      { status: 404 }
    );
  }

  const now = new Date();
  const requestId = crypto.randomUUID();
  const unlimited = await hasActivePaidSubscription(ctx.user.id);

  if (unlimited) {
    await prisma.learningLevel2AccessDecision.create({
      data: {
        userId: ctx.user.id,
        learningUnitId: unit.id,
        learningUnitVersionId: unit.currentPublishedVersionId,
        accessPath: "SUBSCRIPTION_UNLIMITED",
        decisionStatus: "GRANTED",
        reasonCode: "SUBSCRIPTION_ACTIVE",
        requestId,
      },
    });

    return NextResponse.json({
      ok: true,
      granted: true,
      accessPath: "SUBSCRIPTION_UNLIMITED",
      consumedNewSlot: false,
    });
  }

  await expireStaleWindows(ctx.user.id, now);

  const result = await prisma.$transaction(async (tx) => {
    let window = await tx.learningLevel2QuotaWindow.findFirst({
      where: { userId: ctx.user.id, windowStatus: "ACTIVE" },
      include: {
        consumptions: { where: { consumptionStatus: "CONSUMED" } },
      },
    });

    // Re-access unit yang sudah dikonsumsi pada window aktif tidak memotong slot lagi
    const alreadyConsumed = window?.consumptions.some(
      (c) => c.learningUnitId === unit.id
    );
    if (window && alreadyConsumed) {
      await tx.learningLevel2AccessDecision.create({
        data: {
          userId: ctx.user.id,
          learningUnitId: unit.id,
          learningUnitVersionId: unit.currentPublishedVersionId,
          quotaWindowId: window.id,
          accessPath: "FREE_QUOTA",
          decisionStatus: "GRANTED",
          reasonCode: "ALREADY_CONSUMED",
          requestId,
        },
      });
      return {
        granted: true,
        consumedNewSlot: false,
        used: window.consumptions.length,
        limit: window.quotaLimit,
        windowExpiresAt: window.windowExpiresAt,
      };
    }

    if (window && window.consumptions.length >= window.quotaLimit) {
      await tx.learningLevel2AccessDecision.create({
        data: {
          userId: ctx.user.id,
          learningUnitId: unit.id,
          learningUnitVersionId: unit.currentPublishedVersionId,
          quotaWindowId: window.id,
          accessPath: "FREE_QUOTA",
          decisionStatus: "DENIED",
          reasonCode: "QUOTA_EXHAUSTED",
          requestId,
        },
      });
      return {
        granted: false,
        consumedNewSlot: false,
        used: window.consumptions.length,
        limit: window.quotaLimit,
        windowExpiresAt: window.windowExpiresAt,
      };
    }

    if (!window) {
      window = await tx.learningLevel2QuotaWindow.create({
        data: {
          userId: ctx.user.id,
          windowStartedAt: now,
          windowExpiresAt: null, // DEC-12-01: timer belum berjalan sebelum unit ke-3
          quotaLimit: LEVEL2_QUOTA_LIMIT,
          windowStatus: "ACTIVE",
        },
        include: { consumptions: true },
      });
    }

    const idempotencyKey =
      parsed.data.idempotencyKey ?? `l2:${window.id}:${unit.id}`;

    await tx.learningLevel2QuotaConsumption.create({
      data: {
        quotaWindowId: window.id,
        userId: ctx.user.id,
        learningUnitId: unit.id,
        learningUnitVersionId: unit.currentPublishedVersionId!,
        consumedAt: now,
        consumptionStatus: "CONSUMED",
        idempotencyKey,
      },
    });

    const newUsed = window.consumptions.length + 1;
    let newExpiresAt = window.windowExpiresAt;
    if (newUsed >= window.quotaLimit && !newExpiresAt) {
      newExpiresAt = new Date(now.getTime() + LEVEL2_COOLDOWN_MS);
      await tx.learningLevel2QuotaWindow.update({
        where: { id: window.id },
        data: { windowExpiresAt: newExpiresAt },
      });
    }

    await tx.learningLevel2AccessDecision.create({
      data: {
        userId: ctx.user.id,
        learningUnitId: unit.id,
        learningUnitVersionId: unit.currentPublishedVersionId,
        quotaWindowId: window.id,
        accessPath: "FREE_QUOTA",
        decisionStatus: "GRANTED",
        reasonCode: "QUOTA_AVAILABLE",
        requestId,
      },
    });

    return {
      granted: true,
      consumedNewSlot: true,
      used: newUsed,
      limit: window.quotaLimit,
      windowExpiresAt: newExpiresAt,
    };
  });

  await recordAuditLog({
    eventType: result.granted ? "LEVEL2_QUOTA_CONSUMED" : "LEVEL2_QUOTA_DENIED",
    moduleCode: "PB-12",
    actorUserId: ctx.user.id,
    targetEntity: "learning_units",
    targetId: unit.id,
    result: result.granted ? "SUCCESS" : "BLOCKED",
  });

  if (!result.granted) {
    return NextResponse.json(
      {
        ok: false,
        code: "QUOTA_EXHAUSTED",
        message: "Kuota gratis 3 unit Level 2 Anda sedang habis. Tunggu hingga waktu reset berakhir.",
        used: result.used,
        limit: result.limit,
        windowExpiresAt: result.windowExpiresAt?.toISOString() ?? null,
      },
      { status: 429 }
    );
  }

  return NextResponse.json({
    ok: true,
    granted: true,
    accessPath: "FREE_QUOTA",
    consumedNewSlot: result.consumedNewSlot,
    used: result.used,
    limit: result.limit,
    remaining: Math.max(0, result.limit - result.used),
    windowExpiresAt: result.windowExpiresAt?.toISOString() ?? null,
  });
}
