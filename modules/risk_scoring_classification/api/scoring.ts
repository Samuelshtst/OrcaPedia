import { NextResponse } from "next/server";
import type { RiskCategory } from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession, hasRole } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";
import { decimalToNumber } from "@/shared/lib/format";
import { evaluateFinancialReadiness } from "@/modules/financial_readiness_profile_result/api/readiness";
import { assignLearningPathForUser } from "@/modules/dashboard_personalized_learning_path/api/dashboard";

/**
 * Engine scoring server-side deterministik & idempoten (DT-06).
 * Memilih ruleset PUBLISHED berdasarkan attempt.submittedAt dan menyimpan result + details atomik.
 */
export async function scoreSubmittedAttempt(attemptId: string) {
  const attempt = await prisma.riskAssessmentAttempt.findUnique({
    where: { id: attemptId },
    include: { answers: true },
  });

  if (!attempt || attempt.status !== "SUBMITTED" || !attempt.submittedAt) {
    return { ok: false as const, code: "ATTEMPT_NOT_SUBMITTED" };
  }

  const submittedAt = attempt.submittedAt;
  const candidateRuleSets = await prisma.riskScoringRuleSet.findMany({
    where: {
      templateId: attempt.templateId,
      status: { in: ["PUBLISHED", "ARCHIVED"] },
      effectiveFrom: { lte: submittedAt },
      OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: submittedAt } }],
    },
    include: {
      questionRules: true,
      optionRules: { where: { isActive: true } },
      classificationBands: true,
    },
  });

  const eligible = candidateRuleSets.filter(
    (rs) => rs.status === "PUBLISHED" || (rs.archivedAt && rs.archivedAt > submittedAt)
  );

  if (eligible.length !== 1) {
    return { ok: false as const, code: "CONFIGURATION_NOT_READY" };
  }

  const ruleSet = eligible[0];

  // Cek idempotency: jika hasil untuk (attemptId, ruleSetId) sudah ada, kembalikan
  const existing = await prisma.riskAssessmentResult.findUnique({
    where: {
      attemptId_ruleSetId: { attemptId: attempt.id, ruleSetId: ruleSet.id },
    },
  });
  if (existing) {
    return { ok: true as const, result: existing, idempotentHit: true };
  }

  const qRuleByQuestion = new Map(ruleSet.questionRules.map((q) => [q.questionId, q]));
  const oRuleByPair = new Map(
    ruleSet.optionRules.map((o) => [`${o.questionId}:${o.optionId}`, o])
  );

  let totalScore = 0;
  const detailsData: Array<{
    answerId: string;
    questionId: string;
    optionId: string;
    scoreValueSnapshot: number;
    weightFactorSnapshot: number;
    contributionValue: number;
    calculationDetailCode: string;
  }> = [];

  for (const ans of attempt.answers) {
    const qRule = qRuleByQuestion.get(ans.questionId);
    if (!qRule || !qRule.isScored) continue;

    const oRule = oRuleByPair.get(`${ans.questionId}:${ans.selectedOptionId}`);
    const scoreVal = decimalToNumber(oRule?.scoreValue) ?? 0;
    const weight = decimalToNumber(qRule.weightFactor) ?? 1;
    const contribution = scoreVal * weight;
    totalScore += contribution;

    detailsData.push({
      answerId: ans.id,
      questionId: ans.questionId,
      optionId: ans.selectedOptionId,
      scoreValueSnapshot: scoreVal,
      weightFactorSnapshot: weight,
      contributionValue: contribution,
      calculationDetailCode: ruleSet.calculationMethodCode ?? "WEIGHTED_SUM_V1",
    });
  }

  // Cocokkan totalScore dengan band tanpa gap/overlap
  let matchedCategory: RiskCategory | null = null;
  for (const band of ruleSet.classificationBands) {
    const min = decimalToNumber(band.scoreMin) ?? 0;
    const max = decimalToNumber(band.scoreMax) ?? 0;
    const passMin = band.minInclusive ? totalScore >= min : totalScore > min;
    const passMax = band.maxInclusive ? totalScore <= max : totalScore < max;
    if (passMin && passMax) {
      matchedCategory = band.riskCategory;
      break;
    }
  }

  if (!matchedCategory) {
    return { ok: false as const, code: "BAND_MATCH_FAILED" };
  }

  const result = await prisma.$transaction(async (tx) => {
    await tx.riskAssessmentResult.updateMany({
      where: { attemptId: attempt.id, isCurrent: true },
      data: { isCurrent: false },
    });

    const created = await tx.riskAssessmentResult.create({
      data: {
        attemptId: attempt.id,
        ruleSetId: ruleSet.id,
        totalScore,
        riskCategory: matchedCategory,
        calculationMethodCode: ruleSet.calculationMethodCode ?? "WEIGHTED_SUM_V1",
        calculationMethodVersion: ruleSet.calculationMethodVersion ?? "1.0.0",
        isCurrent: true,
        scoreDetails: {
          create: detailsData,
        },
      },
    });
    return created;
  });

  await recordAuditLog({
    eventType: "RISK_SCORING_COMPLETED",
    moduleCode: "PB-06",
    actorUserId: attempt.userId,
    actorType: "SYSTEM",
    targetEntity: "risk_assessment_results",
    targetId: result.id,
    metadata: { attemptId: attempt.id, ruleSetCode: ruleSet.ruleSetCode },
  });

  return { ok: true as const, result, idempotentHit: false };
}

export async function handleGetRiskScoring() {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const latestAttempt = await prisma.riskAssessmentAttempt.findFirst({
    where: { userId: ctx.user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      scoringResults: { where: { isCurrent: true }, take: 1 },
    },
  });

  // Permukaan pengguna PB-06: DILARANG menampilkan skor atau kategori risiko (WF-06)
  const userSurface = !latestAttempt
    ? { status: "no_attempt" as const, attemptId: null }
    : latestAttempt.status !== "SUBMITTED"
      ? { status: "draft_only" as const, attemptId: latestAttempt.id }
      : latestAttempt.scoringResults.length > 0
        ? {
            status: "completed" as const,
            attemptId: latestAttempt.id,
            calculatedAt: latestAttempt.scoringResults[0].calculatedAt.toISOString(),
          }
        : { status: "processing" as const, attemptId: latestAttempt.id };

  // Konsol operator hanya jika role ADMIN / REVIEWER
  let operatorData = null;
  if (hasRole(ctx.user, ["ADMIN", "REVIEWER"])) {
    const [ruleSets, recentResults] = await Promise.all([
      prisma.riskScoringRuleSet.findMany({
        orderBy: { createdAt: "desc" },
        include: { classificationBands: true },
        take: 5,
      }),
      prisma.riskAssessmentResult.findMany({
        orderBy: { calculatedAt: "desc" },
        take: 15,
        include: {
          ruleSet: { select: { ruleSetCode: true, version: true } },
          scoreDetails: {
            include: { question: { select: { category: true, questionCode: true } } },
          },
        },
      }),
    ]);

    operatorData = {
      ruleSets: ruleSets.map((rs) => ({
        id: rs.id,
        ruleSetCode: rs.ruleSetCode,
        version: rs.version,
        status: rs.status,
        scoreScaleMin: decimalToNumber(rs.scoreScaleMin),
        scoreScaleMax: decimalToNumber(rs.scoreScaleMax),
        bands: rs.classificationBands.map((b) => ({
          riskCategory: b.riskCategory,
          scoreMin: decimalToNumber(b.scoreMin),
          scoreMax: decimalToNumber(b.scoreMax),
          minInclusive: b.minInclusive,
          maxInclusive: b.maxInclusive,
        })),
      })),
      jobs: recentResults.map((r) => ({
        resultId: r.id,
        attemptId: r.attemptId,
        ruleSetCode: r.ruleSet.ruleSetCode,
        totalScore: decimalToNumber(r.totalScore),
        riskCategory: r.riskCategory,
        calculatedAt: r.calculatedAt.toISOString(),
        contributions: r.scoreDetails.map((d) => ({
          category: d.question.category,
          questionCode: d.question.questionCode,
          contribution: decimalToNumber(d.contributionValue),
        })),
      })),
    };
  }

  return NextResponse.json({ ok: true, userSurface, operatorData });
}

export async function handleRetryRiskScoring() {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const latestSubmitted = await prisma.riskAssessmentAttempt.findFirst({
    where: { userId: ctx.user.id, status: "SUBMITTED" },
    orderBy: { submittedAt: "desc" },
  });

  if (!latestSubmitted) {
    return NextResponse.json(
      { ok: false, code: "NO_SUBMITTED_ATTEMPT", message: "Belum ada asesmen yang dikirim." },
      { status: 404 }
    );
  }

  const scored = await scoreSubmittedAttempt(latestSubmitted.id);
  if (!scored.ok) {
    return NextResponse.json(
      { ok: false, code: scored.code, message: "Penilaian belum dapat diproses saat ini." },
      { status: 422 }
    );
  }

  // Jalankan kelanjutan pipeline PB-07 -> PB-08 secara idempoten saat retry
  const readiness = await evaluateFinancialReadiness(
    latestSubmitted.id,
    scored.result.id
  );
  if (readiness.ok) {
    await assignLearningPathForUser(
      ctx.user.id,
      scored.result.id,
      readiness.result.id
    );
  }

  return NextResponse.json({
    ok: true,
    attemptId: latestSubmitted.id,
    idempotentHit: scored.idempotentHit,
    calculatedAt: scored.result.calculatedAt.toISOString(),
  });
}
