import type { FoundationModule, FoundationUnit } from "@/modules/foundation_learning/types/foundation-learning";

export const foundationModules: FoundationModule[] = [
  { code: "A", title: "Mengenal Reksa Dana", description: "Apa, mengapa, dan siapa saja yang terlibat." },
  { code: "B", title: "Jenis Reksa Dana", description: "Kenali empat kategori produk utama." },
  { code: "C", title: "Risiko dan Karakter", description: "Pahami likuiditas, horizon, dan risiko." },
  { code: "D", title: "Istilah Penting", description: "Istilah dasar untuk membaca informasi produk." },
  { code: "E", title: "Mengenal Fund Fact Sheet", description: "Mulai membaca dokumen produk secara bertahap." },
  { code: "F", title: "Profil dan Kesiapan", description: "Hubungkan pembelajaran dengan kondisi Anda." },
];

export const foundationUnits: FoundationUnit[] = [
  {
    code: "LU-01", slug: "pengertian-dan-tujuan", moduleCode: "A",
    title: "Pengertian dan tujuan reksa dana",
    summary: "Memahami reksa dana sebagai wadah pengelolaan investasi kolektif.",
    objectives: ["Menjelaskan pengertian reksa dana", "Mengidentifikasi tujuan dan manfaat edukasi reksa dana"],
    format: "ARTICLE_VIDEO", durationMinutes: 8, core: true, inLearningPath: true, opened: false, status: "PUBLISHED",
    media: [
      { type: "ARTICLE", title: "Reksa dana dalam bahasa sederhana", durationMinutes: 4, body: [
        "Reksa dana menghimpun dana dari banyak pemodal untuk dikelola dalam portofolio efek oleh Manajer Investasi.",
        "Pemodal memegang unit penyertaan. Nilai investasi dapat naik atau turun sesuai aset dalam portofolio.",
        "OrcaPedia bersifat edukatif dan tidak menerima dana maupun memberikan instruksi transaksi personal.",
      ] },
      { type: "VIDEO", title: "Cara kerja reksa dana", durationMinutes: 4 },
    ],
  },
  {
    code: "LU-02", slug: "mekanisme-kerja", moduleCode: "A",
    title: "Mekanisme kerja reksa dana",
    summary: "Mengikuti alur dana, pengelolaan portofolio, dan pencatatan unit.",
    objectives: ["Memahami alur pemodal, Manajer Investasi, dan Kustodian", "Menjelaskan hubungan unit penyertaan dengan NAB"],
    format: "ARTICLE", durationMinutes: 7, core: false, inLearningPath: false, opened: false, status: "PUBLISHED",
    media: [{ type: "ARTICLE", title: "Alur kerja reksa dana", durationMinutes: 7, body: [
      "Dana pemodal dikelola berdasarkan kebijakan investasi produk.",
      "Bank Kustodian menyimpan aset dan mencatat administrasi secara terpisah.",
      "APERD membantu proses di luar pengelolaan investasi.",
    ] }],
  },
  {
    code: "LU-03", slug: "ekosistem-mi-kustodian-aperd", moduleCode: "A",
    title: "Ekosistem MI, Kustodian, dan APERD",
    summary: "Membedakan peran setiap pihak dalam ekosistem reksa dana.",
    objectives: ["Membedakan peran MI, Kustodian, dan APERD", "Memahami batas tanggung jawab masing-masing"],
    format: "ARTICLE_VIDEO", durationMinutes: 9, core: false, inLearningPath: false, opened: false, status: "PUBLISHED",
    media: [
      { type: "ARTICLE", title: "Siapa melakukan apa", durationMinutes: 5, body: ["Manajer Investasi mengelola portofolio.", "Bank Kustodian menyimpan aset dan melakukan administrasi.", "APERD menyelenggarakan proses registrasi dan transaksi kepada pemodal."] },
      { type: "VIDEO", title: "Peta ekosistem reksa dana", durationMinutes: 4 },
    ],
  },
  {
    code: "LU-04", slug: "reksa-dana-pasar-uang", moduleCode: "B",
    title: "Reksa Dana Pasar Uang",
    summary: "Kenali instrumen jangka pendek dan karakter risikonya.",
    objectives: ["Menjelaskan portofolio RDPU", "Memahami konteks likuiditas dan risiko"],
    format: "ARTICLE", durationMinutes: 6, core: false, inLearningPath: false, opened: false, status: "PUBLISHED",
    media: [{ type: "ARTICLE", title: "Dasar Reksa Dana Pasar Uang", durationMinutes: 6, body: ["RDPU umumnya menempatkan aset pada instrumen pasar uang dan efek utang berjangka pendek.", "Imbal hasil tidak dijamin dan tetap dapat dipengaruhi kondisi pasar."] }],
  },
  {
    code: "LU-05", slug: "reksa-dana-pendapatan-tetap", moduleCode: "B",
    title: "Reksa Dana Pendapatan Tetap",
    summary: "Pelajari pemfokusan investasi pada efek bersifat utang.",
    objectives: ["Menjelaskan karakter RDPT", "Memahami hubungan suku bunga dengan harga obligasi"],
    format: "ARTICLE_VIDEO", durationMinutes: 8, core: false, inLearningPath: false, opened: false, status: "PUBLISHED",
    media: [
      { type: "ARTICLE", title: "Memahami RDPT", durationMinutes: 5, body: ["RDPT menempatkan sebagian besar aset pada efek utang.", "Nilai portofolio dapat berubah mengikuti suku bunga dan kondisi kredit."] },
      { type: "VIDEO", title: "RDPT dalam 4 menit", durationMinutes: 3 },
    ],
  },
  {
    code: "LU-06", slug: "jenis-dan-karakteristik-reksa-dana", moduleCode: "B",
    title: "Empat Jenis Reksa Dana: RDPU, RDPT, Campuran & Saham",
    summary: "Mengenal perbedaan aset dasar, tingkat volatilitas, likuiditas, dan horizon waktu empat jenis reksa dana.",
    objectives: ["Mengenali aset dasar RDPU, RDPT, Campuran, dan Saham", "Mencocokkan horizon tujuan dengan karakteristik risiko instrumen"],
    format: "ARTICLE_VIDEO", durationMinutes: 7, core: true, inLearningPath: true, opened: false, status: "PUBLISHED",
    media: [
      { type: "ARTICLE", title: "Empat jenis utama reksa dana", durationMinutes: 4, body: [
        "Empat jenis utama reksa dana di Indonesia adalah Reksa Dana Pasar Uang (RDPU), Reksa Dana Pendapatan Tetap (RDPT), Reksa Dana Campuran, dan Reksa Dana Saham.",
        "Semakin besar porsi ekuitas, umumnya semakin tinggi potensi pertumbuhan jangka panjang sekaligus semakin besar fluktuasi jangka pendeknya.",
      ] },
      { type: "VIDEO", title: "Membandingkan empat jenis reksa dana", durationMinutes: 3 },
    ],
  },
  {
    code: "LU-07", slug: "risiko-likuiditas-dan-horizon", moduleCode: "C",
    title: "Risiko, likuiditas, dan horizon",
    summary: "Baca karakter produk melalui tujuan waktu dan toleransi risiko.",
    objectives: ["Menjelaskan risiko pasar dan likuiditas", "Mengaitkan horizon dengan karakter produk"],
    format: "ARTICLE_VIDEO", durationMinutes: 9, core: false, inLearningPath: false, opened: false, status: "PUBLISHED",
    media: [
      { type: "ARTICLE", title: "Risiko bukan satu hal", durationMinutes: 5, body: ["Risiko mencakup fluktuasi nilai, likuiditas, dan kondisi emiten.", "Horizon investasi membantu menilai kemampuan menghadapi perubahan."] },
      { type: "VIDEO", title: "Memahami horizon dan risiko", durationMinutes: 4 },
    ],
  },
  {
    code: "LU-08", slug: "nab-unit-penyertaan-aum-return", moduleCode: "D",
    title: "NAB, unit penyertaan, AUM, dan return",
    summary: "Kenali istilah utama yang sering muncul pada data reksa dana.",
    objectives: ["Membedakan NAB, unit penyertaan, dan AUM", "Memahami arti return historis secara hati-hati"],
    format: "ARTICLE", durationMinutes: 8, core: false, inLearningPath: false, opened: false, status: "PUBLISHED",
    media: [{ type: "ARTICLE", title: "Istilah dasar data produk", durationMinutes: 8, body: ["NAB per unit menggambarkan nilai aktiva bersih untuk setiap unit penyertaan.", "AUM adalah total nilai aset yang dikelola.", "Return adalah ukuran kinerja historis, bukan jaminan masa depan."] }],
  },
  {
    code: "LU-09", slug: "pengenalan-fund-fact-sheet", moduleCode: "E",
    title: "Pengenalan Fund Fact Sheet",
    summary: "Pelajari komponen FFS dan cara memeriksa konteks tanggal data.",
    objectives: ["Mengidentifikasi komponen utama FFS", "Memeriksa tanggal dan sumber data"],
    format: "ARTICLE_VIDEO", durationMinutes: 10, core: true, inLearningPath: true, opened: false, status: "PUBLISHED",
    media: [
      { type: "ARTICLE", title: "Membaca FFS dari awal", durationMinutes: 6, body: ["Periksa tanggal, jenis reksa dana, dan nama Manajer Investasi.", "Baca NAB, AUM, alokasi aset, dan biaya sebagai informasi yang saling melengkapi."] },
      { type: "VIDEO", title: "Tur singkat komponen FFS", durationMinutes: 4 },
    ],
  },
  {
    code: "LU-10", slug: "profil-risiko-konservatif-moderat-agresif", moduleCode: "F",
    title: "Profil risiko: Konservatif, Moderat, Agresif",
    summary: "Kenali kategori profil risiko sebagai konteks edukasi.",
    objectives: ["Membedakan tiga profil risiko", "Memahami bahwa profil bukan rekomendasi produk"],
    format: "ARTICLE", durationMinutes: 7, core: false, inLearningPath: false, opened: false, status: "PUBLISHED",
    media: [{ type: "ARTICLE", title: "Profil risiko sebagai konteks", durationMinutes: 7, body: ["Profil risiko menggambarkan kesiapan menghadapi perubahan nilai.", "Hasil profil tidak otomatis menjadi rekomendasi pembelian atau penjualan."] }],
  },
  {
    code: "LU-11", slug: "alokasi-aset-edukatif", moduleCode: "F",
    title: "Alokasi aset secara edukatif",
    summary: "Lihat bagaimana alokasi aset dapat disesuaikan sebagai konteks pembelajaran.",
    objectives: ["Memahami konsep diversifikasi", "Menghindari interpretasi alokasi sebagai rekomendasi personal"],
    format: "ARTICLE_VIDEO", durationMinutes: 8, core: false, inLearningPath: false, opened: false, status: "PUBLISHED",
    media: [
      { type: "ARTICLE", title: "Diversifikasi dalam konsep", durationMinutes: 5, body: ["Alokasi aset membantu menggambarkan penyebaran portofolio.", "Tidak ada alokasi yang cocok untuk semua orang."] },
      { type: "VIDEO", title: "Memahami diversifikasi", durationMinutes: 3 },
    ],
  },
  {
    code: "LU-12", slug: "kesiapan-finansial-dan-dana-darurat", moduleCode: "F",
    title: "Kesiapan Finansial & Membangun Dana Darurat",
    summary: "Mengapa kesiapan finansial dinilai terpisah dari profil risiko dan bagaimana menyusun prioritas dana darurat.",
    objectives: ["Membedakan profil risiko dengan status kesiapan finansial", "Mengetahui fungsi dana darurat sebelum menempatkan dana pada instrumen berfluktuasi"],
    format: "ARTICLE_VIDEO", durationMinutes: 8, core: true, inLearningPath: true, opened: false, status: "PUBLISHED",
    media: [
      { type: "ARTICLE", title: "Membangun kesiapan terlebih dahulu", durationMinutes: 4, body: [
        "Memiliki profil risiko Agresif bukan berarti Anda otomatis siap berinvestasi hari ini. Jika dana darurat belum terbentuk atau arus kas bulanan masih defisit, kebutuhan mendadak dapat memaksa pencairan investasi saat pasar sedang turun.",
        "Karena itu OrcaPedia memisahkan kategori profil risiko dari status Kesiapan Finansial agar Anda dapat menata fondasi keuangan terlebih dahulu.",
      ] },
      { type: "VIDEO", title: "Prioritas dana darurat dan arus kas", durationMinutes: 4 },
    ],
  },
];
