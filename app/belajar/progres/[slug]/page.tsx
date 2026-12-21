import { notFound } from "next/navigation";
import { prisma } from "@/shared/lib/prisma";
import {
  ensureDemoCurriculumSeeded,
  resolveCanonicalCurriculumSlug,
} from "@/shared/lib/demo-curriculum-bootstrap";
import { foundationUnits } from "@/modules/foundation_learning/data/foundation-learning";
import { intermediateLearningUnits } from "@/modules/intermediate_learning/data/intermediate-learning";
import { advancedLearningUnits } from "@/modules/advanced_learning/data/advanced-learning";
import type { FoundationMedium } from "@/modules/foundation_learning/types/foundation-learning";
import {
  LearningProgressAssessmentPage,
  type LearningProgressUnitProp,
} from "@/modules/learning_progress_assessment/views/learning-progress-assessment-page";

export const dynamic = "force-dynamic";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const canonicalSlug = resolveCanonicalCurriculumSlug(slug);

  // 1. Auto-bootstrap kurikulum DEMO & lookup DB-first agar seluruh 28 unit Level 1, 2, dan 3 dapat diakses
  try {
    await ensureDemoCurriculumSeeded();
    const dbUnit = await prisma.learningUnit.findUnique({
      where: { slug: canonicalSlug },
      include: {
        currentPublishedVersion: {
          include: {
            contents: {
              orderBy: { displayOrder: "asc" },
              include: {
                articleVersion: true,
                videoVersion: true,
              },
            },
          },
        },
      },
    });

    if (dbUnit && dbUnit.currentPublishedVersion) {
      const version = dbUnit.currentPublishedVersion;
      const media: FoundationMedium[] = [];
      let videoDurationSeconds: number | undefined;

      for (const c of version.contents) {
        if (c.contentType === "ARTICLE" && c.articleVersion) {
          media.push({
            type: "ARTICLE",
            title: c.articleVersion.title,
            durationMinutes: c.articleVersion.estimatedReadMinutes ?? 5,
            body: c.articleVersion.bodyContent
              .split(/\n\n+/)
              .map((p) => p.trim())
              .filter(Boolean),
          });
        } else if (c.contentType === "VIDEO" && c.videoVersion) {
          const secs = c.videoVersion.durationSeconds ?? 240;
          videoDurationSeconds = secs;
          media.push({
            type: "VIDEO",
            title: c.videoVersion.title,
            durationMinutes: Math.max(1, Math.round(secs / 60)),
          });
        }
      }

      const objectives = Array.isArray(version.learningObjectives)
        ? version.learningObjectives.filter((o): o is string => typeof o === "string")
        : [];

      const hasArticle = media.some((m) => m.type === "ARTICLE");
      const hasVideo = media.some((m) => m.type === "VIDEO");
      const foundationMeta = foundationUnits.find(
        (item) => item.slug === dbUnit.slug
      );
      const unitProp: LearningProgressUnitProp = {
        code: dbUnit.unitCode,
        slug: dbUnit.slug,
        moduleCode: foundationMeta?.moduleCode ?? "A",
        title: version.title || dbUnit.title || dbUnit.unitCode,
        summary: version.summary,
        objectives,
        format:
          hasArticle && hasVideo ? "ARTICLE_VIDEO" : hasVideo ? "VIDEO" : "ARTICLE",
        durationMinutes: version.estimatedDurationMinutes ?? 5,
        media,
        core: true,
        inLearningPath: true,
        opened: false,
        status: "PUBLISHED",
        levelCode: dbUnit.levelCode ?? version.levelCode ?? "LEVEL_1",
        dbBacked: true,
        videoDurationSeconds,
      };

      return <LearningProgressAssessmentPage unit={unitProp} />;
    }
  } catch {
    // Jika DB sementara tidak dapat dijangkau, lanjut fallback statis
  }

  // 2. Fallback katalog statis Level 1 (Foundation)
  const foundationMatch = foundationUnits.find((item) => item.slug === canonicalSlug);
  if (foundationMatch) {
    return (
      <LearningProgressAssessmentPage
        unit={{
          ...foundationMatch,
          levelCode: "LEVEL_1",
          dbBacked: false,
        }}
      />
    );
  }

  // 3. Fallback katalog statis Level 2 (Intermediate)
  const intermediateMatch = intermediateLearningUnits.find(
    (item) => item.slug === canonicalSlug
  );
  if (intermediateMatch) {
    const media: FoundationMedium[] = [
      {
        type: "ARTICLE",
        title: intermediateMatch.article.title,
        durationMinutes: Math.max(2, intermediateMatch.durationMinutes - (intermediateMatch.video ? 2 : 0)),
        body: intermediateMatch.article.paragraphs,
      },
      ...(intermediateMatch.video
        ? [
            {
              type: "VIDEO" as const,
              title: intermediateMatch.video.title,
              durationMinutes: intermediateMatch.video.durationMinutes,
            },
          ]
        : []),
    ];
    return (
      <LearningProgressAssessmentPage
        unit={{
          code: intermediateMatch.id.toUpperCase(),
          slug: intermediateMatch.slug ?? slug,
          moduleCode: "E",
          title: intermediateMatch.title,
          summary: intermediateMatch.summary,
          objectives: intermediateMatch.article.keyPoints,
          format: intermediateMatch.video ? "ARTICLE_VIDEO" : "ARTICLE",
          durationMinutes: intermediateMatch.durationMinutes,
          media,
          core: intermediateMatch.inLearningPath,
          inLearningPath: intermediateMatch.inLearningPath,
          opened: false,
          status: "PUBLISHED",
          levelCode: "LEVEL_2",
          dbBacked: false,
        }}
      />
    );
  }

  // 4. Fallback katalog statis Level 3 (Advanced)
  const advancedMatch = advancedLearningUnits.find((item) => item.slug === canonicalSlug);
  if (advancedMatch) {
    const media: FoundationMedium[] = [];
    if (advancedMatch.hasArticle) {
      media.push({
        type: "ARTICLE",
        title: advancedMatch.title,
        durationMinutes: Math.max(
          4,
          Math.round(advancedMatch.durationMinutes * (advancedMatch.hasVideo ? 0.5 : 1))
        ),
        body: [
          advancedMatch.articlePreview ?? advancedMatch.summary,
          "Pada pembahasan lanjutan ini, evaluasi selalu dimulai dari konteks mandat produk, horizon tujuan, dan perbandingan dengan benchmark yang sepadan. Angka historis digunakan sebagai bahan pembelajaran cara membaca risiko, bukan sebagai jaminan imbal hasil masa depan.",
        ],
      });
    }
    if (advancedMatch.hasVideo) {
      media.push({
        type: "VIDEO",
        title: `Video: ${advancedMatch.title}`,
        durationMinutes: Math.max(4, Math.floor(advancedMatch.durationMinutes * 0.5)),
      });
    }
    return (
      <LearningProgressAssessmentPage
        unit={{
          code: advancedMatch.code,
          slug: advancedMatch.slug,
          moduleCode: "E",
          title: advancedMatch.title,
          summary: advancedMatch.summary,
          objectives: advancedMatch.objectives,
          format:
            advancedMatch.hasArticle && advancedMatch.hasVideo
              ? "ARTICLE_VIDEO"
              : advancedMatch.hasVideo
                ? "VIDEO"
                : "ARTICLE",
          durationMinutes: advancedMatch.durationMinutes,
          media,
          core: true,
          inLearningPath: false,
          opened: false,
          status: "PUBLISHED",
          levelCode: "LEVEL_3",
          dbBacked: false,
        }}
      />
    );
  }

  notFound();
}
