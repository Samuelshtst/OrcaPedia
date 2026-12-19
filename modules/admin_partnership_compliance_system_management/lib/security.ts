import crypto from "crypto";

/**
 * Menghasilkan correlation ID singkat namun unik untuk setiap hasil aksi admin (AC-32).
 */
export function generateCorrelationId(): string {
  const hex = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `REQ-${hex}`;
}

/**
 * Masking email/nomor telepon agar PII tidak tampil penuh di UI operasional/audit.
 */
export function maskContact(value: string | null | undefined): string {
  if (!value) return "—";
  if (value.includes("@")) {
    const [local, domain] = value.split("@");
    const prefix = local.slice(0, Math.min(2, local.length));
    return `${prefix}•••@${domain}`;
  }
  if (value.length <= 5) return "•••";
  return `${value.slice(0, 3)}••••${value.slice(-2)}`;
}

const SECRET_KEY_PATTERNS = [
  /api[_-]?key/i,
  /secret/i,
  /password/i,
  /passwd/i,
  /private[_-]?key/i,
  /access[_-]?token/i,
  /refresh[_-]?token/i,
  /bearer/i,
  /credential/i,
  /auth[_-]?token/i,
  /webhook[_-]?secret/i,
  /client[_-]?secret/i,
  /dsn/i,
];

const SECRET_VALUE_PATTERNS = [
  /\bsk-[a-zA-Z0-9_-]{12,}/,
  /\bghp_[a-zA-Z0-9]{16,}/,
  /\bAKIA[0-9A-Z]{16}/,
  /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/i,
  /-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----/i,
  /postgres(?:ql)?:\/\/[^:]+:[^@]+@/i,
  /\bpk_live_[a-zA-Z0-9]{10,}/,
  /\bsk_live_[a-zA-Z0-9]{10,}/,
];

/**
 * Memeriksa apakah payload JSON konfigurasi mengandung indikasi rahasia/kredensial (AC-23).
 */
export function detectSecretInConfig(input: unknown): {
  hasSecret: boolean;
  reason?: string;
} {
  const seen = new Set<unknown>();

  function scan(val: unknown, path: string): string | null {
    if (val === null || val === undefined) return null;
    if (typeof val === "string") {
      for (const re of SECRET_VALUE_PATTERNS) {
        if (re.test(val)) {
          return `Nilai pada '${path}' tampak seperti kredensial/token rahasia.`;
        }
      }
      return null;
    }
    if (typeof val !== "object") return null;
    if (seen.has(val)) return null;
    seen.add(val);

    if (Array.isArray(val)) {
      for (let i = 0; i < val.length; i++) {
        const hit = scan(val[i], `${path}[${i}]`);
        if (hit) return hit;
      }
      return null;
    }

    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      for (const re of SECRET_KEY_PATTERNS) {
        if (re.test(k)) {
          return `Kunci '${k}' tampak seperti field rahasia/kredensial.`;
        }
      }
      const hit = scan(v, path ? `${path}.${k}` : k);
      if (hit) return hit;
    }
    return null;
  }

  const found = scan(input, "");
  return found ? { hasSecret: true, reason: found } : { hasSecret: false };
}

export function sha256Hex(content: string): string {
  return crypto.createHash("sha256").update(content).digest("hex");
}

const AUDIT_FORBIDDEN_FIELDS = new Set([
  "password",
  "passwordhash",
  "otp",
  "token",
  "secret",
  "apikey",
  "privatekey",
  "cookie",
  "authorization",
]);

/**
 * Membersihkan metadata audit agar tidak pernah menyimpan secret atau PII mentah.
 */
export function sanitizeAuditMetadata(
  raw?: Record<string, unknown> | null
): Record<string, unknown> | null {
  if (!raw) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    const lk = k.toLowerCase().replaceAll("_", "");
    if (
      AUDIT_FORBIDDEN_FIELDS.has(lk) ||
      lk.includes("password") ||
      lk.includes("secret") ||
      lk.includes("token")
    ) {
      out[k] = "•••";
      continue;
    }
    out[k] = v;
  }
  return out;
}
