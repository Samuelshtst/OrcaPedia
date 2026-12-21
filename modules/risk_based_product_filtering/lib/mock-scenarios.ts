import type { MutualFundCategoryCode, RiskCategory } from "@prisma/client";
import {
  CATEGORY_SHORT_LABELS,
  RISK_CATEGORY_LABELS,
  type FilteredProductItemDTO,
  type RiskEvaluationDTO,
  type RiskFilterResponseDTO,
  type RiskFilterSortCode,
} from "../types/risk-filter";
import { buildDisclosures } from "./explanation-registry";

/**
 * Skenario kontrol prototipe DEMO / SIMULASI (terisolasi dari database, sesuai
 * DT-26 §11 #6–8 agar tidak ada mapping/threshold fiktif tersimpan sebagai data real).
 */
export type PrototypeAccessMode = "visitor" | "no_profile" | RiskCategory;
export type PrototypeHorizonKey = "LT_1Y" | "Y1_3" | "Y3_5" | "GT_5Y";
export type PrototypeReadinessMode = "READY" | "NOT_READY";

export interface PrototypeControlsState {
  access: PrototypeAccessMode;
  horizon: PrototypeHorizonKey;
  readiness: PrototypeReadinessMode;
  rulesetUnavailable: boolean;
  personalEnabled: boolean;
  category: MutualFundCategoryCode | "";
  managerId: string;
  keyword: string;
  sort: RiskFilterSortCode;
}

const SIM_MANAGERS = [
  { id: "sim-mi-0", displayName: "PT Nusantara Kelola Dana (Simulasi)" },
  { id: "sim-mi-1", displayName: "PT Samudra Aset Manajemen (Simulasi)" },
  { id: "sim-mi-2", displayName: "PT Arunika Investama (Simulasi)" },
  { id: "sim-mi-3", displayName: "PT Bahari Mitra Kelola (Simulasi)" },
];

const SIM_PRODUCTS: Array<{
  id: string;
  code: string;
  name: string;
  category: MutualFundCategoryCode;
  managerIdx: number;
  riskLabel: string | null;
  scheme: string | null;
  asOf: string | null;
  isStale: boolean;
}> = [
  { id: "sim-p1", code: "PRD-0001-SIM", name: "Sim Pasar Uang Likuid", category: "RDPU", managerIdx: 0, riskLabel: "Rendah", scheme: "FFS-Sim v1", asOf: "2026-11-30T00:00:00.000Z", isStale: false },
  { id: "sim-p2", code: "PRD-0002-SIM", name: "Sim Pasar Uang Prima", category: "RDPU", managerIdx: 1, riskLabel: "Rendah", scheme: "FFS-Sim v1", asOf: "2026-11-28T00:00:00.000Z", isStale: false },
  { id: "sim-p3", code: "PRD-0004-SIM", name: "Sim Pendapatan Tetap Stabil", category: "RDPT", managerIdx: 1, riskLabel: "Rendah–Menengah", scheme: "FFS-Sim v1", asOf: "2026-11-30T00:00:00.000Z", isStale: false },
  { id: "sim-p4", code: "PRD-0005-SIM", name: "Sim Pendapatan Tetap Nusantara", category: "RDPT", managerIdx: 0, riskLabel: "Menengah", scheme: "FFS-Sim v1", asOf: "2026-08-10T00:00:00.000Z", isStale: true },
  { id: "sim-p5", code: "PRD-0006-SIM", name: "Sim Obligasi Negara Plus", category: "RDPT", managerIdx: 2, riskLabel: null, scheme: null, asOf: null, isStale: false },
  { id: "sim-p6", code: "PRD-0007-SIM", name: "Sim Campuran Seimbang", category: "RD_CAMPURAN", managerIdx: 2, riskLabel: "Menengah", scheme: "FFS-Sim v1", asOf: "2026-11-30T00:00:00.000Z", isStale: false },
  { id: "sim-p7", code: "PRD-0008-SIM", name: "Sim Campuran Dinamis", category: "RD_CAMPURAN", managerIdx: 3, riskLabel: "Menengah–Tinggi", scheme: "FFS-Sim v1", asOf: "2026-11-30T00:00:00.000Z", isStale: false },
  { id: "sim-p8", code: "PRD-0010-SIM", name: "Sim Saham Indonesia Pilihan", category: "RD_SAHAM", managerIdx: 2, riskLabel: "Tinggi", scheme: "FFS-Sim v1", asOf: "2026-11-30T00:00:00.000Z", isStale: false },
  { id: "sim-p9", code: "PRD-0011-SIM", name: "Sim Saham Indeks Kompas", category: "RD_SAHAM", managerIdx: 1, riskLabel: "Tinggi", scheme: "FFS-Sim v1", asOf: "2026-11-30T00:00:00.000Z", isStale: false },
  { id: "sim-p10", code: "PRD-0012-SIM", name: "Sim Saham Sektor Konsumsi", category: "RD_SAHAM", managerIdx: 3, riskLabel: "Sangat Agresif", scheme: "Skema Lain", asOf: "2026-11-30T00:00:00.000Z", isStale: false },
];

const SIM_RANK_BY_LABEL: Record<string, number> = {
  Rendah: 1,
  "Rendah–Menengah": 2,
  Menengah: 3,
  "Menengah–Tinggi": 4,
  Tinggi: 5,
};

const SIM_THRESHOLD: Record<RiskCategory, number> = {
  CONSERVATIVE: 2,
  MODERATE: 3,
  AGGRESSIVE: 5,
};

const HORIZON_CATEGORIES: Record<PrototypeHorizonKey, MutualFundCategoryCode[]> = {
  LT_1Y: ["RDPU"],
  Y1_3: ["RDPU", "RDPT"],
  Y3_5: ["RDPU", "RDPT", "RD_CAMPURAN"],
  GT_5Y: ["RDPU", "RDPT", "RD_CAMPURAN", "RD_SAHAM"],
};

const HORIZON_LABELS: Record<PrototypeHorizonKey, string> = {
  LT_1Y: "Kurang dari 1 tahun",
  Y1_3: "1 hingga 3 tahun",
  Y3_5: "3 hingga 5 tahun",
  GT_5Y: "Lebih dari 5 tahun",
};

const CATEGORY_FULL_LABELS: Record<MutualFundCategoryCode, string> = {
  RDPU: "Reksa Dana Pasar Uang",
  RDPT: "Reksa Dana Pendapatan Tetap",
  RD_CAMPURAN: "Reksa Dana Campuran",
  RD_SAHAM: "Reksa Dana Saham",
};

function evaluateSimProduct(
  p: (typeof SIM_PRODUCTS)[number],
  profile: RiskCategory,
  personalActive: boolean
): RiskEvaluationDTO {
  if (!personalActive) {
    return {
      status: "NOT_EVALUATED",
      reasonCode: "PERSONAL_FILTER_OFF",
      statusLabel: "Belum dievaluasi",
      statusDescription: "Aktifkan filter sesuai profil untuk melihat perbandingan edukatif.",
      warningDetail: null,
    };
  }
  if (!p.riskLabel || !p.scheme) {
    return {
      status: "RISK_UNCLASSIFIED",
      reasonCode: "MISSING_SOURCE_RISK_LABEL",
      statusLabel: "Belum terklasifikasi",
      statusDescription:
        "Label risiko produk belum dapat dibandingkan, jadi kami tidak menilainya.",
      warningDetail: null,
    };
  }
  if (p.isStale) {
    return {
      status: "LABEL_STALE",
      reasonCode: "SOURCE_RISK_LABEL_STALE",
      statusLabel: "Label perlu diperbarui",
      statusDescription:
        "Label risiko perlu diperbarui — tidak dipakai untuk penilaian.",
      warningDetail: null,
    };
  }
  const rank = p.scheme === "FFS-Sim v1" ? SIM_RANK_BY_LABEL[p.riskLabel] : undefined;
  if (!rank) {
    return {
      status: "RISK_UNCLASSIFIED",
      reasonCode: "UNMAPPED_SOURCE_SCHEME_LABEL",
      statusLabel: "Belum terklasifikasi",
      statusDescription:
        "Label risiko produk dari skema ini belum memiliki mapping resmi, jadi kami tidak menilainya.",
      warningDetail: null,
    };
  }
  const threshold = SIM_THRESHOLD[profile];
  if (rank > threshold) {
    return {
      status: "EDUCATIONAL_WARNING",
      reasonCode: "RISK_ABOVE_PROFILE_THRESHOLD",
      statusLabel: "Peringatan edukatif",
      statusDescription: `Label risiko produk dari sumber lebih tinggi dari batas pembanding untuk profil ${RISK_CATEGORY_LABELS[profile]}.`,
      warningDetail: {
        warningCode: "RISK_ABOVE_PROFILE_THRESHOLD",
        title: "Mengapa peringatan ini?",
        message: `Label sumber "${p.riskLabel}" (skema ${p.scheme}) dipetakan ke tingkat ${rank} dari 5 dan dibandingkan dengan batas pembanding profil ${RISK_CATEGORY_LABELS[profile]} (maks. tingkat ${threshold}) pada ruleset simulasi v1.2.`,
        sourceLabelText: p.riskLabel,
        sourceSchemeCode: p.scheme,
        mappedRank: rank,
        maxRankScale: 5,
        profileThresholdRank: threshold,
        profileCategoryLabel: RISK_CATEGORY_LABELS[profile],
        ruleSetCode: "SIM_FILTER_BASELINE",
        ruleSetVersion: 2,
        explanationNote:
          "Ini perbandingan edukatif (DEMO / SIMULASI), bukan hasil suitability resmi, dan Anda tetap bebas melihat detail produk.",
      },
    };
  }
  return {
    status: "NO_WARNING",
    reasonCode: "RISK_WITHIN_PROFILE_THRESHOLD",
    statusLabel: "Tanpa peringatan",
    statusDescription:
      "Tidak ada peringatan dari aturan edukatif. Ini bukan jaminan produk sesuai untuk Anda.",
    warningDetail: null,
  };
}

export function buildPrototypeRiskFilterResponse(
  state: PrototypeControlsState
): RiskFilterResponseDTO {
  const isVisitor = state.access === "visitor";
  const activeProfile: RiskCategory | null =
    state.access === "CONSERVATIVE" ||
    state.access === "MODERATE" ||
    state.access === "AGGRESSIVE"
      ? state.access
      : null;
  const hasProfile = activeProfile !== null;

  let personalFilterStatus: RiskFilterResponseDTO["personalFilterStatus"] =
    "DISABLED_BY_USER";
  let fallbackMessage: string | null = null;

  if (isVisitor) {
    personalFilterStatus = "UNAUTHENTICATED";
  } else if (!hasProfile) {
    personalFilterStatus = "NO_VALID_PROFILE";
  } else if (state.rulesetUnavailable) {
    personalFilterStatus = "RULESET_UNAVAILABLE";
    fallbackMessage =
      "Aturan penyaringan belum siap. Kami menampilkan katalog umum agar Anda tetap bisa belajar.";
  } else if (!state.personalEnabled) {
    personalFilterStatus = "DISABLED_BY_USER";
  } else {
    personalFilterStatus = "APPLIED";
  }

  const personalActive = personalFilterStatus === "APPLIED" && activeProfile !== null;
  const allowedCats = new Set<MutualFundCategoryCode>(
    personalActive ? HORIZON_CATEGORIES[state.horizon] : ["RDPU", "RDPT", "RD_CAMPURAN", "RD_SAHAM"]
  );

  const keywordNorm = state.keyword.trim().toLowerCase();
  const factualFiltered = SIM_PRODUCTS.filter((p) => {
    if (state.category && p.category !== state.category) return false;
    const mi = SIM_MANAGERS[p.managerIdx];
    if (state.managerId && mi.id !== state.managerId) return false;
    if (keywordNorm) {
      const hay = `${p.name} ${mi.displayName}`.toLowerCase();
      if (!hay.includes(keywordNorm)) return false;
    }
    return true;
  });

  factualFiltered.sort((a, b) => {
    if (state.sort === "name_desc") {
      return b.name.localeCompare(a.name, "id") || a.id.localeCompare(b.id);
    }
    if (state.sort === "updated_desc") {
      const ta = a.asOf ? new Date(a.asOf).getTime() : 0;
      const tb = b.asOf ? new Date(b.asOf).getTime() : 0;
      return tb - ta || a.id.localeCompare(b.id);
    }
    return a.name.localeCompare(b.name, "id") || a.id.localeCompare(b.id);
  });

  const toItem = (
    p: (typeof SIM_PRODUCTS)[number],
    included: boolean
  ): FilteredProductItemDTO => {
    const mi = SIM_MANAGERS[p.managerIdx];
    const evalResult = evaluateSimProduct(
      p,
      activeProfile ?? "MODERATE",
      personalActive
    );
    return {
      id: p.id,
      externalProductCode: p.code,
      productName: p.name,
      categoryCode: p.category,
      categoryLabel: CATEGORY_FULL_LABELS[p.category],
      categoryShortLabel: CATEGORY_SHORT_LABELS[p.category],
      investmentManager: mi,
      dataMode: "DEMO",
      environment: "DEMO",
      updatedAt: p.asOf ?? "2026-11-30T00:00:00.000Z",
      sourceSummary: {
        sourceName: "FFS MI (Simulasi)",
        dataAsOf: p.asOf,
        verifiedAt: p.asOf,
      },
      riskAttribute: {
        productId: p.id,
        productRiskLabel: p.riskLabel,
        riskLabelScheme: p.scheme,
        sourceOwnerDomain: p.riskLabel ? "PB22_METRIC" : null,
        sourceReference: p.riskLabel ? `SIM-${p.code}` : null,
        verifiedStatus: p.riskLabel ? "VERIFIED" : "MISSING",
        dataAsOf: p.asOf,
        verifiedAt: p.asOf,
        validUntil: p.isStale ? "2026-10-01T00:00:00.000Z" : "2027-12-31T00:00:00.000Z",
        isStale: p.isStale,
        dataMode: "DEMO",
      },
      inclusionStatus: included ? "INCLUDED" : "EXCLUDED",
      inclusionReasonCode: included
        ? personalActive
          ? "MATCHES_HORIZON_CATEGORY"
          : "GENERAL_CATALOGUE"
        : "OUTSIDE_HORIZON_CATEGORY",
      riskEvaluation: evalResult,
    };
  };

  const includedItems: FilteredProductItemDTO[] = [];
  const excludedItems: FilteredProductItemDTO[] = [];
  for (const p of factualFiltered) {
    if (!personalActive || allowedCats.has(p.category)) {
      includedItems.push(toItem(p, true));
    } else {
      excludedItems.push(toItem(p, false));
    }
  }

  return {
    correlationId: "sim-pb26-prototype",
    generatedAt: "2026-12-19T17:40:00.000Z",
    isPrototypeSimulation: true,
    environment: "DEMO",
    dataMode: "DEMO",
    personalFilterRequested: state.personalEnabled,
    personalFilterStatus,
    fallbackMessage,
    personalContext: {
      authenticated: !isVisitor,
      hasValidProfile: hasProfile,
      riskAssessmentResultId: hasProfile ? "sim-result-001" : null,
      attemptId: hasProfile ? "sim-attempt-001" : null,
      templateCode: hasProfile ? "RISK_PROFILE" : null,
      templateVersion: hasProfile ? 1 : null,
      riskCategory: activeProfile,
      riskCategoryLabel: activeProfile ? RISK_CATEGORY_LABELS[activeProfile] : null,
      goalQuestionCode: hasProfile ? "Q1_GOAL" : null,
      goalOptionCode: hasProfile ? "GROW_BALANCED" : null,
      goalOptionLabel: hasProfile ? "Dana pendidikan / pertumbuhan terukur" : null,
      horizonQuestionCode: hasProfile ? "Q2_HORIZON" : null,
      horizonOptionCode: hasProfile ? state.horizon : null,
      horizonOptionLabel: hasProfile ? HORIZON_LABELS[state.horizon] : null,
      financialReadinessStatus: hasProfile
        ? state.readiness === "NOT_READY"
          ? "BELUM_SIAP_BERINVESTASI"
          : "SIAP_BELAJAR_LANJUT"
        : null,
      financialReadinessLabel: hasProfile
        ? state.readiness === "NOT_READY"
          ? "Belum Siap Berinvestasi"
          : "Siap Mengevaluasi Produk"
        : null,
      isFinanciallyNotReady: hasProfile && state.readiness === "NOT_READY",
      submittedAt: hasProfile ? "2026-12-01T08:00:00.000Z" : null,
      profileCalculatedAt: hasProfile ? "2026-12-01T08:01:00.000Z" : null,
    },
    activeRuleSet:
      personalActive && activeProfile
        ? {
            id: "sim-ruleset-v12",
            ruleSetCode: "SIM_FILTER_BASELINE",
            versionNumber: 2,
            displayName: "Ruleset Simulasi PB-26 (Prototipe)",
            methodologyCode: "RISK_BASED_FILTER_V1",
            methodologyVersion: "1.0.0",
            schemaVersion: "dt26-v1.0",
            effectiveFrom: "2026-12-01T00:00:00.000Z",
            effectiveUntil: null,
            dataMode: "DEMO",
            environment: "DEMO",
            matchedRule: {
              id: "sim-rule-01",
              profileCategory: activeProfile,
              goalOptionCode: "GROW_BALANCED",
              horizonOptionCode: state.horizon,
              maxProductRiskLevelRank: SIM_THRESHOLD[activeProfile],
              preferredCategoryCodes: HORIZON_CATEGORIES[state.horizon],
              excludedCategoryCodes: [],
              sortPriorityCode: "NAME_ASC",
              warningPolicyCode: "EDUCATIONAL_THRESHOLD_WARNING",
              publicExplanationCode: "BASELINE_FILTER_INFO",
            },
            publicCriteriaSummary: [
              `Kategori produk relevan dengan horizon ${HORIZON_LABELS[state.horizon]}.`,
              `Peringatan edukatif muncul jika label risiko sumber melewati batas pembanding profil ${RISK_CATEGORY_LABELS[activeProfile]} (maks. tingkat ${SIM_THRESHOLD[activeProfile]} dari 5).`,
              "Urutan sesuai pilihan faktual Anda; tidak dipengaruhi komisi atau sponsor.",
            ],
          }
        : null,
    appliedSort: state.sort,
    sortNote:
      state.sort === "updated_desc"
        ? "Diurutkan berdasarkan tanggal pembaruan sumber data terbaru. Tidak dipengaruhi komisi atau sponsor."
        : "Diurutkan alfabetis berdasarkan nama produk (tie-breaker ID). Tidak dipengaruhi komisi atau sponsor.",
    availableManagers: SIM_MANAGERS.map((m, idx) => ({
      ...m,
      productCount: SIM_PRODUCTS.filter((p) => p.managerIdx === idx).length,
    })),
    includedItems,
    excludedItems,
    totalPublishedCount: SIM_PRODUCTS.length,
    disclosures: buildDisclosures("DEMO"),
  };
}
