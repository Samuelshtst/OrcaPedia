export type AdvancedLearningTopic =
  | "ffs"
  | "risk"
  | "concentration"
  | "benchmark"
  | "composition"
  | "macro"
  | "case-study"
  | "simulation";

export type AdvancedLearningUnit = {
  id: string;
  slug: string;
  code: string;
  topic: AdvancedLearningTopic;
  title: string;
  summary: string;
  durationMinutes: number;
  objectives: string[];
  hasArticle: boolean;
  hasVideo: boolean;
  previewEnabled: boolean;
  articlePreviewPercent: number;
  videoPreviewSeconds: number | null;
  articlePreview?: string;
};
