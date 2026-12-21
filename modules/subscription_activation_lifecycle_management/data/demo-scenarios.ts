import type {
  DemoLifecycleScenarioId,
  SubscriptionLifecycleContextResponse,
} from "../types/subscription-lifecycle";

export const DEMO_SCENARIO_OPTIONS: Array<{
  id: DemoLifecycleScenarioId;
  label: string;
}> = [
  { id: "LIVE_DB", label: "Data Akun Saat Ini (Server DB)" },
  { id: "FREE_DEFAULT", label: "Free (Default)" },
  { id: "PROCESSING_ACTIVATION", label: "Memproses Aktivasi" },
  { id: "PLUS_ACTIVE", label: "Plus Aktif (2/3 kredit)" },
  { id: "PLUS_EXPIRING_SOON", label: "Plus Hampir Berakhir (5 hari)" },
  { id: "PREMIUM_ACTIVE", label: "Premium Aktif" },
  { id: "EXPIRED", label: "Kedaluwarsa" },
  { id: "SUSPENDED", label: "Ditangguhkan" },
  { id: "UNDER_REVIEW", label: "Perlu Tinjauan" },
  { id: "LOAD_ERROR", label: "Gagal Muat (Fail-Closed)" },
];

/**
 * Menghasilkan override tampilan pratinjau khusus mode DEMO (WF-20 §5)
 * tanpa mengubah data di server/database.
 */
export function applyDemoScenarioPreview(
  base: SubscriptionLifecycleContextResponse,
  scenario: DemoLifecycleScenarioId
): SubscriptionLifecycleContextResponse {
  if (scenario === "LIVE_DB" || scenario === "LOAD_ERROR") {
    return base;
  }

  const plusPkg = base.packageCatalog.find((p) => p.packageCode === "PLUS");
  const premiumPkg = base.packageCatalog.find(
    (p) => p.packageCode === "PREMIUM"
  );
  const freePkg = base.packageCatalog.find((p) => p.packageCode === "FREE");

  const startIso = "2026-12-18T00:00:00.000Z";
  const endIso = "2027-01-18T00:00:00.000Z";

  if (scenario === "FREE_DEFAULT" && freePkg) {
    return {
      ...base,
      pendingActivationOrder: null,
      subscription: {
        ...base.subscription,
        packageCode: "FREE",
        packageName: "Free",
        packageDescription: "Paket dasar gratis tanpa masa kedaluwarsa.",
        priceAmount: 0,
        subscriptionKind: "FREE",
        subscriptionStatus: "ACTIVE",
        effectiveStatus: "ACTIVE",
        activePeriod: null,
        scheduledPeriod: null,
        periods: [],
        benefits: freePkg.benefits,
        renewalPreview: null,
      },
      creditSummary: {
        eligible: false,
        periodId: null,
        grantedTotal: 0,
        remainingBalance: 0,
        expiresAt: null,
        rolloverAllowed: false,
        entries: [],
      },
    };
  }

  if (scenario === "PROCESSING_ACTIVATION" && freePkg) {
    return {
      ...base,
      subscription: {
        ...base.subscription,
        packageCode: "FREE",
        packageName: "Free",
        priceAmount: 0,
        subscriptionKind: "FREE",
        subscriptionStatus: "ACTIVE",
        effectiveStatus: "ACTIVE",
        activePeriod: null,
        scheduledPeriod: null,
        benefits: freePkg.benefits,
        renewalPreview: null,
      },
      pendingActivationOrder: {
        orderId: "demo-processing-order",
        orderNumber: "ORD-20261219-DEMO01",
        orderStatus: "PAYMENT_CONFIRMED",
        subscriptionAction: "NEW",
        packageCode: "PLUS",
        packageName: "Paket Plus (1 Bulan)",
        packageVersionId: plusPkg?.packageVersionId ?? null,
        totalAmount: 15000,
        verifiedPaymentReference: "SIM-VERIFIED-9901",
        createdAt: base.serverTime,
      },
    };
  }

  if (scenario === "PLUS_ACTIVE" || scenario === "PLUS_EXPIRING_SOON") {
    const isSoon = scenario === "PLUS_EXPIRING_SOON";
    const daysRemaining = isSoon ? 5 : 18;
    const progressPercent = isSoon ? 84 : 42;
    const period = {
      id: "demo-period-plus",
      periodSequence: 1,
      packageVersionId: plusPkg?.packageVersionId ?? base.subscription.packageVersionId,
      packageCode: "PLUS" as const,
      packageName: "Plus",
      periodAction: "NEW" as const,
      periodStatus: "ACTIVE" as const,
      startsAt: startIso,
      endsAt: endIso,
      priceAmountSnapshot: 15000,
      currencyCode: "IDR",
      termsVersionSnapshot: "S&K-ORCA-v1.0",
      activatedAt: startIso,
      expiredAt: null,
      isCurrentlyActiveWindow: true,
      daysRemaining,
      progressPercent,
    };

    return {
      ...base,
      pendingActivationOrder: null,
      subscription: {
        ...base.subscription,
        packageCode: "PLUS",
        packageName: "Plus",
        priceAmount: 15000,
        subscriptionKind: "PAID",
        subscriptionStatus: "ACTIVE",
        effectiveStatus: isSoon ? "EXPIRING_SOON" : "ACTIVE",
        activePeriod: period,
        scheduledPeriod: null,
        periods: [period],
        benefits: plusPkg?.benefits ?? base.subscription.benefits,
        renewalPreview: {
          eligible: true,
          packageVersionId: plusPkg?.packageVersionId ?? base.subscription.packageVersionId,
          packageName: "Plus",
          priceAmount: 15000,
          nextStartsAt: endIso,
          nextEndsAt: "2027-02-18T00:00:00.000Z",
          preservesRemainingDays: true,
        },
      },
      creditSummary: {
        eligible: true,
        periodId: period.id,
        grantedTotal: 3,
        remainingBalance: 2,
        expiresAt: endIso,
        rolloverAllowed: false,
        entries: [
          {
            id: "demo-led-2",
            entryType: "REDEEM",
            quantityDelta: -1,
            balanceAfter: 2,
            sourceModule: "PB16",
            sourceReference: "LU-L3-01",
            reasonCode: "CONTENT_REDEMPTION",
            expiresAt: endIso,
            createdAt: "2026-12-20T03:00:00.000Z",
          },
          {
            id: "demo-led-1",
            entryType: "GRANT",
            quantityDelta: 3,
            balanceAfter: 3,
            sourceModule: "PB20",
            sourceReference: "ORD-DEMO-PLUS",
            reasonCode: "PLUS_PERIOD_GRANT",
            expiresAt: endIso,
            createdAt: startIso,
          },
        ],
      },
    };
  }

  if (scenario === "PREMIUM_ACTIVE" && premiumPkg) {
    const period = {
      id: "demo-period-prem",
      periodSequence: 1,
      packageVersionId: premiumPkg.packageVersionId,
      packageCode: "PREMIUM" as const,
      packageName: "Premium",
      periodAction: "NEW" as const,
      periodStatus: "ACTIVE" as const,
      startsAt: startIso,
      endsAt: endIso,
      priceAmountSnapshot: 30000,
      currencyCode: "IDR",
      termsVersionSnapshot: "S&K-ORCA-v1.0",
      activatedAt: startIso,
      expiredAt: null,
      isCurrentlyActiveWindow: true,
      daysRemaining: 21,
      progressPercent: 32,
    };

    return {
      ...base,
      pendingActivationOrder: null,
      subscription: {
        ...base.subscription,
        packageCode: "PREMIUM",
        packageName: "Premium",
        priceAmount: 30000,
        subscriptionKind: "PAID",
        subscriptionStatus: "ACTIVE",
        effectiveStatus: "ACTIVE",
        activePeriod: period,
        scheduledPeriod: null,
        periods: [period],
        benefits: premiumPkg.benefits,
        renewalPreview: {
          eligible: true,
          packageVersionId: premiumPkg.packageVersionId,
          packageName: "Premium",
          priceAmount: 30000,
          nextStartsAt: endIso,
          nextEndsAt: "2027-02-18T00:00:00.000Z",
          preservesRemainingDays: true,
        },
      },
      creditSummary: {
        eligible: false,
        periodId: null,
        grantedTotal: 0,
        remainingBalance: 0,
        expiresAt: null,
        rolloverAllowed: false,
        entries: [],
      },
    };
  }

  if (scenario === "EXPIRED") {
    const expiredPeriod = {
      id: "demo-period-exp",
      periodSequence: 1,
      packageVersionId: plusPkg?.packageVersionId ?? base.subscription.packageVersionId,
      packageCode: "PLUS" as const,
      packageName: "Plus",
      periodAction: "NEW" as const,
      periodStatus: "EXPIRED" as const,
      startsAt: "2026-11-18T00:00:00.000Z",
      endsAt: "2026-12-18T00:00:00.000Z",
      priceAmountSnapshot: 15000,
      currencyCode: "IDR",
      termsVersionSnapshot: "S&K-ORCA-v1.0",
      activatedAt: "2026-11-18T00:00:00.000Z",
      expiredAt: "2026-12-18T00:00:00.000Z",
      isCurrentlyActiveWindow: false,
      daysRemaining: 0,
      progressPercent: 100,
    };

    return {
      ...base,
      pendingActivationOrder: null,
      subscription: {
        ...base.subscription,
        packageCode: "PLUS",
        packageName: "Plus",
        priceAmount: 15000,
        subscriptionKind: "PAID",
        subscriptionStatus: "EXPIRED",
        effectiveStatus: "EXPIRED",
        activePeriod: null,
        scheduledPeriod: null,
        periods: [expiredPeriod],
        renewalPreview: {
          eligible: true,
          packageVersionId: plusPkg?.packageVersionId ?? base.subscription.packageVersionId,
          packageName: "Plus",
          priceAmount: 15000,
          nextStartsAt: base.serverTime,
          nextEndsAt: endIso,
          preservesRemainingDays: false,
        },
      },
      creditSummary: {
        eligible: false,
        periodId: expiredPeriod.id,
        grantedTotal: 3,
        remainingBalance: 0,
        expiresAt: expiredPeriod.endsAt,
        rolloverAllowed: false,
        entries: [
          {
            id: "demo-led-exp",
            entryType: "EXPIRE",
            quantityDelta: -2,
            balanceAfter: 0,
            sourceModule: "LIFECYCLE_WORKER",
            sourceReference: expiredPeriod.id,
            reasonCode: "PERIOD_END_UNUSED_CREDIT",
            expiresAt: expiredPeriod.endsAt,
            createdAt: expiredPeriod.endsAt,
          },
          {
            id: "demo-led-red",
            entryType: "REDEEM",
            quantityDelta: -1,
            balanceAfter: 2,
            sourceModule: "PB16",
            sourceReference: "LU-L3-01",
            reasonCode: "CONTENT_REDEMPTION",
            expiresAt: expiredPeriod.endsAt,
            createdAt: "2026-11-25T02:00:00.000Z",
          },
          {
            id: "demo-led-gr",
            entryType: "GRANT",
            quantityDelta: 3,
            balanceAfter: 3,
            sourceModule: "PB20",
            sourceReference: "ORD-DEMO-EXP",
            reasonCode: "PLUS_PERIOD_GRANT",
            expiresAt: expiredPeriod.endsAt,
            createdAt: expiredPeriod.startsAt,
          },
        ],
      },
    };
  }

  if (scenario === "SUSPENDED") {
    return {
      ...base,
      pendingActivationOrder: null,
      subscription: {
        ...base.subscription,
        packageCode: "PLUS",
        packageName: "Plus",
        priceAmount: 15000,
        subscriptionKind: "PAID",
        subscriptionStatus: "SUSPENDED",
        effectiveStatus: "SUSPENDED",
        renewalPreview: null,
      },
      creditSummary: {
        eligible: false,
        periodId: null,
        grantedTotal: 3,
        remainingBalance: 0,
        expiresAt: null,
        rolloverAllowed: false,
        entries: [],
      },
    };
  }

  // UNDER_REVIEW
  return {
    ...base,
    subscription: {
      ...base.subscription,
      effectiveStatus: "UNDER_REVIEW",
    },
    pendingActivationOrder: {
      orderId: "demo-review-order",
      orderNumber: "ORD-20261219-REV09",
      orderStatus: "REVIEW_REQUIRED",
      subscriptionAction: "UPGRADE",
      packageCode: "PREMIUM",
      packageName: "Paket Premium (1 Bulan)",
      packageVersionId: premiumPkg?.packageVersionId ?? null,
      totalAmount: 30000,
      verifiedPaymentReference: "SIM-VERIFIED-REV09",
      createdAt: base.serverTime,
    },
  };
}
