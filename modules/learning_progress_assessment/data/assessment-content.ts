// Client-safe question catalog: TIDAK memuat correctOption maupun kunci jawaban (DT-14 / AC-13)
export type ClientAssessmentQuestion = {
  questionCode: string;
  question: string;
  options: string[];
};

const UNIT_SPECIFIC_QUESTIONS: Record<string, ClientAssessmentQuestion[]> = {
  "pengertian-dan-tujuan": [
    {
      questionCode: "Q1",
      question: "Pihak mana yang menyimpan kekayaan portofolio reksa dana secara terpisah?",
      options: [
        "Bank Kustodian",
        "Platform edukasi pra-transaksi",
        "Rekening operasional agen pemasaran",
        "Manajer Investasi dalam rekening pribadi",
      ],
    },
    {
      questionCode: "Q2",
      question: "Apa peran utama OrcaPedia dalam ekosistem reksa dana?",
      options: [
        "Menjual unit penyertaan dan menampung dana nasabah",
        "Menyediakan edukasi, analisis pembelajaran, dan perbandingan informasi lintas APERD",
        "Menjamin imbal hasil tetap setiap bulan",
        "Mengelola langsung dana investor",
      ],
    },
  ],
  "kesiapan-finansial-dan-dana-darurat": [
    {
      questionCode: "Q1",
      question: "Mengapa status Belum Siap Berinvestasi dipisahkan dari kategori profil risiko?",
      options: [
        "Karena kesiapan arus kas dan dana darurat berbeda dengan preferensi risiko",
        "Agar semua pengguna otomatis diarahkan ke saham",
        "Karena dana darurat tidak memengaruhi keputusan investasi",
        "Hanya untuk keperluan tampilan dashboard",
      ],
    },
    {
      questionCode: "Q2",
      question: "Apa risiko utama berinvestasi tanpa dana darurat yang memadai?",
      options: [
        "Nilai investasi pasti naik terus",
        "Terpaksa mencairkan aset saat pasar terkoreksi untuk kebutuhan mendesak",
        "Tidak ada dampak terhadap rencana keuangan",
        "Dana otomatis dijamin tidak turun",
      ],
    },
  ],
};

const DEFAULT_QUESTIONS: ClientAssessmentQuestion[] = [
  {
    questionCode: "Q1",
    question: "Kinerja masa lalu sebuah reksa dana…",
    options: [
      "menjamin kinerja masa depan",
      "tidak menjamin kinerja masa depan",
      "hanya berlaku untuk reksa dana saham",
      "ditetapkan oleh OJK",
    ],
  },
  {
    questionCode: "Q2",
    question: "Dibandingkan reksa dana saham, reksa dana pasar uang umumnya…",
    options: [
      "mengalami fluktuasi lebih tajam",
      "mengalami fluktuasi lebih kecil",
      "tidak pernah berubah nilainya",
      "dijamin tidak mengalami penurunan",
    ],
  },
];

export function getAssessmentQuestionsForUnit(slug: string): ClientAssessmentQuestion[] {
  return UNIT_SPECIFIC_QUESTIONS[slug] ?? DEFAULT_QUESTIONS;
}
