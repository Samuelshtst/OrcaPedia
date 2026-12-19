import type {
  MonthlyRadarItemDTO,
  SonarMarketPulseItemDTO,
} from "../types/ffs-analysis";

/**
 * Konten edukatif Sonar Market Pulse & Monthly FFS/DCA Radar (read-only stub PB-30 CMS).
 * PB-23 tidak membuat tabel CMS duplikat (DT-23 §3.3 & §6).
 * Seluruh konten pada lingkungan DEMO diberi label simulasi dan disclosure transparan.
 */
export const CURATED_SONAR_MARKET_PULSE: SonarMarketPulseItemDTO[] = [
  {
    id: "pulse-2026-11-bi-rate",
    slug: "suku-bunga-acuan-dan-karakteristik-rdpt",
    title: "Saat suku bunga acuan naik: apa artinya bagi karakteristik RDPT?",
    status: "PUBLISHED",
    publishedAt: "2026-11-18T02:00:00.000Z",
    reviewerLabel: "Tim Editorial OrcaPedia (simulasi)",
    sourceLabel: "Materi editorial contoh PB-30 (SIMULASI)",
    disclosureLabel:
      "Tidak ada hubungan komersial atau sponsor dengan produk yang disebut.",
    impactSummary:
      "Harga obligasi yang sudah beredar cenderung bergerak berlawanan dengan yield. Karena itu NAB reksa dana pendapatan tetap dapat terkoreksi sementara saat suku bunga naik, terutama pada portofolio berdurasi lebih panjang.",
    historicalContext:
      "Dalam seri NAB simulasi, produk RDPT berdurasi lebih panjang menunjukkan drawdown lebih dalam pada periode gejolak Mar–Apr 2025 dibanding RDPU. Anda dapat mengamatinya langsung di tab Kinerja & Risiko.",
    riskNote:
      "Ini penjelasan edukatif tentang mekanisme pasar, bukan prediksi arah suku bunga dan bukan saran membeli atau menjual produk apa pun.",
    requiresPremium: false,
  },
  {
    id: "pulse-2026-10-withdrawn-example",
    slug: "catatan-pasar-ditarik-editorial",
    title: "Catatan pasar triwulan III (ditarik oleh editor)",
    status: "WITHDRAWN",
    publishedAt: "2026-10-05T02:00:00.000Z",
    reviewerLabel: "Tim Editorial OrcaPedia (simulasi)",
    sourceLabel: "Materi editorial PB-30 (SIMULASI)",
    disclosureLabel: "Konten ditarik dan tidak boleh disajikan sebagai insight aktif.",
    impactSummary: "",
    historicalContext: "",
    riskNote: "",
    requiresPremium: false,
  },
];

export const CURATED_MONTHLY_RADAR_ITEMS: MonthlyRadarItemDTO[] = [
  {
    id: "radar-2026-11-rdpt",
    category: "PERUBAHAN_FFS",
    categoryLabel: "Perubahan FFS",
    title:
      "RDPT Samudra Obligasi: pembaruan laporan FFS November 2026 (NAB Rp1.612,77 · AUM Rp3,41 T)",
    verifiedDate: "2026-11-30",
    sourceLabel: "Snapshot FFS PUBLISHED terverifikasi (simulasi)",
    relatedProductId: "prod-sim-rdpt-samudra",
  },
  {
    id: "radar-2026-11-campuran",
    category: "PERUBAHAN_FFS",
    categoryLabel: "Perubahan FFS",
    title:
      "RD Campuran Arunika Seimbang: laporan FFS Oktober 2026 berstatus Parsial (sebagian komponen belum tersedia)",
    verifiedDate: "2026-10-31",
    sourceLabel: "Snapshot FFS PUBLISHED terverifikasi (simulasi)",
    relatedProductId: "prod-sim-campuran-arunika",
  },
  {
    id: "radar-2026-11-aperd-promo",
    category: "INFO_BIAYA_APERD",
    categoryLabel: "Info biaya APERD",
    title:
      "APERD Contoh A (simulasi): promo biaya pembelian 0% berlaku hingga 31 Des 2026",
    verifiedDate: "2026-11-15",
    sourceLabel: "Informasi terverifikasi (simulasi) · Tidak memengaruhi urutan produk",
    relatedProductId: null,
  },
];

export const HORIZON_CALIBRATION_REFLECTIONS: Record<
  "UNDER_1Y" | "1_TO_3Y" | "3_TO_5Y" | "OVER_5Y",
  { label: string; guidance: string }
> = {
  UNDER_1Y: {
    label: "Kurang dari 1 tahun",
    guidance:
      "Horizon pendek biasanya lebih sensitif terhadap fluktuasi nilai. Pelajari bagaimana drawdown bekerja pada berbagai jenis reksa dana di tab Kinerja & Risiko.",
  },
  "1_TO_3Y": {
    label: "1–3 tahun",
    guidance:
      "Horizon menengah memberi ruang lebih untuk memahami gejolak jangka pendek. Pelajari bagaimana simulasi DCA historis berperilaku pada periode gejolak pasar.",
  },
  "3_TO_5Y": {
    label: "3–5 tahun",
    guidance:
      "Horizon 3–5 tahun lazim dipelajari bersama pemahaman risiko, biaya, dan komposisi aset. Anda dapat mencoba skenario hipotetis di Sonar Guard.",
  },
  OVER_5Y: {
    label: "Lebih dari 5 tahun",
    guidance:
      "Horizon panjang memperbesar peran konsistensi dan disiplin evaluasi. Tinjau ulang tujuan dan profil risiko Anda secara berkala tanpa tergesa-gesa.",
  },
};
