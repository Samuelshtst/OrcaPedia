import { z } from "zod";

export const createFfsLabSessionSchema = z.object({
  productId: z
    .string()
    .trim()
    .min(1, "Pilih satu produk FFS terlebih dahulu.")
    .max(120),
  startIdempotencyKey: z
    .string()
    .trim()
    .min(8, "Idempotency key minimal 8 karakter.")
    .max(120)
    .optional(),
  requestCorrelationId: z.string().trim().max(120).optional(),
});

export const markFfsLabReadySchema = z.object({
  readyEventRef: z.string().trim().min(4).max(160).optional(),
  workspaceRef: z.string().trim().min(4).max(120).optional(),
  ffsSnapshotRef: z.string().trim().min(4).max(120).optional(),
  simulateRaceExhaustQuota: z.boolean().optional(),
});

export const markFfsLabFailedSchema = z.object({
  reasonCode: z
    .enum(["LOAD_FAILED", "FFS_DATA_UNAVAILABLE", "RUNTIME_INIT_TIMEOUT"])
    .default("LOAD_FAILED"),
});

export const touchFfsLabSessionSchema = z.object({
  activityType: z
    .enum(["HEARTBEAT", "HOTSPOT_INSPECT", "RECONNECT"])
    .default("HEARTBEAT"),
  hotspotKey: z.string().trim().max(60).optional(),
  simulateIdleExpired: z.boolean().optional(),
  simulateSubscriptionExpired: z.boolean().optional(),
});

export const closeFfsLabSessionSchema = z.object({
  reasonCode: z.enum(["USER_CLOSED"]).default("USER_CLOSED"),
});

export const adjustFfsLabUsageSchema = z.object({
  sessionId: z.string().uuid("ID sesi tidak valid."),
  entryType: z.enum(["SESSION_REVERSAL", "ADMIN_ADJUSTMENT"]),
  quantityDelta: z
    .number()
    .int()
    .refine((v) => v !== 0 && Math.abs(v) <= 3, {
      message: "Delta penyesuaian harus bilangan bulat antara -3 sampai 3 (tidak boleh 0).",
    }),
  reasonCode: z
    .enum([
      "DUPLICATE_CORRECTION",
      "PROVEN_PLATFORM_FAILURE",
      "ADMIN_CORRECTION",
    ])
    .default("ADMIN_CORRECTION"),
  approvalRef: z
    .string()
    .trim()
    .min(4, "Referensi persetujuan (approvalRef) wajib diisi.")
    .max(120),
  approvedByUserId: z.string().uuid().optional(),
  idempotencyKey: z.string().trim().min(8).max(160).optional(),
});
