import type { ContactType } from "@prisma/client";

export interface NormalizedContact {
  contactType: ContactType;
  contactValue: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const PHONE_DIGITS_REGEX = /^08\d{8,12}$/;

/**
 * Menormalisasi input kontak menjadi EMAIL (lowercase trim) atau PHONE (format 08...).
 */
export function normalizeContact(raw: string): NormalizedContact | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.includes("@")) {
    const lower = trimmed.toLowerCase();
    if (!EMAIL_REGEX.test(lower)) return null;
    return { contactType: "EMAIL", contactValue: lower };
  }

  let digits = trimmed.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+62")) {
    digits = `0${digits.slice(3)}`;
  } else if (digits.startsWith("62")) {
    digits = `0${digits.slice(2)}`;
  }

  if (!PHONE_DIGITS_REGEX.test(digits)) return null;
  return { contactType: "PHONE", contactValue: digits };
}

/**
 * Masking kontak aman untuk tampilan UI / step OTP (WF-02 & WF-04).
 */
export function maskContact(contactType: ContactType, contactValue: string): string {
  if (contactType === "EMAIL") {
    const [local, domain] = contactValue.split("@");
    if (!local || !domain) return "***";
    const prefix = local.slice(0, Math.min(2, local.length));
    return `${prefix}***@${domain}`;
  }
  if (contactValue.length <= 6) return "08***";
  return `${contactValue.slice(0, 4)}****${contactValue.slice(-3)}`;
}
