// Canonical DTO & Types untuk PB-28: Multi-APERD Product Comparison (DT-28)
// Read-only presentation layer — tidak menambah tabel database baru.

import type {
  AperdAvailabilityStatus,
  AperdFreshnessStatus,
  AperdPartnerStatus,
  FeeComponentDTO,
} from "@/modules/product_aperd_availability_mapping/types/aperd-availability";

export type ComparisonSchemaVersion = "1.0";

export type ComparisonSortCode =
  | "APERD_NAME_ASC"
  | "APERD_NAME_DESC"
  | "MINIMUM_INITIAL_ASC"
  | "MINIMUM_INITIAL_DESC"
  | "MINIMUM_SUBSEQUENT_ASC"
  | "MINIMUM_SUBSEQUENT_DESC"
  | "FEE_SUBSCRIPTION_ASC"
  | "FEE_SUBSCRIPTION_DESC";

export type ComparisonSortDirection = "ASC" | "DESC";

// DT-28 §4.3: 8 state semantik eksplisit — NULL, Rp0, NOT_PROVIDED, NOT_APPLICABLE,
// dan SERVICE_UNAVAILABLE tidak boleh dipertukarkan.
export type ComparisonFieldState =
  | "AVAILABLE_VALUE"
  | "EXPLICIT_ZERO"
  | "NOT_PROVIDED"
  | "NOT_APPLICABLE"
  | "PENDING_VERIFICATION"
  | "CONFLICT_REVIEW"
  | "OUTDATED"
  | "SERVICE_UNAVAILABLE";

export type ComparisonProviderStatus =
  | AperdAvailabilityStatus
  | "SERVICE_UNAVAILABLE";

export interface ComparisonSourceMetadataDTO {
  group: "MINIMUM_PURCHASE" | "FEE_COMPONENTS" | "PAYMENT_METHODS" | "AVAILABILITY";
  sourceName: string | null;
  sourceType: string | null;
  sourceReference: string | null;
  sourceUrl: string | null;
  dataAsOf: string | null;
  retrievedAt: string | null;
  verifiedAt: string | null;
  validUntil: string | null;
  freshnessStatus: AperdFreshnessStatus | "SERVICE_UNAVAILABLE";
  freshnessLabel: string;
}

export interface ComparisonMoneyFieldDTO {
  state: ComparisonFieldState;
  amount: number | null;
  currencyCode: string | null;
  amountBasis: "INITIAL_PURCHASE" | "SUBSEQUENT_PURCHASE";
  reason: string | null;
  validFrom: string | null;
  validUntil: string | null;
  termsVersionId: string | null;
}

export interface ComparisonFeeFieldDTO {
  feeType: "SUBSCRIPTION" | "REDEMPTION";
  state: ComparisonFieldState;
  feeCode: string | null;
  value: number | null;
  unit: "PERCENT" | "FIXED_AMOUNT" | null;
  currencyCode: string | null;
  basis: string | null;
  condition: string | null;
  reason: string | null;
  validFrom: string | null;
  validUntil: string | null;
  termsVersionId: string | null;
  rawComponents: FeeComponentDTO[];
}

export interface ComparisonPaymentMethodItemDTO {
  code: string;
  label: string;
}

export interface ComparisonPaymentMethodsFieldDTO {
  state: ComparisonFieldState;
  methods: ComparisonPaymentMethodItemDTO[];
  notes: string | null;
  reason: string | null;
}

export interface ComparisonHandoffContextDTO {
  productId: string;
  aperdId: string;
  mappingId: string | null;
  termsVersionId: string | null;
  eligible: boolean;
  reasonCodes: string[];
  // Tidak pernah memuat referral code/link/consent (milik PB-29)
}

export interface ComparisonProviderRowDTO {
  aperdId: string;
  aperdCode: string;
  displayName: string;
  shortName: string;
  partnerStatus: AperdPartnerStatus;
  mappingId: string | null;
  termsVersionId: string | null;
  termsVersionNumber: number | null;
  effectiveStatus: ComparisonProviderStatus;
  statusLabel: string;
  statusReason: string;
  freshnessStatus: AperdFreshnessStatus | "SERVICE_UNAVAILABLE";
  partialErrorMessage: string | null;
  terms: {
    minimumInitial: ComparisonMoneyFieldDTO;
    minimumSubsequent: ComparisonMoneyFieldDTO;
    feeSubscription: ComparisonFeeFieldDTO;
    feeRedemption: ComparisonFeeFieldDTO;
    paymentMethods: ComparisonPaymentMethodsFieldDTO;
    termsNotes: string | null;
  };
  sourceMetadata: {
    minimumPurchase: ComparisonSourceMetadataDTO;
    fees: ComparisonSourceMetadataDTO;
    paymentMethods: ComparisonSourceMetadataDTO;
    availability: ComparisonSourceMetadataDTO;
  };
  handoffContext: ComparisonHandoffContextDTO;
}

export interface ComparisonSortOptionMetaDTO {
  code: ComparisonSortCode;
  label: string;
  isComparable: boolean;
  comparableCount: number;
  excludedCount: number;
  reasonCodes: string[];
  disabledReason: string | null;
}

export interface ComparisonComparabilityDTO {
  activeSort: ComparisonSortCode;
  activeSortLabel: string;
  isActiveSortComparable: boolean;
  sortedComparableCount: number;
  separatedNonComparableCount: number;
  activeSortNotice: string;
  activeSortWarning: string | null;
  minimumInitial: {
    isComparable: boolean;
    comparableCount: number;
    reasonCodes: string[];
  };
  minimumSubsequent: {
    isComparable: boolean;
    comparableCount: number;
    reasonCodes: string[];
  };
  feeSubscription: {
    isComparable: boolean;
    comparableCount: number;
    reasonCodes: string[];
    mixedUnits: boolean;
    mixedCurrencies: boolean;
    mixedBases: boolean;
    message: string | null;
  };
  sortOptions: ComparisonSortOptionMetaDTO[];
}

export interface ComparisonProductContextDTO {
  productId: string;
  externalProductCode: string | null;
  productName: string;
  categoryCode: string;
  categoryLabel: string;
  investmentManagerName: string;
  catalogueStatus: string;
  environment: "DEMO" | "SANDBOX" | "LIVE";
  dataMode: "DEMO" | "LIVE";
  isDemo: boolean;
}

export interface ComparisonUnmappedProviderDTO {
  aperdId: string;
  displayName: string;
  shortName: string;
  partnerStatus: AperdPartnerStatus;
  note: string;
}

export interface ComparisonStatusCountsDTO {
  total: number;
  AVAILABLE: number;
  PENDING_VERIFICATION: number;
  OUTDATED_NEEDS_UPDATE: number;
  NOT_AVAILABLE: number;
  SERVICE_UNAVAILABLE: number;
}

export interface ComparisonDisclosureDTO {
  code: string;
  title: string;
  body: string;
}

export interface MultiAperdComparisonDTO {
  schemaVersion: ComparisonSchemaVersion;
  productContext: ComparisonProductContextDTO;
  providers: ComparisonProviderRowDTO[];
  unmappedProviders: ComparisonUnmappedProviderDTO[];
  counts: ComparisonStatusCountsDTO;
  comparability: ComparisonComparabilityDTO;
  disclosures: ComparisonDisclosureDTO[];
  methodologyPoints: string[];
  meta: {
    environment: "DEMO" | "SANDBOX" | "LIVE";
    dataMode: "DEMO" | "LIVE";
    isDemo: boolean;
    generatedAt: string;
    partialFailure: boolean;
    failedAperdIds: string[];
    correlationId: string;
    nextCursor: string | null;
    totalBeforePagination: number;
  };
}

export interface ComparisonProviderSummaryItemDTO {
  aperdId: string;
  displayName: string;
  shortName: string;
  partnerStatus: AperdPartnerStatus;
  mappingId: string;
  effectiveStatus: AperdAvailabilityStatus;
  statusLabel: string;
  termsVersionId: string | null;
  hasPublishedTerms: boolean;
  freshnessStatus: AperdFreshnessStatus;
}

export interface ComparableTermRowDTO {
  mappingId: string;
  aperdId: string;
  aperdName: string;
  termCode: "MINIMUM_INITIAL" | "MINIMUM_SUBSEQUENT" | "FEE_SUBSCRIPTION" | "FEE_REDEMPTION";
  state: ComparisonFieldState;
  rawValue: number | null;
  unit: "CURRENCY" | "PERCENT" | "FIXED_AMOUNT" | null;
  currencyCode: string | null;
  basis: string | null;
  validFrom: string | null;
  validUntil: string | null;
  sourceName: string | null;
  dataAsOf: string | null;
  isComparableWithGroup: boolean;
  reasonCodes: string[];
}

export interface ComparisonHandoffEligibilityDTO {
  productId: string;
  aperdId: string;
  aperdName: string;
  mappingId: string | null;
  termsVersionId: string | null;
  eligible: boolean;
  effectiveStatus: AperdAvailabilityStatus | null;
  freshnessStatus: AperdFreshnessStatus | "MISSING";
  partnerActive: boolean;
  productActive: boolean;
  complianceGatePassed: boolean;
  termsVersionMatched: boolean;
  verifiedAt: string | null;
  validUntil: string | null;
  reasonCodes: string[];
  handoffNotice: string;
  // Tidak memuat referral code/URL/deep link atau consent (milik PB-29)
}
