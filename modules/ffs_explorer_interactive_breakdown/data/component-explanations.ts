import type {
  FfsComponentExplanationDTO,
  FfsExplorerComponentKey,
} from "../types/ffs-explorer";

export const FFS_EXPLANATION_VERSION = "pb22-exp-v1.0";
export const FFS_COMPONENT_DISCLAIMER =
  "Informasi edukatif, bukan rekomendasi beli/jual/tahan.";

/**
 * Controlled educational explanation registry (DT-22 §3.2 & §6).
 * Menggunakan controlled code config yang disetujui alih-alih menduplikasi tabel CMS baru.
 */
export const FFS_COMPONENT_EXPLANATIONS: Record<
  FfsExplorerComponentKey,
  FfsComponentExplanationDTO
> = {
  NAV_PER_UNIT: {
    componentKey: "NAV_PER_UNIT",
    label: "NAB per unit",
    explanationVersion: FFS_EXPLANATION_VERSION,
    approved: true,
    definition:
      "Harga satu unit penyertaan pada tanggal posisi: nilai bersih dana dibagi jumlah unit beredar.",
    howToRead:
      "Bandingkan hanya dengan NAB produk yang sama pada tanggal berbeda. NAB yang angkanya besar tidak berarti \"mahal\" atau \"bagus\".",
    limitation:
      "Bukan prediksi nilai masa depan dan bukan sinyal transaksi.",
    defaultPageNumber: 1,
    disclaimer: FFS_COMPONENT_DISCLAIMER,
  },
  AUM: {
    componentKey: "AUM",
    label: "AUM (dana kelolaan)",
    explanationVersion: FFS_EXPLANATION_VERSION,
    approved: true,
    definition:
      "Total nilai dana yang dikelola pada tanggal posisi, sesuai definisi di dokumen sumber.",
    howToRead:
      "Menunjukkan ukuran dana. Naik-turunnya AUM bisa karena unit yang dibeli atau dijual investor, bukan karena kualitas produk.",
    limitation:
      "Perubahan AUM tidak otomatis berarti produk lebih baik atau lebih buruk.",
    defaultPageNumber: 1,
    disclaimer: FFS_COMPONENT_DISCLAIMER,
  },
  EXPENSE_RATIO: {
    componentKey: "EXPENSE_RATIO",
    label: "Expense Ratio",
    explanationVersion: FFS_EXPLANATION_VERSION,
    approved: true,
    definition:
      "Persentase biaya operasional dana (mis. pengelolaan dan kustodian) terhadap rata-rata aset pada periode yang dicantumkan.",
    howToRead:
      "Biaya ini umumnya sudah tercermin dalam NAB. Biaya transaksi di APERD berbeda dan tidak dibahas di sini.",
    limitation:
      "Angka disalin dari FFS, tidak dihitung ulang, dan bukan biaya personal Anda.",
    defaultPageNumber: 2,
    disclaimer: FFS_COMPONENT_DISCLAIMER,
  },
  BENCHMARK_NAME: {
    componentKey: "BENCHMARK_NAME",
    label: "Benchmark",
    explanationVersion: FFS_EXPLANATION_VERSION,
    approved: true,
    definition:
      "Tolok ukur yang dicantumkan manajer investasi sebagai acuan produk.",
    howToRead:
      "Membantu memahami acuan yang dipakai produk ini.",
    limitation:
      "Explorer tidak menilai kinerja relatif terhadap benchmark.",
    defaultPageNumber: 1,
    disclaimer: FFS_COMPONENT_DISCLAIMER,
  },
  ASSET_ALLOCATION: {
    componentKey: "ASSET_ALLOCATION",
    label: "Alokasi aset",
    explanationVersion: FFS_EXPLANATION_VERSION,
    approved: true,
    definition:
      "Pembagian dana ke berbagai jenis aset pada tanggal posisi.",
    howToRead:
      "Lihat jenis aset yang dominan untuk memahami karakter risiko produk.",
    limitation:
      "Total bisa tidak tepat 100% karena pembulatan atau kategori lain. Kami tidak mengoreksinya.",
    defaultPageNumber: 2,
    disclaimer: FFS_COMPONENT_DISCLAIMER,
  },
  TOP_HOLDINGS: {
    componentKey: "TOP_HOLDINGS",
    label: "Top holdings",
    explanationVersion: FFS_EXPLANATION_VERSION,
    approved: true,
    definition:
      "Daftar investasi dengan bobot terbesar yang dipublikasikan di FFS.",
    howToRead:
      "Lihat apakah dana terkonsentrasi pada sedikit instrumen atau tersebar.",
    limitation:
      "Hanya mencakup yang dipublikasikan dan berlaku pada tanggal posisi; komposisi dapat berubah.",
    defaultPageNumber: 3,
    disclaimer: FFS_COMPONENT_DISCLAIMER,
  },
  FFS_REPORTED_RETURN: {
    componentKey: "FFS_REPORTED_RETURN",
    label: "Kinerja yang tercantum di FFS",
    explanationVersion: FFS_EXPLANATION_VERSION,
    approved: true,
    definition:
      "Angka kinerja historis yang tercantum dalam FFS, per periode sesuai sumber.",
    howToRead:
      "Baca setiap angka bersama periode dan tanggal datanya. Kami tidak menghitung ulang.",
    limitation:
      "Kinerja masa lalu tidak menjamin kinerja masa depan. Analisis lanjutan tersedia pada halaman Analisis & Simulasi FFS Lab, bukan di Explorer.",
    defaultPageNumber: 3,
    disclaimer: FFS_COMPONENT_DISCLAIMER,
  },
  SOURCE_METADATA: {
    componentKey: "SOURCE_METADATA",
    label: "Sumber & verifikasi",
    explanationVersion: FFS_EXPLANATION_VERSION,
    approved: true,
    definition:
      "Dokumen asal setiap angka, beserta tanggal data dan status verifikasinya.",
    howToRead:
      "Gunakan referensi halaman untuk memeriksa angka langsung di dokumen.",
    limitation:
      "Dokumen tetap milik penerbitnya; OrcaPedia hanya menyajikan ulang faktanya.",
    defaultPageNumber: 4,
    disclaimer: FFS_COMPONENT_DISCLAIMER,
  },
};

export function getComponentExplanation(
  key: FfsExplorerComponentKey,
  options?: { forceUnapproved?: boolean }
): FfsComponentExplanationDTO {
  const base = FFS_COMPONENT_EXPLANATIONS[key];
  if (options?.forceUnapproved) {
    return {
      ...base,
      approved: false,
    };
  }
  return base;
}
