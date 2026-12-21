import bcrypt from "bcryptjs";
import {
  Prisma,
  type EducationLevelCode,
  type PrismaClient,
  type RiskCategory,
} from "@prisma/client";
import { prisma as defaultPrisma } from "./prisma";
import { getCatalogueMode } from "./env";

export const CANONICAL_SLUG_ALIASES: Record<string, string> = {
  "reksa-dana-campuran-dan-saham": "jenis-dan-karakteristik-reksa-dana",
  "kesiapan-finansial-dan-status-belum-siap":
    "kesiapan-finansial-dan-dana-darurat",
  "dampak-makroekonomi-terhadap-rdpt": "dampak-makroekonomi-pada-reksa-dana",
};

export function resolveCanonicalCurriculumSlug(slug: string): string {
  return CANONICAL_SLUG_ALIASES[slug] ?? slug;
}

type QuizOptionSpec = {
  code: "A" | "B" | "C";
  text: string;
  correct: boolean;
};

type QuizQuestionSpec = {
  code: "Q1" | "Q2";
  text: string;
  explanation: string;
  options: QuizOptionSpec[];
};

export type CurriculumUnitSpec = {
  code: string;
  slug: string;
  level: EducationLevelCode;
  topicCode: string;
  title: string;
  summary: string;
  objectives: string[];
  minutes: number;
  articleTitle: string;
  articleBody: string;
  previewBody?: string;
  hasVideo: boolean;
  videoTitle?: string;
  videoDuration?: number;
  previewEnabled: boolean;
  previewLimitPercent: number | null;
  previewLimitSeconds: number | null;
  quiz: QuizQuestionSpec[];
};

export const DEMO_EDUCATION_TOPICS = [
  {
    code: "DASAR_RD",
    name: "Dasar Reksa Dana",
    slug: "dasar-reksa-dana",
    order: 1,
  },
  {
    code: "KESIAPAN_RISIKO",
    name: "Kesiapan & Profil Risiko",
    slug: "kesiapan-profil-risiko",
    order: 2,
  },
  {
    code: "FFS_LITERACY",
    name: "Membaca Fund Fact Sheet",
    slug: "membaca-fund-fact-sheet",
    order: 3,
  },
  {
    code: "KINERJA_BIAYA",
    name: "Kinerja, Biaya & Risiko",
    slug: "kinerja-biaya-risiko",
    order: 4,
  },
  {
    code: "ANALISIS_LANJUT",
    name: "Analisis Portofolio & Makro",
    slug: "analisis-portofolio-makro",
    order: 5,
  },
] as const;

export const DEMO_CURRICULUM_UNIT_SPECS: CurriculumUnitSpec[] = [
  // =========================================================================
  // LEVEL 1 — FOUNDATION (12 unit: LU-01 s.d. LU-12)
  // =========================================================================
  {
    code: "LU-01",
    slug: "pengertian-dan-tujuan",
    level: "LEVEL_1",
    topicCode: "DASAR_RD",
    title: "Pengertian dan Tujuan Reksa Dana",
    summary:
      "Memahami cara kerja reksa dana sebagai wadah kolektif dan perbedaan peran Manajer Investasi, Bank Kustodian, dan APERD.",
    objectives: [
      "Menjelaskan konsep penghimpunan dana kolektif dalam reksa dana.",
      "Membedakan peran Manajer Investasi, Bank Kustodian, dan APERD.",
    ],
    minutes: 8,
    articleTitle: "Reksa dana dalam bahasa sederhana",
    articleBody:
      "Reksa dana adalah wadah yang digunakan untuk menghimpun dana dari masyarakat pemodal untuk selanjutnya diinvestasikan dalam portofolio efek oleh Manajer Investasi. Kekayaan reksa dana disimpan secara terpisah di Bank Kustodian sehingga tidak tercampur dengan aset operasional Manajer Investasi maupun APERD.\n\nOrcaPedia berperan sebagai platform edukasi dan agregasi informasi pra-transaksi — bukan penjual efek dan tidak menghimpun dana investasi Anda.",
    hasVideo: true,
    videoTitle: "Cara kerja reksa dana",
    videoDuration: 240,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Pihak mana yang menyimpan kekayaan portofolio reksa dana secara terpisah?",
        explanation:
          "Bank Kustodian menyimpan dan mengadministrasikan aset reksa dana secara terpisah.",
        options: [
          { code: "A", text: "Bank Kustodian", correct: true },
          { code: "B", text: "Platform edukasi pra-transaksi", correct: false },
          {
            code: "C",
            text: "Rekening operasional agen pemasaran",
            correct: false,
          },
        ],
      },
      {
        code: "Q2",
        text: "Apa peran utama OrcaPedia dalam ekosistem reksa dana?",
        explanation:
          "OrcaPedia adalah lapisan edukasi dan informasi pra-transaksi, bukan APERD.",
        options: [
          {
            code: "A",
            text: "Menjual unit penyertaan dan menampung dana nasabah",
            correct: false,
          },
          {
            code: "B",
            text: "Menyediakan edukasi, analisis pembelajaran, dan perbandingan informasi lintas APERD",
            correct: true,
          },
          {
            code: "C",
            text: "Menjamin imbal hasil tetap setiap bulan",
            correct: false,
          },
        ],
      },
    ],
  },
  {
    code: "LU-02",
    slug: "mekanisme-kerja",
    level: "LEVEL_1",
    topicCode: "DASAR_RD",
    title: "Mekanisme Kerja Reksa Dana",
    summary:
      "Mengikuti alur dana, pengelolaan portofolio, dan pencatatan unit penyertaan.",
    objectives: [
      "Memahami alur pemodal, Manajer Investasi, dan Bank Kustodian.",
      "Menjelaskan hubungan unit penyertaan dengan Nilai Aktiva Bersih (NAB).",
    ],
    minutes: 7,
    articleTitle: "Alur kerja reksa dana",
    articleBody:
      "Saat Anda membeli reksa dana melalui APERD, dana tidak disimpan di rekening operasional platform tersebut, melainkan diproses menuju rekening reksa dana di Bank Kustodian.\n\nManajer Investasi mengelola portofolio efek sesuai kebijakan investasi di prospektus. Bank Kustodian menyimpan aset, menghitung Nilai Aktiva Bersih (NAB) per unit setiap hari bursa, serta mencatat kepemilikan unit penyertaan Anda.",
    hasVideo: false,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Siapa yang menghitung NAB per unit dan mencatat kepemilikan unit penyertaan?",
        explanation:
          "Bank Kustodian bertugas menyimpan aset, menghitung NAB harian, dan mencatat administrasi unit.",
        options: [
          { code: "A", text: "Bank Kustodian", correct: true },
          { code: "B", text: "Media sosial edukasi", correct: false },
          { code: "C", text: "Penerbit berita ekonomi", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Dasar aturan pengelolaan portofolio oleh Manajer Investasi tercantum di mana?",
        explanation:
          "Kebijakan investasi dan batasan risiko reksa dana diatur secara resmi di dalam prospektus.",
        options: [
          { code: "A", text: "Komentar forum daring", correct: false },
          {
            code: "B",
            text: "Prospektus resmi produk reksa dana",
            correct: true,
          },
          { code: "C", text: "Prediksi mingguan tanpa sumber", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-03",
    slug: "ekosistem-mi-kustodian-aperd",
    level: "LEVEL_1",
    topicCode: "DASAR_RD",
    title: "Ekosistem MI, Kustodian, dan APERD",
    summary:
      "Membedakan peran dan batas tanggung jawab setiap pihak dalam ekosistem reksa dana.",
    objectives: [
      "Membedakan peran Manajer Investasi, Bank Kustodian, dan APERD.",
      "Memahami pemisahan fungsi sebagai bentuk perlindungan tata kelola.",
    ],
    minutes: 9,
    articleTitle: "Siapa melakukan apa",
    articleBody:
      "Ekosistem reksa dana dirancang dengan pemisahan peran yang jelas agar pengawasan berjalan sehat. Manajer Investasi (MI) menyusun dan mengelola strategi portofolio efek sesuai mandat prospektus.\n\nBank Kustodian bertindak sebagai penyimpan aset sekaligus administrator terpisah, sedangkan Agen Penjual Efek Reksa Dana (APERD) memfasilitasi registrasi, informasi produk, dan layanan transaksi nasabah. Seluruhnya diawasi dalam kerangka regulasi OJK.",
    hasVideo: true,
    videoTitle: "Peta ekosistem reksa dana",
    videoDuration: 240,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Pihak mana yang menyelenggarakan proses registrasi dan transaksi pembelian/penjualan kepada pemodal?",
        explanation:
          "APERD (Agen Penjual Efek Reksa Dana) memfasilitasi pendaftaran dan layanan transaksi bagi pemodal.",
        options: [
          { code: "A", text: "APERD", correct: true },
          { code: "B", text: "OrcaPedia", correct: false },
          { code: "C", text: "Bank Kustodian secara langsung", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Mengapa fungsi pengelolaan portofolio dipisahkan dari penyimpanan aset?",
        explanation:
          "Pemisahan peran antara MI dan Bank Kustodian menjaga keamanan aset dan mencegah pencampuran dana.",
        options: [
          {
            code: "A",
            text: "Untuk menjaga tata kelola dan memastikan aset pemodal terpisah",
            correct: true,
          },
          {
            code: "B",
            text: "Agar imbal hasil menjadi pasti setiap hari",
            correct: false,
          },
          {
            code: "C",
            text: "Agar prospektus tidak perlu dibaca",
            correct: false,
          },
        ],
      },
    ],
  },
  {
    code: "LU-04",
    slug: "reksa-dana-pasar-uang",
    level: "LEVEL_1",
    topicCode: "DASAR_RD",
    title: "Reksa Dana Pasar Uang",
    summary:
      "Kenali instrumen jangka pendek dan karakter likuiditas serta risikonya.",
    objectives: [
      "Menjelaskan komposisi portofolio Reksa Dana Pasar Uang (RDPU).",
      "Memahami konteks likuiditas dan bahwa nilai tetap dapat dipengaruhi pasar.",
    ],
    minutes: 6,
    articleTitle: "Dasar Reksa Dana Pasar Uang",
    articleBody:
      "Reksa Dana Pasar Uang (RDPU) umumnya menempatkan dana pada instrumen pasar uang dan efek bersifat utang dengan jatuh tempo kurang dari satu tahun, seperti deposito berjangka dan obligasi jangka pendek.\n\nDibandingkan kategori ekuitas, fluktuasi nilai RDPU cenderung lebih kecil sehingga sering dipelajari untuk tujuan jangka pendek. Namun demikian, imbal hasil RDPU tidak dijamin dan tetap dapat dipengaruhi suku bunga maupun risiko kredit penerbit efek.",
    hasVideo: false,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Instrumen apa yang umumnya mendominasi portofolio RDPU?",
        explanation:
          "RDPU berinvestasi pada instrumen pasar uang dan efek utang berjangka pendek di bawah 1 tahun.",
        options: [
          {
            code: "A",
            text: "Instrumen pasar uang dan efek utang jatuh tempo kurang dari 1 tahun",
            correct: true,
          },
          { code: "B", text: "Saham berkapitalisasi besar 90%", correct: false },
          { code: "C", text: "Komoditas fisik berjangka panjang", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Apakah imbal hasil Reksa Dana Pasar Uang dijamin pasti naik?",
        explanation:
          "Seluruh reksa dana tidak menjamin imbal hasil pasti karena nilai aset dasar tetap dapat berubah.",
        options: [
          { code: "A", text: "Ya, selalu dijamin tetap", correct: false },
          {
            code: "B",
            text: "Tidak, hasil tidak dijamin dan tetap memiliki risiko pasar maupun kredit",
            correct: true,
          },
          { code: "C", text: "Ya, dijamin oleh APERD", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-05",
    slug: "reksa-dana-pendapatan-tetap",
    level: "LEVEL_1",
    topicCode: "DASAR_RD",
    title: "Reksa Dana Pendapatan Tetap",
    summary:
      "Pelajari fokus investasi pada efek bersifat utang dan pengaruh perubahan suku bunga.",
    objectives: [
      "Menjelaskan karakteristik utama Reksa Dana Pendapatan Tetap (RDPT).",
      "Memahami hubungan umum antara suku bunga pasar dan harga obligasi.",
    ],
    minutes: 8,
    articleTitle: "Memahami RDPT",
    articleBody:
      "Reksa Dana Pendapatan Tetap (RDPT) menempatkan minimal 80% portofolionya pada efek bersifat utang seperti Surat Berharga Negara (SBN) dan obligasi korporasi.\n\nMeskipun disebut 'pendapatan tetap', nilai unit penyertaan RDPT tetap berfluktuasi setiap hari. Saat suku bunga pasar naik, harga obligasi yang sudah beredar cenderung tertekan, sementara saat suku bunga turun, harga obligasi cenderung menguat.",
    hasVideo: true,
    videoTitle: "RDPT dalam 3 menit",
    videoDuration: 180,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Berapa proporsi minimum efek bersifat utang pada kebijakan umum RDPT?",
        explanation:
          "Sesuai ketentuan umum kategori, RDPT menempatkan sekurang-kurangnya 80% asetnya pada efek bersifat utang.",
        options: [
          { code: "A", text: "Minimal 80% pada efek bersifat utang", correct: true },
          { code: "B", text: "Maksimal 10% pada obligasi", correct: false },
          { code: "C", text: "100% pada saham gorengan", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Apakah nilai NAB/unit RDPT bisa turun dalam jangka pendek?",
        explanation:
          "Harga obligasi dalam portofolio mengikuti pergerakan suku bunga dan sentimen kredit sehingga NAB RDPT dapat naik maupun turun.",
        options: [
          {
            code: "A",
            text: "Ya, karena harga obligasi dapat berfluktuasi mengikuti suku bunga dan risiko kredit",
            correct: true,
          },
          {
            code: "B",
            text: "Tidak mungkin turun karena namanya pendapatan tetap",
            correct: false,
          },
          { code: "C", text: "Hanya berubah setiap 10 tahun", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-06",
    slug: "jenis-dan-karakteristik-reksa-dana",
    level: "LEVEL_1",
    topicCode: "DASAR_RD",
    title: "Empat Jenis Reksa Dana: RDPU, RDPT, Campuran & Saham",
    summary:
      "Mengenal perbedaan aset dasar, tingkat volatilitas, likuiditas, dan horizon waktu empat jenis reksa dana.",
    objectives: [
      "Mengenali aset dasar RDPU, RDPT, Campuran, dan Saham.",
      "Mencocokkan horizon tujuan dengan karakteristik risiko instrumen.",
    ],
    minutes: 7,
    articleTitle: "Empat jenis utama reksa dana",
    articleBody:
      "Empat jenis utama reksa dana di Indonesia adalah Reksa Dana Pasar Uang (RDPU), Reksa Dana Pendapatan Tetap (RDPT), Reksa Dana Campuran, dan Reksa Dana Saham.\n\nSemakin besar porsi ekuitas, umumnya semakin tinggi potensi pertumbuhan jangka panjang sekaligus semakin besar fluktuasi jangka pendeknya. Karena itu, mengenali horizon waktu dan toleransi risiko menjadi langkah awal sebelum membaca data produk.",
    hasVideo: true,
    videoTitle: "Membandingkan empat jenis reksa dana",
    videoDuration: 300,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Reksa dana mana yang umumnya memiliki porsi dominan pada instrumen pasar uang dan jatuh tempo di bawah 1 tahun?",
        explanation:
          "RDPU menempatkan portofolionya pada instrumen pasar uang dan obligasi jatuh tempo < 1 tahun.",
        options: [
          { code: "A", text: "Reksa Dana Pasar Uang (RDPU)", correct: true },
          { code: "B", text: "Reksa Dana Saham", correct: false },
          { code: "C", text: "Reksa Dana Indeks Ekuitas", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Apakah kinerja historis tinggi menjamin imbal hasil masa depan?",
        explanation:
          "Kinerja masa lalu bukan jaminan kinerja masa depan.",
        options: [
          { code: "A", text: "Ya, selalu berulang", correct: false },
          {
            code: "B",
            text: "Tidak — kinerja historis tidak menjamin hasil di masa mendatang",
            correct: true,
          },
          { code: "C", text: "Hanya berlaku untuk RDPU", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-07",
    slug: "risiko-likuiditas-dan-horizon",
    level: "LEVEL_1",
    topicCode: "KESIAPAN_RISIKO",
    title: "Risiko, Likuiditas, dan Horizon",
    summary:
      "Baca karakter produk melalui tujuan waktu, risiko pasar, dan kemudahan pencairan.",
    objectives: [
      "Menjelaskan perbedaan risiko pasar, likuiditas, dan kredit.",
      "Mengaitkan horizon waktu dengan kemampuan menghadapi fluktuasi nilai.",
    ],
    minutes: 9,
    articleTitle: "Risiko bukan satu hal",
    articleBody:
      "Dalam reksa dana, risiko mencakup lebih dari sekadar naik-turunnya harga. Terdapat risiko pasar (pergerakan harga efek), risiko likuiditas (kecepatan aset dicairkan tanpa tekanan harga), dan risiko wanprestasi emiten.\n\nHorizon waktu membantu memberi konteks: dana yang dibutuhkan dalam hitungan bulan umumnya kurang selaras dengan instrumen berfluktuasi tinggi karena risiko terpaksa mencairkan saat pasar terkoreksi.",
    hasVideo: true,
    videoTitle: "Memahami horizon dan risiko",
    videoDuration: 240,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Mengapa horizon waktu penting saat mempelajari risiko reksa dana?",
        explanation:
          "Horizon waktu yang memadai membantu menilai kesiapan menghadapi siklus penurunan pasar sementara.",
        options: [
          {
            code: "A",
            text: "Membantu menilai kesiapan menghadapi fluktuasi sebelum dana dibutuhkan",
            correct: true,
          },
          {
            code: "B",
            text: "Menghilangkan seluruh risiko pasar secara otomatis",
            correct: false,
          },
          { code: "C", text: "Menjamin keuntungan tetap", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Apa yang dimaksud risiko likuiditas pada portofolio?",
        explanation:
          "Risiko likuiditas berkaitan dengan kesulitan mencairkan aset pada harga wajar dalam waktu singkat.",
        options: [
          {
            code: "A",
            text: "Kesulitan menjual aset pada harga wajar ketika dibutuhkan cepat",
            correct: true,
          },
          { code: "B", text: "Nama lain dari bonus tahunan", correct: false },
          { code: "C", text: "Biaya cetak brosur produk", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-08",
    slug: "nab-unit-penyertaan-aum-return",
    level: "LEVEL_1",
    topicCode: "FFS_LITERACY",
    title: "NAB, Unit Penyertaan, AUM, dan Return",
    summary:
      "Kenali istilah utama yang sering muncul pada ringkasan data reksa dana.",
    objectives: [
      "Membedakan NAB per unit, unit penyertaan, dan total AUM.",
      "Memahami arti return historis dengan penuh kehati-hatian.",
    ],
    minutes: 8,
    articleTitle: "Istilah dasar data produk",
    articleBody:
      "NAB per unit adalah harga satu unit penyertaan pada hari bursa tertentu. Jumlah dana Anda dihitung dari jumlah unit penyertaan yang dimiliki dikalikan NAB per unit terbaru.\n\nAUM (Assets Under Management) menunjukkan total nilai dana kelolaan seluruh pemodal dalam produk tersebut. Sementara return mengukur persentase perubahan nilai historis dalam periode tertentu dan bukan jaminan hasil di masa depan.",
    hasVideo: false,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Apa yang dimaksud dengan AUM (Assets Under Management)?",
        explanation:
          "AUM mencerminkan total dana kelolaan seluruh pemodal dalam satu produk reksa dana.",
        options: [
          {
            code: "A",
            text: "Total nilai aset yang dikelola dalam produk reksa dana",
            correct: true,
          },
          { code: "B", text: "Harga satu unit penyertaan saja", correct: false },
          { code: "C", text: "Target keuntungan pasti per tahun", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Bagaimana nilai kepemilikan reksa dana dihitung?",
        explanation:
          "Nilai investasi sama dengan jumlah unit penyertaan yang dimiliki dikalikan NAB per unit.",
        options: [
          {
            code: "A",
            text: "Jumlah unit penyertaan × NAB per unit",
            correct: true,
          },
          { code: "B", text: "AUM ÷ jumlah halaman prospektus", correct: false },
          { code: "C", text: "Return 1 bulan × tanggal lahir", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-09",
    slug: "pengenalan-fund-fact-sheet",
    level: "LEVEL_1",
    topicCode: "FFS_LITERACY",
    title: "Pengenalan Fund Fact Sheet",
    summary:
      "Pelajari komponen utama Fund Fact Sheet dan cara memeriksa konteks tanggal data.",
    objectives: [
      "Mengidentifikasi bagian utama yang termuat di dalam Fund Fact Sheet (FFS).",
      "Memeriksa tanggal laporan dan sumber resmi sebelum menarik kesimpulan.",
    ],
    minutes: 10,
    articleTitle: "Membaca FFS dari awal",
    articleBody:
      "Fund Fact Sheet (FFS) adalah lembar ringkasan berkala dari Manajer Investasi yang memaparkan profil, kebijakan investasi, alokasi aset, efek terbesar, biaya, serta kinerja historis produk.\n\nSelalu mulai membaca FFS dari tanggal data, nama Manajer Investasi, Bank Kustodian, serta kategori risikonya agar perbandingan antarproduk tetap adil dan relevan.",
    hasVideo: true,
    videoTitle: "Tur singkat komponen FFS",
    videoDuration: 240,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Hal apa yang sebaiknya diperiksa pertama kali saat membuka Fund Fact Sheet?",
        explanation:
          "Tanggal laporan dan identitas produk memastikan konteks data masih relevan dan sepadan.",
        options: [
          {
            code: "A",
            text: "Tanggal data, identitas produk, MI, dan kategori risikonya",
            correct: true,
          },
          { code: "B", text: "Warna grafik paling mencolok", correct: false },
          { code: "C", text: "Logo sponsor pada media sosial", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Pihak mana yang menerbitkan dokumen resmi Fund Fact Sheet bulanan?",
        explanation:
          "Manajer Investasi menerbitkan Fund Fact Sheet sebagai laporan ringkas resmi produk yang dikelolanya.",
        options: [
          { code: "A", text: "Manajer Investasi", correct: true },
          { code: "B", text: "Pembaca individu", correct: false },
          { code: "C", text: "Forum komunitas", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-10",
    slug: "profil-risiko-konservatif-moderat-agresif",
    level: "LEVEL_1",
    topicCode: "KESIAPAN_RISIKO",
    title: "Profil Risiko: Konservatif, Moderat, Agresif",
    summary:
      "Kenali tiga kategori profil risiko sebagai konteks edukasi, bukan rekomendasi produk.",
    objectives: [
      "Membedakan karakter profil Konservatif, Moderat, dan Agresif.",
      "Memahami bahwa hasil profil bukan instruksi jual atau beli.",
    ],
    minutes: 7,
    articleTitle: "Profil risiko sebagai konteks",
    articleBody:
      "Profil risiko membantu Anda memahami seberapa nyaman Anda menghadapi naik-turunnya nilai investasi. Profil Konservatif umumnya mengutamakan stabilitas nilai, Moderat menyeimbangkan pertumbuhan dan fluktuasi, sedangkan Agresif memiliki toleransi lebih tinggi terhadap perubahan nilai jangka pendek.\n\nDi OrcaPedia, hasil profil risiko digunakan untuk mempersonalisasi jalur edukasi dan konteks penyaringan informasi — bukan sebagai rekomendasi pembelian atau penjualan produk tertentu.",
    hasVideo: false,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Bagaimana OrcaPedia menggunakan hasil profil risiko Anda?",
        explanation:
          "Profil risiko digunakan untuk konteks edukasi dan penyaringan informasi, bukan rekomendasi transaksi.",
        options: [
          {
            code: "A",
            text: "Sebagai konteks edukasi dan penyesuaian jalur belajar",
            correct: true,
          },
          {
            code: "B",
            text: "Sebagai perintah pembelian otomatis ke APERD",
            correct: false,
          },
          { code: "C", text: "Sebagai jaminan keuntungan", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Kategori profil risiko mana yang umumnya lebih mengutamakan stabilitas nilai jangka pendek?",
        explanation:
          "Profil Konservatif cenderung memprioritaskan penjagaan nilai dan fluktuasi rendah.",
        options: [
          { code: "A", text: "Konservatif", correct: true },
          { code: "B", text: "Spekulatif ekstrem", correct: false },
          { code: "C", text: "Agresif jangka sangat pendek", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-11",
    slug: "alokasi-aset-edukatif",
    level: "LEVEL_1",
    topicCode: "KESIAPAN_RISIKO",
    title: "Alokasi Aset secara Edukatif",
    summary:
      "Lihat bagaimana konsep diversifikasi dan pembagian kelas aset dipelajari secara netral.",
    objectives: [
      "Memahami prinsip dasar diversifikasi lintas kelas aset.",
      "Menghindari penafsiran ilustrasi alokasi sebagai nasihat personal.",
    ],
    minutes: 8,
    articleTitle: "Diversifikasi dalam konsep",
    articleBody:
      "Alokasi aset menggambarkan bagaimana nilai portofolio dibagi ke beberapa kelas aset seperti pasar uang, obligasi, dan saham. Tujuannya adalah memahami keseimbangan antara potensi pertumbuhan dan risiko penurunan.\n\nTidak ada satu komposisi alokasi yang cocok untuk semua orang karena tujuan, kewajiban, dan horizon waktu setiap individu berbeda. Ilustrasi alokasi OrcaPedia selalu bersifat edukatif.",
    hasVideo: true,
    videoTitle: "Memahami diversifikasi",
    videoDuration: 180,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Apa tujuan utama memahami konsep alokasi aset dan diversifikasi?",
        explanation:
          "Diversifikasi bertujuan menghindari ketergantungan pada satu sumber risiko semata.",
        options: [
          {
            code: "A",
            text: "Memahami penyebaran risiko lintas kelas aset",
            correct: true,
          },
          {
            code: "B",
            text: "Menjamin seluruh aset tidak pernah turun",
            correct: false,
          },
          { code: "C", text: "Menebak aset terbaik minggu depan", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Apakah satu ilustrasi alokasi aset otomatis cocok untuk semua orang?",
        explanation:
          "Kondisi keuangan, horizon, dan toleransi risiko tiap orang berbeda-beda.",
        options: [
          { code: "A", text: "Ya, berlaku seragam", correct: false },
          {
            code: "B",
            text: "Tidak, kebutuhan dan kondisi setiap individu berbeda",
            correct: true,
          },
          { code: "C", text: "Hanya ditentukan usia", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-12",
    slug: "kesiapan-finansial-dan-dana-darurat",
    level: "LEVEL_1",
    topicCode: "KESIAPAN_RISIKO",
    title: "Kesiapan Finansial & Membangun Dana Darurat",
    summary:
      "Mengapa kesiapan finansial dinilai terpisah dari profil risiko dan bagaimana menyusun prioritas dana darurat.",
    objectives: [
      "Membedakan profil risiko dengan status kesiapan finansial.",
      "Mengetahui fungsi dana darurat sebelum menempatkan dana pada instrumen berfluktuasi.",
    ],
    minutes: 8,
    articleTitle: "Membangun kesiapan terlebih dahulu",
    articleBody:
      "Memiliki profil risiko Agresif bukan berarti Anda otomatis siap berinvestasi hari ini. Jika dana darurat belum terbentuk atau arus kas bulanan masih defisit, kebutuhan mendadak dapat memaksa pencairan investasi saat pasar sedang turun.\n\nKarena itu OrcaPedia memisahkan kategori profil risiko dari status Kesiapan Finansial agar Anda dapat menata fondasi keuangan terlebih dahulu.",
    hasVideo: true,
    videoTitle: "Prioritas dana darurat dan arus kas",
    videoDuration: 270,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Mengapa status Belum Siap Berinvestasi dipisahkan dari kategori profil risiko?",
        explanation:
          "Kesiapan finansial mencerminkan kondisi arus kas/dana darurat, bukan toleransi fluktuasi semata.",
        options: [
          {
            code: "A",
            text: "Karena kesiapan arus kas dan dana darurat berbeda dengan preferensi risiko",
            correct: true,
          },
          {
            code: "B",
            text: "Agar semua pengguna otomatis diarahkan ke saham",
            correct: false,
          },
          {
            code: "C",
            text: "Karena dana darurat tidak memengaruhi keputusan investasi",
            correct: false,
          },
        ],
      },
      {
        code: "Q2",
        text: "Apa risiko utama berinvestasi tanpa dana darurat yang memadai?",
        explanation:
          "Kebutuhan mendadak dapat memaksa pencairan saat nilai pasar sedang turun.",
        options: [
          { code: "A", text: "Nilai investasi pasti naik terus", correct: false },
          {
            code: "B",
            text: "Terpaksa mencairkan aset saat pasar terkoreksi untuk kebutuhan mendesak",
            correct: true,
          },
          {
            code: "C",
            text: "Tidak ada dampak terhadap rencana keuangan",
            correct: false,
          },
        ],
      },
    ],
  },

  // =========================================================================
  // LEVEL 2 — INTERMEDIATE (8 unit: LU-21 s.d. LU-28)
  // =========================================================================
  {
    code: "LU-21",
    slug: "membaca-nab-aum-expense-ratio",
    level: "LEVEL_2",
    topicCode: "FFS_LITERACY",
    title: "Membedah NAB, AUM, dan Expense Ratio pada Fund Fact Sheet",
    summary:
      "Memahami arti NAB per unit, skala dana kelolaan (AUM), serta dampak Expense Ratio terhadap hasil bersih.",
    objectives: [
      "Menghindari salah kaprah 'NAB murah berarti produk murah'.",
      "Membaca Expense Ratio dan AUM secara proporsional.",
    ],
    minutes: 5,
    articleTitle: "Membedakan NAB per unit dan AUM",
    articleBody:
      "NAB per unit mencerminkan harga per satu unit penyertaan pada tanggal valuasi, bukan indikator mahal atau murahnya suatu reksa dana. Evaluasi yang lebih sehat memperhatikan konsistensi kinerja terhadap benchmark, AUM, likuiditas aset dasar, serta Expense Ratio.",
    hasVideo: true,
    videoTitle: "NAB dan AUM dalam contoh",
    videoDuration: 310,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Apakah NAB per unit Rp1.000 otomatis lebih murah dibanding NAB per unit Rp3.500?",
        explanation:
          "NAB per unit dipengaruhi tanggal peluncuran dan akumulasi kinerja historis, bukan indikator murah/mahal.",
        options: [
          {
            code: "A",
            text: "Tidak — NAB per unit bukan ukuran murah atau mahalnya reksa dana",
            correct: true,
          },
          {
            code: "B",
            text: "Ya, semakin kecil NAB selalu lebih menguntungkan",
            correct: false,
          },
          { code: "C", text: "Ya, karena biaya manajemennya nol", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Apa yang digambarkan oleh Expense Ratio?",
        explanation:
          "Expense Ratio mencerminkan rasio biaya operasional tahunan terhadap rata-rata NAB reksa dana.",
        options: [
          {
            code: "A",
            text: "Persentase biaya operasional tahunan terhadap rata-rata dana kelolaan",
            correct: true,
          },
          { code: "B", text: "Target keuntungan pasti tahunan", correct: false },
          { code: "C", text: "Jumlah minimal pembelian di APERD", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-22",
    slug: "top-holdings-asset-allocation-benchmark",
    level: "LEVEL_2",
    topicCode: "FFS_LITERACY",
    title: "Membaca Top Holdings, Asset Allocation & Benchmark",
    summary:
      "Menilai konsentrasi portofolio dan membandingkan kinerja produk dengan tolok ukur yang sepadan.",
    objectives: [
      "Mengidentifikasi risiko konsentrasi pada Top Holdings.",
      "Membandingkan return produk dengan benchmark kategori yang tepat.",
    ],
    minutes: 5,
    articleTitle: "Melihat komposisi portofolio",
    articleBody:
      "Daftar Top Holdings memperlihatkan aset terbesar dalam portofolio. Membandingkan Asset Allocation dengan kebijakan investasi di prospektus membantu menilai apakah manajer investasi konsisten menjalankan mandat produknya.",
    hasVideo: true,
    videoTitle: "Top Holdings dan alokasi aset",
    videoDuration: 295,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Mengapa kinerja reksa dana perlu dibandingkan dengan benchmark yang sepadan?",
        explanation:
          "Benchmark membantu menilai kinerja relatif dalam kondisi pasar dan kelas aset yang sama.",
        options: [
          {
            code: "A",
            text: "Agar evaluasi kinerja adil pada kelas aset dan periode pasar yang sama",
            correct: true,
          },
          {
            code: "B",
            text: "Untuk menebak harga besok secara pasti",
            correct: false,
          },
          { code: "C", text: "Tidak diperlukan jika return positif", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Apa yang dapat diamati dari bagian Top Holdings di FFS?",
        explanation:
          "Top Holdings menunjukkan eksposur aset terbesar dan potensi konsentrasi portofolio.",
        options: [
          {
            code: "A",
            text: "Daftar eksposur efek terbesar dalam portofolio",
            correct: true,
          },
          { code: "B", text: "Daftar seluruh nasabah reksa dana", correct: false },
          { code: "C", text: "Riwayat transaksi pribadi investor", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-23",
    slug: "membaca-fund-fact-sheet-bagian-utamanya",
    level: "LEVEL_2",
    topicCode: "FFS_LITERACY",
    title: "Membaca Fund Fact Sheet: bagian utamanya",
    summary: "Kenali bagian penting di FFS dan urutan membacanya.",
    objectives: [
      "Mulai dari tujuan investasi dan tingkat risiko produk.",
      "Memeriksa tanggal data sebelum membandingkan angka.",
    ],
    minutes: 4,
    articleTitle: "Mulai dari konteks sebelum membaca angka",
    articleBody:
      "Fund Fact Sheet (FFS) merangkum informasi produk pada periode tertentu. Mulailah dengan memeriksa nama produk, jenis reksa dana, Manajer Investasi, dan tanggal dokumen.\n\nSetelah memahami konteksnya, perhatikan tujuan investasi, tingkat risiko, alokasi aset, biaya, dan kinerja historis. Tiap bagian memberi sudut pandang berbeda dan perlu dibaca bersama.",
    hasVideo: true,
    videoTitle: "Tur singkat membaca FFS",
    videoDuration: 240,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Mengapa urutan membaca FFS dimulai dari identitas dan tanggal data?",
        explanation:
          "Konteks kategori produk dan tanggal laporan memastikan angka tidak salah dibandingkan.",
        options: [
          {
            code: "A",
            text: "Agar kita memahami mandat produk dan kesepadanan periode data",
            correct: true,
          },
          {
            code: "B",
            text: "Karena bagian biaya dan risiko tidak penting",
            correct: false,
          },
          { code: "C", text: "Agar dapat menebak return bulan depan", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Apakah satu angka kinerja historis cukup untuk menilai sebuah FFS?",
        explanation:
          "Kinerja perlu dibaca bersama alokasi aset, biaya, risiko, dan tanggal sumber.",
        options: [
          { code: "A", text: "Cukup jika angkanya di atas 10%", correct: false },
          {
            code: "B",
            text: "Tidak, setiap bagian FFS saling melengkapi",
            correct: true,
          },
          { code: "C", text: "Hanya penting untuk RD Saham", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-24",
    slug: "expense-ratio-biaya-tak-terlihat",
    level: "LEVEL_2",
    topicCode: "KINERJA_BIAYA",
    title: "Expense Ratio: biaya yang tidak terlihat",
    summary: "Pelajari bagaimana biaya operasional perlu dibaca dalam konteks.",
    objectives: [
      "Memeriksa definisi dan periode Expense Ratio.",
      "Membandingkan biaya hanya pada produk sejenis dengan sumber yang jelas.",
    ],
    minutes: 4,
    articleTitle: "Memahami Expense Ratio",
    articleBody:
      "Expense Ratio menggambarkan biaya operasional pengelolaan dana dalam periode tertentu. Biaya ini tidak ditagihkan secara terpisah di akhir bulan, melainkan telah diperhitungkan di dalam perhitungan NAB harian.\n\nPerbandingan biaya lebih bermakna jika dilakukan pada produk dengan kategori dan periode data yang sebanding. Biaya bukan satu-satunya informasi untuk memahami karakter produk.",
    hasVideo: true,
    videoTitle: "Expense Ratio secara sederhana",
    videoDuration: 240,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Bagaimana Expense Ratio biasanya dibebankan kepada pemodal?",
        explanation:
          "Biaya operasional pengelolaan sudah diperhitungkan secara harian ke dalam NAB per unit.",
        options: [
          {
            code: "A",
            text: "Sudah diperhitungkan di dalam nilai NAB harian produk",
            correct: true,
          },
          { code: "B", text: "Ditagih lewat surat pos tiap pekan", correct: false },
          { code: "C", text: "Hanya dibayar saat pasar naik", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Kapan perbandingan Expense Ratio paling bermakna?",
        explanation:
          "Struktur biaya RDPU, RDPT, dan RD Saham berbeda sehingga perbandingan sebaiknya dilakukan dalam kategori yang sama.",
        options: [
          {
            code: "A",
            text: "Antarproduk dengan kategori dan periode pelaporan yang sejenis",
            correct: true,
          },
          { code: "B", text: "Antara RDPU dan RD Saham secara acak", correct: false },
          { code: "C", text: "Tanpa melihat tanggal sumber", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-25",
    slug: "kinerja-historis-periode-benchmark",
    level: "LEVEL_2",
    topicCode: "KINERJA_BIAYA",
    title: "Kinerja historis: periode dan benchmark",
    summary:
      "Pahami mengapa periode pengukuran dan pembanding memberi konteks pada angka.",
    objectives: [
      "Selalu memeriksa periode dan tanggal data pada metrik kinerja.",
      "Memahami peran benchmark sebagai tolok ukur relatif.",
    ],
    minutes: 5,
    articleTitle: "Membaca kinerja dengan konteks",
    articleBody:
      "Angka kinerja selalu terkait dengan periode pengukuran dan tanggal data. Periode yang berbeda — misalnya 1 bulan, YTD, 1 tahun, atau 3 tahun — dapat menunjukkan gambaran yang sangat berbeda.\n\nBenchmark membantu memberi konteks apakah pergerakan produk selaras dengan pasarnya. Kinerja masa lalu tidak menjamin kinerja masa depan.",
    hasVideo: true,
    videoTitle: "Periode kinerja dan benchmark",
    videoDuration: 300,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Mengapa membandingkan kinerja 3 bulan dengan 1 tahun secara langsung menyesatkan?",
        explanation:
          "Perbedaan rentang waktu dan kondisi pasar membuat kedua angka tidak sepadan.",
        options: [
          {
            code: "A",
            text: "Karena periode pengukuran dan kondisi pasarnya tidak sepadan",
            correct: true,
          },
          { code: "B", text: "Karena return 3 bulan selalu nol", correct: false },
          { code: "C", text: "Tidak menyesatkan sama sekali", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Fungsi utama benchmark dalam pembacaan kinerja adalah…",
        explanation:
          "Benchmark menyediakan konteks relatif atas pergerakan produk terhadap acuan pasarnya.",
        options: [
          {
            code: "A",
            text: "Memberi konteks perbandingan kinerja relatif di kelas aset sejenis",
            correct: true,
          },
          { code: "B", text: "Menjamin minimum return tahunan", correct: false },
          { code: "C", text: "Menggantikan prospektus", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-26",
    slug: "volatilitas-dan-risiko-sederhana",
    level: "LEVEL_2",
    topicCode: "KINERJA_BIAYA",
    title: "Volatilitas dan risiko dalam bahasa sederhana",
    summary:
      "Kenali perubahan nilai dan cara membaca risikonya secara hati-hati.",
    objectives: [
      "Memahami bahwa volatilitas mengukur besar-kecilnya perubahan nilai pada suatu periode.",
      "Mengenali bahwa satu indikator tidak cukup menggambarkan seluruh risiko.",
    ],
    minutes: 4,
    articleTitle: "Memahami perubahan nilai",
    articleBody:
      "Volatilitas menggambarkan besar-kecilnya perubahan nilai dalam periode pengamatan. Ukuran ini membantu menjelaskan seberapa bergelombang perjalanan nilai suatu produk, bukan memastikan arah berikutnya.\n\nRisiko memiliki beberapa dimensi, termasuk perubahan harga, likuiditas, dan kondisi aset dalam portofolio. Satu indikator saja tidak cukup untuk menyimpulkan seluruh karakter produk.",
    hasVideo: true,
    videoTitle: "Mengenali volatilitas",
    videoDuration: 240,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Apa yang digambarkan oleh volatilitas pada reksa dana?",
        explanation:
          "Volatilitas menggambarkan tingkat naik-turunnya nilai NAB selama periode pengamatan.",
        options: [
          {
            code: "A",
            text: "Besar-kecilnya fluktuasi perubahan nilai dalam periode pengamatan",
            correct: true,
          },
          { code: "B", text: "Pasti untung tinggi di tahun depan", correct: false },
          { code: "C", text: "Besaran biaya administrasi bank", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Apakah volatilitas rendah berarti produk sepenuhnya bebas risiko?",
        explanation:
          "Risiko kredit, likuiditas, maupun perubahan suku bunga tetap perlu diperhatikan.",
        options: [
          { code: "A", text: "Ya, nol risiko", correct: false },
          {
            code: "B",
            text: "Tidak, dimensi risiko lain seperti likuiditas dan kredit tetap ada",
            correct: true,
          },
          { code: "C", text: "Hanya bebas risiko di hari libur", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-27",
    slug: "membandingkan-dua-rd-pasar-uang",
    level: "LEVEL_2",
    topicCode: "FFS_LITERACY",
    title: "Membandingkan dua RD Pasar Uang",
    summary:
      "Studi kasus simulasi dengan kriteria yang sama untuk kedua produk.",
    objectives: [
      "Membandingkan kategori, biaya, dan kelengkapan informasi secara sepadan.",
      "Memahami perbedaan data simulasi edukasi dengan produk nyata.",
    ],
    minutes: 6,
    articleTitle: "Studi kasus perbandingan",
    articleBody:
      "Dalam contoh simulasi, dua produk Reksa Dana Pasar Uang dibandingkan berdasarkan kategori, biaya (Expense Ratio), skala AUM, kelengkapan dokumen, serta tanggal data yang sama.\n\nPerbandingan edukatif membantu Anda mengajukan pertanyaan yang lebih terarah sebelum mengambil keputusan mandiri di APERD berizin. Contoh ini bukan rekomendasi pembelian.",
    hasVideo: true,
    videoTitle: "Studi kasus membandingkan produk",
    videoDuration: 360,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Prinsip utama agar perbandingan dua produk RDPU menjadi adil adalah…",
        explanation:
          "Gunakan periode data, kategori, biaya, dan kelengkapan sumber yang sepadan.",
        options: [
          {
            code: "A",
            text: "Memakai kriteria dan tanggal sumber data yang sama",
            correct: true,
          },
          {
            code: "B",
            text: "Hanya membandingkan panjang nama produk",
            correct: false,
          },
          {
            code: "C",
            text: "Membandingkan data 2024 milik produk A dengan 2026 milik produk B",
            correct: false,
          },
        ],
      },
      {
        code: "Q2",
        text: "Apakah hasil perbandingan edukatif di OrcaPedia merupakan perintah transaksi?",
        explanation:
          "Perbandingan bersifat deskriptif dan edukatif, bukan nasihat atau perintah beli/jual.",
        options: [
          { code: "A", text: "Ya, wajib dibeli sekarang", correct: false },
          {
            code: "B",
            text: "Tidak, tujuannya membantu analisis pra-transaksi secara mandiri",
            correct: true,
          },
          { code: "C", text: "Hanya untuk produk tertentu", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-28",
    slug: "rd-pendapatan-tetap-saat-suku-bunga-berubah",
    level: "LEVEL_2",
    topicCode: "KINERJA_BIAYA",
    title: "RD Pendapatan Tetap saat suku bunga berubah",
    summary:
      "Pelajari hubungan suku bunga dan nilai efek utang melalui contoh.",
    objectives: [
      "Menjelaskan dampak umum perubahan suku bunga terhadap harga obligasi.",
      "Memahami peran durasi portofolio terhadap sensitivitas harga.",
    ],
    minutes: 6,
    articleTitle: "Suku bunga dan efek utang",
    articleBody:
      "Perubahan suku bunga dapat memengaruhi harga efek utang di dalam portofolio RDPT. Besar dampaknya bergantung pada karakteristik portofolio, terutama rata-rata jatuh tempo dan durasi efek.\n\nContoh ini menjelaskan hubungan secara umum untuk keperluan edukasi. Pergerakan pasar tidak selalu seragam dan simulasi bukanlah prediksi maupun instruksi transaksi.",
    hasVideo: true,
    videoTitle: "Suku bunga dan RD Pendapatan Tetap",
    videoDuration: 360,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Bagaimana kecenderungan umum harga obligasi saat suku bunga acuan naik?",
        explanation:
          "Kenaikan suku bunga membuat imbal hasil kupon lama kurang menarik sehingga harga obligasi cenderung tertekan.",
        options: [
          {
            code: "A",
            text: "Cenderung tertekan turun pada obligasi yang telah beredar",
            correct: true,
          },
          { code: "B", text: "Selalu naik dua kali lipat", correct: false },
          { code: "C", text: "Tidak pernah berubah", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Karakter portofolio mana yang memengaruhi besarnya sensitivitas harga obligasi?",
        explanation:
          "Durasi portofolio memberi gambaran kepekaan harga efek utang terhadap pergerakan suku bunga.",
        options: [
          { code: "A", text: "Durasi dan komposisi jatuh tempo portofolio", correct: true },
          { code: "B", text: "Warna sampul prospektus", correct: false },
          { code: "C", text: "Jumlah huruf dalam kode produk", correct: false },
        ],
      },
    ],
  },

  // =========================================================================
  // LEVEL 3 — ADVANCED (8 unit: LU-31 s.d. LU-38, selaras DT-13 preview)
  // =========================================================================
  {
    code: "LU-31",
    slug: "analisis-fund-fact-sheet-lanjutan",
    level: "LEVEL_3",
    topicCode: "ANALISIS_LANJUT",
    title: "Advanced Fund Fact Sheet Analysis",
    summary:
      "Membaca hubungan komposisi, biaya, kinerja, dan risiko pada Fund Fact Sheet.",
    objectives: [
      "Mengaitkan Expense Ratio dengan kinerja bersih.",
      "Membaca Fund Fact Sheet dari beberapa periode secara berurutan.",
    ],
    minutes: 15,
    articleTitle: "Advanced Fund Fact Sheet Analysis",
    previewBody:
      "Fund Fact Sheet bukan kumpulan angka terpisah; komposisi, biaya, kinerja, dan risiko perlu dibaca bersama.",
    articleBody:
      "Fund Fact Sheet bukan kumpulan angka terpisah; komposisi, biaya, kinerja, dan risiko perlu dibaca bersama.\n\nPada materi penuh Level 3 ini, kita membedah cara membaca konsistensi mandat antarperiode, pengaruh Expense Ratio terhadap selisih kinerja terhadap benchmark, serta bagaimana mendokumentasikan keterbatasan data sebelum membandingkan dua produk secara objektif.",
    hasVideo: true,
    videoTitle: "Analisis Fund Fact Sheet Lanjutan",
    videoDuration: 420,
    previewEnabled: true,
    previewLimitPercent: 20,
    previewLimitSeconds: 60,
    quiz: [
      {
        code: "Q1",
        text: "Apa yang diukur oleh Maximum Drawdown dalam analisis FFS lanjutan?",
        explanation:
          "Maximum Drawdown mengukur penurunan persentase terbesar dari titik tertinggi ke titik terendah pada periode tertentu.",
        options: [
          {
            code: "A",
            text: "Penurunan terdalam dari puncak ke lembah dalam periode pengamatan",
            correct: true,
          },
          { code: "B", text: "Rata-rata biaya pembelian di APERD", correct: false },
          { code: "C", text: "Total AUM tertinggi sepanjang masa", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Mengapa evaluasi tidak cukup hanya melihat return 1 tahun terakhir?",
        explanation:
          "Return satu periode dapat bias oleh satu siklus pasar dan menyembunyikan volatilitas atau drawdown.",
        options: [
          {
            code: "A",
            text: "Karena return 1 tahun bisa menyembunyikan volatilitas dan ketidakkonsistenan lintas siklus",
            correct: true,
          },
          { code: "B", text: "Karena return 1 tahun selalu negatif", correct: false },
          {
            code: "C",
            text: "Karena data 1 tahun tidak pernah ada di FFS",
            correct: false,
          },
        ],
      },
    ],
  },
  {
    code: "LU-32",
    slug: "volatilitas-drawdown-risk-adjusted-return",
    level: "LEVEL_3",
    topicCode: "ANALISIS_LANJUT",
    title: "Volatilitas, Drawdown, dan Risk-Adjusted Return",
    summary:
      "Memahami perjalanan nilai, bukan hanya titik awal dan akhirnya.",
    objectives: [
      "Menghitung drawdown dari deret NAB simulasi.",
      "Membedakan return mentah dan return yang disesuaikan dengan risiko.",
    ],
    minutes: 15,
    articleTitle: "Volatilitas, Drawdown, dan Risk-Adjusted Return",
    previewBody:
      "Volatilitas menggambarkan perubahan NAB; drawdown mengukur penurunan terdalam dari puncak ke lembah.",
    articleBody:
      "Volatilitas menggambarkan perubahan NAB; drawdown mengukur penurunan terdalam dari puncak ke lembah.\n\nDua produk dengan return akhir yang sama dapat memiliki pengalaman perjalanan nilai yang sangat berbeda. Indikator risk-adjusted return membantu menempatkan hasil historis dalam konteks seberapa besar gejolak risiko yang diambil selama periode pengamatan.",
    hasVideo: true,
    videoTitle: "Membedah volatilitas dan drawdown",
    videoDuration: 420,
    previewEnabled: true,
    previewLimitPercent: 20,
    previewLimitSeconds: 60,
    quiz: [
      {
        code: "Q1",
        text: "Apa perbedaan utama antara return total dan risk-adjusted return?",
        explanation:
          "Risk-adjusted return mempertimbangkan tingkat volatilitas atau risiko yang ditempuh untuk memperoleh return tersebut.",
        options: [
          {
            code: "A",
            text: "Risk-adjusted return menempatkan kinerja dalam konteks besarnya risiko/fluktuasi",
            correct: true,
          },
          {
            code: "B",
            text: "Risk-adjusted return selalu menjamin keuntungan",
            correct: false,
          },
          { code: "C", text: "Keduanya tidak memiliki perbedaan", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Drawdown sebesar -20% berarti nilai portofolio turun dari puncak ke lembah sebesar…",
        explanation:
          "Drawdown diukur relatif dari puncak historis tertinggi sebelumnya ke titik lembah terendah berikutnya.",
        options: [
          {
            code: "A",
            text: "20% dari titik puncak sebelumnya",
            correct: true,
          },
          { code: "B", text: "Rp20 tetap tanpa persentase", correct: false },
          { code: "C", text: "Biaya pengelolaan 20%", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-33",
    slug: "konsentrasi-eksposur-portofolio",
    level: "LEVEL_3",
    topicCode: "ANALISIS_LANJUT",
    title: "Konsentrasi dan Eksposur Portofolio",
    summary:
      "Menelaah seberapa besar portofolio bergantung pada sejumlah efek atau sektor.",
    objectives: [
      "Menghitung bobot lima Top Holdings.",
      "Mengenali eksposur sektor yang terkonsentrasi.",
    ],
    minutes: 7,
    articleTitle: "Konsentrasi dan Eksposur Portofolio",
    previewBody:
      "Konsentrasi menunjukkan bobot efek terbesar terhadap keseluruhan portofolio.",
    articleBody:
      "Konsentrasi menunjukkan bobot efek terbesar terhadap keseluruhan portofolio.\n\nDengan menjumlahkan persentase Top 5 atau Top 10 Holdings serta memetakan eksposur sektor, Anda dapat mengenali apakah pergerakan portofolio sangat bergantung pada segelintir emiten tertentu atau tersebar lebih luas.",
    hasVideo: false,
    previewEnabled: true,
    previewLimitPercent: 20,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Apa yang dapat disimpulkan jika lima efek terbesar menyumbang porsi sangat tinggi?",
        explanation:
          "Konsentrasi tinggi membuat nilai portofolio lebih peka terhadap kinerja masing-masing efek tersebut.",
        options: [
          {
            code: "A",
            text: "Portofolio memiliki tingkat konsentrasi dan kepekaan lebih tinggi terhadap efek tersebut",
            correct: true,
          },
          { code: "B", text: "Portofolio bebas dari risiko emiten", correct: false },
          { code: "C", text: "Biaya transaksi otomatis menjadi nol", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Selain efek tunggal, aspek apa yang membantu memetakan risiko konsentrasi?",
        explanation:
          "Eksposur sektor membantu melihat apakah beberapa efek berbeda sebenarnya terpengaruh faktor industri yang sama.",
        options: [
          { code: "A", text: "Eksposur bobot per sektor industri", correct: true },
          { code: "B", text: "Jenis font pada FFS", correct: false },
          { code: "C", text: "Jam rilis berita harian", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-34",
    slug: "menilai-kinerja-vs-benchmark",
    level: "LEVEL_3",
    topicCode: "ANALISIS_LANJUT",
    title: "Menilai Kinerja terhadap Benchmark",
    summary:
      "Menempatkan kinerja historis dalam konteks pembanding dan periode yang sepadan.",
    objectives: [
      "Memilih benchmark yang relevan dengan mandat produk.",
      "Membandingkan kinerja pada tanggal dan periode yang sepadan.",
    ],
    minutes: 12,
    articleTitle: "Menilai Kinerja terhadap Benchmark",
    previewBody:
      "Benchmark memberi konteks pada kinerja historis jika mandat produk, periode, dan tanggal datanya sepadan.",
    articleBody:
      "Benchmark memberi konteks pada kinerja historis jika mandat produk, periode, dan tanggal datanya sepadan.\n\nPerhatikan selisih return terhadap benchmark (excess return historis) secara konsisten di beberapa jendela waktu — bukan hanya satu periode terbaik — serta catat apakah benchmark yang digunakan telah disesuaikan dengan dividen atau kupon (total return vs price index).",
    hasVideo: true,
    videoTitle: "Menilai kinerja relatif terhadap benchmark",
    videoDuration: 360,
    previewEnabled: true,
    previewLimitPercent: 20,
    previewLimitSeconds: 60,
    quiz: [
      {
        code: "Q1",
        text: "Syarat terpenting saat memilih benchmark untuk mengevaluasi sebuah produk adalah…",
        explanation:
          "Benchmark harus relevan dengan mandat kelas aset serta menggunakan periode dan tanggal yang sepadan.",
        options: [
          {
            code: "A",
            text: "Selaras dengan mandat kelas aset, periode, dan tanggal laporan",
            correct: true,
          },
          { code: "B", text: "Memilih indeks dengan angka terendah saja", correct: false },
          { code: "C", text: "Mengabaikan perbedaan mata uang", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Mengapa evaluasi lintas beberapa periode waktu lebih informatif daripada satu titik waktu?",
        explanation:
          "Evaluasi multi-periode memperlihatkan konsistensi pengelolaan di berbagai fase pasar.",
        options: [
          {
            code: "A",
            text: "Membantu melihat konsistensi di berbagai kondisi pasar",
            correct: true,
          },
          { code: "B", text: "Menjamin hasil tahun berikutnya sama", correct: false },
          { code: "C", text: "Menghilangkan risiko penurunan", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-35",
    slug: "perubahan-komposisi-portofolio",
    level: "LEVEL_3",
    topicCode: "ANALISIS_LANJUT",
    title: "Perubahan Komposisi Portofolio",
    summary:
      "Membaca pergeseran alokasi aset antarperiode Fund Fact Sheet.",
    objectives: [
      "Membandingkan dua Fund Fact Sheet yang berurutan.",
      "Mengenali pergeseran alokasi aset yang bermakna.",
    ],
    minutes: 6,
    articleTitle: "Perubahan Komposisi Portofolio",
    previewBody: "Komposisi aset dapat bergeser tiap periode.",
    articleBody:
      "Komposisi aset dapat bergeser tiap periode.\n\nDengan menyandingkan dua snapshot FFS berurutan (misalnya Oktober dan November), Anda dapat mengamati perubahan porsi kas/pasar uang, obligasi, dan saham serta memeriksa apakah perubahan tersebut tetap berada dalam koridor kebijakan investasi prospektus.",
    hasVideo: true,
    videoTitle: "Melacak pergeseran komposisi FFS",
    videoDuration: 240,
    previewEnabled: true,
    previewLimitPercent: 10,
    previewLimitSeconds: 30,
    quiz: [
      {
        code: "Q1",
        text: "Apa manfaat menyandingkan dua snapshot FFS yang berurutan?",
        explanation:
          "Perbandingan antarperiode memperlihatkan pergeseran alokasi aset dan konsistensi strategi.",
        options: [
          {
            code: "A",
            text: "Mengamati pergeseran alokasi aset dan konsistensi mandat produk",
            correct: true,
          },
          { code: "B", text: "Memprediksi angka NAB besok pagi", correct: false },
          { code: "C", text: "Menghitung pajak penghasilan pribadi", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Pergeseran alokasi aset seharusnya tetap berada di dalam batas apa?",
        explanation:
          "Setiap penyesuaian portofolio wajib mematuhi batasan kebijakan investasi di prospektus.",
        options: [
          {
            code: "A",
            text: "Koridor kebijakan investasi yang tercantum di prospektus",
            correct: true,
          },
          { code: "B", text: "Target pribadi media sosial", correct: false },
          { code: "C", text: "Tidak memiliki batasan apa pun", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-36",
    slug: "dampak-makroekonomi-pada-reksa-dana",
    level: "LEVEL_3",
    topicCode: "ANALISIS_LANJUT",
    title: "Dampak Makroekonomi pada Reksa Dana",
    summary:
      "Mengenali bagaimana suku bunga dan inflasi dapat memengaruhi karakteristik produk.",
    objectives: [
      "Menjelaskan hubungan suku bunga dan harga obligasi.",
      "Mengaitkan kondisi makro dengan risiko Reksa Dana Pendapatan Tetap.",
    ],
    minutes: 15,
    articleTitle: "Dampak Makroekonomi pada Reksa Dana",
    previewBody:
      "Kenaikan suku bunga cenderung menekan harga obligasi yang telah beredar.",
    articleBody:
      "Kenaikan suku bunga cenderung menekan harga obligasi yang telah beredar.\n\nPada pembahasan lanjutan ini, kita menguraikan hubungan inflasi, suku bunga acuan, durasi obligasi (Macaulay vs Modified Duration), serta porsi SBN vs obligasi korporasi sebagai kerangka edukasi risiko tanpa berspekulasi arah suku bunga.",
    hasVideo: true,
    videoTitle: "Suku bunga, inflasi, dan portofolio",
    videoDuration: 390,
    previewEnabled: true,
    previewLimitPercent: 20,
    previewLimitSeconds: 60,
    quiz: [
      {
        code: "Q1",
        text: "Bagaimana kecenderungan umum harga obligasi saat suku bunga pasar naik?",
        explanation:
          "Harga obligasi umumnya bergerak berlawanan arah dengan perubahan suku bunga pasar.",
        options: [
          {
            code: "A",
            text: "Cenderung turun, terutama pada obligasi berdurasi panjang",
            correct: true,
          },
          { code: "B", text: "Selalu naik proporsional", correct: false },
          { code: "C", text: "Tidak terpengaruh sama sekali", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Instrumen dengan durasi lebih panjang umumnya memiliki sifat apa?",
        explanation:
          "Durasi lebih panjang membuat harga lebih sensitif terhadap perubahan suku bunga.",
        options: [
          {
            code: "A",
            text: "Sensitivitas harga lebih tinggi terhadap perubahan suku bunga",
            correct: true,
          },
          { code: "B", text: "Volatilitas selalu nol", correct: false },
          { code: "C", text: "Jatuh tempo kurang dari 7 hari", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-37",
    slug: "studi-kasus-analisis-dua-produk-simulasi",
    level: "LEVEL_3",
    topicCode: "ANALISIS_LANJUT",
    title: "Studi Kasus: Menganalisis Dua Produk Simulasi",
    summary:
      "Latihan membaca dua Fund Fact Sheet fiktif menggunakan kerangka yang konsisten.",
    objectives: [
      "Menyusun kerangka evaluasi yang konsisten.",
      "Menyebutkan keterbatasan data dalam kesimpulan.",
    ],
    minutes: 17,
    articleTitle: "Studi Kasus: Menganalisis Dua Produk Simulasi",
    previewBody:
      "Studi kasus ini memakai dua produk fiktif untuk melatih kerangka analisis, bukan memilih produk.",
    articleBody:
      "Studi kasus ini memakai dua produk fiktif untuk melatih kerangka analisis, bukan memilih produk.\n\nLangkah sistematis dimulai dari memastikan kesetaraan kategori dan tanggal data, membandingkan alokasi serta Top Holdings, mengecek Expense Ratio, meninjau volatilitas dan drawdown, lalu mencatat bagian data yang belum tersedia sebelum menarik simpulan deskriptif.",
    hasVideo: true,
    videoTitle: "Bedah studi kasus dua produk simulasi",
    videoDuration: 480,
    previewEnabled: true,
    previewLimitPercent: 20,
    previewLimitSeconds: 60,
    quiz: [
      {
        code: "Q1",
        text: "Apa langkah penting ketika salah satu data pembanding tidak tersedia di sumber?",
        explanation:
          "Keterbatasan data harus dicatat secara transparan dan tidak boleh diasumsikan atau diisi angka perkiraan.",
        options: [
          {
            code: "A",
            text: "Mencatat keterbatasan data secara transparan dalam kesimpulan",
            correct: true,
          },
          { code: "B", text: "Mengarang angka agar tabel terisi penuh", correct: false },
          { code: "C", text: "Menyembunyikan tanggal laporan", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Apa keluaran yang tepat dari studi kasus perbandingan edukatif?",
        explanation:
          "Keluaran yang tepat berupa ringkasan karakteristik dan perbedaan secara objektif, bukan rekomendasi beli/jual.",
        options: [
          {
            code: "A",
            text: "Kesimpulan deskriptif tentang persamaan, perbedaan, dan risiko",
            correct: true,
          },
          { code: "B", text: "Perintah jual semua produk lain", correct: false },
          { code: "C", text: "Jaminan imbal hasil tertentu", correct: false },
        ],
      },
    ],
  },
  {
    code: "LU-38",
    slug: "simulasi-skenario-pasar",
    level: "LEVEL_3",
    topicCode: "ANALISIS_LANJUT",
    title: "Simulasi Skenario Pasar",
    summary:
      "Mempelajari dampak skenario hipotetis terhadap nilai portofolio contoh.",
    objectives: [
      "Membaca hasil simulasi dengan memperhatikan asumsi.",
      "Memahami batas simulasi dan perbedaannya dari prediksi.",
    ],
    minutes: 6,
    articleTitle: "Simulasi Skenario Pasar",
    articleBody:
      "Simulasi skenario pasar membantu memvisualisasikan bagaimana nilai portofolio contoh bereaksi terhadap asumsi tekanan atau pemulihan pasar tertentu.\n\nSeluruh hasil simulasi bergantung penuh pada asumsi historis maupun hipotetis yang dipakai. Simulasi tidak dimaksudkan sebagai prediksi pergerakan pasar di masa mendatang dan bukan instruksi transaksi.",
    hasVideo: false,
    previewEnabled: false,
    previewLimitPercent: null,
    previewLimitSeconds: null,
    quiz: [
      {
        code: "Q1",
        text: "Apa perbedaan utama antara simulasi skenario dan prediksi pasar?",
        explanation:
          "Simulasi menguji sensitivitas berdasarkan asumsi tertentu, bukan meramal kejadian pasti di masa depan.",
        options: [
          {
            code: "A",
            text: "Simulasi menguji dampak berdasarkan asumsi, bukan menjanjikan kejadian masa depan",
            correct: true,
          },
          { code: "B", text: "Simulasi pasti terjadi 100%", correct: false },
          { code: "C", text: "Keduanya tidak memakai data sama sekali", correct: false },
        ],
      },
      {
        code: "Q2",
        text: "Hal apa yang wajib diperhatikan saat membaca output simulasi?",
        explanation:
          "Memahami asumsi dan batas simulasi mencegah penafsiran yang berlebihan terhadap hasil numerik.",
        options: [
          {
            code: "A",
            text: "Asumsi, periode pengamatan, dan keterbatasan model simulasi",
            correct: true,
          },
          { code: "B", text: "Hanya angka paling tinggi", correct: false },
          { code: "C", text: "Abaikan seluruh disclaimer", correct: false },
        ],
      },
    ],
  },
];

const ALL_UNIT_CODES = DEMO_CURRICULUM_UNIT_SPECS.map((s) => s.code);
const EXPECTED_SLUG_BY_CODE = new Map(
  DEMO_CURRICULUM_UNIT_SPECS.map((s) => [s.code, s.slug]),
);
const LEVEL3_OFFER_CODES = DEMO_CURRICULUM_UNIT_SPECS.filter(
  (s) => s.level === "LEVEL_3",
).map((s) => `L3-${s.code}`);

type StaffActorIds = {
  adminId: string;
  contentManagerId: string;
  reviewerId: string;
};

let curriculumEnsured = false;
let cachedUnitByCode: Record<string, { id: string; versionId: string }> = {};
let inflightBootstrap: Promise<
  Record<string, { id: string; versionId: string }>
> | null = null;

function isUniqueConstraintError(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002"
  );
}

async function resolveOrBootstrapStaffActors(
  client: PrismaClient,
): Promise<StaffActorIds> {
  const specs = [
    {
      email: "admin@orcapedia.id",
      fullName: "Admin OrcaPedia",
      role: "ADMIN" as const,
    },
    {
      email: "reviewer@orcapedia.id",
      fullName: "Reviewer Kepatuhan",
      role: "REVIEWER" as const,
    },
    {
      email: "content@orcapedia.id",
      fullName: "Content Manager",
      role: "CONTENT_MANAGER" as const,
    },
  ];

  const existing = await client.user.findMany({
    where: {
      contactType: "EMAIL",
      contactValue: { in: specs.map((s) => s.email) },
    },
    select: { id: true, contactValue: true },
  });

  const idByEmail = new Map(existing.map((u) => [u.contactValue, u.id]));

  if (idByEmail.size < specs.length) {
    const adminHash = await bcrypt.hash("OrcaAdmin1!", 10);
    const now = new Date();
    for (const spec of specs) {
      if (idByEmail.has(spec.email)) continue;
      try {
        const user = await client.user.upsert({
          where: {
            contactType_contactValue: {
              contactType: "EMAIL",
              contactValue: spec.email,
            },
          },
          update: {},
          create: {
            fullName: spec.fullName,
            contactType: "EMAIL",
            contactValue: spec.email,
            passwordHash: adminHash,
            role: spec.role,
            accountStatus: "ACTIVE",
            contactVerifiedAt: now,
          },
          select: { id: true },
        });
        idByEmail.set(spec.email, user.id);
      } catch (err) {
        if (!isUniqueConstraintError(err)) throw err;
        const refetched = await client.user.findUnique({
          where: {
            contactType_contactValue: {
              contactType: "EMAIL",
              contactValue: spec.email,
            },
          },
          select: { id: true },
        });
        if (refetched) idByEmail.set(spec.email, refetched.id);
      }
    }
  }

  const adminId = idByEmail.get("admin@orcapedia.id");
  const reviewerId = idByEmail.get("reviewer@orcapedia.id");
  const contentManagerId = idByEmail.get("content@orcapedia.id");

  if (!adminId || !reviewerId || !contentManagerId) {
    throw new Error(
      "Gagal menyiapkan aktor staf untuk auto-bootstrap kurikulum DEMO.",
    );
  }

  return { adminId, reviewerId, contentManagerId };
}

/**
 * Rekonsiliasi atomik kode/slug DB legacy tanpa mengubah UUID primary key,
 * sehingga seluruh progres user, attempt kuis, learning path item, dan
 * kepemilikan Level 3 yang sudah ada tetap utuh 100%.
 */
async function reconcileLegacyCurriculumUnits(
  client: PrismaClient,
): Promise<void> {
  const migrations: Array<{
    oldUnitCode: string;
    newUnitCode: string;
    oldSlug: string;
    newSlug: string;
    renameSlug: boolean;
    oldOfferCode?: string;
    newOfferCode?: string;
  }> = [
    {
      oldUnitCode: "LU-02",
      newUnitCode: "LU-12",
      oldSlug: "kesiapan-finansial-dan-dana-darurat",
      newSlug: "kesiapan-finansial-dan-dana-darurat",
      renameSlug: false,
    },
    {
      oldUnitCode: "LU-03",
      newUnitCode: "LU-06",
      oldSlug: "jenis-dan-karakteristik-reksa-dana",
      newSlug: "jenis-dan-karakteristik-reksa-dana",
      renameSlug: false,
    },
    {
      oldUnitCode: "LU-32",
      newUnitCode: "LU-36",
      oldSlug: "dampak-makroekonomi-terhadap-rdpt",
      newSlug: "dampak-makroekonomi-pada-reksa-dana",
      renameSlug: true,
      oldOfferCode: "L3-LU-32",
      newOfferCode: "L3-LU-36",
    },
  ];

  for (const m of migrations) {
    await client.$transaction(async (tx) => {
      const legacyUnit = await tx.learningUnit.findUnique({
        where: { slug: m.oldSlug },
        select: { id: true, unitCode: true, currentPublishedVersionId: true },
      });
      if (!legacyUnit) return;
      if (legacyUnit.unitCode === m.newUnitCode && !m.renameSlug) return;

      const targetByCode = await tx.learningUnit.findUnique({
        where: { unitCode: m.newUnitCode },
        select: { id: true },
      });
      const targetBySlug = m.renameSlug
        ? await tx.learningUnit.findUnique({
            where: { slug: m.newSlug },
            select: { id: true },
          })
        : null;

      if (
        (!targetByCode || targetByCode.id === legacyUnit.id) &&
        (!targetBySlug || targetBySlug.id === legacyUnit.id)
      ) {
        const tmpCode = `__TMP_MIG_${m.newUnitCode}`;
        await tx.learningUnit.update({
          where: { id: legacyUnit.id },
          data: { unitCode: tmpCode },
        });
        await tx.learningUnit.update({
          where: { id: legacyUnit.id },
          data: {
            unitCode: m.newUnitCode,
            ...(m.renameSlug ? { slug: m.newSlug } : {}),
          },
        });
      }

      // Rekonsiliasi artikel terkait
      const legacyArticle = await tx.educationArticle.findUnique({
        where: { slug: m.oldSlug },
        select: { id: true, articleCode: true },
      });
      if (legacyArticle) {
        const targetArtCode = `ART-${m.newUnitCode}`;
        const existingTargetArtCode = await tx.educationArticle.findUnique({
          where: { articleCode: targetArtCode },
          select: { id: true },
        });
        const existingTargetArtSlug = m.renameSlug
          ? await tx.educationArticle.findUnique({
              where: { slug: m.newSlug },
              select: { id: true },
            })
          : null;
        if (
          (legacyArticle.articleCode !== targetArtCode || m.renameSlug) &&
          (!existingTargetArtCode ||
            existingTargetArtCode.id === legacyArticle.id) &&
          (!existingTargetArtSlug ||
            existingTargetArtSlug.id === legacyArticle.id)
        ) {
          await tx.educationArticle.update({
            where: { id: legacyArticle.id },
            data: {
              articleCode: targetArtCode,
              ...(m.renameSlug ? { slug: m.newSlug } : {}),
            },
          });
        }
      }

      // Rekonsiliasi video terkait
      const oldVideoSlug = `video-${m.oldSlug}`;
      const newVideoSlug = `video-${m.newSlug}`;
      const legacyVideo = await tx.educationVideo.findUnique({
        where: { slug: oldVideoSlug },
        select: { id: true, videoCode: true },
      });
      if (legacyVideo) {
        const targetVidCode = `VID-${m.newUnitCode}`;
        const existingTargetVidCode = await tx.educationVideo.findUnique({
          where: { videoCode: targetVidCode },
          select: { id: true },
        });
        const existingTargetVidSlug = m.renameSlug
          ? await tx.educationVideo.findUnique({
              where: { slug: newVideoSlug },
              select: { id: true },
            })
          : null;
        if (
          (legacyVideo.videoCode !== targetVidCode || m.renameSlug) &&
          (!existingTargetVidCode ||
            existingTargetVidCode.id === legacyVideo.id) &&
          (!existingTargetVidSlug ||
            existingTargetVidSlug.id === legacyVideo.id)
        ) {
          await tx.educationVideo.update({
            where: { id: legacyVideo.id },
            data: {
              videoCode: targetVidCode,
              ...(m.renameSlug ? { slug: newVideoSlug } : {}),
            },
          });
        }
      }

      // Rekonsiliasi kode assessment pada versi unit yang sudah ada
      if (legacyUnit.currentPublishedVersionId) {
        const oldQuizCode = `QUIZ-${m.oldUnitCode}`;
        const newQuizCode = `QUIZ-${m.newUnitCode}`;
        const legacyQuiz = await tx.learningAssessment.findFirst({
          where: {
            learningUnitVersionId: legacyUnit.currentPublishedVersionId,
            assessmentCode: oldQuizCode,
          },
          select: { id: true },
        });
        if (legacyQuiz) {
          const existingNewQuiz = await tx.learningAssessment.findFirst({
            where: {
              learningUnitVersionId: legacyUnit.currentPublishedVersionId,
              assessmentCode: newQuizCode,
            },
            select: { id: true },
          });
          if (!existingNewQuiz) {
            await tx.learningAssessment.update({
              where: { id: legacyQuiz.id },
              data: { assessmentCode: newQuizCode },
            });
          }
        }
      }

      // Rekonsiliasi offer code Level 3 bila relevan
      if (m.oldOfferCode && m.newOfferCode) {
        const legacyOffer = await tx.learningUnitPurchaseOffer.findUnique({
          where: { learningUnitId: legacyUnit.id },
          select: { id: true, offerCode: true },
        });
        if (legacyOffer && legacyOffer.offerCode === m.oldOfferCode) {
          const existingNewOffer = await tx.learningUnitPurchaseOffer.findUnique({
            where: { offerCode: m.newOfferCode },
            select: { id: true },
          });
          if (!existingNewOffer || existingNewOffer.id === legacyOffer.id) {
            await tx.learningUnitPurchaseOffer.update({
              where: { id: legacyOffer.id },
              data: { offerCode: m.newOfferCode },
            });
          }
        }
      }
    });
  }
}

export async function seedCurriculumAndPathsWithPrisma(
  client: PrismaClient,
  actors: StaffActorIds,
): Promise<Record<string, { id: string; versionId: string }>> {
  const { adminId, contentManagerId, reviewerId } = actors;
  const now = new Date();

  // 1. Rekonsiliasi data legacy terlebih dahulu (zero data loss)
  await reconcileLegacyCurriculumUnits(client);

  // 2. Topik edukasi (PB-09 & PB-10)
  const topicByCode: Record<string, string> = {};
  for (const t of DEMO_EDUCATION_TOPICS) {
    const rec = await client.educationTopic.upsert({
      where: { topicCode: t.code },
      update: {},
      create: {
        topicCode: t.code,
        topicName: t.name,
        slug: t.slug,
        topicStatus: "ACTIVE",
        displayOrder: t.order,
        createdByUserId: contentManagerId,
      },
    });
    topicByCode[t.code] = rec.id;
  }

  // 3. Upsert seluruh 28 unit kurikulum kanonis beserta artikel, video, dan kuis
  const unitByCode: Record<string, { id: string; versionId: string }> = {};

  for (const spec of DEMO_CURRICULUM_UNIT_SPECS) {
    // 3a. Article & published version
    const article = await client.educationArticle.upsert({
      where: { articleCode: `ART-${spec.code}` },
      update: {},
      create: {
        articleCode: `ART-${spec.code}`,
        slug: spec.slug,
        ownerUserId: contentManagerId,
        createdByUserId: contentManagerId,
        publicationStatus: "PUBLISHED",
        lastPublishedAt: now,
      },
    });

    const articleVersion = await client.educationArticleVersion.upsert({
      where: {
        articleId_versionNumber: { articleId: article.id, versionNumber: 1 },
      },
      update: {},
      create: {
        articleId: article.id,
        versionNumber: 1,
        title: spec.articleTitle,
        excerpt: spec.summary,
        bodyFormat: "MARKDOWN",
        bodyContent: spec.articleBody,
        previewContent: spec.previewBody ?? null,
        educationLevelCode: spec.level,
        estimatedReadMinutes: spec.minutes,
        versionStatus: "PUBLISHED",
        authorUserId: contentManagerId,
        reviewedByUserId: reviewerId,
        submittedAt: now,
        reviewedAt: now,
        publishedAt: now,
        isSponsored: false,
      },
    });

    await client.educationArticleVersionTopic.upsert({
      where: {
        articleVersionId_topicId: {
          articleVersionId: articleVersion.id,
          topicId: topicByCode[spec.topicCode],
        },
      },
      update: {},
      create: {
        articleVersionId: articleVersion.id,
        topicId: topicByCode[spec.topicCode],
        isPrimary: true,
        displayOrder: 1,
      },
    });

    const existingArticleSource = await client.educationArticleSource.findFirst({
      where: { articleVersionId: articleVersion.id },
      select: { id: true },
    });
    if (!existingArticleSource) {
      await client.educationArticleSource.create({
        data: {
          articleVersionId: articleVersion.id,
          sourceType: "REGULATOR",
          sourceTitle: "Materi Literasi Pasar Modal & Reksa Dana OJK",
          publisherName: "Otoritas Jasa Keuangan (OJK)",
          sourceUrl: "https://sikapiuangmu.ojk.go.id",
          displayOrder: 1,
        },
      });
    }

    // 3b. Video & published version (jika unit memiliki video)
    let videoVersionId: string | null = null;
    if (spec.hasVideo) {
      const videoDuration = spec.videoDuration ?? 240;
      const video = await client.educationVideo.upsert({
        where: { videoCode: `VID-${spec.code}` },
        update: {},
        create: {
          videoCode: `VID-${spec.code}`,
          slug: `video-${spec.slug}`,
          ownerUserId: contentManagerId,
          createdByUserId: contentManagerId,
          publicationStatus: "PUBLISHED",
          lastPublishedAt: now,
        },
      });

      const videoVersion = await client.educationVideoVersion.upsert({
        where: {
          videoId_versionNumber: { videoId: video.id, versionNumber: 1 },
        },
        update: {},
        create: {
          videoId: video.id,
          versionNumber: 1,
          title: spec.videoTitle ?? `Video: ${spec.title}`,
          excerpt: spec.summary,
          educationLevelCode: spec.level,
          durationSeconds: videoDuration,
          deliveryMode: "MANAGED_STREAMING_SIM",
          providerAssetReference: `orca-stream-${spec.code.toLowerCase()}`,
          previewAssetReference:
            spec.level === "LEVEL_3" && spec.previewEnabled
              ? `orca-prev-${spec.code.toLowerCase()}`
              : null,
          previewDurationSeconds:
            spec.level === "LEVEL_3" && spec.previewEnabled
              ? spec.previewLimitSeconds
              : null,
          mediaProcessingStatus: "READY",
          processingStartedAt: now,
          processingCompletedAt: now,
          versionStatus: "PUBLISHED",
          authorUserId: contentManagerId,
          reviewedByUserId: reviewerId,
          submittedAt: now,
          reviewedAt: now,
          publishedAt: now,
          isSponsored: false,
        },
      });
      videoVersionId = videoVersion.id;

      await client.educationVideoVersionTopic.upsert({
        where: {
          videoVersionId_topicId: {
            videoVersionId: videoVersion.id,
            topicId: topicByCode[spec.topicCode],
          },
        },
        update: {},
        create: {
          videoVersionId: videoVersion.id,
          topicId: topicByCode[spec.topicCode],
          isPrimary: true,
          displayOrder: 1,
        },
      });

      await client.educationVideoVersionTextTrack.upsert({
        where: {
          videoVersionId_trackType_languageCode_trackFormat: {
            videoVersionId: videoVersion.id,
            trackType: "SUBTITLE",
            languageCode: "id-ID",
            trackFormat: "VTT",
          },
        },
        update: {},
        create: {
          videoVersionId: videoVersion.id,
          trackType: "SUBTITLE",
          languageCode: "id-ID",
          trackFormat: "VTT",
          storageKey: `tracks/${spec.code.toLowerCase()}-id.vtt`,
          trackStatus: "PUBLISHED",
          isDefault: true,
          createdByUserId: contentManagerId,
        },
      });

      const existingVideoSource = await client.educationVideoSource.findFirst({
        where: { videoVersionId: videoVersion.id },
        select: { id: true },
      });
      if (!existingVideoSource) {
        await client.educationVideoSource.create({
          data: {
            videoVersionId: videoVersion.id,
            sourceType: "INTERNAL_PRODUCTION",
            sourceTitle: `Produksi Edukasi Internal OrcaPedia — ${spec.code}`,
            publisherName: "Tim Kurikulum OrcaPedia",
            sourceStorageReference: `internal/production/${spec.code.toLowerCase()}`,
            rightsBasisCode: "INTERNAL_OWNED",
            verifiedByUserId: reviewerId,
            verifiedAt: now,
          },
        });
      }
    }

    // 3c. Canonical Learning Unit + Version + Contents (PB-11 & PB-13 preview cols)
    const unit = await client.learningUnit.upsert({
      where: { unitCode: spec.code },
      update: {},
      create: {
        unitCode: spec.code,
        slug: spec.slug,
        title: spec.title,
        levelCode: spec.level,
        publicationStatus: "PUBLISHED",
        publishedAt: now,
        ownerUserId: contentManagerId,
        createdByUserId: contentManagerId,
      },
    });

    const unitVersion = await client.learningUnitVersion.upsert({
      where: {
        learningUnitId_versionNumber: {
          learningUnitId: unit.id,
          versionNumber: 1,
        },
      },
      update: {},
      create: {
        learningUnitId: unit.id,
        versionNumber: 1,
        title: spec.title,
        summary: spec.summary,
        learningObjectives: spec.objectives,
        levelCode: spec.level,
        estimatedDurationMinutes: spec.minutes,
        versionStatus: "PUBLISHED",
        authorUserId: contentManagerId,
        reviewedByUserId: reviewerId,
        submittedAt: now,
        reviewedAt: now,
        publishedAt: now,
      },
    });

    if (unit.currentPublishedVersionId !== unitVersion.id) {
      await client.learningUnit.update({
        where: { id: unit.id },
        data: { currentPublishedVersionId: unitVersion.id },
      });
    }

    await client.learningUnitVersionContent.upsert({
      where: {
        learningUnitVersionId_displayOrder: {
          learningUnitVersionId: unitVersion.id,
          displayOrder: 1,
        },
      },
      update: {},
      create: {
        learningUnitVersionId: unitVersion.id,
        contentType: "ARTICLE",
        articleVersionId: articleVersion.id,
        displayOrder: 1,
        contentRole: "CORE",
        isRequired: true,
        previewEnabled: spec.previewEnabled,
        previewLimitPercent: spec.previewEnabled
          ? spec.previewLimitPercent
          : null,
        previewLimitSeconds: null,
      },
    });

    if (spec.hasVideo && videoVersionId) {
      await client.learningUnitVersionContent.upsert({
        where: {
          learningUnitVersionId_displayOrder: {
            learningUnitVersionId: unitVersion.id,
            displayOrder: 2,
          },
        },
        update: {},
        create: {
          learningUnitVersionId: unitVersion.id,
          contentType: "VIDEO",
          videoVersionId,
          displayOrder: 2,
          contentRole: "CORE",
          isRequired: true,
          previewEnabled:
            spec.previewEnabled && spec.previewLimitSeconds !== null,
          previewLimitPercent: null,
          previewLimitSeconds: spec.previewEnabled
            ? spec.previewLimitSeconds
            : null,
        },
      });
    }

    // 3d. PB-14 Assessment & Questions/Options (server-only isCorrect)
    const assessment = await client.learningAssessment.upsert({
      where: {
        learningUnitVersionId_assessmentCode_versionNumber: {
          learningUnitVersionId: unitVersion.id,
          assessmentCode: `QUIZ-${spec.code}`,
          versionNumber: 1,
        },
      },
      update: {},
      create: {
        learningUnitVersionId: unitVersion.id,
        assessmentCode: `QUIZ-${spec.code}`,
        versionNumber: 1,
        title: `Kuis Pemahaman: ${spec.title}`,
        instructions:
          "Jawab seluruh pertanyaan dengan tenang. Ambang lulus 70%, pengulangan tidak dibatasi.",
        assessmentType: "QUIZ",
        isRequiredForUnitCompletion: true,
        requiresPassForCompletion: true,
        passScorePercent: 70,
        assessmentStatus: "PUBLISHED",
        createdByUserId: contentManagerId,
        reviewedByUserId: reviewerId,
        submittedAt: now,
        reviewedAt: now,
        publishedAt: now,
      },
    });

    for (let qi = 0; qi < spec.quiz.length; qi++) {
      const q = spec.quiz[qi];
      const question = await client.learningAssessmentQuestion.upsert({
        where: {
          assessmentId_questionCode: {
            assessmentId: assessment.id,
            questionCode: q.code,
          },
        },
        update: {},
        create: {
          assessmentId: assessment.id,
          questionCode: q.code,
          questionOrder: qi + 1,
          questionType: "SINGLE_CHOICE",
          questionText: q.text,
          explanationText: q.explanation,
          points: 50,
          isRequired: true,
        },
      });

      for (let oi = 0; oi < q.options.length; oi++) {
        const opt = q.options[oi];
        await client.learningAssessmentOption.upsert({
          where: {
            questionId_optionCode: {
              questionId: question.id,
              optionCode: opt.code,
            },
          },
          update: {},
          create: {
            questionId: question.id,
            optionCode: opt.code,
            optionOrder: oi + 1,
            optionText: opt.text,
            isCorrect: opt.correct,
          },
        });
      }
    }

    unitByCode[spec.code] = { id: unit.id, versionId: unitVersion.id };

    // 3e. PB-16 Purchase offer untuk seluruh unit Level 3 (LU-31 s.d. LU-38, Rp5.000)
    if (spec.level === "LEVEL_3") {
      const offer = await client.learningUnitPurchaseOffer.upsert({
        where: { learningUnitId: unit.id },
        update: {},
        create: {
          learningUnitId: unit.id,
          offerCode: `L3-${spec.code}`,
          offerStatus: "ACTIVE",
          createdByUserId: adminId,
        },
      });

      await client.learningUnitPurchaseOfferVersion.upsert({
        where: {
          purchaseOfferId_versionNumber: {
            purchaseOfferId: offer.id,
            versionNumber: 1,
          },
        },
        update: {},
        create: {
          purchaseOfferId: offer.id,
          versionNumber: 1,
          priceAmount: BigInt(5000),
          currencyCode: "IDR",
          billingType: "ONE_TIME",
          accessScope: "LEARNING_UNIT",
          termsVersion: "L3-TERMS-v1.0",
          termsText:
            "Pembelian satuan khusus pelanggan Basic aktif. Konten tersimpan di My Library dan tetap dapat diakses meski langganan berakhir.",
          effectiveFrom: new Date("2026-01-01T00:00:00Z"),
          versionStatus: "PUBLISHED",
          createdByUserId: adminId,
          approvedByUserId: reviewerId,
          approvedAt: now,
          publishedAt: now,
        },
      });
    }
  }

  // 4. Learning Path Templates (PB-08) — urutan materi identik dengan sebelumnya
  const pathSpecs = [
    {
      code: "LP-READINESS",
      version: 1,
      title: "Jalur Fondasi & Kesiapan Finansial",
      description:
        "Prioritas edukasi dana darurat dan konsep dasar reksa dana sebelum melangkah.",
      risk: null as RiskCategory | null,
      readiness: "BELUM_SIAP_BERINVESTASI",
      priority: 100,
      fallback: false,
      units: ["LU-12", "LU-01", "LU-06"],
    },
    {
      code: "LP-GENERAL",
      version: 2,
      title: "Jalur Belajar Terpandu OrcaPedia",
      description:
        "Kurikulum bertahap dari Level 1 Foundation menuju literasi Fund Fact Sheet Level 2.",
      risk: null as RiskCategory | null,
      readiness: null as string | null,
      priority: 10,
      fallback: true,
      units: ["LU-01", "LU-06", "LU-12", "LU-21", "LU-22"],
    },
  ];

  for (const p of pathSpecs) {
    const tpl = await client.learningPathTemplate.upsert({
      where: {
        templateCode_version: { templateCode: p.code, version: p.version },
      },
      update: {},
      create: {
        templateCode: p.code,
        version: p.version,
        title: p.title,
        description: p.description,
        targetRiskCategoryCode: p.risk,
        targetReadinessStatusCode: p.readiness,
        matchPriority: p.priority,
        isFallback: p.fallback,
        status: "PUBLISHED",
        effectiveFrom: new Date("2026-01-01T00:00:00Z"),
        publishedAt: now,
        approvedByUserId: adminId,
        approvedAt: now,
      },
    });

    const existingItems = await client.learningPathTemplateItem.findMany({
      where: { templateId: tpl.id },
      select: { learningUnitId: true, sequenceOrder: true },
    });
    const existingUnitIds = new Set(existingItems.map((i) => i.learningUnitId));
    const usedOrders = new Set(existingItems.map((i) => i.sequenceOrder));

    for (let i = 0; i < p.units.length; i++) {
      const u = unitByCode[p.units[i]];
      if (!u || existingUnitIds.has(u.id)) continue;

      let order = i + 1;
      while (usedOrders.has(order)) {
        order += 1;
      }
      usedOrders.add(order);

      await client.learningPathTemplateItem.upsert({
        where: {
          templateId_learningUnitId: {
            templateId: tpl.id,
            learningUnitId: u.id,
          },
        },
        update: {},
        create: {
          templateId: tpl.id,
          learningUnitId: u.id,
          sequenceOrder: order,
          itemRole: "CORE",
          isActive: true,
        },
      });
    }
  }

  return unitByCode;
}

async function runDemoCurriculumBootstrapWithRetry(
  client: PrismaClient,
  force: boolean,
): Promise<Record<string, { id: string; versionId: string }>> {
  if (!force) {
    const [existingUnits, templateCount, offerCount] = await Promise.all([
      client.learningUnit.findMany({
        where: {
          unitCode: { in: ALL_UNIT_CODES },
          publicationStatus: "PUBLISHED",
        },
        select: {
          id: true,
          unitCode: true,
          slug: true,
          currentPublishedVersionId: true,
        },
      }),
      client.learningPathTemplate.count({
        where: {
          templateCode: { in: ["LP-READINESS", "LP-GENERAL"] },
          status: "PUBLISHED",
        },
      }),
      client.learningUnitPurchaseOffer.count({
        where: {
          offerCode: { in: LEVEL3_OFFER_CODES },
        },
      }),
    ]);

    const allUnitsMatch =
      existingUnits.length === ALL_UNIT_CODES.length &&
      existingUnits.every(
        (u) =>
          Boolean(u.currentPublishedVersionId) &&
          EXPECTED_SLUG_BY_CODE.get(u.unitCode) === u.slug,
      );

    if (allUnitsMatch && templateCount >= 2 && offerCount >= 8) {
      const map: Record<string, { id: string; versionId: string }> = {};
      for (const u of existingUnits) {
        map[u.unitCode] = {
          id: u.id,
          versionId: u.currentPublishedVersionId!,
        };
      }
      cachedUnitByCode = map;
      curriculumEnsured = true;
      return map;
    }
  }

  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const actors = await resolveOrBootstrapStaffActors(client);
      const map = await seedCurriculumAndPathsWithPrisma(client, actors);
      cachedUnitByCode = map;
      curriculumEnsured = true;
      return map;
    } catch (err) {
      if (isUniqueConstraintError(err) && attempt < maxAttempts) {
        continue;
      }
      throw err;
    }
  }

  return cachedUnitByCode;
}

/**
 * Memastikan 28 unit kurikulum kanonis (12 L1 + 8 L2 + 8 L3), topik, kuis,
 * 8 offer pembelian Level 3, dan 2 template jalur belajar tersedia di DB saat
 * runtime mode DEMO.
 *
 * Aman untuk serverless multi-instance: terisolasi penuh dari mode LIVE/SANDBOX,
 * single-flight per proses, toleran race condition P2002, dan menjaga utuh
 * seluruh progres pengguna yang sudah ada (zero data loss).
 */
export async function ensureDemoCurriculumSeeded(options?: {
  environment?: "DEMO" | "SANDBOX" | "LIVE";
  force?: boolean;
}): Promise<Record<string, { id: string; versionId: string }>> {
  const force = Boolean(options?.force);

  if (!force) {
    const envMode = options?.environment ?? getCatalogueMode();
    if (envMode !== "DEMO") {
      return {};
    }
    if (curriculumEnsured) {
      return cachedUnitByCode;
    }
    if (inflightBootstrap) {
      return inflightBootstrap;
    }
  }

  const task = runDemoCurriculumBootstrapWithRetry(defaultPrisma, force)
    .catch((err) => {
      console.error("[KURIKULUM] Auto-bootstrap kurikulum DEMO gagal:", err);
      throw err;
    })
    .finally(() => {
      if (!force) {
        inflightBootstrap = null;
      }
    });

  if (!force) {
    inflightBootstrap = task;
  }

  return task;
}

export function resetDemoCurriculumBootstrapCacheForTest(): void {
  curriculumEnsured = false;
  cachedUnitByCode = {};
  inflightBootstrap = null;
}
