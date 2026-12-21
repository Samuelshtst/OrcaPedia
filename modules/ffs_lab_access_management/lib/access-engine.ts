import crypto from "crypto";
import type {
  BenefitAccessMode,
  FfsLabSession,
  FfsLabSessionStatus,
  FfsLabUsageEntryType,
  SubscriptionEnvironment,
  SubscriptionPackageCode,
  SubscriptionStatus,
} from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { recordAuditLog } from "@/shared/lib/audit";
import {
  assignFreeSubscription,
  getActiveSubscriptionEnvironment,
} from "@/modules/subscription_activation_lifecycle_management/lib/lifecycle-engine";
import { isWithinPeriodWindow } from "@/modules/subscription_activation_lifecycle_management/lib/calendar-month";
import {
  findSimulatedProductById,
  SIMULATED_FFS_PRODUCTS,
} from "../data/simulated-products";
import {
  ensureDemoFfsDataSeeded,
  resolveFfsProductById,
  resolveFfsProductCatalog,
  type UnifiedFfsProductDTO,
} from "@/modules/ffs_explorer_interactive_breakdown/lib/demo-ffs-bootstrap";
import type {
  FfsLabAccessEvaluationDTO,
  FfsLabAccessGateState,
  FfsLabContextResponse,
  FfsLabSessionDTO,
  FfsLabUsageLedgerEntryDTO,
} from "../types/ffs-lab-access";

export const FFS_LAB_IDLE_TIMEOUT_MINUTES = 30;
export const FFS_LAB_IDLE_TIMEOUT_MS = FFS_LAB_IDLE_TIMEOUT_MINUTES * 60 * 1000;

const PACKAGE_DISPLAY_NAME: Record<SubscriptionPackageCode, string> = {
  FREE: "Free",
  BASIC: "Basic",
  PLUS: "Plus",
  PREMIUM: "Premium",
};

const TERMINAL_STATUSES = new Set<FfsLabSessionStatus>([
  "COMPLETED",
  "EXPIRED",
  "FAILED",
  "REVOKED",
]);

function generateSessionNumber(): string {
  const num = crypto.randomInt(1000, 9999);
  const suffix = crypto.randomBytes(1).toString("hex").toUpperCase();
  return `FL-${num}${suffix}`;
}

function toSessionDTO(
  session: FfsLabSession,
  debited: boolean,
  now: Date,
  productLookup?: Map<string, UnifiedFfsProductDTO>
): FfsLabSessionDTO {
  const prod =
    productLookup?.get(session.productId) ??
    findSimulatedProductById(session.productId);
  let idleRemainingSeconds: number | null = null;
  if (session.sessionStatus === "ACTIVE" && session.lastActivityAt) {
    const elapsedMs = now.getTime() - session.lastActivityAt.getTime();
    idleRemainingSeconds = Math.max(
      0,
      Math.floor((FFS_LAB_IDLE_TIMEOUT_MS - elapsedMs) / 1000)
    );
  }

  return {
    id: session.id,
    sessionNumber: session.sessionNumber,
    productId: session.productId,
    productName: prod?.name ?? `Produk FFS (${session.productId})`,
    productCategory: prod?.category ?? "Reksa Dana",
    ffsSnapshotRef: session.ffsSnapshotRef,
    workspaceRef: session.workspaceRef,
    accessModeSnapshot: session.accessModeSnapshot,
    sessionLimitSnapshot: session.sessionLimitSnapshot,
    sessionStatus: session.sessionStatus,
    startRequestedAt: session.startRequestedAt.toISOString(),
    workspaceReadyAt: session.workspaceReadyAt
      ? session.workspaceReadyAt.toISOString()
      : null,
    lastActivityAt: session.lastActivityAt
      ? session.lastActivityAt.toISOString()
      : null,
    closedAt: session.closedAt ? session.closedAt.toISOString() : null,
    endReasonCode: session.endReasonCode,
    debited,
    environment: session.environment,
    idleRemainingSeconds,
  };
}

/**
 * Menutup sesi ACTIVE yang sudah melewati idle timeout 30 menit berdasarkan waktu server.
 * Dipanggil pada request path maupun worker agar keterlambatan worker tidak memperpanjang sesi (DT-21 §6.5).
 */
export async function expireIdleFfsLabSessions(params?: {
  userId?: string;
  environment?: SubscriptionEnvironment;
  now?: Date;
}): Promise<number> {
  const now = params?.now ?? new Date();
  const cutoff = new Date(now.getTime() - FFS_LAB_IDLE_TIMEOUT_MS);

  const staleSessions = await prisma.ffsLabSession.findMany({
    where: {
      ...(params?.userId ? { userId: params.userId } : {}),
      ...(params?.environment ? { environment: params.environment } : {}),
      sessionStatus: "ACTIVE",
      lastActivityAt: { lte: cutoff },
    },
    select: { id: true, userId: true, sessionNumber: true, environment: true },
  });

  if (staleSessions.length === 0) return 0;

  let expiredCount = 0;
  for (const s of staleSessions) {
    const updated = await prisma.ffsLabSession.updateMany({
      where: {
        id: s.id,
        sessionStatus: "ACTIVE",
      },
      data: {
        sessionStatus: "EXPIRED",
        closedAt: now,
        endReasonCode: "IDLE_TIMEOUT",
      },
    });
    if (updated.count > 0) {
      expiredCount += 1;
      await recordAuditLog({
        eventType: "FFS_LAB_SESSION_EXPIRED",
        moduleCode: "PB-21",
        actorUserId: s.userId,
        actorType: "SYSTEM",
        targetEntity: "ffs_lab_sessions",
        targetId: s.id,
        metadata: {
          sessionNumber: s.sessionNumber,
          reasonCode: "IDLE_TIMEOUT",
          environment: s.environment,
        },
      });
    }
  }

  return expiredCount;
}

/**
 * 9.1 EvaluateFfsLabAccess (DT-21)
 * Evaluasi fail-closed server-side dari PB-15 (benefit FFS_LAB) + PB-20 (user_subscriptions & subscription_periods)
 * + net usage dari ffs_lab_usage_ledger per subscription_period_id.
 */
export async function evaluateFfsLabAccess(params: {
  userId: string;
  environment?: SubscriptionEnvironment;
  now?: Date;
}): Promise<FfsLabAccessEvaluationDTO> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveSubscriptionEnvironment();

  const user = await prisma.user.findUnique({
    where: { id: params.userId },
    select: { id: true, accountStatus: true },
  });

  if (!user || user.accountStatus !== "ACTIVE") {
    return {
      allowed: false,
      gateState: "ANON",
      reasonCode: "ACCOUNT_NOT_ACTIVE",
      packageCode: null,
      packageName: "",
      packageVersionId: null,
      accessMode: "NO_ACCESS",
      subscriptionId: null,
      subscriptionStatus: null,
      subscriptionPeriodId: null,
      limitValue: null,
      limitUnit: null,
      sessionsUsed: 0,
      sessionsRemaining: null,
      periodStartsAt: null,
      periodEndsAt: null,
      environment,
      idleTimeoutMinutes: FFS_LAB_IDLE_TIMEOUT_MINUTES,
      evaluatedAt: now.toISOString(),
    };
  }

  let sub = await prisma.userSubscription.findFirst({
    where: {
      userId: params.userId,
      environment,
      endedAt: null,
    },
    include: {
      package: true,
      packageVersion: { include: { benefits: true } },
      periods: { orderBy: { periodSequence: "desc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!sub) {
    await assignFreeSubscription({ userId: params.userId, environment });
    sub = await prisma.userSubscription.findFirst({
      where: { userId: params.userId, environment, endedAt: null },
      include: {
        package: true,
        packageVersion: { include: { benefits: true } },
        periods: { orderBy: { periodSequence: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  if (!sub) {
    return {
      allowed: false,
      gateState: "ERROR",
      reasonCode: "SUBSCRIPTION_UNAVAILABLE",
      packageCode: null,
      packageName: "—",
      packageVersionId: null,
      accessMode: "NO_ACCESS",
      subscriptionId: null,
      subscriptionStatus: null,
      subscriptionPeriodId: null,
      limitValue: null,
      limitUnit: null,
      sessionsUsed: 0,
      sessionsRemaining: null,
      periodStartsAt: null,
      periodEndsAt: null,
      environment,
      idleTimeoutMinutes: FFS_LAB_IDLE_TIMEOUT_MINUTES,
      evaluatedAt: now.toISOString(),
    };
  }

  const pkgCode = sub.package.packageCode;
  const pkgName = PACKAGE_DISPLAY_NAME[pkgCode];
  const benefit = sub.packageVersion.benefits.find(
    (b) => b.benefitCode === "FFS_LAB"
  );
  const configuredAccessMode: BenefitAccessMode =
    benefit?.accessMode ?? "NO_ACCESS";

  // Free atau Basic: benefit FFS_LAB = NO_ACCESS
  if (
    sub.subscriptionKind === "FREE" ||
    configuredAccessMode === "NO_ACCESS"
  ) {
    return {
      allowed: false,
      gateState: "NO_ACCESS",
      reasonCode: "PACKAGE_NO_FFS_LAB_ACCESS",
      packageCode: pkgCode,
      packageName: pkgName,
      packageVersionId: sub.packageVersionId,
      accessMode: "NO_ACCESS",
      subscriptionId: sub.id,
      subscriptionStatus: sub.subscriptionStatus,
      subscriptionPeriodId: null,
      limitValue: null,
      limitUnit: null,
      sessionsUsed: 0,
      sessionsRemaining: null,
      periodStartsAt: null,
      periodEndsAt: null,
      environment,
      idleTimeoutMinutes: FFS_LAB_IDLE_TIMEOUT_MINUTES,
      evaluatedAt: now.toISOString(),
    };
  }

  // Subscription berbayar (Plus/Premium): wajib punya active period berdasarkan server timestamp (tidak ada grace period)
  const activePeriod =
    sub.periods.find(
      (p) =>
        p.periodStatus === "ACTIVE" &&
        isWithinPeriodWindow(now, p.startsAt, p.endsAt)
    ) ?? null;

  const latestPeriod = sub.periods[0] ?? null;

  if (sub.subscriptionStatus !== "ACTIVE" || !activePeriod) {
    let lastUsed = 0;
    if (latestPeriod) {
      const agg = await prisma.ffsLabUsageLedger.aggregate({
        where: {
          userId: params.userId,
          subscriptionPeriodId: latestPeriod.id,
          benefitCode: "FFS_LAB",
          environment,
        },
        _sum: { quantityDelta: true },
      });
      lastUsed = Math.max(0, agg._sum.quantityDelta ?? 0);
    }

    const effectiveSubStatus: SubscriptionStatus =
      sub.subscriptionStatus !== "ACTIVE" ? sub.subscriptionStatus : "EXPIRED";

    return {
      allowed: false,
      gateState: "EXPIRED",
      reasonCode:
        sub.subscriptionStatus === "SUSPENDED"
          ? "SUBSCRIPTION_SUSPENDED"
          : "SUBSCRIPTION_EXPIRED",
      packageCode: pkgCode,
      packageName: pkgName,
      packageVersionId: sub.packageVersionId,
      accessMode: "NO_ACCESS",
      subscriptionId: sub.id,
      subscriptionStatus: effectiveSubStatus,
      subscriptionPeriodId: null,
      limitValue:
        configuredAccessMode === "LIMITED" && benefit?.limitValue
          ? Number(benefit.limitValue)
          : null,
      limitUnit: benefit?.limitUnit ?? null,
      sessionsUsed: lastUsed,
      sessionsRemaining: configuredAccessMode === "LIMITED" ? 0 : null,
      periodStartsAt: latestPeriod ? latestPeriod.startsAt.toISOString() : null,
      periodEndsAt: latestPeriod ? latestPeriod.endsAt.toISOString() : null,
      environment,
      idleTimeoutMinutes: FFS_LAB_IDLE_TIMEOUT_MINUTES,
      evaluatedAt: now.toISOString(),
    };
  }

  // Premium (FULL): tanpa limit 3 sesi Plus
  if (configuredAccessMode === "FULL") {
    return {
      allowed: true,
      gateState: "ALLOWED_FULL",
      reasonCode: "ALLOWED_PREMIUM_FULL",
      packageCode: pkgCode,
      packageName: pkgName,
      packageVersionId: activePeriod.packageVersionId,
      accessMode: "FULL",
      subscriptionId: sub.id,
      subscriptionStatus: sub.subscriptionStatus,
      subscriptionPeriodId: activePeriod.id,
      limitValue: null,
      limitUnit: null,
      sessionsUsed: 0,
      sessionsRemaining: null,
      periodStartsAt: activePeriod.startsAt.toISOString(),
      periodEndsAt: activePeriod.endsAt.toISOString(),
      environment,
      idleTimeoutMinutes: FFS_LAB_IDLE_TIMEOUT_MINUTES,
      evaluatedAt: now.toISOString(),
    };
  }

  // Plus (LIMITED): hitung net usage dari ffs_lab_usage_ledger per subscription_period_id
  const limitValue = benefit?.limitValue ? Number(benefit.limitValue) : 3;
  const limitUnit = benefit?.limitUnit ?? "SESSION";

  const agg = await prisma.ffsLabUsageLedger.aggregate({
    where: {
      userId: params.userId,
      subscriptionPeriodId: activePeriod.id,
      benefitCode: "FFS_LAB",
      environment,
    },
    _sum: { quantityDelta: true },
  });

  const sessionsUsed = Math.max(0, agg._sum.quantityDelta ?? 0);
  const sessionsRemaining = Math.max(0, limitValue - sessionsUsed);
  const allowed = sessionsRemaining > 0;
  const gateState: FfsLabAccessGateState = allowed
    ? "ALLOWED_LIMITED"
    : "QUOTA_ZERO";

  return {
    allowed,
    gateState,
    reasonCode: allowed ? "ALLOWED_PLUS_LIMITED" : "QUOTA_EXHAUSTED",
    packageCode: pkgCode,
    packageName: pkgName,
    packageVersionId: activePeriod.packageVersionId,
    accessMode: "LIMITED",
    subscriptionId: sub.id,
    subscriptionStatus: sub.subscriptionStatus,
    subscriptionPeriodId: activePeriod.id,
    limitValue,
    limitUnit,
    sessionsUsed,
    sessionsRemaining,
    periodStartsAt: activePeriod.startsAt.toISOString(),
    periodEndsAt: activePeriod.endsAt.toISOString(),
    environment,
    idleTimeoutMinutes: FFS_LAB_IDLE_TIMEOUT_MINUTES,
    evaluatedAt: now.toISOString(),
  };
}

/**
 * 9.2 CreateFfsLabSession (DT-21)
 * Membuat session baru dengan status INITIALIZING.
 * Belum ada debit kuota pada tahap ini!
 */
export async function createFfsLabSession(params: {
  userId: string;
  productId: string;
  startIdempotencyKey?: string;
  requestCorrelationId?: string;
  environment?: SubscriptionEnvironment;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveSubscriptionEnvironment();
  const correlationId = params.requestCorrelationId ?? crypto.randomUUID();
  const idempotencyKey =
    params.startIdempotencyKey ?? `start:${params.userId}:${crypto.randomUUID()}`;

  // Auto-bootstrap data FFS & produk katalog DEMO bila belum tersedia
  if (environment === "DEMO") {
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });
  }

  // Validasi produk katalog terpadu (termasuk alias legacy prod-sim-*)
  const product = await resolveFfsProductById(params.productId, environment);
  if (!product || !product.isActive) {
    return {
      ok: false as const,
      statusCode: 400,
      reasonCode: "INVALID_PRODUCT",
      message: "Produk FFS yang dipilih tidak tersedia untuk FFS Lab.",
    };
  }
  const canonicalProductId = product.id;
  const productLookup = new Map<string, UnifiedFfsProductDTO>([
    [canonicalProductId, product],
  ]);

  // Expire idle sessions dulu
  await expireIdleFfsLabSessions({ userId: params.userId, environment, now });

  // Cek idempotency (userId, environment, startIdempotencyKey)
  const existingIdem = await prisma.ffsLabSession.findUnique({
    where: {
      userId_environment_startIdempotencyKey: {
        userId: params.userId,
        environment,
        startIdempotencyKey: idempotencyKey,
      },
    },
    include: { usageLedger: { where: { entryType: "SESSION_DEBIT" } } },
  });

  if (existingIdem) {
    return {
      ok: true as const,
      idempotentHit: true,
      session: toSessionDTO(
        existingIdem,
        existingIdem.usageLedger.length > 0,
        now,
        productLookup
      ),
    };
  }

  // Evaluasi entitlement server-side (fail-closed)
  const evaluation = await evaluateFfsLabAccess({
    userId: params.userId,
    environment,
    now,
  });

  if (
    !evaluation.allowed ||
    !evaluation.subscriptionId ||
    !evaluation.subscriptionPeriodId ||
    !evaluation.packageVersionId
  ) {
    await recordAuditLog({
      eventType: "FFS_LAB_ACCESS_DENIED",
      moduleCode: "PB-21",
      actorUserId: params.userId,
      actorType: "USER",
      targetEntity: "ffs_lab_sessions",
      result: "BLOCKED",
      correlationId,
      metadata: {
        reasonCode: evaluation.reasonCode,
        gateState: evaluation.gateState,
        packageCode: evaluation.packageCode,
        productId: params.productId,
        environment,
      },
    });

    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: evaluation.reasonCode,
      evaluation,
      message:
        evaluation.gateState === "QUOTA_ZERO"
          ? "Kuota sesi FFS Lab periode ini sudah habis."
          : evaluation.gateState === "EXPIRED"
            ? "Langganan Anda sudah berakhir. Perpanjang manual untuk melanjutkan."
            : "Paket Anda belum mencakup akses Orca FFS Lab.",
    };
  }

  const created = await prisma.ffsLabSession.create({
    data: {
      sessionNumber: generateSessionNumber(),
      userId: params.userId,
      subscriptionId: evaluation.subscriptionId,
      subscriptionPeriodId: evaluation.subscriptionPeriodId,
      packageVersionId: evaluation.packageVersionId,
      benefitCode: "FFS_LAB",
      accessModeSnapshot: evaluation.accessMode,
      sessionLimitSnapshot: evaluation.limitValue,
      sessionLimitUnitSnapshot: evaluation.limitUnit,
      productId: product.id,
      ffsSnapshotRef: product.snapshotRef,
      sessionStatus: "INITIALIZING",
      startIdempotencyKey: idempotencyKey,
      startRequestedAt: now,
      requestCorrelationId: correlationId,
      environment,
    },
  });

  await recordAuditLog({
    eventType: "FFS_LAB_SESSION_INITIALIZED",
    moduleCode: "PB-21",
    actorUserId: params.userId,
    actorType: "USER",
    targetEntity: "ffs_lab_sessions",
    targetId: created.id,
    correlationId,
    metadata: {
      sessionNumber: created.sessionNumber,
      productId: product.id,
      accessMode: evaluation.accessMode,
      environment,
    },
  });

  return {
    ok: true as const,
    idempotentHit: false,
    session: toSessionDTO(created, false, now, productLookup),
  };
}

/**
 * 9.3 MarkFfsLabWorkspaceReady (DT-21)
 * Transaksi atomik saat workspace READY:
 * - Idempoten via readyEventRef & debitDedupeKey
 * - Revalidasi entitlement PB-15/PB-20
 * - Untuk Plus (LIMITED): hitung net usage dalam transaksi; jika >= limit → FAILED QUOTA_EXHAUSTED tanpa debit;
 *   jika tersedia → insert 1 SESSION_DEBIT (+1) + update ACTIVE.
 * - Untuk Premium (FULL): update ACTIVE tanpa debit Plus.
 */
export async function markFfsLabWorkspaceReady(params: {
  sessionId: string;
  userId: string;
  readyEventRef?: string;
  workspaceRef?: string;
  ffsSnapshotRef?: string;
  simulateRaceExhaustQuota?: boolean;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const readyEventRef =
    params.readyEventRef ?? `ready:${params.sessionId}:default`;

  // Cek apakah readyEventRef sudah pernah diproses (idempotency dedupe)
  const byEventRef = await prisma.ffsLabSession.findUnique({
    where: { readyEventRef },
    include: { usageLedger: { where: { entryType: "SESSION_DEBIT" } } },
  });

  if (byEventRef) {
    if (byEventRef.userId !== params.userId) {
      return {
        ok: false as const,
        statusCode: 403,
        reasonCode: "FORBIDDEN_SESSION_OWNER",
        message: "Anda tidak memiliki izin mengakses sesi ini.",
      };
    }
    return {
      ok: true as const,
      idempotentHit: true,
      result: byEventRef.sessionStatus,
      reasonCode: "DUPLICATE_READY_IGNORED",
      session: toSessionDTO(byEventRef, byEventRef.usageLedger.length > 0, now),
      ledgerEntryId: byEventRef.usageLedger[0]?.id ?? null,
    };
  }

  const session = await prisma.ffsLabSession.findUnique({
    where: { id: params.sessionId },
    include: { usageLedger: { where: { entryType: "SESSION_DEBIT" } } },
  });

  if (!session) {
    return {
      ok: false as const,
      statusCode: 404,
      reasonCode: "SESSION_NOT_FOUND",
      message: "Sesi FFS Lab tidak ditemukan.",
    };
  }

  if (session.userId !== params.userId) {
    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "FORBIDDEN_SESSION_OWNER",
      message: "Anda tidak memiliki izin mengakses sesi ini.",
    };
  }

  // Jika sudah ACTIVE, anggap retry/duplicate READY idempoten — jangan debit ganda!
  if (session.sessionStatus === "ACTIVE") {
    return {
      ok: true as const,
      idempotentHit: true,
      result: "ACTIVE" as const,
      reasonCode: "DUPLICATE_READY_IGNORED",
      session: toSessionDTO(session, session.usageLedger.length > 0, now),
      ledgerEntryId: session.usageLedger[0]?.id ?? null,
    };
  }

  if (session.sessionStatus !== "INITIALIZING") {
    return {
      ok: false as const,
      statusCode: 409,
      reasonCode: "SESSION_NOT_INITIALIZING",
      message: `Sesi sudah berstatus ${session.sessionStatus} dan tidak dapat diaktifkan kembali.`,
    };
  }

  // Revalidasi entitlement PB-15/PB-20 sebelum commit
  const evaluation = await evaluateFfsLabAccess({
    userId: session.userId,
    environment: session.environment,
    now,
  });

  // Jika subscription berakhir / ditangguhkan / dicabut sebelum READY
  if (
    evaluation.gateState === "EXPIRED" ||
    evaluation.gateState === "NO_ACCESS" ||
    evaluation.gateState === "ANON" ||
    evaluation.gateState === "ERROR"
  ) {
    const revoked = await prisma.ffsLabSession.update({
      where: { id: session.id },
      data: {
        sessionStatus: "REVOKED",
        closedAt: now,
        endReasonCode:
          evaluation.gateState === "EXPIRED"
            ? "SUBSCRIPTION_EXPIRED"
            : evaluation.reasonCode,
      },
    });

    await recordAuditLog({
      eventType: "FFS_LAB_SESSION_REVOKED",
      moduleCode: "PB-21",
      actorUserId: session.userId,
      actorType: "SYSTEM",
      targetEntity: "ffs_lab_sessions",
      targetId: session.id,
      result: "BLOCKED",
      metadata: {
        sessionNumber: session.sessionNumber,
        reasonCode: revoked.endReasonCode,
        environment: session.environment,
      },
    });

    return {
      ok: true as const,
      idempotentHit: false,
      result: "REVOKED" as const,
      reasonCode: revoked.endReasonCode ?? "SUBSCRIPTION_EXPIRED",
      session: toSessionDTO(revoked, false, now),
      ledgerEntryId: null,
    };
  }

  const workspaceRef =
    params.workspaceRef ?? `ws-${session.sessionNumber.toLowerCase()}`;
  const ffsSnapshotRef = params.ffsSnapshotRef ?? session.ffsSnapshotRef;

  // Transaksi atomik: cek ulang state & kuota Plus, insert 1 SESSION_DEBIT + update ACTIVE
  const txResult = await prisma.$transaction(async (tx) => {
    const fresh = await tx.ffsLabSession.findUnique({
      where: { id: session.id },
      include: { usageLedger: { where: { entryType: "SESSION_DEBIT" } } },
    });

    if (!fresh) {
      return { kind: "NOT_FOUND" as const };
    }

    if (fresh.sessionStatus === "ACTIVE") {
      return {
        kind: "DUPLICATE" as const,
        session: fresh,
        ledgerEntryId: fresh.usageLedger[0]?.id ?? null,
      };
    }

    if (fresh.sessionStatus !== "INITIALIZING") {
      return { kind: "INVALID_STATE" as const, status: fresh.sessionStatus };
    }

    if (evaluation.accessMode === "LIMITED") {
      const limitValue = evaluation.limitValue ?? 3;

      // Khusus mode DEMO untuk menguji skenario race condition AC-17
      if (params.simulateRaceExhaustQuota && session.environment === "DEMO") {
        const failedRace = await tx.ffsLabSession.update({
          where: { id: fresh.id },
          data: {
            sessionStatus: "FAILED",
            closedAt: now,
            endReasonCode: "QUOTA_EXHAUSTED",
          },
        });
        return { kind: "QUOTA_EXHAUSTED" as const, session: failedRace };
      }

      const agg = await tx.ffsLabUsageLedger.aggregate({
        where: {
          userId: fresh.userId,
          subscriptionPeriodId: fresh.subscriptionPeriodId,
          benefitCode: "FFS_LAB",
          environment: fresh.environment,
        },
        _sum: { quantityDelta: true },
      });

      const currentUsed = Math.max(0, agg._sum.quantityDelta ?? 0);
      if (currentUsed >= limitValue) {
        const failed = await tx.ffsLabSession.update({
          where: { id: fresh.id },
          data: {
            sessionStatus: "FAILED",
            closedAt: now,
            endReasonCode: "QUOTA_EXHAUSTED",
          },
        });
        return { kind: "QUOTA_EXHAUSTED" as const, session: failed };
      }

      const ledgerEntry = await tx.ffsLabUsageLedger.create({
        data: {
          userId: fresh.userId,
          subscriptionId: fresh.subscriptionId,
          subscriptionPeriodId: fresh.subscriptionPeriodId,
          sessionId: fresh.id,
          packageVersionId: fresh.packageVersionId,
          benefitCode: "FFS_LAB",
          entryType: "SESSION_DEBIT",
          quantityDelta: 1,
          reasonCode: "WORKSPACE_READY",
          idempotencyKey: `debit:${fresh.id}:${readyEventRef}`,
          debitDedupeKey: `debit:${fresh.id}`,
          sourceEventRef: readyEventRef,
          environment: fresh.environment,
          createdAt: now,
        },
      });

      const activated = await tx.ffsLabSession.update({
        where: { id: fresh.id },
        data: {
          sessionStatus: "ACTIVE",
          readyEventRef,
          workspaceRef,
          ffsSnapshotRef,
          workspaceReadyAt: now,
          lastActivityAt: now,
        },
      });

      return {
        kind: "ACTIVATED" as const,
        session: activated,
        debited: true,
        ledgerEntryId: ledgerEntry.id,
      };
    }

    // Premium (FULL): tanpa debit kuota Plus, tetap catat session lifecycle ACTIVE
    const activated = await tx.ffsLabSession.update({
      where: { id: fresh.id },
      data: {
        sessionStatus: "ACTIVE",
        readyEventRef,
        workspaceRef,
        ffsSnapshotRef,
        workspaceReadyAt: now,
        lastActivityAt: now,
      },
    });

    return {
      kind: "ACTIVATED" as const,
      session: activated,
      debited: false,
      ledgerEntryId: null,
    };
  });

  if (txResult.kind === "NOT_FOUND") {
    return {
      ok: false as const,
      statusCode: 404,
      reasonCode: "SESSION_NOT_FOUND",
      message: "Sesi tidak ditemukan.",
    };
  }

  if (txResult.kind === "INVALID_STATE") {
    return {
      ok: false as const,
      statusCode: 409,
      reasonCode: "SESSION_NOT_INITIALIZING",
      message: `Sesi sudah berstatus ${txResult.status}.`,
    };
  }

  if (txResult.kind === "DUPLICATE") {
    return {
      ok: true as const,
      idempotentHit: true,
      result: "ACTIVE" as const,
      reasonCode: "DUPLICATE_READY_IGNORED",
      session: toSessionDTO(
        txResult.session,
        txResult.session.usageLedger.length > 0,
        now
      ),
      ledgerEntryId: txResult.ledgerEntryId,
    };
  }

  if (txResult.kind === "QUOTA_EXHAUSTED") {
    await recordAuditLog({
      eventType: "FFS_LAB_READY_REJECTED_QUOTA",
      moduleCode: "PB-21",
      actorUserId: session.userId,
      actorType: "SYSTEM",
      targetEntity: "ffs_lab_sessions",
      targetId: session.id,
      result: "BLOCKED",
      metadata: {
        sessionNumber: session.sessionNumber,
        reasonCode: "QUOTA_EXHAUSTED",
        environment: session.environment,
      },
    });

    return {
      ok: true as const,
      idempotentHit: false,
      result: "FAILED" as const,
      reasonCode: "QUOTA_EXHAUSTED",
      session: toSessionDTO(txResult.session, false, now),
      ledgerEntryId: null,
    };
  }

  await recordAuditLog({
    eventType: "FFS_LAB_SESSION_ACTIVATED",
    moduleCode: "PB-21",
    actorUserId: session.userId,
    actorType: "SYSTEM",
    targetEntity: "ffs_lab_sessions",
    targetId: session.id,
    metadata: {
      sessionNumber: session.sessionNumber,
      debited: txResult.debited,
      ledgerEntryId: txResult.ledgerEntryId,
      environment: session.environment,
    },
  });

  return {
    ok: true as const,
    idempotentHit: false,
    result: "ACTIVE" as const,
    reasonCode: "WORKSPACE_READY",
    session: toSessionDTO(txResult.session, txResult.debited, now),
    ledgerEntryId: txResult.ledgerEntryId,
  };
}

/**
 * Menandai sesi INITIALIZING sebagai FAILED (mis. gagal memuat FFS).
 * Tidak ada debit kuota (DT-21 §6.1).
 */
export async function markFfsLabSessionFailed(params: {
  sessionId: string;
  userId: string;
  reasonCode?: string;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const reasonCode = params.reasonCode ?? "LOAD_FAILED";

  const session = await prisma.ffsLabSession.findUnique({
    where: { id: params.sessionId },
  });

  if (!session) {
    return {
      ok: false as const,
      statusCode: 404,
      reasonCode: "SESSION_NOT_FOUND",
      message: "Sesi tidak ditemukan.",
    };
  }

  if (session.userId !== params.userId) {
    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "FORBIDDEN_SESSION_OWNER",
      message: "Anda tidak memiliki izin mengubah sesi ini.",
    };
  }

  if (session.sessionStatus !== "INITIALIZING") {
    return {
      ok: false as const,
      statusCode: 409,
      reasonCode: "SESSION_NOT_INITIALIZING",
      message: "Hanya sesi yang sedang disiapkan (INITIALIZING) yang dapat gagal dimuat.",
    };
  }

  const failed = await prisma.ffsLabSession.update({
    where: { id: session.id },
    data: {
      sessionStatus: "FAILED",
      closedAt: now,
      endReasonCode: reasonCode,
    },
  });

  await recordAuditLog({
    eventType: "FFS_LAB_SESSION_FAILED",
    moduleCode: "PB-21",
    actorUserId: session.userId,
    actorType: "SYSTEM",
    targetEntity: "ffs_lab_sessions",
    targetId: session.id,
    result: "FAILED",
    metadata: {
      sessionNumber: session.sessionNumber,
      reasonCode,
      environment: session.environment,
    },
  });

  return {
    ok: true as const,
    session: toSessionDTO(failed, false, now),
  };
}

/**
 * 9.4 TouchFfsLabSession (DT-21)
 * Memvalidasi owner, state, idle timeout 30 menit, dan revalidasi entitlement PB-20 (tanpa grace period).
 */
export async function touchFfsLabSession(params: {
  sessionId: string;
  userId: string;
  activityType?: "HEARTBEAT" | "HOTSPOT_INSPECT" | "RECONNECT";
  simulateIdleExpired?: boolean;
  simulateSubscriptionExpired?: boolean;
  now?: Date;
}) {
  const now = params.now ?? new Date();

  const session = await prisma.ffsLabSession.findUnique({
    where: { id: params.sessionId },
    include: { usageLedger: { where: { entryType: "SESSION_DEBIT" } } },
  });

  if (!session) {
    return {
      ok: false as const,
      statusCode: 404,
      reasonCode: "SESSION_NOT_FOUND",
      message: "Sesi tidak ditemukan.",
    };
  }

  if (session.userId !== params.userId) {
    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "FORBIDDEN_SESSION_OWNER",
      message: "Anda tidak memiliki izin mengakses sesi ini.",
    };
  }

  const debited = session.usageLedger.length > 0;

  if (session.sessionStatus !== "ACTIVE") {
    return {
      ok: false as const,
      statusCode: 409,
      reasonCode: `SESSION_${session.sessionStatus}`,
      session: toSessionDTO(session, debited, now),
      message: "Sesi tidak lagi aktif.",
    };
  }

  // 1. Cek idle timeout 30 menit berdasarkan server clock (atau simulasi DEMO)
  const lastAct = session.lastActivityAt ?? session.workspaceReadyAt ?? session.startRequestedAt;
  const isIdleExpired =
    (params.simulateIdleExpired && session.environment === "DEMO") ||
    now.getTime() - lastAct.getTime() >= FFS_LAB_IDLE_TIMEOUT_MS;

  if (isIdleExpired) {
    const expired = await prisma.ffsLabSession.update({
      where: { id: session.id },
      data: {
        sessionStatus: "EXPIRED",
        closedAt: now,
        endReasonCode: "IDLE_TIMEOUT",
      },
    });

    await recordAuditLog({
      eventType: "FFS_LAB_SESSION_EXPIRED",
      moduleCode: "PB-21",
      actorUserId: session.userId,
      actorType: "SYSTEM",
      targetEntity: "ffs_lab_sessions",
      targetId: session.id,
      metadata: {
        sessionNumber: session.sessionNumber,
        reasonCode: "IDLE_TIMEOUT",
        environment: session.environment,
      },
    });

    return {
      ok: false as const,
      statusCode: 410,
      reasonCode: "IDLE_TIMEOUT",
      session: toSessionDTO(expired, debited, now),
      message:
        "Sesi berakhir karena 30 menit tanpa aktivitas. Mulai workspace baru untuk melanjutkan.",
    };
  }

  // 2. Revalidasi entitlement PB-20 (tanpa grace period — DT-21 §6.6)
  const evaluation = await evaluateFfsLabAccess({
    userId: session.userId,
    environment: session.environment,
    now,
  });

  const isSubscriptionInvalid =
    (params.simulateSubscriptionExpired && session.environment === "DEMO") ||
    evaluation.gateState === "EXPIRED" ||
    evaluation.gateState === "NO_ACCESS" ||
    evaluation.gateState === "ANON" ||
    evaluation.gateState === "ERROR" ||
    evaluation.subscriptionPeriodId !== session.subscriptionPeriodId;

  if (isSubscriptionInvalid) {
    const isPlanUpgraded =
      !(params.simulateSubscriptionExpired && session.environment === "DEMO") &&
      evaluation.allowed &&
      evaluation.subscriptionPeriodId !== session.subscriptionPeriodId;

    if (isPlanUpgraded) {
      const closed = await prisma.ffsLabSession.update({
        where: { id: session.id },
        data: {
          sessionStatus: "COMPLETED",
          closedAt: now,
          endReasonCode: "PLAN_UPGRADED",
        },
      });

      await recordAuditLog({
        eventType: "FFS_LAB_SESSION_CLOSED",
        moduleCode: "PB-21",
        actorUserId: session.userId,
        actorType: "SYSTEM",
        targetEntity: "ffs_lab_sessions",
        targetId: session.id,
        result: "SUCCESS",
        metadata: {
          sessionNumber: session.sessionNumber,
          reasonCode: "PLAN_UPGRADED",
          environment: session.environment,
        },
      });

      return {
        ok: false as const,
        statusCode: 409,
        reasonCode: "PLAN_UPGRADED",
        session: toSessionDTO(closed, debited, now),
        message:
          "Paket langganan Anda telah diperbarui. Silakan buka workspace baru dengan akses terbaru Anda.",
      };
    }

    const revoked = await prisma.ffsLabSession.update({
      where: { id: session.id },
      data: {
        sessionStatus: "REVOKED",
        closedAt: now,
        endReasonCode: "SUBSCRIPTION_EXPIRED",
      },
    });

    await recordAuditLog({
      eventType: "FFS_LAB_SESSION_REVOKED",
      moduleCode: "PB-21",
      actorUserId: session.userId,
      actorType: "SYSTEM",
      targetEntity: "ffs_lab_sessions",
      targetId: session.id,
      result: "BLOCKED",
      metadata: {
        sessionNumber: session.sessionNumber,
        reasonCode: "SUBSCRIPTION_EXPIRED",
        environment: session.environment,
      },
    });

    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "SUBSCRIPTION_EXPIRED",
      session: toSessionDTO(revoked, debited, now),
      message:
        "Akses dicabut karena langganan berakhir. Tidak ada masa tenggang pada FFS Lab.",
    };
  }

  // 3. Perbarui lastActivityAt dengan timestamp server
  const updated = await prisma.ffsLabSession.update({
    where: { id: session.id },
    data: { lastActivityAt: now },
  });

  return {
    ok: true as const,
    activityType: params.activityType ?? "HEARTBEAT",
    session: toSessionDTO(updated, debited, now),
  };
}

/**
 * 9.4 CloseFfsLabSession (DT-21)
 * Menutup sesi secara manual (COMPLETED). Tidak mengembalikan kuota yang sudah terpakai.
 */
export async function closeFfsLabSession(params: {
  sessionId: string;
  userId: string;
  reasonCode?: string;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const reasonCode = params.reasonCode ?? "USER_CLOSED";

  const session = await prisma.ffsLabSession.findUnique({
    where: { id: params.sessionId },
    include: { usageLedger: { where: { entryType: "SESSION_DEBIT" } } },
  });

  if (!session) {
    return {
      ok: false as const,
      statusCode: 404,
      reasonCode: "SESSION_NOT_FOUND",
      message: "Sesi tidak ditemukan.",
    };
  }

  if (session.userId !== params.userId) {
    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "FORBIDDEN_SESSION_OWNER",
      message: "Anda tidak memiliki izin menutup sesi ini.",
    };
  }

  const debited = session.usageLedger.length > 0;

  if (TERMINAL_STATUSES.has(session.sessionStatus)) {
    return {
      ok: true as const,
      alreadyClosed: true,
      session: toSessionDTO(session, debited, now),
    };
  }

  const nextStatus: FfsLabSessionStatus =
    session.sessionStatus === "INITIALIZING" ? "FAILED" : "COMPLETED";

  const closed = await prisma.ffsLabSession.update({
    where: { id: session.id },
    data: {
      sessionStatus: nextStatus,
      closedAt: now,
      endReasonCode: reasonCode,
    },
  });

  await recordAuditLog({
    eventType: "FFS_LAB_SESSION_CLOSED",
    moduleCode: "PB-21",
    actorUserId: session.userId,
    actorType: "USER",
    targetEntity: "ffs_lab_sessions",
    targetId: session.id,
    metadata: {
      sessionNumber: session.sessionNumber,
      nextStatus,
      reasonCode,
      debited,
      environment: session.environment,
    },
  });

  return {
    ok: true as const,
    alreadyClosed: false,
    session: toSessionDTO(closed, debited, now),
  };
}

/**
 * 9.5 AdjustFfsLabUsage (DT-21)
 * Khusus Admin/Payment Ops: menambah entry kompensasi append-only (SESSION_REVERSAL / ADMIN_ADJUSTMENT).
 * Tidak pernah mengubah atau menghapus baris ledger lama, serta menjaga saldo net usage >= 0.
 */
export async function adjustFfsLabUsage(params: {
  sessionId: string;
  actorUserId: string;
  approvedByUserId?: string;
  approvalRef: string;
  entryType: Extract<FfsLabUsageEntryType, "SESSION_REVERSAL" | "ADMIN_ADJUSTMENT">;
  quantityDelta: number;
  reasonCode: string;
  idempotencyKey?: string;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const idempotencyKey =
    params.idempotencyKey ??
    `adj:${params.sessionId}:${params.entryType}:${params.approvalRef}`;

  const existing = await prisma.ffsLabUsageLedger.findUnique({
    where: { idempotencyKey },
  });
  if (existing) {
    return {
      ok: true as const,
      idempotentHit: true,
      entry: existing,
    };
  }

  const session = await prisma.ffsLabSession.findUnique({
    where: { id: params.sessionId },
    include: { usageLedger: true },
  });

  if (!session) {
    return {
      ok: false as const,
      statusCode: 404,
      reasonCode: "SESSION_NOT_FOUND",
      message: "Sesi tidak ditemukan.",
    };
  }

  if (params.entryType === "SESSION_REVERSAL") {
    const hasDebit = session.usageLedger.some(
      (e) => e.entryType === "SESSION_DEBIT"
    );
    if (!hasDebit) {
      return {
        ok: false as const,
        statusCode: 400,
        reasonCode: "NO_DEBIT_TO_REVERSE",
        message: "Sesi ini tidak memiliki debit kuota untuk direversal.",
      };
    }
    if (params.quantityDelta >= 0) {
      return {
        ok: false as const,
        statusCode: 400,
        reasonCode: "INVALID_REVERSAL_DELTA",
        message: "SESSION_REVERSAL wajib memiliki quantityDelta negatif (-1).",
      };
    }
  }

  const txRes = await prisma.$transaction(async (tx) => {
    const agg = await tx.ffsLabUsageLedger.aggregate({
      where: {
        userId: session.userId,
        subscriptionPeriodId: session.subscriptionPeriodId,
        benefitCode: "FFS_LAB",
        environment: session.environment,
      },
      _sum: { quantityDelta: true },
    });

    const currentNet = agg._sum.quantityDelta ?? 0;
    if (currentNet + params.quantityDelta < 0) {
      return { ok: false as const, reasonCode: "NEGATIVE_USAGE_NOT_ALLOWED" };
    }

    const entry = await tx.ffsLabUsageLedger.create({
      data: {
        userId: session.userId,
        subscriptionId: session.subscriptionId,
        subscriptionPeriodId: session.subscriptionPeriodId,
        sessionId: session.id,
        packageVersionId: session.packageVersionId,
        benefitCode: "FFS_LAB",
        entryType: params.entryType,
        quantityDelta: params.quantityDelta,
        reasonCode: params.reasonCode,
        idempotencyKey,
        actorUserId: params.actorUserId,
        approvedByUserId: params.approvedByUserId ?? null,
        approvalRef: params.approvalRef,
        environment: session.environment,
        createdAt: now,
      },
    });

    return { ok: true as const, entry };
  });

  if (!txRes.ok) {
    return {
      ok: false as const,
      statusCode: 400,
      reasonCode: txRes.reasonCode,
      message: "Penyesuaian ditolak karena akan menghasilkan pemakaian kuota negatif.",
    };
  }

  await recordAuditLog({
    eventType: "FFS_LAB_USAGE_ADJUSTED",
    moduleCode: "PB-21",
    actorUserId: params.actorUserId,
    actorType: "ADMIN",
    targetEntity: "ffs_lab_usage_ledger",
    targetId: txRes.entry.id,
    metadata: {
      sessionId: session.id,
      sessionNumber: session.sessionNumber,
      entryType: params.entryType,
      quantityDelta: params.quantityDelta,
      reasonCode: params.reasonCode,
      approvalRef: params.approvalRef,
      environment: session.environment,
    },
  });

  return {
    ok: true as const,
    idempotentHit: false,
    entry: txRes.entry,
  };
}

/**
 * Mengambil seluruh konteks FFS Lab untuk user terautentikasi:
 * evaluation + activeSession (INITIALIZING/ACTIVE) + riwayat sesi + ledger kuota.
 */
export async function getFfsLabUserContext(params: {
  user: { id: string; fullName: string; role: string };
  environment?: SubscriptionEnvironment;
  now?: Date;
}): Promise<FfsLabContextResponse> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveSubscriptionEnvironment();

  if (environment === "DEMO") {
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });
  }

  await expireIdleFfsLabSessions({ userId: params.user.id, environment, now });

  const [evaluation, catalogProducts] = await Promise.all([
    evaluateFfsLabAccess({
      userId: params.user.id,
      environment,
      now,
    }),
    resolveFfsProductCatalog(environment),
  ]);

  const productLookup = new Map<string, UnifiedFfsProductDTO>(
    catalogProducts.map((p) => [p.id, p])
  );

  const [rawSessions, rawLedger] = await Promise.all([
    prisma.ffsLabSession.findMany({
      where: { userId: params.user.id, environment },
      include: { usageLedger: { where: { entryType: "SESSION_DEBIT" } } },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.ffsLabUsageLedger.findMany({
      where: {
        userId: params.user.id,
        environment,
        ...(evaluation.subscriptionPeriodId
          ? { subscriptionPeriodId: evaluation.subscriptionPeriodId }
          : {}),
      },
      include: { session: { select: { sessionNumber: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const sessions = rawSessions.map((s) =>
    toSessionDTO(s, s.usageLedger.length > 0, now, productLookup)
  );

  const activeSession =
    sessions.find(
      (s) => s.sessionStatus === "ACTIVE" || s.sessionStatus === "INITIALIZING"
    ) ?? null;

  const usageLedger: FfsLabUsageLedgerEntryDTO[] = rawLedger.map((e) => ({
    id: e.id,
    sessionId: e.sessionId,
    sessionNumber: e.session.sessionNumber,
    entryType: e.entryType,
    quantityDelta: e.quantityDelta,
    reasonCode: e.reasonCode,
    sourceEventRef: e.sourceEventRef,
    approvalRef: e.approvalRef,
    environment: e.environment,
    createdAt: e.createdAt.toISOString(),
  }));

  return {
    ok: true,
    isDemoMode: environment !== "LIVE",
    environment,
    user: {
      id: params.user.id,
      fullName: params.user.fullName,
      role: params.user.role,
    },
    evaluation,
    activeSession,
    sessions,
    usageLedger,
    products:
      catalogProducts.length > 0 ? catalogProducts : SIMULATED_FFS_PRODUCTS,
  };
}
