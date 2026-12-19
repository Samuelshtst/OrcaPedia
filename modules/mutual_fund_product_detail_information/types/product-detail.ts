import type {
  CatalogueDataMode,
  CatalogueEnvironment,
  MutualFundCategoryCode,
  ProductDetailPublicationStatus,
  ProductDetailSourceOwnerDomain,
  ProductDetailVerificationStatus,
} from "@prisma/client";

export const PRODUCT_DETAIL_SCHEMA_VERSION = "pb25-v1.0";
export const PRODUCT_DETAIL_FRESHNESS_DAYS = 60;

export const ALLOWED_DETAIL_FIELD_CODES = [
  "BANK_CUSTODIAN_NAME",
  "PRODUCT_RISK_LABEL",
] as const;

export type DetailFieldCode = (typeof ALLOWED_DETAIL_FIELD_CODES)[number];

export const ALLOWED_SOURCE_RECORD_TYPES_BY_DOMAIN: Record<
  ProductDetailSourceOwnerDomain,
  readonly string[]
> = {
  PB22: ["FFS_SOURCE_DOCUMENT", "FFS_METRIC_VALUE"],
  PB24: ["PRODUCT_DATA_SOURCE"],
  APPROVED_EXTERNAL: ["OFFICIAL_SOURCE_REFERENCE"],
};

export type DetailPerformancePeriodKey = "1B" | "3B" | "6B" | "1T" | "YTD";

export const PERFORMANCE_PERIOD_OPTIONS: Array<{
  key: DetailPerformancePeriodKey;
  label: string;
  minCalendarDays: number;
  targetCalendarDays: number | null; // null = YTD
}> = [
  { key: "1B", label: "1B", minCalendarDays: 20, targetCalendarDays: 30 },
  { key: "3B", label: "3B", minCalendarDays: 75, targetCalendarDays: 90 },
  { key: "6B", label: "6B", minCalendarDays: 165, targetCalendarDays: 180 },
  { key: "1T", label: "1T", minCalendarDays: 345, targetCalendarDays: 365 },
  { key: "YTD", label: "YTD", minCalendarDays: 1, targetCalendarDays: null },
];

export type GroupFreshnessStatus =
  | "FRESH"
  | "STALE"
  | "PARTIAL"
  | "MISSING"
  | "UNCONFIRMED"
  | "CONFLICT"
  | "ERROR";

export type FieldResolutionStatus =
  | "AVAILABLE"
  | "MISSING"
  | "CONFLICT"
  | "REVOKED";

export type AperdAvailabilityStatus =
  | "AVAILABLE"
  | "PENDING_VERIFICATION"
  | "NOT_AVAILABLE"
  | "OUTDATED_NEEDS_UPDATE";

export interface ProductIdentityDTO {
  id: string;
  externalProductCode: string | null;
  productName: string;
  categoryCode: MutualFundCategoryCode;
  categoryLabel: string;
  categoryShortLabel: string;
  investmentManager: {
    id: string;
    displayName: string;
    legalName: string;
  };
  catalogueStatus: string;
  dataMode: CatalogueDataMode;
  environment: CatalogueEnvironment;
  publishedAt: string | null;
  updatedAt: string;
}

export interface DetailFieldProvenanceDTO {
  fieldCode: DetailFieldCode;
  sourceOwnerDomain: ProductDetailSourceOwnerDomain | "PB22_METRIC";
  sourceRecordType: string;
  sourceLabel: string;
  sourceDocumentPage: string | null;
  sourceUrl: string | null;
  dataAsOf: string | null;
  retrievedAt: string;
  verifiedAt: string | null;
  verificationStatus: ProductDetailVerificationStatus;
}

export interface ResolvedDetailFieldDTO {
  value: string | null;
  status: FieldResolutionStatus;
  scheme?: string | null;
  sourceOwner: "PB22" | "PB25" | null;
  conflictMessage?: string | null;
  provenance: DetailFieldProvenanceDTO | null;
}

export interface DetailMetadataDTO {
  versionId: string | null;
  versionNumber: number | null;
  publicationStatus: ProductDetailPublicationStatus | null;
  bankCustodian: ResolvedDetailFieldDTO;
  productRiskLabel: ResolvedDetailFieldDTO;
}

export interface DetailFfsMetricDTO {
  metricCode: string;
  label: string;
  valueNumeric: number | null;
  valueText: string | null;
  displayValue: string | null;
  unitCode: string | null;
  currencyCode: string | null;
  periodLabel: string | null;
  componentStatus: string;
  dataAsOf: string;
}

export interface DetailAssetAllocationDTO {
  categoryCode: string;
  label: string;
  weightPercentage: number | null;
  displayWeight: string | null;
  color: string;
}

export interface DetailTopHoldingDTO {
  rankPosition: number;
  holdingName: string;
  holdingType: string | null;
  weightPercentage: number | null;
  displayWeight: string | null;
}

export interface DetailFfsSummaryDTO {
  sectionStatus: "OK" | "MISSING" | "ERROR";
  snapshotId: string | null;
  snapshotCode: string | null;
  reportingPeriodLabel: string | null;
  dataAsOf: string | null;
  publishedAt: string | null;
  ingestedAt: string | null;
  verifiedAt: string | null;
  qualityStatus: string | null;
  freshnessStatus: GroupFreshnessStatus;
  sourceName: string | null;
  metrics: {
    navPerUnit: DetailFfsMetricDTO | null;
    aum: DetailFfsMetricDTO | null;
    expenseRatio: DetailFfsMetricDTO | null;
    benchmark: DetailFfsMetricDTO | null;
  };
  allocations: DetailAssetAllocationDTO[];
  allocationWeightSum: number | null;
  allocationWarning: string | null;
  topHoldings: DetailTopHoldingDTO[];
  errorMessage: string | null;
}

export interface DetailPerformancePeriodItemDTO {
  periodKey: DetailPerformancePeriodKey;
  label: string;
  returnType: "RETURN_NAB";
  valuePercent: number | null;
  displayValue: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  observationCount: number;
  calculationStatus: "CALCULATED" | "NOT_CALCULABLE";
  unavailableReason: string | null;
}

export interface DetailPerformanceDTO {
  sectionStatus: "OK" | "MISSING" | "ERROR";
  methodologyCode: string;
  formulaVersion: string;
  sourceId: string | null;
  datasetVersion: string | null;
  earliestAvailableDate: string | null;
  latestAvailableDate: string | null;
  dataAsOf: string | null;
  retrievedAt: string | null;
  verifiedAt: string | null;
  freshnessStatus: GroupFreshnessStatus;
  hasPartialGap: boolean;
  periods: DetailPerformancePeriodItemDTO[];
  errorMessage: string | null;
}

export interface DetailDocumentItemDTO {
  id: string;
  title: string;
  documentTypeLabel: string;
  periodLabel: string | null;
  sourceName: string;
  documentPublishedAt: string | null;
  collectedAt: string;
  resolverAvailable: boolean;
  unavailableReason: string | null;
}

export interface DetailDocumentsDTO {
  sectionStatus: "OK" | "MISSING" | "ERROR";
  items: DetailDocumentItemDTO[];
  errorMessage: string | null;
}

export interface ResolvedProductDocumentDTO {
  documentId: string;
  productId: string;
  title: string;
  sourceName: string;
  resolvedUrl: string;
  mimeType: string;
  expiresAt: string;
  ttlSeconds: number;
  notice: string;
}

export interface DetailAperdItemDTO {
  aperdId: string;
  aperdName: string;
  status: AperdAvailabilityStatus;
  verifiedAt: string | null;
  minimumPurchaseAmount: number | null;
  minimumPurchaseLabel: string | null;
  feeSummary: string | null;
  termsNote: string | null;
  handoffEligible: boolean;
}

export interface DetailAperdAvailabilityDTO {
  sectionStatus: "OK" | "UNCONFIRMED" | "ERROR";
  sourceLabel: string;
  retrievedAt: string | null;
  verifiedAt: string | null;
  items: DetailAperdItemDTO[];
  emptyMessage: string | null;
  errorMessage: string | null;
}

export interface ProvenanceRowDTO {
  groupKey: string;
  groupLabel: string;
  ownerDomain: "PB-24" | "PB-25" | "PB-22" | "PB-23" | "PB-27";
  sourceLabel: string;
  dataAsOf: string | null;
  retrievedAt: string | null;
  verifiedAt: string | null;
  freshnessStatus: GroupFreshnessStatus;
  statusLabel: string;
  dataMode: CatalogueDataMode;
}

export interface DetailDisclosureDTO {
  code: string;
  title: string;
  text: string;
}

export interface ProductDetailResponseDTO {
  schemaVersion: string;
  correlationId: string;
  generatedAt: string;
  partial: boolean;
  isPrototypeSimulation?: boolean;
  productIdentity: ProductIdentityDTO;
  detailMetadata: DetailMetadataDTO;
  ffsSummary: DetailFfsSummaryDTO;
  performance: DetailPerformanceDTO;
  documents: DetailDocumentsDTO;
  aperdAvailability: DetailAperdAvailabilityDTO;
  sourceMetadata: ProvenanceRowDTO[];
  disclosures: DetailDisclosureDTO[];
  actionEligibility: {
    canOpenDocuments: boolean;
    canCompareAperd: boolean;
    canOpenFfsLab: boolean;
    canHandoffAperd: boolean;
  };
}
