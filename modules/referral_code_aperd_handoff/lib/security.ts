import crypto from "crypto";

const ALLOWED_DEST_HOSTS = new Set([
  "simulasi.orcapedia.id",
  "demo-partner.orcapedia.id",
]);

const ALLOWED_APP_SCHEMES = new Set(["aperd-demo"]);

const ALLOWED_PLACEHOLDERS = new Set(["click_ref", "product_ref"]);

function getReferralEncKey(): Buffer {
  const secret =
    process.env.REFERRAL_CODE_ENC_KEY ?? "orcapedia-demo-referral-key-v1";
  return crypto.createHash("sha256").update(secret).digest();
}

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

export function generatePublicHandoffRef(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `HND-${datePart}-${rand}`;
}

export function generateRedirectNonce(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(24).toString("base64url");
  return { raw, hash: sha256Hex(raw) };
}

export function buildIdempotencyScopeKey(parts: {
  idempotencyKey: string;
  userId: string | null;
  productId: string;
  aperdId: string;
  environment: string;
  dataMode: string;
}): string {
  const raw = [
    parts.idempotencyKey,
    parts.userId ?? "ANON",
    parts.productId,
    parts.aperdId,
    parts.environment,
    parts.dataMode,
  ].join("|");
  return sha256Hex(raw);
}

export function decryptReferralCode(ciphertext: string | null): string | null {
  if (!ciphertext) return null;
  try {
    const parts = ciphertext.split(":");
    if (parts.length !== 4 || parts[0] !== "v1") return null;
    const iv = Buffer.from(parts[1], "base64url");
    const tag = Buffer.from(parts[2], "base64url");
    const encrypted = Buffer.from(parts[3], "base64url");
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      getReferralEncKey(),
      iv
    );
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

export function renderSafeDestinationTemplate(
  template: string,
  values: { click_ref: string; product_ref: string },
  options: {
    expectedHost?: string | null;
    allowedAppScheme?: string | null;
  }
): { url: string; host: string; scheme: string } {
  // Pastikan semua placeholder berasal dari allowlist (cegah injection)
  const foundPlaceholders = Array.from(template.matchAll(/\{([a-zA-Z0-9_]+)\}/g));
  for (const match of foundPlaceholders) {
    const key = match[1];
    if (!ALLOWED_PLACEHOLDERS.has(key)) {
      throw new Error(`DISALLOWED_TEMPLATE_PLACEHOLDER:${key}`);
    }
  }

  const interpolated = template
    .replaceAll("{click_ref}", encodeURIComponent(values.click_ref))
    .replaceAll("{product_ref}", encodeURIComponent(values.product_ref));

  let parsed: URL;
  try {
    parsed = new URL(interpolated);
  } catch {
    throw new Error("INVALID_DESTINATION_URL");
  }

  const scheme = parsed.protocol.replace(":", "").toLowerCase();

  if (scheme === "https") {
    const host = parsed.hostname.toLowerCase();
    const expected = options.expectedHost?.toLowerCase() ?? null;
    if (expected && host !== expected) {
      throw new Error("DESTINATION_HOST_MISMATCH");
    }
    if (!ALLOWED_DEST_HOSTS.has(host)) {
      throw new Error("DESTINATION_HOST_NOT_ALLOWLISTED");
    }
    if (parsed.username || parsed.password) {
      throw new Error("DESTINATION_CREDENTIALS_FORBIDDEN");
    }
    return { url: parsed.toString(), host, scheme };
  }

  if (
    options.allowedAppScheme &&
    scheme === options.allowedAppScheme.toLowerCase() &&
    ALLOWED_APP_SCHEMES.has(scheme)
  ) {
    return {
      url: parsed.toString(),
      host: parsed.hostname.toLowerCase() || scheme,
      scheme,
    };
  }

  throw new Error("DISALLOWED_DESTINATION_SCHEME");
}

export function verifyWebhookSignature(options: {
  rawBody: string;
  signatureHeader: string | null;
  timestampHeader: string | null;
  secret: string;
  maxSkewSeconds?: number;
}): { ok: boolean; reasonCode: string } {
  const { rawBody, signatureHeader, timestampHeader, secret } = options;
  const maxSkew = options.maxSkewSeconds ?? 300;

  if (!signatureHeader || !timestampHeader) {
    return { ok: false, reasonCode: "MISSING_SIGNATURE_HEADERS" };
  }

  const ts = Number(timestampHeader);
  if (!Number.isFinite(ts)) {
    return { ok: false, reasonCode: "INVALID_TIMESTAMP" };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - ts) > maxSkew) {
    return { ok: false, reasonCode: "TIMESTAMP_OUT_OF_TOLERANCE" };
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestampHeader}.${rawBody}`, "utf8")
    .digest("hex");

  const provided = signatureHeader.replace(/^sha256=/, "").trim();
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(provided, "hex");
  if (a.length === 0 || a.length !== b.length) {
    return { ok: false, reasonCode: "INVALID_SIGNATURE" };
  }

  return crypto.timingSafeEqual(a, b)
    ? { ok: true, reasonCode: "SIGNATURE_VERIFIED" }
    : { ok: false, reasonCode: "INVALID_SIGNATURE" };
}
