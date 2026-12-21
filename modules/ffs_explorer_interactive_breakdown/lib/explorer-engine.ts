import crypto from "crypto";
import type {
  FfsComponentStatus,
  FfsEnvironment,
  FfsMetricValue,
  FfsSnapshot,
  FfsSourceDocument,
  FfsAssetAllocation,
  FfsTopHolding,
  SubscriptionEnvironment,
} from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { recordAuditLog } from "@/shared/lib/audit";
import { getActiveSubscriptionEnvironment } from "@/modules/subscription_activation_lifecycle_management/lib/lifecycle-engine";
import {
  evaluateFfsLabAccess,
  expireIdleFfsLabSessions,
  touchFfsLabSession,
} from "@/modules/ffs_lab_access_management/lib/access-engine";
import { getComponentExplanation } from "../data/component-explanations";
import {
  FFS_EXPLORER_PRODUCT_REFS,
  findFfsProductRefById,
} from "../data/product-catalog-ref";
import {
  ensureDemoFfsDataSeeded,
  resolveFfsProductById,
  resolveFfsProductCatalog,
  toExplorerProductRef,
} from "./demo-ffs-bootstrap";
import type { IngestFfsSnapshotInput } from "../schemas/ffs-explorer";
import type {
  FfsAssetAllocationDTO,
  FfsComponentDetailResponseDTO,
  FfsExplorerComponentKey,
  FfsExplorerContextResponseDTO,
  FfsFreshnessStatus,
  FfsMetricValueDTO,
  FfsReportedReturnDTO,
  FfsResolvedDocumentDTO,
  FfsSnapshotDetailDTO,
  FfsSnapshotSummaryDTO,
  FfsTopHoldingDTO,
  PublishedFfsAnalysisInputDTO,
} from "../types/ffs-explorer";

export const FFS_EXPLORER_SCHEMA_VERSION = "pb22-v1.0";
export const FFS_FRESHNESS_THRESHOLD_DAYS = 60;

const APPROVED_SOURCE_DOMAINS = [
  "simulasi.orcapedia.id",
  "orcapedia.id",
  "ojk.go.id",
  "idx.co.id",
  "ksei.co.id",
];

function toFfsEnvironment(env: SubscriptionEnvironment): FfsEnvironment {
  if (env === "LIVE") return "LIVE";
  if (env === "SANDBOX") return "SANDBOX";
  return "DEMO";
}

function toSubEnvironment(env: FfsEnvironment): SubscriptionEnvironment {
  if (env === "LIVE") return "LIVE";
  if (env === "SANDBOX") return "SANDBOX";
  return "DEMO";
}

export function getActiveFfsEnvironment(): FfsEnvironment {
  return toFfsEnvironment(getActiveSubscriptionEnvironment());
}

/**
 * Validasi URL sumber resmi dengan allowlist dan pencegahan SSRF (DT-22 §5.1 & §12).
 */
export function isSafeAllowlistedSourceUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();

    // Blokir localhost, IP literal, link-local / cloud metadata
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^\d+\.\d+\.\d+\.\d+$/.test(host)
    ) {
      return false;
    }

    return APPROVED_SOURCE_DOMAINS.some(
      (domain) => host === domain || host.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

function computeFreshness(
  dataAsOf: Date,
  now: Date
): { ageDays: number; freshnessStatus: FfsFreshnessStatus } {
  const diffMs = now.getTime() - dataAsOf.getTime();
  const ageDays = Math.max(0, Math.floor(diffMs / 86_400_000));
  const freshnessStatus: FfsFreshnessStatus =
    ageDays > FFS_FRESHNESS_THRESHOLD_DAYS ? "OUTDATED" : "FRESH";
  return { ageDays, freshnessStatus };
}

function toDecimalNumber(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function formatNumberId(value: number, decimals: number): string {
  return value.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatMetricDisplayValue(
  metric: FfsMetricValueDTO | undefined
): string | null {
  if (!metric || metric.componentStatus !== "AVAILABLE") return null;
  if (metric.valueText !== null) return metric.valueText;
  if (metric.valueNumeric === null) return null;

  if (metric.metricCode === "NAV_PER_UNIT") {
    return `Rp${formatNumberId(metric.valueNumeric, 4)}`;
  }
  if (metric.metricCode === "AUM" || metric.metricCode === "TOTAL_NAV") {
    if (metric.valueNumeric >= 1_000_000_000_000) {
      return `Rp${formatNumberId(metric.valueNumeric / 1_000_000_000_000, 2)} triliun`;
    }
    if (metric.valueNumeric >= 1_000_000_000) {
      return `Rp${formatNumberId(metric.valueNumeric / 1_000_000_000, 2)} miliar`;
    }
    return `Rp${formatNumberId(metric.valueNumeric, 0)}`;
  }
  if (metric.unitCode === "PERCENT" || metric.metricCode === "EXPENSE_RATIO") {
    return `${formatNumberId(metric.valueNumeric, 2)}%`;
  }
  return formatNumberId(metric.valueNumeric, 2);
}

/**
 * Validasi runtime sesi aktif PB-21 (DT-22 §4 & §12).
 * Memastikan user memiliki sesi ACTIVE, belum idle > 30 menit, dan langganan PB-20 masih aktif.
 */
export async function validateActiveFfsLabSession(params: {
  userId: string;
  environment?: FfsEnvironment;
  touchActivity?: boolean;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const ffsEnv = params.environment ?? getActiveFfsEnvironment();
  const subEnv = toSubEnvironment(ffsEnv);

  await expireIdleFfsLabSessions({
    userId: params.userId,
    environment: subEnv,
    now,
  });

  const active = await prisma.ffsLabSession.findFirst({
    where: {
      userId: params.userId,
      environment: subEnv,
      sessionStatus: "ACTIVE",
    },
    orderBy: { lastActivityAt: "desc" },
  });

  if (!active) {
    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "NO_ACTIVE_FFS_SESSION",
      message:
        "Demi keamanan, data FFS hanya tampil saat sesi FFS Lab aktif. Buka kembali melalui FFS Lab untuk melanjutkan.",
    };
  }

  if (params.touchActivity !== false) {
    const touched = await touchFfsLabSession({
      sessionId: active.id,
      userId: params.userId,
      activityType: "HOTSPOT_INSPECT",
      now,
    });
    if (!touched.ok) {
      return {
        ok: false as const,
        statusCode: touched.statusCode,
        reasonCode: touched.reasonCode,
        message: touched.message,
      };
    }

    return {
      ok: true as const,
      session: {
        id: touched.session.id,
        sessionNumber: touched.session.sessionNumber,
        productId: touched.session.productId,
        idleRemainingSeconds: touched.session.idleRemainingSeconds ?? 1800,
      },
      environment: ffsEnv,
    };
  }

  const evalRes = await evaluateFfsLabAccess({
    userId: params.userId,
    environment: subEnv,
    now,
  });

  if (
    evalRes.gateState === "EXPIRED" ||
    evalRes.gateState === "NO_ACCESS" ||
    evalRes.gateState === "ANON" ||
    evalRes.gateState === "ERROR" ||
    evalRes.subscriptionPeriodId !== active.subscriptionPeriodId
  ) {
    const isPlanUpgraded =
      evalRes.allowed &&
      evalRes.subscriptionPeriodId !== active.subscriptionPeriodId;
    if (isPlanUpgraded) {
      return {
        ok: false as const,
        statusCode: 409,
        reasonCode: "PLAN_UPGRADED",
        message:
          "Paket langganan Anda diperbarui. Buka kembali FFS Lab untuk memulai workspace dengan akses penuh.",
      };
    }
    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "SUBSCRIPTION_EXPIRED",
      message: "Akses dicabut karena langganan berakhir.",
    };
  }

  const lastAct = active.lastActivityAt ?? active.workspaceReadyAt ?? active.startRequestedAt;
  const elapsedSec = Math.floor((now.getTime() - lastAct.getTime()) / 1000);
  const idleRemainingSeconds = Math.max(0, 1800 - elapsedSec);

  return {
    ok: true as const,
    session: {
      id: active.id,
      sessionNumber: active.sessionNumber,
      productId: active.productId,
      idleRemainingSeconds,
    },
    environment: ffsEnv,
  };
}

function mapSnapshotDetail(
  snap: FfsSnapshot & {
    sourceDocument: FfsSourceDocument;
    metricValues: FfsMetricValue[];
    assetAllocations: FfsAssetAllocation[];
    topHoldings: FfsTopHolding[];
  },
  hiddenNonPublishedCount: number,
  now: Date,
  resolvedProduct?: {
    id: string;
    name: string;
    category: string;
    riskProfile: string;
    fundManager: string;
    isActive: boolean;
  }
): FfsSnapshotDetailDTO {
  const product = resolvedProduct ?? findFfsProductRefById(snap.productId) ?? {
    id: snap.productId,
    name: `Produk (${snap.productId})`,
    category: "Reksa Dana",
    riskProfile: "—",
    fundManager: snap.sourceDocument.sourceName,
    isActive: true,
  };

  const { ageDays, freshnessStatus } = computeFreshness(snap.dataAsOf, now);

  const metrics: FfsMetricValueDTO[] = snap.metricValues.map((m) => ({
    id: m.id,
    metricCode: m.metricCode,
    valueNumeric: toDecimalNumber(m.valueNumeric),
    valueText: m.valueText,
    unitCode: m.unitCode,
    currencyCode: m.currencyCode,
    periodLabel: m.periodLabel,
    componentStatus: m.componentStatus,
    sourcePageNumber: m.sourcePageNumber,
    sourceNote: m.sourceNote,
    displayOrder: m.displayOrder,
  }));

  const allocations: FfsAssetAllocationDTO[] = snap.assetAllocations.map(
    (a) => ({
      id: a.id,
      categoryCode: a.categoryCode,
      categoryLabelSource: a.categoryLabelSource,
      weightPercentage: toDecimalNumber(a.weightPercentage),
      marketValueAmount: toDecimalNumber(a.marketValueAmount),
      currencyCode: a.currencyCode,
      sourcePageNumber: a.sourcePageNumber,
      displayOrder: a.displayOrder,
    })
  );

  const allocationSumRaw = allocations.reduce(
    (acc, a) => acc + (a.weightPercentage ?? 0),
    0
  );
  const allocationSumPercentage = Number(allocationSumRaw.toFixed(2));
  const allocationSumDiffersFrom100 =
    allocations.length > 0 && Math.abs(allocationSumPercentage - 100) > 0.05;

  const topHoldings: FfsTopHoldingDTO[] = [...snap.topHoldings]
    .sort(
      (a, b) =>
        (toDecimalNumber(b.portfolioWeightPercentage) ?? 0) -
        (toDecimalNumber(a.portfolioWeightPercentage) ?? 0)
    )
    .map((h, idx) => ({
      id: h.id,
      rankPosition: idx + 1,
      holdingName: h.holdingName,
      instrumentIdentifier: h.instrumentIdentifier,
      holdingType: h.holdingType,
      portfolioWeightPercentage: toDecimalNumber(h.portfolioWeightPercentage),
      marketValueAmount: toDecimalNumber(h.marketValueAmount),
      currencyCode: h.currencyCode,
      sectorLabel: h.sectorLabel,
      countryCode: h.countryCode,
      sourcePageNumber: h.sourcePageNumber,
    }));

  const reportedReturns: FfsReportedReturnDTO[] = metrics
    .filter(
      (m) =>
        m.metricCode.startsWith("FFS_REPORTED_RETURN_") &&
        m.componentStatus === "AVAILABLE" &&
        m.valueNumeric !== null
    )
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
    .map((m) => ({
      metricCode: m.metricCode,
      periodLabel: m.periodLabel ?? m.metricCode.replace("FFS_REPORTED_RETURN_", ""),
      valuePercentage: m.valueNumeric as number,
      sourcePageNumber: m.sourcePageNumber,
    }));

  const missingComponents: string[] = [];
  const hasMetric = (code: string) =>
    metrics.some(
      (m) =>
        m.metricCode === code &&
        m.componentStatus === "AVAILABLE" &&
        (m.valueNumeric !== null || (m.valueText !== null && m.valueText !== ""))
    );

  if (!hasMetric("NAV_PER_UNIT")) missingComponents.push("NAB per unit");
  if (!hasMetric("AUM")) missingComponents.push("AUM");
  if (!hasMetric("EXPENSE_RATIO")) missingComponents.push("Expense Ratio");
  if (!hasMetric("BENCHMARK_NAME")) missingComponents.push("Benchmark");
  if (allocations.length === 0) missingComponents.push("Alokasi aset");
  if (topHoldings.length === 0) missingComponents.push("Top holdings");
  if (reportedReturns.length === 0) missingComponents.push("Kinerja");

  const hasSafeSource = Boolean(
    (snap.sourceDocument.sourceUrl &&
      isSafeAllowlistedSourceUrl(snap.sourceDocument.sourceUrl)) ||
      snap.sourceDocument.storageObjectKey
  );

  return {
    schemaVersion: FFS_EXPLORER_SCHEMA_VERSION,
    correlationId: `COR-${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
    product,
    snapshot: {
      id: snap.id,
      snapshotCode: snap.snapshotCode,
      snapshotVersion: snap.snapshotVersion,
      dataAsOf: snap.dataAsOf.toISOString(),
      reportingPeriodLabel: snap.reportingPeriodLabel,
      reportingPeriodStart: snap.reportingPeriodStart
        ? snap.reportingPeriodStart.toISOString()
        : null,
      reportingPeriodEnd: snap.reportingPeriodEnd
        ? snap.reportingPeriodEnd.toISOString()
        : null,
      ingestedAt: snap.ingestedAt.toISOString(),
      publishedAt: snap.publishedAt ? snap.publishedAt.toISOString() : null,
      snapshotStatus: snap.snapshotStatus,
      qualityStatus: snap.qualityStatus,
      freshnessStatus,
      ageDays,
      freshnessThresholdDays: FFS_FRESHNESS_THRESHOLD_DAYS,
      environment: snap.environment,
      isDemo:
        snap.environment !== "LIVE" || snap.sourceDocument.sourceType === "DEMO",
      supersedesSnapshotId: snap.supersedesSnapshotId,
    },
    sourceDocument: {
      id: snap.sourceDocument.id,
      productId: snap.sourceDocument.productId,
      sourceType: snap.sourceDocument.sourceType,
      sourceName: snap.sourceDocument.sourceName,
      documentTitle: snap.sourceDocument.documentTitle,
      hasSafeSource,
      mimeType: snap.sourceDocument.mimeType,
      reportingPeriodStart: snap.sourceDocument.reportingPeriodStart
        ? snap.sourceDocument.reportingPeriodStart.toISOString()
        : null,
      reportingPeriodEnd: snap.sourceDocument.reportingPeriodEnd
        ? snap.sourceDocument.reportingPeriodEnd.toISOString()
        : null,
      documentPublishedAt: snap.sourceDocument.documentPublishedAt
        ? snap.sourceDocument.documentPublishedAt.toISOString()
        : null,
      collectedAt: snap.sourceDocument.collectedAt.toISOString(),
      documentStatus: snap.sourceDocument.documentStatus,
      environment: snap.sourceDocument.environment,
    },
    metrics,
    allocations,
    allocationSumPercentage,
    allocationSumDiffersFrom100,
    topHoldings,
    reportedReturns,
    missingComponents,
    hiddenNonPublishedCount,
  };
}

/**
 * 9.1 ListPublishedFfsSnapshots (DT-22)
 * Hanya mengembalikan snapshot PUBLISHED sesuai productId dan environment.
 */
export async function listPublishedFfsSnapshots(params: {
  userId: string;
  productId: string;
  environment?: FfsEnvironment;
  skipSessionCheck?: boolean;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveFfsEnvironment();

  if (!params.skipSessionCheck) {
    const sessCheck = await validateActiveFfsLabSession({
      userId: params.userId,
      environment,
      now,
    });
    if (!sessCheck.ok) return sessCheck;
  }

  if (environment === "DEMO") {
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });
  }

  const product = await resolveFfsProductById(params.productId, environment);
  if (!product || !product.isActive) {
    return {
      ok: false as const,
      statusCode: 404,
      reasonCode: "PRODUCT_NOT_AVAILABLE",
      message:
        "Produk tidak tersedia atau tidak aktif di katalog, jadi data FFS tidak ditampilkan.",
    };
  }

  const [publishedRows, hiddenNonPublishedCount] = await Promise.all([
    prisma.ffsSnapshot.findMany({
      where: {
        productId: product.id,
        environment,
        snapshotStatus: "PUBLISHED",
      },
      include: { sourceDocument: true },
      orderBy: [
        { dataAsOf: "desc" },
        { snapshotVersion: "desc" },
        { publishedAt: "desc" },
      ],
    }),
    prisma.ffsSnapshot.count({
      where: {
        productId: product.id,
        environment,
        snapshotStatus: { not: "PUBLISHED" },
      },
    }),
  ]);

  const snapshots: FfsSnapshotSummaryDTO[] = publishedRows.map((row) => {
    const { ageDays, freshnessStatus } = computeFreshness(row.dataAsOf, now);
    return {
      id: row.id,
      snapshotCode: row.snapshotCode,
      productId: row.productId,
      snapshotVersion: row.snapshotVersion,
      dataAsOf: row.dataAsOf.toISOString(),
      reportingPeriodLabel: row.reportingPeriodLabel,
      publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
      qualityStatus: row.qualityStatus,
      freshnessStatus,
      ageDays,
      freshnessThresholdDays: FFS_FRESHNESS_THRESHOLD_DAYS,
      environment: row.environment,
      isDemo:
        row.environment !== "LIVE" || row.sourceDocument.sourceType === "DEMO",
      sourceTitle: row.sourceDocument.documentTitle,
      sourceName: row.sourceDocument.sourceName,
      sourceType: row.sourceDocument.sourceType,
    };
  });

  return {
    ok: true as const,
    product,
    snapshots,
    hiddenNonPublishedCount,
  };
}

/**
 * 9.2 GetFfsExplorerSnapshot (DT-22)
 * Validasi session PB-21, kecocokan productId, environment, dan status PUBLISHED.
 */
export async function getFfsExplorerSnapshot(params: {
  userId: string;
  snapshotId: string;
  productId?: string;
  environment?: FfsEnvironment;
  skipSessionCheck?: boolean;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveFfsEnvironment();

  let activeSessionInfo: {
    id: string;
    sessionNumber: string;
    productId: string;
    idleRemainingSeconds: number;
  } | null = null;

  if (!params.skipSessionCheck) {
    const sessCheck = await validateActiveFfsLabSession({
      userId: params.userId,
      environment,
      now,
    });
    if (!sessCheck.ok) return sessCheck;
    activeSessionInfo = sessCheck.session;
  }

  const snap = await prisma.ffsSnapshot.findUnique({
    where: { id: params.snapshotId },
    include: {
      sourceDocument: true,
      metricValues: { orderBy: [{ displayOrder: "asc" }, { metricCode: "asc" }] },
      assetAllocations: { orderBy: { displayOrder: "asc" } },
      topHoldings: { orderBy: { rankPosition: "asc" } },
    },
  });

  if (!snap) {
    return {
      ok: false as const,
      statusCode: 404,
      reasonCode: "SNAPSHOT_NOT_FOUND",
      message: "Snapshot FFS tidak ditemukan.",
    };
  }

  // Isolasi environment (LIVE tidak boleh membaca DEMO/SANDBOX)
  if (snap.environment !== environment) {
    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "ENVIRONMENT_MISMATCH",
      message: "Snapshot tidak tersedia pada lingkungan ini.",
    };
  }

  // Hanya PUBLISHED yang boleh diakses user
  if (snap.snapshotStatus !== "PUBLISHED") {
    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "SNAPSHOT_NOT_PUBLISHED",
      message: "Snapshot ini belum dipublikasikan atau telah ditolak.",
    };
  }

  // Cross-product guard (DT-22 §14)
  if (params.productId && snap.productId !== params.productId) {
    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "CROSS_PRODUCT_SNAPSHOT_DENIED",
      message: "Snapshot tidak cocok dengan produk yang dipilih.",
    };
  }

  const hiddenNonPublishedCount = await prisma.ffsSnapshot.count({
    where: {
      productId: snap.productId,
      environment,
      snapshotStatus: { not: "PUBLISHED" },
    },
  });

  const resolvedProd = await resolveFfsProductById(snap.productId, environment);

  return {
    ok: true as const,
    session: activeSessionInfo,
    detail: mapSnapshotDetail(
      snap,
      hiddenNonPublishedCount,
      now,
      resolvedProd ? toExplorerProductRef(resolvedProd) : undefined
    ),
  };
}

/**
 * 9.3 GetFfsComponentDetail (DT-22)
 */
export async function getFfsComponentDetail(params: {
  userId: string;
  snapshotId: string;
  componentKey: FfsExplorerComponentKey;
  environment?: FfsEnvironment;
  now?: Date;
}) {
  const snapRes = await getFfsExplorerSnapshot({
    userId: params.userId,
    snapshotId: params.snapshotId,
    environment: params.environment,
    now: params.now,
  });

  if (!snapRes.ok) return snapRes;

  const detail = snapRes.detail;
  const explanation = getComponentExplanation(params.componentKey);

  let displayValue: string | null = null;
  let componentStatus: FfsComponentStatus = "AVAILABLE";
  let sourcePageNumber: number | null = explanation.defaultPageNumber;

  if (
    params.componentKey === "NAV_PER_UNIT" ||
    params.componentKey === "AUM" ||
    params.componentKey === "EXPENSE_RATIO" ||
    params.componentKey === "BENCHMARK_NAME"
  ) {
    const metric = detail.metrics.find(
      (m) => m.metricCode === params.componentKey
    );
    displayValue = formatMetricDisplayValue(metric);
    componentStatus =
      metric && displayValue !== null ? metric.componentStatus : "MISSING";
    sourcePageNumber = metric?.sourcePageNumber ?? explanation.defaultPageNumber;
  } else if (params.componentKey === "ASSET_ALLOCATION") {
    componentStatus = detail.allocations.length > 0 ? "AVAILABLE" : "MISSING";
    displayValue =
      detail.allocations.length > 0
        ? `${detail.allocations.length} kategori (${formatNumberId(detail.allocationSumPercentage, 1)}%)`
        : null;
    sourcePageNumber =
      detail.allocations[0]?.sourcePageNumber ?? explanation.defaultPageNumber;
  } else if (params.componentKey === "TOP_HOLDINGS") {
    componentStatus = detail.topHoldings.length > 0 ? "AVAILABLE" : "MISSING";
    displayValue =
      detail.topHoldings.length > 0
        ? `${detail.topHoldings.length} instrumen dipublikasikan`
        : null;
    sourcePageNumber =
      detail.topHoldings[0]?.sourcePageNumber ?? explanation.defaultPageNumber;
  } else if (params.componentKey === "FFS_REPORTED_RETURN") {
    componentStatus =
      detail.reportedReturns.length > 0 ? "AVAILABLE" : "MISSING";
    displayValue =
      detail.reportedReturns.length > 0
        ? `${detail.reportedReturns.length} periode kinerja`
        : null;
    sourcePageNumber =
      detail.reportedReturns[0]?.sourcePageNumber ??
      explanation.defaultPageNumber;
  } else if (params.componentKey === "SOURCE_METADATA") {
    componentStatus = "AVAILABLE";
    displayValue = detail.sourceDocument.documentTitle;
    sourcePageNumber = 1;
  }

  const response: FfsComponentDetailResponseDTO = {
    ok: true,
    snapshotId: detail.snapshot.id,
    componentKey: params.componentKey,
    label: explanation.label,
    displayValue,
    componentStatus,
    sourceTitle: detail.sourceDocument.documentTitle,
    dataAsOf: detail.snapshot.dataAsOf,
    sourcePageNumber,
    explanation,
  };

  return response;
}

/**
 * 9.4 ResolveFfsSourceDocument (DT-22)
 * Validasi sesi PB-21, isolasi environment, status dokumen ACCEPTED, dan allowlist URL anti-SSRF.
 * Tidak pernah mengirim storageObjectKey atau credential privat ke browser.
 */
export async function resolveFfsSourceDocument(params: {
  userId: string;
  documentId: string;
  environment?: FfsEnvironment;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveFfsEnvironment();

  const sessCheck = await validateActiveFfsLabSession({
    userId: params.userId,
    environment,
    now,
  });
  if (!sessCheck.ok) return sessCheck;

  const doc = await prisma.ffsSourceDocument.findUnique({
    where: { id: params.documentId },
    include: {
      snapshots: {
        where: { snapshotStatus: "PUBLISHED", environment },
        orderBy: { dataAsOf: "desc" },
        take: 1,
      },
    },
  });

  if (!doc || doc.environment !== environment) {
    return {
      ok: false as const,
      statusCode: 404,
      reasonCode: "DOCUMENT_NOT_FOUND",
      message: "Dokumen sumber tidak ditemukan pada lingkungan ini.",
    };
  }

  if (doc.documentStatus !== "ACCEPTED" || doc.snapshots.length === 0) {
    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "DOCUMENT_NOT_PUBLISHED",
      message: "Dokumen sumber belum disetujui untuk ditampilkan.",
    };
  }

  if (!doc.sourceUrl && !doc.storageObjectKey) {
    return {
      ok: false as const,
      statusCode: 422,
      reasonCode: "DOCUMENT_UNAVAILABLE",
      message:
        "Berkas sumber sedang tidak dapat diakses. Data pada snapshot ini tetap valid dan metadata sumber tetap tersedia.",
    };
  }

  if (doc.sourceUrl && !isSafeAllowlistedSourceUrl(doc.sourceUrl)) {
    return {
      ok: false as const,
      statusCode: 403,
      reasonCode: "UNSAFE_SOURCE_URL_BLOCKED",
      message: "URL dokumen sumber diblokir oleh kebijakan keamanan allowlist.",
    };
  }

  const isDemoPreview = doc.environment !== "LIVE" || doc.sourceType === "DEMO";
  const resolved: FfsResolvedDocumentDTO = {
    ok: true,
    documentId: doc.id,
    documentTitle: doc.documentTitle,
    sourceName: doc.sourceName,
    sourceType: doc.sourceType,
    dataAsOf: doc.snapshots[0]?.dataAsOf.toISOString() ?? null,
    environment: doc.environment,
    isDemoPreview,
    resolvedUrl: isDemoPreview ? null : doc.sourceUrl,
    mimeType: doc.mimeType ?? "application/pdf",
    note: isDemoPreview
      ? "PRATINJAU SIMULASI — BUKAN DOKUMEN ASLI."
      : "Dokumen sumber resmi terverifikasi.",
  };

  return resolved;
}

/**
 * 9.5 IngestAndValidateFfsSnapshot (DT-22)
 * Khusus Admin / Content Manager. Membuat DRAFT snapshot beserta validasi semantik ketat.
 */
export async function ingestAndValidateFfsSnapshot(params: {
  actorUserId: string;
  input: IngestFfsSnapshotInput;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const { input } = params;
  const validationErrors: string[] = [];
  const validationWarnings: string[] = [];

  const product = await resolveFfsProductById(input.productId, input.environment);
  if (!product) {
    validationErrors.push(`Produk '${input.productId}' tidak terdaftar di katalog.`);
  }

  if (input.environment === "LIVE" && input.sourceDocument.sourceType === "DEMO") {
    validationErrors.push("Sumber DEMO tidak diperbolehkan pada environment LIVE.");
  }

  if (
    input.sourceDocument.sourceUrl &&
    !isSafeAllowlistedSourceUrl(input.sourceDocument.sourceUrl)
  ) {
    validationErrors.push(
      "sourceUrl ditolak: wajib HTTPS dan berada dalam domain allowlist (anti-SSRF)."
    );
  }

  const dataAsOfDate = new Date(input.dataAsOf);
  if (Number.isNaN(dataAsOfDate.getTime())) {
    validationErrors.push("Format tanggal dataAsOf tidak valid.");
  }

  // Validasi metric unik & nilai tidak boleh kosong jika AVAILABLE
  const seenMetrics = new Set<string>();
  for (const m of input.metrics) {
    if (seenMetrics.has(m.metricCode)) {
      validationErrors.push(`Duplikat metric_code singleton: '${m.metricCode}'.`);
    }
    seenMetrics.add(m.metricCode);

    if (m.componentStatus === "AVAILABLE") {
      const hasNum = m.valueNumeric !== null && m.valueNumeric !== undefined;
      const hasTxt = m.valueText !== null && m.valueText !== undefined && m.valueText.trim() !== "";
      if (hasNum === hasTxt) {
        validationErrors.push(
          `Metric '${m.metricCode}' berstatus AVAILABLE wajib mengisi tepat satu dari valueNumeric atau valueText.`
        );
      }
      if (
        (m.metricCode === "NAV_PER_UNIT" || m.metricCode === "AUM" || m.metricCode === "TOTAL_NAV") &&
        hasNum &&
        (m.valueNumeric as number) <= 0
      ) {
        validationErrors.push(
          `Metric '${m.metricCode}' tidak boleh bernilai <= 0; biarkan kosong jika tidak tersedia.`
        );
      }
    }
  }

  // Validasi alokasi aset (0-100%, tidak auto-normalize)
  let allocSum = 0;
  for (const a of input.allocations) {
    if (a.weightPercentage !== null && a.weightPercentage !== undefined) {
      if (a.weightPercentage < 0 || a.weightPercentage > 100) {
        validationErrors.push(
          `Bobot alokasi '${a.categoryLabelSource}' (${a.weightPercentage}%) berada di luar rentang 0–100%.`
        );
      }
      allocSum += a.weightPercentage;
    }
  }
  if (input.allocations.length > 0 && Math.abs(allocSum - 100) > 0.05) {
    validationWarnings.push(
      `Jumlah bobot alokasi ${allocSum.toFixed(2)}% ≠ 100%. Nilai asli dipertahankan tanpa auto-normalisasi.`
    );
  }

  // Validasi top holdings (rank unik, bobot 0-100%)
  const seenRanks = new Set<number>();
  for (const h of input.topHoldings) {
    if (seenRanks.has(h.rankPosition)) {
      validationErrors.push(`Duplikat rank_position top holding: #${h.rankPosition}.`);
    }
    seenRanks.add(h.rankPosition);
    if (
      h.portfolioWeightPercentage !== null &&
      h.portfolioWeightPercentage !== undefined &&
      (h.portfolioWeightPercentage < 0 || h.portfolioWeightPercentage > 100)
    ) {
      validationErrors.push(
        `Bobot holding '${h.holdingName}' di luar rentang 0–100%.`
      );
    }
  }

  if (validationErrors.length > 0) {
    return {
      ok: false as const,
      statusCode: 400,
      reasonCode: "VALIDATION_FAILED",
      errors: validationErrors,
      warnings: validationWarnings,
    };
  }

  const snapshotCode =
    input.snapshotCode ??
    `SN-${crypto.randomBytes(3).toString("hex").toUpperCase()}-V${input.snapshotVersion}`;

  const created = await prisma.$transaction(async (tx) => {
    const doc = await tx.ffsSourceDocument.create({
      data: {
        productId: input.productId,
        sourceType: input.sourceDocument.sourceType,
        sourceName: input.sourceDocument.sourceName,
        documentTitle: input.sourceDocument.documentTitle,
        sourceUrl: input.sourceDocument.sourceUrl ?? null,
        storageObjectKey: input.sourceDocument.storageObjectKey ?? null,
        mimeType: input.sourceDocument.mimeType ?? null,
        fileSizeBytes:
          input.sourceDocument.fileSizeBytes !== null &&
          input.sourceDocument.fileSizeBytes !== undefined
            ? BigInt(input.sourceDocument.fileSizeBytes)
            : null,
        fileSha256: input.sourceDocument.fileSha256 ?? null,
        reportingPeriodStart: input.sourceDocument.reportingPeriodStart
          ? new Date(input.sourceDocument.reportingPeriodStart)
          : null,
        reportingPeriodEnd: input.sourceDocument.reportingPeriodEnd
          ? new Date(input.sourceDocument.reportingPeriodEnd)
          : null,
        documentPublishedAt: input.sourceDocument.documentPublishedAt
          ? new Date(input.sourceDocument.documentPublishedAt)
          : null,
        collectedAt: now,
        documentStatus: input.sourceDocument.documentStatus ?? "RECEIVED",
        createdBy: params.actorUserId,
        environment: input.environment,
      },
    });

    const snap = await tx.ffsSnapshot.create({
      data: {
        snapshotCode,
        productId: input.productId,
        sourceDocumentId: doc.id,
        snapshotVersion: input.snapshotVersion,
        dataAsOf: dataAsOfDate,
        reportingPeriodLabel: input.reportingPeriodLabel ?? null,
        ingestedAt: now,
        snapshotStatus: "DRAFT",
        qualityStatus: input.qualityStatus,
        environment: input.environment,
        supersedesSnapshotId: input.supersedesSnapshotId ?? null,
        createdBy: params.actorUserId,
        validationSummary: {
          warnings: validationWarnings,
          validatedAt: now.toISOString(),
        },
      },
    });

    if (input.metrics.length > 0) {
      await tx.ffsMetricValue.createMany({
        data: input.metrics.map((m) => ({
          snapshotId: snap.id,
          metricCode: m.metricCode,
          valueNumeric: m.valueNumeric ?? null,
          valueText: m.valueText ?? null,
          unitCode: m.unitCode ?? null,
          currencyCode: m.currencyCode ?? null,
          periodLabel: m.periodLabel ?? null,
          componentStatus: m.componentStatus,
          sourcePageNumber: m.sourcePageNumber ?? null,
          sourceNote: m.sourceNote ?? null,
          displayOrder: m.displayOrder ?? null,
        })),
      });
    }

    if (input.allocations.length > 0) {
      await tx.ffsAssetAllocation.createMany({
        data: input.allocations.map((a) => ({
          snapshotId: snap.id,
          categoryCode: a.categoryCode,
          categoryLabelSource: a.categoryLabelSource,
          weightPercentage: a.weightPercentage ?? null,
          marketValueAmount: a.marketValueAmount ?? null,
          currencyCode: a.currencyCode ?? null,
          sourcePageNumber: a.sourcePageNumber ?? null,
          displayOrder: a.displayOrder,
        })),
      });
    }

    if (input.topHoldings.length > 0) {
      await tx.ffsTopHolding.createMany({
        data: input.topHoldings.map((h) => ({
          snapshotId: snap.id,
          rankPosition: h.rankPosition,
          holdingName: h.holdingName,
          instrumentIdentifier: h.instrumentIdentifier ?? null,
          holdingType: h.holdingType ?? null,
          portfolioWeightPercentage: h.portfolioWeightPercentage ?? null,
          marketValueAmount: h.marketValueAmount ?? null,
          currencyCode: h.currencyCode ?? null,
          sectorLabel: h.sectorLabel ?? null,
          countryCode: h.countryCode ?? null,
          sourcePageNumber: h.sourcePageNumber ?? null,
        })),
      });
    }

    return { doc, snap };
  });

  await recordAuditLog({
    eventType: "FFS_SNAPSHOT_INGESTED_DRAFT",
    moduleCode: "PB-22",
    actorUserId: params.actorUserId,
    actorType: "ADMIN",
    targetEntity: "ffs_snapshots",
    targetId: created.snap.id,
    metadata: {
      snapshotCode: created.snap.snapshotCode,
      productId: created.snap.productId,
      environment: created.snap.environment,
      warnings: validationWarnings,
    },
  });

  return {
    ok: true as const,
    snapshotId: created.snap.id,
    snapshotCode: created.snap.snapshotCode,
    sourceDocumentId: created.doc.id,
    snapshotStatus: created.snap.snapshotStatus,
    warnings: validationWarnings,
  };
}

/**
 * 9.6 PublishFfsSnapshot (DT-22)
 * Khusus Admin / Reviewer. Atomik + immutability guard setelah PUBLISHED.
 */
export async function publishFfsSnapshot(params: {
  snapshotId: string;
  actorUserId: string;
  allowPartialPublication?: boolean;
  approvalNote?: string;
  now?: Date;
}) {
  const now = params.now ?? new Date();

  const snap = await prisma.ffsSnapshot.findUnique({
    where: { id: params.snapshotId },
    include: { sourceDocument: true },
  });

  if (!snap) {
    return {
      ok: false as const,
      statusCode: 404,
      reasonCode: "SNAPSHOT_NOT_FOUND",
      message: "Snapshot tidak ditemukan.",
    };
  }

  // Immutability guard: snapshot PUBLISHED tidak dapat diubah in-place
  if (snap.snapshotStatus === "PUBLISHED") {
    return {
      ok: false as const,
      statusCode: 409,
      reasonCode: "SNAPSHOT_IMMUTABLE",
      message:
        "Snapshot yang sudah dipublikasikan bersifat immutable. Buat versi snapshot baru dengan supersedesSnapshotId untuk koreksi.",
    };
  }

  if (snap.snapshotStatus === "REJECTED" || snap.snapshotStatus === "ARCHIVED") {
    return {
      ok: false as const,
      statusCode: 409,
      reasonCode: "INVALID_SNAPSHOT_STATUS",
      message: `Snapshot berstatus ${snap.snapshotStatus} tidak dapat dipublikasikan.`,
    };
  }

  if (snap.sourceDocument.documentStatus !== "ACCEPTED") {
    return {
      ok: false as const,
      statusCode: 400,
      reasonCode: "SOURCE_DOCUMENT_NOT_ACCEPTED",
      message: "Dokumen sumber wajib berstatus ACCEPTED sebelum snapshot dipublikasikan.",
    };
  }

  if (!snap.sourceDocument.sourceUrl && !snap.sourceDocument.storageObjectKey) {
    return {
      ok: false as const,
      statusCode: 400,
      reasonCode: "SOURCE_REFERENCE_MISSING",
      message: "Dokumen sumber wajib memiliki sourceUrl atau storageObjectKey.",
    };
  }

  if (snap.qualityStatus === "PARTIAL" && !params.allowPartialPublication) {
    return {
      ok: false as const,
      statusCode: 400,
      reasonCode: "PARTIAL_APPROVAL_REQUIRED",
      message:
        "Snapshot berstatus PARTIAL memerlukan persetujuan eksplisit (allowPartialPublication: true).",
    };
  }

  const published = await prisma.ffsSnapshot.update({
    where: { id: snap.id },
    data: {
      snapshotStatus: "PUBLISHED",
      publishedAt: now,
      approvedBy: params.actorUserId,
      approvedAt: now,
    },
  });

  await recordAuditLog({
    eventType: "FFS_SNAPSHOT_PUBLISHED",
    moduleCode: "PB-22",
    actorUserId: params.actorUserId,
    actorType: "ADMIN",
    targetEntity: "ffs_snapshots",
    targetId: published.id,
    metadata: {
      snapshotCode: published.snapshotCode,
      productId: published.productId,
      snapshotVersion: published.snapshotVersion,
      supersedesSnapshotId: published.supersedesSnapshotId,
      qualityStatus: published.qualityStatus,
      environment: published.environment,
      approvalNote: params.approvalNote ?? null,
    },
  });

  return {
    ok: true as const,
    snapshotId: published.id,
    snapshotCode: published.snapshotCode,
    snapshotStatus: published.snapshotStatus,
    publishedAt: published.publishedAt?.toISOString() ?? now.toISOString(),
  };
}

/**
 * 9.7 GetPublishedFfsDataForAnalysis (DT-22)
 * Service-to-service contract untuk PB-23. Hanya menyajikan fakta terstruktur, tanpa perhitungan analisis.
 */
export async function getPublishedFfsDataForAnalysis(params: {
  productId: string;
  snapshotId?: string;
  environment?: FfsEnvironment;
  now?: Date;
}): Promise<
  | { ok: true; data: PublishedFfsAnalysisInputDTO }
  | { ok: false; reasonCode: string; message: string }
> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveFfsEnvironment();

  const snap = await prisma.ffsSnapshot.findFirst({
    where: {
      productId: params.productId,
      environment,
      snapshotStatus: "PUBLISHED",
      ...(params.snapshotId ? { id: params.snapshotId } : {}),
    },
    include: {
      sourceDocument: true,
      metricValues: { orderBy: [{ displayOrder: "asc" }, { metricCode: "asc" }] },
      assetAllocations: { orderBy: { displayOrder: "asc" } },
      topHoldings: { orderBy: { rankPosition: "asc" } },
    },
    orderBy: [{ dataAsOf: "desc" }, { snapshotVersion: "desc" }],
  });

  if (!snap || !snap.publishedAt) {
    return {
      ok: false,
      reasonCode: "NO_PUBLISHED_SNAPSHOT",
      message: "Tidak ada snapshot FFS yang dipublikasikan untuk produk ini.",
    };
  }

  const { freshnessStatus } = computeFreshness(snap.dataAsOf, now);

  return {
    ok: true,
    data: {
      schemaVersion: FFS_EXPLORER_SCHEMA_VERSION,
      snapshotId: snap.id,
      snapshotCode: snap.snapshotCode,
      productId: snap.productId,
      dataAsOf: snap.dataAsOf.toISOString(),
      publishedAt: snap.publishedAt.toISOString(),
      qualityStatus: snap.qualityStatus,
      freshnessStatus,
      environment: snap.environment,
      sourceDocument: {
        id: snap.sourceDocument.id,
        sourceType: snap.sourceDocument.sourceType,
        sourceName: snap.sourceDocument.sourceName,
        documentTitle: snap.sourceDocument.documentTitle,
      },
      metrics: snap.metricValues.map((m) => ({
        id: m.id,
        metricCode: m.metricCode,
        valueNumeric: toDecimalNumber(m.valueNumeric),
        valueText: m.valueText,
        unitCode: m.unitCode,
        currencyCode: m.currencyCode,
        periodLabel: m.periodLabel,
        componentStatus: m.componentStatus,
        sourcePageNumber: m.sourcePageNumber,
        sourceNote: m.sourceNote,
        displayOrder: m.displayOrder,
      })),
      allocations: snap.assetAllocations.map((a) => ({
        id: a.id,
        categoryCode: a.categoryCode,
        categoryLabelSource: a.categoryLabelSource,
        weightPercentage: toDecimalNumber(a.weightPercentage),
        marketValueAmount: toDecimalNumber(a.marketValueAmount),
        currencyCode: a.currencyCode,
        sourcePageNumber: a.sourcePageNumber,
        displayOrder: a.displayOrder,
      })),
      topHoldings: snap.topHoldings.map((h) => ({
        id: h.id,
        rankPosition: h.rankPosition,
        holdingName: h.holdingName,
        instrumentIdentifier: h.instrumentIdentifier,
        holdingType: h.holdingType,
        portfolioWeightPercentage: toDecimalNumber(h.portfolioWeightPercentage),
        marketValueAmount: toDecimalNumber(h.marketValueAmount),
        currencyCode: h.currencyCode,
        sectorLabel: h.sectorLabel,
        countryCode: h.countryCode,
        sourcePageNumber: h.sourcePageNumber,
      })),
    },
  };
}

/**
 * Mengambil konteks awal lengkap halaman FFS Explorer untuk user terautentikasi.
 */
export async function getFfsExplorerUserContext(params: {
  user: { id: string; fullName: string; role: string };
  productId?: string;
  snapshotId?: string;
  environment?: FfsEnvironment;
  now?: Date;
}): Promise<
  | FfsExplorerContextResponseDTO
  | { ok: false; statusCode: number; reasonCode: string; message: string }
> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveFfsEnvironment();
  const subEnv = toSubEnvironment(environment);

  if (environment === "DEMO") {
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });
  }

  const [evalRes, sessCheck, catalogProducts] = await Promise.all([
    evaluateFfsLabAccess({ userId: params.user.id, environment: subEnv, now }),
    validateActiveFfsLabSession({
      userId: params.user.id,
      environment,
      touchActivity: true,
      now,
    }),
    resolveFfsProductCatalog(environment),
  ]);

  const productRefs =
    catalogProducts.length > 0
      ? catalogProducts.map(toExplorerProductRef)
      : FFS_EXPLORER_PRODUCT_REFS;

  const findProductByIdOrLegacy = async (rawId: string | undefined) => {
    if (!rawId) return undefined;
    const resolved = await resolveFfsProductById(rawId, environment);
    return resolved?.isActive ? resolved : undefined;
  };

  const paramProduct = await findProductByIdOrLegacy(params.productId);
  const sessionProduct = sessCheck.ok
    ? await findProductByIdOrLegacy(sessCheck.session.productId)
    : undefined;

  const selectedProductId =
    paramProduct?.id ??
    sessionProduct?.id ??
    productRefs[0]?.id ??
    "prod-sim-rdpt-samudra";

  // Jika tidak ada sesi PB-21 aktif, data FFS tidak dikembalikan (AC-01/33)
  if (!sessCheck.ok) {
    return {
      ok: true,
      isDemoMode: environment !== "LIVE",
      environment,
      user: {
        id: params.user.id,
        fullName: params.user.fullName,
        role: params.user.role,
        packageName: evalRes.packageName || "Free",
      },
      session: null,
      products: productRefs,
      selectedProductId,
      snapshots: [],
      hiddenNonPublishedCount: 0,
      initialSnapshotDetail: null,
    };
  }

  const listRes = await listPublishedFfsSnapshots({
    userId: params.user.id,
    productId: selectedProductId,
    environment,
    skipSessionCheck: true,
    now,
  });

  if (!listRes.ok) {
    return listRes;
  }

  let initialSnapshotDetail: FfsSnapshotDetailDTO | null = null;
  const targetSnapshotId =
    params.snapshotId && listRes.snapshots.some((s) => s.id === params.snapshotId)
      ? params.snapshotId
      : listRes.snapshots[0]?.id;

  if (targetSnapshotId) {
    const detailRes = await getFfsExplorerSnapshot({
      userId: params.user.id,
      snapshotId: targetSnapshotId,
      productId: selectedProductId,
      environment,
      skipSessionCheck: true,
      now,
    });
    if (detailRes.ok) {
      initialSnapshotDetail = detailRes.detail;
    }
  }

  return {
    ok: true,
    isDemoMode: environment !== "LIVE",
    environment,
    user: {
      id: params.user.id,
      fullName: params.user.fullName,
      role: params.user.role,
      packageName: evalRes.packageName || "Plus",
    },
    session: sessCheck.session,
    products: productRefs,
    selectedProductId,
    snapshots: listRes.snapshots,
    hiddenNonPublishedCount: listRes.hiddenNonPublishedCount,
    initialSnapshotDetail,
  };
}
