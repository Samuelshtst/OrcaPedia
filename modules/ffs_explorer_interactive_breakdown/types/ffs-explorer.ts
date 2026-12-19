import type {
  FfsComponentStatus,
  FfsDocumentStatus,
  FfsEnvironment,
  FfsQualityStatus,
  FfsSnapshotStatus,
  FfsSourceType,
} from "@prisma/client";

export type FfsExplorerComponentKey =
  | "NAV_PER_UNIT"
  | "AUM"
  | "EXPENSE_RATIO"
  | "BENCHMARK_NAME"
  | "ASSET_ALLOCATION"
  | "TOP_HOLDINGS"
  | "FFS_REPORTED_RETURN"
  | "SOURCE_METADATA";

export type FfsExplorerTabId =
  | "overview"
  | "allocation"
  | "holdings"
  | "performance"
  | "source";

export type FfsExplorerScenarioId =
  | "LIVE_DB"
  | "ok"
  | "noexp"
  | "off"
  | "err"
  | "sess";

export type FfsFreshnessStatus = "FRESH" | "OUTDATED";

export interface FfsProductRefDTO {
  id: string;
  name: string;
  category: string;
  riskProfile: string;
  fundManager: string;
  isActive: boolean;
}

export interface FfsSourceDocumentDTO {
  id: string;
  productId: string;
  sourceType: FfsSourceType;
  sourceName: string;
  documentTitle: string;
  hasSafeSource: boolean;
  mimeType: string | null;
  reportingPeriodStart: string | null;
  reportingPeriodEnd: string | null;
  documentPublishedAt: string | null;
  collectedAt: string;
  documentStatus: FfsDocumentStatus;
  environment: FfsEnvironment;
}

export interface FfsSnapshotSummaryDTO {
  id: string;
  snapshotCode: string;
  productId: string;
  snapshotVersion: number;
  dataAsOf: string;
  reportingPeriodLabel: string | null;
  publishedAt: string | null;
  qualityStatus: FfsQualityStatus;
  freshnessStatus: FfsFreshnessStatus;
  ageDays: number;
  freshnessThresholdDays: number;
  environment: FfsEnvironment;
  isDemo: boolean;
  sourceTitle: string;
  sourceName: string;
  sourceType: FfsSourceType;
}

export interface FfsMetricValueDTO {
  id: string;
  metricCode: string;
  valueNumeric: number | null;
  valueText: string | null;
  unitCode: string | null;
  currencyCode: string | null;
  periodLabel: string | null;
  componentStatus: FfsComponentStatus;
  sourcePageNumber: number | null;
  sourceNote: string | null;
  displayOrder: number | null;
}

export interface FfsAssetAllocationDTO {
  id: string;
  categoryCode: string;
  categoryLabelSource: string;
  weightPercentage: number | null;
  marketValueAmount: number | null;
  currencyCode: string | null;
  sourcePageNumber: number | null;
  displayOrder: number;
}

export interface FfsTopHoldingDTO {
  id: string;
  rankPosition: number;
  holdingName: string;
  instrumentIdentifier: string | null;
  holdingType: string | null;
  portfolioWeightPercentage: number | null;
  marketValueAmount: number | null;
  currencyCode: string | null;
  sectorLabel: string | null;
  countryCode: string | null;
  sourcePageNumber: number | null;
}

export interface FfsReportedReturnDTO {
  metricCode: string;
  periodLabel: string;
  valuePercentage: number;
  sourcePageNumber: number | null;
}

export interface FfsSnapshotDetailDTO {
  schemaVersion: string;
  correlationId: string;
  product: FfsProductRefDTO;
  snapshot: {
    id: string;
    snapshotCode: string;
    snapshotVersion: number;
    dataAsOf: string;
    reportingPeriodLabel: string | null;
    reportingPeriodStart: string | null;
    reportingPeriodEnd: string | null;
    ingestedAt: string;
    publishedAt: string | null;
    snapshotStatus: FfsSnapshotStatus;
    qualityStatus: FfsQualityStatus;
    freshnessStatus: FfsFreshnessStatus;
    ageDays: number;
    freshnessThresholdDays: number;
    environment: FfsEnvironment;
    isDemo: boolean;
    supersedesSnapshotId: string | null;
  };
  sourceDocument: FfsSourceDocumentDTO;
  metrics: FfsMetricValueDTO[];
  allocations: FfsAssetAllocationDTO[];
  allocationSumPercentage: number;
  allocationSumDiffersFrom100: boolean;
  topHoldings: FfsTopHoldingDTO[];
  reportedReturns: FfsReportedReturnDTO[];
  missingComponents: string[];
  hiddenNonPublishedCount: number;
}

export interface FfsComponentExplanationDTO {
  componentKey: FfsExplorerComponentKey;
  label: string;
  explanationVersion: string;
  approved: boolean;
  definition: string;
  howToRead: string;
  limitation: string;
  defaultPageNumber: number;
  disclaimer: string;
}

export interface FfsComponentDetailResponseDTO {
  ok: true;
  snapshotId: string;
  componentKey: FfsExplorerComponentKey;
  label: string;
  displayValue: string | null;
  componentStatus: FfsComponentStatus;
  sourceTitle: string;
  dataAsOf: string;
  sourcePageNumber: number | null;
  explanation: FfsComponentExplanationDTO;
}

export interface FfsResolvedDocumentDTO {
  ok: true;
  documentId: string;
  documentTitle: string;
  sourceName: string;
  sourceType: FfsSourceType;
  dataAsOf: string | null;
  environment: FfsEnvironment;
  isDemoPreview: boolean;
  resolvedUrl: string | null;
  mimeType: string | null;
  note: string;
}

export interface FfsExplorerContextResponseDTO {
  ok: true;
  isDemoMode: boolean;
  environment: FfsEnvironment;
  user: {
    id: string;
    fullName: string;
    role: string;
    packageName: string;
  };
  session: {
    id: string;
    sessionNumber: string;
    productId: string;
    idleRemainingSeconds: number;
  } | null;
  products: FfsProductRefDTO[];
  selectedProductId: string;
  snapshots: FfsSnapshotSummaryDTO[];
  hiddenNonPublishedCount: number;
  initialSnapshotDetail: FfsSnapshotDetailDTO | null;
}

/**
 * Kontrak input PB-23 (GetPublishedFfsDataForAnalysis — DT-22 §9.7).
 * Hanya menyajikan fakta FFS terstruktur; tidak ada metrik turunan / ranking.
 */
export interface PublishedFfsAnalysisInputDTO {
  schemaVersion: string;
  snapshotId: string;
  snapshotCode: string;
  productId: string;
  dataAsOf: string;
  publishedAt: string;
  qualityStatus: FfsQualityStatus;
  freshnessStatus: FfsFreshnessStatus;
  environment: FfsEnvironment;
  sourceDocument: {
    id: string;
    sourceType: FfsSourceType;
    sourceName: string;
    documentTitle: string;
  };
  metrics: FfsMetricValueDTO[];
  allocations: FfsAssetAllocationDTO[];
  topHoldings: FfsTopHoldingDTO[];
}
