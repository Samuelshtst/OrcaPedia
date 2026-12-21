"use server";

import crypto from "crypto";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";
import { resolveCanonicalCurriculumSlug } from "@/shared/lib/demo-curriculum-bootstrap";
import { recalculateUnitProgress } from "@/modules/learning_progress_assessment/api/progress-assessment";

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
  "membaca-nab-aum-expense-ratio": [
    {
      correctIndex: 0,
      explanation:
        "NAB per unit dipengaruhi tanggal peluncuran dan akumulasi kinerja historis, bukan indikator murah/mahal.",
    },
    {
      correctIndex: 0,
      explanation:
        "Expense Ratio mencerminkan rasio biaya operasional tahunan terhadap rata-rata NAB reksa dana.",
    },
  ],
  "top-holdings-asset-allocation-benchmark": [
    {
      correctIndex: 0,
      explanation:
        "Benchmark membantu menilai kinerja relatif dalam kondisi pasar dan kelas aset yang sama.",
    },
    {
      correctIndex: 0,
      explanation:
        "Top Holdings menunjukkan eksposur aset terbesar dan potensi konsentrasi portofolio.",
    },
  ],
  "analisis-fund-fact-sheet-lanjutan": [
    {
      correctIndex: 0,
      explanation:
        "Maximum Drawdown mengukur penurunan persentase terbesar dari titik tertinggi ke titik terendah pada periode tertentu.",
    },
    {
      correctIndex: 0,
      explanation:
        "Return satu periode dapat bias oleh satu siklus pasar dan menyembunyikan volatilitas atau drawdown.",
    },
  ],
  "dampak-makroekonomi-terhadap-rdpt": [
    {
      correctIndex: 0,
      explanation:
        "Harga obligasi umumnya bergerak berlawanan arah dengan perubahan suku bunga pasar.",
    },
    {
      correctIndex: 0,
      explanation:
        "Durasi lebih panjang membuat harga lebih sensitif terhadap perubahan suku bunga.",
    },
  ],
  "dampak-makroekonomi-pada-reksa-dana": [
    {
      correctIndex: 0,
      explanation:
        "Harga obligasi umumnya bergerak berlawanan arah dengan perubahan suku bunga pasar.",
    },
    {
      correctIndex: 0,
      explanation:
        "Durasi lebih panjang membuat harga lebih sensitif terhadap perubahan suku bunga.",
    },
  ],
  "jenis-dan-karakteristik-reksa-dana": [
    {
      correctIndex: 0,
      explanation:
        "RDPU menempatkan portofolionya pada instrumen pasar uang dan obligasi jatuh tempo kurang dari 1 tahun.",
    },
    {
      correctIndex: 1,
      explanation:
        "Kinerja masa lalu adalah informasi historis dan tidak menjamin hasil di masa mendatang.",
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
  const canonicalSlug = resolveCanonicalCurriculumSlug(input.slug);
  const keys = SERVER_ANSWER_KEYS[canonicalSlug] ?? DEFAULT_SERVER_KEYS;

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
          learningUnitVersion: { learningUnit: { slug: canonicalSlug } },
        },
        include: {
          learningUnitVersion: { select: { id: true, learningUnitId: true } },
          questions: { orderBy: { questionOrder: "asc" } },
        },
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
        await recalculateUnitProgress(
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
          metadata: { slug: canonicalSlug, scorePercent, passed },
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
