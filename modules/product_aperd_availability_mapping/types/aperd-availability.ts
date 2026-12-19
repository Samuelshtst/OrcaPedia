// Canonical types & DTOs untuk PB-27: Product & APERD Availability Mapping (DT-27)

export type AperdAvailabilityStatus =
  | "PENDING_VERIFICATION"
  | "AVAILABLE"
  | "NOT_AVAILABLE"
  | "OUTDATED_NEEDS_UPDATE";

export type AperdPublicationStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "SUSPENDED"
  | "ARCHIVED";

export type AperdTermsFieldStatus =
  | "PROVIDED"
  | "NOT_PROVIDED"
  | "NOT_APPLICABLE"
  | "PENDING_VERIFICATION"
  | "CONFLICT_REVIEW";

export type AperdTermsPublicationStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "REJECTED"
  | "SUPERSEDED"
  | "ARCHIVED";

export type AperdVerificationType =
  | "INITIAL"
  | "RECHECK"
  | "SCHEDULED_REFRESH"
  | "SOURCE_CHANGE"
  | "TERMS_REVIEW"
  | "MANUAL_CORRECTION";

export type AperdVerificationMethod =
  | "OFFICIAL_API"
  | "PARTNER_FEED"
  | "OFFICIAL_DOCUMENT"
  | "PARTNER_CONFIRMATION"
  | "MANUAL_REVIEW";

export type AperdVerificationResult =
  | "CONFIRMED_AVAILABLE"
  | "CONFIRMED_NOT_AVAILABLE"
  | "INCONCLUSIVE"
  | "FAILED"
  | "CONFLICT"
  | "APPROVED"
  | "REJECTED";

export type AperdApprovalStatus =
  | "NOT_REQUIRED"
  | "PENDING"
  | "APPROVED"
  | "REJECTED";

export type AperdSourceType =
  | "OFFICIAL_APERD_PAGE"
  | "OFFICIAL_APERD_DOCUMENT"
  | "PARTNER_CONFIRMATION"
  | "APPROVED_API"
  | "PARTNER_FEED"
  | "OTHER_APPROVED";

export type AperdSourceStatus =
  | "ACTIVE"
  | "EXPIRED"
  | "REVOKED"
  | "SUPERSEDED"
  | "REJECTED";

export type AperdPartnerStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export type AperdFreshnessStatus = "FRESH" | "OUTDATED" | "UNVERIFIED";

export type AperdFieldCoverageCode =
  | "AVAILABILITY"
  | "MINIMUM_PURCHASE"
  | "FEE_COMPONENTS"
  | "PAYMENT_METHODS"
  | "OTHER_TERMS";

export const ALLOWED_FIELD_COVERAGE_CODES: readonly AperdFieldCoverageCode[] = [
  "AVAILABILITY",
  "MINIMUM_PURCHASE",
  "FEE_COMPONENTS",
  "PAYMENT_METHODS",
  "OTHER_TERMS",
];

export const ALLOWED_APERD_PAYMENT_METHODS = [
  "TRANSFER_BANK",
  "VIRTUAL_ACCOUNT",
  "E_WALLET",
  "QRIS",
  "AUTODEBIT_APERD",
] as const;

export const APERD_PAYMENT_METHOD_LABELS: Record<string, string> = {
  TRANSFER_BANK: "Transfer bank",
  VIRTUAL_ACCOUNT: "Virtual Account",
  E_WALLET: "E-wallet",
  QRIS: "QRIS",
  AUTODEBIT_APERD: "Autodebit APERD",
};

export interface FeeComponentDTO {
  feeCode: string;
  feeType: "SUBSCRIPTION" | "REDEMPTION" | "SWITCHING" | "OTHER";
  value: number;
  unit: "PERCENT" | "FIXED_AMOUNT";
  currencyCode: string | null;
  basis: string;
  description?: string | null;
}

export interface AperdMasterReferenceDTO {
  id: string;
  code: string;
  displayName: string;
  shortName: string;
  partnerStatus: AperdPartnerStatus;
  dataMode: "DEMO" | "LIVE";
  environment: "DEMO" | "SANDBOX" | "LIVE";
  isDemo: boolean;
  sourceOwner: "PB30_STUB";
}

export interface AperdTermsSummaryDTO {
  termsVersionId: string;
  versionNumber: number;
  publicationStatus: AperdTermsPublicationStatus;
  initialMinimumAmount: number | null;
  subsequentMinimumAmount: number | null;
  currencyCode: string | null;
  minimumTermsStatus: AperdTermsFieldStatus;
  feeComponents: FeeComponentDTO[] | null;
  feeTermsStatus: AperdTermsFieldStatus;
  aperdPaymentMethods: string[] | null;
  paymentMethodsStatus: AperdTermsFieldStatus;
  termsNotes: string | null;
  validFrom: string | null;
  validUntil: string | null;
  dataAsOf: string | null;
  retrievedAt: string;
  verifiedAt: string | null;
  sourceRefId: string | null;
  isOutdated: boolean;
}

export interface AperdSourceSummaryDTO {
  sourceRefId: string;
  sourceType: AperdSourceType;
  sourceName: string;
  sourceUrl: string | null;
  sourceReference: string | null;
  fieldCoverage: string[];
  dataAsOf: string | null;
  retrievedAt: string;
  validUntil: string | null;
  sourceStatus: AperdSourceStatus;
}

export interface AperdVerificationRecordDTO {
  id: string;
  verificationSequence: number;
  verificationType: AperdVerificationType;
  verificationMethod: AperdVerificationMethod;
  previousStatus: AperdAvailabilityStatus | null;
  resultStatus: AperdAvailabilityStatus;
  verificationResult: AperdVerificationResult;
  reasonCode: string | null;
  reviewNotes: string | null;
  primarySourceRefId: string | null;
  dataAsOf: string | null;
  retrievedAt: string;
  verifiedAt: string | null;
  validUntil: string | null;
  verifiedByName: string | null;
  approvedByName: string | null;
  approvalStatus: AperdApprovalStatus;
  correlationId: string | null;
  createdAt: string;
}

export interface AperdAvailabilityEligibilityDTO {
  availableForDisplay: boolean;
  eligibleForComparison: boolean;
  eligibleForHandoffCheck: boolean;
  reasonCodes: string[];
}

export interface ProductAperdAvailabilityItemDTO {
  mappingId: string;
  productId: string;
  aperd: AperdMasterReferenceDTO;
  storedStatus: AperdAvailabilityStatus;
  effectiveStatus: AperdAvailabilityStatus;
  statusLabel: string;
  publicationStatus: AperdPublicationStatus;
  freshnessStatus: AperdFreshnessStatus;
  lastVerifiedAt: string | null;
  validUntil: string | null;
  nextReviewAt: string | null;
  dataAsOf: string | null;
  retrievedAt: string | null;
  source: AperdSourceSummaryDTO | null;
  terms: AperdTermsSummaryDTO | null;
  eligibility: AperdAvailabilityEligibilityDTO;
  isDemo: boolean;
  environment: "DEMO" | "SANDBOX" | "LIVE";
}

export interface ProductHeaderRefDTO {
  id: string;
  productName: string;
  categoryCode: string;
  categoryLabel: string;
  investmentManagerName: string;
  catalogueStatus: string;
  isDemo: boolean;
}

export interface ProductAperdAvailabilityCountsDTO {
  total: number;
  AVAILABLE: number;
  PENDING_VERIFICATION: number;
  NOT_AVAILABLE: number;
  OUTDATED_NEEDS_UPDATE: number;
}

export interface ProductAperdAvailabilityListResponseDTO {
  product: ProductHeaderRefDTO;
  environment: "DEMO" | "SANDBOX" | "LIVE";
  dataMode: "DEMO" | "LIVE";
  isDemo: boolean;
  evaluatedAt: string;
  sortOrder: "az" | "za";
  methodologyNote: string;
  counts: ProductAperdAvailabilityCountsDTO;
  items: ProductAperdAvailabilityItemDTO[];
  disclaimer: string;
}

export interface HandoffEligibilityCheckDTO {
  productId: string;
  aperdId: string;
  aperdName: string;
  eligible: boolean;
  effectiveStatus: AperdAvailabilityStatus | null;
  freshnessStatus: AperdFreshnessStatus | "MISSING";
  partnerActive: boolean;
  productActive: boolean;
  complianceGatePassed: boolean;
  verifiedAt: string | null;
  validUntil: string | null;
  reasonCodes: string[];
  disclaimer: string;
}

export interface AdminMappingRowDTO {
  mappingId: string;
  productId: string;
  productName: string;
  categoryCode: string;
  aperdId: string;
  aperdName: string;
  partnerStatus: AperdPartnerStatus;
  storedStatus: AperdAvailabilityStatus;
  effectiveStatus: AperdAvailabilityStatus;
  publicationStatus: AperdPublicationStatus;
  freshnessStatus: AperdFreshnessStatus;
  lastVerifiedAt: string | null;
  validUntil: string | null;
  activeSourceCount: number;
  currentTermsVersionNumber: number | null;
  updatedAt: string;
  environment: "DEMO" | "SANDBOX" | "LIVE";
}

export interface AdminMappingDetailDTO {
  mapping: AdminMappingRowDTO;
  sources: AperdSourceSummaryDTO[];
  termsVersions: AperdTermsSummaryDTO[];
  verificationHistory: AperdVerificationRecordDTO[];
}
