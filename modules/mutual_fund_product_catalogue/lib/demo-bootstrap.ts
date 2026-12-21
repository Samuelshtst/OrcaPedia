import crypto from "crypto";
import {
  Prisma,
  type CatalogueDataMode,
  type CatalogueEnvironment,
} from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";

const DEMO_SOURCE_NAMESPACE = "ORCAPEDIA_SIM";
const VALID_UNTIL_FUTURE = new Date("2027-12-31T23:59:59.000Z");

const APERD_A = "27000000-0000-4000-8000-000000000001";
const APERD_B = "27000000-0000-4000-8000-000000000002";
const APERD_C = "27000000-0000-4000-8000-000000000003";
const APERD_D = "27000000-0000-4000-8000-000000000004";
const APERD_E = "27000000-0000-4000-8000-000000000005";

const DEMO_MANAGERS = [
  {
    extCode: "MI-SIM-001",
    legalName: "PT Nusantara Kelola Dana (Simulasi)",
    displayName: "PT Nusantara Kelola Dana (Simulasi)",
    website: "https://simulasi.orcapedia.id/mi/nusantara-kelola-dana",
  },
  {
    extCode: "MI-SIM-002",
    legalName: "PT Samudra Aset Manajemen (Simulasi)",
    displayName: "PT Samudra Aset Manajemen (Simulasi)",
    website: "https://simulasi.orcapedia.id/mi/samudra-aset",
  },
  {
    extCode: "MI-SIM-003",
    legalName: "PT Arunika Investama (Simulasi)",
    displayName: "PT Arunika Investama (Simulasi)",
    website: "https://simulasi.orcapedia.id/mi/arunika-investama",
  },
  {
    extCode: "MI-SIM-004",
    legalName: "PT Bahari Mitra Kelola (Simulasi)",
    displayName: "PT Bahari Mitra Kelola (Simulasi)",
    website: "https://simulasi.orcapedia.id/mi/bahari-mitra",
  },
] as const;

const DEMO_PRODUCTS: ReadonlyArray<{
  code: string;
  name: string;
  category: "RDPU" | "RDPT" | "RD_CAMPURAN" | "RD_SAHAM";
  miCode: string;
  asOf: string;
  sourceName: string;
}> = [
  {
    code: "PRD-0001-SIM",
    name: "Sim Pasar Uang Likuid",
    category: "RDPU",
    miCode: "MI-SIM-001",
    asOf: "2026-12-10",
    sourceName: "Dokumen MI",
  },
  {
    code: "PRD-0002-SIM",
    name: "Sim Pasar Uang Prima",
    category: "RDPU",
    miCode: "MI-SIM-002",
    asOf: "2026-12-02",
    sourceName: "Fund Fact Sheet MI",
  },
  {
    code: "PRD-0003-SIM",
    name: "Sim Pasar Uang Harian",
    category: "RDPU",
    miCode: "MI-SIM-004",
    asOf: "2026-11-21",
    sourceName: "Prospektus MI",
  },
  {
    code: "PRD-0004-SIM",
    name: "Sim Pendapatan Tetap Stabil",
    category: "RDPT",
    miCode: "MI-SIM-002",
    asOf: "2026-12-05",
    sourceName: "Dokumen MI",
  },
  {
    code: "PRD-0005-SIM",
    name: "Sim Pendapatan Tetap Nusantara",
    category: "RDPT",
    miCode: "MI-SIM-001",
    asOf: "2026-11-28",
    sourceName: "Fund Fact Sheet MI",
  },
  {
    code: "PRD-0006-SIM",
    name: "Sim Obligasi Negara Plus",
    category: "RDPT",
    miCode: "MI-SIM-003",
    asOf: "2026-12-12",
    sourceName: "Prospektus MI",
  },
  {
    code: "PRD-0007-SIM",
    name: "Sim Campuran Seimbang",
    category: "RD_CAMPURAN",
    miCode: "MI-SIM-003",
    asOf: "2026-11-30",
    sourceName: "Dokumen MI",
  },
  {
    code: "PRD-0008-SIM",
    name: "Sim Campuran Dinamis",
    category: "RD_CAMPURAN",
    miCode: "MI-SIM-004",
    asOf: "2026-12-08",
    sourceName: "Fund Fact Sheet MI",
  },
  {
    code: "PRD-0009-SIM",
    name: "Sim Campuran Berimbang Asia",
    category: "RD_CAMPURAN",
    miCode: "MI-SIM-001",
    asOf: "2026-11-18",
    sourceName: "Prospektus MI",
  },
  {
    code: "PRD-0010-SIM",
    name: "Sim Saham Indonesia Pilihan",
    category: "RD_SAHAM",
    miCode: "MI-SIM-003",
    asOf: "2026-12-01",
    sourceName: "Dokumen MI",
  },
  {
    code: "PRD-0011-SIM",
    name: "Sim Saham Indeks Kompas",
    category: "RD_SAHAM",
    miCode: "MI-SIM-002",
    asOf: "2026-12-14",
    sourceName: "Fund Fact Sheet MI",
  },
  {
    code: "PRD-0012-SIM",
    name: "Sim Saham Sektor Konsumsi",
    category: "RD_SAHAM",
    miCode: "MI-SIM-004",
    asOf: "2026-11-25",
    sourceName: "Prospektus MI",
  },
];

type SeedPairSpec = {
  productId: string;
  aperdId: string;
  status:
    | "AVAILABLE"
    | "NOT_AVAILABLE"
    | "PENDING_VERIFICATION"
    | "OUTDATED_NEEDS_UPDATE";
  source?: {
    type:
      | "OFFICIAL_APERD_DOCUMENT"
      | "PARTNER_CONFIRMATION"
      | "OFFICIAL_APERD_PAGE";
    name: string;
    url: string | null;
    ref: string;
    coverage: string[];
    dataAsOf: string;
    retrievedAt: string;
    validUntil: string;
    sourceStatus: "ACTIVE" | "EXPIRED";
  };
  verification?: {
    result: "CONFIRMED_AVAILABLE" | "CONFIRMED_NOT_AVAILABLE";
    method: "OFFICIAL_DOCUMENT" | "PARTNER_CONFIRMATION" | "OFFICIAL_API";
    verifiedAt: string;
    validUntil: string;
    note: string;
  };
  terms?: {
    initialMin: number | null;
    subsequentMin: number | null;
    currency: string | null;
    minStatus: "PROVIDED" | "NOT_PROVIDED" | "NOT_APPLICABLE";
    fees: Array<{
      feeCode: string;
      feeType: "SUBSCRIPTION" | "REDEMPTION" | "SWITCHING" | "OTHER";
      value: number;
      unit: "PERCENT" | "FIXED_AMOUNT";
      currencyCode: string | null;
      basis: string;
      description?: string;
    }> | null;
    feeStatus: "PROVIDED" | "NOT_PROVIDED" | "NOT_APPLICABLE";
    paymentMethods: string[] | null;
    payStatus: "PROVIDED" | "NOT_PROVIDED" | "NOT_APPLICABLE";
    notes: string | null;
    dataAsOf: string;
    validFrom: string;
    validUntil: string;
  };
};

let demoCatalogueEnsured = false;
let inflightBootstrap: Promise<void> | null = null;

function norm(s: string): string {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

function hashTerms(payload: Record<string, unknown>): string {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");
}

function isUniqueConstraintError(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002"
  );
}

async function seedDemoAperdMappings(
  productByCode: Record<string, string>,
  adminId: string | null,
  reviewerId: string | null
): Promise<void> {
  const prdRdptId = productByCode["PRD-0004-SIM"];
  const prdSahamId = productByCode["PRD-0011-SIM"];
  const specs: SeedPairSpec[] = [];

  if (prdRdptId) {
    specs.push(
      {
        productId: prdRdptId,
        aperdId: APERD_A,
        status: "AVAILABLE",
        source: {
          type: "OFFICIAL_APERD_DOCUMENT",
          name: "Dokumen APERD Contoh A (Simulasi)",
          url: "https://simulasi.orcapedia.id/aperd/contoh-a/prd-0004",
          ref: "SIM-DOC-APERD-A-202612",
          coverage: [
            "AVAILABILITY",
            "MINIMUM_PURCHASE",
            "FEE_COMPONENTS",
            "PAYMENT_METHODS",
          ],
          dataAsOf: "2026-12-12T00:00:00.000Z",
          retrievedAt: "2026-12-13T00:00:00.000Z",
          validUntil: "2027-03-14T00:00:00.000Z",
          sourceStatus: "ACTIVE",
        },
        verification: {
          result: "CONFIRMED_AVAILABLE",
          method: "OFFICIAL_DOCUMENT",
          verifiedAt: "2026-12-14T00:00:00.000Z",
          validUntil: "2027-03-14T00:00:00.000Z",
          note: "Ketersediaan dan ketentuan diverifikasi berdasarkan dokumen simulasi.",
        },
        terms: {
          initialMin: 10000,
          subsequentMin: 10000,
          currency: "IDR",
          minStatus: "PROVIDED",
          fees: [
            {
              feeCode: "SUBSCRIPTION_FEE",
              feeType: "SUBSCRIPTION",
              value: 0,
              unit: "FIXED_AMOUNT",
              currencyCode: "IDR",
              basis: "Per transaksi pembelian (simulasi)",
              description: "Dinyatakan eksplisit Rp0 oleh sumber simulasi.",
            },
          ],
          feeStatus: "PROVIDED",
          paymentMethods: ["TRANSFER_BANK", "E_WALLET"],
          payStatus: "PROVIDED",
          notes: "Ketentuan hanya berlaku pada APERD Contoh A (simulasi).",
          dataAsOf: "2026-12-12T00:00:00.000Z",
          validFrom: "2026-12-14T00:00:00.000Z",
          validUntil: "2027-03-14T00:00:00.000Z",
        },
      },
      {
        productId: prdRdptId,
        aperdId: APERD_B,
        status: "NOT_AVAILABLE",
        source: {
          type: "PARTNER_CONFIRMATION",
          name: "Konfirmasi tertulis APERD Contoh B (Simulasi)",
          url: null,
          ref: "SIM-CONF-APERD-B-202612",
          coverage: ["AVAILABILITY"],
          dataAsOf: "2026-12-08T00:00:00.000Z",
          retrievedAt: "2026-12-09T00:00:00.000Z",
          validUntil: "2027-03-10T00:00:00.000Z",
          sourceStatus: "ACTIVE",
        },
        verification: {
          result: "CONFIRMED_NOT_AVAILABLE",
          method: "PARTNER_CONFIRMATION",
          verifiedAt: "2026-12-10T00:00:00.000Z",
          validUntil: "2027-03-10T00:00:00.000Z",
          note: "Dikonfirmasi tidak disediakan oleh APERD Contoh B (simulasi).",
        },
      },
      {
        productId: prdRdptId,
        aperdId: APERD_C,
        status: "PENDING_VERIFICATION",
      },
      {
        productId: prdRdptId,
        aperdId: APERD_D,
        status: "AVAILABLE",
        source: {
          type: "OFFICIAL_APERD_DOCUMENT",
          name: "Dokumen APERD Contoh D (Simulasi)",
          url: "https://simulasi.orcapedia.id/aperd/contoh-d/prd-0004",
          ref: "SIM-DOC-APERD-D-202608",
          coverage: ["AVAILABILITY", "MINIMUM_PURCHASE", "PAYMENT_METHODS"],
          dataAsOf: "2026-08-18T00:00:00.000Z",
          retrievedAt: "2026-08-19T00:00:00.000Z",
          validUntil: "2026-11-20T00:00:00.000Z",
          sourceStatus: "EXPIRED",
        },
        verification: {
          result: "CONFIRMED_AVAILABLE",
          method: "OFFICIAL_DOCUMENT",
          verifiedAt: "2026-08-20T00:00:00.000Z",
          validUntil: "2026-11-20T00:00:00.000Z",
          note: "Verifikasi simulasi lama — masa berlaku sudah lewat.",
        },
        terms: {
          initialMin: 25000,
          subsequentMin: null,
          currency: "IDR",
          minStatus: "PROVIDED",
          fees: null,
          feeStatus: "NOT_PROVIDED",
          paymentMethods: ["TRANSFER_BANK"],
          payStatus: "PROVIDED",
          notes: "Biaya tidak disediakan oleh sumber simulasi.",
          dataAsOf: "2026-08-18T00:00:00.000Z",
          validFrom: "2026-08-20T00:00:00.000Z",
          validUntil: "2026-11-20T00:00:00.000Z",
        },
      },
      {
        productId: prdRdptId,
        aperdId: APERD_E,
        status: "AVAILABLE",
        source: {
          type: "OFFICIAL_APERD_PAGE",
          name: "Halaman produk APERD Contoh E (Simulasi)",
          url: "https://simulasi.orcapedia.id/aperd/contoh-e/prd-0004",
          ref: "SIM-WEB-APERD-E-202612",
          coverage: ["AVAILABILITY", "MINIMUM_PURCHASE", "PAYMENT_METHODS"],
          dataAsOf: "2026-12-14T00:00:00.000Z",
          retrievedAt: "2026-12-15T00:00:00.000Z",
          validUntil: "2027-03-15T00:00:00.000Z",
          sourceStatus: "ACTIVE",
        },
        verification: {
          result: "CONFIRMED_AVAILABLE",
          method: "OFFICIAL_DOCUMENT",
          verifiedAt: "2026-12-15T00:00:00.000Z",
          validUntil: "2027-03-15T00:00:00.000Z",
          note: "Tersedia; biaya pembelian belum disediakan sumber.",
        },
        terms: {
          initialMin: 100000,
          subsequentMin: null,
          currency: "IDR",
          minStatus: "PROVIDED",
          fees: null,
          feeStatus: "NOT_PROVIDED",
          paymentMethods: ["TRANSFER_BANK"],
          payStatus: "PROVIDED",
          notes: "Sebagian ketentuan belum disediakan sumber simulasi.",
          dataAsOf: "2026-12-14T00:00:00.000Z",
          validFrom: "2026-12-15T00:00:00.000Z",
          validUntil: "2027-03-15T00:00:00.000Z",
        },
      }
    );
  }

  if (prdSahamId) {
    specs.push(
      {
        productId: prdSahamId,
        aperdId: APERD_A,
        status: "PENDING_VERIFICATION",
      },
      {
        productId: prdSahamId,
        aperdId: APERD_C,
        status: "AVAILABLE",
        source: {
          type: "OFFICIAL_APERD_DOCUMENT",
          name: "Dokumen APERD Contoh C (Simulasi)",
          url: "https://simulasi.orcapedia.id/aperd/contoh-c/prd-0011",
          ref: "SIM-DOC-APERD-C-202612",
          coverage: ["AVAILABILITY", "MINIMUM_PURCHASE", "PAYMENT_METHODS"],
          dataAsOf: "2026-11-28T00:00:00.000Z",
          retrievedAt: "2026-12-01T00:00:00.000Z",
          validUntil: "2027-03-01T00:00:00.000Z",
          sourceStatus: "ACTIVE",
        },
        verification: {
          result: "CONFIRMED_AVAILABLE",
          method: "OFFICIAL_DOCUMENT",
          verifiedAt: "2026-12-01T00:00:00.000Z",
          validUntil: "2027-03-01T00:00:00.000Z",
          note: "Diverifikasi tersedia pada APERD Contoh C (simulasi).",
        },
        terms: {
          initialMin: 50000,
          subsequentMin: 25000,
          currency: "IDR",
          minStatus: "PROVIDED",
          fees: null,
          feeStatus: "NOT_PROVIDED",
          paymentMethods: ["TRANSFER_BANK", "E_WALLET"],
          payStatus: "PROVIDED",
          notes: "Biaya belum tersedia di dokumen sumber.",
          dataAsOf: "2026-11-28T00:00:00.000Z",
          validFrom: "2026-12-01T00:00:00.000Z",
          validUntil: "2027-03-01T00:00:00.000Z",
        },
      }
    );
  }

  // Lengkapi mapping APERD terverifikasi lintas 4 kategori (PRD-0001-SIM s.d. PRD-0010-SIM).
  // PRD-0012-SIM sengaja dibiarkan tanpa mapping untuk pengujian Empty State.
  const extraProductMappings: ReadonlyArray<{
    code: string;
    aperds: ReadonlyArray<{
      aperdId: string;
      status: "AVAILABLE" | "NOT_AVAILABLE" | "PENDING_VERIFICATION";
      initialMin: number;
      subsequentMin: number;
      subFee: number;
      paymentMethods: string[];
      label: string;
    }>;
  }> = [
    {
      code: "PRD-0001-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 10000, subsequentMin: 10000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "E_WALLET", "QRIS"], label: "Contoh A" },
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 10000, subsequentMin: 10000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "VIRTUAL_ACCOUNT"], label: "Contoh B" },
        { aperdId: APERD_C, status: "AVAILABLE", initialMin: 50000, subsequentMin: 10000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "E_WALLET"], label: "Contoh C" },
        { aperdId: APERD_D, status: "PENDING_VERIFICATION", initialMin: 0, subsequentMin: 0, subFee: 0, paymentMethods: [], label: "Contoh D" },
      ],
    },
    {
      code: "PRD-0002-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 10000, subsequentMin: 10000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "QRIS"], label: "Contoh A" },
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 25000, subsequentMin: 10000, subFee: 0, paymentMethods: ["VIRTUAL_ACCOUNT", "E_WALLET"], label: "Contoh B" },
      ],
    },
    {
      code: "PRD-0003-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 10000, subsequentMin: 10000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "E_WALLET"], label: "Contoh A" },
        { aperdId: APERD_C, status: "AVAILABLE", initialMin: 50000, subsequentMin: 25000, subFee: 0, paymentMethods: ["TRANSFER_BANK"], label: "Contoh C" },
      ],
    },
    {
      code: "PRD-0005-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 1.0, paymentMethods: ["TRANSFER_BANK", "VIRTUAL_ACCOUNT"], label: "Contoh A" },
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "E_WALLET"], label: "Contoh B" },
      ],
    },
    {
      code: "PRD-0006-SIM",
      aperds: [
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 0.5, paymentMethods: ["TRANSFER_BANK", "VIRTUAL_ACCOUNT"], label: "Contoh B" },
        { aperdId: APERD_C, status: "AVAILABLE", initialMin: 50000, subsequentMin: 50000, subFee: 0, paymentMethods: ["TRANSFER_BANK", "QRIS"], label: "Contoh C" },
      ],
    },
    {
      code: "PRD-0007-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 1.5, paymentMethods: ["TRANSFER_BANK", "E_WALLET"], label: "Contoh A" },
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 100000, subsequentMin: 100000, subFee: 1.0, paymentMethods: ["TRANSFER_BANK", "VIRTUAL_ACCOUNT"], label: "Contoh B" },
      ],
    },
    {
      code: "PRD-0008-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 50000, subsequentMin: 50000, subFee: 1.0, paymentMethods: ["TRANSFER_BANK", "QRIS"], label: "Contoh A" },
        { aperdId: APERD_C, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 0.5, paymentMethods: ["TRANSFER_BANK"], label: "Contoh C" },
      ],
    },
    {
      code: "PRD-0009-SIM",
      aperds: [
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 1.0, paymentMethods: ["TRANSFER_BANK", "E_WALLET"], label: "Contoh B" },
        { aperdId: APERD_C, status: "NOT_AVAILABLE", initialMin: 0, subsequentMin: 0, subFee: 0, paymentMethods: [], label: "Contoh C" },
      ],
    },
    {
      code: "PRD-0010-SIM",
      aperds: [
        { aperdId: APERD_A, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 1.5, paymentMethods: ["TRANSFER_BANK", "VIRTUAL_ACCOUNT", "E_WALLET"], label: "Contoh A" },
        { aperdId: APERD_B, status: "AVAILABLE", initialMin: 100000, subsequentMin: 100000, subFee: 1.0, paymentMethods: ["TRANSFER_BANK", "E_WALLET"], label: "Contoh B" },
        { aperdId: APERD_C, status: "AVAILABLE", initialMin: 100000, subsequentMin: 50000, subFee: 0, paymentMethods: ["TRANSFER_BANK"], label: "Contoh C" },
      ],
    },
  ];

  for (const pm of extraProductMappings) {
    const prodId = productByCode[pm.code];
    if (!prodId) continue;
    for (const a of pm.aperds) {
      const codeSlug = pm.code.toLowerCase();
      const aperdSlug = a.label.toLowerCase().replace(/\s+/g, "-");
      if (a.status === "PENDING_VERIFICATION") {
        specs.push({
          productId: prodId,
          aperdId: a.aperdId,
          status: "PENDING_VERIFICATION",
        });
        continue;
      }
      specs.push({
        productId: prodId,
        aperdId: a.aperdId,
        status: a.status,
        source: {
          type: "OFFICIAL_APERD_DOCUMENT",
          name: `Dokumen APERD ${a.label} (Simulasi)`,
          url: `https://simulasi.orcapedia.id/aperd/${aperdSlug}/${codeSlug}`,
          ref: `SIM-DOC-${aperdSlug.toUpperCase()}-${pm.code}`,
          coverage:
            a.status === "AVAILABLE"
              ? ["AVAILABILITY", "MINIMUM_PURCHASE", "FEE_COMPONENTS", "PAYMENT_METHODS"]
              : ["AVAILABILITY"],
          dataAsOf: "2026-12-10T00:00:00.000Z",
          retrievedAt: "2026-12-12T00:00:00.000Z",
          validUntil: "2027-06-30T00:00:00.000Z",
          sourceStatus: "ACTIVE",
        },
        verification: {
          result:
            a.status === "AVAILABLE"
              ? "CONFIRMED_AVAILABLE"
              : "CONFIRMED_NOT_AVAILABLE",
          method: "OFFICIAL_DOCUMENT",
          verifiedAt: "2026-12-13T00:00:00.000Z",
          validUntil: "2027-06-30T00:00:00.000Z",
          note:
            a.status === "AVAILABLE"
              ? `Ketersediaan dan ketentuan diverifikasi pada APERD ${a.label} (simulasi).`
              : `Produk dikonfirmasi tidak tersedia pada APERD ${a.label} (simulasi).`,
        },
        terms:
          a.status === "AVAILABLE"
            ? {
                initialMin: a.initialMin,
                subsequentMin: a.subsequentMin,
                currency: "IDR",
                minStatus: "PROVIDED",
                fees: [
                  {
                    feeCode: "SUBSCRIPTION_FEE",
                    feeType: "SUBSCRIPTION",
                    value: a.subFee,
                    unit: "PERCENT",
                    currencyCode: null,
                    basis: "PER_TRANSACTION",
                  },
                ],
                feeStatus: "PROVIDED",
                paymentMethods: a.paymentMethods,
                payStatus: "PROVIDED",
                notes: "Ketentuan simulasi untuk edukasi dan perbandingan lintas APERD.",
                dataAsOf: "2026-12-10T00:00:00.000Z",
                validFrom: "2026-12-13T00:00:00.000Z",
                validUntil: "2027-06-30T00:00:00.000Z",
              }
            : undefined,
      });
    }
  }

  for (const spec of specs) {
    const existing = await prisma.productAperdAvailability.findUnique({
      where: {
        productId_aperdId_environment: {
          productId: spec.productId,
          aperdId: spec.aperdId,
          environment: "DEMO",
        },
      },
      select: { id: true },
    });
    if (existing) continue;

    try {
      await prisma.$transaction(async (tx) => {
        const mapping = await tx.productAperdAvailability.create({
          data: {
            productId: spec.productId,
            aperdId: spec.aperdId,
            environment: "DEMO",
            dataMode: "DEMO",
            availabilityStatus: spec.status,
            lastVerifiedAt: spec.verification
              ? new Date(spec.verification.verifiedAt)
              : null,
            validUntil: spec.verification
              ? new Date(spec.verification.validUntil)
              : null,
            nextReviewAt: spec.verification
              ? new Date(
                  new Date(spec.verification.validUntil).getTime() -
                    14 * 86_400_000
                )
              : null,
            publicationStatus: "PUBLISHED",
            environmentKey: "DEMO",
            createdBy: adminId,
            updatedBy: spec.verification ? reviewerId : adminId,
          },
        });

        let sourceRefId: string | null = null;
        if (spec.source) {
          const src = await tx.productAperdSourceRef.create({
            data: {
              availabilityId: mapping.id,
              sourceType: spec.source.type,
              sourceName: spec.source.name,
              sourceUrl: spec.source.url,
              sourceReference: spec.source.ref,
              fieldCoverage: spec.source.coverage,
              dataAsOf: new Date(spec.source.dataAsOf),
              retrievedAt: new Date(spec.source.retrievedAt),
              validUntil: new Date(spec.source.validUntil),
              sourceStatus: spec.source.sourceStatus,
              accessBasisRef: "DEMO_CURATED_SIMULATION",
              createdBy: adminId,
              reviewedBy: reviewerId,
              reviewedAt: spec.verification
                ? new Date(spec.verification.verifiedAt)
                : null,
            },
          });
          sourceRefId = src.id;
        }

        const ver = await tx.productAperdVerificationRecord.create({
          data: {
            availabilityId: mapping.id,
            verificationSequence: 1,
            verificationType: "INITIAL",
            verificationMethod: spec.verification?.method ?? "MANUAL_REVIEW",
            previousStatus: null,
            resultStatus: spec.status,
            verificationResult: spec.verification?.result ?? "INCONCLUSIVE",
            reasonCode: spec.verification
              ? "EVIDENCE_VERIFIED"
              : "AWAITING_EVIDENCE",
            reviewNotes:
              spec.verification?.note ??
              "Mapping dibuat tanpa bukti memadai — status awal Menunggu verifikasi.",
            primarySourceRefId: sourceRefId,
            dataAsOf: spec.source ? new Date(spec.source.dataAsOf) : null,
            retrievedAt: spec.source
              ? new Date(spec.source.retrievedAt)
              : new Date("2026-11-30T00:00:00.000Z"),
            verifiedAt: spec.verification
              ? new Date(spec.verification.verifiedAt)
              : null,
            validUntil: spec.verification
              ? new Date(spec.verification.validUntil)
              : null,
            verifiedBy: spec.verification ? reviewerId : adminId,
            approvedBy: spec.verification ? reviewerId : null,
            approvalStatus: spec.verification ? "APPROVED" : "PENDING",
            idempotencyKey: `seed-pb27-${spec.productId}-${spec.aperdId}`,
            correlationId: `seed-pb27-corr-${spec.aperdId}`,
          },
        });

        let currentTermsVersionId: string | null = null;
        if (spec.terms) {
          const fp = hashTerms({
            initialMin: spec.terms.initialMin,
            subsequentMin: spec.terms.subsequentMin,
            currency: spec.terms.currency,
            minStatus: spec.terms.minStatus,
            fees: spec.terms.fees,
            feeStatus: spec.terms.feeStatus,
            paymentMethods: spec.terms.paymentMethods,
            payStatus: spec.terms.payStatus,
            notes: spec.terms.notes,
          });
          const tv = await tx.productAperdTermsVersion.create({
            data: {
              availabilityId: mapping.id,
              versionNumber: 1,
              initialMinimumAmount: spec.terms.initialMin,
              subsequentMinimumAmount: spec.terms.subsequentMin,
              currencyCode: spec.terms.currency,
              minimumTermsStatus: spec.terms.minStatus,
              feeComponents: spec.terms.fees ?? undefined,
              feeTermsStatus: spec.terms.feeStatus,
              aperdPaymentMethods: spec.terms.paymentMethods ?? undefined,
              paymentMethodsStatus: spec.terms.payStatus,
              termsNotes: spec.terms.notes,
              sourceRefId,
              termsFingerprint: fp,
              publicationStatus: "PUBLISHED",
              validFrom: new Date(spec.terms.validFrom),
              validUntil: new Date(spec.terms.validUntil),
              dataAsOf: new Date(spec.terms.dataAsOf),
              retrievedAt: spec.source
                ? new Date(spec.source.retrievedAt)
                : new Date(spec.terms.dataAsOf),
              verifiedAt: spec.verification
                ? new Date(spec.verification.verifiedAt)
                : null,
              createdBy: adminId,
              reviewedBy: reviewerId,
              publishedAt: new Date(spec.terms.validFrom),
            },
          });
          currentTermsVersionId = tv.id;
        }

        await tx.productAperdAvailability.update({
          where: { id: mapping.id },
          data: {
            currentVerificationId: ver.id,
            currentTermsVersionId,
          },
        });
      });
    } catch (err) {
      if (!isUniqueConstraintError(err)) {
        throw err;
      }
    }
  }
}

async function runDemoCatalogueBootstrap(): Promise<void> {
  const existingProductCount = await prisma.mutualFundProduct.count({
    where: {
      sourceNamespace: DEMO_SOURCE_NAMESPACE,
      environment: "DEMO",
      dataMode: "DEMO",
    },
  });

  if (existingProductCount >= DEMO_PRODUCTS.length) {
    const [prdRdpu, prdRdpt] = await Promise.all([
      prisma.mutualFundProduct.findUnique({
        where: {
          sourceNamespace_externalProductCode_environment_dataMode: {
            sourceNamespace: DEMO_SOURCE_NAMESPACE,
            externalProductCode: "PRD-0001-SIM",
            environment: "DEMO",
            dataMode: "DEMO",
          },
        },
        select: { id: true },
      }),
      prisma.mutualFundProduct.findUnique({
        where: {
          sourceNamespace_externalProductCode_environment_dataMode: {
            sourceNamespace: DEMO_SOURCE_NAMESPACE,
            externalProductCode: "PRD-0004-SIM",
            environment: "DEMO",
            dataMode: "DEMO",
          },
        },
        select: { id: true },
      }),
    ]);

    if (prdRdpu && prdRdpt) {
      const [rdpuCount, rdptCount] = await Promise.all([
        prisma.productAperdAvailability.count({
          where: { productId: prdRdpu.id, environment: "DEMO" },
        }),
        prisma.productAperdAvailability.count({
          where: { productId: prdRdpt.id, environment: "DEMO" },
        }),
      ]);
      if (rdpuCount > 0 && rdptCount > 0) {
        demoCatalogueEnsured = true;
        return;
      }
    } else {
      demoCatalogueEnsured = true;
      return;
    }
  }

  const staffUsers = await prisma.user.findMany({
    where: {
      contactValue: { in: ["admin@orcapedia.id", "reviewer@orcapedia.id"] },
    },
    select: { id: true, contactValue: true },
  });
  const adminId =
    staffUsers.find((u) => u.contactValue === "admin@orcapedia.id")?.id ?? null;
  const reviewerId =
    staffUsers.find((u) => u.contactValue === "reviewer@orcapedia.id")?.id ??
    null;

  const managerByCode: Record<string, string> = {};
  for (const m of DEMO_MANAGERS) {
    const manager = await prisma.investmentManager.upsert({
      where: {
        sourceNamespace_externalManagerCode_environment_dataMode: {
          sourceNamespace: DEMO_SOURCE_NAMESPACE,
          externalManagerCode: m.extCode,
          environment: "DEMO",
          dataMode: "DEMO",
        },
      },
      update: {},
      create: {
        sourceNamespace: DEMO_SOURCE_NAMESPACE,
        externalManagerCode: m.extCode,
        legalName: m.legalName,
        displayName: m.displayName,
        normalizedName: norm(m.displayName),
        officialWebsiteUrl: m.website,
        managerStatus: "ACTIVE",
        dataMode: "DEMO",
        environment: "DEMO",
        verifiedAt: new Date("2026-11-15T03:00:00.000Z"),
      },
    });
    managerByCode[m.extCode] = manager.id;

    const existingSource = await prisma.productDataSource.findFirst({
      where: {
        investmentManagerId: manager.id,
        sourceReference: `SRC-${m.extCode}`,
      },
      select: { id: true },
    });
    if (!existingSource) {
      await prisma.productDataSource.create({
        data: {
          investmentManagerId: manager.id,
          productId: null,
          sourceType: "DEMO",
          sourceName: "Profil MI (Simulasi)",
          sourceTitle: `Master Identitas ${m.displayName}`,
          sourceUrl: m.website,
          sourceReference: `SRC-${m.extCode}`,
          fieldCoverage: ["LEGAL_NAME", "DISPLAY_NAME", "OFFICIAL_WEBSITE"],
          dataAsOf: new Date("2026-11-10T00:00:00.000Z"),
          retrievedAt: new Date("2026-11-12T02:00:00.000Z"),
          verifiedAt: new Date("2026-11-15T03:00:00.000Z"),
          verifiedByUserId: reviewerId,
          reviewStatus: "VERIFIED",
          validUntil: VALID_UNTIL_FUTURE,
          dataMode: "DEMO",
          environment: "DEMO",
          reviewNotes: "Auto-bootstrap master MI PB-24 (DEMO).",
        },
      });
    }
  }

  const productByCode: Record<string, string> = {};
  for (const p of DEMO_PRODUCTS) {
    const asOfDate = new Date(`${p.asOf}T00:00:00.000Z`);
    const retrievedDate = new Date(asOfDate.getTime() + 1 * 86_400_000);
    const verifiedDate = new Date(asOfDate.getTime() + 2 * 86_400_000);

    const product = await prisma.mutualFundProduct.upsert({
      where: {
        sourceNamespace_externalProductCode_environment_dataMode: {
          sourceNamespace: DEMO_SOURCE_NAMESPACE,
          externalProductCode: p.code,
          environment: "DEMO",
          dataMode: "DEMO",
        },
      },
      update: {},
      create: {
        sourceNamespace: DEMO_SOURCE_NAMESPACE,
        externalProductCode: p.code,
        productName: p.name,
        normalizedName: norm(p.name),
        categoryCode: p.category,
        investmentManagerId: managerByCode[p.miCode],
        catalogueStatus: "PUBLISHED",
        dataMode: "DEMO",
        environment: "DEMO",
        publishedAt: verifiedDate,
      },
    });
    productByCode[p.code] = product.id;

    const existingSource = await prisma.productDataSource.findFirst({
      where: {
        productId: product.id,
        sourceReference: `REF-${p.code}`,
      },
      select: { id: true },
    });
    if (!existingSource) {
      await prisma.productDataSource.create({
        data: {
          productId: product.id,
          investmentManagerId: null,
          sourceType: "DEMO",
          sourceName: p.sourceName,
          sourceTitle: `${p.sourceName} — ${p.name} (Simulasi)`,
          sourceUrl: `https://simulasi.orcapedia.id/catalogue/${p.code.toLowerCase()}`,
          sourceReference: `REF-${p.code}`,
          fieldCoverage: ["PRODUCT_NAME", "CATEGORY", "INVESTMENT_MANAGER"],
          dataAsOf: asOfDate,
          retrievedAt: retrievedDate,
          verifiedAt: verifiedDate,
          verifiedByUserId: reviewerId,
          reviewStatus: "VERIFIED",
          validUntil: VALID_UNTIL_FUTURE,
          dataMode: "DEMO",
          environment: "DEMO",
          reviewNotes: "Auto-bootstrap data kurasi simulasi PB-24 terverifikasi.",
        },
      });
    }
  }

  await seedDemoAperdMappings(productByCode, adminId, reviewerId);
  demoCatalogueEnsured = true;
}

/**
 * Memastikan 12 produk reksa dana contoh (DEMO) beserta 4 MI aktif dan mapping
 * APERD awal tersedia di database saat runtime mode DEMO (DT-24 DB-24-12).
 *
 * Aman untuk serverless multi-instance: tidak menyentuh mode LIVE/SANDBOX,
 * idempoten penuh, dan tidak mengembalikan produk yang diarsipkan admin.
 */
export async function ensureDemoCatalogueDataSeeded(ctx: {
  environment: CatalogueEnvironment;
  dataMode: CatalogueDataMode;
}): Promise<void> {
  if (ctx.environment !== "DEMO" || ctx.dataMode !== "DEMO") {
    return;
  }
  if (demoCatalogueEnsured) {
    return;
  }
  if (inflightBootstrap) {
    await inflightBootstrap;
    return;
  }

  inflightBootstrap = runDemoCatalogueBootstrap()
    .catch((err) => {
      console.error("[PB-24] Auto-bootstrap katalog DEMO gagal:", err);
      throw err;
    })
    .finally(() => {
      inflightBootstrap = null;
    });

  await inflightBootstrap;
}

export function resetDemoCatalogueBootstrapCacheForTest(): void {
  demoCatalogueEnsured = false;
  inflightBootstrap = null;
}
