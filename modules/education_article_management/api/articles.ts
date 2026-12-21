import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession, hasRole } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";
import { buildUnitProgressBySlug } from "@/shared/lib/learning-progress";
import { resolveEducationAccessContext } from "@/modules/education_article_management/lib/education-access";
import { resolveLevel3UnlockReason } from "@/modules/education_article_management/types/education-access";

const createDraftArticleSchema = z.object({
  articleCode: z.string().trim().min(3).max(80),
  slug: z.string().trim().min(3).max(200),
  title: z.string().trim().min(5).max(250),
  excerpt: z.string().trim().min(10).max(600),
  bodyContent: z.string().trim().min(20),
  previewContent: z.string().optional(),
  educationLevelCode: z.enum(["LEVEL_1", "LEVEL_2", "LEVEL_3"]),
  topicCodes: z.array(z.string()).min(1),
  estimatedReadMinutes: z.number().int().positive().max(60).optional(),
  isSponsored: z.boolean().default(false),
  sponsorDisclosureReference: z.string().optional(),
});

export async function handleListArticles(req: Request) {
  const { searchParams } = new URL(req.url);
  const level = searchParams.get("level");
  const topicSlug = searchParams.get("topic");

  const [session, { accessContext, purchasedUnitIds }, articles] = await Promise.all([
    getCurrentSession(),
    resolveEducationAccessContext(),
    prisma.educationArticle.findMany({
      where: {
        publicationStatus: "PUBLISHED",
        versions: {
          some: {
            versionStatus: "PUBLISHED",
            ...(level && ["LEVEL_1", "LEVEL_2", "LEVEL_3"].includes(level)
              ? { educationLevelCode: level as "LEVEL_1" | "LEVEL_2" | "LEVEL_3" }
              : {}),
            ...(topicSlug
              ? { topics: { some: { topic: { slug: topicSlug } } } }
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
            topics: { include: { topic: true }, orderBy: { displayOrder: "asc" } },
            sources: { orderBy: { displayOrder: "asc" } },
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

  // Server-side gating berdasarkan PB-20 (langganan), PB-12 (kuota Level 2), dan PB-16 (My Library)
  const items = articles
    .map((art) => {
      const v = art.versions[0];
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
          slug: art.slug,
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
        id: art.id,
        articleCode: art.articleCode,
        slug: art.slug,
        versionNumber: v.versionNumber,
        title: v.title,
        excerpt: v.excerpt,
        educationLevelCode: v.educationLevelCode,
        estimatedReadMinutes: v.estimatedReadMinutes,
        isSponsored: v.isSponsored,
        sponsorDisclosureReference: v.sponsorDisclosureReference,
        publishedAt: v.publishedAt?.toISOString() ?? null,
        previewContent: v.previewContent,
        bodyContent: hasFullAccess ? v.bodyContent : null,
        hasFullAccess,
        topics: v.topics.map((t) => ({
          topicCode: t.topic.topicCode,
          topicName: t.topic.topicName,
          slug: t.topic.slug,
          isPrimary: t.isPrimary,
        })),
        sources: v.sources.map((s) => ({
          sourceTitle: s.sourceTitle,
          publisherName: s.publisherName,
          sourceUrl: s.sourceUrl,
        })),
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

export async function handleCreateArticleDraft(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx || !hasRole(ctx.user, ["CONTENT_MANAGER", "ADMIN"])) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", message: "Hanya Content Manager atau Admin yang dapat membuat draft artikel." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = createDraftArticleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Payload artikel tidak valid." },
      { status: 400 }
    );
  }

  if (parsed.data.isSponsored && !parsed.data.sponsorDisclosureReference?.trim()) {
    return NextResponse.json(
      { ok: false, message: "Artikel bersponsor wajib mencantumkan referensi disclosure." },
      { status: 400 }
    );
  }

  const topics = await prisma.educationTopic.findMany({
    where: { topicCode: { in: parsed.data.topicCodes }, topicStatus: "ACTIVE" },
  });
  if (topics.length === 0) {
    return NextResponse.json(
      { ok: false, message: "Pilih minimal 1 topik aktif yang valid." },
      { status: 400 }
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const art = await tx.educationArticle.create({
      data: {
        articleCode: parsed.data.articleCode,
        slug: parsed.data.slug.toLowerCase(),
        ownerUserId: ctx.user.id,
        createdByUserId: ctx.user.id,
        publicationStatus: "DRAFT",
      },
    });

    const ver = await tx.educationArticleVersion.create({
      data: {
        articleId: art.id,
        versionNumber: 1,
        title: parsed.data.title,
        excerpt: parsed.data.excerpt,
        bodyFormat: "MARKDOWN",
        bodyContent: parsed.data.bodyContent,
        previewContent: parsed.data.previewContent ?? null,
        educationLevelCode: parsed.data.educationLevelCode,
        estimatedReadMinutes: parsed.data.estimatedReadMinutes ?? 4,
        versionStatus: "DRAFT",
        authorUserId: ctx.user.id,
        isSponsored: parsed.data.isSponsored,
        sponsorDisclosureReference: parsed.data.sponsorDisclosureReference ?? null,
      },
    });

    await tx.educationArticleVersionTopic.createMany({
      data: topics.map((t, idx) => ({
        articleVersionId: ver.id,
        topicId: t.id,
        isPrimary: idx === 0,
        displayOrder: idx + 1,
      })),
    });

    return { art, ver };
  });

  await recordAuditLog({
    eventType: "ARTICLE_DRAFT_CREATED",
    moduleCode: "PB-09",
    actorUserId: ctx.user.id,
    actorType: "ADMIN",
    targetEntity: "education_articles",
    targetId: created.art.id,
  });

  return NextResponse.json(
    { ok: true, articleId: created.art.id, versionId: created.ver.id },
    { status: 201 }
  );
}
