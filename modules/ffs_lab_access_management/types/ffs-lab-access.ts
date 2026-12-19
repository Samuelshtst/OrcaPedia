import type {
  BenefitAccessMode,
  FfsLabSessionStatus,
  FfsLabUsageEntryType,
  SubscriptionEnvironment,
  SubscriptionPackageCode,
  SubscriptionStatus,
} from "@prisma/client";

export type FfsLabAccessGateState =
  | "ANON"
  | "NO_ACCESS"
  | "EXPIRED"
  | "ERROR"
  | "QUOTA_ZERO"
  | "ALLOWED_LIMITED"
  | "ALLOWED_FULL";

export type FfsLabDemoScenarioId =
  | "LIVE_DB"
  | "plus"
  | "plus0"
  | "prem"
  | "free"
  | "basic"
  | "exp"
  | "err"
  | "anon";

export interface SimulatedFfsProductDTO {
  id: string;
  name: string;
  category: "RDPU" | "RDPT" | "Campuran" | "Saham";
  riskProfile: string;
  aumDisplay: string;
  expenseRatio: string;
  benchmark: string;
  topHoldings: string;
  ffsAsOf: string;
  snapshotRef: string;
  sourceNote: string;
}

export interface FfsLabAccessEvaluationDTO {
  allowed: boolean;
  gateState: FfsLabAccessGateState;
  reasonCode: string;
  packageCode: SubscriptionPackageCode | null;
  packageName: string;
  packageVersionId: string | null;
  accessMode: BenefitAccessMode;
  subscriptionId: string | null;
  subscriptionStatus: SubscriptionStatus | null;
  subscriptionPeriodId: string | null;
  limitValue: number | null;
  limitUnit: string | null;
  sessionsUsed: number;
  sessionsRemaining: number | null;
  periodStartsAt: string | null;
  periodEndsAt: string | null;
  environment: SubscriptionEnvironment;
  idleTimeoutMinutes: number;
  evaluatedAt: string;
}

export interface FfsLabSessionDTO {
  id: string;
  sessionNumber: string;
  productId: string;
  productName: string;
  productCategory: string;
  ffsSnapshotRef: string | null;
  workspaceRef: string | null;
  accessModeSnapshot: BenefitAccessMode;
  sessionLimitSnapshot: number | null;
  sessionStatus: FfsLabSessionStatus;
  startRequestedAt: string;
  workspaceReadyAt: string | null;
  lastActivityAt: string | null;
  closedAt: string | null;
  endReasonCode: string | null;
  debited: boolean;
  environment: SubscriptionEnvironment;
  idleRemainingSeconds: number | null;
}

export interface FfsLabUsageLedgerEntryDTO {
  id: string;
  sessionId: string;
  sessionNumber: string;
  entryType: FfsLabUsageEntryType;
  quantityDelta: number;
  reasonCode: string;
  sourceEventRef: string | null;
  approvalRef: string | null;
  environment: SubscriptionEnvironment;
  createdAt: string;
}

export interface FfsLabContextResponse {
  ok: true;
  isDemoMode: boolean;
  environment: SubscriptionEnvironment;
  user: {
    id: string;
    fullName: string;
    role: string;
  };
  evaluation: FfsLabAccessEvaluationDTO;
  activeSession: FfsLabSessionDTO | null;
  sessions: FfsLabSessionDTO[];
  usageLedger: FfsLabUsageLedgerEntryDTO[];
  products: SimulatedFfsProductDTO[];
}
