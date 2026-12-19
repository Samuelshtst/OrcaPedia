import type {
  DcaPointStatus,
  DcaSimulationMode,
  DcaSimulationStatus,
  FfsAnalysisRunStatus,
  FfsAnalysisSourceQuality,
  FfsAnalysisToolCode,
  FfsEnvironment,
  FfsMetricCalculationStatus,
  SonarResultStatus,
  SonarScenarioRunStatus,
  SonarScenarioType,
} from "@prisma/client";
import type { FfsProductRefDTO } from "@/modules/ffs_explorer_interactive_breakdown/types/ffs-explorer";

export type AnalysisToolTabKey =
  | "perf"
  | "cmp"
  | "trk"
  | "dca"
  | "sng"
  | "pls"
  | "runs";

export interface MethodologyDetailDTO {
  title: string;
  formulaVersion: string;
  methodologyCode: string;
  formulaDescription: string;
  inputFingerprint?: string;
  rows: Array<{ label: string; value: string }>;
}

export interface ToolAccessEntitlementDTO {
  allowed: boolean;
  reasonCode: string;
  message: string;
  packageCode: string;
  packageName: string;
  ffsLabAccessMode: string;
  advancedSimulationAllowed: boolean;
  sonarPremiumInsightAllowed: boolean;
  session: {
    id: string;
    sessionNumber: string;
    productId: string;
    productName: string;
    sessionStatus: string;
    idleRemainingSeconds: number | null;
    quotaRemaining: number | null;
    quotaLimit: number | null;
  } | null;
}

export interface NavSeriesPointDTO {
  date: string; // YYYY-MM-DD
  navPerUnit: number;
  observationId: string;
}

export interface PerformanceRiskMetricDTO {
  metricCode: string;
  label: string;
  valueNumeric: number | null;
  formattedValue: string | null;
  subLabel: string;
  unitCode: string | null;
  calculationStatus: FfsMetricCalculationStatus;
  reasonMessage: string | null;
  methodology: MethodologyDetailDTO;
}

export interface PerformanceRiskRunResultDTO {
  runId: string;
  idempotentHit: boolean;
  toolCode: FfsAnalysisToolCode;
  runStatus: FfsAnalysisRunStatus;
  sourceQualityStatus: FfsAnalysisSourceQuality;
  environment: FfsEnvironment;
  productId: string;
  productName: string;
  productCategory: string;
  periodStart: string;
  periodEnd: string;
  dataAsOf: string | null;
  sourceId: string;
  datasetVersion: string;
  formulaVersion: string;
  methodologyCode: string;
  inputFingerprint: string;
  observationCount: number;
  maxGapBusinessDays: number;
  failureReasonCode: string | null;
  failureMessage: string | null;
  notes: string[];
  metrics: PerformanceRiskMetricDTO[];
  series: NavSeriesPointDTO[];
  peakPoint: NavSeriesPointDTO | null;
  troughPoint: NavSeriesPointDTO | null;
  disclaimer: string;
  createdAt: string;
}

export interface ComparisonProductColumnDTO {
  productId: string;
  productName: string;
  productCategory: string;
  fundManager: string;
  snapshotId: string | null;
  snapshotCode: string | null;
  dataAsOf: string | null;
  dateMismatch: boolean;
  aumIdr: number | null;
  expenseRatio: number | null;
  equityWeight: number | null;
  bondWeight: number | null;
  cashWeight: number | null;
  navPerUnit: number | null;
  benchmarkName: string | null;
  return12m: number | null;
  volatility12m: number | null;
  maxDrawdown12m: number | null;
  returnPeriodShorterNote: string | null;
  dataQualityStatus: FfsAnalysisSourceQuality;
  navAvailable: boolean;
}

export interface FfsComparisonRunResultDTO {
  runId: string;
  idempotentHit: boolean;
  runStatus: FfsAnalysisRunStatus;
  sourceQualityStatus: FfsAnalysisSourceQuality;
  environment: FfsEnvironment;
  sortBy: "name" | "expense_ratio" | "aum";
  majorityDate: string | null;
  hasDateMismatch: boolean;
  formulaVersion: string;
  methodologyCode: string;
  inputFingerprint: string;
  columns: ComparisonProductColumnDTO[];
  neutralityNote: string;
  methodologyNote: string;
  disclaimer: string;
  createdAt: string;
}

export interface HistoricalTrackingRowDTO {
  metricCode: string;
  label: string;
  baseValue: number | null;
  targetValue: number | null;
  baseFormatted: string;
  targetFormatted: string;
  absoluteDelta: number | null;
  relativeDeltaPct: number | null;
  absoluteDeltaFormatted: string | null;
  relativeDeltaFormatted: string | null;
  calculationStatus: FfsMetricCalculationStatus;
  reasonMessage: string | null;
}

export interface HistoricalTrackingSnapshotSummaryDTO {
  snapshotId: string;
  snapshotCode: string;
  dataAsOf: string;
  reportingPeriodLabel: string | null;
  qualityStatus: string;
  equityWeight: number;
  bondWeight: number;
  cashWeight: number;
}

export interface HistoricalTrackingRunResultDTO {
  runId: string;
  idempotentHit: boolean;
  runStatus: FfsAnalysisRunStatus;
  sourceQualityStatus: FfsAnalysisSourceQuality;
  environment: FfsEnvironment;
  productId: string;
  productName: string;
  baseSnapshot: HistoricalTrackingSnapshotSummaryDTO;
  targetSnapshot: HistoricalTrackingSnapshotSummaryDTO;
  rows: HistoricalTrackingRowDTO[];
  formulaVersion: string;
  methodologyCode: string;
  inputFingerprint: string;
  disclaimer: string;
  createdAt: string;
}

export interface DcaSimulationPointDTO {
  sequenceNo: number;
  scheduledDate: string;
  valuationDate: string | null;
  shifted: boolean;
  contributionAmount: number;
  navPerUnit: number | null;
  unitsPurchased: number | null;
  cumulativeUnits: number | null;
  cumulativeContribution: number | null;
  valuationValue: number | null;
  pointStatus: DcaPointStatus;
  navObservationRef: string | null;
}

export interface DcaSimulationResultDTO {
  simulationId: string;
  idempotentHit: boolean;
  simulationStatus: DcaSimulationStatus;
  simulationMode: DcaSimulationMode;
  sourceQualityStatus: FfsAnalysisSourceQuality;
  environment: FfsEnvironment;
  productId: string;
  productName: string;
  contributionAmount: number;
  currencyCode: string;
  frequencyCode: "MONTHLY" | "WEEKLY";
  startDate: string;
  endDate: string;
  valuationDatePolicy: string;
  valuationDatePolicyLabel: string;
  feeDisclosure: string;
  navDatasetVersion: string;
  formulaVersion: string;
  inputFingerprint: string;
  totalContribution: number | null;
  accumulatedUnits: number | null;
  endingNav: number | null;
  endingValuationDate: string | null;
  endingValue: number | null;
  gainLossAmount: number | null;
  gainLossPct: number | null;
  processedCount: number;
  shiftedCount: number;
  skippedCount: number;
  failureReasonCode: string | null;
  failureMessage: string | null;
  earliestAvailableDate: string | null;
  canOfferDemoDataset: boolean;
  points: DcaSimulationPointDTO[];
  methodology: MethodologyDetailDTO;
  disclaimer: string;
  createdAt: string;
}

export interface SonarScenarioComponentResultDTO {
  componentCode: string;
  label: string;
  baseValue: number;
  shockValue: number;
  impactValue: number;
  unitCode: string;
  resultStatus: SonarResultStatus;
}

export interface SonarScenarioResultDTO {
  scenarioRunId: string;
  idempotentHit: boolean;
  scenarioType: SonarScenarioType;
  scenarioTemplateCode: string;
  scenarioTemplateVersion: string;
  runStatus: SonarScenarioRunStatus;
  environment: FfsEnvironment;
  productId: string;
  productName: string;
  allocationAsOf: string | null;
  illustrativeBaseAmount: number;
  equityShockPct: number;
  horizonMonths: number;
  includeYieldShock: boolean;
  yieldShockBps: number | null;
  totalImpactAmount: number;
  totalImpactPct: number;
  endingIllustrativeValue: number;
  assumptionSummary: string;
  formulaVersion: string;
  inputFingerprint: string;
  components: SonarScenarioComponentResultDTO[];
  methodology: MethodologyDetailDTO;
  learningNote: string;
  disclaimer: string;
  createdAt: string;
}

export interface SonarMarketPulseItemDTO {
  id: string;
  slug: string;
  title: string;
  status: "PUBLISHED" | "WITHDRAWN";
  publishedAt: string;
  reviewerLabel: string;
  sourceLabel: string;
  disclosureLabel: string;
  impactSummary: string;
  historicalContext: string;
  riskNote: string;
  requiresPremium: boolean;
}

export interface MonthlyRadarItemDTO {
  id: string;
  category: "PERUBAHAN_FFS" | "INFO_BIAYA_APERD";
  categoryLabel: string;
  title: string;
  verifiedDate: string;
  sourceLabel: string;
  relatedProductId: string | null;
}

export interface RunHistoryItemDTO {
  id: string;
  kind: "ANALYSIS" | "DCA" | "SONAR";
  toolLabel: string;
  title: string;
  summary: string;
  status: string;
  environment: FfsEnvironment;
  isIllustrativeDemo: boolean;
  formulaVersion: string;
  inputFingerprint: string;
  createdAt: string;
}

export interface ProductSnapshotOptionDTO {
  snapshotId: string;
  snapshotCode: string;
  productId: string;
  dataAsOf: string;
  reportingPeriodLabel: string | null;
  qualityStatus: string;
}

export interface FfsAnalysisProductCatalogDTO extends FfsProductRefDTO {
  hasNavSeries: boolean;
  navObservationCount: number;
  navMinDate: string | null;
  navMaxDate: string | null;
  publishedSnapshots: ProductSnapshotOptionDTO[];
}

export interface FfsAnalysisContextResponseDTO {
  ok: true;
  isDemoMode: boolean;
  environment: FfsEnvironment;
  dataAsOf: string;
  user: {
    id: string;
    fullName: string;
    role: string;
  };
  entitlement: ToolAccessEntitlementDTO;
  products: FfsAnalysisProductCatalogDTO[];
  runs: RunHistoryItemDTO[];
  sonarInsights: {
    marketPulse: SonarMarketPulseItemDTO[];
    monthlyRadar: MonthlyRadarItemDTO[];
  };
}
