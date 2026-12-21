export type LearningTopic = "ffs" | "fees" | "performance" | "cases";

export type LearningPlan = "FREE" | "BASIC" | "PLUS" | "PREMIUM";

export type LearningServiceCondition =
  | "normal"
  | "entitlement-pending"
  | "quota-unavailable"
  | "progress-sync-pending";

export type UnitAccessState =
  | "unlimited"
  | "reaccess"
  | "new"
  | "waiting"
  | "unavailable";

export type Level2QuotaState = {
  consumedUnitIds: string[];
  resetAt: number | null;
};

export type IntermediateLearningUnit = {
  id: string;
  slug?: string;
  topic: LearningTopic;
  title: string;
  summary: string;
  durationMinutes: number;
  inLearningPath: boolean;
  article: {
    title: string;
    paragraphs: string[];
    keyPoints: string[];
  };
  video?: {
    title: string;
    durationMinutes: number;
  };
};
