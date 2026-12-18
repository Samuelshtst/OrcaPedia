import { advancedLearningUnits } from "@/modules/advanced_learning/data/advanced-learning";
import type {
  FulfillmentResult,
  LearningUnitPurchaseOffer,
  LearningUnitPurchaseOfferVersion,
  PendingContentOrder,
  PurchaseSystemCondition,
  ReadPurchaseOfferResponse,
  UserLearningUnitPurchase,
  UserPackageScenario,
  VerifiedPaymentEvent,
} from "../types/premium-content-purchase";

export const PB16_PURCHASES_STORAGE_KEY = "orcapedia-pb16-purchases-v1";
export const PB16_PENDING_ORDERS_STORAGE_KEY = "orcapedia-pb16-pending-orders-v1";
export const PB16_PLUS_CREDITS_STORAGE_KEY = "orcapedia-pb16-plus-credits-v1";
export const PB16_SCENARIO_STORAGE_KEY = "orcapedia-pb16-scenario-v1";
export const PB16_PLUS_UNLOCKED_STORAGE_KEY = "orcapedia-pb16-plus-unlocked-v1";
export const DEMO_USER_ID = "sim-user-raka-001";

const DEFAULT_TERMS_TEXT =
  "Pembelian satuan memberikan akses penuh terhadap satu canonical learning unit Level 3 (seluruh artikel dan video di dalamnya), termasuk pembaruan versi terbaru unit yang sama. Kepemilikan tersimpan di My Library dan tidak kedaluwarsa meskipun langganan berakhir. Jika materi ditahan karena kepatuhan atau ketersediaan, kepemilikan tetap tercatat. Ini pembayaran layanan edukasi OrcaPedia, bukan pembelian unit penyertaan reksa dana.";

export const purchaseOffers: LearningUnitPurchaseOffer[] = advancedLearningUnits.map(
  (unit) => ({
    id: `offer-${unit.id}`,
    learningUnitId: unit.id,
    offerCode: `L3-${unit.code}`,
    offerStatus: "ACTIVE",
    createdByUserId: "sim-admin-maker-01",
    updatedByUserId: null,
    createdAt: "2026-10-01T08:00:00+07:00",
    updatedAt: "2026-10-01T08:00:00+07:00",
  }),
);

export const purchaseOfferVersions: LearningUnitPurchaseOfferVersion[] =
  advancedLearningUnits.flatMap((unit) => [
    {
      id: `offer-ver-${unit.id}-v1`,
      purchaseOfferId: `offer-${unit.id}`,
      versionNumber: 1,
      priceAmount: 5000,
      currencyCode: "IDR",
      billingType: "ONE_TIME",
      accessScope: "LEARNING_UNIT",
      termsVersion: "TERMS-L3-2026.1",
      termsText: DEFAULT_TERMS_TEXT,
      effectiveFrom: "2026-10-01T08:00:00+07:00",
      effectiveTo: null,
      versionStatus: "PUBLISHED",
      createdByUserId: "sim-admin-maker-01",
      approvedByUserId: "sim-admin-checker-02",
      approvedAt: "2026-10-01T08:30:00+07:00",
      publishedAt: "2026-10-01T09:00:00+07:00",
      createdAt: "2026-10-01T08:00:00+07:00",
    },
    {
      id: `offer-ver-${unit.id}-v2`,
      purchaseOfferId: `offer-${unit.id}`,
      versionNumber: 2,
      priceAmount: 6000,
      currencyCode: "IDR",
      billingType: "ONE_TIME",
      accessScope: "LEARNING_UNIT",
      termsVersion: "TERMS-L3-2026.2",
      termsText: DEFAULT_TERMS_TEXT,
      effectiveFrom: "2026-12-18T00:00:00+07:00",
      effectiveTo: null,
      versionStatus: "SCHEDULED",
      createdByUserId: "sim-admin-maker-01",
      approvedByUserId: "sim-admin-checker-02",
      approvedAt: "2026-12-17T10:00:00+07:00",
      publishedAt: null,
      createdAt: "2026-12-17T09:00:00+07:00",
    },
  ]);

/**
 * Initial simulated purchases for My Library (WF-16 §3.3 & §6.3)
 */
export const initialSimulatedPurchases: UserLearningUnitPurchase[] = [
  {
    id: "sim-pur-01",
    userId: DEMO_USER_ID,
    learningUnitId: "advanced-33",
    purchaseOfferVersionId: "offer-ver-advanced-33-v1",
    sourceOrderId: "SIM-ORD-0192",
    sourceOrderItemId: "SIM-OI-0192-1",
    verifiedPaymentEventId: "SIM-EVT-0192",
    paymentReference: "SIM-PAY-QRIS-0192",
    entitlementStatus: "ACTIVE",
    purchasedAt: "2026-11-02T14:20:00+07:00",
    suspendedAt: null,
    revokedAt: null,
    statusReasonCode: null,
    statusReasonNote: null,
    createdAt: "2026-11-02T14:20:00+07:00",
    updatedAt: "2026-11-02T14:20:00+07:00",
    unitSlug: "konsentrasi-eksposur-portofolio",
    unitTitle: "Konsentrasi dan Eksposur Portofolio",
    unitCode: "LU-33",
    unitVersionNumber: 2,
    priceAmountSnapshot: 5000,
    offerVersionNumber: 1,
    contentAvailability: "AVAILABLE",
  },
  {
    id: "sim-pur-02",
    userId: DEMO_USER_ID,
    learningUnitId: "advanced-34",
    purchaseOfferVersionId: "offer-ver-advanced-34-v1",
    sourceOrderId: "SIM-ORD-0215",
    sourceOrderItemId: "SIM-OI-0215-1",
    verifiedPaymentEventId: "SIM-EVT-0215",
    paymentReference: "SIM-PAY-VA-0215",
    entitlementStatus: "SUSPENDED",
    purchasedAt: "2026-11-14T09:15:00+07:00",
    suspendedAt: "2026-12-01T11:00:00+07:00",
    revokedAt: null,
    statusReasonCode: "DUPLICATE_RECONCILIATION",
    statusReasonNote: "Sedang ditinjau oleh tim rekonsiliasi transaksi. Riwayat pembelian Anda tetap aman.",
    createdAt: "2026-11-14T09:15:00+07:00",
    updatedAt: "2026-12-01T11:00:00+07:00",
    unitSlug: "menilai-kinerja-vs-benchmark",
    unitTitle: "Menilai Kinerja terhadap Benchmark",
    unitCode: "LU-34",
    unitVersionNumber: 1,
    priceAmountSnapshot: 5000,
    offerVersionNumber: 1,
    contentAvailability: "AVAILABLE",
  },
  {
    id: "sim-pur-03",
    userId: DEMO_USER_ID,
    learningUnitId: "advanced-35",
    purchaseOfferVersionId: "offer-ver-advanced-35-v1",
    sourceOrderId: "SIM-ORD-0140",
    sourceOrderItemId: "SIM-OI-0140-1",
    verifiedPaymentEventId: "SIM-EVT-0140",
    paymentReference: "SIM-PAY-GOPAY-0140",
    entitlementStatus: "REVOKED",
    purchasedAt: "2026-10-18T16:45:00+07:00",
    suspendedAt: null,
    revokedAt: "2026-10-21T10:30:00+07:00",
    statusReasonCode: "VERIFIED_REFUND",
    statusReasonNote: "Pengembalian dana terverifikasi melalui kanal transaksi. Riwayat tetap tersimpan.",
    createdAt: "2026-10-18T16:45:00+07:00",
    updatedAt: "2026-10-21T10:30:00+07:00",
    unitSlug: "perubahan-komposisi-portofolio",
    unitTitle: "Perubahan Komposisi Portofolio",
    unitCode: "LU-35",
    unitVersionNumber: 1,
    priceAmountSnapshot: 5000,
    offerVersionNumber: 1,
    contentAvailability: "AVAILABLE",
  },
  {
    id: "sim-pur-04",
    userId: DEMO_USER_ID,
    learningUnitId: "advanced-37",
    purchaseOfferVersionId: "offer-ver-advanced-37-v1",
    sourceOrderId: "SIM-ORD-0244",
    sourceOrderItemId: "SIM-OI-0244-1",
    verifiedPaymentEventId: "SIM-EVT-0244",
    paymentReference: "SIM-PAY-QRIS-0244",
    entitlementStatus: "ACTIVE",
    purchasedAt: "2026-11-28T19:10:00+07:00",
    suspendedAt: null,
    revokedAt: null,
    statusReasonCode: null,
    statusReasonNote: null,
    createdAt: "2026-11-28T19:10:00+07:00",
    updatedAt: "2026-11-28T19:10:00+07:00",
    unitSlug: "studi-kasus-analisis-dua-produk-simulasi",
    unitTitle: "Studi Kasus: Menganalisis Dua Produk Simulasi",
    unitCode: "LU-37",
    unitVersionNumber: 1,
    priceAmountSnapshot: 5000,
    offerVersionNumber: 1,
    contentAvailability: "WITHHELD",
  },
];

export function formatRupiah(amount: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(amount)}`;
}

export function formatIndonesianDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function getActiveOfferForUnit(
  learningUnitId: string,
  condition: PurchaseSystemCondition = "normal",
): ReadPurchaseOfferResponse {
  const offer = purchaseOffers.find((item) => item.learningUnitId === learningUnitId);
  if (!offer || offer.offerStatus !== "ACTIVE" || condition === "offer_paused") {
    return {
      learningUnitId,
      learningLevel: "LEVEL_3",
      purchaseAvailable: false,
      offerVersionId: null,
      offerVersionNumber: null,
      priceAmount: null,
      currency: "IDR",
      billingType: "ONE_TIME",
      accessScope: "LEARNING_UNIT",
      termsVersion: null,
      termsText: null,
    };
  }

  const targetVersionNumber = condition === "price_changed" ? 2 : 1;
  const version = purchaseOfferVersions.find(
    (v) => v.purchaseOfferId === offer.id && v.versionNumber === targetVersionNumber,
  );

  if (!version) {
    return {
      learningUnitId,
      learningLevel: "LEVEL_3",
      purchaseAvailable: false,
      offerVersionId: null,
      offerVersionNumber: null,
      priceAmount: null,
      currency: "IDR",
      billingType: "ONE_TIME",
      accessScope: "LEARNING_UNIT",
      termsVersion: null,
      termsText: null,
    };
  }

  return {
    learningUnitId,
    learningLevel: "LEVEL_3",
    purchaseAvailable: true,
    offerVersionId: version.id,
    offerVersionNumber: version.versionNumber,
    priceAmount: version.priceAmount,
    currency: version.currencyCode,
    billingType: version.billingType,
    accessScope: version.accessScope,
    termsVersion: version.termsVersion,
    termsText: version.termsText,
  };
}

/**
 * Simulated PB-16 fulfillment handler for PB-19 VerifiedPaymentEvent (DT-16 §13.3, UF-16 AF-06/AF-14/EF-04/EF-06)
 */
export function fulfillVerifiedPaymentEvent(
  event: VerifiedPaymentEvent,
  existingPurchases: UserLearningUnitPurchase[],
): FulfillmentResult {
  if (
    event.eventType !== "CONTENT_PURCHASE_PAYMENT_SUCCEEDED" ||
    !event.eventId.trim() ||
    !event.orderItemId.trim() ||
    !event.paymentReference.trim()
  ) {
    return {
      ok: false,
      code: "INVALID_EVENT",
      message: "Event pembayaran tidak valid dan ditolak.",
    };
  }

  if (event.currency !== "IDR") {
    return {
      ok: false,
      code: "CURRENCY_MISMATCH",
      message: "Mata uang transaksi tidak sesuai dengan penawaran IDR.",
    };
  }

  // Idempotency check (AF-14): same eventId or same sourceOrderItemId
  const replayed = existingPurchases.find(
    (item) =>
      item.verifiedPaymentEventId === event.eventId ||
      item.sourceOrderItemId === event.orderItemId,
  );
  if (replayed) {
    return {
      ok: true,
      idempotentReplay: true,
      purchase: replayed,
    };
  }

  // Partial unique check (DT-16 §5.3): one ACTIVE entitlement per (userId, learningUnitId)
  const alreadyOwned = existingPurchases.find(
    (item) =>
      item.userId === event.userId &&
      item.learningUnitId === event.learningUnitId &&
      item.entitlementStatus === "ACTIVE",
  );
  if (alreadyOwned) {
    return {
      ok: false,
      code: "ALREADY_OWNED",
      message:
        "Unit ini sudah memiliki kepemilikan aktif. Kasus diteruskan ke rekonsiliasi PB-17/PB-19.",
    };
  }

  const offerVersion = purchaseOfferVersions.find(
    (v) => v.id === event.purchaseOfferVersionId,
  );
  if (!offerVersion) {
    return {
      ok: false,
      code: "OFFER_VERSION_NOT_FOUND",
      message: "Versi penawaran tidak ditemukan.",
    };
  }

  if (event.verifiedAmount !== offerVersion.priceAmount) {
    return {
      ok: false,
      code: "AMOUNT_MISMATCH",
      message: "Nominal pembayaran terverifikasi tidak cocok dengan snapshot harga penawaran.",
    };
  }

  const unit = advancedLearningUnits.find((u) => u.id === event.learningUnitId);
  const nowIso = event.verifiedAt;

  const newPurchase: UserLearningUnitPurchase = {
    id: `sim-pur-${Date.now()}`,
    userId: event.userId,
    learningUnitId: event.learningUnitId,
    purchaseOfferVersionId: event.purchaseOfferVersionId,
    sourceOrderId: event.orderId,
    sourceOrderItemId: event.orderItemId,
    verifiedPaymentEventId: event.eventId,
    paymentReference: event.paymentReference,
    entitlementStatus: "ACTIVE",
    purchasedAt: nowIso,
    suspendedAt: null,
    revokedAt: null,
    statusReasonCode: null,
    statusReasonNote: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    unitSlug: unit?.slug ?? event.learningUnitId,
    unitTitle: unit?.title ?? "Unit Level 3",
    unitCode: unit?.code ?? "LU-3X",
    unitVersionNumber: 2,
    priceAmountSnapshot: offerVersion.priceAmount,
    offerVersionNumber: offerVersion.versionNumber,
    contentAvailability: "AVAILABLE",
  };

  return {
    ok: true,
    idempotentReplay: false,
    purchase: newPurchase,
  };
}

export function loadPurchasesFromStorage(): UserLearningUnitPurchase[] {
  if (typeof window === "undefined") return initialSimulatedPurchases;
  try {
    const raw = window.sessionStorage.getItem(PB16_PURCHASES_STORAGE_KEY);
    if (!raw) return initialSimulatedPurchases;
    const parsed = JSON.parse(raw) as UserLearningUnitPurchase[];
    return Array.isArray(parsed) ? parsed : initialSimulatedPurchases;
  } catch {
    return initialSimulatedPurchases;
  }
}

export function savePurchasesToStorage(purchases: UserLearningUnitPurchase[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PB16_PURCHASES_STORAGE_KEY, JSON.stringify(purchases));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function loadPendingOrdersFromStorage(): PendingContentOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(PB16_PENDING_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PendingContentOrder[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePendingOrdersToStorage(orders: PendingContentOrder[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PB16_PENDING_ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage errors in demo mode
  }
}

export function loadPlusCreditsFromStorage(): number {
  if (typeof window === "undefined") return 2;
  try {
    const raw = window.sessionStorage.getItem(PB16_PLUS_CREDITS_STORAGE_KEY);
    if (raw === null) return 2;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= 3 ? parsed : 2;
  } catch {
    return 2;
  }
}

export function savePlusCreditsToStorage(credits: number): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PB16_PLUS_CREDITS_STORAGE_KEY, String(credits));
  } catch {
    // Ignore storage errors in demo mode
  }
}

export function loadPlusUnlockedUnitsFromStorage(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(PB16_PLUS_UNLOCKED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePlusUnlockedUnitsToStorage(unitIds: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PB16_PLUS_UNLOCKED_STORAGE_KEY, JSON.stringify(unitIds));
  } catch {
    // Ignore storage errors in demo mode
  }
}

export function loadScenarioFromStorage(): UserPackageScenario {
  if (typeof window === "undefined") return "BASIC_ACTIVE";
  try {
    const raw = window.sessionStorage.getItem(PB16_SCENARIO_STORAGE_KEY);
    const valid: UserPackageScenario[] = [
      "visitor",
      "FREE",
      "BASIC_ACTIVE",
      "BASIC_EXPIRED",
      "PLUS_WITH_CREDITS",
      "PLUS_NO_CREDITS",
      "PREMIUM_ACTIVE",
    ];
    if (raw && valid.includes(raw as UserPackageScenario)) {
      return raw as UserPackageScenario;
    }
    return "BASIC_ACTIVE";
  } catch {
    return "BASIC_ACTIVE";
  }
}

export function saveScenarioToStorage(scenario: UserPackageScenario): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PB16_SCENARIO_STORAGE_KEY, scenario);
  } catch {
    // Ignore storage errors in demo mode
  }
}

export function getPackageLabel(scenario: UserPackageScenario): string {
  switch (scenario) {
    case "visitor":
      return "Tamu";
    case "FREE":
      return "Free";
    case "BASIC_ACTIVE":
      return "Basic";
    case "BASIC_EXPIRED":
      return "Basic (Berakhir)";
    case "PLUS_WITH_CREDITS":
    case "PLUS_NO_CREDITS":
      return "Plus";
    case "PREMIUM_ACTIVE":
      return "Premium";
  }
}
