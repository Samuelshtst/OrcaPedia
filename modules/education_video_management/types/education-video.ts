import type { EducationLevel } from "@/modules/education_article_management/types/education-article";

export type EducationVideoVersionStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "PUBLISHED"
  | "SUPERSEDED";

export type VideoMediaStatus =
  | "PENDING"
  | "PROCESSING"
  | "READY"
  | "FAILED"
  | "NOT_REQUIRED";

export type VideoTextTrack = {
  id: string;
  type: "SUBTITLE" | "CAPTION" | "TRANSCRIPT";
  languageCode: string;
  status: "DRAFT" | "READY" | "PUBLISHED" | "INVALID" | "ARCHIVED";
  cues: { timeSeconds: number; text: string }[];
};

export type EducationVideoSource = {
  title: string;
  url?: string;
  rightsReference?: string;
  attributionText?: string;
  verified: boolean;
};

export type EducationVideoVersion = {
  versionNumber: number;
  status: EducationVideoVersionStatus;
  title: string;
  excerpt: string;
  level: EducationLevel;
  topicCode: string;
  durationSeconds?: number;
  mediaStatus: VideoMediaStatus;
  processingProgress?: number;
  authorName: string;
  reviewerName?: string;
  reviewNotes?: string;
  updatedAt: string;
  publishedAt?: string;
  isSponsored: boolean;
  sponsorName?: string;
  sponsorDisclosureReference?: string;
  sponsorDisclosureApproved?: boolean;
  hasExternalMedia: boolean;
  sources: EducationVideoSource[];
  textTracks: VideoTextTrack[];
};

export type EducationVideo = {
  id: string;
  videoCode: string;
  slug: string;
  ownerName: string;
  archived: boolean;
  versions: EducationVideoVersion[];
};
