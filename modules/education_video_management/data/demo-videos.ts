import type {
  EducationVideo,
  EducationVideoVersion,
  VideoMediaStatus,
} from "@/modules/education_video_management/types/education-video";

const date = "2026-12-17";
const transcript = [
  { timeSeconds: 0, text: "Kita mulai dengan mengenali konteks informasi reksa dana." },
  { timeSeconds: 95, text: "Periksa sumber dan tanggal data sebelum menafsirkan angka." },
  { timeSeconds: 205, text: "Informasi ini membantu belajar, bukan memberi instruksi transaksi." },
];

function publishedVersion(
  versionNumber: number,
  title: string,
  excerpt: string,
  level: 1 | 2 | 3,
  topicCode: string,
  durationSeconds: number,
  options: Partial<EducationVideoVersion> = {},
): EducationVideoVersion {
  return {
    versionNumber,
    status: "PUBLISHED",
    title,
    excerpt,
    level,
    topicCode,
    durationSeconds,
    mediaStatus: "READY",
    authorName: "Tim Editorial",
    reviewerName: "Reviewer Edukasi",
    updatedAt: date,
    publishedAt: date,
    isSponsored: false,
    hasExternalMedia: false,
    sources: [],
    textTracks: [{
      id: `track-${versionNumber}-${topicCode}`,
      type: "SUBTITLE",
      languageCode: "id",
      status: "PUBLISHED",
      cues: transcript,
    }],
    ...options,
  };
}

function unpublishedVideo(
  id: string,
  title: string,
  status: EducationVideoVersion["status"],
  mediaStatus: VideoMediaStatus,
  options: Partial<EducationVideoVersion> = {},
): EducationVideo {
  const version: EducationVideoVersion = {
    versionNumber: 1,
    status,
    title,
    excerpt: "Konten editorial demo yang belum tersedia untuk pemirsa.",
    level: 2,
    topicCode: "ffs",
    durationSeconds: mediaStatus === "READY" ? 300 : undefined,
    mediaStatus,
    processingProgress: mediaStatus === "PROCESSING" ? 45 : undefined,
    authorName: "Content Manager (simulasi)",
    updatedAt: date,
    isSponsored: false,
    hasExternalMedia: false,
    sources: [],
    textTracks: [],
    ...options,
  };

  return {
    id,
    videoCode: `VID-DEMO-${id.toUpperCase()}`,
    slug: id,
    ownerName: "Tim Editorial",
    archived: false,
    versions: [version],
  };
}

export function createDemoVideos(): EducationVideo[] {
  return [
    {
      id: "video-01",
      videoCode: "VID-001",
      slug: "mengenal-reksa-dana",
      ownerName: "Tim Editorial",
      archived: false,
      versions: [publishedVersion(
        1,
        "Mengenal Reksa Dana dan Cara Kerjanya",
        "Kenali pengelola, kustodian, unit penyertaan, dan cara nilai reksa dana dapat berubah.",
        1,
        "dasar",
        302,
      )],
    },
    {
      id: "video-02",
      videoCode: "VID-002",
      slug: "jenis-reksa-dana",
      ownerName: "Tim Editorial",
      archived: false,
      versions: [publishedVersion(
        1,
        "Empat Jenis Reksa Dana",
        "Pelajari perbedaan Pasar Uang, Pendapatan Tetap, Campuran, dan Saham.",
        1,
        "jenis",
        284,
      )],
    },
    {
      id: "video-03",
      videoCode: "VID-003",
      slug: "kesiapan-finansial",
      ownerName: "Tim Editorial",
      archived: false,
      versions: [publishedVersion(
        1,
        "Kesiapan Finansial Sebelum Belajar Investasi",
        "Kenali peran arus kas, kewajiban, dan dana darurat sebagai bahan belajar.",
        1,
        "kesiapan",
        276,
      )],
    },
    {
      id: "video-04",
      videoCode: "VID-004",
      slug: "membaca-fund-fact-sheet",
      ownerName: "Tim Editorial",
      archived: false,
      versions: [publishedVersion(
        1,
        "Membaca Fund Fact Sheet",
        "Mulai dari tanggal data, NAB, AUM, biaya, dan sumber dokumennya.",
        2,
        "ffs",
        312,
      )],
    },
    {
      id: "video-05",
      videoCode: "VID-005",
      slug: "top-holdings-dan-alokasi-aset",
      ownerName: "Tim Editorial",
      archived: false,
      versions: [publishedVersion(
        1,
        "Top Holdings dan Alokasi Aset",
        "Pahami apa yang dijelaskan komposisi aset pada suatu tanggal pelaporan.",
        2,
        "ffs",
        301,
      )],
    },
    {
      id: "video-06",
      videoCode: "VID-006",
      slug: "kinerja-historis-dan-benchmark",
      ownerName: "Tim Editorial",
      archived: false,
      versions: [publishedVersion(
        1,
        "Kinerja Historis dan Benchmark",
        "Baca periode, tanggal data, dan pembanding tanpa menganggap hasil masa lalu berulang.",
        2,
        "kinerja",
        329,
      )],
    },
    {
      id: "video-07",
      videoCode: "VID-007",
      slug: "volatilitas-dan-drawdown",
      ownerName: "Tim Editorial",
      archived: false,
      versions: [publishedVersion(
        1,
        "Volatilitas dan Drawdown",
        "Dua konsep untuk mempelajari perubahan nilai dan penurunan dari titik puncak.",
        3,
        "risiko",
        404,
      )],
    },
    {
      id: "video-08",
      videoCode: "VID-008",
      slug: "analisis-konsentrasi-portofolio",
      ownerName: "Tim Editorial",
      archived: false,
      versions: [publishedVersion(
        1,
        "Analisis Konsentrasi Portofolio",
        "Pelajari bagaimana konsentrasi dan eksposur memberi konteks pada risiko.",
        3,
        "risiko",
        386,
        {
          isSponsored: true,
          sponsorName: "Mitra Edukasi (simulasi)",
          sponsorDisclosureReference: "DSC-DEMO-010",
          sponsorDisclosureApproved: true,
        },
      )],
    },
    unpublishedVideo("video-09", "Menyusun Naskah Video FFS", "DRAFT", "PENDING"),
    unpublishedVideo("video-10", "Meninjau Subtitle Video", "IN_REVIEW", "READY"),
    unpublishedVideo("video-11", "Memahami Benchmark Reksa Dana", "APPROVED", "FAILED"),
    unpublishedVideo("video-13", "Penyuntingan Video FFS", "DRAFT", "PROCESSING"),
    {
      ...unpublishedVideo("video-12", "Materi Video Lama (Arsip)", "PUBLISHED", "READY"),
      archived: true,
    },
  ];
}
