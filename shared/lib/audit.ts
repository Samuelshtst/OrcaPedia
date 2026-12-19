import crypto from "crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export interface AuditLogInput {
  eventType: string;
  moduleCode: string;
  actorUserId?: string | null;
  actorType?: "USER" | "ADMIN" | "SYSTEM" | "PROVIDER" | "REVIEWER" | "INTEGRATION";
  targetEntity?: string | null;
  targetId?: string | null;
  result?: "SUCCESS" | "FAILED" | "BLOCKED" | "DENIED" | "PENDING";
  correlationId?: string | null;
  requestId?: string | null;
  reasonCode?: string | null;
  changeSummary?: string | null;
  metadata?: Record<string, unknown>;
}

const FORBIDDEN_KEYS = new Set([
  "password",
  "passwordHash",
  "otp",
  "otpCode",
  "token",
  "secret",
  "apiKey",
  "api_key",
  "privateKey",
  "private_key",
  "accessToken",
  "refreshToken",
  "rawAnswer",
  "answers",
  "cookie",
  "authorization",
]);

function sanitizeMetadata(
  raw?: Record<string, unknown>
): Prisma.InputJsonValue | undefined {
  if (!raw) return undefined;
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    const lk = k.toLowerCase();
    if (
      FORBIDDEN_KEYS.has(k) ||
      lk.includes("password") ||
      lk.includes("secret") ||
      lk.includes("token") ||
      lk.includes("apikey") ||
      lk.includes("api_key") ||
      lk.includes("privatekey")
    ) {
      continue;
    }
    clean[k] = v;
  }
  return clean as Prisma.InputJsonValue;
}

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        eventType: input.eventType,
        moduleCode: input.moduleCode,
        actorUserId: input.actorUserId ?? null,
        actorType: input.actorType ?? "USER",
        targetEntity: input.targetEntity ?? null,
        targetId: input.targetId ?? null,
        result: input.result ?? "SUCCESS",
        correlationId: input.correlationId ?? crypto.randomUUID(),
        requestId: input.requestId ?? null,
        reasonCode: input.reasonCode ?? null,
        changeSummary: input.changeSummary ?? null,
        metadata: sanitizeMetadata(input.metadata),
      },
    });
  } catch {
    // Audit logging tidak boleh membocorkan detail error internal ke caller
  }
}
