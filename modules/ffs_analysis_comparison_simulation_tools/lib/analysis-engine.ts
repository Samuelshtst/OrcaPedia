import crypto from "crypto";
import type {
  DcaPointStatus,
  DcaSimulationMode,
  DcaSimulationStatus,
  FfsAnalysisRunStatus,
  FfsAnalysisSourceQuality,
  FfsEnvironment,
  FfsMetricCalculationStatus,
  SonarScenarioType,
  SubscriptionEnvironment,
  UserRole,
} from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { recordAuditLog } from "@/shared/lib/audit";
import { getActiveSubscriptionEnvironment } from "@/modules/subscription_activation_lifecycle_management/lib/lifecycle-engine";
import { evaluateFfsLabAccess } from "@/modules/ffs_lab_access_management/lib/access-engine";
import { validateActiveFfsLabSession } from "@/modules/ffs_explorer_interactive_breakdown/lib/explorer-engine";
import {
  FFS_EXPLORER_PRODUCT_REFS,
  findFfsProductRefById,
} from "@/modules/ffs_explorer_interactive_breakdown/data/product-catalog-ref";
import {
  ensureDemoFfsDataSeeded,
  resolveFfsProductById,
  resolveFfsProductCatalog,
  toExplorerProductRef,
} from "@/modules/ffs_explorer_interactive_breakdown/lib/demo-ffs-bootstrap";
import {
  CURATED_MONTHLY_RADAR_ITEMS,
  CURATED_SONAR_MARKET_PULSE,
} from "../data/sonar-insights";
import type {
  CreateDcaSimulationInput,
  CreateSonarScenarioInput,
  IngestNavDatasetInput,
} from "../schemas/ffs-analysis";
import type {
  ComparisonProductColumnDTO,
  DcaSimulationPointDTO,
  DcaSimulationResultDTO,
  FfsAnalysisContextResponseDTO,
  FfsAnalysisProductCatalogDTO,
  FfsComparisonRunResultDTO,
  HistoricalTrackingRowDTO,
  HistoricalTrackingRunResultDTO,
  NavSeriesPointDTO,
  PerformanceRiskMetricDTO,
  PerformanceRiskRunResultDTO,
  RunHistoryItemDTO,
  SonarMarketPulseItemDTO,
  SonarScenarioComponentResultDTO,
  SonarScenarioResultDTO,
  ToolAccessEntitlementDTO,
} from "../types/ffs-analysis";

export const FORMULA_VERSION_PERF = "PERF-1.0";
export const FORMULA_VERSION_CMP = "CMP-1.0";
export const FORMULA_VERSION_TRK = "TRK-1.0";
export const FORMULA_VERSION_DCA = "DCA-1.0";
export const FORMULA_VERSION_SONAR = "SONAR-1.0";
export const VALUATION_POLICY_CODE = "NEXT_EXCHANGE_DAY_MAX_5D";
export const VALUATION_POLICY_LABEL =
  "Jika jadwal jatuh di hari tanpa NAB, dipakai NAB hari bursa berikutnya (maks. 5 hari kalender).";
export const DCA_FEE_DISCLOSURE =
  "Biaya tidak disertakan — data biaya produk belum tersedia/terverifikasi.";
export const STANDARD_DISCLAIMER =
  "Kinerja masa lalu tidak menjamin kinerja masa depan. Hasil ini bersifat historis/hipotetis dan edukatif — bukan rekomendasi membeli, menjual, atau memilih produk.";
export const DEMO_DATA_AS_OF = "2026-11-30";
export const MIN_OBSERVATIONS_FOR_PERF = 20;
export const MIN_DAYS_FOR_ANNUALIZED = 365;
export const ILLUSTRATIVE_SONAR_BASE_IDR = 10_000_000;

const DAY_MS = 86_400_000;
const MONTH_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function toFfsEnv(env: SubscriptionEnvironment): FfsEnvironment {
  if (env === "LIVE") return "LIVE";
  if (env === "SANDBOX") return "SANDBOX";
  return "DEMO";
}

function toSubEnv(env: FfsEnvironment): SubscriptionEnvironment {
  if (env === "LIVE") return "LIVE";
  if (env === "SANDBOX") return "SANDBOX";
  return "DEMO";
}

export function getActiveAnalysisEnvironment(): FfsEnvironment {
  return toFfsEnv(getActiveSubscriptionEnvironment());
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function parseUtcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

function formatDateId(iso: string): string {
  const d = parseUtcDate(iso);
  return `${d.getUTCDate()} ${MONTH_ID[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function formatNumId(val: number, decimals = 2): string {
  return val.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatPctId(ratio: number, decimals = 2): string {
  const sign = ratio < 0 ? "−" : "";
  return `${sign}${formatNumId(Math.abs(ratio * 100), decimals)}%`;
}

function formatRpId(val: number): string {
  const sign = val < 0 ? "−" : "";
  return `${sign}Rp${Math.abs(Math.round(val)).toLocaleString("id-ID")}`;
}

function computeFingerprint(payload: unknown): string {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex")
    .slice(0, 16);
}

function toNumberOrNull(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function classifyAllocationBuckets(
  allocations: Array<{ categoryCode: string; categoryLabelSource: string; weightPercentage: unknown }>
): { equity: number; bond: number; cash: number } {
  let equity = 0;
  let bond = 0;
  let cash = 0;
  for (const a of allocations) {
    const w = toNumberOrNull(a.weightPercentage) ?? 0;
    const code = `${a.categoryCode} ${a.categoryLabelSource}`.toUpperCase();
    if (code.includes("EQUITY") || code.includes("SAHAM") || code.includes("STOCK")) {
      equity += w;
    } else if (
      code.includes("BOND") ||
      code.includes("OBLIGASI") ||
      code.includes("SBN") ||
      code.includes("SUKUK") ||
      code.includes("FIXED")
    ) {
      bond += w;
    } else {
      cash += w;
    }
  }
  return {
    equity: Math.round(equity * 100) / 100,
    bond: Math.round(bond * 100) / 100,
    cash: Math.round(cash * 100) / 100,
  };
}

/**
 * 9.1 EvaluateFfsLabToolAccess — Delegasi ke PB-21 & PB-15 server-side (DT-23 §9.1).
 */
export async function evaluateFfsLabToolAccess(params: {
  userId: string;
  environment?: FfsEnvironment;
  touchActivity?: boolean;
  now?: Date;
}): Promise<ToolAccessEntitlementDTO> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveAnalysisEnvironment();
  const subEnv = toSubEnv(environment);

  const [accessEval, sessionCheck] = await Promise.all([
    evaluateFfsLabAccess({ userId: params.userId, environment: subEnv, now }),
    validateActiveFfsLabSession({
      userId: params.userId,
      environment,
      touchActivity: params.touchActivity ?? false,
      now,
    }),
  ]);

  let advancedSimulationAllowed = false;
  let sonarPremiumInsightAllowed = false;

  if (accessEval.packageVersionId) {
    const benefits = await prisma.subscriptionPackageBenefit.findMany({
      where: {
        packageVersionId: accessEval.packageVersionId,
        benefitCode: { in: ["ADVANCED_SIMULATION", "SONAR_PREMIUM_INSIGHT"] },
      },
      select: { benefitCode: true, accessMode: true },
    });

    for (const b of benefits) {
      if (b.benefitCode === "ADVANCED_SIMULATION" && b.accessMode === "FULL") {
        advancedSimulationAllowed = true;
      }
      if (b.benefitCode === "SONAR_PREMIUM_INSIGHT" && b.accessMode === "FULL") {
        sonarPremiumInsightAllowed = true;
      }
    }
  }

  if (!sessionCheck.ok) {
    return {
      allowed: false,
      reasonCode: sessionCheck.reasonCode,
      message: sessionCheck.message,
      packageCode: accessEval.packageCode ?? "FREE",
      packageName: accessEval.packageName,
      ffsLabAccessMode: accessEval.accessMode,
      advancedSimulationAllowed,
      sonarPremiumInsightAllowed,
      session: null,
    };
  }

  const sessionProd = await resolveFfsProductById(
    sessionCheck.session.productId,
    environment
  );

  return {
    allowed: true,
    reasonCode: "ACCESS_GRANTED",
    message: "Sesi Orca FFS Lab aktif dan terverifikasi.",
    packageCode: accessEval.packageCode ?? "FREE",
    packageName: accessEval.packageName,
    ffsLabAccessMode: accessEval.accessMode,
    advancedSimulationAllowed,
    sonarPremiumInsightAllowed,
    session: {
      id: sessionCheck.session.id,
      sessionNumber: sessionCheck.session.sessionNumber,
      productId: sessionProd?.id ?? sessionCheck.session.productId,
      productName: sessionProd?.name ?? sessionCheck.session.productId,
      sessionStatus: "ACTIVE",
      idleRemainingSeconds: sessionCheck.session.idleRemainingSeconds,
      quotaRemaining: accessEval.sessionsRemaining,
      quotaLimit: accessEval.limitValue,
    },
  };
}

/**
 * 9.3 QueryHistoricalNavSeries — Hanya mengambil VERIFIED pada environment target (DT-23 §9.3).
 */
export async function queryHistoricalNavSeries(params: {
  productId: string;
  startDate?: string;
  endDate?: string;
  environment: FfsEnvironment;
  simulatePartialGap?: boolean;
}): Promise<{
  points: NavSeriesPointDTO[];
  sourceId: string;
  datasetVersion: string;
  earliestAvailableDate: string | null;
  latestAvailableDate: string | null;
  maxGapCalendarDays: number;
  hasPartialGap: boolean;
}> {
  const [bounds, rows] = await Promise.all([
    prisma.fundNavObservation.aggregate({
      where: {
        productId: params.productId,
        environment: params.environment,
        verificationStatus: "VERIFIED",
      },
      _min: { navDate: true },
      _max: { navDate: true },
    }),
    prisma.fundNavObservation.findMany({
      where: {
        productId: params.productId,
        environment: params.environment,
        verificationStatus: "VERIFIED",
        ...(params.startDate || params.endDate
          ? {
              navDate: {
                ...(params.startDate ? { gte: parseUtcDate(params.startDate) } : {}),
                ...(params.endDate ? { lte: parseUtcDate(params.endDate) } : {}),
              },
            }
          : {}),
      },
      orderBy: { navDate: "asc" },
      select: {
        id: true,
        navDate: true,
        navPerUnit: true,
        sourceId: true,
        datasetVersion: true,
      },
    }),
  ]);

  let points: NavSeriesPointDTO[] = rows.map((r) => ({
    date: toIsoDate(r.navDate),
    navPerUnit: Number(r.navPerUnit),
    observationId: r.id,
  }));

  let simulatedGap = false;
  if (
    params.simulatePartialGap &&
    params.environment === "DEMO" &&
    points.length > 40
  ) {
    const mid = Math.floor(points.length / 2);
    points = [...points.slice(0, mid), ...points.slice(mid + 14)];
    simulatedGap = true;
  }

  let maxGapCalendarDays = 0;
  for (let i = 1; i < points.length; i++) {
    const diffDays = Math.round(
      (parseUtcDate(points[i].date).getTime() -
        parseUtcDate(points[i - 1].date).getTime()) /
        DAY_MS
    );
    if (diffDays > maxGapCalendarDays) {
      maxGapCalendarDays = diffDays;
    }
  }

  return {
    points,
    sourceId: rows[0]?.sourceId ?? "SIM-NAV-DEMO",
    datasetVersion: rows[0]?.datasetVersion ?? "NONE",
    earliestAvailableDate: bounds._min.navDate
      ? toIsoDate(bounds._min.navDate)
      : null,
    latestAvailableDate: bounds._max.navDate
      ? toIsoDate(bounds._max.navDate)
      : null,
    maxGapCalendarDays,
    hasPartialGap: simulatedGap || maxGapCalendarDays > 10,
  };
}

function computeSeriesMetrics(points: NavSeriesPointDTO[]): {
  cumReturn: number;
  elapsedDays: number;
  annReturn: number | null;
  volatility: number;
  maxDrawdown: number;
  peak: NavSeriesPointDTO;
  trough: NavSeriesPointDTO;
} {
  const first = points[0];
  const last = points[points.length - 1];
  const cumReturn = last.navPerUnit / first.navPerUnit - 1;
  const elapsedDays = Math.round(
    (parseUtcDate(last.date).getTime() - parseUtcDate(first.date).getTime()) /
      DAY_MS
  );
  const annReturn =
    elapsedDays >= MIN_DAYS_FOR_ANNUALIZED
      ? Math.pow(1 + cumReturn, 365 / elapsedDays) - 1
      : null;

  const dailyReturns: number[] = [];
  for (let i = 1; i < points.length; i++) {
    dailyReturns.push(points[i].navPerUnit / points[i - 1].navPerUnit - 1);
  }
  const mean =
    dailyReturns.reduce((acc, v) => acc + v, 0) / dailyReturns.length;
  const variance =
    dailyReturns.reduce((acc, v) => acc + (v - mean) ** 2, 0) /
    Math.max(1, dailyReturns.length - 1);
  const volatility = Math.sqrt(variance) * Math.sqrt(252);

  let runningPeak = points[0];
  let maxDrawdown = 0;
  let peak = points[0];
  let trough = points[0];
  for (const pt of points) {
    if (pt.navPerUnit > runningPeak.navPerUnit) {
      runningPeak = pt;
    }
    const dd = pt.navPerUnit / runningPeak.navPerUnit - 1;
    if (dd < maxDrawdown) {
      maxDrawdown = dd;
      peak = runningPeak;
      trough = pt;
    }
  }

  return {
    cumReturn,
    elapsedDays,
    annReturn,
    volatility,
    maxDrawdown,
    peak,
    trough,
  };
}

/**
 * 9.4 CreateFfsAnalysisRun — Performance Analyzer & Risk Indicator (DT-23 §9.4).
 */
export async function createPerformanceRiskRun(params: {
  userId: string;
  toolCode: "PERFORMANCE_ANALYZER" | "RISK_INDICATOR";
  productId: string;
  periodStart: string;
  periodEnd: string;
  simulatePartialGap?: boolean;
  idempotencyKey?: string;
  environment?: FfsEnvironment;
  now?: Date;
}): Promise<
  | { ok: true; result: PerformanceRiskRunResultDTO }
  | { ok: false; statusCode: number; reasonCode: string; message: string }
> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveAnalysisEnvironment();

  const entitlement = await evaluateFfsLabToolAccess({
    userId: params.userId,
    environment,
    touchActivity: true,
    now,
  });
  if (!entitlement.allowed || !entitlement.session) {
    return {
      ok: false,
      statusCode: 403,
      reasonCode: entitlement.reasonCode,
      message: entitlement.message,
    };
  }

  if (environment === "DEMO") {
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });
  }

  const product = await resolveFfsProductById(params.productId, environment);
  if (!product) {
    return {
      ok: false,
      statusCode: 404,
      reasonCode: "PRODUCT_NOT_FOUND",
      message: "Produk reksa dana tidak ditemukan pada katalog.",
    };
  }
  const canonicalProductId = product.id;
  params = { ...params, productId: canonicalProductId };

  if (params.periodStart >= params.periodEnd) {
    return {
      ok: false,
      statusCode: 400,
      reasonCode: "INVALID_PERIOD_RANGE",
      message: "Tanggal awal harus lebih awal dari tanggal akhir.",
    };
  }

  const idempotencyKey =
    params.idempotencyKey?.trim() ||
    `perf:${params.userId}:${params.productId}:${params.periodStart}:${params.periodEnd}:${params.simulatePartialGap ? "gap" : "norm"}:${Date.now()}`;

  // Idempotency check
  const existing = await prisma.ffsAnalysisRun.findUnique({
    where: {
      userId_idempotencyKey: {
        userId: params.userId,
        idempotencyKey,
      },
    },
    include: { metricResults: true },
  });

  if (existing) {
    const navData = await queryHistoricalNavSeries({
      productId: params.productId,
      startDate: params.periodStart,
      endDate: params.periodEnd,
      environment,
      simulatePartialGap: params.simulatePartialGap,
    });
    const rebuilt = buildPerformanceResultFromPersisted(
      existing,
      product.name,
      product.category,
      navData.points,
      navData.sourceId,
      navData.datasetVersion,
      navData.maxGapCalendarDays,
      true
    );
    return { ok: true, result: rebuilt };
  }

  const navData = await queryHistoricalNavSeries({
    productId: params.productId,
    startDate: params.periodStart,
    endDate: params.periodEnd,
    environment,
    simulatePartialGap: params.simulatePartialGap,
  });

  const latestSnapshot = await prisma.ffsSnapshot.findFirst({
    where: {
      productId: params.productId,
      environment,
      snapshotStatus: "PUBLISHED",
    },
    orderBy: [{ dataAsOf: "desc" }, { snapshotVersion: "desc" }],
    select: { id: true, dataAsOf: true, qualityStatus: true },
  });

  const fingerprint = computeFingerprint({
    toolCode: params.toolCode,
    productId: params.productId,
    periodStart: params.periodStart,
    periodEnd: params.periodEnd,
    datasetVersion: navData.datasetVersion,
    observationCount: navData.points.length,
    formulaVersion: FORMULA_VERSION_PERF,
    environment,
    simulatePartialGap: !!params.simulatePartialGap,
  });

  const notes: string[] = [];
  let runStatus: FfsAnalysisRunStatus = "COMPLETED";
  let sourceQualityStatus: FfsAnalysisSourceQuality = "COMPLETE";
  let failureReasonCode: string | null = null;
  let failureMessage: string | null = null;

  const metricRowsToInsert: Array<{
    productId: string;
    metricCode: string;
    periodCode: string;
    valueNumeric: number | null;
    valueText: string | null;
    unitCode: string | null;
    calculationStatus: FfsMetricCalculationStatus;
    formulaVersion: string;
    methodologyDetails: object;
    inputReferenceHash: string;
  }> = [];

  const metricsDto: PerformanceRiskMetricDTO[] = [];
  let peakPoint: NavSeriesPointDTO | null = null;
  let troughPoint: NavSeriesPointDTO | null = null;

  const baseSourceRows = [
    { label: "Produk", value: product.name },
    {
      label: "Periode",
      value: `${formatDateId(params.periodStart)} – ${formatDateId(params.periodEnd)}`,
    },
    { label: "Jumlah observasi", value: `${navData.points.length} hari bursa` },
    { label: "Sumber", value: `${navData.sourceId} (${navData.datasetVersion})` },
    { label: "Environment", value: environment },
    { label: "Versi formula", value: FORMULA_VERSION_PERF },
  ];

  if (navData.points.length < MIN_OBSERVATIONS_FOR_PERF) {
    runStatus = "NOT_CALCULABLE";
    sourceQualityStatus = navData.earliestAvailableDate ? "PARTIAL" : "UNVERIFIED";
    failureReasonCode = navData.earliestAvailableDate
      ? "INSUFFICIENT_OBSERVATIONS"
      : "NO_HISTORICAL_NAV_SERIES";
    failureMessage = navData.earliestAvailableDate
      ? `Hanya ${navData.points.length} observasi pada periode ini (minimum ${MIN_OBSERVATIONS_FOR_PERF}). Sistem tidak mengisi nilai yang hilang.`
      : "Seri NAB historis produk ini belum tersedia. Hanya snapshot FFS yang ada, dan snapshot bukan deret harga harian.";
  } else {
    const calc = computeSeriesMetrics(navData.points);
    peakPoint = calc.peak;
    troughPoint = calc.trough;

    if (navData.hasPartialGap) {
      runStatus = "PARTIAL";
      sourceQualityStatus = "PARTIAL";
      notes.push(
        `Terdapat jeda ${navData.maxGapCalendarDays} hari kalender antar-observasi. Angka dihitung dari data yang tersedia tanpa pengisian nol atau interpolasi.`
      );
    }

    const first = navData.points[0];
    const last = navData.points[navData.points.length - 1];

    // 1. Cumulative Return
    metricsDto.push({
      metricCode: "CUMULATIVE_RETURN",
      label: "Return kumulatif",
      valueNumeric: Math.round(calc.cumReturn * 1_000_000) / 1_000_000,
      formattedValue: formatPctId(calc.cumReturn),
      subLabel: `${formatDateId(first.date)} – ${formatDateId(last.date)}`,
      unitCode: "PERCENT",
      calculationStatus: navData.hasPartialGap ? "PARTIAL" : "CALCULATED",
      reasonMessage: null,
      methodology: {
        title: "Return kumulatif",
        formulaVersion: FORMULA_VERSION_PERF,
        methodologyCode: "CUMULATIVE_RETURN_SIMPLE",
        formulaDescription:
          "(NAB akhir ÷ NAB awal) − 1, dibulatkan 2 desimal. Tanpa distribusi/biaya karena data belum disetujui.",
        inputFingerprint: fingerprint,
        rows: [
          {
            label: "NAB awal",
            value: `${formatNumId(first.navPerUnit)} (${formatDateId(first.date)})`,
          },
          {
            label: "NAB akhir",
            value: `${formatNumId(last.navPerUnit)} (${formatDateId(last.date)})`,
          },
          ...baseSourceRows,
        ],
      },
    });

    // 2. Annualized Return
    const annReason =
      calc.annReturn === null
        ? `Periode ${calc.elapsedDays} hari kurang dari ${MIN_DAYS_FOR_ANNUALIZED} hari minimum annualisasi.`
        : null;
    metricsDto.push({
      metricCode: "ANNUALIZED_RETURN",
      label: "Return tahunan",
      valueNumeric:
        calc.annReturn !== null
          ? Math.round(calc.annReturn * 1_000_000) / 1_000_000
          : null,
      formattedValue: calc.annReturn !== null ? formatPctId(calc.annReturn) : null,
      subLabel: "Annualisasi 365 hari",
      unitCode: "PERCENT",
      calculationStatus:
        calc.annReturn === null
          ? "NOT_CALCULABLE"
          : navData.hasPartialGap
            ? "PARTIAL"
            : "CALCULATED",
      reasonMessage: annReason,
      methodology: {
        title: "Return tahunan (annualized)",
        formulaVersion: FORMULA_VERSION_PERF,
        methodologyCode: "ANNUALIZED_RETURN_365",
        formulaDescription:
          "(1 + return kumulatif)^(365 ÷ hari) − 1. Hanya dihitung bila periode ≥ 365 hari.",
        inputFingerprint: fingerprint,
        rows: [
          { label: "Durasi", value: `${calc.elapsedDays} hari` },
          { label: "Konvensi", value: "365 hari" },
          ...baseSourceRows,
        ],
      },
    });

    // 3. Volatility
    metricsDto.push({
      metricCode: "VOLATILITY",
      label: "Volatilitas",
      valueNumeric: Math.round(calc.volatility * 1_000_000) / 1_000_000,
      formattedValue: formatPctId(calc.volatility),
      subLabel: "Tahunan, harian × √252",
      unitCode: "PERCENT",
      calculationStatus: navData.hasPartialGap ? "PARTIAL" : "CALCULATED",
      reasonMessage: null,
      methodology: {
        title: "Volatilitas",
        formulaVersion: FORMULA_VERSION_PERF,
        methodologyCode: "VOLATILITY_DAILY_SAMPLE_SQRT252",
        formulaDescription:
          "Simpangan baku sampel return harian sederhana × √252.",
        inputFingerprint: fingerprint,
        rows: [
          { label: "Return", value: "Harian sederhana" },
          { label: "Sampling", value: `Harian, n = ${navData.points.length - 1}` },
          { label: "Faktor annualisasi", value: "√252" },
          ...baseSourceRows,
        ],
      },
    });

    // 4. Max Drawdown
    metricsDto.push({
      metricCode: "MAX_DRAWDOWN",
      label: "Maximum drawdown",
      valueNumeric: Math.round(calc.maxDrawdown * 1_000_000) / 1_000_000,
      formattedValue: formatPctId(calc.maxDrawdown),
      subLabel: `${formatDateId(calc.peak.date)} → ${formatDateId(calc.trough.date)}`,
      unitCode: "PERCENT",
      calculationStatus: navData.hasPartialGap ? "PARTIAL" : "CALCULATED",
      reasonMessage: null,
      methodology: {
        title: "Maximum drawdown",
        formulaVersion: FORMULA_VERSION_PERF,
        methodologyCode: "MAX_DRAWDOWN_PEAK_TO_TROUGH",
        formulaDescription:
          "Penurunan terbesar NAB dari puncak sebelumnya, mengikuti urutan tanggal observasi.",
        inputFingerprint: fingerprint,
        rows: [
          {
            label: "Puncak",
            value: `${formatNumId(calc.peak.navPerUnit)} (${formatDateId(calc.peak.date)})`,
          },
          {
            label: "Lembah",
            value: `${formatNumId(calc.trough.navPerUnit)} (${formatDateId(calc.trough.date)})`,
          },
          ...baseSourceRows,
        ],
      },
    });

    // 5. Sharpe Ratio — ALWAYS NOT_CALCULABLE on baseline (AC-13 / DT-23 §14)
    metricsDto.push({
      metricCode: "SHARPE_RATIO",
      label: "Risk-adjusted (Sharpe)",
      valueNumeric: null,
      formattedValue: null,
      subLabel: "Memerlukan seri risk-free",
      unitCode: "RATIO",
      calculationStatus: "NOT_CALCULABLE",
      reasonMessage:
        "Seri suku bunga bebas risiko yang disetujui belum tersedia. Tidak memakai angka bawaan.",
      methodology: {
        title: "Risk-adjusted return (Sharpe)",
        formulaVersion: FORMULA_VERSION_PERF,
        methodologyCode: "SHARPE_RATIO_UNAVAILABLE",
        formulaDescription:
          "Tidak memakai angka default tersembunyi. Membutuhkan seri suku bunga bebas risiko terverifikasi yang selaras periode.",
        inputFingerprint: fingerprint,
        rows: [
          { label: "Status", value: "NOT_CALCULABLE" },
          { label: "Input dibutuhkan", value: "Seri suku bunga bebas risiko" },
          { label: "Ketersediaan", value: "Belum disetujui / belum tersedia" },
        ],
      },
    });

    for (const m of metricsDto) {
      metricRowsToInsert.push({
        productId: params.productId,
        metricCode: m.metricCode,
        periodCode: `${params.periodStart}_${params.periodEnd}`,
        valueNumeric: m.valueNumeric,
        valueText: m.reasonMessage,
        unitCode: m.unitCode,
        calculationStatus: m.calculationStatus,
        formulaVersion: FORMULA_VERSION_PERF,
        methodologyDetails: {
          label: m.label,
          subLabel: m.subLabel,
          formattedValue: m.formattedValue,
          methodology: m.methodology,
        },
        inputReferenceHash: fingerprint,
      });
    }
  }

  const created = await prisma.$transaction(async (tx) => {
    const run = await tx.ffsAnalysisRun.create({
      data: {
        userId: params.userId,
        ffsLabSessionId: entitlement.session!.id,
        primaryProductId: params.productId,
        toolCode: params.toolCode,
        runStatus,
        periodStart: parseUtcDate(params.periodStart),
        periodEnd: parseUtcDate(params.periodEnd),
        environment,
        methodologyCode: "PERF_RISK_NAV_V1",
        formulaVersion: FORMULA_VERSION_PERF,
        parameterPayload: {
          schemaVersion: "pb23-perf-v1",
          productId: params.productId,
          periodStart: params.periodStart,
          periodEnd: params.periodEnd,
          simulatePartialGap: !!params.simulatePartialGap,
        },
        inputManifest: {
          sourceId: navData.sourceId,
          datasetVersion: navData.datasetVersion,
          observationCount: navData.points.length,
          maxGapCalendarDays: navData.maxGapCalendarDays,
          environment,
          notes,
          failureMessage,
          peakPoint: peakPoint
            ? {
                date: peakPoint.date,
                navPerUnit: peakPoint.navPerUnit,
                observationId: peakPoint.observationId,
              }
            : null,
          troughPoint: troughPoint
            ? {
                date: troughPoint.date,
                navPerUnit: troughPoint.navPerUnit,
                observationId: troughPoint.observationId,
              }
            : null,
        },
        inputFingerprint: fingerprint,
        idempotencyKey,
        sourceQualityStatus,
        failureReasonCode,
        startedAt: now,
        completedAt: now,
      },
    });

    if (latestSnapshot) {
      await tx.ffsAnalysisRunSnapshot.create({
        data: {
          analysisRunId: run.id,
          snapshotId: latestSnapshot.id,
          productId: params.productId,
          inputRole: "CONTEXT",
          displayOrder: 1,
          dataAsOf: latestSnapshot.dataAsOf,
          sourceQualityStatus: latestSnapshot.qualityStatus,
        },
      });
    }

    if (metricRowsToInsert.length > 0) {
      await tx.ffsAnalysisMetricResult.createMany({
        data: metricRowsToInsert.map((m) => ({
          analysisRunId: run.id,
          ...m,
        })),
      });
    }

    return run;
  });

  await recordAuditLog({
    eventType: "FFS_ANALYSIS_RUN_CREATED",
    moduleCode: "PB-23",
    actorUserId: params.userId,
    targetEntity: "ffs_analysis_runs",
    targetId: created.id,
    metadata: {
      toolCode: params.toolCode,
      runStatus,
      formulaVersion: FORMULA_VERSION_PERF,
      environment,
    },
  });

  return {
    ok: true,
    result: {
      runId: created.id,
      idempotentHit: false,
      toolCode: params.toolCode,
      runStatus,
      sourceQualityStatus,
      environment,
      productId: params.productId,
      productName: product.name,
      productCategory: product.category,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      dataAsOf: navData.latestAvailableDate ?? DEMO_DATA_AS_OF,
      sourceId: navData.sourceId,
      datasetVersion: navData.datasetVersion,
      formulaVersion: FORMULA_VERSION_PERF,
      methodologyCode: "PERF_RISK_NAV_V1",
      inputFingerprint: fingerprint,
      observationCount: navData.points.length,
      maxGapBusinessDays: navData.maxGapCalendarDays,
      failureReasonCode,
      failureMessage,
      notes,
      metrics: metricsDto,
      series: navData.points,
      peakPoint,
      troughPoint,
      disclaimer: STANDARD_DISCLAIMER,
      createdAt: created.createdAt.toISOString(),
    },
  };
}

function buildPerformanceResultFromPersisted(
  run: {
    id: string;
    toolCode: "PERFORMANCE_ANALYZER" | "RISK_INDICATOR" | "FFS_COMPARISON" | "HISTORICAL_FFS_TRACKING";
    runStatus: FfsAnalysisRunStatus;
    sourceQualityStatus: FfsAnalysisSourceQuality;
    environment: FfsEnvironment;
    primaryProductId: string | null;
    periodStart: Date | null;
    periodEnd: Date | null;
    formulaVersion: string;
    methodologyCode: string;
    inputFingerprint: string;
    failureReasonCode: string | null;
    inputManifest: unknown;
    createdAt: Date;
    metricResults: Array<{
      metricCode: string;
      valueNumeric: unknown;
      valueText: string | null;
      unitCode: string | null;
      calculationStatus: FfsMetricCalculationStatus;
      methodologyDetails: unknown;
    }>;
  },
  productName: string,
  productCategory: string,
  series: NavSeriesPointDTO[],
  sourceId: string,
  datasetVersion: string,
  maxGapBusinessDays: number,
  idempotentHit: boolean
): PerformanceRiskRunResultDTO {
  const manifest = (run.inputManifest ?? {}) as Record<string, unknown>;
  const metrics: PerformanceRiskMetricDTO[] = run.metricResults.map((m) => {
    const details = (m.methodologyDetails ?? {}) as Record<string, unknown>;
    return {
      metricCode: m.metricCode,
      label: String(details.label ?? m.metricCode),
      valueNumeric: toNumberOrNull(m.valueNumeric),
      formattedValue:
        typeof details.formattedValue === "string" ? details.formattedValue : null,
      subLabel: String(details.subLabel ?? ""),
      unitCode: m.unitCode,
      calculationStatus: m.calculationStatus,
      reasonMessage: m.valueText,
      methodology: (details.methodology as PerformanceRiskMetricDTO["methodology"]) ?? {
        title: m.metricCode,
        formulaVersion: run.formulaVersion,
        methodologyCode: run.methodologyCode,
        formulaDescription: "",
        rows: [],
      },
    };
  });

  return {
    runId: run.id,
    idempotentHit,
    toolCode: run.toolCode,
    runStatus: run.runStatus,
    sourceQualityStatus: run.sourceQualityStatus,
    environment: run.environment,
    productId: run.primaryProductId ?? "",
    productName,
    productCategory,
    periodStart: run.periodStart ? toIsoDate(run.periodStart) : "",
    periodEnd: run.periodEnd ? toIsoDate(run.periodEnd) : "",
    dataAsOf: series[series.length - 1]?.date ?? DEMO_DATA_AS_OF,
    sourceId,
    datasetVersion,
    formulaVersion: run.formulaVersion,
    methodologyCode: run.methodologyCode,
    inputFingerprint: run.inputFingerprint,
    observationCount: series.length,
    maxGapBusinessDays,
    failureReasonCode: run.failureReasonCode,
    failureMessage:
      typeof manifest.failureMessage === "string" ? manifest.failureMessage : null,
    notes: Array.isArray(manifest.notes) ? (manifest.notes as string[]) : [],
    metrics,
    series,
    peakPoint: (manifest.peakPoint as NavSeriesPointDTO | null) ?? null,
    troughPoint: (manifest.troughPoint as NavSeriesPointDTO | null) ?? null,
    disclaimer: STANDARD_DISCLAIMER,
    createdAt: run.createdAt.toISOString(),
  };
}

/**
 * 9.4B FFS Comparison Run (2–3 produk, snapshot PUBLISHED PB-22, deteksi beda tanggal).
 */
export async function createFfsComparisonRun(params: {
  userId: string;
  productIds: string[];
  sortBy: "name" | "expense_ratio" | "aum";
  idempotencyKey?: string;
  environment?: FfsEnvironment;
  now?: Date;
}): Promise<
  | { ok: true; result: FfsComparisonRunResultDTO }
  | { ok: false; statusCode: number; reasonCode: string; message: string }
> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveAnalysisEnvironment();

  const entitlement = await evaluateFfsLabToolAccess({
    userId: params.userId,
    environment,
    touchActivity: true,
    now,
  });
  if (!entitlement.allowed || !entitlement.session) {
    return {
      ok: false,
      statusCode: 403,
      reasonCode: entitlement.reasonCode,
      message: entitlement.message,
    };
  }

  const uniqueIds = Array.from(new Set(params.productIds));
  if (uniqueIds.length < 2 || uniqueIds.length > 3) {
    return {
      ok: false,
      statusCode: 400,
      reasonCode: "INVALID_COMPARISON_COUNT",
      message: "Perbandingan membutuhkan minimal 2 dan maksimal 3 produk berbeda.",
    };
  }

  if (environment === "DEMO") {
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });
  }

  const products = await Promise.all(
    uniqueIds.map((id) => resolveFfsProductById(id, environment))
  );
  if (products.some((p) => !p)) {
    return {
      ok: false,
      statusCode: 404,
      reasonCode: "PRODUCT_NOT_FOUND",
      message: "Salah satu produk yang dipilih tidak ditemukan.",
    };
  }

  const oneYearStart = "2025-11-30";
  const oneYearEnd = DEMO_DATA_AS_OF;

  const rawCols: Array<
    ComparisonProductColumnDTO & { snapshotObj: { id: string; dataAsOf: Date; qualityStatus: string } | null }
  > = [];

  for (const prod of products) {
    const p = prod!;
    const latestSnap = await prisma.ffsSnapshot.findFirst({
      where: {
        productId: p.id,
        environment,
        snapshotStatus: "PUBLISHED",
      },
      orderBy: [{ dataAsOf: "desc" }, { snapshotVersion: "desc" }],
      include: {
        metricValues: true,
        assetAllocations: true,
      },
    });

    const metricMap = new Map(
      (latestSnap?.metricValues ?? []).map((m) => [m.metricCode, m])
    );
    const buckets = latestSnap
      ? classifyAllocationBuckets(latestSnap.assetAllocations)
      : null;

    const navData = await queryHistoricalNavSeries({
      productId: p.id,
      startDate: oneYearStart,
      endDate: oneYearEnd,
      environment,
    });

    let return12m: number | null = null;
    let volatility12m: number | null = null;
    let maxDrawdown12m: number | null = null;
    let returnPeriodShorterNote: string | null = null;
    let dataQualityStatus: FfsAnalysisSourceQuality = "COMPLETE";

    if (navData.points.length >= MIN_OBSERVATIONS_FOR_PERF) {
      const calc = computeSeriesMetrics(navData.points);
      return12m = Math.round(calc.cumReturn * 1_000_000) / 1_000_000;
      volatility12m = Math.round(calc.volatility * 1_000_000) / 1_000_000;
      maxDrawdown12m = Math.round(calc.maxDrawdown * 1_000_000) / 1_000_000;
      const firstMs = parseUtcDate(navData.points[0].date).getTime();
      if (firstMs > parseUtcDate(oneYearStart).getTime() + 7 * DAY_MS) {
        returnPeriodShorterNote = `sejak ${formatDateId(navData.points[0].date)} (periode lebih pendek)`;
        dataQualityStatus = "PARTIAL";
      }
    } else {
      dataQualityStatus = "PARTIAL";
    }

    if (!latestSnap || latestSnap.qualityStatus === "PARTIAL") {
      dataQualityStatus = "PARTIAL";
    }

    rawCols.push({
      productId: p.id,
      productName: p.name,
      productCategory: p.category,
      fundManager: p.fundManager,
      snapshotId: latestSnap?.id ?? null,
      snapshotCode: latestSnap?.snapshotCode ?? null,
      dataAsOf: latestSnap ? toIsoDate(latestSnap.dataAsOf) : null,
      dateMismatch: false,
      aumIdr: toNumberOrNull(metricMap.get("AUM")?.valueNumeric),
      expenseRatio: toNumberOrNull(metricMap.get("EXPENSE_RATIO")?.valueNumeric),
      equityWeight: buckets ? buckets.equity : null,
      bondWeight: buckets ? buckets.bond : null,
      cashWeight: buckets ? buckets.cash : null,
      navPerUnit: toNumberOrNull(metricMap.get("NAV_PER_UNIT")?.valueNumeric),
      benchmarkName: metricMap.get("BENCHMARK")?.valueText ?? null,
      return12m,
      volatility12m,
      maxDrawdown12m,
      returnPeriodShorterNote,
      dataQualityStatus,
      navAvailable: navData.points.length >= MIN_OBSERVATIONS_FOR_PERF,
      snapshotObj: latestSnap
        ? {
            id: latestSnap.id,
            dataAsOf: latestSnap.dataAsOf,
            qualityStatus: latestSnap.qualityStatus,
          }
        : null,
    });
  }

  // Sort transparently per user choice
  rawCols.sort((a, b) => {
    if (params.sortBy === "expense_ratio") {
      return (a.expenseRatio ?? 999) - (b.expenseRatio ?? 999);
    }
    if (params.sortBy === "aum") {
      return (b.aumIdr ?? -1) - (a.aumIdr ?? -1);
    }
    return a.productName.localeCompare(b.productName, "id");
  });

  // Detect majority FFS date
  const dateCounts = new Map<string, number>();
  for (const col of rawCols) {
    if (col.dataAsOf) {
      dateCounts.set(col.dataAsOf, (dateCounts.get(col.dataAsOf) ?? 0) + 1);
    }
  }
  const sortedDates = Array.from(dateCounts.entries()).sort((a, b) => b[1] - a[1]);
  const majorityDate = sortedDates[0]?.[0] ?? null;
  const hasDateMismatch = sortedDates.length > 1;

  for (const col of rawCols) {
    if (majorityDate && col.dataAsOf && col.dataAsOf !== majorityDate) {
      col.dateMismatch = true;
    }
  }

  const sourceQualityStatus: FfsAnalysisSourceQuality = hasDateMismatch
    ? "MISMATCHED"
    : rawCols.some((c) => c.dataQualityStatus !== "COMPLETE")
      ? "PARTIAL"
      : "COMPLETE";
  const runStatus: FfsAnalysisRunStatus =
    sourceQualityStatus === "COMPLETE" ? "COMPLETED" : "PARTIAL";

  const fingerprint = computeFingerprint({
    toolCode: "FFS_COMPARISON",
    productIds: uniqueIds.slice().sort(),
    sortBy: params.sortBy,
    snapshots: rawCols.map((c) => c.snapshotId),
    formulaVersion: FORMULA_VERSION_CMP,
    environment,
  });

  const idempotencyKey =
    params.idempotencyKey?.trim() ||
    `cmp:${params.userId}:${uniqueIds.slice().sort().join(",")}:${params.sortBy}:${Date.now()}`;

  const existing = await prisma.ffsAnalysisRun.findUnique({
    where: { userId_idempotencyKey: { userId: params.userId, idempotencyKey } },
  });

  const columns: ComparisonProductColumnDTO[] = rawCols.map(
    ({ snapshotObj: _ignored, ...rest }) => rest
  );

  if (existing) {
    return {
      ok: true,
      result: {
        runId: existing.id,
        idempotentHit: true,
        runStatus: existing.runStatus,
        sourceQualityStatus: existing.sourceQualityStatus,
        environment: existing.environment,
        sortBy: params.sortBy,
        majorityDate,
        hasDateMismatch,
        formulaVersion: existing.formulaVersion,
        methodologyCode: existing.methodologyCode,
        inputFingerprint: existing.inputFingerprint,
        columns,
        neutralityNote:
          "Urutan hanya mengikuti kriteria yang Anda pilih — tidak dipengaruhi sponsor, komisi, atau referral.",
        methodologyNote:
          "Sumber: snapshot FFS berstatus PUBLISHED dan seri NAB terverifikasi. Nilai kosong ditampilkan 'Tidak tersedia', bukan nol. Biaya transaksi dan ketersediaan antar-APERD tidak dibandingkan di sini.",
        disclaimer: STANDARD_DISCLAIMER,
        createdAt: existing.createdAt.toISOString(),
      },
    };
  }

  const created = await prisma.$transaction(async (tx) => {
    const run = await tx.ffsAnalysisRun.create({
      data: {
        userId: params.userId,
        ffsLabSessionId: entitlement.session!.id,
        primaryProductId: null,
        toolCode: "FFS_COMPARISON",
        runStatus,
        environment,
        methodologyCode: "FFS_COMPARISON_SIDE_BY_SIDE_V1",
        formulaVersion: FORMULA_VERSION_CMP,
        parameterPayload: {
          schemaVersion: "pb23-cmp-v1",
          productIds: uniqueIds,
          sortBy: params.sortBy,
        },
        inputManifest: {
          majorityDate,
          hasDateMismatch,
          environment,
          snapshotIds: rawCols.map((c) => c.snapshotId).filter(Boolean),
        },
        inputFingerprint: fingerprint,
        idempotencyKey,
        sourceQualityStatus,
        startedAt: now,
        completedAt: now,
      },
    });

    for (let i = 0; i < rawCols.length; i++) {
      const col = rawCols[i];
      if (col.snapshotObj) {
        await tx.ffsAnalysisRunSnapshot.create({
          data: {
            analysisRunId: run.id,
            snapshotId: col.snapshotObj.id,
            productId: col.productId,
            inputRole: "COMPARISON_ITEM",
            displayOrder: i + 1,
            dataAsOf: col.snapshotObj.dataAsOf,
            sourceQualityStatus: col.snapshotObj.qualityStatus,
          },
        });
      }

      if (col.return12m !== null) {
        await tx.ffsAnalysisMetricResult.create({
          data: {
            analysisRunId: run.id,
            productId: col.productId,
            metricCode: "CUMULATIVE_RETURN",
            periodCode: "12M",
            valueNumeric: col.return12m,
            unitCode: "PERCENT",
            calculationStatus: col.returnPeriodShorterNote ? "PARTIAL" : "CALCULATED",
            formulaVersion: FORMULA_VERSION_CMP,
            methodologyDetails: {
              dataAsOf: col.dataAsOf,
              dateMismatch: col.dateMismatch,
            },
            inputReferenceHash: fingerprint,
          },
        });
      }
    }

    return run;
  });

  await recordAuditLog({
    eventType: "FFS_COMPARISON_RUN_CREATED",
    moduleCode: "PB-23",
    actorUserId: params.userId,
    targetEntity: "ffs_analysis_runs",
    targetId: created.id,
    metadata: { productIds: uniqueIds, hasDateMismatch, environment },
  });

  return {
    ok: true,
    result: {
      runId: created.id,
      idempotentHit: false,
      runStatus,
      sourceQualityStatus,
      environment,
      sortBy: params.sortBy,
      majorityDate,
      hasDateMismatch,
      formulaVersion: FORMULA_VERSION_CMP,
      methodologyCode: "FFS_COMPARISON_SIDE_BY_SIDE_V1",
      inputFingerprint: fingerprint,
      columns,
      neutralityNote:
        "Urutan hanya mengikuti kriteria yang Anda pilih — tidak dipengaruhi sponsor, komisi, atau referral.",
      methodologyNote:
        "Sumber: snapshot FFS berstatus PUBLISHED dan seri NAB terverifikasi. Nilai kosong ditampilkan 'Tidak tersedia', bukan nol. Biaya transaksi dan ketersediaan antar-APERD tidak dibandingkan di sini.",
      disclaimer: STANDARD_DISCLAIMER,
      createdAt: created.createdAt.toISOString(),
    },
  };
}

/**
 * 9.4C Historical FFS Tracking Run (≥ 2 snapshot PUBLISHED produk sama).
 */
export async function createHistoricalTrackingRun(params: {
  userId: string;
  productId: string;
  baseSnapshotId: string;
  targetSnapshotId: string;
  simulateDefinitionChange?: boolean;
  idempotencyKey?: string;
  environment?: FfsEnvironment;
  now?: Date;
}): Promise<
  | { ok: true; result: HistoricalTrackingRunResultDTO }
  | { ok: false; statusCode: number; reasonCode: string; message: string }
> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveAnalysisEnvironment();

  const entitlement = await evaluateFfsLabToolAccess({
    userId: params.userId,
    environment,
    touchActivity: true,
    now,
  });
  if (!entitlement.allowed || !entitlement.session) {
    return {
      ok: false,
      statusCode: 403,
      reasonCode: entitlement.reasonCode,
      message: entitlement.message,
    };
  }

  if (environment === "DEMO") {
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });
  }

  const product = await resolveFfsProductById(params.productId, environment);
  if (!product) {
    return {
      ok: false,
      statusCode: 404,
      reasonCode: "PRODUCT_NOT_FOUND",
      message: "Produk tidak ditemukan.",
    };
  }
  params = { ...params, productId: product.id };

  if (params.baseSnapshotId === params.targetSnapshotId) {
    return {
      ok: false,
      statusCode: 400,
      reasonCode: "SAME_SNAPSHOT_SELECTED",
      message: "Pilih dua snapshot berbeda untuk pelacakan historis.",
    };
  }

  const [baseSnap, targetSnap] = await Promise.all([
    prisma.ffsSnapshot.findFirst({
      where: {
        id: params.baseSnapshotId,
        productId: product.id,
        environment,
        snapshotStatus: "PUBLISHED",
      },
      include: { metricValues: true, assetAllocations: true },
    }),
    prisma.ffsSnapshot.findFirst({
      where: {
        id: params.targetSnapshotId,
        productId: product.id,
        environment,
        snapshotStatus: "PUBLISHED",
      },
      include: { metricValues: true, assetAllocations: true },
    }),
  ]);

  if (!baseSnap || !targetSnap) {
    return {
      ok: false,
      statusCode: 404,
      reasonCode: "SNAPSHOT_NOT_FOUND_OR_UNPUBLISHED",
      message:
        "Snapshot awal atau pembanding tidak ditemukan, bukan milik produk yang sama, atau belum berstatus PUBLISHED.",
    };
  }

  if (baseSnap.dataAsOf.getTime() >= targetSnap.dataAsOf.getTime()) {
    return {
      ok: false,
      statusCode: 400,
      reasonCode: "INVALID_SNAPSHOT_ORDER",
      message:
        "Pilih snapshot awal yang tanggal datanya lebih lama daripada snapshot pembanding.",
    };
  }

  const baseMetrics = new Map(baseSnap.metricValues.map((m) => [m.metricCode, m]));
  const targetMetrics = new Map(
    targetSnap.metricValues.map((m) => [m.metricCode, m])
  );
  const baseAlloc = classifyAllocationBuckets(baseSnap.assetAllocations);
  const targetAlloc = classifyAllocationBuckets(targetSnap.assetAllocations);

  const rows: HistoricalTrackingRowDTO[] = [];

  const metricSpecs: Array<{
    code: string;
    label: string;
    fmt: (v: number) => string;
    deltaFmt: (v: number) => string;
  }> = [
    {
      code: "NAV_PER_UNIT",
      label: "NAB per unit",
      fmt: (v) => `Rp${formatNumId(v, 2)}`,
      deltaFmt: (v) => `Rp${formatNumId(Math.abs(v), 2)}`,
    },
    {
      code: "AUM",
      label: "Dana kelolaan (AUM)",
      fmt: (v) => `Rp${formatNumId(v / 1e9, 0)} miliar`,
      deltaFmt: (v) => `Rp${formatNumId(Math.abs(v) / 1e9, 1)} miliar`,
    },
    {
      code: "EXPENSE_RATIO",
      label: "Expense ratio",
      fmt: (v) => `${formatNumId(v, 2)}%`,
      deltaFmt: (v) => `${formatNumId(Math.abs(v), 2)} poin %`,
    },
  ];

  for (const spec of metricSpecs) {
    const bm = baseMetrics.get(spec.code);
    const tm = targetMetrics.get(spec.code);
    const bv = toNumberOrNull(bm?.valueNumeric);
    const tv = toNumberOrNull(tm?.valueNumeric);

    if (bv === null || tv === null) {
      rows.push({
        metricCode: spec.code,
        label: spec.label,
        baseValue: bv,
        targetValue: tv,
        baseFormatted: bv !== null ? spec.fmt(bv) : "Tidak tersedia",
        targetFormatted: tv !== null ? spec.fmt(tv) : "Tidak tersedia",
        absoluteDelta: null,
        relativeDeltaPct: null,
        absoluteDeltaFormatted: null,
        relativeDeltaFormatted: null,
        calculationStatus: "NOT_CALCULABLE",
        reasonMessage: "Nilai tidak tersedia pada salah satu snapshot.",
      });
    } else if (bm?.unitCode && tm?.unitCode && bm.unitCode !== tm.unitCode) {
      rows.push({
        metricCode: spec.code,
        label: spec.label,
        baseValue: bv,
        targetValue: tv,
        baseFormatted: spec.fmt(bv),
        targetFormatted: spec.fmt(tv),
        absoluteDelta: null,
        relativeDeltaPct: null,
        absoluteDeltaFormatted: null,
        relativeDeltaFormatted: null,
        calculationStatus: "NOT_COMPARABLE",
        reasonMessage: "Satuan atau definisi metrik berubah antar-snapshot.",
      });
    } else {
      const absDelta = tv - bv;
      const relDelta = bv !== 0 ? (absDelta / bv) * 100 : null;
      const sign = absDelta > 0 ? "+" : absDelta < 0 ? "−" : "";
      rows.push({
        metricCode: spec.code,
        label: spec.label,
        baseValue: bv,
        targetValue: tv,
        baseFormatted: spec.fmt(bv),
        targetFormatted: spec.fmt(tv),
        absoluteDelta: Math.round(absDelta * 10000) / 10000,
        relativeDeltaPct:
          relDelta !== null ? Math.round(relDelta * 100) / 100 : null,
        absoluteDeltaFormatted: `${sign}${spec.deltaFmt(absDelta)}`,
        relativeDeltaFormatted:
          relDelta !== null
            ? `${relDelta > 0 ? "+" : relDelta < 0 ? "−" : ""}${formatNumId(Math.abs(relDelta), 2)}%`
            : "—",
        calculationStatus: "CALCULATED",
        reasonMessage: null,
      });
    }
  }

  // Allocation deltas
  const allocSpecs: Array<{
    code: string;
    label: string;
    bv: number;
    tv: number;
  }> = [
    { code: "ALLOC_EQUITY", label: "Alokasi saham", bv: baseAlloc.equity, tv: targetAlloc.equity },
    { code: "ALLOC_BOND", label: "Alokasi obligasi", bv: baseAlloc.bond, tv: targetAlloc.bond },
    { code: "ALLOC_CASH", label: "Alokasi kas/pasar uang", bv: baseAlloc.cash, tv: targetAlloc.cash },
  ];

  for (const aspec of allocSpecs) {
    const absDelta = Math.round((aspec.tv - aspec.bv) * 100) / 100;
    const relDelta = aspec.bv !== 0 ? (absDelta / aspec.bv) * 100 : null;
    const sign = absDelta > 0 ? "+" : absDelta < 0 ? "−" : "";
    rows.push({
      metricCode: aspec.code,
      label: aspec.label,
      baseValue: aspec.bv,
      targetValue: aspec.tv,
      baseFormatted: `${formatNumId(aspec.bv, 1)}%`,
      targetFormatted: `${formatNumId(aspec.tv, 1)}%`,
      absoluteDelta: absDelta,
      relativeDeltaPct: relDelta !== null ? Math.round(relDelta * 100) / 100 : null,
      absoluteDeltaFormatted: `${sign}${formatNumId(Math.abs(absDelta), 1)} poin %`,
      relativeDeltaFormatted:
        relDelta !== null
          ? `${relDelta > 0 ? "+" : relDelta < 0 ? "−" : ""}${formatNumId(Math.abs(relDelta), 2)}%`
          : "—",
      calculationStatus: "CALCULATED",
      reasonMessage: null,
    });
  }

  // Risk category comparability check (DT-23 §14 & WF-23 AC-23)
  const definitionChanged =
    params.simulateDefinitionChange ||
    baseSnap.snapshotVersion !== targetSnap.snapshotVersion;
  rows.push({
    metricCode: "RISK_CATEGORY_DEFINITION",
    label: "Kategori risiko",
    baseValue: null,
    targetValue: null,
    baseFormatted: `${product.riskProfile} (def. v${baseSnap.snapshotVersion})`,
    targetFormatted: `${product.riskProfile} (def. v${definitionChanged ? targetSnap.snapshotVersion + 1 : targetSnap.snapshotVersion})`,
    absoluteDelta: null,
    relativeDeltaPct: null,
    absoluteDeltaFormatted: null,
    relativeDeltaFormatted: null,
    calculationStatus: definitionChanged ? "NOT_COMPARABLE" : "CALCULATED",
    reasonMessage: definitionChanged
      ? "Definisi kategori berubah antar-snapshot."
      : "Tidak berubah",
  });

  const hasIssue = rows.some(
    (r) =>
      r.calculationStatus === "NOT_CALCULABLE" ||
      r.calculationStatus === "NOT_COMPARABLE"
  );
  const runStatus: FfsAnalysisRunStatus = hasIssue ? "PARTIAL" : "COMPLETED";
  const sourceQualityStatus: FfsAnalysisSourceQuality = hasIssue
    ? "PARTIAL"
    : "COMPLETE";

  const fingerprint = computeFingerprint({
    toolCode: "HISTORICAL_FFS_TRACKING",
    productId: params.productId,
    baseSnapshotId: baseSnap.id,
    targetSnapshotId: targetSnap.id,
    simulateDefinitionChange: !!params.simulateDefinitionChange,
    formulaVersion: FORMULA_VERSION_TRK,
    environment,
  });

  const idempotencyKey =
    params.idempotencyKey?.trim() ||
    `trk:${params.userId}:${baseSnap.id}:${targetSnap.id}:${params.simulateDefinitionChange ? "def" : "std"}:${Date.now()}`;

  const existing = await prisma.ffsAnalysisRun.findUnique({
    where: { userId_idempotencyKey: { userId: params.userId, idempotencyKey } },
  });

  const baseSummary = {
    snapshotId: baseSnap.id,
    snapshotCode: baseSnap.snapshotCode,
    dataAsOf: toIsoDate(baseSnap.dataAsOf),
    reportingPeriodLabel: baseSnap.reportingPeriodLabel,
    qualityStatus: baseSnap.qualityStatus,
    equityWeight: baseAlloc.equity,
    bondWeight: baseAlloc.bond,
    cashWeight: baseAlloc.cash,
  };
  const targetSummary = {
    snapshotId: targetSnap.id,
    snapshotCode: targetSnap.snapshotCode,
    dataAsOf: toIsoDate(targetSnap.dataAsOf),
    reportingPeriodLabel: targetSnap.reportingPeriodLabel,
    qualityStatus: targetSnap.qualityStatus,
    equityWeight: targetAlloc.equity,
    bondWeight: targetAlloc.bond,
    cashWeight: targetAlloc.cash,
  };

  if (existing) {
    return {
      ok: true,
      result: {
        runId: existing.id,
        idempotentHit: true,
        runStatus: existing.runStatus,
        sourceQualityStatus: existing.sourceQualityStatus,
        environment: existing.environment,
        productId: params.productId,
        productName: product.name,
        baseSnapshot: baseSummary,
        targetSnapshot: targetSummary,
        rows,
        formulaVersion: existing.formulaVersion,
        methodologyCode: existing.methodologyCode,
        inputFingerprint: existing.inputFingerprint,
        disclaimer: STANDARD_DISCLAIMER,
        createdAt: existing.createdAt.toISOString(),
      },
    };
  }

  const created = await prisma.$transaction(async (tx) => {
    const run = await tx.ffsAnalysisRun.create({
      data: {
        userId: params.userId,
        ffsLabSessionId: entitlement.session!.id,
        primaryProductId: params.productId,
        toolCode: "HISTORICAL_FFS_TRACKING",
        runStatus,
        periodStart: baseSnap.dataAsOf,
        periodEnd: targetSnap.dataAsOf,
        environment,
        methodologyCode: "HISTORICAL_SNAPSHOT_DELTA_V1",
        formulaVersion: FORMULA_VERSION_TRK,
        parameterPayload: {
          schemaVersion: "pb23-trk-v1",
          baseSnapshotId: baseSnap.id,
          targetSnapshotId: targetSnap.id,
          simulateDefinitionChange: !!params.simulateDefinitionChange,
        },
        inputManifest: {
          baseSnapshotCode: baseSnap.snapshotCode,
          targetSnapshotCode: targetSnap.snapshotCode,
          environment,
        },
        inputFingerprint: fingerprint,
        idempotencyKey,
        sourceQualityStatus,
        startedAt: now,
        completedAt: now,
      },
    });

    await tx.ffsAnalysisRunSnapshot.createMany({
      data: [
        {
          analysisRunId: run.id,
          snapshotId: baseSnap.id,
          productId: params.productId,
          inputRole: "HISTORICAL_BASE",
          displayOrder: 1,
          dataAsOf: baseSnap.dataAsOf,
          sourceQualityStatus: baseSnap.qualityStatus,
        },
        {
          analysisRunId: run.id,
          snapshotId: targetSnap.id,
          productId: params.productId,
          inputRole: "HISTORICAL_TARGET",
          displayOrder: 2,
          dataAsOf: targetSnap.dataAsOf,
          sourceQualityStatus: targetSnap.qualityStatus,
        },
      ],
    });

    await tx.ffsAnalysisMetricResult.createMany({
      data: rows.map((r) => ({
        analysisRunId: run.id,
        productId: params.productId,
        metricCode: `DELTA_${r.metricCode}`,
        periodCode: `${baseSummary.dataAsOf}_${targetSummary.dataAsOf}`,
        valueNumeric: r.absoluteDelta,
        valueText: r.reasonMessage,
        unitCode: r.metricCode.includes("ALLOC") ? "PERCENT" : null,
        calculationStatus: r.calculationStatus,
        formulaVersion: FORMULA_VERSION_TRK,
        methodologyDetails: {
          baseValue: r.baseValue,
          targetValue: r.targetValue,
          relativeDeltaPct: r.relativeDeltaPct,
        },
        inputReferenceHash: fingerprint,
      })),
    });

    return run;
  });

  await recordAuditLog({
    eventType: "FFS_TRACKING_RUN_CREATED",
    moduleCode: "PB-23",
    actorUserId: params.userId,
    targetEntity: "ffs_analysis_runs",
    targetId: created.id,
    metadata: {
      productId: params.productId,
      baseSnapshotId: baseSnap.id,
      targetSnapshotId: targetSnap.id,
      environment,
    },
  });

  return {
    ok: true,
    result: {
      runId: created.id,
      idempotentHit: false,
      runStatus,
      sourceQualityStatus,
      environment,
      productId: params.productId,
      productName: product.name,
      baseSnapshot: baseSummary,
      targetSnapshot: targetSummary,
      rows,
      formulaVersion: FORMULA_VERSION_TRK,
      methodologyCode: "HISTORICAL_SNAPSHOT_DELTA_V1",
      inputFingerprint: fingerprint,
      disclaimer: STANDARD_DISCLAIMER,
      createdAt: created.createdAt.toISOString(),
    },
  };
}

function buildDcaSchedule(
  startIso: string,
  endIso: string,
  frequency: "MONTHLY" | "WEEKLY"
): string[] {
  const start = parseUtcDate(startIso);
  const endMs = parseUtcDate(endIso).getTime();
  const d0 = start.getUTCDate();
  const out: string[] = [];

  for (let i = 0; i < 400; i++) {
    let t: number;
    if (frequency === "WEEKLY") {
      t = start.getTime() + i * 7 * DAY_MS;
    } else {
      const y = start.getUTCFullYear();
      const m = start.getUTCMonth() + i;
      const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      t = Date.UTC(y, m, Math.min(d0, daysInMonth));
    }
    if (t > endMs) break;
    out.push(toIsoDate(new Date(t)));
  }

  return out;
}

function generateIllustrativeDemoSeries(): NavSeriesPointDTO[] {
  let s = 66 | 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const nextNorm = () => {
    let u = 0;
    let v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  let nav = 1000;
  const startMs = parseUtcDate("2023-01-02").getTime();
  const endMs = parseUtcDate(DEMO_DATA_AS_OF).getTime();
  const pts: NavSeriesPointDTO[] = [];
  for (let t = startMs; t <= endMs; t += DAY_MS) {
    const d = new Date(t);
    const dow = d.getUTCDay();
    if (dow === 0 || dow === 6) continue;
    const iso = toIsoDate(d);
    let mu = 0.00028;
    if (iso >= "2025-03-10" && iso <= "2025-04-22") mu -= 0.0045;
    nav = Math.max(100, nav * (1 + mu + 0.008 * nextNorm()));
    pts.push({
      date: iso,
      navPerUnit: Math.round(nav * 10000) / 10000,
      observationId: "",
    });
  }
  return pts;
}

/**
 * 9.6 CreateDcaSimulation — Historical DCA Simulator dengan kebijakan tanggal valuasi eksplisit (DT-23 §9.6).
 */
export async function createDcaSimulation(params: {
  userId: string;
  input: CreateDcaSimulationInput;
  environment?: FfsEnvironment;
  now?: Date;
}): Promise<
  | { ok: true; result: DcaSimulationResultDTO }
  | { ok: false; statusCode: number; reasonCode: string; message: string }
> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveAnalysisEnvironment();
  let { input } = params;

  const entitlement = await evaluateFfsLabToolAccess({
    userId: params.userId,
    environment,
    touchActivity: true,
    now,
  });
  if (!entitlement.allowed || !entitlement.session) {
    return {
      ok: false,
      statusCode: 403,
      reasonCode: entitlement.reasonCode,
      message: entitlement.message,
    };
  }

  if (environment === "DEMO") {
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });
  }

  const product = await resolveFfsProductById(input.productId, environment);
  if (!product) {
    return {
      ok: false,
      statusCode: 404,
      reasonCode: "PRODUCT_NOT_FOUND",
      message: "Produk tidak ditemukan pada katalog.",
    };
  }
  input = { ...input, productId: product.id };
  params = { ...params, input };

  if (input.startDate >= input.endDate) {
    return {
      ok: false,
      statusCode: 400,
      reasonCode: "INVALID_DATE_RANGE",
      message: "Tanggal mulai harus lebih awal dari tanggal akhir.",
    };
  }

  if (input.useDemoIllustrativeDataset && environment === "LIVE") {
    return {
      ok: false,
      statusCode: 400,
      reasonCode: "DEMO_NOT_ALLOWED_IN_LIVE",
      message: "Dataset DEMO ilustratif tidak dapat dijalankan pada lingkungan LIVE.",
    };
  }

  const idempotencyKey =
    input.idempotencyKey?.trim() ||
    `dca:${params.userId}:${input.productId}:${input.contributionAmount}:${input.frequencyCode}:${input.startDate}:${input.endDate}:${input.useDemoIllustrativeDataset ? "demo" : "hist"}:${Date.now()}`;

  const existing = await prisma.dcaSimulation.findUnique({
    where: { userId_idempotencyKey: { userId: params.userId, idempotencyKey } },
    include: { points: { orderBy: { sequenceNo: "asc" } } },
  });

  if (existing) {
    return {
      ok: true,
      result: mapPersistedDcaToDto(existing, product.name, true),
    };
  }

  const navData = await queryHistoricalNavSeries({
    productId: input.productId,
    environment,
  });

  const usingIllustrativeDemo =
    navData.points.length === 0 &&
    input.useDemoIllustrativeDataset &&
    environment !== "LIVE";

  if (navData.points.length === 0 && !usingIllustrativeDemo) {
    return {
      ok: true,
      result: {
        simulationId: "",
        idempotentHit: false,
        simulationStatus: "NOT_CALCULABLE",
        simulationMode: "HISTORICAL",
        sourceQualityStatus: "UNVERIFIED",
        environment,
        productId: input.productId,
        productName: product.name,
        contributionAmount: input.contributionAmount,
        currencyCode: input.currencyCode,
        frequencyCode: input.frequencyCode,
        startDate: input.startDate,
        endDate: input.endDate,
        valuationDatePolicy: VALUATION_POLICY_CODE,
        valuationDatePolicyLabel: VALUATION_POLICY_LABEL,
        feeDisclosure: DCA_FEE_DISCLOSURE,
        navDatasetVersion: "NONE",
        formulaVersion: FORMULA_VERSION_DCA,
        inputFingerprint: computeFingerprint(input),
        totalContribution: null,
        accumulatedUnits: null,
        endingNav: null,
        endingValuationDate: null,
        endingValue: null,
        gainLossAmount: null,
        gainLossPct: null,
        processedCount: 0,
        shiftedCount: 0,
        skippedCount: 0,
        failureReasonCode: "NO_HISTORICAL_NAV_SERIES",
        failureMessage:
          "Produk ini baru memiliki snapshot FFS — snapshot periodik bukan deret harga harian, sehingga simulasi real tidak dijalankan.",
        earliestAvailableDate: null,
        canOfferDemoDataset: environment !== "LIVE",
        points: [],
        methodology: {
          title: "Metodologi DCA",
          formulaVersion: FORMULA_VERSION_DCA,
          methodologyCode: "DCA_HISTORICAL_V1",
          formulaDescription:
            "Simulasi DCA membutuhkan seri NAB historis terverifikasi.",
          rows: [{ label: "Status", value: "NOT_CALCULABLE" }],
        },
        disclaimer: `${STANDARD_DISCLAIMER} Hasil simulasi tidak menjamin hasil serupa di masa depan.`,
        createdAt: now.toISOString(),
      },
    };
  }

  const activeSeries = usingIllustrativeDemo
    ? generateIllustrativeDemoSeries()
    : navData.points;
  const earliestDate = activeSeries[0].date;

  if (input.startDate < earliestDate) {
    return {
      ok: true,
      result: {
        simulationId: "",
        idempotentHit: false,
        simulationStatus: "NOT_CALCULABLE",
        simulationMode: usingIllustrativeDemo ? "DEMO" : "HISTORICAL",
        sourceQualityStatus: "PARTIAL",
        environment,
        productId: input.productId,
        productName: product.name,
        contributionAmount: input.contributionAmount,
        currencyCode: input.currencyCode,
        frequencyCode: input.frequencyCode,
        startDate: input.startDate,
        endDate: input.endDate,
        valuationDatePolicy: VALUATION_POLICY_CODE,
        valuationDatePolicyLabel: VALUATION_POLICY_LABEL,
        feeDisclosure: DCA_FEE_DISCLOSURE,
        navDatasetVersion: usingIllustrativeDemo
          ? "DEMO-ILLUSTRATIVE-V1"
          : navData.datasetVersion,
        formulaVersion: FORMULA_VERSION_DCA,
        inputFingerprint: computeFingerprint(input),
        totalContribution: null,
        accumulatedUnits: null,
        endingNav: null,
        endingValuationDate: null,
        endingValue: null,
        gainLossAmount: null,
        gainLossPct: null,
        processedCount: 0,
        shiftedCount: 0,
        skippedCount: 0,
        failureReasonCode: "START_DATE_BEFORE_AVAILABLE_DATA",
        failureMessage: `NAB produk ini baru tersedia mulai ${formatDateId(earliestDate)}. Tanggal tidak digeser secara diam-diam tanpa persetujuan Anda.`,
        earliestAvailableDate: earliestDate,
        canOfferDemoDataset: false,
        points: [],
        methodology: {
          title: "Metodologi DCA",
          formulaVersion: FORMULA_VERSION_DCA,
          methodologyCode: "DCA_HISTORICAL_V1",
          formulaDescription:
            "Tanggal mulai harus berada dalam rentang seri NAB yang tersedia.",
          rows: [{ label: "Data tersedia mulai", value: formatDateId(earliestDate) }],
        },
        disclaimer: `${STANDARD_DISCLAIMER} Hasil simulasi tidak menjamin hasil serupa di masa depan.`,
        createdAt: now.toISOString(),
      },
    };
  }

  const scheduleDates = buildDcaSchedule(
    input.startDate,
    input.endDate,
    input.frequencyCode
  );

  let cumulativeUnits = 0;
  let cumulativeContribution = 0;
  let shiftedCount = 0;
  let skippedCount = 0;
  const computedPoints: DcaSimulationPointDTO[] = [];

  for (let idx = 0; idx < scheduleDates.length; idx++) {
    const schedDate = scheduleDates[idx];
    const schedMs = parseUtcDate(schedDate).getTime();

    // Binary search first observation >= schedMs
    let lo = 0;
    let hi = activeSeries.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (parseUtcDate(activeSeries[mid].date).getTime() < schedMs) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }

    const candidate = activeSeries[lo];
    const candMs = candidate ? parseUtcDate(candidate.date).getTime() : -1;

    if (!candidate || candMs < schedMs || candMs - schedMs > 5 * DAY_MS) {
      skippedCount += 1;
      computedPoints.push({
        sequenceNo: idx + 1,
        scheduledDate: schedDate,
        valuationDate: null,
        shifted: false,
        contributionAmount: input.contributionAmount,
        navPerUnit: null,
        unitsPurchased: null,
        cumulativeUnits: Math.round(cumulativeUnits * 1e6) / 1e6,
        cumulativeContribution: Math.round(cumulativeContribution * 100) / 100,
        valuationValue: null,
        pointStatus: "GAP_EXCEEDED",
        navObservationRef: null,
      });
      continue;
    }

    const shifted = candidate.date !== schedDate;
    if (shifted) shiftedCount += 1;

    const unitsPurchased = input.contributionAmount / candidate.navPerUnit;
    cumulativeUnits += unitsPurchased;
    cumulativeContribution += input.contributionAmount;
    const valuationValue = cumulativeUnits * candidate.navPerUnit;

    computedPoints.push({
      sequenceNo: idx + 1,
      scheduledDate: schedDate,
      valuationDate: candidate.date,
      shifted,
      contributionAmount: input.contributionAmount,
      navPerUnit: candidate.navPerUnit,
      unitsPurchased: Math.round(unitsPurchased * 1e6) / 1e6,
      cumulativeUnits: Math.round(cumulativeUnits * 1e6) / 1e6,
      cumulativeContribution: Math.round(cumulativeContribution * 100) / 100,
      valuationValue: Math.round(valuationValue * 100) / 100,
      pointStatus: "CALCULATED",
      navObservationRef: usingIllustrativeDemo ? null : candidate.observationId,
    });
  }

  const endMs = parseUtcDate(input.endDate).getTime();
  const endingObs = [...activeSeries]
    .reverse()
    .find((p) => parseUtcDate(p.date).getTime() <= endMs);

  const endingNav = endingObs?.navPerUnit ?? null;
  const endingValuationDate = endingObs?.date ?? null;
  const endingValue =
    endingNav !== null ? Math.round(cumulativeUnits * endingNav * 100) / 100 : null;
  const gainLossAmount =
    endingValue !== null
      ? Math.round((endingValue - cumulativeContribution) * 100) / 100
      : null;

  const simulationStatus: DcaSimulationStatus =
    cumulativeContribution === 0
      ? "NOT_CALCULABLE"
      : skippedCount > 0
        ? "PARTIAL"
        : "COMPLETED";
  const simulationMode: DcaSimulationMode = usingIllustrativeDemo
    ? "DEMO"
    : "HISTORICAL";
  const sourceQualityStatus: FfsAnalysisSourceQuality = usingIllustrativeDemo
    ? "DEMO"
    : skippedCount > 0
      ? "PARTIAL"
      : "COMPLETE";
  const datasetVersion = usingIllustrativeDemo
    ? "DEMO-ILLUSTRATIVE-V1"
    : navData.datasetVersion;

  const fingerprint = computeFingerprint({
    productId: input.productId,
    contributionAmount: input.contributionAmount,
    frequencyCode: input.frequencyCode,
    startDate: input.startDate,
    endDate: input.endDate,
    datasetVersion,
    simulationMode,
    formulaVersion: FORMULA_VERSION_DCA,
    environment,
  });

  const created = await prisma.$transaction(async (tx) => {
    const sim = await tx.dcaSimulation.create({
      data: {
        userId: params.userId,
        ffsLabSessionId: entitlement.session!.id,
        productId: input.productId,
        simulationStatus,
        simulationMode,
        contributionAmount: input.contributionAmount,
        currencyCode: input.currencyCode,
        frequencyCode: input.frequencyCode,
        startDate: parseUtcDate(input.startDate),
        endDate: parseUtcDate(input.endDate),
        valuationDatePolicy: VALUATION_POLICY_CODE,
        navDatasetVersion: datasetVersion,
        formulaVersion: FORMULA_VERSION_DCA,
        inputFingerprint: fingerprint,
        idempotencyKey,
        totalContribution: cumulativeContribution,
        accumulatedUnits: Math.round(cumulativeUnits * 1e6) / 1e6,
        endingNav,
        endingValuationDate: endingValuationDate
          ? parseUtcDate(endingValuationDate)
          : null,
        endingValue,
        gainLossAmount,
        sourceQualityStatus,
        environment,
        assumptionPayload: {
          schemaVersion: "pb23-dca-v1",
          valuationDatePolicyLabel: VALUATION_POLICY_LABEL,
          feeDisclosure: DCA_FEE_DISCLOSURE,
          shiftedCount,
          skippedCount,
        },
        startedAt: now,
        completedAt: now,
      },
    });

    if (computedPoints.length > 0) {
      await tx.dcaSimulationPoint.createMany({
        data: computedPoints.map((pt) => ({
          dcaSimulationId: sim.id,
          sequenceNo: pt.sequenceNo,
          scheduledDate: parseUtcDate(pt.scheduledDate),
          valuationDate: pt.valuationDate ? parseUtcDate(pt.valuationDate) : null,
          contributionAmount: pt.contributionAmount,
          navPerUnit: pt.navPerUnit,
          unitsPurchased: pt.unitsPurchased,
          cumulativeUnits: pt.cumulativeUnits,
          cumulativeContribution: pt.cumulativeContribution,
          valuationValue: pt.valuationValue,
          pointStatus: pt.pointStatus as DcaPointStatus,
          navObservationRef: pt.navObservationRef,
        })),
      });
    }

    return tx.dcaSimulation.findUniqueOrThrow({
      where: { id: sim.id },
      include: { points: { orderBy: { sequenceNo: "asc" } } },
    });
  });

  await recordAuditLog({
    eventType: "DCA_SIMULATION_CREATED",
    moduleCode: "PB-23",
    actorUserId: params.userId,
    targetEntity: "dca_simulations",
    targetId: created.id,
    metadata: {
      productId: input.productId,
      simulationMode,
      simulationStatus,
      environment,
    },
  });

  return {
    ok: true,
    result: mapPersistedDcaToDto(created, product.name, false),
  };
}

function mapPersistedDcaToDto(
  sim: {
    id: string;
    simulationStatus: DcaSimulationStatus;
    simulationMode: DcaSimulationMode;
    sourceQualityStatus: FfsAnalysisSourceQuality;
    environment: FfsEnvironment;
    productId: string;
    contributionAmount: unknown;
    currencyCode: string;
    frequencyCode: string;
    startDate: Date;
    endDate: Date;
    valuationDatePolicy: string;
    navDatasetVersion: string;
    formulaVersion: string;
    inputFingerprint: string;
    totalContribution: unknown;
    accumulatedUnits: unknown;
    endingNav: unknown;
    endingValuationDate: Date | null;
    endingValue: unknown;
    gainLossAmount: unknown;
    createdAt: Date;
    points: Array<{
      sequenceNo: number;
      scheduledDate: Date;
      valuationDate: Date | null;
      contributionAmount: unknown;
      navPerUnit: unknown;
      unitsPurchased: unknown;
      cumulativeUnits: unknown;
      cumulativeContribution: unknown;
      valuationValue: unknown;
      pointStatus: DcaPointStatus;
      navObservationRef: string | null;
    }>;
  },
  productName: string,
  idempotentHit: boolean
): DcaSimulationResultDTO {
  const points: DcaSimulationPointDTO[] = sim.points.map((p) => {
    const sched = toIsoDate(p.scheduledDate);
    const val = p.valuationDate ? toIsoDate(p.valuationDate) : null;
    return {
      sequenceNo: p.sequenceNo,
      scheduledDate: sched,
      valuationDate: val,
      shifted: Boolean(val && val !== sched),
      contributionAmount: Number(p.contributionAmount),
      navPerUnit: toNumberOrNull(p.navPerUnit),
      unitsPurchased: toNumberOrNull(p.unitsPurchased),
      cumulativeUnits: toNumberOrNull(p.cumulativeUnits),
      cumulativeContribution: toNumberOrNull(p.cumulativeContribution),
      valuationValue: toNumberOrNull(p.valuationValue),
      pointStatus: p.pointStatus,
      navObservationRef: p.navObservationRef,
    };
  });

  const processedCount = points.filter((p) => p.pointStatus === "CALCULATED").length;
  const shiftedCount = points.filter((p) => p.shifted).length;
  const skippedCount = points.filter((p) => p.pointStatus !== "CALCULATED").length;
  const totalContribution = toNumberOrNull(sim.totalContribution);
  const gainLossAmount = toNumberOrNull(sim.gainLossAmount);
  const gainLossPct =
    totalContribution && gainLossAmount !== null
      ? gainLossAmount / totalContribution
      : null;

  return {
    simulationId: sim.id,
    idempotentHit,
    simulationStatus: sim.simulationStatus,
    simulationMode: sim.simulationMode,
    sourceQualityStatus: sim.sourceQualityStatus,
    environment: sim.environment,
    productId: sim.productId,
    productName,
    contributionAmount: Number(sim.contributionAmount),
    currencyCode: sim.currencyCode,
    frequencyCode: sim.frequencyCode === "WEEKLY" ? "WEEKLY" : "MONTHLY",
    startDate: toIsoDate(sim.startDate),
    endDate: toIsoDate(sim.endDate),
    valuationDatePolicy: sim.valuationDatePolicy,
    valuationDatePolicyLabel: VALUATION_POLICY_LABEL,
    feeDisclosure: DCA_FEE_DISCLOSURE,
    navDatasetVersion: sim.navDatasetVersion,
    formulaVersion: sim.formulaVersion,
    inputFingerprint: sim.inputFingerprint,
    totalContribution,
    accumulatedUnits: toNumberOrNull(sim.accumulatedUnits),
    endingNav: toNumberOrNull(sim.endingNav),
    endingValuationDate: sim.endingValuationDate
      ? toIsoDate(sim.endingValuationDate)
      : null,
    endingValue: toNumberOrNull(sim.endingValue),
    gainLossAmount,
    gainLossPct,
    processedCount,
    shiftedCount,
    skippedCount,
    failureReasonCode: null,
    failureMessage: null,
    earliestAvailableDate: null,
    canOfferDemoDataset: false,
    points,
    methodology: {
      title: "Metodologi DCA",
      formulaVersion: sim.formulaVersion,
      methodologyCode: "DCA_HISTORICAL_V1",
      formulaDescription:
        "Unit = kontribusi ÷ NAB valuasi. Nilai akhir = Σ unit × NAB terakhir ≤ tanggal akhir. Tanpa interpolasi atau forward-fill.",
      inputFingerprint: sim.inputFingerprint,
      rows: [
        { label: "Produk", value: productName },
        {
          label: "Kontribusi",
          value: `${formatRpId(Number(sim.contributionAmount))} (${sim.frequencyCode === "WEEKLY" ? "Mingguan" : "Bulanan"})`,
        },
        { label: "Jadwal terproses", value: `${processedCount} kontribusi` },
        { label: "Digeser ke hari bursa berikutnya", value: `${shiftedCount}` },
        { label: "Dilewati (gap > 5 hari)", value: `${skippedCount}` },
        {
          label: "Sumber",
          value:
            sim.simulationMode === "DEMO"
              ? "DATASET DEMO ILUSTRATIF"
              : sim.navDatasetVersion,
        },
        { label: "Versi formula", value: sim.formulaVersion },
        { label: "Fingerprint input", value: sim.inputFingerprint },
      ],
    },
    disclaimer: `${STANDARD_DISCLAIMER} Hasil simulasi tidak menjamin hasil serupa di masa depan.`,
    createdAt: sim.createdAt.toISOString(),
  };
}

/**
 * 9.7 CreateSonarScenarioRun — Sonar Behavioral Guard & Advanced Simulation (DT-23 §9.7).
 */
export async function createSonarScenarioRun(params: {
  userId: string;
  input: CreateSonarScenarioInput;
  environment?: FfsEnvironment;
  now?: Date;
}): Promise<
  | { ok: true; result: SonarScenarioResultDTO }
  | { ok: false; statusCode: number; reasonCode: string; message: string }
> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveAnalysisEnvironment();
  let { input } = params;

  const entitlement = await evaluateFfsLabToolAccess({
    userId: params.userId,
    environment,
    touchActivity: true,
    now,
  });
  if (!entitlement.allowed || !entitlement.session) {
    return {
      ok: false,
      statusCode: 403,
      reasonCode: entitlement.reasonCode,
      message: entitlement.message,
    };
  }

  const wantsAdvanced =
    input.scenarioType === "ADVANCED_SIMULATION" || Boolean(input.includeYieldShock);
  if (wantsAdvanced && !entitlement.advancedSimulationAllowed) {
    return {
      ok: false,
      statusCode: 403,
      reasonCode: "ADVANCED_SIMULATION_REQUIRES_PREMIUM",
      message:
        "Advanced Simulation tersedia di paket Premium. Akses ditentukan oleh benefit paket aktif di server.",
    };
  }

  if (environment === "DEMO") {
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });
  }

  const product = await resolveFfsProductById(input.productId, environment);
  if (!product) {
    return {
      ok: false,
      statusCode: 404,
      reasonCode: "PRODUCT_NOT_FOUND",
      message: "Produk ilustrasi tidak ditemukan.",
    };
  }
  input = { ...input, productId: product.id };
  params = { ...params, input };

  const latestSnap = await prisma.ffsSnapshot.findFirst({
    where: {
      productId: product.id,
      environment,
      snapshotStatus: "PUBLISHED",
    },
    orderBy: [{ dataAsOf: "desc" }, { snapshotVersion: "desc" }],
    include: { assetAllocations: true },
  });

  if (!latestSnap || latestSnap.assetAllocations.length === 0) {
    return {
      ok: false,
      statusCode: 400,
      reasonCode: "NO_ALLOCATION_SNAPSHOT",
      message:
        "Produk ini belum memiliki snapshot alokasi aset PUBLISHED untuk membentuk komposisi ilustratif.",
    };
  }

  const buckets = classifyAllocationBuckets(latestSnap.assetAllocations);
  const scenarioType: SonarScenarioType = wantsAdvanced
    ? "ADVANCED_SIMULATION"
    : "BEHAVIORAL_GUARD";
  const yieldBps = wantsAdvanced ? (input.yieldShockBps ?? 100) : null;
  const assumedBondDurationYears = 3.5;

  const equityBase = Math.round((buckets.equity / 100) * ILLUSTRATIVE_SONAR_BASE_IDR);
  const bondBase = Math.round((buckets.bond / 100) * ILLUSTRATIVE_SONAR_BASE_IDR);
  const cashBase = Math.max(0, ILLUSTRATIVE_SONAR_BASE_IDR - equityBase - bondBase);

  const equityShockRatio = input.equityShockPct / 100;
  const bondShockRatio =
    equityShockRatio * 0.25 -
    (yieldBps !== null ? (assumedBondDurationYears * yieldBps) / 10_000 : 0);
  const cashShockRatio = 0;

  const components: SonarScenarioComponentResultDTO[] = [
    {
      componentCode: "EQUITY",
      label: "Saham",
      baseValue: equityBase,
      shockValue: Math.round(equityShockRatio * 10000) / 10000,
      impactValue: Math.round(equityBase * equityShockRatio),
      unitCode: "CURRENCY",
      resultStatus: "CALCULATED",
    },
    {
      componentCode: "BOND",
      label: "Obligasi",
      baseValue: bondBase,
      shockValue: Math.round(bondShockRatio * 10000) / 10000,
      impactValue: Math.round(bondBase * bondShockRatio),
      unitCode: "CURRENCY",
      resultStatus: "CALCULATED",
    },
    {
      componentCode: "CASH",
      label: "Kas / pasar uang",
      baseValue: cashBase,
      shockValue: cashShockRatio,
      impactValue: 0,
      unitCode: "CURRENCY",
      resultStatus: "CALCULATED",
    },
  ];

  const totalImpactAmount = components.reduce((sum, c) => sum + c.impactValue, 0);
  const endingIllustrativeValue = ILLUSTRATIVE_SONAR_BASE_IDR + totalImpactAmount;
  const allocationAsOf = toIsoDate(latestSnap.dataAsOf);

  const assumptionSummary = `Komposisi ilustratif Rp10.000.000 dari FFS ${formatDateId(allocationAsOf)} (${buckets.equity}% saham, ${buckets.bond}% obligasi, ${buckets.cash}% kas). Shock saham ${input.equityShockPct}%${yieldBps ? ` + kenaikan yield obligasi +${yieldBps} bps (durasi ilustratif ${assumedBondDurationYears} th)` : ""}. Horizon pengamatan ${input.horizonMonths} bulan tanpa proyeksi pemulihan.`;

  const fingerprint = computeFingerprint({
    productId: input.productId,
    scenarioType,
    equityShockPct: input.equityShockPct,
    horizonMonths: input.horizonMonths,
    yieldBps,
    snapshotId: latestSnap.id,
    formulaVersion: FORMULA_VERSION_SONAR,
    environment,
  });

  const idempotencyKey =
    input.idempotencyKey?.trim() ||
    `snr:${params.userId}:${input.productId}:${scenarioType}:${input.equityShockPct}:${input.horizonMonths}:${yieldBps ?? 0}:${Date.now()}`;

  const existing = await prisma.sonarScenarioRun.findUnique({
    where: { userId_idempotencyKey: { userId: params.userId, idempotencyKey } },
    include: { results: true },
  });

  if (existing) {
    return {
      ok: true,
      result: buildSonarDto(
        existing.id,
        true,
        existing.scenarioType,
        existing.scenarioTemplateCode,
        existing.scenarioTemplateVersion,
        existing.runStatus,
        existing.environment,
        input.productId,
        product.name,
        allocationAsOf,
        input.equityShockPct,
        input.horizonMonths,
        wantsAdvanced,
        yieldBps,
        components,
        totalImpactAmount,
        endingIllustrativeValue,
        existing.assumptionSummary,
        existing.formulaVersion,
        existing.inputFingerprint,
        existing.createdAt.toISOString(),
        assumedBondDurationYears
      ),
    };
  }

  const templateCode = wantsAdvanced
    ? "SONAR_EQUITY_YIELD_STRESS"
    : "SONAR_EQUITY_DRAWDOWN_GUARD";

  const created = await prisma.$transaction(async (tx) => {
    const run = await tx.sonarScenarioRun.create({
      data: {
        userId: params.userId,
        ffsLabSessionId: entitlement.session!.id,
        scenarioType,
        scenarioTemplateCode: templateCode,
        scenarioTemplateVersion: "v1.0",
        runStatus: "COMPLETED",
        inputPayload: {
          schemaVersion: "pb23-sonar-v1",
          productId: input.productId,
          snapshotId: latestSnap.id,
          illustrativeBaseAmount: ILLUSTRATIVE_SONAR_BASE_IDR,
          equityShockPct: input.equityShockPct,
          horizonMonths: input.horizonMonths,
          includeYieldShock: wantsAdvanced,
          yieldShockBps: yieldBps,
        },
        assumptionSummary,
        formulaVersion: FORMULA_VERSION_SONAR,
        inputFingerprint: fingerprint,
        idempotencyKey,
        environment,
        startedAt: now,
        completedAt: now,
      },
    });

    await tx.sonarScenarioResult.createMany({
      data: components.map((c) => ({
        scenarioRunId: run.id,
        componentCode: c.componentCode,
        periodCode: `${input.horizonMonths}M`,
        baseValue: c.baseValue,
        shockValue: c.shockValue,
        impactValue: c.impactValue,
        unitCode: c.unitCode,
        resultStatus: c.resultStatus,
        resultDetails: {
          label: c.label,
          illustrativeOnly: true,
        },
      })),
    });

    return run;
  });

  await recordAuditLog({
    eventType: "SONAR_SCENARIO_RUN_CREATED",
    moduleCode: "PB-23",
    actorUserId: params.userId,
    targetEntity: "sonar_scenario_runs",
    targetId: created.id,
    metadata: { scenarioType, productId: input.productId, environment },
  });

  return {
    ok: true,
    result: buildSonarDto(
      created.id,
      false,
      scenarioType,
      templateCode,
      "v1.0",
      "COMPLETED",
      environment,
      input.productId,
      product.name,
      allocationAsOf,
      input.equityShockPct,
      input.horizonMonths,
      wantsAdvanced,
      yieldBps,
      components,
      totalImpactAmount,
      endingIllustrativeValue,
      assumptionSummary,
      FORMULA_VERSION_SONAR,
      fingerprint,
      created.createdAt.toISOString(),
      assumedBondDurationYears
    ),
  };
}

function buildSonarDto(
  scenarioRunId: string,
  idempotentHit: boolean,
  scenarioType: SonarScenarioType,
  scenarioTemplateCode: string,
  scenarioTemplateVersion: string,
  runStatus: SonarScenarioResultDTO["runStatus"],
  environment: FfsEnvironment,
  productId: string,
  productName: string,
  allocationAsOf: string,
  equityShockPct: number,
  horizonMonths: number,
  includeYieldShock: boolean,
  yieldShockBps: number | null,
  components: SonarScenarioComponentResultDTO[],
  totalImpactAmount: number,
  endingIllustrativeValue: number,
  assumptionSummary: string,
  formulaVersion: string,
  inputFingerprint: string,
  createdAt: string,
  assumedBondDurationYears: number
): SonarScenarioResultDTO {
  return {
    scenarioRunId,
    idempotentHit,
    scenarioType,
    scenarioTemplateCode,
    scenarioTemplateVersion,
    runStatus,
    environment,
    productId,
    productName,
    allocationAsOf,
    illustrativeBaseAmount: ILLUSTRATIVE_SONAR_BASE_IDR,
    equityShockPct,
    horizonMonths,
    includeYieldShock,
    yieldShockBps,
    totalImpactAmount,
    totalImpactPct: totalImpactAmount / ILLUSTRATIVE_SONAR_BASE_IDR,
    endingIllustrativeValue,
    assumptionSummary,
    formulaVersion,
    inputFingerprint,
    components,
    methodology: {
      title: "Asumsi skenario Sonar",
      formulaVersion,
      methodologyCode: scenarioTemplateCode,
      formulaDescription:
        "Dampak = Σ (nilai kelas aset ilustratif × perubahan harga hipotetis). Parameter batas divalidasi di server dan bukan portofolio aktual Anda.",
      inputFingerprint,
      rows: [
        { label: "Nilai ilustratif", value: formatRpId(ILLUSTRATIVE_SONAR_BASE_IDR) },
        { label: "Sumber alokasi", value: `FFS ${formatDateId(allocationAsOf)} (${environment})` },
        { label: "Penurunan saham", value: `${equityShockPct}%` },
        { label: "Sensitivitas obligasi", value: "25% dari penurunan saham" },
        {
          label: "Durasi obligasi ilustratif",
          value: `${formatNumId(assumedBondDurationYears, 1)} tahun`,
        },
        {
          label: "Kenaikan yield (Advanced)",
          value: includeYieldShock && yieldShockBps ? `+${yieldShockBps} bps` : "Tidak dipakai",
        },
        {
          label: "Horizon pengamatan",
          value: `${horizonMonths} bulan — pemulihan tidak diproyeksikan`,
        },
        { label: "Versi formula", value: formulaVersion },
        { label: "Fingerprint", value: inputFingerprint },
      ],
    },
    learningNote:
      "Perhatikan bagaimana porsi saham, obligasi, dan kas membentuk ukuran dampak. Ini bukan pertanda apa yang akan terjadi atau instruksi transaksi.",
    disclaimer: `${STANDARD_DISCLAIMER} Skenario ini bersifat hipotetis, bukan proyeksi pasar atau nasihat investasi.`,
    createdAt,
  };
}

/**
 * 9.5 GetFfsAnalysisRunResult — Owner check & isolasi environment (DT-23 §9.5).
 */
export async function getFfsAnalysisRunResult(params: {
  userId: string;
  runId: string;
  environment?: FfsEnvironment;
}): Promise<
  | {
      ok: true;
      run: {
        id: string;
        toolCode: string;
        runStatus: string;
        environment: FfsEnvironment;
        formulaVersion: string;
        methodologyCode: string;
        inputFingerprint: string;
        sourceQualityStatus: string;
        createdAt: string;
        metricCount: number;
      };
    }
  | { ok: false; statusCode: number; reasonCode: string; message: string }
> {
  const environment = params.environment ?? getActiveAnalysisEnvironment();
  const run = await prisma.ffsAnalysisRun.findUnique({
    where: { id: params.runId },
    include: { _count: { select: { metricResults: true } } },
  });

  if (!run) {
    return {
      ok: false,
      statusCode: 404,
      reasonCode: "RUN_NOT_FOUND",
      message: "Riwayat run analisis tidak ditemukan.",
    };
  }

  if (run.userId !== params.userId) {
    return {
      ok: false,
      statusCode: 403,
      reasonCode: "ACCESS_DENIED_OWNER_MISMATCH",
      message: "Anda tidak berwenang mengakses run analisis milik pengguna lain.",
    };
  }

  if (run.environment !== environment) {
    return {
      ok: false,
      statusCode: 404,
      reasonCode: "ENVIRONMENT_ISOLATION_MISMATCH",
      message: "Run tidak tersedia pada lingkungan aktif saat ini.",
    };
  }

  return {
    ok: true,
    run: {
      id: run.id,
      toolCode: run.toolCode,
      runStatus: run.runStatus,
      environment: run.environment,
      formulaVersion: run.formulaVersion,
      methodologyCode: run.methodologyCode,
      inputFingerprint: run.inputFingerprint,
      sourceQualityStatus: run.sourceQualityStatus,
      createdAt: run.createdAt.toISOString(),
      metricCount: run._count.metricResults,
    },
  };
}

/**
 * 9.8 ListPublishedSonarInsights — Hanya konten PUBLISHED, menyaring WITHDRAWN (DT-23 §9.8 & §14).
 */
export function listPublishedSonarInsights(params?: {
  includeWithdrawnForPreview?: boolean;
}): {
  marketPulse: SonarMarketPulseItemDTO[];
  monthlyRadar: typeof CURATED_MONTHLY_RADAR_ITEMS;
} {
  const marketPulse = CURATED_SONAR_MARKET_PULSE.filter((item) =>
    params?.includeWithdrawnForPreview ? true : item.status === "PUBLISHED"
  );
  return {
    marketPulse,
    monthlyRadar: CURATED_MONTHLY_RADAR_ITEMS,
  };
}

/**
 * 9.9 IngestHistoricalNavDataset — Internal/Admin only dengan validasi unik & positive NAV (DT-23 §9.9).
 */
export async function ingestHistoricalNavDataset(params: {
  actorUserId: string;
  actorRole: UserRole;
  input: IngestNavDatasetInput;
}): Promise<
  | {
      ok: true;
      acceptedCount: number;
      rejectedCount: number;
      datasetVersion: string;
    }
  | { ok: false; statusCode: number; reasonCode: string; message: string }
> {
  if (params.actorRole !== "ADMIN" && params.actorRole !== "CONTENT_MANAGER") {
    return {
      ok: false,
      statusCode: 403,
      reasonCode: "FORBIDDEN_ROLE",
      message: "Hanya Admin atau Content Manager yang dapat mengimpor dataset NAB.",
    };
  }

  const seenDates = new Set<string>();
  for (const obs of params.input.observations) {
    if (seenDates.has(obs.navDate)) {
      return {
        ok: false,
        statusCode: 409,
        reasonCode: "DUPLICATE_NAV_DATE_IN_BATCH",
        message: `Tanggal NAB duplikat ditemukan pada batch: ${obs.navDate}.`,
      };
    }
    seenDates.add(obs.navDate);
  }

  const now = new Date();
  const sourceAsOf = new Date(params.input.sourceDataAsOf);

  try {
    await prisma.$transaction(async (tx) => {
      for (const obs of params.input.observations) {
        await tx.fundNavObservation.create({
          data: {
            productId: params.input.productId,
            navDate: parseUtcDate(obs.navDate),
            navPerUnit: obs.navPerUnit,
            currencyCode: obs.currencyCode,
            sourceId: params.input.sourceId,
            sourceRecordRef: obs.sourceRecordRef ?? null,
            sourceDataAsOf: sourceAsOf,
            collectedAt: now,
            verifiedAt: now,
            verificationStatus: "VERIFIED",
            qualityStatus: "COMPLETE",
            environment: params.input.environment,
            datasetVersion: params.input.datasetVersion,
            sourcePayloadHash: params.input.sourcePayloadHash ?? null,
          },
        });
      }
    });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "P2002") {
      return {
        ok: false,
        statusCode: 409,
        reasonCode: "DUPLICATE_NAV_OBSERVATION",
        message:
          "Observasi NAB dengan kombinasi produk, tanggal, sumber, environment, dan dataset version yang sama sudah ada.",
      };
    }
    throw err;
  }

  await recordAuditLog({
    eventType: "NAV_DATASET_INGESTED",
    moduleCode: "PB-23",
    actorUserId: params.actorUserId,
    targetEntity: "fund_nav_observations",
    targetId: `${params.input.productId}:${params.input.datasetVersion}`,
    metadata: {
      sourceId: params.input.sourceId,
      environment: params.input.environment,
      acceptedCount: params.input.observations.length,
    },
  });

  return {
    ok: true,
    acceptedCount: params.input.observations.length,
    rejectedCount: 0,
    datasetVersion: params.input.datasetVersion,
  };
}

/**
 * Mengambil riwayat run gabungan (Analysis, DCA, Sonar) milik user pada environment aktif.
 */
export async function listUserRunHistory(params: {
  userId: string;
  environment: FfsEnvironment;
  limit?: number;
}): Promise<RunHistoryItemDTO[]> {
  const take = params.limit ?? 20;

  const [analysisRuns, dcaRuns, sonarRuns] = await Promise.all([
    prisma.ffsAnalysisRun.findMany({
      where: { userId: params.userId, environment: params.environment },
      orderBy: { createdAt: "desc" },
      take,
      include: {
        metricResults: {
          where: { metricCode: { in: ["CUMULATIVE_RETURN", "MAX_DRAWDOWN"] } },
        },
      },
    }),
    prisma.dcaSimulation.findMany({
      where: { userId: params.userId, environment: params.environment },
      orderBy: { createdAt: "desc" },
      take,
    }),
    prisma.sonarScenarioRun.findMany({
      where: { userId: params.userId, environment: params.environment },
      orderBy: { createdAt: "desc" },
      take,
      include: { results: true },
    }),
  ]);

  const catalogForNames = await resolveFfsProductCatalog(params.environment);
  const prodNameById = new Map<string, { name: string }>(
    catalogForNames.map((p) => [p.id, { name: p.name }])
  );
  const lookupProduct = (id: string) =>
    prodNameById.get(id) ?? findFfsProductRefById(id);

  const items: RunHistoryItemDTO[] = [];

  for (const r of analysisRuns) {
    const prod = r.primaryProductId
      ? lookupProduct(r.primaryProductId)
      : undefined;
    const toolLabel =
      r.toolCode === "FFS_COMPARISON"
        ? "Perbandingan FFS"
        : r.toolCode === "HISTORICAL_FFS_TRACKING"
          ? "Pelacakan FFS"
          : "Kinerja & Risiko";
    const cum = r.metricResults.find((m) => m.metricCode === "CUMULATIVE_RETURN");
    const mdd = r.metricResults.find((m) => m.metricCode === "MAX_DRAWDOWN");
    const summary =
      cum?.valueNumeric != null && mdd?.valueNumeric != null
        ? `Return ${formatPctId(Number(cum.valueNumeric))} · MDD ${formatPctId(Number(mdd.valueNumeric))}`
        : `Status ${r.runStatus} · Kualitas ${r.sourceQualityStatus}`;
    items.push({
      id: r.id,
      kind: "ANALYSIS",
      toolLabel,
      title: prod ? `${toolLabel} — ${prod.name}` : toolLabel,
      summary,
      status: r.runStatus,
      environment: r.environment,
      isIllustrativeDemo: r.environment === "DEMO",
      formulaVersion: r.formulaVersion,
      inputFingerprint: r.inputFingerprint,
      createdAt: r.createdAt.toISOString(),
    });
  }

  for (const d of dcaRuns) {
    const prod = lookupProduct(d.productId);
    const fin = toNumberOrNull(d.endingValue);
    const tot = toNumberOrNull(d.totalContribution);
    items.push({
      id: d.id,
      kind: "DCA",
      toolLabel: "DCA Simulator",
      title: `DCA ${prod?.name ?? d.productId} · ${formatRpId(Number(d.contributionAmount))}`,
      summary:
        fin !== null && tot !== null
          ? `Nilai akhir ${formatRpId(fin)} dari ${formatRpId(tot)}`
          : `Status ${d.simulationStatus}`,
      status: d.simulationStatus,
      environment: d.environment,
      isIllustrativeDemo: d.simulationMode === "DEMO",
      formulaVersion: d.formulaVersion,
      inputFingerprint: d.inputFingerprint,
      createdAt: d.createdAt.toISOString(),
    });
  }

  for (const s of sonarRuns) {
    const payload = (s.inputPayload ?? {}) as Record<string, unknown>;
    const prodId = typeof payload.productId === "string" ? payload.productId : "";
    const prod = prodId ? lookupProduct(prodId) : undefined;
    const totalImpact = s.results.reduce(
      (acc, res) => acc + (toNumberOrNull(res.impactValue) ?? 0),
      0
    );
    items.push({
      id: s.id,
      kind: "SONAR",
      toolLabel:
        s.scenarioType === "ADVANCED_SIMULATION"
          ? "Sonar Advanced"
          : "Sonar Guard",
      title: `Skenario ${payload.equityShockPct ?? ""}% · ${prod?.name ?? "Ilustratif"}`,
      summary: `Dampak hipotetis ${formatRpId(totalImpact)} dari Rp10.000.000 ilustratif`,
      status: s.runStatus,
      environment: s.environment,
      isIllustrativeDemo: true,
      formulaVersion: s.formulaVersion,
      inputFingerprint: s.inputFingerprint,
      createdAt: s.createdAt.toISOString(),
    });
  }

  items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return items.slice(0, take);
}

/**
 * Context loader utama untuk halaman /ffs-lab/analysis (GET /api/ffs-analysis).
 */
export async function getFfsAnalysisContext(params: {
  user: { id: string; fullName: string; role: UserRole };
  environment?: FfsEnvironment;
  now?: Date;
}): Promise<FfsAnalysisContextResponseDTO> {
  const now = params.now ?? new Date();
  const environment = params.environment ?? getActiveAnalysisEnvironment();

  const entitlement = await evaluateFfsLabToolAccess({
    userId: params.user.id,
    environment,
    touchActivity: true,
    now,
  });

  // Jika tidak punya sesi aktif PB-21, jangan kembalikan data analitik/riwayat (fail-closed)
  if (!entitlement.allowed) {
    return {
      ok: true,
      isDemoMode: environment !== "LIVE",
      environment,
      dataAsOf: DEMO_DATA_AS_OF,
      user: params.user,
      entitlement,
      products: [],
      runs: [],
      sonarInsights: { marketPulse: [], monthlyRadar: [] },
    };
  }

  if (environment === "DEMO") {
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });
  }

  const [navGroups, snapshots, runs, catalogProducts] = await Promise.all([
    prisma.fundNavObservation.groupBy({
      by: ["productId"],
      where: { environment, verificationStatus: "VERIFIED" },
      _count: { _all: true },
      _min: { navDate: true },
      _max: { navDate: true },
    }),
    prisma.ffsSnapshot.findMany({
      where: { environment, snapshotStatus: "PUBLISHED" },
      orderBy: [{ dataAsOf: "asc" }, { snapshotVersion: "asc" }],
      select: {
        id: true,
        snapshotCode: true,
        productId: true,
        dataAsOf: true,
        reportingPeriodLabel: true,
        qualityStatus: true,
      },
    }),
    listUserRunHistory({ userId: params.user.id, environment, limit: 20 }),
    resolveFfsProductCatalog(environment),
  ]);

  const navByProduct = new Map(navGroups.map((g) => [g.productId, g]));
  const snapsByProduct = new Map<string, typeof snapshots>();
  for (const snap of snapshots) {
    const arr = snapsByProduct.get(snap.productId) ?? [];
    arr.push(snap);
    snapsByProduct.set(snap.productId, arr);
  }

  const baseRefs =
    catalogProducts.length > 0
      ? catalogProducts.map(toExplorerProductRef)
      : FFS_EXPLORER_PRODUCT_REFS;

  const products: FfsAnalysisProductCatalogDTO[] = baseRefs.map(
    (p) => {
      const nav = navByProduct.get(p.id);
      const pSnaps = snapsByProduct.get(p.id) ?? [];
      return {
        ...p,
        hasNavSeries: (nav?._count._all ?? 0) > 0,
        navObservationCount: nav?._count._all ?? 0,
        navMinDate: nav?._min.navDate ? toIsoDate(nav._min.navDate) : null,
        navMaxDate: nav?._max.navDate ? toIsoDate(nav._max.navDate) : null,
        publishedSnapshots: pSnaps.map((s) => ({
          snapshotId: s.id,
          snapshotCode: s.snapshotCode,
          productId: s.productId,
          dataAsOf: toIsoDate(s.dataAsOf),
          reportingPeriodLabel: s.reportingPeriodLabel,
          qualityStatus: s.qualityStatus,
        })),
      };
    }
  );

  return {
    ok: true,
    isDemoMode: environment !== "LIVE",
    environment,
    dataAsOf: DEMO_DATA_AS_OF,
    user: params.user,
    entitlement,
    products,
    runs,
    sonarInsights: listPublishedSonarInsights(),
  };
}
