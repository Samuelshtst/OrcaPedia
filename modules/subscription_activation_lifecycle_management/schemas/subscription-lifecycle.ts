import { z } from "zod";

export const fulfillSubscriptionOrderSchema = z.object({
  orderId: z.string().uuid("ID pesanan tidak valid."),
  orderItemId: z.string().uuid("ID item pesanan tidak valid.").optional(),
  fulfillmentEventId: z.string().min(6).max(120).optional(),
  idempotencyKey: z.string().min(6).max(120).optional(),
  effectiveAt: z.string().datetime().optional(),
  approvedUpgradePolicy: z.boolean().optional(),
  correlationId: z.string().max(120).optional(),
});

export const evaluateEntitlementSchema = z.object({
  benefitCode: z.enum([
    "LEVEL_1_ACCESS",
    "LEVEL_2_ACCESS",
    "LEVEL_3_ACCESS",
    "QUIZ_PROGRESS",
    "FFS_LAB",
    "ADVANCED_SIMULATION",
    "SONAR_PREMIUM_INSIGHT",
  ]),
  resourceId: z.string().max(120).optional(),
});

export const redeemSubscriptionCreditSchema = z.object({
  subscriptionPeriodId: z.string().uuid("ID periode langganan tidak valid."),
  learningUnitId: z.string().uuid("ID unit materi Level 3 tidak valid."),
  quantity: z.number().int().min(1).max(1).default(1),
  idempotencyKey: z.string().min(6).max(160),
});

export const lifecycleManagementActionSchema = z.object({
  action: z.enum([
    "SUSPEND",
    "REINSTATE",
    "CANCEL",
    "TERMINATE",
    "RUN_EXPIRY",
  ]),
  subscriptionId: z.string().uuid().optional(),
  reasonCode: z.string().min(3).max(60),
  note: z.string().max(300).optional(),
});
