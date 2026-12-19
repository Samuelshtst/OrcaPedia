import { SIMULATED_FFS_PRODUCTS } from "@/modules/ffs_lab_access_management/data/simulated-products";
import type { FfsProductRefDTO } from "../types/ffs-explorer";

const FUND_MANAGER_BY_PRODUCT_ID: Record<string, string> = {
  "prod-sim-rdpu-nusantara": "MI Nusantara Kapital",
  "prod-sim-rdpt-samudra": "MI Samudra Asset",
  "prod-sim-campuran-arunika": "MI Arunika Investama",
  "prod-sim-saham-dwipa": "MI Dwipa Sekuritas",
};

/**
 * Referensi read-only ke katalog produk PB-24 / stub PB-21 (DT-22 §10).
 * PB-22 tidak membuat tabel master produk baru.
 */
export const FFS_EXPLORER_PRODUCT_REFS: FfsProductRefDTO[] = [
  ...SIMULATED_FFS_PRODUCTS.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    riskProfile: p.riskProfile,
    fundManager: FUND_MANAGER_BY_PRODUCT_ID[p.id] ?? "Manajer Investasi (Simulasi)",
    isActive: true,
  })),
  {
    id: "prod-sim-terproteksi-cakrawala",
    name: "RD Terproteksi Cakrawala",
    category: "Terproteksi",
    riskProfile: "Rendah–Sedang",
    fundManager: "MI Cakrawala",
    isActive: true,
  },
];

export function findFfsProductRefById(
  productId: string
): FfsProductRefDTO | undefined {
  return FFS_EXPLORER_PRODUCT_REFS.find((p) => p.id === productId);
}
