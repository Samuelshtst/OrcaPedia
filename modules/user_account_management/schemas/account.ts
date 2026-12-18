import { z } from "zod";

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(60, "Nama lengkap maksimal 60 karakter."),
});

export const requestContactChangeSchema = z.object({
  newContact: z.string().trim().min(5, "Masukkan email atau nomor HP baru yang valid."),
});

export const verifyContactChangeSchema = z.object({
  requestId: z.string().uuid("ID permintaan tidak valid."),
  otpCode: z.string().regex(/^\d{6}$/, "Kode OTP harus 6 digit angka."),
});

export const cancelContactChangeSchema = z.object({
  requestId: z.string().uuid("ID permintaan tidak valid."),
});

export const updateConsentSchema = z.object({
  accepted: z.boolean(),
  documentVersion: z.string().default("v1.0"),
});
