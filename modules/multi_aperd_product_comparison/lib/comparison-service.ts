import crypto from "crypto";
import type {
  CatalogueDataMode,
  CatalogueEnvironment,
} from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { decimalToNumber } from "@/shared/lib/format";
import { CATEGORY_LABELS } from "@/modules/mutual_fund_product_catalogue/types/catalogue";
import { resolveCatalogueRuntimeContext } from "@/modules/mutual_fund_product_catalogue/lib/catalogue-engine";
import {
  APERD_PAYMENT_METHOD_LABELS,
  type AperdAvailabilityStatus,
  type AperdFreshnessStatus,
  type FeeComponentDTO,
} from "@/modules/product_aperd_availability_mapping/types/aperd-availability";
import {
  getAperdMasterById,
  listAperdMasters,
} from "@/modules/product_aperd_availability_mapping/lib/aperd-master-ref";
import {
  evaluateEffectiveStatus,
  getAvailabilityEligibilityForHandoff,
} from "@/modules/product_aperd_availability_mapping/lib/availability-engine";
import {
  checkHandoffEligibilityQuerySchema,
  getComparableTermsQuerySchema,
  getMultiAperdComparisonQuerySchema,
  listComparisonProvidersQuerySchema,
  productIdParamSchema,
} from "../schemas/comparison";
import type {
  ComparableTermRowDTO,
  ComparisonDisclosureDTO,
  ComparisonFeeFieldDTO,
  ComparisonFieldState,
  ComparisonHandoffEligibilityDTO,
  ComparisonMoneyFieldDTO,
  ComparisonPaymentMethodsFieldDTO,
  ComparisonProviderRowDTO,
  ComparisonProviderSummaryItemDTO,
  ComparisonSourceMetadataDTO,
  ComparisonStatusCountsDTO,
  ComparisonUnmappedProviderDTO,
  MultiAperdComparisonDTO,
} from "../types/comparison";
import { sortAndAssessComparability } from "./comparability-engine";

export class MultiAperdComparisonError extends Error {
  code: string;
  status: number;
  details?: Record<string, unknown>;

  constructor(
    code: string,
    message: string,
    status = 400,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "MultiAperdComparisonError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export interface ComparisonRuntimeOverride {
  environment: CatalogueEnvironment;
  dataMode: CatalogueDataMode;
  now?: Date;
}

const STATUS_LABELS: Record<AperdAvailabilityStatus, string> = {
  AVAILABLE: "Tersedia · Terverifikasi",
  NOT_AVAILABLE: "Tidak tersedia",
  PENDING_VERIFICATION: "Menunggu verifikasi",
  OUTDATED_NEEDS_UPDATE: "Kedaluwarsa — perlu pembaruan",
};

const FRESHNESS_LABELS: Record<AperdFreshnessStatus, string> = {
  FRESH: "Segar",
  OUTDATED: "Kedaluwarsa",
  UNVERIFIED: "Belum diverifikasi",
};

export const COMPARISON_DISCLOSURES: ComparisonDisclosureDTO[] = [
  {
    code: "INFORMATIONAL_ONLY",
    title: "Informasi, bukan rekomendasi",
    body: "Perbandingan ini bersifat edukatif dan bukan saran investasi maupun jaminan ketersediaan real-time. Registrasi, KYC, pembukaan rekening, dan transaksi berlangsung di sistem APERD, bukan di OrcaPedia.",
  },
  {
    code: "NO_FUND_COLLECTION",
    title: "OrcaPedia tidak menghimpun dana investasi",
    body: "OrcaPedia bukan APERD, bukan Manajer Investasi, dan bukan penjual efek reksa dana.",
  },
  {
    code: "TERMS_MAY_CHANGE",
    title: "Ketentuan dapat berubah",
    body: "Minimum pembelian, biaya, dan metode pembayaran di APERD dapat berubah sewaktu-waktu. Periksa ulang ketentuan resmi di aplikasi APERD sebelum bertransaksi.",
  },
];

export const COMPARISON_METHODOLOGY_POINTS: string[] = [
  "Daftar APERD dan status berasal dari data pemetaan terverifikasi; kami tidak menebak ketersediaan.",
  "Urutan awal selalu A–Z berdasarkan nama APERD. Komisi, referral, atau sponsor tidak memengaruhi urutan atau tampilan.",
  "Angka hanya dapat diurutkan bila jenis biaya, satuan, mata uang, dasar hitung, dan masa berlakunya setara.",
  "Nilai kosong ditulis \"Belum disediakan\", tidak pernah diganti Rp0 atau perkiraan.",
  "Setiap kelompok data (minimum pembelian, biaya, metode pembayaran) memiliki tanggal dan sumbernya sendiri.",
];

function getRuntimeContext(override?: ComparisonRuntimeOverride) {
  if (override) {
    return {
      environment: override.environment,
      dataMode: override.dataMode,
      now: override.now ?? new Date(),
    };
  }
  const base = resolveCatalogueRuntimeContext();
  return { ...base, now: new Date() };
}

function toStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.filter((v): v is string => typeof v === "string");
}

function toFeeComponents(val: unknown): FeeComponentDTO[] {
  if (!Array.isArray(val)) return [];
  const out: FeeComponentDTO[] = [];
  for (const item of val) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    if (
      typeof obj.feeCode === "string" &&
      typeof obj.feeType === "string" &&
      typeof obj.value === "number" &&
      typeof obj.unit === "string" &&
      typeof obj.basis === "string"
    ) {
      out.push({
        feeCode: obj.feeCode,
        feeType: obj.feeType as FeeComponentDTO["feeType"],
        value: obj.value,
        unit: obj.unit as FeeComponentDTO["unit"],
        currencyCode:
          typeof obj.currencyCode === "string" ? obj.currencyCode : null,
        basis: obj.basis,
        description:
          typeof obj.description === "string" ? obj.description : null,
      });
    }
  }
  return out;
}

function sanitizePublicSourceUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    const lowerSearch = parsed.search.toLowerCase();
    if (
      lowerSearch.includes("token=") ||
      lowerSearch.includes("apikey=") ||
      lowerSearch.includes("api_key=") ||
      lowerSearch.includes("secret=")
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function buildStatusReason(
  effectiveStatus: AperdAvailabilityStatus,
  reasonCodes: string[]
): string {
  if (effectiveStatus === "AVAILABLE") {
    return "Terverifikasi dari sumber aktif (simulasi).";
  }
  if (effectiveStatus === "NOT_AVAILABLE") {
    return "Terverifikasi: produk ini tidak disediakan di APERD ini.";
  }
  if (effectiveStatus === "PENDING_VERIFICATION") {
    if (reasonCodes.includes("APPROVAL_REQUIRED")) {
      return "Bukti sudah masuk, menunggu persetujuan verifikator.";
    }
    return "Bukti ketersediaan belum memadai. Belum boleh diklaim tersedia.";
  }
  if (reasonCodes.includes("SOURCE_REVOKED_OR_EXPIRED")) {
    return "Sumber bukti tidak lagi aktif atau kedaluwarsa; perlu pembaruan.";
  }
  return "Masa berlaku data terlewati; sedang menunggu pembaruan.";
}

function mapTermFieldState(params: {
  effectiveStatus: AperdAvailabilityStatus;
  rawStatus: string | undefined;
  isTermsOutdated: boolean;
  hasValue: boolean;
  isZero?: boolean;
}): { state: ComparisonFieldState; reason: string | null } {
  const { effectiveStatus, rawStatus, isTermsOutdated, hasValue, isZero } = params;

  if (effectiveStatus === "NOT_AVAILABLE") {
    return {
      state: "NOT_APPLICABLE",
      reason: "Produk tidak disediakan di APERD ini.",
    };
  }
  if (effectiveStatus === "PENDING_VERIFICATION") {
    return {
      state: "PENDING_VERIFICATION",
      reason: "Menunggu verifikasi bukti ketersediaan APERD.",
    };
  }
  if (effectiveStatus === "OUTDATED_NEEDS_UPDATE" || isTermsOutdated) {
    return {
      state: "OUTDATED",
      reason: "Masa berlaku data terlewati — bukan data terkini.",
    };
  }

  if (!rawStatus || rawStatus === "NOT_PROVIDED") {
    return {
      state: "NOT_PROVIDED",
      reason: "Sumber tidak mencantumkan nilai ini. Bukan Rp0.",
    };
  }
  if (rawStatus === "NOT_APPLICABLE") {
    return {
      state: "NOT_APPLICABLE",
      reason: "Tidak berlaku menurut dokumen sumber.",
    };
  }
  if (rawStatus === "PENDING_VERIFICATION") {
    return {
      state: "PENDING_VERIFICATION",
      reason: "Ketentuan sedang menunggu verifikasi.",
    };
  }
  if (rawStatus === "CONFLICT_REVIEW") {
    return {
      state: "CONFLICT_REVIEW",
      reason: "Terdapat perbedaan antar-sumber yang sedang ditinjau.",
    };
  }

  if (!hasValue) {
    return {
      state: "NOT_PROVIDED",
      reason: "Sumber tidak mencantumkan nilai ini. Bukan Rp0.",
    };
  }

  if (isZero) {
    return {
      state: "EXPLICIT_ZERO",
      reason: "Dinyatakan eksplisit nol oleh sumber.",
    };
  }

  return { state: "AVAILABLE_VALUE", reason: null };
}

function buildSourceMetadata(params: {
  group: ComparisonSourceMetadataDTO["group"];
  source: {
    sourceName: string;
    sourceType: string;
    sourceReference: string | null;
    sourceUrl: string | null;
    fieldCoverage: unknown;
    dataAsOf: Date | null;
    retrievedAt: Date;
    validUntil: Date | null;
  } | null;
  verifiedAt: Date | null;
  freshnessStatus: AperdFreshnessStatus;
  fallbackTermsDates?: {
    dataAsOf: Date | null;
    retrievedAt: Date;
    verifiedAt: Date | null;
    validUntil: Date | null;
  } | null;
}): ComparisonSourceMetadataDTO {
  const { group, source, verifiedAt, freshnessStatus, fallbackTermsDates } = params;
  const coverage = source ? toStringArray(source.fieldCoverage) : [];
  const coversGroup =
    group === "AVAILABILITY" ||
    coverage.includes(group) ||
    (group === "MINIMUM_PURCHASE" && coverage.includes("MINIMUM_PURCHASE")) ||
    (group === "FEE_COMPONENTS" && coverage.includes("FEE_COMPONENTS")) ||
    (group === "PAYMENT_METHODS" && coverage.includes("PAYMENT_METHODS"));

  const useSource = source && coversGroup ? source : null;

  return {
    group,
    sourceName: useSource?.sourceName ?? null,
    sourceType: useSource?.sourceType ?? null,
    sourceReference: useSource?.sourceReference ?? null,
    sourceUrl: useSource ? sanitizePublicSourceUrl(useSource.sourceUrl) : null,
    dataAsOf:
      useSource?.dataAsOf?.toISOString() ??
      fallbackTermsDates?.dataAsOf?.toISOString() ??
      null,
    retrievedAt:
      useSource?.retrievedAt?.toISOString() ??
      fallbackTermsDates?.retrievedAt?.toISOString() ??
      null,
    verifiedAt:
      verifiedAt?.toISOString() ??
      fallbackTermsDates?.verifiedAt?.toISOString() ??
      null,
    validUntil:
      useSource?.validUntil?.toISOString() ??
      fallbackTermsDates?.validUntil?.toISOString() ??
      null,
    freshnessStatus,
    freshnessLabel: FRESHNESS_LABELS[freshnessStatus],
  };
}

function buildProviderRowFromMapping(
  mapping: {
    id: string;
    productId: string;
    aperdId: string;
    availabilityStatus: AperdAvailabilityStatus;
    currentVerificationId: string | null;
    currentTermsVersionId: string | null;
    lastVerifiedAt: Date | null;
    validUntil: Date | null;
    sourceRefs: Array<{
      id: string;
      sourceType: string;
      sourceName: string;
      sourceUrl: string | null;
      sourceReference: string | null;
      fieldCoverage: unknown;
      dataAsOf: Date | null;
      retrievedAt: Date;
      validUntil: Date | null;
      sourceStatus: string;
    }>;
    termsVersions: Array<{
      id: string;
      versionNumber: number;
      initialMinimumAmount: { toNumber: () => number } | number | string | null;
      subsequentMinimumAmount: { toNumber: () => number } | number | string | null;
      currencyCode: string | null;
      minimumTermsStatus: string;
      feeComponents: unknown;
      feeTermsStatus: string;
      aperdPaymentMethods: unknown;
      paymentMethodsStatus: string;
      termsNotes: string | null;
      validFrom: Date | null;
      validUntil: Date | null;
      dataAsOf: Date | null;
      retrievedAt: Date;
      verifiedAt: Date | null;
      sourceRefId: string | null;
    }>;
    verificationRecords: Array<{
      id: string;
      primarySourceRefId: string | null;
      approvalStatus: string;
      verifiedAt: Date | null;
    }>;
  },
  aperd: {
    id: string;
    code: string;
    displayName: string;
    shortName: string;
    partnerStatus: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  },
  now: Date
): ComparisonProviderRowDTO {
  const currentVer =
    mapping.verificationRecords.find((v) => v.id === mapping.currentVerificationId) ??
    mapping.verificationRecords[0] ??
    null;

  const primarySource =
    (currentVer?.primarySourceRefId
      ? mapping.sourceRefs.find((s) => s.id === currentVer.primarySourceRefId)
      : null) ??
    mapping.sourceRefs[0] ??
    null;

  const evalResult = evaluateEffectiveStatus({
    storedStatus: mapping.availabilityStatus,
    currentVerificationId: mapping.currentVerificationId,
    lastVerifiedAt: mapping.lastVerifiedAt,
    validUntil: mapping.validUntil,
    primarySource: primarySource
      ? {
          sourceStatus: primarySource.sourceStatus,
          validUntil: primarySource.validUntil,
        }
      : null,
    latestApprovalStatus: currentVer?.approvalStatus ?? null,
    now,
  });

  const tv =
    mapping.termsVersions.find((t) => t.id === mapping.currentTermsVersionId) ??
    mapping.termsVersions[0] ??
    null;

  const termsSource =
    (tv?.sourceRefId
      ? mapping.sourceRefs.find((s) => s.id === tv.sourceRefId)
      : null) ?? primarySource;

  const isTermsOutdated = Boolean(
    tv?.validUntil && tv.validUntil.getTime() <= now.getTime()
  );

  // Minimum Pembelian Awal
  const minInitAmount = tv ? decimalToNumber(tv.initialMinimumAmount) : null;
  const minInitStateInfo = mapTermFieldState({
    effectiveStatus: evalResult.effectiveStatus,
    rawStatus: tv?.minimumTermsStatus,
    isTermsOutdated,
    hasValue: minInitAmount !== null,
    isZero: minInitAmount === 0,
  });
  const minimumInitial: ComparisonMoneyFieldDTO = {
    state: minInitStateInfo.state,
    amount:
      minInitStateInfo.state === "AVAILABLE_VALUE" ||
      minInitStateInfo.state === "EXPLICIT_ZERO" ||
      minInitStateInfo.state === "OUTDATED"
        ? minInitAmount
        : null,
    currencyCode: tv?.currencyCode ?? null,
    amountBasis: "INITIAL_PURCHASE",
    reason: minInitStateInfo.reason,
    validFrom: tv?.validFrom?.toISOString() ?? null,
    validUntil: tv?.validUntil?.toISOString() ?? null,
    termsVersionId: tv?.id ?? null,
  };

  // Minimum Pembelian Berikutnya
  const minSubAmount = tv ? decimalToNumber(tv.subsequentMinimumAmount) : null;
  const minSubRawStatus =
    tv?.minimumTermsStatus === "PROVIDED" && minSubAmount === null
      ? "NOT_PROVIDED"
      : tv?.minimumTermsStatus;
  const minSubStateInfo = mapTermFieldState({
    effectiveStatus: evalResult.effectiveStatus,
    rawStatus: minSubRawStatus,
    isTermsOutdated,
    hasValue: minSubAmount !== null,
    isZero: minSubAmount === 0,
  });
  const minimumSubsequent: ComparisonMoneyFieldDTO = {
    state: minSubStateInfo.state,
    amount:
      minSubStateInfo.state === "AVAILABLE_VALUE" ||
      minSubStateInfo.state === "EXPLICIT_ZERO" ||
      minSubStateInfo.state === "OUTDATED"
        ? minSubAmount
        : null,
    currencyCode: tv?.currencyCode ?? null,
    amountBasis: "SUBSEQUENT_PURCHASE",
    reason: minSubStateInfo.reason,
    validFrom: tv?.validFrom?.toISOString() ?? null,
    validUntil: tv?.validUntil?.toISOString() ?? null,
    termsVersionId: tv?.id ?? null,
  };

  // Komponen Biaya (PB-27 fee_components — dipisah, tidak dijumlahkan)
  const rawFees = tv ? toFeeComponents(tv.feeComponents) : [];
  const buildFeeField = (feeType: "SUBSCRIPTION" | "REDEMPTION"): ComparisonFeeFieldDTO => {
    const matched = rawFees.find((f) => f.feeType === feeType) ?? null;
    const rawFeeStatus =
      tv?.feeTermsStatus === "PROVIDED" && !matched
        ? "NOT_PROVIDED"
        : tv?.feeTermsStatus;
    const feeStateInfo = mapTermFieldState({
      effectiveStatus: evalResult.effectiveStatus,
      rawStatus: rawFeeStatus,
      isTermsOutdated,
      hasValue: matched !== null,
      isZero: matched?.value === 0,
    });
    const showValue =
      matched !== null &&
      (feeStateInfo.state === "AVAILABLE_VALUE" ||
        feeStateInfo.state === "EXPLICIT_ZERO" ||
        feeStateInfo.state === "OUTDATED");
    return {
      feeType,
      state: feeStateInfo.state,
      feeCode: matched?.feeCode ?? null,
      value: showValue ? matched.value : null,
      unit: showValue ? matched.unit : null,
      currencyCode: showValue ? matched.currencyCode : null,
      basis: showValue ? matched.basis : null,
      condition: matched?.description ?? null,
      reason: feeStateInfo.reason,
      validFrom: tv?.validFrom?.toISOString() ?? null,
      validUntil: tv?.validUntil?.toISOString() ?? null,
      termsVersionId: tv?.id ?? null,
      rawComponents: rawFees.filter((f) => f.feeType === feeType),
    };
  };

  const feeSubscription = buildFeeField("SUBSCRIPTION");
  const feeRedemption = buildFeeField("REDEMPTION");

  // Metode pembayaran di APERD (BUKAN metode pembayaran langganan PB-18)
  const methodCodes = tv ? toStringArray(tv.aperdPaymentMethods) : [];
  const payStateInfo = mapTermFieldState({
    effectiveStatus: evalResult.effectiveStatus,
    rawStatus: tv?.paymentMethodsStatus,
    isTermsOutdated,
    hasValue: methodCodes.length > 0,
  });
  const paymentMethods: ComparisonPaymentMethodsFieldDTO = {
    state: payStateInfo.state,
    methods:
      payStateInfo.state === "AVAILABLE_VALUE" || payStateInfo.state === "OUTDATED"
        ? methodCodes.map((code) => ({
            code,
            label: APERD_PAYMENT_METHOD_LABELS[code] ?? code,
          }))
        : [],
    notes: tv?.termsNotes ?? null,
    reason: payStateInfo.reason,
  };

  const termsDatesFallback = tv
    ? {
        dataAsOf: tv.dataAsOf,
        retrievedAt: tv.retrievedAt,
        verifiedAt: tv.verifiedAt,
        validUntil: tv.validUntil,
      }
    : null;

  const freshnessStatus: AperdFreshnessStatus = evalResult.freshnessStatus;

  const partnerActive = aperd.partnerStatus === "ACTIVE";
  const handoffEligible =
    partnerActive &&
    evalResult.effectiveStatus === "AVAILABLE" &&
    freshnessStatus === "FRESH";
  const handoffReasons = [...evalResult.reasonCodes];
  if (!partnerActive) handoffReasons.push("PARTNER_INACTIVE");

  return {
    aperdId: aperd.id,
    aperdCode: aperd.code,
    displayName: aperd.displayName,
    shortName: aperd.shortName,
    partnerStatus: aperd.partnerStatus,
    mappingId: mapping.id,
    termsVersionId: tv?.id ?? null,
    termsVersionNumber: tv?.versionNumber ?? null,
    effectiveStatus: evalResult.effectiveStatus,
    statusLabel: STATUS_LABELS[evalResult.effectiveStatus],
    statusReason: buildStatusReason(evalResult.effectiveStatus, evalResult.reasonCodes),
    freshnessStatus,
    partialErrorMessage: null,
    terms: {
      minimumInitial,
      minimumSubsequent,
      feeSubscription,
      feeRedemption,
      paymentMethods,
      termsNotes: tv?.termsNotes ?? null,
    },
    sourceMetadata: {
      minimumPurchase: buildSourceMetadata({
        group: "MINIMUM_PURCHASE",
        source: termsSource,
        verifiedAt: tv?.verifiedAt ?? mapping.lastVerifiedAt,
        freshnessStatus:
          isTermsOutdated && freshnessStatus === "FRESH" ? "OUTDATED" : freshnessStatus,
        fallbackTermsDates: termsDatesFallback,
      }),
      fees: buildSourceMetadata({
        group: "FEE_COMPONENTS",
        source: termsSource,
        verifiedAt: tv?.verifiedAt ?? mapping.lastVerifiedAt,
        freshnessStatus:
          isTermsOutdated && freshnessStatus === "FRESH" ? "OUTDATED" : freshnessStatus,
        fallbackTermsDates: termsDatesFallback,
      }),
      paymentMethods: buildSourceMetadata({
        group: "PAYMENT_METHODS",
        source: termsSource,
        verifiedAt: tv?.verifiedAt ?? mapping.lastVerifiedAt,
        freshnessStatus:
          isTermsOutdated && freshnessStatus === "FRESH" ? "OUTDATED" : freshnessStatus,
        fallbackTermsDates: termsDatesFallback,
      }),
      availability: buildSourceMetadata({
        group: "AVAILABILITY",
        source: primarySource,
        verifiedAt: mapping.lastVerifiedAt,
        freshnessStatus,
      }),
    },
    handoffContext: {
      productId: mapping.productId,
      aperdId: aperd.id,
      mappingId: mapping.id,
      termsVersionId: tv?.id ?? null,
      eligible: handoffEligible,
      reasonCodes: handoffReasons,
    },
  };
}

// ============================================================================
// 1. GetMultiAperdComparison (DT-28 §10.1)
// ============================================================================

export async function getMultiAperdComparison(
  rawProductId: string,
  rawQuery?: Record<string, unknown>,
  override?: ComparisonRuntimeOverride
): Promise<MultiAperdComparisonDTO> {
  const idParsed = productIdParamSchema.safeParse(rawProductId);
  if (!idParsed.success) {
    throw new MultiAperdComparisonError(
      "INVALID_PRODUCT_ID",
      "ID produk tidak valid.",
      400
    );
  }
  const queryParsed = getMultiAperdComparisonQuerySchema.safeParse(rawQuery ?? {});
  if (!queryParsed.success) {
    throw new MultiAperdComparisonError(
      "INVALID_QUERY",
      "Parameter filter atau pengurutan perbandingan APERD tidak valid.",
      400
    );
  }

  const productId = idParsed.data;
  const { status: statusFilters, sort, cursor, pageSize, schemaVersion } = queryParsed.data;
  const ctx = getRuntimeContext(override);
  const correlationId = crypto.randomUUID();

  // Validasi canonical product di PB-24 (isolasi environment & dataMode server-side)
  const product = await prisma.mutualFundProduct.findFirst({
    where: {
      id: productId,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
      catalogueStatus: "PUBLISHED",
    },
    include: {
      investmentManager: true,
    },
  });

  if (!product || product.investmentManager.managerStatus !== "ACTIVE") {
    throw new MultiAperdComparisonError(
      "PRODUCT_NOT_FOUND",
      "Produk reksa dana tidak ditemukan atau tidak lagi tersedia di katalog publik.",
      404
    );
  }

  // Batch read seluruh mapping PB-27 untuk produk ini (tanpa N+1)
  const rawMappings = await prisma.productAperdAvailability.findMany({
    where: {
      productId: product.id,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
      publicationStatus: "PUBLISHED",
    },
    include: {
      sourceRefs: { orderBy: { retrievedAt: "desc" } },
      termsVersions: {
        where: { publicationStatus: "PUBLISHED" },
        orderBy: { versionNumber: "desc" },
      },
      verificationRecords: { orderBy: { verificationSequence: "desc" } },
    },
    orderBy: [{ updatedAt: "desc" }],
  });

  // Deduplikasi guard DT-28 §8.8: satu APERD hanya boleh muncul sekali per produk–env
  const seenAperdIds = new Set<string>();
  const allRows: ComparisonProviderRowDTO[] = [];

  for (const mapping of rawMappings) {
    if (seenAperdIds.has(mapping.aperdId)) continue;
    const aperd = getAperdMasterById(mapping.aperdId, ctx.environment);
    if (!aperd) continue;
    seenAperdIds.add(mapping.aperdId);
    allRows.push(buildProviderRowFromMapping(mapping, aperd, ctx.now));
  }

  // APERD master aktif yang belum memiliki pemetaan (DT-28 §10.2 & WF-28)
  const activeMasters = listAperdMasters({
    environment: ctx.environment,
    includeInactive: false,
  });
  const unmappedProviders: ComparisonUnmappedProviderDTO[] = activeMasters
    .filter((m) => !seenAperdIds.has(m.id))
    .sort((a, b) => a.displayName.localeCompare(b.displayName, "id-ID"))
    .map((m) => ({
      aperdId: m.id,
      displayName: m.displayName,
      shortName: m.shortName,
      partnerStatus: m.partnerStatus,
      note: "Belum ada data pemetaan. Ini bukan berarti produk tidak tersedia.",
    }));

  // Hitungan per status sebelum filter tampilan
  const counts: ComparisonStatusCountsDTO = {
    total: allRows.length,
    AVAILABLE: 0,
    PENDING_VERIFICATION: 0,
    OUTDATED_NEEDS_UPDATE: 0,
    NOT_AVAILABLE: 0,
    SERVICE_UNAVAILABLE: 0,
  };
  for (const row of allRows) {
    counts[row.effectiveStatus] += 1;
  }

  // Filter presentasi (read-only; tidak mengubah sumber)
  const filteredRows =
    statusFilters.length === 0
      ? allRows
      : allRows.filter(
          (row) =>
            row.effectiveStatus !== "SERVICE_UNAVAILABLE" &&
            statusFilters.includes(row.effectiveStatus)
        );

  // Validasi komparabilitas & sort netral deterministik
  const { sortedProviders, comparability } = sortAndAssessComparability(
    filteredRows,
    sort,
    ctx.now
  );

  // Cursor pagination stabil
  let startIndex = 0;
  if (cursor) {
    const parsedOffset = Number.parseInt(cursor, 10);
    if (!Number.isNaN(parsedOffset) && parsedOffset >= 0) {
      startIndex = parsedOffset;
    }
  }
  const pagedProviders = sortedProviders.slice(startIndex, startIndex + pageSize);
  const nextCursor =
    startIndex + pageSize < sortedProviders.length
      ? String(startIndex + pageSize)
      : null;

  return {
    schemaVersion,
    productContext: {
      productId: product.id,
      externalProductCode: product.externalProductCode,
      productName: product.productName,
      categoryCode: product.categoryCode,
      categoryLabel: CATEGORY_LABELS[product.categoryCode],
      investmentManagerName: product.investmentManager.displayName,
      catalogueStatus: product.catalogueStatus,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
      isDemo: ctx.dataMode === "DEMO",
    },
    providers: pagedProviders,
    unmappedProviders,
    counts,
    comparability,
    disclosures: COMPARISON_DISCLOSURES,
    methodologyPoints: COMPARISON_METHODOLOGY_POINTS,
    meta: {
      environment: ctx.environment,
      dataMode: ctx.dataMode,
      isDemo: ctx.dataMode === "DEMO",
      generatedAt: ctx.now.toISOString(),
      partialFailure: false,
      failedAperdIds: [],
      correlationId,
      nextCursor,
      totalBeforePagination: sortedProviders.length,
    },
  };
}

// ============================================================================
// 2. ListComparisonProviders (DT-28 §10.2)
// ============================================================================

export async function listComparisonProviders(
  rawProductId: string,
  rawQuery?: Record<string, unknown>,
  override?: ComparisonRuntimeOverride
): Promise<{
  productId: string;
  providers: ComparisonProviderSummaryItemDTO[];
  unmappedProviders: ComparisonUnmappedProviderDTO[];
  nextCursor: string | null;
}> {
  const idParsed = productIdParamSchema.safeParse(rawProductId);
  if (!idParsed.success) {
    throw new MultiAperdComparisonError("INVALID_PRODUCT_ID", "ID produk tidak valid.", 400);
  }
  const queryParsed = listComparisonProvidersQuerySchema.safeParse(rawQuery ?? {});
  if (!queryParsed.success) {
    throw new MultiAperdComparisonError("INVALID_QUERY", "Filter daftar APERD tidak valid.", 400);
  }

  const comparison = await getMultiAperdComparison(
    idParsed.data,
    {
      status: queryParsed.data.status.join(",") || undefined,
      sort: "APERD_NAME_ASC",
      cursor: queryParsed.data.cursor,
      pageSize: Math.min(queryParsed.data.pageSize, 20),
    },
    override
  );

  const providers: ComparisonProviderSummaryItemDTO[] = comparison.providers
    .filter(
      (p): p is ComparisonProviderRowDTO & {
        mappingId: string;
        effectiveStatus: AperdAvailabilityStatus;
        freshnessStatus: AperdFreshnessStatus;
      } =>
        p.mappingId !== null &&
        p.effectiveStatus !== "SERVICE_UNAVAILABLE" &&
        p.freshnessStatus !== "SERVICE_UNAVAILABLE"
    )
    .map((p) => ({
      aperdId: p.aperdId,
      displayName: p.displayName,
      shortName: p.shortName,
      partnerStatus: p.partnerStatus,
      mappingId: p.mappingId,
      effectiveStatus: p.effectiveStatus,
      statusLabel: p.statusLabel,
      termsVersionId: p.termsVersionId,
      hasPublishedTerms: p.termsVersionId !== null,
      freshnessStatus: p.freshnessStatus,
    }));

  return {
    productId: comparison.productContext.productId,
    providers,
    unmappedProviders: comparison.unmappedProviders,
    nextCursor: comparison.meta.nextCursor,
  };
}

// ============================================================================
// 3. GetComparableTerms (DT-28 §10.3)
// ============================================================================

export async function getComparableTerms(
  rawProductId: string,
  rawQuery: Record<string, unknown>,
  override?: ComparisonRuntimeOverride
): Promise<{
  productId: string;
  terms: ComparableTermRowDTO[];
}> {
  const idParsed = productIdParamSchema.safeParse(rawProductId);
  if (!idParsed.success) {
    throw new MultiAperdComparisonError("INVALID_PRODUCT_ID", "ID produk tidak valid.", 400);
  }
  const queryParsed = getComparableTermsQuerySchema.safeParse(rawQuery);
  if (!queryParsed.success) {
    throw new MultiAperdComparisonError(
      "INVALID_QUERY",
      queryParsed.error.issues[0]?.message ?? "Parameter terms tidak valid.",
      400
    );
  }

  const comparison = await getMultiAperdComparison(
    idParsed.data,
    { pageSize: 20, sort: "APERD_NAME_ASC" },
    override
  );

  const selected = comparison.providers.filter(
    (p) => p.mappingId && queryParsed.data.mappingIds.includes(p.mappingId)
  );

  const rows: ComparableTermRowDTO[] = [];
  for (const p of selected) {
    if (!p.mappingId) continue;

    for (const code of queryParsed.data.termCodes) {
      if (code === "MINIMUM_INITIAL") {
        const f = p.terms.minimumInitial;
        rows.push({
          mappingId: p.mappingId,
          aperdId: p.aperdId,
          aperdName: p.displayName,
          termCode: code,
          state: f.state,
          rawValue: f.amount,
          unit: f.currencyCode ? "CURRENCY" : null,
          currencyCode: f.currencyCode,
          basis: "Pembelian awal",
          validFrom: f.validFrom,
          validUntil: f.validUntil,
          sourceName: p.sourceMetadata.minimumPurchase.sourceName,
          dataAsOf: p.sourceMetadata.minimumPurchase.dataAsOf,
          isComparableWithGroup:
            comparison.comparability.minimumInitial.isComparable &&
            (f.state === "AVAILABLE_VALUE" || f.state === "EXPLICIT_ZERO"),
          reasonCodes: comparison.comparability.minimumInitial.reasonCodes,
        });
      } else if (code === "MINIMUM_SUBSEQUENT") {
        const f = p.terms.minimumSubsequent;
        rows.push({
          mappingId: p.mappingId,
          aperdId: p.aperdId,
          aperdName: p.displayName,
          termCode: code,
          state: f.state,
          rawValue: f.amount,
          unit: f.currencyCode ? "CURRENCY" : null,
          currencyCode: f.currencyCode,
          basis: "Pembelian berikutnya",
          validFrom: f.validFrom,
          validUntil: f.validUntil,
          sourceName: p.sourceMetadata.minimumPurchase.sourceName,
          dataAsOf: p.sourceMetadata.minimumPurchase.dataAsOf,
          isComparableWithGroup:
            comparison.comparability.minimumSubsequent.isComparable &&
            (f.state === "AVAILABLE_VALUE" || f.state === "EXPLICIT_ZERO"),
          reasonCodes: comparison.comparability.minimumSubsequent.reasonCodes,
        });
      } else if (code === "FEE_SUBSCRIPTION") {
        const f = p.terms.feeSubscription;
        rows.push({
          mappingId: p.mappingId,
          aperdId: p.aperdId,
          aperdName: p.displayName,
          termCode: code,
          state: f.state,
          rawValue: f.value,
          unit: f.unit,
          currencyCode: f.currencyCode,
          basis: f.basis,
          validFrom: f.validFrom,
          validUntil: f.validUntil,
          sourceName: p.sourceMetadata.fees.sourceName,
          dataAsOf: p.sourceMetadata.fees.dataAsOf,
          isComparableWithGroup:
            comparison.comparability.feeSubscription.isComparable &&
            (f.state === "AVAILABLE_VALUE" || f.state === "EXPLICIT_ZERO"),
          reasonCodes: comparison.comparability.feeSubscription.reasonCodes,
        });
      } else if (code === "FEE_REDEMPTION") {
        const f = p.terms.feeRedemption;
        rows.push({
          mappingId: p.mappingId,
          aperdId: p.aperdId,
          aperdName: p.displayName,
          termCode: code,
          state: f.state,
          rawValue: f.value,
          unit: f.unit,
          currencyCode: f.currencyCode,
          basis: f.basis,
          validFrom: f.validFrom,
          validUntil: f.validUntil,
          sourceName: p.sourceMetadata.fees.sourceName,
          dataAsOf: p.sourceMetadata.fees.dataAsOf,
          isComparableWithGroup: false,
          reasonCodes: ["GROUP_COMPARABILITY_NOT_ENABLED"],
        });
      }
    }
  }

  return {
    productId: comparison.productContext.productId,
    terms: rows,
  };
}

// ============================================================================
// 4. CheckAperdHandoffEligibility (DT-28 §10.4)
// Kontrak murni ke PB-29 — TIDAK pernah membuat referral code/link/consent.
// ============================================================================

export async function checkAperdHandoffEligibility(
  rawProductId: string,
  rawQuery: Record<string, unknown>,
  override?: ComparisonRuntimeOverride
): Promise<ComparisonHandoffEligibilityDTO> {
  const idParsed = productIdParamSchema.safeParse(rawProductId);
  if (!idParsed.success) {
    throw new MultiAperdComparisonError("INVALID_PRODUCT_ID", "ID produk tidak valid.", 400);
  }
  const queryParsed = checkHandoffEligibilityQuerySchema.safeParse(rawQuery);
  if (!queryParsed.success) {
    throw new MultiAperdComparisonError(
      "INVALID_QUERY",
      queryParsed.error.issues[0]?.message ?? "Parameter kelayakan handoff tidak valid.",
      400
    );
  }

  const ctx = getRuntimeContext(override);
  const { aperdId, mappingId, termsVersionId } = queryParsed.data;

  // Delegasi verifikasi kelayakan ke pemilik kebenaran (PB-27)
  const pb27Check = await getAvailabilityEligibilityForHandoff(
    idParsed.data,
    aperdId,
    ctx
  );

  // Cocokkan referensi mapping & termsVersion bila dikirim oleh UI
  const mapping = await prisma.productAperdAvailability.findFirst({
    where: {
      productId: idParsed.data,
      aperdId,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
      publicationStatus: "PUBLISHED",
    },
    select: {
      id: true,
      currentTermsVersionId: true,
    },
  });

  const reasonCodes = [...pb27Check.reasonCodes];
  let termsVersionMatched = true;
  if (mappingId && mapping && mapping.id !== mappingId) {
    reasonCodes.push("MAPPING_REF_MISMATCH");
    termsVersionMatched = false;
  }
  if (
    termsVersionId &&
    mapping &&
    mapping.currentTermsVersionId &&
    mapping.currentTermsVersionId !== termsVersionId
  ) {
    reasonCodes.push("TERMS_VERSION_STALE");
    termsVersionMatched = false;
  }

  const eligible = pb27Check.eligible && termsVersionMatched;

  return {
    productId: pb27Check.productId,
    aperdId: pb27Check.aperdId,
    aperdName: pb27Check.aperdName,
    mappingId: mapping?.id ?? null,
    termsVersionId: mapping?.currentTermsVersionId ?? null,
    eligible,
    effectiveStatus: pb27Check.effectiveStatus,
    freshnessStatus: pb27Check.freshnessStatus,
    partnerActive: pb27Check.partnerActive,
    productActive: pb27Check.productActive,
    complianceGatePassed: eligible,
    termsVersionMatched,
    verifiedAt: pb27Check.verifiedAt,
    validUntil: pb27Check.validUntil,
    reasonCodes,
    handoffNotice: eligible
      ? "Kelayakan terkonfirmasi. Persetujuan penerusan data dan tautan rujukan resmi diproses pada tahap perpindahan ke APERD berikutnya."
      : "APERD ini belum memenuhi syarat penerusan saat ini.",
  };
}
