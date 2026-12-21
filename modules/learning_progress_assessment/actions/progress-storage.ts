import type {
  ArchivedLearningVersion,
  AssessmentAttempt,
  LearningProgress,
} from "@/modules/learning_progress_assessment/types/learning-progress";

const STORAGE_PREFIX = "orcapedia-learning-progress-demo-v1";

export function getProgressStorageKey(unitSlug: string, userId?: string) {
  return `${STORAGE_PREFIX}:${userId ?? "anon"}:${unitSlug}`;
}

export function createInitialProgress(unitSlug: string): LearningProgress {
  return {
    schemaVersion: 1,
    unitSlug,
    versionHistory: [],
    articlePercent: 0,
    articlePositionPercent: 0,
    articleCompleted: false,
    videoPositionSeconds: 0,
    watchedVideoSeconds: [],
    videoCompleted: false,
    attempts: [],
    completedAt: null,
    lastActivityAt: null,
  };
}

function isAttempt(value: unknown): value is AssessmentAttempt {
  if (typeof value !== "object" || value === null) return false;
  const attempt = value as Partial<AssessmentAttempt>;
  return (
    typeof attempt.id === "number" &&
    (attempt.status === "IN_PROGRESS" ||
      attempt.status === "GRADED" ||
      attempt.status === "ABANDONED") &&
    Array.isArray(attempt.answers) &&
    attempt.answers.length >= 1 &&
    attempt.answers.every((answer) => answer === null || Number.isInteger(answer)) &&
    typeof attempt.startedAt === "string" &&
    Number.isFinite(Date.parse(attempt.startedAt)) &&
    typeof attempt.lastActivityAt === "string" &&
    Number.isFinite(Date.parse(attempt.lastActivityAt)) &&
    (attempt.scorePercent === undefined ||
      (typeof attempt.scorePercent === "number" &&
        attempt.scorePercent >= 0 &&
        attempt.scorePercent <= 100)) &&
    (attempt.correctAnswers === undefined ||
      (Number.isInteger(attempt.correctAnswers) && attempt.correctAnswers >= 0)) &&
    (attempt.passed === undefined || typeof attempt.passed === "boolean") &&
    (attempt.status !== "GRADED" ||
      (typeof attempt.scorePercent === "number" &&
        Number.isFinite(attempt.scorePercent) &&
        typeof attempt.correctAnswers === "number" &&
        attempt.correctAnswers <= attempt.answers.length &&
        typeof attempt.passed === "boolean"))
  );
}

function isArchivedVersion(value: unknown): value is ArchivedLearningVersion {
  if (typeof value !== "object" || value === null) return false;
  const version = value as Partial<ArchivedLearningVersion>;
  return (
    Number.isInteger(version.version) &&
    typeof version.archivedAt === "string" &&
    Number.isFinite(Date.parse(version.archivedAt)) &&
    typeof version.articleCompleted === "boolean" &&
    typeof version.videoCompleted === "boolean" &&
    Array.isArray(version.attempts) &&
    version.attempts.every(isAttempt)
  );
}

export function parseProgress(
  serialized: string | null,
  unitSlug: string,
  videoDurationSeconds: number,
): LearningProgress | null {
  if (!serialized) return null;

  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch {
    return null;
  }

  if (typeof value !== "object" || value === null) return null;
  const progress = value as Partial<LearningProgress>;
  const validPercentage = (number: unknown) =>
    typeof number === "number" && Number.isFinite(number) && number >= 0 && number <= 100;

  if (
    progress.schemaVersion !== 1 ||
    progress.unitSlug !== unitSlug ||
    (progress.versionHistory !== undefined &&
      (!Array.isArray(progress.versionHistory) ||
        !progress.versionHistory.every(isArchivedVersion))) ||
    !validPercentage(progress.articlePercent) ||
    !validPercentage(progress.articlePositionPercent) ||
    typeof progress.articleCompleted !== "boolean" ||
    !Number.isInteger(progress.videoPositionSeconds) ||
    typeof progress.videoPositionSeconds !== "number" ||
    progress.videoPositionSeconds < 0 ||
    progress.videoPositionSeconds > videoDurationSeconds ||
    !Array.isArray(progress.watchedVideoSeconds) ||
    !progress.watchedVideoSeconds.every(
      (second) =>
        Number.isInteger(second) &&
        second >= 0 &&
        second < videoDurationSeconds,
    ) ||
    new Set(progress.watchedVideoSeconds).size !== progress.watchedVideoSeconds.length ||
    typeof progress.videoCompleted !== "boolean" ||
    !Array.isArray(progress.attempts) ||
    !progress.attempts.every(isAttempt) ||
    !(progress.completedAt === null ||
      (typeof progress.completedAt === "string" &&
        Number.isFinite(Date.parse(progress.completedAt)))) ||
    !(progress.lastActivityAt === null ||
      (typeof progress.lastActivityAt === "string" &&
        Number.isFinite(Date.parse(progress.lastActivityAt))))
  ) {
    return null;
  }

  return {
    ...(progress as LearningProgress),
    versionHistory: progress.versionHistory ?? [],
  };
}

export function abandonIdleAttempts(
  progress: LearningProgress,
  now: number,
): LearningProgress {
  const attempts = progress.attempts.map((attempt) => {
    const lastActivityAt = Date.parse(attempt.lastActivityAt);
    if (
      attempt.status === "IN_PROGRESS" &&
      Number.isFinite(lastActivityAt) &&
      now - lastActivityAt >= 24 * 60 * 60 * 1000
    ) {
      return { ...attempt, status: "ABANDONED" as const };
    }
    return attempt;
  });

  return attempts.some((attempt, index) => attempt !== progress.attempts[index])
    ? { ...progress, attempts }
    : progress;
}
