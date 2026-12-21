import type {
  IntermediateLearningUnit,
  LearningTopic,
} from "@/modules/intermediate_learning/types/intermediate-learning";

export const intermediateLearningTopics: {
  code: LearningTopic;
  label: string;
}[] = [
  { code: "ffs", label: "Membaca FFS" },
  { code: "fees", label: "Biaya dan risiko" },
  { code: "performance", label: "Kinerja" },
  { code: "cases", label: "Studi kasus" },
];

export const intermediateLearningUnits: IntermediateLearningUnit[] = [
  {
    id: "l2-unit-01",
    slug: "membaca-fund-fact-sheet-bagian-utamanya",
    topic: "ffs",
    title: "Membaca Fund Fact Sheet: bagian utamanya",
    summary: "Kenali bagian penting di FFS dan urutan membacanya.",
    durationMinutes: 4,
    inLearningPath: true,
    article: {
      title: "Mulai dari konteks sebelum membaca angka",
      paragraphs: [
        "Fund Fact Sheet (FFS) merangkum informasi produk pada periode tertentu. Mulailah dengan memeriksa nama produk, jenis reksa dana, Manajer Investasi, dan tanggal dokumen.",
        "Setelah memahami konteksnya, perhatikan tujuan investasi, tingkat risiko, alokasi aset, biaya, dan kinerja historis. Tiap bagian memberi sudut pandang berbeda dan perlu dibaca bersama.",
      ],
      keyPoints: [
        "Mulai dari tujuan dan tingkat risiko produk.",
        "Periksa tanggal data sebelum membaca angka.",
      ],
    },
    video: {
      title: "Tur singkat membaca FFS",
      durationMinutes: 4,
    },
  },
  {
    id: "l2-unit-02",
    slug: "membaca-nab-aum-expense-ratio",
    topic: "ffs",
    title: "NAB per unit dan AUM: apa bedanya?",
    summary: "Pahami dua istilah yang sering tertukar dan fungsi masing-masing.",
    durationMinutes: 4,
    inLearningPath: true,
    article: {
      title: "Membedakan NAB per unit dan AUM",
      paragraphs: [
        "NAB per unit menggambarkan nilai aktiva bersih untuk setiap unit penyertaan pada tanggal tertentu. Angka ini dapat berubah mengikuti nilai aset dalam portofolio.",
        "AUM menunjukkan total dana kelolaan produk. AUM yang lebih besar bukan berarti harga unit atau hasil di masa depan lebih tinggi.",
      ],
      keyPoints: [
        "NAB per unit menunjukkan nilai satu unit penyertaan.",
        "AUM menunjukkan besar dana kelolaan, bukan harga.",
      ],
    },
    video: {
      title: "NAB dan AUM dalam contoh",
      durationMinutes: 4,
    },
  },
  {
    id: "l2-unit-03",
    slug: "expense-ratio-biaya-tak-terlihat",
    topic: "fees",
    title: "Expense Ratio: biaya yang tidak terlihat",
    summary: "Pelajari bagaimana biaya operasional perlu dibaca dalam konteks.",
    durationMinutes: 4,
    inLearningPath: false,
    article: {
      title: "Memahami Expense Ratio",
      paragraphs: [
        "Expense Ratio menggambarkan biaya operasional pengelolaan dana dalam periode tertentu. Periksa definisi dan tanggal sumber sebelum membandingkan angka.",
        "Perbandingan biaya lebih bermakna jika dilakukan pada produk dengan kategori dan periode data yang sebanding. Biaya bukan satu-satunya informasi untuk memahami karakter produk.",
      ],
      keyPoints: [
        "Periksa definisi dan periode Expense Ratio.",
        "Bandingkan produk sejenis dengan sumber data yang jelas.",
      ],
    },
    video: {
      title: "Expense Ratio secara sederhana",
      durationMinutes: 4,
    },
  },
  {
    id: "l2-unit-04",
    slug: "top-holdings-asset-allocation-benchmark",
    topic: "ffs",
    title: "Top Holdings dan alokasi aset",
    summary: "Baca isi portofolio dan pahami konsentrasinya.",
    durationMinutes: 5,
    inLearningPath: false,
    article: {
      title: "Melihat komposisi portofolio",
      paragraphs: [
        "Top Holdings menunjukkan kepemilikan terbesar yang dilaporkan dalam FFS. Alokasi aset merangkum bagaimana portofolio dibagi ke kelompok aset pada tanggal pelaporan.",
        "Informasi ini membantu memahami komposisi dan konsentrasi, tetapi tidak menggambarkan seluruh risiko produk secara terpisah.",
      ],
      keyPoints: [
        "Top Holdings menunjukkan kepemilikan terbesar pada tanggal data.",
        "Baca konsentrasi bersama kategori dan karakter produk.",
      ],
    },
  },
  {
    id: "l2-unit-05",
    slug: "kinerja-historis-periode-benchmark",
    topic: "performance",
    title: "Kinerja historis: periode dan benchmark",
    summary: "Pahami mengapa periode dan pembanding memberi konteks pada angka.",
    durationMinutes: 5,
    inLearningPath: false,
    article: {
      title: "Membaca kinerja dengan konteks",
      paragraphs: [
        "Angka kinerja selalu terkait dengan periode pengukuran dan tanggal data. Periode yang berbeda dapat menunjukkan gambaran yang berbeda pula.",
        "Benchmark dapat membantu memberi konteks terhadap pergerakan produk. Pastikan pembanding dan periode yang dipakai sesuai dengan informasi sumber.",
      ],
      keyPoints: [
        "Selalu lihat periode dan tanggal data.",
        "Kinerja masa lalu tidak menjamin kinerja masa depan.",
      ],
    },
    video: {
      title: "Periode kinerja dan benchmark",
      durationMinutes: 5,
    },
  },
  {
    id: "l2-unit-06",
    slug: "volatilitas-dan-risiko-sederhana",
    topic: "fees",
    title: "Volatilitas dan risiko dalam bahasa sederhana",
    summary: "Kenali perubahan nilai dan cara membaca risikonya secara hati-hati.",
    durationMinutes: 4,
    inLearningPath: false,
    article: {
      title: "Memahami perubahan nilai",
      paragraphs: [
        "Volatilitas menggambarkan besar-kecilnya perubahan nilai dalam periode pengamatan. Ukuran ini membantu menjelaskan perjalanan nilai, bukan memastikan arah berikutnya.",
        "Risiko memiliki beberapa dimensi, termasuk perubahan harga, likuiditas, dan kondisi aset dalam portofolio. Satu indikator tidak cukup untuk menyimpulkan seluruh karakter produk.",
      ],
      keyPoints: [
        "Volatilitas mengukur perubahan nilai pada periode tertentu.",
        "Risiko lebih tinggi tidak berarti hasil lebih pasti.",
      ],
    },
    video: {
      title: "Mengenali volatilitas",
      durationMinutes: 4,
    },
  },
  {
    id: "l2-unit-07",
    slug: "membandingkan-dua-rd-pasar-uang",
    topic: "cases",
    title: "Membandingkan dua RD Pasar Uang",
    summary: "Studi kasus simulasi dengan kriteria yang sama untuk kedua produk.",
    durationMinutes: 6,
    inLearningPath: false,
    article: {
      title: "Studi kasus perbandingan",
      paragraphs: [
        "Dalam contoh simulasi, dua produk dibandingkan berdasarkan kategori, biaya, kelengkapan dokumen, serta periode data yang sama.",
        "Perbandingan edukatif membantu mengajukan pertanyaan yang tepat. Contoh ini bukan penilaian produk nyata atau rekomendasi pembelian.",
      ],
      keyPoints: [
        "Bandingkan kategori, biaya, dan kelengkapan informasi.",
        "Contoh ini data simulasi, bukan produk nyata.",
      ],
    },
    video: {
      title: "Studi kasus membandingkan produk",
      durationMinutes: 6,
    },
  },
  {
    id: "l2-unit-08",
    slug: "rd-pendapatan-tetap-saat-suku-bunga-berubah",
    topic: "cases",
    title: "RD Pendapatan Tetap saat suku bunga berubah",
    summary: "Pelajari hubungan suku bunga dan nilai efek utang melalui contoh.",
    durationMinutes: 6,
    inLearningPath: false,
    article: {
      title: "Suku bunga dan efek utang",
      paragraphs: [
        "Perubahan suku bunga dapat memengaruhi harga efek utang. Besar dampaknya bergantung pada sejumlah karakteristik, termasuk durasi dan komposisi portofolio.",
        "Contoh ini menjelaskan hubungan secara umum. Pergerakan pasar tidak selalu seragam dan simulasi bukan prediksi maupun instruksi transaksi.",
      ],
      keyPoints: [
        "Perubahan suku bunga dapat memengaruhi harga obligasi.",
        "Durasi portofolio memberi konteks terhadap potensi dampak.",
      ],
    },
    video: {
      title: "Suku bunga dan RD Pendapatan Tetap",
      durationMinutes: 6,
    },
  },
];
