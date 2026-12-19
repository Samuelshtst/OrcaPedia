import { z } from "zod";
import {
  ALLOWED_MANAGER_FIELD_COVERAGE,
  ALLOWED_PRODUCT_FIELD_COVERAGE,
} from "../types/catalogue";

export const categoryCodeSchema = z.enum([
  "RDPU",
  "RDPT",
  "RD_CAMPURAN",
  "RD_SAHAM",
]);

export const sortCodeSchema = z.enum(["name_asc", "name_desc", "updated_desc"]);

export const catalogueDataModeSchema = z.enum(["DEMO", "LIVE"]);
export const catalogueEnvironmentSchema = z.enum(["DEMO", "SANDBOX", "LIVE"]);

export const sourceTypeSchema = z.enum([
  "OFFICIAL_MI",
  "OFFICIAL_DOCUMENT",
  "LICENSED_PROVIDER",
  "APPROVED_PUBLICATION",
  "CURATED",
  "DEMO",
]);

export const sourceReviewStatusSchema = z.enum([
  "PENDING_REVIEW",
  "VERIFIED",
  "REJECTED",
  "EXPIRED",
  "REVOKED",
]);

export const listCatalogueQuerySchema = z.object({
  category: categoryCodeSchema.optional(),
  investmentManagerId: z.string().uuid().optional(),
  keyword: z
    .string()
    .max(80, "Kata kunci pencarian maksimal 80 karakter.")
    .optional()
    .transform((v) => (v ? v.replace(/\s+/g, " ").trim() : "")),
  sort: sortCodeSchema.default("name_asc"),
  cursor: z.string().max(120).optional(),
  limit: z.coerce.number().int().min(1).max(24).default(6),
});

export const filtersQuerySchema = z.object({
  category: categoryCodeSchema.optional(),
});

export const sourceInputSchema = z.object({
  sourceType: sourceTypeSchema,
  sourceName: z.string().trim().min(2).max(200),
  sourceTitle: z.string().trim().max(300).optional().nullable(),
  sourceUrl: z.string().trim().max(500).optional().nullable(),
  sourceReference: z.string().trim().max(500).optional().nullable(),
  fieldCoverage: z.array(z.string().trim().min(1)).min(1),
  dataAsOf: z.string().datetime().optional().nullable(),
  reviewStatus: sourceReviewStatusSchema.default("PENDING_REVIEW"),
  validUntil: z.string().datetime().optional().nullable(),
  reviewNotes: z.string().trim().max(500).optional().nullable(),
});

export const upsertInvestmentManagerSchema = z.object({
  id: z.string().uuid().optional(),
  externalManagerCode: z.string().trim().min(1).max(100).optional().nullable(),
  sourceNamespace: z.string().trim().min(1).max(80).optional().nullable(),
  legalName: z.string().trim().min(2, "Nama legal MI wajib diisi.").max(200),
  displayName: z.string().trim().min(2, "Nama tampilan MI wajib diisi.").max(200),
  officialWebsiteUrl: z.string().trim().max(500).optional().nullable(),
  managerStatus: z.enum(["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
  dataMode: catalogueDataModeSchema.default("DEMO"),
  environment: catalogueEnvironmentSchema.default("DEMO"),
  source: sourceInputSchema.extend({
    fieldCoverage: z
      .array(z.enum(ALLOWED_MANAGER_FIELD_COVERAGE))
      .min(1, "Minimal 1 field coverage MI wajib diisi."),
  }),
});

export const upsertMutualFundProductSchema = z.object({
  id: z.string().uuid().optional(),
  externalProductCode: z.string().trim().min(1).max(120).optional().nullable(),
  sourceNamespace: z.string().trim().min(1).max(80).optional().nullable(),
  productName: z.string().trim().min(2, "Nama produk wajib diisi.").max(240),
  categoryCode: categoryCodeSchema,
  investmentManagerId: z.string().uuid("ID Manajer Investasi tidak valid."),
  dataMode: catalogueDataModeSchema.default("DEMO"),
  environment: catalogueEnvironmentSchema.default("DEMO"),
  source: sourceInputSchema
    .extend({
      fieldCoverage: z
        .array(z.enum(ALLOWED_PRODUCT_FIELD_COVERAGE))
        .min(1, "Minimal 1 field coverage produk wajib diisi."),
    })
    .optional(),
});

export const publishProductSchema = z.object({
  sourceId: z.string().uuid().optional(),
  reviewNotes: z.string().trim().max(500).optional(),
});

export const archiveProductSchema = z.object({
  reason: z.string().trim().min(3, "Alasan arsip wajib diisi.").max(500),
});
