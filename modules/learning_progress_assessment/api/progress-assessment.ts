import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";
import { decimalToNumber } from "@/shared/lib/format";
import {
  ensureDemoCurriculumSeeded,
  resolveCanonicalCurriculumSlug,
} from "@/shared/lib/demo-curriculum-bootstrap";
import { resolveEducationAccessContext } from "@/modules/education_article_management/lib/education-access";
import { resolveLevel3UnlockReason } from "@/modules/education_article_management/types/education-access";

const ARTICLE_COMPLETION_THRESHOLD = 90;
const VIDEO_COMPLETION_THRESHOLD = 90;

const progressEventSchema = z.object({
  eventId: z.string().min(6).max(120).optional(),
  contentId: z.string().uuid().optional(),
  eventType: z.enum([
    "ARTICLE_OPENED",
    "ARTICLE_PROGRESS_UPDATED",
    "ARTICLE_COMPLETED",
    "VIDEO_PLAYBACK_STARTED",
    "VIDEO_PROGRESS_UPDATED",
    "VIDEO_PLAYBACK_ENDED",
    "UNIT_OPENED",
  ]),
  progressPercent: z.number().min(0).max(100).optional(),
  positionSeconds: z.number().int().min(0).optional(),
  watchedDurationSeconds: z.number().int().min(0).optional(),
  watchedSegments: z.array(z.tuple([z.number(), z.number()])).optional(),
});

const quizSubmitSchema = z.object({
  assessmentId: z.string().uuid(),
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        selectedOptionCode: z.string().min(1),
      })
    )
    .min(1),
  submissionIdempotencyKey: z.string().min(6).max(120).optional(),
});

export type UnitProgressSummary = {
  status: "IN_PROGRESS" | "COMPLETED";
  progressPercent: number;
  requiredTotal: number;
  requiredCompleted: number;
  completedAt: string | null;
  lastActivityAt: string;
};

/**
 * Hitung ulang agregasi UserLearningUnitProgress secara equal-weighting (DT-14 §5.1).
 * Mencakup seluruh konten wajib (`isRequired: true`) DAN assessment wajib (`PUBLISHED`,
 * `isRequiredForUnitCompletion: true`). Nilai progressPercent dibatasi maks 99 selama `!unitDone`.
 */
export async function recalculateUnitProgress(
  userId: string,
  learningUnitId: string,
  learningUnitVersionId: string,
  now = new Date()
): Promise<UnitProgressSummary> {
  const [requiredContents, requiredAssessments, existingUnitProg] =
    await Promise.all([
      prisma.learningUnitVersionContent.findMany({
        where: { learningUnitVersionId, isRequired: true },
        select: { id: true },
      }),
      prisma.learningAssessment.findMany({
        where: {
          learningUnitVersionId,
          assessmentStatus: "PUBLISHED",
          isRequiredForUnitCompletion: true,
        },
        select: {
          id: true,
          requiresPassForCompletion: true,
        },
      }),
      prisma.userLearningUnitProgress.findUnique({
        where: {
          userId_learningUnitVersionId: { userId, learningUnitVersionId },
        },
      }),
    ]);

  const [contentRows, gradedAttempts] = await Promise.all([
    requiredContents.length > 0
      ? prisma.userLearningContentProgress.findMany({
          where: {
            userId,
            learningUnitVersionContentId: {
              in: requiredContents.map((c) => c.id),
            },
          },
          select: {
            learningUnitVersionContentId: true,
            contentProgressStatus: true,
            progressPercent: true,
          },
        })
      : Promise.resolve([]),
    requiredAssessments.length > 0
      ? prisma.learningAssessmentAttempt.findMany({
          where: {
            userId,
            assessmentId: { in: requiredAssessments.map((a) => a.id) },
            attemptStatus: "GRADED",
          },
          select: {
            assessmentId: true,
            passed: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const contentMap = new Map(
    contentRows.map((r) => [r.learningUnitVersionContentId, r])
  );

  let sumPct = 0;
  let completedContentCount = 0;
  for (const c of requiredContents) {
    const row = contentMap.get(c.id);
    if (row?.contentProgressStatus === "COMPLETED") {
      sumPct += 100;
      completedContentCount += 1;
    } else {
      sumPct += Math.min(99, Math.round(decimalToNumber(row?.progressPercent) ?? 0));
    }
  }

  let completedAssessmentCount = 0;
  for (const a of requiredAssessments) {
    const done = gradedAttempts.some(
      (att) =>
        att.assessmentId === a.id &&
        (a.requiresPassForCompletion ? att.passed === true : true)
    );
    if (done) {
      sumPct += 100;
      completedAssessmentCount += 1;
    }
  }

  const requiredTotal = requiredContents.length + requiredAssessments.length;
  const requiredCompleted = completedContentCount + completedAssessmentCount;
  const unitDone = requiredTotal > 0 && requiredCompleted === requiredTotal;
  const rawAvg = requiredTotal > 0 ? sumPct / requiredTotal : 0;
  const progressPercent = unitDone ? 100 : Math.min(99, Math.floor(rawAvg));
  const completedAt = unitDone
    ? (existingUnitProg?.completedAt ?? now)
    : existingUnitProg?.progressStatus === "COMPLETED"
      ? (existingUnitProg.completedAt ?? now)
      : null;
  const finalStatus: "IN_PROGRESS" | "COMPLETED" = unitDone
    ? "COMPLETED"
    : "IN_PROGRESS";

  const saved = await prisma.userLearningUnitProgress.upsert({
    where: {
      userId_learningUnitVersionId: { userId, learningUnitVersionId },
    },
    update: {
      progressStatus: finalStatus,
      progressPercent,
      requiredComponentsTotal: requiredTotal,
      requiredComponentsCompleted: requiredCompleted,
      lastActivityAt: now,
      completedAt: finalStatus === "COMPLETED" ? (completedAt ?? now) : null,
    },
    create: {
      userId,
      learningUnitId,
      learningUnitVersionId,
      progressStatus: finalStatus,
      progressPercent,
      requiredComponentsTotal: requiredTotal,
      requiredComponentsCompleted: requiredCompleted,
      startedAt: now,
      lastActivityAt: now,
      completedAt: finalStatus === "COMPLETED" ? now : null,
      completionPolicyVersion: "DEC-14-BASELINE-V1",
    },
  });

  return {
    status: saved.progressStatus,
    progressPercent: decimalToNumber(saved.progressPercent) ?? 0,
    requiredTotal: saved.requiredComponentsTotal,
    requiredCompleted: saved.requiredComponentsCompleted,
    completedAt: saved.completedAt?.toISOString() ?? null,
    lastActivityAt: saved.lastActivityAt.toISOString(),
  };
}

async function resolveUnitAccessState(
  userId: string | null,
  unit: { id: string; unitCode: string; slug: string; levelCode: string | null }
): Promise<"OPEN" | "LEVEL_2_LOCKED" | "LEVEL_3_LOCKED"> {
  if (!unit.levelCode || unit.levelCode === "LEVEL_1") {
    return "OPEN";
  }

  const { accessContext } = await resolveEducationAccessContext();

  if (unit.levelCode === "LEVEL_3") {
    const unlock = resolveLevel3UnlockReason(accessContext, {
      slug: unit.slug,
      learningUnitCode: unit.unitCode,
    });
    return unlock ? "OPEN" : "LEVEL_3_LOCKED";
  }

  // LEVEL_2
  if (!userId) return "LEVEL_2_LOCKED";
  if (accessContext.level2Unlimited) return "OPEN";

  const existingConsumption = await prisma.learningLevel2QuotaConsumption.findFirst({
    where: {
      userId,
      learningUnitId: unit.id,
      consumptionStatus: "CONSUMED",
      quotaWindow: { windowStatus: "ACTIVE" },
    },
    select: { id: true },
  });
  if (existingConsumption) return "OPEN";

  const remaining = accessContext.level2Quota?.remaining ?? 3;
  return remaining > 0 ? "OPEN" : "LEVEL_2_LOCKED";
}

export async function handleGetLearningProgress(slug: string) {
  await ensureDemoCurriculumSeeded();
  const canonicalSlug = resolveCanonicalCurriculumSlug(slug);
  const ctx = await getCurrentSession();

  const unit = await prisma.learningUnit.findUnique({
    where: { slug: canonicalSlug },
    include: {
      currentPublishedVersion: {
        include: {
          contents: {
            orderBy: { displayOrder: "asc" },
            include: {
              articleVersion: {
                select: {
                  id: true,
                  title: true,
                  estimatedReadMinutes: true,
                  bodyContent: true,
                },
              },
              videoVersion: {
                select: { id: true, title: true, durationSeconds: true },
              },
            },
          },
          assessments: {
            where: { assessmentStatus: "PUBLISHED" },
            orderBy: { versionNumber: "desc" },
            take: 1,
            include: {
              questions: {
                orderBy: { questionOrder: "asc" },
                include: {
                  // DT-14 KEAMANAN KRITIS: JANGAN PERNAH SELECT isCorrect untuk respons ke browser!
                  options: {
                    orderBy: { optionOrder: "asc" },
                    select: {
                      id: true,
                      optionCode: true,
                      optionOrder: true,
                      optionText: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!unit || !unit.currentPublishedVersion) {
    return NextResponse.json(
      { ok: false, code: "UNIT_NOT_FOUND", message: "Unit belajar tidak ditemukan." },
      { status: 404 }
    );
  }

  const accessState = await resolveUnitAccessState(ctx?.user.id ?? null, unit);
  const version = unit.currentPublishedVersion;
  const assessment = version.assessments[0] ?? null;

  let unitProgress: UnitProgressSummary | null = null;
  let contentProgressList: Array<{
    contentId: string;
    contentType: string;
    status: string;
    progressPercent: number;
    readingProgressPercent: number | null;
    playbackPositionSeconds: number | null;
    watchedDurationSeconds: number | null;
    watchedSegments: Array<[number, number]> | null;
    lastActivityAt: string;
  }> = [];
  let attemptHistory: Array<{
    id: string;
    attemptNumber: number;
    status: string;
    scorePercent: number | null;
    passed: boolean | null;
    startedAt: string;
    gradedAt: string | null;
  }> = [];

  if (ctx) {
    const [uProg, cProgs, attempts] = await Promise.all([
      prisma.userLearningUnitProgress.findUnique({
        where: {
          userId_learningUnitVersionId: {
            userId: ctx.user.id,
            learningUnitVersionId: version.id,
          },
        },
      }),
      prisma.userLearningContentProgress.findMany({
        where: {
          userId: ctx.user.id,
          learningUnitVersionContentId: { in: version.contents.map((c) => c.id) },
        },
      }),
      assessment
        ? prisma.learningAssessmentAttempt.findMany({
            where: { userId: ctx.user.id, assessmentId: assessment.id },
            orderBy: { attemptNumber: "desc" },
            take: 10,
          })
        : Promise.resolve([]),
    ]);

    const contentTypeMap = new Map(version.contents.map((c) => [c.id, c.contentType]));

    unitProgress = uProg
      ? {
          status: uProg.progressStatus,
          progressPercent: decimalToNumber(uProg.progressPercent) ?? 0,
          requiredTotal: uProg.requiredComponentsTotal,
          requiredCompleted: uProg.requiredComponentsCompleted,
          completedAt: uProg.completedAt?.toISOString() ?? null,
          lastActivityAt: uProg.lastActivityAt.toISOString(),
        }
      : null;

    contentProgressList = cProgs.map((cp) => ({
      contentId: cp.learningUnitVersionContentId,
      contentType: contentTypeMap.get(cp.learningUnitVersionContentId) ?? "ARTICLE",
      status: cp.contentProgressStatus,
      progressPercent: decimalToNumber(cp.progressPercent) ?? 0,
      readingProgressPercent: decimalToNumber(cp.readingProgressPercent),
      playbackPositionSeconds: cp.playbackPositionSeconds,
      watchedDurationSeconds: cp.watchedDurationSeconds,
      watchedSegments: Array.isArray(cp.watchedSegments)
        ? (cp.watchedSegments as Array<[number, number]>)
        : null,
      lastActivityAt: cp.lastActivityAt.toISOString(),
    }));

    attemptHistory = attempts.map((a) => ({
      id: a.id,
      attemptNumber: a.attemptNumber,
      status: a.attemptStatus,
      scorePercent: decimalToNumber(a.scorePercent),
      passed: a.passed,
      startedAt: a.startedAt.toISOString(),
      gradedAt: a.gradedAt?.toISOString() ?? null,
    }));
  }

  const isOpen = accessState === "OPEN";

  return NextResponse.json({
    ok: true,
    authenticated: Boolean(ctx),
    accessState,
    unit: {
      id: unit.id,
      unitCode: unit.unitCode,
      slug: unit.slug,
      title: unit.title,
      levelCode: unit.levelCode,
      versionId: version.id,
      versionNumber: version.versionNumber,
      contents: version.contents.map((c) => ({
        id: c.id,
        contentType: c.contentType,
        contentRole: c.contentRole,
        isRequired: c.isRequired,
        title:
          c.contentType === "ARTICLE"
            ? c.articleVersion?.title
            : c.videoVersion?.title,
        bodyContent:
          isOpen && c.contentType === "ARTICLE"
            ? (c.articleVersion?.bodyContent ?? null)
            : null,
        durationSeconds: c.videoVersion?.durationSeconds ?? null,
      })),
    },
    assessment:
      isOpen && assessment
        ? {
            id: assessment.id,
            assessmentCode: assessment.assessmentCode,
            title: assessment.title,
            instructions: assessment.instructions,
            passScorePercent: decimalToNumber(assessment.passScorePercent) ?? 70,
            questions: assessment.questions.map((q) => ({
              id: q.id,
              questionCode: q.questionCode,
              questionOrder: q.questionOrder,
              questionType: q.questionType,
              questionText: q.questionText,
              points: decimalToNumber(q.points) ?? 50,
              options: q.options,
            })),
          }
        : null,
    unitProgress,
    contentProgress: contentProgressList,
    attemptHistory,
  });
}

export async function handleRecordProgressEvent(req: Request, slug: string) {
  await ensureDemoCurriculumSeeded();
  const canonicalSlug = resolveCanonicalCurriculumSlug(slug);
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, code: "GUEST_NOT_TRACKED", message: "Masuk akun untuk menyimpan progres belajar." },
      { status: 401 }
    );
  }

  const body = await req.json();
  const parsed = progressEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Payload progres tidak valid." }, { status: 400 });
  }

  const unit = await prisma.learningUnit.findUnique({
    where: { slug: canonicalSlug },
    include: {
      currentPublishedVersion: {
        include: {
          contents: {
            include: {
              videoVersion: { select: { durationSeconds: true } },
            },
          },
        },
      },
    },
  });
  if (!unit || !unit.currentPublishedVersion) {
    return NextResponse.json({ ok: false, message: "Unit tidak ditemukan." }, { status: 404 });
  }

  const version = unit.currentPublishedVersion;
  let contentRow: (typeof version.contents)[number] | null = null;
  if (parsed.data.contentId) {
    contentRow = version.contents.find((c) => c.id === parsed.data.contentId) ?? null;
    if (!contentRow) {
      return NextResponse.json(
        { ok: false, message: "Komponen konten tidak cocok dengan versi unit ini." },
        { status: 400 }
      );
    }
  }

  const now = new Date();
  const eventId = parsed.data.eventId ?? crypto.randomUUID();

  await prisma.learningActivityEvent.upsert({
    where: { eventId },
    update: {},
    create: {
      eventId,
      userId: ctx.user.id,
      learningUnitId: unit.id,
      learningUnitVersionId: version.id,
      learningUnitVersionContentId: parsed.data.contentId ?? null,
      eventType: parsed.data.eventType,
      sourceModule: "PB14",
      sourceEventAt: now,
      receivedAt: now,
      progressPercent: parsed.data.progressPercent ?? null,
      positionSeconds: parsed.data.positionSeconds ?? null,
      processingStatus: "PROCESSED",
      processedAt: now,
    },
  });

  if (contentRow) {
    const existing = await prisma.userLearningContentProgress.findUnique({
      where: {
        userId_learningUnitVersionContentId: {
          userId: ctx.user.id,
          learningUnitVersionContentId: contentRow.id,
        },
      },
    });
    const prevPct = decimalToNumber(existing?.progressPercent) ?? 0;
    const prevReadingPct = decimalToNumber(existing?.readingProgressPercent) ?? prevPct;
    const alreadyDone = existing?.contentProgressStatus === "COMPLETED";

    if (contentRow.contentType === "ARTICLE") {
      const nextReadingPct = Math.max(
        prevReadingPct,
        parsed.data.progressPercent ?? prevReadingPct
      );
      // DT-14: Artikel HANYA selesai pada ARTICLE_COMPLETED setelah kedalaman baca >= 90%
      const completed =
        alreadyDone ||
        (parsed.data.eventType === "ARTICLE_COMPLETED" &&
          nextReadingPct >= ARTICLE_COMPLETION_THRESHOLD);
      const nextPct = completed ? 100 : Math.min(99, nextReadingPct);

      await prisma.userLearningContentProgress.upsert({
        where: {
          userId_learningUnitVersionContentId: {
            userId: ctx.user.id,
            learningUnitVersionContentId: contentRow.id,
          },
        },
        update: {
          progressPercent: nextPct,
          readingProgressPercent: completed ? 100 : nextReadingPct,
          contentProgressStatus: completed ? "COMPLETED" : "IN_PROGRESS",
          completedAt: completed ? (existing?.completedAt ?? now) : null,
          lastActivityAt: now,
        },
        create: {
          userId: ctx.user.id,
          learningUnitVersionContentId: contentRow.id,
          progressPercent: nextPct,
          readingProgressPercent: completed ? 100 : nextReadingPct,
          contentProgressStatus: completed ? "COMPLETED" : "IN_PROGRESS",
          completedAt: completed ? now : null,
          startedAt: now,
          lastActivityAt: now,
        },
      });
    } else {
      // VIDEO
      const durationSec = contentRow.videoVersion?.durationSeconds ?? null;
      const incomingWatched =
        parsed.data.watchedDurationSeconds ?? existing?.watchedDurationSeconds ?? null;
      const maxWatched =
        durationSec && incomingWatched !== null
          ? Math.min(durationSec, incomingWatched)
          : incomingWatched;
      const coveragePct =
        durationSec && durationSec > 0 && maxWatched !== null
          ? Math.min(100, Math.round((maxWatched / durationSec) * 100))
          : (parsed.data.progressPercent ?? prevPct);

      const completed =
        alreadyDone ||
        parsed.data.eventType === "VIDEO_PLAYBACK_ENDED" ||
        coveragePct >= VIDEO_COMPLETION_THRESHOLD;
      const nextPct = completed ? 100 : Math.min(99, Math.max(prevPct, coveragePct));

      await prisma.userLearningContentProgress.upsert({
        where: {
          userId_learningUnitVersionContentId: {
            userId: ctx.user.id,
            learningUnitVersionContentId: contentRow.id,
          },
        },
        update: {
          progressPercent: nextPct,
          contentProgressStatus: completed ? "COMPLETED" : "IN_PROGRESS",
          completedAt: completed ? (existing?.completedAt ?? now) : null,
          playbackPositionSeconds:
            parsed.data.positionSeconds ?? existing?.playbackPositionSeconds ?? null,
          watchedDurationSeconds: maxWatched ?? existing?.watchedDurationSeconds ?? null,
          watchedSegments: parsed.data.watchedSegments ?? undefined,
          lastActivityAt: now,
        },
        create: {
          userId: ctx.user.id,
          learningUnitVersionContentId: contentRow.id,
          progressPercent: nextPct,
          contentProgressStatus: completed ? "COMPLETED" : "IN_PROGRESS",
          completedAt: completed ? now : null,
          playbackPositionSeconds: parsed.data.positionSeconds ?? null,
          watchedDurationSeconds: maxWatched ?? null,
          watchedSegments: parsed.data.watchedSegments ?? undefined,
          startedAt: now,
          lastActivityAt: now,
        },
      });
    }
  }

  const unitProgress = await recalculateUnitProgress(
    ctx.user.id,
    unit.id,
    version.id,
    now
  );

  return NextResponse.json({
    ok: true,
    unitProgress,
  });
}

export async function handleSubmitQuiz(req: Request, slug: string) {
  await ensureDemoCurriculumSeeded();
  const canonicalSlug = resolveCanonicalCurriculumSlug(slug);
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, message: "Masuk akun terlebih dahulu untuk mengerjakan kuis." },
      { status: 401 }
    );
  }

  const body = await req.json();
  const parsed = quizSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "Jawaban kuis belum lengkap atau tidak valid." },
      { status: 400 }
    );
  }

  const assessment = await prisma.learningAssessment.findFirst({
    where: {
      id: parsed.data.assessmentId,
      assessmentStatus: "PUBLISHED",
      learningUnitVersion: { learningUnit: { slug: canonicalSlug } },
    },
    include: {
      learningUnitVersion: {
        select: { id: true, learningUnitId: true },
      },
      questions: {
        orderBy: { questionOrder: "asc" },
        include: { options: true },
      },
    },
  });

  if (!assessment) {
    return NextResponse.json({ ok: false, message: "Kuis tidak ditemukan." }, { status: 404 });
  }

  const subKey = parsed.data.submissionIdempotencyKey ?? crypto.randomUUID();
  const existing = await prisma.learningAssessmentAttempt.findUnique({
    where: { submissionIdempotencyKey: subKey },
    include: { answers: true },
  });
  if (existing) {
    const unitProgress = await recalculateUnitProgress(
      ctx.user.id,
      assessment.learningUnitVersion.learningUnitId,
      assessment.learningUnitVersion.id
    );
    return NextResponse.json({
      ok: true,
      idempotentHit: true,
      attemptId: existing.id,
      attemptNumber: existing.attemptNumber,
      scorePercent: decimalToNumber(existing.scorePercent) ?? 0,
      passScorePercent: decimalToNumber(assessment.passScorePercent) ?? 70,
      passed: existing.passed ?? false,
      gradedAt: existing.gradedAt?.toISOString() ?? null,
      unitProgress,
    });
  }

  // Server-side grading terhadap learning_assessment_options.isCorrect (DT-14)
  const answerByQ = new Map(
    parsed.data.answers.map((a) => [a.questionId, a.selectedOptionCode])
  );
  let pointsPossible = 0;
  let pointsEarned = 0;
  const now = new Date();

  const gradedDetails: Array<{
    questionId: string;
    questionCode: string;
    selectedOptionCode: string | null;
    isCorrect: boolean;
    pointsAwarded: number;
    explanationText: string | null;
  }> = [];

  for (const q of assessment.questions) {
    const qPoints = decimalToNumber(q.points) ?? 50;
    pointsPossible += qPoints;
    const selectedCode = answerByQ.get(q.id) ?? null;
    const matchedOpt = q.options.find((o) => o.optionCode === selectedCode);
    const isCorrect = Boolean(matchedOpt?.isCorrect);
    const awarded = isCorrect ? qPoints : 0;
    pointsEarned += awarded;

    gradedDetails.push({
      questionId: q.id,
      questionCode: q.questionCode,
      selectedOptionCode: selectedCode,
      isCorrect,
      pointsAwarded: awarded,
      explanationText: q.explanationText,
    });
  }

  const scorePercent =
    pointsPossible > 0
      ? Math.round((pointsEarned / pointsPossible) * 10000) / 100
      : 0;
  const passThreshold = decimalToNumber(assessment.passScorePercent) ?? 70;
  const passed = scorePercent >= passThreshold;

  const prevCount = await prisma.learningAssessmentAttempt.count({
    where: { userId: ctx.user.id, assessmentId: assessment.id },
  });

  const attempt = await prisma.learningAssessmentAttempt.create({
    data: {
      userId: ctx.user.id,
      assessmentId: assessment.id,
      attemptNumber: prevCount + 1,
      attemptStatus: "GRADED",
      startedAt: now,
      lastActivityAt: now,
      submittedAt: now,
      gradedAt: now,
      pointsEarned,
      pointsPossible,
      scorePercent,
      passed,
      idempotencyKey: `att:${subKey}`,
      submissionIdempotencyKey: subKey,
      answers: {
        create: gradedDetails.map((d) => ({
          questionId: d.questionId,
          answerPayload: { selectedOptionCode: d.selectedOptionCode },
          isCorrect: d.isCorrect,
          pointsAwarded: d.pointsAwarded,
          answeredAt: now,
          gradedAt: now,
        })),
      },
    },
  });

  const unitProgress = await recalculateUnitProgress(
    ctx.user.id,
    assessment.learningUnitVersion.learningUnitId,
    assessment.learningUnitVersion.id,
    now
  );

  await recordAuditLog({
    eventType: "ASSESSMENT_GRADED",
    moduleCode: "PB-14",
    actorUserId: ctx.user.id,
    targetEntity: "learning_assessment_attempts",
    targetId: attempt.id,
    metadata: { assessmentCode: assessment.assessmentCode, scorePercent, passed },
  });

  return NextResponse.json({
    ok: true,
    attemptId: attempt.id,
    attemptNumber: attempt.attemptNumber,
    scorePercent,
    passScorePercent: passThreshold,
    passed,
    gradedAt: now.toISOString(),
    details: gradedDetails,
    unitProgress,
  });
}
