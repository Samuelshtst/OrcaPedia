import { NextResponse } from "next/server";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { decimalToNumber } from "@/shared/lib/format";
import { ensureDemoCurriculumSeeded } from "@/shared/lib/demo-curriculum-bootstrap";
import { getActiveSubscriptionSnapshot } from "@/modules/subscription_activation_lifecycle_management/lib/lifecycle-engine";

async function safeGetSubscription(userId: string, now: Date) {
  try {
    const snap = await getActiveSubscriptionSnapshot({ userId, now });
    return {
      packageCode: snap.effectivePackageCode,
      packageName: snap.packageName,
      effectiveStatus: snap.effectiveStatus,
      isPaidActive: snap.isPaidActive,
    };
  } catch {
    return {
      packageCode: "FREE" as const,
      packageName: "Free",
      effectiveStatus: "ACTIVE",
      isPaidActive: false,
    };
  }
}

export async function handleListFoundationUnits() {
  await ensureDemoCurriculumSeeded();
  const now = new Date();
  const [ctx, units] = await Promise.all([
    getCurrentSession(),
    prisma.learningUnit.findMany({
      where: { levelCode: "LEVEL_1", publicationStatus: "PUBLISHED" },
      include: {
        currentPublishedVersion: {
          include: {
            contents: {
              orderBy: { displayOrder: "asc" },
              include: {
                articleVersion: {
                  select: { id: true, title: true, estimatedReadMinutes: true },
                },
                videoVersion: {
                  select: { id: true, title: true, durationSeconds: true },
                },
              },
            },
          },
        },
      },
      orderBy: { unitCode: "asc" },
    }),
  ]);

  let subscription: {
    packageCode: string;
    packageName: string;
    effectiveStatus: string;
    isPaidActive: boolean;
  } | null = null;
  const progressBySlug: Record<
    string,
    { status: string; progressPercent: number }
  > = {};
  let learningPathSlugs: string[] = [];
  let learningPathUnits: Array<{
    unitCode: string;
    slug: string;
    title: string;
    progressStatus: string;
    progressPercent: number;
  }> = [];

  if (ctx) {
    const [subInfo, progressRows, activeAssignment] = await Promise.all([
      safeGetSubscription(ctx.user.id, now),
      prisma.userLearningUnitProgress.findMany({
        where: { userId: ctx.user.id },
        include: {
          learningUnit: { select: { id: true, slug: true, unitCode: true } },
        },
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
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    subscription = subInfo;

    for (const row of progressRows) {
      progressBySlug[row.learningUnit.slug] = {
        status: row.progressStatus,
        progressPercent: decimalToNumber(row.progressPercent) ?? 0,
      };
    }

    if (activeAssignment) {
      const level1Items = activeAssignment.template.items.filter(
        (i) => i.learningUnit.levelCode === "LEVEL_1"
      );
      learningPathSlugs = level1Items.map((i) => i.learningUnit.slug);
      learningPathUnits = level1Items.map((i) => {
        const prog = progressBySlug[i.learningUnit.slug];
        return {
          unitCode: i.learningUnit.unitCode,
          slug: i.learningUnit.slug,
          title: i.learningUnit.title ?? i.learningUnit.unitCode,
          progressStatus: prog?.status ?? "NOT_STARTED",
          progressPercent: prog?.progressPercent ?? 0,
        };
      });
    }
  }

  return NextResponse.json({
    ok: true,
    // BR-11: Level 1 selalu gratis unlimited, tidak ada paywall/kuota
    accessPolicy: "LEVEL_1_FREE_UNLIMITED",
    authenticated: Boolean(ctx),
    user: ctx
      ? {
          id: ctx.user.id,
          fullName: ctx.user.fullName,
          role: ctx.user.role,
        }
      : null,
    subscription,
    progressBySlug,
    learningPathSlugs,
    learningPathUnits,
    units: units.map((u) => ({
      id: u.id,
      unitCode: u.unitCode,
      slug: u.slug,
      title: u.title,
      levelCode: u.levelCode,
      publishedAt: u.publishedAt?.toISOString() ?? null,
      version: u.currentPublishedVersion
        ? {
            id: u.currentPublishedVersion.id,
            versionNumber: u.currentPublishedVersion.versionNumber,
            summary: u.currentPublishedVersion.summary,
            learningObjectives: u.currentPublishedVersion.learningObjectives,
            estimatedDurationMinutes:
              u.currentPublishedVersion.estimatedDurationMinutes,
            contents: u.currentPublishedVersion.contents.map((c) => ({
              id: c.id,
              contentType: c.contentType,
              displayOrder: c.displayOrder,
              contentRole: c.contentRole,
              isRequired: c.isRequired,
              title:
                c.contentType === "ARTICLE"
                  ? c.articleVersion?.title
                  : c.videoVersion?.title,
            })),
          }
        : null,
    })),
  });
}
