import crypto from "crypto";
import {
  EnvConfigurationError,
  getPaymentInstructionKeyMaterial,
  getPaymentWebhookSecret,
} from "@/shared/lib/env";

const SENSITIVE_KEY_PATTERN =
  /(pin|otp|cvv|pan|password|secret|token|bearer|authorization|private_?key|raw_?body)/i;

function getEncryptionKey(): Buffer {
  return getPaymentInstructionKeyMaterial();
}

function buildWebhookCanonical(params: {
  environment: string;
  providerCode: string;
  merchantReference: string;
  providerPaymentReference: string;
  amount: number;
  currencyCode: string;
  providerRawStatus: string;
}): string {
  return [
    params.providerCode,
    params.environment,
    params.merchantReference,
    params.providerPaymentReference,
    String(params.amount),
    params.currencyCode.toUpperCase(),
    params.providerRawStatus.toUpperCase(),
  ].join("|");
}

/**
 * Enkripsi AES-256-GCM at-rest untuk instruksi pembayaran sensitif (VA / QR payload).
 * Format: v1:<ivHex>:<authTagHex>:<cipherHex>
 */
export function encryptInstructionValue(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptInstructionValue(ciphertext: string | null): string | null {
  if (!ciphertext) return null;
  const encryptionKey = getEncryptionKey();
  try {
    const parts = ciphertext.split(":");
    if (parts.length !== 4 || parts[0] !== "v1") return null;
    const iv = Buffer.from(parts[1], "hex");
    const authTag = Buffer.from(parts[2], "hex");
    const data = Buffer.from(parts[3], "hex");
    const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

export function computeRequestFingerprint(params: {
  orderId: string;
  paymentMethodId: string;
  amount: number;
  currencyCode: string;
  environment: string;
}): string {
  const canonical = JSON.stringify({
    orderId: params.orderId,
    paymentMethodId: params.paymentMethodId,
    amount: params.amount,
    currencyCode: params.currencyCode.toUpperCase(),
    environment: params.environment,
  });
  return sha256Hex(canonical);
}

export function computeWebhookSignature(params: {
  environment: string;
  providerCode: string;
  merchantReference: string;
  providerPaymentReference: string;
  amount: number;
  currencyCode: string;
  providerRawStatus: string;
}): string {
  const secret = getPaymentWebhookSecret(params.environment);
  if (!secret) {
    const varName =
      params.environment === "PRODUCTION"
        ? "PAYMENT_WEBHOOK_SECRET_PROD"
        : "PAYMENT_WEBHOOK_SECRET_DEMO";
    throw new EnvConfigurationError(
      varName,
      `Secret webhook pembayaran '${varName}' belum dikonfigurasi dengan valid untuk lingkungan ${params.environment}.`
    );
  }
  const canonical = buildWebhookCanonical(params);
  return crypto.createHmac("sha256", secret).update(canonical).digest("hex");
}

export function verifyWebhookSignature(
  params: {
    environment: string;
    providerCode: string;
    merchantReference: string;
    providerPaymentReference: string;
    amount: number;
    currencyCode: string;
    providerRawStatus: string;
  },
  providedSignature: string
): boolean {
  let secret: string | null;
  try {
    secret = getPaymentWebhookSecret(params.environment);
  } catch {
    return false;
  }
  if (!secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(buildWebhookCanonical(params))
    .digest("hex");
  try {
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(providedSignature, "hex");
    if (a.length === 0 || a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function maskReference(value: string): string {
  const cleaned = value.replace(/\s+/g, "");
  if (cleaned.length <= 8) return "****";
  return `${cleaned.slice(0, 4)} **** ${cleaned.slice(-4)}`;
}

/**
 * Sanitasi ringkasan event provider (allowlist, tanpa secret/PIN/OTP/raw body).
 */
export function sanitizeEventSummary(
  input: Record<string, unknown>
): Record<string, string | number | boolean | null> {
  const safe: Record<string, string | number | boolean | null> = {};
  for (const [k, v] of Object.entries(input)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) continue;
    if (
      typeof v === "string" ||
      typeof v === "number" ||
      typeof v === "boolean" ||
      v === null
    ) {
      safe[k] = v;
    }
  }
  return safe;
}
