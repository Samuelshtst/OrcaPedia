// Skenario kontrol prototipe terisolasi (DEMO / SIMULASI) untuk PB-28 — sesuai MO-28 & WF-28.
// TIDAK pernah menulis ke atau menimpa database runtime.

import type {
  ComparisonProviderRowDTO,
  ComparisonSortCode,
  ComparisonStatusCountsDTO,
  ComparisonUnmappedProviderDTO,
  MultiAperdComparisonDTO,
} from "../types/comparison";
import { sortAndAssessComparability } from "./comparability-engine";
import {
  COMPARISON_DISCLOSURES,
  COMPARISON_METHODOLOGY_POINTS,
} from "./comparison-service";

export type PrototypeScenarioKey =
  | "normal"
  | "single"
  | "partial"
  | "down"
  | "unpub"
  | "load";

export const PROTOTYPE_SCENARIO_LABELS: Record<PrototypeScenarioKey, string> = {
  normal: "Normal — 6 APERD (biaya % vs nominal tetap)",
  single: "Hanya 1 APERD",
  partial: "Gangguan 1 APERD (Bahari)",
  down: "Layanan data tidak tersedia",
  unpub: "Produk tidak tersedia",
  load: "Memuat (skeleton)",
};

const PRODUCT_ID = "sim-prd-rdpt-0142";

function makeSource(
  group: "MINIMUM_PURCHASE" | "FEE_COMPONENTS" | "PAYMENT_METHODS" | "AVAILABILITY",
  sourceName: string,
  dataAsOf: string | null,
  retrievedAt: string,
  verifiedAt: string | null,
  validUntil: string | null,
  freshnessStatus: "FRESH" | "OUTDATED" | "UNVERIFIED",
  freshnessLabel: string
) {
  return {
    group,
    sourceName,
    sourceType: "OFFICIAL_APERD_DOCUMENT",
    sourceReference: null,
    sourceUrl: null,
    dataAsOf,
    retrievedAt,
    verifiedAt,
    validUntil,
    freshnessStatus,
    freshnessLabel,
  };
}

const PROTO_PROVIDERS: ComparisonProviderRowDTO[] = [
  {
    aperdId: "sim-arunika",
    aperdCode: "SIM-ARU",
    displayName: "Arunika Invest (Simulasi)",
    shortName: "Arunika Invest",
    partnerStatus: "ACTIVE",
    mappingId: "sim-map-arunika",
    termsVersionId: "sim-tv-arunika-1",
    termsVersionNumber: 1,
    effectiveStatus: "AVAILABLE",
    statusLabel: "Tersedia · Terverifikasi",
    statusReason: "Terverifikasi dari dokumen resmi (simulasi).",
    freshnessStatus: "FRESH",
    partialErrorMessage: null,
    terms: {
      minimumInitial: {
        state: "AVAILABLE_VALUE",
        amount: 10000,
        currencyCode: "IDR",
        amountBasis: "INITIAL_PURCHASE",
        reason: null,
        validFrom: "2026-12-15T00:00:00.000Z",
        validUntil: "2027-03-12T00:00:00.000Z",
        termsVersionId: "sim-tv-arunika-1",
      },
      minimumSubsequent: {
        state: "AVAILABLE_VALUE",
        amount: 10000,
        currencyCode: "IDR",
        amountBasis: "SUBSEQUENT_PURCHASE",
        reason: null,
        validFrom: "2026-12-15T00:00:00.000Z",
        validUntil: "2027-03-12T00:00:00.000Z",
        termsVersionId: "sim-tv-arunika-1",
      },
      feeSubscription: {
        feeType: "SUBSCRIPTION",
        state: "EXPLICIT_ZERO",
        feeCode: "SUBSCRIPTION_FEE",
        value: 0,
        unit: "PERCENT",
        currencyCode: null,
        basis: "% dari nilai transaksi",
        condition: "Dinyatakan eksplisit 0% oleh sumber simulasi.",
        reason: null,
        validFrom: "2026-12-15T00:00:00.000Z",
        validUntil: "2027-03-12T00:00:00.000Z",
        termsVersionId: "sim-tv-arunika-1",
        rawComponents: [],
      },
      feeRedemption: {
        feeType: "REDEMPTION",
        state: "EXPLICIT_ZERO",
        feeCode: "REDEMPTION_FEE",
        value: 0,
        unit: "PERCENT",
        currencyCode: null,
        basis: "% dari nilai transaksi",
        condition: null,
        reason: null,
        validFrom: "2026-12-15T00:00:00.000Z",
        validUntil: "2027-03-12T00:00:00.000Z",
        termsVersionId: "sim-tv-arunika-1",
        rawComponents: [],
      },
      paymentMethods: {
        state: "AVAILABLE_VALUE",
        methods: [
          { code: "VIRTUAL_ACCOUNT", label: "Virtual Account" },
          { code: "QRIS", label: "QRIS" },
          { code: "E_WALLET", label: "E-wallet" },
        ],
        notes: null,
        reason: null,
      },
      termsNotes: "Ketentuan simulasi khusus Arunika Invest.",
    },
    sourceMetadata: {
      minimumPurchase: makeSource(
        "MINIMUM_PURCHASE",
        "Situs resmi APERD (simulasi)",
        "2026-12-12T00:00:00.000Z",
        "2026-12-17T00:00:00.000Z",
        "2026-12-15T00:00:00.000Z",
        "2027-03-12T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
      fees: makeSource(
        "FEE_COMPONENTS",
        "Dokumen biaya APERD (simulasi)",
        "2026-12-12T00:00:00.000Z",
        "2026-12-17T00:00:00.000Z",
        "2026-12-15T00:00:00.000Z",
        "2027-03-12T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
      paymentMethods: makeSource(
        "PAYMENT_METHODS",
        "Situs resmi APERD (simulasi)",
        "2026-12-12T00:00:00.000Z",
        "2026-12-17T00:00:00.000Z",
        "2026-12-15T00:00:00.000Z",
        "2027-03-12T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
      availability: makeSource(
        "AVAILABILITY",
        "Situs resmi APERD (simulasi)",
        "2026-12-12T00:00:00.000Z",
        "2026-12-17T00:00:00.000Z",
        "2026-12-15T00:00:00.000Z",
        "2027-03-12T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
    },
    handoffContext: {
      productId: PRODUCT_ID,
      aperdId: "sim-arunika",
      mappingId: "sim-map-arunika",
      termsVersionId: "sim-tv-arunika-1",
      eligible: true,
      reasonCodes: ["VERIFIED_AVAILABLE"],
    },
  },
  {
    aperdId: "sim-bahari",
    aperdCode: "SIM-BAH",
    displayName: "Bahari Sekuritas (Simulasi)",
    shortName: "Bahari Sekuritas",
    partnerStatus: "ACTIVE",
    mappingId: "sim-map-bahari",
    termsVersionId: "sim-tv-bahari-1",
    termsVersionNumber: 1,
    effectiveStatus: "AVAILABLE",
    statusLabel: "Tersedia · Terverifikasi",
    statusReason: "Terverifikasi dari dokumen resmi (simulasi).",
    freshnessStatus: "FRESH",
    partialErrorMessage: null,
    terms: {
      minimumInitial: {
        state: "AVAILABLE_VALUE",
        amount: 100000,
        currencyCode: "IDR",
        amountBasis: "INITIAL_PURCHASE",
        reason: null,
        validFrom: "2026-12-10T00:00:00.000Z",
        validUntil: "2027-03-10T00:00:00.000Z",
        termsVersionId: "sim-tv-bahari-1",
      },
      minimumSubsequent: {
        state: "AVAILABLE_VALUE",
        amount: 50000,
        currencyCode: "IDR",
        amountBasis: "SUBSEQUENT_PURCHASE",
        reason: null,
        validFrom: "2026-12-10T00:00:00.000Z",
        validUntil: "2027-03-10T00:00:00.000Z",
        termsVersionId: "sim-tv-bahari-1",
      },
      feeSubscription: {
        feeType: "SUBSCRIPTION",
        state: "AVAILABLE_VALUE",
        feeCode: "SUBSCRIPTION_FEE",
        value: 0.25,
        unit: "PERCENT",
        currencyCode: null,
        basis: "% dari nilai transaksi",
        condition: null,
        reason: null,
        validFrom: "2026-12-10T00:00:00.000Z",
        validUntil: "2027-03-10T00:00:00.000Z",
        termsVersionId: "sim-tv-bahari-1",
        rawComponents: [],
      },
      feeRedemption: {
        feeType: "REDEMPTION",
        state: "EXPLICIT_ZERO",
        feeCode: "REDEMPTION_FEE",
        value: 0,
        unit: "PERCENT",
        currencyCode: null,
        basis: "% dari nilai transaksi",
        condition: null,
        reason: null,
        validFrom: "2026-12-10T00:00:00.000Z",
        validUntil: "2027-03-10T00:00:00.000Z",
        termsVersionId: "sim-tv-bahari-1",
        rawComponents: [],
      },
      paymentMethods: {
        state: "AVAILABLE_VALUE",
        methods: [
          { code: "VIRTUAL_ACCOUNT", label: "Virtual Account" },
          { code: "TRANSFER_BANK", label: "Transfer bank" },
        ],
        notes: null,
        reason: null,
      },
      termsNotes: null,
    },
    sourceMetadata: {
      minimumPurchase: makeSource(
        "MINIMUM_PURCHASE",
        "Prospektus & situs APERD (simulasi)",
        "2026-12-03T00:00:00.000Z",
        "2026-12-16T00:00:00.000Z",
        "2026-12-10T00:00:00.000Z",
        "2027-03-10T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
      fees: makeSource(
        "FEE_COMPONENTS",
        "Dokumen biaya APERD (simulasi)",
        "2026-12-01T00:00:00.000Z",
        "2026-12-16T00:00:00.000Z",
        "2026-12-10T00:00:00.000Z",
        "2027-03-10T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
      paymentMethods: makeSource(
        "PAYMENT_METHODS",
        "Prospektus & situs APERD (simulasi)",
        "2026-12-03T00:00:00.000Z",
        "2026-12-16T00:00:00.000Z",
        "2026-12-10T00:00:00.000Z",
        "2027-03-10T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
      availability: makeSource(
        "AVAILABILITY",
        "Prospektus & situs APERD (simulasi)",
        "2026-12-03T00:00:00.000Z",
        "2026-12-16T00:00:00.000Z",
        "2026-12-10T00:00:00.000Z",
        "2027-03-10T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
    },
    handoffContext: {
      productId: PRODUCT_ID,
      aperdId: "sim-bahari",
      mappingId: "sim-map-bahari",
      termsVersionId: "sim-tv-bahari-1",
      eligible: true,
      reasonCodes: ["VERIFIED_AVAILABLE"],
    },
  },
  {
    aperdId: "sim-cakra",
    aperdCode: "SIM-CAK",
    displayName: "Cakra Dana (Simulasi)",
    shortName: "Cakra Dana",
    partnerStatus: "ACTIVE",
    mappingId: "sim-map-cakra",
    termsVersionId: "sim-tv-cakra-1",
    termsVersionNumber: 1,
    effectiveStatus: "AVAILABLE",
    statusLabel: "Tersedia · Terverifikasi",
    statusReason: "Terverifikasi; sebagian data belum disediakan sumber.",
    freshnessStatus: "FRESH",
    partialErrorMessage: null,
    terms: {
      minimumInitial: {
        state: "AVAILABLE_VALUE",
        amount: 50000,
        currencyCode: "IDR",
        amountBasis: "INITIAL_PURCHASE",
        reason: null,
        validFrom: "2026-12-08T00:00:00.000Z",
        validUntil: "2027-03-08T00:00:00.000Z",
        termsVersionId: "sim-tv-cakra-1",
      },
      minimumSubsequent: {
        state: "NOT_PROVIDED",
        amount: null,
        currencyCode: "IDR",
        amountBasis: "SUBSEQUENT_PURCHASE",
        reason: "Sumber tidak mencantumkan nilai ini. Bukan Rp0.",
        validFrom: "2026-12-08T00:00:00.000Z",
        validUntil: "2027-03-08T00:00:00.000Z",
        termsVersionId: "sim-tv-cakra-1",
      },
      feeSubscription: {
        feeType: "SUBSCRIPTION",
        state: "AVAILABLE_VALUE",
        feeCode: "SUBSCRIPTION_FEE",
        value: 2500,
        unit: "FIXED_AMOUNT",
        currencyCode: "IDR",
        basis: "Nominal tetap per transaksi",
        condition: null,
        reason: null,
        validFrom: "2026-12-08T00:00:00.000Z",
        validUntil: "2027-03-08T00:00:00.000Z",
        termsVersionId: "sim-tv-cakra-1",
        rawComponents: [],
      },
      feeRedemption: {
        feeType: "REDEMPTION",
        state: "NOT_APPLICABLE",
        feeCode: null,
        value: null,
        unit: null,
        currencyCode: null,
        basis: null,
        condition: null,
        reason: "Tidak berlaku menurut ketentuan APERD.",
        validFrom: "2026-12-08T00:00:00.000Z",
        validUntil: "2027-03-08T00:00:00.000Z",
        termsVersionId: "sim-tv-cakra-1",
        rawComponents: [],
      },
      paymentMethods: {
        state: "AVAILABLE_VALUE",
        methods: [
          { code: "VIRTUAL_ACCOUNT", label: "Virtual Account" },
          { code: "E_WALLET", label: "E-wallet" },
        ],
        notes: null,
        reason: null,
      },
      termsNotes: "Biaya pembelian berupa nominal tetap per transaksi.",
    },
    sourceMetadata: {
      minimumPurchase: makeSource(
        "MINIMUM_PURCHASE",
        "Situs resmi APERD (simulasi)",
        "2026-11-20T00:00:00.000Z",
        "2026-12-08T00:00:00.000Z",
        "2026-12-08T00:00:00.000Z",
        "2027-03-08T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
      fees: makeSource(
        "FEE_COMPONENTS",
        "Ketentuan layanan APERD (simulasi)",
        "2026-11-20T00:00:00.000Z",
        "2026-12-08T00:00:00.000Z",
        "2026-12-08T00:00:00.000Z",
        "2027-03-08T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
      paymentMethods: makeSource(
        "PAYMENT_METHODS",
        "Ketentuan layanan APERD (simulasi)",
        "2026-11-20T00:00:00.000Z",
        "2026-12-08T00:00:00.000Z",
        "2026-12-08T00:00:00.000Z",
        "2027-03-08T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
      availability: makeSource(
        "AVAILABILITY",
        "Situs resmi APERD (simulasi)",
        "2026-11-20T00:00:00.000Z",
        "2026-12-08T00:00:00.000Z",
        "2026-12-08T00:00:00.000Z",
        "2027-03-08T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
    },
    handoffContext: {
      productId: PRODUCT_ID,
      aperdId: "sim-cakra",
      mappingId: "sim-map-cakra",
      termsVersionId: "sim-tv-cakra-1",
      eligible: true,
      reasonCodes: ["VERIFIED_AVAILABLE"],
    },
  },
  {
    aperdId: "sim-delta",
    aperdCode: "SIM-DEL",
    displayName: "Delta Reksa (Simulasi)",
    shortName: "Delta Reksa",
    partnerStatus: "ACTIVE",
    mappingId: "sim-map-delta",
    termsVersionId: null,
    termsVersionNumber: null,
    effectiveStatus: "PENDING_VERIFICATION",
    statusLabel: "Menunggu verifikasi",
    statusReason: "Bukti ketersediaan belum memadai. Belum boleh diklaim tersedia.",
    freshnessStatus: "UNVERIFIED",
    partialErrorMessage: null,
    terms: {
      minimumInitial: {
        state: "PENDING_VERIFICATION",
        amount: null,
        currencyCode: null,
        amountBasis: "INITIAL_PURCHASE",
        reason: "Menunggu verifikasi bukti dari APERD.",
        validFrom: null,
        validUntil: null,
        termsVersionId: null,
      },
      minimumSubsequent: {
        state: "PENDING_VERIFICATION",
        amount: null,
        currencyCode: null,
        amountBasis: "SUBSEQUENT_PURCHASE",
        reason: "Menunggu verifikasi bukti dari APERD.",
        validFrom: null,
        validUntil: null,
        termsVersionId: null,
      },
      feeSubscription: {
        feeType: "SUBSCRIPTION",
        state: "PENDING_VERIFICATION",
        feeCode: null,
        value: null,
        unit: null,
        currencyCode: null,
        basis: null,
        condition: null,
        reason: "Menunggu verifikasi bukti dari APERD.",
        validFrom: null,
        validUntil: null,
        termsVersionId: null,
        rawComponents: [],
      },
      feeRedemption: {
        feeType: "REDEMPTION",
        state: "PENDING_VERIFICATION",
        feeCode: null,
        value: null,
        unit: null,
        currencyCode: null,
        basis: null,
        condition: null,
        reason: "Menunggu verifikasi bukti dari APERD.",
        validFrom: null,
        validUntil: null,
        termsVersionId: null,
        rawComponents: [],
      },
      paymentMethods: {
        state: "PENDING_VERIFICATION",
        methods: [],
        notes: null,
        reason: "Menunggu verifikasi bukti dari APERD.",
      },
      termsNotes: null,
    },
    sourceMetadata: {
      minimumPurchase: makeSource(
        "MINIMUM_PURCHASE",
        "Menunggu bukti dari APERD",
        null,
        "2026-12-16T00:00:00.000Z",
        null,
        null,
        "UNVERIFIED",
        "Belum diverifikasi"
      ),
      fees: makeSource(
        "FEE_COMPONENTS",
        "Menunggu bukti dari APERD",
        null,
        "2026-12-16T00:00:00.000Z",
        null,
        null,
        "UNVERIFIED",
        "Belum diverifikasi"
      ),
      paymentMethods: makeSource(
        "PAYMENT_METHODS",
        "Menunggu bukti dari APERD",
        null,
        "2026-12-16T00:00:00.000Z",
        null,
        null,
        "UNVERIFIED",
        "Belum diverifikasi"
      ),
      availability: makeSource(
        "AVAILABILITY",
        "Menunggu bukti dari APERD",
        null,
        "2026-12-16T00:00:00.000Z",
        null,
        null,
        "UNVERIFIED",
        "Belum diverifikasi"
      ),
    },
    handoffContext: {
      productId: PRODUCT_ID,
      aperdId: "sim-delta",
      mappingId: "sim-map-delta",
      termsVersionId: null,
      eligible: false,
      reasonCodes: ["PENDING_VERIFICATION"],
    },
  },
  {
    aperdId: "sim-eka",
    aperdCode: "SIM-EKA",
    displayName: "Eka Investama (Simulasi)",
    shortName: "Eka Investama",
    partnerStatus: "ACTIVE",
    mappingId: "sim-map-eka",
    termsVersionId: "sim-tv-eka-1",
    termsVersionNumber: 1,
    effectiveStatus: "OUTDATED_NEEDS_UPDATE",
    statusLabel: "Kedaluwarsa — perlu pembaruan",
    statusReason: "Masa berlaku data terlewati; sedang menunggu pembaruan.",
    freshnessStatus: "OUTDATED",
    partialErrorMessage: null,
    terms: {
      minimumInitial: {
        state: "OUTDATED",
        amount: 25000,
        currencyCode: "IDR",
        amountBasis: "INITIAL_PURCHASE",
        reason: "Kedaluwarsa — bukan data terkini.",
        validFrom: "2026-09-05T00:00:00.000Z",
        validUntil: "2026-12-05T00:00:00.000Z",
        termsVersionId: "sim-tv-eka-1",
      },
      minimumSubsequent: {
        state: "OUTDATED",
        amount: 25000,
        currencyCode: "IDR",
        amountBasis: "SUBSEQUENT_PURCHASE",
        reason: "Kedaluwarsa — bukan data terkini.",
        validFrom: "2026-09-05T00:00:00.000Z",
        validUntil: "2026-12-05T00:00:00.000Z",
        termsVersionId: "sim-tv-eka-1",
      },
      feeSubscription: {
        feeType: "SUBSCRIPTION",
        state: "OUTDATED",
        feeCode: "SUBSCRIPTION_FEE",
        value: 0,
        unit: "PERCENT",
        currencyCode: null,
        basis: "% dari nilai transaksi",
        condition: null,
        reason: "Kedaluwarsa — bukan data terkini.",
        validFrom: "2026-09-05T00:00:00.000Z",
        validUntil: "2026-12-05T00:00:00.000Z",
        termsVersionId: "sim-tv-eka-1",
        rawComponents: [],
      },
      feeRedemption: {
        feeType: "REDEMPTION",
        state: "OUTDATED",
        feeCode: "REDEMPTION_FEE",
        value: 0,
        unit: "PERCENT",
        currencyCode: null,
        basis: "% dari nilai transaksi",
        condition: null,
        reason: "Kedaluwarsa — bukan data terkini.",
        validFrom: "2026-09-05T00:00:00.000Z",
        validUntil: "2026-12-05T00:00:00.000Z",
        termsVersionId: "sim-tv-eka-1",
        rawComponents: [],
      },
      paymentMethods: {
        state: "OUTDATED",
        methods: [{ code: "VIRTUAL_ACCOUNT", label: "Virtual Account" }],
        notes: null,
        reason: "Kedaluwarsa — bukan data terkini.",
      },
      termsNotes: null,
    },
    sourceMetadata: {
      minimumPurchase: makeSource(
        "MINIMUM_PURCHASE",
        "Situs resmi APERD (simulasi)",
        "2026-09-02T00:00:00.000Z",
        "2026-09-02T00:00:00.000Z",
        "2026-09-05T00:00:00.000Z",
        "2026-12-05T00:00:00.000Z",
        "OUTDATED",
        "Kedaluwarsa"
      ),
      fees: makeSource(
        "FEE_COMPONENTS",
        "Situs resmi APERD (simulasi)",
        "2026-09-02T00:00:00.000Z",
        "2026-09-02T00:00:00.000Z",
        "2026-09-05T00:00:00.000Z",
        "2026-12-05T00:00:00.000Z",
        "OUTDATED",
        "Kedaluwarsa"
      ),
      paymentMethods: makeSource(
        "PAYMENT_METHODS",
        "Situs resmi APERD (simulasi)",
        "2026-09-02T00:00:00.000Z",
        "2026-09-02T00:00:00.000Z",
        "2026-09-05T00:00:00.000Z",
        "2026-12-05T00:00:00.000Z",
        "OUTDATED",
        "Kedaluwarsa"
      ),
      availability: makeSource(
        "AVAILABILITY",
        "Situs resmi APERD (simulasi)",
        "2026-09-02T00:00:00.000Z",
        "2026-09-02T00:00:00.000Z",
        "2026-09-05T00:00:00.000Z",
        "2026-12-05T00:00:00.000Z",
        "OUTDATED",
        "Kedaluwarsa"
      ),
    },
    handoffContext: {
      productId: PRODUCT_ID,
      aperdId: "sim-eka",
      mappingId: "sim-map-eka",
      termsVersionId: "sim-tv-eka-1",
      eligible: false,
      reasonCodes: ["VALIDITY_EXPIRED"],
    },
  },
  {
    aperdId: "sim-fajar",
    aperdCode: "SIM-FAJ",
    displayName: "Fajar Mitra Efek (Simulasi)",
    shortName: "Fajar Mitra Efek",
    partnerStatus: "ACTIVE",
    mappingId: "sim-map-fajar",
    termsVersionId: null,
    termsVersionNumber: null,
    effectiveStatus: "NOT_AVAILABLE",
    statusLabel: "Tidak tersedia",
    statusReason: "Terverifikasi: produk ini tidak disediakan di APERD ini.",
    freshnessStatus: "FRESH",
    partialErrorMessage: null,
    terms: {
      minimumInitial: {
        state: "NOT_APPLICABLE",
        amount: null,
        currencyCode: null,
        amountBasis: "INITIAL_PURCHASE",
        reason: "Produk tidak disediakan di APERD ini.",
        validFrom: null,
        validUntil: null,
        termsVersionId: null,
      },
      minimumSubsequent: {
        state: "NOT_APPLICABLE",
        amount: null,
        currencyCode: null,
        amountBasis: "SUBSEQUENT_PURCHASE",
        reason: "Produk tidak disediakan di APERD ini.",
        validFrom: null,
        validUntil: null,
        termsVersionId: null,
      },
      feeSubscription: {
        feeType: "SUBSCRIPTION",
        state: "NOT_APPLICABLE",
        feeCode: null,
        value: null,
        unit: null,
        currencyCode: null,
        basis: null,
        condition: null,
        reason: "Produk tidak disediakan di APERD ini.",
        validFrom: null,
        validUntil: null,
        termsVersionId: null,
        rawComponents: [],
      },
      feeRedemption: {
        feeType: "REDEMPTION",
        state: "NOT_APPLICABLE",
        feeCode: null,
        value: null,
        unit: null,
        currencyCode: null,
        basis: null,
        condition: null,
        reason: "Produk tidak disediakan di APERD ini.",
        validFrom: null,
        validUntil: null,
        termsVersionId: null,
        rawComponents: [],
      },
      paymentMethods: {
        state: "NOT_APPLICABLE",
        methods: [],
        notes: null,
        reason: "Produk tidak disediakan di APERD ini.",
      },
      termsNotes: null,
    },
    sourceMetadata: {
      minimumPurchase: makeSource(
        "MINIMUM_PURCHASE",
        "Konfirmasi APERD (simulasi)",
        "2026-12-09T00:00:00.000Z",
        "2026-12-14T00:00:00.000Z",
        "2026-12-14T00:00:00.000Z",
        "2027-03-14T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
      fees: makeSource(
        "FEE_COMPONENTS",
        "Konfirmasi APERD (simulasi)",
        "2026-12-09T00:00:00.000Z",
        "2026-12-14T00:00:00.000Z",
        "2026-12-14T00:00:00.000Z",
        "2027-03-14T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
      paymentMethods: makeSource(
        "PAYMENT_METHODS",
        "Konfirmasi APERD (simulasi)",
        "2026-12-09T00:00:00.000Z",
        "2026-12-14T00:00:00.000Z",
        "2026-12-14T00:00:00.000Z",
        "2027-03-14T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
      availability: makeSource(
        "AVAILABILITY",
        "Konfirmasi APERD (simulasi)",
        "2026-12-09T00:00:00.000Z",
        "2026-12-14T00:00:00.000Z",
        "2026-12-14T00:00:00.000Z",
        "2027-03-14T00:00:00.000Z",
        "FRESH",
        "Segar"
      ),
    },
    handoffContext: {
      productId: PRODUCT_ID,
      aperdId: "sim-fajar",
      mappingId: "sim-map-fajar",
      termsVersionId: null,
      eligible: false,
      reasonCodes: ["CONFIRMED_NOT_AVAILABLE"],
    },
  },
];

const UNMAPPED_PROTO: ComparisonUnmappedProviderDTO[] = [
  {
    aperdId: "sim-gita",
    displayName: "Gita Asset Broker (Simulasi)",
    shortName: "Gita Asset Broker",
    partnerStatus: "ACTIVE",
    note: "Belum ada data pemetaan. Ini bukan berarti produk tidak tersedia.",
  },
];

function makeUnavailableOverride(row: ComparisonProviderRowDTO): ComparisonProviderRowDTO {
  return {
    ...row,
    effectiveStatus: "SERVICE_UNAVAILABLE",
    statusLabel: "Data gagal dimuat",
    statusReason:
      "Terjadi gangguan saat membaca data APERD ini. Status ini BUKAN berarti produk tidak tersedia.",
    freshnessStatus: "SERVICE_UNAVAILABLE",
    partialErrorMessage: "Timeout sementara dari sumber data APERD (simulasi).",
    terms: {
      minimumInitial: {
        ...row.terms.minimumInitial,
        state: "SERVICE_UNAVAILABLE",
        amount: null,
        reason: "Layanan data APERD sedang tidak dapat diakses.",
      },
      minimumSubsequent: {
        ...row.terms.minimumSubsequent,
        state: "SERVICE_UNAVAILABLE",
        amount: null,
        reason: "Layanan data APERD sedang tidak dapat diakses.",
      },
      feeSubscription: {
        ...row.terms.feeSubscription,
        state: "SERVICE_UNAVAILABLE",
        value: null,
        unit: null,
        reason: "Layanan data APERD sedang tidak dapat diakses.",
      },
      feeRedemption: {
        ...row.terms.feeRedemption,
        state: "SERVICE_UNAVAILABLE",
        value: null,
        unit: null,
        reason: "Layanan data APERD sedang tidak dapat diakses.",
      },
      paymentMethods: {
        state: "SERVICE_UNAVAILABLE",
        methods: [],
        notes: null,
        reason: "Layanan data APERD sedang tidak dapat diakses.",
      },
      termsNotes: null,
    },
    handoffContext: {
      ...row.handoffContext,
      eligible: false,
      reasonCodes: ["SERVICE_UNAVAILABLE"],
    },
  };
}

export function buildPrototypeComparisonDTO(options: {
  scenario: PrototypeScenarioKey;
  statusFilter: string;
  sortCode: ComparisonSortCode;
}): MultiAperdComparisonDTO {
  const { scenario, statusFilter, sortCode } = options;
  const now = new Date("2026-12-20T01:00:00.000Z");

  let rows: ComparisonProviderRowDTO[] = [];
  let partialFailure = false;
  let failedAperdIds: string[] = [];

  if (scenario === "single") {
    rows = [PROTO_PROVIDERS[0]];
  } else if (scenario === "partial") {
    rows = PROTO_PROVIDERS.map((r) =>
      r.aperdId === "sim-bahari" ? makeUnavailableOverride(r) : r
    );
    partialFailure = true;
    failedAperdIds = ["sim-bahari"];
  } else {
    rows = PROTO_PROVIDERS;
  }

  const counts: ComparisonStatusCountsDTO = {
    total: rows.length,
    AVAILABLE: 0,
    PENDING_VERIFICATION: 0,
    OUTDATED_NEEDS_UPDATE: 0,
    NOT_AVAILABLE: 0,
    SERVICE_UNAVAILABLE: 0,
  };
  for (const r of rows) {
    counts[r.effectiveStatus] += 1;
  }

  const filtered =
    !statusFilter || statusFilter === "ALL"
      ? rows
      : rows.filter((r) => r.effectiveStatus === statusFilter);

  const { sortedProviders, comparability } = sortAndAssessComparability(
    filtered,
    sortCode,
    now
  );

  return {
    schemaVersion: "1.0",
    productContext: {
      productId: PRODUCT_ID,
      externalProductCode: "PRD-RDPT-0142",
      productName: "RD Pendapatan Tetap Samudra Stabil",
      categoryCode: "RDPT",
      categoryLabel: "RD Pendapatan Tetap",
      investmentManagerName: "PT Samudra Aset Kelola (Simulasi)",
      catalogueStatus: "PUBLISHED",
      environment: "DEMO",
      dataMode: "DEMO",
      isDemo: true,
    },
    providers: sortedProviders,
    unmappedProviders: scenario === "single" ? [] : UNMAPPED_PROTO,
    counts,
    comparability,
    disclosures: COMPARISON_DISCLOSURES,
    methodologyPoints: COMPARISON_METHODOLOGY_POINTS,
    meta: {
      environment: "DEMO",
      dataMode: "DEMO",
      isDemo: true,
      generatedAt: now.toISOString(),
      partialFailure,
      failedAperdIds,
      correlationId: "sim-proto-pb28",
      nextCursor: null,
      totalBeforePagination: sortedProviders.length,
    },
  };
}
