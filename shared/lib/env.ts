import crypto from "crypto";
import { z } from "zod";

const MIN_PRODUCTION_SECRET_LENGTH = 32;

const PLACEHOLDER_SECRET_PATTERNS = [
  /ganti[-_]?dengan/i,
  /change[-_]?me/i,
  /change[-_]?in[-_]?prod/i,
  /placeholder/i,
  /your[-_]?secret/i,
  /replace[-_]?me/i,
  /do[-_]?not[-_]?use/i,
  /unconfigured/i,
  /orcapedia[-_]?local[-_]?dev/i,
  /orcapedia[-_]?demo[-_]?/i,
  /example/i,
  /dummy/i,
];

const DEV_ONLY_FALLBACKS = {
  JWT_SECRET: "orcapedia-dev-only-jwt-secret-not-for-production",
  PAYMENT_INSTRUCTION_KEY: "orcapedia-dev-only-payment-instruction-key",
  PAYMENT_WEBHOOK_SECRET_DEMO: "orcapedia-demo-webhook-signing-secret-2026",
  REFERRAL_CODE_ENC_KEY: "orcapedia-demo-referral-key-v1",
} as const;

export class EnvConfigurationError extends Error {
  readonly code = "ENV_CONFIGURATION_ERROR";
  readonly variableName: string;

  constructor(variableName: string, message: string) {
    super(message);
    this.name = "EnvConfigurationError";
    this.variableName = variableName;
  }
}

function assertServerRuntime(): void {
  if (typeof window !== "undefined") {
    throw new Error(
      "Modul shared/lib/env hanya boleh dijalankan di lingkungan server."
    );
  }
}

const optionalTrimmedString = z
  .string()
  .optional()
  .transform((val) => {
    const trimmed = val?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : undefined;
  });

const normalizedUpperString = z
  .string()
  .optional()
  .transform((val) => val?.trim().toUpperCase() || undefined);

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .optional()
    .default("development"),
  VERCEL: optionalTrimmedString,
  DATABASE_URL: optionalTrimmedString,
  JWT_SECRET: optionalTrimmedString,
  COOKIE_SECURE: optionalTrimmedString,
  ORCAPEDIA_CHECKOUT_MODE: normalizedUpperString.transform((val) =>
    val === "LIVE" ? ("LIVE" as const) : ("SIMULATED" as const)
  ),
  ORCAPEDIA_CATALOGUE_MODE: normalizedUpperString.transform((val) => {
    if (val === "LIVE") return "LIVE" as const;
    if (val === "SANDBOX") return "SANDBOX" as const;
    return "DEMO" as const;
  }),
  ORCA_HANDOFF_ENV: normalizedUpperString.transform((val) => {
    if (val === "LIVE") return "LIVE" as const;
    if (val === "SANDBOX") return "SANDBOX" as const;
    return "DEMO" as const;
  }),
  PAYMENT_INSTRUCTION_KEY: optionalTrimmedString,
  PAYMENT_WEBHOOK_SECRET_PROD: optionalTrimmedString,
  PAYMENT_WEBHOOK_SECRET_DEMO: optionalTrimmedString,
  REFERRAL_CODE_ENC_KEY: optionalTrimmedString,
  APERD_CONVERSION_CALLBACK_ENABLED: optionalTrimmedString.transform(
    (val) => val === "true"
  ),
  APERD_CONVERSION_WEBHOOK_SECRET: optionalTrimmedString,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  assertServerRuntime();
  const parsed = serverEnvSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    VERCEL: process.env.VERCEL,
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: process.env.JWT_SECRET,
    COOKIE_SECURE: process.env.COOKIE_SECURE,
    ORCAPEDIA_CHECKOUT_MODE: process.env.ORCAPEDIA_CHECKOUT_MODE,
    ORCAPEDIA_CATALOGUE_MODE: process.env.ORCAPEDIA_CATALOGUE_MODE,
    ORCA_HANDOFF_ENV: process.env.ORCA_HANDOFF_ENV,
    PAYMENT_INSTRUCTION_KEY: process.env.PAYMENT_INSTRUCTION_KEY,
    PAYMENT_WEBHOOK_SECRET_PROD: process.env.PAYMENT_WEBHOOK_SECRET_PROD,
    PAYMENT_WEBHOOK_SECRET_DEMO: process.env.PAYMENT_WEBHOOK_SECRET_DEMO,
    REFERRAL_CODE_ENC_KEY: process.env.REFERRAL_CODE_ENC_KEY,
    APERD_CONVERSION_CALLBACK_ENABLED:
      process.env.APERD_CONVERSION_CALLBACK_ENABLED,
    APERD_CONVERSION_WEBHOOK_SECRET:
      process.env.APERD_CONVERSION_WEBHOOK_SECRET,
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const key = String(firstIssue?.path?.[0] ?? "ENV");
    throw new EnvConfigurationError(
      key,
      `Konfigurasi environment variable '${key}' tidak valid.`
    );
  }

  return parsed.data;
}

export function isProductionRuntime(): boolean {
  return getServerEnv().NODE_ENV === "production";
}

export function isPlaceholderSecret(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return PLACEHOLDER_SECRET_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function assertStrongProductionSecret(
  variableName: string,
  value: string | undefined
): string {
  if (!value) {
    throw new EnvConfigurationError(
      variableName,
      `Environment variable '${variableName}' wajib diset di lingkungan produksi.`
    );
  }
  if (value.length < MIN_PRODUCTION_SECRET_LENGTH) {
    throw new EnvConfigurationError(
      variableName,
      `Environment variable '${variableName}' minimal harus ${MIN_PRODUCTION_SECRET_LENGTH} karakter di lingkungan produksi.`
    );
  }
  if (isPlaceholderSecret(value)) {
    throw new EnvConfigurationError(
      variableName,
      `Environment variable '${variableName}' tidak boleh menggunakan nilai placeholder/contoh di lingkungan produksi.`
    );
  }
  return value;
}

function deriveDomainKey(masterSecret: string, domain: string): Buffer {
  return crypto.createHmac("sha256", masterSecret).update(domain, "utf8").digest();
}

export function shouldUseSecureCookie(): boolean {
  const env = getServerEnv();
  return env.VERCEL === "1" || env.COOKIE_SECURE === "true";
}

export function getCheckoutMode(): "SIMULATED" | "LIVE" {
  return getServerEnv().ORCAPEDIA_CHECKOUT_MODE;
}

export function getCatalogueMode(): "DEMO" | "SANDBOX" | "LIVE" {
  return getServerEnv().ORCAPEDIA_CATALOGUE_MODE;
}

export function getHandoffEnv(): "DEMO" | "SANDBOX" | "LIVE" {
  return getServerEnv().ORCA_HANDOFF_ENV;
}

export function isAperdConversionCallbackEnabled(): boolean {
  return getServerEnv().APERD_CONVERSION_CALLBACK_ENABLED;
}

/**
 * Secret webhook konversi APERD (fail-closed: mengembalikan null bila belum valid).
 */
export function getAperdConversionWebhookSecret(): string | null {
  const env = getServerEnv();
  const secret = env.APERD_CONVERSION_WEBHOOK_SECRET;
  if (!secret) return null;
  if (
    env.NODE_ENV === "production" &&
    (secret.length < MIN_PRODUCTION_SECRET_LENGTH || isPlaceholderSecret(secret))
  ) {
    return null;
  }
  return secret;
}

/**
 * Secret penandatanganan JWT sesi (PB-03).
 * Produksi: wajib diset minimal 32 karakter non-placeholder (fail-closed).
 */
export function getJwtSecretValue(): string {
  const env = getServerEnv();
  if (env.NODE_ENV === "production") {
    return assertStrongProductionSecret("JWT_SECRET", env.JWT_SECRET);
  }
  return env.JWT_SECRET ?? DEV_ONLY_FALLBACKS.JWT_SECRET;
}

/**
 * Kunci AES-256-GCM (32 byte) untuk enkripsi instruksi pembayaran (PB-19).
 * - Mode LIVE: PAYMENT_INSTRUCTION_KEY wajib terpisah & kuat (fail-closed).
 * - Produksi SIMULATED: PAYMENT_INSTRUCTION_KEY kuat atau derivasi HMAC dari JWT_SECRET tervalidasi (tanpa hardcoded fallback).
 * - Non-produksi: PAYMENT_INSTRUCTION_KEY -> JWT_SECRET -> fallback dev lokal.
 */
export function getPaymentInstructionKeyMaterial(): Buffer {
  const env = getServerEnv();

  if (env.ORCAPEDIA_CHECKOUT_MODE === "LIVE") {
    const dedicated = assertStrongProductionSecret(
      "PAYMENT_INSTRUCTION_KEY",
      env.PAYMENT_INSTRUCTION_KEY
    );
    return crypto.createHash("sha256").update(dedicated, "utf8").digest();
  }

  if (env.NODE_ENV === "production") {
    if (env.PAYMENT_INSTRUCTION_KEY) {
      const strong = assertStrongProductionSecret(
        "PAYMENT_INSTRUCTION_KEY",
        env.PAYMENT_INSTRUCTION_KEY
      );
      return crypto.createHash("sha256").update(strong, "utf8").digest();
    }
    return deriveDomainKey(
      getJwtSecretValue(),
      "orcapedia:payment-instruction:v1"
    );
  }

  const seed =
    env.PAYMENT_INSTRUCTION_KEY ??
    env.JWT_SECRET ??
    DEV_ONLY_FALLBACKS.PAYMENT_INSTRUCTION_KEY;
  return crypto.createHash("sha256").update(seed, "utf8").digest();
}

/**
 * Secret HMAC-SHA256 webhook pembayaran (PB-19).
 * - PRODUCTION: fail-closed (null bila PAYMENT_WEBHOOK_SECRET_PROD belum diset/lemah/placeholder).
 * - DEMO di produksi: PAYMENT_WEBHOOK_SECRET_DEMO valid atau derivasi HMAC dari JWT_SECRET tervalidasi (tanpa literal publik).
 * - DEMO di non-produksi: PAYMENT_WEBHOOK_SECRET_DEMO atau fallback dev lokal.
 */
export function getPaymentWebhookSecret(environment: string): string | null {
  const env = getServerEnv();

  if (environment === "PRODUCTION") {
    const prodSecret = env.PAYMENT_WEBHOOK_SECRET_PROD;
    if (
      !prodSecret ||
      prodSecret.length < MIN_PRODUCTION_SECRET_LENGTH ||
      isPlaceholderSecret(prodSecret)
    ) {
      return null;
    }
    return prodSecret;
  }

  if (env.PAYMENT_WEBHOOK_SECRET_DEMO) {
    if (
      env.NODE_ENV === "production" &&
      (env.PAYMENT_WEBHOOK_SECRET_DEMO.length < 16 ||
        isPlaceholderSecret(env.PAYMENT_WEBHOOK_SECRET_DEMO))
    ) {
      return null;
    }
    return env.PAYMENT_WEBHOOK_SECRET_DEMO;
  }

  if (env.NODE_ENV === "production") {
    return deriveDomainKey(
      getJwtSecretValue(),
      "orcapedia:payment-webhook-demo:v1"
    ).toString("hex");
  }

  return DEV_ONLY_FALLBACKS.PAYMENT_WEBHOOK_SECRET_DEMO;
}

export function isPaymentWebhookSecretConfigured(environment: string): boolean {
  try {
    return Boolean(getPaymentWebhookSecret(environment));
  } catch {
    return false;
  }
}

/**
 * Kunci AES-256-GCM (32 byte) untuk enkripsi kode referral APERD (PB-29).
 * - Mode LIVE: REFERRAL_CODE_ENC_KEY wajib diset minimal 32 karakter non-placeholder (fail-closed).
 * - Produksi DEMO/SANDBOX: REFERRAL_CODE_ENC_KEY kuat atau derivasi HMAC dari JWT_SECRET tervalidasi (tanpa hardcoded fallback).
 * - Non-produksi: REFERRAL_CODE_ENC_KEY atau fallback dev lokal.
 */
export function getReferralEncKeyMaterial(): Buffer {
  const env = getServerEnv();

  if (env.ORCA_HANDOFF_ENV === "LIVE") {
    const liveKey = assertStrongProductionSecret(
      "REFERRAL_CODE_ENC_KEY",
      env.REFERRAL_CODE_ENC_KEY
    );
    return crypto.createHash("sha256").update(liveKey, "utf8").digest();
  }

  if (env.NODE_ENV === "production") {
    if (env.REFERRAL_CODE_ENC_KEY) {
      const strong = assertStrongProductionSecret(
        "REFERRAL_CODE_ENC_KEY",
        env.REFERRAL_CODE_ENC_KEY
      );
      return crypto.createHash("sha256").update(strong, "utf8").digest();
    }
    return deriveDomainKey(getJwtSecretValue(), "orcapedia:referral-enc-key:v1");
  }

  const devSeed =
    env.REFERRAL_CODE_ENC_KEY ?? DEV_ONLY_FALLBACKS.REFERRAL_CODE_ENC_KEY;
  return crypto.createHash("sha256").update(devSeed, "utf8").digest();
}
