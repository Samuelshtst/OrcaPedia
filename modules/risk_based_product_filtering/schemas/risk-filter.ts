import { z } from "zod";
import {
  ALLOWED_METHODOLOGY_CODES,
  ALLOWED_METHODOLOGY_VERSIONS,
  ALLOWED_SORT_CODES,
  ALLOWED_SORT_PRIORITY_CODES,
} from "../types/risk-filter";

const categoryEnum = z.enum(["RDPU", "RDPT", "RD_CAMPURAN", "RD_SAHAM"]);
const riskCategoryEnum = z.enum(["CONSERVATIVE", "MODERATE", "AGGRESSIVE"]);
const environmentEnum = z.enum(["DEMO", "SANDBOX", "LIVE"]);
const dataModeEnum = z.enum(["DEMO", "LIVE"]);
const sourceRefTypeEnum = z.enum([
  "PB22_METRIC",
  "PB25_DETAIL_SOURCE",
  "OFFICIAL_DOCUMENT",
]);

export const evaluateFilterQuerySchema = z.object({
  personal: z
    .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
    .optional()
    .transform((v) => {
      if (v === undefined) return true;
      if (typeof v === "boolean") return v;
      return v === "true" || v === "1";
    }),
  category: categoryEnum.optional(),
  investmentManagerId: z.string().uuid().optional(),
  keyword: z.string().max(80).optional().default(""),
  sort: z.enum(ALLOWED_SORT_CODES).optional().default("name_asc"),
  limit: z.coerce.number().int().min(1).max(24).optional().default(24),
});

export const explanationQuerySchema = z.object({
  code: z.string().trim().min(1).max(100).optional().default("BASELINE_FILTER_INFO"),
  ruleSetCode: z.string().trim().min(1).max(80).optional(),
  versionNumber: z.coerce.number().int().min(1).optional(),
});

export const createDraftRuleSetSchema = z
  .object({
    ruleSetCode: z
      .string()
      .trim()
      .min(3)
      .max(80)
      .regex(/^[A-Z0-9_]+$/, "Kode ruleset hanya boleh huruf kapital, angka, dan underscore."),
    displayName: z.string().trim().min(3).max(160),
    methodologyCode: z.enum(ALLOWED_METHODOLOGY_CODES),
    methodologyVersion: z.enum(ALLOWED_METHODOLOGY_VERSIONS),
    environment: environmentEnum.default("DEMO"),
    dataMode: dataModeEnum.default("DEMO"),
    effectiveFrom: z.coerce.date(),
    effectiveUntil: z.coerce.date().nullable().optional(),
    changeSummary: z.string().trim().max(1000).nullable().optional(),
  })
  .refine(
    (data) => !data.effectiveUntil || data.effectiveUntil > data.effectiveFrom,
    {
      message: "effectiveUntil harus lebih besar dari effectiveFrom.",
      path: ["effectiveUntil"],
    }
  )
  .refine(
    (data) => !(data.environment === "LIVE" && data.dataMode === "DEMO"),
    {
      message: "Ruleset DEMO tidak boleh digunakan pada lingkungan LIVE.",
      path: ["dataMode"],
    }
  );

export const upsertProfileRuleSchema = z.object({
  profileCategory: riskCategoryEnum,
  templateCode: z.string().trim().min(1).max(80).nullable().optional(),
  goalQuestionCode: z.string().trim().min(1).max(80).nullable().optional(),
  goalOptionCode: z.string().trim().min(1).max(100).nullable().optional(),
  horizonQuestionCode: z.string().trim().min(1).max(80).nullable().optional(),
  horizonOptionCode: z.string().trim().min(1).max(100).nullable().optional(),
  allowWildcard: z.boolean().default(false),
  maxProductRiskLevelRank: z.number().int().min(1).max(10).nullable().optional(),
  preferredCategoryCodes: z.array(categoryEnum).max(4).optional().default([]),
  excludedCategoryCodes: z.array(categoryEnum).max(4).optional().default([]),
  sortPriorityCode: z.enum(ALLOWED_SORT_PRIORITY_CODES).default("NAME_ASC"),
  warningPolicyCode: z.string().trim().min(1).max(80).nullable().optional(),
  publicExplanationCode: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .default("BASELINE_FILTER_INFO"),
  priorityOrder: z.number().int().min(1).max(1000),
  isEnabled: z.boolean().default(true),
});

export const upsertRiskLabelMappingSchema = z.object({
  sourceSchemeCode: z.string().trim().min(2).max(120),
  sourceLabelCode: z.string().trim().min(1).max(120),
  sourceLabelText: z.string().trim().min(1).max(200),
  riskLevelRank: z.number().int().min(1).max(10),
  publicBandLabelCode: z.string().trim().min(1).max(80).nullable().optional(),
  sourceReferenceType: sourceRefTypeEnum,
  reviewNotes: z.string().trim().max(1000).nullable().optional(),
});

export const approveRuleSetSchema = z.object({
  approvePendingMappings: z.boolean().default(false),
  approvalNote: z.string().trim().max(500).optional(),
});

export const retireRuleSetSchema = z.object({
  reason: z.string().trim().min(3).max(500),
});
