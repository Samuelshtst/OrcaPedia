"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CircleHelp,
  Clock3,
  Info,
  LockKeyhole,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import {
  abandonIdleAttempts,
  createInitialProgress,
  getProgressStorageKey,
  parseProgress,
} from "@/modules/learning_progress_assessment/actions/progress-storage";
import { gradeUnitQuizAction } from "@/modules/learning_progress_assessment/actions/grade-quiz";
import { getAssessmentQuestionsForUnit } from "@/modules/learning_progress_assessment/data/assessment-content";
import type {
  AssessmentAttempt,
  LearningAccess,
  LearningProgress,
  LearningVersionNotice,
} from "@/modules/learning_progress_assessment/types/learning-progress";
import type { FoundationUnit } from "@/modules/foundation_learning/types/foundation-learning";

const SESSION_KEY = "orcapedia-demo-session";
const PASS_SCORE = 70;
const ARTICLE_COMPLETION_THRESHOLD = 90;
const VIDEO_COMPLETION_THRESHOLD = 90;
const VIDEO_TICK_MS = 250;

function formatTime(seconds: number) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(safeSeconds / 60)).padStart(2, "0")}:${String(
    safeSeconds % 60,
  ).padStart(2, "0")}`;
}

function getToday() {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());
}

function progressPercent(values: number[]) {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((total, value) => total + value, 0) / values.length);
}

function getResumeLabel(
  progress: LearningProgress,
  hasVideo: boolean,
  isGuest: boolean,
) {
  if (isGuest) return "Masuk untuk menyimpan progres";
  if (!progress.articleCompleted) {
    return `Lanjutkan artikel dari ${progress.articlePositionPercent}%`;
  }
  if (hasVideo && !progress.videoCompleted) {
    return `Lanjutkan video dari ${formatTime(progress.videoPositionSeconds)}`;
  }
  if (!progress.attempts.some((attempt) => attempt.passed)) return "Kerjakan kuis mini";
  return "Baca ulang materi";
}

function getStorageErrorMessage() {
  return "Progres belum bisa disimpan. Anda tetap dapat membaca, tetapi kami tidak akan menandai materi selesai sebelum progres tersimpan.";
}

function latestAttempt(progress: LearningProgress) {
  return [...progress.attempts].reverse().find((attempt) => attempt.status === "GRADED");
}

function bestAttempt(progress: LearningProgress) {
  return progress.attempts
    .filter((attempt) => attempt.status === "GRADED")
    .reduce<AssessmentAttempt | null>(
      (best, attempt) =>
        best === null || (attempt.scorePercent ?? 0) > (best.scorePercent ?? 0)
          ? attempt
          : best,
      null,
    );
}

export function LearningProgressAssessmentPage({
  unit,
}: {
  unit: FoundationUnit;
}) {
  const articleRef = useRef<HTMLElement>(null);
  const articleScrollStartedRef = useRef(false);
  const articleScrollIntentRef = useRef(false);
  const videoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressRef = useRef<LearningProgress>(createInitialProgress(unit.slug));
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [progress, setProgress] = useState<LearningProgress>(progressRef.current);
  const [isReady, setIsReady] = useState(false);
  const [isGuest, setIsGuest] = useState(true);
  const [userName, setUserName] = useState("Pengunjung");
  const [isPlaying, setIsPlaying] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [toast, setToast] = useState("");
  const [quizOpen, setQuizOpen] = useState(false);
  const [grading, setGrading] = useState(false);
  const [activeAttemptId, setActiveAttemptId] = useState<number | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [versionNotice, setVersionNotice] = useState<LearningVersionNotice>("NORMAL");
  const [learningAccess, setLearningAccess] = useState<LearningAccess>("OPEN");
  const [supplementaryOpened, setSupplementaryOpened] = useState(false);

  const assessmentQuestions = useMemo(
    () => getAssessmentQuestionsForUnit(unit.slug),
    [unit.slug],
  );

  const article = unit.media.find((medium) => medium.type === "ARTICLE");
  const video = unit.media.find((medium) => medium.type === "VIDEO");
  const videoDurationSeconds = (video?.durationMinutes ?? 0) * 60;
  const watchedVideoPercent = videoDurationSeconds > 0
    ? Math.min(
        100,
        Math.round((progress.watchedVideoSeconds.length / videoDurationSeconds) * 100),
      )
    : 0;
  const quizPassed = progress.attempts.some((attempt) => attempt.passed);
  const componentsProgress = [
    ...(article ? [progress.articleCompleted ? 100 : Math.min(progress.articlePercent, 99)] : []),
    ...(video
      ? [progress.videoCompleted ? 100 : Math.min(watchedVideoPercent, 99)]
      : []),
    quizPassed ? 100 : 0,
  ];
  const totalProgress = progressPercent(componentsProgress);
  const completedComponents = componentsProgress.filter((value) => value === 100).length;
  const unitComplete = componentsProgress.length > 0 && completedComponents === componentsProgress.length;
  const resumeLabel = getResumeLabel(progress, Boolean(video), isGuest);
  const latest = latestAttempt(progress);
  const best = bestAttempt(progress);
  const activeAttempt = progress.attempts.find((attempt) => attempt.id === activeAttemptId);
  const videoCoverage = useMemo(() => {
    const segments = new Set(progress.watchedVideoSeconds);
    const segmentCount = 48;
    return Array.from({ length: segmentCount }, (_, index) => {
      const start = Math.floor((index / segmentCount) * videoDurationSeconds);
      const end = Math.floor(((index + 1) / segmentCount) * videoDurationSeconds);
      if (end <= start) return false;
      for (let second = start; second < end; second += 1) {
        if (segments.has(second)) return true;
      }
      return false;
    });
  }, [progress.watchedVideoSeconds, videoDurationSeconds]);

  const applyProgress = useCallback(
    (nextProgress: LearningProgress, allowGuest = false) => {
      if (isGuest && !allowGuest) return false;
      try {
        window.localStorage.setItem(
          getProgressStorageKey(unit.slug),
          JSON.stringify(nextProgress),
        );
        progressRef.current = nextProgress;
        setProgress(nextProgress);
        setSaveError(false);
        return true;
      } catch {
        setSaveError(true);
        return false;
      }
    },
    [isGuest, unit.slug],
  );

  useEffect(() => {
    const defaultProgress = createInitialProgress(unit.slug);
    let signedIn = false;
    let displayName = "Pengunjung";

    try {
      const rawSession = window.sessionStorage.getItem(SESSION_KEY);
      if (rawSession) {
        const session: unknown = JSON.parse(rawSession);
        if (
          typeof session === "object" &&
          session !== null &&
          "expiresAt" in session &&
          typeof session.expiresAt === "number" &&
          session.expiresAt > Date.now()
        ) {
          signedIn = true;
          if ("name" in session && typeof session.name === "string" && session.name.trim()) {
            displayName = session.name.trim();
          }
        }
      }
    } catch {
      signedIn = false;
    }

    let savedProgress = defaultProgress;
    let hadStorageError = false;
    if (signedIn) {
      try {
        const stored = window.localStorage.getItem(getProgressStorageKey(unit.slug));
        const parsedProgress = parseProgress(stored, unit.slug, videoDurationSeconds);
        if (stored && !parsedProgress) hadStorageError = true;
        savedProgress = parsedProgress ?? defaultProgress;
        const normalized = abandonIdleAttempts(savedProgress, Date.now());
        if (normalized !== savedProgress) {
          window.localStorage.setItem(
            getProgressStorageKey(unit.slug),
            JSON.stringify(normalized),
          );
          savedProgress = normalized;
        }
      } catch {
        hadStorageError = true;
      }
    }

    progressRef.current = savedProgress;
    setProgress(savedProgress);
    setIsGuest(!signedIn);
    setUserName(displayName);
    setSaveError(hadStorageError);
    setIsReady(true);
  }, [unit.slug, videoDurationSeconds]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (quizOpen && !dialog.open) dialog.showModal();
    if (!quizOpen && dialog.open) dialog.close();
  }, [quizOpen]);

  useEffect(() => {
    if (!isPlaying || isGuest || !video || videoDurationSeconds === 0) return;

    videoTimerRef.current = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const current = progressRef.current;
      if (current.videoCompleted) {
        setIsPlaying(false);
        return;
      }
      if (current.videoPositionSeconds >= videoDurationSeconds) {
        setIsPlaying(false);
        return;
      }

      const currentPosition = current.videoPositionSeconds;
      const watchedVideoSeconds = current.watchedVideoSeconds.includes(currentPosition)
        ? current.watchedVideoSeconds
        : [...current.watchedVideoSeconds, currentPosition].sort((a, b) => a - b);
      const videoPositionSeconds = Math.min(currentPosition + 1, videoDurationSeconds);
      const shouldComplete =
        (watchedVideoSeconds.length / videoDurationSeconds) * 100 >=
        VIDEO_COMPLETION_THRESHOLD;
      const nextProgress: LearningProgress = {
        ...current,
        videoPositionSeconds,
        watchedVideoSeconds,
        videoCompleted: shouldComplete,
        lastActivityAt: new Date().toISOString(),
        completedAt: shouldComplete ? current.completedAt ?? new Date().toISOString() : current.completedAt,
      };

      if (!applyProgress(nextProgress)) {
        setIsPlaying(false);
        return;
      }
      if (shouldComplete) {
        setIsPlaying(false);
        setToast("Video selesai. Cakupan tonton unik Anda sudah mencapai 90%.");
      }
    }, VIDEO_TICK_MS);

    return () => {
      if (videoTimerRef.current) clearInterval(videoTimerRef.current);
      videoTimerRef.current = null;
    };
  }, [applyProgress, isGuest, isPlaying, video, videoDurationSeconds]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!unitComplete || isGuest || progress.completedAt) return;
    applyProgress({ ...progress, completedAt: new Date().toISOString() });
  }, [applyProgress, isGuest, progress, unitComplete]);

  const updateArticleProgress = useCallback(() => {
    const section = articleRef.current;
    if (!section || isGuest || progressRef.current.articleCompleted) return;
    const rect = section.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const depth = Math.max(
      0,
      Math.min(100, Math.round(((viewportHeight - rect.top) / (rect.height + viewportHeight)) * 100)),
    );
    if (depth <= progressRef.current.articlePercent) return;

    const nextProgress = {
      ...progressRef.current,
      articlePercent: depth,
      articlePositionPercent: depth,
      lastActivityAt: new Date().toISOString(),
    };
    applyProgress(nextProgress);
  }, [applyProgress, isGuest]);

  useEffect(() => {
    if (!isReady || isGuest) return;
    let intentTimeout: number | undefined;
    const markScrollIntent = () => {
      articleScrollIntentRef.current = true;
      window.clearTimeout(intentTimeout);
      intentTimeout = window.setTimeout(() => {
        articleScrollIntentRef.current = false;
      }, 500);
    };
    const handleScroll = () => {
      if (!articleScrollIntentRef.current) return;
      articleScrollStartedRef.current = true;
      updateArticleProgress();
      window.clearTimeout(intentTimeout);
      intentTimeout = window.setTimeout(() => {
        articleScrollIntentRef.current = false;
      }, 500);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest("button, input, select, textarea, a")
      ) {
        return;
      }
      if (["ArrowDown", "PageDown", "End", " "].includes(event.key)) {
        markScrollIntent();
      }
    };
    const handleResize = () => {
      if (articleScrollStartedRef.current) updateArticleProgress();
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("wheel", markScrollIntent, { passive: true });
    window.addEventListener("touchmove", markScrollIntent, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      window.clearTimeout(intentTimeout);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("wheel", markScrollIntent);
      window.removeEventListener("touchmove", markScrollIntent);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [isGuest, isReady, updateArticleProgress]);

  useEffect(
    () => () => {
      if (videoTimerRef.current) clearInterval(videoTimerRef.current);
    },
    [],
  );

  function focusResumeTarget() {
    if (isGuest) {
      window.location.assign("/masuk?reason=required");
      return;
    }
    if (!progress.articleCompleted && articleRef.current) {
      const articleTop = articleRef.current.getBoundingClientRect().top + window.scrollY;
      const target = articleTop + articleRef.current.offsetHeight * (progress.articlePositionPercent / 100);
      window.scrollTo({ top: Math.max(0, target - window.innerHeight / 2), behavior: "smooth" });
      return;
    }
    if (video && !progress.videoCompleted) {
      document.getElementById("video-player")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!quizPassed) {
      document.getElementById("mini-quiz")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    articleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function markArticleComplete() {
    if (isGuest) {
      setToast("Masuk untuk menyimpan progres dan menandai artikel selesai.");
      return;
    }
    if (progress.articlePercent < ARTICLE_COMPLETION_THRESHOLD) return;
    const now = new Date().toISOString();
    const nextProgress = {
      ...progress,
      articlePercent: 100,
      articlePositionPercent: 100,
      articleCompleted: true,
      lastActivityAt: now,
      completedAt: unitComplete ? progress.completedAt ?? now : progress.completedAt,
    };
    if (applyProgress(nextProgress)) setToast("Artikel ditandai selesai.");
  }

  function seekVideo(seconds: number) {
    if (isGuest) {
      setToast("Masuk untuk menyimpan posisi video dan progres belajar.");
      return;
    }
    const nextProgress = {
      ...progress,
      videoPositionSeconds: Math.max(0, Math.min(videoDurationSeconds, seconds)),
      lastActivityAt: new Date().toISOString(),
    };
    if (!applyProgress(nextProgress)) return;
    setToast("Posisi video diperbarui. Lompatan tidak menambah cakupan tonton unik.");
  }

  function toggleVideoPlayback() {
    if (isGuest) {
      setToast("Masuk untuk melacak cakupan tonton video.");
      return;
    }
    if (saveError) {
      setToast(getStorageErrorMessage());
      return;
    }
    if (progress.videoPositionSeconds >= videoDurationSeconds) {
      setToast("Video mencapai akhir. Pilih posisi lain untuk melanjutkan dan melacak bagian yang belum ditonton.");
      return;
    }
    setIsPlaying((playing) => !playing);
  }

  function openQuiz() {
    if (isGuest) {
      setToast("Masuk untuk menyimpan attempt dan mengerjakan kuis.");
      return;
    }
    if (learningAccess !== "OPEN") return;

    const existing = progress.attempts.find((attempt) => attempt.status === "IN_PROGRESS");
    if (existing) {
      setActiveAttemptId(existing.id);
      setQuestionIndex(existing.answers.findIndex((answer) => answer === null) < 0
        ? 0
        : existing.answers.findIndex((answer) => answer === null));
      setQuizOpen(true);
      return;
    }

    const now = new Date().toISOString();
    const id = Math.max(0, ...progress.attempts.map((attempt) => attempt.id)) + 1;
    const attempt: AssessmentAttempt = {
      id,
      status: "IN_PROGRESS",
      answers: assessmentQuestions.map(() => null),
      startedAt: now,
      lastActivityAt: now,
    };
    if (!applyProgress({ ...progress, attempts: [...progress.attempts, attempt], lastActivityAt: now })) return;
    setActiveAttemptId(id);
    setQuestionIndex(0);
    setQuizOpen(true);
  }

  function saveAnswer(optionIndex: number) {
    if (!activeAttempt) return;
    const answers = [...activeAttempt.answers];
    answers[questionIndex] = optionIndex;
    const now = new Date().toISOString();
    const nextAttempt = { ...activeAttempt, answers, lastActivityAt: now };
    const attempts = progress.attempts.map((attempt) =>
      attempt.id === activeAttempt.id ? nextAttempt : attempt,
    );
    applyProgress({ ...progress, attempts, lastActivityAt: now });
  }

  async function submitQuiz() {
    if (!activeAttempt || activeAttempt.answers.some((answer) => answer === null)) return;
    setGrading(true);
    try {
      const result = await gradeUnitQuizAction({
        slug: unit.slug,
        answers: activeAttempt.answers.map((a) => a ?? -1),
      });
      const now = new Date().toISOString();
      const gradedAttempt: AssessmentAttempt = {
        ...activeAttempt,
        status: "GRADED",
        scorePercent: result.scorePercent,
        correctAnswers: result.correctAnswers,
        passed: result.passed,
        feedback: result.feedback,
        lastActivityAt: now,
      };
      const attempts = progress.attempts.map((attempt) =>
        attempt.id === activeAttempt.id ? gradedAttempt : attempt,
      );
      if (applyProgress({ ...progress, attempts, lastActivityAt: now })) {
        setGrading(false);
        if (result.persistedToDb) {
          setToast("Hasil kuis dinilai di server dan tersimpan ke akun Anda.");
        }
      } else {
        setGrading(false);
        setToast(getStorageErrorMessage());
      }
    } catch {
      setGrading(false);
      setToast("Penilaian server sementara gagal. Silakan kirim ulang jawaban.");
    }
  }

  function closeQuiz() {
    if (grading) return;
    setQuizOpen(false);
    setActiveAttemptId(null);
  }

  function retryQuiz() {
    setQuizOpen(false);
    setActiveAttemptId(null);
    window.setTimeout(openQuiz, 0);
  }

  function resetDemo() {
    if (!isGuest) {
      const clean = createInitialProgress(unit.slug);
      if (!applyProgress(clean)) return;
    }
    setVersionNotice("NORMAL");
    setLearningAccess("OPEN");
    setIsPlaying(false);
    setQuizOpen(false);
    setActiveAttemptId(null);
    setToast("Progres simulasi di perangkat ini telah direset.");
  }

  function startCriticalVersion() {
    if (isGuest) return;
    const now = new Date().toISOString();
    const nextProgress = {
      ...createInitialProgress(unit.slug),
      versionHistory: [
        ...progress.versionHistory,
        {
          version: progress.versionHistory.length + 1,
          archivedAt: now,
          articleCompleted: progress.articleCompleted,
          videoCompleted: progress.videoCompleted,
          attempts: progress.attempts,
        },
      ],
    };
    nextProgress.lastActivityAt = now;
    if (applyProgress(nextProgress)) {
      setVersionNotice("NORMAL");
      setIsPlaying(false);
      setQuizOpen(false);
      setActiveAttemptId(null);
      setToast("Versi baru dimulai dari 0%. Riwayat versi sebelumnya tetap tersimpan pada demonstrasi ini.");
    }
  }

  if (!isReady) {
    return (
      <main className="min-h-screen bg-[#F9FAFB] px-4 py-10" aria-busy="true">
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="h-14 animate-pulse rounded-2xl bg-[#E2E8F0]" />
          <div className="h-48 animate-pulse rounded-2xl bg-[#E2E8F0]" />
          <div className="h-80 animate-pulse rounded-2xl bg-[#E2E8F0]" />
        </div>
      </main>
    );
  }

  if (learningAccess !== "OPEN") {
    const isLevel2 = learningAccess === "LEVEL_2_LOCKED";
    return (
      <div className="min-h-screen bg-[#F9FAFB]">
        <header className="border-b border-[#E2E8F0] bg-white">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
            <Link href="/" aria-label="Beranda OrcaPedia"><BrandLogo /></Link>
            <span className="text-sm text-[#475569]">Akses materi · simulasi demo</span>
          </div>
        </header>
        <main className="mx-auto max-w-2xl px-4 py-12">
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-7 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#F59E0B]/15 text-[#854D0E]">
              <LockKeyhole className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-heading text-2xl font-bold">
              {isLevel2 ? "Kuota gratis Level 2 sudah habis" : "Materi Level 3 belum terbuka"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#475569]">
              {isLevel2
                ? "Keputusan akses dan waktu reset dikelola oleh PB-12. Progres belajar tidak berubah karena kuota."
                : "Hak akses Level 3 dikelola oleh PB-13 dan layanan entitlement. Progres belajar tidak berubah karena status akses."}
            </p>
            <button
              type="button"
              onClick={() => setLearningAccess("OPEN")}
              className="mt-5 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white"
            >
              Kembali ke materi terbuka (demo)
            </button>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#0F172A]">
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-5">
            <Link href="/" aria-label="Beranda OrcaPedia"><BrandLogo /></Link>
            <nav className="hidden items-center gap-1 text-sm font-medium md:flex" aria-label="Navigasi belajar">
              <Link href="/dashboard" className="rounded-lg px-3 py-2 text-[#475569] hover:bg-[#F9FAFB]">Dashboard</Link>
              <Link href="/foundation" className="rounded-lg bg-[#0D9488]/10 px-3 py-2 text-[#0D9488]">Belajar</Link>
            </nav>
          </div>
          <div className="flex items-center gap-2 text-sm text-[#475569]">
            <UserRound className="h-4 w-4" />
            <span>{isGuest ? "Tamu" : userName}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 md:pb-10">
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-[#475569]">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/foundation" className="hover:text-[#0D9488]">Belajar</Link></li>
            <li aria-hidden="true">›</li>
            <li>Level 1</li>
            <li aria-hidden="true">›</li>
            <li className="font-semibold text-[#0F172A]">{unit.title}</li>
          </ol>
        </nav>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#0D9488]/10 px-3 py-1 text-xs font-bold text-[#0D9488]">DATA SIMULASI</span>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#475569]">Level 1 · Versi demo {progress.versionHistory.length + 1}</span>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#475569]">±{unit.durationMinutes} menit</span>
        </div>

        {isGuest && (
          <div role="status" className="mb-4 flex items-start gap-3 rounded-2xl border border-[#0D9488]/20 bg-[#0D9488]/[0.07] p-4 text-sm">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
            <p>Anda membaca sebagai tamu. Materi Level 1 tetap terbuka, tetapi progres dan attempt kuis tidak disimpan sampai Anda masuk.</p>
          </div>
        )}
        {versionNotice === "NEW_AVAILABLE" && (
          <div role="status" className="mb-4 flex items-start gap-3 rounded-2xl border border-[#0D9488]/20 bg-[#0D9488]/[0.07] p-4 text-sm">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
            <p>Versi materi baru tersedia untuk pelajar baru. Anda tetap melanjutkan versi yang sedang dipelajari.</p>
          </div>
        )}
        {versionNotice === "CRITICAL_CORRECTION" && (
          <div role="status" className="mb-4 flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#854D0E]">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>Materi ini memiliki koreksi penting. Versi baru dimulai dari 0%; riwayat versi sebelumnya tetap tersimpan.</p>
            </div>
            <button type="button" onClick={startCriticalVersion} disabled={isGuest} className="min-h-12 rounded-xl bg-[#F59E0B] px-4 font-semibold text-[#0F172A] disabled:opacity-50">
              Mulai versi baru
            </button>
          </div>
        )}
        {saveError && (
          <div role="status" className="mb-4 flex items-start gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#854D0E]">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{getStorageErrorMessage()}</p>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            <section className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 md:p-6">
              <div aria-hidden="true" className="absolute -right-20 -top-20 h-64 w-64 rounded-full border-[18px] border-[#0D9488]/[0.04]" />
              <div className="relative flex flex-col-reverse justify-between gap-5 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0D9488]">Learning unit · {unit.code}</p>
                  <h1 className="mt-1 font-heading text-2xl font-bold leading-tight md:text-3xl">{unit.title}</h1>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-[#475569]">{unit.summary}</p>
                  <p className="mt-3 text-xs text-[#475569]">
                    {isGuest
                      ? "Progres tidak dilacak untuk tamu."
                      : progress.lastActivityAt
                        ? `Terakhir belajar ${new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(progress.lastActivityAt))}`
                        : "Belum ada aktivitas belajar yang tersimpan."}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button type="button" onClick={focusResumeTarget} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0B7F75]">
                      {resumeLabel}<ArrowRight className="h-4 w-4" />
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#475569]" aria-live="polite">
                      <span className={`h-2 w-2 rounded-full ${isGuest || saveError ? "bg-[#F59E0B]" : "bg-[#0D9488]"}`} />
                      {isGuest ? "Tidak disimpan (tamu)" : saveError ? "Belum tersimpan" : "Tersimpan (simulasi di perangkat ini)"}
                    </span>
                  </div>
                </div>
                <div className="mx-auto grid h-32 w-32 shrink-0 place-items-center sm:mx-0" role="img" aria-label={isGuest ? "Progres tidak dilacak" : `Progres unit ${totalProgress} persen`}>
                  <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
                    <circle cx="60" cy="60" r="48" fill="none" stroke="#E2E8F0" strokeWidth="9" />
                    {componentsProgress.map((value, index) => {
                      const circumference = 2 * Math.PI * 48;
                      const segmentLength = circumference / componentsProgress.length - 7;
                      const angle = -90 + index * (360 / componentsProgress.length);
                      return (
                        <g key={index} transform={`rotate(${angle} 60 60)`}>
                          <circle cx="60" cy="60" r="48" fill="none" stroke="#E2E8F0" strokeWidth="9" strokeDasharray={`${segmentLength} ${circumference}`} />
                          {!isGuest && value > 0 && <circle cx="60" cy="60" r="48" fill="none" stroke={value === 100 ? "#0D9488" : "#80CBC4"} strokeWidth="9" strokeDasharray={`${segmentLength * value / 100} ${circumference}`} />}
                        </g>
                      );
                    })}
                    <text x="60" y="58" textAnchor="middle" fill="#0F172A" fontSize="22" fontWeight="700">{isGuest ? "—" : `${totalProgress}%`}</text>
                    <text x="60" y="75" textAnchor="middle" fill="#475569" fontSize="9">{unitComplete ? "selesai" : "progres"}</text>
                  </svg>
                </div>
              </div>
            </section>

            {unitComplete && (
              <section role="status" className="flex items-start gap-3 rounded-2xl border border-[#0D9488]/30 bg-[#0D9488]/[0.07] p-5">
                <CheckCircle2 className="h-6 w-6 shrink-0 text-[#0D9488]" />
                <div>
                  <h2 className="font-heading font-bold">Unit selesai pada {progress.completedAt ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(progress.completedAt)) : getToday()}</h2>
                  <p className="mt-1 text-sm text-[#475569]">Semua komponen wajib telah selesai. Riwayat dan skor kuis tetap tersedia; Anda dapat mengulang materi kapan saja.</p>
                </div>
              </section>
            )}

            {article && (
              <section ref={articleRef} id="article-content" className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-5" aria-labelledby="article-title">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 id="article-title" className="flex items-center gap-2 font-heading text-lg font-bold"><BookOpen className="h-5 w-5 text-[#0D9488]" />Artikel · {article.title}</h2>
                    <p className="mt-1 text-xs text-[#475569]">Wajib · {progress.articleCompleted ? "Selesai" : progress.articlePercent > 0 ? "Sedang berjalan" : "Belum dimulai"}</p>
                  </div>
                  <span className="rounded-full bg-[#80CBC4]/25 px-3 py-1 text-xs font-semibold text-[#0B5E57]">Wajib</span>
                </div>
                <div className="mt-4 space-y-4 text-[15px] leading-7 text-[#475569]">
                  {(article.body ?? []).map((paragraph, index) => <p key={`${index}-${paragraph}`}>{paragraph}</p>)}
                  <p>{unit.objectives.join(". ")}.</p>
                </div>
                <div className="mt-5">
                  <div className="flex justify-between gap-3 text-xs text-[#475569]">
                    <span>Kedalaman baca</span>
                    <span className="tabular-nums">{isGuest ? "Tidak dilacak" : `${progress.articleCompleted ? 100 : progress.articlePercent}%`}</span>
                  </div>
                  <div className="relative mt-2 h-2 rounded-full bg-[#E2E8F0]" aria-hidden="true">
                    <div className="h-2 rounded-full bg-[#0D9488] transition-[width]" style={{ width: `${isGuest ? 0 : progress.articleCompleted ? 100 : progress.articlePercent}%` }} />
                    <span className="absolute -top-1 h-4 w-0.5 bg-[#0F172A]/60" style={{ left: `${ARTICLE_COMPLETION_THRESHOLD}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-[#475569]">
                    {progress.articleCompleted
                      ? "Artikel selesai. Anda dapat membaca ulang tanpa mengubah status."
                      : `Baca sampai ${ARTICLE_COMPLETION_THRESHOLD}% untuk mengaktifkan Tandai Selesai.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={markArticleComplete}
                  disabled={isGuest || saveError || progress.articleCompleted || progress.articlePercent < ARTICLE_COMPLETION_THRESHOLD}
                  className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#64748B]"
                >
                  <Check className="h-4 w-4" />{progress.articleCompleted ? "Sudah ditandai selesai" : "Tandai Selesai"}
                </button>
              </section>
            )}

            {video && (
              <section id="video-player" className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-5" aria-labelledby="video-title">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 id="video-title" className="flex items-center gap-2 font-heading text-lg font-bold"><Play className="h-5 w-5 text-[#0D9488]" />Video · {video.title}</h2>
                    <p className="mt-1 text-xs text-[#475569]">Wajib · {progress.videoCompleted ? "Selesai" : progress.watchedVideoSeconds.length > 0 ? "Sedang berjalan" : "Belum dimulai"}</p>
                  </div>
                  <span className="rounded-full bg-[#80CBC4]/25 px-3 py-1 text-xs font-semibold text-[#0B5E57]">Wajib</span>
                </div>
                <div className="mt-4 grid min-h-48 place-items-center rounded-xl bg-[#0F172A] p-5 text-center text-white">
                  <div>
                    <p className="font-heading text-3xl font-bold tabular-nums">{formatTime(progress.videoPositionSeconds)} <span className="text-base font-medium text-white/65">/ {formatTime(videoDurationSeconds)}</span></p>
                    <p className="mt-2 text-xs text-white/70">Pemutar simulasi · waktu dipercepat 4× · tab latar tidak dihitung</p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <button type="button" onClick={toggleVideoPlayback} disabled={progress.videoCompleted || saveError} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white disabled:opacity-50">
                        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{isPlaying ? "Jeda" : "Putar simulasi"}
                      </button>
                      <button type="button" onClick={() => seekVideo(Math.min(180, videoDurationSeconds))} disabled={saveError} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-semibold text-white disabled:opacity-50">
                        Lompat ke 03:00
                      </button>
                    </div>
                  </div>
                </div>
                <label className="mt-3 block">
                  <span className="sr-only">Pilih posisi video</span>
                  <input
                    type="range"
                    min={0}
                    max={videoDurationSeconds}
                    value={Math.min(progress.videoPositionSeconds, videoDurationSeconds)}
                    onChange={(event) => seekVideo(Number(event.target.value))}
                    disabled={isGuest || saveError}
                    className="min-h-12 w-full accent-[#0D9488] disabled:opacity-50"
                    aria-label="Pilih posisi video; lompatan tidak menambah cakupan tonton"
                  />
                </label>
                <div className="mt-4 flex gap-1" aria-hidden="true">
                  {videoCoverage.map((watched, index) => <span key={index} className={`h-3 flex-1 rounded-sm ${watched ? "bg-[#0D9488]" : "bg-[#E2E8F0]"}`} />)}
                </div>
                <p className="mt-2 text-xs text-[#475569]" aria-live="polite">
                  {isGuest
                    ? "Masuk untuk melacak cakupan tonton unik."
                    : `Tertonton unik ${progress.watchedVideoSeconds.length} detik (${watchedVideoPercent}%). Selesai di 90%. Lompatan tidak dihitung.`}
                </p>
              </section>
            )}

            <section id="mini-quiz" className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-5" aria-labelledby="quiz-title">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 id="quiz-title" className="flex items-center gap-2 font-heading text-lg font-bold"><CircleHelp className="h-5 w-5 text-[#0D9488]" />Kuis mini · 2 soal</h2>
                  <p className="mt-1 text-xs text-[#475569]">Wajib · lulus dengan nilai minimal {PASS_SCORE}%</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${quizPassed ? "bg-[#0D9488]/10 text-[#0B5E57]" : latest ? "bg-[#F59E0B]/15 text-[#854D0E]" : "bg-[#F1F5F9] text-[#475569]"}`}>
                  {quizPassed ? "Lulus" : latest ? "Belum lulus" : isGuest ? "Tidak dilacak" : "Belum dimulai"}
                </span>
              </div>
              <p className="mt-3 text-sm leading-6 text-[#475569]">Tanpa batas waktu, jumlah percobaan, atau jeda. Jawaban dinilai setelah Anda menekan Kirim.</p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button type="button" onClick={openQuiz} disabled={isGuest || saveError} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#64748B]">
                  {progress.attempts.some((attempt) => attempt.status === "IN_PROGRESS") ? "Lanjutkan attempt" : quizPassed ? "Ulangi kuis" : "Mulai kuis"}
                </button>
                <span className="text-sm text-[#475569] tabular-nums">
                  Terbaik {best ? `${best.scorePercent}%` : "—"} · Terbaru {latest ? `${latest.scorePercent}%` : "—"}
                </span>
              </div>
              {isGuest && <Link href="/masuk?reason=required" className="mt-3 inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#0D9488]">Masuk untuk mengerjakan kuis <ArrowRight className="h-4 w-4" /></Link>}
              <ul className="mt-4 divide-y divide-[#E2E8F0]" aria-label="Riwayat attempt kuis">
                {!isGuest && progress.attempts.length === 0 && <li className="py-2 text-sm text-[#475569]">Belum ada attempt.</li>}
                {!isGuest && [...progress.attempts].reverse().map((attempt) => (
                  <li key={attempt.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <span>Attempt #{attempt.id} · {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(attempt.startedAt))}</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${attempt.status === "ABANDONED" ? "bg-[#F1F5F9] text-[#475569]" : attempt.passed ? "bg-[#0D9488]/10 text-[#0B5E57]" : attempt.status === "GRADED" ? "bg-[#F59E0B]/15 text-[#854D0E]" : "bg-[#80CBC4]/25 text-[#0B5E57]"}`}>
                      {attempt.status === "ABANDONED" ? "Tidak dilanjutkan, bukan gagal" : attempt.status === "IN_PROGRESS" ? "Sedang dikerjakan" : `${attempt.passed ? "Lulus" : "Belum lulus"} · ${attempt.scorePercent}%`}
                    </span>
                  </li>
                ))}
              </ul>
              {!isGuest && progress.versionHistory.length > 0 && (
                <div className="mt-3 border-t border-[#E2E8F0] pt-3">
                  <p className="text-xs font-semibold text-[#475569]">Riwayat versi sebelumnya</p>
                  {progress.versionHistory.slice().reverse().map((version) => (
                    <p key={`${version.version}-${version.archivedAt}`} className="mt-1 text-xs text-[#475569]">
                      Versi {version.version} · {version.attempts.length} attempt · progres tersimpan
                    </p>
                  ))}
                </div>
              )}
            </section>

            {/* C3 Pelengkap (SupplementaryRow — WF-14 & DEC-14-01: tidak dihitung ke bobot wajib 100%) */}
            <section
              className="rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-5"
              aria-labelledby="supplementary-title"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2
                    id="supplementary-title"
                    className="flex items-center gap-2 font-heading text-base font-bold text-[#0F172A]"
                  >
                    <Info className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
                    Pelengkap · Ringkasan Glosarium & Catatan Istilah
                  </h2>
                  <p className="mt-1 text-xs text-[#475569]">
                    Opsional · Tidak memengaruhi persentase penyelesaian wajib 100% unit ini.
                  </p>
                </div>
                <span className="rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-semibold text-[#475569]">
                  {supplementaryOpened ? "Sudah dibaca (opsional)" : "Pelengkap"}
                </span>
              </div>
              <details
                onToggle={(e) => {
                  if ((e.currentTarget as HTMLDetailsElement).open) {
                    setSupplementaryOpened(true);
                  }
                }}
                className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3.5 text-sm text-[#475569]"
              >
                <summary className="cursor-pointer font-semibold text-[#0F172A]">
                  Buka glosarium ringkas unit {unit.code}
                </summary>
                <dl className="mt-3 space-y-2 text-xs leading-5">
                  <div>
                    <dt className="font-semibold text-[#0F172A]">NAB (Nilai Aktiva Bersih)</dt>
                    <dd>Total nilai aset bersih reksa dana setelah dikurangi kewajiban pada hari bursa.</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#0F172A]">Bank Kustodian</dt>
                    <dd>Bank umum yang mendapat persetujuan OJK untuk menyimpan dan mengadministrasikan aset reksa dana secara terpisah.</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#0F172A]">APERD</dt>
                    <dd>Agen Penjual Efek Reksa Dana tempat investor melakukan registrasi, KYC, dan transaksi unit penyertaan.</dd>
                  </div>
                </dl>
              </details>
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5" aria-labelledby="summary-title">
              <h2 id="summary-title" className="font-heading font-bold">Ringkasan progres</h2>
              {[
                ...(article ? [{ label: "Artikel", percent: progress.articleCompleted ? 100 : progress.articlePercent, done: progress.articleCompleted }] : []),
                ...(video ? [{ label: "Video", percent: progress.videoCompleted ? 100 : watchedVideoPercent, done: progress.videoCompleted }] : []),
                { label: "Kuis mini", percent: quizPassed ? 100 : 0, done: quizPassed },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-3 border-t border-[#E2E8F0] py-3 text-sm first:mt-3">
                  <span className="flex items-center gap-2"><span className={`grid h-5 w-5 place-items-center rounded-full ${item.done && !isGuest ? "bg-[#0D9488] text-white" : "border border-[#E2E8F0] text-transparent"}`}><Check className="h-3 w-3" /></span>{item.label}</span>
                  <span className="font-semibold tabular-nums">{isGuest ? "—" : `${item.percent}%`}</span>
                </div>
              ))}
              <p className="mt-1 text-xs text-[#475569]">{isGuest ? "Progres tamu tidak disimpan." : `${completedComponents} dari ${componentsProgress.length} komponen wajib selesai.`}</p>
            </section>

            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h2 className="font-heading font-bold">Cara progres dihitung</h2>
              <ul className="mt-3 list-disc space-y-2 pl-4 text-sm leading-5 text-[#475569]">
                <li>Setiap komponen wajib memiliki bobot yang sama.</li>
                <li>Artikel selesai setelah dibaca ≥90% dan Anda menekan Tandai Selesai.</li>
                <li>Video selesai setelah ≥90% durasi unik benar-benar tertonton.</li>
                <li>Kuis lulus di nilai ≥70%; attempt dapat diulang tanpa batas.</li>
                <li>Akses dan kuota tidak mengubah progres belajar.</li>
              </ul>
            </section>

            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 text-xs leading-5 text-[#475569]">
              <div className="flex items-center gap-2 font-bold text-[#0F172A]"><ShieldCheck className="h-4 w-4 text-[#0D9488]" />Disclaimer</div>
              <p className="mt-2">Kuis mengukur pemahaman materi edukasi, bukan sertifikasi kompetensi atau nasihat investasi. Kinerja masa lalu tidak menjamin kinerja masa depan.</p>
              <p className="mt-2">Progres dan penilaian pada halaman ini adalah simulasi di perangkat ini, bukan sinkronisasi lintas perangkat atau penilaian server.</p>
            </section>

            <details className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <summary className="cursor-pointer py-1 text-sm font-semibold">Simulasi state akses & versi</summary>
              <p className="mt-3 text-xs leading-5 text-[#475569]">Hanya untuk demonstrasi. Keputusan akses sebenarnya tetap dimiliki PB-12/PB-13.</p>
              <label className="mt-3 grid gap-1 text-xs font-semibold text-[#475569]">
                Skenario akses
                <select value={learningAccess} onChange={(event) => setLearningAccess(event.target.value as LearningAccess)} className="min-h-12 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]">
                  <option value="OPEN">Materi terbuka</option>
                  <option value="LEVEL_2_LOCKED">Kuota Level 2 habis</option>
                  <option value="LEVEL_3_LOCKED">Level 3 tanpa entitlement</option>
                </select>
              </label>
              <label className="mt-3 grid gap-1 text-xs font-semibold text-[#475569]">
                Skenario versi materi
                <select value={versionNotice} onChange={(event) => setVersionNotice(event.target.value as LearningVersionNotice)} className="min-h-12 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]">
                  <option value="NORMAL">Versi saat ini</option>
                  <option value="NEW_AVAILABLE">Versi baru tersedia</option>
                  <option value="CRITICAL_CORRECTION">Koreksi kritis</option>
                </select>
              </label>
              <button type="button" onClick={resetDemo} className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] px-3 text-sm font-semibold">
                <RotateCcw className="h-4 w-4" />Reset progres demo
              </button>
            </details>
          </aside>
        </div>

        <div className="mt-6 flex items-start gap-3 border-t border-[#E2E8F0] pt-5 text-xs leading-5 text-[#475569]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
          <p>OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek.</p>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E2E8F0] bg-white p-3 md:hidden">
        <button type="button" onClick={focusResumeTarget} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">
          {resumeLabel}<ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <dialog ref={dialogRef} onCancel={(event) => { event.preventDefault(); closeQuiz(); }} className="m-0 max-h-[90vh] w-full max-w-xl rounded-t-2xl p-0 backdrop:bg-[#0F172A]/60 md:m-auto md:rounded-2xl">
        <div className="max-h-[90vh] overflow-y-auto bg-white p-5 md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-bold">{grading ? "Menilai jawaban Anda" : "Kuis mini"}</h2>
              {activeAttempt && <p className="mt-1 text-xs text-[#475569]">Attempt #{activeAttempt.id} · {grading ? "Menilai…" : `Soal ${questionIndex + 1} dari ${assessmentQuestions.length}`}</p>}
            </div>
            <button type="button" onClick={closeQuiz} aria-label="Tutup kuis" disabled={grading} className="grid h-12 w-12 place-items-center rounded-xl hover:bg-[#F9FAFB] disabled:opacity-50"><X className="h-5 w-5" /></button>
          </div>
          {grading ? (
            <div className="space-y-3" aria-live="polite" aria-busy="true">
              <p className="text-sm text-[#475569]">Menilai jawaban Anda…</p>
              <div className="h-6 animate-pulse rounded bg-[#E2E8F0]" />
              <div className="h-6 w-2/3 animate-pulse rounded bg-[#E2E8F0]" />
              <div className="h-24 animate-pulse rounded-xl bg-[#E2E8F0]" />
            </div>
          ) : activeAttempt?.status === "IN_PROGRESS" ? (
            <>
              <div className="mb-3 flex gap-1" aria-hidden="true">
                {assessmentQuestions.map((_, index) => <span key={index} className={`h-1.5 flex-1 rounded-full ${index <= questionIndex ? "bg-[#0D9488]" : "bg-[#E2E8F0]"}`} />)}
              </div>
              <h3 className="font-heading text-xl font-semibold">{assessmentQuestions[questionIndex].question}</h3>
              <div role="radiogroup" aria-label="Pilihan jawaban" className="mt-4 space-y-2">
                {assessmentQuestions[questionIndex].options.map((option, index) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={activeAttempt.answers[questionIndex] === index}
                    onClick={() => saveAnswer(index)}
                    className={`min-h-12 w-full rounded-xl border px-4 py-3 text-left text-sm ${activeAttempt.answers[questionIndex] === index ? "border-[#0D9488] bg-[#0D9488]/[0.07] font-semibold" : "border-[#E2E8F0] hover:bg-[#F9FAFB]"}`}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <p className="mt-4 flex items-center gap-2 text-xs text-[#475569]"><Clock3 className="h-4 w-4" />Tidak ada batas waktu. Jawaban dinilai setelah Anda menekan Kirim.</p>
              <div className="mt-5 flex justify-between gap-3">
                <button type="button" onClick={() => setQuestionIndex((index) => Math.max(0, index - 1))} disabled={questionIndex === 0} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold disabled:opacity-40">Sebelumnya</button>
                {questionIndex < assessmentQuestions.length - 1 ? (
                  <button type="button" onClick={() => setQuestionIndex((index) => Math.min(assessmentQuestions.length - 1, index + 1))} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">Lanjut<ArrowRight className="h-4 w-4" /></button>
                ) : (
                  <button type="button" onClick={submitQuiz} disabled={activeAttempt.answers.some((answer) => answer === null) || saveError} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white disabled:bg-[#E2E8F0] disabled:text-[#64748B]">Kirim jawaban</button>
                )}
              </div>
            </>
          ) : activeAttempt?.status === "GRADED" ? (
            <div>
              <div className="text-center">
                <p className="font-heading text-6xl font-extrabold tabular-nums">{activeAttempt.scorePercent}%</p>
                <p className="mt-1 text-sm text-[#475569] tabular-nums">{activeAttempt.correctAnswers} dari {assessmentQuestions.length} benar</p>
                <span className={`mt-3 inline-flex rounded-full px-3 py-1.5 text-sm font-semibold ${activeAttempt.passed ? "bg-[#0D9488]/10 text-[#0B5E57]" : "bg-[#F59E0B]/15 text-[#854D0E]"}`}>
                  {activeAttempt.passed ? "Lulus" : "Belum lulus, batas 70%"}
                </span>
                <p className="mt-3 text-sm text-[#475569]">{activeAttempt.passed ? "Pemahaman Anda sudah sesuai target materi." : "Belum lulus kali ini. Itu wajar. Baca pembahasannya, lalu coba lagi kapan pun."}</p>
              </div>
              <ul className="mt-5 space-y-3">
                {assessmentQuestions.map((question, index) => {
                  const fb = activeAttempt.feedback?.[index];
                  const isCorrect = fb?.isCorrect ?? false;
                  return (
                    <li key={question.question} className="rounded-xl border border-[#E2E8F0] p-4 text-sm">
                      <p className={`font-semibold ${isCorrect ? "text-[#0B5E57]" : "text-[#854D0E]"}`}>
                        {isCorrect ? "Jawaban tepat" : "Belum tepat"} · Soal {index + 1}
                      </p>
                      <p className="mt-2 text-[#475569]">
                        {fb?.explanation ?? "Pembahasan tersedia setelah penilaian server."}
                      </p>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-5 flex flex-wrap justify-end gap-2">
                <button type="button" onClick={closeQuiz} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold">Tutup</button>
                <button type="button" onClick={retryQuiz} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">Coba lagi<RotateCcw className="h-4 w-4" /></button>
              </div>
              <p className="mt-4 text-xs text-[#475569]">Kuis ini mengukur pemahaman materi edukasi, bukan sertifikasi kompetensi atau nasihat investasi.</p>
            </div>
          ) : (
            <p className="text-sm text-[#475569]">Attempt tidak ditemukan. Tutup dialog dan mulai kuis kembali.</p>
          )}
        </div>
      </dialog>

      {toast && (
        <div role="status" aria-live="polite" className="fixed bottom-24 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-xl bg-[#0F172A] px-4 py-3 text-sm text-white shadow-lg md:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}
