import crypto from "crypto";
import type {
  BenefitAccessMode,
  Prisma,
  SubscriptionBenefitCode,
  SubscriptionEnvironment,
  SubscriptionPackageCode,
  SubscriptionStatus,
} from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { recordAuditLog } from "@/shared/lib/audit";
import { getCheckoutMode } from "@/shared/lib/env";
import {
  addCalendarMonthsUtc,
  computeDaysRemaining,
  isWithinPeriodWindow,
} from "./calendar-month";
import type { EntitlementEvaluationDTO } from "../types/subscription-lifecycle";

const PLUS_MONTHLY_CREDIT_GRANT = 3;
const EXPIRING_SOON_DAYS = 7;

export interface ActiveSubscriptionSnapshot {
  subscriptionId: string;
  subscriptionNumber: string;
  packageCode: SubscriptionPackageCode;
  effectivePackageCode: SubscriptionPackageCode;
  packageName: string;
  subscriptionKind: "FREE" | "PAID";
  subscriptionStatus: SubscriptionStatus;
  effectiveStatus:
    | "ACTIVE"
    | "EXPIRING_SOON"
    | "EXPIRED"
    | "SUSPENDED"
    | "CANCELLED"
    | "TERMINATED";
  isPaidActive: boolean;
  activePeriod: {
    id: string;
    startsAt: string;
    endsAt: string;
  } | null;
  level2Unlimited: boolean;
  level2AccessMode: BenefitAccessMode;
  level3AccessMode: BenefitAccessMode;
  ffsLabAccessMode: BenefitAccessMode;
  ffsLabLimit: number | null;
  plusCreditsRemaining: number | null;
  redeemedUnitCodes: string[];
  environment: SubscriptionEnvironment;
}

/**
 * Single source of truth status langganan aktif user (PB-20).
 * Menjalankan rekonsiliasi expiry ringan, memastikan assignment Free default,
 * lalu mengevaluasi paket efektif secara fail-closed berdasarkan server timestamp.
 */
export async function getActiveSubscriptionSnapshot(params: {
  userId: string;
  environment?: SubscriptionEnvironment;
  now?: Date;
}): Promise<ActiveSubscriptionSnapshot> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveSubscriptionEnvironment();

  await runExpiryReconciliation({ userId: params.userId, environment, now });
  await assignFreeSubscription({ userId: params.userId, environment });

  const sub = await prisma.userSubscription.findFirst({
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
    return {
      subscriptionId: "",
      subscriptionNumber: "",
      packageCode: "FREE",
      effectivePackageCode: "FREE",
      packageName: "Free",
      subscriptionKind: "FREE",
      subscriptionStatus: "ACTIVE",
      effectiveStatus: "ACTIVE",
      isPaidActive: false,
      activePeriod: null,
      level2Unlimited: false,
      level2AccessMode: "LIMITED",
      level3AccessMode: "PREVIEW_ONLY",
      ffsLabAccessMode: "NO_ACCESS",
      ffsLabLimit: null,
      plusCreditsRemaining: null,
      redeemedUnitCodes: [],
      environment,
    };
  }

  const activePeriod =
    sub.subscriptionKind === "PAID"
      ? sub.periods.find(
          (p) =>
            p.periodStatus === "ACTIVE" &&
            isWithinPeriodWindow(now, p.startsAt, p.endsAt)
        ) ?? null
      : null;

  const isPaidActive =
    sub.subscriptionKind === "PAID" &&
    sub.subscriptionStatus === "ACTIVE" &&
    Boolean(activePeriod);

  const effectivePackageCode: SubscriptionPackageCode = isPaidActive
    ? sub.package.packageCode
    : "FREE";

  let effectiveStatus: ActiveSubscriptionSnapshot["effectiveStatus"];
  if (sub.subscriptionKind === "FREE") {
    effectiveStatus =
      sub.subscriptionStatus === "SUSPENDED" ? "SUSPENDED" : "ACTIVE";
  } else if (sub.subscriptionStatus === "SUSPENDED") {
    effectiveStatus = "SUSPENDED";
  } else if (sub.subscriptionStatus === "CANCELLED") {
    effectiveStatus = "CANCELLED";
  } else if (sub.subscriptionStatus === "TERMINATED") {
    effectiveStatus = "TERMINATED";
  } else if (!activePeriod || sub.subscriptionStatus === "EXPIRED") {
    effectiveStatus = "EXPIRED";
  } else if (computeDaysRemaining(now, activePeriod.endsAt) <= EXPIRING_SOON_DAYS) {
    effectiveStatus = "EXPIRING_SOON";
  } else {
    effectiveStatus = "ACTIVE";
  }

  const useSubBenefits = sub.subscriptionKind === "FREE" || isPaidActive;
  const findBenefit = (code: SubscriptionBenefitCode) =>
    useSubBenefits
      ? sub.packageVersion.benefits.find((b) => b.benefitCode === code)
      : undefined;

  const l2Benefit = findBenefit("LEVEL_2_ACCESS");
  const l3Benefit = findBenefit("LEVEL_3_ACCESS");
  const ffsBenefit = findBenefit("FFS_LAB");

  const level2AccessMode: BenefitAccessMode = isPaidActive
    ? (l2Benefit?.accessMode ?? "FULL")
    : "LIMITED";
  const level3AccessMode: BenefitAccessMode = isPaidActive
    ? (l3Benefit?.accessMode ??
      (effectivePackageCode === "PREMIUM"
        ? "FULL"
        : effectivePackageCode === "PLUS"
          ? "LIMITED"
          : effectivePackageCode === "BASIC"
            ? "PURCHASE_SEPARATELY"
            : "PREVIEW_ONLY"))
    : "PREVIEW_ONLY";
  const ffsLabAccessMode: BenefitAccessMode = isPaidActive
    ? (ffsBenefit?.accessMode ??
      (effectivePackageCode === "PREMIUM"
        ? "FULL"
        : effectivePackageCode === "PLUS"
          ? "LIMITED"
          : "NO_ACCESS"))
    : "NO_ACCESS";
  const ffsLabLimit: number | null =
    isPaidActive && ffsLabAccessMode === "LIMITED"
      ? ffsBenefit?.limitValue
        ? Number(ffsBenefit.limitValue)
        : 3
      : null;

  let plusCreditsRemaining: number | null = null;
  let redeemedUnitCodes: string[] = [];
  if (isPaidActive && effectivePackageCode === "PLUS" && activePeriod) {
    const ledgerEntries = await prisma.subscriptionBenefitLedger.findMany({
      where: {
        subscriptionPeriodId: activePeriod.id,
        benefitCode: "LEVEL_3_ACCESS",
      },
      select: { entryType: true, quantityDelta: true, sourceReference: true },
    });
    const balance = ledgerEntries.reduce((acc, e) => acc + e.quantityDelta, 0);
    plusCreditsRemaining = Math.max(0, balance);
    redeemedUnitCodes = Array.from(
      new Set(
        ledgerEntries
          .filter((e) => e.entryType === "REDEEM" && e.sourceReference)
          .map((e) => e.sourceReference as string)
      )
    );
  }

  return {
    subscriptionId: sub.id,
    subscriptionNumber: sub.subscriptionNumber,
    packageCode: sub.package.packageCode,
    effectivePackageCode,
    packageName: isPaidActive ? sub.package.packageName : "Free",
    subscriptionKind: sub.subscriptionKind,
    subscriptionStatus: sub.subscriptionStatus,
    effectiveStatus,
    isPaidActive,
    activePeriod: activePeriod
      ? {
          id: activePeriod.id,
          startsAt: activePeriod.startsAt.toISOString(),
          endsAt: activePeriod.endsAt.toISOString(),
        }
      : null,
    level2Unlimited: isPaidActive,
    level2AccessMode,
    level3AccessMode,
    ffsLabAccessMode,
    ffsLabLimit,
    plusCreditsRemaining,
    redeemedUnitCodes,
    environment,
  };
}

export function getActiveSubscriptionEnvironment(): SubscriptionEnvironment {
  return getCheckoutMode() === "LIVE" ? "LIVE" : "DEMO";
}

function generateSubscriptionNumber(
  pkgCode: SubscriptionPackageCode,
  env: SubscriptionEnvironment
): string {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `SUB-${pkgCode}-${stamp}-${suffix}-${env}`;
}

/**
 * 13.1 AssignFreeSubscription (DT-20)
 * Idempoten, no-expiry, tidak membuat subscription_periods.
 */
export async function assignFreeSubscription(params: {
  userId: string;
  environment?: SubscriptionEnvironment;
  accountEventId?: string;
  correlationId?: string;
}) {
  const environment = params.environment ?? getActiveSubscriptionEnvironment();
  const correlationId = params.correlationId ?? crypto.randomUUID();
  const sourceEventId =
    params.accountEventId ?? `free-default:${params.userId}:${environment}`;

  // Cek apakah user sudah memiliki assignment current/terakhir pada environment ini
  const existingCurrent = await prisma.userSubscription.findFirst({
    where: {
      userId: params.userId,
      environment,
      endedAt: null,
    },
    include: {
      package: true,
      packageVersion: { include: { benefits: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  if (existingCurrent) {
    return {
      result: "ALREADY_ASSIGNED" as const,
      subscription: existingCurrent,
    };
  }

  // Cari paket FREE aktif di PB-15
  const freePkg = await prisma.subscriptionPackage.findUnique({
    where: { packageCode: "FREE" },
    include: {
      versions: {
        where: {
          versionStatus: "PUBLISHED",
          priceAmount: BigInt(0),
          accessTermMode: "NO_EXPIRY",
        },
        orderBy: { versionNumber: "desc" },
        take: 1,
        include: { benefits: true },
      },
    },
  });

  if (!freePkg || !freePkg.versions[0]) {
    throw new Error("FREE_PACKAGE_VERSION_NOT_AVAILABLE");
  }
  const freeVersion = freePkg.versions[0];
  const now = new Date();

  const created = await prisma.$transaction(async (tx) => {
    // Re-check atomik dalam transaksi untuk mencegah race condition
    const raceCheck = await tx.userSubscription.findFirst({
      where: {
        userId: params.userId,
        environment,
        endedAt: null,
      },
      include: {
        package: true,
        packageVersion: { include: { benefits: true } },
      },
    });
    if (raceCheck) return { created: false, sub: raceCheck };

    const sub = await tx.userSubscription.create({
      data: {
        subscriptionNumber: generateSubscriptionNumber("FREE", environment),
        userId: params.userId,
        packageId: freePkg.id,
        packageVersionId: freeVersion.id,
        subscriptionKind: "FREE",
        subscriptionStatus: "ACTIVE",
        renewalMode: "MANUAL",
        startedAt: now,
        endedAt: null,
        sourceOrderId: null,
        sourceOrderItemId: null,
        environment,
        rowVersion: 1,
      },
      include: {
        package: true,
        packageVersion: { include: { benefits: true } },
      },
    });

    await tx.subscriptionStatusHistory.upsert({
      where: {
        sourceType_sourceEventId_eventType: {
          sourceType: "PB02_EVENT",
          sourceEventId,
          eventType: "FREE_ASSIGNED",
        },
      },
      update: {},
      create: {
        subscriptionId: sub.id,
        eventType: "FREE_ASSIGNED",
        fromStatus: null,
        toStatus: "ACTIVE",
        toPackageVersionId: freeVersion.id,
        reasonCode: "ACCOUNT_ACTIVATED_DEFAULT_FREE",
        sourceType: "PB02_EVENT",
        sourceEventId,
        correlationId,
        safeMetadata: { environment, packageCode: "FREE" },
      },
    });

    return { created: true, sub };
  });

  if (created.created) {
    await recordAuditLog({
      eventType: "SUBSCRIPTION_FREE_ASSIGNED",
      moduleCode: "PB-20",
      actorUserId: params.userId,
      actorType: "SYSTEM",
      targetEntity: "user_subscriptions",
      targetId: created.sub.id,
      correlationId,
      metadata: {
        subscriptionNumber: created.sub.subscriptionNumber,
        environment,
      },
    });
  }

  return {
    result: created.created ? ("CREATED" as const) : ("ALREADY_ASSIGNED" as const),
    subscription: created.sub,
  };
}

/**
 * 13.2 FulfillSubscriptionOrder (DT-20)
 * Aktivasi / perpanjangan manual berbayar HANYA setelah order PB-17 eligible
 * dan memiliki verifikasi pembayaran PB-19 yang sah.
 */
export async function fulfillSubscriptionOrder(params: {
  orderId: string;
  userId: string;
  fulfillmentEventId?: string;
  effectiveAt?: Date;
  approvedUpgradePolicy?: boolean;
  correlationId?: string;
}) {
  const correlationId = params.correlationId ?? crypto.randomUUID();
  const now = params.effectiveAt ?? new Date();

  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      item: {
        include: {
          packageVersion: {
            include: {
              subscriptionPackage: true,
              benefits: true,
            },
          },
        },
      },
      paymentAttempts: {
        where: { paymentStatus: "SUCCESS" },
        orderBy: { verifiedAt: "desc" },
        take: 1,
      },
    },
  });

  if (!order || order.userId !== params.userId) {
    return {
      ok: false as const,
      statusCode: 404,
      reasonCode: "ORDER_NOT_FOUND",
      message: "Pesanan langganan tidak ditemukan.",
    };
  }

  if (order.orderType !== "SUBSCRIPTION" || !order.item || order.item.itemType !== "SUBSCRIPTION_PACKAGE") {
    return {
      ok: false as const,
      statusCode: 400,
      reasonCode: "INVALID_ORDER_TYPE",
      message: "Pesanan ini bukan pesanan paket langganan.",
    };
  }

  // Isolasi lingkungan (DT-20 §8.14): DEMO/SIMULATED tidak boleh mengaktifkan LIVE
  const targetEnv: SubscriptionEnvironment =
    order.checkoutMode === "LIVE" ? "LIVE" : "DEMO";
  const activeEnv = getActiveSubscriptionEnvironment();
  if (targetEnv !== activeEnv) {
    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "ENVIRONMENT_MISMATCH",
      message:
        "Lingkungan pesanan tidak sesuai dengan lingkungan layanan aktif. Pesanan simulasi tidak dapat mengaktifkan langganan live.",
    };
  }

  // Idempotency check berdasarkan (sourceOrderId, sourceOrderItemId)
  const existingPeriod = await prisma.subscriptionPeriod.findUnique({
    where: {
      sourceOrderId_sourceOrderItemId: {
        sourceOrderId: order.id,
        sourceOrderItemId: order.item.id,
      },
    },
    include: { subscription: true },
  });

  if (existingPeriod) {
    return {
      ok: true as const,
      statusCode: 200,
      result: "ALREADY_FULFILLED" as const,
      subscriptionId: existingPeriod.subscriptionId,
      periodId: existingPeriod.id,
      periodStatus: existingPeriod.periodStatus,
      startsAt: existingPeriod.startsAt.toISOString(),
      endsAt: existingPeriod.endsAt.toISOString(),
      fulfillmentEventId: existingPeriod.fulfillmentEventId,
      message: "Pesanan langganan ini sudah dipenuhi sebelumnya (idempoten).",
    };
  }

  // Validasi status order & bukti pembayaran PB-19
  const verifiedAttempt = order.paymentAttempts[0];
  if (
    (order.orderStatus !== "PAYMENT_CONFIRMED" &&
      order.orderStatus !== "FULFILLMENT_PENDING") ||
    !verifiedAttempt ||
    verifiedAttempt.latePayment ||
    verifiedAttempt.verificationLevel === "NOT_VERIFIED"
  ) {
    return {
      ok: false as const,
      statusCode: 409,
      reasonCode: "PAYMENT_NOT_VERIFIED_OR_ORDER_INELIGIBLE",
      message:
        "Aktivasi ditolak: pesanan belum berstatus pembayaran terverifikasi oleh sistem (PB-19/PB-17).",
    };
  }

  // Validasi konsistensi snapshot versi paket PB-15
  const pkgVer = order.item.packageVersion;
  if (
    !pkgVer ||
    pkgVer.subscriptionPackage.packageCode === "FREE" ||
    pkgVer.priceAmount <= BigInt(0) ||
    order.item.packageCodeSnapshot !== pkgVer.subscriptionPackage.packageCode
  ) {
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { orderStatus: "REVIEW_REQUIRED" },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.orderStatus,
          toStatus: "REVIEW_REQUIRED",
          reasonCode: "PACKAGE_SNAPSHOT_MISMATCH",
          actorType: "PB20",
          correlationId,
          note: "Ketidakcocokan versi paket antara pesanan dan katalog PB-15; aktivasi ditahan untuk tinjauan.",
        },
      });
    });

    return {
      ok: false as const,
      statusCode: 409,
      reasonCode: "PACKAGE_SNAPSHOT_MISMATCH",
      message:
        "Aktivasi ditahan untuk tinjauan karena versi paket tidak cocok dengan snapshot pesanan.",
    };
  }

  const action = order.subscriptionAction ?? "NEW";

  // Guard kebijakan UPGRADE: default diizinkan setelah user menyetujui S&K non-prorata di checkout.
  // Passing approvedUpgradePolicy: false tetap memicu REVIEW_REQUIRED untuk pengujian guard.
  if (action === "UPGRADE" && params.approvedUpgradePolicy === false) {
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { orderStatus: "REVIEW_REQUIRED" },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.orderStatus,
          toStatus: "REVIEW_REQUIRED",
          reasonCode: "UPGRADE_POLICY_NOT_APPROVED",
          actorType: "PB20",
          correlationId,
          note: "Kebijakan prorata/upgrade belum disahkan; aktivasi upgrade ditahan untuk tinjauan manual.",
        },
      });
    });

    await recordAuditLog({
      eventType: "SUBSCRIPTION_UPGRADE_HELD_FOR_REVIEW",
      moduleCode: "PB-20",
      actorUserId: params.userId,
      actorType: "SYSTEM",
      targetEntity: "orders",
      targetId: order.id,
      result: "BLOCKED",
      correlationId,
      metadata: { orderNumber: order.orderNumber, action },
    });

    return {
      ok: false as const,
      statusCode: 409,
      reasonCode: "UPGRADE_POLICY_NOT_APPROVED",
      message:
        "Aktivasi upgrade ditahan untuk tinjauan karena kebijakan prorata belum disahkan.",
    };
  }

  const fulfillmentEventId =
    params.fulfillmentEventId ?? `fulfill:${order.id}:${order.item.id}`;
  const verifiedPaymentReference =
    verifiedAttempt.providerPaymentReference ??
    verifiedAttempt.paymentAttemptNumber;

  const txResult = await prisma.$transaction(async (tx) => {
    // Cek assignment aktif/current user pada environment ini
    const currentSub = await tx.userSubscription.findFirst({
      where: {
        userId: params.userId,
        environment: targetEnv,
        endedAt: null,
      },
      include: {
        package: true,
        periods: {
          where: { periodStatus: { in: ["ACTIVE", "SCHEDULED"] } },
          orderBy: { periodSequence: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    let targetSubId: string;
    let periodSequence = 1;
    let previousPeriodId: string | null = null;
    let startsAt = now;
    let periodStatus: "ACTIVE" | "SCHEDULED" = "ACTIVE";
    let historyEventType: "ACTIVATED" | "RENEWED" | "UPGRADED" = "ACTIVATED";
    let fromStatus: SubscriptionStatus | null = null;
    let fromPackageVersionId: string | null = null;

    if (
      action === "RENEWAL" &&
      currentSub &&
      currentSub.subscriptionKind === "PAID" &&
      currentSub.packageId === pkgVer.subscriptionPackageId &&
      (currentSub.subscriptionStatus === "ACTIVE" ||
        currentSub.subscriptionStatus === "EXPIRED")
    ) {
      // Perpanjangan manual pada subscription berbayar yang sama — tidak menimpa period lama
      targetSubId = currentSub.id;
      fromStatus = currentSub.subscriptionStatus;
      fromPackageVersionId = currentSub.packageVersionId;
      historyEventType = "RENEWED";

      const allPeriods = await tx.subscriptionPeriod.findMany({
        where: { subscriptionId: currentSub.id },
        orderBy: { periodSequence: "desc" },
        take: 1,
      });
      const lastPeriod = allPeriods[0] ?? null;
      periodSequence = (lastPeriod?.periodSequence ?? 0) + 1;
      previousPeriodId = lastPeriod?.id ?? null;

      // Jika periode terakhir belum berakhir, periode baru dimulai tepat saat endsAt periode terakhir (SCHEDULED)
      if (lastPeriod && lastPeriod.endsAt.getTime() > now.getTime()) {
        startsAt = lastPeriod.endsAt;
        periodStatus = "SCHEDULED";
      } else {
        startsAt = now;
        periodStatus = "ACTIVE";
      }

      await tx.userSubscription.update({
        where: { id: currentSub.id },
        data: {
          packageVersionId: pkgVer.id,
          subscriptionStatus: "ACTIVE",
          endedAt: null,
          endReasonCode: null,
          lastFulfillmentEventId: fulfillmentEventId,
          rowVersion: { increment: 1 },
        },
      });
    } else {
      // Tutup assignment lama (mis. FREE atau paid lama) beserta periode aktif/terjadwalnya dalam transaksi atomik yang sama
      if (currentSub) {
        fromStatus = currentSub.subscriptionStatus;
        fromPackageVersionId = currentSub.packageVersionId;
        await tx.subscriptionPeriod.updateMany({
          where: {
            subscriptionId: currentSub.id,
            periodStatus: { in: ["ACTIVE", "SCHEDULED"] },
          },
          data: {
            periodStatus: "EXPIRED",
            expiredAt: now,
          },
        });
        await tx.userSubscription.update({
          where: { id: currentSub.id },
          data: {
            subscriptionStatus:
              currentSub.subscriptionKind === "FREE"
                ? "TERMINATED"
                : "EXPIRED",
            endedAt: now,
            endReasonCode:
              action === "UPGRADE"
                ? "REPLACED_BY_UPGRADE"
                : currentSub.subscriptionKind === "FREE"
                  ? "REPLACED_BY_PAID"
                  : "REPLACED_BY_NEW_PLAN",
            rowVersion: { increment: 1 },
          },
        });
        if (action === "UPGRADE") {
          await tx.ffsLabSession.updateMany({
            where: {
              userId: params.userId,
              subscriptionId: currentSub.id,
              sessionStatus: { in: ["INITIALIZING", "ACTIVE"] },
            },
            data: {
              sessionStatus: "COMPLETED",
              closedAt: now,
              endReasonCode: "PLAN_UPGRADED",
            },
          });
        }
      }

      const newSub = await tx.userSubscription.create({
        data: {
          subscriptionNumber: generateSubscriptionNumber(
            pkgVer.subscriptionPackage.packageCode,
            targetEnv
          ),
          userId: params.userId,
          packageId: pkgVer.subscriptionPackageId,
          packageVersionId: pkgVer.id,
          subscriptionKind: "PAID",
          subscriptionStatus: "ACTIVE",
          renewalMode: "MANUAL",
          startedAt: now,
          endedAt: null,
          sourceOrderId: order.id,
          sourceOrderItemId: order.item!.id,
          lastFulfillmentEventId: fulfillmentEventId,
          environment: targetEnv,
          rowVersion: 1,
        },
      });
      targetSubId = newSub.id;
      historyEventType = action === "UPGRADE" ? "UPGRADED" : "ACTIVATED";
    }

    const endsAt = addCalendarMonthsUtc(startsAt, pkgVer.billingIntervalCount ?? 1);

    const period = await tx.subscriptionPeriod.create({
      data: {
        subscriptionId: targetSubId,
        periodSequence,
        packageVersionId: pkgVer.id,
        periodAction: action,
        periodStatus,
        startsAt,
        endsAt,
        sourceOrderId: order.id,
        sourceOrderItemId: order.item!.id,
        verifiedPaymentReference,
        fulfillmentEventId,
        previousPeriodId,
        priceAmountSnapshot: order.item!.lineTotalAmount,
        currencyCode: order.currencyCode,
        termsVersionSnapshot: order.termsVersion,
        activatedAt: now,
      },
    });

    await tx.subscriptionStatusHistory.create({
      data: {
        subscriptionId: targetSubId,
        periodId: period.id,
        eventType: historyEventType,
        fromStatus,
        toStatus: "ACTIVE",
        fromPackageVersionId,
        toPackageVersionId: pkgVer.id,
        reasonCode:
          historyEventType === "RENEWED"
            ? "PERIOD_RENEWAL"
            : "ORDER_FULFILLMENT",
        sourceType: "PB17_COMMAND",
        sourceEventId: fulfillmentEventId,
        correlationId,
        safeMetadata: {
          packageCode: pkgVer.subscriptionPackage.packageCode,
          periodSequence,
          periodStatus,
          environment: targetEnv,
        },
      },
    });

    // Grant 3 kredit Level 3 secara idempoten jika paket PLUS
    let grantedCredits = 0;
    if (pkgVer.subscriptionPackage.packageCode === "PLUS") {
      await tx.subscriptionBenefitLedger.upsert({
        where: {
          idempotencyKey: `grant:${period.id}:LEVEL_3_ACCESS`,
        },
        update: {},
        create: {
          subscriptionId: targetSubId,
          subscriptionPeriodId: period.id,
          packageVersionId: pkgVer.id,
          benefitCode: "LEVEL_3_ACCESS",
          entryType: "GRANT",
          quantityDelta: PLUS_MONTHLY_CREDIT_GRANT,
          balanceAfter: PLUS_MONTHLY_CREDIT_GRANT,
          sourceModule: "PB20",
          sourceReference: order.orderNumber,
          idempotencyKey: `grant:${period.id}:LEVEL_3_ACCESS`,
          reasonCode: "PLUS_PERIOD_GRANT",
          expiresAt: endsAt,
        },
      });
      grantedCredits = PLUS_MONTHLY_CREDIT_GRANT;
    }

    // 13.5 FulfillmentAcknowledged -> PB-17 (transisi Order ke COMPLETED)
    await tx.order.update({
      where: { id: order.id },
      data: {
        orderStatus: "COMPLETED",
        completedAt: now,
      },
    });
    await tx.orderStatusHistory.upsert({
      where: {
        sourceEventId_toStatus: {
          sourceEventId: fulfillmentEventId,
          toStatus: "COMPLETED",
        },
      },
      update: {},
      create: {
        orderId: order.id,
        fromStatus: order.orderStatus,
        toStatus: "COMPLETED",
        reasonCode: "SUBSCRIPTION_FULFILLED",
        actorType: "PB20",
        actorReference: targetSubId,
        sourceEventId: fulfillmentEventId,
        correlationId,
        note: `Langganan ${pkgVer.subscriptionPackage.packageName} berhasil diaktifkan untuk periode #${periodSequence}.`,
      },
    });

    return { targetSubId, period, grantedCredits, historyEventType };
  });

  await recordAuditLog({
    eventType: `SUBSCRIPTION_${txResult.historyEventType}`,
    moduleCode: "PB-20",
    actorUserId: params.userId,
    actorType: "SYSTEM",
    targetEntity: "user_subscriptions",
    targetId: txResult.targetSubId,
    correlationId,
    metadata: {
      orderNumber: order.orderNumber,
      packageCode: pkgVer.subscriptionPackage.packageCode,
      periodId: txResult.period.id,
      periodStatus: txResult.period.periodStatus,
      grantedCredits: txResult.grantedCredits,
      environment: targetEnv,
    },
  });

  return {
    ok: true as const,
    statusCode: 200,
    result: "FULFILLED" as const,
    subscriptionId: txResult.targetSubId,
    periodId: txResult.period.id,
    periodStatus: txResult.period.periodStatus,
    startsAt: txResult.period.startsAt.toISOString(),
    endsAt: txResult.period.endsAt.toISOString(),
    fulfillmentEventId,
    grantedCredits: txResult.grantedCredits,
    message:
      txResult.period.periodStatus === "SCHEDULED"
        ? `Perpanjangan ${pkgVer.subscriptionPackage.packageName} terjadwal otomatis setelah periode aktif berakhir.`
        : `Paket ${pkgVer.subscriptionPackage.packageName} berhasil diaktifkan.`,
  };
}

/**
 * Rekonsiliasi expiry period + penutupan kredit Plus tersisa (non-rollover).
 * Dapat dijalankan oleh scheduler/worker maupun on-demand saat read/admin action.
 */
export async function runExpiryReconciliation(params?: {
  userId?: string;
  environment?: SubscriptionEnvironment;
  now?: Date;
  correlationId?: string;
}) {
  const now = params?.now ?? new Date();
  const correlationId = params?.correlationId ?? crypto.randomUUID();
  const whereSub: Prisma.UserSubscriptionWhereInput = {
    subscriptionKind: "PAID",
    subscriptionStatus: "ACTIVE",
    ...(params?.userId ? { userId: params.userId } : {}),
    ...(params?.environment ? { environment: params.environment } : {}),
  };

  const subs = await prisma.userSubscription.findMany({
    where: whereSub,
    include: {
      package: true,
      periods: {
        where: { periodStatus: { in: ["ACTIVE", "SCHEDULED"] } },
        orderBy: { periodSequence: "asc" },
      },
    },
  });

  let expiredPeriodsCount = 0;
  let activatedScheduledCount = 0;
  let expiredSubscriptionsCount = 0;

  for (const sub of subs) {
    const expiredActive = sub.periods.filter(
      (p) => p.periodStatus === "ACTIVE" && p.endsAt.getTime() <= now.getTime()
    );
    const readyScheduled = sub.periods.find(
      (p) =>
        p.periodStatus === "SCHEDULED" &&
        isWithinPeriodWindow(now, p.startsAt, p.endsAt)
    );

    if (expiredActive.length === 0 && !readyScheduled) continue;

    await prisma.$transaction(async (tx) => {
      for (const p of expiredActive) {
        await tx.subscriptionPeriod.update({
          where: { id: p.id },
          data: { periodStatus: "EXPIRED", expiredAt: now },
        });
        expiredPeriodsCount += 1;

        // Tutup sisa kredit Plus yang tidak terpakai (non-rollover)
        if (sub.package.packageCode === "PLUS") {
          const agg = await tx.subscriptionBenefitLedger.aggregate({
            where: {
              subscriptionPeriodId: p.id,
              benefitCode: "LEVEL_3_ACCESS",
            },
            _sum: { quantityDelta: true },
          });
          const remaining = agg._sum.quantityDelta ?? 0;
          if (remaining > 0) {
            await tx.subscriptionBenefitLedger.upsert({
              where: {
                idempotencyKey: `expire:${p.id}:LEVEL_3_ACCESS`,
              },
              update: {},
              create: {
                subscriptionId: sub.id,
                subscriptionPeriodId: p.id,
                packageVersionId: p.packageVersionId,
                benefitCode: "LEVEL_3_ACCESS",
                entryType: "EXPIRE",
                quantityDelta: -remaining,
                balanceAfter: 0,
                sourceModule: "LIFECYCLE_WORKER",
                sourceReference: p.id,
                idempotencyKey: `expire:${p.id}:LEVEL_3_ACCESS`,
                reasonCode: "PERIOD_END_UNUSED_CREDIT",
                expiresAt: p.endsAt,
              },
            });
          }
        }
      }

      if (readyScheduled) {
        await tx.subscriptionPeriod.update({
          where: { id: readyScheduled.id },
          data: { periodStatus: "ACTIVE", activatedAt: now },
        });
        await tx.userSubscription.update({
          where: { id: sub.id },
          data: {
            packageVersionId: readyScheduled.packageVersionId,
            rowVersion: { increment: 1 },
          },
        });
        activatedScheduledCount += 1;
      } else {
        // Cek apakah masih ada period aktif yang valid
        const stillValid = sub.periods.some(
          (p) =>
            !expiredActive.some((ep) => ep.id === p.id) &&
            p.periodStatus === "ACTIVE" &&
            isWithinPeriodWindow(now, p.startsAt, p.endsAt)
        );
        if (!stillValid && expiredActive.length > 0) {
          await tx.userSubscription.update({
            where: { id: sub.id },
            data: {
              subscriptionStatus: "EXPIRED",
              endReasonCode: "PERIOD_EXPIRED",
              rowVersion: { increment: 1 },
            },
          });
          const lastExpired = expiredActive[expiredActive.length - 1];
          await tx.subscriptionStatusHistory.upsert({
            where: {
              sourceType_sourceEventId_eventType: {
                sourceType: "LIFECYCLE_WORKER",
                sourceEventId: `expire-sub:${lastExpired.id}`,
                eventType: "EXPIRED",
              },
            },
            update: {},
            create: {
              subscriptionId: sub.id,
              periodId: lastExpired.id,
              eventType: "EXPIRED",
              fromStatus: "ACTIVE",
              toStatus: "EXPIRED",
              fromPackageVersionId: sub.packageVersionId,
              toPackageVersionId: sub.packageVersionId,
              reasonCode: "PERIOD_END",
              sourceType: "LIFECYCLE_WORKER",
              sourceEventId: `expire-sub:${lastExpired.id}`,
              correlationId,
              safeMetadata: { endsAt: lastExpired.endsAt.toISOString() },
            },
          });
          expiredSubscriptionsCount += 1;
        }
      }
    });
  }

  return {
    expiredPeriodsCount,
    activatedScheduledCount,
    expiredSubscriptionsCount,
  };
}

/**
 * 13.3 GetSubscriptionEntitlement (DT-20)
 * Evaluasi fail-closed server-side berdasarkan server timestamp + period + benefit PB-15.
 */
export async function evaluateSubscriptionEntitlement(params: {
  userId: string;
  benefitCode: SubscriptionBenefitCode;
  environment?: SubscriptionEnvironment;
  now?: Date;
}): Promise<EntitlementEvaluationDTO> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveSubscriptionEnvironment();

  let sub = await prisma.userSubscription.findFirst({
    where: {
      userId: params.userId,
      environment,
      endedAt: null,
    },
    include: {
      package: true,
      packageVersion: { include: { benefits: true } },
      periods: {
        orderBy: { periodSequence: "desc" },
      },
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
    });
  }

  if (!sub) {
    return {
      allowed: false,
      subscriptionStatus: "EXPIRED",
      effectiveStatus: "EXPIRED",
      packageCode: "FREE",
      packageVersionId: "",
      periodId: null,
      startsAt: null,
      endsAt: null,
      benefitCode: params.benefitCode,
      accessMode: "NO_ACCESS",
      limitValue: null,
      limitUnit: null,
      remainingCredits: null,
      reasonCode: "NO_SUBSCRIPTION_RECORD",
      evaluatedAt: now.toISOString(),
    };
  }

  // Untuk PAID, cek active period berdasarkan server timestamp (fail-closed meski worker terlambat!)
  const activePeriod =
    sub.subscriptionKind === "PAID"
      ? sub.periods.find(
          (p) =>
            p.periodStatus === "ACTIVE" &&
            isWithinPeriodWindow(now, p.startsAt, p.endsAt)
        ) ?? null
      : null;

  const isPaidAccessValid =
    sub.subscriptionKind === "PAID" &&
    sub.subscriptionStatus === "ACTIVE" &&
    Boolean(activePeriod);

  const effectiveStatus =
    sub.subscriptionKind === "FREE"
      ? sub.subscriptionStatus
      : sub.subscriptionStatus !== "ACTIVE"
        ? sub.subscriptionStatus
        : activePeriod
          ? "ACTIVE"
          : "EXPIRED";

  // Jika langganan berbayar tidak aktif / kedaluwarsa / ditangguhkan, benefit berbayar ditolak
  const benefit = sub.packageVersion.benefits.find(
    (b) => b.benefitCode === params.benefitCode
  );

  let remainingCredits: number | null = null;
  if (
    params.benefitCode === "LEVEL_3_ACCESS" &&
    sub.package.packageCode === "PLUS" &&
    isPaidAccessValid &&
    activePeriod
  ) {
    const agg = await prisma.subscriptionBenefitLedger.aggregate({
      where: {
        subscriptionPeriodId: activePeriod.id,
        benefitCode: "LEVEL_3_ACCESS",
      },
      _sum: { quantityDelta: true },
    });
    remainingCredits = Math.max(0, agg._sum.quantityDelta ?? 0);
  }

  // Level 1 selalu gratis untuk seluruh akun aktif (PRD §5.4 A)
  if (params.benefitCode === "LEVEL_1_ACCESS") {
    return {
      allowed: true,
      subscriptionStatus: sub.subscriptionStatus,
      effectiveStatus,
      packageCode: sub.package.packageCode,
      packageVersionId: sub.packageVersionId,
      periodId: activePeriod?.id ?? null,
      startsAt: activePeriod?.startsAt.toISOString() ?? null,
      endsAt: activePeriod?.endsAt.toISOString() ?? null,
      benefitCode: params.benefitCode,
      accessMode: "FULL",
      limitValue: null,
      limitUnit: null,
      remainingCredits,
      reasonCode: "LEVEL_1_ALWAYS_FREE",
      evaluatedAt: now.toISOString(),
    };
  }

  if (sub.subscriptionKind === "PAID" && !isPaidAccessValid) {
    return {
      allowed: false,
      subscriptionStatus: sub.subscriptionStatus,
      effectiveStatus,
      packageCode: sub.package.packageCode,
      packageVersionId: sub.packageVersionId,
      periodId: null,
      startsAt: null,
      endsAt: null,
      benefitCode: params.benefitCode,
      accessMode: "NO_ACCESS",
      limitValue: null,
      limitUnit: null,
      remainingCredits: 0,
      reasonCode:
        sub.subscriptionStatus === "SUSPENDED"
          ? "SUBSCRIPTION_SUSPENDED"
          : "PAID_PERIOD_NOT_ACTIVE",
      evaluatedAt: now.toISOString(),
    };
  }

  const accessMode: BenefitAccessMode = benefit?.accessMode ?? "NO_ACCESS";
  const allowed =
    accessMode === "FULL" ||
    accessMode === "LIMITED" ||
    accessMode === "BASIC_FEATURES";

  return {
    allowed:
      params.benefitCode === "LEVEL_3_ACCESS" &&
      sub.package.packageCode === "PLUS"
        ? (remainingCredits ?? 0) > 0
        : allowed,
    subscriptionStatus: sub.subscriptionStatus,
    effectiveStatus,
    packageCode: sub.package.packageCode,
    packageVersionId: sub.packageVersionId,
    periodId: activePeriod?.id ?? null,
    startsAt: activePeriod?.startsAt.toISOString() ?? null,
    endsAt: activePeriod?.endsAt.toISOString() ?? null,
    benefitCode: params.benefitCode,
    accessMode,
    limitValue: benefit?.limitValue ? Number(benefit.limitValue) : null,
    limitUnit: benefit?.limitUnit ?? null,
    remainingCredits,
    reasonCode: allowed ? "BENEFIT_GRANTED" : "BENEFIT_NOT_INCLUDED",
    evaluatedAt: now.toISOString(),
  };
}

/**
 * 13.4 RedeemSubscriptionCredit (DT-20)
 * Transaksi atomik dengan idempotency key; mencegah double spend lintas perangkat.
 */
export async function redeemSubscriptionCredit(params: {
  userId: string;
  subscriptionPeriodId: string;
  learningUnitId: string;
  quantity?: number;
  idempotencyKey: string;
  correlationId?: string;
}) {
  const qty = params.quantity ?? 1;
  const now = new Date();
  const correlationId = params.correlationId ?? crypto.randomUUID();

  // Cek idempotency key terlebih dahulu
  const existingEntry = await prisma.subscriptionBenefitLedger.findUnique({
    where: { idempotencyKey: params.idempotencyKey },
  });
  if (existingEntry) {
    const agg = await prisma.subscriptionBenefitLedger.aggregate({
      where: {
        subscriptionPeriodId: existingEntry.subscriptionPeriodId,
        benefitCode: "LEVEL_3_ACCESS",
      },
      _sum: { quantityDelta: true },
    });
    return {
      ok: true as const,
      statusCode: 200,
      idempotentHit: true,
      approved: true,
      ledgerEntryId: existingEntry.id,
      remainingCredits: Math.max(0, agg._sum.quantityDelta ?? 0),
      reasonCode: "IDEMPOTENT_REPLAY",
      message: "Penukaran kredit sudah diproses sebelumnya.",
    };
  }

  const period = await prisma.subscriptionPeriod.findUnique({
    where: { id: params.subscriptionPeriodId },
    include: {
      subscription: {
        include: { package: true },
      },
    },
  });

  if (!period || period.subscription.userId !== params.userId) {
    return {
      ok: false as const,
      statusCode: 404,
      approved: false,
      reasonCode: "PERIOD_NOT_FOUND",
      message: "Periode langganan tidak ditemukan.",
    };
  }

  if (
    period.subscription.package.packageCode !== "PLUS" ||
    period.subscription.subscriptionStatus !== "ACTIVE" ||
    period.periodStatus !== "ACTIVE" ||
    !isWithinPeriodWindow(now, period.startsAt, period.endsAt)
  ) {
    return {
      ok: false as const,
      statusCode: 409,
      approved: false,
      reasonCode: "PLUS_PERIOD_NOT_ACTIVE",
      message: "Penukaran kredit hanya tersedia saat paket Plus berstatus aktif.",
    };
  }

  const unit = await prisma.learningUnit.findUnique({
    where: { id: params.learningUnitId },
  });
  if (!unit || unit.levelCode !== "LEVEL_3") {
    return {
      ok: false as const,
      statusCode: 400,
      approved: false,
      reasonCode: "INVALID_LEVEL_3_UNIT",
      message: "Kredit Plus hanya dapat ditukar untuk materi Level 3.",
    };
  }

  const txOutcome = await prisma.$transaction(async (tx) => {
    const agg = await tx.subscriptionBenefitLedger.aggregate({
      where: {
        subscriptionPeriodId: period.id,
        benefitCode: "LEVEL_3_ACCESS",
      },
      _sum: { quantityDelta: true },
    });
    const currentBalance = agg._sum.quantityDelta ?? 0;
    if (currentBalance < qty) {
      return {
        approved: false as const,
        remainingCredits: Math.max(0, currentBalance),
      };
    }

    const newBalance = currentBalance - qty;
    const entry = await tx.subscriptionBenefitLedger.create({
      data: {
        subscriptionId: period.subscriptionId,
        subscriptionPeriodId: period.id,
        packageVersionId: period.packageVersionId,
        benefitCode: "LEVEL_3_ACCESS",
        entryType: "REDEEM",
        quantityDelta: -qty,
        balanceAfter: newBalance,
        sourceModule: "PB16",
        sourceReference: unit.unitCode,
        idempotencyKey: params.idempotencyKey,
        reasonCode: "CONTENT_REDEMPTION",
        expiresAt: period.endsAt,
        actorUserId: params.userId,
      },
    });

    return {
      approved: true as const,
      ledgerEntryId: entry.id,
      remainingCredits: newBalance,
    };
  });

  if (!txOutcome.approved) {
    return {
      ok: false as const,
      statusCode: 409,
      approved: false,
      remainingCredits: txOutcome.remainingCredits,
      reasonCode: "INSUFFICIENT_CREDITS",
      message:
        "Kredit periode ini sudah terpakai. Kredit baru tersedia di periode berikutnya.",
    };
  }

  await recordAuditLog({
    eventType: "SUBSCRIPTION_PLUS_CREDIT_REDEEMED",
    moduleCode: "PB-20",
    actorUserId: params.userId,
    actorType: "USER",
    targetEntity: "subscription_benefit_ledger",
    targetId: txOutcome.ledgerEntryId,
    correlationId,
    metadata: {
      unitCode: unit.unitCode,
      remainingCredits: txOutcome.remainingCredits,
    },
  });

  return {
    ok: true as const,
    statusCode: 200,
    idempotentHit: false,
    approved: true,
    ledgerEntryId: txOutcome.ledgerEntryId,
    remainingCredits: txOutcome.remainingCredits,
    reasonCode: "CREDIT_REDEEMED",
    message: `1 kredit Plus berhasil ditukar untuk "${unit.title}". Sisa saldo: ${txOutcome.remainingCredits} kredit.`,
  };
}

/**
 * Aksi lifecycle berwenang (ADMIN / PAYMENT_OPS): SUSPEND, REINSTATE, CANCEL, TERMINATE.
 */
export async function executeAdminLifecycleAction(params: {
  subscriptionId: string;
  action: "SUSPEND" | "REINSTATE" | "CANCEL" | "TERMINATE";
  reasonCode: string;
  note?: string;
  actorUserId: string;
  correlationId?: string;
}) {
  const now = new Date();
  const correlationId = params.correlationId ?? crypto.randomUUID();

  const sub = await prisma.userSubscription.findUnique({
    where: { id: params.subscriptionId },
    include: {
      periods: {
        where: { periodStatus: "ACTIVE" },
        orderBy: { periodSequence: "desc" },
        take: 1,
      },
    },
  });

  if (!sub) {
    return {
      ok: false as const,
      statusCode: 404,
      message: "Langganan tidak ditemukan.",
    };
  }

  let toStatus: SubscriptionStatus;
  let eventType: "SUSPENDED" | "REINSTATED" | "CANCELLED" | "TERMINATED";

  if (params.action === "SUSPEND") {
    if (sub.subscriptionStatus !== "ACTIVE") {
      return {
        ok: false as const,
        statusCode: 409,
        message: "Hanya langganan ACTIVE yang dapat ditangguhkan.",
      };
    }
    toStatus = "SUSPENDED";
    eventType = "SUSPENDED";
  } else if (params.action === "REINSTATE") {
    if (sub.subscriptionStatus !== "SUSPENDED") {
      return {
        ok: false as const,
        statusCode: 409,
        message: "Hanya langganan SUSPENDED yang dapat dipulihkan.",
      };
    }
    if (sub.subscriptionKind === "PAID") {
      const validPeriod = sub.periods.find((p) =>
        isWithinPeriodWindow(now, p.startsAt, p.endsAt)
      );
      if (!validPeriod) {
        return {
          ok: false as const,
          statusCode: 409,
          message:
            "Pemulihan ditolak karena periode berbayar telah kedaluwarsa.",
        };
      }
    }
    toStatus = "ACTIVE";
    eventType = "REINSTATED";
  } else if (params.action === "CANCEL") {
    toStatus = "CANCELLED";
    eventType = "CANCELLED";
  } else {
    toStatus = "TERMINATED";
    eventType = "TERMINATED";
  }

  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.userSubscription.update({
      where: { id: sub.id },
      data: {
        subscriptionStatus: toStatus,
        endedAt:
          toStatus === "CANCELLED" || toStatus === "TERMINATED" ? now : null,
        endReasonCode:
          toStatus === "CANCELLED" || toStatus === "TERMINATED"
            ? params.reasonCode
            : null,
        rowVersion: { increment: 1 },
      },
    });

    await tx.subscriptionStatusHistory.create({
      data: {
        subscriptionId: sub.id,
        periodId: sub.periods[0]?.id ?? null,
        eventType,
        fromStatus: sub.subscriptionStatus,
        toStatus,
        fromPackageVersionId: sub.packageVersionId,
        toPackageVersionId: sub.packageVersionId,
        reasonCode: params.reasonCode,
        sourceType: "ADMIN",
        sourceEventId: `admin:${params.action}:${sub.id}:${Date.now()}`,
        actorUserId: params.actorUserId,
        correlationId,
        safeMetadata: params.note ? { note: params.note } : undefined,
      },
    });

    return u;
  });

  await recordAuditLog({
    eventType: `SUBSCRIPTION_ADMIN_${params.action}`,
    moduleCode: "PB-20",
    actorUserId: params.actorUserId,
    actorType: "ADMIN",
    targetEntity: "user_subscriptions",
    targetId: updated.id,
    correlationId,
    metadata: {
      fromStatus: sub.subscriptionStatus,
      toStatus,
      reasonCode: params.reasonCode,
    },
  });

  return {
    ok: true as const,
    statusCode: 200,
    subscriptionId: updated.id,
    subscriptionStatus: updated.subscriptionStatus,
    message: `Status langganan berhasil diperbarui menjadi ${updated.subscriptionStatus}.`,
  };
}
