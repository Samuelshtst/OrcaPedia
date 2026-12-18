export type FoundationFormat = "ARTICLE" | "VIDEO" | "ARTICLE_VIDEO";

export type FoundationMedium = {
  type: "ARTICLE" | "VIDEO";
  title: string;
  durationMinutes: number;
  body?: string[];
};

export type FoundationModule = {
  code: "A" | "B" | "C" | "D" | "E" | "F";
  title: string;
  description: string;
};

export type FoundationUnit = {
  code: string;
  slug: string;
  moduleCode: FoundationModule["code"];
  title: string;
  summary: string;
  objectives: string[];
  format: FoundationFormat;
  durationMinutes: number;
  media: FoundationMedium[];
  core: boolean;
  inLearningPath: boolean;
  opened: boolean;
  status: "PUBLISHED" | "DRAFT" | "IN_REVIEW" | "APPROVED" | "REJECTED";
};
