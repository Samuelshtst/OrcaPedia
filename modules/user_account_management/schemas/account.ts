import { z } from "zod";

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .refine(
      (v) =>
        v.length >= 2 &&
        v.length <= 60 &&
        /\p{L}/u.test(v) &&
        /^[\p{L}\s.'-]+$/u.test(v),
      {
        message: "Nama lengkap wajib diisi (2–60 huruf).",
      }
    ),
});

export const requestContactChangeSchema = z.object({
  newContact: z.string().trim().min(5, "Masukkan email atau nomor HP baru yang valid."),
});

export const verifyContactChangeSchema = z.object({
  requestId: z.string().uuid("ID permintaan tidak valid."),
  otpCode: z.string().regex(/^\d{6}$/, "Kode OTP harus 6 digit angka."),
});

export const resendContactChangeSchema = z.object({
  requestId: z.string().uuid("ID permintaan tidak valid."),
});

export const cancelContactChangeSchema = z.object({
  requestId: z.string().uuid("ID permintaan tidak valid."),
});

export const updateConsentSchema = z.object({
  accepted: z.boolean(),
  documentVersion: z.string().default("v1.0"),
});
