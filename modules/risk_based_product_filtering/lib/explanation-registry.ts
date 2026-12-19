import type { CatalogueDataMode } from "@prisma/client";
import type {
  FilterDisclosureDTO,
  FilterExplanationDTO,
} from "../types/risk-filter";

interface ExplanationEntry {
  title: string;
  methodologySummary: string;
  criteriaNotes: string[];
  limitations: string[];
}

const EXPLANATION_REGISTRY: Record<string, ExplanationEntry> = {
  BASELINE_FILTER_INFO: {
    title: "Metodologi Penyaringan Produk Berbasis Profil Risiko",
    methodologySummary:
      "Penyaringan menggunakan ruleset berversi yang telah disetujui untuk membandingkan kategori profil risiko Anda (PB-06), tujuan serta horizon dari asesmen terakhir (PB-05), dan label risiko eksplisit dari dokumen sumber produk (PB-22/PB-25).",
    criteriaNotes: [
      "Status kesiapan finansial (PB-07) ditampilkan secara terpisah dan bukan merupakan kategori risiko keempat.",
      "Label risiko produk tidak pernah ditebak dari kategori reksa dana, nama produk, maupun kinerja historis.",
      "Jika label risiko sumber belum tersedia, belum dipetakan, berkonflik, atau sudah kedaluwarsa, sistem menampilkan status belum terklasifikasi atau perlu pembaruan.",
      "Urutan produk bersifat deterministik berdasarkan kriteria faktual yang Anda pilih; komisi, biaya referral, dan konten sponsor tidak memengaruhi urutan.",
    ],
    limitations: [
      "Perbandingan ini bersifat edukatif dan terbatas pada informasi profil yang tersedia.",
      "Tidak adanya peringatan bukan berarti suatu produk pasti sesuai atau bebas risiko.",
      "Peringatan edukatif tidak melarang Anda untuk membuka dan mempelajari halaman detail produk.",
    ],
  },
  CONSERVATIVE_EDUCATIONAL: {
    title: "Panduan Edukatif Profil Konservatif",
    methodologySummary:
      "Untuk profil Konservatif, ruleset edukatif menampilkan pengelompokan kategori sesuai horizon dan memberikan peringatan edukatif apabila label risiko dari sumber melewati batas pembanding yang disetujui pada ruleset aktif.",
    criteriaNotes: [
      "Peringatan edukatif membantu Anda mengenali tingkat fluktuasi produk sebelum membaca Fund Fact Sheet.",
      "Anda tetap bebas menjelajahi seluruh kategori maupun membuka detail produk di luar kriteria.",
    ],
    limitations: [
      "Bukan penilaian kesesuaian investasi (suitability assessment) resmi dari APERD.",
      "Kinerja masa lalu tidak menjamin kinerja masa depan.",
    ],
  },
  MODERATE_EDUCATIONAL: {
    title: "Panduan Edukatif Profil Moderat",
    methodologySummary:
      "Untuk profil Moderat, sistem mengelompokkan produk berdasarkan horizon pada asesmen Anda dan menandai produk yang label risiko sumbernya melebihi batas pembanding profil Moderat pada ruleset aktif.",
    criteriaNotes: [
      "Perbandingan dilakukan per skema label sumber yang telah memiliki mapping resmi.",
      "Label tanpa mapping yang disetujui tidak dibandingkan dan tidak diberi nilai risiko default.",
    ],
    limitations: [
      "Bukan nasihat investasi maupun rekomendasi transaksi personal.",
      "Keputusan akhir dan KYC sepenuhnya berlangsung di platform APERD.",
    ],
  },
  AGGRESSIVE_EDUCATIONAL: {
    title: "Panduan Edukatif Profil Agresif",
    methodologySummary:
      "Untuk profil Agresif, sistem tetap menampilkan label risiko sumber, skema, serta tanggal pembaruan data agar Anda dapat mengevaluasi risiko secara transparan bersama informasi Fund Fact Sheet.",
    criteriaNotes: [
      "Profil Agresif tetap memerlukan pemahaman volatilitas, drawdown, dan jangka waktu dana.",
      "Urutan produk tetap netral tanpa pengaruh insentif komersial.",
    ],
    limitations: [
      "Tidak adanya peringatan bukan jaminan keuntungan atau kesesuaian produk.",
      "Kinerja historis tidak menjamin kinerja masa depan.",
    ],
  },
};

export const COMPLIANCE_DISCLAIMER_TEXT =
  "Hasil ini bersifat edukatif dan terbatas pada informasi profil Anda. Bukan nasihat investasi dan bukan asesmen resmi APERD. Tidak adanya peringatan bukan berarti produk sesuai untuk Anda. Kinerja masa lalu tidak menjamin kinerja masa depan. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek.";

export function buildFilterExplanation(params: {
  explanationCode: string;
  ruleSetVersion: string | null;
}): FilterExplanationDTO {
  const entry =
    EXPLANATION_REGISTRY[params.explanationCode] ??
    EXPLANATION_REGISTRY.BASELINE_FILTER_INFO;

  return {
    explanationCode:
      params.explanationCode in EXPLANATION_REGISTRY
        ? params.explanationCode
        : "BASELINE_FILTER_INFO",
    ruleSetVersion: params.ruleSetVersion,
    title: entry.title,
    methodologySummary: entry.methodologySummary,
    criteriaNotes: [...entry.criteriaNotes],
    limitations: [...entry.limitations],
    disclaimer: COMPLIANCE_DISCLAIMER_TEXT,
  };
}

export function buildDisclosures(
  dataMode: CatalogueDataMode
): FilterDisclosureDTO[] {
  const list: FilterDisclosureDTO[] = [
    {
      code: "EDUCATIONAL_FILTER_ONLY",
      title: "Filter Edukatif, Bukan Rekomendasi",
      text: "Penyaringan ini membantu pembelajaran pra-transaksi. Bukan nasihat investasi dan bukan asesmen kesesuaian resmi (suitability) APERD.",
    },
    {
      code: "NO_WARNING_NOT_SUITABLE",
      title: "Arti Status Peringatan",
      text: "Tidak adanya peringatan bukan jaminan produk sesuai atau aman. Sebaliknya, peringatan edukatif tidak melarang Anda membaca detail produk.",
    },
    {
      code: "HISTORICAL_DISCLAIMER",
      title: "Kinerja & Netralitas",
      text: "Kinerja masa lalu tidak menjamin kinerja masa depan. Urutan produk tidak dipengaruhi komisi, biaya referral, maupun konten sponsor.",
    },
  ];
  if (dataMode === "DEMO") {
    list.push({
      code: "DEMO_SIMULATION",
      title: "Lingkungan DEMO / Simulasi",
      text: "Data pada mode DEMO bersifat simulasi/kurasi prototipe dan tidak boleh diperlakukan sebagai data transaksi aktual.",
    });
  }
  return list;
}

export function formatReadinessLabel(statusCode: string | null): {
  label: string | null;
  isNotReady: boolean;
} {
  if (!statusCode) return { label: null, isNotReady: false };
  const upper = statusCode.toUpperCase();
  if (
    upper.includes("BELUM_SIAP") ||
    upper.includes("NOT_READY") ||
    upper === "UNREADY"
  ) {
    return { label: "Belum Siap Berinvestasi", isNotReady: true };
  }
  if (upper.includes("SIAP")) {
    return { label: "Siap Melanjutkan Belajar", isNotReady: false };
  }
  return { label: statusCode, isNotReady: false };
}
