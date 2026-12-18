import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";
import { decimalToNumber } from "@/shared/lib/format";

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
  answers: z.array(
    z.object({
      questionId: z.string().uuid(),
      selectedOptionCode: z.string().min(1),
    })
  ).min(1),
  submissionIdempotencyKey: z.string().min(6).max(120).optional(),
});

export async function handleGetLearningProgress(slug: string) {
  const ctx = await getCurrentSession();

  const unit = await prisma.learningUnit.findUnique({
    where: { slug },
    include: {
      currentPublishedVersion: {
        include: {
          contents: {
            orderBy: { displayOrder: "asc" },
            include: {
              articleVersion: { select: { id: true, title: true, estimatedReadMinutes: true } },
              videoVersion: { select: { id: true, title: true, durationSeconds: true } },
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

  const version = unit.currentPublishedVersion;
  const assessment = version.assessments[0] ?? null;

  let unitProgress = null;
  let contentProgressList: Array<{
    contentId: string;
    status: string;
    progressPercent: number;
    playbackPositionSeconds: number | null;
    watchedDurationSeconds: number | null;
  }> = [];
  let attemptHistory: Array<{
    id: string;
    attemptNumber: number;
    status: string;
    scorePercent: number | null;
    passed: boolean | null;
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

    unitProgress = uProg
      ? {
          status: uProg.progressStatus,
          progressPercent: decimalToNumber(uProg.progressPercent) ?? 0,
          requiredTotal: uProg.requiredComponentsTotal,
          requiredCompleted: uProg.requiredComponentsCompleted,
          completedAt: uProg.completedAt?.toISOString() ?? null,
        }
      : null;

    contentProgressList = cProgs.map((cp) => ({
      contentId: cp.learningUnitVersionContentId,
      status: cp.contentProgressStatus,
      progressPercent: decimalToNumber(cp.progressPercent) ?? 0,
      playbackPositionSeconds: cp.playbackPositionSeconds,
      watchedDurationSeconds: cp.watchedDurationSeconds,
    }));

    attemptHistory = attempts.map((a) => ({
      id: a.id,
      attemptNumber: a.attemptNumber,
      status: a.attemptStatus,
      scorePercent: decimalToNumber(a.scorePercent),
      passed: a.passed,
      gradedAt: a.gradedAt?.toISOString() ?? null,
    }));
  }

  return NextResponse.json({
    ok: true,
    authenticated: Boolean(ctx),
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
        durationSeconds: c.videoVersion?.durationSeconds ?? null,
      })),
    },
    assessment: assessment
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
    where: { slug },
    include: {
      currentPublishedVersion: {
        include: { contents: true },
      },
    },
  });
  if (!unit || !unit.currentPublishedVersion) {
    return NextResponse.json({ ok: false, message: "Unit tidak ditemukan." }, { status: 404 });
  }

  const version = unit.currentPublishedVersion;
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

  if (parsed.data.contentId) {
    const existing = await prisma.userLearningContentProgress.findUnique({
      where: {
        userId_learningUnitVersionContentId: {
          userId: ctx.user.id,
          learningUnitVersionContentId: parsed.data.contentId,
        },
      },
    });
    const prevPct = decimalToNumber(existing?.progressPercent) ?? 0;
    const incomingPct =
      parsed.data.eventType === "ARTICLE_COMPLETED" ||
      parsed.data.eventType === "VIDEO_PLAYBACK_ENDED"
        ? 100
        : (parsed.data.progressPercent ?? prevPct);
    const nextPct = Math.max(prevPct, incomingPct);
    const completed = nextPct >= 100 || existing?.contentProgressStatus === "COMPLETED";

    await prisma.userLearningContentProgress.upsert({
      where: {
        userId_learningUnitVersionContentId: {
          userId: ctx.user.id,
          learningUnitVersionContentId: parsed.data.contentId,
        },
      },
      update: {
        progressPercent: completed ? 100 : nextPct,
        contentProgressStatus: completed ? "COMPLETED" : "IN_PROGRESS",
        completedAt: completed ? (existing?.completedAt ?? now) : null,
        playbackPositionSeconds:
          parsed.data.positionSeconds ?? existing?.playbackPositionSeconds ?? null,
        watchedDurationSeconds:
          parsed.data.watchedDurationSeconds ?? existing?.watchedDurationSeconds ?? null,
        watchedSegments: parsed.data.watchedSegments ?? undefined,
        lastActivityAt: now,
      },
      create: {
        userId: ctx.user.id,
        learningUnitVersionContentId: parsed.data.contentId,
        progressPercent: completed ? 100 : nextPct,
        contentProgressStatus: completed ? "COMPLETED" : "IN_PROGRESS",
        completedAt: completed ? now : null,
        playbackPositionSeconds: parsed.data.positionSeconds ?? null,
        watchedDurationSeconds: parsed.data.watchedDurationSeconds ?? null,
        watchedSegments: parsed.data.watchedSegments ?? undefined,
        startedAt: now,
        lastActivityAt: now,
      },
    });
  }

  // Hitung ulang agregasi unit progress secara equal-weighting (DEC-14-01)
  const requiredContents = version.contents.filter((c) => c.isRequired);
  const progressRows = await prisma.userLearningContentProgress.findMany({
    where: {
      userId: ctx.user.id,
      learningUnitVersionContentId: { in: requiredContents.map((c) => c.id) },
    },
  });
  const pctMap = new Map(
    progressRows.map((r) => [
      r.learningUnitVersionContentId,
      decimalToNumber(r.progressPercent) ?? 0,
    ])
  );
  const total = requiredContents.length;
  const completedCount = requiredContents.filter(
    (c) => (pctMap.get(c.id) ?? 0) >= 100
  ).length;
  const avgPct =
    total > 0
      ? Math.round(
          (requiredContents.reduce((acc, c) => acc + (pctMap.get(c.id) ?? 0), 0) /
            total) *
            100
        ) / 100
      : 0;
  const unitDone = total > 0 && completedCount === total;

  const updatedUnitProgress = await prisma.userLearningUnitProgress.upsert({
    where: {
      userId_learningUnitVersionId: {
        userId: ctx.user.id,
        learningUnitVersionId: version.id,
      },
    },
    update: {
      progressStatus: unitDone ? "COMPLETED" : "IN_PROGRESS",
      progressPercent: unitDone ? 100 : avgPct,
      requiredComponentsTotal: total,
      requiredComponentsCompleted: completedCount,
      lastActivityAt: now,
      completedAt: unitDone ? now : null,
    },
    create: {
      userId: ctx.user.id,
      learningUnitId: unit.id,
      learningUnitVersionId: version.id,
      progressStatus: unitDone ? "COMPLETED" : "IN_PROGRESS",
      progressPercent: unitDone ? 100 : avgPct,
      requiredComponentsTotal: total,
      requiredComponentsCompleted: completedCount,
      startedAt: now,
      lastActivityAt: now,
      completedAt: unitDone ? now : null,
      completionPolicyVersion: "DEC-14-BASELINE-V1",
    },
  });

  return NextResponse.json({
    ok: true,
    unitProgress: {
      status: updatedUnitProgress.progressStatus,
      progressPercent: decimalToNumber(updatedUnitProgress.progressPercent) ?? 0,
      requiredTotal: updatedUnitProgress.requiredComponentsTotal,
      requiredCompleted: updatedUnitProgress.requiredComponentsCompleted,
    },
  });
}

export async function handleSubmitQuiz(req: Request, slug: string) {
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
      learningUnitVersion: { learningUnit: { slug } },
    },
    include: {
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
    return NextResponse.json({
      ok: true,
      idempotentHit: true,
      attemptId: existing.id,
      scorePercent: decimalToNumber(existing.scorePercent) ?? 0,
      passed: existing.passed ?? false,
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
    pointsPossible > 0 ? Math.round((pointsEarned / pointsPossible) * 10000) / 100 : 0;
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
  });
}
