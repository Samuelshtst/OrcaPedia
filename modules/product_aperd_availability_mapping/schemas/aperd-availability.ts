import { z } from "zod";
import {
  ALLOWED_APERD_PAYMENT_METHODS,
  ALLOWED_FIELD_COVERAGE_CODES,
} from "../types/aperd-availability";

export const availabilityStatusEnumSchema = z.enum([
  "PENDING_VERIFICATION",
  "AVAILABLE",
  "NOT_AVAILABLE",
  "OUTDATED_NEEDS_UPDATE",
]);

export const listAvailabilityQuerySchema = z.object({
  status: availabilityStatusEnumSchema.optional(),
  sort: z.enum(["az", "za"]).optional().default("az"),
});

export const adminListMappingsQuerySchema = z.object({
  productId: z.string().uuid().optional(),
  aperdId: z.string().uuid().optional(),
  status: availabilityStatusEnumSchema.optional(),
});

export const createMappingSchema = z.object({
  productId: z.string().uuid("ID produk harus berupa UUID yang valid."),
  aperdId: z.string().uuid("ID APERD harus berupa UUID yang valid."),
  // Guard DT-27 §9.3: Jika client mencoba mengirim status selain PENDING_VERIFICATION, ditolak
  availabilityStatus: z.string().optional(),
  nextReviewAt: z.string().datetime().optional().nullable(),
});

export const attachSourceRefSchema = z.object({
  sourceType: z.enum([
    "OFFICIAL_APERD_PAGE",
    "OFFICIAL_APERD_DOCUMENT",
    "PARTNER_CONFIRMATION",
    "APPROVED_API",
    "PARTNER_FEED",
    "OTHER_APPROVED",
  ]),
  sourceName: z.string().trim().min(3, "Nama sumber minimal 3 karakter.").max(200),
  sourceUrl: z.string().trim().max(1000).optional().nullable(),
  sourceReference: z.string().trim().max(512).optional().nullable(),
  objectStorageRef: z.string().trim().max(512).optional().nullable(),
  contentSha256: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{64}$/, "Hash SHA-256 harus 64 karakter heksadesimal.")
    .optional()
    .nullable(),
  fieldCoverage: z
    .array(z.enum(ALLOWED_FIELD_COVERAGE_CODES as unknown as [string, ...string[]]))
    .min(1, "Pilih minimal satu cakupan field."),
  dataAsOf: z.string().min(1, "Tanggal data (as-of) wajib diisi."),
  validUntil: z.string().optional().nullable(),
  accessBasisRef: z.string().trim().max(128).optional().nullable(),
});

export const verifyMappingSchema = z.object({
  verificationType: z
    .enum([
      "INITIAL",
      "RECHECK",
      "SCHEDULED_REFRESH",
      "SOURCE_CHANGE",
      "TERMS_REVIEW",
      "MANUAL_CORRECTION",
    ])
    .optional()
    .default("INITIAL"),
  verificationMethod: z
    .enum([
      "OFFICIAL_API",
      "PARTNER_FEED",
      "OFFICIAL_DOCUMENT",
      "PARTNER_CONFIRMATION",
      "MANUAL_REVIEW",
    ])
    .optional()
    .default("OFFICIAL_DOCUMENT"),
  verificationResult: z.enum([
    "CONFIRMED_AVAILABLE",
    "CONFIRMED_NOT_AVAILABLE",
    "INCONCLUSIVE",
    "FAILED",
    "CONFLICT",
  ]),
  primarySourceRefId: z.string().uuid().optional().nullable(),
  validDays: z.number().int().min(1).max(365).optional().default(90),
  reasonCode: z.string().trim().max(64).optional().nullable(),
  reviewNotes: z.string().trim().max(1000).optional().nullable(),
  idempotencyKey: z.string().trim().min(4).max(128).optional().nullable(),
});

export const markOutdatedSchema = z.object({
  reasonCode: z.string().trim().max(64).optional().default("MANUAL_REVIEW_DUE"),
  reviewNotes: z.string().trim().max(1000).optional().nullable(),
});

export const feeComponentSchema = z
  .object({
    feeCode: z.string().trim().min(1).max(64),
    feeType: z.enum(["SUBSCRIPTION", "REDEMPTION", "SWITCHING", "OTHER"]),
    value: z.number().finite().min(0, "Nilai biaya tidak boleh negatif."),
    unit: z.enum(["PERCENT", "FIXED_AMOUNT"]),
    currencyCode: z.string().length(3).toUpperCase().optional().nullable(),
    basis: z.string().trim().min(2, "Basis perhitungan biaya wajib diisi.").max(200),
    description: z.string().trim().max(300).optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.unit === "FIXED_AMOUNT" && !val.currencyCode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["currencyCode"],
        message: "Kode mata uang wajib diisi untuk biaya nominal tetap.",
      });
    }
  });

export const publishTermsVersionSchema = z
  .object({
    initialMinimumAmount: z.number().finite().min(0).optional().nullable(),
    subsequentMinimumAmount: z.number().finite().min(0).optional().nullable(),
    currencyCode: z.string().length(3).toUpperCase().optional().nullable(),
    minimumTermsStatus: z.enum([
      "PROVIDED",
      "NOT_PROVIDED",
      "NOT_APPLICABLE",
      "PENDING_VERIFICATION",
      "CONFLICT_REVIEW",
    ]),
    feeComponents: z.array(feeComponentSchema).optional().nullable(),
    feeTermsStatus: z.enum([
      "PROVIDED",
      "NOT_PROVIDED",
      "NOT_APPLICABLE",
      "PENDING_VERIFICATION",
      "CONFLICT_REVIEW",
    ]),
    aperdPaymentMethods: z
      .array(z.enum(ALLOWED_APERD_PAYMENT_METHODS))
      .optional()
      .nullable(),
    paymentMethodsStatus: z.enum([
      "PROVIDED",
      "NOT_PROVIDED",
      "NOT_APPLICABLE",
      "PENDING_VERIFICATION",
      "CONFLICT_REVIEW",
    ]),
    termsNotes: z.string().trim().max(1000).optional().nullable(),
    sourceRefId: z.string().uuid().optional().nullable(),
    dataAsOf: z.string().optional().nullable(),
    validFrom: z.string().optional().nullable(),
    validUntil: z.string().optional().nullable(),
  })
  .superRefine((val, ctx) => {
    const hasMonetary =
      val.initialMinimumAmount !== null && val.initialMinimumAmount !== undefined
        ? true
        : val.subsequentMinimumAmount !== null &&
          val.subsequentMinimumAmount !== undefined;
    if (hasMonetary && !val.currencyCode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["currencyCode"],
        message: "Kode mata uang (mis. IDR) wajib diisi bila nominal minimum tersedia.",
      });
    }
    if (val.minimumTermsStatus === "PROVIDED" && !hasMonetary) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["initialMinimumAmount"],
        message: "Isi minimal satu nominal minimum bila status PROVIDED.",
      });
    }
    if (
      val.minimumTermsStatus !== "PROVIDED" &&
      (val.initialMinimumAmount === 0 || val.subsequentMinimumAmount === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["minimumTermsStatus"],
        message: "Nilai 0 hanya boleh disimpan bila sumber menyatakan nol (status PROVIDED).",
      });
    }
    if (
      val.feeTermsStatus === "PROVIDED" &&
      (!val.feeComponents || val.feeComponents.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["feeComponents"],
        message: "Minimal satu komponen biaya wajib diisi bila status PROVIDED.",
      });
    }
    if (
      val.validFrom &&
      val.validUntil &&
      new Date(val.validFrom).getTime() >= new Date(val.validUntil).getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["validUntil"],
        message: "Tanggal akhir berlaku harus setelah tanggal mulai berlaku.",
      });
    }
  });

export const revokeSourceRefSchema = z.object({
  reason: z.string().trim().min(3).max(500).optional(),
});
