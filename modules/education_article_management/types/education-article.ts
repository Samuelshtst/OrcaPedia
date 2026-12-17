export type EducationLevel = 1 | 2 | 3;

export type ArticleVersionStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "PUBLISHED"
  | "SUPERSEDED";

export type EducationTopic = {
  code: string;
  name: string;
  active: boolean;
};

export type ArticleSource = {
  title: string;
  url: string;
};

export type EducationArticleVersion = {
  versionNumber: number;
  status: ArticleVersionStatus;
  title: string;
  excerpt: string;
  paragraphs: string[];
  level: EducationLevel;
  topicCode: string;
  estimatedReadMinutes: number;
  updatedAt: string;
  publishedAt?: string;
  authorName: string;
  reviewerName?: string;
  reviewNotes?: string;
  learningUnitCode?: string;
  sources: ArticleSource[];
  hasExternalData: boolean;
  isSponsored: boolean;
  sponsorName?: string;
  sponsorDisclosureReference?: string;
  sponsorDisclosureApproved?: boolean;
};

export type EducationArticle = {
  id: string;
  articleCode: string;
  slug: string;
  ownerName: string;
  archived: boolean;
  versions: EducationArticleVersion[];
};
