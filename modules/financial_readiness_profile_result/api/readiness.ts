import { NextResponse } from "next/server";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";
import { decimalToNumber } from "@/shared/lib/format";

/**
 * Evaluator Financial Readiness terpisah dari Risk Category (BR-08 & DT-07).
 */
export async function evaluateFinancialReadiness(
  attemptId: string,
  riskAssessmentResultId: string
) {
  const attempt = await prisma.riskAssessmentAttempt.findUnique({
    where: { id: attemptId },
    include: { answers: true },
  });
  const riskResult = await prisma.riskAssessmentResult.findUnique({
    where: { id: riskAssessmentResultId },
  });

  if (
    !attempt ||
    attempt.status !== "SUBMITTED" ||
    !attempt.submittedAt ||
    !riskResult ||
    riskResult.attemptId !== attempt.id
  ) {
    return { ok: false as const, code: "INVALID_INPUT" };
  }

  const frRuleSet = await prisma.financialReadinessRuleSet.findFirst({
    where: {
      templateId: attempt.templateId,
      status: "PUBLISHED",
      effectiveFrom: { lte: attempt.submittedAt },
      OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: attempt.submittedAt } }],
    },
    include: {
      criteria: {
        include: { options: true },
      },
    },
  });

  if (!frRuleSet || !frRuleSet.readyStatusCode || !frRuleSet.notReadyStatusCode) {
    return { ok: false as const, code: "READINESS_CONFIG_UNAVAILABLE" };
  }

  const existing = await prisma.financialReadinessResult.findUnique({
    where: {
      attemptId_ruleSetId: { attemptId: attempt.id, ruleSetId: frRuleSet.id },
    },
  });
  if (existing) {
    return { ok: true as const, result: existing, idempotentHit: true };
  }

  const answerByQuestion = new Map(attempt.answers.map((a) => [a.questionId, a.selectedOptionId]));
  const reasonCodes: string[] = [];
  let blocked = false;

  for (const criterion of frRuleSet.criteria) {
    const selectedOptId = answerByQuestion.get(criterion.questionId);
    const matchedOptIds = new Set(criterion.options.map((o) => o.optionId));

    const matched =
      criterion.evaluationOperator === "OPTION_MATCH"
        ? Boolean(selectedOptId && matchedOptIds.has(selectedOptId))
        : Boolean(selectedOptId);

    if (matched && criterion.outcomeCode === "BLOCKS_READINESS") {
      blocked = true;
      reasonCodes.push(criterion.criterionCode);
    }
  }

  const readinessStatus = blocked
    ? frRuleSet.notReadyStatusCode
    : frRuleSet.readyStatusCode;

  const illustrationSet = await prisma.assetAllocationIllustrationSet.findFirst({
    where: {
      riskCategory: riskResult.riskCategory,
      status: "PUBLISHED",
      effectiveFrom: { lte: attempt.submittedAt },
      OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: attempt.submittedAt } }],
    },
    orderBy: { version: "desc" },
  });

  const result = await prisma.financialReadinessResult.create({
    data: {
      userId: attempt.userId,
      attemptId: attempt.id,
      riskAssessmentResultId: riskResult.id,
      ruleSetId: frRuleSet.id,
      readinessStatus,
      reasonCodes,
      allocationIllustrationSetId: illustrationSet?.id ?? null,
    },
  });

  await recordAuditLog({
    eventType: "FINANCIAL_READINESS_EVALUATED",
    moduleCode: "PB-07",
    actorUserId: attempt.userId,
    actorType: "SYSTEM",
    targetEntity: "financial_readiness_results",
    targetId: result.id,
    metadata: { readinessStatus, ruleSetCode: frRuleSet.ruleSetCode },
  });

  return { ok: true as const, result, idempotentHit: false };
}

export async function handleGetProfileResult() {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const latestAttempt = await prisma.riskAssessmentAttempt.findFirst({
    where: { userId: ctx.user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      template: { select: { templateCode: true, version: true } },
      scoringResults: {
        where: { isCurrent: true },
        include: { ruleSet: { select: { ruleSetCode: true, version: true } } },
        take: 1,
      },
      readinessResults: {
        orderBy: { evaluatedAt: "desc" },
        include: {
          ruleSet: { select: { ruleSetCode: true, version: true } },
          allocationIllustrationSet: {
            include: { components: { orderBy: { displayOrder: "asc" } } },
          },
        },
        take: 1,
      },
    },
  });

  if (!latestAttempt || latestAttempt.status !== "SUBMITTED") {
    return NextResponse.json({
      ok: true,
      state: "NOT_SUBMITTED",
      result: null,
    });
  }

  const riskResult = latestAttempt.scoringResults[0];
  const readinessResult = latestAttempt.readinessResults[0];

  if (!riskResult || !readinessResult) {
    return NextResponse.json({
      ok: true,
      state: "PROCESSING",
      attemptId: latestAttempt.id,
      result: null,
    });
  }

  const alloc = readinessResult.allocationIllustrationSet;

  return NextResponse.json({
    ok: true,
    state: "READY",
    result: {
      attemptId: latestAttempt.id,
      submittedAt: latestAttempt.submittedAt?.toISOString() ?? null,
      templateCode: latestAttempt.template.templateCode,
      templateVersion: latestAttempt.template.version,
      riskCategory: riskResult.riskCategory,
      scoringRuleSetCode: `${riskResult.ruleSet.ruleSetCode} (v${riskResult.ruleSet.version})`,
      readinessStatus: readinessResult.readinessStatus,
      readinessRuleSetCode: `${readinessResult.ruleSet.ruleSetCode} (v${readinessResult.ruleSet.version})`,
      reasonCodes: readinessResult.reasonCodes ?? [],
      evaluatedAt: readinessResult.evaluatedAt.toISOString(),
      allocationIllustration: alloc
        ? {
            code: alloc.allocationSetCode,
            version: alloc.version,
            title: alloc.title,
            description: alloc.description,
            disclaimerContentCode: alloc.disclaimerContentCode,
            components: alloc.components.map((c) => ({
              componentCode: c.componentCode,
              displayLabel: c.displayLabel,
              allocationPercentage: decimalToNumber(c.allocationPercentage) ?? 0,
              description: c.description,
            })),
          }
        : null,
    },
  });
}
