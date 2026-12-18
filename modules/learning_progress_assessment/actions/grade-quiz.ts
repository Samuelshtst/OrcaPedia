"use server";

import crypto from "crypto";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";

const PASS_SCORE = 70;

interface ServerAnswerKey {
  correctIndex: number;
  explanation: string;
}

// Kunci jawaban hanya hidup di server ("use server"), tidak pernah dibundel ke client (DT-14)
const SERVER_ANSWER_KEYS: Record<string, ServerAnswerKey[]> = {
  "pengertian-dan-tujuan": [
    {
      correctIndex: 0,
      explanation:
        "Bank Kustodian menyimpan dan mengadministrasikan kekayaan portofolio reksa dana secara terpisah dari aset operasional Manajer Investasi maupun APERD.",
    },
    {
      correctIndex: 1,
      explanation:
        "OrcaPedia adalah lapisan edukasi dan pengambilan keputusan pra-transaksi — bukan APERD dan tidak menghimpun dana masyarakat.",
    },
  ],
  "kesiapan-finansial-dan-dana-darurat": [
    {
      correctIndex: 0,
      explanation:
        "Sesuai BR-08, status kesiapan finansial menilai kondisi arus kas & dana darurat secara terpisah dari kategori profil risiko.",
    },
    {
      correctIndex: 1,
      explanation:
        "Tanpa dana darurat yang memadai, kebutuhan mendesak dapat memaksa pencairan saat nilai pasar sedang terkoreksi.",
    },
  ],
};

const DEFAULT_SERVER_KEYS: ServerAnswerKey[] = [
  {
    correctIndex: 1,
    explanation:
      "Kinerja masa lalu adalah informasi historis, bukan janji atau jaminan atas hasil di masa depan.",
  },
  {
    correctIndex: 1,
    explanation:
      "Instrumen jangka pendek pada reksa dana pasar uang umumnya memiliki fluktuasi lebih kecil, tetapi tetap memiliki risiko.",
  },
];

export interface ServerGradeResult {
  scorePercent: number;
  correctAnswers: number;
  totalQuestions: number;
  passed: boolean;
  feedback: Array<{ isCorrect: boolean; explanation: string }>;
  persistedToDb: boolean;
}

export async function gradeUnitQuizAction(input: {
  slug: string;
  answers: number[];
}): Promise<ServerGradeResult> {
  const keys = SERVER_ANSWER_KEYS[input.slug] ?? DEFAULT_SERVER_KEYS;

  let correctAnswers = 0;
  const feedback = keys.map((key, idx) => {
    const isCorrect = input.answers[idx] === key.correctIndex;
    if (isCorrect) correctAnswers += 1;
    return { isCorrect, explanation: key.explanation };
  });

  const scorePercent =
    keys.length > 0 ? Math.round((correctAnswers / keys.length) * 100) : 0;
  const passed = scorePercent >= PASS_SCORE;

  // Jika pengguna memiliki sesi server & unit/assessment tersedia di DB, simpan attempt ke DB
  let persistedToDb = false;
  try {
    const ctx = await getCurrentSession();
    if (ctx) {
      const assessment = await prisma.learningAssessment.findFirst({
        where: {
          assessmentStatus: "PUBLISHED",
          learningUnitVersion: { learningUnit: { slug: input.slug } },
        },
        include: { questions: { orderBy: { questionOrder: "asc" } } },
      });

      if (assessment) {
        const now = new Date();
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
            pointsEarned: correctAnswers * 50,
            pointsPossible: keys.length * 50,
            scorePercent,
            passed,
            idempotencyKey: `sa:${crypto.randomUUID()}`,
            submissionIdempotencyKey: `sub:${crypto.randomUUID()}`,
          },
        });
        await recordAuditLog({
          eventType: "ASSESSMENT_GRADED",
          moduleCode: "PB-14",
          actorUserId: ctx.user.id,
          targetEntity: "learning_assessment_attempts",
          targetId: attempt.id,
          metadata: { slug: input.slug, scorePercent, passed },
        });
        persistedToDb = true;
      }
    }
  } catch {
    persistedToDb = false;
  }

  return {
    scorePercent,
    correctAnswers,
    totalQuestions: keys.length,
    passed,
    feedback,
    persistedToDb,
  };
}
