import { NextResponse } from "next/server";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { buildUnitProgressBySlug } from "@/shared/lib/learning-progress";
import { resolveEducationAccessContext } from "@/modules/education_article_management/lib/education-access";
import { resolveLevel3UnlockReason } from "@/modules/education_article_management/types/education-access";

export async function handleListVideos(req: Request) {
  const { searchParams } = new URL(req.url);
  const level = searchParams.get("level");

  const [session, { accessContext, purchasedUnitIds }, videos] = await Promise.all([
    getCurrentSession(),
    resolveEducationAccessContext(),
    prisma.educationVideo.findMany({
      where: {
        publicationStatus: "PUBLISHED",
        versions: {
          some: {
            versionStatus: "PUBLISHED",
            mediaProcessingStatus: { in: ["READY", "NOT_REQUIRED"] },
            ...(level && ["LEVEL_1", "LEVEL_2", "LEVEL_3"].includes(level)
              ? { educationLevelCode: level as "LEVEL_1" | "LEVEL_2" | "LEVEL_3" }
              : {}),
          },
        },
      },
      include: {
        versions: {
          where: { versionStatus: "PUBLISHED" },
          orderBy: { versionNumber: "desc" },
          take: 1,
          include: {
            topics: { include: { topic: true } },
            textTracks: { where: { trackStatus: "PUBLISHED" } },
            sources: true,
            learningUnitMapping: {
              select: {
                learningUnitVersion: {
                  select: {
                    learningUnitId: true,
                    learningUnit: { select: { unitCode: true, slug: true } },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { lastPublishedAt: "desc" },
    }),
  ]);

  const items = videos
    .map((vid) => {
      const v = vid.versions[0];
      if (!v) return null;
      const linkedUnits = v.learningUnitMapping.map((m) => m.learningUnitVersion);
      const isLinkedUnitPurchased = linkedUnits.some((u) =>
        purchasedUnitIds.has(u.learningUnitId)
      );
      const isLinkedUnitRedeemed = linkedUnits.some((u) =>
        accessContext.redeemedUnitCodes.includes(u.learningUnit.unitCode)
      );
      const hasAliasUnlock =
        resolveLevel3UnlockReason(accessContext, {
          slug: vid.slug,
          learningUnitCode: linkedUnits[0]?.learningUnit.unitCode,
        }) !== null;

      let hasFullAccess = false;
      if (v.educationLevelCode === "LEVEL_1") {
        hasFullAccess = true;
      } else if (v.educationLevelCode === "LEVEL_2") {
        hasFullAccess =
          accessContext.authenticated &&
          (accessContext.level2Unlimited ||
            (accessContext.level2Quota?.remaining ?? 1) > 0);
      } else {
        hasFullAccess =
          accessContext.authenticated &&
          ((accessContext.isPaidActive &&
            accessContext.packageCode === "PREMIUM") ||
            isLinkedUnitPurchased ||
            isLinkedUnitRedeemed ||
            hasAliasUnlock);
      }

      return {
        id: vid.id,
        videoCode: vid.videoCode,
        slug: vid.slug,
        versionNumber: v.versionNumber,
        title: v.title,
        excerpt: v.excerpt,
        educationLevelCode: v.educationLevelCode,
        durationSeconds: v.durationSeconds,
        previewDurationSeconds: v.previewDurationSeconds,
        mediaProcessingStatus: v.mediaProcessingStatus,
        isSponsored: v.isSponsored,
        publishedAt: v.publishedAt?.toISOString() ?? null,
        hasFullAccess,
        topics: v.topics.map((t) => ({
          topicCode: t.topic.topicCode,
          topicName: t.topic.topicName,
          isPrimary: t.isPrimary,
        })),
        hasSubtitle: v.textTracks.some((tr) => tr.trackType === "SUBTITLE"),
      };
    })
    .filter(Boolean);

  const progressRows = session
    ? await prisma.userLearningUnitProgress.findMany({
        where: { userId: session.user.id },
        orderBy: { lastActivityAt: "desc" },
        include: {
          learningUnit: {
            select: { slug: true, currentPublishedVersionId: true },
          },
        },
      })
    : [];
  const progressBySlug = buildUnitProgressBySlug(progressRows);

  return NextResponse.json({ ok: true, accessContext, progressBySlug, items });
}
