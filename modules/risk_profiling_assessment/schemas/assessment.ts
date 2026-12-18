import { z } from "zod";

export const saveAnswerSchema = z.object({
  attemptId: z.string().uuid("ID asesmen tidak valid."),
  questionId: z.string().uuid("ID pertanyaan tidak valid."),
  selectedOptionId: z.string().uuid("ID opsi tidak valid."),
});

export const submitAttemptSchema = z.object({
  attemptId: z.string().uuid("ID asesmen tidak valid."),
});
