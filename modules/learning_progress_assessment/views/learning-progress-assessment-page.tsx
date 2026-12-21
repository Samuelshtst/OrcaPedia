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
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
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

export type LearningProgressUnitProp = FoundationUnit & {
  levelCode?: "LEVEL_1" | "LEVEL_2" | "LEVEL_3";
  dbBacked?: boolean;
  videoDurationSeconds?: number;
};

type DbAssessmentOption = {
  id: string;
  optionCode: string;
  optionOrder: number;
  optionText: string;
};

type DbAssessmentQuestion = {
  id: string;
  questionCode: string;
  questionOrder: number;
  questionType: string;
  questionText: string;
  points: number;
  options: DbAssessmentOption[];
};

type DbAssessment = {
  id: string;
  assessmentCode: string;
  title: string;
  instructions: string | null;
  passScorePercent: number;
  questions: DbAssessmentQuestion[];
};

type LearningProgressApiResponse = {
  ok: boolean;
  authenticated: boolean;
  accessState?: LearningAccess;
  unit: {
    id: string;
    unitCode: string;
    slug: string;
    title: string | null;
    levelCode: string | null;
    versionId: string;
    versionNumber: number;
    contents: Array<{
      id: string;
      contentType: "ARTICLE" | "VIDEO";
      contentRole: string;
      isRequired: boolean;
      title?: string | null;
      bodyContent?: string | null;
      durationSeconds: number | null;
    }>;
  };
  assessment: DbAssessment | null;
  unitProgress: {
    status: "IN_PROGRESS" | "COMPLETED";
    progressPercent: number;
    requiredTotal: number;
    requiredCompleted: number;
    completedAt: string | null;
    lastActivityAt: string;
  } | null;
  contentProgress: Array<{
    contentId: string;
    contentType: string;
    status: string;
    progressPercent: number;
    readingProgressPercent: number | null;
    playbackPositionSeconds: number | null;
    watchedDurationSeconds: number | null;
    watchedSegments: Array<[number, number]> | null;
    lastActivityAt: string;
  }>;
  attemptHistory: Array<{
    id: string;
    attemptNumber: number;
    status: string;
    scorePercent: number | null;
    passed: boolean | null;
    startedAt: string;
    gradedAt: string | null;
  }>;
};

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

function compressSegments(seconds: number[]): Array<[number, number]> {
  if (seconds.length === 0) return [];
  const sorted = Array.from(new Set(seconds)).sort((a, b) => a - b);
  const ranges: Array<[number, number]> = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i += 1) {
    const cur = sorted[i];
    if (cur === prev + 1) {
      prev = cur;
    } else {
      ranges.push([start, prev]);
      start = cur;
      prev = cur;
    }
  }
  ranges.push([start, prev]);
  return ranges;
}

function expandSegments(
  segments: Array<[number, number]> | null | undefined,
  maxSeconds: number,
): number[] {
  if (!Array.isArray(segments) || segments.length === 0 || maxSeconds <= 0) return [];
  const out = new Set<number>();
  for (const seg of segments) {
    if (!Array.isArray(seg) || seg.length !== 2) continue;
    const s = Math.max(0, Math.floor(seg[0]));
    const e = Math.min(maxSeconds - 1, Math.floor(seg[1]));
    for (let i = s; i <= e; i += 1) {
      out.add(i);
    }
  }
  return Array.from(out).sort((a, b) => a - b);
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
  unit: LearningProgressUnitProp;
}) {
  const isPrototype = isPrototypeMode();
  const articleRef = useRef<HTMLElement>(null);
  const articleScrollStartedRef = useRef(false);
  const articleScrollIntentRef = useRef(false);
  const articleSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const videoSyncLastCountRef = useRef<number>(0);
  const videoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressRef = useRef<LearningProgress>(createInitialProgress(unit.slug));
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [progress, setProgress] = useState<LearningProgress>(progressRef.current);
  const [isReady, setIsReady] = useState(false);
  const [isGuest, setIsGuest] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState("Pengunjung");
  const [dbBacked, setDbBacked] = useState(Boolean(unit.dbBacked));
  const [articleContentId, setArticleContentId] = useState<string | null>(null);
  const [videoContentId, setVideoContentId] = useState<string | null>(null);
  const [dbAssessment, setDbAssessment] = useState<DbAssessment | null>(null);
  const [serverVideoDuration, setServerVideoDuration] = useState<number | null>(
    unit.videoDurationSeconds ?? null,
  );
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

  const levelCode = unit.levelCode ?? "LEVEL_1";
  const levelLabel =
    levelCode === "LEVEL_3"
      ? "Level 3"
      : levelCode === "LEVEL_2"
        ? "Level 2"
        : "Level 1";
  const levelBackHref =
    levelCode === "LEVEL_3"
      ? "/belajar/level-3"
      : levelCode === "LEVEL_2"
        ? "/belajar/level-2"
        : "/foundation";

  const assessmentQuestions = useMemo(() => {
    if (dbAssessment && dbAssessment.questions.length > 0) {
      return dbAssessment.questions.map((q) => ({
        questionCode: q.questionCode,
        question: q.questionText,
        options: q.options.map((o) => o.optionText),
      }));
    }
    return getAssessmentQuestionsForUnit(unit.slug);
  }, [dbAssessment, unit.slug]);

  const passScoreThreshold = dbAssessment?.passScorePercent ?? PASS_SCORE;

  const article = unit.media.find((medium) => medium.type === "ARTICLE");
  const video = unit.media.find((medium) => medium.type === "VIDEO");
  const videoDurationSeconds =
    serverVideoDuration ??
    unit.videoDurationSeconds ??
    (video?.durationMinutes ?? 0) * 60;
  const watchedVideoPercent =
    videoDurationSeconds > 0
      ? Math.min(
          100,
          Math.round((progress.watchedVideoSeconds.length / videoDurationSeconds) * 100),
        )
      : 0;
  const quizPassed = progress.attempts.some((attempt) => attempt.passed);
  const componentsProgress = [
    ...(article ? [progress.articleCompleted ? 100 : 0] : []),
    ...(video ? [progress.videoCompleted ? 100 : 0] : []),
    quizPassed ? 100 : 0,
  ];
  const completedComponents = componentsProgress.filter((value) => value === 100).length;
  const unitComplete =
    componentsProgress.length > 0 && completedComponents === componentsProgress.length;
  const rawTotalProgress = progressPercent(componentsProgress);
  // Jangan pernah tampilkan 100% sebelum seluruh komponen wajib benar-benar selesai
  const totalProgress = unitComplete ? 100 : Math.min(99, rawTotalProgress);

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

  const sendProgressEvent = useCallback(
    async (payload: {
      eventType:
        | "ARTICLE_OPENED"
        | "ARTICLE_PROGRESS_UPDATED"
        | "ARTICLE_COMPLETED"
        | "VIDEO_PLAYBACK_STARTED"
        | "VIDEO_PROGRESS_UPDATED"
        | "VIDEO_PLAYBACK_ENDED"
        | "UNIT_OPENED";
      contentId?: string;
      progressPercent?: number;
      positionSeconds?: number;
      watchedDurationSeconds?: number;
      watchedSegments?: Array<[number, number]>;
    }) => {
      if (!dbBacked || isGuest) return { ok: true };
      try {
        const res = await fetch(
          `/api/learning-progress/${encodeURIComponent(unit.slug)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        if (!res.ok) {
          setSaveError(true);
          return { ok: false };
        }
        setSaveError(false);
        return { ok: true, data: await res.json().catch(() => null) };
      } catch {
        setSaveError(true);
        return { ok: false };
      }
    },
    [dbBacked, isGuest, unit.slug],
  );

  const applyProgress = useCallback(
    (nextProgress: LearningProgress, allowGuest = false) => {
      if (isGuest && !allowGuest) return false;
      progressRef.current = nextProgress;
      setProgress(nextProgress);
      if (dbBacked) {
        setSaveError(false);
        return true;
      }
      try {
        window.localStorage.setItem(
          getProgressStorageKey(unit.slug, userId ?? undefined),
          JSON.stringify(nextProgress),
        );
        setSaveError(false);
        return true;
      } catch {
        setSaveError(true);
        return false;
      }
    },
    [dbBacked, isGuest, unit.slug, userId],
  );

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      const defaultProgress = createInitialProgress(unit.slug);
      let signedIn = false;
      let resolvedUserId: string | null = null;
      let displayName = "Pengunjung";

      try {
        const sRes = await fetch("/api/auth/session", { cache: "no-store" });
        if (sRes.ok) {
          const sData = (await sRes.json()) as {
            authenticated?: boolean;
            user?: { id?: string; fullName?: string } | null;
          };
          if (sData?.authenticated && sData.user?.id) {
            signedIn = true;
            resolvedUserId = sData.user.id;
            displayName = sData.user.fullName?.trim() || "Pengguna";
          }
        }
      } catch {
        signedIn = false;
      }

      if (cancelled) return;

      let loadedFromDb = false;
      let savedProgress = defaultProgress;
      let hadStorageError = false;

      if (signedIn || unit.dbBacked) {
        try {
          const pRes = await fetch(
            `/api/learning-progress/${encodeURIComponent(unit.slug)}`,
            { cache: "no-store" },
          );
          if (cancelled) return;

          if (pRes.ok) {
            const data = (await pRes.json()) as LearningProgressApiResponse;
            if (data?.ok) {
              loadedFromDb = true;
              setDbBacked(true);
              if (data.accessState && !isPrototype) {
                setLearningAccess(data.accessState);
              }

              const artContent = data.unit.contents.find(
                (c) => c.contentType === "ARTICLE",
              );
              const vidContent = data.unit.contents.find(
                (c) => c.contentType === "VIDEO",
              );
              setArticleContentId(artContent?.id ?? null);
              setVideoContentId(vidContent?.id ?? null);
              if (vidContent?.durationSeconds) {
                setServerVideoDuration(vidContent.durationSeconds);
              }
              setDbAssessment(data.assessment ?? null);

              const effectiveVidDur =
                vidContent?.durationSeconds ?? videoDurationSeconds;
              const artProg = artContent
                ? data.contentProgress.find((cp) => cp.contentId === artContent.id)
                : undefined;
              const vidProg = vidContent
                ? data.contentProgress.find((cp) => cp.contentId === vidContent.id)
                : undefined;

              const watchedSecs = expandSegments(
                vidProg?.watchedSegments,
                effectiveVidDur,
              );
              if (
                watchedSecs.length === 0 &&
                vidProg?.watchedDurationSeconds &&
                vidProg.watchedDurationSeconds > 0
              ) {
                const count = Math.min(
                  effectiveVidDur,
                  vidProg.watchedDurationSeconds,
                );
                for (let i = 0; i < count; i += 1) watchedSecs.push(i);
              }
              videoSyncLastCountRef.current = watchedSecs.length;

              const qLen = data.assessment?.questions.length ?? 2;
              const hydratedAttempts: AssessmentAttempt[] = data.attemptHistory
                .slice()
                .reverse()
                .map((att) => ({
                  id: att.attemptNumber,
                  status:
                    att.status === "GRADED"
                      ? ("GRADED" as const)
                      : att.status === "ABANDONED"
                        ? ("ABANDONED" as const)
                        : ("IN_PROGRESS" as const),
                  answers: Array.from({ length: qLen }, () => null),
                  startedAt: att.startedAt,
                  lastActivityAt: att.gradedAt ?? att.startedAt,
                  scorePercent: att.scorePercent ?? undefined,
                  passed: att.passed ?? undefined,
                  correctAnswers:
                    att.scorePercent !== null
                      ? Math.round((att.scorePercent / 100) * qLen)
                      : undefined,
                }));

              const artCompleted = artProg?.status === "COMPLETED";
              const artPct = artCompleted
                ? 100
                : Math.min(
                    99,
                    Math.round(
                      artProg?.readingProgressPercent ?? artProg?.progressPercent ?? 0,
                    ),
                  );
              const vidCompleted = vidProg?.status === "COMPLETED";

              savedProgress = {
                ...defaultProgress,
                articlePercent: artPct,
                articlePositionPercent: artPct,
                articleCompleted: artCompleted,
                videoPositionSeconds: Math.min(
                  effectiveVidDur,
                  vidProg?.playbackPositionSeconds ?? 0,
                ),
                watchedVideoSeconds: watchedSecs,
                videoCompleted: vidCompleted,
                attempts: hydratedAttempts,
                completedAt: data.unitProgress?.completedAt ?? null,
                lastActivityAt: data.unitProgress?.lastActivityAt ?? null,
              };

              if (signedIn && !data.unitProgress && data.accessState === "OPEN") {
                void fetch(
                  `/api/learning-progress/${encodeURIComponent(unit.slug)}`,
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ eventType: "UNIT_OPENED" }),
                  },
                ).catch(() => {});
              }
            }
          }
        } catch {
          loadedFromDb = false;
        }
      }

      if (!loadedFromDb && signedIn) {
        setDbBacked(false);
        try {
          const storageKey = getProgressStorageKey(
            unit.slug,
            resolvedUserId ?? undefined,
          );
          const stored = window.localStorage.getItem(storageKey);
          const parsedProgress = parseProgress(
            stored,
            unit.slug,
            videoDurationSeconds,
          );
          if (stored && !parsedProgress) hadStorageError = true;
          savedProgress = parsedProgress ?? defaultProgress;
          const normalized = abandonIdleAttempts(savedProgress, Date.now());
          if (normalized !== savedProgress) {
            window.localStorage.setItem(storageKey, JSON.stringify(normalized));
            savedProgress = normalized;
          }
        } catch {
          hadStorageError = true;
        }
      }

      if (cancelled) return;
      progressRef.current = savedProgress;
      setProgress(savedProgress);
      setIsGuest(!signedIn);
      setUserId(resolvedUserId);
      setUserName(displayName);
      setSaveError(hadStorageError);
      setIsReady(true);
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, [isPrototype, unit.dbBacked, unit.slug, videoDurationSeconds]);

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
      if (current.videoPositionSeconds >= videoDurationSeconds) {
        setIsPlaying(false);
        return;
      }

      const currentPosition = current.videoPositionSeconds;
      const watchedVideoSeconds = current.watchedVideoSeconds.includes(currentPosition)
        ? current.watchedVideoSeconds
        : [...current.watchedVideoSeconds, currentPosition].sort((a, b) => a - b);
      const videoPositionSeconds = Math.min(currentPosition + 1, videoDurationSeconds);
      const coveragePct = (watchedVideoSeconds.length / videoDurationSeconds) * 100;
      const alreadyCompleted = current.videoCompleted;
      const shouldComplete = alreadyCompleted || coveragePct >= VIDEO_COMPLETION_THRESHOLD;
      const justCompleted = !alreadyCompleted && shouldComplete;
      const nowIso = new Date().toISOString();
      const nextProgress: LearningProgress = {
        ...current,
        videoPositionSeconds,
        watchedVideoSeconds,
        videoCompleted: shouldComplete,
        lastActivityAt: nowIso,
      };

      if (!applyProgress(nextProgress)) {
        setIsPlaying(false);
        return;
      }

      if (dbBacked && videoContentId) {
        if (justCompleted) {
          videoSyncLastCountRef.current = watchedVideoSeconds.length;
          void sendProgressEvent({
            eventType: "VIDEO_PLAYBACK_ENDED",
            contentId: videoContentId,
            progressPercent: 100,
            positionSeconds: videoPositionSeconds,
            watchedDurationSeconds: watchedVideoSeconds.length,
            watchedSegments: compressSegments(watchedVideoSeconds),
          });
        } else if (watchedVideoSeconds.length - videoSyncLastCountRef.current >= 20) {
          videoSyncLastCountRef.current = watchedVideoSeconds.length;
          void sendProgressEvent({
            eventType: "VIDEO_PROGRESS_UPDATED",
            contentId: videoContentId,
            progressPercent: shouldComplete ? 100 : Math.min(99, Math.round(coveragePct)),
            positionSeconds: videoPositionSeconds,
            watchedDurationSeconds: watchedVideoSeconds.length,
            watchedSegments: compressSegments(watchedVideoSeconds),
          });
        }
      }

      if (justCompleted) {
        setToast("Video selesai. Cakupan tonton unik Anda sudah mencapai 90%.");
      }
      if (videoPositionSeconds >= videoDurationSeconds) {
        setIsPlaying(false);
      }
    }, VIDEO_TICK_MS);

    return () => {
      if (videoTimerRef.current) clearInterval(videoTimerRef.current);
      videoTimerRef.current = null;
    };
  }, [
    applyProgress,
    dbBacked,
    isGuest,
    isPlaying,
    sendProgressEvent,
    video,
    videoContentId,
    videoDurationSeconds,
  ]);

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
    // Cap di 99% selama tombol "Tandai Selesai" belum diklik
    const depth = Math.max(
      0,
      Math.min(
        99,
        Math.round(((viewportHeight - rect.top) / (rect.height + viewportHeight)) * 100),
      ),
    );
    if (depth <= progressRef.current.articlePercent) return;

    const nextProgress = {
      ...progressRef.current,
      articlePercent: depth,
      articlePositionPercent: depth,
      lastActivityAt: new Date().toISOString(),
    };
    applyProgress(nextProgress);

    if (dbBacked && articleContentId) {
      if (articleSyncTimerRef.current) clearTimeout(articleSyncTimerRef.current);
      articleSyncTimerRef.current = setTimeout(() => {
        void sendProgressEvent({
          eventType: "ARTICLE_PROGRESS_UPDATED",
          contentId: articleContentId,
          progressPercent: depth,
        });
      }, 650);
    }
  }, [applyProgress, articleContentId, dbBacked, isGuest, sendProgressEvent]);

  useEffect(() => {
    if (!isReady || isGuest) return;
    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      const currentY = window.scrollY;
      if (Math.abs(currentY - lastScrollY) === 0 && !articleScrollIntentRef.current) {
        return;
      }
      lastScrollY = currentY;
      articleScrollStartedRef.current = true;
      updateArticleProgress();
    };
    const handleResize = () => {
      if (articleScrollStartedRef.current) updateArticleProgress();
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
    };
  }, [isGuest, isReady, updateArticleProgress]);

  useEffect(
    () => () => {
      if (videoTimerRef.current) clearInterval(videoTimerRef.current);
      if (articleSyncTimerRef.current) clearTimeout(articleSyncTimerRef.current);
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
      const target =
        articleTop +
        articleRef.current.offsetHeight * (progress.articlePositionPercent / 100);
      window.scrollTo({
        top: Math.max(0, target - window.innerHeight / 2),
        behavior: "smooth",
      });
      return;
    }
    if (video && !progress.videoCompleted) {
      document
        .getElementById("video-player")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!quizPassed) {
      document
        .getElementById("mini-quiz")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    articleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function markArticleComplete() {
    if (isGuest) {
      setToast("Masuk untuk menyimpan progres dan menandai artikel selesai.");
      return;
    }
    if (progress.articlePercent < ARTICLE_COMPLETION_THRESHOLD) return;

    if (dbBacked && articleContentId) {
      const res = await sendProgressEvent({
        eventType: "ARTICLE_COMPLETED",
        contentId: articleContentId,
        progressPercent: 100,
      });
      if (!res.ok) {
        setToast(getStorageErrorMessage());
        return;
      }
      const completedAtFromServer =
        (res.data as { unitProgress?: { completedAt?: string | null } } | null)
          ?.unitProgress?.completedAt ?? null;
      const now = new Date().toISOString();
      const nextProgress: LearningProgress = {
        ...progress,
        articlePercent: 100,
        articlePositionPercent: 100,
        articleCompleted: true,
        lastActivityAt: now,
        completedAt: completedAtFromServer ?? progress.completedAt,
      };
      applyProgress(nextProgress);
      setToast("Artikel ditandai selesai dan tersimpan ke akun Anda.");
      return;
    }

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
    const clamped = Math.max(0, Math.min(videoDurationSeconds, seconds));
    const nextProgress = {
      ...progress,
      videoPositionSeconds: clamped,
      lastActivityAt: new Date().toISOString(),
    };
    if (!applyProgress(nextProgress)) return;
    if (dbBacked && videoContentId) {
      void sendProgressEvent({
        eventType: "VIDEO_PROGRESS_UPDATED",
        contentId: videoContentId,
        positionSeconds: clamped,
        watchedDurationSeconds: nextProgress.watchedVideoSeconds.length,
        watchedSegments: compressSegments(nextProgress.watchedVideoSeconds),
      });
    }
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
      const restarted = {
        ...progress,
        videoPositionSeconds: 0,
        lastActivityAt: new Date().toISOString(),
      };
      if (!applyProgress(restarted)) return;
      setIsPlaying(true);
      return;
    }
    const willPlay = !isPlaying;
    setIsPlaying(willPlay);
    if (!willPlay && dbBacked && videoContentId) {
      videoSyncLastCountRef.current = progressRef.current.watchedVideoSeconds.length;
      void sendProgressEvent({
        eventType: "VIDEO_PROGRESS_UPDATED",
        contentId: videoContentId,
        positionSeconds: progressRef.current.videoPositionSeconds,
        watchedDurationSeconds: progressRef.current.watchedVideoSeconds.length,
        watchedSegments: compressSegments(progressRef.current.watchedVideoSeconds),
      });
    }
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
      const firstUnanswered = existing.answers.findIndex((answer) => answer === null);
      setQuestionIndex(firstUnanswered < 0 ? 0 : firstUnanswered);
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
    if (!applyProgress({ ...progress, attempts: [...progress.attempts, attempt], lastActivityAt: now }))
      return;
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

    if (dbBacked && dbAssessment && dbAssessment.questions.length > 0) {
      try {
        const res = await fetch(
          `/api/learning-progress/${encodeURIComponent(unit.slug)}/quiz`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              assessmentId: dbAssessment.id,
              answers: dbAssessment.questions.map((q, idx) => ({
                questionId: q.id,
                selectedOptionCode:
                  q.options[activeAttempt.answers[idx] ?? 0]?.optionCode ?? "",
              })),
              submissionIdempotencyKey: `quiz-${unit.slug}-${crypto.randomUUID()}`,
            }),
          },
        );
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          attemptNumber?: number;
          scorePercent?: number;
          passed?: boolean;
          details?: Array<{ isCorrect: boolean; explanationText: string | null }>;
          unitProgress?: { completedAt?: string | null };
        } | null;

        if (!res.ok || !data?.ok) {
          setGrading(false);
          setToast("Penilaian server sementara gagal. Silakan kirim ulang jawaban.");
          return;
        }

        const now = new Date().toISOString();
        const details = data.details ?? [];
        const correctAnswers = details.filter((d) => d.isCorrect).length;
        const gradedAttempt: AssessmentAttempt = {
          ...activeAttempt,
          id: data.attemptNumber ?? activeAttempt.id,
          status: "GRADED",
          scorePercent: data.scorePercent ?? 0,
          correctAnswers,
          passed: Boolean(data.passed),
          feedback: details.map((d) => ({
            isCorrect: d.isCorrect,
            explanation:
              d.explanationText ??
              "Pembahasan tersimpan pada hasil evaluasi kuis.",
          })),
          lastActivityAt: now,
        };
        const attempts = progress.attempts.map((attempt) =>
          attempt.id === activeAttempt.id ? gradedAttempt : attempt,
        );
        setActiveAttemptId(gradedAttempt.id);
        applyProgress({
          ...progress,
          attempts,
          completedAt: data.unitProgress?.completedAt ?? progress.completedAt,
          lastActivityAt: now,
        });
        setGrading(false);
        setToast("Hasil kuis dinilai di server dan tersimpan ke akun Anda.");
        return;
      } catch {
        setGrading(false);
        setToast("Penilaian server sementara gagal. Silakan kirim ulang jawaban.");
        return;
      }
    }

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
    setToast("Progres di perangkat ini telah direset.");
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
      setToast(
        "Versi baru dimulai dari 0%. Riwayat versi sebelumnya tetap tersimpan pada demonstrasi ini.",
      );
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

  const headerNode = (
    <>
      <DemoBanner
        label="DATA SIMULASI"
        description="Progres artikel, video, dan kuis disimpan secara lokal untuk demonstrasi."
      />
      <SiteHeader
        ariaLabel="Navigasi belajar"
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Pusat Edukasi", href: "/education" },
          { label: "Level 1", href: "/foundation", active: levelCode === "LEVEL_1" },
          { label: "Level 2", href: "/belajar/level-2", active: levelCode === "LEVEL_2" },
          { label: "Level 3", href: "/belajar/level-3", active: levelCode === "LEVEL_3" },
        ]}
        rightSlot={
          <div className="flex items-center gap-2 text-xs font-semibold text-[#475569] sm:text-sm">
            <UserRound className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
            <span>{isGuest ? "Tamu" : userName}</span>
          </div>
        }
      />
    </>
  );

  if (learningAccess !== "OPEN") {
    const isLevel2 = learningAccess === "LEVEL_2_LOCKED";
    return (
      <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
        {headerNode}
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-7 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#F59E0B]/15 text-[#854D0E]">
              <LockKeyhole className="h-6 w-6" strokeWidth={2} />
            </span>
            <h1 className="mt-4 font-heading text-[28px] font-bold leading-tight md:text-4xl">
              {isLevel2
                ? "Kuota gratis Level 2 sudah habis"
                : "Materi Level 3 belum terbuka"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#475569]">
              {isLevel2
                ? "Keputusan akses dan waktu reset dikelola oleh sistem langganan. Progres belajar tidak berubah karena kuota."
                : "Hak akses Level 3 dikelola oleh sistem langganan dan kepemilikan konten. Progres belajar tidak berubah karena status akses."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                href={levelBackHref}
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
              >
                Kembali ke {levelLabel}
              </Link>
              <Link
                href="/paket"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A]"
              >
                Lihat paket belajar
              </Link>
            </div>
            {isPrototype && (
              <button
                type="button"
                onClick={() => setLearningAccess("OPEN")}
                className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl px-4 text-xs font-semibold text-[#475569] underline"
              >
                Kembali ke materi terbuka (demo)
              </button>
            )}
          </section>
        </main>
        <ComplianceFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      {headerNode}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-5">
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-[#475569]">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href={levelBackHref} className="hover:text-[#0D9488]">
                {levelLabel}
              </Link>
            </li>
            <li aria-hidden="true">›</li>
            <li className="font-semibold text-[#0F172A]">{unit.title}</li>
          </ol>
        </nav>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          {isPrototype && (
            <span className="rounded-full bg-[#0D9488]/10 px-3 py-1 text-xs font-bold text-[#0D9488]">
              DATA SIMULASI
            </span>
          )}
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#475569]">
            {levelLabel}
            {isPrototype ? ` · Versi demo ${progress.versionHistory.length + 1}` : ""}
          </span>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold tabular-nums text-[#475569]">
            ±{unit.durationMinutes} menit
          </span>
        </div>

        {isGuest && (
          <div role="status" className="mb-4 flex items-start gap-3 rounded-2xl border border-[#0D9488]/20 bg-[#0D9488]/[0.07] p-4 text-sm">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
            <p>
              Anda membaca sebagai tamu. Materi Level 1 tetap terbuka, tetapi progres dan attempt kuis tidak disimpan sampai Anda masuk.
            </p>
          </div>
        )}
        {versionNotice === "NEW_AVAILABLE" && (
          <div role="status" className="mb-4 flex items-start gap-3 rounded-2xl border border-[#0D9488]/20 bg-[#0D9488]/[0.07] p-4 text-sm">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
            <p>Versi materi baru tersedia untuk pelajar baru. Anda tetap melanjutkan versi yang sedang dipelajari.</p>
          </div>
        )}
        {versionNotice === "CRITICAL_CORRECTION" && (
          <div role="status" className="mb-4 flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#854D0E]">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
              <p>Materi ini memiliki koreksi penting. Versi baru dimulai dari 0%; riwayat versi sebelumnya tetap tersimpan.</p>
            </div>
            <button type="button" onClick={startCriticalVersion} disabled={isGuest} className="min-h-12 rounded-xl bg-[#F59E0B] px-4 font-semibold text-[#0F172A] disabled:opacity-50">
              Mulai versi baru
            </button>
          </div>
        )}
        {saveError && (
          <div role="status" className="mb-4 flex items-start gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#854D0E]">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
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
                  <h1 className="mt-1 font-heading text-[28px] font-bold leading-tight md:text-4xl">{unit.title}</h1>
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
                      {resumeLabel}<ArrowRight className="h-4 w-4" strokeWidth={2} />
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#475569]" aria-live="polite">
                      <span className={`h-2 w-2 rounded-full ${isGuest || saveError ? "bg-[#F59E0B]" : "bg-[#0D9488]"}`} />
                      {isGuest ? "Tidak disimpan (tamu)" : saveError ? "Belum tersimpan" : "Tersimpan"}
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
                          {!isGuest && value > 0 && (
                            <circle cx="60" cy="60" r="48" fill="none" stroke={value === 100 ? "#0D9488" : "#80CBC4"} strokeWidth="9" strokeDasharray={`${(segmentLength * value) / 100} ${circumference}`} />
                          )}
                        </g>
                      );
                    })}
                    <text x="60" y="58" textAnchor="middle" fill="#0F172A" fontSize="22" fontWeight="700" className="font-heading tabular-nums">
                      {isGuest ? "—" : `${totalProgress}%`}
                    </text>
                    <text x="60" y="75" textAnchor="middle" fill="#475569" fontSize="9">
                      {unitComplete ? "selesai" : "progres"}
                    </text>
                  </svg>
                </div>
              </div>
            </section>

            {unitComplete && (
              <section role="status" className="flex items-start gap-3 rounded-2xl border border-[#0D9488]/30 bg-[#0D9488]/[0.07] p-5">
                <CheckCircle2 className="h-6 w-6 shrink-0 text-[#0D9488]" strokeWidth={2} />
                <div>
                  <h2 className="font-heading font-bold">
                    Unit selesai pada{" "}
                    {progress.completedAt
                      ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(
                          new Date(progress.completedAt),
                        )
                      : getToday()}
                  </h2>
                  <p className="mt-1 text-sm text-[#475569]">
                    Semua komponen wajib telah selesai. Riwayat dan skor kuis tetap tersedia; Anda dapat mengulang materi kapan saja.
                  </p>
                </div>
              </section>
            )}

            {article && (
              <section ref={articleRef} id="article-content" className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-5" aria-labelledby="article-title">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 id="article-title" className="flex items-center gap-2 font-heading text-lg font-bold">
                      <BookOpen className="h-5 w-5 text-[#0D9488]" strokeWidth={2} />Artikel · {article.title}
                    </h2>
                    <p className="mt-1 text-xs text-[#475569]">
                      Wajib · {progress.articleCompleted ? "Selesai" : progress.articlePercent > 0 ? "Sedang berjalan" : "Belum dimulai"}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#80CBC4]/25 px-3 py-1 text-xs font-semibold text-[#0B5E57]">Wajib</span>
                </div>
                <div className="mt-4 space-y-4 text-[15px] leading-7 text-[#475569]">
                  {(article.body ?? []).map((paragraph, index) => (
                    <p key={`${index}-${paragraph.slice(0, 20)}`}>{paragraph}</p>
                  ))}
                  {unit.objectives.length > 0 && (
                    <p>
                      {unit.objectives
                        .map((item) => item.trim().replace(/\.+$/, ""))
                        .filter(Boolean)
                        .join(". ")}
                      .
                    </p>
                  )}
                </div>
                <div className="mt-5">
                  <div className="flex justify-between gap-3 text-xs text-[#475569]">
                    <span>Kedalaman baca</span>
                    <span className="tabular-nums">
                      {isGuest ? "Tidak dilacak" : `${progress.articleCompleted ? 100 : progress.articlePercent}%`}
                    </span>
                  </div>
                  <div className="relative mt-2 h-2 rounded-full bg-[#E2E8F0]" aria-hidden="true">
                    <div
                      className="h-2 rounded-full bg-[#0D9488] transition-[width]"
                      style={{
                        width: `${isGuest ? 0 : progress.articleCompleted ? 100 : progress.articlePercent}%`,
                      }}
                    />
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
                  onClick={() => void markArticleComplete()}
                  disabled={
                    isGuest ||
                    saveError ||
                    progress.articleCompleted ||
                    progress.articlePercent < ARTICLE_COMPLETION_THRESHOLD
                  }
                  className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#64748B]"
                >
                  <Check className="h-4 w-4" strokeWidth={2} />
                  {progress.articleCompleted ? "Sudah ditandai selesai" : "Tandai Selesai"}
                </button>
              </section>
            )}

            {video && (
              <section id="video-player" className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-5" aria-labelledby="video-title">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 id="video-title" className="flex items-center gap-2 font-heading text-lg font-bold">
                      <Play className="h-5 w-5 text-[#0D9488]" strokeWidth={2} />Video · {video.title.replace(/^Video:\s*/i, "")}
                    </h2>
                    <p className="mt-1 text-xs text-[#475569]">
                      Wajib · {progress.videoCompleted ? "Selesai" : progress.watchedVideoSeconds.length > 0 ? "Sedang berjalan" : "Belum dimulai"}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#80CBC4]/25 px-3 py-1 text-xs font-semibold text-[#0B5E57]">Wajib</span>
                </div>
                <div className="mt-4 grid min-h-48 place-items-center rounded-xl bg-[#0F172A] p-5 text-center text-white">
                  <div>
                    <p className="font-heading text-3xl font-bold tabular-nums">
                      {formatTime(progress.videoPositionSeconds)}{" "}
                      <span className="text-base font-medium text-white/65">/ {formatTime(videoDurationSeconds)}</span>
                    </p>
                    <p className="mt-2 text-xs text-white/70">Progres tonton dihitung saat pemutar aktif</p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={toggleVideoPlayback}
                        disabled={saveError}
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        {isPlaying ? <Pause className="h-4 w-4" strokeWidth={2} /> : <Play className="h-4 w-4" strokeWidth={2} />}
                        {isPlaying
                          ? "Jeda"
                          : progress.videoCompleted && progress.videoPositionSeconds >= videoDurationSeconds
                            ? "Putar ulang video"
                            : "Putar video"}
                      </button>
                      <button
                        type="button"
                        onClick={() => seekVideo(Math.min(180, videoDurationSeconds))}
                        disabled={saveError}
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        Lompat ke 03:00
                      </button>
                    </div>
                  </div>
                </div>
                <label htmlFor="video-seek-slider" className="mt-3 block">
                  <span className="sr-only">Pilih posisi video</span>
                  <input
                    id="video-seek-slider"
                    name="videoPosition"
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
                  {videoCoverage.map((watched, index) => (
                    <span key={index} className={`h-3 flex-1 rounded-sm ${watched ? "bg-[#0D9488]" : "bg-[#E2E8F0]"}`} />
                  ))}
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
                  <h2 id="quiz-title" className="flex items-center gap-2 font-heading text-lg font-bold">
                    <CircleHelp className="h-5 w-5 text-[#0D9488]" strokeWidth={2} />
                    Kuis mini · <span className="tabular-nums">{assessmentQuestions.length}</span> soal
                  </h2>
                  <p className="mt-1 text-xs text-[#475569]">
                    Wajib · lulus dengan nilai minimal <span className="tabular-nums">{passScoreThreshold}%</span>
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${quizPassed ? "bg-[#0D9488]/10 text-[#0B5E57]" : latest ? "bg-[#F59E0B]/15 text-[#854D0E]" : "bg-[#F1F5F9] text-[#475569]"}`}>
                  {quizPassed ? "Lulus" : latest ? "Belum lulus" : isGuest ? "Tidak dilacak" : "Belum dimulai"}
                </span>
              </div>
              <p className="mt-3 text-sm leading-6 text-[#475569]">
                Tanpa batas waktu, jumlah percobaan, atau jeda. Jawaban dinilai setelah Anda menekan Kirim.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={openQuiz}
                  disabled={isGuest || saveError}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#64748B]"
                >
                  {progress.attempts.some((attempt) => attempt.status === "IN_PROGRESS")
                    ? "Lanjutkan attempt"
                    : quizPassed
                      ? "Ulangi kuis"
                      : "Mulai kuis"}
                </button>
                <span className="text-sm tabular-nums text-[#475569]">
                  Terbaik {best ? `${best.scorePercent}%` : "—"} · Terbaru {latest ? `${latest.scorePercent}%` : "—"}
                </span>
              </div>
              {isGuest && (
                <Link href="/masuk?reason=required" className="mt-3 inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#0D9488]">
                  Masuk untuk mengerjakan kuis <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>
              )}
              <ul className="mt-4 divide-y divide-[#E2E8F0]" aria-label="Riwayat attempt kuis">
                {!isGuest && progress.attempts.length === 0 && (
                  <li className="py-2 text-sm text-[#475569]">Belum ada attempt.</li>
                )}
                {!isGuest &&
                  [...progress.attempts].reverse().map((attempt) => (
                    <li key={attempt.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                      <span className="tabular-nums">
                        Attempt #{attempt.id} ·{" "}
                        {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(
                          new Date(attempt.startedAt),
                        )}
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${attempt.status === "ABANDONED" ? "bg-[#F1F5F9] text-[#475569]" : attempt.passed ? "bg-[#0D9488]/10 text-[#0B5E57]" : attempt.status === "GRADED" ? "bg-[#F59E0B]/15 text-[#854D0E]" : "bg-[#80CBC4]/25 text-[#0B5E57]"}`}>
                        {attempt.status === "ABANDONED"
                          ? "Tidak dilanjutkan, bukan gagal"
                          : attempt.status === "IN_PROGRESS"
                            ? "Sedang dikerjakan"
                            : `${attempt.passed ? "Lulus" : "Belum lulus"} · ${attempt.scorePercent}%`}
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

            <section className="rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-5" aria-labelledby="supplementary-title">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 id="supplementary-title" className="flex items-center gap-2 font-heading text-base font-bold text-[#0F172A]">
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
                className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] px-3.5 py-1 text-sm text-[#475569]"
              >
                <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-[#0F172A]">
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
                ...(article
                  ? [
                      {
                        label: "Artikel",
                        percent: progress.articleCompleted
                          ? 100
                          : Math.min(99, progress.articlePercent),
                        done: progress.articleCompleted,
                        note:
                          !progress.articleCompleted &&
                          progress.articlePercent >= ARTICLE_COMPLETION_THRESHOLD
                            ? "Belum ditandai selesai"
                            : undefined,
                      },
                    ]
                  : []),
                ...(video
                  ? [
                      {
                        label: "Video",
                        percent: progress.videoCompleted
                          ? 100
                          : Math.min(99, watchedVideoPercent),
                        done: progress.videoCompleted,
                        note: undefined,
                      },
                    ]
                  : []),
                {
                  label: "Kuis mini",
                  percent: quizPassed ? 100 : 0,
                  done: quizPassed,
                  note: undefined,
                },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-3 border-t border-[#E2E8F0] py-3 text-sm first:mt-3">
                  <span className="flex items-center gap-2">
                    <span className={`grid h-5 w-5 place-items-center rounded-full ${item.done && !isGuest ? "bg-[#0D9488] text-white" : "border border-[#E2E8F0] text-transparent"}`}>
                      <Check className="h-3 w-3" strokeWidth={2} />
                    </span>
                    <span>
                      <span className="block">{item.label}</span>
                      {item.note && !isGuest ? (
                        <span className="block text-[11px] text-[#92400E]">{item.note}</span>
                      ) : null}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">{isGuest ? "—" : `${item.percent}%`}</span>
                </div>
              ))}
              <p className="mt-1 text-xs tabular-nums text-[#475569]">
                {isGuest
                  ? "Progres tamu tidak disimpan."
                  : `${completedComponents} dari ${componentsProgress.length} komponen wajib selesai.`}
              </p>
            </section>

            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h2 className="font-heading font-bold">Cara progres dihitung</h2>
              <ul className="mt-3 list-disc space-y-2 pl-4 text-sm leading-5 text-[#475569]">
                <li>Setiap komponen wajib memiliki bobot yang sama.</li>
                <li>Artikel selesai setelah dibaca ≥90% dan Anda menekan Tandai Selesai.</li>
                <li>Video selesai setelah ≥90% durasi unik benar-benar tertonton.</li>
                <li>Kuis lulus di nilai ≥{passScoreThreshold}%; attempt dapat diulang tanpa batas.</li>
                <li>Akses dan kuota tidak mengubah progres belajar.</li>
              </ul>
            </section>

            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 text-xs leading-5 text-[#475569]">
              <div className="flex items-center gap-2 font-bold text-[#0F172A]">
                <ShieldCheck className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />Disclaimer
              </div>
              <p className="mt-2">
                Kuis mengukur pemahaman materi edukasi, bukan sertifikasi kompetensi atau nasihat investasi. Kinerja masa lalu tidak menjamin kinerja masa depan.
              </p>
            </section>

            {isPrototype && (
              <details className="rounded-2xl border border-[#E2E8F0] bg-white px-4 py-2">
                <summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold">Simulasi state akses & versi</summary>
                <p className="mt-3 text-xs leading-5 text-[#475569]">Hanya untuk demonstrasi. Keputusan akses sebenarnya tetap dimiliki layanan langganan.</p>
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
                  <RotateCcw className="h-4 w-4" strokeWidth={2} />Reset progres demo
                </button>
              </details>
            )}
          </aside>
        </div>
      </main>

      <ComplianceFooter bottomClearanceClass="pb-24 md:pb-8" />

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E2E8F0] bg-white p-3 md:hidden">
        <button type="button" onClick={focusResumeTarget} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">
          {resumeLabel}<ArrowRight className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>

      <dialog ref={dialogRef} onCancel={(event) => { event.preventDefault(); closeQuiz(); }} className="m-0 mt-auto max-h-[90vh] w-full max-w-xl rounded-t-2xl p-0 backdrop:bg-[#0F172A]/60 md:m-auto md:rounded-2xl">
        <div className="max-h-[90vh] overflow-y-auto bg-white p-5 md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-bold">{grading ? "Menilai jawaban Anda" : "Kuis mini"}</h2>
              {activeAttempt && (
                <p className="mt-1 text-xs tabular-nums text-[#475569]">
                  Attempt #{activeAttempt.id} · {grading ? "Menilai…" : `Soal ${questionIndex + 1} dari ${assessmentQuestions.length}`}
                </p>
              )}
            </div>
            <button type="button" onClick={closeQuiz} aria-label="Tutup kuis" disabled={grading} className="grid h-12 w-12 place-items-center rounded-xl hover:bg-[#F9FAFB] disabled:opacity-50">
              <X className="h-5 w-5" strokeWidth={2} />
            </button>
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
                {assessmentQuestions.map((_, index) => (
                  <span key={index} className={`h-1.5 flex-1 rounded-full ${index <= questionIndex ? "bg-[#0D9488]" : "bg-[#E2E8F0]"}`} />
                ))}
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
              <p className="mt-4 flex items-center gap-2 text-xs text-[#475569]">
                <Clock3 className="h-4 w-4" strokeWidth={2} />Tidak ada batas waktu. Jawaban dinilai setelah Anda menekan Kirim.
              </p>
              <div className="mt-5 flex justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setQuestionIndex((index) => Math.max(0, index - 1))}
                  disabled={questionIndex === 0}
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                {questionIndex < assessmentQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setQuestionIndex((index) => Math.min(assessmentQuestions.length - 1, index + 1))}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white"
                  >
                    Lanjut<ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void submitQuiz()}
                    disabled={activeAttempt.answers.some((answer) => answer === null) || saveError}
                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white disabled:bg-[#E2E8F0] disabled:text-[#64748B]"
                  >
                    Kirim jawaban
                  </button>
                )}
              </div>
            </>
          ) : activeAttempt?.status === "GRADED" ? (
            <div>
              <div className="text-center">
                <p className="font-heading text-6xl font-extrabold tabular-nums">{activeAttempt.scorePercent}%</p>
                <p className="mt-1 text-sm tabular-nums text-[#475569]">
                  {activeAttempt.correctAnswers} dari {assessmentQuestions.length} benar
                </p>
                <span className={`mt-3 inline-flex rounded-full px-3 py-1.5 text-sm font-semibold ${activeAttempt.passed ? "bg-[#0D9488]/10 text-[#0B5E57]" : "bg-[#F59E0B]/15 text-[#854D0E]"}`}>
                  {activeAttempt.passed ? "Lulus" : `Belum lulus, batas ${passScoreThreshold}%`}
                </span>
                <p className="mt-3 text-sm text-[#475569]">
                  {activeAttempt.passed
                    ? "Pemahaman Anda sudah sesuai target materi."
                    : "Belum lulus kali ini. Itu wajar. Baca pembahasannya, lalu coba lagi kapan pun."}
                </p>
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
                <button type="button" onClick={closeQuiz} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold">
                  Tutup
                </button>
                <button type="button" onClick={retryQuiz} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">
                  Coba lagi<RotateCcw className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
              <p className="mt-4 text-xs text-[#475569]">
                Kuis ini mengukur pemahaman materi edukasi, bukan sertifikasi kompetensi atau nasihat investasi.
              </p>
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
