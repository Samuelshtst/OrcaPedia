import { NextResponse } from "next/server";
import type { SubscriptionBenefitCode } from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession, hasRole } from "@/shared/lib/auth";
import {
  addCalendarMonthsUtc,
  computeDaysRemaining,
  computePeriodProgressPercent,
  isWithinPeriodWindow,
} from "../lib/calendar-month";
import {
  assignFreeSubscription,
  evaluateSubscriptionEntitlement,
  executeAdminLifecycleAction,
  fulfillSubscriptionOrder,
  getActiveSubscriptionEnvironment,
  redeemSubscriptionCredit,
  runExpiryReconciliation,
} from "../lib/lifecycle-engine";
import {
  evaluateEntitlementSchema,
  fulfillSubscriptionOrderSchema,
  lifecycleManagementActionSchema,
  redeemSubscriptionCreditSchema,
} from "../schemas/subscription-lifecycle";
import type {
  PackageComparisonColumnDTO,
  PendingActivationOrderDTO,
  PlusCreditSummaryDTO,
  SubscriptionBenefitItemDTO,
  SubscriptionLifecycleContextResponse,
  SubscriptionPeriodDTO,
} from "../types/subscription-lifecycle";

const EXPIRING_SOON_DAYS = 7;

export async function handleGetSubscriptionContext() {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, message: "Sesi tidak aktif. Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  const now = new Date();
  const environment = getActiveSubscriptionEnvironment();
  const isDemoMode = environment !== "LIVE";

  // 1. Jalankan rekonsiliasi expiry ringan untuk user ini agar status & kredit selalu akurat
  await runExpiryReconciliation({
    userId: ctx.user.id,
    environment,
    now,
  });

  // 2. Pastikan user memiliki minimal assignment Free default (idempoten)
  await assignFreeSubscription({
    userId: ctx.user.id,
    environment,
  });

  // 3. Ambil subscription assignment terkini user pada environment ini
  const currentSub = await prisma.userSubscription.findFirst({
    where: {
      userId: ctx.user.id,
      environment,
      endedAt: null,
    },
    include: {
      package: true,
      packageVersion: {
        include: {
          benefits: { orderBy: { displayOrder: "asc" } },
        },
      },
      periods: {
        orderBy: { periodSequence: "desc" },
        include: {
          packageVersion: { include: { subscriptionPackage: true } },
        },
      },
      statusHistory: {
        orderBy: { createdAt: "desc" },
        take: 25,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!currentSub) {
    return NextResponse.json(
      { ok: false, message: "Data langganan tidak dapat dimuat saat ini." },
      { status: 500 }
    );
  }

  // 4. Hitung period aktif & period terjadwal berdasarkan server timestamp
  const periodDTOs: SubscriptionPeriodDTO[] = currentSub.periods.map((p) => {
    const inWindow =
      p.periodStatus === "ACTIVE" &&
      isWithinPeriodWindow(now, p.startsAt, p.endsAt);
    return {
      id: p.id,
      periodSequence: p.periodSequence,
      packageVersionId: p.packageVersionId,
      packageCode: p.packageVersion.subscriptionPackage.packageCode,
      packageName: p.packageVersion.subscriptionPackage.packageName,
      periodAction: p.periodAction,
      periodStatus: p.periodStatus,
      startsAt: p.startsAt.toISOString(),
      endsAt: p.endsAt.toISOString(),
      priceAmountSnapshot: Number(p.priceAmountSnapshot),
      currencyCode: p.currencyCode,
      termsVersionSnapshot: p.termsVersionSnapshot,
      activatedAt: p.activatedAt.toISOString(),
      expiredAt: p.expiredAt ? p.expiredAt.toISOString() : null,
      isCurrentlyActiveWindow: inWindow,
      daysRemaining: computeDaysRemaining(now, p.endsAt),
      progressPercent: computePeriodProgressPercent(now, p.startsAt, p.endsAt),
    };
  });

  const activePeriod =
    periodDTOs.find((p) => p.isCurrentlyActiveWindow) ?? null;
  const scheduledPeriod =
    periodDTOs.find((p) => p.periodStatus === "SCHEDULED") ?? null;

  // Cek apakah ada order langganan yang sedang menunggu aktivasi / review
  const pendingOrder = await prisma.order.findFirst({
    where: {
      userId: ctx.user.id,
      orderType: "SUBSCRIPTION",
      orderStatus: {
        in: ["PAYMENT_CONFIRMED", "FULFILLMENT_PENDING", "REVIEW_REQUIRED"],
      },
    },
    orderBy: { createdAt: "desc" },
    include: {
      item: true,
      paymentAttempts: {
        where: { paymentStatus: "SUCCESS" },
        orderBy: { verifiedAt: "desc" },
        take: 1,
      },
    },
  });

  const pendingActivationOrder: PendingActivationOrderDTO | null = pendingOrder
    ? {
        orderId: pendingOrder.id,
        orderNumber: pendingOrder.orderNumber,
        orderStatus: pendingOrder.orderStatus,
        subscriptionAction: pendingOrder.subscriptionAction,
        packageCode: pendingOrder.item?.packageCodeSnapshot ?? null,
        packageName:
          pendingOrder.item?.itemNameSnapshot ?? "Paket Langganan OrcaPedia",
        packageVersionId: pendingOrder.item?.packageVersionId ?? null,
        totalAmount: Number(pendingOrder.totalAmount),
        verifiedPaymentReference:
          pendingOrder.paymentAttempts[0]?.providerPaymentReference ??
          pendingOrder.paymentAttempts[0]?.paymentAttemptNumber ??
          null,
        createdAt: pendingOrder.createdAt.toISOString(),
      }
    : null;

  // Tentukan effectiveStatus fail-closed
  let effectiveStatus: SubscriptionLifecycleContextResponse["subscription"]["effectiveStatus"];
  if (pendingOrder?.orderStatus === "REVIEW_REQUIRED") {
    effectiveStatus = "UNDER_REVIEW";
  } else if (currentSub.subscriptionKind === "FREE") {
    effectiveStatus =
      currentSub.subscriptionStatus === "SUSPENDED" ? "SUSPENDED" : "ACTIVE";
  } else if (currentSub.subscriptionStatus === "SUSPENDED") {
    effectiveStatus = "SUSPENDED";
  } else if (currentSub.subscriptionStatus === "CANCELLED") {
    effectiveStatus = "CANCELLED";
  } else if (currentSub.subscriptionStatus === "TERMINATED") {
    effectiveStatus = "TERMINATED";
  } else if (!activePeriod || currentSub.subscriptionStatus === "EXPIRED") {
    effectiveStatus = "EXPIRED";
  } else if (activePeriod.daysRemaining <= EXPIRING_SOON_DAYS) {
    effectiveStatus = "EXPIRING_SOON";
  } else {
    effectiveStatus = "ACTIVE";
  }

  // 5. Ledger kredit Level 3 Plus (sumber kebenaran: SUM(quantityDelta))
  let creditSummary: PlusCreditSummaryDTO = {
    eligible: false,
    periodId: null,
    grantedTotal: 0,
    remainingBalance: 0,
    expiresAt: null,
    rolloverAllowed: false,
    entries: [],
  };

  const targetCreditPeriod = activePeriod ?? periodDTOs[0] ?? null;
  if (
    currentSub.package.packageCode === "PLUS" &&
    targetCreditPeriod
  ) {
    const ledgerEntries = await prisma.subscriptionBenefitLedger.findMany({
      where: {
        subscriptionPeriodId: targetCreditPeriod.id,
        benefitCode: "LEVEL_3_ACCESS",
      },
      orderBy: { createdAt: "desc" },
    });
    const balance = ledgerEntries.reduce((acc, e) => acc + e.quantityDelta, 0);
    const grantedTotal = ledgerEntries
      .filter((e) => e.entryType === "GRANT")
      .reduce((acc, e) => acc + e.quantityDelta, 0);

    creditSummary = {
      eligible:
        currentSub.subscriptionStatus === "ACTIVE" && Boolean(activePeriod),
      periodId: targetCreditPeriod.id,
      grantedTotal: grantedTotal || 3,
      remainingBalance: Math.max(0, balance),
      expiresAt: targetCreditPeriod.endsAt,
      rolloverAllowed: false,
      entries: ledgerEntries.map((e) => ({
        id: e.id,
        entryType: e.entryType,
        quantityDelta: e.quantityDelta,
        balanceAfter: e.balanceAfter,
        sourceModule: e.sourceModule,
        sourceReference: e.sourceReference,
        reasonCode: e.reasonCode,
        expiresAt: e.expiresAt ? e.expiresAt.toISOString() : null,
        createdAt: e.createdAt.toISOString(),
      })),
    };
  }

  // 6. Katalog paket PB-15 untuk BenefitMatrix
  const packages = await prisma.subscriptionPackage.findMany({
    where: { packageStatus: "ACTIVE" },
    orderBy: { displayOrder: "asc" },
    include: {
      versions: {
        where: { versionStatus: "PUBLISHED" },
        orderBy: { versionNumber: "desc" },
        take: 1,
        include: {
          benefits: { orderBy: { displayOrder: "asc" } },
        },
      },
    },
  });

  const packageCatalog: PackageComparisonColumnDTO[] = packages
    .filter((p) => p.versions[0])
    .map((p) => {
      const v = p.versions[0];
      return {
        packageId: p.id,
        packageVersionId: v.id,
        packageCode: p.packageCode,
        packageName: p.packageName,
        priceAmount: Number(v.priceAmount),
        currencyCode: v.currencyCode,
        versionNumber: v.versionNumber,
        termsSummary: v.termsSummary,
        benefits: v.benefits.map((b) => ({
          benefitCode: b.benefitCode,
          accessMode: b.accessMode,
          limitValue: b.limitValue ? Number(b.limitValue) : null,
          limitUnit: b.limitUnit,
          periodValue: b.periodValue,
          periodUnit: b.periodUnit,
          rolloverAllowed: b.rolloverAllowed,
          displayLabel: b.displayLabel,
          termsText: b.termsText,
        })),
      };
    });

  // 7. Ringkasan konten satuan yang dibeli (PB-16 My Library — read-only, terpisah dari expiry langganan)
  const purchases = await prisma.userLearningUnitPurchase.findMany({
    where: {
      userId: ctx.user.id,
      entitlementStatus: "ACTIVE",
    },
    orderBy: { purchasedAt: "desc" },
    take: 5,
    include: {
      learningUnit: { select: { id: true, title: true } },
    },
  });
  const totalPurchases = await prisma.userLearningUnitPurchase.count({
    where: { userId: ctx.user.id, entitlementStatus: "ACTIVE" },
  });

  // 8. Daftar unit Level 3 untuk modal penukaran kredit Plus
  const level3Units = await prisma.learningUnit.findMany({
    where: { levelCode: "LEVEL_3", publicationStatus: "PUBLISHED" },
    orderBy: { unitCode: "asc" },
    take: 8,
    select: { id: true, unitCode: true, title: true, slug: true },
  });

  // 9. Pratinjau perpanjangan manual (kalender bulan, bukan 30 hari tetap)
  let renewalPreview: SubscriptionLifecycleContextResponse["subscription"]["renewalPreview"] =
    null;
  if (
    currentSub.subscriptionKind === "PAID" &&
    currentSub.subscriptionStatus !== "SUSPENDED"
  ) {
    const latestPublishedForPlan = packageCatalog.find(
      (c) => c.packageCode === currentSub.package.packageCode
    );
    const targetVerId =
      latestPublishedForPlan?.packageVersionId ?? currentSub.packageVersionId;
    const targetPrice =
      latestPublishedForPlan?.priceAmount ??
      Number(currentSub.packageVersion.priceAmount);
    const baseStart = scheduledPeriod
      ? new Date(scheduledPeriod.endsAt)
      : activePeriod
        ? new Date(activePeriod.endsAt)
        : now;
    const nextEnd = addCalendarMonthsUtc(baseStart, 1);

    renewalPreview = {
      eligible: true,
      packageVersionId: targetVerId,
      packageName: currentSub.package.packageName,
      priceAmount: targetPrice,
      nextStartsAt: baseStart.toISOString(),
      nextEndsAt: nextEnd.toISOString(),
      preservesRemainingDays: Boolean(activePeriod || scheduledPeriod),
    };
  }

  const benefits: SubscriptionBenefitItemDTO[] =
    currentSub.packageVersion.benefits.map((b) => ({
      benefitCode: b.benefitCode,
      accessMode: b.accessMode,
      limitValue: b.limitValue ? Number(b.limitValue) : null,
      limitUnit: b.limitUnit,
      periodValue: b.periodValue,
      periodUnit: b.periodUnit,
      rolloverAllowed: b.rolloverAllowed,
      displayLabel: b.displayLabel,
      termsText: b.termsText,
    }));

  // Kumpulkan semua histori lintas assignment user agar timeline komprehensif
  const allHistory = await prisma.subscriptionStatusHistory.findMany({
    where: {
      subscription: {
        userId: ctx.user.id,
        environment,
      },
    },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  const payload: SubscriptionLifecycleContextResponse = {
    ok: true,
    serverTime: now.toISOString(),
    environment,
    isDemoMode,
    user: {
      id: ctx.user.id,
      fullName: ctx.user.fullName,
      role: ctx.user.role,
    },
    subscription: {
      id: currentSub.id,
      subscriptionNumber: currentSub.subscriptionNumber,
      packageId: currentSub.packageId,
      packageVersionId: currentSub.packageVersionId,
      packageCode: currentSub.package.packageCode,
      packageName: currentSub.package.packageName,
      packageDescription: currentSub.package.packageDescription,
      priceAmount: Number(currentSub.packageVersion.priceAmount),
      currencyCode: currentSub.packageVersion.currencyCode,
      versionNumber: currentSub.packageVersion.versionNumber,
      subscriptionKind: currentSub.subscriptionKind,
      subscriptionStatus: currentSub.subscriptionStatus,
      effectiveStatus,
      renewalMode: currentSub.renewalMode,
      environment: currentSub.environment,
      startedAt: currentSub.startedAt.toISOString(),
      endedAt: currentSub.endedAt ? currentSub.endedAt.toISOString() : null,
      endReasonCode: currentSub.endReasonCode,
      activePeriod,
      scheduledPeriod,
      periods: periodDTOs,
      benefits,
      renewalPreview,
    },
    creditSummary,
    history: allHistory.map((h) => {
      const meta =
        h.safeMetadata &&
        typeof h.safeMetadata === "object" &&
        !Array.isArray(h.safeMetadata)
          ? (h.safeMetadata as Record<string, unknown>)
          : null;
      return {
        id: h.id,
        eventType: h.eventType,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        reasonCode: h.reasonCode,
        sourceType: h.sourceType,
        createdAt: h.createdAt.toISOString(),
        note: meta && typeof meta.note === "string" ? meta.note : null,
      };
    }),
    pendingActivationOrder,
    packageCatalog,
    purchasedContent: {
      totalActiveCount: totalPurchases,
      items: purchases.map((p) => ({
        id: p.id,
        learningUnitId: p.learningUnitId,
        title: p.learningUnit.title ?? "Materi Level 3",
        purchasedAt: p.purchasedAt.toISOString(),
      })),
    },
    redeemableLevel3Units: level3Units.map((u) => ({
      id: u.id,
      unitCode: u.unitCode,
      title: u.title ?? u.unitCode,
      slug: u.slug,
    })),
  };

  return NextResponse.json(payload);
}

export async function handleFulfillSubscriptionOrder(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, message: "Sesi tidak aktif." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Payload pemenuhan pesanan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = fulfillSubscriptionOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message:
          parsed.error.issues[0]?.message ?? "Parameter pemenuhan tidak valid.",
      },
      { status: 400 }
    );
  }

  const res = await fulfillSubscriptionOrder({
    orderId: parsed.data.orderId,
    userId: ctx.user.id,
    fulfillmentEventId: parsed.data.fulfillmentEventId,
    effectiveAt: parsed.data.effectiveAt
      ? new Date(parsed.data.effectiveAt)
      : undefined,
    approvedUpgradePolicy: parsed.data.approvedUpgradePolicy,
    correlationId: parsed.data.correlationId,
  });

  return NextResponse.json(res, { status: res.statusCode });
}

export async function handleEvaluateEntitlement(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, message: "Sesi tidak aktif." },
      { status: 401 }
    );
  }

  const url = new URL(req.url);
  const rawBenefit = url.searchParams.get("benefitCode") ?? "LEVEL_2_ACCESS";
  const parsed = evaluateEntitlementSchema.safeParse({
    benefitCode: rawBenefit,
    resourceId: url.searchParams.get("resourceId") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "Kode benefit tidak valid." },
      { status: 400 }
    );
  }

  const entitlement = await evaluateSubscriptionEntitlement({
    userId: ctx.user.id,
    benefitCode: parsed.data.benefitCode as SubscriptionBenefitCode,
  });

  return NextResponse.json({
    ok: true,
    entitlement,
  });
}

export async function handleRedeemSubscriptionCredit(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, message: "Sesi tidak aktif." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Payload penukaran kredit tidak valid." },
      { status: 400 }
    );
  }

  const parsed = redeemSubscriptionCreditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message:
          parsed.error.issues[0]?.message ?? "Data penukaran kredit tidak valid.",
      },
      { status: 400 }
    );
  }

  const res = await redeemSubscriptionCredit({
    userId: ctx.user.id,
    subscriptionPeriodId: parsed.data.subscriptionPeriodId,
    learningUnitId: parsed.data.learningUnitId,
    quantity: parsed.data.quantity,
    idempotencyKey: parsed.data.idempotencyKey,
  });

  return NextResponse.json(res, { status: res.statusCode });
}

export async function handleLifecycleManagementAction(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, message: "Sesi tidak aktif." },
      { status: 401 }
    );
  }

  if (!hasRole(ctx.user, ["ADMIN", "PAYMENT_OPS"])) {
    return NextResponse.json(
      {
        ok: false,
        code: "FORBIDDEN_RBAC",
        message:
          "Tindakan lifecycle ini hanya dapat dilakukan oleh administrator atau tim operasional berwenang.",
      },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Payload aksi lifecycle tidak valid." },
      { status: 400 }
    );
  }

  const parsed = lifecycleManagementActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message:
          parsed.error.issues[0]?.message ?? "Parameter aksi tidak valid.",
      },
      { status: 400 }
    );
  }

  if (parsed.data.action === "RUN_EXPIRY") {
    const summary = await runExpiryReconciliation({
      environment: getActiveSubscriptionEnvironment(),
    });
    return NextResponse.json({
      ok: true,
      summary,
      message: "Rekonsiliasi masa berlaku langganan selesai dijalankan.",
    });
  }

  if (!parsed.data.subscriptionId) {
    return NextResponse.json(
      { ok: false, message: "subscriptionId wajib disertakan." },
      { status: 400 }
    );
  }

  const res = await executeAdminLifecycleAction({
    subscriptionId: parsed.data.subscriptionId,
    action: parsed.data.action,
    reasonCode: parsed.data.reasonCode,
    note: parsed.data.note,
    actorUserId: ctx.user.id,
  });

  return NextResponse.json(res, { status: res.statusCode });
}
