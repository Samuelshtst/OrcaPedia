import { z } from "zod";

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(60, "Nama lengkap maksimal 60 karakter."),
  contact: z.string().trim().min(5, "Masukkan email atau nomor HP yang valid."),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .regex(/[A-Z]/, "Kata sandi harus mengandung minimal 1 huruf besar.")
    .regex(/[a-z]/, "Kata sandi harus mengandung minimal 1 huruf kecil.")
    .regex(/[0-9]/, "Kata sandi harus mengandung minimal 1 angka."),
  acceptTerms: z.literal(true, {
    message: "Anda perlu menyetujui Syarat Penggunaan.",
  }),
  acceptPrivacy: z.literal(true, {
    message: "Anda perlu menyetujui Pemberitahuan Privasi.",
  }),
  documentVersion: z.string().default("v1.0"),
});

export const verifyRegistrationOtpSchema = z.object({
  challengeId: z.string().uuid("ID verifikasi tidak valid."),
  otpCode: z.string().regex(/^\d{6}$/, "Kode OTP harus terdiri dari 6 digit angka."),
});

export const resendRegistrationOtpSchema = z.object({
  userId: z.string().uuid("ID akun tidak valid."),
});
