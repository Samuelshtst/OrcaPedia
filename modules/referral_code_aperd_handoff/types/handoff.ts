export type ReferralMechanismType =
  | "PARTNER_CODE"
  | "PARTNER_URL"
  | "DEEP_LINK"
  | "TRACKED_REDIRECT";

export type ReferralConfigApprovalStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "SUSPENDED"
  | "EXPIRED"
  | "REVOKED"
  | "REJECTED";

export type HandoffSourceEntryPoint =
  | "PRODUCT_DETAIL"
  | "MULTI_APERD_COMPARISON";

export type HandoffSessionStatus =
  | "INITIATED"
  | "ELIGIBILITY_PENDING"
  | "AWAITING_AUTHORIZATION"
  | "READY"
  | "REDIRECT_ISSUED"
  | "CANCELED"
  | "EXPIRED"
  | "FAILED"
  | "BLOCKED";

export type DataForwardingAuthorizationStatus =
  | "NOT_REQUIRED"
  | "PENDING"
  | "ACCEPTED"
  | "DECLINED"
  | "REVOKED";

export type TrackingCapabilityState =
  | "SUPPORTED"
  | "NOT_SUPPORTED"
  | "DISABLED"
  | "PENDING";

export type DataPolicyMode =
  | "NO_PERSONAL_DATA"
  | "APPROVED_LEGAL_BASIS"
  | "EXPLICIT_CONSENT";

export type HandoffCheckKey =
  | "PRODUCT_PUBLISHED"
  | "PARTNER_ACTIVE"
  | "AVAILABILITY_VERIFIED"
  | "REFERRAL_CONFIG_APPROVED";

export type HandoffCheckResult = {
  key: HandoffCheckKey;
  label: string;
  passed: boolean;
  reasonCode: string | null;
  detail: string;
};

export type HandoffDisclosureDTO = {
  recipientAperdId: string;
  recipientDisplayName: string;
  recipientShortName: string;
  mode: DataPolicyMode;
  purposeCode: string;
  purposeLabel: string;
  legalBasisCode: string;
  legalBasisLabel: string;
  legalPolicyRef: string;
  noticeVersion: string;
  noticeContentHash: string;
  dataCategories: string[];
  dataCategoryLabels: string[];
  consentRequired: boolean;
  noPiiModeAvailable: boolean;
  neverForwardedSummary: string;
  authorizationStatus: DataForwardingAuthorizationStatus;
  decidedAt: string | null;
  revokedAt: string | null;
};

export type HandoffReferralMechanismDTO = {
  configurationId: string | null;
  configurationCode: string | null;
  mechanismType: ReferralMechanismType | "NO_REFERRAL";
  mechanismLabel: string;
  hasReferral: boolean;
  partnerReferralCode: string | null;
  isDemoCode: boolean;
  hasDeepLinkFallback: boolean;
  allowedAppScheme: string | null;
  destinationHostLabel: string | null;
  campaignReference: string | null;
  trackingCapability: TrackingCapabilityState;
};

export type HandoffProductSummaryDTO = {
  productId: string;
  productName: string;
  categoryCode: string;
  categoryLabel: string;
  investmentManagerName: string;
};

export type HandoffAperdSummaryDTO = {
  aperdId: string;
  displayName: string;
  shortName: string;
  partnerStatus: string;
  availabilityMappingId: string | null;
  availabilityStatus: string;
  termsVersionId: string | null;
  initialMinimumAmount: number | null;
  currencyCode: string;
  dataAsOf: string | null;
  isDemo: boolean;
};

export type HandoffEligibilityDTO = {
  eligible: boolean;
  environment: "DEMO" | "SANDBOX" | "LIVE";
  dataMode: "DEMO" | "LIVE";
  reasonCodes: string[];
  primaryReasonMessage: string | null;
  checks: HandoffCheckResult[];
  product: HandoffProductSummaryDTO | null;
  aperd: HandoffAperdSummaryDTO | null;
  referralMechanism: HandoffReferralMechanismDTO | null;
  disclosurePolicy: Omit<
    HandoffDisclosureDTO,
    "authorizationStatus" | "decidedAt" | "revokedAt"
  > | null;
  trackingCapability: TrackingCapabilityState;
  correlationId: string;
};

export type HandoffSessionDTO = {
  publicReference: string;
  sessionStatus: HandoffSessionStatus;
  environment: "DEMO" | "SANDBOX" | "LIVE";
  dataMode: "DEMO" | "LIVE";
  sourceEntryPoint: HandoffSourceEntryPoint;
  correlationId: string;
  expiresAt: string;
  redirectNonce: string | null;
  redirectIssuedAt: string | null;
  redirectConsumedAt: string | null;
  terminalReasonCode: string | null;
  product: HandoffProductSummaryDTO;
  aperd: HandoffAperdSummaryDTO;
  referralMechanism: HandoffReferralMechanismDTO;
  disclosure: HandoffDisclosureDTO;
  checks: HandoffCheckResult[];
  trackingCapability: TrackingCapabilityState;
  providerConversionStatus: string | null;
  nextPermittedAction:
    | "COMPLETE_AUTHORIZATION"
    | "ISSUE_REDIRECT"
    | "START_NEW_SESSION"
    | "GO_BACK";
  isDemo: boolean;
};

export type HandoffRedirectResultDTO = {
  publicReference: string;
  sessionStatus: HandoffSessionStatus;
  redirectUrl: string;
  fallbackUrl: string | null;
  mechanismType: ReferralMechanismType | "NO_REFERRAL";
  destinationHost: string;
  redirectIssuedAt: string;
  isDemoSimulated: boolean;
  trackingCapability: TrackingCapabilityState;
  conversionNote: string;
};

export type ConversionCallbackResultDTO = {
  status: "RECEIVED" | "VERIFIED" | "REJECTED" | "DUPLICATE" | "QUARANTINED";
  reasonCode: string;
  correlationId: string;
  eventId: string | null;
};

export const TERMINAL_HANDOFF_STATUSES: ReadonlySet<HandoffSessionStatus> =
  new Set(["REDIRECT_ISSUED", "CANCELED", "EXPIRED", "FAILED", "BLOCKED"]);

export const SESSION_STATUS_LABELS: Record<HandoffSessionStatus, string> = {
  INITIATED: "Memeriksa kelayakan",
  ELIGIBILITY_PENDING: "Memeriksa kelayakan",
  AWAITING_AUTHORIZATION: "Menunggu tinjauan Anda",
  READY: "Siap",
  REDIRECT_ISSUED: "Tautan diterbitkan",
  BLOCKED: "Diblokir",
  EXPIRED: "Kedaluwarsa",
  FAILED: "Gagal",
  CANCELED: "Dibatalkan",
};

export const TRACKING_CAPABILITY_LABELS: Record<TrackingCapabilityState, string> = {
  SUPPORTED: "Menunggu laporan mitra (belum berarti Anda sudah mendaftar)",
  NOT_SUPPORTED: "Tidak didukung mitra ini",
  DISABLED: "Dinonaktifkan sementara",
  PENDING: "Menunggu kesiapan integrasi mitra",
};

export const MECHANISM_LABELS: Record<ReferralMechanismType | "NO_REFERRAL", string> = {
  PARTNER_CODE: "Kode referral mitra",
  PARTNER_URL: "Tautan resmi mitra",
  DEEP_LINK: "Deep link aplikasi mitra",
  TRACKED_REDIRECT: "Tautan terlacak mitra",
  NO_REFERRAL: "Tanpa referral (situs resmi)",
};

export const CATEGORY_LABELS: Record<string, string> = {
  RDPU: "RD Pasar Uang",
  RDPT: "RD Pendapatan Tetap",
  RD_CAMPURAN: "RD Campuran",
  RD_SAHAM: "RD Saham",
};
