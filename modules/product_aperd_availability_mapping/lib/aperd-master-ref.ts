// Adapter read-only APERD Master (Stub PB-30) — sesuai DT-27 §3.3 & §6.1.
// Tidak membuat tabel duplikat `aperds`/`aperd_master` karena pemilik master APERD adalah PB-30.
// Saat skema PB-30 tersedia, cukup ganti implementasi fungsi di file ini ke query Prisma PB-30.

import type { AperdMasterReferenceDTO } from "../types/aperd-availability";

export const DEMO_APERD_MASTER_IDS = {
  CONTOH_A: "27000000-0000-4000-8000-000000000001",
  CONTOH_B: "27000000-0000-4000-8000-000000000002",
  CONTOH_C: "27000000-0000-4000-8000-000000000003",
  CONTOH_D: "27000000-0000-4000-8000-000000000004",
  CONTOH_E: "27000000-0000-4000-8000-000000000005",
  INACTIVE_SIM: "27000000-0000-4000-8000-000000000099",
} as const;

const APERD_MASTER_STUBS: AperdMasterReferenceDTO[] = [
  {
    id: DEMO_APERD_MASTER_IDS.CONTOH_A,
    code: "APERD-SIM-A",
    displayName: "APERD Contoh A (Simulasi)",
    shortName: "APERD Contoh A",
    partnerStatus: "ACTIVE",
    dataMode: "DEMO",
    environment: "DEMO",
    isDemo: true,
    sourceOwner: "PB30_STUB",
  },
  {
    id: DEMO_APERD_MASTER_IDS.CONTOH_B,
    code: "APERD-SIM-B",
    displayName: "APERD Contoh B (Simulasi)",
    shortName: "APERD Contoh B",
    partnerStatus: "ACTIVE",
    dataMode: "DEMO",
    environment: "DEMO",
    isDemo: true,
    sourceOwner: "PB30_STUB",
  },
  {
    id: DEMO_APERD_MASTER_IDS.CONTOH_C,
    code: "APERD-SIM-C",
    displayName: "APERD Contoh C (Simulasi)",
    shortName: "APERD Contoh C",
    partnerStatus: "ACTIVE",
    dataMode: "DEMO",
    environment: "DEMO",
    isDemo: true,
    sourceOwner: "PB30_STUB",
  },
  {
    id: DEMO_APERD_MASTER_IDS.CONTOH_D,
    code: "APERD-SIM-D",
    displayName: "APERD Contoh D (Simulasi)",
    shortName: "APERD Contoh D",
    partnerStatus: "ACTIVE",
    dataMode: "DEMO",
    environment: "DEMO",
    isDemo: true,
    sourceOwner: "PB30_STUB",
  },
  {
    id: DEMO_APERD_MASTER_IDS.CONTOH_E,
    code: "APERD-SIM-E",
    displayName: "APERD Contoh E (Simulasi)",
    shortName: "APERD Contoh E",
    partnerStatus: "ACTIVE",
    dataMode: "DEMO",
    environment: "DEMO",
    isDemo: true,
    sourceOwner: "PB30_STUB",
  },
  {
    id: DEMO_APERD_MASTER_IDS.INACTIVE_SIM,
    code: "APERD-SIM-INACTIVE",
    displayName: "APERD Contoh Nonaktif (Simulasi)",
    shortName: "APERD Nonaktif",
    partnerStatus: "INACTIVE",
    dataMode: "DEMO",
    environment: "DEMO",
    isDemo: true,
    sourceOwner: "PB30_STUB",
  },
];

export function listAperdMasters(options?: {
  environment?: "DEMO" | "SANDBOX" | "LIVE";
  includeInactive?: boolean;
}): AperdMasterReferenceDTO[] {
  const env = options?.environment ?? "DEMO";
  const includeInactive = options?.includeInactive ?? false;
  // Isolasi DEMO vs LIVE: stub simulasi hanya berlaku untuk DEMO/SANDBOX
  if (env === "LIVE") return [];
  return APERD_MASTER_STUBS.filter((a) =>
    includeInactive ? true : a.partnerStatus === "ACTIVE"
  );
}

export function getAperdMasterById(
  aperdId: string,
  environment: "DEMO" | "SANDBOX" | "LIVE" = "DEMO"
): AperdMasterReferenceDTO | null {
  if (environment === "LIVE") return null;
  return APERD_MASTER_STUBS.find((a) => a.id === aperdId) ?? null;
}
