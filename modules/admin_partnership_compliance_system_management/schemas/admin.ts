import { z } from "zod";

export const adminRoleCodeSchema = z.enum([
  "SUPER_ADMIN",
  "ADMIN",
  "CONTENT_MANAGER",
  "COMPLIANCE_OFFICER",
  "PARTNERSHIP_MANAGER",
  "SUPPORT_OPERATOR",
]);

export const grantRoleSchema = z.object({
  targetUserId: z.string().min(1, "Pengguna tujuan wajib dipilih."),
  roleCode: adminRoleCodeSchema,
  grantReason: z
    .string()
    .trim()
    .min(5, "Alasan wajib diisi minimal 5 karakter.")
    .max(500, "Alasan maksimal 500 karakter."),
  validUntil: z.string().datetime().optional().nullable(),
});

export const revokeRoleSchema = z.object({
  revokeReason: z
    .string()
    .trim()
    .min(5, "Alasan pencabutan wajib diisi minimal 5 karakter.")
    .max(500, "Alasan maksimal 500 karakter."),
});

export const operationalGuardSchema = z.object({
  action: z.enum([
    "PAYMENT_STATUS_OVERRIDE",
    "AVAILABILITY_FORCE_PUBLISH",
    "QUOTA_FORWARD_PB20",
  ]),
  targetId: z.string().trim().min(1).max(120),
  note: z.string().trim().max(300).optional(),
});

export const createPolicyVersionSchema = z.object({
  versionCode: z
    .string()
    .trim()
    .min(2, "Kode versi wajib diisi.")
    .max(40, "Kode versi maksimal 40 karakter."),
  contentReference: z
    .string()
    .trim()
    .min(5, "Referensi dokumen internal wajib diisi.")
    .max(500)
    .refine(
      (val) => val.startsWith("internal://") || val.startsWith("/docs/"),
      "Referensi harus mengarah ke storage internal (internal:// atau /docs/)."
    ),
  effectiveFrom: z.string().datetime().optional().nullable(),
  effectiveUntil: z.string().datetime().optional().nullable(),
});

export const updatePolicyVersionStatusSchema = z.object({
  action: z.enum(["SUBMIT_REVIEW", "APPROVE_PUBLISH", "REJECT"]),
  note: z.string().trim().max(300).optional(),
});

export const ALLOWED_CONFIG_KEYS = [
  "b2b.module.enabled",
  "level2.quota.policy",
  "compliance.gate.pajk_aggregation",
  "compliance.gate.referral_commercial",
  "monitoring.refresh.interval_sec",
] as const;

export const createConfigVersionSchema = z.object({
  configurationKey: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .refine(
      (k) => (ALLOWED_CONFIG_KEYS as readonly string[]).includes(k),
      "Kunci konfigurasi tidak terdaftar dalam allow-list."
    ),
  environmentCode: z
    .enum(["development", "staging", "production"])
    .default("development"),
  valueJson: z.record(z.string(), z.unknown()),
});

export const createB2bPartnerSchema = z.object({
  partnerCode: z.string().trim().min(3).max(80),
  partnerName: z.string().trim().min(3).max(200),
  partnerType: z.enum(["PERUSAHAAN", "UNIVERSITAS", "KOMUNITAS", "INSTITUSI"]),
  contactName: z.string().trim().max(150).optional(),
  contactEmail: z.string().trim().email("Format email tidak valid.").optional().or(z.literal("")),
});

export const createB2bProgramSchema = z.object({
  partnerId: z.string().min(1, "Mitra wajib dipilih."),
  programCode: z.string().trim().min(3).max(100),
  programName: z.string().trim().min(3).max(200),
  programType: z.enum([
    "WORKSHOP",
    "WEBINAR",
    "CONTENT_LICENSE",
    "CONTENT_PROVISION",
    "LITERACY_PROGRAM",
    "SPONSORED_EDUCATION",
    "OTHER",
  ]),
  disclosureText: z.string().trim().min(10, "Teks disclosure sponsorship wajib diisi.").max(1000),
});

export const activateGateSchema = z.object({
  gateCode: z.string().trim().min(3).max(100),
});

export const auditQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  result: z.enum(["ALL", "SUCCESS", "FAILED", "DENIED", "BLOCKED"]).optional().default("ALL"),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});
