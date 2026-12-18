import type {
  BenefitCode,
  PackageCode,
  SubscriptionPackage,
  SubscriptionPackageBenefit,
  SubscriptionPackageCatalog,
} from "../types/subscription-package";

const benefit = (
  code: BenefitCode,
  accessMode: SubscriptionPackageBenefit["accessMode"],
  label: string,
  options: Omit<Partial<SubscriptionPackageBenefit>, "code" | "accessMode" | "label"> = {},
): SubscriptionPackageBenefit => ({
  code,
  accessMode,
  label,
  rolloverAllowed: false,
  ...options,
});

const benefitMatrix: Record<PackageCode, SubscriptionPackageBenefit[]> = {
  FREE: [
    benefit("LEVEL_1_ACCESS", "FULL", "Tanpa batas"),
    benefit("LEVEL_2_ACCESS", "LIMITED", "3 unit / 5 jam", {
      limitValue: 3,
      limitUnit: "LEARNING_UNIT",
      periodValue: 5,
      periodUnit: "HOUR",
      terms: "Periode lima jam mengikuti aturan kuota PB-12.",
    }),
    benefit("LEVEL_3_ACCESS", "PREVIEW_ONLY", "Preview saja", {
      terms: "Preview tidak memberikan akses ke materi penuh.",
    }),
    benefit("QUIZ_PROGRESS", "BASIC_FEATURES", "Fitur dasar"),
    benefit("FFS_LAB", "NO_ACCESS", "Tidak termasuk"),
    benefit("ADVANCED_SIMULATION", "NO_ACCESS", "Tidak termasuk"),
    benefit("SONAR_PREMIUM_INSIGHT", "NO_ACCESS", "Tidak termasuk"),
  ],
  BASIC: [
    benefit("LEVEL_1_ACCESS", "FULL", "Tanpa batas"),
    benefit("LEVEL_2_ACCESS", "FULL", "Tanpa batas"),
    benefit("LEVEL_3_ACCESS", "PURCHASE_SEPARATELY", "Beli satuan", {
      terms: "Harga dan pembelian materi satuan dikelola PB-16.",
    }),
    benefit("QUIZ_PROGRESS", "BASIC_FEATURES", "Level 1–2"),
    benefit("FFS_LAB", "NO_ACCESS", "Tidak termasuk"),
    benefit("ADVANCED_SIMULATION", "NO_ACCESS", "Tidak termasuk"),
    benefit("SONAR_PREMIUM_INSIGHT", "NO_ACCESS", "Tidak termasuk"),
  ],
  PLUS: [
    benefit("LEVEL_1_ACCESS", "FULL", "Tanpa batas"),
    benefit("LEVEL_2_ACCESS", "FULL", "Tanpa batas"),
    benefit("LEVEL_3_ACCESS", "LIMITED", "3 kredit / periode", {
      limitValue: 3,
      limitUnit: "CREDIT",
      periodValue: 1,
      periodUnit: "MONTH",
      terms: "Kredit yang tidak digunakan tidak dibawa ke periode berikutnya.",
    }),
    benefit("QUIZ_PROGRESS", "FULL", "Level 1–3 sesuai hak akses"),
    benefit("FFS_LAB", "LIMITED", "3 sesi / periode", {
      limitValue: 3,
      limitUnit: "SESSION",
      periodValue: 1,
      periodUnit: "MONTH",
      terms:
        "Satu sesi adalah workspace analisis satu produk FFS yang berhasil dimulai. Sesi berakhir saat workspace ditutup atau setelah 30 menit tanpa aktivitas. Kegagalan memuat sebelum workspace aktif tidak memakai sesi.",
    }),
    benefit("ADVANCED_SIMULATION", "LIMITED", "3 penggunaan / periode", {
      limitValue: 3,
      limitUnit: "SIMULATION_RUN",
      periodValue: 1,
      periodUnit: "MONTH",
      terms:
        "Satu penggunaan dihitung setelah skenario dijalankan dan hasilnya terbentuk. Simulasi yang gagal sebelum hasil dihitung tidak mengurangi kuota.",
    }),
    benefit("SONAR_PREMIUM_INSIGHT", "NO_ACCESS", "Tidak termasuk"),
  ],
  PREMIUM: [
    benefit("LEVEL_1_ACCESS", "FULL", "Tanpa batas"),
    benefit("LEVEL_2_ACCESS", "FULL", "Tanpa batas"),
    benefit("LEVEL_3_ACCESS", "FULL", "Akses penuh"),
    benefit("QUIZ_PROGRESS", "FULL", "Akses penuh"),
    benefit("FFS_LAB", "FULL", "Akses penuh (penggunaan wajar)", {
      terms: "Berlaku kebijakan penggunaan wajar dan kapasitas layanan.",
    }),
    benefit("ADVANCED_SIMULATION", "FULL", "Akses penuh (penggunaan wajar)", {
      terms: "Berlaku kebijakan penggunaan wajar dan kapasitas layanan.",
    }),
    benefit("SONAR_PREMIUM_INSIGHT", "FULL", "Akses penuh"),
  ],
};

const packageDetails: Record<
  PackageCode,
  Omit<SubscriptionPackage, "version" | "code" | "displayOrder">
> = {
  FREE: {
    name: "Free",
    description: "Untuk mulai memahami dasar reksa dana.",
    isDefault: true,
    status: "ACTIVE",
    tagline: "Mulai belajar tanpa biaya",
    highlights: [
      "Level 1 tanpa batas",
      "Level 2: 3 unit per 5 jam",
      "Level 3: preview",
      "Kuis dan progres dasar",
    ],
  },
  BASIC: {
    name: "Basic",
    description: "Belajar Level 2 tanpa batas kuota.",
    isDefault: false,
    status: "ACTIVE",
    tagline: "Level 2 tanpa batas",
    highlights: [
      "Level 1 dan Level 2 tanpa batas",
      "Materi Level 3 dibeli satuan",
      "Kuis dan progres Level 1–2",
      "Tanpa FFS Lab",
    ],
  },
  PLUS: {
    name: "Plus",
    description: "Tambahan kredit Level 3 dan fasilitas analisis terbatas.",
    isDefault: false,
    status: "ACTIVE",
    tagline: "Belajar dan analisis lebih lanjut",
    highlights: [
      "Level 2 tanpa batas",
      "3 kredit Level 3 per periode",
      "3 sesi FFS Lab per periode",
      "3 penggunaan Advanced Simulation",
    ],
  },
  PREMIUM: {
    name: "Premium",
    description: "Akses penuh materi dan fasilitas analisis.",
    isDefault: false,
    status: "ACTIVE",
    tagline: "Akses penuh selama paket aktif",
    highlights: [
      "Level 1 sampai Level 3",
      "FFS Lab dan Advanced Simulation",
      "Sonar Premium Insight",
      "Penggunaan wajar berlaku",
    ],
  },
};

const prices: Record<PackageCode, number> = {
  FREE: 0,
  BASIC: 5000,
  PLUS: 15000,
  PREMIUM: 30000,
};

const versionIds: Record<PackageCode, [string, string]> = {
  FREE: [
    "15000000-0000-4000-8000-000000000001",
    "15000000-0000-4000-8000-000000000101",
  ],
  BASIC: [
    "15000000-0000-4000-8000-000000000002",
    "15000000-0000-4000-8000-000000000102",
  ],
  PLUS: [
    "15000000-0000-4000-8000-000000000003",
    "15000000-0000-4000-8000-000000000103",
  ],
  PREMIUM: [
    "15000000-0000-4000-8000-000000000004",
    "15000000-0000-4000-8000-000000000104",
  ],
};

const codes: PackageCode[] = ["FREE", "BASIC", "PLUS", "PREMIUM"];

const packages: SubscriptionPackage[] = codes.map((code, index) => {
  const isFree = code === "FREE";

  return {
    ...packageDetails[code],
    code,
    displayOrder: index + 1,
    version: {
      id: versionIds[code][0],
      demoNextVersionId: versionIds[code][1],
      versionNumber: 1,
      priceAmount: prices[code],
      currencyCode: "IDR",
      billingIntervalUnit: isFree ? null : "MONTH",
      billingIntervalCount: isFree ? null : 1,
      accessTermMode: isFree ? "NO_EXPIRY" : "SUBSCRIPTION_PERIOD",
      effectiveFrom: "2026-12-01T00:00:00+07:00",
      status: "PUBLISHED",
      termsSummary: isFree
        ? "Paket Free tidak memiliki masa kedaluwarsa."
        : "Berlaku satu bulan kalender dan diperpanjang secara manual.",
      benefits: benefitMatrix[code],
    },
  };
});

export const demoSubscriptionPackageCatalog: SubscriptionPackageCatalog = {
  versionNumber: 1,
  effectiveFrom: "2026-12-01T00:00:00+07:00",
  dataMode: "SIMULATION",
  packages,
};
