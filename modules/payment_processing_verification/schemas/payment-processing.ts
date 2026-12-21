import { z } from "zod";

export const initiatePaymentSchema = z.object({
  orderId: z.string().uuid("ID pesanan tidak valid."),
  paymentMethodId: z.string().uuid("Metode pembayaran tidak valid."),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Idempotency key minimal 8 karakter.")
    .max(128, "Idempotency key maksimal 128 karakter."),
});

export const providerWebhookSchema = z.object({
  providerCode: z.string().trim().min(2).max(50),
  providerAccountReference: z.string().trim().max(100).default("ORCA_DEFAULT"),
  environment: z.enum(["DEMO", "SANDBOX", "STAGING", "PRODUCTION"]),
  providerEventId: z.string().trim().min(2).max(150).optional(),
  eventType: z.string().trim().min(2).max(100).default("payment.notification"),
  providerPaymentReference: z.string().trim().min(2).max(150),
  merchantReference: z.string().trim().min(2).max(100),
  providerOrderReference: z.string().trim().max(100).optional(),
  amount: z.number().int().positive("Nominal pembayaran harus bilangan bulat positif."),
  currencyCode: z.string().trim().length(3).default("IDR"),
  providerRawStatus: z.string().trim().min(2).max(100),
  signature: z.string().trim().min(8).max(256),
  providerEventAt: z.string().datetime().optional(),
});

export const inquiryPaymentSchema = z.object({
  attemptId: z.string().uuid("ID percobaan pembayaran tidak valid."),
});

export const simulateProviderEventSchema = z.object({
  attemptId: z.string().uuid("ID percobaan pembayaran tidak valid."),
  scenario: z.enum([
    "SUCCESS",
    "FAILED",
    "EXPIRED",
    "CANCELED",
    "INVALID_SIGNATURE",
    "DUPLICATE_SUCCESS",
    "OUT_OF_ORDER_PENDING",
    "AMOUNT_MISMATCH",
    "LATE_PAYMENT",
    "PROVIDER_OUTAGE",
    "REDIRECT_RETURN_UNCONFIRMED",
  ]),
  skipAutoFulfill: z.boolean().optional(),
});
