import crypto from "crypto";
import type {
  CatalogueEnvironment,
  FfsEnvironment,
  MutualFundCategoryCode,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { ensureDemoCatalogueDataSeeded } from "@/modules/mutual_fund_product_catalogue/lib/demo-bootstrap";
import type { SimulatedFfsProductDTO } from "@/modules/ffs_lab_access_management/types/ffs-lab-access";
import { SIMULATED_FFS_PRODUCTS } from "@/modules/ffs_lab_access_management/data/simulated-products";
import type { FfsProductRefDTO } from "../types/ffs-explorer";
import { FFS_EXPLORER_PRODUCT_REFS } from "../data/product-catalog-ref";

/**
 * Pemetaan ID stub lama (PB-21/PB-22) ke externalCode katalog resmi (PB-24)
 * agar tautan lama dan riwayat sesi eksisting tetap berfungsi mulus.
 */
export const LEGACY_SIM_TO_EXTERNAL_CODE: Record<string, string> = {
  "prod-sim-rdpu-nusantara": "PRD-0001-SIM",
  "prod-sim-rdpt-samudra": "PRD-0004-SIM",
  "prod-sim-campuran-arunika": "PRD-0007-SIM",
  "prod-sim-saham-dwipa": "PRD-0010-SIM",
};

const NAV_SOURCE_ID = "SIM-NAV-DEMO";
const NAV_DATASET_VERSION = "SIM-NAV-DEMO-V1";
const MIN_EXPECTED_NAV_COUNT = 700;
const DAY_MS = 86_400_000;
const RISK_SCHEME_CODE = "ORCA_RISK_SCHEME_V1";

const OCT_AS_OF = new Date("2026-10-31T00:00:00.000Z");
const NOV_AS_OF = new Date("2026-11-30T00:00:00.000Z");
const NAV_START = new Date("2023-11-01T00:00:00.000Z");
const NAV_END = new Date("2026-11-30T00:00:00.000Z");

type CategoryProfile = {
  shortCategory: SimulatedFfsProductDTO["category"];
  riskLabel: string;
  benchmark: string;
  baseNav: number;
  baseAumTrillion: number;
  baseExpenseRatio: number;
  driftDaily: number;
  sigmaDaily: number;
  dipMagnitude: number;
  allocOct: Array<{ code: string; label: string; weight: number }>;
  allocNov: Array<{ code: string; label: string; weight: number }>;
  holdingsOct: Array<{
    name: string;
    ticker: string | null;
    type: string;
    weight: number;
    sector: string;
  }>;
  holdingsNov: Array<{
    name: string;
    ticker: string | null;
    type: string;
    weight: number;
    sector: string;
  }>;
};

const CATEGORY_PROFILES: Record<MutualFundCategoryCode, CategoryProfile> = {
  RDPU: {
    shortCategory: "RDPU",
    riskLabel: "Rendah",
    benchmark: "Rata-rata Deposito 1 Bulan (Net)",
    baseNav: 1320,
    baseAumTrillion: 1.45,
    baseExpenseRatio: 0.55,
    driftDaily: 0.00018,
    sigmaDaily: 0.00025,
    dipMagnitude: 0.0,
    allocOct: [
      { code: "DEPOSIT", label: "Deposito Berjangka", weight: 52 },
      { code: "MONEY_MARKET_BOND", label: "Obligasi <= 1 Tahun", weight: 41 },
      { code: "CASH_EQUIV", label: "Kas & Setara Kas", weight: 7 },
    ],
    allocNov: [
      { code: "DEPOSIT", label: "Deposito Berjangka", weight: 50 },
      { code: "MONEY_MARKET_BOND", label: "Obligasi <= 1 Tahun", weight: 43 },
      { code: "CASH_EQUIV", label: "Kas & Setara Kas", weight: 7 },
    ],
    holdingsOct: [
      { name: "Deposito Bank Nusantara Tbk (Simulasi)", ticker: null, type: "DEPOSIT", weight: 9.5, sector: "Perbankan" },
      { name: "Deposito Bank Samudra Tbk (Simulasi)", ticker: null, type: "DEPOSIT", weight: 9.0, sector: "Perbankan" },
      { name: "SBI 6 Bulan Seri SIM-01", ticker: "SBI-SIM01", type: "MONEY_MARKET", weight: 8.4, sector: "Pemerintah" },
      { name: "Obligasi Berkelanjutan Alpha I (<= 1 Thn)", ticker: "OBLA01", type: "BOND", weight: 7.2, sector: "Keuangan" },
      { name: "Deposito Bank Bahari Tbk (Simulasi)", ticker: null, type: "DEPOSIT", weight: 6.8, sector: "Perbankan" },
      { name: "SRBI 9 Bulan Seri SIM-09", ticker: "SRBI-SIM09", type: "MONEY_MARKET", weight: 6.1, sector: "Pemerintah" },
    ],
    holdingsNov: [
      { name: "Deposito Bank Nusantara Tbk (Simulasi)", ticker: null, type: "DEPOSIT", weight: 9.1, sector: "Perbankan" },
      { name: "Deposito Bank Samudra Tbk (Simulasi)", ticker: null, type: "DEPOSIT", weight: 9.4, sector: "Perbankan" },
      { name: "SBI 6 Bulan Seri SIM-01", ticker: "SBI-SIM01", type: "MONEY_MARKET", weight: 8.8, sector: "Pemerintah" },
      { name: "Obligasi Berkelanjutan Alpha I (<= 1 Thn)", ticker: "OBLA01", type: "BOND", weight: 7.5, sector: "Keuangan" },
      { name: "Deposito Bank Bahari Tbk (Simulasi)", ticker: null, type: "DEPOSIT", weight: 6.4, sector: "Perbankan" },
      { name: "SRBI 9 Bulan Seri SIM-09", ticker: "SRBI-SIM09", type: "MONEY_MARKET", weight: 6.7, sector: "Pemerintah" },
    ],
  },
  RDPT: {
    shortCategory: "RDPT",
    riskLabel: "Sedang",
    benchmark: "Indeks Obligasi Pemerintah 5Y",
    baseNav: 1680,
    baseAumTrillion: 2.35,
    baseExpenseRatio: 1.15,
    driftDaily: 0.00028,
    sigmaDaily: 0.0022,
    dipMagnitude: 0.0012,
    allocOct: [
      { code: "GOV_BOND", label: "Obligasi Pemerintah", weight: 68 },
      { code: "CORP_BOND", label: "Obligasi Korporasi", weight: 24 },
      { code: "CASH_EQUIV", label: "Kas & Setara Kas", weight: 8 },
    ],
    allocNov: [
      { code: "GOV_BOND", label: "Obligasi Pemerintah", weight: 70 },
      { code: "CORP_BOND", label: "Obligasi Korporasi", weight: 22 },
      { code: "CASH_EQUIV", label: "Kas & Setara Kas", weight: 8 },
    ],
    holdingsOct: [
      { name: "SUN Seri FR0096 (Simulasi)", ticker: "FR0096-SIM", type: "GOV_BOND", weight: 14.2, sector: "Pemerintah" },
      { name: "SUN Seri FR0098 (Simulasi)", ticker: "FR0098-SIM", type: "GOV_BOND", weight: 12.8, sector: "Pemerintah" },
      { name: "SBSN Seri PBS036 (Simulasi)", ticker: "PBS036-SIM", type: "GOV_BOND", weight: 10.5, sector: "Pemerintah" },
      { name: "Obligasi Korporasi AAA Beta (Simulasi)", ticker: "OBLB03", type: "CORP_BOND", weight: 8.6, sector: "Infrastruktur" },
      { name: "SUN Seri FR0100 (Simulasi)", ticker: "FR0100-SIM", type: "GOV_BOND", weight: 7.9, sector: "Pemerintah" },
      { name: "Deposito Bank Kustodian (Simulasi)", ticker: null, type: "DEPOSIT", weight: 5.5, sector: "Perbankan" },
    ],
    holdingsNov: [
      { name: "SUN Seri FR0096 (Simulasi)", ticker: "FR0096-SIM", type: "GOV_BOND", weight: 14.8, sector: "Pemerintah" },
      { name: "SUN Seri FR0098 (Simulasi)", ticker: "FR0098-SIM", type: "GOV_BOND", weight: 13.1, sector: "Pemerintah" },
      { name: "SBSN Seri PBS036 (Simulasi)", ticker: "PBS036-SIM", type: "GOV_BOND", weight: 10.9, sector: "Pemerintah" },
      { name: "Obligasi Korporasi AAA Beta (Simulasi)", ticker: "OBLB03", type: "CORP_BOND", weight: 8.1, sector: "Infrastruktur" },
      { name: "SUN Seri FR0100 (Simulasi)", ticker: "FR0100-SIM", type: "GOV_BOND", weight: 8.4, sector: "Pemerintah" },
      { name: "Deposito Bank Kustodian (Simulasi)", ticker: null, type: "DEPOSIT", weight: 5.2, sector: "Perbankan" },
    ],
  },
  RD_CAMPURAN: {
    shortCategory: "Campuran",
    riskLabel: "Sedang-Tinggi",
    benchmark: "50% IHSG + 50% Indeks Obligasi",
    baseNav: 1840,
    baseAumTrillion: 1.12,
    baseExpenseRatio: 1.75,
    driftDaily: 0.00035,
    sigmaDaily: 0.0065,
    dipMagnitude: 0.003,
    allocOct: [
      { code: "EQUITY", label: "Efek Bersifat Ekuitas (Saham)", weight: 50 },
      { code: "GOV_BOND", label: "Obligasi Pemerintah & Korporasi", weight: 36 },
      { code: "DEPOSIT", label: "Pasar Uang & Deposito", weight: 14 },
    ],
    allocNov: [
      { code: "EQUITY", label: "Efek Bersifat Ekuitas (Saham)", weight: 52 },
      { code: "GOV_BOND", label: "Obligasi Pemerintah & Korporasi", weight: 35 },
      { code: "DEPOSIT", label: "Pasar Uang & Deposito", weight: 13 },
    ],
    holdingsOct: [
      { name: "PT Bank Nusantara Tbk (Simulasi)", ticker: "BNUS", type: "EQUITY", weight: 9.2, sector: "Perbankan" },
      { name: "SUN Seri FR0095 (Simulasi)", ticker: "FR0095-SIM", type: "GOV_BOND", weight: 8.8, sector: "Pemerintah" },
      { name: "PT Telekomunikasi Karya Tbk (Simulasi)", ticker: "TLKR", type: "EQUITY", weight: 7.4, sector: "Telekomunikasi" },
      { name: "Obligasi Korporasi Energi AA (Simulasi)", ticker: "OBLE02", type: "CORP_BOND", weight: 6.9, sector: "Energi" },
      { name: "PT Konsumer Prima Tbk (Simulasi)", ticker: "KNPR", type: "EQUITY", weight: 6.1, sector: "Konsumer" },
      { name: "Deposito Bank Samudra Tbk (Simulasi)", ticker: null, type: "DEPOSIT", weight: 5.5, sector: "Perbankan" },
    ],
    holdingsNov: [
      { name: "PT Bank Nusantara Tbk (Simulasi)", ticker: "BNUS", type: "EQUITY", weight: 9.6, sector: "Perbankan" },
      { name: "SUN Seri FR0095 (Simulasi)", ticker: "FR0095-SIM", type: "GOV_BOND", weight: 8.5, sector: "Pemerintah" },
      { name: "PT Telekomunikasi Karya Tbk (Simulasi)", ticker: "TLKR", type: "EQUITY", weight: 7.7, sector: "Telekomunikasi" },
      { name: "Obligasi Korporasi Energi AA (Simulasi)", ticker: "OBLE02", type: "CORP_BOND", weight: 6.6, sector: "Energi" },
      { name: "PT Konsumer Prima Tbk (Simulasi)", ticker: "KNPR", type: "EQUITY", weight: 6.4, sector: "Konsumer" },
      { name: "Deposito Bank Samudra Tbk (Simulasi)", ticker: null, type: "DEPOSIT", weight: 5.1, sector: "Perbankan" },
    ],
  },
  RD_SAHAM: {
    shortCategory: "Saham",
    riskLabel: "Tinggi",
    benchmark: "IHSG",
    baseNav: 2150,
    baseAumTrillion: 0.88,
    baseExpenseRatio: 2.05,
    driftDaily: 0.00045,
    sigmaDaily: 0.011,
    dipMagnitude: 0.0055,
    allocOct: [
      { code: "EQUITY", label: "Efek Bersifat Ekuitas (Saham)", weight: 89 },
      { code: "CASH_EQUIV", label: "Kas & Setara Kas", weight: 11 },
    ],
    allocNov: [
      { code: "EQUITY", label: "Efek Bersifat Ekuitas (Saham)", weight: 91 },
      { code: "CASH_EQUIV", label: "Kas & Setara Kas", weight: 9 },
    ],
    holdingsOct: [
      { name: "PT Bank Nusantara Tbk (Simulasi)", ticker: "BNUS", type: "EQUITY", weight: 9.8, sector: "Perbankan" },
      { name: "PT Bank Samudra Tbk (Simulasi)", ticker: "BSMD", type: "EQUITY", weight: 9.1, sector: "Perbankan" },
      { name: "PT Telekomunikasi Karya Tbk (Simulasi)", ticker: "TLKR", type: "EQUITY", weight: 8.3, sector: "Telekomunikasi" },
      { name: "PT Astra Industri Simul Tbk (Simulasi)", ticker: "ASIM", type: "EQUITY", weight: 7.4, sector: "Otomotif" },
      { name: "PT Konsumer Prima Tbk (Simulasi)", ticker: "KNPR", type: "EQUITY", weight: 6.9, sector: "Konsumer" },
      { name: "PT Infrastruktur Raya Tbk (Simulasi)", ticker: "IFRY", type: "EQUITY", weight: 5.8, sector: "Infrastruktur" },
    ],
    holdingsNov: [
      { name: "PT Bank Nusantara Tbk (Simulasi)", ticker: "BNUS", type: "EQUITY", weight: 9.9, sector: "Perbankan" },
      { name: "PT Bank Samudra Tbk (Simulasi)", ticker: "BSMD", type: "EQUITY", weight: 9.3, sector: "Perbankan" },
      { name: "PT Telekomunikasi Karya Tbk (Simulasi)", ticker: "TLKR", type: "EQUITY", weight: 8.6, sector: "Telekomunikasi" },
      { name: "PT Astra Industri Simul Tbk (Simulasi)", ticker: "ASIM", type: "EQUITY", weight: 7.1, sector: "Otomotif" },
      { name: "PT Konsumer Prima Tbk (Simulasi)", ticker: "KNPR", type: "EQUITY", weight: 7.2, sector: "Konsumer" },
      { name: "PT Infrastruktur Raya Tbk (Simulasi)", ticker: "IFRY", type: "EQUITY", weight: 6.0, sector: "Infrastruktur" },
    ],
  },
};

const CUSTODIANS = [
  "PT Bank Kustodian Nusantara Tbk (Simulasi)",
  "PT Bank Kustodian Bahari Tbk (Simulasi)",
  "PT Bank Kustodian Sentosa Tbk (Simulasi)",
];

function createSeededRand(seedText: string): () => number {
  let state = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    state ^= seedText.charCodeAt(i);
    state = Math.imul(state, 16777619);
  }
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextGaussian(rand: () => number): number {
  const u1 = Math.max(1e-7, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "P2002"
  );
}

function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

function formatAumShort(aumIdr: number): string {
  const num = aumIdr / 1_000_000_000_000;
  return `Rp${num.toFixed(2).replace(".", ",")} T`;
}

function formatPctId(val: number): string {
  const sign = val > 0 ? "+" : "";
  return `${sign}${val.toFixed(2).replace(".", ",")}%`;
}

function formatDateShortId(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function generateBusinessDayNavSeries(params: {
  productId: string;
  externalCode: string;
  profile: CategoryProfile;
  targetEndNav: number;
}): Array<{
  navDate: Date;
  navPerUnit: number;
}> {
  const rand = createSeededRand(`nav:${params.externalCode}`);
  const rawDates: Date[] = [];
  for (let t = NAV_START.getTime(); t <= NAV_END.getTime(); t += DAY_MS) {
    const d = new Date(t);
    const dow = d.getUTCDay();
    if (dow === 0 || dow === 6) continue;
    rawDates.push(d);
  }

  let level = 1000;
  const rawValues: number[] = [];
  for (let i = 0; i < rawDates.length; i++) {
    const iso = rawDates[i].toISOString().slice(0, 10);
    let drift = params.profile.driftDaily;
    if (iso >= "2025-03-10" && iso <= "2025-04-18") {
      drift -= params.profile.dipMagnitude;
    }
    if (iso >= "2026-02-01" && iso <= "2026-02-20") {
      drift -= params.profile.dipMagnitude * 0.55;
    }
    const shock = params.profile.sigmaDaily * nextGaussian(rand);
    level = Math.max(250, level * (1 + drift + shock));
    rawValues.push(level);
  }

  const lastVal = rawValues[rawValues.length - 1] || 1000;
  const scale = params.targetEndNav / lastVal;

  return rawDates.map((navDate, idx) => ({
    navDate,
    navPerUnit: Math.round(rawValues[idx] * scale * 10000) / 10000,
  }));
}

function computeReturnPct(
  series: Array<{ navDate: Date; navPerUnit: number }>,
  daysBack: number
): number {
  if (series.length < 2) return 0;
  const end = series[series.length - 1];
  const targetMs = end.navDate.getTime() - daysBack * DAY_MS;
  let ref = series[0];
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i].navDate.getTime() <= targetMs) {
      ref = series[i];
      break;
    }
  }
  if (ref.navPerUnit <= 0) return 0;
  return Math.round(((end.navPerUnit - ref.navPerUnit) / ref.navPerUnit) * 10000) / 100;
}

function computeYtdReturnPct(
  series: Array<{ navDate: Date; navPerUnit: number }>
): number {
  if (series.length < 2) return 0;
  const end = series[series.length - 1];
  const yearStartMs = Date.UTC(end.navDate.getUTCFullYear() - 1, 11, 31);
  let ref = series[0];
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i].navDate.getTime() <= yearStartMs) {
      ref = series[i];
      break;
    }
  }
  if (ref.navPerUnit <= 0) return 0;
  return Math.round(((end.navPerUnit - ref.navPerUnit) / ref.navPerUnit) * 10000) / 100;
}

async function seedSingleSnapshot(params: {
  productId: string;
  externalCode: string;
  productName: string;
  managerName: string;
  custodianName: string;
  profile: CategoryProfile;
  periodTag: "202610" | "202611";
  periodLabel: string;
  dataAsOf: Date;
  periodStart: Date;
  periodEnd: Date;
  navPerUnit: number;
  aumIdr: number;
  expenseRatioPct: number;
  returns: { m1: number; m3: number; ytd: number; y1: number };
  allocations: CategoryProfile["allocOct"];
  holdings: CategoryProfile["holdingsOct"];
  staffCreatorId: string | null;
  staffReviewerId: string | null;
}): Promise<void> {
  const sourceUrl = `https://simulasi.orcapedia.id/ffs/${params.externalCode.toLowerCase()}-${params.periodTag}.pdf`;
  const fileSha256 = sha256Hex(`DEMO-FFS|${params.externalCode}|${params.periodTag}|v1`);

  let sourceDoc = await prisma.ffsSourceDocument.findFirst({
    where: {
      productId: params.productId,
      environment: "DEMO",
      fileSha256,
    },
  });

  if (!sourceDoc) {
    try {
      sourceDoc = await prisma.ffsSourceDocument.create({
        data: {
          productId: params.productId,
          sourceType: "OFFICIAL_MI_DOCUMENT",
          sourceName: params.managerName,
          documentTitle: `Fund Fact Sheet ${params.productName} — ${params.periodLabel}`,
          sourceUrl,
          storageObjectKey: `demo/ffs/${params.externalCode.toLowerCase()}-${params.periodTag}.pdf`,
          mimeType: "application/pdf",
          fileSizeBytes: BigInt(480_000),
          fileSha256,
          reportingPeriodStart: params.periodStart,
          reportingPeriodEnd: params.periodEnd,
          documentPublishedAt: params.dataAsOf,
          collectedAt: params.dataAsOf,
          documentStatus: "ACCEPTED",
          createdBy: params.staffCreatorId,
          reviewedBy: params.staffReviewerId,
          reviewedAt: params.dataAsOf,
          reviewNote: "Dokumen Fund Fact Sheet DEMO otomatis terverifikasi untuk simulasi.",
          environment: "DEMO",
        },
      });
    } catch (err) {
      if (!isUniqueConstraintError(err)) throw err;
      sourceDoc = await prisma.ffsSourceDocument.findFirst({
        where: { productId: params.productId, environment: "DEMO", fileSha256 },
      });
      if (!sourceDoc) throw err;
    }
  }

  const snapshotCode = `SNAP-${params.externalCode}-${params.periodTag}-V1`;

  const snapshot = await prisma.ffsSnapshot.upsert({
    where: { snapshotCode },
    update: {},
    create: {
      snapshotCode,
      productId: params.productId,
      sourceDocumentId: sourceDoc.id,
      snapshotVersion: 1,
      dataAsOf: params.dataAsOf,
      reportingPeriodLabel: params.periodLabel,
      reportingPeriodStart: params.periodStart,
      reportingPeriodEnd: params.periodEnd,
      ingestedAt: params.dataAsOf,
      publishedAt: params.dataAsOf,
      snapshotStatus: "PUBLISHED",
      qualityStatus: "COMPLETE",
      environment: "DEMO",
      createdBy: params.staffCreatorId,
      approvedBy: params.staffReviewerId,
      approvedAt: params.dataAsOf,
      validationSummary: {
        schemaVersion: "pb22-v1.0",
        autoSeeded: true,
        source: "demo-ffs-bootstrap",
        allocationSumPct: 100,
      } as Prisma.InputJsonValue,
    },
  });

  const metricSpecs: Array<{
    metricCode: string;
    valueNumeric?: number;
    valueText?: string;
    unitCode?: string;
    currencyCode?: string;
    periodLabel?: string;
    displayOrder: number;
    sourcePageNumber: number;
  }> = [
    {
      metricCode: "NAV_PER_UNIT",
      valueNumeric: Math.round(params.navPerUnit * 100) / 100,
      unitCode: "IDR",
      currencyCode: "IDR",
      periodLabel: params.periodLabel,
      displayOrder: 1,
      sourcePageNumber: 1,
    },
    {
      metricCode: "AUM",
      valueNumeric: Math.round(params.aumIdr),
      valueText: formatAumShort(params.aumIdr),
      unitCode: "IDR",
      currencyCode: "IDR",
      periodLabel: params.periodLabel,
      displayOrder: 2,
      sourcePageNumber: 1,
    },
    {
      metricCode: "EXPENSE_RATIO",
      valueNumeric: Math.round(params.expenseRatioPct * 100) / 100,
      unitCode: "PCT",
      periodLabel: "Disetahunkan",
      displayOrder: 3,
      sourcePageNumber: 2,
    },
    {
      metricCode: "BENCHMARK_NAME",
      valueText: params.profile.benchmark,
      displayOrder: 4,
      sourcePageNumber: 1,
    },
    {
      metricCode: "BANK_CUSTODIAN_NAME",
      valueText: params.custodianName,
      displayOrder: 5,
      sourcePageNumber: 1,
    },
    {
      metricCode: "PRODUCT_RISK_LABEL",
      valueText: params.profile.riskLabel,
      unitCode: RISK_SCHEME_CODE,
      displayOrder: 6,
      sourcePageNumber: 1,
    },
    {
      metricCode: "FFS_REPORTED_RETURN_1M",
      valueNumeric: params.returns.m1,
      valueText: formatPctId(params.returns.m1),
      unitCode: "PCT",
      periodLabel: "1 Bulan",
      displayOrder: 10,
      sourcePageNumber: 3,
    },
    {
      metricCode: "FFS_REPORTED_RETURN_3M",
      valueNumeric: params.returns.m3,
      valueText: formatPctId(params.returns.m3),
      unitCode: "PCT",
      periodLabel: "3 Bulan",
      displayOrder: 11,
      sourcePageNumber: 3,
    },
    {
      metricCode: "FFS_REPORTED_RETURN_YTD",
      valueNumeric: params.returns.ytd,
      valueText: formatPctId(params.returns.ytd),
      unitCode: "PCT",
      periodLabel: "YTD",
      displayOrder: 12,
      sourcePageNumber: 3,
    },
    {
      metricCode: "FFS_REPORTED_RETURN_1Y",
      valueNumeric: params.returns.y1,
      valueText: formatPctId(params.returns.y1),
      unitCode: "PCT",
      periodLabel: "1 Tahun",
      displayOrder: 13,
      sourcePageNumber: 3,
    },
  ];

  for (const m of metricSpecs) {
    await prisma.ffsMetricValue.upsert({
      where: {
        snapshotId_metricCode: {
          snapshotId: snapshot.id,
          metricCode: m.metricCode,
        },
      },
      update: {
        sourcePageNumber: 2,
      },
      create: {
        snapshotId: snapshot.id,
        metricCode: m.metricCode,
        valueNumeric: m.valueNumeric ?? null,
        valueText: m.valueText ?? null,
        unitCode: m.unitCode ?? null,
        currencyCode: m.currencyCode ?? null,
        periodLabel: m.periodLabel ?? null,
        componentStatus: "AVAILABLE",
        sourcePageNumber: m.sourcePageNumber,
        sourceNote:
          m.metricCode === "PRODUCT_RISK_LABEL"
            ? `SCHEME:${RISK_SCHEME_CODE}`
            : `FFS ${params.periodLabel} (Simulasi)`,
        displayOrder: m.displayOrder,
      },
    });
  }

  for (let idx = 0; idx < params.allocations.length; idx++) {
    const alloc = params.allocations[idx];
    const displayOrder = idx + 1;
    await prisma.ffsAssetAllocation.upsert({
      where: {
        snapshotId_categoryCode_displayOrder: {
          snapshotId: snapshot.id,
          categoryCode: alloc.code,
          displayOrder,
        },
      },
      update: {
        sourcePageNumber: 2,
      },
      create: {
        snapshotId: snapshot.id,
        categoryCode: alloc.code,
        categoryLabelSource: alloc.label,
        weightPercentage: alloc.weight,
        currencyCode: "IDR",
        sourcePageNumber: 2,
        displayOrder,
      },
    });
  }

  const sortedHoldings = [...params.holdings].sort((a, b) => b.weight - a.weight);
  for (let idx = 0; idx < sortedHoldings.length; idx++) {
    const h = sortedHoldings[idx];
    const rankPosition = idx + 1;
    await prisma.ffsTopHolding.upsert({
      where: {
        snapshotId_rankPosition: {
          snapshotId: snapshot.id,
          rankPosition,
        },
      },
      update: {
        holdingName: h.name,
        instrumentIdentifier: h.ticker,
        holdingType: h.type,
        portfolioWeightPercentage: h.weight,
        sectorLabel: h.sector,
        sourcePageNumber: 3,
      },
      create: {
        snapshotId: snapshot.id,
        rankPosition,
        holdingName: h.name,
        instrumentIdentifier: h.ticker,
        holdingType: h.type,
        portfolioWeightPercentage: h.weight,
        currencyCode: "IDR",
        sectorLabel: h.sector,
        countryCode: "ID",
        sourcePageNumber: 3,
      },
    });
  }
}

let bootstrapDone = false;
let inflightBootstrap: Promise<void> | null = null;

export function resetDemoFfsBootstrapCacheForTest(): void {
  bootstrapDone = false;
  inflightBootstrap = null;
}

/**
 * Auto-bootstrap idempoten data Fund Fact Sheet (PB-22), seri NAB historis (PB-23),
 * dan metrik PRODUCT_RISK_LABEL (PB-25/PB-26) untuk seluruh 12 produk katalog DEMO.
 *
 * Isolasi ketat: TIDAK menulis 1 baris pun saat environment !== "DEMO".
 */
export async function ensureDemoFfsDataSeeded(options?: {
  environment?: FfsEnvironment | CatalogueEnvironment;
  force?: boolean;
}): Promise<void> {
  const env = options?.environment ?? "DEMO";
  if (env !== "DEMO") return;

  if (bootstrapDone && !options?.force) return;
  if (inflightBootstrap && !options?.force) {
    await inflightBootstrap;
    return;
  }

  const run = async () => {
    await ensureDemoCatalogueDataSeeded({
      environment: "DEMO",
      dataMode: "DEMO",
    });

    const products = await prisma.mutualFundProduct.findMany({
      where: {
        environment: "DEMO",
        dataMode: "DEMO",
        catalogueStatus: "PUBLISHED",
      },
      include: { investmentManager: true },
      orderBy: { externalProductCode: "asc" },
    });

    if (products.length === 0) {
      return;
    }

    const productIds = products.map((p) => p.id);

    // Quick-check: skip heavy work jika seluruh produk sudah punya >=2 snapshot PUBLISHED,
    // PRODUCT_RISK_LABEL dengan ORCA_RISK_SCHEME_V1, dan >=700 observasi NAV VERIFIED.
    if (!options?.force) {
      const [snapCounts, riskLabelCount, navCounts] = await Promise.all([
        prisma.ffsSnapshot.groupBy({
          by: ["productId"],
          where: {
            productId: { in: productIds },
            environment: "DEMO",
            snapshotStatus: "PUBLISHED",
          },
          _count: { _all: true },
        }),
        prisma.ffsMetricValue.count({
          where: {
            metricCode: "PRODUCT_RISK_LABEL",
            unitCode: RISK_SCHEME_CODE,
            snapshot: {
              productId: { in: productIds },
              environment: "DEMO",
              snapshotStatus: "PUBLISHED",
            },
          },
        }),
        prisma.fundNavObservation.groupBy({
          by: ["productId"],
          where: {
            productId: { in: productIds },
            environment: "DEMO",
            verificationStatus: "VERIFIED",
          },
          _count: { _all: true },
        }),
      ]);

      const snapMap = new Map(snapCounts.map((s) => [s.productId, s._count._all]));
      const navMap = new Map(navCounts.map((n) => [n.productId, n._count._all]));
      const allReady =
        riskLabelCount >= products.length * 2 &&
        products.every(
          (p) =>
            (snapMap.get(p.id) ?? 0) >= 2 &&
            (navMap.get(p.id) ?? 0) >= MIN_EXPECTED_NAV_COUNT
        );

      if (allReady) {
        bootstrapDone = true;
        return;
      }
    }

    const [adminUser, reviewerUser] = await Promise.all([
      prisma.user.findFirst({
        where: { contactValue: "admin@orcapedia.id" },
        select: { id: true },
      }),
      prisma.user.findFirst({
        where: { contactValue: "reviewer@orcapedia.id" },
        select: { id: true },
      }),
    ]);

    const staffCreatorId = adminUser?.id ?? reviewerUser?.id ?? null;
    const staffReviewerId = reviewerUser?.id ?? adminUser?.id ?? null;

    for (let idx = 0; idx < products.length; idx++) {
      const product = products[idx];
      const profile = CATEGORY_PROFILES[product.categoryCode];
      const extCode = product.externalProductCode || `PRD-DEMO-${idx + 1}`;
      const variantOffset = idx % 3;

      const novNavTarget =
        Math.round(profile.baseNav * (1 + variantOffset * 0.085) * 100) / 100;
      const novAumIdr =
        profile.baseAumTrillion * (1 + variantOffset * 0.22) * 1_000_000_000_000;
      const octAumIdr = novAumIdr * 0.965;
      const expenseRatioPct =
        Math.round((profile.baseExpenseRatio + variantOffset * 0.08) * 100) / 100;
      const custodianName = CUSTODIANS[idx % CUSTODIANS.length];

      const series = generateBusinessDayNavSeries({
        productId: product.id,
        externalCode: extCode,
        profile,
        targetEndNav: novNavTarget,
      });

      const existingNavCount = await prisma.fundNavObservation.count({
        where: {
          productId: product.id,
          environment: "DEMO",
          verificationStatus: "VERIFIED",
        },
      });

      if (existingNavCount < MIN_EXPECTED_NAV_COUNT) {
        const navRows = series.map((pt) => {
          const iso = pt.navDate.toISOString().slice(0, 10);
          return {
            productId: product.id,
            navDate: pt.navDate,
            navPerUnit: pt.navPerUnit,
            currencyCode: "IDR",
            sourceId: NAV_SOURCE_ID,
            sourceRecordRef: `${extCode}:${iso}`,
            sourceDataAsOf: pt.navDate,
            collectedAt: NOV_AS_OF,
            verifiedAt: NOV_AS_OF,
            verificationStatus: "VERIFIED" as const,
            qualityStatus: "COMPLETE" as const,
            environment: "DEMO" as const,
            datasetVersion: NAV_DATASET_VERSION,
          };
        });

        // Insert per 250 baris tanpa skipDuplicates agar portabel SQLite & PostgreSQL
        for (let i = 0; i < navRows.length; i += 250) {
          try {
            await prisma.fundNavObservation.createMany({
              data: navRows.slice(i, i + 250),
            });
          } catch (err) {
            if (!isUniqueConstraintError(err)) throw err;
          }
        }
      }

      const octEndIdx = series.findIndex(
        (pt) => pt.navDate.getTime() > OCT_AS_OF.getTime()
      );
      const octSeries =
        octEndIdx > 0 ? series.slice(0, octEndIdx) : series.slice(0, -20);
      const octNav = octSeries[octSeries.length - 1]?.navPerUnit ?? novNavTarget * 0.99;

      const octReturns = {
        m1: computeReturnPct(octSeries, 30),
        m3: computeReturnPct(octSeries, 90),
        ytd: computeYtdReturnPct(octSeries),
        y1: computeReturnPct(octSeries, 365),
      };
      const novReturns = {
        m1: computeReturnPct(series, 30),
        m3: computeReturnPct(series, 90),
        ytd: computeYtdReturnPct(series),
        y1: computeReturnPct(series, 365),
      };

      await seedSingleSnapshot({
        productId: product.id,
        externalCode: extCode,
        productName: product.productName,
        managerName: product.investmentManager.displayName,
        custodianName,
        profile,
        periodTag: "202610",
        periodLabel: "Oktober 2026",
        dataAsOf: OCT_AS_OF,
        periodStart: new Date("2026-10-01T00:00:00.000Z"),
        periodEnd: OCT_AS_OF,
        navPerUnit: octNav,
        aumIdr: octAumIdr,
        expenseRatioPct: Math.round((expenseRatioPct + 0.02) * 100) / 100,
        returns: octReturns,
        allocations: profile.allocOct,
        holdings: profile.holdingsOct,
        staffCreatorId,
        staffReviewerId,
      });

      await seedSingleSnapshot({
        productId: product.id,
        externalCode: extCode,
        productName: product.productName,
        managerName: product.investmentManager.displayName,
        custodianName,
        profile,
        periodTag: "202611",
        periodLabel: "November 2026",
        dataAsOf: NOV_AS_OF,
        periodStart: new Date("2026-11-01T00:00:00.000Z"),
        periodEnd: NOV_AS_OF,
        navPerUnit: novNavTarget,
        aumIdr: novAumIdr,
        expenseRatioPct,
        returns: novReturns,
        allocations: profile.allocNov,
        holdings: profile.holdingsNov,
        staffCreatorId,
        staffReviewerId,
      });
    }

    bootstrapDone = true;
  };

  inflightBootstrap = run().finally(() => {
    inflightBootstrap = null;
  });

  await inflightBootstrap;
}

export interface UnifiedFfsProductDTO extends SimulatedFfsProductDTO {
  externalCode?: string;
  fundManager: string;
  isActive: boolean;
  isCatalogProduct: boolean;
}

/**
 * Mengambil katalog produk FFS terpadu langsung dari `mutual_fund_products` PUBLISHED
 * (dilengkapi ringkasan metrik snapshot FFS terbaru untuk WorkspacePanel / FFS Lab).
 */
export async function resolveFfsProductCatalog(
  environment: FfsEnvironment
): Promise<UnifiedFfsProductDTO[]> {
  if (environment === "DEMO") {
    await ensureDemoFfsDataSeeded({ environment: "DEMO" });
  }

  const dbProducts = await prisma.mutualFundProduct.findMany({
    where: {
      environment: environment === "LIVE" ? "LIVE" : environment === "SANDBOX" ? "SANDBOX" : "DEMO",
      catalogueStatus: "PUBLISHED",
    },
    include: { investmentManager: true },
    orderBy: [{ categoryCode: "asc" }, { productName: "asc" }],
  });

  if (dbProducts.length === 0) {
    if (environment === "DEMO") {
      return SIMULATED_FFS_PRODUCTS.map((p) => ({
        ...p,
        fundManager: "Manajer Investasi (Simulasi)",
        isActive: true,
        isCatalogProduct: false,
      }));
    }
    return [];
  }

  const productIds = dbProducts.map((p) => p.id);
  const snapshots = await prisma.ffsSnapshot.findMany({
    where: {
      productId: { in: productIds },
      environment,
      snapshotStatus: "PUBLISHED",
    },
    include: {
      metricValues: true,
      topHoldings: { orderBy: { rankPosition: "asc" }, take: 3 },
    },
    orderBy: [{ dataAsOf: "desc" }, { snapshotVersion: "desc" }],
  });

  const latestSnapByProduct = new Map<string, (typeof snapshots)[number]>();
  for (const s of snapshots) {
    if (!latestSnapByProduct.has(s.productId)) {
      latestSnapByProduct.set(s.productId, s);
    }
  }

  return dbProducts.map((p) => {
    const profile = CATEGORY_PROFILES[p.categoryCode];
    const snap = latestSnapByProduct.get(p.id);
    const aumMetric = snap?.metricValues.find((m) => m.metricCode === "AUM");
    const erMetric = snap?.metricValues.find((m) => m.metricCode === "EXPENSE_RATIO");
    const bmMetric = snap?.metricValues.find((m) => m.metricCode === "BENCHMARK_NAME");
    const riskMetric = snap?.metricValues.find((m) => m.metricCode === "PRODUCT_RISK_LABEL");

    const topHoldingsSummary =
      snap && snap.topHoldings.length > 0
        ? snap.topHoldings
            .map((h) =>
              h.portfolioWeightPercentage !== null
                ? `${h.holdingName} (${Number(h.portfolioWeightPercentage).toFixed(1).replace(".", ",")}%)`
                : h.holdingName
            )
            .join(", ")
        : "Data efek teratas tersedia di FFS Explorer";

    const aumDisplay = aumMetric?.valueText
      ? aumMetric.valueText
      : aumMetric?.valueNumeric !== null && aumMetric?.valueNumeric !== undefined
        ? formatAumShort(Number(aumMetric.valueNumeric))
        : "—";

    const expenseRatio =
      erMetric?.valueNumeric !== null && erMetric?.valueNumeric !== undefined
        ? `${Number(erMetric.valueNumeric).toFixed(2).replace(".", ",")}%`
        : "—";

    return {
      id: p.id,
      externalCode: p.externalProductCode ?? undefined,
      name: p.productName,
      category: profile.shortCategory,
      riskProfile: riskMetric?.valueText?.trim() || profile.riskLabel,
      fundManager: p.investmentManager.displayName,
      aumDisplay,
      expenseRatio,
      benchmark: bmMetric?.valueText?.trim() || profile.benchmark,
      topHoldings: topHoldingsSummary,
      ffsAsOf: snap ? formatDateShortId(snap.dataAsOf) : "—",
      snapshotRef: snap?.snapshotCode ?? `snap-${p.id.slice(0, 8)}`,
      sourceNote:
        environment === "DEMO"
          ? `Sumber: ${p.investmentManager.displayName} (simulasi)`
          : `Sumber: ${p.investmentManager.displayName}`,
      isActive: true,
      isCatalogProduct: true,
    };
  });
}

export function toExplorerProductRef(p: UnifiedFfsProductDTO): FfsProductRefDTO {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    riskProfile: p.riskProfile,
    fundManager: p.fundManager,
    isActive: p.isActive,
  };
}

/**
 * Resolusi satu produk FFS dari katalog DB (termasuk dukungan alias ID legacy `prod-sim-*`).
 */
export async function resolveFfsProductById(
  productId: string,
  environment: FfsEnvironment
): Promise<UnifiedFfsProductDTO | undefined> {
  const catalog = await resolveFfsProductCatalog(environment);
  const direct = catalog.find((p) => p.id === productId);
  if (direct) return direct;

  const legacyExtCode = LEGACY_SIM_TO_EXTERNAL_CODE[productId];
  if (legacyExtCode) {
    const mapped = catalog.find((p) => p.externalCode === legacyExtCode);
    if (mapped) return mapped;
  }

  // Fallback stub untuk ID non-katalog khusus pratinjau/riwayat lama
  const fallbackRef = FFS_EXPLORER_PRODUCT_REFS.find((r) => r.id === productId);
  if (fallbackRef) {
    const sim = SIMULATED_FFS_PRODUCTS.find((s) => s.id === productId);
    return {
      id: fallbackRef.id,
      name: fallbackRef.name,
      category:
        fallbackRef.category === "RDPU" ||
        fallbackRef.category === "RDPT" ||
        fallbackRef.category === "Campuran" ||
        fallbackRef.category === "Saham"
          ? fallbackRef.category
          : "RDPT",
      riskProfile: fallbackRef.riskProfile,
      fundManager: fallbackRef.fundManager,
      aumDisplay: sim?.aumDisplay ?? "—",
      expenseRatio: sim?.expenseRatio ?? "—",
      benchmark: sim?.benchmark ?? "—",
      topHoldings: sim?.topHoldings ?? "—",
      ffsAsOf: sim?.ffsAsOf ?? "—",
      snapshotRef: sim?.snapshotRef ?? `legacy-${fallbackRef.id}`,
      sourceNote: sim?.sourceNote ?? "Data simulasi",
      isActive: fallbackRef.isActive,
      isCatalogProduct: false,
    };
  }

  return undefined;
}

/**
 * Memetakan ID legacy `prod-sim-*` ke UUID kanonis `mutual_fund_products.id`.
 */
export async function resolveCanonicalFfsProductId(
  productId: string,
  environment: FfsEnvironment
): Promise<string> {
  const resolved = await resolveFfsProductById(productId, environment);
  return resolved?.id ?? productId;
}
