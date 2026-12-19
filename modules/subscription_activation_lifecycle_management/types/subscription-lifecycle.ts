import type {
  BenefitAccessMode,
  OrderStatus,
  SubscriptionAction,
  SubscriptionBenefitCode,
  SubscriptionBenefitEntryType,
  SubscriptionEnvironment,
  SubscriptionHistoryEventType,
  SubscriptionHistorySourceType,
  SubscriptionKind,
  SubscriptionPackageCode,
  SubscriptionPeriodStatus,
  SubscriptionRenewalMode,
  SubscriptionStatus,
} from "@prisma/client";

export type DemoLifecycleScenarioId =
  | "LIVE_DB"
  | "FREE_DEFAULT"
  | "PROCESSING_ACTIVATION"
  | "PLUS_ACTIVE"
  | "PLUS_EXPIRING_SOON"
  | "PREMIUM_ACTIVE"
  | "EXPIRED"
  | "SUSPENDED"
  | "UNDER_REVIEW"
  | "LOAD_ERROR";

export interface SubscriptionBenefitItemDTO {
  benefitCode: SubscriptionBenefitCode;
  accessMode: BenefitAccessMode;
  limitValue: number | null;
  limitUnit: string | null;
  periodValue: number | null;
  periodUnit: string | null;
  rolloverAllowed: boolean;
  displayLabel: string;
  termsText: string | null;
}

export interface PackageComparisonColumnDTO {
  packageId: string;
  packageVersionId: string;
  packageCode: SubscriptionPackageCode;
  packageName: string;
  priceAmount: number;
  currencyCode: string;
  versionNumber: number;
  termsSummary: string;
  benefits: SubscriptionBenefitItemDTO[];
}

export interface SubscriptionPeriodDTO {
  id: string;
  periodSequence: number;
  packageVersionId: string;
  packageCode: SubscriptionPackageCode;
  packageName: string;
  periodAction: SubscriptionAction;
  periodStatus: SubscriptionPeriodStatus;
  startsAt: string;
  endsAt: string;
  priceAmountSnapshot: number;
  currencyCode: string;
  termsVersionSnapshot: string | null;
  activatedAt: string;
  expiredAt: string | null;
  isCurrentlyActiveWindow: boolean;
  daysRemaining: number;
  progressPercent: number;
}

export interface CreditLedgerEntryDTO {
  id: string;
  entryType: SubscriptionBenefitEntryType;
  quantityDelta: number;
  balanceAfter: number | null;
  sourceModule: string;
  sourceReference: string | null;
  reasonCode: string;
  expiresAt: string | null;
  createdAt: string;
}

export interface PlusCreditSummaryDTO {
  eligible: boolean;
  periodId: string | null;
  grantedTotal: number;
  remainingBalance: number;
  expiresAt: string | null;
  rolloverAllowed: boolean;
  entries: CreditLedgerEntryDTO[];
}

export interface SubscriptionHistoryItemDTO {
  id: string;
  eventType: SubscriptionHistoryEventType;
  fromStatus: SubscriptionStatus | null;
  toStatus: SubscriptionStatus | null;
  reasonCode: string;
  sourceType: SubscriptionHistorySourceType;
  createdAt: string;
  note: string | null;
}

export interface PendingActivationOrderDTO {
  orderId: string;
  orderNumber: string;
  orderStatus: OrderStatus;
  subscriptionAction: SubscriptionAction | null;
  packageCode: string | null;
  packageName: string;
  packageVersionId: string | null;
  totalAmount: number;
  verifiedPaymentReference: string | null;
  createdAt: string;
}

export interface PurchasedContentSummaryDTO {
  totalActiveCount: number;
  items: Array<{
    id: string;
    learningUnitId: string;
    title: string;
    purchasedAt: string;
  }>;
}

export interface CurrentSubscriptionDTO {
  id: string;
  subscriptionNumber: string;
  packageId: string;
  packageVersionId: string;
  packageCode: SubscriptionPackageCode;
  packageName: string;
  packageDescription: string;
  priceAmount: number;
  currencyCode: string;
  versionNumber: number;
  subscriptionKind: SubscriptionKind;
  subscriptionStatus: SubscriptionStatus;
  /** Status efektif hasil evaluasi server terhadap active period (fail-closed) */
  effectiveStatus:
    | "ACTIVE"
    | "EXPIRING_SOON"
    | "EXPIRED"
    | "SUSPENDED"
    | "CANCELLED"
    | "TERMINATED"
    | "UNDER_REVIEW";
  renewalMode: SubscriptionRenewalMode;
  environment: SubscriptionEnvironment;
  startedAt: string;
  endedAt: string | null;
  endReasonCode: string | null;
  activePeriod: SubscriptionPeriodDTO | null;
  scheduledPeriod: SubscriptionPeriodDTO | null;
  periods: SubscriptionPeriodDTO[];
  benefits: SubscriptionBenefitItemDTO[];
  renewalPreview: {
    eligible: boolean;
    packageVersionId: string;
    packageName: string;
    priceAmount: number;
    nextStartsAt: string;
    nextEndsAt: string;
    preservesRemainingDays: boolean;
  } | null;
}

export interface SubscriptionLifecycleContextResponse {
  ok: true;
  serverTime: string;
  environment: SubscriptionEnvironment;
  isDemoMode: boolean;
  user: {
    id: string;
    fullName: string;
    role: string;
  };
  subscription: CurrentSubscriptionDTO;
  creditSummary: PlusCreditSummaryDTO;
  history: SubscriptionHistoryItemDTO[];
  pendingActivationOrder: PendingActivationOrderDTO | null;
  packageCatalog: PackageComparisonColumnDTO[];
  purchasedContent: PurchasedContentSummaryDTO;
  redeemableLevel3Units: Array<{
    id: string;
    unitCode: string;
    title: string;
    slug: string;
  }>;
}

export interface EntitlementEvaluationDTO {
  allowed: boolean;
  subscriptionStatus: SubscriptionStatus;
  effectiveStatus: string;
  packageCode: SubscriptionPackageCode;
  packageVersionId: string;
  periodId: string | null;
  startsAt: string | null;
  endsAt: string | null;
  benefitCode: SubscriptionBenefitCode;
  accessMode: BenefitAccessMode;
  limitValue: number | null;
  limitUnit: string | null;
  remainingCredits: number | null;
  reasonCode: string;
  evaluatedAt: string;
}
