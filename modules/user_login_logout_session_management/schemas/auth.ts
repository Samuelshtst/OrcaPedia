import { z } from "zod";

export const loginSchema = z.object({
  contact: z.string().trim().min(3, "Masukkan email atau nomor HP Anda."),
  password: z.string().min(1, "Masukkan kata sandi Anda."),
});
