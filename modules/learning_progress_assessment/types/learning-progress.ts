export type AttemptStatus = "IN_PROGRESS" | "GRADED" | "ABANDONED";

export type AssessmentAttempt = {
  id: number;
  status: AttemptStatus;
  answers: (number | null)[];
  startedAt: string;
  lastActivityAt: string;
  scorePercent?: number;
  correctAnswers?: number;
  passed?: boolean;
  feedback?: Array<{ isCorrect: boolean; explanation: string }>;
};

export type ArchivedLearningVersion = {
  version: number;
  archivedAt: string;
  articleCompleted: boolean;
  videoCompleted: boolean;
  attempts: AssessmentAttempt[];
};

export type LearningProgress = {
  schemaVersion: 1;
  unitSlug: string;
  versionHistory: ArchivedLearningVersion[];
  articlePercent: number;
  articlePositionPercent: number;
  articleCompleted: boolean;
  videoPositionSeconds: number;
  watchedVideoSeconds: number[];
  videoCompleted: boolean;
  attempts: AssessmentAttempt[];
  completedAt: string | null;
  lastActivityAt: string | null;
};

export type LearningAccess = "OPEN" | "LEVEL_2_LOCKED" | "LEVEL_3_LOCKED";

export type LearningVersionNotice = "NORMAL" | "NEW_AVAILABLE" | "CRITICAL_CORRECTION";
