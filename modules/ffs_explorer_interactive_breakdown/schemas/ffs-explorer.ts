import { z } from "zod";

export const FfsEnvironmentSchema = z.enum(["DEMO", "SANDBOX", "LIVE"]);

export const FfsSourceTypeSchema = z.enum([
  "OFFICIAL_MI_DOCUMENT",
  "OFFICIAL_MI_WEB",
  "APPROVED_PROVIDER",
  "CURATED",
  "DEMO",
]);

export const FfsQualityStatusSchema = z.enum([
  "COMPLETE",
  "PARTIAL",
  "UNVERIFIED",
]);

export const FfsComponentStatusSchema = z.enum([
  "AVAILABLE",
  "MISSING",
  "PARTIAL",
  "UNVERIFIED",
  "OUTDATED",
  "DEMO",
]);

export const FfsExplorerComponentKeySchema = z.enum([
  "NAV_PER_UNIT",
  "AUM",
  "EXPENSE_RATIO",
  "BENCHMARK_NAME",
  "ASSET_ALLOCATION",
  "TOP_HOLDINGS",
  "FFS_REPORTED_RETURN",
  "SOURCE_METADATA",
]);

export const ExplorerContextQuerySchema = z.object({
  productId: z.string().trim().min(1).max(120).optional(),
  snapshotId: z.string().trim().min(1).max(120).optional(),
});

export const SnapshotDetailQuerySchema = z.object({
  productId: z.string().trim().min(1).max(120).optional(),
});

export const IngestFfsSnapshotSchema = z.object({
  productId: z.string().trim().min(1).max(120),
  snapshotCode: z.string().trim().min(3).max(64).optional(),
  sourceDocument: z.object({
    sourceType: FfsSourceTypeSchema,
    sourceName: z.string().trim().min(2).max(200),
    documentTitle: z.string().trim().min(2).max(300),
    sourceUrl: z.string().trim().url().max(1000).nullable().optional(),
    storageObjectKey: z.string().trim().min(1).max(500).nullable().optional(),
    mimeType: z.string().trim().max(100).nullable().optional(),
    fileSizeBytes: z.number().int().min(0).nullable().optional(),
    fileSha256: z
      .string()
      .regex(/^[a-fA-F0-9]{64}$/, "fileSha256 wajib 64 karakter hex.")
      .nullable()
      .optional(),
    reportingPeriodStart: z.string().datetime().nullable().optional(),
    reportingPeriodEnd: z.string().datetime().nullable().optional(),
    documentPublishedAt: z.string().datetime().nullable().optional(),
    documentStatus: z
      .enum(["RECEIVED", "UNDER_REVIEW", "ACCEPTED", "REJECTED", "ARCHIVED"])
      .optional(),
  }),
  snapshotVersion: z.number().int().min(1).default(1),
  dataAsOf: z.string().min(8),
  reportingPeriodLabel: z.string().trim().min(1).max(100).nullable().optional(),
  qualityStatus: FfsQualityStatusSchema.default("COMPLETE"),
  environment: FfsEnvironmentSchema.default("DEMO"),
  supersedesSnapshotId: z.string().trim().min(1).nullable().optional(),
  metrics: z
    .array(
      z.object({
        metricCode: z.string().trim().min(2).max(60),
        valueNumeric: z.number().nullable().optional(),
        valueText: z.string().trim().max(500).nullable().optional(),
        unitCode: z.string().trim().max(32).nullable().optional(),
        currencyCode: z.string().trim().length(3).nullable().optional(),
        periodLabel: z.string().trim().max(80).nullable().optional(),
        componentStatus: FfsComponentStatusSchema.default("AVAILABLE"),
        sourcePageNumber: z.number().int().min(1).nullable().optional(),
        sourceNote: z.string().trim().max(500).nullable().optional(),
        displayOrder: z.number().int().min(0).nullable().optional(),
      })
    )
    .default([]),
  allocations: z
    .array(
      z.object({
        categoryCode: z.string().trim().min(2).max(60),
        categoryLabelSource: z.string().trim().min(1).max(160),
        weightPercentage: z.number().min(0).max(100).nullable().optional(),
        marketValueAmount: z.number().min(0).nullable().optional(),
        currencyCode: z.string().trim().length(3).nullable().optional(),
        sourcePageNumber: z.number().int().min(1).nullable().optional(),
        displayOrder: z.number().int().min(0),
      })
    )
    .default([]),
  topHoldings: z
    .array(
      z.object({
        rankPosition: z.number().int().min(1),
        holdingName: z.string().trim().min(1).max(300),
        instrumentIdentifier: z.string().trim().max(100).nullable().optional(),
        holdingType: z.string().trim().max(80).nullable().optional(),
        portfolioWeightPercentage: z
          .number()
          .min(0)
          .max(100)
          .nullable()
          .optional(),
        marketValueAmount: z.number().min(0).nullable().optional(),
        currencyCode: z.string().trim().length(3).nullable().optional(),
        sectorLabel: z.string().trim().max(160).nullable().optional(),
        countryCode: z.string().trim().length(2).nullable().optional(),
        sourcePageNumber: z.number().int().min(1).nullable().optional(),
      })
    )
    .default([]),
});

export type IngestFfsSnapshotInput = z.infer<typeof IngestFfsSnapshotSchema>;

export const PublishFfsSnapshotSchema = z.object({
  allowPartialPublication: z.boolean().default(false),
  approvalNote: z.string().trim().max(500).optional(),
});
