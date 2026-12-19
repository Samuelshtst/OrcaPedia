import type {
  CatalogueDataMode,
  CatalogueEnvironment,
  MutualFundCategoryCode,
  ProductFilterRuleSetStatus,
  RiskCategory,
  RiskLabelMappingReviewStatus,
  RiskLabelSourceRefType,
} from "@prisma/client";

export const RISK_FILTER_SCHEMA_VERSION = "dt26-v1.0";
export const RISK_FILTER_FRESHNESS_DAYS = 60;

export const ALLOWED_METHODOLOGY_CODES = [
  "RISK_BASED_FILTER_V1",
] as const;
export type AllowedMethodologyCode = (typeof ALLOWED_METHODOLOGY_CODES)[number];

export const ALLOWED_METHODOLOGY_VERSIONS = ["1.0.0"] as const;

export const ALLOWED_SORT_CODES = [
  "name_asc",
  "name_desc",
  "updated_desc",
] as const;
export type RiskFilterSortCode = (typeof ALLOWED_SORT_CODES)[number];

export const ALLOWED_SORT_PRIORITY_CODES = [
  "NAME_ASC",
  "NAME_DESC",
  "UPDATED_DESC",
] as const;
export type SortPriorityCode = (typeof ALLOWED_SORT_PRIORITY_CODES)[number];

export const ALLOWED_CATEGORY_CODES: readonly MutualFundCategoryCode[] = [
  "RDPU",
  "RDPT",
  "RD_CAMPURAN",
  "RD_SAHAM",
] as const;

export const ALLOWED_RISK_CATEGORIES: readonly RiskCategory[] = [
  "CONSERVATIVE",
  "MODERATE",
  "AGGRESSIVE",
] as const;

export const RISK_CATEGORY_LABELS: Record<RiskCategory, string> = {
  CONSERVATIVE: "Konservatif",
  MODERATE: "Moderat",
  AGGRESSIVE: "Agresif",
};

export const CATEGORY_SHORT_LABELS: Record<MutualFundCategoryCode, string> = {
  RDPU: "RD Pasar Uang",
  RDPT: "RD Pendapatan Tetap",
  RD_CAMPURAN: "RD Campuran",
  RD_SAHAM: "RD Saham",
};

export type PersonalFilterStatus =
  | "APPLIED"
  | "DISABLED_BY_USER"
  | "UNAUTHENTICATED"
  | "NO_VALID_PROFILE"
  | "RULESET_UNAVAILABLE"
  | "RULESET_CONFLICT"
  | "NO_MATCHING_RULE";

export type RiskEvaluationStatus =
  | "EDUCATIONAL_WARNING"
  | "NO_WARNING"
  | "RISK_UNCLASSIFIED"
  | "LABEL_STALE"
  | "NOT_EVALUATED";

export type ProductInclusionStatus = "INCLUDED" | "EXCLUDED";

export type RiskFactSourceDomain = "PB22_METRIC" | "PB25_DETAIL_SOURCE";

export interface PersonalFilterContextDTO {
  authenticated: boolean;
  hasValidProfile: boolean;
  riskAssessmentResultId: string | null;
  attemptId: string | null;
  templateCode: string | null;
  templateVersion: number | null;
  riskCategory: RiskCategory | null;
  riskCategoryLabel: string | null;
  goalQuestionCode: string | null;
  goalOptionCode: string | null;
  goalOptionLabel: string | null;
  horizonQuestionCode: string | null;
  horizonOptionCode: string | null;
  horizonOptionLabel: string | null;
  // Readiness context terpisah dari riskCategory (BR-08, DT-26 §4.1)
  financialReadinessStatus: string | null;
  financialReadinessLabel: string | null;
  isFinanciallyNotReady: boolean;
  submittedAt: string | null;
  profileCalculatedAt: string | null;
}

export interface ProductRiskAttributeDTO {
  productId: string;
  productRiskLabel: string | null;
  riskLabelScheme: string | null;
  sourceOwnerDomain: RiskFactSourceDomain | null;
  sourceReference: string | null;
  verifiedStatus: "VERIFIED" | "CONFLICT" | "MISSING" | "UNVERIFIED";
  dataAsOf: string | null;
  verifiedAt: string | null;
  validUntil: string | null;
  isStale: boolean;
  dataMode: CatalogueDataMode;
}

export interface RiskWarningDetailDTO {
  warningCode: string;
  title: string;
  message: string;
  sourceLabelText: string;
  sourceSchemeCode: string;
  mappedRank: number;
  maxRankScale: number;
  profileThresholdRank: number;
  profileCategoryLabel: string;
  ruleSetCode: string;
  ruleSetVersion: number;
  explanationNote: string;
}

export interface RiskEvaluationDTO {
  status: RiskEvaluationStatus;
  reasonCode: string;
  statusLabel: string;
  statusDescription: string;
  warningDetail: RiskWarningDetailDTO | null;
}

export interface FilteredProductItemDTO {
  id: string;
  externalProductCode: string | null;
  productName: string;
  categoryCode: MutualFundCategoryCode;
  categoryLabel: string;
  categoryShortLabel: string;
  investmentManager: {
    id: string;
    displayName: string;
  };
  dataMode: CatalogueDataMode;
  environment: CatalogueEnvironment;
  updatedAt: string;
  sourceSummary: {
    sourceName: string;
    dataAsOf: string | null;
    verifiedAt: string | null;
  } | null;
  riskAttribute: ProductRiskAttributeDTO;
  inclusionStatus: ProductInclusionStatus;
  inclusionReasonCode: string;
  riskEvaluation: RiskEvaluationDTO;
}

export interface ActiveRuleSetSummaryDTO {
  id: string;
  ruleSetCode: string;
  versionNumber: number;
  displayName: string;
  methodologyCode: string;
  methodologyVersion: string;
  schemaVersion: string;
  effectiveFrom: string;
  effectiveUntil: string | null;
  dataMode: CatalogueDataMode;
  environment: CatalogueEnvironment;
  matchedRule: {
    id: string;
    profileCategory: RiskCategory;
    goalOptionCode: string | null;
    horizonOptionCode: string | null;
    maxProductRiskLevelRank: number | null;
    preferredCategoryCodes: MutualFundCategoryCode[];
    excludedCategoryCodes: MutualFundCategoryCode[];
    sortPriorityCode: string;
    warningPolicyCode: string | null;
    publicExplanationCode: string;
  } | null;
  publicCriteriaSummary: string[];
}

export interface FilterDisclosureDTO {
  code: string;
  title: string;
  text: string;
}

export interface FilterManagerOptionDTO {
  id: string;
  displayName: string;
  productCount: number;
}

export interface RiskFilterResponseDTO {
  correlationId: string;
  generatedAt: string;
  isPrototypeSimulation: boolean;
  environment: CatalogueEnvironment;
  dataMode: CatalogueDataMode;
  personalFilterRequested: boolean;
  personalFilterStatus: PersonalFilterStatus;
  fallbackMessage: string | null;
  personalContext: PersonalFilterContextDTO;
  activeRuleSet: ActiveRuleSetSummaryDTO | null;
  appliedSort: RiskFilterSortCode;
  sortNote: string;
  availableManagers: FilterManagerOptionDTO[];
  includedItems: FilteredProductItemDTO[];
  excludedItems: FilteredProductItemDTO[];
  totalPublishedCount: number;
  disclosures: FilterDisclosureDTO[];
}

export interface FilterExplanationDTO {
  explanationCode: string;
  ruleSetVersion: string | null;
  title: string;
  methodologySummary: string;
  criteriaNotes: string[];
  limitations: string[];
  disclaimer: string;
}

export interface AdminRuleSetSummaryDTO {
  id: string;
  ruleSetCode: string;
  versionNumber: number;
  displayName: string;
  methodologyCode: string;
  methodologyVersion: string;
  schemaVersion: string;
  status: ProductFilterRuleSetStatus;
  environment: CatalogueEnvironment;
  dataMode: CatalogueDataMode;
  effectiveFrom: string;
  effectiveUntil: string | null;
  configHash: string;
  changeSummary: string | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
  publishedAt: string | null;
  profileRuleCount: number;
  mappingCount: number;
  approvedMappingCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProfileRuleDTO {
  id: string;
  ruleSetId: string;
  profileCategory: RiskCategory;
  templateCode: string | null;
  goalQuestionCode: string | null;
  goalOptionCode: string | null;
  horizonQuestionCode: string | null;
  horizonOptionCode: string | null;
  allowWildcard: boolean;
  maxProductRiskLevelRank: number | null;
  preferredCategoryCodes: MutualFundCategoryCode[];
  excludedCategoryCodes: MutualFundCategoryCode[];
  sortPriorityCode: string;
  warningPolicyCode: string | null;
  publicExplanationCode: string;
  priorityOrder: number;
  isEnabled: boolean;
}

export interface AdminRiskMappingDTO {
  id: string;
  ruleSetId: string;
  sourceSchemeCode: string;
  sourceLabelCode: string;
  sourceLabelText: string;
  normalizedMatchKey: string;
  riskLevelRank: number;
  publicBandLabelCode: string | null;
  sourceReferenceType: RiskLabelSourceRefType;
  reviewStatus: RiskLabelMappingReviewStatus;
  reviewNotes: string | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
}
