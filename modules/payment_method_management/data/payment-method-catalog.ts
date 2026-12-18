import type {
  AdminActionResult,
  AdminRole,
  EvaluatedPaymentMethod,
  HistoryActorType,
  HistoryChangeType,
  LiveActivationPrerequisites,
  OrderEligibilityContext,
  PaymentMethod,
  PaymentMethodLifecycleStatus,
  PaymentMethodProviderMapping,
  PaymentMethodStatusHistoryEntry,
  PaymentMethodStore,
  PaymentMethodType,
  PrototypeScenario,
  ProviderEnvironment,
  RevalidationResult,
  SupportedOrderType,
} from "../types/payment-method";

export const PB18_STORAGE_KEY = "orcapedia-pb18-payment-methods-v1";

export const PLANNED_CHANNELS_PRD = [
  { code: "QRIS", name: "QRIS", type: "QRIS" as const, institution: null },
  {
    code: "VA_BCA",
    name: "Virtual Account BCA",
    type: "VIRTUAL_ACCOUNT" as const,
    institution: "BCA",
  },
  {
    code: "VA_MANDIRI",
    name: "Virtual Account Mandiri",
    type: "VIRTUAL_ACCOUNT" as const,
    institution: "MANDIRI",
  },
  {
    code: "VA_BRI",
    name: "Virtual Account BRI",
    type: "VIRTUAL_ACCOUNT" as const,
    institution: "BRI",
  },
  {
    code: "VA_BNI",
    name: "Virtual Account BNI",
    type: "VIRTUAL_ACCOUNT" as const,
    institution: "BNI",
  },
  {
    code: "VA_BANK_JAGO",
    name: "Virtual Account Bank Jago",
    type: "VIRTUAL_ACCOUNT" as const,
    institution: "BANK_JAGO",
  },
  {
    code: "EWALLET_GOPAY",
    name: "GoPay",
    type: "E_WALLET" as const,
    institution: "GOPAY",
  },
  {
    code: "EWALLET_SHOPEEPAY",
    name: "ShopeePay",
    type: "E_WALLET" as const,
    institution: "SHOPEEPAY",
  },
] as const;

export const DEMO_ORDER_CONTEXTS: Omit<OrderEligibilityContext, "environment">[] =
  [
    {
      id: "ord-basic-1m",
      orderName: "Paket Basic · 1 bulan",
      orderType: "SUBSCRIPTION",
      amount: 5000,
      currencyCode: "IDR",
    },
    {
      id: "ord-plus-1m",
      orderName: "Paket Plus · 1 bulan",
      orderType: "SUBSCRIPTION",
      amount: 15000,
      currencyCode: "IDR",
    },
    {
      id: "ord-premium-1m",
      orderName: "Paket Premium · 1 bulan",
      orderType: "SUBSCRIPTION",
      amount: 30000,
      currencyCode: "IDR",
    },
    {
      id: "ord-l3-unit",
      orderName: "Modul Level 3: Membaca Drawdown Reksa Dana Pendapatan Tetap",
      orderType: "CONTENT_PURCHASE",
      amount: 5000,
      currencyCode: "IDR",
    },
    {
      id: "ord-l3-bundle",
      orderName: "Modul Level 3: Analisis Portofolio & Makroekonomi (Simulasi)",
      orderType: "CONTENT_PURCHASE",
      amount: 49000,
      currencyCode: "IDR",
    },
  ];

export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString("id-ID")}`;
}

export function formatMethodTypeLabel(type: PaymentMethodType): string {
  switch (type) {
    case "QRIS":
      return "QRIS";
    case "VIRTUAL_ACCOUNT":
      return "Virtual Account";
    case "E_WALLET":
      return "E-Wallet";
    case "SIMULATED":
      return "Simulasi";
  }
}

export function formatTimestampId(iso: string): string {
  try {
    return new Date(iso).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  } catch {
    return iso;
  }
}

function makeCorrelationId(): string {
  return `cor-${Math.random().toString(36).slice(2, 8)}`;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const BOTH_ORDER_TYPES: SupportedOrderType[] = [
  "SUBSCRIPTION",
  "CONTENT_PURCHASE",
];

/**
 * Membangun seed store sesuai DT-18 §6 & WF-18:
 * - Scenario `demo`: Phase 1 — record DEMO/SIMULATED terpisah dari 8 kanal target PRD (yang tetap PLANNED).
 * - Scenario `live`: Phase 2 — simulasi aktivasi bertahap untuk demonstrasi filter eligibility,
 *   maintenance, pending approval, stale health, dan nominal minimum.
 */
export function createSeedStore(scenario: PrototypeScenario): PaymentMethodStore {
  const now = new Date();
  const nowIso = now.toISOString();
  const createdBaseIso = "2026-12-10T08:00:00.000Z";
  const freshUntilIso = new Date(now.getTime() + 1000 * 60 * 60 * 12).toISOString();
  const staleUntilIso = new Date(now.getTime() - 1000 * 60 * 45).toISOString();

  if (scenario === "demo") {
    const demoMethods: PaymentMethod[] = [
      {
        id: "pm-demo-qris",
        methodCode: "DEMO_QRIS",
        displayName: "QRIS (Demo)",
        methodType: "QRIS",
        institutionCode: null,
        description: "Pindai QR simulasi untuk pengujian alur pembayaran Phase 1.",
        logoAssetKey: "qris-demo",
        lifecycleStatus: "ACTIVE",
        checkoutMode: "SIMULATED",
        supportedOrderTypes: BOTH_ORDER_TYPES,
        supportedCurrencies: ["IDR"],
        displayOrder: 1,
        userFeeAmount: 0,
        feeDisclosure: "Tanpa biaya tambahan",
        instructionExpiryLabel: "30 menit",
        effectiveFrom: createdBaseIso,
        effectiveUntil: null,
        configVersion: 1,
        isDeleted: false,
        approvalValid: true,
        createdAt: createdBaseIso,
        updatedAt: nowIso,
      },
      {
        id: "pm-demo-va",
        methodCode: "DEMO_VA",
        displayName: "Virtual Account (Demo)",
        methodType: "VIRTUAL_ACCOUNT",
        institutionCode: "SIM_BANK",
        description: "Nomor Virtual Account simulasi untuk uji pembayaran Phase 1.",
        logoAssetKey: "va-demo",
        lifecycleStatus: "ACTIVE",
        checkoutMode: "SIMULATED",
        supportedOrderTypes: BOTH_ORDER_TYPES,
        supportedCurrencies: ["IDR"],
        displayOrder: 2,
        userFeeAmount: 1000,
        feeDisclosure: "Biaya layanan simulasi dibebankan kepada Anda",
        instructionExpiryLabel: "24 jam",
        effectiveFrom: createdBaseIso,
        effectiveUntil: null,
        configVersion: 1,
        isDeleted: false,
        approvalValid: true,
        createdAt: createdBaseIso,
        updatedAt: nowIso,
      },
      {
        id: "pm-demo-ewallet",
        methodCode: "DEMO_EWALLET",
        displayName: "E-Wallet (Demo)",
        methodType: "E_WALLET",
        institutionCode: "SIM_WALLET",
        description: "Dompet digital simulasi (hanya untuk order langganan).",
        logoAssetKey: "ewallet-demo",
        lifecycleStatus: "ACTIVE",
        checkoutMode: "SIMULATED",
        supportedOrderTypes: ["SUBSCRIPTION"],
        supportedCurrencies: ["IDR"],
        displayOrder: 3,
        userFeeAmount: 0,
        feeDisclosure: "Tanpa biaya tambahan",
        instructionExpiryLabel: "15 menit",
        effectiveFrom: createdBaseIso,
        effectiveUntil: null,
        configVersion: 1,
        isDeleted: false,
        approvalValid: true,
        createdAt: createdBaseIso,
        updatedAt: nowIso,
      },
      // 8 kanal target PRD tetap berstatus PLANNED (tidak aktif di Phase 1)
      ...PLANNED_CHANNELS_PRD.map((ch, idx): PaymentMethod => ({
        id: `pm-prd-${ch.code.toLowerCase()}`,
        methodCode: ch.code,
        displayName: ch.name,
        methodType: ch.type,
        institutionCode: ch.institution,
        description: "Kanal target PRD — belum diaktifkan pada Phase 1.",
        logoAssetKey: ch.code.toLowerCase(),
        lifecycleStatus: "PLANNED",
        checkoutMode: "LIVE",
        supportedOrderTypes: BOTH_ORDER_TYPES,
        supportedCurrencies: ["IDR"],
        displayOrder: 10 + idx,
        userFeeAmount: 0,
        feeDisclosure: null,
        instructionExpiryLabel:
          ch.type === "QRIS"
            ? "30 menit"
            : ch.type === "VIRTUAL_ACCOUNT"
              ? "24 jam"
              : "15 menit",
        effectiveFrom: null,
        effectiveUntil: null,
        configVersion: 1,
        isDeleted: false,
        approvalValid: false,
        createdAt: createdBaseIso,
        updatedAt: createdBaseIso,
      })),
    ];

    const demoMappings: PaymentMethodProviderMapping[] = [
      {
        id: "map-demo-qris",
        paymentMethodId: "pm-demo-qris",
        providerCode: "ORCA_SIMULATOR",
        providerChannelCode: "SIM_QRIS_IDR",
        environment: "DEMO",
        currencyCode: "IDR",
        supportedOrderTypes: BOTH_ORDER_TYPES,
        minimumAmount: 1000,
        maximumAmount: 5000000,
        providerFeeModel: "NONE",
        providerFeeReference: "SIM-FEE-00",
        secretReference: "vault://demo/orca-sim/qris-ref",
        activationEvidenceReference: "EV-DEMO-PHASE1-QRIS",
        agreementReference: "INTERNAL-DEMO-POLICY-v1",
        capabilityStatus: "READY",
        lastHealthCheckedAt: nowIso,
        availabilityValidUntil: freshUntilIso,
        isEnabled: true,
        effectiveFrom: createdBaseIso,
        effectiveUntil: null,
        createdAt: createdBaseIso,
        updatedAt: nowIso,
      },
      {
        id: "map-demo-va",
        paymentMethodId: "pm-demo-va",
        providerCode: "ORCA_SIMULATOR",
        providerChannelCode: "SIM_VA_IDR",
        environment: "DEMO",
        currencyCode: "IDR",
        supportedOrderTypes: BOTH_ORDER_TYPES,
        minimumAmount: 1000,
        maximumAmount: 5000000,
        providerFeeModel: "USER",
        providerFeeReference: "SIM-FEE-VA-1000",
        secretReference: "vault://demo/orca-sim/va-ref",
        activationEvidenceReference: "EV-DEMO-PHASE1-VA",
        agreementReference: "INTERNAL-DEMO-POLICY-v1",
        capabilityStatus: "READY",
        lastHealthCheckedAt: nowIso,
        availabilityValidUntil: freshUntilIso,
        isEnabled: true,
        effectiveFrom: createdBaseIso,
        effectiveUntil: null,
        createdAt: createdBaseIso,
        updatedAt: nowIso,
      },
      {
        id: "map-demo-ewallet",
        paymentMethodId: "pm-demo-ewallet",
        providerCode: "ORCA_SIMULATOR",
        providerChannelCode: "SIM_EWALLET_IDR",
        environment: "DEMO",
        currencyCode: "IDR",
        supportedOrderTypes: ["SUBSCRIPTION"],
        minimumAmount: 1000,
        maximumAmount: 5000000,
        providerFeeModel: "NONE",
        providerFeeReference: "SIM-FEE-00",
        secretReference: "vault://demo/orca-sim/ew-ref",
        activationEvidenceReference: "EV-DEMO-PHASE1-EW",
        agreementReference: "INTERNAL-DEMO-POLICY-v1",
        capabilityStatus: "READY",
        lastHealthCheckedAt: nowIso,
        availabilityValidUntil: freshUntilIso,
        isEnabled: true,
        effectiveFrom: createdBaseIso,
        effectiveUntil: null,
        createdAt: createdBaseIso,
        updatedAt: nowIso,
      },
    ];

    const demoHistory: PaymentMethodStatusHistoryEntry[] = [
      {
        id: "hist-demo-init-1",
        paymentMethodId: "pm-demo-qris",
        providerMappingId: "map-demo-qris",
        fromStatus: null,
        toStatus: "ACTIVE",
        changeType: "CREATE",
        reason: "Seed metode simulasi Phase 1 (environment DEMO terisolasi).",
        actorUserId: null,
        actorLabel: "Sistem Seed PB-18",
        actorType: "SYSTEM",
        approvalReference: "PHASE1-SIM-BASELINE",
        configVersion: 1,
        correlationId: "cor-seed01",
        createdAt: createdBaseIso,
      },
    ];

    return {
      scenario: "demo",
      methods: demoMethods,
      mappings: demoMappings,
      history: demoHistory,
    };
  }

  // Scenario "live": Phase 2 — Simulasi aktivasi bertahap untuk 8 kanal PRD
  const liveMethods: PaymentMethod[] = [
    {
      id: "pm-live-qris",
      methodCode: "QRIS",
      displayName: "QRIS",
      methodType: "QRIS",
      institutionCode: null,
      description: "Pindai dengan aplikasi m-banking atau e-wallet berlogo QRIS.",
      logoAssetKey: "qris",
      lifecycleStatus: "ACTIVE",
      checkoutMode: "LIVE",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      supportedCurrencies: ["IDR"],
      displayOrder: 1,
      userFeeAmount: 0,
      feeDisclosure: "Tanpa biaya tambahan",
      instructionExpiryLabel: "30 menit",
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      configVersion: 3,
      isDeleted: false,
      approvalValid: true,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
    {
      id: "pm-live-va-bca",
      methodCode: "VA_BCA",
      displayName: "Virtual Account BCA",
      methodType: "VIRTUAL_ACCOUNT",
      institutionCode: "BCA",
      description: "Transfer melalui BCA Mobile, myBCA, atau ATM BCA.",
      logoAssetKey: "va-bca",
      lifecycleStatus: "ACTIVE",
      checkoutMode: "LIVE",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      supportedCurrencies: ["IDR"],
      displayOrder: 2,
      userFeeAmount: 0,
      feeDisclosure: "Tanpa biaya tambahan",
      instructionExpiryLabel: "24 jam",
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      configVersion: 2,
      isDeleted: false,
      approvalValid: true,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
    {
      id: "pm-live-va-mandiri",
      methodCode: "VA_MANDIRI",
      displayName: "Virtual Account Mandiri",
      methodType: "VIRTUAL_ACCOUNT",
      institutionCode: "MANDIRI",
      description: "Transfer melalui Livin' by Mandiri atau ATM Mandiri.",
      logoAssetKey: "va-mandiri",
      lifecycleStatus: "ACTIVE",
      checkoutMode: "LIVE",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      supportedCurrencies: ["IDR"],
      displayOrder: 3,
      userFeeAmount: 2500,
      feeDisclosure: "Biaya layanan kanal dibebankan kepada Anda",
      instructionExpiryLabel: "24 jam",
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      configVersion: 1,
      isDeleted: false,
      approvalValid: true,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
    {
      id: "pm-live-va-bri",
      methodCode: "VA_BRI",
      displayName: "Virtual Account BRI",
      methodType: "VIRTUAL_ACCOUNT",
      institutionCode: "BRI",
      description: "Transfer melalui BRImo atau ATM BRI.",
      logoAssetKey: "va-bri",
      lifecycleStatus: "MAINTENANCE",
      checkoutMode: "LIVE",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      supportedCurrencies: ["IDR"],
      displayOrder: 4,
      userFeeAmount: 0,
      feeDisclosure: "Tanpa biaya tambahan",
      instructionExpiryLabel: "24 jam",
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      configVersion: 2,
      isDeleted: false,
      approvalValid: true,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
    {
      id: "pm-live-va-bni",
      methodCode: "VA_BNI",
      displayName: "Virtual Account BNI",
      methodType: "VIRTUAL_ACCOUNT",
      institutionCode: "BNI",
      description: "Menunggu persetujuan akhir Compliance Reviewer sebelum tayang.",
      logoAssetKey: "va-bni",
      lifecycleStatus: "PENDING_APPROVAL",
      checkoutMode: "LIVE",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      supportedCurrencies: ["IDR"],
      displayOrder: 5,
      userFeeAmount: 0,
      feeDisclosure: "Tanpa biaya tambahan",
      instructionExpiryLabel: "24 jam",
      effectiveFrom: null,
      effectiveUntil: null,
      configVersion: 1,
      isDeleted: false,
      approvalValid: false,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
    {
      id: "pm-live-va-jago",
      methodCode: "VA_BANK_JAGO",
      displayName: "Virtual Account Bank Jago",
      methodType: "VIRTUAL_ACCOUNT",
      institutionCode: "BANK_JAGO",
      description: "Masih dalam rencana integrasi; bukti provider belum lengkap.",
      logoAssetKey: "va-bank-jago",
      lifecycleStatus: "PLANNED",
      checkoutMode: "LIVE",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      supportedCurrencies: ["IDR"],
      displayOrder: 6,
      userFeeAmount: 0,
      feeDisclosure: null,
      instructionExpiryLabel: "24 jam",
      effectiveFrom: null,
      effectiveUntil: null,
      configVersion: 1,
      isDeleted: false,
      approvalValid: false,
      createdAt: createdBaseIso,
      updatedAt: createdBaseIso,
    },
    {
      id: "pm-live-gopay",
      methodCode: "EWALLET_GOPAY",
      displayName: "GoPay",
      methodType: "E_WALLET",
      institutionCode: "GOPAY",
      description: "Pembayaran cepat via aplikasi GoPay (khusus langganan).",
      logoAssetKey: "gopay",
      lifecycleStatus: "ACTIVE",
      checkoutMode: "LIVE",
      supportedOrderTypes: ["SUBSCRIPTION"],
      supportedCurrencies: ["IDR"],
      displayOrder: 7,
      userFeeAmount: 0,
      feeDisclosure: "Tanpa biaya tambahan",
      instructionExpiryLabel: "15 menit",
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      configVersion: 1,
      isDeleted: false,
      approvalValid: true,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
    {
      id: "pm-live-shopeepay",
      methodCode: "EWALLET_SHOPEEPAY",
      displayName: "ShopeePay",
      methodType: "E_WALLET",
      institutionCode: "SHOPEEPAY",
      description: "Pembayaran melalui aplikasi ShopeePay.",
      logoAssetKey: "shopeepay",
      lifecycleStatus: "ACTIVE",
      checkoutMode: "LIVE",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      supportedCurrencies: ["IDR"],
      displayOrder: 8,
      userFeeAmount: 0,
      feeDisclosure: "Tanpa biaya tambahan",
      instructionExpiryLabel: "15 menit",
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      configVersion: 1,
      isDeleted: false,
      approvalValid: true,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
  ];

  const liveMappings: PaymentMethodProviderMapping[] = [
    {
      id: "map-live-qris",
      paymentMethodId: "pm-live-qris",
      providerCode: "PG_ID_PRIMARY",
      providerChannelCode: "QRIS_DYNAMIC_IDR",
      environment: "PRODUCTION",
      currencyCode: "IDR",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      minimumAmount: 1000,
      maximumAmount: 5000000,
      providerFeeModel: "MERCHANT",
      providerFeeReference: "FEE-SCH-PG-2026-QRIS",
      secretReference: "vault://prod/pg-primary/qris-cred-ref",
      activationEvidenceReference: "EV-UAT-2026-QRIS-PASS",
      agreementReference: "MSA-PG-2026-001",
      capabilityStatus: "READY",
      lastHealthCheckedAt: nowIso,
      availabilityValidUntil: freshUntilIso,
      isEnabled: true,
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
    {
      id: "map-live-va-bca",
      paymentMethodId: "pm-live-va-bca",
      providerCode: "PG_ID_PRIMARY",
      providerChannelCode: "VA_BCA_IDR",
      environment: "PRODUCTION",
      currencyCode: "IDR",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      minimumAmount: 10000,
      maximumAmount: 5000000,
      providerFeeModel: "MERCHANT",
      providerFeeReference: "FEE-SCH-PG-2026-VA-BCA",
      secretReference: "vault://prod/pg-primary/va-bca-ref",
      activationEvidenceReference: "EV-UAT-2026-VABCA-PASS",
      agreementReference: "MSA-PG-2026-001",
      capabilityStatus: "READY",
      lastHealthCheckedAt: nowIso,
      availabilityValidUntil: freshUntilIso,
      isEnabled: true,
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
    {
      id: "map-live-va-mandiri",
      paymentMethodId: "pm-live-va-mandiri",
      providerCode: "PG_ID_PRIMARY",
      providerChannelCode: "VA_MANDIRI_IDR",
      environment: "PRODUCTION",
      currencyCode: "IDR",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      minimumAmount: 10000,
      maximumAmount: 5000000,
      providerFeeModel: "USER",
      providerFeeReference: "FEE-SCH-PG-2026-VA-MDR",
      secretReference: "vault://prod/pg-primary/va-mandiri-ref",
      activationEvidenceReference: "EV-UAT-2026-VAMDR-PASS",
      agreementReference: "MSA-PG-2026-001",
      capabilityStatus: "READY",
      lastHealthCheckedAt: nowIso,
      availabilityValidUntil: freshUntilIso,
      isEnabled: true,
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
    {
      id: "map-live-va-bri",
      paymentMethodId: "pm-live-va-bri",
      providerCode: "PG_ID_PRIMARY",
      providerChannelCode: "VA_BRI_IDR",
      environment: "PRODUCTION",
      currencyCode: "IDR",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      minimumAmount: 10000,
      maximumAmount: 5000000,
      providerFeeModel: "MERCHANT",
      providerFeeReference: "FEE-SCH-PG-2026-VA-BRI",
      secretReference: "vault://prod/pg-primary/va-bri-ref",
      activationEvidenceReference: "EV-UAT-2026-VABRI-PASS",
      agreementReference: "MSA-PG-2026-001",
      capabilityStatus: "READY",
      lastHealthCheckedAt: nowIso,
      availabilityValidUntil: freshUntilIso,
      isEnabled: true,
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
    {
      id: "map-live-va-bni",
      paymentMethodId: "pm-live-va-bni",
      providerCode: "PG_ID_PRIMARY",
      providerChannelCode: "VA_BNI_IDR",
      environment: "PRODUCTION",
      currencyCode: "IDR",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      minimumAmount: 10000,
      maximumAmount: 5000000,
      providerFeeModel: "MERCHANT",
      providerFeeReference: "FEE-SCH-PG-2026-VA-BNI",
      secretReference: "vault://prod/pg-primary/va-bni-ref",
      activationEvidenceReference: "EV-UAT-2026-VABNI-PASS",
      agreementReference: "MSA-PG-2026-001",
      capabilityStatus: "READY",
      lastHealthCheckedAt: nowIso,
      availabilityValidUntil: freshUntilIso,
      isEnabled: true,
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
    {
      id: "map-live-va-jago",
      paymentMethodId: "pm-live-va-jago",
      providerCode: "PG_ID_PRIMARY",
      providerChannelCode: "VA_JAGO_IDR",
      environment: "PRODUCTION",
      currencyCode: "IDR",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      minimumAmount: 10000,
      maximumAmount: 5000000,
      providerFeeModel: "UNKNOWN",
      providerFeeReference: null,
      secretReference: null,
      activationEvidenceReference: null,
      agreementReference: null,
      capabilityStatus: "PENDING_TEST",
      lastHealthCheckedAt: null,
      availabilityValidUntil: null,
      isEnabled: false,
      effectiveFrom: null,
      effectiveUntil: null,
      createdAt: createdBaseIso,
      updatedAt: createdBaseIso,
    },
    {
      id: "map-live-gopay",
      paymentMethodId: "pm-live-gopay",
      providerCode: "PG_ID_PRIMARY",
      providerChannelCode: "EWALLET_GOPAY_IDR",
      environment: "PRODUCTION",
      currencyCode: "IDR",
      supportedOrderTypes: ["SUBSCRIPTION"],
      minimumAmount: 1000,
      maximumAmount: 2000000,
      providerFeeModel: "MERCHANT",
      providerFeeReference: "FEE-SCH-PG-2026-GOPAY",
      secretReference: "vault://prod/pg-primary/gopay-ref",
      activationEvidenceReference: "EV-UAT-2026-GOPAY-PASS",
      agreementReference: "MSA-PG-2026-001",
      capabilityStatus: "READY",
      lastHealthCheckedAt: nowIso,
      availabilityValidUntil: freshUntilIso,
      isEnabled: true,
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
    {
      id: "map-live-shopeepay",
      paymentMethodId: "pm-live-shopeepay",
      providerCode: "PG_ID_PRIMARY",
      providerChannelCode: "EWALLET_SHOPEEPAY_IDR",
      environment: "PRODUCTION",
      currencyCode: "IDR",
      supportedOrderTypes: BOTH_ORDER_TYPES,
      minimumAmount: 1000,
      maximumAmount: 2000000,
      providerFeeModel: "MERCHANT",
      providerFeeReference: "FEE-SCH-PG-2026-SPAY",
      secretReference: "vault://prod/pg-primary/shopeepay-ref",
      activationEvidenceReference: "EV-UAT-2026-SPAY-PASS",
      agreementReference: "MSA-PG-2026-001",
      capabilityStatus: "READY",
      lastHealthCheckedAt: staleUntilIso,
      availabilityValidUntil: staleUntilIso, // Stale → fail-closed
      isEnabled: true,
      effectiveFrom: createdBaseIso,
      effectiveUntil: null,
      createdAt: createdBaseIso,
      updatedAt: nowIso,
    },
  ];

  const liveHistory: PaymentMethodStatusHistoryEntry[] = [
    {
      id: "hist-live-1",
      paymentMethodId: "pm-live-va-bni",
      providerMappingId: "map-live-va-bni",
      fromStatus: "PLANNED",
      toStatus: "PENDING_APPROVAL",
      changeType: "ACTIVATE",
      reason: "UAT selesai dan bukti aktivasi terlampir; menunggu approval reviewer.",
      actorUserId: "adm-ops-01",
      actorLabel: "Payment Ops Admin",
      actorType: "ADMIN",
      approvalReference: null,
      configVersion: 1,
      correlationId: "cor-bni01",
      createdAt: createdBaseIso,
    },
    {
      id: "hist-live-2",
      paymentMethodId: "pm-live-va-bri",
      providerMappingId: "map-live-va-bri",
      fromStatus: "ACTIVE",
      toStatus: "MAINTENANCE",
      changeType: "MAINTENANCE",
      reason: "Pemeliharaan terjadwal kanal Virtual Account dari provider.",
      actorUserId: "adm-ops-01",
      actorLabel: "Payment Ops Admin",
      actorType: "ADMIN",
      approvalReference: "INC-PG-2026-18",
      configVersion: 2,
      correlationId: "cor-bri02",
      createdAt: createdBaseIso,
    },
    {
      id: "hist-live-3",
      paymentMethodId: "pm-live-qris",
      providerMappingId: "map-live-qris",
      fromStatus: "PENDING_APPROVAL",
      toStatus: "ACTIVE",
      changeType: "APPROVAL",
      reason: "Seluruh prasyarat provider, secret ref, dan UAT terverifikasi.",
      actorUserId: "adm-rev-01",
      actorLabel: "Compliance Reviewer",
      actorType: "REVIEWER",
      approvalReference: "APR-COMP-2026-09",
      configVersion: 3,
      correlationId: "cor-qris03",
      createdAt: createdBaseIso,
    },
  ];

  return {
    scenario: "live",
    methods: liveMethods,
    mappings: liveMappings,
    history: liveHistory,
  };
}

export function loadPaymentMethodStore(
  fallbackScenario: PrototypeScenario = "demo",
): PaymentMethodStore {
  if (typeof window === "undefined") {
    return createSeedStore(fallbackScenario);
  }
  try {
    const raw = window.sessionStorage.getItem(PB18_STORAGE_KEY);
    if (!raw) {
      return createSeedStore(fallbackScenario);
    }
    const parsed = JSON.parse(raw) as PaymentMethodStore;
    if (
      !parsed ||
      !Array.isArray(parsed.methods) ||
      !Array.isArray(parsed.mappings) ||
      !Array.isArray(parsed.history)
    ) {
      return createSeedStore(fallbackScenario);
    }
    return parsed;
  } catch {
    return createSeedStore(fallbackScenario);
  }
}

export function savePaymentMethodStore(store: PaymentMethodStore): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PB18_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Abaikan quota error pada mode demo
  }
}

export function isHealthFresh(
  mapping: PaymentMethodProviderMapping | null,
  nowMs: number = Date.now(),
): boolean {
  if (!mapping || !mapping.availabilityValidUntil) return false;
  const validUntilMs = Date.parse(mapping.availabilityValidUntil);
  if (Number.isNaN(validUntilMs)) return false;
  return validUntilMs > nowMs;
}

export function getMappingForMethod(
  methodId: string,
  mappings: PaymentMethodProviderMapping[],
  environment?: ProviderEnvironment,
): PaymentMethodProviderMapping | null {
  if (environment) {
    const exact = mappings.find(
      (m) => m.paymentMethodId === methodId && m.environment === environment,
    );
    if (exact) return exact;
  }
  return mappings.find((m) => m.paymentMethodId === methodId) ?? null;
}

/**
 * Mengevaluasi 6 prasyarat aktivasi live sesuai DT-18 §5.2 & WF-18 §4.
 */
export function evaluateLivePrerequisites(
  method: PaymentMethod,
  mapping: PaymentMethodProviderMapping | null,
): LiveActivationPrerequisites {
  return {
    hasValidMapping: Boolean(
      mapping && mapping.providerCode && mapping.providerChannelCode,
    ),
    hasValidAgreement: Boolean(mapping?.agreementReference),
    isCapabilityReady: mapping?.capabilityStatus === "READY",
    hasSecretReference: Boolean(mapping?.secretReference),
    hasActivationEvidence: Boolean(mapping?.activationEvidenceReference),
    hasReviewerApproval: method.approvalValid,
  };
}

/**
 * Mesin eligibility *fail-closed* sesuai DT-18 §5.1–5.2 & WF-18 §2:
 * - Planned / Pending / Inactive / Retired / deleted / mismatch demo-live /
 *   tanpa approval / order type & currency tak didukung → `hidden`.
 * - Maintenance / capability tidak READY / health stale / di luar min-max nominal → `unavailable` (alasan umum).
 * - Lolos seluruh pemeriksaan → `eligible`.
 */
export function evaluateMethodEligibility(
  method: PaymentMethod,
  mappings: PaymentMethodProviderMapping[],
  context: OrderEligibilityContext,
  nowMs: number = Date.now(),
): EvaluatedPaymentMethod {
  const mapping = getMappingForMethod(method.id, mappings, context.environment);

  if (method.isDeleted) {
    return { method, mapping, outcome: "hidden" };
  }

  // Isolasi ketat DEMO vs LIVE (DT-18 §5.2)
  const isDemoEnv = context.environment === "DEMO";
  const modeMatches = isDemoEnv
    ? method.checkoutMode === "SIMULATED" || method.checkoutMode === "BOTH"
    : method.checkoutMode === "LIVE" || method.checkoutMode === "BOTH";

  if (!modeMatches) {
    return { method, mapping, outcome: "hidden" };
  }

  if (
    method.lifecycleStatus === "PLANNED" ||
    method.lifecycleStatus === "PENDING_APPROVAL" ||
    method.lifecycleStatus === "INACTIVE" ||
    method.lifecycleStatus === "RETIRED"
  ) {
    return { method, mapping, outcome: "hidden" };
  }

  if (!method.approvalValid) {
    return { method, mapping, outcome: "hidden" };
  }

  if (
    !method.supportedOrderTypes.includes(context.orderType) ||
    !method.supportedCurrencies.includes(context.currencyCode)
  ) {
    return { method, mapping, outcome: "hidden" };
  }

  // Effective window check
  if (method.effectiveFrom && Date.parse(method.effectiveFrom) > nowMs) {
    return { method, mapping, outcome: "hidden" };
  }
  if (method.effectiveUntil && Date.parse(method.effectiveUntil) <= nowMs) {
    return { method, mapping, outcome: "hidden" };
  }

  // Maintenance → tampil di accordion "Kanal sementara tidak tersedia"
  if (method.lifecycleStatus === "MAINTENANCE") {
    return {
      method,
      mapping,
      outcome: "unavailable",
      publicReason: "Sedang dalam pemeliharaan. Coba kanal lain.",
    };
  }

  // Mapping harus ada, enabled, currency & orderType cocok
  if (
    !mapping ||
    !mapping.isEnabled ||
    mapping.currencyCode !== context.currencyCode ||
    !mapping.supportedOrderTypes.includes(context.orderType)
  ) {
    return { method, mapping, outcome: "hidden" };
  }

  if (mapping.effectiveFrom && Date.parse(mapping.effectiveFrom) > nowMs) {
    return { method, mapping, outcome: "hidden" };
  }
  if (mapping.effectiveUntil && Date.parse(mapping.effectiveUntil) <= nowMs) {
    return { method, mapping, outcome: "hidden" };
  }

  // Capability & health freshness (fail-closed)
  if (mapping.capabilityStatus !== "READY" || !isHealthFresh(mapping, nowMs)) {
    return {
      method,
      mapping,
      outcome: "unavailable",
      publicReason: "Status kanal sedang diperbarui.",
    };
  }

  // Production mapping wajib punya secretReference & activationEvidenceReference
  if (
    mapping.environment === "PRODUCTION" &&
    (!mapping.secretReference || !mapping.activationEvidenceReference)
  ) {
    return { method, mapping, outcome: "hidden" };
  }

  // Nominal min–max
  if (
    (mapping.minimumAmount !== null && context.amount < mapping.minimumAmount) ||
    (mapping.maximumAmount !== null && context.amount > mapping.maximumAmount)
  ) {
    return {
      method,
      mapping,
      outcome: "unavailable",
      publicReason: "Tidak tersedia untuk nominal transaksi ini.",
    };
  }

  return { method, mapping, outcome: "eligible" };
}

export function evaluateCatalogForOrder(
  store: PaymentMethodStore,
  context: OrderEligibilityContext,
  nowMs: number = Date.now(),
): {
  eligible: EvaluatedPaymentMethod[];
  unavailable: EvaluatedPaymentMethod[];
  hidden: EvaluatedPaymentMethod[];
} {
  const sorted = [...store.methods].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );
  const eligible: EvaluatedPaymentMethod[] = [];
  const unavailable: EvaluatedPaymentMethod[] = [];
  const hidden: EvaluatedPaymentMethod[] = [];

  for (const method of sorted) {
    const evaluated = evaluateMethodEligibility(
      method,
      store.mappings,
      context,
      nowMs,
    );
    if (evaluated.outcome === "eligible") {
      eligible.push(evaluated);
    } else if (evaluated.outcome === "unavailable") {
      unavailable.push(evaluated);
    } else {
      hidden.push(evaluated);
    }
  }

  return { eligible, unavailable, hidden };
}

/**
 * Kontrak revalidasi TOCTOU oleh PB-19 sebelum menerbitkan instruksi pembayaran.
 * PB-18 hanya mengembalikan keputusan eligible/tidak + snapshot konfigurasi aman.
 */
export function revalidateMethodForPaymentInitiation(
  store: PaymentMethodStore,
  methodId: string,
  context: OrderEligibilityContext,
): RevalidationResult {
  const method = store.methods.find((m) => m.id === methodId);
  if (!method) {
    return {
      ok: false,
      errorCode: "PAYMENT_METHOD_INACTIVE",
      errorMessage:
        "Metode ini baru saja tidak tersedia. Silakan pilih metode lain — pesanan Anda tetap aman.",
    };
  }

  const evaluated = evaluateMethodEligibility(method, store.mappings, context);
  if (evaluated.outcome !== "eligible") {
    return {
      ok: false,
      errorCode: "PAYMENT_METHOD_INACTIVE",
      errorMessage:
        "Metode ini baru saja tidak tersedia. Silakan pilih metode lain — pesanan Anda tetap aman.",
    };
  }

  const shortCode = method.methodCode.replace(/[^A-Z0-9]/g, "").slice(0, 6);
  return {
    ok: true,
    referenceCode: `SIM-${shortCode}-${String(method.configVersion).padStart(2, "0")}01`,
    feeAmount: method.userFeeAmount,
    totalAmount: context.amount + method.userFeeAmount,
    expiryLabel: method.instructionExpiryLabel,
  };
}

function appendHistory(
  store: PaymentMethodStore,
  params: {
    paymentMethodId: string;
    providerMappingId: string | null;
    fromStatus: PaymentMethodLifecycleStatus | null;
    toStatus: PaymentMethodLifecycleStatus;
    changeType: HistoryChangeType;
    reason: string;
    actorRole: AdminRole | "system";
    configVersion: number;
    approvalReference?: string | null;
  },
): PaymentMethodStatusHistoryEntry {
  const actorMap: Record<
    AdminRole | "system",
    { type: HistoryActorType; label: string; userId: string | null }
  > = {
    ops: {
      type: "ADMIN",
      label: "Payment Ops Admin",
      userId: "adm-ops-01",
    },
    reviewer: {
      type: "REVIEWER",
      label: "Compliance Reviewer",
      userId: "adm-rev-01",
    },
    none: {
      type: "ADMIN",
      label: "Admin tanpa izin",
      userId: "usr-unauth-01",
    },
    system: {
      type: "SYSTEM",
      label: "Sistem PB-18",
      userId: null,
    },
  };

  const actor = actorMap[params.actorRole];
  return {
    id: makeId("hist"),
    paymentMethodId: params.paymentMethodId,
    providerMappingId: params.providerMappingId,
    fromStatus: params.fromStatus,
    toStatus: params.toStatus,
    changeType: params.changeType,
    reason: params.reason,
    actorUserId: actor.userId,
    actorLabel: actor.label,
    actorType: actor.type,
    approvalReference: params.approvalReference ?? null,
    configVersion: params.configVersion,
    correlationId: makeCorrelationId(),
    createdAt: new Date().toISOString(),
  };
}

/**
 * Simulasi admin menonaktifkan metode terpilih di sisi user checkout (untuk uji TOCTOU PB-19).
 */
export function simulateDeactivateMethod(
  store: PaymentMethodStore,
  methodId: string,
): PaymentMethodStore {
  const target = store.methods.find((m) => m.id === methodId);
  if (!target) return store;
  const nowIso = new Date().toISOString();
  const nextVersion = target.configVersion + 1;
  const mapping = getMappingForMethod(methodId, store.mappings);

  const nextMethods = store.methods.map((m) =>
    m.id === methodId
      ? {
          ...m,
          lifecycleStatus: "INACTIVE" as const,
          configVersion: nextVersion,
          updatedAt: nowIso,
        }
      : m,
  );

  const entry = appendHistory(store, {
    paymentMethodId: methodId,
    providerMappingId: mapping?.id ?? null,
    fromStatus: target.lifecycleStatus,
    toStatus: "INACTIVE",
    changeType: "DEACTIVATE",
    reason: "Simulasi penonaktifan metode oleh admin saat checkout berlangsung.",
    actorRole: "ops",
    configVersion: nextVersion,
  });

  return {
    ...store,
    methods: nextMethods,
    history: [entry, ...store.history],
  };
}

export type AdminMutationType =
  | "request_activate"
  | "approve_activate"
  | "set_maintenance"
  | "deactivate"
  | "move_up"
  | "move_down"
  | "simulate_conflict";

/**
 * Eksekusi aksi Admin Console dengan enforcement RBAC, prasyarat live,
 * approval dua pihak, alasan wajib, dan append-only history (DT-18 §11).
 */
export function executeAdminAction(
  store: PaymentMethodStore,
  params: {
    methodId: string;
    action: AdminMutationType;
    role: AdminRole;
    reason?: string;
    effectiveFrom?: string | null;
  },
): AdminActionResult {
  const method = store.methods.find((m) => m.id === params.methodId);
  if (!method) {
    return {
      ok: false,
      store,
      message: "Metode pembayaran tidak ditemukan.",
      isWarning: true,
    };
  }

  const mapping = getMappingForMethod(method.id, store.mappings);

  // Simulasi konflik versi (optimistic lock EF-14)
  if (params.action === "simulate_conflict") {
    return {
      ok: false,
      store,
      errorCode: "PAYMENT_METHOD_VERSION_CONFLICT",
      message:
        "Konfigurasi sudah diubah admin lain — muat ulang sebelum menyimpan (optimistic lock).",
      isWarning: true,
    };
  }

  // RBAC: tanpa izin → tolak & catat SECURITY_EVENT
  if (params.role === "none") {
    const entry = appendHistory(store, {
      paymentMethodId: method.id,
      providerMappingId: mapping?.id ?? null,
      fromStatus: method.lifecycleStatus,
      toStatus: method.lifecycleStatus,
      changeType: "SECURITY_EVENT",
      reason: `Percobaan aksi "${params.action}" tanpa izin RBAC PB-30.`,
      actorRole: "none",
      configVersion: method.configVersion,
    });
    return {
      ok: false,
      store: { ...store, history: [entry, ...store.history] },
      errorCode: "PAYMENT_METHOD_PERMISSION_DENIED",
      message:
        "Anda tidak memiliki izin untuk mengubah metode pembayaran. Kejadian ini telah dicatat di audit.",
      isWarning: true,
    };
  }

  // Ubah urutan tampilan (display_order — bukan peringkat kualitas)
  if (params.action === "move_up" || params.action === "move_down") {
    const sorted = [...store.methods].sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
    const idx = sorted.findIndex((m) => m.id === method.id);
    const swapIdx = params.action === "move_up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) {
      return {
        ok: false,
        store,
        message: "Metode sudah berada di ujung daftar.",
        isWarning: true,
      };
    }

    const neighbor = sorted[swapIdx];
    const nowIso = new Date().toISOString();
    const nextVersion = method.configVersion + 1;

    const nextMethods = store.methods.map((m) => {
      if (m.id === method.id) {
        return {
          ...m,
          displayOrder: neighbor.displayOrder,
          configVersion: nextVersion,
          updatedAt: nowIso,
        };
      }
      if (m.id === neighbor.id) {
        return {
          ...m,
          displayOrder: method.displayOrder,
          updatedAt: nowIso,
        };
      }
      return m;
    });

    const entry = appendHistory(store, {
      paymentMethodId: method.id,
      providerMappingId: mapping?.id ?? null,
      fromStatus: method.lifecycleStatus,
      toStatus: method.lifecycleStatus,
      changeType: "CONFIG_UPDATE",
      reason: "Ubah urutan tampil katalog (bukan peringkat kualitas/rekomendasi).",
      actorRole: params.role,
      configVersion: nextVersion,
    });

    return {
      ok: true,
      store: {
        ...store,
        methods: nextMethods,
        history: [entry, ...store.history],
      },
      message: `Urutan tampil ${method.displayName} diperbarui.`,
    };
  }

  // Pengajuan aktivasi oleh Payment Ops
  if (params.action === "request_activate") {
    if (params.role !== "ops") {
      return {
        ok: false,
        store,
        message: "Pengajuan aktivasi hanya dapat dilakukan oleh Payment Ops Admin.",
        isWarning: true,
      };
    }
    if (method.lifecycleStatus === "ACTIVE") {
      return {
        ok: false,
        store,
        message: `${method.displayName} sudah berstatus ACTIVE.`,
        isWarning: true,
      };
    }

    const prereqs = evaluateLivePrerequisites(method, mapping);
    const missingTechnical =
      !prereqs.hasValidMapping ||
      !prereqs.hasValidAgreement ||
      !prereqs.isCapabilityReady ||
      !prereqs.hasSecretReference ||
      !prereqs.hasActivationEvidence;

    if (missingTechnical) {
      return {
        ok: false,
        store,
        errorCode: "PAYMENT_METHOD_MAPPING_INVALID",
        message: `Aktivasi live belum dapat diproses: lengkapi bukti provider (mapping, perjanjian, capability READY, secret reference, bukti aktivasi). Status tetap ${method.lifecycleStatus}.`,
        isWarning: true,
      };
    }

    const trimmedReason = (params.reason ?? "").trim();
    if (!trimmedReason) {
      return {
        ok: false,
        store,
        message: "Alasan perubahan wajib diisi untuk pencatatan audit.",
        isWarning: true,
      };
    }

    const nowIso = new Date().toISOString();
    const nextVersion = method.configVersion + 1;
    const targetStatus: PaymentMethodLifecycleStatus = prereqs.hasReviewerApproval
      ? "ACTIVE"
      : "PENDING_APPROVAL";

    const nextMethods = store.methods.map((m) =>
      m.id === method.id
        ? {
            ...m,
            lifecycleStatus: targetStatus,
            effectiveFrom: params.effectiveFrom || m.effectiveFrom || nowIso,
            configVersion: nextVersion,
            updatedAt: nowIso,
          }
        : m,
    );

    const entry = appendHistory(store, {
      paymentMethodId: method.id,
      providerMappingId: mapping?.id ?? null,
      fromStatus: method.lifecycleStatus,
      toStatus: targetStatus,
      changeType:
        method.lifecycleStatus === "MAINTENANCE" ||
        method.lifecycleStatus === "INACTIVE"
          ? "REACTIVATE"
          : "ACTIVATE",
      reason: trimmedReason,
      actorRole: "ops",
      configVersion: nextVersion,
    });

    if (targetStatus === "PENDING_APPROVAL") {
      return {
        ok: true,
        store: {
          ...store,
          methods: nextMethods,
          history: [entry, ...store.history],
        },
        errorCode: "PAYMENT_METHOD_APPROVAL_REQUIRED",
        message:
          "Pengajuan tersimpan. Menunggu approval Compliance Reviewer sebelum tampil di checkout live.",
        isWarning: true,
      };
    }

    return {
      ok: true,
      store: {
        ...store,
        methods: nextMethods,
        history: [entry, ...store.history],
      },
      message: `${method.displayName} berhasil diaktifkan kembali (v${nextVersion}).`,
    };
  }

  // Persetujuan aktivasi oleh Compliance Reviewer (dua pihak)
  if (params.action === "approve_activate") {
    if (params.role !== "reviewer") {
      return {
        ok: false,
        store,
        message:
          "Persetujuan aktivasi live hanya dapat dilakukan oleh Compliance Reviewer (prinsip dua pihak).",
        isWarning: true,
      };
    }
    if (method.lifecycleStatus !== "PENDING_APPROVAL") {
      return {
        ok: false,
        store,
        message: "Tidak ada pengajuan aktivasi yang sedang menunggu approval.",
        isWarning: true,
      };
    }
    const trimmedReason = (params.reason ?? "").trim();
    if (!trimmedReason) {
      return {
        ok: false,
        store,
        message: "Alasan persetujuan wajib diisi.",
        isWarning: true,
      };
    }

    const nowIso = new Date().toISOString();
    const nextVersion = method.configVersion + 1;
    const approvalRef = `APR-COMP-${new Date().getFullYear()}-${String(nextVersion).padStart(2, "0")}`;

    const nextMethods = store.methods.map((m) =>
      m.id === method.id
        ? {
            ...m,
            lifecycleStatus: "ACTIVE" as const,
            approvalValid: true,
            effectiveFrom: params.effectiveFrom || m.effectiveFrom || nowIso,
            configVersion: nextVersion,
            updatedAt: nowIso,
          }
        : m,
    );

    const entry = appendHistory(store, {
      paymentMethodId: method.id,
      providerMappingId: mapping?.id ?? null,
      fromStatus: "PENDING_APPROVAL",
      toStatus: "ACTIVE",
      changeType: "APPROVAL",
      reason: trimmedReason,
      actorRole: "reviewer",
      approvalReference: approvalRef,
      configVersion: nextVersion,
    });

    return {
      ok: true,
      store: {
        ...store,
        methods: nextMethods,
        history: [entry, ...store.history],
      },
      message: `Aktivasi ${method.displayName} disetujui (${approvalRef}) dan kini ACTIVE.`,
    };
  }

  // Maintenance atau Nonaktifkan (khusus Payment Ops)
  if (params.action === "set_maintenance" || params.action === "deactivate") {
    if (params.role !== "ops") {
      return {
        ok: false,
        store,
        message: "Aksi operasional ini hanya dilakukan oleh Payment Ops Admin.",
        isWarning: true,
      };
    }
    const targetStatus: PaymentMethodLifecycleStatus =
      params.action === "set_maintenance" ? "MAINTENANCE" : "INACTIVE";
    if (method.lifecycleStatus === targetStatus) {
      return {
        ok: false,
        store,
        message: `${method.displayName} sudah berstatus ${targetStatus}.`,
        isWarning: true,
      };
    }
    const trimmedReason = (params.reason ?? "").trim();
    if (!trimmedReason) {
      return {
        ok: false,
        store,
        message: "Alasan perubahan wajib diisi untuk pencatatan audit.",
        isWarning: true,
      };
    }

    const nowIso = new Date().toISOString();
    const nextVersion = method.configVersion + 1;

    const nextMethods = store.methods.map((m) =>
      m.id === method.id
        ? {
            ...m,
            lifecycleStatus: targetStatus,
            configVersion: nextVersion,
            updatedAt: nowIso,
          }
        : m,
    );

    const entry = appendHistory(store, {
      paymentMethodId: method.id,
      providerMappingId: mapping?.id ?? null,
      fromStatus: method.lifecycleStatus,
      toStatus: targetStatus,
      changeType:
        params.action === "set_maintenance" ? "MAINTENANCE" : "DEACTIVATE",
      reason: trimmedReason,
      actorRole: "ops",
      configVersion: nextVersion,
    });

    return {
      ok: true,
      store: {
        ...store,
        methods: nextMethods,
        history: [entry, ...store.history],
      },
      message: `${method.displayName} diubah ke ${targetStatus}. Berlaku untuk initiation baru; attempt berjalan tetap ditangani PB-19.`,
    };
  }

  return {
    ok: false,
    store,
    message: "Aksi tidak dikenali.",
    isWarning: true,
  };
}
