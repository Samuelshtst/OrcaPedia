import { z } from "zod";
import {
  ALLOWED_DETAIL_FIELD_CODES,
  ALLOWED_SOURCE_RECORD_TYPES_BY_DOMAIN,
} from "../types/product-detail";

export const productIdParamSchema = z
  .string()
  .trim()
  .min(3, "Product ID tidak valid.")
  .max(128, "Product ID terlalu panjang.")
  .regex(
    /^[a-zA-Z0-9-]+$/,
    "Format canonical product ID tidak valid."
  );

export const documentIdParamSchema = z
  .string()
  .trim()
  .min(3, "Document ID tidak valid.")
  .max(128, "Document ID terlalu panjang.")
  .regex(/^[a-zA-Z0-9-]+$/, "Format document ID tidak valid.");

export const performanceQuerySchema = z.object({
  period: z.enum(["1B", "3B", "6B", "1T", "YTD"]).optional(),
});

export const createDetailVersionDraftSchema = z
  .object({
    productId: productIdParamSchema,
    versionNumber: z.number().int().min(1).max(9999),
    bankCustodianName: z
      .string()
      .trim()
      .min(2, "Nama Bank Kustodian minimal 2 karakter.")
      .max(200, "Nama Bank Kustodian maksimal 200 karakter.")
      .nullable()
      .optional(),
    productRiskLabel: z
      .string()
      .trim()
      .min(2, "Label risiko produk minimal 2 karakter.")
      .max(80, "Label risiko produk maksimal 80 karakter.")
      .nullable()
      .optional(),
    riskLabelScheme: z
      .string()
      .trim()
      .min(2)
      .max(120)
      .nullable()
      .optional(),
    validFrom: z.string().datetime().nullable().optional(),
    validUntil: z.string().datetime().nullable().optional(),
    supersedesVersionId: z.string().uuid().nullable().optional(),
    reviewNote: z.string().trim().max(500).nullable().optional(),
    dataMode: z.enum(["DEMO", "LIVE"]).optional(),
  })
  .refine(
    (d) => {
      if (d.validFrom && d.validUntil) {
        return new Date(d.validUntil).getTime() > new Date(d.validFrom).getTime();
      }
      return true;
    },
    {
      message: "validUntil harus lebih besar daripada validFrom.",
      path: ["validUntil"],
    }
  )
  .refine(
    (d) => {
      if (!d.productRiskLabel && d.riskLabelScheme) {
        return false;
      }
      return true;
    },
    {
      message: "riskLabelScheme harus kosong jika productRiskLabel tidak diisi.",
      path: ["riskLabelScheme"],
    }
  );

export const addDetailSourceRefSchema = z
  .object({
    fieldCode: z.enum(ALLOWED_DETAIL_FIELD_CODES),
    sourceOwnerDomain: z.enum(["PB22", "PB24", "APPROVED_EXTERNAL"]),
    sourceRecordType: z.string().trim().min(2).max(48),
    sourceRecordId: z.string().trim().min(1).max(200),
    sourceDocumentPage: z.string().trim().max(32).nullable().optional(),
    sourceUrlSnapshot: z.string().trim().max(1000).nullable().optional(),
    sourceLabel: z.string().trim().min(2).max(200),
    dataAsOf: z.string().datetime().nullable().optional(),
    retrievedAt: z.string().datetime().optional(),
    verifiedAt: z.string().datetime().nullable().optional(),
    verificationStatus: z
      .enum(["PENDING", "VERIFIED", "REJECTED", "EXPIRED", "REVOKED"])
      .optional(),
    isPrimary: z.boolean().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .refine(
    (d) =>
      ALLOWED_SOURCE_RECORD_TYPES_BY_DOMAIN[d.sourceOwnerDomain].includes(
        d.sourceRecordType
      ),
    {
      message:
        "Kombinasi sourceOwnerDomain dan sourceRecordType tidak diizinkan.",
      path: ["sourceRecordType"],
    }
  );

export const publishDetailVersionSchema = z.object({
  action: z.enum(["PUBLISH", "REJECT"]).default("PUBLISH"),
  reviewNote: z.string().trim().max(500).nullable().optional(),
});

export const archiveDetailVersionSchema = z.object({
  reason: z.string().trim().min(3).max(500),
});

export const revokeSourceRefSchema = z.object({
  status: z.enum(["EXPIRED", "REVOKED"]).default("REVOKED"),
  notes: z.string().trim().max(500).optional(),
});
