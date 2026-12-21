import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession, hasRole } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";
import { decimalToNumber } from "@/shared/lib/format";
import { ensureDemoCurriculumSeeded } from "@/shared/lib/demo-curriculum-bootstrap";
import {
  buildUnitProgressBySlug,
  type UnitProgressBadgeDTO,
} from "@/shared/lib/learning-progress";
import { getActiveSubscriptionSnapshot } from "@/modules/subscription_activation_lifecycle_management/lib/lifecycle-engine";

const updatePreviewConfigSchema = z.object({
  contentId: z.string().uuid(),
  previewEnabled: z.boolean(),
  previewLimitPercent: z.number().min(0).max(50).nullable().optional(),
  previewLimitSeconds: z.number().int().min(0).max(180).nullable().optional(),
  reason: z.string().trim().min(5, "Alasan perubahan konfigurasi preview wajib diisi."),
});

export async function handleListLevel3Units() {
  await ensureDemoCurriculumSeeded();
  const ctx = await getCurrentSession();
  const units = await prisma.learningUnit.findMany({
    where: { levelCode: "LEVEL_3", publicationStatus: "PUBLISHED" },
    include: {
      currentPublishedVersion: {
        include: {
          contents: {
            orderBy: { displayOrder: "asc" },
            include: {
              articleVersion: { select: { id: true, title: true, previewContent: true, bodyContent: true } },
              videoVersion: { select: { id: true, title: true, durationSeconds: true, previewDurationSeconds: true } },
            },
          },
        },
      },
      purchaseOffer: {
        include: {
          versions: {
            where: { versionStatus: "PUBLISHED" },
            orderBy: { versionNumber: "desc" },
            take: 1,
          },
        },
      },
    },
    orderBy: { unitCode: "asc" },
  });

  const ownedSet = new Set<string>();
  let progressBySlug: Record<string, UnitProgressBadgeDTO> = {};
  let hasPremium = false;
  let subscriptionSummary: {
    packageCode: string;
    packageName: string;
    isPaidActive: boolean;
    effectiveStatus: string;
    plusCreditsRemaining: number | null;
    periodId: string | null;
    redeemedUnitCodes: string[];
  } | null = null;

  if (ctx) {
    const [purchases, subSnap, progressRows] = await Promise.all([
      prisma.userLearningUnitPurchase.findMany({
        where: { userId: ctx.user.id, entitlementStatus: "ACTIVE" },
        select: { learningUnitId: true },
      }),
      getActiveSubscriptionSnapshot({ userId: ctx.user.id }),
      prisma.userLearningUnitProgress.findMany({
        where: {
          userId: ctx.user.id,
          learningUnit: { levelCode: "LEVEL_3" },
        },
        orderBy: { lastActivityAt: "desc" },
        include: {
          learningUnit: {
            select: { slug: true, currentPublishedVersionId: true },
          },
        },
      }),
    ]);
    progressBySlug = buildUnitProgressBySlug(progressRows);
    purchases.forEach((p) => ownedSet.add(p.learningUnitId));
    hasPremium = subSnap.isPaidActive && subSnap.effectivePackageCode === "PREMIUM";
    subscriptionSummary = {
      packageCode: subSnap.effectivePackageCode,
      packageName: subSnap.packageName,
      isPaidActive: subSnap.isPaidActive,
      effectiveStatus: subSnap.effectiveStatus,
      plusCreditsRemaining: subSnap.plusCreditsRemaining,
      periodId: subSnap.activePeriod?.id ?? null,
      redeemedUnitCodes: subSnap.redeemedUnitCodes,
    };
  }

  return NextResponse.json({
    ok: true,
    subscription: subscriptionSummary,
    progressBySlug,
    units: units.map((u) => {
      const isRedeemedByPlus = Boolean(
        subscriptionSummary?.redeemedUnitCodes.includes(u.unitCode)
      );
      const accessMode = ownedSet.has(u.id)
        ? "PURCHASED"
        : hasPremium
          ? "PREMIUM_SUBSCRIPTION"
          : isRedeemedByPlus
            ? "PLUS_CREDIT"
            : "PREVIEW_ONLY";
      const offerVer = u.purchaseOffer?.versions[0] ?? null;

      return {
        id: u.id,
        unitCode: u.unitCode,
        slug: u.slug,
        title: u.title,
        accessMode,
        offer: offerVer
          ? {
              offerVersionId: offerVer.id,
              priceAmount: Number(offerVer.priceAmount),
              currencyCode: offerVer.currencyCode,
            }
          : null,
        contents:
          u.currentPublishedVersion?.contents.map((c) => ({
            id: c.id,
            contentType: c.contentType,
            previewEnabled: c.previewEnabled,
            previewLimitPercent: decimalToNumber(c.previewLimitPercent),
            previewLimitSeconds: c.previewLimitSeconds,
            title:
              c.contentType === "ARTICLE"
                ? c.articleVersion?.title
                : c.videoVersion?.title,
            // DT-13: preview tidak boleh mengirim body penuh ke client!
            previewText:
              c.contentType === "ARTICLE" && c.previewEnabled
                ? c.articleVersion?.previewContent ?? null
                : null,
            fullBody:
              c.contentType === "ARTICLE" && accessMode !== "PREVIEW_ONLY"
                ? c.articleVersion?.bodyContent ?? null
                : null,
          })) ?? [],
      };
    }),
  });
}

export async function handleUpdateLevel3PreviewConfig(req: Request) {
  await ensureDemoCurriculumSeeded();
  const ctx = await getCurrentSession();
  if (!ctx || !hasRole(ctx.user, ["CONTENT_MANAGER", "REVIEWER", "ADMIN"])) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", message: "Akses ditolak. Memerlukan peran Content Manager, Reviewer, atau Admin." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = updatePreviewConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Konfigurasi preview tidak valid." },
      { status: 400 }
    );
  }

  const content = await prisma.learningUnitVersionContent.findUnique({
    where: { id: parsed.data.contentId },
  });
  if (!content) {
    return NextResponse.json({ ok: false, message: "Konten unit tidak ditemukan." }, { status: 404 });
  }

  // DT-13: tepat satu limit terisi sesuai contentType saat previewEnabled = true
  const isArticle = content.contentType === "ARTICLE";
  const nextPercent =
    parsed.data.previewEnabled && isArticle
      ? (parsed.data.previewLimitPercent ?? 20)
      : null;
  const nextSeconds =
    parsed.data.previewEnabled && !isArticle
      ? (parsed.data.previewLimitSeconds ?? 60)
      : null;

  const updated = await prisma.learningUnitVersionContent.update({
    where: { id: content.id },
    data: {
      previewEnabled: parsed.data.previewEnabled,
      previewLimitPercent: nextPercent,
      previewLimitSeconds: nextSeconds,
    },
  });

  await recordAuditLog({
    eventType: "LEVEL3_PREVIEW_CONFIG_UPDATED",
    moduleCode: "PB-13",
    actorUserId: ctx.user.id,
    actorType: "ADMIN",
    targetEntity: "learning_unit_version_contents",
    targetId: updated.id,
    metadata: {
      previewEnabled: updated.previewEnabled,
      previewLimitPercent: decimalToNumber(updated.previewLimitPercent),
      previewLimitSeconds: updated.previewLimitSeconds,
      reason: parsed.data.reason,
    },
  });

  return NextResponse.json({
    ok: true,
    content: {
      id: updated.id,
      previewEnabled: updated.previewEnabled,
      previewLimitPercent: decimalToNumber(updated.previewLimitPercent),
      previewLimitSeconds: updated.previewLimitSeconds,
    },
  });
}
