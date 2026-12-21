import crypto from "crypto";
import type {
  CatalogueDataMode,
  CatalogueEnvironment,
  FfsEnvironment,
  ProductDetailSourceOwnerDomain,
  ProductDetailVerificationStatus,
  UserRole,
} from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { recordAuditLog } from "@/shared/lib/audit";
import { decimalToNumber } from "@/shared/lib/format";
import {
  CatalogueServiceError,
  getMutualFundProductReference,
  resolveCatalogueRuntimeContext,
} from "@/modules/mutual_fund_product_catalogue/lib/catalogue-engine";
import { isSafeAllowlistedSourceUrl } from "@/modules/ffs_explorer_interactive_breakdown/lib/explorer-engine";
import { ensureDemoFfsDataSeeded } from "@/modules/ffs_explorer_interactive_breakdown/lib/demo-ffs-bootstrap";
import { queryHistoricalNavSeries } from "@/modules/ffs_analysis_comparison_simulation_tools/lib/analysis-engine";
import { listProductAperdAvailability } from "@/modules/product_aperd_availability_mapping/lib/availability-engine";
import {
  ALLOWED_DETAIL_FIELD_CODES,
  PERFORMANCE_PERIOD_OPTIONS,
  PRODUCT_DETAIL_FRESHNESS_DAYS,
  PRODUCT_DETAIL_SCHEMA_VERSION,
  type DetailAssetAllocationDTO,
  type DetailAperdAvailabilityDTO,
  type DetailDisclosureDTO,
  type DetailDocumentItemDTO,
  type DetailDocumentsDTO,
  type DetailFfsMetricDTO,
  type DetailFfsSummaryDTO,
  type DetailFieldCode,
  type DetailMetadataDTO,
  type DetailPerformanceDTO,
  type DetailPerformancePeriodItemDTO,
  type DetailPerformancePeriodKey,
  type DetailTopHoldingDTO,
  type GroupFreshnessStatus,
  type ProductDetailResponseDTO,
  type ProductIdentityDTO,
  type ProvenanceRowDTO,
  type ResolvedDetailFieldDTO,
  type ResolvedProductDocumentDTO,
} from "../types/product-detail";
import {
  addDetailSourceRefSchema,
  archiveDetailVersionSchema,
  createDetailVersionDraftSchema,
  documentIdParamSchema,
  productIdParamSchema,
  publishDetailVersionSchema,
  revokeSourceRefSchema,
} from "../schemas/product-detail";

export class ProductDetailServiceError extends Error {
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
    this.name = "ProductDetailServiceError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export interface RuntimeContextOverride {
  environment: CatalogueEnvironment;
  dataMode: CatalogueDataMode;
  now?: Date;
}

const ALLOCATION_PALETTE = [
  "#0F172A",
  "#0D9488",
  "#80CBC4",
  "#475569",
  "#F59E0B",
  "#94A3B8",
];

const CATEGORY_SHORT_MAP: Record<string, string> = {
  RDPU: "RDPU",
  RDPT: "RDPT",
  RD_CAMPURAN: "RD Campuran",
  RD_SAHAM: "RD Saham",
};

const BANK_CUSTODIAN_METRIC_CODES = [
  "BANK_CUSTODIAN_NAME",
  "CUSTODIAN_BANK",
  "BANK_CUSTODIAN",
];

const PRODUCT_RISK_METRIC_CODES = [
  "PRODUCT_RISK_LABEL",
  "RISK_LABEL",
  "PRODUCT_RISK_CLASSIFICATION",
];

function toFfsEnv(env: CatalogueEnvironment): FfsEnvironment {
  if (env === "LIVE") return "LIVE";
  if (env === "SANDBOX") return "SANDBOX";
  return "DEMO";
}

function isFresh(asOf: Date | null | undefined, now: Date): GroupFreshnessStatus {
  if (!asOf) return "MISSING";
  const diffDays = (now.getTime() - asOf.getTime()) / 86_400_000;
  return diffDays > PRODUCT_DETAIL_FRESHNESS_DAYS ? "STALE" : "FRESH";
}

function formatIdNumber(val: number, maxFrac = 2): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: maxFrac,
    maximumFractionDigits: maxFrac,
  }).format(val);
}

function formatAumIdr(amount: number): string {
  if (amount >= 1_000_000_000_000) {
    return `Rp${formatIdNumber(amount / 1_000_000_000_000, 2)} triliun`;
  }
  if (amount >= 1_000_000_000) {
    return `Rp${formatIdNumber(amount / 1_000_000_000, 1)} miliar`;
  }
  if (amount >= 1_000_000) {
    return `Rp${formatIdNumber(amount / 1_000_000, 1)} juta`;
  }
  return `Rp${formatIdNumber(amount, 0)}`;
}

function formatMetricDisplay(
  metricCode: string,
  valueNumeric: number | null,
  valueText: string | null
): string | null {
  if (metricCode === "NAV_PER_UNIT" && valueNumeric !== null) {
    return `Rp${formatIdNumber(valueNumeric, 2)}`;
  }
  if (metricCode === "AUM" && valueNumeric !== null) {
    return formatAumIdr(valueNumeric);
  }
  if (metricCode === "EXPENSE_RATIO" && valueNumeric !== null) {
    return `${formatIdNumber(valueNumeric, 2)}%`;
  }
  if (valueText && valueText.trim()) return valueText.trim();
  if (valueNumeric !== null) return formatIdNumber(valueNumeric, 2);
  return null;
}

function normalizeCompare(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout memuat ${label} (${timeoutMs}ms)`));
    }, timeoutMs);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function buildDisclosures(dataMode: CatalogueDataMode): DetailDisclosureDTO[] {
  const disclosures: DetailDisclosureDTO[] = [
    {
      code: "HISTORICAL_RETURN",
      title: "Kinerja Historis",
      text: "Kinerja masa lalu tidak menjamin kinerja masa depan. Angka return disajikan sebagai informasi edukatif, bukan janji hasil.",
    },
    {
      code: "EDUCATIONAL_ONLY",
      title: "Bukan Nasihat Investasi",
      text: "OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana; tidak menghimpun dana masyarakat dan bukan penjual efek.",
    },
    {
      code: "RISK_LABEL_NOTICE",
      title: "Label Risiko Produk",
      text: "Label risiko produk berasal dari dokumen sumber, bukan penilaian profil risiko pribadi atau rekomendasi kesesuaian investasi.",
    },
  ];
  if (dataMode === "DEMO") {
    disclosures.push({
      code: "DEMO_SIMULATION",
      title: "Mode DEMO / Simulasi",
      text: "Data pada lingkungan DEMO ini bersifat simulasi/kurasi prototipe dan tidak boleh diperlakukan sebagai data transaksi aktual.",
    });
  }
  return disclosures;
}

/**
 * Validasi canonical product ID & status publikasi PB-24 (DT-25 §8.1–8.2).
 */
async function resolveCanonicalIdentity(
  rawProductId: string,
  ctx: { environment: CatalogueEnvironment; dataMode: CatalogueDataMode }
): Promise<{
  identity: ProductIdentityDTO;
  primarySource: {
    sourceName: string;
    dataAsOf: string | null;
    retrievedAt: string;
    verifiedAt: string | null;
  } | null;
}> {
  const parsedId = productIdParamSchema.safeParse(rawProductId);
  if (!parsedId.success) {
    throw new ProductDetailServiceError(
      "INVALID_PRODUCT_ID",
      "Format canonical product ID tidak valid.",
      400
    );
  }

  try {
    const ref = await getMutualFundProductReference(parsedId.data, ctx);
    if (ref.id !== parsedId.data) {
      throw new ProductDetailServiceError(
        "PRODUCT_ID_MISMATCH",
        "Identitas produk tidak cocok.",
        409
      );
    }
    const primary = ref.sources[0] ?? null;
    return {
      identity: {
        id: ref.id,
        externalProductCode: ref.externalProductCode,
        productName: ref.productName,
        categoryCode: ref.categoryCode,
        categoryLabel: ref.categoryLabel,
        categoryShortLabel:
          CATEGORY_SHORT_MAP[ref.categoryCode] ?? ref.categoryCode,
        investmentManager: {
          id: ref.investmentManager.id,
          displayName: ref.investmentManager.displayName,
          legalName: ref.investmentManager.legalName,
        },
        catalogueStatus: ref.catalogueStatus,
        dataMode: ref.dataMode,
        environment: ref.environment,
        publishedAt: ref.publishedAt,
        updatedAt: ref.updatedAt,
      },
      primarySource: primary
        ? {
            sourceName: primary.sourceName,
            dataAsOf: primary.dataAsOf,
            retrievedAt: primary.retrievedAt,
            verifiedAt: primary.verifiedAt,
          }
        : null,
    };
  } catch (err) {
    if (err instanceof ProductDetailServiceError) throw err;
    if (err instanceof CatalogueServiceError) {
      throw new ProductDetailServiceError(
        err.code,
        err.status === 404
          ? "Produk tidak ditemukan, belum dipublikasikan, atau sudah tidak ditampilkan."
          : err.message,
        err.status
      );
    }
    throw err;
  }
}

/**
 * DT-25 §9.2: GetProductDetailMetadataVersion
 * Mengambil versi metadata tambahan PB-25 yang PUBLISHED & berlaku pada server time.
 */
export async function getProductDetailMetadataVersion(params: {
  productId: string;
  dataMode: CatalogueDataMode;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const versions = await prisma.productDetailVersion.findMany({
    where: {
      productId: params.productId,
      dataMode: params.dataMode,
      publicationStatus: "PUBLISHED",
      AND: [
        { OR: [{ validFrom: null }, { validFrom: { lte: now } }] },
        { OR: [{ validUntil: null }, { validUntil: { gt: now } }] },
      ],
    },
    include: {
      sourceRefs: {
        orderBy: [{ isPrimary: "desc" }, { verifiedAt: "desc" }],
      },
    },
    orderBy: [{ publishedAt: "desc" }, { versionNumber: "desc" }],
  });

  if (versions.length === 0) return null;

  // Pastikan dataMode selalu cocok (DT-25 §8.12)
  const active = versions[0];
  if (active.dataMode !== params.dataMode || active.productId !== params.productId) {
    return null;
  }

  return {
    version: active,
    hasMultipleActiveVersions: versions.length > 1,
  };
}

function pickVerifiedFieldSource(
  sourceRefs: Array<{
    fieldCode: string;
    sourceOwnerDomain: ProductDetailSourceOwnerDomain;
    sourceRecordType: string;
    sourceLabel: string;
    sourceDocumentPage: string | null;
    sourceUrlSnapshot: string | null;
    dataAsOf: Date | null;
    retrievedAt: Date;
    verifiedAt: Date | null;
    verificationStatus: ProductDetailVerificationStatus;
    isPrimary: boolean;
  }>,
  fieldCode: DetailFieldCode
) {
  const matching = sourceRefs.filter((s) => s.fieldCode === fieldCode);
  const verifiedPrimary = matching.find(
    (s) => s.verificationStatus === "VERIFIED" && s.isPrimary
  );
  const verifiedAny =
    verifiedPrimary ??
    matching.find((s) => s.verificationStatus === "VERIFIED");

  if (verifiedAny) {
    return { status: "VERIFIED" as const, ref: verifiedAny };
  }

  const revokedOrExpired = matching.find(
    (s) =>
      s.verificationStatus === "REVOKED" ||
      s.verificationStatus === "EXPIRED"
  );
  if (revokedOrExpired) {
    return { status: "REVOKED" as const, ref: revokedOrExpired };
  }

  return { status: "NONE" as const, ref: null };
}

function resolveOverlappingField(params: {
  fieldCode: DetailFieldCode;
  pb22Value: string | null;
  pb22Meta: {
    sourceName: string;
    dataAsOf: Date;
    retrievedAt: Date;
    verifiedAt: Date | null;
    pageNumber: number | null;
  } | null;
  pb25Value: string | null;
  pb25Scheme?: string | null;
  pb25SourcePick: ReturnType<typeof pickVerifiedFieldSource>;
}): ResolvedDetailFieldDTO {
  const pb22Clean = params.pb22Value?.trim() || null;
  const pb25Clean = params.pb25Value?.trim() || null;

  const pb25Valid =
    pb25Clean !== null && params.pb25SourcePick.status === "VERIFIED";

  // Konflik: keduanya ada tetapi berbeda -> suppress nilai sampai review (DT-25 §7.2 #3 & DB25-11)
  if (
    pb22Clean !== null &&
    pb25Valid &&
    normalizeCompare(pb22Clean) !== normalizeCompare(pb25Clean)
  ) {
    return {
      value: null,
      status: "CONFLICT",
      scheme: null,
      sourceOwner: null,
      conflictMessage:
        "Terdapat perbedaan nilai antara snapshot Fund Fact Sheet dan metadata detail produk. Field ditahan sementara hingga peninjauan selesai.",
      provenance: null,
    };
  }

  // Precedence #1: PB-22 jika tersedia (DT-25 §7.2 #1 & DB25-10)
  if (pb22Clean !== null && params.pb22Meta) {
    return {
      value: pb22Clean,
      status: "AVAILABLE",
      scheme:
        params.fieldCode === "PRODUCT_RISK_LABEL"
          ? "Dokumen FFS sumber"
          : null,
      sourceOwner: "PB22",
      provenance: {
        fieldCode: params.fieldCode,
        sourceOwnerDomain: "PB22_METRIC",
        sourceRecordType: "FFS_METRIC_VALUE",
        sourceLabel: params.pb22Meta.sourceName,
        sourceDocumentPage: params.pb22Meta.pageNumber
          ? String(params.pb22Meta.pageNumber)
          : null,
        sourceUrl: null,
        dataAsOf: params.pb22Meta.dataAsOf.toISOString(),
        retrievedAt: params.pb22Meta.retrievedAt.toISOString(),
        verifiedAt: params.pb22Meta.verifiedAt
          ? params.pb22Meta.verifiedAt.toISOString()
          : null,
        verificationStatus: "VERIFIED",
      },
    };
  }

  // Precedence #2: PB-25 fallback bila memiliki source ref VERIFIED (DT-25 §7.2 #2)
  if (pb25Clean !== null && params.pb25SourcePick.status === "VERIFIED" && params.pb25SourcePick.ref) {
    const r = params.pb25SourcePick.ref;
    return {
      value: pb25Clean,
      status: "AVAILABLE",
      scheme:
        params.fieldCode === "PRODUCT_RISK_LABEL"
          ? params.pb25Scheme ?? null
          : null,
      sourceOwner: "PB25",
      provenance: {
        fieldCode: params.fieldCode,
        sourceOwnerDomain: r.sourceOwnerDomain,
        sourceRecordType: r.sourceRecordType,
        sourceLabel: r.sourceLabel,
        sourceDocumentPage: r.sourceDocumentPage,
        sourceUrl: r.sourceUrlSnapshot,
        dataAsOf: r.dataAsOf ? r.dataAsOf.toISOString() : null,
        retrievedAt: r.retrievedAt.toISOString(),
        verifiedAt: r.verifiedAt ? r.verifiedAt.toISOString() : null,
        verificationStatus: r.verificationStatus,
      },
    };
  }

  // Jika bukti PB-25 revoked / expired -> field tidak lagi eligible (DB25-08)
  if (pb25Clean !== null && params.pb25SourcePick.status === "REVOKED") {
    return {
      value: null,
      status: "REVOKED",
      scheme: null,
      sourceOwner: null,
      conflictMessage:
        "Bukti sumber untuk field ini telah kedaluwarsa atau dicabut dan memerlukan peninjauan ulang.",
      provenance: null,
    };
  }

  return {
    value: null,
    status: "MISSING",
    scheme: null,
    sourceOwner: null,
    provenance: null,
  };
}

/**
 * Ambil snapshot PUBLISHED terbaru dari PB-22 untuk canonical product ID.
 * Semua metrik, alokasi, dan top holdings berasal dari 1 snapshot_id yang sama (DT-25 §8.4).
 */
async function fetchFfsGroupForProduct(params: {
  productId: string;
  environment: FfsEnvironment;
  now: Date;
}): Promise<{
  summary: DetailFfsSummaryDTO;
  bankCustodianMetric: { value: string; pageNumber: number | null } | null;
  riskLabelMetric: { value: string; pageNumber: number | null } | null;
  pb22Meta: {
    sourceName: string;
    dataAsOf: Date;
    retrievedAt: Date;
    verifiedAt: Date | null;
  } | null;
}> {
  const snapshot = await prisma.ffsSnapshot.findFirst({
    where: {
      productId: params.productId,
      environment: params.environment,
      snapshotStatus: "PUBLISHED",
    },
    include: {
      sourceDocument: true,
      metricValues: { orderBy: { displayOrder: "asc" } },
      assetAllocations: { orderBy: { displayOrder: "asc" } },
      topHoldings: { orderBy: { rankPosition: "asc" } },
    },
    orderBy: [{ dataAsOf: "desc" }, { publishedAt: "desc" }],
  });

  if (!snapshot) {
    return {
      summary: {
        sectionStatus: "MISSING",
        snapshotId: null,
        snapshotCode: null,
        reportingPeriodLabel: null,
        dataAsOf: null,
        publishedAt: null,
        ingestedAt: null,
        verifiedAt: null,
        qualityStatus: null,
        freshnessStatus: "MISSING",
        sourceName: null,
        metrics: {
          navPerUnit: null,
          aum: null,
          expenseRatio: null,
          benchmark: null,
        },
        allocations: [],
        allocationWeightSum: null,
        allocationWarning: null,
        topHoldings: [],
        errorMessage: null,
      },
      bankCustodianMetric: null,
      riskLabelMetric: null,
      pb22Meta: null,
    };
  }

  // Guard product & environment match (DT-25 §8.1 & §8.3)
  if (
    snapshot.productId !== params.productId ||
    snapshot.environment !== params.environment
  ) {
    throw new Error("SNAPSHOT_CONTEXT_MISMATCH");
  }

  const pickMetric = (code: string, label: string): DetailFfsMetricDTO | null => {
    const m = snapshot.metricValues.find((x) => x.metricCode === code);
    if (!m || m.componentStatus === "MISSING") return null;
    const num = decimalToNumber(m.valueNumeric);
    const displayValue = formatMetricDisplay(code, num, m.valueText);
    if (!displayValue) return null;
    return {
      metricCode: m.metricCode,
      label,
      valueNumeric: num,
      valueText: m.valueText,
      displayValue,
      unitCode: m.unitCode,
      currencyCode: m.currencyCode,
      periodLabel: m.periodLabel,
      componentStatus: m.componentStatus,
      dataAsOf: snapshot.dataAsOf.toISOString(),
    };
  };

  const custodianRow = snapshot.metricValues.find(
    (m) =>
      BANK_CUSTODIAN_METRIC_CODES.includes(m.metricCode) &&
      m.componentStatus !== "MISSING" &&
      Boolean(m.valueText?.trim())
  );
  const riskRow = snapshot.metricValues.find(
    (m) =>
      PRODUCT_RISK_METRIC_CODES.includes(m.metricCode) &&
      m.componentStatus !== "MISSING" &&
      Boolean(m.valueText?.trim())
  );

  const allocations: DetailAssetAllocationDTO[] = snapshot.assetAllocations.map(
    (a, idx) => {
      const w = decimalToNumber(a.weightPercentage);
      return {
        categoryCode: a.categoryCode,
        label: a.categoryLabelSource,
        weightPercentage: w,
        displayWeight: w !== null ? `${formatIdNumber(w, w % 1 === 0 ? 0 : 1)}%` : null,
        color: ALLOCATION_PALETTE[idx % ALLOCATION_PALETTE.length],
      };
    }
  );

  const numericWeights = allocations
    .map((a) => a.weightPercentage)
    .filter((w): w is number => w !== null);
  const allocationWeightSum =
    numericWeights.length > 0
      ? Math.round(numericWeights.reduce((acc, v) => acc + v, 0) * 100) / 100
      : null;
  const allocationWarning =
    allocationWeightSum !== null && Math.abs(allocationWeightSum - 100) > 0.05
      ? `Total bobot alokasi pada dokumen sumber adalah ${formatIdNumber(allocationWeightSum, 1)}% (tidak dinormalisasi otomatis).`
      : null;

  const topHoldings: DetailTopHoldingDTO[] = snapshot.topHoldings.map((h) => {
    const w = decimalToNumber(h.portfolioWeightPercentage);
    return {
      rankPosition: h.rankPosition,
      holdingName: h.holdingName,
      holdingType: h.holdingType,
      weightPercentage: w,
      displayWeight: w !== null ? `${formatIdNumber(w, 1)}%` : null,
    };
  });

  const baseFreshness = isFresh(snapshot.dataAsOf, params.now);
  const freshnessStatus: GroupFreshnessStatus =
    baseFreshness === "STALE"
      ? "STALE"
      : snapshot.qualityStatus === "PARTIAL"
        ? "PARTIAL"
        : "FRESH";

  return {
    summary: {
      sectionStatus: "OK",
      snapshotId: snapshot.id,
      snapshotCode: snapshot.snapshotCode,
      reportingPeriodLabel: snapshot.reportingPeriodLabel,
      dataAsOf: snapshot.dataAsOf.toISOString(),
      publishedAt: snapshot.publishedAt
        ? snapshot.publishedAt.toISOString()
        : null,
      ingestedAt: snapshot.ingestedAt.toISOString(),
      verifiedAt: snapshot.approvedAt
        ? snapshot.approvedAt.toISOString()
        : null,
      qualityStatus: snapshot.qualityStatus,
      freshnessStatus,
      sourceName: snapshot.sourceDocument.sourceName,
      metrics: {
        navPerUnit: pickMetric("NAV_PER_UNIT", "NAB / unit"),
        aum: pickMetric("AUM", "AUM"),
        expenseRatio: pickMetric("EXPENSE_RATIO", "Expense Ratio"),
        benchmark: pickMetric("BENCHMARK_NAME", "Benchmark"),
      },
      allocations,
      allocationWeightSum,
      allocationWarning,
      topHoldings,
      errorMessage: null,
    },
    bankCustodianMetric: custodianRow?.valueText
      ? {
          value: custodianRow.valueText.trim(),
          pageNumber: custodianRow.sourcePageNumber,
        }
      : null,
    riskLabelMetric: riskRow?.valueText
      ? {
          value: riskRow.valueText.trim(),
          pageNumber: riskRow.sourcePageNumber,
        }
      : null,
    pb22Meta: {
      sourceName: snapshot.sourceDocument.sourceName,
      dataAsOf: snapshot.dataAsOf,
      retrievedAt: snapshot.ingestedAt,
      verifiedAt: snapshot.approvedAt,
    },
  };
}

/**
 * DT-25 §9.3: ListProductDetailDocuments (proxy read-only ke PB-22 tanpa bocorkan storageObjectKey).
 */
export async function listProductDetailDocuments(
  rawProductId: string,
  overrideContext?: RuntimeContextOverride
): Promise<DetailDocumentsDTO> {
  const ctx = overrideContext ?? resolveCatalogueRuntimeContext();
  const { identity } = await resolveCanonicalIdentity(rawProductId, ctx);
  const ffsEnv = toFfsEnv(ctx.environment);

  const docs = await prisma.ffsSourceDocument.findMany({
    where: {
      productId: identity.id,
      environment: ffsEnv,
      documentStatus: "ACCEPTED",
      snapshots: {
        some: {
          snapshotStatus: "PUBLISHED",
          environment: ffsEnv,
        },
      },
    },
    include: {
      snapshots: {
        where: { snapshotStatus: "PUBLISHED", environment: ffsEnv },
        orderBy: { dataAsOf: "desc" },
        take: 1,
        select: { reportingPeriodLabel: true, dataAsOf: true },
      },
    },
    orderBy: [{ documentPublishedAt: "desc" }, { collectedAt: "desc" }],
  });

  if (docs.length === 0) {
    return {
      sectionStatus: "MISSING",
      items: [],
      errorMessage: null,
    };
  }

  const items: DetailDocumentItemDTO[] = docs.map((d) => {
    const safeUrl = d.sourceUrl ? isSafeAllowlistedSourceUrl(d.sourceUrl) : false;
    return {
      id: d.id,
      title: d.documentTitle,
      documentTypeLabel:
        d.sourceType === "DEMO" ? "FFS bulanan (simulasi)" : "FFS bulanan",
      periodLabel: d.snapshots[0]?.reportingPeriodLabel ?? null,
      sourceName: d.sourceName,
      documentPublishedAt: d.documentPublishedAt
        ? d.documentPublishedAt.toISOString()
        : null,
      collectedAt: d.collectedAt.toISOString(),
      resolverAvailable: safeUrl,
      unavailableReason: safeUrl
        ? null
        : "Dokumen belum dapat dibuka melalui resolver aman.",
    };
  });

  return {
    sectionStatus: "OK",
    items,
    errorMessage: null,
  };
}

/**
 * DT-25 §9.4: ResolveProductDocument (publik read-only untuk dokumen yang ACCEPTED & PUBLISHED).
 * Tidak pernah mengembalikan storageObjectKey, raw credentials, atau internal review notes.
 */
export async function resolveProductDocument(
  rawProductId: string,
  rawDocumentId: string,
  overrideContext?: RuntimeContextOverride
): Promise<ResolvedProductDocumentDTO> {
  const parsedDocId = documentIdParamSchema.safeParse(rawDocumentId);
  if (!parsedDocId.success) {
    throw new ProductDetailServiceError(
      "INVALID_DOCUMENT_ID",
      "Format document ID tidak valid.",
      400
    );
  }

  const ctx = overrideContext ?? resolveCatalogueRuntimeContext();
  const { identity } = await resolveCanonicalIdentity(rawProductId, ctx);
  const ffsEnv = toFfsEnv(ctx.environment);

  const doc = await prisma.ffsSourceDocument.findUnique({
    where: { id: parsedDocId.data },
    include: {
      snapshots: {
        where: { snapshotStatus: "PUBLISHED", environment: ffsEnv },
        take: 1,
        select: { id: true },
      },
    },
  });

  if (
    !doc ||
    doc.productId !== identity.id ||
    doc.environment !== ffsEnv
  ) {
    throw new ProductDetailServiceError(
      "DOCUMENT_NOT_FOUND",
      "Dokumen FFS tidak ditemukan untuk produk ini.",
      404
    );
  }

  if (doc.documentStatus !== "ACCEPTED" || doc.snapshots.length === 0) {
    throw new ProductDetailServiceError(
      "DOCUMENT_NOT_PUBLISHED",
      "Dokumen sumber belum disetujui untuk ditampilkan.",
      403
    );
  }

  if (!doc.sourceUrl || !isSafeAllowlistedSourceUrl(doc.sourceUrl)) {
    throw new ProductDetailServiceError(
      "DOCUMENT_URL_BLOCKED",
      "Dokumen ini sementara tidak dapat dibuka karena URL sumber tidak lolos validasi keamanan.",
      422
    );
  }

  const ttlSeconds = 300;
  const nowRef = overrideContext?.now ?? new Date();
  const expiresAt = new Date(nowRef.getTime() + ttlSeconds * 1000);

  return {
    documentId: doc.id,
    productId: identity.id,
    title: doc.documentTitle,
    sourceName: doc.sourceName,
    resolvedUrl: doc.sourceUrl,
    mimeType: doc.mimeType ?? "application/pdf",
    expiresAt: expiresAt.toISOString(),
    ttlSeconds,
    notice:
      "Tautan dokumen bersifat sementara dan hanya mengarah ke sumber yang lolos daftar izin resmi.",
  };
}

/**
 * DT-25 §9.5: GetProductPerformance (memanggil seri NAV PB-23, tanpa angka karangan).
 */
async function computePerformanceFromPb23(params: {
  productId: string;
  environment: FfsEnvironment;
  now: Date;
  filterPeriod?: DetailPerformancePeriodKey;
}): Promise<DetailPerformanceDTO> {
  const navResult = await queryHistoricalNavSeries({
    productId: params.productId,
    environment: params.environment,
  });

  if (navResult.points.length < 2) {
    return {
      sectionStatus: "MISSING",
      methodologyCode: "SIMPLE_NAV_RETURN",
      formulaVersion: "v1.0",
      sourceId: null,
      datasetVersion: null,
      earliestAvailableDate: navResult.earliestAvailableDate,
      latestAvailableDate: navResult.latestAvailableDate,
      dataAsOf: null,
      retrievedAt: null,
      verifiedAt: null,
      freshnessStatus: "MISSING",
      hasPartialGap: false,
      periods: PERFORMANCE_PERIOD_OPTIONS.filter(
        (p) => !params.filterPeriod || p.key === params.filterPeriod
      ).map((opt) => ({
        periodKey: opt.key,
        label: opt.label,
        returnType: "RETURN_NAB",
        valuePercent: null,
        displayValue: null,
        periodStart: null,
        periodEnd: null,
        observationCount: navResult.points.length,
        calculationStatus: "NOT_CALCULABLE",
        unavailableReason: "Data historis belum cukup untuk periode ini.",
      })),
      errorMessage: null,
    };
  }

  const endPoint = navResult.points[navResult.points.length - 1];
  const endDateMs = Date.parse(`${endPoint.date}T00:00:00.000Z`);
  const endYear = new Date(endDateMs).getUTCFullYear();

  const periods: DetailPerformancePeriodItemDTO[] =
    PERFORMANCE_PERIOD_OPTIONS.filter(
      (p) => !params.filterPeriod || p.key === params.filterPeriod
    ).map((opt) => {
      const targetStartMs =
        opt.targetCalendarDays !== null
          ? endDateMs - opt.targetCalendarDays * 86_400_000
          : Date.UTC(endYear - 1, 11, 31);

      // Cari observasi terakhir <= targetStartMs, atau observasi pertama >= targetStartMs jika dekat
      let startPoint = null as (typeof navResult.points)[number] | null;
      for (const pt of navResult.points) {
        const ptMs = Date.parse(`${pt.date}T00:00:00.000Z`);
        if (ptMs <= targetStartMs) {
          startPoint = pt;
        } else if (!startPoint) {
          const diffDays = (ptMs - targetStartMs) / 86_400_000;
          if (diffDays <= 10) startPoint = pt;
          break;
        } else {
          break;
        }
      }

      if (!startPoint || startPoint.date === endPoint.date) {
        return {
          periodKey: opt.key,
          label: opt.label,
          returnType: "RETURN_NAB",
          valuePercent: null,
          displayValue: null,
          periodStart: null,
          periodEnd: endPoint.date,
          observationCount: navResult.points.length,
          calculationStatus: "NOT_CALCULABLE",
          unavailableReason: "Data historis belum cukup untuk periode ini.",
        };
      }

      const startMs = Date.parse(`${startPoint.date}T00:00:00.000Z`);
      const spanDays = (endDateMs - startMs) / 86_400_000;
      if (spanDays < opt.minCalendarDays || startPoint.navPerUnit <= 0) {
        return {
          periodKey: opt.key,
          label: opt.label,
          returnType: "RETURN_NAB",
          valuePercent: null,
          displayValue: null,
          periodStart: null,
          periodEnd: endPoint.date,
          observationCount: navResult.points.length,
          calculationStatus: "NOT_CALCULABLE",
          unavailableReason: "Data historis belum cukup untuk periode ini.",
        };
      }

      const retPct =
        ((endPoint.navPerUnit - startPoint.navPerUnit) / startPoint.navPerUnit) *
        100;
      const rounded = Math.round(retPct * 100) / 100;
      const periodObsCount = navResult.points.filter(
        (pt) => pt.date >= startPoint!.date && pt.date <= endPoint.date
      ).length;

      return {
        periodKey: opt.key,
        label: opt.label,
        returnType: "RETURN_NAB",
        valuePercent: rounded,
        displayValue: `${formatIdNumber(rounded, 2)}%`,
        periodStart: startPoint.date,
        periodEnd: endPoint.date,
        observationCount: periodObsCount,
        calculationStatus: "CALCULATED",
        unavailableReason: null,
      };
    });

  const latestNavRow = await prisma.fundNavObservation.findFirst({
    where: {
      productId: params.productId,
      environment: params.environment,
      verificationStatus: "VERIFIED",
    },
    orderBy: { navDate: "desc" },
    select: {
      sourceDataAsOf: true,
      collectedAt: true,
      verifiedAt: true,
    },
  });

  const asOfDate = latestNavRow?.sourceDataAsOf ?? new Date(`${endPoint.date}T00:00:00.000Z`);
  const baseFresh = isFresh(asOfDate, params.now);

  return {
    sectionStatus: "OK",
    methodologyCode: "SIMPLE_NAV_RETURN",
    formulaVersion: "v1.0",
    sourceId: navResult.sourceId,
    datasetVersion: navResult.datasetVersion,
    earliestAvailableDate: navResult.earliestAvailableDate,
    latestAvailableDate: navResult.latestAvailableDate,
    dataAsOf: asOfDate.toISOString(),
    retrievedAt: latestNavRow?.collectedAt
      ? latestNavRow.collectedAt.toISOString()
      : null,
    verifiedAt: latestNavRow?.verifiedAt
      ? latestNavRow.verifiedAt.toISOString()
      : null,
    freshnessStatus:
      baseFresh === "STALE"
        ? "STALE"
        : navResult.hasPartialGap
          ? "PARTIAL"
          : "FRESH",
    hasPartialGap: navResult.hasPartialGap,
    periods,
    errorMessage: null,
  };
}

export async function getProductPerformance(
  rawProductId: string,
  period?: DetailPerformancePeriodKey,
  overrideContext?: RuntimeContextOverride
): Promise<DetailPerformanceDTO> {
  const ctx = overrideContext ?? resolveCatalogueRuntimeContext();
  const { identity } = await resolveCanonicalIdentity(rawProductId, ctx);
  return computePerformanceFromPb23({
    productId: identity.id,
    environment: toFfsEnv(ctx.environment),
    now: overrideContext?.now ?? new Date(),
    filterPeriod: period,
  });
}

/**
 * DT-25 §9.6: GetProductAvailabilitySummary — membaca langsung dari PB-27.
 */
export async function getProductAvailabilitySummary(
  rawProductId: string,
  overrideContext?: RuntimeContextOverride
): Promise<DetailAperdAvailabilityDTO> {
  const ctx = overrideContext ?? resolveCatalogueRuntimeContext();
  await resolveCanonicalIdentity(rawProductId, ctx);

  try {
    const res = await listProductAperdAvailability(
      rawProductId,
      { sort: "az" },
      {
        environment: ctx.environment,
        dataMode: ctx.dataMode,
        now: overrideContext?.now,
      }
    );

    if (res.items.length === 0) {
      return {
        sectionStatus: "UNCONFIRMED",
        sourceLabel: "Pemetaan APERD",
        retrievedAt: null,
        verifiedAt: null,
        items: [],
        emptyMessage:
          "Ketersediaan belum terkonfirmasi. Kami belum memiliki APERD terverifikasi untuk produk ini, sehingga tombol lanjut tidak ditampilkan.",
        errorMessage: null,
      };
    }

    const latestRetrieved = res.items
      .map((i) => i.retrievedAt)
      .filter((v): v is string => Boolean(v))
      .sort()
      .at(-1) ?? null;
    const latestVerified = res.items
      .map((i) => i.lastVerifiedAt)
      .filter((v): v is string => Boolean(v))
      .sort()
      .at(-1) ?? null;

    return {
      sectionStatus: "OK",
      sourceLabel: res.isDemo
        ? "Pemetaan APERD (Simulasi)"
        : "Pemetaan APERD",
      retrievedAt: latestRetrieved,
      verifiedAt: latestVerified,
      items: res.items.map((item) => {
        const minAmount =
          item.terms?.minimumTermsStatus === "PROVIDED"
            ? item.terms.initialMinimumAmount
            : null;
        const minLabel =
          item.terms?.minimumTermsStatus === "PROVIDED" && minAmount !== null
            ? `Rp${minAmount.toLocaleString("id-ID", { maximumFractionDigits: 0 })}`
            : item.terms?.minimumTermsStatus === "NOT_APPLICABLE"
              ? "Tidak berlaku"
              : "Tidak disediakan sumber";
        const feeSummary =
          item.terms?.feeTermsStatus === "PROVIDED" &&
          item.terms.feeComponents &&
          item.terms.feeComponents.length > 0
            ? (() => {
                const f =
                  item.terms.feeComponents.find((c) => c.feeType === "SUBSCRIPTION") ??
                  item.terms.feeComponents[0];
                return f.unit === "PERCENT"
                  ? `Biaya beli: ${f.value}%`
                  : `Biaya beli: Rp${f.value.toLocaleString("id-ID", { maximumFractionDigits: 0 })}`;
              })()
            : item.terms?.feeTermsStatus === "NOT_APPLICABLE"
              ? "Biaya beli: Tidak berlaku"
              : null;

        return {
          aperdId: item.aperd.id,
          aperdName: item.aperd.displayName,
          status: item.effectiveStatus,
          verifiedAt: item.lastVerifiedAt,
          minimumPurchaseAmount: minAmount,
          minimumPurchaseLabel: minLabel,
          feeSummary,
          termsNote: item.terms?.termsNotes ?? null,
          handoffEligible: item.eligibility.eligibleForHandoffCheck,
        };
      }),
      emptyMessage: null,
      errorMessage: null,
    };
  } catch {
    return {
      sectionStatus: "ERROR",
      sourceLabel: "Pemetaan APERD",
      retrievedAt: null,
      verifiedAt: null,
      items: [],
      emptyMessage: null,
      errorMessage:
        "Ketersediaan APERD belum dapat dimuat saat ini. Coba lagi sebentar.",
    };
  }
}

/**
 * DT-25 §9.1: GetProductDetail — Orchestrator detail produk lintas bounded context.
 */
export async function getProductDetail(
  rawProductId: string,
  overrideContext?: RuntimeContextOverride
): Promise<ProductDetailResponseDTO> {
  const now = overrideContext?.now ?? new Date();
  const ctx = overrideContext ?? resolveCatalogueRuntimeContext();
  const correlationId = crypto.randomUUID();
  const ffsEnv = toFfsEnv(ctx.environment);

  if (ffsEnv === "DEMO") {
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });
  }

  // 1. Wajib validasi PB-24 terlebih dahulu (DT-25 §8.2)
  const { identity, primarySource } = await resolveCanonicalIdentity(
    rawProductId,
    ctx
  );

  // 2. Gather domain groups secara paralel dengan bounded timeout (DT-25 §9.1 & §10.7)
  const [metaSettled, ffsSettled, docsSettled, perfSettled, aperdSettled] =
    await Promise.allSettled([
      withTimeout(
        getProductDetailMetadataVersion({
          productId: identity.id,
          dataMode: ctx.dataMode,
          now,
        }),
        4000,
        "metadata detail produk"
      ),
      withTimeout(
        fetchFfsGroupForProduct({
          productId: identity.id,
          environment: ffsEnv,
          now,
        }),
        4000,
        "snapshot FFS"
      ),
      withTimeout(
        listProductDetailDocuments(identity.id, { ...ctx, now }),
        4000,
        "dokumen FFS"
      ),
      withTimeout(
        computePerformanceFromPb23({
          productId: identity.id,
          environment: ffsEnv,
          now,
        }),
        4000,
        "kinerja historis"
      ),
      withTimeout(
        getProductAvailabilitySummary(identity.id, { ...ctx, now }),
        4000,
        "ketersediaan APERD"
      ),
    ]);

  let partial = false;

  const metaResult =
    metaSettled.status === "fulfilled" ? metaSettled.value : null;
  if (metaSettled.status === "rejected") partial = true;

  const ffsResult =
    ffsSettled.status === "fulfilled"
      ? ffsSettled.value
      : {
          summary: {
            sectionStatus: "ERROR" as const,
            snapshotId: null,
            snapshotCode: null,
            reportingPeriodLabel: null,
            dataAsOf: null,
            publishedAt: null,
            ingestedAt: null,
            verifiedAt: null,
            qualityStatus: null,
            freshnessStatus: "ERROR" as const,
            sourceName: null,
            metrics: {
              navPerUnit: null,
              aum: null,
              expenseRatio: null,
              benchmark: null,
            },
            allocations: [],
            allocationWeightSum: null,
            allocationWarning: null,
            topHoldings: [],
            errorMessage: "Ringkasan FFS belum dapat dimuat.",
          },
          bankCustodianMetric: null,
          riskLabelMetric: null,
          pb22Meta: null,
        };
  if (ffsSettled.status === "rejected") partial = true;

  const docsSummary: DetailDocumentsDTO =
    docsSettled.status === "fulfilled"
      ? docsSettled.value
      : {
          sectionStatus: "ERROR",
          items: [],
          errorMessage: "Daftar dokumen FFS belum dapat dimuat.",
        };
  if (docsSettled.status === "rejected") partial = true;

  const performanceSummary: DetailPerformanceDTO =
    perfSettled.status === "fulfilled"
      ? perfSettled.value
      : {
          sectionStatus: "ERROR",
          methodologyCode: "SIMPLE_NAV_RETURN",
          formulaVersion: "v1.0",
          sourceId: null,
          datasetVersion: null,
          earliestAvailableDate: null,
          latestAvailableDate: null,
          dataAsOf: null,
          retrievedAt: null,
          verifiedAt: null,
          freshnessStatus: "ERROR",
          hasPartialGap: false,
          periods: [],
          errorMessage: "Kinerja historis belum dapat dimuat.",
        };
  if (perfSettled.status === "rejected") partial = true;

  const aperdSummary: DetailAperdAvailabilityDTO =
    aperdSettled.status === "fulfilled"
      ? aperdSettled.value
      : {
          sectionStatus: "ERROR",
          sourceLabel: "Pemetaan APERD (PB-27)",
          retrievedAt: null,
          verifiedAt: null,
          items: [],
          emptyMessage: null,
          errorMessage: "Ketersediaan APERD belum dapat dimuat.",
        };
  if (aperdSettled.status === "rejected") partial = true;

  // 3. Precedence & Conflict check untuk Bank Kustodian dan Label Risiko Produk (DT-25 §7.2)
  const metaVersion = metaResult?.version ?? null;
  const metaSourceRefs = metaVersion?.sourceRefs ?? [];

  const bankCustodian = resolveOverlappingField({
    fieldCode: "BANK_CUSTODIAN_NAME",
    pb22Value: ffsResult.bankCustodianMetric?.value ?? null,
    pb22Meta: ffsResult.pb22Meta
      ? {
          ...ffsResult.pb22Meta,
          pageNumber: ffsResult.bankCustodianMetric?.pageNumber ?? null,
        }
      : null,
    pb25Value: metaVersion?.bankCustodianName ?? null,
    pb25SourcePick: pickVerifiedFieldSource(
      metaSourceRefs,
      "BANK_CUSTODIAN_NAME"
    ),
  });

  const productRiskLabel = resolveOverlappingField({
    fieldCode: "PRODUCT_RISK_LABEL",
    pb22Value: ffsResult.riskLabelMetric?.value ?? null,
    pb22Meta: ffsResult.pb22Meta
      ? {
          ...ffsResult.pb22Meta,
          pageNumber: ffsResult.riskLabelMetric?.pageNumber ?? null,
        }
      : null,
    pb25Value: metaVersion?.productRiskLabel ?? null,
    pb25Scheme: metaVersion?.riskLabelScheme ?? null,
    pb25SourcePick: pickVerifiedFieldSource(
      metaSourceRefs,
      "PRODUCT_RISK_LABEL"
    ),
  });

  const detailMetadata: DetailMetadataDTO = {
    versionId: metaVersion?.id ?? null,
    versionNumber: metaVersion?.versionNumber ?? null,
    publicationStatus: metaVersion?.publicationStatus ?? null,
    bankCustodian,
    productRiskLabel,
  };

  if (
    ffsResult.summary.sectionStatus === "MISSING" ||
    ffsResult.summary.freshnessStatus === "PARTIAL" ||
    performanceSummary.sectionStatus === "MISSING" ||
    performanceSummary.freshnessStatus === "PARTIAL" ||
    bankCustodian.status === "CONFLICT" ||
    productRiskLabel.status === "CONFLICT"
  ) {
    partial = true;
  }

  // 4. Susun tabel provenance per kelompok dengan tanggal terpisah (DT-25 §7.3 & BR-36)
  const identityFreshness = isFresh(
    primarySource?.dataAsOf ? new Date(primarySource.dataAsOf) : null,
    now
  );
  const statusLabelMap: Record<GroupFreshnessStatus, string> = {
    FRESH: "Terverifikasi",
    STALE: "Perlu pembaruan",
    PARTIAL: "Sebagian tersedia",
    MISSING: "Tidak tersedia pada sumber",
    UNCONFIRMED: "Belum terkonfirmasi",
    CONFLICT: "Dalam peninjauan",
    ERROR: "Gagal dimuat",
  };

  const sourceMetadata: ProvenanceRowDTO[] = [
    {
      groupKey: "identity",
      groupLabel: "Identitas produk",
      ownerDomain: "PB-24",
      sourceLabel: primarySource?.sourceName ?? "Katalog OrcaPedia",
      dataAsOf: primarySource?.dataAsOf ?? null,
      retrievedAt: primarySource?.retrievedAt ?? null,
      verifiedAt: primarySource?.verifiedAt ?? null,
      freshnessStatus: identityFreshness === "MISSING" ? "FRESH" : identityFreshness,
      statusLabel:
        identityFreshness === "STALE" ? "Perlu pembaruan" : "Terverifikasi",
      dataMode: ctx.dataMode,
    },
  ];

  if (metaVersion) {
    const firstVerified = metaSourceRefs.find(
      (s) => s.verificationStatus === "VERIFIED"
    );
    const metaStatus: GroupFreshnessStatus =
      bankCustodian.status === "CONFLICT" || productRiskLabel.status === "CONFLICT"
        ? "CONFLICT"
        : bankCustodian.status === "REVOKED" || productRiskLabel.status === "REVOKED"
          ? "STALE"
          : "FRESH";
    sourceMetadata.push({
      groupKey: "detail_metadata",
      groupLabel: "Metadata detail tambahan",
      ownerDomain: "PB-25",
      sourceLabel: firstVerified?.sourceLabel ?? "Metadata detail produk",
      dataAsOf: firstVerified?.dataAsOf
        ? firstVerified.dataAsOf.toISOString()
        : null,
      retrievedAt: firstVerified?.retrievedAt
        ? firstVerified.retrievedAt.toISOString()
        : null,
      verifiedAt: metaVersion.reviewedAt
        ? metaVersion.reviewedAt.toISOString()
        : null,
      freshnessStatus: metaStatus,
      statusLabel: statusLabelMap[metaStatus],
      dataMode: ctx.dataMode,
    });
  }

  sourceMetadata.push(
    {
      groupKey: "ffs",
      groupLabel: "FFS & komposisi",
      ownerDomain: "PB-22",
      sourceLabel: ffsResult.summary.sourceName ?? "Fund Fact Sheet",
      dataAsOf: ffsResult.summary.dataAsOf,
      retrievedAt: ffsResult.summary.ingestedAt,
      verifiedAt: ffsResult.summary.verifiedAt,
      freshnessStatus: ffsResult.summary.freshnessStatus,
      statusLabel: statusLabelMap[ffsResult.summary.freshnessStatus],
      dataMode: ctx.dataMode,
    },
    {
      groupKey: "performance",
      groupLabel: "Kinerja historis",
      ownerDomain: "PB-23",
      sourceLabel: performanceSummary.sourceId
        ? `Analisis NAB OrcaPedia (${performanceSummary.sourceId})`
        : "Analisis NAB OrcaPedia",
      dataAsOf: performanceSummary.dataAsOf,
      retrievedAt: performanceSummary.retrievedAt,
      verifiedAt: performanceSummary.verifiedAt,
      freshnessStatus: performanceSummary.freshnessStatus,
      statusLabel: statusLabelMap[performanceSummary.freshnessStatus],
      dataMode: ctx.dataMode,
    },
    {
      groupKey: "aperd",
      groupLabel: "Ketersediaan APERD",
      ownerDomain: "PB-27",
      sourceLabel: aperdSummary.sourceLabel,
      dataAsOf: null,
      retrievedAt: aperdSummary.retrievedAt,
      verifiedAt: aperdSummary.verifiedAt,
      freshnessStatus:
        aperdSummary.sectionStatus === "ERROR"
          ? "ERROR"
          : aperdSummary.sectionStatus === "UNCONFIRMED"
            ? "UNCONFIRMED"
            : "FRESH",
      statusLabel:
        aperdSummary.sectionStatus === "ERROR"
          ? "Gagal dimuat"
          : aperdSummary.sectionStatus === "UNCONFIRMED"
            ? "Belum terkonfirmasi"
            : "Terverifikasi",
      dataMode: ctx.dataMode,
    }
  );

  const hasVerifiedAperd = aperdSummary.items.some(
    (a) => a.status === "AVAILABLE" && a.handoffEligible
  );

  return {
    schemaVersion: PRODUCT_DETAIL_SCHEMA_VERSION,
    correlationId,
    generatedAt: now.toISOString(),
    partial,
    productIdentity: identity,
    detailMetadata,
    ffsSummary: ffsResult.summary,
    performance: performanceSummary,
    documents: docsSummary,
    aperdAvailability: aperdSummary,
    sourceMetadata,
    disclosures: buildDisclosures(ctx.dataMode),
    actionEligibility: {
      canOpenDocuments: docsSummary.items.some((d) => d.resolverAvailable),
      canCompareAperd: aperdSummary.items.length > 0,
      canOpenFfsLab: true,
      canHandoffAperd: hasVerifiedAperd,
    },
  };
}

// ============================================================================
// ADMIN METADATA VERSION & FIELD-LEVEL PROVENANCE WORKFLOW (PB-30 RBAC)
// ============================================================================

function requireAdminActor(
  actor: { id: string; role: UserRole } | null,
  allowedRoles: UserRole[]
): { id: string; role: UserRole } {
  if (!actor) {
    throw new ProductDetailServiceError(
      "UNAUTHORIZED",
      "Anda harus masuk terlebih dahulu.",
      401
    );
  }
  if (!allowedRoles.includes(actor.role)) {
    throw new ProductDetailServiceError(
      "FORBIDDEN",
      "Anda tidak memiliki kewenangan untuk mengelola metadata detail produk.",
      403
    );
  }
  return actor;
}

export async function createProductDetailDraftVersion(
  rawInput: unknown,
  actor: { id: string; role: UserRole } | null,
  overrideContext?: RuntimeContextOverride
) {
  const validActor = requireAdminActor(actor, [
    "ADMIN",
    "CONTENT_MANAGER",
    "REVIEWER",
  ]);
  const parsed = createDetailVersionDraftSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ProductDetailServiceError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Payload versi metadata tidak valid.",
      400,
      { issues: parsed.error.issues }
    );
  }

  const ctx = overrideContext ?? resolveCatalogueRuntimeContext();
  const dataMode = parsed.data.dataMode ?? ctx.dataMode;

  // Guard: jangan izinkan membuat DEMO melalui request LIVE context
  if (ctx.dataMode === "LIVE" && dataMode === "DEMO") {
    throw new ProductDetailServiceError(
      "DATA_MODE_ISOLATION",
      "Tidak diizinkan membuat metadata DEMO pada konteks LIVE.",
      403
    );
  }

  const product = await prisma.mutualFundProduct.findUnique({
    where: { id: parsed.data.productId },
    select: { id: true, dataMode: true },
  });
  if (!product) {
    throw new ProductDetailServiceError(
      "PRODUCT_NOT_FOUND",
      "Canonical product ID tidak ditemukan di katalog PB-24.",
      404
    );
  }
  if (product.dataMode !== dataMode) {
    throw new ProductDetailServiceError(
      "PRODUCT_DATA_MODE_MISMATCH",
      "Mode data metadata detail harus cocok dengan mode data produk kanonis.",
      409
    );
  }

  const existing = await prisma.productDetailVersion.findUnique({
    where: {
      productId_versionNumber_dataMode: {
        productId: parsed.data.productId,
        versionNumber: parsed.data.versionNumber,
        dataMode,
      },
    },
  });
  if (existing) {
    throw new ProductDetailServiceError(
      "DUPLICATE_VERSION_NUMBER",
      `Versi ${parsed.data.versionNumber} untuk produk dan mode ${dataMode} sudah ada.`,
      409
    );
  }

  const created = await prisma.productDetailVersion.create({
    data: {
      productId: parsed.data.productId,
      versionNumber: parsed.data.versionNumber,
      bankCustodianName: parsed.data.bankCustodianName ?? null,
      productRiskLabel: parsed.data.productRiskLabel ?? null,
      riskLabelScheme: parsed.data.riskLabelScheme ?? null,
      publicationStatus: "DRAFT",
      dataMode,
      validFrom: parsed.data.validFrom ? new Date(parsed.data.validFrom) : null,
      validUntil: parsed.data.validUntil
        ? new Date(parsed.data.validUntil)
        : null,
      supersedesVersionId: parsed.data.supersedesVersionId ?? null,
      reviewNote: parsed.data.reviewNote ?? null,
      createdBy: validActor.id,
    },
  });

  await recordAuditLog({
    eventType: "PRODUCT_DETAIL_VERSION_CREATED",
    moduleCode: "PB-25",
    actorUserId: validActor.id,
    actorType: validActor.role === "ADMIN" ? "ADMIN" : "REVIEWER",
    targetEntity: "product_detail_versions",
    targetId: created.id,
    metadata: {
      productId: created.productId,
      versionNumber: created.versionNumber,
      dataMode: created.dataMode,
    },
  });

  return created;
}

export async function addProductDetailSourceRef(
  versionId: string,
  rawInput: unknown,
  actor: { id: string; role: UserRole } | null
) {
  const validActor = requireAdminActor(actor, [
    "ADMIN",
    "CONTENT_MANAGER",
    "REVIEWER",
  ]);
  const parsed = addDetailSourceRefSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ProductDetailServiceError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Payload referensi sumber tidak valid.",
      400,
      { issues: parsed.error.issues }
    );
  }

  const version = await prisma.productDetailVersion.findUnique({
    where: { id: versionId },
  });
  if (!version) {
    throw new ProductDetailServiceError(
      "DETAIL_VERSION_NOT_FOUND",
      "Versi metadata detail tidak ditemukan.",
      404
    );
  }
  if (version.publicationStatus === "PUBLISHED") {
    throw new ProductDetailServiceError(
      "PUBLISHED_VERSION_IMMUTABLE",
      "Perubahan pada versi PUBLISHED harus dibuat sebagai versi baru.",
      409
    );
  }

  // Validasi URL allowlist HTTPS anti-SSRF
  if (parsed.data.sourceUrlSnapshot) {
    if (!isSafeAllowlistedSourceUrl(parsed.data.sourceUrlSnapshot)) {
      throw new ProductDetailServiceError(
        "UNSAFE_SOURCE_URL",
        "URL sumber harus menggunakan HTTPS dan berasal dari domain yang diizinkan.",
        400
      );
    }
  }

  // Validasi eksistensi & kecocokan product ID untuk typed polymorphic ref (DB25-07)
  if (parsed.data.sourceOwnerDomain === "PB22") {
    if (parsed.data.sourceRecordType === "FFS_SOURCE_DOCUMENT") {
      const doc = await prisma.ffsSourceDocument.findUnique({
        where: { id: parsed.data.sourceRecordId },
        select: { productId: true },
      });
      if (!doc || doc.productId !== version.productId) {
        throw new ProductDetailServiceError(
          "SOURCE_PRODUCT_MISMATCH",
          "Dokumen sumber PB-22 tidak ditemukan atau product ID tidak cocok.",
          409
        );
      }
    } else if (parsed.data.sourceRecordType === "FFS_METRIC_VALUE") {
      const metric = await prisma.ffsMetricValue.findUnique({
        where: { id: parsed.data.sourceRecordId },
        include: { snapshot: { select: { productId: true } } },
      });
      if (!metric || metric.snapshot.productId !== version.productId) {
        throw new ProductDetailServiceError(
          "SOURCE_PRODUCT_MISMATCH",
          "Metrik FFS PB-22 tidak ditemukan atau product ID tidak cocok.",
          409
        );
      }
    }
  } else if (parsed.data.sourceOwnerDomain === "PB24") {
    const pds = await prisma.productDataSource.findUnique({
      where: { id: parsed.data.sourceRecordId },
      select: { productId: true },
    });
    if (!pds || pds.productId !== version.productId) {
      throw new ProductDetailServiceError(
        "SOURCE_PRODUCT_MISMATCH",
        "Sumber produk PB-24 tidak ditemukan atau product ID tidak cocok.",
        409
      );
    }
  }

  const verificationStatus = parsed.data.verificationStatus ?? "PENDING";
  const isPrimary = parsed.data.isPrimary ?? false;
  const now = new Date();
  const primaryVerifiedKey =
    isPrimary && verificationStatus === "VERIFIED"
      ? `${version.id}:${parsed.data.fieldCode}`
      : null;

  try {
    const created = await prisma.productDetailSourceRef.create({
      data: {
        productDetailVersionId: version.id,
        fieldCode: parsed.data.fieldCode,
        sourceOwnerDomain: parsed.data.sourceOwnerDomain,
        sourceRecordType: parsed.data.sourceRecordType,
        sourceRecordId: parsed.data.sourceRecordId,
        sourceDocumentPage: parsed.data.sourceDocumentPage ?? null,
        sourceUrlSnapshot: parsed.data.sourceUrlSnapshot ?? null,
        sourceLabel: parsed.data.sourceLabel,
        dataAsOf: parsed.data.dataAsOf ? new Date(parsed.data.dataAsOf) : null,
        retrievedAt: parsed.data.retrievedAt
          ? new Date(parsed.data.retrievedAt)
          : now,
        verifiedAt:
          verificationStatus === "VERIFIED"
            ? parsed.data.verifiedAt
              ? new Date(parsed.data.verifiedAt)
              : now
            : null,
        verificationStatus,
        isPrimary,
        primaryVerifiedKey,
        notes: parsed.data.notes ?? null,
      },
    });

    await recordAuditLog({
      eventType: "PRODUCT_DETAIL_SOURCE_REF_ADDED",
      moduleCode: "PB-25",
      actorUserId: validActor.id,
      actorType: validActor.role === "ADMIN" ? "ADMIN" : "REVIEWER",
      targetEntity: "product_detail_source_refs",
      targetId: created.id,
      metadata: {
        versionId: version.id,
        fieldCode: created.fieldCode,
        verificationStatus: created.verificationStatus,
        isPrimary: created.isPrimary,
      },
    });

    return created;
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2002"
    ) {
      throw new ProductDetailServiceError(
        "DUPLICATE_PRIMARY_SOURCE",
        "Hanya boleh ada satu sumber utama terverifikasi untuk setiap field pada versi ini.",
        409
      );
    }
    throw err;
  }
}

function rangesOverlap(
  aStart: Date | null,
  aEnd: Date | null,
  bStart: Date | null,
  bEnd: Date | null
): boolean {
  const aS = aStart ? aStart.getTime() : Number.NEGATIVE_INFINITY;
  const aE = aEnd ? aEnd.getTime() : Number.POSITIVE_INFINITY;
  const bS = bStart ? bStart.getTime() : Number.NEGATIVE_INFINITY;
  const bE = bEnd ? bEnd.getTime() : Number.POSITIVE_INFINITY;
  return aS < bE && bS < aE;
}

export async function publishProductDetailVersion(
  versionId: string,
  rawInput: unknown,
  actor: { id: string; role: UserRole } | null
) {
  const validActor = requireAdminActor(actor, ["ADMIN", "REVIEWER"]);
  const parsed = publishDetailVersionSchema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new ProductDetailServiceError(
      "VALIDATION_ERROR",
      "Payload publikasi tidak valid.",
      400
    );
  }

  const version = await prisma.productDetailVersion.findUnique({
    where: { id: versionId },
    include: { sourceRefs: true },
  });
  if (!version) {
    throw new ProductDetailServiceError(
      "DETAIL_VERSION_NOT_FOUND",
      "Versi metadata detail tidak ditemukan.",
      404
    );
  }

  const now = new Date();

  if (parsed.data.action === "REJECT") {
    const rejected = await prisma.productDetailVersion.update({
      where: { id: version.id },
      data: {
        publicationStatus: "REJECTED",
        reviewedBy: validActor.id,
        reviewedAt: now,
        reviewNote: parsed.data.reviewNote ?? null,
      },
    });
    await recordAuditLog({
      eventType: "PRODUCT_DETAIL_VERSION_REJECTED",
      moduleCode: "PB-25",
      actorUserId: validActor.id,
      actorType: validActor.role === "ADMIN" ? "ADMIN" : "REVIEWER",
      targetEntity: "product_detail_versions",
      targetId: rejected.id,
    });
    return rejected;
  }

  if (version.publicationStatus === "PUBLISHED") {
    throw new ProductDetailServiceError(
      "ALREADY_PUBLISHED",
      "Versi ini sudah dipublikasikan.",
      409
    );
  }

  // DT-25 §5.1 Rule 3 & DB25-02/03: setiap non-null field wajib punya min. 1 VERIFIED source ref
  const requiredFields: DetailFieldCode[] = [];
  if (version.bankCustodianName?.trim()) {
    requiredFields.push("BANK_CUSTODIAN_NAME");
  }
  if (version.productRiskLabel?.trim()) {
    requiredFields.push("PRODUCT_RISK_LABEL");
  }

  for (const fieldCode of requiredFields) {
    if (!ALLOWED_DETAIL_FIELD_CODES.includes(fieldCode)) continue;
    const hasVerified = version.sourceRefs.some(
      (s) => s.fieldCode === fieldCode && s.verificationStatus === "VERIFIED"
    );
    if (!hasVerified) {
      throw new ProductDetailServiceError(
        "MISSING_VERIFIED_SOURCE_REF",
        `Tidak dapat mempublikasikan: field ${fieldCode} wajib memiliki minimal satu referensi sumber berstatus VERIFIED.`,
        422
      );
    }
  }

  // DB25-06: tidak boleh ada dua versi PUBLISHED yang rentang masa berlakunya tumpang tindih
  const activePublished = await prisma.productDetailVersion.findMany({
    where: {
      productId: version.productId,
      dataMode: version.dataMode,
      publicationStatus: "PUBLISHED",
      id: {
        notIn: version.supersedesVersionId
          ? [version.id, version.supersedesVersionId]
          : [version.id],
      },
    },
  });

  const conflicting = activePublished.find((other) =>
    rangesOverlap(
      version.validFrom,
      version.validUntil,
      other.validFrom,
      other.validUntil
    )
  );
  if (conflicting) {
    throw new ProductDetailServiceError(
      "OVERLAPPING_PUBLISHED_VERSION",
      `Sudah ada versi PUBLISHED aktif (v${conflicting.versionNumber}) pada rentang masa berlaku yang bertumpuk. Arsipkan versi tersebut atau isi supersedesVersionId.`,
      409
    );
  }

  const published = await prisma.$transaction(async (tx) => {
    if (version.supersedesVersionId) {
      await tx.productDetailVersion.updateMany({
        where: {
          id: version.supersedesVersionId,
          productId: version.productId,
          dataMode: version.dataMode,
          publicationStatus: "PUBLISHED",
        },
        data: { publicationStatus: "ARCHIVED" },
      });
    }

    return tx.productDetailVersion.update({
      where: { id: version.id },
      data: {
        publicationStatus: "PUBLISHED",
        reviewedBy: validActor.id,
        reviewedAt: now,
        publishedAt: now,
        reviewNote: parsed.data.reviewNote ?? version.reviewNote,
      },
    });
  });

  await recordAuditLog({
    eventType: "PRODUCT_DETAIL_VERSION_PUBLISHED",
    moduleCode: "PB-25",
    actorUserId: validActor.id,
    actorType: validActor.role === "ADMIN" ? "ADMIN" : "REVIEWER",
    targetEntity: "product_detail_versions",
    targetId: published.id,
    metadata: {
      productId: published.productId,
      versionNumber: published.versionNumber,
      supersedesVersionId: published.supersedesVersionId,
    },
  });

  return published;
}

export async function archiveProductDetailVersion(
  versionId: string,
  rawInput: unknown,
  actor: { id: string; role: UserRole } | null
) {
  const validActor = requireAdminActor(actor, ["ADMIN", "REVIEWER"]);
  const parsed = archiveDetailVersionSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ProductDetailServiceError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Alasan pengarsipan wajib diisi.",
      400
    );
  }

  const existing = await prisma.productDetailVersion.findUnique({
    where: { id: versionId },
  });
  if (!existing) {
    throw new ProductDetailServiceError(
      "DETAIL_VERSION_NOT_FOUND",
      "Versi metadata detail tidak ditemukan.",
      404
    );
  }

  // Soft-archive tanpa hard delete (DB25-15)
  const archived = await prisma.productDetailVersion.update({
    where: { id: existing.id },
    data: {
      publicationStatus: "ARCHIVED",
      reviewNote: parsed.data.reason,
    },
  });

  await recordAuditLog({
    eventType: "PRODUCT_DETAIL_VERSION_ARCHIVED",
    moduleCode: "PB-25",
    actorUserId: validActor.id,
    actorType: validActor.role === "ADMIN" ? "ADMIN" : "REVIEWER",
    targetEntity: "product_detail_versions",
    targetId: archived.id,
    metadata: { reason: parsed.data.reason },
  });

  return archived;
}

export async function revokeProductDetailSourceRef(
  sourceRefId: string,
  rawInput: unknown,
  actor: { id: string; role: UserRole } | null
) {
  const validActor = requireAdminActor(actor, ["ADMIN", "REVIEWER"]);
  const parsed = revokeSourceRefSchema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new ProductDetailServiceError(
      "VALIDATION_ERROR",
      "Payload pencabutan sumber tidak valid.",
      400
    );
  }

  const existing = await prisma.productDetailSourceRef.findUnique({
    where: { id: sourceRefId },
  });
  if (!existing) {
    throw new ProductDetailServiceError(
      "SOURCE_REF_NOT_FOUND",
      "Referensi sumber tidak ditemukan.",
      404
    );
  }

  const updated = await prisma.productDetailSourceRef.update({
    where: { id: existing.id },
    data: {
      verificationStatus: parsed.data.status,
      primaryVerifiedKey: null,
      notes: parsed.data.notes ?? existing.notes,
    },
  });

  await recordAuditLog({
    eventType: "PRODUCT_DETAIL_SOURCE_REF_REVOKED",
    moduleCode: "PB-25",
    actorUserId: validActor.id,
    actorType: validActor.role === "ADMIN" ? "ADMIN" : "REVIEWER",
    targetEntity: "product_detail_source_refs",
    targetId: updated.id,
    metadata: { status: updated.verificationStatus },
  });

  return updated;
}
