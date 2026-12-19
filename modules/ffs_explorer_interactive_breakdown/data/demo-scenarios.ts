import type {
  FfsExplorerContextResponseDTO,
  FfsExplorerScenarioId,
  FfsSnapshotDetailDTO,
  FfsSnapshotSummaryDTO,
} from "../types/ffs-explorer";
import { FFS_EXPLORER_PRODUCT_REFS } from "./product-catalog-ref";

export const FFS_EXPLORER_SCENARIO_OPTIONS: Array<{
  id: FfsExplorerScenarioId;
  label: string;
}> = [
  { id: "LIVE_DB", label: "Data Akun & Sesi Aktif (DB)" },
  { id: "ok", label: "Demo: Normal (Sesi Aktif)" },
  { id: "noexp", label: "Demo: Penjelasan belum disetujui" },
  { id: "off", label: "Demo: Produk dinonaktifkan" },
  { id: "err", label: "Demo: Gangguan jaringan" },
  { id: "sess", label: "Demo: Sesi FFS Lab berakhir" },
];

function computeAgeDays(isoDate: string): number {
  const diff = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, Math.floor(diff / 86_400_000));
}

function buildDemoSnapshotDetail(params: {
  id: string;
  code: string;
  productId: string;
  version: number;
  dataAsOf: string;
  periodLabel: string;
  qualityStatus: "COMPLETE" | "PARTIAL";
  nav: number;
  aum: number;
  er: number;
  benchmark: string | null;
  allocations: Array<[string, string, number]>;
  holdings: Array<[string, number, string]>;
  returns: Array<[string, string, number]> | null;
  hasSafeSource: boolean;
  hiddenNonPublishedCount?: number;
}): FfsSnapshotDetailDTO {
  const product =
    FFS_EXPLORER_PRODUCT_REFS.find((p) => p.id === params.productId) ??
    FFS_EXPLORER_PRODUCT_REFS[0];
  const ageDays = computeAgeDays(params.dataAsOf);
  const freshnessStatus = ageDays > 60 ? "OUTDATED" : "FRESH";
  const srcTitle = `FFS ${params.periodLabel} — ${product.fundManager} (fiktif)`;
  const collectedAt = new Date(
    new Date(params.dataAsOf).getTime() + 2 * 86_400_000
  ).toISOString();

  const metrics: FfsSnapshotDetailDTO["metrics"] = [
    {
      id: `${params.id}-nav`,
      metricCode: "NAV_PER_UNIT",
      valueNumeric: params.nav,
      valueText: null,
      unitCode: "IDR_PER_UNIT",
      currencyCode: "IDR",
      periodLabel: null,
      componentStatus: "AVAILABLE",
      sourcePageNumber: 1,
      sourceNote: null,
      displayOrder: 1,
    },
    {
      id: `${params.id}-aum`,
      metricCode: "AUM",
      valueNumeric: params.aum,
      valueText: null,
      unitCode: "IDR",
      currencyCode: "IDR",
      periodLabel: null,
      componentStatus: "AVAILABLE",
      sourcePageNumber: 1,
      sourceNote: null,
      displayOrder: 2,
    },
    {
      id: `${params.id}-er`,
      metricCode: "EXPENSE_RATIO",
      valueNumeric: params.er,
      valueText: null,
      unitCode: "PERCENT",
      currencyCode: null,
      periodLabel: "per tahun",
      componentStatus: "AVAILABLE",
      sourcePageNumber: 2,
      sourceNote: null,
      displayOrder: 3,
    },
  ];

  if (params.benchmark) {
    metrics.push({
      id: `${params.id}-bm`,
      metricCode: "BENCHMARK_NAME",
      valueNumeric: null,
      valueText: params.benchmark,
      unitCode: "TEXT",
      currencyCode: null,
      periodLabel: null,
      componentStatus: "AVAILABLE",
      sourcePageNumber: 1,
      sourceNote: null,
      displayOrder: 4,
    });
  }

  const reportedReturns = (params.returns ?? []).map(([code, label, val]) => ({
    metricCode: code,
    periodLabel: label,
    valuePercentage: val,
    sourcePageNumber: 3,
  }));

  const allocations = params.allocations.map(([code, label, weight], idx) => ({
    id: `${params.id}-al-${idx}`,
    categoryCode: code,
    categoryLabelSource: label,
    weightPercentage: weight,
    marketValueAmount: null,
    currencyCode: null,
    sourcePageNumber: 2,
    displayOrder: idx,
  }));

  const sumPct = Number(
    allocations.reduce((a, b) => a + (b.weightPercentage ?? 0), 0).toFixed(2)
  );

  const missingComponents: string[] = [];
  if (!params.benchmark) missingComponents.push("Benchmark");
  if (!params.returns) missingComponents.push("Kinerja");

  return {
    schemaVersion: "pb22-v1.0",
    correlationId: "COR-DEMO01",
    product,
    snapshot: {
      id: params.id,
      snapshotCode: params.code,
      snapshotVersion: params.version,
      dataAsOf: params.dataAsOf,
      reportingPeriodLabel: params.periodLabel,
      reportingPeriodStart: null,
      reportingPeriodEnd: params.dataAsOf,
      ingestedAt: collectedAt,
      publishedAt: collectedAt,
      snapshotStatus: "PUBLISHED",
      qualityStatus: params.qualityStatus,
      freshnessStatus,
      ageDays,
      freshnessThresholdDays: 60,
      environment: "DEMO",
      isDemo: true,
      supersedesSnapshotId: null,
    },
    sourceDocument: {
      id: `doc-${params.id}`,
      productId: product.id,
      sourceType: "DEMO",
      sourceName: product.fundManager,
      documentTitle: srcTitle,
      hasSafeSource: params.hasSafeSource,
      mimeType: params.hasSafeSource ? "application/pdf" : null,
      reportingPeriodStart: null,
      reportingPeriodEnd: params.dataAsOf,
      documentPublishedAt: collectedAt,
      collectedAt,
      documentStatus: "ACCEPTED",
      environment: "DEMO",
    },
    metrics,
    allocations,
    allocationSumPercentage: sumPct,
    allocationSumDiffersFrom100: Math.abs(sumPct - 100) > 0.05,
    topHoldings: params.holdings.map(([name, weight, type], idx) => ({
      id: `${params.id}-hl-${idx}`,
      rankPosition: idx + 1,
      holdingName: name,
      instrumentIdentifier: null,
      holdingType: type,
      portfolioWeightPercentage: weight,
      marketValueAmount: null,
      currencyCode: null,
      sectorLabel: null,
      countryCode: null,
      sourcePageNumber: 3,
    })),
    reportedReturns,
    missingComponents,
    hiddenNonPublishedCount: params.hiddenNonPublishedCount ?? 0,
  };
}

export const DEMO_SNAPSHOTS_BY_PRODUCT: Record<string, FfsSnapshotDetailDTO[]> =
  {
    "prod-sim-rdpu-nusantara": [
      buildDemoSnapshotDetail({
        id: "demo-sn-rdpu-2611",
        code: "SN-RDPU-2611-V1",
        productId: "prod-sim-rdpu-nusantara",
        version: 1,
        dataAsOf: "2026-11-30T00:00:00.000Z",
        periodLabel: "November 2026",
        qualityStatus: "COMPLETE",
        nav: 1847.321,
        aum: 1_820_000_000_000,
        er: 0.55,
        benchmark: "Rata-rata bunga deposito 1 bulan",
        allocations: [
          ["DEPOSIT", "Deposito", 61.8],
          ["SBN_SBI_SHORT", "SBN/SBI ≤ 1 tahun", 21.4],
          ["CORP_BOND_SHORT", "Obligasi ≤ 1 tahun", 14.2],
          ["CASH_EQUIV", "Kas & setara kas", 2.6],
        ],
        holdings: [
          ["Deposito Bank Contoh A", 14.2, "Deposito"],
          ["Deposito Bank Contoh B", 12.8, "Deposito"],
          ["Deposito Bank Contoh C", 11.5, "Deposito"],
          ["SBN Jangka Pendek Seri I", 10.9, "SBN"],
          ["Deposito Bank Contoh D", 9.7, "Deposito"],
          ["SBI Seri II", 8.6, "SBI"],
          ["Obligasi Korporasi ≤1 th Contoh E", 7.4, "Obligasi"],
          ["Deposito Bank Contoh F", 6.1, "Deposito"],
        ],
        returns: [
          ["FFS_REPORTED_RETURN_1M", "1 bulan", 0.38],
          ["FFS_REPORTED_RETURN_3M", "3 bulan", 1.14],
          ["FFS_REPORTED_RETURN_YTD", "Tahun berjalan", 3.92],
          ["FFS_REPORTED_RETURN_1Y", "1 tahun", 4.31],
        ],
        hasSafeSource: true,
      }),
      buildDemoSnapshotDetail({
        id: "demo-sn-rdpu-2610",
        code: "SN-RDPU-2610-V1",
        productId: "prod-sim-rdpu-nusantara",
        version: 1,
        dataAsOf: "2026-10-31T00:00:00.000Z",
        periodLabel: "Oktober 2026",
        qualityStatus: "COMPLETE",
        nav: 1839.9317,
        aum: 1_798_160_000_000,
        er: 0.55,
        benchmark: "Rata-rata bunga deposito 1 bulan",
        allocations: [
          ["DEPOSIT", "Deposito", 61.8],
          ["SBN_SBI_SHORT", "SBN/SBI ≤ 1 tahun", 21.4],
          ["CORP_BOND_SHORT", "Obligasi ≤ 1 tahun", 14.2],
          ["CASH_EQUIV", "Kas & setara kas", 2.6],
        ],
        holdings: [
          ["Deposito Bank Contoh A", 13.9, "Deposito"],
          ["Deposito Bank Contoh B", 12.5, "Deposito"],
          ["Deposito Bank Contoh C", 11.3, "Deposito"],
          ["SBN Jangka Pendek Seri I", 10.7, "SBN"],
          ["Deposito Bank Contoh D", 9.5, "Deposito"],
          ["SBI Seri II", 8.4, "SBI"],
        ],
        returns: [
          ["FFS_REPORTED_RETURN_1M", "1 bulan", 0.34],
          ["FFS_REPORTED_RETURN_3M", "3 bulan", 1.03],
          ["FFS_REPORTED_RETURN_YTD", "Tahun berjalan", 3.53],
          ["FFS_REPORTED_RETURN_1Y", "1 tahun", 3.88],
        ],
        hasSafeSource: true,
      }),
    ],
    "prod-sim-rdpt-samudra": [
      buildDemoSnapshotDetail({
        id: "demo-sn-rdpt-2611",
        code: "SN-RDPT-2611-V1",
        productId: "prod-sim-rdpt-samudra",
        version: 1,
        dataAsOf: "2026-11-30T00:00:00.000Z",
        periodLabel: "November 2026",
        qualityStatus: "COMPLETE",
        nav: 1612.7745,
        aum: 3_410_000_000_000,
        er: 1.25,
        benchmark: "Indeks obligasi pemerintah (simulasi)",
        allocations: [
          ["GOV_BOND", "Obligasi pemerintah", 71.2],
          ["CORP_BOND", "Obligasi korporasi", 22.6],
          ["MONEY_MARKET", "Pasar uang", 6.2],
        ],
        holdings: [
          ["Obligasi Pemerintah Seri A (10 th)", 18.4, "Obligasi Pemerintah"],
          ["Obligasi Pemerintah Seri B (5 th)", 14.1, "Obligasi Pemerintah"],
          ["Obligasi Pemerintah Seri C (15 th)", 11.6, "Obligasi Pemerintah"],
          ["Obligasi Pemerintah Seri D (20 th)", 9.3, "Obligasi Pemerintah"],
          ["Obligasi Korporasi AAA Contoh F", 7.9, "Obligasi Korporasi"],
          ["Obligasi Korporasi AA+ Contoh G", 6.4, "Obligasi Korporasi"],
          ["Obligasi Pemerintah Seri E (7 th)", 5.2, "Obligasi Pemerintah"],
          ["Sukuk Korporasi AAA Contoh H", 4.1, "Sukuk"],
        ],
        returns: [
          ["FFS_REPORTED_RETURN_1M", "1 bulan", 0.52],
          ["FFS_REPORTED_RETURN_3M", "3 bulan", 1.63],
          ["FFS_REPORTED_RETURN_YTD", "Tahun berjalan", 5.84],
          ["FFS_REPORTED_RETURN_1Y", "1 tahun", 6.12],
        ],
        hasSafeSource: true,
        hiddenNonPublishedCount: 2,
      }),
      buildDemoSnapshotDetail({
        id: "demo-sn-rdpt-2610",
        code: "SN-RDPT-2610-V1",
        productId: "prod-sim-rdpt-samudra",
        version: 1,
        dataAsOf: "2026-10-31T00:00:00.000Z",
        periodLabel: "Oktober 2026",
        qualityStatus: "COMPLETE",
        nav: 1606.3234,
        aum: 3_369_080_000_000,
        er: 1.25,
        benchmark: "Indeks obligasi pemerintah (simulasi)",
        allocations: [
          ["GOV_BOND", "Obligasi pemerintah", 71.2],
          ["CORP_BOND", "Obligasi korporasi", 22.6],
          ["MONEY_MARKET", "Pasar uang", 6.2],
        ],
        holdings: [
          ["Obligasi Pemerintah Seri A (10 th)", 18.0, "Obligasi Pemerintah"],
          ["Obligasi Pemerintah Seri B (5 th)", 13.8, "Obligasi Pemerintah"],
          ["Obligasi Pemerintah Seri C (15 th)", 11.4, "Obligasi Pemerintah"],
          ["Obligasi Pemerintah Seri D (20 th)", 9.1, "Obligasi Pemerintah"],
          ["Obligasi Korporasi AAA Contoh F", 7.7, "Obligasi Korporasi"],
          ["Obligasi Korporasi AA+ Contoh G", 6.3, "Obligasi Korporasi"],
        ],
        returns: [
          ["FFS_REPORTED_RETURN_1M", "1 bulan", 0.47],
          ["FFS_REPORTED_RETURN_3M", "3 bulan", 1.47],
          ["FFS_REPORTED_RETURN_YTD", "Tahun berjalan", 5.26],
          ["FFS_REPORTED_RETURN_1Y", "1 tahun", 5.51],
        ],
        hasSafeSource: true,
        hiddenNonPublishedCount: 2,
      }),
      buildDemoSnapshotDetail({
        id: "demo-sn-rdpt-2609",
        code: "SN-RDPT-2609-V2",
        productId: "prod-sim-rdpt-samudra",
        version: 2,
        dataAsOf: "2026-09-30T00:00:00.000Z",
        periodLabel: "September 2026",
        qualityStatus: "COMPLETE",
        nav: 1599.8723,
        aum: 3_328_160_000_000,
        er: 1.25,
        benchmark: "Indeks obligasi pemerintah (simulasi)",
        allocations: [
          ["GOV_BOND", "Obligasi pemerintah", 71.2],
          ["CORP_BOND", "Obligasi korporasi", 22.6],
          ["MONEY_MARKET", "Pasar uang", 6.2],
        ],
        holdings: [
          ["Obligasi Pemerintah Seri A (10 th)", 17.7, "Obligasi Pemerintah"],
          ["Obligasi Pemerintah Seri B (5 th)", 13.5, "Obligasi Pemerintah"],
          ["Obligasi Pemerintah Seri C (15 th)", 11.1, "Obligasi Pemerintah"],
          ["Obligasi Pemerintah Seri D (20 th)", 8.9, "Obligasi Pemerintah"],
          ["Obligasi Korporasi AAA Contoh F", 7.6, "Obligasi Korporasi"],
          ["Obligasi Korporasi AA+ Contoh G", 6.1, "Obligasi Korporasi"],
        ],
        returns: [
          ["FFS_REPORTED_RETURN_1M", "1 bulan", 0.42],
          ["FFS_REPORTED_RETURN_3M", "3 bulan", 1.3],
          ["FFS_REPORTED_RETURN_YTD", "Tahun berjalan", 4.67],
          ["FFS_REPORTED_RETURN_1Y", "1 tahun", 4.9],
        ],
        hasSafeSource: false, // AC-20: dokumen gagal dibuka
        hiddenNonPublishedCount: 2,
      }),
    ],
    "prod-sim-campuran-arunika": [
      buildDemoSnapshotDetail({
        id: "demo-sn-camp-2611",
        code: "SN-CAMP-2611-V1",
        productId: "prod-sim-campuran-arunika",
        version: 1,
        dataAsOf: "2026-11-30T00:00:00.000Z",
        periodLabel: "November 2026",
        qualityStatus: "PARTIAL",
        nav: 2205.9013,
        aum: 1_070_000_000_000,
        er: 1.85,
        benchmark: null,
        allocations: [
          ["EQUITY", "Saham", 49.1],
          ["BOND", "Obligasi", 38.4],
          ["MONEY_MARKET", "Pasar uang", 12.5],
        ],
        holdings: [
          ["Obligasi Pemerintah Seri A", 17.5, "Obligasi"],
          ["Saham Bank Contoh A", 8.9, "Saham"],
          ["Obligasi Pemerintah Seri B", 8.2, "Obligasi"],
          ["Saham Telekomunikasi Contoh B", 5.6, "Saham"],
          ["Saham Bank Contoh C", 5.1, "Saham"],
          ["Obligasi Korporasi Contoh D", 4.7, "Obligasi"],
          ["Saham Konsumer Contoh E", 4.2, "Saham"],
          ["Saham Energi Contoh F", 3.4, "Saham"],
        ],
        returns: null,
        hasSafeSource: true,
      }),
      buildDemoSnapshotDetail({
        id: "demo-sn-camp-2610",
        code: "SN-CAMP-2610-V1",
        productId: "prod-sim-campuran-arunika",
        version: 1,
        dataAsOf: "2026-10-31T00:00:00.000Z",
        periodLabel: "Oktober 2026",
        qualityStatus: "COMPLETE",
        nav: 2197.0777,
        aum: 1_057_160_000_000,
        er: 1.85,
        benchmark: "50% indeks saham + 50% indeks obligasi (simulasi)",
        allocations: [
          ["EQUITY", "Saham", 49.1],
          ["BOND", "Obligasi", 38.4],
          ["MONEY_MARKET", "Pasar uang", 12.3],
        ],
        holdings: [
          ["Obligasi Pemerintah Seri A", 17.2, "Obligasi"],
          ["Saham Bank Contoh A", 8.7, "Saham"],
          ["Obligasi Pemerintah Seri B", 8.0, "Obligasi"],
          ["Saham Telekomunikasi Contoh B", 5.5, "Saham"],
          ["Saham Bank Contoh C", 5.0, "Saham"],
          ["Obligasi Korporasi Contoh D", 4.6, "Obligasi"],
        ],
        returns: [
          ["FFS_REPORTED_RETURN_1M", "1 bulan", 0.64],
          ["FFS_REPORTED_RETURN_3M", "3 bulan", 1.85],
          ["FFS_REPORTED_RETURN_YTD", "Tahun berjalan", 5.68],
          ["FFS_REPORTED_RETURN_1Y", "1 tahun", 6.19],
        ],
        hasSafeSource: true,
      }),
    ],
    "prod-sim-saham-dwipa": [
      buildDemoSnapshotDetail({
        id: "demo-sn-saha-2606",
        code: "SN-SAHA-2606-V1",
        productId: "prod-sim-saham-dwipa",
        version: 1,
        dataAsOf: "2026-06-30T00:00:00.000Z",
        periodLabel: "Semester I 2026",
        qualityStatus: "COMPLETE",
        nav: 3041.225,
        aum: 760_000_000_000,
        er: 2.05,
        benchmark: "Indeks saham gabungan (simulasi)",
        allocations: [
          ["EQUITY", "Saham", 94.6],
          ["CASH_EQUIV", "Kas & setara kas", 5.4],
        ],
        holdings: [
          ["Saham Bank Contoh A", 9.8, "Saham"],
          ["Saham Bank Contoh B", 8.7, "Saham"],
          ["Saham Telekomunikasi Contoh C", 7.9, "Saham"],
          ["Saham Konsumer Contoh D", 6.4, "Saham"],
          ["Saham Energi Contoh E", 5.8, "Saham"],
          ["Saham Bank Contoh F", 5.2, "Saham"],
          ["Saham Barang Baku Contoh G", 4.6, "Saham"],
          ["Saham Konsumer Contoh H", 4.1, "Saham"],
        ],
        returns: [
          ["FFS_REPORTED_RETURN_1M", "1 bulan", -1.12],
          ["FFS_REPORTED_RETURN_3M", "3 bulan", 2.4],
          ["FFS_REPORTED_RETURN_YTD", "Tahun berjalan", 6.75],
          ["FFS_REPORTED_RETURN_1Y", "1 tahun", 8.03],
        ],
        hasSafeSource: true,
      }),
    ],
    "prod-sim-terproteksi-cakrawala": [],
  };

export function toDemoSnapshotSummaries(
  productId: string
): FfsSnapshotSummaryDTO[] {
  const list = DEMO_SNAPSHOTS_BY_PRODUCT[productId] ?? [];
  return list.map((d) => ({
    id: d.snapshot.id,
    snapshotCode: d.snapshot.snapshotCode,
    productId: d.product.id,
    snapshotVersion: d.snapshot.snapshotVersion,
    dataAsOf: d.snapshot.dataAsOf,
    reportingPeriodLabel: d.snapshot.reportingPeriodLabel,
    publishedAt: d.snapshot.publishedAt,
    qualityStatus: d.snapshot.qualityStatus,
    freshnessStatus: d.snapshot.freshnessStatus,
    ageDays: d.snapshot.ageDays,
    freshnessThresholdDays: d.snapshot.freshnessThresholdDays,
    environment: d.snapshot.environment,
    isDemo: d.snapshot.isDemo,
    sourceTitle: d.sourceDocument.documentTitle,
    sourceName: d.sourceDocument.sourceName,
    sourceType: d.sourceDocument.sourceType,
  }));
}

export function buildDemoExplorerContext(
  scenario: Exclude<FfsExplorerScenarioId, "LIVE_DB">,
  productId = "prod-sim-rdpt-samudra"
): FfsExplorerContextResponseDTO {
  const details = DEMO_SNAPSHOTS_BY_PRODUCT[productId] ?? [];
  const first = details[0] ?? null;
  return {
    ok: true,
    isDemoMode: true,
    environment: "DEMO",
    user: {
      id: "demo-dimas",
      fullName: "Dimas Prakoso",
      role: "USER",
      packageName: "Plus",
    },
    session:
      scenario === "sess"
        ? null
        : {
            id: "demo-session-fl5898",
            sessionNumber: "FL-5898",
            productId,
            idleRemainingSeconds: 1800,
          },
    products: FFS_EXPLORER_PRODUCT_REFS,
    selectedProductId: productId,
    snapshots: scenario === "sess" ? [] : toDemoSnapshotSummaries(productId),
    hiddenNonPublishedCount: first?.hiddenNonPublishedCount ?? 0,
    initialSnapshotDetail: scenario === "sess" ? null : first,
  };
}
