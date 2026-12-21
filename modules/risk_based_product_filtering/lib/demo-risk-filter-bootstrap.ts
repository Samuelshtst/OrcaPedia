import crypto from "crypto";
import type { CatalogueDataMode, CatalogueEnvironment, RiskCategory } from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { ensureDemoFfsDataSeeded } from "@/modules/ffs_explorer_interactive_breakdown/lib/demo-ffs-bootstrap";

const RULE_SET_CODE = "PRODUCT_FILTER_DEMO_V1";
const VERSION_NUMBER = 1;
const METHODOLOGY_CODE = "RISK_BASED_FILTER_V1";
const METHODOLOGY_VERSION = "1.0.0";
const SCHEMA_VERSION = "dt26-v1.0";
const SOURCE_SCHEME_CODE = "ORCA_RISK_SCHEME_V1";
const EFFECTIVE_FROM = new Date("2026-01-01T00:00:00.000Z");

const PROFILE_RULES: ReadonlyArray<{
  profileCategory: RiskCategory;
  ruleMatchKey: string;
  maxProductRiskLevelRank: number;
  sortPriorityCode: string;
  publicExplanationCode: string;
  priorityOrder: number;
}> = [
  {
    profileCategory: "CONSERVATIVE",
    ruleMatchKey: "CONSERVATIVE::__NONE__::__NONE__::__WILD__::__NONE__::__WILD__",
    maxProductRiskLevelRank: 1,
    sortPriorityCode: "RISK_ASC_NAME_ASC",
    publicExplanationCode: "CONSERVATIVE_EDUCATIONAL",
    priorityOrder: 1,
  },
  {
    profileCategory: "MODERATE",
    ruleMatchKey: "MODERATE::__NONE__::__NONE__::__WILD__::__NONE__::__WILD__",
    maxProductRiskLevelRank: 3,
    sortPriorityCode: "RISK_ASC_NAME_ASC",
    publicExplanationCode: "MODERATE_EDUCATIONAL",
    priorityOrder: 2,
  },
  {
    profileCategory: "AGGRESSIVE",
    ruleMatchKey: "AGGRESSIVE::__NONE__::__NONE__::__WILD__::__NONE__::__WILD__",
    maxProductRiskLevelRank: 4,
    sortPriorityCode: "RISK_ASC_NAME_ASC",
    publicExplanationCode: "AGGRESSIVE_EDUCATIONAL",
    priorityOrder: 3,
  },
];

const RISK_LABEL_MAPPINGS: ReadonlyArray<{
  sourceLabelCode: string;
  sourceLabelText: string;
  normalizedMatchKey: string;
  riskLevelRank: number;
  publicBandLabelCode: string;
}> = [
  {
    sourceLabelCode: "LOW",
    sourceLabelText: "Rendah",
    normalizedMatchKey: "rendah",
    riskLevelRank: 1,
    publicBandLabelCode: "LOW",
  },
  {
    sourceLabelCode: "MEDIUM",
    sourceLabelText: "Sedang",
    normalizedMatchKey: "sedang",
    riskLevelRank: 2,
    publicBandLabelCode: "MEDIUM",
  },
  {
    sourceLabelCode: "MEDIUM_HIGH",
    sourceLabelText: "Sedang-Tinggi",
    normalizedMatchKey: "sedang-tinggi",
    riskLevelRank: 3,
    publicBandLabelCode: "MEDIUM_HIGH",
  },
  {
    sourceLabelCode: "HIGH",
    sourceLabelText: "Tinggi",
    normalizedMatchKey: "tinggi",
    riskLevelRank: 4,
    publicBandLabelCode: "HIGH",
  },
];

function computeBootstrapConfigHash(): string {
  const canonical = JSON.stringify({
    ruleSetCode: RULE_SET_CODE,
    versionNumber: VERSION_NUMBER,
    methodologyCode: METHODOLOGY_CODE,
    methodologyVersion: METHODOLOGY_VERSION,
    schemaVersion: SCHEMA_VERSION,
    environment: "DEMO",
    dataMode: "DEMO",
    effectiveFrom: EFFECTIVE_FROM.toISOString(),
    effectiveUntil: null,
    profileRules: [...PROFILE_RULES]
      .sort((a, b) => a.priorityOrder - b.priorityOrder)
      .map((r) => ({
        ruleMatchKey: r.ruleMatchKey,
        maxProductRiskLevelRank: r.maxProductRiskLevelRank,
        preferredCategoryCodes: [],
        excludedCategoryCodes: [],
        sortPriorityCode: r.sortPriorityCode,
        warningPolicyCode: null,
        publicExplanationCode: r.publicExplanationCode,
        priorityOrder: r.priorityOrder,
        isEnabled: true,
      })),
    riskLabelMappings: [...RISK_LABEL_MAPPINGS]
      .sort((a, b) =>
        `${SOURCE_SCHEME_CODE}::${a.normalizedMatchKey}`.localeCompare(
          `${SOURCE_SCHEME_CODE}::${b.normalizedMatchKey}`
        )
      )
      .map((m) => ({
        sourceSchemeCode: SOURCE_SCHEME_CODE,
        normalizedMatchKey: m.normalizedMatchKey,
        riskLevelRank: m.riskLevelRank,
        reviewStatus: "APPROVED",
      })),
  });
  return crypto.createHash("sha256").update(canonical).digest("hex");
}

function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "P2002"
  );
}

let bootstrapDone = false;
let inflightBootstrap: Promise<void> | null = null;

export function resetDemoRiskFilterBootstrapCacheForTest(): void {
  bootstrapDone = false;
  inflightBootstrap = null;
}

/**
 * Auto-bootstrap idempoten ruleset filter risiko PUBLISHED (PB-26) untuk mode DEMO.
 * Juga memastikan data FFS & PRODUCT_RISK_LABEL (ORCA_RISK_SCHEME_V1) telah tersedia.
 *
 * Isolasi ketat: TIDAK menulis 1 baris pun saat environment !== "DEMO" atau dataMode !== "DEMO".
 */
export async function ensureDemoRiskFilterSeeded(options?: {
  environment?: CatalogueEnvironment;
  dataMode?: CatalogueDataMode;
  force?: boolean;
}): Promise<void> {
  const env = options?.environment ?? "DEMO";
  const mode = options?.dataMode ?? "DEMO";
  if (env !== "DEMO" || mode !== "DEMO") return;

  if (bootstrapDone && !options?.force) return;
  if (inflightBootstrap && !options?.force) {
    await inflightBootstrap;
    return;
  }

  const run = async () => {
    // 1. Pastikan snapshot FFS + PRODUCT_RISK_LABEL seluruh 12 produk sudah ada
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });

    // 2. Cegah CONFLICT: jika sudah ada ruleset PUBLISHED untuk DEMO, jangan membuat ruleset PUBLISHED kedua!
    const existingPublished = await prisma.productFilterRuleSet.findFirst({
      where: {
        environment: "DEMO",
        dataMode: "DEMO",
        status: "PUBLISHED",
      },
      include: {
        profileRules: { where: { isEnabled: true } },
        riskLabelMappings: { where: { reviewStatus: "APPROVED" } },
      },
    });

    if (
      existingPublished &&
      existingPublished.profileRules.length >= 3 &&
      existingPublished.riskLabelMappings.length >= 4 &&
      !options?.force
    ) {
      bootstrapDone = true;
      return;
    }

    const [adminUser, reviewerUser] = await Promise.all([
      prisma.user.findFirst({
        where: { contactValue: "admin@orcapedia.id" },
        select: { id: true },
      }),
      prisma.user.findFirst({
        where: { contactValue: "reviewer@orcapedia.id" },
        select: { id: true },
      }),
    ]);
    const creatorId = adminUser?.id ?? reviewerUser?.id ?? null;
    const approverId = reviewerUser?.id ?? adminUser?.id ?? null;
    const configHash = computeBootstrapConfigHash();

    let ruleSet =
      existingPublished ??
      (await prisma.productFilterRuleSet.findUnique({
        where: {
          ruleSetCode_versionNumber: {
            ruleSetCode: RULE_SET_CODE,
            versionNumber: VERSION_NUMBER,
          },
        },
        include: {
          profileRules: { where: { isEnabled: true } },
          riskLabelMappings: { where: { reviewStatus: "APPROVED" } },
        },
      }));

    if (!ruleSet) {
      try {
        ruleSet = await prisma.productFilterRuleSet.create({
          data: {
            ruleSetCode: RULE_SET_CODE,
            versionNumber: VERSION_NUMBER,
            displayName: "Aturan Penyaringan Risiko Edukatif (Demo)",
            methodologyCode: METHODOLOGY_CODE,
            methodologyVersion: METHODOLOGY_VERSION,
            schemaVersion: SCHEMA_VERSION,
            status: "PUBLISHED",
            environment: "DEMO",
            dataMode: "DEMO",
            effectiveFrom: EFFECTIVE_FROM,
            effectiveUntil: null,
            configHash,
            changeSummary:
              "Ruleset DEMO otomatis dengan pemetaan 4 tingkat label risiko ORCA_RISK_SCHEME_V1 dan aturan Konservatif/Moderat/Agresif.",
            createdByUserId: creatorId,
            approvedByUserId: approverId,
            approvedAt: EFFECTIVE_FROM,
            publishedAt: EFFECTIVE_FROM,
          },
          include: {
            profileRules: { where: { isEnabled: true } },
            riskLabelMappings: { where: { reviewStatus: "APPROVED" } },
          },
        });
      } catch (err) {
        if (!isUniqueConstraintError(err)) throw err;
        ruleSet = await prisma.productFilterRuleSet.findUnique({
          where: {
            ruleSetCode_versionNumber: {
              ruleSetCode: RULE_SET_CODE,
              versionNumber: VERSION_NUMBER,
            },
          },
          include: {
            profileRules: { where: { isEnabled: true } },
            riskLabelMappings: { where: { reviewStatus: "APPROVED" } },
          },
        });
        if (!ruleSet) throw err;
      }
    }

    for (const r of PROFILE_RULES) {
      await prisma.productFilterProfileRule.upsert({
        where: {
          ruleSetId_ruleMatchKey: {
            ruleSetId: ruleSet.id,
            ruleMatchKey: r.ruleMatchKey,
          },
        },
        update: {
          allowWildcard: true,
          maxProductRiskLevelRank: r.maxProductRiskLevelRank,
          sortPriorityCode: r.sortPriorityCode,
          publicExplanationCode: r.publicExplanationCode,
          priorityOrder: r.priorityOrder,
          isEnabled: true,
        },
        create: {
          ruleSetId: ruleSet.id,
          profileCategory: r.profileCategory,
          templateCode: null,
          goalQuestionCode: null,
          goalOptionCode: null,
          horizonQuestionCode: null,
          horizonOptionCode: null,
          allowWildcard: true,
          ruleMatchKey: r.ruleMatchKey,
          maxProductRiskLevelRank: r.maxProductRiskLevelRank,
          preferredCategoryCodes: [],
          excludedCategoryCodes: [],
          sortPriorityCode: r.sortPriorityCode,
          warningPolicyCode: null,
          publicExplanationCode: r.publicExplanationCode,
          priorityOrder: r.priorityOrder,
          isEnabled: true,
        },
      });
    }

    for (const m of RISK_LABEL_MAPPINGS) {
      await prisma.productRiskLabelMapping.upsert({
        where: {
          ruleSetId_sourceSchemeCode_normalizedMatchKey: {
            ruleSetId: ruleSet.id,
            sourceSchemeCode: SOURCE_SCHEME_CODE,
            normalizedMatchKey: m.normalizedMatchKey,
          },
        },
        update: {
          sourceLabelCode: m.sourceLabelCode,
          sourceLabelText: m.sourceLabelText,
          riskLevelRank: m.riskLevelRank,
          publicBandLabelCode: m.publicBandLabelCode,
          sourceReferenceType: "PB22_METRIC",
          reviewStatus: "APPROVED",
          approvedByUserId: approverId,
          approvedAt: EFFECTIVE_FROM,
        },
        create: {
          ruleSetId: ruleSet.id,
          sourceSchemeCode: SOURCE_SCHEME_CODE,
          sourceLabelCode: m.sourceLabelCode,
          sourceLabelText: m.sourceLabelText,
          normalizedMatchKey: m.normalizedMatchKey,
          riskLevelRank: m.riskLevelRank,
          publicBandLabelCode: m.publicBandLabelCode,
          sourceReferenceType: "PB22_METRIC",
          reviewStatus: "APPROVED",
          reviewNotes: "Pemetaan skema risiko DEMO otomatis.",
          approvedByUserId: approverId,
          approvedAt: EFFECTIVE_FROM,
        },
      });
    }

    if (ruleSet.status !== "PUBLISHED" || ruleSet.configHash !== configHash) {
      await prisma.productFilterRuleSet.update({
        where: { id: ruleSet.id },
        data: {
          status: "PUBLISHED",
          configHash,
          approvedByUserId: approverId,
          approvedAt: EFFECTIVE_FROM,
          publishedAt: EFFECTIVE_FROM,
        },
      });
    }

    bootstrapDone = true;
  };

  inflightBootstrap = run().finally(() => {
    inflightBootstrap = null;
  });

  await inflightBootstrap;
}
