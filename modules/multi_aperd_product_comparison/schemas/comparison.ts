import { z } from "zod";

export const COMPARISON_STATUS_FILTER_VALUES = [
  "AVAILABLE",
  "NOT_AVAILABLE",
  "PENDING_VERIFICATION",
  "OUTDATED_NEEDS_UPDATE",
] as const;

export const COMPARISON_SORT_CODES = [
  "APERD_NAME_ASC",
  "APERD_NAME_DESC",
  "MINIMUM_INITIAL_ASC",
  "MINIMUM_INITIAL_DESC",
  "MINIMUM_SUBSEQUENT_ASC",
  "MINIMUM_SUBSEQUENT_DESC",
  "FEE_SUBSCRIPTION_ASC",
  "FEE_SUBSCRIPTION_DESC",
] as const;

export const TERM_CODES = [
  "MINIMUM_INITIAL",
  "MINIMUM_SUBSEQUENT",
  "FEE_SUBSCRIPTION",
  "FEE_REDEMPTION",
] as const;

// DT-28 §4.1: environment dan data_mode TIDAK diterima dari public client (server-derived).
export const getMultiAperdComparisonQuerySchema = z.object({
  status: z
    .string()
    .optional()
    .transform((raw) => {
      if (!raw || raw.trim() === "" || raw.toUpperCase() === "ALL") {
        return [] as Array<(typeof COMPARISON_STATUS_FILTER_VALUES)[number]>;
      }
      return raw
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);
    })
    .pipe(z.array(z.enum(COMPARISON_STATUS_FILTER_VALUES))),
  sort: z
    .enum(COMPARISON_SORT_CODES)
    .optional()
    .default("APERD_NAME_ASC"),
  cursor: z.string().trim().max(128).optional(),
  pageSize: z.coerce.number().int().min(1).max(20).optional().default(12),
  locale: z.enum(["id", "id-ID"]).optional().default("id-ID"),
  schemaVersion: z.enum(["1.0"]).optional().default("1.0"),
});

export const listComparisonProvidersQuerySchema = z.object({
  status: z
    .string()
    .optional()
    .transform((raw) => {
      if (!raw || raw.trim() === "" || raw.toUpperCase() === "ALL") {
        return [] as Array<(typeof COMPARISON_STATUS_FILTER_VALUES)[number]>;
      }
      return raw
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);
    })
    .pipe(z.array(z.enum(COMPARISON_STATUS_FILTER_VALUES))),
  cursor: z.string().trim().max(128).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const getComparableTermsQuerySchema = z.object({
  mappingIds: z
    .string()
    .min(1, "Minimal satu mappingId wajib diisi.")
    .transform((raw) =>
      raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    )
    .pipe(z.array(z.string().min(1).max(100)).min(1).max(12)),
  termCodes: z
    .string()
    .optional()
    .transform((raw) => {
      if (!raw || !raw.trim()) {
        return [...TERM_CODES];
      }
      return raw
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);
    })
    .pipe(z.array(z.enum(TERM_CODES)).min(1)),
});

export const checkHandoffEligibilityQuerySchema = z.object({
  aperdId: z.string().trim().min(1, "aperdId wajib diisi.").max(100),
  mappingId: z.string().trim().max(100).optional(),
  termsVersionId: z.string().trim().max(100).optional(),
});

export const productIdParamSchema = z
  .string()
  .trim()
  .min(1, "ID produk wajib diisi.")
  .max(100);
