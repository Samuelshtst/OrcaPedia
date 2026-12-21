import crypto from "crypto";
import bcrypt from "bcryptjs";
import {
  PrismaClient,
  type EducationLevelCode,
  type RiskCategory,
  type RiskQuestionCategory,
  type SubscriptionBenefitCode,
  type BenefitAccessMode,
} from "@prisma/client";
import { getReferralEncKeyMaterial } from "../shared/lib/env";

const prisma = new PrismaClient();

async function seedUsers() {
  const userHash = await bcrypt.hash("OrcaBelajar1!", 10);
  const adminHash = await bcrypt.hash("OrcaAdmin1!", 10);
  const now = new Date();

  const users = [
    {
      fullName: "Raka Pratama",
      contactType: "EMAIL" as const,
      contactValue: "raka@orcapedia.id",
      passwordHash: userHash,
      role: "USER" as const,
      accountStatus: "ACTIVE" as const,
      contactVerifiedAt: now,
    },
    {
      fullName: "Nadia Kusuma",
      contactType: "EMAIL" as const,
      contactValue: "nadia@orcapedia.id",
      passwordHash: userHash,
      role: "USER" as const,
      accountStatus: "ACTIVE" as const,
      contactVerifiedAt: now,
    },
    {
      fullName: "Dimas Prakoso",
      contactType: "EMAIL" as const,
      contactValue: "dimas@orcapedia.id",
      passwordHash: userHash,
      role: "USER" as const,
      accountStatus: "ACTIVE" as const,
      contactVerifiedAt: now,
    },
    {
      fullName: "Admin OrcaPedia",
      contactType: "EMAIL" as const,
      contactValue: "admin@orcapedia.id",
      passwordHash: adminHash,
      role: "ADMIN" as const,
      accountStatus: "ACTIVE" as const,
      contactVerifiedAt: now,
    },
    {
      fullName: "Reviewer Kepatuhan",
      contactType: "EMAIL" as const,
      contactValue: "reviewer@orcapedia.id",
      passwordHash: adminHash,
      role: "REVIEWER" as const,
      accountStatus: "ACTIVE" as const,
      contactVerifiedAt: now,
    },
    {
      fullName: "Content Manager",
      contactType: "EMAIL" as const,
      contactValue: "content@orcapedia.id",
      passwordHash: adminHash,
      role: "CONTENT_MANAGER" as const,
      accountStatus: "ACTIVE" as const,
      contactVerifiedAt: now,
    },
    {
      fullName: "Akun Menunggu Verifikasi",
      contactType: "EMAIL" as const,
      contactValue: "pending@orcapedia.id",
      passwordHash: userHash,
      role: "USER" as const,
      accountStatus: "PENDING_VERIFICATION" as const,
      contactVerifiedAt: null,
    },
    {
      fullName: "Akun Ditangguhkan",
      contactType: "EMAIL" as const,
      contactValue: "suspended@orcapedia.id",
      passwordHash: userHash,
      role: "USER" as const,
      accountStatus: "SUSPENDED" as const,
      contactVerifiedAt: now,
    },
  ];

  const byEmail: Record<string, { id: string; contactValue: string }> = {};

  for (const u of users) {
    const record = await prisma.user.upsert({
      where: {
        contactType_contactValue: {
          contactType: u.contactType,
          contactValue: u.contactValue,
        },
      },
      update: {},
      create: u,
    });
    byEmail[u.contactValue] = record;

    // Consent wajib registrasi (append-only; cek dulu agar idempoten)
    const existingConsent = await prisma.userConsent.findFirst({
      where: { userId: record.id, consentType: "TERMS_OF_SERVICE" },
    });
    if (!existingConsent) {
      await prisma.userConsent.createMany({
        data: [
          {
            userId: record.id,
            consentType: "TERMS_OF_SERVICE",
            documentVersion: "v1.0",
            accepted: true,
            acceptedAt: now,
            actionAt: now,
          },
          {
            userId: record.id,
            consentType: "PRIVACY_NOTICE_ACKNOWLEDGEMENT",
            documentVersion: "v1.0",
            accepted: true,
            acceptedAt: now,
            actionAt: now,
          },
        ],
      });
    }
  }

  return byEmail;
}

async function seedRiskProfilingAndReadiness(adminId: string) {
  const now = new Date();

  const template = await prisma.riskAssessmentTemplate.upsert({
    where: {
      templateCode_version: { templateCode: "RISK_PROFILE", version: 1 },
    },
    update: {},
    create: {
      templateCode: "RISK_PROFILE",
      name: "Kuesioner Profil Risiko & Kesiapan Finansial OrcaPedia",
      version: 1,
      status: "PUBLISHED",
      effectiveFrom: new Date("2026-01-01T00:00:00Z"),
      publishedAt: now,
    },
  });

  const questionSpecs: Array<{
    code: string;
    category: RiskQuestionCategory;
    text: string;
    helper: string;
    order: number;
    options: Array<{ code: string; label: string; score: number }>;
  }> = [
    {
      code: "Q1_GOAL",
      category: "INVESTMENT_GOAL",
      text: "Apa tujuan utama Anda saat mulai mempelajari investasi reksa dana?",
      helper: "Tujuan membantu menentukan materi yang paling relevan untuk Anda.",
      order: 1,
      options: [
        { code: "PRESERVE", label: "Menjaga nilai uang tetap stabil dan likuid", score: 1 },
        { code: "BEAT_INFLATION", label: "Mengimbangi inflasi dengan risiko terukur", score: 2 },
        { code: "GROW_BALANCED", label: "Menumbuhkan dana menengah dengan fluktuasi moderat", score: 3 },
        { code: "LONG_GROWTH", label: "Memaksimalkan pertumbuhan jangka panjang", score: 4 },
      ],
    },
    {
      code: "Q2_HORIZON",
      category: "INVESTMENT_HORIZON",
      text: "Berapa lama dana yang Anda rencanakan tidak akan dipakai?",
      helper: "Jangka waktu memengaruhi ketahanan terhadap gejolak pasar jangka pendek.",
      order: 2,
      options: [
        { code: "LT_1Y", label: "Kurang dari 1 tahun", score: 1 },
        { code: "Y1_3", label: "1 hingga 3 tahun", score: 2 },
        { code: "Y3_5", label: "3 hingga 5 tahun", score: 3 },
        { code: "GT_5Y", label: "Lebih dari 5 tahun", score: 4 },
      ],
    },
    {
      code: "Q3_LOSS_TOLERANCE",
      category: "LOSS_TOLERANCE",
      text: "Bagaimana reaksi Anda jika nilai portofolio simulasi turun 15% dalam beberapa bulan?",
      helper: "Tidak ada jawaban benar atau salah — pilih yang paling menggambarkan kenyamanan Anda.",
      order: 3,
      options: [
        { code: "SELL_ALL", label: "Sangat khawatir dan ingin segera mencairkan seluruhnya", score: 1 },
        { code: "SELL_PART", label: "Mengurangi sebagian ke instrumen lebih stabil", score: 2 },
        { code: "HOLD", label: "Tetap tenang dan menunggu sambil mengevaluasi FFS", score: 3 },
        { code: "BUY_MORE", label: "Melihat peluang belajar strategi cicil berkala (DCA)", score: 4 },
      ],
    },
    {
      code: "Q4_FINANCIAL_CONDITION",
      category: "FINANCIAL_CONDITION",
      text: "Bagaimana kondisi dana darurat dan kewajiban rutin bulanan Anda saat ini?",
      helper: "Pertanyaan ini digunakan untuk menilai kesiapan finansial secara terpisah dari profil risiko.",
      order: 4,
      options: [
        { code: "NO_EMERGENCY", label: "Belum memiliki dana darurat dan arus kas masih ketat", score: 1 },
        { code: "BUILDING", label: "Dana darurat masih di bawah 3 bulan pengeluaran", score: 2 },
        { code: "ADEQUATE", label: "Dana darurat 3–6 bulan pengeluaran telah terpenuhi", score: 3 },
        { code: "STRONG", label: "Dana darurat > 6 bulan dan kewajiban rutin terkendali", score: 4 },
      ],
    },
    {
      code: "Q5_EXPERIENCE",
      category: "INVESTMENT_EXPERIENCE",
      text: "Seberapa berpengalaman Anda dengan produk pasar modal atau reksa dana?",
      helper: "Membantu menyesuaikan titik mulai jalur belajar Anda.",
      order: 5,
      options: [
        { code: "NONE", label: "Belum pernah berinvestasi sama sekali", score: 1 },
        { code: "BASIC_RDPU", label: "Pernah mencoba tabungan/deposito atau RDPU", score: 2 },
        { code: "MULTI_FUND", label: "Sudah mengenal RDPU, RDPT, atau Campuran", score: 3 },
        { code: "EXPERIENCED", label: "Berpengalaman lintas jenis reksa dana dan paham volatilitas", score: 4 },
      ],
    },
    {
      code: "Q6_KNOWLEDGE",
      category: "INVESTMENT_KNOWLEDGE",
      text: "Seberapa familiar Anda dengan dokumen Fund Fact Sheet (NAB, AUM, Expense Ratio)?",
      helper: "Untuk menyesuaikan materi literasi FFS di dashboard Anda.",
      order: 6,
      options: [
        { code: "UNFAMILIAR", label: "Baru mendengar istilah-istilah tersebut", score: 1 },
        { code: "KNOW_TERMS", label: "Tahu istilah dasarnya tetapi belum bisa membacanya", score: 2 },
        { code: "CAN_READ", label: "Bisa membaca komponen utama FFS secara mandiri", score: 3 },
        { code: "ADVANCED", label: "Terbiasa membandingkan drawdown, benchmark, dan alokasi", score: 4 },
      ],
    },
  ];

  const questionMap: Record<
    string,
    { id: string; options: Record<string, { id: string; score: number }> }
  > = {};

  for (const qs of questionSpecs) {
    const q = await prisma.riskAssessmentQuestion.upsert({
      where: {
        templateId_questionCode: { templateId: template.id, questionCode: qs.code },
      },
      update: {},
      create: {
        templateId: template.id,
        questionCode: qs.code,
        category: qs.category,
        questionText: qs.text,
        helperText: qs.helper,
        questionType: "SINGLE_CHOICE",
        isRequired: true,
        displayOrder: qs.order,
        isActive: true,
      },
    });
    questionMap[qs.code] = { id: q.id, options: {} };

    for (let i = 0; i < qs.options.length; i++) {
      const opt = qs.options[i];
      const o = await prisma.riskAssessmentOption.upsert({
        where: {
          questionId_optionCode: { questionId: q.id, optionCode: opt.code },
        },
        update: {},
        create: {
          questionId: q.id,
          optionCode: opt.code,
          optionLabel: opt.label,
          displayOrder: i + 1,
          isActive: true,
        },
      });
      questionMap[qs.code].options[opt.code] = { id: o.id, score: opt.score };
    }
  }

  // PB-06: Risk Scoring RuleSet (RS-1.0, PUBLISHED, fixture edukatif)
  const ruleSet = await prisma.riskScoringRuleSet.upsert({
    where: {
      templateId_ruleSetCode_version: {
        templateId: template.id,
        ruleSetCode: "RS-1.0",
        version: 1,
      },
    },
    update: {},
    create: {
      templateId: template.id,
      ruleSetCode: "RS-1.0",
      version: 1,
      calculationMethodCode: "WEIGHTED_SUM_V1",
      calculationMethodVersion: "1.0.0",
      scoreScaleMin: 6,
      scoreScaleMax: 24,
      status: "PUBLISHED",
      effectiveFrom: new Date("2026-01-01T00:00:00Z"),
      publishedAt: now,
      approvedByUserId: adminId,
      approvedAt: now,
      changeNote: "Baseline simulasi scoring PB-06 (menunggu validasi final PO).",
    },
  });

  for (const qs of questionSpecs) {
    const qEntry = questionMap[qs.code];
    const qRule = await prisma.riskScoringQuestionRule.upsert({
      where: {
        ruleSetId_questionId: { ruleSetId: ruleSet.id, questionId: qEntry.id },
      },
      update: {},
      create: {
        ruleSetId: ruleSet.id,
        questionId: qEntry.id,
        isScored: true,
        weightFactor: 1,
      },
    });

    for (const opt of qs.options) {
      const oEntry = qEntry.options[opt.code];
      await prisma.riskScoringOptionRule.upsert({
        where: {
          questionRuleId_optionId: {
            questionRuleId: qRule.id,
            optionId: oEntry.id,
          },
        },
        update: {},
        create: {
          ruleSetId: ruleSet.id,
          questionRuleId: qRule.id,
          questionId: qEntry.id,
          optionId: oEntry.id,
          scoreValue: opt.score,
          isActive: true,
        },
      });
    }
  }

  // 3 Band tanpa gap/overlap mencakup 6..24: [6, 12], (12, 18], (18, 24]
  const bands: Array<{
    category: RiskCategory;
    min: number;
    max: number;
    minInc: boolean;
    maxInc: boolean;
  }> = [
    { category: "CONSERVATIVE", min: 6, max: 12, minInc: true, maxInc: true },
    { category: "MODERATE", min: 12, max: 18, minInc: false, maxInc: true },
    { category: "AGGRESSIVE", min: 18, max: 24, minInc: false, maxInc: true },
  ];

  for (const b of bands) {
    await prisma.riskScoringClassificationBand.upsert({
      where: {
        ruleSetId_riskCategory: {
          ruleSetId: ruleSet.id,
          riskCategory: b.category,
        },
      },
      update: {},
      create: {
        ruleSetId: ruleSet.id,
        riskCategory: b.category,
        scoreMin: b.min,
        scoreMax: b.max,
        minInclusive: b.minInc,
        maxInclusive: b.maxInc,
      },
    });
  }

  // PB-07: Financial Readiness RuleSet (FR-1.0)
  const frRuleSet = await prisma.financialReadinessRuleSet.upsert({
    where: {
      templateId_ruleSetCode_version: {
        templateId: template.id,
        ruleSetCode: "FR-1.0",
        version: 1,
      },
    },
    update: {},
    create: {
      templateId: template.id,
      ruleSetCode: "FR-1.0",
      version: 1,
      evaluationMethodCode: "READINESS_GUARDRAIL_V1",
      aggregationMethodCode: "ANY_BLOCKING_NOT_READY",
      readyStatusCode: "SIAP_BELAJAR_LANJUT",
      notReadyStatusCode: "BELUM_SIAP_BERINVESTASI",
      status: "PUBLISHED",
      effectiveFrom: new Date("2026-01-01T00:00:00Z"),
      publishedAt: now,
      approvedByUserId: adminId,
      approvedAt: now,
      changeNote: "Baseline kesiapan finansial PB-07 (terpisah dari kategori risiko BR-08).",
    },
  });

  const q4 = questionMap["Q4_FINANCIAL_CONDITION"];
  const criterion = await prisma.financialReadinessCriterion.upsert({
    where: {
      ruleSetId_criterionCode: {
        ruleSetId: frRuleSet.id,
        criterionCode: "EMERGENCY_FUND_GUARDRAIL",
      },
    },
    update: {},
    create: {
      ruleSetId: frRuleSet.id,
      questionId: q4.id,
      criterionCode: "EMERGENCY_FUND_GUARDRAIL",
      evaluationOperator: "OPTION_MATCH",
      outcomeCode: "BLOCKS_READINESS",
      priorityOrder: 1,
      isRequired: true,
    },
  });

  await prisma.financialReadinessCriterionOption.upsert({
    where: {
      criterionId_optionId: {
        criterionId: criterion.id,
        optionId: q4.options["NO_EMERGENCY"].id,
      },
    },
    update: {},
    create: {
      criterionId: criterion.id,
      optionId: q4.options["NO_EMERGENCY"].id,
    },
  });

  // PB-07: 3 Asset Allocation Illustration Sets (edukatif, total 100%)
  const allocSpecs: Array<{
    code: string;
    category: RiskCategory;
    title: string;
    description: string;
    components: Array<{ code: string; label: string; pct: number; desc: string }>;
  }> = [
    {
      code: "AL-CONS-1.0",
      category: "CONSERVATIVE",
      title: "Ilustrasi Edukatif Alokasi — Profil Konservatif",
      description:
        "Ilustrasi simulasi edukatif dengan fokus kestabilan likuiditas. Bukan rekomendasi transaksi atau jaminan imbal hasil.",
      components: [
        { code: "RDPU", label: "Reksa Dana Pasar Uang (RDPU)", pct: 60, desc: "Likuiditas tinggi dan volatilitas rendah." },
        { code: "RDPT", label: "Reksa Dana Pendapatan Tetap (RDPT)", pct: 30, desc: "Berbasis obligasi untuk horizon menengah." },
        { code: "RDC", label: "Reksa Dana Campuran", pct: 10, desc: "Porsi kecil untuk diversifikasi pertumbuhan." },
      ],
    },
    {
      code: "AL-MOD-1.0",
      category: "MODERATE",
      title: "Ilustrasi Edukatif Alokasi — Profil Moderat",
      description:
        "Ilustrasi simulasi edukatif yang menyeimbangkan stabilitas dan potensi pertumbuhan jangka menengah.",
      components: [
        { code: "RDPU", label: "Reksa Dana Pasar Uang (RDPU)", pct: 30, desc: "Penyangga likuiditas portofolio." },
        { code: "RDPT", label: "Reksa Dana Pendapatan Tetap (RDPT)", pct: 45, desc: "Pilar utama horizon 3–5 tahun." },
        { code: "RDS", label: "Reksa Dana Saham / Campuran", pct: 25, desc: "Komponen pertumbuhan jangka panjang." },
      ],
    },
    {
      code: "AL-AGG-1.0",
      category: "AGGRESSIVE",
      title: "Ilustrasi Edukatif Alokasi — Profil Agresif",
      description:
        "Ilustrasi simulasi edukatif berorientasi jangka panjang dengan toleransi fluktuasi lebih tinggi.",
      components: [
        { code: "RDPU", label: "Reksa Dana Pasar Uang (RDPU)", pct: 15, desc: "Cadangan likuiditas dasar." },
        { code: "RDPT", label: "Reksa Dana Pendapatan Tetap (RDPT)", pct: 35, desc: "Penyeimbang volatilitas pasar saham." },
        { code: "RDS", label: "Reksa Dana Saham", pct: 50, desc: "Potensi pertumbuhan jangka panjang (>5 tahun)." },
      ],
    },
  ];

  for (const a of allocSpecs) {
    const set = await prisma.assetAllocationIllustrationSet.upsert({
      where: {
        allocationSetCode_version_riskCategory: {
          allocationSetCode: a.code,
          version: 1,
          riskCategory: a.category,
        },
      },
      update: {},
      create: {
        allocationSetCode: a.code,
        version: 1,
        riskCategory: a.category,
        title: a.title,
        description: a.description,
        allocationModelCode: "EDUCATIONAL_ILLUSTRATION_V1",
        status: "PUBLISHED",
        effectiveFrom: new Date("2026-01-01T00:00:00Z"),
        publishedAt: now,
        approvedByUserId: adminId,
        approvedAt: now,
        disclaimerContentCode: "DISC-ALLOC-EDU-V1",
        changeNote: "Ilustrasi edukatif simulasi PB-07 (BR-10).",
      },
    });

    for (let i = 0; i < a.components.length; i++) {
      const c = a.components[i];
      await prisma.assetAllocationIllustrationComponent.upsert({
        where: {
          illustrationSetId_componentCode: {
            illustrationSetId: set.id,
            componentCode: c.code,
          },
        },
        update: {},
        create: {
          illustrationSetId: set.id,
          componentCode: c.code,
          displayLabel: c.label,
          allocationPercentage: c.pct,
          description: c.desc,
          displayOrder: i + 1,
        },
      });
    }
  }
}

async function seedEducationAndCurriculum(contentManagerId: string, reviewerId: string) {
  const now = new Date();

  // PB-09 Shared Education Topics (dipakai juga oleh PB-10)
  const topicSpecs = [
    { code: "DASAR_RD", name: "Dasar Reksa Dana", slug: "dasar-reksa-dana", order: 1 },
    { code: "KESIAPAN_RISIKO", name: "Kesiapan & Profil Risiko", slug: "kesiapan-profil-risiko", order: 2 },
    { code: "FFS_LITERACY", name: "Membaca Fund Fact Sheet", slug: "membaca-fund-fact-sheet", order: 3 },
    { code: "KINERJA_BIAYA", name: "Kinerja, Biaya & Risiko", slug: "kinerja-biaya-risiko", order: 4 },
    { code: "ANALISIS_LANJUT", name: "Analisis Portofolio & Makro", slug: "analisis-portofolio-makro", order: 5 },
  ];

  const topicByCode: Record<string, string> = {};
  for (const t of topicSpecs) {
    const rec = await prisma.educationTopic.upsert({
      where: { topicCode: t.code },
      update: {},
      create: {
        topicCode: t.code,
        topicName: t.name,
        slug: t.slug,
        topicStatus: "ACTIVE",
        displayOrder: t.order,
        createdByUserId: contentManagerId,
      },
    });
    topicByCode[t.code] = rec.id;
  }

  // Unit kurikulum kanonis (PB-11) lintas Level 1, Level 2, Level 3
  const unitSpecs: Array<{
    code: string;
    slug: string;
    level: EducationLevelCode;
    topicCode: string;
    title: string;
    summary: string;
    objectives: string[];
    minutes: number;
    articleBody: string;
    previewBody?: string;
    videoDuration: number;
    quiz: Array<{
      code: string;
      text: string;
      explanation: string;
      options: Array<{ code: string; text: string; correct: boolean }>;
    }>;
  }> = [
    {
      code: "LU-01",
      slug: "pengertian-dan-tujuan",
      level: "LEVEL_1",
      topicCode: "DASAR_RD",
      title: "Pengertian dan Tujuan Reksa Dana",
      summary: "Memahami cara kerja reksa dana sebagai wadah kolektif dan perbedaan peran Manajer Investasi, Bank Kustodian, dan APERD.",
      objectives: [
        "Menjelaskan konsep penghimpunan dana kolektif dalam reksa dana.",
        "Membedakan peran Manajer Investasi, Bank Kustodian, dan APERD.",
      ],
      minutes: 4,
      articleBody:
        "Reksa dana adalah wadah yang digunakan untuk menghimpun dana dari masyarakat pemodal untuk selanjutnya diinvestasikan dalam portofolio efek oleh Manajer Investasi. Kekayaan reksa dana disimpan secara terpisah di Bank Kustodian sehingga tidak tercampur dengan aset operasional Manajer Investasi maupun APERD.\n\nOrcaPedia berperan sebagai platform edukasi dan agregasi informasi pra-transaksi — bukan penjual efek dan tidak menghimpun dana investasi Anda.",
      videoDuration: 240,
      quiz: [
        {
          code: "Q1",
          text: "Pihak mana yang menyimpan kekayaan portofolio reksa dana secara terpisah?",
          explanation: "Bank Kustodian menyimpan dan mengadministrasikan aset reksa dana secara terpisah.",
          options: [
            { code: "A", text: "Bank Kustodian", correct: true },
            { code: "B", text: "Platform edukasi pra-transaksi", correct: false },
            { code: "C", text: "Rekening operasional agen pemasaran", correct: false },
          ],
        },
        {
          code: "Q2",
          text: "Apa peran utama OrcaPedia dalam ekosistem reksa dana?",
          explanation: "OrcaPedia adalah lapisan edukasi dan informasi pra-transaksi, bukan APERD.",
          options: [
            { code: "A", text: "Menjual unit penyertaan dan menampung dana nasabah", correct: false },
            { code: "B", text: "Menyediakan edukasi, analisis pembelajaran, dan perbandingan informasi lintas APERD", correct: true },
            { code: "C", text: "Menjamin imbal hasil tetap setiap bulan", correct: false },
          ],
        },
      ],
    },
    {
      code: "LU-02",
      slug: "kesiapan-finansial-dan-dana-darurat",
      level: "LEVEL_1",
      topicCode: "KESIAPAN_RISIKO",
      title: "Kesiapan Finansial & Membangun Dana Darurat",
      summary: "Mengapa kesiapan finansial dinilai terpisah dari profil risiko dan bagaimana menyusun prioritas dana darurat.",
      objectives: [
        "Membedakan profil risiko dengan status kesiapan finansial.",
        "Mengetahui fungsi dana darurat sebelum menempatkan dana pada instrumen berfluktuasi.",
      ],
      minutes: 5,
      articleBody:
        "Memiliki profil risiko Agresif bukan berarti Anda otomatis siap berinvestasi hari ini. Jika dana darurat belum terbentuk atau arus kas bulanan masih defisit, kebutuhan mendadak dapat memaksa pencairan investasi saat pasar sedang turun.\n\nKarena itu OrcaPedia memisahkan kategori profil risiko dari status Kesiapan Finansial agar Anda dapat menata fondasi keuangan terlebih dahulu.",
      videoDuration: 270,
      quiz: [
        {
          code: "Q1",
          text: "Mengapa status Belum Siap Berinvestasi dipisahkan dari kategori profil risiko?",
          explanation: "Kesiapan finansial mencerminkan kondisi arus kas/dana darurat, bukan toleransi fluktuasi semata.",
          options: [
            { code: "A", text: "Karena kesiapan arus kas dan dana darurat berbeda dengan preferensi risiko", correct: true },
            { code: "B", text: "Agar semua pengguna otomatis diarahkan ke saham", correct: false },
            { code: "C", text: "Karena dana darurat tidak memengaruhi keputusan investasi", correct: false },
          ],
        },
        {
          code: "Q2",
          text: "Apa risiko utama berinvestasi tanpa dana darurat yang memadai?",
          explanation: "Kebutuhan mendadak dapat memaksa pencairan saat nilai pasar sedang turun.",
          options: [
            { code: "A", text: "Nilai investasi pasti naik terus", correct: false },
            { code: "B", text: "Terpaksa mencairkan aset saat pasar terkoreksi untuk kebutuhan mendesak", correct: true },
            { code: "C", text: "Tidak ada dampak terhadap rencana keuangan", correct: false },
          ],
        },
      ],
    },
    {
      code: "LU-03",
      slug: "jenis-dan-karakteristik-reksa-dana",
      level: "LEVEL_1",
      topicCode: "DASAR_RD",
      title: "Empat Jenis Reksa Dana: RDPU, RDPT, Campuran & Saham",
      summary: "Mengenal perbedaan aset dasar, tingkat volatilitas, likuiditas, dan horizon waktu empat jenis reksa dana.",
      objectives: [
        "Mengenali aset dasar RDPU, RDPT, Campuran, dan Saham.",
        "Mencocokkan horizon tujuan dengan karakteristik risiko instrumen.",
      ],
      minutes: 5,
      articleBody:
        "Empat jenis utama reksa dana di Indonesia adalah Reksa Dana Pasar Uang (RDPU), Reksa Dana Pendapatan Tetap (RDPT), Reksa Dana Campuran, dan Reksa Dana Saham. Semakin besar porsi ekuitas, umumnya semakin tinggi potensi pertumbuhan jangka panjang sekaligus semakin besar fluktuasi jangka pendeknya.",
      videoDuration: 300,
      quiz: [
        {
          code: "Q1",
          text: "Reksa dana mana yang umumnya memiliki porsi dominan pada instrumen pasar uang dan jatuh tempo di bawah 1 tahun?",
          explanation: "RDPU menempatkan portofolionya pada instrumen pasar uang dan obligasi jatuh tempo < 1 tahun.",
          options: [
            { code: "A", text: "Reksa Dana Pasar Uang (RDPU)", correct: true },
            { code: "B", text: "Reksa Dana Saham", correct: false },
            { code: "C", text: "Reksa Dana Indeks Ekuitas", correct: false },
          ],
        },
        {
          code: "Q2",
          text: "Apakah kinerja historis tinggi menjamin imbal hasil masa depan?",
          explanation: "Kinerja masa lalu bukan jaminan kinerja masa depan.",
          options: [
            { code: "A", text: "Ya, selalu berulang", correct: false },
            { code: "B", text: "Tidak — kinerja historis tidak menjamin hasil di masa mendatang", correct: true },
            { code: "C", text: "Hanya berlaku untuk RDPU", correct: false },
          ],
        },
      ],
    },
    {
      code: "LU-21",
      slug: "membaca-nab-aum-expense-ratio",
      level: "LEVEL_2",
      topicCode: "FFS_LITERACY",
      title: "Membedah NAB, AUM, dan Expense Ratio pada Fund Fact Sheet",
      summary: "Memahami arti NAB per unit, skala dana kelolaan (AUM), serta dampak Expense Ratio terhadap hasil bersih.",
      objectives: [
        "Menghindari salah kaprah 'NAB murah berarti produk murah'.",
        "Membaca Expense Ratio dan AUM secara proporsional.",
      ],
      minutes: 5,
      articleBody:
        "NAB per unit mencerminkan harga per satu unit penyertaan pada tanggal valuasi, bukan indikator mahal atau murahnya suatu reksa dana. Evaluasi yang lebih sehat memperhatikan konsistensi kinerja terhadap benchmark, AUM, likuiditas aset dasar, serta Expense Ratio.",
      videoDuration: 310,
      quiz: [
        {
          code: "Q1",
          text: "Apakah NAB per unit Rp1.000 otomatis lebih murah dibanding NAB per unit Rp3.500?",
          explanation: "NAB per unit dipengaruhi tanggal peluncuran dan akumulasi kinerja historis, bukan indikator murah/mahal.",
          options: [
            { code: "A", text: "Tidak — NAB per unit bukan ukuran murah atau mahalnya reksa dana", correct: true },
            { code: "B", text: "Ya, semakin kecil NAB selalu lebih menguntungkan", correct: false },
            { code: "C", text: "Ya, karena biaya manajemennya nol", correct: false },
          ],
        },
        {
          code: "Q2",
          text: "Apa yang digambarkan oleh Expense Ratio?",
          explanation: "Expense Ratio mencerminkan rasio biaya operasional tahunan terhadap rata-rata NAB reksa dana.",
          options: [
            { code: "A", text: "Persentase biaya operasional tahunan terhadap rata-rata dana kelolaan", correct: true },
            { code: "B", text: "Target keuntungan pasti tahunan", correct: false },
            { code: "C", text: "Jumlah minimal pembelian di APERD", correct: false },
          ],
        },
      ],
    },
    {
      code: "LU-22",
      slug: "top-holdings-asset-allocation-benchmark",
      level: "LEVEL_2",
      topicCode: "FFS_LITERACY",
      title: "Membaca Top Holdings, Asset Allocation & Benchmark",
      summary: "Menilai konsentrasi portofolio dan membandingkan kinerja produk dengan tolok ukur yang sepadan.",
      objectives: [
        "Mengidentifikasi risiko konsentrasi pada Top Holdings.",
        "Membandingkan return produk dengan benchmark kategori yang tepat.",
      ],
      minutes: 5,
      articleBody:
        "Daftar Top Holdings memperlihatkan aset terbesar dalam portofolio. Membandingkan Asset Allocation dengan kebijakan investasi di prospektus membantu menilai apakah manajer investasi konsisten menjalankan mandat produknya.",
      videoDuration: 295,
      quiz: [
        {
          code: "Q1",
          text: "Mengapa kinerja reksa dana perlu dibandingkan dengan benchmark yang sepadan?",
          explanation: "Benchmark membantu menilai kinerja relatif dalam kondisi pasar dan kelas aset yang sama.",
          options: [
            { code: "A", text: "Agar evaluasi kinerja adil pada kelas aset dan periode pasar yang sama", correct: true },
            { code: "B", text: "Untuk menebak harga besok secara pasti", correct: false },
            { code: "C", text: "Tidak diperlukan jika return positif", correct: false },
          ],
        },
        {
          code: "Q2",
          text: "Apa yang dapat diamati dari bagian Top Holdings di FFS?",
          explanation: "Top Holdings menunjukkan eksposur aset terbesar dan potensi konsentrasi portofolio.",
          options: [
            { code: "A", text: "Daftar eksposur efek terbesar dalam portofolio", correct: true },
            { code: "B", text: "Daftar seluruh nasabah reksa dana", correct: false },
            { code: "C", text: "Riwayat transaksi pribadi investor", correct: false },
          ],
        },
      ],
    },
    {
      code: "LU-31",
      slug: "analisis-fund-fact-sheet-lanjutan",
      level: "LEVEL_3",
      topicCode: "ANALISIS_LANJUT",
      title: "Analisis Fund Fact Sheet Lanjutan: Drawdown & Konsistensi",
      summary: "Membedah maximum drawdown, volatilitas, dan konsistensi kinerja lintas siklus pasar secara objektif.",
      objectives: [
        "Mengukur dampak maximum drawdown terhadap waktu pemulihan portofolio.",
        "Mengevaluasi konsistensi kinerja bukan hanya return 1 tahun terakhir.",
      ],
      minutes: 6,
      previewBody:
        "Maximum drawdown mengukur penurunan terbesar dari puncak ke lembah sebelum mencapai puncak baru. Bagian lanjutan membahas studi kasus perbandingan dua RDPT pada siklus kenaikan suku bunga.",
      articleBody:
        "Maximum drawdown mengukur penurunan terbesar dari puncak ke lembah sebelum mencapai puncak baru. Pada materi penuh Level 3 ini, kita membedah cara membaca rolling return 3 tahun, sensitivitas durasi obligasi terhadap perubahan suku bunga acuan, dan bagaimana menghitung rasio risk-adjusted return sebagai alat edukasi perbandingan.",
      videoDuration: 420,
      quiz: [
        {
          code: "Q1",
          text: "Apa yang diukur oleh Maximum Drawdown?",
          explanation: "Maximum Drawdown mengukur penurunan persentase terbesar dari titik tertinggi ke titik terendah pada periode tertentu.",
          options: [
            { code: "A", text: "Penurunan terdalam dari puncak ke lembah dalam periode pengamatan", correct: true },
            { code: "B", text: "Rata-rata biaya pembelian di APERD", correct: false },
            { code: "C", text: "Total AUM tertinggi sepanjang masa", correct: false },
          ],
        },
        {
          code: "Q2",
          text: "Mengapa evaluasi tidak cukup hanya melihat return 1 tahun terakhir?",
          explanation: "Return satu periode dapat bias oleh satu siklus pasar dan menyembunyikan volatilitas atau drawdown.",
          options: [
            { code: "A", text: "Karena return 1 tahun bisa menyembunyikan volatilitas dan ketidakkonsistenan lintas siklus", correct: true },
            { code: "B", text: "Karena return 1 tahun selalu negatif", correct: false },
            { code: "C", text: "Karena data 1 tahun tidak pernah ada di FFS", correct: false },
          ],
        },
      ],
    },
    {
      code: "LU-32",
      slug: "dampak-makroekonomi-terhadap-rdpt",
      level: "LEVEL_3",
      topicCode: "ANALISIS_LANJUT",
      title: "Dampak Suku Bunga & Makroekonomi terhadap Reksa Dana Pendapatan Tetap",
      summary: "Memahami hubungan terbalik suku bunga dengan harga obligasi serta pengaruh durasi portofolio RDPT.",
      objectives: [
        "Memahami mekanisme sensitivitas durasi obligasi saat suku bunga bergerak.",
        "Menggunakan kerangka analisis deskriptif tanpa berspekulasi arah suku bunga.",
      ],
      minutes: 6,
      previewBody:
        "Saat suku bunga acuan naik, harga obligasi bertenor panjang umumnya mengalami tekanan lebih besar dibanding tenor pendek. Materi penuh menguraikan contoh durasi dan strategi evaluasi risiko.",
      articleBody:
        "Saat suku bunga acuan naik, harga obligasi bertenor panjang umumnya mengalami tekanan lebih besar dibanding tenor pendek. Pada pembahasan lanjutan ini, kita menguraikan durasi Macaulay vs Modified Duration, porsi obligasi korporasi vs SBN dalam FFS, serta catatan kepatuhan bahwa pemahaman makro adalah sarana edukasi risiko.",
      videoDuration: 390,
      quiz: [
        {
          code: "Q1",
          text: "Bagaimana kecenderungan umum harga obligasi saat suku bunga pasar naik?",
          explanation: "Harga obligasi umumnya bergerak berlawanan arah dengan perubahan suku bunga pasar.",
          options: [
            { code: "A", text: "Cenderung turun, terutama pada obligasi berdurasi panjang", correct: true },
            { code: "B", text: "Selalu naik proporsional", correct: false },
            { code: "C", text: "Tidak terpengaruh sama sekali", correct: false },
          ],
        },
        {
          code: "Q2",
          text: "Instrumen dengan durasi lebih panjang umumnya memiliki sifat apa?",
          explanation: "Durasi lebih panjang membuat harga lebih sensitif terhadap perubahan suku bunga.",
          options: [
            { code: "A", text: "Sensitivitas harga lebih tinggi terhadap perubahan suku bunga", correct: true },
            { code: "B", text: "Volatilitas selalu nol", correct: false },
            { code: "C", text: "Jatuh tempo kurang dari 7 hari", correct: false },
          ],
        },
      ],
    },
  ];

  const unitByCode: Record<string, { id: string; versionId: string }> = {};

  for (const spec of unitSpecs) {
    // 1. Article & Published Version
    const article = await prisma.educationArticle.upsert({
      where: { articleCode: `ART-${spec.code}` },
      update: {},
      create: {
        articleCode: `ART-${spec.code}`,
        slug: spec.slug,
        ownerUserId: contentManagerId,
        createdByUserId: contentManagerId,
        publicationStatus: "PUBLISHED",
        lastPublishedAt: now,
      },
    });

    const articleVersion = await prisma.educationArticleVersion.upsert({
      where: {
        articleId_versionNumber: { articleId: article.id, versionNumber: 1 },
      },
      update: {},
      create: {
        articleId: article.id,
        versionNumber: 1,
        title: spec.title,
        excerpt: spec.summary,
        bodyFormat: "MARKDOWN",
        bodyContent: spec.articleBody,
        previewContent: spec.previewBody ?? null,
        educationLevelCode: spec.level,
        estimatedReadMinutes: spec.minutes,
        versionStatus: "PUBLISHED",
        authorUserId: contentManagerId,
        reviewedByUserId: reviewerId,
        submittedAt: now,
        reviewedAt: now,
        publishedAt: now,
        isSponsored: false,
      },
    });

    await prisma.educationArticleVersionTopic.upsert({
      where: {
        articleVersionId_topicId: {
          articleVersionId: articleVersion.id,
          topicId: topicByCode[spec.topicCode],
        },
      },
      update: {},
      create: {
        articleVersionId: articleVersion.id,
        topicId: topicByCode[spec.topicCode],
        isPrimary: true,
        displayOrder: 1,
      },
    });

    const existingArticleSource = await prisma.educationArticleSource.findFirst({
      where: { articleVersionId: articleVersion.id },
    });
    if (!existingArticleSource) {
      await prisma.educationArticleSource.create({
        data: {
          articleVersionId: articleVersion.id,
          sourceType: "REGULATOR",
          sourceTitle: "Materi Literasi Pasar Modal & Reksa Dana OJK",
          publisherName: "Otoritas Jasa Keuangan (OJK)",
          sourceUrl: "https://sikapiuangmu.ojk.go.id",
          displayOrder: 1,
        },
      });
    }

    // 2. Video & Published Version
    const video = await prisma.educationVideo.upsert({
      where: { videoCode: `VID-${spec.code}` },
      update: {},
      create: {
        videoCode: `VID-${spec.code}`,
        slug: `video-${spec.slug}`,
        ownerUserId: contentManagerId,
        createdByUserId: contentManagerId,
        publicationStatus: "PUBLISHED",
        lastPublishedAt: now,
      },
    });

    const videoVersion = await prisma.educationVideoVersion.upsert({
      where: {
        videoId_versionNumber: { videoId: video.id, versionNumber: 1 },
      },
      update: {},
      create: {
        videoId: video.id,
        versionNumber: 1,
        title: `Video: ${spec.title}`,
        excerpt: spec.summary,
        educationLevelCode: spec.level,
        durationSeconds: spec.videoDuration,
        deliveryMode: "MANAGED_STREAMING_SIM",
        providerAssetReference: `orca-stream-${spec.code.toLowerCase()}`,
        previewAssetReference: spec.level === "LEVEL_3" ? `orca-prev-${spec.code.toLowerCase()}` : null,
        previewDurationSeconds: spec.level === "LEVEL_3" ? 60 : null,
        mediaProcessingStatus: "READY",
        processingStartedAt: now,
        processingCompletedAt: now,
        versionStatus: "PUBLISHED",
        authorUserId: contentManagerId,
        reviewedByUserId: reviewerId,
        submittedAt: now,
        reviewedAt: now,
        publishedAt: now,
        isSponsored: false,
      },
    });

    await prisma.educationVideoVersionTopic.upsert({
      where: {
        videoVersionId_topicId: {
          videoVersionId: videoVersion.id,
          topicId: topicByCode[spec.topicCode],
        },
      },
      update: {},
      create: {
        videoVersionId: videoVersion.id,
        topicId: topicByCode[spec.topicCode],
        isPrimary: true,
        displayOrder: 1,
      },
    });

    await prisma.educationVideoVersionTextTrack.upsert({
      where: {
        videoVersionId_trackType_languageCode_trackFormat: {
          videoVersionId: videoVersion.id,
          trackType: "SUBTITLE",
          languageCode: "id-ID",
          trackFormat: "VTT",
        },
      },
      update: {},
      create: {
        videoVersionId: videoVersion.id,
        trackType: "SUBTITLE",
        languageCode: "id-ID",
        trackFormat: "VTT",
        storageKey: `tracks/${spec.code.toLowerCase()}-id.vtt`,
        trackStatus: "PUBLISHED",
        isDefault: true,
        createdByUserId: contentManagerId,
      },
    });

    const existingVideoSource = await prisma.educationVideoSource.findFirst({
      where: { videoVersionId: videoVersion.id },
    });
    if (!existingVideoSource) {
      await prisma.educationVideoSource.create({
        data: {
          videoVersionId: videoVersion.id,
          sourceType: "INTERNAL_PRODUCTION",
          sourceTitle: `Produksi Edukasi Internal OrcaPedia — ${spec.code}`,
          publisherName: "Tim Kurikulum OrcaPedia",
          sourceStorageReference: `internal/production/${spec.code.toLowerCase()}`,
          rightsBasisCode: "INTERNAL_OWNED",
          verifiedByUserId: reviewerId,
          verifiedAt: now,
        },
      });
    }

    // 3. Canonical Learning Unit + Version + Contents (PB-11 & PB-13 preview cols)
    const unit = await prisma.learningUnit.upsert({
      where: { unitCode: spec.code },
      update: {},
      create: {
        unitCode: spec.code,
        slug: spec.slug,
        title: spec.title,
        levelCode: spec.level,
        publicationStatus: "PUBLISHED",
        publishedAt: now,
        ownerUserId: contentManagerId,
        createdByUserId: contentManagerId,
      },
    });

    const unitVersion = await prisma.learningUnitVersion.upsert({
      where: {
        learningUnitId_versionNumber: {
          learningUnitId: unit.id,
          versionNumber: 1,
        },
      },
      update: {},
      create: {
        learningUnitId: unit.id,
        versionNumber: 1,
        title: spec.title,
        summary: spec.summary,
        learningObjectives: spec.objectives,
        levelCode: spec.level,
        estimatedDurationMinutes: spec.minutes,
        versionStatus: "PUBLISHED",
        authorUserId: contentManagerId,
        reviewedByUserId: reviewerId,
        submittedAt: now,
        reviewedAt: now,
        publishedAt: now,
      },
    });

    if (unit.currentPublishedVersionId !== unitVersion.id) {
      await prisma.learningUnit.update({
        where: { id: unit.id },
        data: { currentPublishedVersionId: unitVersion.id },
      });
    }

    const isLevel3 = spec.level === "LEVEL_3";

    await prisma.learningUnitVersionContent.upsert({
      where: {
        learningUnitVersionId_displayOrder: {
          learningUnitVersionId: unitVersion.id,
          displayOrder: 1,
        },
      },
      update: {},
      create: {
        learningUnitVersionId: unitVersion.id,
        contentType: "ARTICLE",
        articleVersionId: articleVersion.id,
        displayOrder: 1,
        contentRole: "CORE",
        isRequired: true,
        previewEnabled: isLevel3,
        previewLimitPercent: isLevel3 ? 20 : null,
        previewLimitSeconds: null,
      },
    });

    await prisma.learningUnitVersionContent.upsert({
      where: {
        learningUnitVersionId_displayOrder: {
          learningUnitVersionId: unitVersion.id,
          displayOrder: 2,
        },
      },
      update: {},
      create: {
        learningUnitVersionId: unitVersion.id,
        contentType: "VIDEO",
        videoVersionId: videoVersion.id,
        displayOrder: 2,
        contentRole: "CORE",
        isRequired: true,
        previewEnabled: isLevel3,
        previewLimitPercent: null,
        previewLimitSeconds: isLevel3 ? 60 : null,
      },
    });

    // 4. PB-14 Assessment & Questions/Options (server-only isCorrect)
    const assessment = await prisma.learningAssessment.upsert({
      where: {
        learningUnitVersionId_assessmentCode_versionNumber: {
          learningUnitVersionId: unitVersion.id,
          assessmentCode: `QUIZ-${spec.code}`,
          versionNumber: 1,
        },
      },
      update: {},
      create: {
        learningUnitVersionId: unitVersion.id,
        assessmentCode: `QUIZ-${spec.code}`,
        versionNumber: 1,
        title: `Kuis Pemahaman: ${spec.title}`,
        instructions: "Jawab seluruh pertanyaan dengan tenang. Ambang lulus 70%, pengulangan tidak dibatasi.",
        assessmentType: "QUIZ",
        isRequiredForUnitCompletion: true,
        requiresPassForCompletion: true,
        passScorePercent: 70,
        assessmentStatus: "PUBLISHED",
        createdByUserId: contentManagerId,
        reviewedByUserId: reviewerId,
        submittedAt: now,
        reviewedAt: now,
        publishedAt: now,
      },
    });

    for (let qi = 0; qi < spec.quiz.length; qi++) {
      const q = spec.quiz[qi];
      const question = await prisma.learningAssessmentQuestion.upsert({
        where: {
          assessmentId_questionCode: {
            assessmentId: assessment.id,
            questionCode: q.code,
          },
        },
        update: {},
        create: {
          assessmentId: assessment.id,
          questionCode: q.code,
          questionOrder: qi + 1,
          questionType: "SINGLE_CHOICE",
          questionText: q.text,
          explanationText: q.explanation,
          points: 50,
          isRequired: true,
        },
      });

      for (let oi = 0; oi < q.options.length; oi++) {
        const opt = q.options[oi];
        await prisma.learningAssessmentOption.upsert({
          where: {
            questionId_optionCode: {
              questionId: question.id,
              optionCode: opt.code,
            },
          },
          update: {},
          create: {
            questionId: question.id,
            optionCode: opt.code,
            optionOrder: oi + 1,
            optionText: opt.text,
            isCorrect: opt.correct,
          },
        });
      }
    }

    unitByCode[spec.code] = { id: unit.id, versionId: unitVersion.id };
  }

  return unitByCode;
}

async function seedLearningPaths(
  adminId: string,
  unitByCode: Record<string, { id: string; versionId: string }>
) {
  const now = new Date();

  const pathSpecs = [
    {
      code: "LP-READINESS",
      version: 1,
      title: "Jalur Fondasi & Kesiapan Finansial",
      description: "Prioritas edukasi dana darurat dan konsep dasar reksa dana sebelum melangkah.",
      risk: null as RiskCategory | null,
      readiness: "BELUM_SIAP_BERINVESTASI",
      priority: 100,
      fallback: false,
      units: ["LU-02", "LU-01", "LU-03"],
    },
    {
      code: "LP-GENERAL",
      version: 2,
      title: "Jalur Belajar Terpandu OrcaPedia",
      description: "Kurikulum bertahap dari Level 1 Foundation menuju literasi Fund Fact Sheet Level 2.",
      risk: null as RiskCategory | null,
      readiness: null as string | null,
      priority: 10,
      fallback: true,
      units: ["LU-01", "LU-03", "LU-02", "LU-21", "LU-22"],
    },
  ];

  for (const p of pathSpecs) {
    const tpl = await prisma.learningPathTemplate.upsert({
      where: { templateCode_version: { templateCode: p.code, version: p.version } },
      update: {},
      create: {
        templateCode: p.code,
        version: p.version,
        title: p.title,
        description: p.description,
        targetRiskCategoryCode: p.risk,
        targetReadinessStatusCode: p.readiness,
        matchPriority: p.priority,
        isFallback: p.fallback,
        status: "PUBLISHED",
        effectiveFrom: new Date("2026-01-01T00:00:00Z"),
        publishedAt: now,
        approvedByUserId: adminId,
        approvedAt: now,
      },
    });

    for (let i = 0; i < p.units.length; i++) {
      const uCode = p.units[i];
      const u = unitByCode[uCode];
      if (!u) continue;
      await prisma.learningPathTemplateItem.upsert({
        where: {
          templateId_learningUnitId: { templateId: tpl.id, learningUnitId: u.id },
        },
        update: {},
        create: {
          templateId: tpl.id,
          learningUnitId: u.id,
          sequenceOrder: i + 1,
          itemRole: "CORE",
          isActive: true,
        },
      });
    }
  }
}

async function seedPackagesAndOffers(
  adminId: string,
  reviewerId: string,
  unitByCode: Record<string, { id: string; versionId: string }>
) {
  const now = new Date();

  const packageSpecs: Array<{
    code: "FREE" | "BASIC" | "PLUS" | "PREMIUM";
    name: string;
    desc: string;
    isDefault: boolean;
    order: number;
    price: bigint;
    benefits: Array<{
      code: SubscriptionBenefitCode;
      mode: BenefitAccessMode;
      limitValue?: number;
      limitUnit?: string;
      periodValue?: number;
      periodUnit?: string;
      label: string;
    }>;
  }> = [
    {
      code: "FREE",
      name: "Free",
      desc: "Paket default akun baru: seluruh Level 1 gratis tanpa batas dan kuota coba Level 2.",
      isDefault: true,
      order: 1,
      price: BigInt(0),
      benefits: [
        { code: "LEVEL_1_ACCESS", mode: "FULL", label: "Akses penuh tanpa batas" },
        { code: "LEVEL_2_ACCESS", mode: "LIMITED", limitValue: 3, limitUnit: "LEARNING_UNIT", periodValue: 5, periodUnit: "HOUR", label: "3 unit materi / 5 jam" },
        { code: "LEVEL_3_ACCESS", mode: "PREVIEW_ONLY", label: "Preview terbatas" },
        { code: "QUIZ_PROGRESS", mode: "BASIC_FEATURES", label: "Kuis & progres dasar" },
        { code: "FFS_LAB", mode: "NO_ACCESS", label: "Tidak termasuk" },
        { code: "ADVANCED_SIMULATION", mode: "NO_ACCESS", label: "Tidak termasuk" },
        { code: "SONAR_PREMIUM_INSIGHT", mode: "NO_ACCESS", label: "Tidak termasuk" },
      ],
    },
    {
      code: "BASIC",
      name: "Basic",
      desc: "Belajar Level 2 tanpa batas kuota dan dapat membeli materi Level 3 satuan.",
      isDefault: false,
      order: 2,
      price: BigInt(5000),
      benefits: [
        { code: "LEVEL_1_ACCESS", mode: "FULL", label: "Akses penuh tanpa batas" },
        { code: "LEVEL_2_ACCESS", mode: "FULL", label: "Unlimited selama paket aktif" },
        { code: "LEVEL_3_ACCESS", mode: "PURCHASE_SEPARATELY", label: "Pembelian satuan (Rp5.000/unit)" },
        { code: "QUIZ_PROGRESS", mode: "LIMITED", label: "Level 1–2" },
        { code: "FFS_LAB", mode: "NO_ACCESS", label: "Tidak termasuk" },
        { code: "ADVANCED_SIMULATION", mode: "NO_ACCESS", label: "Tidak termasuk" },
        { code: "SONAR_PREMIUM_INSIGHT", mode: "NO_ACCESS", label: "Tidak termasuk" },
      ],
    },
    {
      code: "PLUS",
      name: "Plus",
      desc: "Akses Level 2 tanpa batas, 3 kredit Level 3/bulan, dan 3 sesi Orca FFS Lab/bulan.",
      isDefault: false,
      order: 3,
      price: BigInt(15000),
      benefits: [
        { code: "LEVEL_1_ACCESS", mode: "FULL", label: "Akses penuh tanpa batas" },
        { code: "LEVEL_2_ACCESS", mode: "FULL", label: "Unlimited selama paket aktif" },
        { code: "LEVEL_3_ACCESS", mode: "LIMITED", limitValue: 3, limitUnit: "CREDIT", periodValue: 1, periodUnit: "MONTH", label: "3 kredit/bulan (tidak rollover)" },
        { code: "QUIZ_PROGRESS", mode: "LIMITED", label: "Level 1–3 sesuai hak akses" },
        { code: "FFS_LAB", mode: "LIMITED", limitValue: 3, limitUnit: "SESSION", periodValue: 1, periodUnit: "MONTH", label: "Maks. 3 sesi/bulan" },
        { code: "ADVANCED_SIMULATION", mode: "LIMITED", limitValue: 3, limitUnit: "SIMULATION_RUN", periodValue: 1, periodUnit: "MONTH", label: "Terbatas (3 simulasi/bulan)" },
        { code: "SONAR_PREMIUM_INSIGHT", mode: "NO_ACCESS", label: "Tidak termasuk" },
      ],
    },
    {
      code: "PREMIUM",
      name: "Premium",
      desc: "Akses penuh seluruh materi Level 1–3, Orca FFS Lab, simulasi lanjutan, dan Sonar Premium Insight.",
      isDefault: false,
      order: 4,
      price: BigInt(30000),
      benefits: [
        { code: "LEVEL_1_ACCESS", mode: "FULL", label: "Akses penuh tanpa batas" },
        { code: "LEVEL_2_ACCESS", mode: "FULL", label: "Unlimited selama paket aktif" },
        { code: "LEVEL_3_ACCESS", mode: "FULL", label: "Akses penuh seluruh Level 3" },
        { code: "QUIZ_PROGRESS", mode: "FULL", label: "Penuh seluruh level" },
        { code: "FFS_LAB", mode: "FULL", label: "Akses penuh (fair-use)" },
        { code: "ADVANCED_SIMULATION", mode: "FULL", label: "Akses penuh" },
        { code: "SONAR_PREMIUM_INSIGHT", mode: "FULL", label: "Akses penuh" },
      ],
    },
  ];

  for (const pkg of packageSpecs) {
    const master = await prisma.subscriptionPackage.upsert({
      where: { packageCode: pkg.code },
      update: {},
      create: {
        packageCode: pkg.code,
        packageName: pkg.name,
        packageDescription: pkg.desc,
        isDefault: pkg.isDefault,
        displayOrder: pkg.order,
        packageStatus: "ACTIVE",
      },
    });

    const isFree = pkg.code === "FREE";
    const version = await prisma.subscriptionPackageVersion.upsert({
      where: {
        subscriptionPackageId_versionNumber: {
          subscriptionPackageId: master.id,
          versionNumber: 1,
        },
      },
      update: {},
      create: {
        subscriptionPackageId: master.id,
        versionNumber: 1,
        priceAmount: pkg.price,
        currencyCode: "IDR",
        billingIntervalUnit: isFree ? null : "MONTH",
        billingIntervalCount: isFree ? null : 1,
        accessTermMode: isFree ? "NO_EXPIRY" : "SUBSCRIPTION_PERIOD",
        termsSummary: isFree
          ? "Gratis selamanya sebagai paket bawaan akun OrcaPedia."
          : "Masa akses 1 bulan, perpanjangan manual (tidak ada auto-debit otomatis).",
        effectiveFrom: new Date("2026-01-01T00:00:00Z"),
        versionStatus: "PUBLISHED",
        createdByUserId: adminId,
        approvedByUserId: reviewerId,
        approvedAt: now,
        publishedAt: now,
      },
    });

    for (let i = 0; i < pkg.benefits.length; i++) {
      const b = pkg.benefits[i];
      await prisma.subscriptionPackageBenefit.upsert({
        where: {
          packageVersionId_benefitCode: {
            packageVersionId: version.id,
            benefitCode: b.code,
          },
        },
        update: {},
        create: {
          packageVersionId: version.id,
          benefitCode: b.code,
          accessMode: b.mode,
          limitValue: b.limitValue ?? null,
          limitUnit: b.limitUnit ?? null,
          periodValue: b.periodValue ?? null,
          periodUnit: b.periodUnit ?? null,
          rolloverAllowed: false,
          displayLabel: b.label,
          displayOrder: i + 1,
        },
      });
    }
  }

  // PB-16: Purchase offers untuk unit Level 3 (Rp5.000)
  for (const unitCode of ["LU-31", "LU-32"]) {
    const u = unitByCode[unitCode];
    if (!u) continue;
    const offer = await prisma.learningUnitPurchaseOffer.upsert({
      where: { learningUnitId: u.id },
      update: {},
      create: {
        learningUnitId: u.id,
        offerCode: `L3-${unitCode}`,
        offerStatus: "ACTIVE",
        createdByUserId: adminId,
      },
    });

    await prisma.learningUnitPurchaseOfferVersion.upsert({
      where: {
        purchaseOfferId_versionNumber: {
          purchaseOfferId: offer.id,
          versionNumber: 1,
        },
      },
      update: {},
      create: {
        purchaseOfferId: offer.id,
        versionNumber: 1,
        priceAmount: BigInt(5000),
        currencyCode: "IDR",
        billingType: "ONE_TIME",
        accessScope: "LEARNING_UNIT",
        termsVersion: "L3-TERMS-v1.0",
        termsText:
          "Pembelian satuan khusus pelanggan Basic aktif. Konten tersimpan di My Library dan tetap dapat diakses meski langganan berakhir.",
        effectiveFrom: new Date("2026-01-01T00:00:00Z"),
        versionStatus: "PUBLISHED",
        createdByUserId: adminId,
        approvedByUserId: reviewerId,
        approvedAt: now,
        publishedAt: now,
      },
    });
  }
}

async function seedPaymentMethods(adminId: string) {
  const now = new Date();
  const validUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  // 8 kanal target PRD berstatus awal PLANNED (sesuai DT-18)
  const plannedMethods = [
    { code: "QRIS", name: "QRIS", type: "QRIS" as const, inst: null, order: 1 },
    { code: "VA_BCA", name: "Virtual Account BCA", type: "VIRTUAL_ACCOUNT" as const, inst: "BCA", order: 2 },
    { code: "VA_MANDIRI", name: "Virtual Account Mandiri", type: "VIRTUAL_ACCOUNT" as const, inst: "MANDIRI", order: 3 },
    { code: "VA_BRI", name: "Virtual Account BRI", type: "VIRTUAL_ACCOUNT" as const, inst: "BRI", order: 4 },
    { code: "VA_BNI", name: "Virtual Account BNI", type: "VIRTUAL_ACCOUNT" as const, inst: "BNI", order: 5 },
    { code: "VA_BANK_JAGO", name: "Virtual Account Bank Jago", type: "VIRTUAL_ACCOUNT" as const, inst: "JAGO", order: 6 },
    { code: "EWALLET_GOPAY", name: "GoPay", type: "E_WALLET" as const, inst: "GOPAY", order: 7 },
    { code: "EWALLET_SHOPEEPAY", name: "ShopeePay", type: "E_WALLET" as const, inst: "SHOPEEPAY", order: 8 },
  ];

  for (const pm of plannedMethods) {
    const record = await prisma.paymentMethod.upsert({
      where: { methodCode: pm.code },
      update: {},
      create: {
        methodCode: pm.code,
        displayName: pm.name,
        methodType: pm.type,
        institutionCode: pm.inst,
        description: `Kanal target PRD (${pm.name}) — menunggu aktivasi & perjanjian payment gateway.`,
        lifecycleStatus: "PLANNED",
        checkoutMode: "LIVE",
        supportedOrderTypes: ["SUBSCRIPTION", "CONTENT_PURCHASE"],
        supportedCurrencies: ["IDR"],
        displayOrder: pm.order,
        userFeeAmount: BigInt(0),
        feeDisclosure: "Belum aktif untuk pembayaran produksi.",
        configVersion: 1,
      },
    });

    const hasHistory = await prisma.paymentMethodStatusHistory.findFirst({
      where: { paymentMethodId: record.id },
    });
    if (!hasHistory) {
      await prisma.paymentMethodStatusHistory.create({
        data: {
          paymentMethodId: record.id,
          fromStatus: null,
          toStatus: "PLANNED",
          changeType: "CREATE",
          reason: "Seed baseline 8 kanal target PRD (DT-18).",
          actorUserId: adminId,
          actorType: "SYSTEM",
          configVersion: 1,
        },
      });
    }
  }

  // Kanal DEMO/SIMULATED terpisah (wajib terisolasi dari LIVE, selaras WF-19)
  const demoMethods = [
    {
      code: "SIM_QRIS",
      name: "QRIS",
      type: "QRIS" as const,
      inst: "QRIS_DEMO",
      order: 101,
      channel: "demo_qris",
      min: BigInt(1000),
      max: BigInt(5000000),
      status: "ACTIVE" as const,
      desc: "Pindai QR dari aplikasi bank atau e-wallet mana pun (Mode Simulasi).",
    },
    {
      code: "SIM_VA_BCA",
      name: "VA BCA",
      type: "VIRTUAL_ACCOUNT" as const,
      inst: "BCA",
      order: 102,
      channel: "demo_va_bca",
      min: BigInt(5000),
      max: BigInt(10000000),
      status: "ACTIVE" as const,
      desc: "Transfer Virtual Account BCA — verifikasi otomatis (Mode Simulasi).",
    },
    {
      code: "SIM_VA_MANDIRI",
      name: "VA Mandiri",
      type: "VIRTUAL_ACCOUNT" as const,
      inst: "MANDIRI",
      order: 103,
      channel: "demo_va_mandiri",
      min: BigInt(5000),
      max: BigInt(10000000),
      status: "ACTIVE" as const,
      desc: "Transfer Virtual Account Mandiri via Livin' / ATM (Mode Simulasi).",
    },
    {
      code: "SIM_VA_BRI",
      name: "VA BRI",
      type: "VIRTUAL_ACCOUNT" as const,
      inst: "BRI",
      order: 104,
      channel: "demo_va_bri",
      min: BigInt(5000),
      max: BigInt(10000000),
      status: "ACTIVE" as const,
      desc: "Transfer Virtual Account BRI via BRImo / ATM (Mode Simulasi).",
    },
    {
      code: "SIM_VA_BNI",
      name: "VA BNI",
      type: "VIRTUAL_ACCOUNT" as const,
      inst: "BNI",
      order: 105,
      channel: "demo_va_bni",
      min: BigInt(5000),
      max: BigInt(10000000),
      status: "ACTIVE" as const,
      desc: "Transfer Virtual Account BNI via BNI Mobile / ATM (Mode Simulasi).",
    },
    {
      code: "SIM_VA_BANK_JAGO",
      name: "VA Bank Jago",
      type: "VIRTUAL_ACCOUNT" as const,
      inst: "JAGO",
      order: 106,
      channel: "demo_va_jago",
      min: BigInt(5000),
      max: BigInt(10000000),
      status: "ACTIVE" as const,
      desc: "Transfer Virtual Account Bank Jago (Mode Simulasi).",
    },
    {
      code: "SIM_EWALLET_GOPAY",
      name: "GoPay",
      type: "E_WALLET" as const,
      inst: "GOPAY",
      order: 107,
      channel: "demo_gopay",
      min: BigInt(1000),
      max: BigInt(2000000),
      status: "ACTIVE" as const,
      desc: "Bayar cepat melalui aplikasi GoPay tanpa PIN/OTP di OrcaPedia (Mode Simulasi).",
    },
    {
      code: "SIM_EWALLET_SHOPEEPAY",
      name: "ShopeePay",
      type: "E_WALLET" as const,
      inst: "SHOPEEPAY",
      order: 108,
      channel: "demo_shopeepay",
      min: BigInt(1000),
      max: BigInt(2000000),
      status: "MAINTENANCE" as const,
      desc: "Sedang pemeliharaan berkala oleh penyedia (Mode Simulasi).",
    },
  ];

  for (const dm of demoMethods) {
    const record = await prisma.paymentMethod.upsert({
      where: { methodCode: dm.code },
      update: {
        displayName: dm.name,
        description: dm.desc,
        lifecycleStatus: dm.status,
        displayOrder: dm.order,
      },
      create: {
        methodCode: dm.code,
        displayName: dm.name,
        methodType: dm.type,
        institutionCode: dm.inst,
        description: dm.desc,
        lifecycleStatus: dm.status,
        checkoutMode: "SIMULATED",
        supportedOrderTypes: ["SUBSCRIPTION", "CONTENT_PURCHASE"],
        supportedCurrencies: ["IDR"],
        displayOrder: dm.order,
        userFeeAmount: BigInt(0),
        feeDisclosure: "Biaya layanan Rp0 (Mode Simulasi).",
        effectiveFrom: new Date("2026-01-01T00:00:00Z"),
        configVersion: 1,
      },
    });

    await prisma.paymentMethodProviderMapping.upsert({
      where: {
        providerCode_providerChannelCode_environment_currencyCode: {
          providerCode: "ORCA_DEMO_GATEWAY",
          providerChannelCode: dm.channel,
          environment: "DEMO",
          currencyCode: "IDR",
        },
      },
      update: {
        capabilityStatus: dm.status === "ACTIVE" ? "READY" : "UNAVAILABLE",
        isEnabled: dm.status === "ACTIVE",
        lastHealthCheckedAt: now,
        availabilityValidUntil: validUntil,
      },
      create: {
        paymentMethodId: record.id,
        providerCode: "ORCA_DEMO_GATEWAY",
        providerChannelCode: dm.channel,
        environment: "DEMO",
        currencyCode: "IDR",
        supportedOrderTypes: ["SUBSCRIPTION", "CONTENT_PURCHASE"],
        minimumAmount: dm.min,
        maximumAmount: dm.max,
        providerFeeModel: "NONE",
        secretReference: "vault://demo/no-live-secret",
        activationEvidenceReference: "DEMO-SEED-PB18",
        agreementReference: "INTERNAL-DEMO-ONLY",
        capabilityStatus: dm.status === "ACTIVE" ? "READY" : "UNAVAILABLE",
        lastHealthCheckedAt: now,
        availabilityValidUntil: validUntil,
        isEnabled: dm.status === "ACTIVE",
        effectiveFrom: new Date("2026-01-01T00:00:00Z"),
      },
    });
  }
}

async function seedDefaultSubscriptions(
  users: Record<string, { id: string }>
) {
  const freePkg = await prisma.subscriptionPackage.findUnique({
    where: { packageCode: "FREE" },
    include: {
      versions: {
        where: { versionStatus: "PUBLISHED" },
        orderBy: { versionNumber: "desc" },
        take: 1,
      },
    },
  });
  const plusPkg = await prisma.subscriptionPackage.findUnique({
    where: { packageCode: "PLUS" },
    include: {
      versions: {
        where: { versionStatus: "PUBLISHED" },
        orderBy: { versionNumber: "desc" },
        take: 1,
      },
    },
  });

  if (!freePkg || !freePkg.versions[0]) return;
  const freeVersion = freePkg.versions[0];

  // 1. Default Free untuk Raka dan Nadia (idempoten)
  for (const email of ["raka@orcapedia.id", "nadia@orcapedia.id"]) {
    const u = users[email];
    if (!u) continue;
    const subNumber = `SUB-FREE-${email.split("@")[0].toUpperCase()}-DEMO`;
    const existing = await prisma.userSubscription.findUnique({
      where: { subscriptionNumber: subNumber },
    });
    if (!existing) {
      const sub = await prisma.userSubscription.create({
        data: {
          subscriptionNumber: subNumber,
          userId: u.id,
          packageId: freePkg.id,
          packageVersionId: freeVersion.id,
          subscriptionKind: "FREE",
          subscriptionStatus: "ACTIVE",
          renewalMode: "MANUAL",
          environment: "DEMO",
          startedAt: new Date("2026-12-01T00:00:00Z"),
        },
      });
      await prisma.subscriptionStatusHistory.upsert({
        where: {
          sourceType_sourceEventId_eventType: {
            sourceType: "PB02_EVENT",
            sourceEventId: `seed-free-${subNumber}`,
            eventType: "FREE_ASSIGNED",
          },
        },
        update: {},
        create: {
          subscriptionId: sub.id,
          eventType: "FREE_ASSIGNED",
          fromStatus: null,
          toStatus: "ACTIVE",
          toPackageVersionId: freeVersion.id,
          reasonCode: "ACCOUNT_ACTIVATED_DEFAULT_FREE",
          sourceType: "PB02_EVENT",
          sourceEventId: `seed-free-${subNumber}`,
          safeMetadata: { environment: "DEMO", seeded: true },
        },
      });
    }
  }

  // 2. Paket Plus aktif DEMO untuk Dimas Prakoso (dengan period + ledger 3 kredit)
  const dimas = users["dimas@orcapedia.id"];
  if (dimas && plusPkg && plusPkg.versions[0]) {
    const plusVersion = plusPkg.versions[0];
    const subNumber = "SUB-PLUS-DIMAS-DEMO";
    const existingDimas = await prisma.userSubscription.findUnique({
      where: { subscriptionNumber: subNumber },
    });

    if (!existingDimas) {
      const now = new Date();
      const startsAt = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 10, 0, 0, 0)
      );
      const endsAt = new Date(
        Date.UTC(startsAt.getUTCFullYear(), startsAt.getUTCMonth() + 1, startsAt.getUTCDate(), 0, 0, 0)
      );

      const order = await prisma.order.upsert({
        where: { orderNumber: "ORD-SEED-PLUS-DIMAS-01" },
        update: {},
        create: {
          orderNumber: "ORD-SEED-PLUS-DIMAS-01",
          invoiceNumber: "INV-SEED-PLUS-DIMAS-01",
          userId: dimas.id,
          orderType: "SUBSCRIPTION",
          orderStatus: "COMPLETED",
          subscriptionAction: "NEW",
          subtotalAmount: plusVersion.priceAmount,
          totalAmount: plusVersion.priceAmount,
          currencyCode: "IDR",
          idempotencyKey: "seed-order-plus-dimas-01",
          invoiceIssuedAt: startsAt,
          invoiceDueAt: new Date(startsAt.getTime() + 24 * 60 * 60 * 1000),
          checkoutMode: "SIMULATED",
          termsVersion: "S&K-ORCA-v1.3",
          termsAcceptedAt: startsAt,
          expiresAt: new Date(startsAt.getTime() + 24 * 60 * 60 * 1000),
          completedAt: startsAt,
          item: {
            create: {
              itemType: "SUBSCRIPTION_PACKAGE",
              packageVersionId: plusVersion.id,
              packageCodeSnapshot: "PLUS",
              itemNameSnapshot: "Paket Plus (1 Bulan)",
              itemDescriptionSnapshot: plusVersion.termsSummary,
              itemVersionSnapshot: `v${plusVersion.versionNumber}`,
              accessScopeSnapshot: "SUBSCRIPTION_PERIOD",
              quantity: 1,
              unitPriceAmount: plusVersion.priceAmount,
              lineTotalAmount: plusVersion.priceAmount,
              currencyCode: "IDR",
              termsSnapshot: {
                manualRenewal: true,
                termsVersion: "S&K-ORCA-v1.3",
                summary: plusVersion.termsSummary,
              },
            },
          },
        },
        include: { item: true },
      });

      if (order.item) {
        const sub = await prisma.userSubscription.create({
          data: {
            subscriptionNumber: subNumber,
            userId: dimas.id,
            packageId: plusPkg.id,
            packageVersionId: plusVersion.id,
            subscriptionKind: "PAID",
            subscriptionStatus: "ACTIVE",
            renewalMode: "MANUAL",
            startedAt: startsAt,
            sourceOrderId: order.id,
            sourceOrderItemId: order.item.id,
            lastFulfillmentEventId: "fulfill-seed-plus-dimas-01",
            environment: "DEMO",
          },
        });

        const period = await prisma.subscriptionPeriod.create({
          data: {
            subscriptionId: sub.id,
            periodSequence: 1,
            packageVersionId: plusVersion.id,
            periodAction: "NEW",
            periodStatus: "ACTIVE",
            startsAt,
            endsAt,
            sourceOrderId: order.id,
            sourceOrderItemId: order.item.id,
            verifiedPaymentReference: "SIM-VERIFIED-DIMAS-01",
            fulfillmentEventId: "fulfill-seed-plus-dimas-01",
            priceAmountSnapshot: plusVersion.priceAmount,
            currencyCode: "IDR",
            termsVersionSnapshot: "S&K-ORCA-v1.3",
            activatedAt: startsAt,
          },
        });

        await prisma.subscriptionStatusHistory.create({
          data: {
            subscriptionId: sub.id,
            periodId: period.id,
            eventType: "ACTIVATED",
            fromStatus: null,
            toStatus: "ACTIVE",
            toPackageVersionId: plusVersion.id,
            reasonCode: "ORDER_FULFILLMENT",
            sourceType: "PB17_COMMAND",
            sourceEventId: "fulfill-seed-plus-dimas-01",
            safeMetadata: { packageCode: "PLUS", environment: "DEMO", seeded: true },
          },
        });

        await prisma.subscriptionBenefitLedger.create({
          data: {
            subscriptionId: sub.id,
            subscriptionPeriodId: period.id,
            packageVersionId: plusVersion.id,
            benefitCode: "LEVEL_3_ACCESS",
            entryType: "GRANT",
            quantityDelta: 3,
            balanceAfter: 3,
            sourceModule: "PB20",
            sourceReference: order.orderNumber,
            idempotencyKey: `grant:${period.id}:LEVEL_3_ACCESS`,
            reasonCode: "PLUS_PERIOD_GRANT",
            expiresAt: endsAt,
          },
        });

        await prisma.subscriptionBenefitLedger.create({
          data: {
            subscriptionId: sub.id,
            subscriptionPeriodId: period.id,
            packageVersionId: plusVersion.id,
            benefitCode: "LEVEL_3_ACCESS",
            entryType: "REDEEM",
            quantityDelta: -1,
            balanceAfter: 2,
            sourceModule: "PB16",
            sourceReference: "SEED-L3-UNIT-01",
            idempotencyKey: `redeem:${period.id}:SEED-L3-UNIT-01`,
            reasonCode: "CONTENT_REDEMPTION",
            expiresAt: endsAt,
          },
        });
      }
    }
  }
}

async function seedFfsExplorerData(adminId: string, reviewerId: string) {
  type SeedSnapSpec = {
    code: string;
    productId: string;
    sourceName: string;
    documentTitle: string;
    sourceUrl: string | null;
    storageObjectKey: string | null;
    fileSha256: string | null;
    documentStatus: "ACCEPTED" | "UNDER_REVIEW" | "REJECTED";
    snapshotStatus: "PUBLISHED" | "DRAFT" | "REJECTED";
    qualityStatus: "COMPLETE" | "PARTIAL" | "UNVERIFIED";
    snapshotVersion: number;
    dataAsOf: string;
    reportingPeriodLabel: string;
    navPerUnit: number;
    aumIdr: number;
    expenseRatio: number;
    benchmarkName: string | null;
    allocations: Array<{ code: string; label: string; weight: number }>;
    holdings: Array<{ name: string; weight: number; holdingType?: string }>;
    returns: Array<{ code: string; label: string; value: number }> | null;
  };

  const specs: SeedSnapSpec[] = [
    // 1. RDPU Nusantara — 2 published complete snapshots
    {
      code: "SN-RDPU-2611-V1",
      productId: "prod-sim-rdpu-nusantara",
      sourceName: "MI Nusantara Kapital",
      documentTitle: "FFS November 2026 — MI Nusantara Kapital (fiktif)",
      sourceUrl: "https://simulasi.orcapedia.id/ffs/rdpu-nusantara-2026-11.pdf",
      storageObjectKey: "demo/ffs/rdpu-nusantara-2026-11.pdf",
      fileSha256: "a1".repeat(32),
      documentStatus: "ACCEPTED",
      snapshotStatus: "PUBLISHED",
      qualityStatus: "COMPLETE",
      snapshotVersion: 1,
      dataAsOf: "2026-11-30T00:00:00.000Z",
      reportingPeriodLabel: "November 2026",
      navPerUnit: 1847.321,
      aumIdr: 1_820_000_000_000,
      expenseRatio: 0.55,
      benchmarkName: "Rata-rata bunga deposito 1 bulan",
      allocations: [
        { code: "DEPOSIT", label: "Deposito", weight: 61.8 },
        { code: "SBN_SBI_SHORT", label: "SBN/SBI ≤ 1 tahun", weight: 21.4 },
        { code: "CORP_BOND_SHORT", label: "Obligasi ≤ 1 tahun", weight: 14.2 },
        { code: "CASH_EQUIV", label: "Kas & setara kas", weight: 2.6 },
      ],
      holdings: [
        { name: "Deposito Bank Contoh A", weight: 14.2, holdingType: "Deposito" },
        { name: "Deposito Bank Contoh B", weight: 12.8, holdingType: "Deposito" },
        { name: "Deposito Bank Contoh C", weight: 11.5, holdingType: "Deposito" },
        { name: "SBN Jangka Pendek Seri I", weight: 10.9, holdingType: "SBN" },
        { name: "Deposito Bank Contoh D", weight: 9.7, holdingType: "Deposito" },
        { name: "SBI Seri II", weight: 8.6, holdingType: "SBI" },
        { name: "Obligasi Korporasi ≤1 th Contoh E", weight: 7.4, holdingType: "Obligasi" },
        { name: "Deposito Bank Contoh F", weight: 6.1, holdingType: "Deposito" },
      ],
      returns: [
        { code: "FFS_REPORTED_RETURN_1M", label: "1 bulan", value: 0.38 },
        { code: "FFS_REPORTED_RETURN_3M", label: "3 bulan", value: 1.14 },
        { code: "FFS_REPORTED_RETURN_YTD", label: "Tahun berjalan", value: 3.92 },
        { code: "FFS_REPORTED_RETURN_1Y", label: "1 tahun", value: 4.31 },
      ],
    },
    {
      code: "SN-RDPU-2610-V1",
      productId: "prod-sim-rdpu-nusantara",
      sourceName: "MI Nusantara Kapital",
      documentTitle: "FFS Oktober 2026 — MI Nusantara Kapital (fiktif)",
      sourceUrl: "https://simulasi.orcapedia.id/ffs/rdpu-nusantara-2026-10.pdf",
      storageObjectKey: "demo/ffs/rdpu-nusantara-2026-10.pdf",
      fileSha256: "a2".repeat(32),
      documentStatus: "ACCEPTED",
      snapshotStatus: "PUBLISHED",
      qualityStatus: "COMPLETE",
      snapshotVersion: 1,
      dataAsOf: "2026-10-31T00:00:00.000Z",
      reportingPeriodLabel: "Oktober 2026",
      navPerUnit: 1839.9317,
      aumIdr: 1_798_160_000_000,
      expenseRatio: 0.55,
      benchmarkName: "Rata-rata bunga deposito 1 bulan",
      allocations: [
        { code: "DEPOSIT", label: "Deposito", weight: 61.8 },
        { code: "SBN_SBI_SHORT", label: "SBN/SBI ≤ 1 tahun", weight: 21.4 },
        { code: "CORP_BOND_SHORT", label: "Obligasi ≤ 1 tahun", weight: 14.2 },
        { code: "CASH_EQUIV", label: "Kas & setara kas", weight: 2.6 },
      ],
      holdings: [
        { name: "Deposito Bank Contoh A", weight: 13.9, holdingType: "Deposito" },
        { name: "Deposito Bank Contoh B", weight: 12.5, holdingType: "Deposito" },
        { name: "Deposito Bank Contoh C", weight: 11.3, holdingType: "Deposito" },
        { name: "SBN Jangka Pendek Seri I", weight: 10.7, holdingType: "SBN" },
        { name: "Deposito Bank Contoh D", weight: 9.5, holdingType: "Deposito" },
        { name: "SBI Seri II", weight: 8.4, holdingType: "SBI" },
      ],
      returns: [
        { code: "FFS_REPORTED_RETURN_1M", label: "1 bulan", value: 0.34 },
        { code: "FFS_REPORTED_RETURN_3M", label: "3 bulan", value: 1.03 },
        { code: "FFS_REPORTED_RETURN_YTD", label: "Tahun berjalan", value: 3.53 },
        { code: "FFS_REPORTED_RETURN_1Y", label: "1 tahun", value: 3.88 },
      ],
    },
    // 2. RDPT Samudra Obligasi — 3 published (incl. 1 doc unavailable) + 2 hidden (DRAFT & REJECTED)
    {
      code: "SN-RDPT-2611-V1",
      productId: "prod-sim-rdpt-samudra",
      sourceName: "MI Samudra Asset",
      documentTitle: "FFS November 2026 — MI Samudra Asset (fiktif)",
      sourceUrl: "https://simulasi.orcapedia.id/ffs/rdpt-samudra-2026-11.pdf",
      storageObjectKey: "demo/ffs/rdpt-samudra-2026-11.pdf",
      fileSha256: "b1".repeat(32),
      documentStatus: "ACCEPTED",
      snapshotStatus: "PUBLISHED",
      qualityStatus: "COMPLETE",
      snapshotVersion: 1,
      dataAsOf: "2026-11-30T00:00:00.000Z",
      reportingPeriodLabel: "November 2026",
      navPerUnit: 1612.7745,
      aumIdr: 3_410_000_000_000,
      expenseRatio: 1.25,
      benchmarkName: "Indeks obligasi pemerintah (simulasi)",
      allocations: [
        { code: "GOV_BOND", label: "Obligasi pemerintah", weight: 71.2 },
        { code: "CORP_BOND", label: "Obligasi korporasi", weight: 22.6 },
        { code: "MONEY_MARKET", label: "Pasar uang", weight: 6.2 },
      ],
      holdings: [
        { name: "Obligasi Pemerintah Seri A (10 th)", weight: 18.4, holdingType: "Obligasi Pemerintah" },
        { name: "Obligasi Pemerintah Seri B (5 th)", weight: 14.1, holdingType: "Obligasi Pemerintah" },
        { name: "Obligasi Pemerintah Seri C (15 th)", weight: 11.6, holdingType: "Obligasi Pemerintah" },
        { name: "Obligasi Pemerintah Seri D (20 th)", weight: 9.3, holdingType: "Obligasi Pemerintah" },
        { name: "Obligasi Korporasi AAA Contoh F", weight: 7.9, holdingType: "Obligasi Korporasi" },
        { name: "Obligasi Korporasi AA+ Contoh G", weight: 6.4, holdingType: "Obligasi Korporasi" },
        { name: "Obligasi Pemerintah Seri E (7 th)", weight: 5.2, holdingType: "Obligasi Pemerintah" },
        { name: "Sukuk Korporasi AAA Contoh H", weight: 4.1, holdingType: "Sukuk" },
      ],
      returns: [
        { code: "FFS_REPORTED_RETURN_1M", label: "1 bulan", value: 0.52 },
        { code: "FFS_REPORTED_RETURN_3M", label: "3 bulan", value: 1.63 },
        { code: "FFS_REPORTED_RETURN_YTD", label: "Tahun berjalan", value: 5.84 },
        { code: "FFS_REPORTED_RETURN_1Y", label: "1 tahun", value: 6.12 },
      ],
    },
    {
      code: "SN-RDPT-2610-V1",
      productId: "prod-sim-rdpt-samudra",
      sourceName: "MI Samudra Asset",
      documentTitle: "FFS Oktober 2026 — MI Samudra Asset (fiktif)",
      sourceUrl: "https://simulasi.orcapedia.id/ffs/rdpt-samudra-2026-10.pdf",
      storageObjectKey: "demo/ffs/rdpt-samudra-2026-10.pdf",
      fileSha256: "b2".repeat(32),
      documentStatus: "ACCEPTED",
      snapshotStatus: "PUBLISHED",
      qualityStatus: "COMPLETE",
      snapshotVersion: 1,
      dataAsOf: "2026-10-31T00:00:00.000Z",
      reportingPeriodLabel: "Oktober 2026",
      navPerUnit: 1606.3234,
      aumIdr: 3_369_080_000_000,
      expenseRatio: 1.25,
      benchmarkName: "Indeks obligasi pemerintah (simulasi)",
      allocations: [
        { code: "GOV_BOND", label: "Obligasi pemerintah", weight: 71.2 },
        { code: "CORP_BOND", label: "Obligasi korporasi", weight: 22.6 },
        { code: "MONEY_MARKET", label: "Pasar uang", weight: 6.2 },
      ],
      holdings: [
        { name: "Obligasi Pemerintah Seri A (10 th)", weight: 18.0, holdingType: "Obligasi Pemerintah" },
        { name: "Obligasi Pemerintah Seri B (5 th)", weight: 13.8, holdingType: "Obligasi Pemerintah" },
        { name: "Obligasi Pemerintah Seri C (15 th)", weight: 11.4, holdingType: "Obligasi Pemerintah" },
        { name: "Obligasi Pemerintah Seri D (20 th)", weight: 9.1, holdingType: "Obligasi Pemerintah" },
        { name: "Obligasi Korporasi AAA Contoh F", weight: 7.7, holdingType: "Obligasi Korporasi" },
        { name: "Obligasi Korporasi AA+ Contoh G", weight: 6.3, holdingType: "Obligasi Korporasi" },
      ],
      returns: [
        { code: "FFS_REPORTED_RETURN_1M", label: "1 bulan", value: 0.47 },
        { code: "FFS_REPORTED_RETURN_3M", label: "3 bulan", value: 1.47 },
        { code: "FFS_REPORTED_RETURN_YTD", label: "Tahun berjalan", value: 5.26 },
        { code: "FFS_REPORTED_RETURN_1Y", label: "1 tahun", value: 5.51 },
      ],
    },
    {
      code: "SN-RDPT-2609-V2",
      productId: "prod-sim-rdpt-samudra",
      sourceName: "MI Samudra Asset",
      documentTitle: "FFS September 2026 — MI Samudra Asset (fiktif)",
      // AC-20: Dokumen sumber sedang tidak dapat dibuka (sourceUrl & storageObjectKey null)
      sourceUrl: null,
      storageObjectKey: null,
      fileSha256: "b3".repeat(32),
      documentStatus: "ACCEPTED",
      snapshotStatus: "PUBLISHED",
      qualityStatus: "COMPLETE",
      snapshotVersion: 2,
      dataAsOf: "2026-09-30T00:00:00.000Z",
      reportingPeriodLabel: "September 2026",
      navPerUnit: 1599.8723,
      aumIdr: 3_328_160_000_000,
      expenseRatio: 1.25,
      benchmarkName: "Indeks obligasi pemerintah (simulasi)",
      allocations: [
        { code: "GOV_BOND", label: "Obligasi pemerintah", weight: 71.2 },
        { code: "CORP_BOND", label: "Obligasi korporasi", weight: 22.6 },
        { code: "MONEY_MARKET", label: "Pasar uang", weight: 6.2 },
      ],
      holdings: [
        { name: "Obligasi Pemerintah Seri A (10 th)", weight: 17.7, holdingType: "Obligasi Pemerintah" },
        { name: "Obligasi Pemerintah Seri B (5 th)", weight: 13.5, holdingType: "Obligasi Pemerintah" },
        { name: "Obligasi Pemerintah Seri C (15 th)", weight: 11.1, holdingType: "Obligasi Pemerintah" },
        { name: "Obligasi Pemerintah Seri D (20 th)", weight: 8.9, holdingType: "Obligasi Pemerintah" },
        { name: "Obligasi Korporasi AAA Contoh F", weight: 7.6, holdingType: "Obligasi Korporasi" },
        { name: "Obligasi Korporasi AA+ Contoh G", weight: 6.1, holdingType: "Obligasi Korporasi" },
      ],
      returns: [
        { code: "FFS_REPORTED_RETURN_1M", label: "1 bulan", value: 0.42 },
        { code: "FFS_REPORTED_RETURN_3M", label: "3 bulan", value: 1.3 },
        { code: "FFS_REPORTED_RETURN_YTD", label: "Tahun berjalan", value: 4.67 },
        { code: "FFS_REPORTED_RETURN_1Y", label: "1 tahun", value: 4.9 },
      ],
    },
    // Hidden DRAFT snapshot (tidak boleh tampil ke user)
    {
      code: "SN-RDPT-2612-DRAFT",
      productId: "prod-sim-rdpt-samudra",
      sourceName: "MI Samudra Asset",
      documentTitle: "FFS Desember 2026 (Draft Internal) — MI Samudra Asset",
      sourceUrl: "https://simulasi.orcapedia.id/ffs/rdpt-samudra-2026-12-draft.pdf",
      storageObjectKey: "demo/ffs/rdpt-samudra-2026-12-draft.pdf",
      fileSha256: "b4".repeat(32),
      documentStatus: "UNDER_REVIEW",
      snapshotStatus: "DRAFT",
      qualityStatus: "UNVERIFIED",
      snapshotVersion: 1,
      dataAsOf: "2026-12-15T00:00:00.000Z",
      reportingPeriodLabel: "Desember 2026 (Draft)",
      navPerUnit: 1618.0,
      aumIdr: 3_450_000_000_000,
      expenseRatio: 1.25,
      benchmarkName: "Indeks obligasi pemerintah (simulasi)",
      allocations: [{ code: "GOV_BOND", label: "Obligasi pemerintah", weight: 100 }],
      holdings: [{ name: "Draft Holding", weight: 10 }],
      returns: null,
    },
    // Hidden REJECTED snapshot (tidak boleh tampil ke user)
    {
      code: "SN-RDPT-2608-REJ",
      productId: "prod-sim-rdpt-samudra",
      sourceName: "MI Samudra Asset",
      documentTitle: "FFS Agustus 2026 (Ditolak) — MI Samudra Asset",
      sourceUrl: "https://simulasi.orcapedia.id/ffs/rdpt-samudra-2026-08-rej.pdf",
      storageObjectKey: "demo/ffs/rdpt-samudra-2026-08-rej.pdf",
      fileSha256: "b5".repeat(32),
      documentStatus: "REJECTED",
      snapshotStatus: "REJECTED",
      qualityStatus: "UNVERIFIED",
      snapshotVersion: 1,
      dataAsOf: "2026-08-31T00:00:00.000Z",
      reportingPeriodLabel: "Agustus 2026 (Ditolak)",
      navPerUnit: 1580.0,
      aumIdr: 3_200_000_000_000,
      expenseRatio: 1.25,
      benchmarkName: null,
      allocations: [{ code: "GOV_BOND", label: "Obligasi pemerintah", weight: 100 }],
      holdings: [{ name: "Rejected Holding", weight: 10 }],
      returns: null,
    },
    // 3. RD Campuran Arunika — Nov 2026 PARTIAL (AC-23), Okt 2026 allocation sum 99.8% (EF-14)
    {
      code: "SN-CAMP-2611-V1",
      productId: "prod-sim-campuran-arunika",
      sourceName: "MI Arunika Investama",
      documentTitle: "FFS November 2026 — MI Arunika Investama (fiktif)",
      sourceUrl: "https://simulasi.orcapedia.id/ffs/campuran-arunika-2026-11.pdf",
      storageObjectKey: "demo/ffs/campuran-arunika-2026-11.pdf",
      fileSha256: "c1".repeat(32),
      documentStatus: "ACCEPTED",
      snapshotStatus: "PUBLISHED",
      qualityStatus: "PARTIAL",
      snapshotVersion: 1,
      dataAsOf: "2026-11-30T00:00:00.000Z",
      reportingPeriodLabel: "November 2026",
      navPerUnit: 2205.9013,
      aumIdr: 1_070_000_000_000,
      expenseRatio: 1.85,
      benchmarkName: null, // Missing in partial snapshot (AC-23)
      allocations: [
        { code: "EQUITY", label: "Saham", weight: 49.1 },
        { code: "BOND", label: "Obligasi", weight: 38.4 },
        { code: "MONEY_MARKET", label: "Pasar uang", weight: 12.5 },
      ],
      holdings: [
        { name: "Obligasi Pemerintah Seri A", weight: 17.5, holdingType: "Obligasi" },
        { name: "Saham Bank Contoh A", weight: 8.9, holdingType: "Saham" },
        { name: "Obligasi Pemerintah Seri B", weight: 8.2, holdingType: "Obligasi" },
        { name: "Saham Telekomunikasi Contoh B", weight: 5.6, holdingType: "Saham" },
        { name: "Saham Bank Contoh C", weight: 5.1, holdingType: "Saham" },
        { name: "Obligasi Korporasi Contoh D", weight: 4.7, holdingType: "Obligasi" },
        { name: "Saham Konsumer Contoh E", weight: 4.2, holdingType: "Saham" },
        { name: "Saham Energi Contoh F", weight: 3.4, holdingType: "Saham" },
      ],
      returns: null, // Missing in partial snapshot (AC-23)
    },
    {
      code: "SN-CAMP-2610-V1",
      productId: "prod-sim-campuran-arunika",
      sourceName: "MI Arunika Investama",
      documentTitle: "FFS Oktober 2026 — MI Arunika Investama (fiktif)",
      sourceUrl: "https://simulasi.orcapedia.id/ffs/campuran-arunika-2026-10.pdf",
      storageObjectKey: "demo/ffs/campuran-arunika-2026-10.pdf",
      fileSha256: "c2".repeat(32),
      documentStatus: "ACCEPTED",
      snapshotStatus: "PUBLISHED",
      qualityStatus: "COMPLETE",
      snapshotVersion: 1,
      dataAsOf: "2026-10-31T00:00:00.000Z",
      reportingPeriodLabel: "Oktober 2026",
      navPerUnit: 2197.0777,
      aumIdr: 1_057_160_000_000,
      expenseRatio: 1.85,
      benchmarkName: "50% indeks saham + 50% indeks obligasi (simulasi)",
      // EF-14: Jumlah bobot = 99,8% (tidak dinormalisasi otomatis)
      allocations: [
        { code: "EQUITY", label: "Saham", weight: 49.1 },
        { code: "BOND", label: "Obligasi", weight: 38.4 },
        { code: "MONEY_MARKET", label: "Pasar uang", weight: 12.3 },
      ],
      holdings: [
        { name: "Obligasi Pemerintah Seri A", weight: 17.2, holdingType: "Obligasi" },
        { name: "Saham Bank Contoh A", weight: 8.7, holdingType: "Saham" },
        { name: "Obligasi Pemerintah Seri B", weight: 8.0, holdingType: "Obligasi" },
        { name: "Saham Telekomunikasi Contoh B", weight: 5.5, holdingType: "Saham" },
        { name: "Saham Bank Contoh C", weight: 5.0, holdingType: "Saham" },
        { name: "Obligasi Korporasi Contoh D", weight: 4.6, holdingType: "Obligasi" },
      ],
      returns: [
        { code: "FFS_REPORTED_RETURN_1M", label: "1 bulan", value: 0.64 },
        { code: "FFS_REPORTED_RETURN_3M", label: "3 bulan", value: 1.85 },
        { code: "FFS_REPORTED_RETURN_YTD", label: "Tahun berjalan", value: 5.68 },
        { code: "FFS_REPORTED_RETURN_1Y", label: "1 tahun", value: 6.19 },
      ],
    },
    // 4. RD Saham Dwipa — OUTDATED (> 60 hari, data_as_of 30 Jun 2026, AC-24)
    {
      code: "SN-SAHA-2606-V1",
      productId: "prod-sim-saham-dwipa",
      sourceName: "MI Dwipa Sekuritas",
      documentTitle: "FFS Semester I 2026 — MI Dwipa Sekuritas (fiktif)",
      sourceUrl: "https://simulasi.orcapedia.id/ffs/saham-dwipa-2026-06.pdf",
      storageObjectKey: "demo/ffs/saham-dwipa-2026-06.pdf",
      fileSha256: "d1".repeat(32),
      documentStatus: "ACCEPTED",
      snapshotStatus: "PUBLISHED",
      qualityStatus: "COMPLETE",
      snapshotVersion: 1,
      dataAsOf: "2026-06-30T00:00:00.000Z",
      reportingPeriodLabel: "Semester I 2026",
      navPerUnit: 3041.225,
      aumIdr: 760_000_000_000,
      expenseRatio: 2.05,
      benchmarkName: "Indeks saham gabungan (simulasi)",
      allocations: [
        { code: "EQUITY", label: "Saham", weight: 94.6 },
        { code: "CASH_EQUIV", label: "Kas & setara kas", weight: 5.4 },
      ],
      holdings: [
        { name: "Saham Bank Contoh A", weight: 9.8, holdingType: "Saham" },
        { name: "Saham Bank Contoh B", weight: 8.7, holdingType: "Saham" },
        { name: "Saham Telekomunikasi Contoh C", weight: 7.9, holdingType: "Saham" },
        { name: "Saham Konsumer Contoh D", weight: 6.4, holdingType: "Saham" },
        { name: "Saham Energi Contoh E", weight: 5.8, holdingType: "Saham" },
        { name: "Saham Bank Contoh F", weight: 5.2, holdingType: "Saham" },
        { name: "Saham Barang Baku Contoh G", weight: 4.6, holdingType: "Saham" },
        { name: "Saham Konsumer Contoh H", weight: 4.1, holdingType: "Saham" },
      ],
      returns: [
        { code: "FFS_REPORTED_RETURN_1M", label: "1 bulan", value: -1.12 },
        { code: "FFS_REPORTED_RETURN_3M", label: "3 bulan", value: 2.4 },
        { code: "FFS_REPORTED_RETURN_YTD", label: "Tahun berjalan", value: 6.75 },
        { code: "FFS_REPORTED_RETURN_1Y", label: "1 tahun", value: 8.03 },
      ],
    },
    // 5. RD Terproteksi Cakrawala sengaja tidak memiliki snapshot published (empty state AC-07)
  ];

  for (const spec of specs) {
    const existingSnap = await prisma.ffsSnapshot.findUnique({
      where: { snapshotCode: spec.code },
    });
    if (existingSnap) continue;

    const dataAsOfDate = new Date(spec.dataAsOf);
    const collectedAt = new Date(dataAsOfDate.getTime() + 2 * 86_400_000);

    const doc = await prisma.ffsSourceDocument.create({
      data: {
        productId: spec.productId,
        sourceType: "DEMO",
        sourceName: spec.sourceName,
        documentTitle: spec.documentTitle,
        sourceUrl: spec.sourceUrl,
        storageObjectKey: spec.storageObjectKey,
        mimeType: spec.sourceUrl ? "application/pdf" : null,
        fileSizeBytes: spec.sourceUrl ? BigInt(412_800) : null,
        fileSha256: spec.fileSha256,
        reportingPeriodEnd: dataAsOfDate,
        documentPublishedAt: collectedAt,
        collectedAt,
        documentStatus: spec.documentStatus,
        createdBy: adminId,
        reviewedBy: spec.documentStatus === "ACCEPTED" ? reviewerId : null,
        reviewedAt: spec.documentStatus === "ACCEPTED" ? collectedAt : null,
        reviewNote:
          spec.documentStatus === "ACCEPTED"
            ? "Dokumen simulasi PB-22 disetujui untuk environment DEMO."
            : null,
        environment: "DEMO",
      },
    });

    const snap = await prisma.ffsSnapshot.create({
      data: {
        snapshotCode: spec.code,
        productId: spec.productId,
        sourceDocumentId: doc.id,
        snapshotVersion: spec.snapshotVersion,
        dataAsOf: dataAsOfDate,
        reportingPeriodLabel: spec.reportingPeriodLabel,
        reportingPeriodEnd: dataAsOfDate,
        ingestedAt: collectedAt,
        publishedAt: spec.snapshotStatus === "PUBLISHED" ? collectedAt : null,
        snapshotStatus: spec.snapshotStatus,
        qualityStatus: spec.qualityStatus,
        environment: "DEMO",
        createdBy: adminId,
        approvedBy: spec.snapshotStatus === "PUBLISHED" ? reviewerId : null,
        approvedAt: spec.snapshotStatus === "PUBLISHED" ? collectedAt : null,
      },
    });

    const metricsData: Array<{
      snapshotId: string;
      metricCode: string;
      valueNumeric?: number | null;
      valueText?: string | null;
      unitCode?: string | null;
      currencyCode?: string | null;
      periodLabel?: string | null;
      componentStatus: "AVAILABLE" | "MISSING";
      sourcePageNumber: number;
      displayOrder: number;
    }> = [
      {
        snapshotId: snap.id,
        metricCode: "NAV_PER_UNIT",
        valueNumeric: spec.navPerUnit,
        unitCode: "IDR_PER_UNIT",
        currencyCode: "IDR",
        componentStatus: "AVAILABLE",
        sourcePageNumber: 1,
        displayOrder: 1,
      },
      {
        snapshotId: snap.id,
        metricCode: "AUM",
        valueNumeric: spec.aumIdr,
        unitCode: "IDR",
        currencyCode: "IDR",
        componentStatus: "AVAILABLE",
        sourcePageNumber: 1,
        displayOrder: 2,
      },
      {
        snapshotId: snap.id,
        metricCode: "EXPENSE_RATIO",
        valueNumeric: spec.expenseRatio,
        unitCode: "PERCENT",
        periodLabel: "per tahun",
        componentStatus: "AVAILABLE",
        sourcePageNumber: 2,
        displayOrder: 3,
      },
    ];

    if (spec.benchmarkName) {
      metricsData.push({
        snapshotId: snap.id,
        metricCode: "BENCHMARK_NAME",
        valueText: spec.benchmarkName,
        unitCode: "TEXT",
        componentStatus: "AVAILABLE",
        sourcePageNumber: 1,
        displayOrder: 4,
      });
    }

    if (spec.returns) {
      spec.returns.forEach((ret, idx) => {
        metricsData.push({
          snapshotId: snap.id,
          metricCode: ret.code,
          valueNumeric: ret.value,
          unitCode: "PERCENT",
          periodLabel: ret.label,
          componentStatus: "AVAILABLE",
          sourcePageNumber: 3,
          displayOrder: 10 + idx,
        });
      });
    }

    await prisma.ffsMetricValue.createMany({ data: metricsData });

    if (spec.allocations.length > 0) {
      await prisma.ffsAssetAllocation.createMany({
        data: spec.allocations.map((a, idx) => ({
          snapshotId: snap.id,
          categoryCode: a.code,
          categoryLabelSource: a.label,
          weightPercentage: a.weight,
          sourcePageNumber: 2,
          displayOrder: idx,
        })),
      });
    }

    if (spec.holdings.length > 0) {
      await prisma.ffsTopHolding.createMany({
        data: spec.holdings.map((h, idx) => ({
          snapshotId: snap.id,
          rankPosition: idx + 1,
          holdingName: h.name,
          holdingType: h.holdingType ?? null,
          portfolioWeightPercentage: h.weight,
          sourcePageNumber: 3,
        })),
      });
    }
  }
}

async function seedFfsAnalysisNavData() {
  const DATASET_VERSION = "SIM-NAV-DEMO-V1";
  const SOURCE_ID = "SIM-NAV-DEMO";

  const existingCount = await prisma.fundNavObservation.count({
    where: {
      sourceId: SOURCE_ID,
      datasetVersion: DATASET_VERSION,
      environment: "DEMO",
    },
  });
  if (existingCount > 0) {
    return;
  }

  // Deterministic PRNG (Mulberry32) + Box-Muller untuk seri NAB DEMO simulasi (PB-23)
  function createRng(seed: number) {
    let s = seed | 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function nextNormal(rand: () => number) {
    let u = 0;
    let v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  const startMs = Date.parse("2023-01-02T00:00:00.000Z");
  const endMs = Date.parse("2026-11-30T00:00:00.000Z");
  const DAY_MS = 86_400_000;
  const collectedAt = new Date("2026-12-01T01:00:00.000Z");

  const seriesConfigs = [
    {
      productId: "prod-sim-rdpu-nusantara",
      seed: 11,
      nav0: 1580,
      mu: 0.00016,
      sigma: 0.00008,
      dip: 0,
    },
    {
      productId: "prod-sim-rdpt-samudra",
      seed: 22,
      nav0: 1365,
      mu: 0.00022,
      sigma: 0.0012,
      dip: 0.0007,
    },
    {
      productId: "prod-sim-campuran-arunika",
      seed: 33,
      nav0: 1210,
      mu: 0.00028,
      sigma: 0.0052,
      dip: 0.0032,
    },
    {
      productId: "prod-sim-saham-dwipa",
      seed: 44,
      nav0: 2150,
      mu: 0.00034,
      sigma: 0.0102,
      dip: 0.0062,
    },
  ];

  // Catatan: prod-sim-terproteksi-cakrawala sengaja tidak memiliki seri NAB historis
  // untuk menguji skenario NOT_CALCULABLE dan opsi dataset DEMO ilustratif (DT-23 §14).

  for (const cfg of seriesConfigs) {
    const rand = createRng(cfg.seed);
    let nav = cfg.nav0;
    const rows: Array<{
      productId: string;
      navDate: Date;
      navPerUnit: number;
      currencyCode: string;
      sourceId: string;
      sourceRecordRef: string;
      sourceDataAsOf: Date;
      collectedAt: Date;
      verifiedAt: Date;
      verificationStatus: "VERIFIED";
      qualityStatus: "COMPLETE";
      environment: "DEMO";
      datasetVersion: string;
    }> = [];

    for (let t = startMs; t <= endMs; t += DAY_MS) {
      const d = new Date(t);
      const dow = d.getUTCDay();
      if (dow === 0 || dow === 6) continue;
      const isoDate = d.toISOString().slice(0, 10);
      let drift = cfg.mu;
      if (isoDate >= "2025-03-10" && isoDate <= "2025-04-22") {
        drift -= cfg.dip;
      }
      nav = Math.max(100, nav * (1 + drift + cfg.sigma * nextNormal(rand)));
      // Simulasi hari libur bursa acak (~1.2%)
      if (rand() < 0.012 && isoDate !== "2026-11-30") continue;

      const rounded = Math.round(nav * 10000) / 10000;
      rows.push({
        productId: cfg.productId,
        navDate: d,
        navPerUnit: rounded,
        currencyCode: "IDR",
        sourceId: SOURCE_ID,
        sourceRecordRef: `${cfg.productId}:${isoDate}`,
        sourceDataAsOf: d,
        collectedAt,
        verifiedAt: collectedAt,
        verificationStatus: "VERIFIED",
        qualityStatus: "COMPLETE",
        environment: "DEMO",
        datasetVersion: DATASET_VERSION,
      });
    }

    // Batch insert per 250 baris agar aman untuk SQLite maupun PostgreSQL
    for (let i = 0; i < rows.length; i += 250) {
      await prisma.fundNavObservation.createMany({
        data: rows.slice(i, i + 250),
      });
    }
  }
}

async function seedMutualFundCatalogueData(reviewerId: string) {
  const existingDemoProducts = await prisma.mutualFundProduct.count({
    where: {
      sourceNamespace: "ORCAPEDIA_SIM",
      environment: "DEMO",
      dataMode: "DEMO",
    },
  });
  if (existingDemoProducts >= 12) {
    return;
  }

  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  const validUntilFuture = new Date("2027-12-31T23:59:59.000Z");

  const managersSpec = [
    {
      extCode: "MI-SIM-001",
      legalName: "PT Nusantara Kelola Dana (Simulasi)",
      displayName: "PT Nusantara Kelola Dana (Simulasi)",
      website: "https://simulasi.orcapedia.id/mi/nusantara-kelola-dana",
      status: "ACTIVE" as const,
      dataMode: "DEMO" as const,
      environment: "DEMO" as const,
    },
    {
      extCode: "MI-SIM-002",
      legalName: "PT Samudra Aset Manajemen (Simulasi)",
      displayName: "PT Samudra Aset Manajemen (Simulasi)",
      website: "https://simulasi.orcapedia.id/mi/samudra-aset",
      status: "ACTIVE" as const,
      dataMode: "DEMO" as const,
      environment: "DEMO" as const,
    },
    {
      extCode: "MI-SIM-003",
      legalName: "PT Arunika Investama (Simulasi)",
      displayName: "PT Arunika Investama (Simulasi)",
      website: "https://simulasi.orcapedia.id/mi/arunika-investama",
      status: "ACTIVE" as const,
      dataMode: "DEMO" as const,
      environment: "DEMO" as const,
    },
    {
      extCode: "MI-SIM-004",
      legalName: "PT Bahari Mitra Kelola (Simulasi)",
      displayName: "PT Bahari Mitra Kelola (Simulasi)",
      website: "https://simulasi.orcapedia.id/mi/bahari-mitra",
      status: "ACTIVE" as const,
      dataMode: "DEMO" as const,
      environment: "DEMO" as const,
    },
    {
      extCode: "MI-SIM-INACTIVE",
      legalName: "PT Cakrawala Nonaktif (Simulasi)",
      displayName: "PT Cakrawala Nonaktif (Simulasi)",
      website: null,
      status: "INACTIVE" as const,
      dataMode: "DEMO" as const,
      environment: "DEMO" as const,
    },
    {
      extCode: "MI-LIVE-ISOLATION",
      legalName: "PT Isolasi Produksi Contoh",
      displayName: "PT Isolasi Produksi Contoh",
      website: "https://contoh-resmi.orcapedia.id/mi/isolasi",
      status: "ACTIVE" as const,
      dataMode: "LIVE" as const,
      environment: "LIVE" as const,
    },
  ];

  const managerByCode: Record<string, string> = {};

  for (const m of managersSpec) {
    const ns = m.environment === "LIVE" ? "ORCAPEDIA_LIVE_TEST" : "ORCAPEDIA_SIM";
    const existing = await prisma.investmentManager.findUnique({
      where: {
        sourceNamespace_externalManagerCode_environment_dataMode: {
          sourceNamespace: ns,
          externalManagerCode: m.extCode,
          environment: m.environment,
          dataMode: m.dataMode,
        },
      },
    });

    if (existing) {
      managerByCode[m.extCode] = existing.id;
      continue;
    }

    const created = await prisma.investmentManager.create({
      data: {
        sourceNamespace: ns,
        externalManagerCode: m.extCode,
        legalName: m.legalName,
        displayName: m.displayName,
        normalizedName: norm(m.displayName),
        officialWebsiteUrl: m.website,
        managerStatus: m.status,
        dataMode: m.dataMode,
        environment: m.environment,
        verifiedAt: m.status === "ACTIVE" ? new Date("2026-11-15T03:00:00.000Z") : null,
      },
    });
    managerByCode[m.extCode] = created.id;

    await prisma.productDataSource.create({
      data: {
        investmentManagerId: created.id,
        productId: null,
        sourceType: m.dataMode === "DEMO" ? "DEMO" : "OFFICIAL_MI",
        sourceName: m.dataMode === "DEMO" ? "Profil MI (Simulasi)" : "Registrasi MI Resmi",
        sourceTitle: `Master Identitas ${m.displayName}`,
        sourceUrl: m.website,
        sourceReference: `SRC-${m.extCode}`,
        fieldCoverage: ["LEGAL_NAME", "DISPLAY_NAME", "OFFICIAL_WEBSITE"],
        dataAsOf: new Date("2026-11-10T00:00:00.000Z"),
        retrievedAt: new Date("2026-11-12T02:00:00.000Z"),
        verifiedAt: m.status === "ACTIVE" ? new Date("2026-11-15T03:00:00.000Z") : null,
        verifiedByUserId: m.status === "ACTIVE" ? reviewerId : null,
        reviewStatus: m.status === "ACTIVE" ? "VERIFIED" : "PENDING_REVIEW",
        validUntil: validUntilFuture,
        dataMode: m.dataMode,
        environment: m.environment,
        reviewNotes: "Seed master MI PB-24.",
      },
    });
  }

  const demoPublishedSpec: Array<{
    code: string;
    name: string;
    category: "RDPU" | "RDPT" | "RD_CAMPURAN" | "RD_SAHAM";
    miCode: string;
    asOf: string;
    sourceName: string;
  }> = [
    { code: "PRD-0001-SIM", name: "Sim Pasar Uang Likuid", category: "RDPU", miCode: "MI-SIM-001", asOf: "2026-12-10", sourceName: "Dokumen MI" },
    { code: "PRD-0002-SIM", name: "Sim Pasar Uang Prima", category: "RDPU", miCode: "MI-SIM-002", asOf: "2026-12-02", sourceName: "Fund Fact Sheet MI" },
    { code: "PRD-0003-SIM", name: "Sim Pasar Uang Harian", category: "RDPU", miCode: "MI-SIM-004", asOf: "2026-11-21", sourceName: "Prospektus MI" },
    { code: "PRD-0004-SIM", name: "Sim Pendapatan Tetap Stabil", category: "RDPT", miCode: "MI-SIM-002", asOf: "2026-12-05", sourceName: "Dokumen MI" },
    { code: "PRD-0005-SIM", name: "Sim Pendapatan Tetap Nusantara", category: "RDPT", miCode: "MI-SIM-001", asOf: "2026-11-28", sourceName: "Fund Fact Sheet MI" },
    { code: "PRD-0006-SIM", name: "Sim Obligasi Negara Plus", category: "RDPT", miCode: "MI-SIM-003", asOf: "2026-12-12", sourceName: "Prospektus MI" },
    { code: "PRD-0007-SIM", name: "Sim Campuran Seimbang", category: "RD_CAMPURAN", miCode: "MI-SIM-003", asOf: "2026-11-30", sourceName: "Dokumen MI" },
    { code: "PRD-0008-SIM", name: "Sim Campuran Dinamis", category: "RD_CAMPURAN", miCode: "MI-SIM-004", asOf: "2026-12-08", sourceName: "Fund Fact Sheet MI" },
    { code: "PRD-0009-SIM", name: "Sim Campuran Berimbang Asia", category: "RD_CAMPURAN", miCode: "MI-SIM-001", asOf: "2026-11-18", sourceName: "Prospektus MI" },
    { code: "PRD-0010-SIM", name: "Sim Saham Indonesia Pilihan", category: "RD_SAHAM", miCode: "MI-SIM-003", asOf: "2026-12-01", sourceName: "Dokumen MI" },
    { code: "PRD-0011-SIM", name: "Sim Saham Indeks Kompas", category: "RD_SAHAM", miCode: "MI-SIM-002", asOf: "2026-12-14", sourceName: "Fund Fact Sheet MI" },
    { code: "PRD-0012-SIM", name: "Sim Saham Sektor Konsumsi", category: "RD_SAHAM", miCode: "MI-SIM-004", asOf: "2026-11-25", sourceName: "Prospektus MI" },
  ];

  for (const p of demoPublishedSpec) {
    const existing = await prisma.mutualFundProduct.findUnique({
      where: {
        sourceNamespace_externalProductCode_environment_dataMode: {
          sourceNamespace: "ORCAPEDIA_SIM",
          externalProductCode: p.code,
          environment: "DEMO",
          dataMode: "DEMO",
        },
      },
    });
    if (existing) continue;

    const asOfDate = new Date(`${p.asOf}T00:00:00.000Z`);
    const retrievedDate = new Date(asOfDate.getTime() + 1 * 86_400_000);
    const verifiedDate = new Date(asOfDate.getTime() + 2 * 86_400_000);

    const created = await prisma.mutualFundProduct.create({
      data: {
        sourceNamespace: "ORCAPEDIA_SIM",
        externalProductCode: p.code,
        productName: p.name,
        normalizedName: norm(p.name),
        categoryCode: p.category,
        investmentManagerId: managerByCode[p.miCode],
        catalogueStatus: "PUBLISHED",
        dataMode: "DEMO",
        environment: "DEMO",
        publishedAt: verifiedDate,
      },
    });

    await prisma.productDataSource.create({
      data: {
        productId: created.id,
        investmentManagerId: null,
        sourceType: "DEMO",
        sourceName: p.sourceName,
        sourceTitle: `${p.sourceName} — ${p.name} (Simulasi)`,
        sourceUrl: `https://simulasi.orcapedia.id/catalogue/${p.code.toLowerCase()}`,
        sourceReference: `REF-${p.code}`,
        fieldCoverage: ["PRODUCT_NAME", "CATEGORY", "INVESTMENT_MANAGER"],
        dataAsOf: asOfDate,
        retrievedAt: retrievedDate,
        verifiedAt: verifiedDate,
        verifiedByUserId: reviewerId,
        reviewStatus: "VERIFIED",
        validUntil: validUntilFuture,
        dataMode: "DEMO",
        environment: "DEMO",
        reviewNotes: "Data kurasi simulasi PB-24 terverifikasi.",
      },
    });
  }

  // Fixture non-public & isolasi lingkungan untuk pengujian DT-24 §13
  const hiddenFixtures: Array<{
    ns: string;
    code: string;
    name: string;
    category: "RDPU" | "RDPT" | "RD_CAMPURAN" | "RD_SAHAM";
    miCode: string;
    status: "DRAFT" | "PUBLISHED" | "INACTIVE" | "ARCHIVED";
    sourceStatus: "PENDING_REVIEW" | "VERIFIED" | "EXPIRED";
    validUntil: Date;
    dataMode: "DEMO" | "LIVE";
    environment: "DEMO" | "LIVE";
  }> = [
    {
      ns: "ORCAPEDIA_SIM",
      code: "PRD-DRAFT-001",
      name: "Sim Pasar Uang Draft Internal",
      category: "RDPU",
      miCode: "MI-SIM-001",
      status: "DRAFT",
      sourceStatus: "PENDING_REVIEW",
      validUntil: validUntilFuture,
      dataMode: "DEMO",
      environment: "DEMO",
    },
    {
      ns: "ORCAPEDIA_SIM",
      code: "PRD-INACTIVE-001",
      name: "Sim Pendapatan Tetap Nonaktif",
      category: "RDPT",
      miCode: "MI-SIM-002",
      status: "INACTIVE",
      sourceStatus: "VERIFIED",
      validUntil: validUntilFuture,
      dataMode: "DEMO",
      environment: "DEMO",
    },
    {
      ns: "ORCAPEDIA_SIM",
      code: "PRD-ARCHIVED-001",
      name: "Sim Saham Arsip Historis",
      category: "RD_SAHAM",
      miCode: "MI-SIM-003",
      status: "ARCHIVED",
      sourceStatus: "VERIFIED",
      validUntil: validUntilFuture,
      dataMode: "DEMO",
      environment: "DEMO",
    },
    {
      ns: "ORCAPEDIA_SIM",
      code: "PRD-EXPIRED-SRC-001",
      name: "Sim Campuran Sumber Kedaluwarsa",
      category: "RD_CAMPURAN",
      miCode: "MI-SIM-004",
      status: "PUBLISHED",
      sourceStatus: "EXPIRED",
      validUntil: new Date("2025-01-01T00:00:00.000Z"),
      dataMode: "DEMO",
      environment: "DEMO",
    },
    {
      ns: "ORCAPEDIA_LIVE_TEST",
      code: "PRD-LIVE-ISOLATION-001",
      name: "Contoh Produk Isolasi Live",
      category: "RDPU",
      miCode: "MI-LIVE-ISOLATION",
      status: "PUBLISHED",
      sourceStatus: "VERIFIED",
      validUntil: validUntilFuture,
      dataMode: "LIVE",
      environment: "LIVE",
    },
  ];

  for (const fx of hiddenFixtures) {
    const existing = await prisma.mutualFundProduct.findUnique({
      where: {
        sourceNamespace_externalProductCode_environment_dataMode: {
          sourceNamespace: fx.ns,
          externalProductCode: fx.code,
          environment: fx.environment,
          dataMode: fx.dataMode,
        },
      },
    });
    if (existing) continue;

    const created = await prisma.mutualFundProduct.create({
      data: {
        sourceNamespace: fx.ns,
        externalProductCode: fx.code,
        productName: fx.name,
        normalizedName: norm(fx.name),
        categoryCode: fx.category,
        investmentManagerId: managerByCode[fx.miCode],
        catalogueStatus: fx.status,
        dataMode: fx.dataMode,
        environment: fx.environment,
        publishedAt: fx.status === "PUBLISHED" ? new Date("2026-11-20T00:00:00.000Z") : null,
        archivedAt: fx.status === "ARCHIVED" ? new Date("2026-12-01T00:00:00.000Z") : null,
      },
    });

    await prisma.productDataSource.create({
      data: {
        productId: created.id,
        investmentManagerId: null,
        sourceType: fx.dataMode === "DEMO" ? "DEMO" : "OFFICIAL_MI",
        sourceName: fx.dataMode === "DEMO" ? "Dokumen MI (Simulasi)" : "Dokumen MI Resmi",
        sourceTitle: `Sumber ${fx.name}`,
        sourceReference: `REF-${fx.code}`,
        fieldCoverage: ["PRODUCT_NAME", "CATEGORY", "INVESTMENT_MANAGER"],
        dataAsOf: new Date("2026-11-15T00:00:00.000Z"),
        retrievedAt: new Date("2026-11-16T00:00:00.000Z"),
        verifiedAt: fx.sourceStatus === "VERIFIED" ? new Date("2026-11-17T00:00:00.000Z") : null,
        verifiedByUserId: fx.sourceStatus === "VERIFIED" ? reviewerId : null,
        reviewStatus: fx.sourceStatus,
        validUntil: fx.validUntil,
        dataMode: fx.dataMode,
        environment: fx.environment,
      },
    });
  }
}

async function seedRiskBasedProductFilterDraft(adminId: string) {
  // DT-26 §11 #6–8: Seed 1 ruleset DEMO dalam status DRAFT (jangan publish otomatis,
  // jangan menetapkan threshold risiko/goal/horizon atau mapping fiktif).
  const ruleSetCode = "PRODUCT_FILTER_BASELINE";
  const versionNumber = 1;
  const effectiveFrom = new Date("2026-12-01T00:00:00.000Z");

  const canonical = JSON.stringify({
    ruleSetCode,
    versionNumber,
    methodologyCode: "RISK_BASED_FILTER_V1",
    methodologyVersion: "1.0.0",
    schemaVersion: "dt26-v1.0",
    environment: "DEMO",
    dataMode: "DEMO",
    effectiveFrom: effectiveFrom.toISOString(),
    effectiveUntil: null,
    profileRules: [],
    riskLabelMappings: [],
  });
  const configHash = crypto.createHash("sha256").update(canonical).digest("hex");

  await prisma.productFilterRuleSet.upsert({
    where: {
      ruleSetCode_versionNumber: { ruleSetCode, versionNumber },
    },
    update: {},
    create: {
      ruleSetCode,
      versionNumber,
      displayName: "Ruleset Penyaringan Risiko Baseline (DEMO — Draft)",
      methodologyCode: "RISK_BASED_FILTER_V1",
      methodologyVersion: "1.0.0",
      schemaVersion: "dt26-v1.0",
      status: "DRAFT",
      environment: "DEMO",
      dataMode: "DEMO",
      effectiveFrom,
      effectiveUntil: null,
      configHash,
      changeSummary:
        "Draft awal PB-26 sesuai DT-26 §11. Menunggu penetapan metodologi tertulis, profile rules, dan mapping label risiko resmi sebelum review & publikasi.",
      createdByUserId: adminId,
    },
  });
}

async function seedProductAperdAvailabilityData(
  adminId: string,
  reviewerId: string
) {
  // Canonical IDs dari modules/product_aperd_availability_mapping/lib/aperd-master-ref.ts
  const APERD_A = "27000000-0000-4000-8000-000000000001";
  const APERD_B = "27000000-0000-4000-8000-000000000002";
  const APERD_C = "27000000-0000-4000-8000-000000000003";
  const APERD_D = "27000000-0000-4000-8000-000000000004";
  const APERD_E = "27000000-0000-4000-8000-000000000005";

  const findProduct = async (code: string) =>
    prisma.mutualFundProduct.findUnique({
      where: {
        sourceNamespace_externalProductCode_environment_dataMode: {
          sourceNamespace: "ORCAPEDIA_SIM",
          externalProductCode: code,
          environment: "DEMO",
          dataMode: "DEMO",
        },
      },
    });

  const prdRdpt = await findProduct("PRD-0004-SIM"); // Sim Pendapatan Tetap Stabil
  const prdSaham = await findProduct("PRD-0011-SIM"); // Sim Saham Indeks Kompas
  // PRD-0012-SIM (Sim Saham Sektor Konsumsi) sengaja tanpa mapping untuk menguji Empty State.

  const hashTerms = (payload: Record<string, unknown>) =>
    crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");

  type SeedPairSpec = {
    productId: string;
    aperdId: string;
    status: "AVAILABLE" | "NOT_AVAILABLE" | "PENDING_VERIFICATION" | "OUTDATED_NEEDS_UPDATE";
    source?: {
      type: "OFFICIAL_APERD_DOCUMENT" | "PARTNER_CONFIRMATION" | "OFFICIAL_APERD_PAGE";
      name: string;
      url: string | null;
      ref: string;
      coverage: string[];
      dataAsOf: string;
      retrievedAt: string;
      validUntil: string;
      sourceStatus: "ACTIVE" | "EXPIRED";
    };
    verification?: {
      result: "CONFIRMED_AVAILABLE" | "CONFIRMED_NOT_AVAILABLE";
      method: "OFFICIAL_DOCUMENT" | "PARTNER_CONFIRMATION" | "OFFICIAL_API";
      verifiedAt: string;
      validUntil: string;
      note: string;
    };
    terms?: {
      initialMin: number | null;
      subsequentMin: number | null;
      currency: string | null;
      minStatus: "PROVIDED" | "NOT_PROVIDED" | "NOT_APPLICABLE";
      fees: Array<{
        feeCode: string;
        feeType: "SUBSCRIPTION" | "REDEMPTION" | "SWITCHING" | "OTHER";
        value: number;
        unit: "PERCENT" | "FIXED_AMOUNT";
        currencyCode: string | null;
        basis: string;
        description?: string;
      }> | null;
      feeStatus: "PROVIDED" | "NOT_PROVIDED" | "NOT_APPLICABLE";
      paymentMethods: string[] | null;
      payStatus: "PROVIDED" | "NOT_PROVIDED" | "NOT_APPLICABLE";
      notes: string | null;
      dataAsOf: string;
      validFrom: string;
      validUntil: string;
    };
  };

  const specs: SeedPairSpec[] = [];

  if (prdRdpt) {
    specs.push(
      {
        productId: prdRdpt.id,
        aperdId: APERD_A,
        status: "AVAILABLE",
        source: {
          type: "OFFICIAL_APERD_DOCUMENT",
          name: "Dokumen APERD Contoh A (Simulasi)",
          url: "https://simulasi.orcapedia.id/aperd/contoh-a/prd-0004",
          ref: "SIM-DOC-APERD-A-202612",
          coverage: ["AVAILABILITY", "MINIMUM_PURCHASE", "FEE_COMPONENTS", "PAYMENT_METHODS"],
          dataAsOf: "2026-12-12T00:00:00.000Z",
          retrievedAt: "2026-12-13T00:00:00.000Z",
          validUntil: "2027-03-14T00:00:00.000Z",
          sourceStatus: "ACTIVE",
        },
        verification: {
          result: "CONFIRMED_AVAILABLE",
          method: "OFFICIAL_DOCUMENT",
          verifiedAt: "2026-12-14T00:00:00.000Z",
          validUntil: "2027-03-14T00:00:00.000Z",
          note: "Ketersediaan dan ketentuan diverifikasi berdasarkan dokumen simulasi.",
        },
        terms: {
          initialMin: 10000,
          subsequentMin: 10000,
          currency: "IDR",
          minStatus: "PROVIDED",
          fees: [
            {
              feeCode: "SUBSCRIPTION_FEE",
              feeType: "SUBSCRIPTION",
              value: 0,
              unit: "FIXED_AMOUNT",
              currencyCode: "IDR",
              basis: "Per transaksi pembelian (simulasi)",
              description: "Dinyatakan eksplisit Rp0 oleh sumber simulasi.",
            },
          ],
          feeStatus: "PROVIDED",
          paymentMethods: ["TRANSFER_BANK", "E_WALLET"],
          payStatus: "PROVIDED",
          notes: "Ketentuan hanya berlaku pada APERD Contoh A (simulasi).",
          dataAsOf: "2026-12-12T00:00:00.000Z",
          validFrom: "2026-12-14T00:00:00.000Z",
          validUntil: "2027-03-14T00:00:00.000Z",
        },
      },
      {
        productId: prdRdpt.id,
        aperdId: APERD_B,
        status: "NOT_AVAILABLE",
        source: {
          type: "PARTNER_CONFIRMATION",
          name: "Konfirmasi tertulis APERD Contoh B (Simulasi)",
          url: null,
          ref: "SIM-CONF-APERD-B-202612",
          coverage: ["AVAILABILITY"],
          dataAsOf: "2026-12-08T00:00:00.000Z",
          retrievedAt: "2026-12-09T00:00:00.000Z",
          validUntil: "2027-03-10T00:00:00.000Z",
          sourceStatus: "ACTIVE",
        },
        verification: {
          result: "CONFIRMED_NOT_AVAILABLE",
          method: "PARTNER_CONFIRMATION",
          verifiedAt: "2026-12-10T00:00:00.000Z",
          validUntil: "2027-03-10T00:00:00.000Z",
          note: "Dikonfirmasi tidak disediakan oleh APERD Contoh B (simulasi).",
        },
      },
      {
        productId: prdRdpt.id,
        aperdId: APERD_C,
        status: "PENDING_VERIFICATION",
      },
      {
        productId: prdRdpt.id,
        aperdId: APERD_D,
        // Disimpan AVAILABLE dengan validUntil lewat agar engine efektif mengubah ke OUTDATED_NEEDS_UPDATE saat read
        status: "AVAILABLE",
        source: {
          type: "OFFICIAL_APERD_DOCUMENT",
          name: "Dokumen APERD Contoh D (Simulasi)",
          url: "https://simulasi.orcapedia.id/aperd/contoh-d/prd-0004",
          ref: "SIM-DOC-APERD-D-202608",
          coverage: ["AVAILABILITY", "MINIMUM_PURCHASE", "PAYMENT_METHODS"],
          dataAsOf: "2026-08-18T00:00:00.000Z",
          retrievedAt: "2026-08-19T00:00:00.000Z",
          validUntil: "2026-11-20T00:00:00.000Z",
          sourceStatus: "EXPIRED",
        },
        verification: {
          result: "CONFIRMED_AVAILABLE",
          method: "OFFICIAL_DOCUMENT",
          verifiedAt: "2026-08-20T00:00:00.000Z",
          validUntil: "2026-11-20T00:00:00.000Z",
          note: "Verifikasi simulasi lama — masa berlaku sudah lewat.",
        },
        terms: {
          initialMin: 25000,
          subsequentMin: null,
          currency: "IDR",
          minStatus: "PROVIDED",
          fees: null,
          feeStatus: "NOT_PROVIDED",
          paymentMethods: ["TRANSFER_BANK"],
          payStatus: "PROVIDED",
          notes: "Biaya tidak disediakan oleh sumber simulasi.",
          dataAsOf: "2026-08-18T00:00:00.000Z",
          validFrom: "2026-08-20T00:00:00.000Z",
          validUntil: "2026-11-20T00:00:00.000Z",
        },
      },
      {
        productId: prdRdpt.id,
        aperdId: APERD_E,
        status: "AVAILABLE",
        source: {
          type: "OFFICIAL_APERD_PAGE",
          name: "Halaman produk APERD Contoh E (Simulasi)",
          url: "https://simulasi.orcapedia.id/aperd/contoh-e/prd-0004",
          ref: "SIM-WEB-APERD-E-202612",
          coverage: ["AVAILABILITY", "MINIMUM_PURCHASE", "PAYMENT_METHODS"],
          dataAsOf: "2026-12-14T00:00:00.000Z",
          retrievedAt: "2026-12-15T00:00:00.000Z",
          validUntil: "2027-03-15T00:00:00.000Z",
          sourceStatus: "ACTIVE",
        },
        verification: {
          result: "CONFIRMED_AVAILABLE",
          method: "OFFICIAL_DOCUMENT",
          verifiedAt: "2026-12-15T00:00:00.000Z",
          validUntil: "2027-03-15T00:00:00.000Z",
          note: "Tersedia; biaya pembelian belum disediakan sumber.",
        },
        terms: {
          initialMin: 100000,
          subsequentMin: null,
          currency: "IDR",
          minStatus: "PROVIDED",
          fees: null,
          feeStatus: "NOT_PROVIDED",
          paymentMethods: ["TRANSFER_BANK"],
          payStatus: "PROVIDED",
          notes: "Sebagian ketentuan belum disediakan sumber simulasi.",
          dataAsOf: "2026-12-14T00:00:00.000Z",
          validFrom: "2026-12-15T00:00:00.000Z",
          validUntil: "2027-03-15T00:00:00.000Z",
        },
      }
    );
  }

  if (prdSaham) {
    specs.push(
      {
        productId: prdSaham.id,
        aperdId: APERD_A,
        status: "PENDING_VERIFICATION",
      },
      {
        productId: prdSaham.id,
        aperdId: APERD_C,
        status: "AVAILABLE",
        source: {
          type: "OFFICIAL_APERD_DOCUMENT",
          name: "Dokumen APERD Contoh C (Simulasi)",
          url: "https://simulasi.orcapedia.id/aperd/contoh-c/prd-0011",
          ref: "SIM-DOC-APERD-C-202612",
          coverage: ["AVAILABILITY", "MINIMUM_PURCHASE", "PAYMENT_METHODS"],
          dataAsOf: "2026-11-28T00:00:00.000Z",
          retrievedAt: "2026-12-01T00:00:00.000Z",
          validUntil: "2027-03-01T00:00:00.000Z",
          sourceStatus: "ACTIVE",
        },
        verification: {
          result: "CONFIRMED_AVAILABLE",
          method: "OFFICIAL_DOCUMENT",
          verifiedAt: "2026-12-01T00:00:00.000Z",
          validUntil: "2027-03-01T00:00:00.000Z",
          note: "Diverifikasi tersedia pada APERD Contoh C (simulasi).",
        },
        terms: {
          initialMin: 50000,
          subsequentMin: 25000,
          currency: "IDR",
          minStatus: "PROVIDED",
          fees: null,
          feeStatus: "NOT_PROVIDED",
          paymentMethods: ["TRANSFER_BANK", "E_WALLET"],
          payStatus: "PROVIDED",
          notes: "Biaya belum tersedia di dokumen sumber.",
          dataAsOf: "2026-11-28T00:00:00.000Z",
          validFrom: "2026-12-01T00:00:00.000Z",
          validUntil: "2027-03-01T00:00:00.000Z",
        },
      }
    );
  }

  // Lengkapi mapping APERD terverifikasi lintas 4 kategori (PRD-0001-SIM s.d. PRD-0010-SIM).
  const extraProductMappings: ReadonlyArray<{
    code: string;
    aperds: ReadonlyArray<{
      aperdId: string;
      status: "AVAILABLE" | "NOT_AVAILABLE" | "PENDING_VERIFICATION";
      initialMin: number;
      subsequentMin: number;
      subFee: number;
      paymentMethods: string[];
      label: string;
    }>;
  }> = [
    {
      code: "PRD-0001-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 10000, subsequentMin: 10000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "E_WALLET", "QRIS"], label: "Contoh A" },
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 10000, subsequentMin: 10000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "VIRTUAL_ACCOUNT"], label: "Contoh B" },
        { aperdId: APERD_C, status: "AVAILABLE", initialMin: 50000, subsequentMin: 10000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "E_WALLET"], label: "Contoh C" },
        { aperdId: APERD_D, status: "PENDING_VERIFICATION", initialMin: 0, subsequentMin: 0, subFee: 0, paymentMethods: [], label: "Contoh D" },
      ],
    },
    {
      code: "PRD-0002-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 10000, subsequentMin: 10000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "QRIS"], label: "Contoh A" },
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 25000, subsequentMin: 10000, subFee: 0, paymentMethods: ["VIRTUAL_ACCOUNT", "E_WALLET"], label: "Contoh B" },
      ],
    },
    {
      code: "PRD-0003-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 10000, subsequentMin: 10000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "E_WALLET"], label: "Contoh A" },
        { aperdId: APERD_C, status: "AVAILABLE", initialMin: 50000, subsequentMin: 25000, subFee: 0, paymentMethods: ["TRANSFER_BANK"], label: "Contoh C" },
      ],
    },
    {
      code: "PRD-0005-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 1.0, paymentMethods: ["TRANSFER_BANK", "VIRTUAL_ACCOUNT"], label: "Contoh A" },
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "E_WALLET"], label: "Contoh B" },
      ],
    },
    {
      code: "PRD-0006-SIM",
      aperds: [
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 0.5, paymentMethods: ["TRANSFER_BANK", "VIRTUAL_ACCOUNT"], label: "Contoh B" },
        { aperdId: APERD_C, status: "AVAILABLE", initialMin: 50000, subsequentMin: 50000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "QRIS"], label: "Contoh C" },
      ],
    },
    {
      code: "PRD-0007-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 1.5, paymentMethods: ["TRANSFER_BANK", "E_WALLET"], label: "Contoh A" },
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 100000, subsequentMin: 100000, subFee: 1.0, paymentMethods: ["TRANSFER_BANK", "VIRTUAL_ACCOUNT"], label: "Contoh B" },
      ],
    },
    {
      code: "PRD-0008-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 50000, subsequentMin: 50000, subFee: 1.0, paymentMethods: ["TRANSFER_BANK", "QRIS"], label: "Contoh A" },
        { aperdId: APERD_C, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 0.5, paymentMethods: ["TRANSFER_BANK"], label: "Contoh C" },
      ],
    },
    {
      code: "PRD-0009-SIM",
      aperds: [
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 1.0, paymentMethods: ["TRANSFER_BANK", "E_WALLET"], label: "Contoh B" },
        { aperdId: APERD_C, status: "NOT_AVAILABLE", initialMin: 0, subsequentMin: 0, subFee: 0, paymentMethods: [], label: "Contoh C" },
      ],
    },
    {
      code: "PRD-0010-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 1.5, paymentMethods: ["TRANSFER_BANK", "VIRTUAL_ACCOUNT", "E_WALLET"], label: "Contoh A" },
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 100000, subsequentMin: 100000, subFee: 1.0, paymentMethods: ["TRANSFER_BANK", "E_WALLET"], label: "Contoh B" },
        { aperdId: APERD_C, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 0, paymentMethods: ["TRANSFER_BANK"], label: "Contoh C" },
      ],
    },
  ];

  for (const pm of extraProductMappings) {
    const prod = await findProduct(pm.code);
    if (!prod) continue;
    for (const a of pm.aperds) {
      const codeSlug = pm.code.toLowerCase();
      const aperdSlug = a.label.toLowerCase().replace(/\s+/g, "-");
      if (a.status === "PENDING_VERIFICATION") {
        specs.push({
          productId: prod.id,
          aperdId: a.aperdId,
          status: "PENDING_VERIFICATION",
        });
        continue;
      }
      specs.push({
        productId: prod.id,
        aperdId: a.aperdId,
        status: a.status,
        source: {
          type: "OFFICIAL_APERD_DOCUMENT",
          name: `Dokumen APERD ${a.label} (Simulasi)`,
          url: `https://simulasi.orcapedia.id/aperd/${aperdSlug}/${codeSlug}`,
          ref: `SIM-DOC-${aperdSlug.toUpperCase()}-${pm.code}`,
          coverage:
            a.status === "AVAILABLE"
              ? ["AVAILABILITY", "MINIMUM_PURCHASE", "FEE_COMPONENTS", "PAYMENT_METHODS"]
              : ["AVAILABILITY"],
          dataAsOf: "2026-12-10T00:00:00.000Z",
          retrievedAt: "2026-12-12T00:00:00.000Z",
          validUntil: "2027-06-30T00:00:00.000Z",
          sourceStatus: "ACTIVE",
        },
        verification: {
          result:
            a.status === "AVAILABLE"
              ? "CONFIRMED_AVAILABLE"
              : "CONFIRMED_NOT_AVAILABLE",
          method: "OFFICIAL_DOCUMENT",
          verifiedAt: "2026-12-13T00:00:00.000Z",
          validUntil: "2027-06-30T00:00:00.000Z",
          note:
            a.status === "AVAILABLE"
              ? `Ketersediaan dan ketentuan diverifikasi pada APERD ${a.label} (simulasi).`
              : `Produk dikonfirmasi tidak tersedia pada APERD ${a.label} (simulasi).`,
        },
        terms:
          a.status === "AVAILABLE"
            ? {
                initialMin: a.initialMin,
                subsequentMin: a.subsequentMin,
                currency: "IDR",
                minStatus: "PROVIDED",
                fees: [
                  {
                    feeCode: "SUBSCRIPTION_FEE",
                    feeType: "SUBSCRIPTION",
                    value: a.subFee,
                    unit: "PERCENT",
                    currencyCode: null,
                    basis: "PER_TRANSACTION",
                  },
                ],
                feeStatus: "PROVIDED",
                paymentMethods: a.paymentMethods,
                payStatus: "PROVIDED",
                notes: "Ketentuan simulasi untuk edukasi dan perbandingan lintas APERD.",
                dataAsOf: "2026-12-10T00:00:00.000Z",
                validFrom: "2026-12-13T00:00:00.000Z",
                validUntil: "2027-06-30T00:00:00.000Z",
              }
            : undefined,
      });
    }
  }

  for (const spec of specs) {
    const existing = await prisma.productAperdAvailability.findUnique({
      where: {
        productId_aperdId_environment: {
          productId: spec.productId,
          aperdId: spec.aperdId,
          environment: "DEMO",
        },
      },
    });
    if (existing) continue;

    const mapping = await prisma.productAperdAvailability.create({
      data: {
        productId: spec.productId,
        aperdId: spec.aperdId,
        environment: "DEMO",
        dataMode: "DEMO",
        availabilityStatus: spec.status,
        lastVerifiedAt: spec.verification ? new Date(spec.verification.verifiedAt) : null,
        validUntil: spec.verification ? new Date(spec.verification.validUntil) : null,
        nextReviewAt: spec.verification
          ? new Date(new Date(spec.verification.validUntil).getTime() - 14 * 86_400_000)
          : null,
        publicationStatus: "PUBLISHED",
        environmentKey: "DEMO",
        createdBy: adminId,
        updatedBy: spec.verification ? reviewerId : adminId,
      },
    });

    let sourceRefId: string | null = null;
    if (spec.source) {
      const src = await prisma.productAperdSourceRef.create({
        data: {
          availabilityId: mapping.id,
          sourceType: spec.source.type,
          sourceName: spec.source.name,
          sourceUrl: spec.source.url,
          sourceReference: spec.source.ref,
          fieldCoverage: spec.source.coverage,
          dataAsOf: new Date(spec.source.dataAsOf),
          retrievedAt: new Date(spec.source.retrievedAt),
          validUntil: new Date(spec.source.validUntil),
          sourceStatus: spec.source.sourceStatus,
          accessBasisRef: "DEMO_CURATED_SIMULATION",
          createdBy: adminId,
          reviewedBy: reviewerId,
          reviewedAt: spec.verification ? new Date(spec.verification.verifiedAt) : null,
        },
      });
      sourceRefId = src.id;
    }

    let currentVerificationId: string | null = null;
    const ver = await prisma.productAperdVerificationRecord.create({
      data: {
        availabilityId: mapping.id,
        verificationSequence: 1,
        verificationType: "INITIAL",
        verificationMethod: spec.verification?.method ?? "MANUAL_REVIEW",
        previousStatus: null,
        resultStatus: spec.status,
        verificationResult: spec.verification?.result ?? "INCONCLUSIVE",
        reasonCode: spec.verification ? "EVIDENCE_VERIFIED" : "AWAITING_EVIDENCE",
        reviewNotes:
          spec.verification?.note ??
          "Mapping dibuat tanpa bukti memadai — status awal Menunggu verifikasi.",
        primarySourceRefId: sourceRefId,
        dataAsOf: spec.source ? new Date(spec.source.dataAsOf) : null,
        retrievedAt: spec.source
          ? new Date(spec.source.retrievedAt)
          : new Date("2026-11-30T00:00:00.000Z"),
        verifiedAt: spec.verification ? new Date(spec.verification.verifiedAt) : null,
        validUntil: spec.verification ? new Date(spec.verification.validUntil) : null,
        verifiedBy: spec.verification ? reviewerId : adminId,
        approvedBy: spec.verification ? reviewerId : null,
        approvalStatus: spec.verification ? "APPROVED" : "PENDING",
        idempotencyKey: `seed-pb27-${spec.productId}-${spec.aperdId}`,
        correlationId: `seed-pb27-corr-${spec.aperdId}`,
      },
    });
    currentVerificationId = ver.id;

    let currentTermsVersionId: string | null = null;
    if (spec.terms) {
      const fp = hashTerms({
        initialMin: spec.terms.initialMin,
        subsequentMin: spec.terms.subsequentMin,
        currency: spec.terms.currency,
        minStatus: spec.terms.minStatus,
        fees: spec.terms.fees,
        feeStatus: spec.terms.feeStatus,
        paymentMethods: spec.terms.paymentMethods,
        payStatus: spec.terms.payStatus,
        notes: spec.terms.notes,
      });
      const tv = await prisma.productAperdTermsVersion.create({
        data: {
          availabilityId: mapping.id,
          versionNumber: 1,
          initialMinimumAmount: spec.terms.initialMin,
          subsequentMinimumAmount: spec.terms.subsequentMin,
          currencyCode: spec.terms.currency,
          minimumTermsStatus: spec.terms.minStatus,
          feeComponents: spec.terms.fees ?? undefined,
          feeTermsStatus: spec.terms.feeStatus,
          aperdPaymentMethods: spec.terms.paymentMethods ?? undefined,
          paymentMethodsStatus: spec.terms.payStatus,
          termsNotes: spec.terms.notes,
          sourceRefId,
          termsFingerprint: fp,
          publicationStatus: "PUBLISHED",
          validFrom: new Date(spec.terms.validFrom),
          validUntil: new Date(spec.terms.validUntil),
          dataAsOf: new Date(spec.terms.dataAsOf),
          retrievedAt: spec.source
            ? new Date(spec.source.retrievedAt)
            : new Date(spec.terms.dataAsOf),
          verifiedAt: spec.verification ? new Date(spec.verification.verifiedAt) : null,
          createdBy: adminId,
          reviewedBy: reviewerId,
          publishedAt: new Date(spec.terms.validFrom),
        },
      });
      currentTermsVersionId = tv.id;
    }

    await prisma.productAperdAvailability.update({
      where: { id: mapping.id },
      data: {
        currentVerificationId,
        currentTermsVersionId,
      },
    });
  }
}

async function seedReferralConfigurations(adminId: string, reviewerId: string) {
  const APERD_A = "27000000-0000-4000-8000-000000000001";
  const APERD_B = "27000000-0000-4000-8000-000000000002";
  const APERD_C = "27000000-0000-4000-8000-000000000003";
  const APERD_D = "27000000-0000-4000-8000-000000000004";
  const APERD_E = "27000000-0000-4000-8000-000000000005";

  const encryptDemoCode = (plain: string) => {
    const key = getReferralEncKeyMaterial();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `v1:${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
  };

  const configs: Array<{
    aperdId: string;
    configurationCode: string;
    mechanismType: "PARTNER_CODE" | "PARTNER_URL" | "DEEP_LINK" | "TRACKED_REDIRECT";
    demoCode: string | null;
    destinationTemplate: string;
    destinationHost: string;
    allowedAppScheme: string | null;
    fallbackDestinationTemplate: string | null;
    campaignReference: string;
    entryPointScope: "PRODUCT_DETAIL" | "MULTI_APERD_COMPARISON" | "BOTH";
    channelScope: "WEB" | "IOS" | "ANDROID" | "UNIVERSAL";
    approvalStatus: "APPROVED" | "PENDING_APPROVAL" | "SUSPENDED";
  }> = [
    {
      aperdId: APERD_A,
      configurationCode: "DEMO-REF-APERD-A-CODE",
      mechanismType: "PARTNER_CODE",
      demoCode: "ORCA-DEMO-7Q2K",
      destinationTemplate: "https://simulasi.orcapedia.id/aperd/contoh-a/daftar?ref={click_ref}",
      destinationHost: "simulasi.orcapedia.id",
      allowedAppScheme: null,
      fallbackDestinationTemplate: null,
      campaignReference: "CAMP-DEMO-2026-A",
      entryPointScope: "BOTH",
      channelScope: "UNIVERSAL",
      approvalStatus: "APPROVED",
    },
    {
      aperdId: APERD_B,
      configurationCode: "DEMO-REF-APERD-B-URL",
      mechanismType: "PARTNER_URL",
      demoCode: null,
      destinationTemplate: "https://simulasi.orcapedia.id/aperd/contoh-b/produk/{product_ref}?src=orcapedia",
      destinationHost: "simulasi.orcapedia.id",
      allowedAppScheme: null,
      fallbackDestinationTemplate: null,
      campaignReference: "CAMP-DEMO-2026-B",
      entryPointScope: "BOTH",
      channelScope: "WEB",
      approvalStatus: "APPROVED",
    },
    {
      aperdId: APERD_C,
      configurationCode: "DEMO-REF-APERD-C-DEEPLINK",
      mechanismType: "DEEP_LINK",
      demoCode: "ORCA-DEMO-C9P4",
      destinationTemplate: "aperd-demo://produk/{product_ref}?ref={click_ref}",
      destinationHost: "simulasi.orcapedia.id",
      allowedAppScheme: "aperd-demo",
      fallbackDestinationTemplate: "https://simulasi.orcapedia.id/aperd/contoh-c/produk/{product_ref}?ref={click_ref}",
      campaignReference: "CAMP-DEMO-2026-C",
      entryPointScope: "BOTH",
      channelScope: "UNIVERSAL",
      approvalStatus: "APPROVED",
    },
    {
      aperdId: APERD_D,
      configurationCode: "DEMO-REF-APERD-D-TRACKED",
      mechanismType: "TRACKED_REDIRECT",
      demoCode: null,
      destinationTemplate: "https://simulasi.orcapedia.id/aperd/contoh-d/redirect?ref={click_ref}&product={product_ref}",
      destinationHost: "simulasi.orcapedia.id",
      allowedAppScheme: null,
      fallbackDestinationTemplate: null,
      campaignReference: "CAMP-DEMO-2026-D",
      entryPointScope: "BOTH",
      channelScope: "UNIVERSAL",
      approvalStatus: "APPROVED",
    },
    {
      aperdId: APERD_E,
      configurationCode: "DEMO-REF-APERD-E-PENDING",
      mechanismType: "PARTNER_URL",
      demoCode: null,
      destinationTemplate: "https://simulasi.orcapedia.id/aperd/contoh-e/produk/{product_ref}",
      destinationHost: "simulasi.orcapedia.id",
      allowedAppScheme: null,
      fallbackDestinationTemplate: null,
      campaignReference: "CAMP-DEMO-2026-E",
      entryPointScope: "BOTH",
      channelScope: "WEB",
      approvalStatus: "PENDING_APPROVAL",
    },
  ];

  const validFrom = new Date("2026-01-01T00:00:00.000Z");
  const validUntil = new Date("2027-12-31T23:59:59.000Z");

  for (const cfg of configs) {
    const existing = await prisma.aperdReferralConfiguration.findUnique({
      where: {
        aperdId_configurationCode_configurationVersion_environment_dataMode: {
          aperdId: cfg.aperdId,
          configurationCode: cfg.configurationCode,
          configurationVersion: 1,
          environment: "DEMO",
          dataMode: "DEMO",
        },
      },
    });
    if (existing) continue;

    await prisma.aperdReferralConfiguration.create({
      data: {
        aperdId: cfg.aperdId,
        productId: null,
        configurationCode: cfg.configurationCode,
        configurationVersion: 1,
        mechanismType: cfg.mechanismType,
        partnerReferralCodeCiphertext: cfg.demoCode ? encryptDemoCode(cfg.demoCode) : null,
        destinationTemplate: cfg.destinationTemplate,
        destinationHost: cfg.destinationHost,
        allowedAppScheme: cfg.allowedAppScheme,
        fallbackDestinationTemplate: cfg.fallbackDestinationTemplate,
        credentialSecretRef: null,
        campaignReference: cfg.campaignReference,
        entryPointScope: cfg.entryPointScope,
        channelScope: cfg.channelScope,
        partnerContractRef: `PB30-DEMO-CONTRACT-${cfg.configurationCode}`,
        governanceApprovalRef: `PB30-DEMO-GOV-${cfg.configurationCode}`,
        approvalStatus: cfg.approvalStatus,
        environment: "DEMO",
        dataMode: "DEMO",
        validFrom,
        validUntil,
        createdBy: adminId,
        approvedBy: cfg.approvalStatus === "APPROVED" ? reviewerId : null,
        approvedAt: cfg.approvalStatus === "APPROVED" ? validFrom : null,
        reviewNote: "Konfigurasi DEMO/simulasi untuk pengujian PB-29 (bukan kontrak LIVE).",
      },
    });
  }
}

async function seedAdminComplianceData(
  users: Record<string, { id: string; contactValue: string }>
) {
  const adminId = users["admin@orcapedia.id"].id;
  const reviewerId = users["reviewer@orcapedia.id"].id;
  const contentManagerId = users["content@orcapedia.id"].id;
  const now = new Date();

  const roleDefs = [
    {
      roleCode: "SUPER_ADMIN",
      roleName: "Super Admin",
      description: "Kewenangan penuh konsol termasuk pengelolaan role dan penugasan petugas.",
      isSystemRole: true,
    },
    {
      roleCode: "ADMIN",
      roleName: "Admin",
      description: "Memantau operasional, konfigurasi non-rahasia, dan status layanan.",
      isSystemRole: true,
    },
    {
      roleCode: "CONTENT_MANAGER",
      roleName: "Content Manager",
      description: "Mengelola artikel, video, kurikulum, dan kuis melalui modul pemilik konten.",
      isSystemRole: true,
    },
    {
      roleCode: "COMPLIANCE_OFFICER",
      roleName: "Compliance Officer",
      description: "Menerbitkan versi kebijakan/disclaimer, meninjau audit, dan mengelola compliance gate.",
      isSystemRole: true,
    },
    {
      roleCode: "PARTNERSHIP_MANAGER",
      roleName: "Partnership Manager",
      description: "Mengelola institusi mitra, perjanjian, program edukasi B2B, dan disclosure sponsor.",
      isSystemRole: true,
    },
    {
      roleCode: "SUPPORT_OPERATOR",
      roleName: "Support Operator",
      description: "Membantu pemeriksaan status akun dan order secara hanya-baca dengan data dimasking.",
      isSystemRole: true,
    },
  ];

  const roleByCode = new Map<string, string>();
  for (const r of roleDefs) {
    const saved = await prisma.adminRole.upsert({
      where: { roleCode: r.roleCode },
      update: {
        roleName: r.roleName,
        description: r.description,
        isSystemRole: r.isSystemRole,
        status: "ACTIVE",
      },
      create: {
        roleCode: r.roleCode,
        roleName: r.roleName,
        description: r.description,
        isSystemRole: r.isSystemRole,
        status: "ACTIVE",
      },
    });
    roleByCode.set(r.roleCode, saved.id);
  }

  const permDefs = [
    { code: "DASHBOARD_READ", resource: "DASHBOARD", action: "READ", desc: "Membaca ringkasan dasbor operasional." },
    { code: "RBAC_READ", resource: "RBAC", action: "READ", desc: "Membaca daftar role dan penugasan petugas." },
    { code: "RBAC_WRITE", resource: "RBAC", action: "WRITE", desc: "Memberi dan mencabut penugasan role petugas." },
    { code: "OPERATIONAL_READ", resource: "OPERATIONAL", action: "READ", desc: "Membaca ringkasan operasional lintas modul pemilik." },
    { code: "CONTENT_READ", resource: "CONTENT", action: "READ", desc: "Melihat antrean review konten edukasi." },
    { code: "CONTENT_PUBLISH", resource: "CONTENT", action: "PUBLISH", desc: "Meneruskan aksi publikasi konten ke modul PB-09–PB-14." },
    { code: "POLICY_READ", resource: "POLICY", action: "READ", desc: "Membaca dokumen kebijakan, disclaimer, dan consent read-only." },
    { code: "POLICY_WRITE", resource: "POLICY", action: "WRITE", desc: "Membuat draf versi dokumen kebijakan baru." },
    { code: "POLICY_APPROVE", resource: "POLICY", action: "APPROVE", desc: "Menyetujui dan menerbitkan versi dokumen kebijakan." },
    { code: "CONSENT_READ", resource: "CONSENT", action: "READ", desc: "Menelusuri riwayat persetujuan pengguna secara hanya-baca." },
    { code: "AUDIT_READ", resource: "AUDIT", action: "READ", desc: "Membaca dan mencari audit log terpusat append-only." },
    { code: "MONITORING_READ", resource: "MONITORING", action: "READ", desc: "Memantau status layanan dan kesehatan sistem." },
    { code: "SYSTEM_CONFIG_READ", resource: "SYSTEM_CONFIG", action: "READ", desc: "Membaca versi konfigurasi sistem non-secret." },
    { code: "SYSTEM_CONFIG_WRITE", resource: "SYSTEM_CONFIG", action: "WRITE", desc: "Membuat dan mengaktifkan versi konfigurasi non-secret." },
    { code: "B2B_READ", resource: "B2B", action: "READ", desc: "Membaca data kemitraan dan program edukasi B2B." },
    { code: "B2B_WRITE", resource: "B2B", action: "WRITE", desc: "Mengelola mitra, perjanjian, program B2B, dan disclosure." },
    { code: "GATE_READ", resource: "GATE", action: "READ", desc: "Melihat status prasyarat compliance gate komersial." },
    { code: "GATE_APPROVE", resource: "GATE", action: "APPROVE", desc: "Mengaktifkan compliance gate komersial setelah prasyarat terpenuhi." },
  ];

  const permByCode = new Map<string, string>();
  for (const p of permDefs) {
    const saved = await prisma.adminPermission.upsert({
      where: { permissionCode: p.code },
      update: {
        resourceCode: p.resource,
        actionCode: p.action,
        description: p.desc,
        isSystemPermission: true,
      },
      create: {
        permissionCode: p.code,
        resourceCode: p.resource,
        actionCode: p.action,
        description: p.desc,
        isSystemPermission: true,
      },
    });
    permByCode.set(p.code, saved.id);
  }

  const matrix: Record<string, string[]> = {
    SUPER_ADMIN: permDefs.map((p) => p.code),
    ADMIN: [
      "DASHBOARD_READ",
      "RBAC_READ",
      "OPERATIONAL_READ",
      "CONTENT_READ",
      "POLICY_READ",
      "CONSENT_READ",
      "AUDIT_READ",
      "MONITORING_READ",
      "SYSTEM_CONFIG_READ",
      "SYSTEM_CONFIG_WRITE",
      "B2B_READ",
      "GATE_READ",
    ],
    CONTENT_MANAGER: ["DASHBOARD_READ", "CONTENT_READ", "CONTENT_PUBLISH"],
    COMPLIANCE_OFFICER: [
      "DASHBOARD_READ",
      "POLICY_READ",
      "POLICY_WRITE",
      "POLICY_APPROVE",
      "CONSENT_READ",
      "AUDIT_READ",
      "GATE_READ",
      "GATE_APPROVE",
    ],
    PARTNERSHIP_MANAGER: ["DASHBOARD_READ", "B2B_READ", "B2B_WRITE"],
    SUPPORT_OPERATOR: ["DASHBOARD_READ", "OPERATIONAL_READ", "MONITORING_READ"],
  };

  for (const [roleCode, permCodes] of Object.entries(matrix)) {
    const roleId = roleByCode.get(roleCode);
    if (!roleId) continue;
    for (const pc of permCodes) {
      const permissionId = permByCode.get(pc);
      if (!permissionId) continue;
      await prisma.adminRolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId } },
        update: {},
        create: { roleId, permissionId, grantedByUserId: adminId },
      });
    }
  }

  const initialAssignments = [
    { userId: adminId, roleCode: "SUPER_ADMIN", reason: "Inisialisasi petugas Super Admin platform (DEMO)." },
    { userId: reviewerId, roleCode: "COMPLIANCE_OFFICER", reason: "Penunjukan reviewer kepatuhan untuk kebijakan dan gate." },
    { userId: contentManagerId, roleCode: "CONTENT_MANAGER", reason: "Penunjukan pengelola konten edukasi." },
  ];

  for (const a of initialAssignments) {
    const roleId = roleByCode.get(a.roleCode);
    if (!roleId) continue;
    const existing = await prisma.adminUserRole.findFirst({
      where: { userId: a.userId, roleId, assignmentStatus: "ACTIVE" },
    });
    if (!existing) {
      await prisma.adminUserRole.create({
        data: {
          userId: a.userId,
          roleId,
          assignmentStatus: "ACTIVE",
          validFrom: now,
          grantedByUserId: adminId,
          grantReason: a.reason,
        },
      });
    }
  }

  const configs = [
    {
      key: "b2b.module.enabled",
      env: "development",
      value: { enabled: false, phase: "PHASE_3", payrollAllowed: false },
    },
    {
      key: "level2.quota.policy",
      env: "development",
      value: { freeUnitsPerWindow: 3, windowHours: 5 },
    },
    {
      key: "compliance.gate.pajk_aggregation",
      env: "development",
      value: { active: false, legalApprovalRef: null, pseRegistrationRef: null },
    },
    {
      key: "compliance.gate.referral_commercial",
      env: "development",
      value: { active: false, partnerContractsReady: false },
    },
  ];

  for (const cfg of configs) {
    await prisma.systemConfigurationVersion.upsert({
      where: {
        configurationKey_versionNumber_environmentCode: {
          configurationKey: cfg.key,
          versionNumber: 1,
          environmentCode: cfg.env,
        },
      },
      update: {},
      create: {
        configurationKey: cfg.key,
        versionNumber: 1,
        valueJson: cfg.value,
        environmentCode: cfg.env,
        status: "ACTIVE",
        effectiveAt: now,
        createdByUserId: adminId,
        reviewedByUserId: reviewerId,
      },
    });
  }

  const docs = [
    {
      code: "TERMS_OF_SERVICE",
      name: "Syarat dan Ketentuan Penggunaan OrcaPedia",
      type: "TERMS" as const,
      ownerRole: "COMPLIANCE_OFFICER",
      versionCode: "v1.0",
      contentRef: "internal://policies/terms-of-service-v1.0.md",
      reviewStatus: "APPROVED" as const,
      pubStatus: "PUBLISHED" as const,
    },
    {
      code: "PRIVACY_NOTICE",
      name: "Pemberitahuan Privasi (UU PDP No. 27/2022)",
      type: "PRIVACY_NOTICE" as const,
      ownerRole: "COMPLIANCE_OFFICER",
      versionCode: "v2.0",
      contentRef: "internal://policies/privacy-notice-v2.0.md",
      reviewStatus: "APPROVED" as const,
      pubStatus: "PUBLISHED" as const,
    },
    {
      code: "EDU_DISCLAIMER",
      name: "Disclaimer Edukasi & Non-Nasihat Investasi",
      type: "DISCLAIMER" as const,
      ownerRole: "COMPLIANCE_OFFICER",
      versionCode: "v1.2",
      contentRef: "internal://policies/edu-disclaimer-v1.2.md",
      reviewStatus: "APPROVED" as const,
      pubStatus: "PUBLISHED" as const,
    },
    {
      code: "SPONSOR_DISCLOSURE_STD",
      name: "Standar Pelabelan Sponsorship & Netralitas Perbandingan",
      type: "SPONSOR_DISCLOSURE" as const,
      ownerRole: "COMPLIANCE_OFFICER",
      versionCode: "v1.0-draft",
      contentRef: "internal://policies/sponsor-disclosure-v1.0-draft.md",
      reviewStatus: "IN_REVIEW" as const,
      pubStatus: "UNPUBLISHED" as const,
    },
  ];

  for (const d of docs) {
    const doc = await prisma.policyDocument.upsert({
      where: { documentCode: d.code },
      update: { documentName: d.name, documentType: d.type, ownerRoleCode: d.ownerRole },
      create: {
        documentCode: d.code,
        documentName: d.name,
        documentType: d.type,
        ownerRoleCode: d.ownerRole,
        status: "ACTIVE",
      },
    });
    const hash = crypto.createHash("sha256").update(`${d.code}|${d.versionCode}|${d.contentRef}`).digest("hex");
    await prisma.policyDocumentVersion.upsert({
      where: {
        policyDocumentId_versionCode: {
          policyDocumentId: doc.id,
          versionCode: d.versionCode,
        },
      },
      update: {},
      create: {
        policyDocumentId: doc.id,
        versionCode: d.versionCode,
        contentReference: d.contentRef,
        contentHash: hash,
        reviewStatus: d.reviewStatus,
        publicationStatus: d.pubStatus,
        effectiveFrom: d.pubStatus === "PUBLISHED" ? now : null,
        createdByUserId: adminId,
        reviewedByUserId: reviewerId,
        approvedByUserId: d.reviewStatus === "APPROVED" ? reviewerId : null,
        publishedAt: d.pubStatus === "PUBLISHED" ? now : null,
      },
    });
  }

  // Sample B2B Phase 3 (simulasi)
  const partner = await prisma.b2bPartner.upsert({
    where: { partnerCode: "B2B-SIM-001" },
    update: {},
    create: {
      partnerCode: "B2B-SIM-001",
      partnerName: "Universitas Contoh Nusantara (Simulasi)",
      partnerType: "UNIVERSITAS",
      contactName: "Koordinator Literasi (Fiktif)",
      contactEmail: "literasi@univ-simulasi.id",
      partnerStatus: "PROSPECT",
      ownerUserId: adminId,
    },
  });

  const agreement = await prisma.b2bPartnerAgreement.upsert({
    where: { agreementCode: "AGR-SIM-2026-01" },
    update: {},
    create: {
      partnerId: partner.id,
      agreementCode: "AGR-SIM-2026-01",
      agreementType: "LITERACY_PROGRAM",
      documentReference: "internal://b2b/agreements/agr-sim-2026-01.pdf",
      agreementStatus: "IN_REVIEW",
      reviewedByUserId: reviewerId,
    },
  });

  const program = await prisma.b2bEducationProgram.upsert({
    where: { programCode: "PRG-SIM-2026-01" },
    update: {},
    create: {
      partnerId: partner.id,
      agreementId: agreement.id,
      programCode: "PRG-SIM-2026-01",
      programName: "Kelas Literasi Reksa Dana Mahasiswa (Simulasi)",
      programType: "LITERACY_PROGRAM",
      programStatus: "DRAFT",
      programOwnerUserId: adminId,
    },
  });

  const existingDisc = await prisma.b2bProgramSponsorDisclosure.findFirst({
    where: { programId: program.id },
  });
  if (!existingDisc) {
    await prisma.b2bProgramSponsorDisclosure.create({
      data: {
        programId: program.id,
        sponsorPartnerId: partner.id,
        sponsorNameSnapshot: partner.partnerName,
        disclosureText: "Program ini didukung oleh mitra edukasi. Sponsorship tidak memengaruhi peringkat atau perbandingan produk.",
        displayContext: "PROGRAM_BANNER",
        disclosureStatus: "DRAFT",
      },
    });
  }
}

async function main() {
  console.log("Menjalankan seed database OrcaPedia (PB-02 s.d. PB-30)...");
  const users = await seedUsers();
  const adminId = users["admin@orcapedia.id"].id;
  const reviewerId = users["reviewer@orcapedia.id"].id;
  const contentManagerId = users["content@orcapedia.id"].id;

  await seedRiskProfilingAndReadiness(adminId);
  const unitByCode = await seedEducationAndCurriculum(contentManagerId, reviewerId);
  await seedLearningPaths(adminId, unitByCode);
  await seedPackagesAndOffers(adminId, reviewerId, unitByCode);
  await seedPaymentMethods(adminId);
  await seedDefaultSubscriptions(users);
  await seedFfsExplorerData(adminId, reviewerId);
  await seedFfsAnalysisNavData();
  await seedMutualFundCatalogueData(reviewerId);
  await seedRiskBasedProductFilterDraft(adminId);
  await seedProductAperdAvailabilityData(adminId, reviewerId);
  await seedReferralConfigurations(adminId, reviewerId);
  await seedAdminComplianceData(users);

  console.log("Seed selesai dengan sukses.");
}

main()
  .catch((err) => {
    console.error("Seed gagal:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
