import { NextResponse } from "next/server";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";
import { decimalToNumber } from "@/shared/lib/format";

/**
 * Menetapkan Personalized Learning Path deterministik berbasis template PUBLISHED (DT-08).
 */
export async function assignLearningPathForUser(
  userId: string,
  riskAssessmentResultId: string | null,
  financialReadinessResultId: string | null
) {
  const [riskResult, readinessResult] = await Promise.all([
    riskAssessmentResultId
      ? prisma.riskAssessmentResult.findUnique({ where: { id: riskAssessmentResultId } })
      : Promise.resolve(null),
    financialReadinessResultId
      ? prisma.financialReadinessResult.findUnique({
          where: { id: financialReadinessResultId },
        })
      : Promise.resolve(null),
  ]);

  const templates = await prisma.learningPathTemplate.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ matchPriority: "desc" }, { version: "desc" }],
  });

  // Match readiness spesifik terlebih dahulu, lalu fallback
  let chosen =
    templates.find(
      (t) =>
        t.targetReadinessStatusCode &&
        t.targetReadinessStatusCode === readinessResult?.readinessStatus
    ) ??
    templates.find(
      (t) =>
        !t.targetReadinessStatusCode &&
        t.targetRiskCategoryCode &&
        t.targetRiskCategoryCode === riskResult?.riskCategory
    ) ??
    templates.find((t) => t.isFallback) ??
    templates[0];

  if (!chosen) return null;

  const idempotencyKey = `lpa:${userId}:${chosen.id}:${riskAssessmentResultId ?? "none"}:${financialReadinessResultId ?? "none"}`;

  const existing = await prisma.userLearningPathAssignment.findUnique({
    where: { idempotencyKey },
  });
  if (existing) return existing;

  const now = new Date();
  const assignment = await prisma.$transaction(async (tx) => {
    const newRow = await tx.userLearningPathAssignment.create({
      data: {
        userId,
        templateId: chosen.id,
        riskAssessmentResultId,
        financialReadinessResultId,
        assignmentStatus: "ACTIVE",
        assignmentReasonCode: readinessResult?.readinessStatus ?? "DEFAULT_FALLBACK",
        idempotencyKey,
        assignedAt: now,
      },
    });

    await tx.userLearningPathAssignment.updateMany({
      where: {
        userId,
        assignmentStatus: "ACTIVE",
        id: { not: newRow.id },
      },
      data: {
        assignmentStatus: "SUPERSEDED",
        supersededAt: now,
        replacedByAssignmentId: newRow.id,
      },
    });

    return newRow;
  });

  await recordAuditLog({
    eventType: "LEARNING_PATH_ASSIGNED",
    moduleCode: "PB-08",
    actorUserId: userId,
    actorType: "SYSTEM",
    targetEntity: "user_learning_path_assignments",
    targetId: assignment.id,
    metadata: { templateCode: chosen.templateCode, version: chosen.version },
  });

  return assignment;
}

export async function handleGetDashboard() {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const now = new Date();

  const [latestReadiness, activeAssignment, quotaWindow, unitProgressList, completedOrders] =
    await Promise.all([
      prisma.financialReadinessResult.findFirst({
        where: { userId: ctx.user.id },
        orderBy: { evaluatedAt: "desc" },
        include: { riskAssessmentResult: true },
      }),
      prisma.userLearningPathAssignment.findFirst({
        where: { userId: ctx.user.id, assignmentStatus: "ACTIVE" },
        orderBy: { assignedAt: "desc" },
        include: {
          template: {
            include: {
              items: {
                where: { isActive: true },
                orderBy: { sequenceOrder: "asc" },
                include: {
                  learningUnit: {
                    select: {
                      id: true,
                      unitCode: true,
                      slug: true,
                      title: true,
                      levelCode: true,
                      currentPublishedVersionId: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
      prisma.learningLevel2QuotaWindow.findFirst({
        where: { userId: ctx.user.id, windowStatus: "ACTIVE" },
        include: {
          consumptions: { where: { consumptionStatus: "CONSUMED" } },
        },
      }),
      prisma.userLearningUnitProgress.findMany({
        where: { userId: ctx.user.id },
      }),
      prisma.order.findMany({
        where: {
          userId: ctx.user.id,
          orderType: "SUBSCRIPTION",
          orderStatus: "COMPLETED",
        },
        orderBy: { completedAt: "desc" },
        include: { item: true },
        take: 1,
      }),
    ]);

  // Pastikan fallback assignment bila user belum pernah dipetakan
  let assignment = activeAssignment;
  if (!assignment) {
    await assignLearningPathForUser(
      ctx.user.id,
      latestReadiness?.riskAssessmentResultId ?? null,
      latestReadiness?.id ?? null
    );
    assignment = await prisma.userLearningPathAssignment.findFirst({
      where: { userId: ctx.user.id, assignmentStatus: "ACTIVE" },
      orderBy: { assignedAt: "desc" },
      include: {
        template: {
          include: {
            items: {
              where: { isActive: true },
              orderBy: { sequenceOrder: "asc" },
              include: {
                learningUnit: {
                  select: {
                    id: true,
                    unitCode: true,
                    slug: true,
                    title: true,
                    levelCode: true,
                    currentPublishedVersionId: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  const progressByUnitId = new Map(
    unitProgressList.map((p) => [p.learningUnitId, p])
  );

  const pathItems =
    assignment?.template.items.map((item) => {
      const prog = progressByUnitId.get(item.learningUnitId);
      return {
        learningUnitId: item.learningUnitId,
        unitCode: item.learningUnit.unitCode,
        slug: item.learningUnit.slug,
        title: item.learningUnit.title ?? item.learningUnit.unitCode,
        levelCode: item.learningUnit.levelCode ?? "LEVEL_1",
        sequenceOrder: item.sequenceOrder,
        progressStatus: prog?.progressStatus ?? "NOT_STARTED",
        progressPercent: decimalToNumber(prog?.progressPercent) ?? 0,
      };
    }) ?? [];

  const totalUnits = pathItems.length;
  const completedUnits = pathItems.filter((i) => i.progressStatus === "COMPLETED").length;
  const overallPercent =
    totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;

  const activePackageCode =
    completedOrders[0]?.item?.packageCodeSnapshot ?? "FREE";

  const usedSlots = quotaWindow?.consumptions.length ?? 0;
  const quotaLimit = quotaWindow?.quotaLimit ?? 3;
  const resetAt =
    quotaWindow?.windowExpiresAt && quotaWindow.windowExpiresAt > now
      ? quotaWindow.windowExpiresAt.toISOString()
      : null;

  return NextResponse.json({
    ok: true,
    generatedAt: now.toISOString(),
    user: {
      id: ctx.user.id,
      fullName: ctx.user.fullName,
      role: ctx.user.role,
    },
    profile: latestReadiness
      ? {
          status: "AVAILABLE",
          riskCategory: latestReadiness.riskAssessmentResult.riskCategory,
          readinessStatus: latestReadiness.readinessStatus,
          evaluatedAt: latestReadiness.evaluatedAt.toISOString(),
        }
      : { status: "NOT_YET_COMPLETED", riskCategory: null, readinessStatus: null },
    learningPath: assignment
      ? {
          templateCode: `${assignment.template.templateCode} v${assignment.template.version}`,
          title: assignment.template.title,
          items: pathItems,
          completedUnits,
          totalUnits,
          overallPercent,
        }
      : null,
    level2Quota: {
      limit: quotaLimit,
      used: usedSlots,
      remaining: Math.max(0, quotaLimit - usedSlots),
      resetAt,
    },
    subscription: {
      activePackageCode,
    },
  });
}
