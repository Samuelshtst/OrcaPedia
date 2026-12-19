import { z } from "zod";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const isoDateSchema = z
  .string()
  .regex(ISO_DATE_REGEX, "Format tanggal harus YYYY-MM-DD.");

export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(8, "Kunci idempotency terlalu pendek.")
  .max(128, "Kunci idempotency terlalu panjang.");

export const performanceRiskRunSchema = z.object({
  toolCode: z.enum(["PERFORMANCE_ANALYZER", "RISK_INDICATOR"]).default("PERFORMANCE_ANALYZER"),
  productId: z.string().trim().min(1, "Produk wajib dipilih."),
  periodStart: isoDateSchema,
  periodEnd: isoDateSchema,
  simulatePartialGap: z.boolean().optional().default(false),
  idempotencyKey: idempotencyKeySchema.optional(),
});

export const ffsComparisonRunSchema = z.object({
  toolCode: z.literal("FFS_COMPARISON"),
  productIds: z
    .array(z.string().trim().min(1))
    .min(2, "Pilih minimal 2 produk untuk perbandingan.")
    .max(3, "Maksimal 3 produk per perbandingan."),
  sortBy: z.enum(["name", "expense_ratio", "aum"]).default("name"),
  idempotencyKey: idempotencyKeySchema.optional(),
});

export const historicalTrackingRunSchema = z.object({
  toolCode: z.literal("HISTORICAL_FFS_TRACKING"),
  productId: z.string().trim().min(1, "Produk wajib dipilih."),
  baseSnapshotId: z.string().trim().min(1, "Snapshot awal wajib dipilih."),
  targetSnapshotId: z.string().trim().min(1, "Snapshot pembanding wajib dipilih."),
  simulateDefinitionChange: z.boolean().optional().default(false),
  idempotencyKey: idempotencyKeySchema.optional(),
});

export const createAnalysisRunSchema = z.discriminatedUnion("toolCode", [
  performanceRiskRunSchema,
  ffsComparisonRunSchema,
  historicalTrackingRunSchema,
]);

export const createDcaSimulationSchema = z.object({
  productId: z.string().trim().min(1, "Produk wajib dipilih."),
  contributionAmount: z
    .number()
    .min(10_000, "Nominal kontribusi minimum adalah Rp10.000 (batas server).")
    .max(50_000_000, "Nominal kontribusi maksimum adalah Rp50.000.000 (batas server)."),
  currencyCode: z.literal("IDR").default("IDR"),
  frequencyCode: z.enum(["MONTHLY", "WEEKLY"]).default("MONTHLY"),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  useDemoIllustrativeDataset: z.boolean().optional().default(false),
  idempotencyKey: idempotencyKeySchema.optional(),
});

export const createSonarScenarioSchema = z.object({
  productId: z.string().trim().min(1, "Produk ilustrasi wajib dipilih."),
  scenarioType: z
    .enum(["BEHAVIORAL_GUARD", "ADVANCED_SIMULATION"])
    .default("BEHAVIORAL_GUARD"),
  equityShockPct: z
    .number()
    .min(-50, "Batas penurunan saham adalah −50% hingga −1% (ditetapkan server).")
    .max(-1, "Batas penurunan saham adalah −50% hingga −1% (ditetapkan server)."),
  horizonMonths: z
    .number()
    .int()
    .min(3, "Horizon minimum adalah 3 bulan.")
    .max(36, "Horizon maksimum adalah 36 bulan."),
  includeYieldShock: z.boolean().optional().default(false),
  yieldShockBps: z
    .number()
    .int()
    .min(25, "Kenaikan yield minimum adalah +25 bps.")
    .max(300, "Kenaikan yield maksimum adalah +300 bps.")
    .optional(),
  idempotencyKey: idempotencyKeySchema.optional(),
});

export const ingestNavDatasetSchema = z.object({
  sourceId: z.string().trim().min(2).max(80),
  productId: z.string().trim().min(2).max(120),
  environment: z.enum(["DEMO", "SANDBOX", "LIVE"]).default("DEMO"),
  datasetVersion: z.string().trim().min(2).max(64),
  sourceDataAsOf: z.string().datetime(),
  sourcePayloadHash: z.string().trim().max(128).optional(),
  observations: z
    .array(
      z.object({
        navDate: isoDateSchema,
        navPerUnit: z.number().positive("Nilai NAB harus lebih besar dari 0."),
        currencyCode: z.string().trim().length(3).default("IDR"),
        sourceRecordRef: z.string().trim().max(255).optional(),
      })
    )
    .min(1)
    .max(2000),
});

export type CreateAnalysisRunInput = z.infer<typeof createAnalysisRunSchema>;
export type CreateDcaSimulationInput = z.infer<typeof createDcaSimulationSchema>;
export type CreateSonarScenarioInput = z.infer<typeof createSonarScenarioSchema>;
export type IngestNavDatasetInput = z.infer<typeof ingestNavDatasetSchema>;
