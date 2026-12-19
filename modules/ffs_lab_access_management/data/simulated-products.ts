import type { SimulatedFfsProductDTO } from "../types/ffs-lab-access";

/**
 * Katalog produk FFS simulasi (stub PB-22/PB-24 sesuai WF-21 & MO-21).
 * PB-21 hanya menyimpan productId dan ffsSnapshotRef — tidak menyalin isi FFS ke tabel session.
 */
export const SIMULATED_FFS_PRODUCTS: SimulatedFfsProductDTO[] = [
  {
    id: "prod-sim-rdpu-nusantara",
    name: "RD Pasar Uang Nusantara Likuid",
    category: "RDPU",
    riskProfile: "Rendah",
    aumDisplay: "Rp1,82 T",
    expenseRatio: "0,55%",
    benchmark: "Rata-rata bunga deposito 1 bulan",
    topHoldings: "Deposito bank (62%), SBI (21%), obligasi ≤1 tahun (17%)",
    ffsAsOf: "30 Nov 2026",
    snapshotRef: "ffs-snap-202611-rdpu-nusantara",
    sourceNote: "Data simulasi · sumber: FFS Manajer Investasi (fiktif)",
  },
  {
    id: "prod-sim-rdpt-samudra",
    name: "RD Pendapatan Tetap Samudra Obligasi",
    category: "RDPT",
    riskProfile: "Sedang",
    aumDisplay: "Rp3,41 T",
    expenseRatio: "1,25%",
    benchmark: "Indeks obligasi pemerintah",
    topHoldings:
      "Obligasi pemerintah 10 tahun (18%), obligasi korporasi AAA (14%), SBN ritel (9%)",
    ffsAsOf: "30 Nov 2026",
    snapshotRef: "ffs-snap-202611-rdpt-samudra",
    sourceNote: "Data simulasi · sumber: FFS Manajer Investasi (fiktif)",
  },
  {
    id: "prod-sim-campuran-arunika",
    name: "RD Campuran Arunika Seimbang",
    category: "Campuran",
    riskProfile: "Sedang–Tinggi",
    aumDisplay: "Rp1,07 T",
    expenseRatio: "1,85%",
    benchmark: "50% IHSG + 50% indeks obligasi",
    topHoldings:
      "Obligasi pemerintah (33%), saham perbankan big-cap (21%), kas (6%)",
    ffsAsOf: "30 Nov 2026",
    snapshotRef: "ffs-snap-202611-campuran-arunika",
    sourceNote: "Data simulasi · sumber: FFS Manajer Investasi (fiktif)",
  },
  {
    id: "prod-sim-saham-dwipa",
    name: "RD Saham Dwipa Indonesia Growth",
    category: "Saham",
    riskProfile: "Tinggi",
    aumDisplay: "Rp0,76 T",
    expenseRatio: "2,05%",
    benchmark: "IHSG",
    topHoldings:
      "Saham perbankan (28%), telekomunikasi (12%), konsumer (11%)",
    ffsAsOf: "30 Nov 2026",
    snapshotRef: "ffs-snap-202611-saham-dwipa",
    sourceNote: "Data simulasi · sumber: FFS Manajer Investasi (fiktif)",
  },
];

export const FFS_HOTSPOT_FIELDS = [
  { key: "expenseRatio", label: "Expense Ratio" },
  { key: "benchmark", label: "Benchmark" },
  { key: "topHoldings", label: "Top Holdings" },
  { key: "riskProfile", label: "Profil risiko" },
] as const;

export type FfsHotspotKey = (typeof FFS_HOTSPOT_FIELDS)[number]["key"];

export function findSimulatedProductById(
  productId: string
): SimulatedFfsProductDTO | undefined {
  return SIMULATED_FFS_PRODUCTS.find((p) => p.id === productId);
}
