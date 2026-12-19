import { z } from "zod";

const uuidLike = z
  .string()
  .trim()
  .min(8, "Referensi tidak valid.")
  .max(100, "Referensi terlalu panjang.")
  .regex(/^[a-zA-Z0-9_-]+$/, "Format referensi tidak valid.");

export const checkEligibilityQuerySchema = z.object({
  productId: uuidLike,
  aperdId: uuidLike,
  availabilityMappingId: uuidLike.optional(),
  termsVersionId: uuidLike.optional(),
  sourceEntryPoint: z
    .enum(["PRODUCT_DETAIL", "MULTI_APERD_COMPARISON"])
    .optional()
    .default("MULTI_APERD_COMPARISON"),
});

export const createHandoffSessionSchema = z.object({
  productId: uuidLike,
  aperdId: uuidLike,
  availabilityMappingId: uuidLike.optional(),
  termsVersionId: uuidLike.optional(),
  sourceEntryPoint: z
    .enum(["PRODUCT_DETAIL", "MULTI_APERD_COMPARISON"])
    .default("MULTI_APERD_COMPARISON"),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Idempotency key minimal 8 karakter.")
    .max(128, "Idempotency key terlalu panjang.")
    .regex(/^[a-zA-Z0-9_.:-]+$/),
  correlationId: uuidLike.optional(),
});

export const dataForwardingDecisionSchema = z.object({
  decision: z.enum(["ACCEPT", "DECLINE", "REVOKE"]),
  noticeVersion: z.string().trim().min(1).max(60),
  acceptedDataCategories: z.array(z.string().trim().min(1).max(64)).max(10).default([]),
  decisionChannel: z
    .enum(["WEB", "MOBILE_WEB", "APP"])
    .optional()
    .default("WEB"),
});

export const resolveRedirectSchema = z.object({
  redirectNonce: z
    .string()
    .trim()
    .min(16, "Token perpindahan tidak valid.")
    .max(160, "Token perpindahan terlalu panjang."),
  explicitUserAction: z.literal(true, {
    error: "Tindakan eksplisit pengguna wajib dikonfirmasi sebelum pengalihan.",
  }),
});

export const conversionCallbackSchema = z.object({
  aperdId: uuidLike,
  providerEventId: z.string().trim().min(4).max(160),
  providerEventType: z.string().trim().min(2).max(100),
  handoffPublicReference: z.string().trim().min(6).max(100).optional(),
  correlationId: z.string().trim().min(6).max(100).optional(),
  occurredAt: z.string().datetime({ offset: true }).optional(),
  idempotencyKey: z.string().trim().min(4).max(160).optional(),
});

export const handoffPublicRefSchema = z
  .string()
  .trim()
  .min(6)
  .max(100)
  .regex(/^[a-zA-Z0-9_-]+$/);
