import type {
  CheckoutOfferScenario,
  CheckoutScenarioKey,
  OrderActorType,
  OrderHeader,
  OrderItem,
  OrderReasonCode,
  OrderRecord,
  OrderStatus,
  OrderStatusHistoryEntry,
  PaymentMethodCatalogItem,
  ServiceResult,
} from "../types/subscription-checkout";

export const PB17_ORDERS_STORAGE_KEY = "orcapedia-pb17-orders-v1";
export const PB15_HANDOFF_STORAGE_KEY = "orcapedia-demo-package-handoff";
export const PB16_HANDOFF_STORAGE_KEY = "orcapedia-demo-content-handoff";
export const PB17_DEMO_USER_ID = "sim-user-nadia-001";
export const PB17_TERMS_VERSION = "S&K-ORCA-v1.0";

const EDUCATION_DISCLAIMER =
  "Pembayaran ini hanya untuk layanan edukasi OrcaPedia, bukan pembelian unit penyertaan reksa dana. OrcaPedia tidak menghimpun atau menyimpan dana investasi.";

/**
 * Skenario checkout baseline (WF-17 & PRD §5.4–§5.5).
 * Harga diambil dari sumber versi PB-15/PB-16 (simulasi server-side).
 */
export const CHECKOUT_SCENARIOS: Record<CheckoutScenarioKey, CheckoutOfferScenario> = {
  new: {
    key: "new",
    orderType: "SUBSCRIPTION",
    subscriptionAction: "NEW",
    itemType: "SUBSCRIPTION_PACKAGE",
    badgeLabel: "Langganan Baru",
    name: "Paket Plus",
    subtitle: "Untuk pembelajar yang ingin lanjut ke analisis FFS dan kredit Level 3.",
    priceAmount: 15000,
    periodLabel: "1 bulan kalender",
    currentUserPlan: "Free",
    versionLabel: "PKG-PLUS v1",
    packageVersionId: "pkg-ver-plus-v1",
    packageCode: "PLUS",
    purchaseOfferVersionId: null,
    learningUnitId: null,
    benefits: [
      "Akses Level 1 & Level 2 tanpa batas kuota",
      "3 sesi Orca FFS Lab / periode",
      "3 kredit materi Level 3 / periode (tidak rollover)",
      "Advanced Simulation terbatas & kuis Level 1–3",
    ],
    contextNote:
      "Masa aktif 1 bulan kalender sejak pembayaran terverifikasi dan aktivasi dikonfirmasi. Perpanjangan dilakukan manual — tidak ada auto-debit.",
    accessScope: "SUBSCRIPTION_PERIOD",
  },
  renewal: {
    key: "renewal",
    orderType: "SUBSCRIPTION",
    subscriptionAction: "RENEWAL",
    itemType: "SUBSCRIPTION_PACKAGE",
    badgeLabel: "Perpanjang Manual",
    name: "Paket Basic",
    subtitle: "Perpanjangan manual untuk masa aktif 30 hari berikutnya.",
    priceAmount: 5000,
    periodLabel: "1 bulan kalender",
    currentUserPlan: "Basic",
    versionLabel: "PKG-BASIC v1",
    packageVersionId: "pkg-ver-basic-v1",
    packageCode: "BASIC",
    purchaseOfferVersionId: null,
    learningUnitId: null,
    benefits: [
      "Akses Level 1 & Level 2 tanpa batas kuota",
      "Dapat membeli materi Level 3 satuan (Rp5.000/unit)",
      "Timer kuota 5 jam tidak lagi membatasi belajar",
      "Kuis dan progres Level 1–2",
    ],
    contextNote:
      "Paket Basic Anda berakhir 24 Des 2026. Perpanjangan manual menyambung setelah masa berjalan selesai — tanpa auto-debit.",
    accessScope: "SUBSCRIPTION_PERIOD",
  },
  upgrade: {
    key: "upgrade",
    orderType: "SUBSCRIPTION",
    subscriptionAction: "UPGRADE",
    itemType: "SUBSCRIPTION_PACKAGE",
    badgeLabel: "Upgrade Segera",
    name: "Paket Plus",
    subtitle: "Upgrade dari Basic ke Plus untuk kredit Level 3 dan Orca FFS Lab.",
    priceAmount: 15000,
    periodLabel: "1 bulan kalender",
    currentUserPlan: "Basic",
    versionLabel: "PKG-PLUS v1",
    packageVersionId: "pkg-ver-plus-v1",
    packageCode: "PLUS",
    purchaseOfferVersionId: null,
    learningUnitId: null,
    benefits: [
      "Akses Level 1 & Level 2 tanpa batas kuota",
      "3 sesi Orca FFS Lab / periode",
      "3 kredit materi Level 3 / periode",
      "Advanced Simulation terbatas & kuis Level 1–3",
    ],
    contextNote:
      "Upgrade berlaku segera setelah pembayaran terverifikasi dan aktivasi dikonfirmasi PB-20.",
    accessScope: "SUBSCRIPTION_PERIOD",
  },
  content: {
    key: "content",
    orderType: "CONTENT_PURCHASE",
    subscriptionAction: null,
    itemType: "LEVEL_3_LEARNING_UNIT",
    badgeLabel: "Beli Konten Level 3",
    name: "Analisis Volatilitas, Drawdown & Risk-Adjusted Return",
    subtitle:
      "Level 3 · 1 canonical learning unit (artikel & video). Studi kasus memakai data simulasi.",
    priceAmount: 5000,
    periodLabel: "Akses selamanya di My Library",
    currentUserPlan: "Basic",
    versionLabel: "OFR-L3-32 v1",
    packageVersionId: null,
    packageCode: null,
    purchaseOfferVersionId: "offer-ver-advanced-32-v1",
    learningUnitId: "advanced-32",
    benefits: [
      "Akses penuh 1 learning unit Level 3 (artikel + video)",
      "Tersimpan permanen di My Library walau langganan berakhir",
      "Termasuk pembaruan versi terbaru unit yang sama",
      "Kuis penilaian & ringkasan poin utama",
    ],
    contextNote:
      "Pembelian satuan tersedia untuk pengguna Basic aktif. Konten bersifat edukasi, bukan rekomendasi produk reksa dana.",
    accessScope: "LEARNING_UNIT_LIFETIME_PURCHASE",
  },
};

/**
 * Katalog metode pembayaran (delegasi read PB-18).
 * Hanya metode aktif yang dapat dipilih; metode nonaktif ditampilkan redup dengan alasan.
 */
export const PAYMENT_METHOD_CATALOG: PaymentMethodCatalogItem[] = [
  {
    id: "qris",
    name: "QRIS",
    description: "Pindai dengan semua e-wallet & m-banking yang mendukung QRIS",
    category: "QRIS",
    active: true,
  },
  {
    id: "va-bca",
    name: "Virtual Account BCA",
    description: "Transfer via BCA mobile, myBCA, atau ATM BCA",
    category: "VIRTUAL_ACCOUNT",
    active: true,
  },
  {
    id: "va-mandiri",
    name: "Virtual Account Mandiri",
    description: "Transfer via Livin' by Mandiri atau ATM Mandiri",
    category: "VIRTUAL_ACCOUNT",
    active: true,
  },
  {
    id: "va-bri",
    name: "Virtual Account BRI",
    description: "Transfer via BRImo atau ATM BRI",
    category: "VIRTUAL_ACCOUNT",
    active: true,
  },
  {
    id: "va-bni",
    name: "Virtual Account BNI",
    description: "Transfer via wondr by BNI / m-banking atau ATM BNI",
    category: "VIRTUAL_ACCOUNT",
    active: true,
  },
  {
    id: "va-jago",
    name: "Virtual Account Bank Jago",
    description: "Transfer langsung dari aplikasi Bank Jago",
    category: "VIRTUAL_ACCOUNT",
    active: true,
  },
  {
    id: "ewallet-direct",
    name: "E-Wallet Langsung (GoPay / ShopeePay)",
    description: "Sedang tidak tersedia (dinonaktifkan sementara di PB-18)",
    category: "EWALLET",
    active: false,
    disabledReason: "Metode pembayaran belum diaktifkan pada katalog PB-18.",
  },
];

/**
 * Transition Matrix sesuai DT-17 §6.
 */
const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  CREATED: ["AWAITING_PAYMENT", "CANCELLED", "EXPIRED"],
  AWAITING_PAYMENT: ["PAYMENT_CONFIRMED", "CANCELLED", "EXPIRED"],
  PAYMENT_CONFIRMED: ["FULFILLMENT_PENDING", "REVIEW_REQUIRED"],
  FULFILLMENT_PENDING: ["COMPLETED", "REVIEW_REQUIRED"],
  COMPLETED: [],
  CANCELLED: ["REVIEW_REQUIRED"],
  EXPIRED: ["REVIEW_REQUIRED"],
  REVIEW_REQUIRED: [],
};

export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/**
 * Seed data riwayat order historis (WF-17 & mo17_subscription-checkout.html).
 */
export const SEED_ORDER_RECORDS: OrderRecord[] = [
  {
    header: {
      id: "ord-seed-1002",
      orderNumber: "OP-20261215-1002",
      userId: PB17_DEMO_USER_ID,
      orderType: "SUBSCRIPTION",
      orderStatus: "REVIEW_REQUIRED",
      subscriptionAction: "UPGRADE",
      subtotalAmount: 15000,
      discountAmount: 0,
      feeAmount: 0,
      taxAmount: 0,
      totalAmount: 15000,
      currencyCode: "IDR",
      idempotencyKey: "seed-idem-1002",
      invoiceNumber: "INV-20261215-1002",
      invoiceIssuedAt: "2026-12-15T09:10:00+07:00",
      invoiceDueAt: "2026-12-15T09:40:00+07:00",
      checkoutMode: "SIMULATED",
      termsVersion: PB17_TERMS_VERSION,
      termsAcceptedAt: "2026-12-15T09:09:50+07:00",
      expiresAt: "2026-12-15T09:40:00+07:00",
      completedAt: null,
      cancelledAt: null,
      expiredAt: "2026-12-15T09:40:02+07:00",
      createdAt: "2026-12-15T09:10:00+07:00",
      updatedAt: "2026-12-15T09:45:12+07:00",
    },
    item: {
      id: "oi-seed-1002",
      orderId: "ord-seed-1002",
      itemType: "SUBSCRIPTION_PACKAGE",
      packageVersionId: "pkg-ver-plus-v1",
      purchaseOfferVersionId: null,
      learningUnitId: null,
      packageCodeSnapshot: "PLUS",
      itemNameSnapshot: "Paket Plus",
      itemDescriptionSnapshot: "Langganan · Upgrade Segera · 30 hari",
      itemVersionSnapshot: "PKG-PLUS v1",
      benefitSnapshot: {
        schemaVersion: "1.0",
        items: CHECKOUT_SCENARIOS.upgrade.benefits,
      },
      accessScopeSnapshot: "SUBSCRIPTION_PERIOD",
      quantity: 1,
      unitPriceAmount: 15000,
      lineDiscountAmount: 0,
      lineTotalAmount: 15000,
      currencyCode: "IDR",
      termsSnapshot: {
        schemaVersion: "1.0",
        termsVersion: PB17_TERMS_VERSION,
        accessType: "Upgrade Langganan Bulanan",
        billingInterval: "MONTHLY",
        manualRenewalOnly: true,
        noProrataDisclosure:
          "Masa Basic berakhir saat Plus aktif. Tidak ada prorata otomatis.",
        educationOnlyDisclaimer: EDUCATION_DISCLAIMER,
      },
      createdAt: "2026-12-15T09:10:00+07:00",
    },
    history: [
      {
        id: "hist-1002-1",
        orderId: "ord-seed-1002",
        fromStatus: null,
        toStatus: "CREATED",
        reasonCode: "ORDER_CREATED",
        actorType: "USER",
        actorReference: PB17_DEMO_USER_ID,
        sourceEventId: null,
        correlationId: "corr-1002",
        note: "Order dan invoice diterbitkan dengan snapshot harga terkunci.",
        createdAt: "2026-12-15T09:10:00+07:00",
      },
      {
        id: "hist-1002-2",
        orderId: "ord-seed-1002",
        fromStatus: "CREATED",
        toStatus: "AWAITING_PAYMENT",
        reasonCode: "PAYMENT_INITIATED",
        actorType: "PB19",
        actorReference: "pb19-gateway",
        sourceEventId: "evt-init-1002",
        correlationId: "corr-1002",
        note: "Instruksi pembayaran QRIS diterbitkan.",
        createdAt: "2026-12-15T09:10:15+07:00",
      },
      {
        id: "hist-1002-3",
        orderId: "ord-seed-1002",
        fromStatus: "AWAITING_PAYMENT",
        toStatus: "EXPIRED",
        reasonCode: "ORDER_EXPIRED",
        actorType: "SYSTEM",
        actorReference: "expiry-worker",
        sourceEventId: "evt-exp-1002",
        correlationId: "corr-1002",
        note: "Batas waktu pembayaran terlewati.",
        createdAt: "2026-12-15T09:40:02+07:00",
      },
      {
        id: "hist-1002-4",
        orderId: "ord-seed-1002",
        fromStatus: "EXPIRED",
        toStatus: "REVIEW_REQUIRED",
        reasonCode: "LATE_PAYMENT_SUCCESS",
        actorType: "PB19",
        actorReference: "pb19-webhook",
        sourceEventId: "evt-late-1002",
        correlationId: "corr-1002",
        note: "Pembayaran terverifikasi masuk setelah order kedaluwarsa. Ditandai untuk rekonsiliasi tanpa auto-aktivasi.",
        createdAt: "2026-12-15T09:45:12+07:00",
      },
    ],
    paymentSummary: {
      paymentStatus: "Success",
      paymentMethodId: "qris",
      paymentMethodLabel: "QRIS",
      paymentReference: "SIM-PAY-1002",
      attemptCount: 1,
      instructionCode: null,
      instructionExpiresAt: "2026-12-15T09:40:00+07:00",
      paidAt: "2026-12-15T09:45:10+07:00",
    },
    displayNote:
      "Pembayaran masuk setelah order kedaluwarsa. Akses belum diaktifkan otomatis — tim OrcaPedia sedang merekonsiliasi transaksi Anda.",
  },
  {
    header: {
      id: "ord-seed-0951",
      orderNumber: "OP-20261211-0951",
      userId: PB17_DEMO_USER_ID,
      orderType: "SUBSCRIPTION",
      orderStatus: "CANCELLED",
      subscriptionAction: "UPGRADE",
      subtotalAmount: 15000,
      discountAmount: 0,
      feeAmount: 0,
      taxAmount: 0,
      totalAmount: 15000,
      currencyCode: "IDR",
      idempotencyKey: "seed-idem-0951",
      invoiceNumber: "INV-20261211-0951",
      invoiceIssuedAt: "2026-12-11T14:22:00+07:00",
      invoiceDueAt: "2026-12-11T14:52:00+07:00",
      checkoutMode: "SIMULATED",
      termsVersion: PB17_TERMS_VERSION,
      termsAcceptedAt: "2026-12-11T14:21:48+07:00",
      expiresAt: "2026-12-11T14:52:00+07:00",
      completedAt: null,
      cancelledAt: "2026-12-11T14:25:10+07:00",
      expiredAt: null,
      createdAt: "2026-12-11T14:22:00+07:00",
      updatedAt: "2026-12-11T14:25:10+07:00",
    },
    item: {
      id: "oi-seed-0951",
      orderId: "ord-seed-0951",
      itemType: "SUBSCRIPTION_PACKAGE",
      packageVersionId: "pkg-ver-plus-v1",
      purchaseOfferVersionId: null,
      learningUnitId: null,
      packageCodeSnapshot: "PLUS",
      itemNameSnapshot: "Paket Plus",
      itemDescriptionSnapshot: "Langganan · Upgrade Segera · 30 hari",
      itemVersionSnapshot: "PKG-PLUS v1",
      benefitSnapshot: {
        schemaVersion: "1.0",
        items: CHECKOUT_SCENARIOS.upgrade.benefits,
      },
      accessScopeSnapshot: "SUBSCRIPTION_PERIOD",
      quantity: 1,
      unitPriceAmount: 15000,
      lineDiscountAmount: 0,
      lineTotalAmount: 15000,
      currencyCode: "IDR",
      termsSnapshot: {
        schemaVersion: "1.0",
        termsVersion: PB17_TERMS_VERSION,
        accessType: "Upgrade Langganan Bulanan",
        billingInterval: "MONTHLY",
        manualRenewalOnly: true,
        educationOnlyDisclaimer: EDUCATION_DISCLAIMER,
      },
      createdAt: "2026-12-11T14:22:00+07:00",
    },
    history: [
      {
        id: "hist-0951-1",
        orderId: "ord-seed-0951",
        fromStatus: null,
        toStatus: "CREATED",
        reasonCode: "ORDER_CREATED",
        actorType: "USER",
        actorReference: PB17_DEMO_USER_ID,
        sourceEventId: null,
        correlationId: "corr-0951",
        note: "Order dibuat.",
        createdAt: "2026-12-11T14:22:00+07:00",
      },
      {
        id: "hist-0951-2",
        orderId: "ord-seed-0951",
        fromStatus: "CREATED",
        toStatus: "AWAITING_PAYMENT",
        reasonCode: "PAYMENT_INITIATED",
        actorType: "PB19",
        actorReference: "pb19-gateway",
        sourceEventId: "evt-init-0951",
        correlationId: "corr-0951",
        note: "Virtual Account BCA diterbitkan.",
        createdAt: "2026-12-11T14:22:20+07:00",
      },
      {
        id: "hist-0951-3",
        orderId: "ord-seed-0951",
        fromStatus: "AWAITING_PAYMENT",
        toStatus: "CANCELLED",
        reasonCode: "USER_CANCELLED",
        actorType: "USER",
        actorReference: PB17_DEMO_USER_ID,
        sourceEventId: null,
        correlationId: "corr-0951",
        note: "Dibatalkan oleh pengguna sebelum pembayaran terkonfirmasi.",
        createdAt: "2026-12-11T14:25:10+07:00",
      },
    ],
    paymentSummary: {
      paymentStatus: "Canceled",
      paymentMethodId: "va-bca",
      paymentMethodLabel: "Virtual Account BCA",
      paymentReference: "SIM-PAY-0951",
      attemptCount: 1,
      instructionCode: null,
      instructionExpiresAt: null,
      paidAt: null,
    },
    displayNote: "Dibatalkan oleh Anda sebelum pembayaran. Tidak ada tagihan yang berlaku.",
  },
  {
    header: {
      id: "ord-seed-0788",
      orderNumber: "OP-20261204-0788",
      userId: PB17_DEMO_USER_ID,
      orderType: "CONTENT_PURCHASE",
      orderStatus: "EXPIRED",
      subscriptionAction: null,
      subtotalAmount: 5000,
      discountAmount: 0,
      feeAmount: 0,
      taxAmount: 0,
      totalAmount: 5000,
      currencyCode: "IDR",
      idempotencyKey: "seed-idem-0788",
      invoiceNumber: "INV-20261204-0788",
      invoiceIssuedAt: "2026-12-04T19:00:00+07:00",
      invoiceDueAt: "2026-12-04T19:30:00+07:00",
      checkoutMode: "SIMULATED",
      termsVersion: PB17_TERMS_VERSION,
      termsAcceptedAt: "2026-12-04T18:59:45+07:00",
      expiresAt: "2026-12-04T19:30:00+07:00",
      completedAt: null,
      cancelledAt: null,
      expiredAt: "2026-12-04T19:30:01+07:00",
      createdAt: "2026-12-04T19:00:00+07:00",
      updatedAt: "2026-12-04T19:30:01+07:00",
    },
    item: {
      id: "oi-seed-0788",
      orderId: "ord-seed-0788",
      itemType: "LEVEL_3_LEARNING_UNIT",
      packageVersionId: null,
      purchaseOfferVersionId: "offer-ver-advanced-34-v1",
      learningUnitId: "advanced-34",
      packageCodeSnapshot: null,
      itemNameSnapshot: "Menilai Kinerja terhadap Benchmark",
      itemDescriptionSnapshot: "Konten Level 3 · Pembelian satuan (data simulasi)",
      itemVersionSnapshot: "OFR-L3-34 v1",
      benefitSnapshot: {
        schemaVersion: "1.0",
        items: CHECKOUT_SCENARIOS.content.benefits,
      },
      accessScopeSnapshot: "LEARNING_UNIT_LIFETIME_PURCHASE",
      quantity: 1,
      unitPriceAmount: 5000,
      lineDiscountAmount: 0,
      lineTotalAmount: 5000,
      currencyCode: "IDR",
      termsSnapshot: {
        schemaVersion: "1.0",
        termsVersion: PB17_TERMS_VERSION,
        accessType: "Pembelian Satuan Learning Unit Level 3",
        billingInterval: "ONE_TIME",
        manualRenewalOnly: true,
        myLibraryRetentionNote:
          "Tetap berada di My Library walau langganan berakhir.",
        educationOnlyDisclaimer: EDUCATION_DISCLAIMER,
      },
      createdAt: "2026-12-04T19:00:00+07:00",
    },
    history: [
      {
        id: "hist-0788-1",
        orderId: "ord-seed-0788",
        fromStatus: null,
        toStatus: "CREATED",
        reasonCode: "ORDER_CREATED",
        actorType: "USER",
        actorReference: PB17_DEMO_USER_ID,
        sourceEventId: null,
        correlationId: "corr-0788",
        note: "Order konten satuan dibuat.",
        createdAt: "2026-12-04T19:00:00+07:00",
      },
      {
        id: "hist-0788-2",
        orderId: "ord-seed-0788",
        fromStatus: "CREATED",
        toStatus: "AWAITING_PAYMENT",
        reasonCode: "PAYMENT_INITIATED",
        actorType: "PB19",
        actorReference: "pb19-gateway",
        sourceEventId: "evt-init-0788",
        correlationId: "corr-0788",
        note: "Instruksi pembayaran QRIS diterbitkan.",
        createdAt: "2026-12-04T19:00:12+07:00",
      },
      {
        id: "hist-0788-3",
        orderId: "ord-seed-0788",
        fromStatus: "AWAITING_PAYMENT",
        toStatus: "EXPIRED",
        reasonCode: "ORDER_EXPIRED",
        actorType: "SYSTEM",
        actorReference: "expiry-worker",
        sourceEventId: "evt-exp-0788",
        correlationId: "corr-0788",
        note: "Batas pembayaran terlewati tanpa pembayaran berhasil.",
        createdAt: "2026-12-04T19:30:01+07:00",
      },
    ],
    paymentSummary: {
      paymentStatus: "Expired",
      paymentMethodId: "qris",
      paymentMethodLabel: "QRIS",
      paymentReference: "SIM-PAY-0788",
      attemptCount: 1,
      instructionCode: null,
      instructionExpiresAt: "2026-12-04T19:30:00+07:00",
      paidAt: null,
    },
    displayNote: "Batas pembayaran terlewati. Anda dapat membuat order baru.",
  },
  {
    header: {
      id: "ord-seed-0412",
      orderNumber: "OP-20261104-0412",
      userId: PB17_DEMO_USER_ID,
      orderType: "SUBSCRIPTION",
      orderStatus: "COMPLETED",
      subscriptionAction: "NEW",
      subtotalAmount: 5000,
      discountAmount: 0,
      feeAmount: 0,
      taxAmount: 0,
      totalAmount: 5000,
      currencyCode: "IDR",
      idempotencyKey: "seed-idem-0412",
      invoiceNumber: "INV-20261104-0412",
      invoiceIssuedAt: "2026-11-04T10:05:00+07:00",
      invoiceDueAt: "2026-11-04T10:35:00+07:00",
      checkoutMode: "SIMULATED",
      termsVersion: PB17_TERMS_VERSION,
      termsAcceptedAt: "2026-11-04T10:04:40+07:00",
      expiresAt: "2026-11-04T10:35:00+07:00",
      completedAt: "2026-11-04T10:06:18+07:00",
      cancelledAt: null,
      expiredAt: null,
      createdAt: "2026-11-04T10:05:00+07:00",
      updatedAt: "2026-11-04T10:06:18+07:00",
    },
    item: {
      id: "oi-seed-0412",
      orderId: "ord-seed-0412",
      itemType: "SUBSCRIPTION_PACKAGE",
      packageVersionId: "pkg-ver-basic-v1",
      purchaseOfferVersionId: null,
      learningUnitId: null,
      packageCodeSnapshot: "BASIC",
      itemNameSnapshot: "Paket Basic",
      itemDescriptionSnapshot: "Langganan · Baru · 30 hari",
      itemVersionSnapshot: "PKG-BASIC v1",
      benefitSnapshot: {
        schemaVersion: "1.0",
        items: CHECKOUT_SCENARIOS.renewal.benefits,
      },
      accessScopeSnapshot: "SUBSCRIPTION_PERIOD",
      quantity: 1,
      unitPriceAmount: 5000,
      lineDiscountAmount: 0,
      lineTotalAmount: 5000,
      currencyCode: "IDR",
      termsSnapshot: {
        schemaVersion: "1.0",
        termsVersion: PB17_TERMS_VERSION,
        accessType: "Langganan Bulanan Manual",
        billingInterval: "MONTHLY",
        manualRenewalOnly: true,
        educationOnlyDisclaimer: EDUCATION_DISCLAIMER,
      },
      createdAt: "2026-11-04T10:05:00+07:00",
    },
    history: [
      {
        id: "hist-0412-1",
        orderId: "ord-seed-0412",
        fromStatus: null,
        toStatus: "CREATED",
        reasonCode: "ORDER_CREATED",
        actorType: "USER",
        actorReference: PB17_DEMO_USER_ID,
        sourceEventId: null,
        correlationId: "corr-0412",
        note: "Order langganan Basic dibuat.",
        createdAt: "2026-11-04T10:05:00+07:00",
      },
      {
        id: "hist-0412-2",
        orderId: "ord-seed-0412",
        fromStatus: "CREATED",
        toStatus: "AWAITING_PAYMENT",
        reasonCode: "PAYMENT_INITIATED",
        actorType: "PB19",
        actorReference: "pb19-gateway",
        sourceEventId: "evt-init-0412",
        correlationId: "corr-0412",
        note: "Instruksi pembayaran QRIS diterbitkan.",
        createdAt: "2026-11-04T10:05:10+07:00",
      },
      {
        id: "hist-0412-3",
        orderId: "ord-seed-0412",
        fromStatus: "AWAITING_PAYMENT",
        toStatus: "PAYMENT_CONFIRMED",
        reasonCode: "VERIFIED_PAYMENT_SUCCESS",
        actorType: "PB19",
        actorReference: "pb19-webhook",
        sourceEventId: "evt-pay-0412",
        correlationId: "corr-0412",
        note: "Pembayaran terverifikasi server (Rp5.000 IDR).",
        createdAt: "2026-11-04T10:06:12+07:00",
      },
      {
        id: "hist-0412-4",
        orderId: "ord-seed-0412",
        fromStatus: "PAYMENT_CONFIRMED",
        toStatus: "FULFILLMENT_PENDING",
        reasonCode: "FULFILLMENT_DISPATCHED",
        actorType: "SYSTEM",
        actorReference: "pb17-orchestrator",
        sourceEventId: "evt-pay-0412",
        correlationId: "corr-0412",
        note: "Permintaan aktivasi langganan dikirim ke PB-20.",
        createdAt: "2026-11-04T10:06:13+07:00",
      },
      {
        id: "hist-0412-5",
        orderId: "ord-seed-0412",
        fromStatus: "FULFILLMENT_PENDING",
        toStatus: "COMPLETED",
        reasonCode: "FULFILLMENT_ACKNOWLEDGED",
        actorType: "PB20",
        actorReference: "pb20-subscription",
        sourceEventId: "evt-ack-0412",
        correlationId: "corr-0412",
        note: "PB-20 mengonfirmasi aktivasi Paket Basic berhasil.",
        createdAt: "2026-11-04T10:06:18+07:00",
      },
    ],
    paymentSummary: {
      paymentStatus: "Success",
      paymentMethodId: "qris",
      paymentMethodLabel: "QRIS",
      paymentReference: "SIM-PAY-0412",
      attemptCount: 1,
      instructionCode: null,
      instructionExpiresAt: "2026-11-04T10:35:00+07:00",
      paidAt: "2026-11-04T10:06:12+07:00",
    },
  },
];

export function formatRupiah(amount: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(amount)}`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(d);
}

export function formatTimeOnly(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(d);
}

export function loadOrdersFromStorage(): OrderRecord[] {
  if (typeof window === "undefined") return SEED_ORDER_RECORDS;
  try {
    const raw = window.sessionStorage.getItem(PB17_ORDERS_STORAGE_KEY);
    if (!raw) return SEED_ORDER_RECORDS;
    const parsed = JSON.parse(raw) as OrderRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_ORDER_RECORDS;
  } catch {
    return SEED_ORDER_RECORDS;
  }
}

export function saveOrdersToStorage(orders: OrderRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PB17_ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

/**
 * Membaca handoff dari PB-15 (`/paket`) jika pengguna datang dari katalog paket.
 */
export function resolveHandoffScenario(): CheckoutOfferScenario | null {
  if (typeof window === "undefined") return null;

  try {
    const pb15Raw = window.sessionStorage.getItem(PB15_HANDOFF_STORAGE_KEY);
    if (pb15Raw) {
      const parsed = JSON.parse(pb15Raw) as {
        packageVersionId?: string;
        packageCode?: string;
        packageName?: string;
        priceAmount?: number;
        versionNumber?: number;
        currentUserPlan?: string;
        source?: string;
      };
      const verId = (parsed.packageVersionId ?? "").toLowerCase();
      const rawCode = (parsed.packageCode ?? "").toUpperCase();
      const resolvedCode =
        rawCode === "PREMIUM" ||
        rawCode === "PLUS" ||
        rawCode === "BASIC"
          ? rawCode
          : verId.includes("premium") ||
              verId.endsWith("000000000004") ||
              verId.endsWith("000000000104")
            ? "PREMIUM"
            : verId.includes("basic") ||
                verId.endsWith("000000000002") ||
                verId.endsWith("000000000102")
              ? "BASIC"
              : verId.includes("plus") ||
                  verId.endsWith("000000000003") ||
                  verId.endsWith("000000000103")
                ? "PLUS"
                : null;
      const versionLabel =
        resolvedCode && typeof parsed.versionNumber === "number"
          ? `PKG-${resolvedCode} v${parsed.versionNumber}`
          : parsed.packageVersionId;
      const isUpgrade =
        parsed.currentUserPlan &&
        parsed.currentUserPlan.toLowerCase() !== "free";

      if (resolvedCode === "PREMIUM") {
        return {
          key: "upgrade",
          orderType: "SUBSCRIPTION",
          subscriptionAction: isUpgrade ? "UPGRADE" : "NEW",
          itemType: "SUBSCRIPTION_PACKAGE",
          badgeLabel: "Langganan dari Katalog PB-15",
          name: parsed.packageName ? `Paket ${parsed.packageName}` : "Paket Premium",
          subtitle: "Akses penuh Level 1–3, Orca FFS Lab, dan Sonar Premium Insight.",
          priceAmount:
            typeof parsed.priceAmount === "number" ? parsed.priceAmount : 30000,
          periodLabel: "1 bulan kalender",
          currentUserPlan: parsed.currentUserPlan ?? "Free",
          versionLabel: versionLabel ?? "PKG-PREMIUM v1",
          packageVersionId: parsed.packageVersionId ?? "pkg-ver-premium-v1",
          packageCode: "PREMIUM",
          purchaseOfferVersionId: null,
          learningUnitId: null,
          benefits: [
            "Akses Level 1, Level 2, dan Level 3 penuh tanpa batas",
            "Orca FFS Lab akses penuh (penggunaan wajar)",
            "Advanced Simulation akses penuh",
            "Sonar Premium Insight untuk pembelajaran",
          ],
          contextNote:
            "Masa aktif 30 hari sejak pembayaran terverifikasi. Perpanjangan dilakukan manual — tidak ada auto-debit.",
          accessScope: "SUBSCRIPTION_PERIOD",
        };
      }
      if (resolvedCode === "BASIC") {
        return {
          ...CHECKOUT_SCENARIOS.renewal,
          name: parsed.packageName ? `Paket ${parsed.packageName}` : CHECKOUT_SCENARIOS.renewal.name,
          priceAmount:
            typeof parsed.priceAmount === "number"
              ? parsed.priceAmount
              : CHECKOUT_SCENARIOS.renewal.priceAmount,
          currentUserPlan: parsed.currentUserPlan ?? "Free",
          subscriptionAction:
            parsed.currentUserPlan?.toLowerCase() === "basic" ? "RENEWAL" : "NEW",
          badgeLabel: "Langganan dari Katalog PB-15",
          versionLabel: versionLabel ?? "PKG-BASIC v1",
          packageVersionId: parsed.packageVersionId ?? "pkg-ver-basic-v1",
        };
      }
      if (resolvedCode === "PLUS") {
        return {
          ...CHECKOUT_SCENARIOS.new,
          name: parsed.packageName ? `Paket ${parsed.packageName}` : CHECKOUT_SCENARIOS.new.name,
          priceAmount:
            typeof parsed.priceAmount === "number"
              ? parsed.priceAmount
              : CHECKOUT_SCENARIOS.new.priceAmount,
          currentUserPlan: parsed.currentUserPlan ?? "Free",
          subscriptionAction: isUpgrade ? "UPGRADE" : "NEW",
          badgeLabel: "Langganan dari Katalog PB-15",
          versionLabel: versionLabel ?? "PKG-PLUS v1",
          packageVersionId: parsed.packageVersionId ?? "pkg-ver-plus-v1",
        };
      }
    }

    const pb16Raw = window.sessionStorage.getItem(PB16_HANDOFF_STORAGE_KEY);
    if (pb16Raw) {
      const parsed = JSON.parse(pb16Raw) as {
        learningUnitId?: string;
        purchaseOfferVersionId?: string;
        unitTitle?: string;
        priceAmount?: number;
      };
      if (parsed.learningUnitId && parsed.purchaseOfferVersionId) {
        return {
          ...CHECKOUT_SCENARIOS.content,
          name: parsed.unitTitle ?? CHECKOUT_SCENARIOS.content.name,
          priceAmount: parsed.priceAmount ?? 5000,
          learningUnitId: parsed.learningUnitId,
          purchaseOfferVersionId: parsed.purchaseOfferVersionId,
          versionLabel: parsed.purchaseOfferVersionId,
        };
      }
    }
  } catch {
    return null;
  }

  return null;
}

function makeSequence(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function makeVaNumber(methodId: string): string {
  const prefixMap: Record<string, string> = {
    "va-bca": "8077",
    "va-mandiri": "8801",
    "va-bri": "2620",
    "va-bni": "8241",
    "va-jago": "5420",
  };
  const prefix = prefixMap[methodId] ?? "8077";
  return `${prefix} 0812 3456 ${makeSequence()}`;
}

/**
 * Atomic create-order (DT-17 §5.1–§5.3 & §12) dengan idempotency key per user.
 */
export function createSimulatedOrder(params: {
  existingOrders: OrderRecord[];
  offer: CheckoutOfferScenario;
  idempotencyKey: string;
  termsAccepted: boolean;
  sessionValid: boolean;
  userId?: string;
}): ServiceResult<{ order: OrderRecord; reused: boolean }> {
  const userId = params.userId ?? PB17_DEMO_USER_ID;

  if (!params.sessionValid) {
    return {
      ok: false,
      errorCode: "ORDER_AUTH_REQUIRED",
      errorMessage: "Sesi pengguna tidak valid. Silakan masuk kembali.",
    };
  }

  if (!params.termsAccepted) {
    return {
      ok: false,
      errorCode: "ORDER_TERMS_NOT_ACCEPTED",
      errorMessage: "Anda harus menyetujui Syarat & Ketentuan terlebih dahulu.",
    };
  }

  if (params.offer.priceAmount <= 0) {
    return {
      ok: false,
      errorCode: "ORDER_SOURCE_INVALID",
      errorMessage: "Paket gratis atau nominal tidak valid tidak membuat order berbayar.",
    };
  }

  // Idempotency check (unique userId + idempotencyKey)
  const existing = params.existingOrders.find(
    (entry) =>
      entry.header.userId === userId &&
      entry.header.idempotencyKey === params.idempotencyKey,
  );

  if (existing) {
    const sameIntent =
      existing.header.orderType === params.offer.orderType &&
      existing.item.packageVersionId === params.offer.packageVersionId &&
      existing.item.purchaseOfferVersionId === params.offer.purchaseOfferVersionId &&
      existing.header.totalAmount === params.offer.priceAmount;

    if (!sameIntent) {
      return {
        ok: false,
        errorCode: "ORDER_IDEMPOTENCY_CONFLICT",
        errorMessage:
          "Idempotency key yang sama digunakan untuk intent order yang berbeda.",
      };
    }

    return { ok: true, data: { order: existing, reused: true } };
  }

  const now = new Date();
  const expiresAtDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const seq = makeSequence();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const dateStamp = `${y}${m}${d}`;

  const orderId = `ord-${dateStamp}-${seq}`;
  const orderNumber = `OP-${dateStamp}-${seq}`;
  const invoiceNumber = `INV-${dateStamp}-${seq}`;
  const nowIso = now.toISOString();
  const expiresIso = expiresAtDate.toISOString();

  const header: OrderHeader = {
    id: orderId,
    orderNumber,
    userId,
    orderType: params.offer.orderType,
    orderStatus: "CREATED",
    subscriptionAction: params.offer.subscriptionAction,
    subtotalAmount: params.offer.priceAmount,
    discountAmount: 0,
    feeAmount: 0,
    taxAmount: 0,
    totalAmount: params.offer.priceAmount,
    currencyCode: "IDR",
    idempotencyKey: params.idempotencyKey,
    invoiceNumber,
    invoiceIssuedAt: nowIso,
    invoiceDueAt: expiresIso,
    checkoutMode: "SIMULATED",
    termsVersion: PB17_TERMS_VERSION,
    termsAcceptedAt: nowIso,
    expiresAt: expiresIso,
    completedAt: null,
    cancelledAt: null,
    expiredAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const item: OrderItem = {
    id: `oi-${dateStamp}-${seq}`,
    orderId,
    itemType: params.offer.itemType,
    packageVersionId: params.offer.packageVersionId,
    purchaseOfferVersionId: params.offer.purchaseOfferVersionId,
    learningUnitId: params.offer.learningUnitId,
    packageCodeSnapshot: params.offer.packageCode,
    itemNameSnapshot: params.offer.name,
    itemDescriptionSnapshot: `${params.offer.orderType === "SUBSCRIPTION" ? "Langganan" : "Konten Level 3"} · ${params.offer.badgeLabel} · ${params.offer.periodLabel}`,
    itemVersionSnapshot: params.offer.versionLabel,
    benefitSnapshot: {
      schemaVersion: "1.0",
      items: [...params.offer.benefits],
    },
    accessScopeSnapshot: params.offer.accessScope,
    quantity: 1,
    unitPriceAmount: params.offer.priceAmount,
    lineDiscountAmount: 0,
    lineTotalAmount: params.offer.priceAmount,
    currencyCode: "IDR",
    termsSnapshot: {
      schemaVersion: "1.0",
      termsVersion: PB17_TERMS_VERSION,
      accessType: params.offer.badgeLabel,
      billingInterval:
        params.offer.orderType === "SUBSCRIPTION" ? "MONTHLY" : "ONE_TIME",
      manualRenewalOnly: true,
      noProrataDisclosure:
        params.offer.subscriptionAction === "UPGRADE"
          ? "Paket baru aktif setelah verifikasi & aktivasi. Masa paket lama berakhir tanpa prorata otomatis."
          : undefined,
      myLibraryRetentionNote:
        params.offer.orderType === "CONTENT_PURCHASE"
          ? "Konten satuan yang dibeli tetap berada di My Library meskipun langganan berakhir."
          : undefined,
      educationOnlyDisclaimer: EDUCATION_DISCLAIMER,
    },
    createdAt: nowIso,
  };

  const initialHistory: OrderStatusHistoryEntry = {
    id: `hist-${orderId}-1`,
    orderId,
    fromStatus: null,
    toStatus: "CREATED",
    reasonCode: "ORDER_CREATED",
    actorType: "USER",
    actorReference: userId,
    sourceEventId: null,
    correlationId: `corr-${orderId}`,
    note: `Order dan invoice ${invoiceNumber} diterbitkan dengan snapshot harga terkunci.`,
    createdAt: nowIso,
  };

  const record: OrderRecord = {
    header,
    item,
    history: [initialHistory],
    paymentSummary: {
      paymentStatus: "NONE",
      paymentMethodId: null,
      paymentMethodLabel: null,
      paymentReference: null,
      attemptCount: 0,
      instructionCode: null,
      instructionExpiresAt: null,
      paidAt: null,
    },
  };

  return { ok: true, data: { order: record, reused: false } };
}

function appendTransition(
  order: OrderRecord,
  params: {
    toStatus: OrderStatus;
    reasonCode: OrderReasonCode;
    actorType: OrderActorType;
    actorReference: string;
    sourceEventId?: string | null;
    note: string;
  },
): ServiceResult<OrderRecord> {
  // Idempotency on (sourceEventId, toStatus) per DT-17 §5.3
  if (params.sourceEventId) {
    const duplicate = order.history.some(
      (entry) =>
        entry.sourceEventId === params.sourceEventId &&
        entry.toStatus === params.toStatus,
    );
    if (duplicate) {
      return { ok: true, data: order };
    }
  }

  const fromStatus = order.header.orderStatus;
  if (!canTransitionOrderStatus(fromStatus, params.toStatus)) {
    return {
      ok: false,
      errorCode: "ORDER_NOT_PAYABLE",
      errorMessage: `Transisi status dari ${fromStatus} ke ${params.toStatus} tidak diperbolehkan.`,
    };
  }

  const nowIso = new Date().toISOString();
  const nextHeader: OrderHeader = {
    ...order.header,
    orderStatus: params.toStatus,
    completedAt:
      params.toStatus === "COMPLETED" ? nowIso : order.header.completedAt,
    cancelledAt:
      params.toStatus === "CANCELLED" ? nowIso : order.header.cancelledAt,
    expiredAt: params.toStatus === "EXPIRED" ? nowIso : order.header.expiredAt,
    updatedAt: nowIso,
  };

  const historyEntry: OrderStatusHistoryEntry = {
    id: `hist-${order.header.id}-${order.history.length + 1}`,
    orderId: order.header.id,
    fromStatus,
    toStatus: params.toStatus,
    reasonCode: params.reasonCode,
    actorType: params.actorType,
    actorReference: params.actorReference,
    sourceEventId: params.sourceEventId ?? null,
    correlationId: `corr-${order.header.id}`,
    note: params.note,
    createdAt: nowIso,
  };

  return {
    ok: true,
    data: {
      ...order,
      header: nextHeader,
      history: [...order.history, historyEntry],
    },
  };
}

/**
 * Delegasi inisiasi pembayaran ke PB-19 (DT-17 §12).
 * Order dari CREATED → AWAITING_PAYMENT; jika sudah AWAITING_PAYMENT (retry setelah Failed),
 * order tetap AWAITING_PAYMENT sambil mencatat payment attempt baru di PB-19.
 */
export function initiateSimulatedPayment(
  order: OrderRecord,
  methodId: string,
  resolvedMethod?: {
    id: string;
    name: string;
    category: "QRIS" | "VIRTUAL_ACCOUNT" | "EWALLET";
    feeAmount?: number;
  },
): ServiceResult<OrderRecord> {
  const catalogMethod = PAYMENT_METHOD_CATALOG.find((m) => m.id === methodId);
  const method = resolvedMethod
    ? {
        id: resolvedMethod.id,
        name: resolvedMethod.name,
        category: resolvedMethod.category,
        active: true,
        feeAmount: resolvedMethod.feeAmount ?? 0,
      }
    : catalogMethod
      ? { ...catalogMethod, feeAmount: 0 }
      : null;
  if (!method || !method.active) {
    return {
      ok: false,
      errorCode: "PAYMENT_METHOD_UNAVAILABLE",
      errorMessage: "Metode pembayaran yang dipilih sedang tidak aktif di PB-18.",
    };
  }

  if (
    order.header.orderStatus !== "CREATED" &&
    order.header.orderStatus !== "AWAITING_PAYMENT"
  ) {
    return {
      ok: false,
      errorCode: "ORDER_NOT_PAYABLE",
      errorMessage: "Order tidak dapat dibayar pada status saat ini.",
    };
  }

  const now = new Date();
  const instructionExpiry = new Date(now.getTime() + 30 * 60 * 1000);
  const instructionExpiryIso = instructionExpiry.toISOString();
  const nextAttemptCount = order.paymentSummary.attemptCount + 1;
  const paymentRef = `SIM-PAY-${order.header.orderNumber.slice(-4)}-${nextAttemptCount}`;
  const instructionCode =
    method.category === "VIRTUAL_ACCOUNT" ? makeVaNumber(method.id) : `QRIS-${paymentRef}`;

  // invoice_due_at <= expires_at (diperpendek mengikuti expiry payment instruction PB-19)
  const shortenedDueAt =
    new Date(instructionExpiryIso) < new Date(order.header.invoiceDueAt)
      ? instructionExpiryIso
      : order.header.invoiceDueAt;

  let workingOrder: OrderRecord = {
    ...order,
    header: {
      ...order.header,
      invoiceDueAt: shortenedDueAt,
      updatedAt: now.toISOString(),
    },
    paymentSummary: {
      paymentStatus: "Pending",
      paymentMethodId: method.id,
      paymentMethodLabel: method.name,
      paymentReference: paymentRef,
      attemptCount: nextAttemptCount,
      instructionCode,
      instructionExpiresAt: instructionExpiryIso,
      paidAt: null,
    },
  };

  if (order.header.orderStatus === "CREATED") {
    const transitioned = appendTransition(workingOrder, {
      toStatus: "AWAITING_PAYMENT",
      reasonCode: "PAYMENT_INITIATED",
      actorType: "PB19",
      actorReference: "pb19-payment-service",
      sourceEventId: `evt-init-${paymentRef}`,
      note: `Instruksi pembayaran ${method.name} diterbitkan (percobaan #${nextAttemptCount}). Batas bayar diperbarui.`,
    });
    if (!transitioned.ok || !transitioned.data) return transitioned;
    workingOrder = transitioned.data;
  }

  return { ok: true, data: workingOrder };
}

/**
 * Menerima event hasil pembayaran terverifikasi dari PB-19.
 */
export function applySimulatedPaymentOutcome(
  order: OrderRecord,
  outcome: "success_fast" | "success_delayed" | "failed" | "expired" | "mismatch",
): ServiceResult<OrderRecord> {
  const nowIso = new Date().toISOString();
  const eventId = `evt-pb19-${order.header.id}-${order.paymentSummary.attemptCount}-${outcome}`;

  if (outcome === "failed") {
    if (order.header.orderStatus !== "AWAITING_PAYMENT") {
      return {
        ok: false,
        errorCode: "ORDER_NOT_PAYABLE",
        errorMessage: "Order tidak sedang menunggu pembayaran.",
      };
    }
    return {
      ok: true,
      data: {
        ...order,
        paymentSummary: {
          ...order.paymentSummary,
          paymentStatus: "Failed",
        },
        displayNote:
          "Percobaan pembayaran sebelumnya belum berhasil. Order masih berlaku — Anda dapat mencoba metode lain.",
      },
    };
  }

  if (outcome === "expired") {
    const res = appendTransition(order, {
      toStatus: "EXPIRED",
      reasonCode: "ORDER_EXPIRED",
      actorType: "SYSTEM",
      actorReference: "pb17-expiry-worker",
      sourceEventId: eventId,
      note: "Batas pembayaran order terlewati dan PB-19 mengonfirmasi belum ada pembayaran berhasil.",
    });
    if (!res.ok || !res.data) return res;
    return {
      ok: true,
      data: {
        ...res.data,
        paymentSummary: {
          ...res.data.paymentSummary,
          paymentStatus: "Expired",
        },
        displayNote:
          "Batas pembayaran terlewati. Jika Anda sudah membayar, jangan bayar ulang — transaksi akan kami tinjau.",
      },
    };
  }

  if (outcome === "mismatch") {
    // Simulasi mismatch nominal atau late payment success setelah terminal -> REVIEW_REQUIRED
    let working = order;
    if (working.header.orderStatus === "AWAITING_PAYMENT") {
      const confirmed = appendTransition(working, {
        toStatus: "PAYMENT_CONFIRMED",
        reasonCode: "VERIFIED_PAYMENT_SUCCESS",
        actorType: "PB19",
        actorReference: "pb19-webhook",
        sourceEventId: `${eventId}-conf`,
        note: "Notifikasi pembayaran diterima dengan selisih nominal terhadap snapshot order.",
      });
      if (!confirmed.ok || !confirmed.data) return confirmed;
      working = confirmed.data;
    }

    const review = appendTransition(working, {
      toStatus: "REVIEW_REQUIRED",
      reasonCode:
        order.header.orderStatus === "EXPIRED" ||
        order.header.orderStatus === "CANCELLED"
          ? "LATE_PAYMENT_SUCCESS"
          : "PAYMENT_MISMATCH",
      actorType: "PB19",
      actorReference: "pb19-reconciliation",
      sourceEventId: eventId,
      note:
        order.header.orderStatus === "EXPIRED" ||
        order.header.orderStatus === "CANCELLED"
          ? "Late verified payment success terdeteksi setelah order terminal. Tidak auto-aktivasi; masuk rekonsiliasi."
          : "Nominal atau referensi event PB-19 tidak cocok dengan snapshot order. Masuk rekonsiliasi tanpa auto-aktivasi.",
    });
    if (!review.ok || !review.data) return review;

    return {
      ok: true,
      data: {
        ...review.data,
        paymentSummary: {
          ...review.data.paymentSummary,
          paymentStatus: "Success",
          paidAt: nowIso,
        },
        displayNote:
          "Pembayaran tercatat namun memerlukan tinjauan rekonsiliasi (mismatch / terlambat). Akses belum diaktifkan otomatis.",
      },
    };
  }

  // success_fast or success_delayed
  const confirmed = appendTransition(order, {
    toStatus: "PAYMENT_CONFIRMED",
    reasonCode: "VERIFIED_PAYMENT_SUCCESS",
    actorType: "PB19",
    actorReference: "pb19-webhook",
    sourceEventId: eventId,
    note: `Pembayaran terverifikasi server sebesar ${formatRupiah(order.header.totalAmount)} IDR.`,
  });
  if (!confirmed.ok || !confirmed.data) return confirmed;

  const fulfillmentOwner =
    order.header.orderType === "SUBSCRIPTION" ? "PB-20" : "PB-16";
  const dispatched = appendTransition(confirmed.data, {
    toStatus: "FULFILLMENT_PENDING",
    reasonCode: "FULFILLMENT_DISPATCHED",
    actorType: "SYSTEM",
    actorReference: "pb17-fulfillment-dispatcher",
    sourceEventId: eventId,
    note: `Perintah aktivasi hak akses dikirim ke ${fulfillmentOwner}.`,
  });
  if (!dispatched.ok || !dispatched.data) return dispatched;

  const withPayment: OrderRecord = {
    ...dispatched.data,
    paymentSummary: {
      ...dispatched.data.paymentSummary,
      paymentStatus: "Success",
      paidAt: nowIso,
    },
    displayNote:
      outcome === "success_delayed"
        ? "Pembayaran berhasil, aktivasi sedang diproses. Dana Anda aman; Anda tidak perlu membayar lagi."
        : undefined,
  };

  if (outcome === "success_delayed") {
    return { ok: true, data: withPayment };
  }

  return acknowledgeSimulatedFulfillment(withPayment);
}

/**
 * Menerima Fulfillment Acknowledgment dari PB-20 (Subscription) atau PB-16 (Content Purchase).
 * Order hanya menjadi COMPLETED setelah ack ini diterima (DT-17 §2 & §6).
 */
export function acknowledgeSimulatedFulfillment(
  order: OrderRecord,
): ServiceResult<OrderRecord> {
  if (order.header.orderStatus === "COMPLETED") {
    return { ok: true, data: order };
  }

  const actorType: OrderActorType =
    order.header.orderType === "SUBSCRIPTION" ? "PB20" : "PB16";
  const label =
    order.header.orderType === "SUBSCRIPTION"
      ? "PB-20 mengonfirmasi aktivasi langganan berhasil."
      : "PB-16 mengonfirmasi konten Level 3 aktif di My Library.";

  const res = appendTransition(order, {
    toStatus: "COMPLETED",
    reasonCode: "FULFILLMENT_ACKNOWLEDGED",
    actorType,
    actorReference: actorType === "PB20" ? "pb20-subscription" : "pb16-entitlement",
    sourceEventId: `evt-ack-${order.header.id}`,
    note: label,
  });
  if (!res.ok || !res.data) return res;

  return {
    ok: true,
    data: {
      ...res.data,
      displayNote: undefined,
    },
  };
}

/**
 * Membatalkan order yang belum terkonfirmasi pembayarannya (DT-17 §6 & §12).
 */
export function cancelSimulatedOrder(
  order: OrderRecord,
): ServiceResult<OrderRecord> {
  if (
    order.header.orderStatus !== "CREATED" &&
    order.header.orderStatus !== "AWAITING_PAYMENT"
  ) {
    return {
      ok: false,
      errorCode: "ORDER_CANCEL_NOT_ALLOWED",
      errorMessage:
        "Order tidak dapat dibatalkan pada status saat ini karena pembayaran telah terkonfirmasi atau order sudah selesai.",
    };
  }

  const res = appendTransition(order, {
    toStatus: "CANCELLED",
    reasonCode: "USER_CANCELLED",
    actorType: "USER",
    actorReference: order.header.userId,
    note: "Dibatalkan oleh pengguna sebelum pembayaran terkonfirmasi.",
  });
  if (!res.ok || !res.data) return res;

  return {
    ok: true,
    data: {
      ...res.data,
      paymentSummary: {
        ...res.data.paymentSummary,
        paymentStatus:
          res.data.paymentSummary.paymentStatus === "NONE" ? "NONE" : "Canceled",
      },
      displayNote: "Order dibatalkan dan tidak ada tagihan yang berlaku.",
    },
  };
}
