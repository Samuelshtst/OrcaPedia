import { NextResponse } from "next/server";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";
import { saveAnswerSchema, submitAttemptSchema } from "../schemas/assessment";
import { scoreSubmittedAttempt } from "@/modules/risk_scoring_classification/api/scoring";
import { evaluateFinancialReadiness } from "@/modules/financial_readiness_profile_result/api/readiness";
import { assignLearningPathForUser } from "@/modules/dashboard_personalized_learning_path/api/dashboard";

export async function handleGetRiskAssessment() {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  const template = await prisma.riskAssessmentTemplate.findFirst({
    where: { status: "PUBLISHED" },
    orderBy: { version: "desc" },
    include: {
      questions: {
        where: { isActive: true },
        orderBy: { displayOrder: "asc" },
        include: {
          options: {
            where: { isActive: true },
            orderBy: { displayOrder: "asc" },
          },
        },
      },
    },
  });

  if (!template) {
    return NextResponse.json({
      ok: true,
      templateAvailable: false,
      template: null,
      attempt: null,
    });
  }

  // Ambil attempt IN_PROGRESS terakhir atau buat draft baru jika diminta nanti
  let attempt = await prisma.riskAssessmentAttempt.findFirst({
    where: { userId: ctx.user.id, templateId: template.id },
    orderBy: { updatedAt: "desc" },
    include: { answers: true },
  });

  if (!attempt) {
    attempt = await prisma.riskAssessmentAttempt.create({
      data: {
        userId: ctx.user.id,
        templateId: template.id,
        status: "IN_PROGRESS",
      },
      include: { answers: true },
    });
  }

  return NextResponse.json({
    ok: true,
    templateAvailable: true,
    template: {
      id: template.id,
      templateCode: template.templateCode,
      name: template.name,
      version: template.version,
      questions: template.questions.map((q) => ({
        id: q.id,
        questionCode: q.questionCode,
        category: q.category,
        questionText: q.questionText,
        helperText: q.helperText,
        isRequired: q.isRequired,
        displayOrder: q.displayOrder,
        options: q.options.map((o) => ({
          id: o.id,
          optionCode: o.optionCode,
          optionLabel: o.optionLabel,
          helperText: o.helperText,
          displayOrder: o.displayOrder,
        })),
      })),
    },
    attempt: {
      id: attempt.id,
      status: attempt.status,
      startedAt: attempt.startedAt.toISOString(),
      lastSavedAt: attempt.lastSavedAt?.toISOString() ?? null,
      submittedAt: attempt.submittedAt?.toISOString() ?? null,
      answers: Object.fromEntries(
        attempt.answers.map((a) => [a.questionId, a.selectedOptionId])
      ),
    },
  });
}

export async function handleSaveRiskAnswer(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = saveAnswerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Payload jawaban tidak valid." },
      { status: 400 }
    );
  }

  const attempt = await prisma.riskAssessmentAttempt.findUnique({
    where: { id: parsed.data.attemptId },
  });
  if (!attempt || attempt.userId !== ctx.user.id) {
    return NextResponse.json({ ok: false, message: "Asesmen tidak ditemukan." }, { status: 404 });
  }
  if (attempt.status !== "IN_PROGRESS") {
    return NextResponse.json(
      { ok: false, code: "ATTEMPT_LOCKED", message: "Jawaban sudah terkunci dan tidak dapat diubah." },
      { status: 409 }
    );
  }

  // Verifikasi integritas lintas tabel: opsi milik pertanyaan di template attempt (DT-05)
  const option = await prisma.riskAssessmentOption.findFirst({
    where: {
      id: parsed.data.selectedOptionId,
      questionId: parsed.data.questionId,
      isActive: true,
      question: { templateId: attempt.templateId, isActive: true },
    },
  });

  if (!option) {
    return NextResponse.json(
      { ok: false, message: "Opsi jawaban tidak cocok dengan pertanyaan pada kuesioner ini." },
      { status: 400 }
    );
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.riskAssessmentAnswer.upsert({
      where: {
        attemptId_questionId: {
          attemptId: attempt.id,
          questionId: parsed.data.questionId,
        },
      },
      update: {
        selectedOptionId: parsed.data.selectedOptionId,
        answeredAt: now,
      },
      create: {
        attemptId: attempt.id,
        questionId: parsed.data.questionId,
        selectedOptionId: parsed.data.selectedOptionId,
        answeredAt: now,
      },
    }),
    prisma.riskAssessmentAttempt.update({
      where: { id: attempt.id },
      data: { lastSavedAt: now },
    }),
  ]);

  return NextResponse.json({ ok: true, savedAt: now.toISOString() });
}

export async function handleSubmitRiskAttempt(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = submitAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "ID asesmen tidak valid." }, { status: 400 });
  }

  const attempt = await prisma.riskAssessmentAttempt.findUnique({
    where: { id: parsed.data.attemptId },
    include: {
      answers: true,
      template: {
        include: {
          questions: { where: { isActive: true, isRequired: true } },
        },
      },
    },
  });

  if (!attempt || attempt.userId !== ctx.user.id) {
    return NextResponse.json({ ok: false, message: "Asesmen tidak ditemukan." }, { status: 404 });
  }

  if (attempt.status === "SUBMITTED") {
    return NextResponse.json({
      ok: true,
      attemptId: attempt.id,
      status: "SUBMITTED",
      submittedAt: attempt.submittedAt?.toISOString() ?? null,
    });
  }

  const answeredIds = new Set(attempt.answers.map((a) => a.questionId));
  const missing = attempt.template.questions.filter((q) => !answeredIds.has(q.id));
  if (missing.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        code: "INCOMPLETE_ANSWERS",
        message: `Masih ada ${missing.length} pertanyaan wajib yang belum dijawab.`,
        missingQuestionIds: missing.map((q) => q.id),
      },
      { status: 400 }
    );
  }

  const now = new Date();
  const updated = await prisma.riskAssessmentAttempt.update({
    where: { id: attempt.id },
    data: { status: "SUBMITTED", submittedAt: now, lastSavedAt: now },
  });

  await recordAuditLog({
    eventType: "RISK_ASSESSMENT_SUBMITTED",
    moduleCode: "PB-05",
    actorUserId: ctx.user.id,
    targetEntity: "risk_assessment_attempts",
    targetId: updated.id,
    // DT-05: dilarang mencatat isi jawaban mentah ke audit log
  });

  // Trigger pipeline server-side PB-06 -> PB-07 -> PB-08 secara otomatis
  const scored = await scoreSubmittedAttempt(updated.id);
  if (scored.ok) {
    const readiness = await evaluateFinancialReadiness(updated.id, scored.result.id);
    if (readiness.ok) {
      await assignLearningPathForUser(
        ctx.user.id,
        scored.result.id,
        readiness.result.id
      );
    }
  }

  // DT-05: respons submit TIDAK mengembalikan skor atau kategori risiko
  return NextResponse.json({
    ok: true,
    attemptId: updated.id,
    status: "SUBMITTED",
    submittedAt: updated.submittedAt?.toISOString() ?? now.toISOString(),
  });
}
