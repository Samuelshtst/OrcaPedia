"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Captions,
  Check,
  CheckCircle2,
  CircleAlert,
  Clapperboard,
  Clock3,
  ExternalLink,
  FileClock,
  FileText,
  FlaskConical,
  History,
  Info,
  LockKeyhole,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Route,
  Send,
  ShieldAlert,
  ShieldCheck,
  Timer,
  UnlockKeyhole,
  Upload,
  UserRound,
  Video,
  VideoOff,
  X,
  XCircle,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { useAuthSession } from "@/shared/lib/use-auth-status";
import { createDemoVideos } from "@/modules/education_video_management/data/demo-videos";
import type {
  EducationVideo,
  EducationVideoSource,
  EducationVideoVersion,
  EducationVideoVersionStatus,
  VideoMediaStatus,
  VideoTextTrack,
} from "@/modules/education_video_management/types/education-video";
import type {
  EducationLevel,
  EducationTopic,
} from "@/modules/education_article_management/types/education-article";
import { educationTopics } from "@/modules/education_article_management/data/demo-articles";
import {
  resolveLevel3UnlockReason,
  type EducationAccessContextDTO,
  type Level3UnlockReason,
} from "@/modules/education_article_management/types/education-access";

type PageView = "catalog" | "detail" | "editorial";
type Scenario =
  | "anonymous"
  | "free"
  | "access-unavailable"
  | "quota-exhausted"
  | "provider-unavailable"
  | "premium"
  | "content-manager"
  | "reviewer";
type AccessDecision = "full" | "preview" | "login" | "unverified" | "quota" | "provider";
type DialogState =
  | { kind: "editor"; videoId?: string; versionNumber?: number }
  | { kind: "review"; videoId: string; versionNumber: number }
  | { kind: "history"; videoId: string }
  | { kind: "archive"; videoId: string };
type EditorValues = {
  title: string;
  excerpt: string;
  topicCode: string;
  level: EducationLevel;
  hasExternalMedia: boolean;
  sourceTitle: string;
  sourceUrl: string;
  rightsReference: string;
  sourceVerified: boolean;
  subtitleCues: string;
  isSponsored: boolean;
  sponsorName: string;
  sponsorDisclosureReference: string;
  sponsorDisclosureApproved: boolean;
};
type PlaybackEvent = {
  id: number;
  name: "VIDEO_STARTED" | "VIDEO_PROGRESS" | "VIDEO_PLAYBACK_ENDED";
  position: number;
  time: string;
};

const SESSION_KEY = "orcapedia-demo-session";
const SCENARIO_KEY = "orcapedia-education-video-scenario";
const VIDEOS_KEY = "orcapedia-education-videos-demo-v1";
const BANNED_CLAIM =
  /(pasti\s+(untung|cuan|naik)|dijamin(\s+(untung|cuan|naik))?|tanpa\s+risiko|bebas\s+risiko|paling\s+cuan)/i;
const PREVIEW_SECONDS = 45;
const DEMO_DISCLAIMER =
  "Video ini bersifat edukatif, bukan nasihat investasi atau rekomendasi beli/jual. Kinerja masa lalu tidak menjamin kinerja masa depan. OrcaPedia tidak menerima dana investasi.";
const levelStyles: Record<EducationLevel, string> = {
  1: "bg-[#0D9488]/10 text-[#0D9488]",
  2: "bg-[#0F172A]/[0.06] text-[#0F172A]",
  3: "bg-[#F59E0B]/15 text-[#854D0E]",
};
const statusLabels: Record<EducationVideoVersionStatus, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "Dalam review",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  PUBLISHED: "Tayang",
  SUPERSEDED: "Digantikan",
};
const statusStyles: Record<EducationVideoVersionStatus, string> = {
  DRAFT: "border-[#E2E8F0] bg-[#F9FAFB] text-[#475569]",
  IN_REVIEW: "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#854D0E]",
  APPROVED: "border-[#80CBC4] bg-[#80CBC4]/30 text-[#0F172A]",
  REJECTED: "border-[#F59E0B] bg-white text-[#854D0E]",
  PUBLISHED: "border-transparent bg-[#0D9488] text-white",
  SUPERSEDED: "border-[#E2E8F0] bg-[#F9FAFB] text-[#475569]",
};
const mediaLabels: Record<VideoMediaStatus, string> = {
  PENDING: "Menunggu aset",
  PROCESSING: "Memproses aset",
  READY: "Aset siap",
  FAILED: "Pemrosesan gagal",
  NOT_REQUIRED: "Aset eksternal tervalidasi",
};
const mediaStyles: Record<VideoMediaStatus, string> = {
  PENDING: "bg-[#F9FAFB] text-[#475569]",
  PROCESSING: "bg-[#F59E0B]/15 text-[#854D0E]",
  READY: "bg-[#0D9488]/10 text-[#0D9488]",
  FAILED: "border border-[#F59E0B] bg-white text-[#854D0E]",
  NOT_REQUIRED: "bg-[#80CBC4]/30 text-[#0F172A]",
};

function isScenario(value: string | null): value is Scenario {
  return value !== null && [
    "anonymous",
    "free",
    "access-unavailable",
    "quota-exhausted",
    "provider-unavailable",
    "premium",
    "content-manager",
    "reviewer",
  ].includes(value);
}

function isVideoStatus(value: unknown): value is EducationVideoVersionStatus {
  return typeof value === "string" && value in statusLabels;
}

function isMediaStatus(value: unknown): value is VideoMediaStatus {
  return typeof value === "string" && value in mediaLabels;
}

function isVideoList(value: unknown): value is EducationVideo[] {
  return Array.isArray(value) && value.every((video) =>
    typeof video?.id === "string" &&
    typeof video?.videoCode === "string" &&
    typeof video?.slug === "string" &&
    typeof video?.ownerName === "string" &&
    typeof video?.archived === "boolean" &&
    Array.isArray(video?.versions) &&
    video.versions.length > 0 &&
    video.versions.every((version: EducationVideoVersion) =>
      Number.isInteger(version.versionNumber) &&
      isVideoStatus(version.status) &&
      isMediaStatus(version.mediaStatus) &&
      typeof version.title === "string" &&
      typeof version.excerpt === "string" &&
      [1, 2, 3].includes(version.level) &&
      typeof version.topicCode === "string" &&
      Array.isArray(version.sources) &&
      Array.isArray(version.textTracks),
    ),
  );
}

function currentVersion(video: EducationVideo) {
  return [...video.versions].sort((a, b) => b.versionNumber - a.versionNumber)[0];
}

function publishedVersion(video: EducationVideo) {
  return video.versions.find((version) => version.status === "PUBLISHED");
}

function topicName(code: string) {
  return educationTopics.find((topic) => topic.code === code)?.name ?? "Topik lain";
}

function formatDuration(seconds: number | undefined) {
  if (seconds === undefined || !Number.isFinite(seconds)) return "—";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

function formatDate(value: string | undefined) {
  if (!value) return "Belum diterbitkan";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function defaultEditorValues(version?: EducationVideoVersion): EditorValues {
  const source = version?.sources[0];
  const subtitleTrack = version?.textTracks.find(
    (track) => track.type === "SUBTITLE" || track.type === "CAPTION",
  );
  return {
    title: version?.title ?? "",
    excerpt: version?.excerpt ?? "",
    topicCode: version?.topicCode ?? educationTopics.find((topic) => topic.active)?.code ?? "dasar",
    level: version?.level ?? 1,
    hasExternalMedia: version?.hasExternalMedia ?? false,
    sourceTitle: source?.title ?? "",
    sourceUrl: source?.url ?? "",
    rightsReference: source?.rightsReference ?? "",
    sourceVerified: source?.verified ?? false,
    subtitleCues: subtitleTrack?.cues
      .map((cue) => `${formatDuration(cue.timeSeconds)} | ${cue.text}`)
      .join("\n") ?? "",
    isSponsored: version?.isSponsored ?? false,
    sponsorName: version?.sponsorName ?? "Mitra Edukasi",
    sponsorDisclosureReference: version?.sponsorDisclosureReference ?? "",
    sponsorDisclosureApproved: version?.sponsorDisclosureApproved ?? false,
  };
}

function parseSubtitleCues(value: string) {
  const lines = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const cues: { timeSeconds: number; text: string }[] = [];
  let previousTime = -1;

  for (const line of lines) {
    const match = line.match(/^(\d{1,3}):([0-5]\d)\s*\|\s*(.+)$/);
    if (!match) {
      return { cues: [], error: "Gunakan format satu baris per caption: mm:ss | teks." };
    }
    const timeSeconds = Number(match[1]) * 60 + Number(match[2]);
    const text = match[3].trim();
    if (timeSeconds <= previousTime || !text) {
      return { cues: [], error: "Waktu caption harus berurutan dan teksnya tidak boleh kosong." };
    }
    cues.push({ timeSeconds, text });
    previousTime = timeSeconds;
  }
  return { cues, error: null };
}

function Badge({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${className}`}>
      {children}
    </span>
  );
}

function VideoPoster({
  level,
  duration,
  className = "",
  showPlayBadge = true,
}: {
  level: EducationLevel;
  duration?: number;
  className?: string;
  showPlayBadge?: boolean;
}) {
  const backgrounds: Record<EducationLevel, string> = {
    1: "from-[#0D9488] to-[#80CBC4]",
    2: "from-[#0F172A] to-[#0D9488]",
    3: "from-[#0F172A] to-[#475569]",
  };
  return (
    <div className={`relative grid aspect-video place-items-center overflow-hidden bg-gradient-to-br ${backgrounds[level]} ${className}`}>
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border border-white/20" />
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/15" />
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
      {showPlayBadge && (
        <span className="grid h-12 w-12 place-items-center rounded-full bg-white/90 text-[#0F172A]">
          <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
        </span>
      )}
      {duration && (
        <span className="tabular-nums absolute bottom-2 right-2 rounded-md bg-[#0F172A]/85 px-2 py-1 text-xs text-white">
          {formatDuration(duration)}
        </span>
      )}
    </div>
  );
}

export function EducationVideoManagementPage({
  view,
  slug,
}: {
  view: PageView;
  slug?: string;
}) {
  const isPrototype = isPrototypeMode();
  const auth = useAuthSession();
  const router = useRouter();
  const hasManualScenarioOverrideRef = useRef(false);
  const [videos, setVideos] = useState<EducationVideo[]>(() => createDemoVideos());
  const [scenario, setScenario] = useState<Scenario>("anonymous");
  const [liveAccess, setLiveAccess] = useState<EducationAccessContextDTO | null>(null);
  const [accessError, setAccessError] = useState(false);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [topicFilter, setTopicFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState<EducationLevel | 0>(0);
  const [learningPathOnly, setLearningPathOnly] = useState(false);
  const [editorialFilter, setEditorialFilter] = useState("all");
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [editorError, setEditorError] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [reviewRubrics, setReviewRubrics] = useState([false, false, false, false]);
  const [toast, setToast] = useState("");
  const [auditEntries, setAuditEntries] = useState<string[]>([]);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [playbackEvents, setPlaybackEvents] = useState<PlaybackEvent[]>([]);
  const [hasStartedPlayback, setHasStartedPlayback] = useState(false);
  const [previewFinished, setPreviewFinished] = useState(false);
  const playbackEventId = useRef(0);
  const lastProgressMark = useRef(0);

  const syncAccessContext = useCallback(async () => {
    try {
      const res = await fetch("/api/education/videos", { cache: "no-store" });
      if (!res.ok) {
        setAccessError(true);
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        accessContext?: EducationAccessContextDTO;
      };
      if (data?.ok && data.accessContext) {
        setLiveAccess(data.accessContext);
        setAccessError(false);
      } else {
        setAccessError(true);
      }
    } catch {
      setAccessError(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const rawSession = window.sessionStorage.getItem(SESSION_KEY);
        let signedIn = false;
        if (rawSession) {
          const session: unknown = JSON.parse(rawSession);
          if (
            session &&
            typeof session === "object" &&
            "expiresAt" in session &&
            typeof session.expiresAt === "number"
          ) {
            signedIn = session.expiresAt > Date.now();
          }
        }

        const savedScenario = window.sessionStorage.getItem(SCENARIO_KEY);
        if (isPrototype && isScenario(savedScenario)) {
          setScenario(savedScenario);
        } else {
          setScenario(signedIn ? "free" : "anonymous");
        }

        const savedVideos = window.sessionStorage.getItem(VIDEOS_KEY);
        if (savedVideos) {
          const parsed: unknown = JSON.parse(savedVideos);
          if (!isVideoList(parsed)) throw new Error("Struktur data demo video tidak sesuai.");
          setVideos(parsed);
        }
      } catch (error) {
        setStorageError(
          error instanceof Error
            ? `Data video demo tidak dapat dimuat: ${error.message}`
            : "Data video demo tidak dapat dimuat.",
        );
        setVideos(createDemoVideos());
      }

      await syncAccessContext();
      if (!cancelled) {
        setReady(true);
      }
    };

    void init();

    const handleFocus = () => {
      void syncAccessContext();
    };
    window.addEventListener("focus", handleFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleFocus);
    };
  }, [isPrototype, syncAccessContext]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.sessionStorage.setItem(VIDEOS_KEY, JSON.stringify(videos));
    } catch {
      setStorageError("Perubahan belum tersimpan di sesi browser ini. Periksa ruang penyimpanan browser.");
    }
  }, [ready, videos]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!dialog) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDialog(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [dialog]);

  const usePrototypeOverride = isPrototype && hasManualScenarioOverrideRef.current;
  const isLoggedIn = usePrototypeOverride
    ? scenario !== "anonymous"
    : Boolean(liveAccess?.authenticated || auth.authenticated);
  const isStaff = usePrototypeOverride
    ? scenario === "content-manager" || scenario === "reviewer"
    : auth.isStaff;
  const isContentManager = usePrototypeOverride
    ? scenario === "content-manager"
    : auth.user?.role === "CONTENT_MANAGER" || auth.user?.role === "ADMIN";
  const isReviewer = usePrototypeOverride
    ? scenario === "reviewer"
    : auth.user?.role === "REVIEWER" || auth.user?.role === "ADMIN";
  const effectivePackageCode = usePrototypeOverride
    ? (scenario === "premium" ? "PREMIUM" : "FREE")
    : (liveAccess?.packageCode ?? "FREE");
  const effectivePackageName = usePrototypeOverride
    ? (scenario === "premium" ? "Premium" : "Free")
    : (liveAccess?.packageName ?? "Free");
  const isPaidActive = usePrototypeOverride
    ? scenario === "premium"
    : Boolean(liveAccess?.isPaidActive);
  const isLevel2Unlimited = usePrototypeOverride
    ? scenario === "premium"
    : Boolean(liveAccess?.level2Unlimited);
  const isPremium = usePrototypeOverride
    ? scenario === "premium"
    : Boolean(liveAccess?.isPaidActive && liveAccess?.packageCode === "PREMIUM");
  const isPlusActive =
    !usePrototypeOverride &&
    Boolean(liveAccess?.isPaidActive && liveAccess?.packageCode === "PLUS");
  const plusCreditsRemaining = liveAccess?.plusCreditsRemaining ?? 0;
  const staffRoleLabel = usePrototypeOverride
    ? (scenario === "content-manager" ? "Content Manager" : "Reviewer")
    : auth.user?.role === "ADMIN"
      ? "Admin"
      : auth.user?.role === "CONTENT_MANAGER"
        ? "Content Manager"
        : auth.user?.role === "REVIEWER"
          ? "Reviewer"
          : "Staf";
  const headerBadgeLabel = isStaff
    ? isPaidActive
      ? `${staffRoleLabel} · ${effectivePackageName}`
      : staffRoleLabel
    : effectivePackageName;
  const visibleTopics = educationTopics.filter((topic: EducationTopic) => topic.active);
  const activeVideo = view === "detail"
    ? videos.find((video) => video.slug === slug && !video.archived)
    : undefined;
  const activeVersion = activeVideo ? publishedVersion(activeVideo) : undefined;
  const activeAccess = activeVersion
    ? getAccessDecision(activeVersion.level, activeVideo)
    : undefined;
  const activePreviewLimit = activeAccess === "preview" ? PREVIEW_SECONDS : activeVersion?.durationSeconds ?? 0;
  const activeTextTrack = activeVersion?.textTracks.find(
    (track) => track.status === "PUBLISHED" && (track.type === "SUBTITLE" || track.type === "CAPTION"),
  );
  const processingKey = videos
    .filter((video) => !video.archived)
    .map((video) => `${video.id}:${currentVersion(video).versionNumber}:${currentVersion(video).mediaStatus}`)
    .filter((entry) => entry.endsWith(":PROCESSING"))
    .join(",");

  useEffect(() => {
    if (!processingKey) return;
    const processingIds = processingKey.split(",").map((entry) => entry.split(":")[0]);
    const updateProgress = window.setTimeout(() => {
      setVideos((items) => items.map((video) => {
        if (!processingIds.includes(video.id)) return video;
        const version = currentVersion(video);
        if (version.mediaStatus !== "PROCESSING") return video;
        return {
          ...video,
          versions: video.versions.map((item) => item.versionNumber === version.versionNumber
            ? { ...item, processingProgress: 70 }
            : item),
        };
      }));
    }, 650);
    const completeProcessing = window.setTimeout(() => {
      setVideos((items) => items.map((video) => {
        if (!processingIds.includes(video.id)) return video;
        const version = currentVersion(video);
        if (version.mediaStatus !== "PROCESSING") return video;
        return {
          ...video,
          versions: video.versions.map((item) => item.versionNumber === version.versionNumber
            ? {
              ...item,
              mediaStatus: "READY",
              processingProgress: 100,
              durationSeconds: item.durationSeconds ?? 300,
            }
            : item),
        };
      }));
      setAuditEntries((entries) => [
        ...processingIds.map((id) => `${formatTime()} · Pemrosesan aset selesai · ${id} · sistem`),
        ...entries,
      ].slice(0, 8));
      if (view === "editorial" || isPrototype) {
        setToast("Pemrosesan selesai. Aset berstatus siap tayang.");
      }
    }, 1900);
    return () => {
      window.clearTimeout(updateProgress);
      window.clearTimeout(completeProcessing);
    };
  }, [processingKey]);

  useEffect(() => {
    if (!isPlaying || !activeVersion || !activePreviewLimit) return;
    const interval = window.setInterval(() => {
      setPlaybackPosition((position) => Math.min(activePreviewLimit, position + playbackSpeed * 1.5));
    }, 250);
    return () => window.clearInterval(interval);
  }, [activePreviewLimit, activeVersion, isPlaying, playbackSpeed]);

  useEffect(() => {
    if (!isPlaying || playbackPosition <= 0) return;
    const mark = Math.floor(playbackPosition / 30);
    if (mark > lastProgressMark.current) {
      lastProgressMark.current = mark;
      recordPlaybackEvent("VIDEO_PROGRESS", playbackPosition);
    }
    if (playbackPosition >= activePreviewLimit) {
      setIsPlaying(false);
      setPreviewFinished(activeAccess === "preview");
      recordPlaybackEvent("VIDEO_PLAYBACK_ENDED", playbackPosition);
    }
  }, [activeAccess, activePreviewLimit, isPlaying, playbackPosition]);

  const publishedVideos = useMemo(
    () => videos.filter((video) => !video.archived && publishedVersion(video)?.mediaStatus === "READY"),
    [videos],
  );
  const filteredVideos = useMemo(
    () => publishedVideos.filter((video) => {
      const version = publishedVersion(video);
      if (!version) return false;
      if (topicFilter !== "all" && version.topicCode !== topicFilter) return false;
      if (levelFilter > 0 && version.level !== levelFilter) return false;
      if (learningPathOnly && (!isLoggedIn || !isLearningPathVideo(video))) return false;
      return true;
    }),
    [isLoggedIn, learningPathOnly, levelFilter, publishedVideos, topicFilter],
  );
  const selectedVideoForDialog = dialog && "videoId" in dialog
    ? videos.find((video) => video.id === dialog.videoId)
    : undefined;

  function getLevel3UnlockReason(video: EducationVideo): Level3UnlockReason {
    if (usePrototypeOverride) {
      return scenario === "premium" ? "premium" : null;
    }
    return resolveLevel3UnlockReason(liveAccess, { slug: video.slug });
  }

  function getAccessDecision(level: EducationLevel, video?: EducationVideo): AccessDecision {
    if (usePrototypeOverride && scenario === "provider-unavailable") return "provider";
    if (level === 1) return "full";
    if (!isLoggedIn) return "login";
    if (
      (usePrototypeOverride && scenario === "access-unavailable") ||
      (!usePrototypeOverride && accessError)
    ) {
      return "unverified";
    }
    if (level === 2) {
      if (isLevel2Unlimited) return "full";
      if (
        (usePrototypeOverride && scenario === "quota-exhausted") ||
        (!usePrototypeOverride &&
          liveAccess?.level2Quota &&
          !liveAccess.level2Quota.unlimited &&
          liveAccess.level2Quota.remaining === 0)
      ) {
        return "quota";
      }
      return "full";
    }
    if (video && getLevel3UnlockReason(video) !== null) return "full";
    return isPremium ? "full" : "preview";
  }

  function recordAudit(videoCode: string, action: string) {
    setAuditEntries((entries) => [`${formatTime()} · ${action} · ${videoCode}`, ...entries].slice(0, 8));
  }

  function recordPlaybackEvent(name: PlaybackEvent["name"], position: number) {
    playbackEventId.current += 1;
    setPlaybackEvents((events) => [{
      id: playbackEventId.current,
      name,
      position,
      time: formatTime(),
    }, ...events].slice(0, 8));
  }

  function changeScenario(nextScenario: Scenario) {
    hasManualScenarioOverrideRef.current = true;
    setScenario(nextScenario);
    setTopicFilter("all");
    setLevelFilter(0);
    setLearningPathOnly(false);
    try {
      window.sessionStorage.setItem(SCENARIO_KEY, nextScenario);
    } catch {
      setStorageError("Skenario demo tidak dapat disimpan di sesi browser ini.");
    }
  }

  function resetDemoVideos() {
    try {
      window.sessionStorage.removeItem(VIDEOS_KEY);
      setVideos(createDemoVideos());
      setStorageError("");
      setAuditEntries([]);
      setToast("Data video demo dikembalikan ke contoh awal.");
    } catch {
      setStorageError("Data demo tidak dapat diatur ulang pada sesi browser ini.");
    }
  }

  function openVideo(video: EducationVideo) {
    const version = publishedVersion(video);
    if (!version || version.mediaStatus !== "READY") {
      setToast("Video belum dapat diputar karena versi tayang atau asetnya belum siap.");
      return;
    }
    setPlaybackPosition(0);
    setIsPlaying(false);
    setCaptionsEnabled(false);
    setPlaybackEvents([]);
    setHasStartedPlayback(false);
    setPreviewFinished(false);
    lastProgressMark.current = 0;
    router.push(`/video/${video.slug}`);
  }

  function openEditor(video?: EducationVideo, version?: EducationVideoVersion) {
    if (video && (!version || version.status !== "DRAFT")) {
      setToast("Hanya versi draft yang dapat diubah. Buat revisi untuk konten tayang.");
      return;
    }
    setEditorError("");
    setDialog({
      kind: "editor",
      videoId: video?.id,
      versionNumber: version?.versionNumber,
    });
  }

  function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const excerpt = String(form.get("excerpt") ?? "").trim();
    const topicCode = String(form.get("topicCode") ?? "");
    const level = Number(form.get("level")) as EducationLevel;
    const hasExternalMedia = form.get("hasExternalMedia") === "on";
    const sourceTitle = String(form.get("sourceTitle") ?? "").trim();
    const sourceUrl = String(form.get("sourceUrl") ?? "").trim();
    const rightsReference = String(form.get("rightsReference") ?? "").trim();
    const sourceVerified = form.get("sourceVerified") === "on";
    const subtitleCuesText = String(form.get("subtitleCues") ?? "").trim();
    const isSponsored = form.get("isSponsored") === "on";
    const sponsorName = String(form.get("sponsorName") ?? "").trim();
    const sponsorDisclosureReference = String(form.get("sponsorDisclosureReference") ?? "").trim();
    const sponsorDisclosureApproved = form.get("sponsorDisclosureApproved") === "on";
    let source: EducationVideoSource | undefined;

    if (!title || !excerpt) {
      setEditorError("Judul dan ringkasan wajib diisi.");
      return;
    }
    if (BANNED_CLAIM.test(`${title} ${excerpt}`)) {
      setEditorError("Teks menyiratkan hasil yang pasti. Gunakan deskripsi edukatif tanpa klaim keuntungan.");
      return;
    }
    if (!visibleTopics.some((topic) => topic.code === topicCode)) {
      setEditorError("Pilih topik aktif dari taksonomi Education Center.");
      return;
    }
    if (![1, 2, 3].includes(level)) {
      setEditorError("Pilih level pembelajaran yang valid.");
      return;
    }
    if (hasExternalMedia) {
      if (!sourceTitle || !sourceUrl || !rightsReference) {
        setEditorError("Materi eksternal memerlukan nama sumber, tautan HTTPS, dan referensi hak penggunaan.");
        return;
      }
      try {
        const url = new URL(sourceUrl);
        if (url.protocol !== "https:") throw new Error("HTTPS diperlukan.");
        source = {
          title: sourceTitle,
          url: url.toString(),
          rightsReference,
          verified: sourceVerified,
        };
      } catch {
        setEditorError("Periksa kembali tautan sumber HTTPS dan referensi hak penggunaan.");
        return;
      }
    }
    if (isSponsored && (!sponsorName || !sponsorDisclosureReference || !sponsorDisclosureApproved)) {
      setEditorError("Materi sponsor memerlukan nama sponsor dan referensi disclosure yang disetujui pada skenario demo.");
      return;
    }
    const parsedCues = parseSubtitleCues(subtitleCuesText);
    if (parsedCues.error) {
      setEditorError(parsedCues.error);
      return;
    }

    const now = new Date().toISOString().slice(0, 10);
    const video = dialog?.kind === "editor" && dialog.videoId
      ? videos.find((item) => item.id === dialog.videoId)
      : undefined;
    const existingVersion = video && dialog?.kind === "editor"
      ? video.versions.find((item) => item.versionNumber === dialog.versionNumber)
      : undefined;
    const sources = source ? [source] : [];
    const textTracks: VideoTextTrack[] = parsedCues.cues.length > 0
      ? [{
        id: `subtitle-${video?.id ?? "new"}-${dialog?.kind === "editor" ? dialog.versionNumber ?? "1" : "1"}`,
        type: "SUBTITLE",
        languageCode: "id",
        status: "READY",
        cues: parsedCues.cues,
      }]
      : [];
    if (video && existingVersion) {
      if (existingVersion.status !== "DRAFT") {
        setEditorError("Hanya versi draft yang dapat diubah.");
        return;
      }
      setVideos((items) => items.map((item) => item.id !== video.id ? item : {
        ...item,
        versions: item.versions.map((version) => version.versionNumber !== existingVersion.versionNumber ? version : {
          ...version,
          title,
          excerpt,
          topicCode,
          level,
          hasExternalMedia,
          sources,
          isSponsored,
          sponsorName: isSponsored ? sponsorName : undefined,
          sponsorDisclosureReference: isSponsored ? sponsorDisclosureReference : undefined,
          sponsorDisclosureApproved: isSponsored,
          textTracks,
          updatedAt: now,
        }),
      }));
      recordAudit(video.videoCode, "Draft metadata diperbarui");
      setToast("Draft tersimpan dan belum tampil di katalog.");
    } else {
      const id = `video-${Date.now()}`;
      const baseSlug = slugify(title) || "video-edukasi";
      const existingSlugs = new Set(videos.map((item) => item.slug));
      let slug = baseSlug;
      let suffix = 2;
      while (existingSlugs.has(slug)) {
        slug = `${baseSlug}-${suffix}`;
        suffix += 1;
      }
      const videoCode = `VID-DEMO-${Date.now()}`;
      const newVersion: EducationVideoVersion = {
        versionNumber: 1,
        status: "DRAFT",
        title,
        excerpt,
        topicCode,
        level,
        mediaStatus: "PENDING",
        authorName: "Content Manager",
        updatedAt: now,
        isSponsored,
        sponsorName: isSponsored ? sponsorName : undefined,
        sponsorDisclosureReference: isSponsored ? sponsorDisclosureReference : undefined,
        sponsorDisclosureApproved: isSponsored,
        hasExternalMedia,
        sources,
        textTracks,
      };
      const newVideo: EducationVideo = {
        id,
        videoCode,
        slug,
        ownerName: "Content Manager",
        archived: false,
        versions: [newVersion],
      };
      setVideos((items) => [newVideo, ...items]);
      recordAudit(videoCode, "Video dibuat sebagai draft");
      setToast("Draft tersimpan. Proses aset media sebelum mengajukan review.");
    }
    setDialog(null);
    setEditorError("");
  }

  function submitForReview(video: EducationVideo, version: EducationVideoVersion) {
    if (version.status !== "DRAFT") return;
    if (version.mediaStatus !== "READY" && version.mediaStatus !== "NOT_REQUIRED") {
      setToast("Review belum dapat diajukan: aset media harus berstatus siap.");
      return;
    }
    if (!version.durationSeconds || version.durationSeconds <= 0) {
      setToast("Review belum dapat diajukan: durasi video belum tersedia.");
      return;
    }
    if (BANNED_CLAIM.test(`${version.title} ${version.excerpt}`)) {
      setToast("Pengajuan ditolak karena teks menyiratkan keuntungan pasti.");
      return;
    }
    if (version.hasExternalMedia && !version.sources.some((source) => source.url && source.rightsReference)) {
      setToast("Materi eksternal memerlukan sumber dan referensi hak penggunaan.");
      return;
    }
    if (version.isSponsored && (!version.sponsorDisclosureReference || !version.sponsorDisclosureApproved)) {
      setToast("Review diblokir: disclosure sponsor belum terverifikasi pada skenario demo.");
      return;
    }

    setVideos((items) => items.map((item) => item.id !== video.id ? item : {
      ...item,
      versions: item.versions.map((itemVersion) => itemVersion.versionNumber !== version.versionNumber ? itemVersion : {
        ...itemVersion,
        status: "IN_REVIEW",
        reviewerName: "Reviewer Edukasi",
        updatedAt: new Date().toISOString().slice(0, 10),
      }),
    }));
    recordAudit(video.videoCode, "Versi diajukan untuk review");
    setToast("Versi diajukan ke reviewer.");
  }

  function openReview(video: EducationVideo, version: EducationVideoVersion) {
    setReviewNote("");
    setReviewRubrics([false, false, false, false]);
    setEditorError("");
    setDialog({ kind: "review", videoId: video.id, versionNumber: version.versionNumber });
  }

  function decideReview(approve: boolean) {
    if (dialog?.kind !== "review" || !selectedVideoForDialog) return;
    const version = selectedVideoForDialog.versions.find((item) => item.versionNumber === dialog.versionNumber);
    if (!version || version.status !== "IN_REVIEW") return;
    if (approve && !reviewRubrics.every(Boolean)) {
      setEditorError("Centang keempat rubrik sebelum menyetujui versi.");
      return;
    }
    if (!approve && !reviewNote.trim()) {
      setEditorError("Catatan wajib diisi saat menolak versi.");
      return;
    }
    if (BANNED_CLAIM.test(`${version.title} ${version.excerpt}`)) {
      setEditorError("Versi mengandung klaim hasil pasti dan tidak dapat disetujui.");
      return;
    }

    setVideos((items) => items.map((item) => item.id !== selectedVideoForDialog.id ? item : {
      ...item,
      versions: item.versions.map((itemVersion) => itemVersion.versionNumber !== version.versionNumber ? itemVersion : {
        ...itemVersion,
        status: approve ? "APPROVED" : "REJECTED",
        reviewerName: "Reviewer Edukasi",
        reviewNotes: approve ? undefined : reviewNote.trim(),
        updatedAt: new Date().toISOString().slice(0, 10),
      }),
    }));
    recordAudit(selectedVideoForDialog.videoCode, approve ? "Versi disetujui" : "Versi ditolak");
    setDialog(null);
    setEditorError("");
    setToast(approve ? "Versi disetujui; belum tayang sampai diterbitkan." : "Versi ditolak dengan catatan.");
  }

  function publishVersion(video: EducationVideo, version: EducationVideoVersion) {
    if (version.status !== "APPROVED") return;
    if (version.mediaStatus !== "READY" && version.mediaStatus !== "NOT_REQUIRED") {
      setToast("Publikasi diblokir: aset video belum siap.");
      return;
    }
    if (!version.durationSeconds || version.durationSeconds <= 0) {
      setToast("Publikasi diblokir: durasi belum tersedia.");
      return;
    }
    if (version.isSponsored && (!version.sponsorDisclosureReference || !version.sponsorDisclosureApproved)) {
      setToast("Publikasi diblokir: disclosure sponsor belum disetujui.");
      return;
    }
    if (version.hasExternalMedia && version.sources.some((source) => !source.verified)) {
      setToast("Publikasi diblokir: hak media eksternal harus diverifikasi.");
      return;
    }

    setVideos((items) => items.map((item) => item.id !== video.id ? item : {
      ...item,
      archived: false,
      versions: item.versions.map((itemVersion) => ({
        ...itemVersion,
        status: itemVersion.versionNumber === version.versionNumber
          ? "PUBLISHED"
          : itemVersion.status === "PUBLISHED" ? "SUPERSEDED" : itemVersion.status,
        textTracks: itemVersion.versionNumber === version.versionNumber
          ? itemVersion.textTracks.map((track) => ({
            ...track,
            status: track.status === "READY" ? "PUBLISHED" : track.status,
          }))
          : itemVersion.textTracks,
        publishedAt: itemVersion.versionNumber === version.versionNumber
          ? new Date().toISOString().slice(0, 10)
          : itemVersion.publishedAt,
        updatedAt: itemVersion.versionNumber === version.versionNumber
          ? new Date().toISOString().slice(0, 10)
          : itemVersion.updatedAt,
      })),
    }));
    recordAudit(video.videoCode, `Versi ${version.versionNumber} diterbitkan`);
    setToast("Versi diterbitkan. Versi sebelumnya tersimpan sebagai histori.");
  }

  function createRevision(video: EducationVideo) {
    const sourceVersion = publishedVersion(video) ?? currentVersion(video);
    const nextVersion = Math.max(...video.versions.map((version) => version.versionNumber)) + 1;
    const revision: EducationVideoVersion = {
      ...sourceVersion,
      versionNumber: nextVersion,
      status: "DRAFT",
      durationSeconds: undefined,
      mediaStatus: "PENDING",
      processingProgress: undefined,
      authorName: "Content Manager",
      reviewerName: undefined,
      reviewNotes: undefined,
      publishedAt: undefined,
      updatedAt: new Date().toISOString().slice(0, 10),
      sources: sourceVersion.sources.map((source) => ({ ...source })),
      textTracks: sourceVersion.textTracks.map((track) => ({
        ...track,
        status: track.status === "PUBLISHED" ? "READY" : track.status,
        cues: track.cues.map((cue) => ({ ...cue })),
      })),
    };
    setVideos((items) => items.map((item) => item.id !== video.id ? item : {
      ...item,
      archived: false,
      versions: [...item.versions, revision],
    }));
    recordAudit(video.videoCode, `Draft revisi v${nextVersion} dibuat`);
    setToast(`Versi ${nextVersion} dibuat sebagai draft. Versi yang sedang tayang tidak berubah.`);
  }

  function simulateUpload(video: EducationVideo) {
    const version = currentVersion(video);
    if (version.mediaStatus !== "PENDING" && version.mediaStatus !== "FAILED") {
      setToast("Pemrosesan hanya tersedia untuk aset yang menunggu atau gagal.");
      return;
    }
    setVideos((items) => items.map((item) => item.id !== video.id ? item : {
      ...item,
      versions: item.versions.map((itemVersion) => itemVersion.versionNumber !== version.versionNumber ? itemVersion : {
        ...itemVersion,
        mediaStatus: "PROCESSING",
        processingProgress: 25,
      }),
    }));
    recordAudit(video.videoCode, "Pemrosesan aset dimulai");
    setToast("Pemrosesan media dimulai.");
  }

  function archiveVideo(video: EducationVideo) {
    setVideos((items) => items.map((item) => item.id === video.id ? { ...item, archived: true } : item));
    recordAudit(video.videoCode, "Video diarsipkan");
    setDialog(null);
    setToast("Video diarsipkan. Riwayat dan metadata tetap tersimpan.");
  }

  function startPlayback() {
    if (!activeVersion || (activeAccess !== "full" && activeAccess !== "preview")) return;
    const restarting = previewFinished || playbackPosition >= activePreviewLimit;
    if (restarting) {
      setPlaybackPosition(0);
      setPreviewFinished(false);
      setHasStartedPlayback(false);
      lastProgressMark.current = 0;
    }
    if (!hasStartedPlayback || restarting) {
      setHasStartedPlayback(true);
      recordPlaybackEvent("VIDEO_STARTED", restarting ? 0 : playbackPosition);
    }
    setIsPlaying(true);
  }

  function navigateToCatalog() {
    setIsPlaying(false);
    router.push("/video");
  }

  if (!ready) {
    return (
      <main className="min-h-screen bg-[#F9FAFB] px-4 py-10" aria-label="Memuat Video Edukasi">
        <div className="mx-auto max-w-6xl">
          <div className="h-28 animate-pulse rounded-2xl bg-[#E2E8F0]" />
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((item) => <div key={item} className="h-56 animate-pulse rounded-2xl bg-[#E2E8F0]" />)}
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      <DemoBanner
        label="DATA SIMULASI"
        description="Storage, pemutar, peran, dan hak akses belum terhubung ke layanan produksi."
      >
        <label htmlFor="video-scenario" className="font-semibold text-[#92400E]">Skenario demo:</label>
        <select
          id="video-scenario"
          className="min-h-12 rounded-xl border border-[#F59E0B]/50 bg-white px-3 text-xs font-semibold text-[#0F172A]"
          value={scenario}
          onChange={(event) => changeScenario(event.target.value as Scenario)}
        >
          <option value="anonymous">Pengunjung anonim</option>
          <option value="free">Pengguna Free</option>
          <option value="access-unavailable">Akses belum terverifikasi</option>
          <option value="quota-exhausted">Kuota Level 2 habis</option>
          <option value="provider-unavailable">Provider streaming terganggu</option>
          <option value="premium">Subscriber Premium</option>
          <option value="content-manager">Content Manager</option>
          <option value="reviewer">Reviewer</option>
        </select>
      </DemoBanner>

      <SiteHeader
        ariaLabel="Navigasi Education Center"
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Artikel", href: "/education", icon: BookOpen },
          { label: "Video", href: "/video", onClick: () => setIsPlaying(false), active: view !== "editorial", icon: Video },
          { label: "Level 1", href: "/foundation" },
          { label: "Level 2", href: "/belajar/level-2" },
          { label: "Level 3", href: "/belajar/level-3" },
          ...(isStaff
            ? [
                {
                  label: "Editorial",
                  href: "/video/editorial",
                  active: view === "editorial",
                  icon: Clapperboard,
                },
              ]
            : []),
        ]}
        rightSlot={
          !isLoggedIn ? (
            <button type="button" onClick={() => router.push("/masuk")} className="min-h-12 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E]">
              Masuk
            </button>
          ) : (
            <span
              className={`hidden rounded-full border px-3 py-1.5 text-xs font-semibold sm:inline-flex ${
                isPaidActive
                  ? "border-[#0D9488]/30 bg-[#0D9488]/10 text-[#0D9488]"
                  : "border-[#E2E8F0] bg-[#F9FAFB] text-[#475569]"
              }`}
              data-package-code={effectivePackageCode}
            >
              {headerBadgeLabel}
            </span>
          )
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6">
        {storageError && (
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#F59E0B]/50 bg-[#FFF9ED] p-4 text-sm" role="alert">
            <p className="flex items-start gap-2"><CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" />{storageError}</p>
            <button type="button" onClick={resetDemoVideos} className="min-h-12 rounded-lg border border-[#F59E0B]/50 px-3 font-semibold">Atur ulang data demo</button>
          </div>
        )}

        {view === "catalog" && renderCatalog()}
        {view === "detail" && renderDetail()}
        {view === "editorial" && renderEditorial()}
      </main>

      <ComplianceFooter />

      {dialog && renderDialog()}
      {toast && (
        <div className="fixed bottom-4 left-4 right-4 z-[60] mx-auto max-w-xl rounded-xl bg-[#0F172A] px-4 py-3 text-sm text-white shadow-xl" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );

  function renderCatalog() {
    const topicCount = (code: string) => publishedVideos.filter((video) => {
      const version = publishedVersion(video);
      return version && (code === "all" || version.topicCode === code);
    }).length;
    const topics = [{ code: "all", name: "Semua topik" }, ...visibleTopics];

    return (
      <>
        <section className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-6 md:p-8">
          <div className="pointer-events-none absolute -right-8 -top-20 h-72 w-72 rounded-full border border-[#0D9488]/10" />
          <div className="pointer-events-none absolute -right-2 -top-14 h-60 w-60 rounded-full border border-[#0D9488]/10" />
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0D9488]">Pusat Edukasi OrcaPedia</p>
          <h1 className="mt-2 font-heading text-[28px] font-bold leading-tight md:text-4xl">Video Edukasi</h1>
          <p className="relative mt-3 max-w-2xl text-sm leading-6 text-[#475569] md:text-base">
            Belajar reksa dana lewat video singkat. Pilih topik dan level, lalu lanjutkan belajar sesuai ritme Anda.
          </p>
        </section>

        {!isLoggedIn ? (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm leading-6">
            <Info className="h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
            <p className="flex-1">Anda sedang melihat katalog umum. Masuk untuk menyimpan posisi tontonan dan memeriksa hak akses. Video Level 1 tersedia gratis.</p>
            <button type="button" onClick={() => router.push("/masuk")} className="inline-flex min-h-12 items-center rounded-xl border border-[#0D9488] px-3.5 text-sm font-semibold text-[#0D9488] hover:bg-[#0D9488]/10">Masuk</button>
          </div>
        ) : scenario === "provider-unavailable" ? (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#F59E0B]/50 bg-[#FFF9ED] px-4 py-3 text-sm leading-6" role="status">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" />
            <p><strong>Pemutaran video sedang terganggu.</strong> Katalog tetap dapat dijelajahi. Hak akses Anda tidak berubah.</p>
          </div>
        ) : null}

        <section className="mt-5" aria-label="Filter video">
          <div className="flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter topik">
            {topics.map((topic) => (
              <button
                key={topic.code}
                type="button"
                aria-pressed={topicFilter === topic.code}
                onClick={() => setTopicFilter(topic.code)}
                className={`min-h-12 shrink-0 rounded-full border px-4 text-sm font-medium ${topicFilter === topic.code ? "border-[#0F172A] bg-[#0F172A] text-white" : "border-[#E2E8F0] bg-white text-[#475569]"}`}
              >
                {topic.name} <span className="tabular-nums opacity-75">{topicCount(topic.code)}</span>
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <div className="inline-flex overflow-hidden rounded-xl border border-[#E2E8F0] bg-white" role="group" aria-label="Filter level">
              {([0, 1, 2, 3] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  aria-pressed={levelFilter === level}
                  onClick={() => setLevelFilter(level)}
                  className={`min-h-12 border-r border-[#E2E8F0] px-3 text-sm last:border-r-0 ${levelFilter === level ? "bg-[#0D9488] font-semibold text-white" : "text-[#475569] hover:bg-[#F9FAFB]"}`}
                >
                  {level === 0 ? "Semua level" : `Level ${level}`}
                </button>
              ))}
            </div>
            {isLoggedIn && (
              <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 text-sm text-[#475569]">
                <input type="checkbox" checked={learningPathOnly} onChange={(event) => setLearningPathOnly(event.target.checked)} className="h-5 w-5 accent-[#0D9488]" />
                {isPrototype ? "Hanya video dari jalur belajar demo" : "Hanya video di jalur belajar Anda"}
              </label>
            )}
            <span className="ml-auto text-sm text-[#475569]"><span className="tabular-nums">{filteredVideos.length}</span> video</span>
          </div>
        </section>

        {filteredVideos.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
            <VideoOff className="mx-auto h-8 w-8 text-[#475569]" />
            <h2 className="mt-3 font-heading font-bold">Belum ada video untuk filter ini</h2>
            <p className="mt-1 text-sm text-[#475569]">Coba pilih topik atau level lain.</p>
            <button type="button" onClick={() => { setTopicFilter("all"); setLevelFilter(0); setLearningPathOnly(false); }} className="mt-4 min-h-12 font-semibold text-[#0D9488]">Atur ulang filter</button>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVideos.map((video) => {
              const version = publishedVersion(video);
              if (!version) return null;
              const unlockReason = version.level === 3
                ? getLevel3UnlockReason(video)
                : null;
              const accessLabel = version.level === 1
                ? "Gratis"
                : version.level === 2
                  ? isLevel2Unlimited ? "Unlimited" : "Kuota Level 2"
                  : unlockReason === "premium"
                    ? "Termasuk Premium"
                    : unlockReason === "purchased"
                      ? "Dimiliki · My Library"
                      : unlockReason === "plus_credit"
                        ? "Terbuka · Kredit Plus"
                        : isPlusActive && plusCreditsRemaining > 0
                          ? "Kredit Plus tersedia · ada preview"
                          : "Berbayar · ada preview";
              const AccessIcon =
                version.level === 1 ||
                (version.level === 2 && isLevel2Unlimited) ||
                (version.level === 3 && unlockReason !== null)
                  ? UnlockKeyhole
                  : version.level === 2
                    ? Timer
                    : LockKeyhole;
              const hasCaptions = version.textTracks.some((track) => track.status === "PUBLISHED" && (track.type === "SUBTITLE" || track.type === "CAPTION"));
              return (
                <article key={video.id} className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white transition-colors hover:border-[#0D9488]">
                  <button type="button" onClick={() => openVideo(video)} aria-label={`Buka video ${version.title}`} className="text-left">
                    <VideoPoster level={version.level} duration={version.durationSeconds} className="w-full" />
                  </button>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={`${levelStyles[version.level]} border-transparent`}>Level {version.level}</Badge>
                      <Badge className="border-[#E2E8F0] bg-[#F9FAFB] text-[#475569]">{topicName(version.topicCode)}</Badge>
                      {isLoggedIn && isLearningPathVideo(video) && (
                        <Badge className="border-transparent bg-[#80CBC4]/30 text-[#0F172A]"><Route className="h-3 w-3" strokeWidth={2} /> {isPrototype ? "Jalur belajar demo" : "Di jalur belajar Anda"}</Badge>
                      )}
                      {version.isSponsored && <Badge className="border-transparent bg-[#F59E0B]/15 text-[#854D0E]">Materi sponsor</Badge>}
                    </div>
                    <h2 className="mt-4 font-heading text-lg font-bold leading-snug">{version.title}</h2>
                    <p className="mt-2 flex-1 text-sm leading-6 text-[#475569]">{version.excerpt}</p>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                      <span className="inline-flex items-center gap-1.5"><AccessIcon className="h-4 w-4" />{accessLabel}</span>
                      <span className="inline-flex items-center gap-2 tabular-nums">
                        {hasCaptions && <span className="inline-flex items-center gap-1" title="Subtitle tersedia"><Captions className="h-3.5 w-3.5" />CC</span>}
                        Diperbarui {formatDate(version.updatedAt)}
                      </span>
                    </div>
                    <button type="button" onClick={() => openVideo(video)} className="mt-4 min-h-12 w-full rounded-xl border border-[#0D9488] font-semibold text-[#0D9488] transition-colors hover:bg-[#0D9488] hover:text-white">
                      Buka video
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <p className="mt-6 max-w-4xl text-xs leading-5 text-[#475569]">
          Label level adalah pengelompokan materi, bukan keputusan hak akses. Hak akses diperiksa saat video diputar. {DEMO_DISCLAIMER}
        </p>
      </>
    );
  }

  function renderDetail() {
    if (!activeVideo || !activeVersion || !activeAccess || activeVersion.mediaStatus !== "READY") {
      return (
        <div className="mx-auto max-w-xl rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
          <VideoOff className="mx-auto h-9 w-9 text-[#475569]" />
          <h1 className="mt-3 font-heading text-xl font-bold">Video tidak tersedia</h1>
          <p className="mt-2 text-sm leading-6 text-[#475569]">Video ini belum diterbitkan atau aset medianya belum siap.</p>
          <button type="button" onClick={navigateToCatalog} className="mt-4 min-h-12 font-semibold text-[#0D9488]">Kembali ke Video Edukasi</button>
        </div>
      );
    }

    const canPlay = activeAccess === "full" || activeAccess === "preview";
    const trackCues = activeTextTrack?.cues ?? [];
    const cue = trackCues.filter((item) => item.timeSeconds <= playbackPosition).at(-1);
    const accessGate = activeAccess === "login"
      ? {
        icon: <UserRound className="mx-auto h-8 w-8 text-[#80CBC4]" />,
        title: "Masuk untuk menonton",
        body: "Video Level 2 dan 3 memerlukan akun. Materi Level 1 tetap gratis.",
        action: <button type="button" onClick={() => router.push("/masuk")} className="mt-4 min-h-12 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">Masuk atau daftar</button>,
      }
      : activeAccess === "unverified"
        ? {
          icon: <ShieldAlert className="mx-auto h-8 w-8 text-[#F59E0B]" strokeWidth={2} />,
          title: "Akses belum dapat diverifikasi",
          body: "Demi keamanan, video tidak diputar sampai layanan akses mengonfirmasi hak Anda. Tidak ada stream yang diberikan.",
          action: (
            <button
              type="button"
              onClick={() => {
                if (usePrototypeOverride) {
                  setToast("Layanan entitlement belum tersedia pada skenario demo; konten tetap terkunci.");
                } else {
                  void syncAccessContext();
                }
              }}
              className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl bg-white/15 px-4 text-sm font-semibold"
            >
              <RefreshCw className="h-4 w-4" strokeWidth={2} /> Coba lagi
            </button>
          ),
        }
        : activeAccess === "provider"
          ? {
            icon: <CircleAlert className="mx-auto h-8 w-8 text-[#F59E0B]" />,
            title: "Video belum bisa diputar",
            body: "Layanan pemutaran sedang terganggu. Hak akses Anda tidak berubah. Tidak ada URL alternatif yang tidak terlindungi.",
            action: <button type="button" onClick={() => setToast("Provider demo masih tidak tersedia. Hak akses tidak berubah.")} className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl bg-white/15 px-4 text-sm font-semibold"><RefreshCw className="h-4 w-4" /> Coba lagi</button>,
          }
          : activeAccess === "quota"
            ? {
              icon: <Clock3 className="mx-auto h-8 w-8 text-[#F59E0B]" />,
              title: "Kuota Level 2 demo telah habis",
              body: "Isi video tetap terkunci. Kuota dan waktu reset mengikuti status langganan Anda.",
              action: <button type="button" onClick={navigateToCatalog} className="mt-4 min-h-12 rounded-xl bg-white/15 px-4 text-sm font-semibold">Kembali ke katalog</button>,
            }
            : null;
    const showPreviewEnd = activeAccess === "preview" && previewFinished;
    const sponsorReferenceVisible = activeVersion.isSponsored &&
      activeVersion.sponsorDisclosureReference &&
      activeVersion.sponsorDisclosureApproved;

    return (
      <>
        <button type="button" onClick={navigateToCatalog} className="mb-4 inline-flex min-h-12 items-center gap-2 text-sm font-medium text-[#475569] hover:text-[#0D9488]">
          <ArrowLeft className="h-4 w-4" /> Video Edukasi
        </button>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#0F172A]">
              <div className="relative aspect-video" aria-label="Pemutar video demo">
                <VideoPoster level={activeVersion.level} showPlayBadge={false} className="absolute inset-0 h-full w-full" />
                <div className="absolute inset-0 grid place-items-center bg-[#0F172A]/15 p-4 text-center text-white">
                  {accessGate ? (
                    <div className="max-w-md rounded-2xl bg-[#0F172A]/90 p-5" role="alert">
                      {accessGate.icon}
                      <h2 className="mt-3 font-heading text-lg font-semibold">{accessGate.title}</h2>
                      <p className="mt-2 text-sm leading-6 text-white/80">{accessGate.body}</p>
                      {accessGate.action}
                    </div>
                  ) : showPreviewEnd ? (
                    <div className="max-w-md rounded-2xl bg-[#0F172A]/90 p-5" role="status">
                      <LockKeyhole className="mx-auto h-8 w-8 text-[#F59E0B]" strokeWidth={2} />
                      <h2 className="mt-3 font-heading text-lg font-semibold">Preview selesai</h2>
                      <p className="mt-2 text-sm leading-6 text-white/80">
                        {isPlusActive && plusCreditsRemaining > 0
                          ? `Video penuh memerlukan penukaran kredit Plus (${plusCreditsRemaining} tersisa), pembelian satuan, atau paket Premium.`
                          : "Video penuh memerlukan pembelian konten, penukaran kredit Plus, atau paket Premium."}
                      </p>
                      <div className="mt-4 flex flex-wrap justify-center gap-2">
                        <button type="button" onClick={() => router.push("/belajar/level-3")} className="min-h-12 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">
                          {isPlusActive && plusCreditsRemaining > 0 ? "Tukar kredit" : "Buka Level 3"}
                        </button>
                        <button type="button" onClick={() => router.push("/paket")} className="min-h-12 rounded-xl bg-white/15 px-4 text-sm font-semibold text-white">
                          {isPrototype ? "Lihat paket (demo)" : "Lihat paket"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="max-w-md">
                      {captionsEnabled && cue && (
                        <p className="mb-4 rounded-md bg-[#0F172A]/90 px-3 py-2 text-sm">{cue.text}</p>
                      )}
                      <button
                        type="button"
                        aria-label={isPlaying ? "Jeda video demo" : "Putar video demo"}
                        onClick={() => isPlaying ? setIsPlaying(false) : startPlayback()}
                        className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white text-[#0F172A]"
                      >
                        {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="ml-0.5 h-6 w-6 fill-current" />}
                      </button>
                      <p className="mt-3 text-sm font-semibold">Pemutar demo — video streaming belum terhubung</p>
                      {canPlay && (
                        <p className="mt-1 text-xs text-white/75">Waktu simulasi dipercepat; tidak ada berkas atau stream yang dikirim.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
              {canPlay && (
                <div className="flex min-h-14 items-center gap-3 bg-[#0F172A] px-3 py-2 text-sm text-white">
                  <button type="button" aria-label={isPlaying ? "Jeda" : "Putar"} onClick={() => isPlaying ? setIsPlaying(false) : startPlayback()} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#0D9488]">
                    {isPlaying ? <Pause className="h-4 w-4" strokeWidth={2} /> : <Play className="ml-0.5 h-4 w-4 fill-current" strokeWidth={2} />}
                  </button>
                  <span className="w-[92px] shrink-0 text-xs tabular-nums">{formatDuration(playbackPosition)} / {formatDuration(activePreviewLimit)}</span>
                  <input
                    type="range"
                    min={0}
                    max={activePreviewLimit}
                    step={1}
                    value={Math.min(playbackPosition, activePreviewLimit)}
                    onChange={(event) => setPlaybackPosition(Math.min(Number(event.target.value), activePreviewLimit))}
                    aria-label="Posisi video"
                    className="min-h-12 min-w-0 flex-1 accent-[#0D9488]"
                  />
                  {activeTextTrack && (
                    <button type="button" aria-pressed={captionsEnabled} onClick={() => setCaptionsEnabled((value) => !value)} className={`min-h-12 min-w-12 rounded-xl border px-3 text-xs font-semibold ${captionsEnabled ? "bg-white/20" : "border-white/30"}`}>
                      CC
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPlaybackSpeed((speed) => speed === 1 ? 1.25 : speed === 1.25 ? 1.5 : 1)}
                    className="min-h-12 min-w-12 rounded-xl border border-white/30 px-3 text-xs font-semibold tabular-nums"
                    aria-label={`Kecepatan pemutaran ${playbackSpeed} kali`}
                  >
                    {playbackSpeed}×
                  </button>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <Badge className={`${levelStyles[activeVersion.level]} border-transparent`}>Level {activeVersion.level}</Badge>
              <Badge className="border-[#E2E8F0] bg-white text-[#475569]">{topicName(activeVersion.topicCode)}</Badge>
              <Badge className="border-transparent bg-[#F9FAFB] text-[#475569]">
                {activeVersion.level === 1 ? "Gratis" : activeVersion.level === 2 ? "Kuota gratis atau paket berbayar" : "Preview atau hak akses Premium"}
              </Badge>
            </div>
            <h1 className="mt-3 font-heading text-[28px] font-bold leading-tight md:text-4xl">{activeVersion.title}</h1>
            <p className="mt-2 text-sm leading-6 tabular-nums text-[#475569]">
              Oleh {activeVersion.authorName} · Terbit {formatDate(activeVersion.publishedAt)} · Diperbarui {formatDate(activeVersion.updatedAt)} · Durasi {formatDuration(activeVersion.durationSeconds)} · Versi {activeVersion.versionNumber}
            </p>

            {sponsorReferenceVisible && (
              <div className="mt-5 rounded-xl border border-[#F59E0B]/40 bg-[#FFF9ED] p-4 text-sm leading-6 text-[#475569]">
                <strong className="text-[#854D0E]">Materi sponsor.</strong> Video ini didukung oleh {activeVersion.sponsorName}. Dukungan sponsor tidak memengaruhi isi edukasi atau urutan katalog.
                <span className="ml-1">Referensi disclosure: <span className="tabular-nums">{activeVersion.sponsorDisclosureReference}</span>.</span>
              </div>
            )}
            {activeAccess === "full" && activeVersion.level === 2 && !isLevel2Unlimited && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#0D9488]/20 bg-[#0D9488]/5 p-4 text-sm leading-6">
                <Timer className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
                <p>
                  {!usePrototypeOverride && liveAccess?.level2Quota && !liveAccess.level2Quota.unlimited ? (
                    <>
                      Sisa kuota Level 2 Anda: <strong className="tabular-nums">{liveAccess.level2Quota.remaining ?? 0} dari {liveAccess.level2Quota.limit} unit</strong>. Tingkatkan ke paket berbayar untuk akses tanpa batas.
                    </>
                  ) : (
                    <>
                      Video ini mewakili satu unit Level 2 pada skenario demo. Pembukaan video ini tidak mengurangi kuota.
                    </>
                  )}
                </p>
              </div>
            )}
            {activeAccess === "preview" && (
              <div className="mt-5 rounded-xl border border-[#F59E0B]/40 bg-[#FFF9ED] p-4 text-sm leading-6">
                <div className="flex items-start gap-3">
                  <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-[#854D0E]" />
                  <p>
                    Preview dibatasi hingga {PREVIEW_SECONDS} detik. Untuk menonton
                    seluruh durasi video ini, buka materi melalui paket Premium
                    atau pembelian satuan di Kurikulum Level 3.
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 pl-8">
                  <Link
                    href="/paket"
                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-xs font-semibold text-white hover:bg-[#0F766E]"
                  >
                    Lihat Paket Langganan
                  </Link>
                  <Link
                    href="/belajar/level-3"
                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                  >
                    Buka Kurikulum Level 3
                  </Link>
                </div>
              </div>
            )}
            <p className="mt-5 max-w-[68ch] text-base leading-7 text-[#1E293B]">{activeVersion.excerpt}</p>
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E2E8F0] bg-white p-4 text-sm leading-6 text-[#475569]">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
              <p>
                {isPrototype ? (
                  "Posisi tontonan dan penyelesaian belajar tidak disimpan di halaman pustaka video prototipe ini."
                ) : (
                  <>
                    Pustaka ini menampilkan koleksi video edukasi secara mandiri. Untuk belajar terstruktur beserta artikel, kuis, dan pencatatan progres unit, buka halaman{" "}
                    <Link href="/foundation" className="font-semibold text-[#0D9488] underline hover:text-[#0F766E]">
                      Kurikulum Level 1–3
                    </Link>
                    .
                  </>
                )}
              </p>
            </div>

            {(activeAccess === "full" || activeAccess === "preview") && (
              <section className="mt-7" aria-labelledby="video-transcript-heading">
                <h2 id="video-transcript-heading" className="font-heading text-lg font-bold">Transkrip</h2>
                {activeTextTrack ? (
                  <ol className="mt-3 space-y-3 text-sm leading-6">
                    {activeTextTrack.cues
                      .filter((item) => activeAccess !== "preview" || item.timeSeconds < PREVIEW_SECONDS)
                      .map((item) => (
                        <li key={`${item.timeSeconds}-${item.text}`} className="flex gap-3">
                          <span className="w-12 shrink-0 pt-0.5 text-xs tabular-nums text-[#475569]">{formatDuration(item.timeSeconds)}</span>
                          <span>{item.text}</span>
                        </li>
                      ))}
                  </ol>
                ) : (
                  <p className="mt-2 text-sm text-[#475569]">Subtitle dan transkrip belum tersedia untuk video ini.</p>
                )}
              </section>
            )}

            {isPrototype && (
              <section className="mt-7 rounded-2xl border border-[#E2E8F0] bg-white p-4" aria-labelledby="video-events-heading">
                <div className="flex items-center gap-2">
                  <FileClock className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
                  <h2 id="video-events-heading" className="font-heading text-[15px] font-semibold">Aktivitas pemutaran (simulasi event)</h2>
                </div>
                {playbackEvents.length ? (
                  <ul className="mt-3 space-y-1 text-xs text-[#475569]">
                    {playbackEvents.map((event) => <li key={event.id} className="tabular-nums">{event.time} · {event.name} · posisi {formatDuration(event.position)}</li>)}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs leading-5 text-[#475569]">Belum ada aktivitas pemutaran tercatat pada sesi ini.</p>
                )}
              </section>
            )}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 text-sm">
              <h2 className="font-heading font-bold">Tentang video ini</h2>
              <dl className="mt-3 space-y-2 text-[#475569]">
                <div className="flex justify-between gap-3"><dt>Durasi</dt><dd className="tabular-nums text-[#0F172A]">{formatDuration(activeVersion.durationSeconds)}</dd></div>
                <div className="flex justify-between gap-3"><dt>Subtitle</dt><dd className="text-right text-[#0F172A]">{activeTextTrack ? activeTextTrack.languageCode === "id" ? "Bahasa Indonesia" : activeTextTrack.languageCode : "Belum tersedia"}</dd></div>
                <div className="flex justify-between gap-3"><dt>Pemilik</dt><dd className="text-right text-[#0F172A]">{activeVideo.ownerName}</dd></div>
                <div className="flex justify-between gap-3"><dt>Reviewer</dt><dd className="text-right text-[#0F172A]">{activeVersion.reviewerName ?? "Belum ditetapkan"}</dd></div>
                {(view === "editorial" || isPrototype) && (
                  <div className="flex justify-between gap-3"><dt>Status aset</dt><dd className="text-right text-[#0F172A]">{mediaLabels[activeVersion.mediaStatus]}</dd></div>
                )}
                {activeVersion.sources.map((source) => (
                  <div key={source.title} className="border-t border-[#E2E8F0] pt-2">
                    <dt>Sumber</dt>
                    <dd className="mt-1 break-words text-[#0F172A]">
                      {source.url ? <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-1 text-[#0D9488] underline">{source.title}<ExternalLink className="h-3.5 w-3.5" strokeWidth={2} /></a> : source.title}
                      {source.attributionText && <span className="block text-xs text-[#475569]">{source.attributionText}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="flex gap-2 rounded-xl border border-[#E2E8F0] bg-white p-4 text-xs leading-5 text-[#475569]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
              <p>{DEMO_DISCLAIMER}</p>
            </section>
          </aside>
        </div>
      </>
    );
  }

  function renderEditorial() {
    if (!isPrototype && auth.loading) {
      return (
        <div className="mx-auto max-w-xl rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center" aria-label="Memeriksa hak akses">
          <div className="mx-auto h-10 w-10 animate-pulse rounded-full bg-[#80CBC4]/40" />
          <p className="mt-4 text-sm font-semibold text-[#475569]">Memeriksa hak akses...</p>
        </div>
      );
    }

    if (!isStaff) {
      return (
        <div className="mx-auto max-w-xl rounded-2xl border border-[#F59E0B]/50 bg-[#FFF9ED] p-6 text-center" role="alert">
          <LockKeyhole className="mx-auto h-8 w-8 text-[#854D0E]" strokeWidth={2} />
          <h1 className="mt-3 font-heading text-xl font-bold">Editorial hanya untuk peran staf</h1>
          <p className="mt-2 text-sm leading-6 text-[#475569]">
            {isPrototype
              ? "Editorial video hanya tersedia untuk peran Content Manager, Reviewer, atau Admin. Pilih peran staf pada skenario demo untuk meninjau tampilan editorial."
              : "Editorial video hanya tersedia untuk peran Content Manager, Reviewer, atau Admin. Akun Anda saat ini tidak memiliki izin untuk mengakses halaman ini."}
          </p>
          <button type="button" onClick={navigateToCatalog} className="mt-4 min-h-12 font-semibold text-[#0D9488]">Kembali ke Video Edukasi</button>
        </div>
      );
    }

    const filtered = videos.filter((video) => editorialFilter === "all"
      ? true
      : editorialFilter === "ARCHIVED"
        ? video.archived
        : !video.archived && currentVersion(video).status === editorialFilter);
    const filters: [string, string][] = [
      ["all", "Semua"],
      ["DRAFT", "Draft"],
      ["IN_REVIEW", "Dalam review"],
      ["APPROVED", "Disetujui"],
      ["REJECTED", "Ditolak"],
      ["PUBLISHED", "Tayang"],
      ["ARCHIVED", "Arsip"],
    ];

    return (
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-heading text-[28px] font-bold leading-tight md:text-4xl">Editorial Video</h1>
            <p className="mt-1 text-sm leading-6 text-[#475569]">Kelola draft, kesiapan aset, review, publikasi berversi, dan arsip. Perubahan disimpan sementara di sesi browser demo.</p>
          </div>
          {isContentManager && (
            <button type="button" onClick={() => openEditor()} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0D9488] px-4 font-semibold text-white hover:bg-[#0B7F75]">
              <Plus className="h-4 w-4" /> Video baru
            </button>
          )}
        </div>

        <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm leading-6">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
          <p>Anda masuk sebagai <strong>{isContentManager ? "Content Manager" : "Reviewer"}</strong>.</p>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter status video">
          {filters.map(([filter, label]) => {
            const count = videos.filter((video) => filter === "all"
              ? true
              : filter === "ARCHIVED"
                ? video.archived
                : !video.archived && currentVersion(video).status === filter).length;
            return (
              <button key={filter} type="button" aria-pressed={editorialFilter === filter} onClick={() => setEditorialFilter(filter)} className={`min-h-12 shrink-0 rounded-full border px-4 text-sm ${editorialFilter === filter ? "border-[#0F172A] bg-[#0F172A] font-semibold text-white" : "border-[#E2E8F0] bg-white text-[#475569]"}`}>
                {label} <span className="tabular-nums opacity-75">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-2 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#475569]">Tidak ada video pada status ini.</div>
          ) : filtered.map((video) => {
            const latest = currentVersion(video);
            const published = publishedVersion(video);
            return (
              <article key={video.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 md:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={video.archived ? "border-[#E2E8F0] bg-[#F9FAFB] text-[#475569]" : statusStyles[latest.status]}>
                    {video.archived ? "Diarsipkan" : statusLabels[latest.status]}
                  </Badge>
                  {published && latest.status !== "PUBLISHED" && !video.archived && (
                    <Badge className="border-transparent bg-[#0D9488]/10 text-[#0D9488]">v{published.versionNumber} masih tayang</Badge>
                  )}
                  <Badge className={mediaStyles[latest.mediaStatus]}>
                    {latest.mediaStatus === "READY" ? <CheckCircle2 className="h-3.5 w-3.5" /> : latest.mediaStatus === "FAILED" ? <CircleAlert className="h-3.5 w-3.5" /> : <Clock3 className="h-3.5 w-3.5" />}
                    {mediaLabels[latest.mediaStatus]}
                    {latest.mediaStatus === "PROCESSING" && <span className="tabular-nums">{latest.processingProgress ?? 0}%</span>}
                  </Badge>
                  <Badge className={`${levelStyles[latest.level]} border-transparent`}>Level {latest.level}</Badge>
                  {latest.isSponsored && <Badge className="border-transparent bg-[#F59E0B]/15 text-[#854D0E]">Sponsor</Badge>}
                </div>
                <h2 className="mt-3 font-heading text-lg font-bold leading-snug">{latest.title}</h2>
                <p className="mt-1 text-xs leading-5 text-[#475569]">
                  {topicName(latest.topicCode)} · Versi {latest.versionNumber} · Durasi {formatDuration(latest.durationSeconds)} · Subtitle: {latest.textTracks.some((track) => track.status === "PUBLISHED") ? "tersedia" : "belum tersedia"} · Reviewer: {latest.reviewerName ?? "belum ditetapkan"}
                </p>
                {latest.mediaStatus === "PROCESSING" && (
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E2E8F0]" aria-label={`Pemrosesan ${latest.processingProgress ?? 0}%`}>
                    <div className="h-full bg-[#0D9488] transition-all" style={{ width: `${latest.processingProgress ?? 0}%` }} />
                  </div>
                )}
                {latest.status === "APPROVED" && latest.mediaStatus !== "READY" && latest.mediaStatus !== "NOT_REQUIRED" && (
                  <p className="mt-3 rounded-lg border border-[#F59E0B]/40 bg-[#FFF9ED] px-3 py-2 text-sm">Belum dapat diterbitkan: aset media belum siap.</p>
                )}
                {latest.status === "REJECTED" && latest.reviewNotes && (
                  <p className="mt-3 rounded-lg border border-[#F59E0B]/40 bg-[#FFF9ED] px-3 py-2 text-sm"><strong>Catatan reviewer:</strong> {latest.reviewNotes}</p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {isContentManager && latest.status === "DRAFT" && (
                    <>
                      <button type="button" disabled={latest.mediaStatus === "PROCESSING" || latest.mediaStatus === "READY"} onClick={() => simulateUpload(video)} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#0D9488] px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
                        <Upload className="h-4 w-4" /> {latest.mediaStatus === "FAILED" ? "Proses ulang (demo)" : "Simulasikan unggahan"}
                      </button>
                      <button type="button" onClick={() => openEditor(video, latest)} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 text-sm font-semibold hover:bg-[#F9FAFB]">
                        <FileText className="h-4 w-4" /> Edit metadata
                      </button>
                      <button type="button" disabled={latest.mediaStatus !== "READY" && latest.mediaStatus !== "NOT_REQUIRED"} onClick={() => submitForReview(video, latest)} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50">
                        <Send className="h-4 w-4" /> Ajukan review
                      </button>
                    </>
                  )}
                  {isContentManager && latest.status === "APPROVED" && (
                    <button type="button" disabled={latest.mediaStatus !== "READY" && latest.mediaStatus !== "NOT_REQUIRED"} onClick={() => publishVersion(video, latest)} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#0D9488] px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
                      <Check className="h-4 w-4" /> Terbitkan
                    </button>
                  )}
                  {isContentManager && latest.status === "REJECTED" && (
                    <button type="button" onClick={() => createRevision(video)} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#0D9488] px-3 text-sm font-semibold text-white">
                      <RotateCcw className="h-4 w-4" /> Buat revisi
                    </button>
                  )}
                  {isContentManager && latest.status === "PUBLISHED" && !video.archived && (
                    <>
                      <button type="button" onClick={() => createRevision(video)} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 text-sm font-semibold hover:bg-[#F9FAFB]">
                        <Plus className="h-4 w-4" /> Buat revisi
                      </button>
                      <button type="button" onClick={() => setDialog({ kind: "archive", videoId: video.id })} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 text-sm font-semibold hover:bg-[#F9FAFB]">
                        <Archive className="h-4 w-4" /> Arsipkan
                      </button>
                    </>
                  )}
                  {isReviewer && latest.status === "IN_REVIEW" && (
                    <button type="button" onClick={() => openReview(video, latest)} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#0D9488] px-3 text-sm font-semibold text-white">
                      <CheckCircle2 className="h-4 w-4" strokeWidth={2} /> Tinjau versi
                    </button>
                  )}
                  <button type="button" onClick={() => setDialog({ kind: "history", videoId: video.id })} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 text-sm font-semibold hover:bg-[#F9FAFB]">
                    <History className="h-4 w-4" /> Riwayat
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <section className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <h2 className="flex items-center gap-2 font-heading font-semibold"><FileClock className="h-4 w-4 text-[#0D9488]" /> Audit terbaru (simulasi)</h2>
          {auditEntries.length ? (
            <ul className="mt-3 space-y-1 text-sm text-[#475569]">{auditEntries.map((entry, index) => <li key={`${entry}-${index}`}>{entry}</li>)}</ul>
          ) : (
            <p className="mt-2 text-sm text-[#475569]">Belum ada aksi. Audit produksi belum terhubung; signed URL, token playback, dan credential provider tidak disimpan oleh demo.</p>
          )}
        </section>
      </section>
    );
  }

  function renderDialog() {
    const dialogVideo = selectedVideoForDialog;
    const dialogVersion = dialog && "versionNumber" in dialog && dialogVideo
      ? dialogVideo.versions.find((version) => version.versionNumber === dialog.versionNumber)
      : undefined;
    const editorValues = dialog?.kind === "editor"
      ? defaultEditorValues(
        dialog.videoId && dialog.versionNumber
          ? videos.find((video) => video.id === dialog.videoId)?.versions.find((version) => version.versionNumber === dialog.versionNumber)
          : undefined,
      )
      : undefined;

    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-[#0F172A]/60 p-3" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="video-dialog-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl md:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="video-dialog-title" className="font-heading text-xl font-bold">
                {dialog?.kind === "editor" ? dialog.videoId ? "Edit metadata video" : "Video baru" :
                  dialog?.kind === "review" ? `Tinjau versi ${dialogVersion?.versionNumber ?? ""}` :
                    dialog?.kind === "history" ? "Riwayat versi video" : "Arsipkan video?"}
              </h2>
              {dialogVideo && <p className="mt-1 text-sm text-[#475569]">{dialogVersion?.title ?? currentVersion(dialogVideo).title}</p>}
            </div>
            <button type="button" onClick={() => setDialog(null)} aria-label="Tutup dialog" className="grid h-12 w-12 shrink-0 place-items-center rounded-lg hover:bg-[#F9FAFB]"><X className="h-5 w-5" /></button>
          </div>

          {dialog?.kind === "editor" && editorValues && (
            <form key={`${dialog.videoId ?? "new"}-${dialog.versionNumber ?? 0}`} onSubmit={saveDraft} className="mt-4 space-y-4 text-sm">
              <p className="rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-xs leading-5 text-[#475569]">
                Data disimpan hanya pada sesi browser ini. Fitur ini tidak mengunggah berkas, memproses media sungguhan, atau menyimpan data ke database.
              </p>
              <label className="block">
                <span className="font-semibold">Judul</span>
                <input name="title" defaultValue={editorValues.title} maxLength={250} required className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] px-3" />
              </label>
              <label className="block">
                <span className="font-semibold">Ringkasan</span>
                <textarea name="excerpt" defaultValue={editorValues.excerpt} maxLength={600} rows={3} required className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2" />
              </label>
              <label className="block">
                <span className="font-semibold">Subtitle / transkrip</span>
                <textarea
                  name="subtitleCues"
                  defaultValue={editorValues.subtitleCues}
                  rows={4}
                  placeholder={"00:00 | Pembuka video\n01:20 | Pokok pembelajaran"}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2"
                />
                <span className="mt-1 block text-xs leading-5 text-[#475569]">Masukkan satu caption per baris dengan format mm:ss | teks. Ini hanya metadata demo; belum ada file .vtt yang diunggah atau disinkronkan.</span>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold">Topik</span>
                  <select name="topicCode" defaultValue={editorValues.topicCode} className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] bg-white px-3">
                    {visibleTopics.map((topic) => <option key={topic.code} value={topic.code}>{topic.name}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold">Level pembelajaran</span>
                  <select name="level" defaultValue={editorValues.level} className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] bg-white px-3">
                    {[1, 2, 3].map((level) => <option key={level} value={level}>Level {level}</option>)}
                  </select>
                </label>
              </div>
              <section className="rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4">
                <label className="flex min-h-12 items-center gap-2 font-semibold">
                  <input name="hasExternalMedia" type="checkbox" defaultChecked={editorValues.hasExternalMedia} className="h-5 w-5 accent-[#0D9488]" />
                  Video memakai media eksternal
                </label>
                <p className="text-xs leading-5 text-[#475569]">Jika dicentang, sumber HTTPS dan referensi hak penggunaan wajib diisi. Verifikasi aktual dilakukan oleh tim kepatuhan.</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="font-medium">Nama sumber</span>
                    <input name="sourceTitle" defaultValue={editorValues.sourceTitle} maxLength={250} className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] px-3" />
                  </label>
                  <label className="block">
                    <span className="font-medium">Tautan sumber HTTPS</span>
                    <input name="sourceUrl" type="url" defaultValue={editorValues.sourceUrl} maxLength={1500} placeholder="https://" className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] px-3" />
                  </label>
                </div>
                <label className="mt-3 block">
                  <span className="font-medium">Referensi hak penggunaan</span>
                  <input name="rightsReference" defaultValue={editorValues.rightsReference} maxLength={500} className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] px-3" />
                </label>
                <label className="mt-2 flex min-h-12 items-center gap-2 text-xs leading-5 text-[#475569]">
                  <input name="sourceVerified" type="checkbox" defaultChecked={editorValues.sourceVerified} className="h-5 w-5 accent-[#0D9488]" />
                  Hak penggunaan diperiksa (simulasi; verifikasi produksi oleh tim kepatuhan)
                </label>
              </section>
              <section className="rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4">
                <label className="flex min-h-12 items-center gap-2 font-semibold">
                  <input name="isSponsored" type="checkbox" defaultChecked={editorValues.isSponsored} className="h-5 w-5 accent-[#0D9488]" />
                  Materi sponsor
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="font-medium">Nama sponsor</span>
                    <input name="sponsorName" defaultValue={editorValues.sponsorName} maxLength={180} className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] px-3" />
                  </label>
                  <label className="block">
                    <span className="font-medium">Referensi disclosure</span>
                    <input name="sponsorDisclosureReference" defaultValue={editorValues.sponsorDisclosureReference} maxLength={160} className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] px-3" />
                  </label>
                </div>
                <label className="mt-2 flex min-h-12 items-center gap-2 text-xs leading-5 text-[#475569]">
                  <input name="sponsorDisclosureApproved" type="checkbox" defaultChecked={editorValues.sponsorDisclosureApproved} className="h-5 w-5 accent-[#0D9488]" />
                  Disclosure disetujui (simulasi; status produksi diverifikasi tim kepatuhan)
                </label>
              </section>
              {editorError && <p className="rounded-lg border border-[#F59E0B]/40 bg-[#FFF9ED] px-3 py-2 text-sm text-[#854D0E]" role="alert">{editorError}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDialog(null)} className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 font-semibold">Batal</button>
                <button type="submit" className="min-h-12 rounded-xl bg-[#0D9488] px-4 font-semibold text-white">Simpan draft</button>
              </div>
            </form>
          )}

          {dialog?.kind === "review" && dialogVideo && dialogVersion && (
            <div className="mt-4">
              <p className="text-sm text-[#475569]">Pastikan materi tidak menjanjikan hasil, tidak memberi instruksi personal, dan mempunyai bukti hak penggunaan media.</p>
              <fieldset className="mt-4 space-y-2 text-sm">
                <legend className="mb-2 font-semibold">Rubrik editorial — semua wajib dicentang untuk menyetujui</legend>
                {[
                  "Tidak menyatakan atau menyiratkan keuntungan pasti.",
                  "Tidak berisi instruksi beli/jual atau nasihat investasi personal.",
                  "Sumber, hak penggunaan musik/footage, dan disclaimer memadai.",
                  "Subtitle (jika ada) akurat dan sinkron dengan narasi.",
                ].map((rubric, index) => (
                  <label key={rubric} className="flex min-h-12 items-start gap-2">
                    <input type="checkbox" checked={reviewRubrics[index]} onChange={(event) => setReviewRubrics((items) => items.map((value, itemIndex) => itemIndex === index ? event.target.checked : value))} className="mt-1 h-5 w-5 accent-[#0D9488]" />
                    <span>{rubric}</span>
                  </label>
                ))}
              </fieldset>
              <label className="mt-4 block text-sm">
                <span className="font-semibold">Catatan keputusan (wajib saat menolak)</span>
                <textarea value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} maxLength={2000} rows={3} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2" />
              </label>
              {editorError && <p className="mt-3 rounded-lg border border-[#F59E0B]/40 bg-[#FFF9ED] px-3 py-2 text-sm text-[#854D0E]" role="alert">{editorError}</p>}
              <div className="mt-5 flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => setDialog(null)} className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 font-semibold">Batal</button>
                <button type="button" onClick={() => decideReview(false)} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#F59E0B] px-4 font-semibold text-[#854D0E]"><XCircle className="h-4 w-4" /> Tolak</button>
                <button type="button" disabled={!reviewRubrics.every(Boolean)} onClick={() => decideReview(true)} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0D9488] px-4 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"><Check className="h-4 w-4" /> Setujui</button>
              </div>
            </div>
          )}

          {dialog?.kind === "history" && dialogVideo && (
            <div className="mt-4">
              <ol className="space-y-2">
                {[...dialogVideo.versions].sort((a, b) => b.versionNumber - a.versionNumber).map((version) => (
                  <li key={version.versionNumber} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] px-3 py-3 text-sm">
                    <span className="font-semibold">Versi {version.versionNumber} · {version.title}</span>
                    <span className="flex flex-wrap gap-2">
                      <Badge className={statusStyles[version.status]}>{statusLabels[version.status]}</Badge>
                      <Badge className={mediaStyles[version.mediaStatus]}>{mediaLabels[version.mediaStatus]}</Badge>
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-xs leading-5 text-[#475569]">Versi tayang tidak ditimpa. Metadata histori dipertahankan; penghapusan aset tunduk pada kebijakan retensi.</p>
            </div>
          )}

          {dialog?.kind === "archive" && dialogVideo && (
            <div className="mt-4">
              <p className="text-sm leading-6 text-[#475569]">Video tidak lagi tampil di katalog. Versi, metadata, dan catatan editorial tetap tersimpan pada sesi demo.</p>
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={() => setDialog(null)} className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 font-semibold">Batal</button>
                <button type="button" onClick={() => archiveVideo(dialogVideo)} className="min-h-12 rounded-xl bg-[#0F172A] px-4 font-semibold text-white">Ya, arsipkan</button>
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }
}

function isLearningPathVideo(video: EducationVideo) {
  return ["video-01", "video-02", "video-03", "video-04"].includes(video.id);
}

function formatTime() {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date());
}
