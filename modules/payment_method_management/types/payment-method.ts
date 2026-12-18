export type PaymentMethodType =
  | "QRIS"
  | "VIRTUAL_ACCOUNT"
  | "E_WALLET"
  | "SIMULATED";

export type PaymentMethodLifecycleStatus =
  | "PLANNED"
  | "PENDING_APPROVAL"
  | "ACTIVE"
  | "INACTIVE"
  | "MAINTENANCE"
  | "RETIRED";

export type PaymentMethodCheckoutMode = "LIVE" | "SIMULATED" | "BOTH";

export type SupportedOrderType = "SUBSCRIPTION" | "CONTENT_PURCHASE";

export type ProviderEnvironment = "SANDBOX" | "STAGING" | "PRODUCTION" | "DEMO";

export type ProviderFeeModel = "USER" | "MERCHANT" | "NONE" | "UNKNOWN";

export type ProviderCapabilityStatus =
  | "UNKNOWN"
  | "PENDING_TEST"
  | "READY"
  | "UNAVAILABLE"
  | "REVOKED";

export type HistoryChangeType =
  | "CREATE"
  | "ACTIVATE"
  | "DEACTIVATE"
  | "MAINTENANCE"
  | "REACTIVATE"
  | "RETIRE"
  | "CONFIG_UPDATE"
  | "APPROVAL"
  | "REJECTION"
  | "PROVIDER_UNAVAILABLE"
  | "SECURITY_EVENT";

export type HistoryActorType = "ADMIN" | "SYSTEM" | "PROVIDER" | "REVIEWER";

export type AdminRole = "ops" | "reviewer" | "none";

export type PrototypeScenario = "demo" | "live";

export type PaymentMethodErrorCode =
  | "PAYMENT_METHOD_UNAVAILABLE"
  | "PAYMENT_METHOD_INACTIVE"
  | "PAYMENT_METHOD_MAPPING_INVALID"
  | "PAYMENT_METHOD_APPROVAL_REQUIRED"
  | "PAYMENT_METHOD_PERMISSION_DENIED"
  | "PAYMENT_METHOD_VERSION_CONFLICT";

/**
 * Entitas `payment_methods` (DT-18 §5.1)
 */
export interface PaymentMethod {
  id: string;
  methodCode: string;
  displayName: string;
  methodType: PaymentMethodType;
  institutionCode: string | null;
  description: string | null;
  logoAssetKey: string | null;
  lifecycleStatus: PaymentMethodLifecycleStatus;
  checkoutMode: PaymentMethodCheckoutMode;
  supportedOrderTypes: SupportedOrderType[];
  supportedCurrencies: string[];
  displayOrder: number;
  userFeeAmount: number;
  feeDisclosure: string | null;
  instructionExpiryLabel: string;
  effectiveFrom: string | null;
  effectiveUntil: string | null;
  configVersion: number;
  isDeleted: boolean;
  approvalValid: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Entitas `payment_method_provider_mappings` (DT-18 §5.2)
 * Tidak pernah menyimpan plaintext secret, hanya `secretReference` opaque.
 */
export interface PaymentMethodProviderMapping {
  id: string;
  paymentMethodId: string;
  providerCode: string;
  providerChannelCode: string;
  environment: ProviderEnvironment;
  currencyCode: string;
  supportedOrderTypes: SupportedOrderType[];
  minimumAmount: number | null;
  maximumAmount: number | null;
  providerFeeModel: ProviderFeeModel | null;
  providerFeeReference: string | null;
  secretReference: string | null;
  activationEvidenceReference: string | null;
  agreementReference: string | null;
  capabilityStatus: ProviderCapabilityStatus;
  lastHealthCheckedAt: string | null;
  availabilityValidUntil: string | null;
  isEnabled: boolean;
  effectiveFrom: string | null;
  effectiveUntil: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Entitas `payment_method_status_history` (DT-18 §5.3) — append-only
 */
export interface PaymentMethodStatusHistoryEntry {
  id: string;
  paymentMethodId: string;
  providerMappingId: string | null;
  fromStatus: PaymentMethodLifecycleStatus | null;
  toStatus: PaymentMethodLifecycleStatus;
  changeType: HistoryChangeType;
  reason: string;
  actorUserId: string | null;
  actorLabel: string;
  actorType: HistoryActorType;
  approvalReference: string | null;
  configVersion: number;
  correlationId: string;
  createdAt: string;
}

export interface OrderEligibilityContext {
  id: string;
  orderName: string;
  orderType: SupportedOrderType;
  amount: number;
  currencyCode: "IDR";
  environment: ProviderEnvironment;
}

export type EligibilityOutcome = "eligible" | "unavailable" | "hidden";

export interface EvaluatedPaymentMethod {
  method: PaymentMethod;
  mapping: PaymentMethodProviderMapping | null;
  outcome: EligibilityOutcome;
  publicReason?: string;
}

export interface LiveActivationPrerequisites {
  hasValidMapping: boolean;
  hasValidAgreement: boolean;
  isCapabilityReady: boolean;
  hasSecretReference: boolean;
  hasActivationEvidence: boolean;
  hasReviewerApproval: boolean;
}

export interface PaymentMethodStore {
  scenario: PrototypeScenario;
  methods: PaymentMethod[];
  mappings: PaymentMethodProviderMapping[];
  history: PaymentMethodStatusHistoryEntry[];
}

export interface AdminActionResult {
  ok: boolean;
  store: PaymentMethodStore;
  message: string;
  errorCode?: PaymentMethodErrorCode;
  isWarning?: boolean;
}

export interface RevalidationResult {
  ok: boolean;
  errorCode?: PaymentMethodErrorCode;
  errorMessage?: string;
  referenceCode?: string;
  totalAmount?: number;
  feeAmount?: number;
  expiryLabel?: string;
}
