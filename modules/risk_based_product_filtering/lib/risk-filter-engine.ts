import crypto from "crypto";
import type {
  CatalogueDataMode,
  CatalogueEnvironment,
  FfsEnvironment,
  MutualFundCategoryCode,
  Prisma,
  RiskCategory,
  UserRole,
} from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { recordAuditLog } from "@/shared/lib/audit";
import {
  getMutualFundProductCatalogueFilters,
  listMutualFundProducts,
  resolveCatalogueRuntimeContext,
} from "@/modules/mutual_fund_product_catalogue/lib/catalogue-engine";
import {
  ALLOWED_METHODOLOGY_CODES,
  CATEGORY_SHORT_LABELS,
  RISK_CATEGORY_LABELS,
  RISK_FILTER_FRESHNESS_DAYS,
  RISK_FILTER_SCHEMA_VERSION,
  type ActiveRuleSetSummaryDTO,
  type AdminProfileRuleDTO,
  type AdminRiskMappingDTO,
  type AdminRuleSetSummaryDTO,
  type FilterExplanationDTO,
  type FilteredProductItemDTO,
  type PersonalFilterContextDTO,
  type ProductRiskAttributeDTO,
  type RiskEvaluationDTO,
  type RiskFilterResponseDTO,
  type RiskFilterSortCode,
} from "../types/risk-filter";
import {
  approveRuleSetSchema,
  createDraftRuleSetSchema,
  evaluateFilterQuerySchema,
  explanationQuerySchema,
  retireRuleSetSchema,
  upsertProfileRuleSchema,
  upsertRiskLabelMappingSchema,
} from "../schemas/risk-filter";
import {
  buildDisclosures,
  buildFilterExplanation,
  formatReadinessLabel,
} from "./explanation-registry";
import { ensureDemoRiskFilterSeeded } from "./demo-risk-filter-bootstrap";

export class RiskFilterServiceError extends Error {
  code: string;
  status: number;
  details?: Record<string, unknown>;

  constructor(
    code: string,
    message: string,
    status = 400,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "RiskFilterServiceError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export interface RiskFilterRuntimeOverride {
  environment: CatalogueEnvironment;
  dataMode: CatalogueDataMode;
  now?: Date;
}

export interface ActorContext {
  id: string;
  role: UserRole;
}

const PRODUCT_RISK_METRIC_CODES = [
  "PRODUCT_RISK_LABEL",
  "RISK_LABEL",
  "PRODUCT_RISK_CLASSIFICATION",
];

function toFfsEnv(env: CatalogueEnvironment): FfsEnvironment {
  if (env === "LIVE") return "LIVE";
  if (env === "SANDBOX") return "SANDBOX";
  return "DEMO";
}

export function normalizeRiskLabelKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[–—]/g, "-");
}

function buildRuleMatchKey(parts: {
  profileCategory: RiskCategory;
  templateCode: string | null;
  goalQuestionCode: string | null;
  goalOptionCode: string | null;
  horizonQuestionCode: string | null;
  horizonOptionCode: string | null;
  allowWildcard: boolean;
}): string {
  return [
    parts.profileCategory,
    parts.templateCode ?? "__NONE__",
    parts.goalQuestionCode ?? "__NONE__",
    parts.goalOptionCode ?? (parts.allowWildcard ? "__WILD__" : "__NONE__"),
    parts.horizonQuestionCode ?? "__NONE__",
    parts.horizonOptionCode ?? (parts.allowWildcard ? "__WILD__" : "__NONE__"),
  ].join("::");
}

function parseCategoryArray(raw: Prisma.JsonValue | null): MutualFundCategoryCode[] {
  if (!Array.isArray(raw)) return [];
  const allowed = new Set<string>(["RDPU", "RDPT", "RD_CAMPURAN", "RD_SAHAM"]);
  return raw.filter(
    (x): x is MutualFundCategoryCode => typeof x === "string" && allowed.has(x)
  );
}

function computeRuleSetConfigHash(payload: {
  ruleSetCode: string;
  versionNumber: number;
  methodologyCode: string;
  methodologyVersion: string;
  schemaVersion: string;
  environment: string;
  dataMode: string;
  effectiveFrom: Date;
  effectiveUntil: Date | null;
  profileRules: Array<{
    ruleMatchKey: string;
    maxProductRiskLevelRank: number | null;
    preferredCategoryCodes: Prisma.JsonValue | null;
    excludedCategoryCodes: Prisma.JsonValue | null;
    sortPriorityCode: string;
    warningPolicyCode: string | null;
    publicExplanationCode: string;
    priorityOrder: number;
    isEnabled: boolean;
  }>;
  riskLabelMappings: Array<{
    sourceSchemeCode: string;
    normalizedMatchKey: string;
    riskLevelRank: number;
    reviewStatus: string;
  }>;
}): string {
  const canonical = JSON.stringify({
    ruleSetCode: payload.ruleSetCode,
    versionNumber: payload.versionNumber,
    methodologyCode: payload.methodologyCode,
    methodologyVersion: payload.methodologyVersion,
    schemaVersion: payload.schemaVersion,
    environment: payload.environment,
    dataMode: payload.dataMode,
    effectiveFrom: payload.effectiveFrom.toISOString(),
    effectiveUntil: payload.effectiveUntil
      ? payload.effectiveUntil.toISOString()
      : null,
    profileRules: [...payload.profileRules]
      .sort((a, b) => a.priorityOrder - b.priorityOrder)
      .map((r) => ({
        ruleMatchKey: r.ruleMatchKey,
        maxProductRiskLevelRank: r.maxProductRiskLevelRank,
        preferredCategoryCodes: parseCategoryArray(r.preferredCategoryCodes).sort(),
        excludedCategoryCodes: parseCategoryArray(r.excludedCategoryCodes).sort(),
        sortPriorityCode: r.sortPriorityCode,
        warningPolicyCode: r.warningPolicyCode,
        publicExplanationCode: r.publicExplanationCode,
        priorityOrder: r.priorityOrder,
        isEnabled: r.isEnabled,
      })),
    riskLabelMappings: [...payload.riskLabelMappings]
      .sort((a, b) =>
        `${a.sourceSchemeCode}::${a.normalizedMatchKey}`.localeCompare(
          `${b.sourceSchemeCode}::${b.normalizedMatchKey}`
        )
      )
      .map((m) => ({
        sourceSchemeCode: m.sourceSchemeCode,
        normalizedMatchKey: m.normalizedMatchKey,
        riskLevelRank: m.riskLevelRank,
        reviewStatus: m.reviewStatus,
      })),
  });
  return crypto.createHash("sha256").update(canonical).digest("hex");
}

function emptyPersonalContext(authenticated: boolean): PersonalFilterContextDTO {
  return {
    authenticated,
    hasValidProfile: false,
    riskAssessmentResultId: null,
    attemptId: null,
    templateCode: null,
    templateVersion: null,
    riskCategory: null,
    riskCategoryLabel: null,
    goalQuestionCode: null,
    goalOptionCode: null,
    goalOptionLabel: null,
    horizonQuestionCode: null,
    horizonOptionCode: null,
    horizonOptionLabel: null,
    financialReadinessStatus: null,
    financialReadinessLabel: null,
    isFinanciallyNotReady: false,
    submittedAt: null,
    profileCalculatedAt: null,
  };
}

/**
 * DT-26 §9.1: GetPersonalFilterContext
 * Read-only dari PB-05/PB-06/PB-07. Tidak pernah mengembalikan raw answers maupun totalScore.
 */
export async function getPersonalFilterContext(
  authenticatedUserId: string | null
): Promise<PersonalFilterContextDTO> {
  if (!authenticatedUserId) {
    return emptyPersonalContext(false);
  }

  const currentResult = await prisma.riskAssessmentResult.findFirst({
    where: {
      isCurrent: true,
      attempt: {
        userId: authenticatedUserId,
        status: "SUBMITTED",
      },
    },
    include: {
      attempt: {
        include: {
          template: true,
          answers: {
            include: {
              question: true,
              selectedOption: true,
            },
          },
          readinessResults: {
            orderBy: { evaluatedAt: "desc" },
            take: 1,
          },
        },
      },
    },
    orderBy: [{ calculatedAt: "desc" }],
  });

  if (
    !currentResult ||
    currentResult.attempt.userId !== authenticatedUserId ||
    currentResult.attempt.status !== "SUBMITTED"
  ) {
    return emptyPersonalContext(true);
  }

  const goalAnswer = currentResult.attempt.answers.find(
    (a) => a.question.category === "INVESTMENT_GOAL"
  );
  const horizonAnswer = currentResult.attempt.answers.find(
    (a) => a.question.category === "INVESTMENT_HORIZON"
  );
  const readiness = currentResult.attempt.readinessResults[0] ?? null;
  const readinessInfo = formatReadinessLabel(readiness?.readinessStatus ?? null);

  return {
    authenticated: true,
    hasValidProfile: true,
    riskAssessmentResultId: currentResult.id,
    attemptId: currentResult.attemptId,
    templateCode: currentResult.attempt.template.templateCode,
    templateVersion: currentResult.attempt.template.version,
    riskCategory: currentResult.riskCategory,
    riskCategoryLabel: RISK_CATEGORY_LABELS[currentResult.riskCategory],
    goalQuestionCode: goalAnswer?.question.questionCode ?? null,
    goalOptionCode: goalAnswer?.selectedOption.optionCode ?? null,
    goalOptionLabel: goalAnswer?.selectedOption.optionLabel ?? null,
    horizonQuestionCode: horizonAnswer?.question.questionCode ?? null,
    horizonOptionCode: horizonAnswer?.selectedOption.optionCode ?? null,
    horizonOptionLabel: horizonAnswer?.selectedOption.optionLabel ?? null,
    financialReadinessStatus: readiness?.readinessStatus ?? null,
    financialReadinessLabel: readinessInfo.label,
    isFinanciallyNotReady: readinessInfo.isNotReady,
    submittedAt: currentResult.attempt.submittedAt
      ? currentResult.attempt.submittedAt.toISOString()
      : null,
    profileCalculatedAt: currentResult.calculatedAt.toISOString(),
  };
}

/**
 * DT-26 §9.2: GetEffectiveProductFilterRuleset
 * Mengembalikan tepat 1 ruleset PUBLISHED & efektif, atau status unavailable/conflict eksplisit.
 */
export async function getEffectiveProductFilterRuleset(params: {
  environment: CatalogueEnvironment;
  dataMode: CatalogueDataMode;
  now?: Date;
  methodologyCode?: string;
}) {
  const now = params.now ?? new Date();
  // Isolasi ketat DEMO vs LIVE (DT-26 §5.1 #7)
  if (params.environment === "LIVE" && params.dataMode === "DEMO") {
    return { status: "UNAVAILABLE" as const, ruleset: null };
  }

  const activeList = await prisma.productFilterRuleSet.findMany({
    where: {
      status: "PUBLISHED",
      environment: params.environment,
      dataMode: params.dataMode,
      ...(params.methodologyCode ? { methodologyCode: params.methodologyCode } : {}),
      effectiveFrom: { lte: now },
      OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: now } }],
    },
    include: {
      profileRules: {
        where: { isEnabled: true },
        orderBy: { priorityOrder: "asc" },
      },
      riskLabelMappings: {
        where: { reviewStatus: "APPROVED" },
      },
    },
    orderBy: [{ publishedAt: "desc" }, { versionNumber: "desc" }],
  });

  if (activeList.length === 0) {
    return { status: "UNAVAILABLE" as const, ruleset: null };
  }
  if (activeList.length > 1) {
    return { status: "CONFLICT" as const, ruleset: null };
  }

  const rs = activeList[0];
  if (
    !(ALLOWED_METHODOLOGY_CODES as readonly string[]).includes(rs.methodologyCode)
  ) {
    return { status: "UNAVAILABLE" as const, ruleset: null };
  }

  return { status: "OK" as const, ruleset: rs };
}

/**
 * DT-26 §9.4: GetProductRiskAttributes (Batch-fetch, tanpa N+1)
 * Sumber utama: PB-22 (`ffs_snapshots` PUBLISHED).
 * Fallback: PB-25 (`product_detail_versions` PUBLISHED + `VERIFIED` source ref).
 * Jika kedua sumber berbeda, tandai `CONFLICT` dan jangan menebak.
 */
export async function getProductRiskAttributes(params: {
  productIds: string[];
  environment: CatalogueEnvironment;
  dataMode: CatalogueDataMode;
  now?: Date;
}): Promise<Map<string, ProductRiskAttributeDTO>> {
  const now = params.now ?? new Date();
  const result = new Map<string, ProductRiskAttributeDTO>();
  if (params.productIds.length === 0) return result;

  const ffsEnv = toFfsEnv(params.environment);

  const [snapshots, detailVersions] = await Promise.all([
    prisma.ffsSnapshot.findMany({
      where: {
        productId: { in: params.productIds },
        environment: ffsEnv,
        snapshotStatus: "PUBLISHED",
      },
      include: {
        sourceDocument: true,
        metricValues: {
          where: {
            metricCode: { in: PRODUCT_RISK_METRIC_CODES },
            componentStatus: { not: "MISSING" },
          },
        },
      },
      orderBy: [{ dataAsOf: "desc" }, { publishedAt: "desc" }],
    }),
    prisma.productDetailVersion.findMany({
      where: {
        productId: { in: params.productIds },
        dataMode: params.dataMode,
        publicationStatus: "PUBLISHED",
        AND: [
          { OR: [{ validFrom: null }, { validFrom: { lte: now } }] },
          { OR: [{ validUntil: null }, { validUntil: { gt: now } }] },
        ],
      },
      include: {
        sourceRefs: {
          where: {
            fieldCode: "PRODUCT_RISK_LABEL",
            verificationStatus: "VERIFIED",
          },
          orderBy: [{ isPrimary: "desc" }, { verifiedAt: "desc" }],
        },
      },
      orderBy: [{ publishedAt: "desc" }, { versionNumber: "desc" }],
    }),
  ]);

  const latestSnapByProduct = new Map<string, (typeof snapshots)[number]>();
  for (const s of snapshots) {
    if (!latestSnapByProduct.has(s.productId)) {
      latestSnapByProduct.set(s.productId, s);
    }
  }

  const latestDetailByProduct = new Map<string, (typeof detailVersions)[number]>();
  for (const d of detailVersions) {
    if (!latestDetailByProduct.has(d.productId)) {
      latestDetailByProduct.set(d.productId, d);
    }
  }

  for (const pid of params.productIds) {
    const snap = latestSnapByProduct.get(pid);
    const detail = latestDetailByProduct.get(pid);

    // Ekstrak fakta PB-22 (hanya jika valueText dan unitCode/scheme eksplisit)
    const pb22Metric = snap?.metricValues.find((m) => Boolean(m.valueText?.trim()));
    const pb22Label = pb22Metric?.valueText?.trim() || null;
    const pb22Scheme =
      pb22Metric?.unitCode?.trim() ||
      (pb22Metric?.sourceNote?.trim().startsWith("SCHEME:")
        ? pb22Metric.sourceNote.trim().slice(7).trim()
        : null);

    // Ekstrak fakta PB-25 (hanya jika ada sourceRef VERIFIED)
    const pb25Ref = detail?.sourceRefs[0] ?? null;
    const pb25Label =
      detail?.productRiskLabel?.trim() && pb25Ref
        ? detail.productRiskLabel.trim()
        : null;
    const pb25Scheme =
      detail?.riskLabelScheme?.trim() && pb25Ref
        ? detail.riskLabelScheme.trim()
        : null;

    // Conflict detection (DT-26 §13: conflicting labels suppressed)
    if (
      pb22Label &&
      pb25Label &&
      normalizeRiskLabelKey(pb22Label) !== normalizeRiskLabelKey(pb25Label)
    ) {
      result.set(pid, {
        productId: pid,
        productRiskLabel: null,
        riskLabelScheme: null,
        sourceOwnerDomain: null,
        sourceReference: null,
        verifiedStatus: "CONFLICT",
        dataAsOf: null,
        verifiedAt: null,
        validUntil: null,
        isStale: false,
        dataMode: params.dataMode,
      });
      continue;
    }

    if (pb22Label) {
      const asOf = snap!.dataAsOf;
      const diffDays = (now.getTime() - asOf.getTime()) / 86_400_000;
      const isStale = diffDays > RISK_FILTER_FRESHNESS_DAYS;
      result.set(pid, {
        productId: pid,
        productRiskLabel: pb22Label,
        riskLabelScheme: pb22Scheme,
        sourceOwnerDomain: "PB22_METRIC",
        sourceReference: snap!.snapshotCode,
        verifiedStatus: pb22Scheme ? "VERIFIED" : "UNVERIFIED",
        dataAsOf: asOf.toISOString(),
        verifiedAt: snap!.approvedAt ? snap!.approvedAt.toISOString() : null,
        validUntil: null,
        isStale,
        dataMode: params.dataMode,
      });
      continue;
    }

    if (pb25Label && pb25Ref) {
      const asOf = pb25Ref.dataAsOf ?? detail!.publishedAt ?? detail!.updatedAt;
      const diffDays = (now.getTime() - asOf.getTime()) / 86_400_000;
      const isExpired = Boolean(detail!.validUntil && detail!.validUntil <= now);
      const isStale = isExpired || diffDays > RISK_FILTER_FRESHNESS_DAYS;
      result.set(pid, {
        productId: pid,
        productRiskLabel: pb25Label,
        riskLabelScheme: pb25Scheme,
        sourceOwnerDomain: "PB25_DETAIL_SOURCE",
        sourceReference: pb25Ref.sourceLabel,
        verifiedStatus: pb25Scheme ? "VERIFIED" : "UNVERIFIED",
        dataAsOf: asOf.toISOString(),
        verifiedAt: pb25Ref.verifiedAt ? pb25Ref.verifiedAt.toISOString() : null,
        validUntil: detail!.validUntil ? detail!.validUntil.toISOString() : null,
        isStale,
        dataMode: params.dataMode,
      });
      continue;
    }

    result.set(pid, {
      productId: pid,
      productRiskLabel: null,
      riskLabelScheme: null,
      sourceOwnerDomain: null,
      sourceReference: null,
      verifiedStatus: "MISSING",
      dataAsOf: null,
      verifiedAt: null,
      validUntil: null,
      isStale: false,
      dataMode: params.dataMode,
    });
  }

  return result;
}

function matchProfileRule<
  T extends {
    profileCategory: RiskCategory;
    templateCode: string | null;
    goalQuestionCode: string | null;
    goalOptionCode: string | null;
    horizonQuestionCode: string | null;
    horizonOptionCode: string | null;
    allowWildcard: boolean;
    priorityOrder: number;
  },
>(rules: T[], ctx: PersonalFilterContextDTO): T | null {
  if (!ctx.riskCategory) return null;

  const candidates = rules
    .filter((r) => r.profileCategory === ctx.riskCategory)
    .filter((r) => {
      if (r.templateCode && ctx.templateCode && r.templateCode !== ctx.templateCode) {
        return false;
      }
      const goalMatches =
        r.goalOptionCode !== null
          ? r.goalOptionCode === ctx.goalOptionCode &&
            (!r.goalQuestionCode || r.goalQuestionCode === ctx.goalQuestionCode)
          : r.allowWildcard;

      const horizonMatches =
        r.horizonOptionCode !== null
          ? r.horizonOptionCode === ctx.horizonOptionCode &&
            (!r.horizonQuestionCode ||
              r.horizonQuestionCode === ctx.horizonQuestionCode)
          : r.allowWildcard;

      return goalMatches && horizonMatches;
    })
    .sort((a, b) => a.priorityOrder - b.priorityOrder);

  return candidates[0] ?? null;
}

function evaluateProductRiskComparison(params: {
  personalActive: boolean;
  riskAttr: ProductRiskAttributeDTO;
  matchedRule: {
    profileCategory: RiskCategory;
    maxProductRiskLevelRank: number | null;
  } | null;
  ruleSet: {
    ruleSetCode: string;
    versionNumber: number;
    riskLabelMappings: Array<{
      sourceSchemeCode: string;
      normalizedMatchKey: string;
      riskLevelRank: number;
      sourceLabelText: string;
      reviewStatus: string;
    }>;
  } | null;
}): RiskEvaluationDTO {
  if (!params.personalActive || !params.matchedRule || !params.ruleSet) {
    return {
      status: "NOT_EVALUATED",
      reasonCode: "PERSONAL_FILTER_INACTIVE",
      statusLabel: "Belum dievaluasi",
      statusDescription:
        "Filter personal belum aktif. Informasi katalog faktual tetap dapat dijelajahi.",
      warningDetail: null,
    };
  }

  const { riskAttr, matchedRule, ruleSet } = params;

  if (riskAttr.verifiedStatus === "CONFLICT") {
    return {
      status: "RISK_UNCLASSIFIED",
      reasonCode: "CONFLICTING_SOURCE_LABELS",
      statusLabel: "Belum terklasifikasi",
      statusDescription:
        "Ditemukan perbedaan label risiko antar sumber sehingga produk belum dapat dibandingkan.",
      warningDetail: null,
    };
  }

  if (!riskAttr.productRiskLabel || !riskAttr.riskLabelScheme) {
    return {
      status: "RISK_UNCLASSIFIED",
      reasonCode: "MISSING_SOURCE_RISK_LABEL_OR_SCHEME",
      statusLabel: "Belum terklasifikasi",
      statusDescription:
        "Label risiko produk belum dapat dibandingkan, jadi kami tidak menilainya.",
      warningDetail: null,
    };
  }

  if (riskAttr.verifiedStatus !== "VERIFIED") {
    return {
      status: "RISK_UNCLASSIFIED",
      reasonCode: "UNVERIFIED_SOURCE_RISK_LABEL",
      statusLabel: "Belum terklasifikasi",
      statusDescription:
        "Sumber label risiko belum terverifikasi sehingga tidak dibandingkan.",
      warningDetail: null,
    };
  }

  if (riskAttr.isStale) {
    return {
      status: "LABEL_STALE",
      reasonCode: "SOURCE_RISK_LABEL_STALE",
      statusLabel: "Label perlu diperbarui",
      statusDescription:
        "Label risiko perlu diperbarui — tidak dipakai untuk penilaian.",
      warningDetail: null,
    };
  }

  const threshold = matchedRule.maxProductRiskLevelRank;
  if (threshold === null) {
    return {
      status: "NOT_EVALUATED",
      reasonCode: "NO_RISK_THRESHOLD_CONFIGURED",
      statusLabel: "Belum dievaluasi",
      statusDescription:
        "Ruleset aktif tidak menetapkan batas pembanding risiko untuk aturan ini.",
      warningDetail: null,
    };
  }

  const normKey = normalizeRiskLabelKey(riskAttr.productRiskLabel);
  const mapping = ruleSet.riskLabelMappings.find(
    (m) =>
      m.reviewStatus === "APPROVED" &&
      m.sourceSchemeCode === riskAttr.riskLabelScheme &&
      m.normalizedMatchKey === normKey
  );

  if (!mapping) {
    return {
      status: "RISK_UNCLASSIFIED",
      reasonCode: "UNMAPPED_SOURCE_LABEL",
      statusLabel: "Belum terklasifikasi",
      statusDescription:
        "Label risiko produk belum memiliki mapping resmi pada ruleset aktif, jadi kami tidak menilainya.",
      warningDetail: null,
    };
  }

  const maxRankScale = Math.max(
    ...ruleSet.riskLabelMappings.map((m) => m.riskLevelRank),
    mapping.riskLevelRank,
    threshold
  );
  const profileLabel = RISK_CATEGORY_LABELS[matchedRule.profileCategory];
  const schemeDisplay =
    riskAttr.riskLabelScheme === "ORCA_RISK_SCHEME_V1"
      ? "Penilaian Risiko OrcaPedia"
      : riskAttr.riskLabelScheme;
  const ruleSetDisplay =
    ruleSet.ruleSetCode === "PRODUCT_FILTER_DEMO_V1"
      ? "Aturan Filter Profil Risiko"
      : ruleSet.ruleSetCode;

  if (mapping.riskLevelRank > threshold) {
    return {
      status: "EDUCATIONAL_WARNING",
      reasonCode: "RISK_ABOVE_PROFILE_THRESHOLD",
      statusLabel: "Peringatan edukatif",
      statusDescription: `Label risiko produk dari sumber lebih tinggi dari batas pembanding untuk profil ${profileLabel}.`,
      warningDetail: {
        warningCode: "RISK_ABOVE_PROFILE_THRESHOLD",
        title: "Mengapa peringatan ini?",
        message: `Label sumber "${riskAttr.productRiskLabel}" (skema ${schemeDisplay}) dipetakan ke tingkat ${mapping.riskLevelRank} dari ${maxRankScale} dan dibandingkan dengan batas pembanding profil ${profileLabel} (maks. tingkat ${threshold}) pada ${ruleSetDisplay} v${ruleSet.versionNumber}.`,
        sourceLabelText: riskAttr.productRiskLabel,
        sourceSchemeCode: riskAttr.riskLabelScheme,
        mappedRank: mapping.riskLevelRank,
        maxRankScale,
        profileThresholdRank: threshold,
        profileCategoryLabel: profileLabel,
        ruleSetCode: ruleSet.ruleSetCode,
        ruleSetVersion: ruleSet.versionNumber,
        explanationNote:
          "Ini perbandingan edukatif, bukan hasil suitability resmi. Peringatan tidak melarang apa pun — Anda tetap bebas membuka detail produk.",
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

/**
 * DT-26 §9.3 & §9.5: EvaluateRiskBasedProductFilter
 * Runtime-only per request; tidak menyimpan hasil filter/rekomendasi personal ke DB.
 */
export async function evaluateRiskBasedProductFilter(params: {
  rawQuery: Record<string, unknown>;
  authenticatedUserId: string | null;
  overrideContext?: RiskFilterRuntimeOverride;
}): Promise<RiskFilterResponseDTO> {
  const parsed = evaluateFilterQuerySchema.safeParse(params.rawQuery);
  if (!parsed.success) {
    throw new RiskFilterServiceError(
      "INVALID_FILTER_QUERY",
      parsed.error.issues[0]?.message ?? "Parameter penyaringan tidak valid.",
      400
    );
  }

  const runtime = params.overrideContext ?? resolveCatalogueRuntimeContext();
  const now = params.overrideContext?.now ?? new Date();
  const correlationId = crypto.randomUUID();
  const q = parsed.data;

  if (runtime.environment === "DEMO" && runtime.dataMode === "DEMO") {
    await ensureDemoRiskFilterSeeded({
      environment: runtime.environment,
      dataMode: runtime.dataMode,
    });
  }

  // 1. Ambil kandidat katalog terbit dari PB-24 (selalu tersedia untuk visitor & user)
  const [catalogue, filterOpts, personalContext] = await Promise.all([
    listMutualFundProducts(
      {
        category: q.category,
        investmentManagerId: q.investmentManagerId,
        keyword: q.keyword,
        sort: q.sort,
        limit: q.limit,
      },
      { environment: runtime.environment, dataMode: runtime.dataMode }
    ),
    getMutualFundProductCatalogueFilters(q.category, {
      environment: runtime.environment,
      dataMode: runtime.dataMode,
    }),
    getPersonalFilterContext(params.authenticatedUserId),
  ]);

  // 2. Tentukan status filter personal & ruleset efektif
  let personalFilterStatus: RiskFilterResponseDTO["personalFilterStatus"] =
    "DISABLED_BY_USER";
  let fallbackMessage: string | null = null;
  let activeRuleSetDTO: ActiveRuleSetSummaryDTO | null = null;
  const rsResolved = {
    effective: null as NonNullable<
      Awaited<ReturnType<typeof getEffectiveProductFilterRuleset>>["ruleset"]
    > | null,
    matched: null as
      | NonNullable<
          Awaited<ReturnType<typeof getEffectiveProductFilterRuleset>>["ruleset"]
        >["profileRules"][number]
      | null,
  };

  if (!q.personal) {
    personalFilterStatus = "DISABLED_BY_USER";
  } else if (!personalContext.authenticated) {
    personalFilterStatus = "UNAUTHENTICATED";
  } else if (!personalContext.hasValidProfile) {
    personalFilterStatus = "NO_VALID_PROFILE";
  } else {
    const rsOutcome = await getEffectiveProductFilterRuleset({
      environment: runtime.environment,
      dataMode: runtime.dataMode,
      now,
    });
    if (rsOutcome.status === "CONFLICT") {
      personalFilterStatus = "RULESET_CONFLICT";
      fallbackMessage =
        "Konfigurasi aturan penyaringan sedang mengalami konflik versi. Kami menampilkan katalog umum sementara waktu.";
    } else if (rsOutcome.status === "UNAVAILABLE" || !rsOutcome.ruleset) {
      personalFilterStatus = "RULESET_UNAVAILABLE";
      fallbackMessage =
        "Aturan penyaringan belum siap. Kami menampilkan katalog umum agar Anda tetap bisa belajar.";
    } else {
      const effectiveRuleSet = rsOutcome.ruleset;
      const matchedRule = matchProfileRule(
        effectiveRuleSet.profileRules,
        personalContext
      );
      rsResolved.effective = effectiveRuleSet;
      rsResolved.matched = matchedRule;
      if (!matchedRule) {
        personalFilterStatus = "NO_MATCHING_RULE";
        fallbackMessage =
          "Aturan untuk kombinasi profil, tujuan, dan horizon Anda belum tersedia pada ruleset aktif. Katalog umum tetap ditampilkan.";
      } else {
        personalFilterStatus = "APPLIED";
        const preferred = parseCategoryArray(matchedRule.preferredCategoryCodes);
        const excluded = parseCategoryArray(matchedRule.excludedCategoryCodes);
        const criteriaSummary: string[] = [];
        if (preferred.length > 0) {
          criteriaSummary.push(
            `Kategori yang ditampilkan: ${preferred.map((c) => CATEGORY_SHORT_LABELS[c]).join(", ")}.`
          );
        }
        if (excluded.length > 0) {
          criteriaSummary.push(
            `Kategori di luar kriteria saat ini: ${excluded.map((c) => CATEGORY_SHORT_LABELS[c]).join(", ")}.`
          );
        }
        if (matchedRule.maxProductRiskLevelRank !== null) {
          const effectiveRuleSetDisplay =
            effectiveRuleSet.ruleSetCode === "PRODUCT_FILTER_DEMO_V1"
              ? "Aturan Filter Profil Risiko"
              : effectiveRuleSet.ruleSetCode;
          criteriaSummary.push(
            `Peringatan edukatif muncul jika label risiko sumber melewati tingkat ${matchedRule.maxProductRiskLevelRank} pada ${effectiveRuleSetDisplay} v${effectiveRuleSet.versionNumber}.`
          );
        }
        criteriaSummary.push(
          "Urutan sesuai kriteria faktual pilihan Anda; tidak dipengaruhi komisi atau sponsor."
        );

        activeRuleSetDTO = {
          id: effectiveRuleSet.id,
          ruleSetCode: effectiveRuleSet.ruleSetCode,
          versionNumber: effectiveRuleSet.versionNumber,
          displayName: effectiveRuleSet.displayName,
          methodologyCode: effectiveRuleSet.methodologyCode,
          methodologyVersion: effectiveRuleSet.methodologyVersion,
          schemaVersion: effectiveRuleSet.schemaVersion,
          effectiveFrom: effectiveRuleSet.effectiveFrom.toISOString(),
          effectiveUntil: effectiveRuleSet.effectiveUntil
            ? effectiveRuleSet.effectiveUntil.toISOString()
            : null,
          dataMode: effectiveRuleSet.dataMode,
          environment: effectiveRuleSet.environment,
          matchedRule: {
            id: matchedRule.id,
            profileCategory: matchedRule.profileCategory,
            goalOptionCode: matchedRule.goalOptionCode,
            horizonOptionCode: matchedRule.horizonOptionCode,
            maxProductRiskLevelRank: matchedRule.maxProductRiskLevelRank,
            preferredCategoryCodes: preferred,
            excludedCategoryCodes: excluded,
            sortPriorityCode: matchedRule.sortPriorityCode,
            warningPolicyCode: matchedRule.warningPolicyCode,
            publicExplanationCode: matchedRule.publicExplanationCode,
          },
          publicCriteriaSummary: criteriaSummary,
        };
      }
    }
  }

  // 3. Batch-fetch atribut risiko PB-22 / PB-25 untuk seluruh kandidat PB-24
  const productIds = catalogue.items.map((p) => p.id);
  const riskAttrMap = await getProductRiskAttributes({
    productIds,
    environment: runtime.environment,
    dataMode: runtime.dataMode,
    now,
  });

  const personalActive =
    personalFilterStatus === "APPLIED" &&
    rsResolved.matched !== null &&
    rsResolved.effective !== null;
  const preferredSet = new Set<MutualFundCategoryCode>(
    activeRuleSetDTO?.matchedRule?.preferredCategoryCodes ?? []
  );
  const excludedSet = new Set<MutualFundCategoryCode>(
    activeRuleSetDTO?.matchedRule?.excludedCategoryCodes ?? []
  );

  const includedItems: FilteredProductItemDTO[] = [];
  const excludedItems: FilteredProductItemDTO[] = [];

  for (const p of catalogue.items) {
    const riskAttr =
      riskAttrMap.get(p.id) ?? {
        productId: p.id,
        productRiskLabel: null,
        riskLabelScheme: null,
        sourceOwnerDomain: null,
        sourceReference: null,
        verifiedStatus: "MISSING" as const,
        dataAsOf: null,
        verifiedAt: null,
        validUntil: null,
        isStale: false,
        dataMode: runtime.dataMode,
      };

    let included = true;
    let inclusionReasonCode = "GENERAL_CATALOGUE";

    if (personalActive) {
      if (excludedSet.has(p.categoryCode)) {
        included = false;
        inclusionReasonCode = "CATEGORY_EXCLUDED_BY_RULE";
      } else if (preferredSet.size > 0 && !preferredSet.has(p.categoryCode)) {
        included = false;
        inclusionReasonCode = "OUTSIDE_PREFERRED_CATEGORIES";
      } else {
        inclusionReasonCode = "MATCHES_ACTIVE_RULE";
      }
    }

    const riskEvaluation = evaluateProductRiskComparison({
      personalActive,
      riskAttr,
      matchedRule: rsResolved.matched,
      ruleSet: rsResolved.effective,
    });

    const item: FilteredProductItemDTO = {
      id: p.id,
      externalProductCode: p.externalProductCode,
      productName: p.productName,
      categoryCode: p.categoryCode,
      categoryLabel: p.categoryLabel,
      categoryShortLabel: CATEGORY_SHORT_LABELS[p.categoryCode],
      investmentManager: {
        id: p.investmentManager.id,
        displayName: p.investmentManager.displayName,
      },
      dataMode: p.dataMode,
      environment: p.environment,
      updatedAt: p.updatedAt,
      sourceSummary: p.sourceSummary
        ? {
            sourceName: p.sourceSummary.sourceName,
            dataAsOf: p.sourceSummary.dataAsOf,
            verifiedAt: p.sourceSummary.verifiedAt,
          }
        : null,
      riskAttribute: riskAttr,
      inclusionStatus: included ? "INCLUDED" : "EXCLUDED",
      inclusionReasonCode,
      riskEvaluation,
    };

    if (included) {
      includedItems.push(item);
    } else {
      excludedItems.push(item);
    }
  }

  return {
    correlationId,
    generatedAt: now.toISOString(),
    isPrototypeSimulation: false,
    environment: runtime.environment,
    dataMode: runtime.dataMode,
    personalFilterRequested: q.personal,
    personalFilterStatus,
    fallbackMessage,
    personalContext,
    activeRuleSet: activeRuleSetDTO,
    appliedSort: q.sort as RiskFilterSortCode,
    sortNote: catalogue.sortMethodologyNote,
    availableManagers: filterOpts.managers,
    includedItems,
    excludedItems,
    totalPublishedCount: filterOpts.totalEligibleCount,
    disclosures: buildDisclosures(runtime.dataMode),
  };
}

/**
 * DT-26 §9.6: GetFilterExplanation
 */
export async function getFilterExplanation(
  rawQuery: Record<string, unknown>
): Promise<FilterExplanationDTO> {
  const parsed = explanationQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    throw new RiskFilterServiceError(
      "INVALID_EXPLANATION_QUERY",
      "Parameter penjelasan tidak valid.",
      400
    );
  }
  const versionLabel =
    parsed.data.ruleSetCode && parsed.data.versionNumber
      ? `${parsed.data.ruleSetCode} v${parsed.data.versionNumber}`
      : null;

  return buildFilterExplanation({
    explanationCode: parsed.data.code,
    ruleSetVersion: versionLabel,
  });
}

// ============================================================================
// ADMIN & GOVERNANCE LIFECYCLE (RBAC PB-30, Immutability, Audit Log Wajib)
// ============================================================================

function requireRoles(actor: ActorContext | null, allowed: UserRole[]) {
  if (!actor) {
    throw new RiskFilterServiceError(
      "UNAUTHENTICATED",
      "Anda harus masuk terlebih dahulu.",
      401
    );
  }
  if (!allowed.includes(actor.role)) {
    throw new RiskFilterServiceError(
      "FORBIDDEN",
      "Anda tidak memiliki hak akses untuk mengelola ruleset penyaringan.",
      403
    );
  }
}

async function recomputeAndSaveConfigHash(
  tx: Prisma.TransactionClient,
  ruleSetId: string
): Promise<string> {
  const full = await tx.productFilterRuleSet.findUniqueOrThrow({
    where: { id: ruleSetId },
    include: { profileRules: true, riskLabelMappings: true },
  });
  const hash = computeRuleSetConfigHash(full);
  await tx.productFilterRuleSet.update({
    where: { id: ruleSetId },
    data: { configHash: hash },
  });
  return hash;
}

export async function listAdminRuleSets(
  actor: ActorContext | null
): Promise<AdminRuleSetSummaryDTO[]> {
  requireRoles(actor, ["ADMIN", "CONTENT_MANAGER", "REVIEWER"]);
  const rows = await prisma.productFilterRuleSet.findMany({
    include: {
      profileRules: { select: { id: true } },
      riskLabelMappings: { select: { id: true, reviewStatus: true } },
    },
    orderBy: [{ ruleSetCode: "asc" }, { versionNumber: "desc" }],
  });
  return rows.map((r) => ({
    id: r.id,
    ruleSetCode: r.ruleSetCode,
    versionNumber: r.versionNumber,
    displayName: r.displayName,
    methodologyCode: r.methodologyCode,
    methodologyVersion: r.methodologyVersion,
    schemaVersion: r.schemaVersion,
    status: r.status,
    environment: r.environment,
    dataMode: r.dataMode,
    effectiveFrom: r.effectiveFrom.toISOString(),
    effectiveUntil: r.effectiveUntil ? r.effectiveUntil.toISOString() : null,
    configHash: r.configHash,
    changeSummary: r.changeSummary,
    approvedByUserId: r.approvedByUserId,
    approvedAt: r.approvedAt ? r.approvedAt.toISOString() : null,
    publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
    profileRuleCount: r.profileRules.length,
    mappingCount: r.riskLabelMappings.length,
    approvedMappingCount: r.riskLabelMappings.filter(
      (m) => m.reviewStatus === "APPROVED"
    ).length,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));
}

export async function createDraftRuleSet(
  rawBody: unknown,
  actor: ActorContext | null
): Promise<AdminRuleSetSummaryDTO> {
  requireRoles(actor, ["ADMIN", "CONTENT_MANAGER"]);
  const parsed = createDraftRuleSetSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new RiskFilterServiceError(
      "INVALID_RULESET_PAYLOAD",
      parsed.error.issues[0]?.message ?? "Payload ruleset tidak valid.",
      400
    );
  }
  const d = parsed.data;

  const last = await prisma.productFilterRuleSet.findFirst({
    where: { ruleSetCode: d.ruleSetCode },
    orderBy: { versionNumber: "desc" },
  });
  const versionNumber = (last?.versionNumber ?? 0) + 1;

  const configHash = computeRuleSetConfigHash({
    ruleSetCode: d.ruleSetCode,
    versionNumber,
    methodologyCode: d.methodologyCode,
    methodologyVersion: d.methodologyVersion,
    schemaVersion: RISK_FILTER_SCHEMA_VERSION,
    environment: d.environment,
    dataMode: d.dataMode,
    effectiveFrom: d.effectiveFrom,
    effectiveUntil: d.effectiveUntil ?? null,
    profileRules: [],
    riskLabelMappings: [],
  });

  const created = await prisma.productFilterRuleSet.create({
    data: {
      ruleSetCode: d.ruleSetCode,
      versionNumber,
      displayName: d.displayName,
      methodologyCode: d.methodologyCode,
      methodologyVersion: d.methodologyVersion,
      schemaVersion: RISK_FILTER_SCHEMA_VERSION,
      status: "DRAFT",
      environment: d.environment,
      dataMode: d.dataMode,
      effectiveFrom: d.effectiveFrom,
      effectiveUntil: d.effectiveUntil ?? null,
      configHash,
      changeSummary: d.changeSummary ?? null,
      createdByUserId: actor!.id,
    },
  });

  await recordAuditLog({
    eventType: "PRODUCT_FILTER_RULESET_DRAFT_CREATED",
    moduleCode: "PB-26",
    actorUserId: actor!.id,
    actorType: actor!.role === "ADMIN" ? "ADMIN" : "USER",
    targetEntity: "product_filter_rule_sets",
    targetId: created.id,
    metadata: {
      ruleSetCode: created.ruleSetCode,
      versionNumber: created.versionNumber,
      environment: created.environment,
      dataMode: created.dataMode,
    },
  });

  return {
    id: created.id,
    ruleSetCode: created.ruleSetCode,
    versionNumber: created.versionNumber,
    displayName: created.displayName,
    methodologyCode: created.methodologyCode,
    methodologyVersion: created.methodologyVersion,
    schemaVersion: created.schemaVersion,
    status: created.status,
    environment: created.environment,
    dataMode: created.dataMode,
    effectiveFrom: created.effectiveFrom.toISOString(),
    effectiveUntil: created.effectiveUntil
      ? created.effectiveUntil.toISOString()
      : null,
    configHash: created.configHash,
    changeSummary: created.changeSummary,
    approvedByUserId: created.approvedByUserId,
    approvedAt: created.approvedAt ? created.approvedAt.toISOString() : null,
    publishedAt: created.publishedAt ? created.publishedAt.toISOString() : null,
    profileRuleCount: 0,
    mappingCount: 0,
    approvedMappingCount: 0,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function upsertProfileRule(
  ruleSetId: string,
  rawBody: unknown,
  actor: ActorContext | null
): Promise<AdminProfileRuleDTO> {
  requireRoles(actor, ["ADMIN", "CONTENT_MANAGER"]);
  const parsed = upsertProfileRuleSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new RiskFilterServiceError(
      "INVALID_PROFILE_RULE_PAYLOAD",
      parsed.error.issues[0]?.message ?? "Payload profile rule tidak valid.",
      400
    );
  }
  const d = parsed.data;

  const rs = await prisma.productFilterRuleSet.findUnique({
    where: { id: ruleSetId },
  });
  if (!rs) {
    throw new RiskFilterServiceError("RULESET_NOT_FOUND", "Ruleset tidak ditemukan.", 404);
  }
  if (rs.status !== "DRAFT") {
    throw new RiskFilterServiceError(
      "RULESET_IMMUTABLE",
      "Hanya ruleset berstatus DRAFT yang dapat diubah. Buat versi baru untuk perubahan.",
      409
    );
  }

  // Validasi kode pertanyaan/opsi terhadap PB-05 jika dirujuk (DT-26 §5.2 #4)
  if (d.templateCode && (d.goalQuestionCode || d.horizonQuestionCode)) {
    const template = await prisma.riskAssessmentTemplate.findFirst({
      where: { templateCode: d.templateCode },
      include: { questions: { include: { options: true } } },
      orderBy: { version: "desc" },
    });
    if (!template) {
      throw new RiskFilterServiceError(
        "INVALID_PB05_TEMPLATE",
        `Template PB-05 '${d.templateCode}' tidak ditemukan.`,
        400
      );
    }
    const checkPair = (qCode?: string | null, oCode?: string | null) => {
      if (!qCode) return;
      const q = template.questions.find((x) => x.questionCode === qCode);
      if (!q) {
        throw new RiskFilterServiceError(
          "INVALID_PB05_QUESTION",
          `Pertanyaan '${qCode}' tidak ditemukan pada template '${d.templateCode}'.`,
          400
        );
      }
      if (oCode && !q.options.some((o) => o.optionCode === oCode)) {
        throw new RiskFilterServiceError(
          "INVALID_PB05_OPTION",
          `Opsi '${oCode}' tidak ditemukan pada pertanyaan '${qCode}'.`,
          400
        );
      }
    };
    checkPair(d.goalQuestionCode, d.goalOptionCode);
    checkPair(d.horizonQuestionCode, d.horizonOptionCode);
  }

  const ruleMatchKey = buildRuleMatchKey({
    profileCategory: d.profileCategory,
    templateCode: d.templateCode ?? null,
    goalQuestionCode: d.goalQuestionCode ?? null,
    goalOptionCode: d.goalOptionCode ?? null,
    horizonQuestionCode: d.horizonQuestionCode ?? null,
    horizonOptionCode: d.horizonOptionCode ?? null,
    allowWildcard: d.allowWildcard,
  });

  const saved = await prisma.$transaction(async (tx) => {
    const row = await tx.productFilterProfileRule.upsert({
      where: {
        ruleSetId_ruleMatchKey: { ruleSetId, ruleMatchKey },
      },
      update: {
        maxProductRiskLevelRank: d.maxProductRiskLevelRank ?? null,
        preferredCategoryCodes: d.preferredCategoryCodes,
        excludedCategoryCodes: d.excludedCategoryCodes,
        sortPriorityCode: d.sortPriorityCode,
        warningPolicyCode: d.warningPolicyCode ?? null,
        publicExplanationCode: d.publicExplanationCode,
        priorityOrder: d.priorityOrder,
        isEnabled: d.isEnabled,
        allowWildcard: d.allowWildcard,
      },
      create: {
        ruleSetId,
        profileCategory: d.profileCategory,
        templateCode: d.templateCode ?? null,
        goalQuestionCode: d.goalQuestionCode ?? null,
        goalOptionCode: d.goalOptionCode ?? null,
        horizonQuestionCode: d.horizonQuestionCode ?? null,
        horizonOptionCode: d.horizonOptionCode ?? null,
        allowWildcard: d.allowWildcard,
        ruleMatchKey,
        maxProductRiskLevelRank: d.maxProductRiskLevelRank ?? null,
        preferredCategoryCodes: d.preferredCategoryCodes,
        excludedCategoryCodes: d.excludedCategoryCodes,
        sortPriorityCode: d.sortPriorityCode,
        warningPolicyCode: d.warningPolicyCode ?? null,
        publicExplanationCode: d.publicExplanationCode,
        priorityOrder: d.priorityOrder,
        isEnabled: d.isEnabled,
      },
    });
    await recomputeAndSaveConfigHash(tx, ruleSetId);
    return row;
  });

  await recordAuditLog({
    eventType: "PRODUCT_FILTER_PROFILE_RULE_UPSERTED",
    moduleCode: "PB-26",
    actorUserId: actor!.id,
    actorType: actor!.role === "ADMIN" ? "ADMIN" : "USER",
    targetEntity: "product_filter_profile_rules",
    targetId: saved.id,
    metadata: { ruleSetId, profileCategory: saved.profileCategory },
  });

  return {
    id: saved.id,
    ruleSetId: saved.ruleSetId,
    profileCategory: saved.profileCategory,
    templateCode: saved.templateCode,
    goalQuestionCode: saved.goalQuestionCode,
    goalOptionCode: saved.goalOptionCode,
    horizonQuestionCode: saved.horizonQuestionCode,
    horizonOptionCode: saved.horizonOptionCode,
    allowWildcard: saved.allowWildcard,
    maxProductRiskLevelRank: saved.maxProductRiskLevelRank,
    preferredCategoryCodes: parseCategoryArray(saved.preferredCategoryCodes),
    excludedCategoryCodes: parseCategoryArray(saved.excludedCategoryCodes),
    sortPriorityCode: saved.sortPriorityCode,
    warningPolicyCode: saved.warningPolicyCode,
    publicExplanationCode: saved.publicExplanationCode,
    priorityOrder: saved.priorityOrder,
    isEnabled: saved.isEnabled,
  };
}

export async function upsertRiskLabelMapping(
  ruleSetId: string,
  rawBody: unknown,
  actor: ActorContext | null
): Promise<AdminRiskMappingDTO> {
  requireRoles(actor, ["ADMIN", "CONTENT_MANAGER"]);
  const parsed = upsertRiskLabelMappingSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new RiskFilterServiceError(
      "INVALID_MAPPING_PAYLOAD",
      parsed.error.issues[0]?.message ?? "Payload mapping label risiko tidak valid.",
      400
    );
  }
  const d = parsed.data;

  const rs = await prisma.productFilterRuleSet.findUnique({
    where: { id: ruleSetId },
  });
  if (!rs) {
    throw new RiskFilterServiceError("RULESET_NOT_FOUND", "Ruleset tidak ditemukan.", 404);
  }
  if (rs.status !== "DRAFT") {
    throw new RiskFilterServiceError(
      "RULESET_IMMUTABLE",
      "Mapping hanya dapat diubah pada ruleset berstatus DRAFT.",
      409
    );
  }

  const normalizedMatchKey = normalizeRiskLabelKey(d.sourceLabelText);

  const saved = await prisma.$transaction(async (tx) => {
    const row = await tx.productRiskLabelMapping.upsert({
      where: {
        ruleSetId_sourceSchemeCode_normalizedMatchKey: {
          ruleSetId,
          sourceSchemeCode: d.sourceSchemeCode,
          normalizedMatchKey,
        },
      },
      update: {
        sourceLabelCode: d.sourceLabelCode,
        sourceLabelText: d.sourceLabelText,
        riskLevelRank: d.riskLevelRank,
        publicBandLabelCode: d.publicBandLabelCode ?? null,
        sourceReferenceType: d.sourceReferenceType,
        reviewNotes: d.reviewNotes ?? null,
        reviewStatus: "PENDING_REVIEW",
        approvedByUserId: null,
        approvedAt: null,
      },
      create: {
        ruleSetId,
        sourceSchemeCode: d.sourceSchemeCode,
        sourceLabelCode: d.sourceLabelCode,
        sourceLabelText: d.sourceLabelText,
        normalizedMatchKey,
        riskLevelRank: d.riskLevelRank,
        publicBandLabelCode: d.publicBandLabelCode ?? null,
        sourceReferenceType: d.sourceReferenceType,
        reviewStatus: "PENDING_REVIEW",
        reviewNotes: d.reviewNotes ?? null,
      },
    });
    await recomputeAndSaveConfigHash(tx, ruleSetId);
    return row;
  });

  await recordAuditLog({
    eventType: "PRODUCT_RISK_MAPPING_UPSERTED",
    moduleCode: "PB-26",
    actorUserId: actor!.id,
    actorType: actor!.role === "ADMIN" ? "ADMIN" : "USER",
    targetEntity: "product_risk_label_mappings",
    targetId: saved.id,
    metadata: {
      ruleSetId,
      sourceSchemeCode: saved.sourceSchemeCode,
      riskLevelRank: saved.riskLevelRank,
    },
  });

  return {
    id: saved.id,
    ruleSetId: saved.ruleSetId,
    sourceSchemeCode: saved.sourceSchemeCode,
    sourceLabelCode: saved.sourceLabelCode,
    sourceLabelText: saved.sourceLabelText,
    normalizedMatchKey: saved.normalizedMatchKey,
    riskLevelRank: saved.riskLevelRank,
    publicBandLabelCode: saved.publicBandLabelCode,
    sourceReferenceType: saved.sourceReferenceType,
    reviewStatus: saved.reviewStatus,
    reviewNotes: saved.reviewNotes,
    approvedByUserId: saved.approvedByUserId,
    approvedAt: saved.approvedAt ? saved.approvedAt.toISOString() : null,
  };
}

export async function submitRuleSetForReview(
  ruleSetId: string,
  actor: ActorContext | null
) {
  requireRoles(actor, ["ADMIN", "CONTENT_MANAGER"]);
  const rs = await prisma.productFilterRuleSet.findUnique({
    where: { id: ruleSetId },
    include: { profileRules: true, riskLabelMappings: true },
  });
  if (!rs) {
    throw new RiskFilterServiceError("RULESET_NOT_FOUND", "Ruleset tidak ditemukan.", 404);
  }
  if (rs.status !== "DRAFT") {
    throw new RiskFilterServiceError(
      "INVALID_STATUS_TRANSITION",
      "Hanya ruleset DRAFT yang dapat diajukan untuk review.",
      409
    );
  }
  if (rs.profileRules.length === 0) {
    throw new RiskFilterServiceError(
      "INCOMPLETE_PROFILE_RULES",
      "Tambahkan minimal satu profile rule sebelum mengajukan review.",
      400
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const hash = await recomputeAndSaveConfigHash(tx, ruleSetId);
    return tx.productFilterRuleSet.update({
      where: { id: ruleSetId },
      data: { status: "PENDING_REVIEW", configHash: hash },
    });
  });

  await recordAuditLog({
    eventType: "PRODUCT_FILTER_RULESET_SUBMITTED",
    moduleCode: "PB-26",
    actorUserId: actor!.id,
    actorType: actor!.role === "ADMIN" ? "ADMIN" : "USER",
    targetEntity: "product_filter_rule_sets",
    targetId: updated.id,
    metadata: { status: updated.status },
  });

  return updated;
}

export async function approveRuleSet(
  ruleSetId: string,
  rawBody: unknown,
  actor: ActorContext | null
) {
  requireRoles(actor, ["ADMIN", "REVIEWER"]);
  const parsed = approveRuleSetSchema.safeParse(rawBody ?? {});
  if (!parsed.success) {
    throw new RiskFilterServiceError(
      "INVALID_APPROVAL_PAYLOAD",
      "Payload persetujuan tidak valid.",
      400
    );
  }
  const rs = await prisma.productFilterRuleSet.findUnique({
    where: { id: ruleSetId },
    include: { profileRules: true, riskLabelMappings: true },
  });
  if (!rs) {
    throw new RiskFilterServiceError("RULESET_NOT_FOUND", "Ruleset tidak ditemukan.", 404);
  }
  if (rs.status !== "PENDING_REVIEW") {
    throw new RiskFilterServiceError(
      "INVALID_STATUS_TRANSITION",
      "Hanya ruleset PENDING_REVIEW yang dapat disetujui.",
      409
    );
  }
  // Separation of duties (DT-26 §12)
  if (rs.createdByUserId && rs.createdByUserId === actor!.id) {
    throw new RiskFilterServiceError(
      "SELF_APPROVAL_FORBIDDEN",
      "Pembuat draft tidak dapat menyetujui ruleset sendiri (separation of duties).",
      403
    );
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    if (parsed.data.approvePendingMappings) {
      await tx.productRiskLabelMapping.updateMany({
        where: { ruleSetId, reviewStatus: "PENDING_REVIEW" },
        data: {
          reviewStatus: "APPROVED",
          approvedByUserId: actor!.id,
          approvedAt: now,
        },
      });
    }
    const hash = await recomputeAndSaveConfigHash(tx, ruleSetId);
    return tx.productFilterRuleSet.update({
      where: { id: ruleSetId },
      data: {
        status: "APPROVED",
        approvedByUserId: actor!.id,
        approvedAt: now,
        configHash: hash,
      },
    });
  });

  await recordAuditLog({
    eventType: "PRODUCT_FILTER_RULESET_APPROVED",
    moduleCode: "PB-26",
    actorUserId: actor!.id,
    actorType: actor!.role === "REVIEWER" ? "REVIEWER" : "ADMIN",
    targetEntity: "product_filter_rule_sets",
    targetId: updated.id,
    metadata: {
      approvePendingMappings: parsed.data.approvePendingMappings,
      configHash: updated.configHash,
    },
  });

  return updated;
}

export async function publishRuleSet(
  ruleSetId: string,
  actor: ActorContext | null
) {
  requireRoles(actor, ["ADMIN", "REVIEWER"]);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const rs = await tx.productFilterRuleSet.findUnique({
      where: { id: ruleSetId },
      include: { profileRules: true, riskLabelMappings: true },
    });
    if (!rs) {
      throw new RiskFilterServiceError("RULESET_NOT_FOUND", "Ruleset tidak ditemukan.", 404);
    }
    if (rs.status !== "APPROVED" || !rs.approvedByUserId || !rs.approvedAt) {
      throw new RiskFilterServiceError(
        "RULESET_NOT_APPROVED",
        "Ruleset wajib disetujui (APPROVED) sebelum dipublikasikan.",
        409
      );
    }
    if (
      !(ALLOWED_METHODOLOGY_CODES as readonly string[]).includes(rs.methodologyCode)
    ) {
      throw new RiskFilterServiceError(
        "UNKNOWN_METHODOLOGY",
        "Methodology code tidak dikenali backend.",
        400
      );
    }
    if (rs.profileRules.filter((r) => r.isEnabled).length === 0) {
      throw new RiskFilterServiceError(
        "INCOMPLETE_PROFILE_RULES",
        "Ruleset tidak memiliki profile rule aktif.",
        400
      );
    }
    const usesRiskThreshold = rs.profileRules.some(
      (r) => r.isEnabled && r.maxProductRiskLevelRank !== null
    );
    const hasUnapprovedMapping = rs.riskLabelMappings.some(
      (m) => m.reviewStatus !== "APPROVED"
    );
    if (usesRiskThreshold && rs.riskLabelMappings.length === 0) {
      throw new RiskFilterServiceError(
        "MISSING_RISK_MAPPINGS",
        "Profile rule dengan batas risiko memerlukan minimal satu mapping label risiko yang disetujui.",
        400
      );
    }
    if (hasUnapprovedMapping) {
      throw new RiskFilterServiceError(
        "UNAPPROVED_RISK_MAPPINGS",
        "Seluruh mapping label risiko dalam ruleset harus berstatus APPROVED sebelum dipublikasikan.",
        400
      );
    }

    // Cegah overlapping effective window untuk kode + env + mode yang sama (DT-26 §5.1 #3)
    const overlapping = await tx.productFilterRuleSet.findFirst({
      where: {
        id: { not: rs.id },
        ruleSetCode: rs.ruleSetCode,
        environment: rs.environment,
        dataMode: rs.dataMode,
        status: "PUBLISHED",
        AND: [
          {
            OR: [
              { effectiveUntil: null },
              { effectiveUntil: { gt: rs.effectiveFrom } },
            ],
          },
          ...(rs.effectiveUntil
            ? [{ effectiveFrom: { lt: rs.effectiveUntil } }]
            : []),
        ],
      },
    });
    if (overlapping) {
      throw new RiskFilterServiceError(
        "OVERLAPPING_EFFECTIVE_WINDOW",
        `Terdapat ruleset PUBLISHED lain (${overlapping.ruleSetCode} v${overlapping.versionNumber}) yang tumpang tindih periode berlakunya.`,
        409
      );
    }

    const hash = await recomputeAndSaveConfigHash(tx, ruleSetId);
    const published = await tx.productFilterRuleSet.update({
      where: { id: ruleSetId },
      data: {
        status: "PUBLISHED",
        publishedAt: now,
        configHash: hash,
      },
    });

    // DT-26 §5.1 #8: Wajib tulis audit di dalam transaksi agar kegagalan audit menggagalkan publikasi
    await tx.auditLog.create({
      data: {
        eventType: "PRODUCT_FILTER_RULESET_PUBLISHED",
        moduleCode: "PB-26",
        actorUserId: actor!.id,
        actorType: actor!.role === "REVIEWER" ? "REVIEWER" : "ADMIN",
        targetEntity: "product_filter_rule_sets",
        targetId: published.id,
        result: "SUCCESS",
        correlationId: crypto.randomUUID(),
        metadata: {
          ruleSetCode: published.ruleSetCode,
          versionNumber: published.versionNumber,
          environment: published.environment,
          dataMode: published.dataMode,
          configHash: published.configHash,
        },
      },
    });

    return published;
  });
}

export async function retireRuleSet(
  ruleSetId: string,
  rawBody: unknown,
  actor: ActorContext | null
) {
  requireRoles(actor, ["ADMIN", "REVIEWER"]);
  const parsed = retireRuleSetSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new RiskFilterServiceError(
      "INVALID_RETIRE_PAYLOAD",
      parsed.error.issues[0]?.message ?? "Alasan penonaktifan wajib diisi.",
      400
    );
  }
  const rs = await prisma.productFilterRuleSet.findUnique({
    where: { id: ruleSetId },
  });
  if (!rs) {
    throw new RiskFilterServiceError("RULESET_NOT_FOUND", "Ruleset tidak ditemukan.", 404);
  }
  if (rs.status !== "PUBLISHED") {
    throw new RiskFilterServiceError(
      "INVALID_STATUS_TRANSITION",
      "Hanya ruleset PUBLISHED yang dapat dipensiunkan (RETIRED).",
      409
    );
  }

  const retired = await prisma.productFilterRuleSet.update({
    where: { id: ruleSetId },
    data: {
      status: "RETIRED",
      effectiveUntil: new Date(),
    },
  });

  await recordAuditLog({
    eventType: "PRODUCT_FILTER_RULESET_RETIRED",
    moduleCode: "PB-26",
    actorUserId: actor!.id,
    actorType: actor!.role === "REVIEWER" ? "REVIEWER" : "ADMIN",
    targetEntity: "product_filter_rule_sets",
    targetId: retired.id,
    metadata: { reason: parsed.data.reason },
  });

  return retired;
}
