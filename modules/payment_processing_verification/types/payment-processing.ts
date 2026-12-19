export type PaymentAttemptStatus =
  | "INITIATING"
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "EXPIRED"
  | "CANCELED"
  | "REVIEW_REQUIRED";

export type PaymentVerificationLevel =
  | "NOT_VERIFIED"
  | "SIGNATURE_VERIFIED"
  | "PROVIDER_CONFIRMED"
  | "REVIEW_CONFIRMED";

export type PaymentInstructionType =
  | "QRIS"
  | "VIRTUAL_ACCOUNT"
  | "REDIRECT_URL"
  | "PAYMENT_CODE"
  | "OTHER";

export type ProviderEventProcessingStatus =
  | "RECEIVED"
  | "VERIFIED"
  | "PROCESSED"
  | "DUPLICATE"
  | "REJECTED_SIGNATURE"
  | "REJECTED_MISMATCH"
  | "UNMATCHED"
  | "STALE"
  | "REVIEW_REQUIRED"
  | "FAILED_PROCESSING";

export type PaymentStatusChangeType =
  | "CREATED"
  | "INITIATION_SENT"
  | "INSTRUCTION_ISSUED"
  | "PROVIDER_UPDATE"
  | "VERIFICATION_PASSED"
  | "VERIFICATION_FAILED"
  | "INQUIRY_RESULT"
  | "EXPIRED"
  | "CANCELED"
  | "REVIEW_FLAGGED"
  | "REVIEW_RESOLVED"
  | "LATE_PAYMENT";

export type PaymentStatusSourceType =
  | "SYSTEM"
  | "PROVIDER"
  | "SCHEDULER"
  | "OPERATOR"
  | "SIMULATOR";

export type ProviderEnvironment = "SANDBOX" | "STAGING" | "PRODUCTION" | "DEMO";

export type SimulationScenario =
  | "SUCCESS"
  | "FAILED"
  | "EXPIRED"
  | "CANCELED"
  | "INVALID_SIGNATURE"
  | "DUPLICATE_SUCCESS"
  | "OUT_OF_ORDER_PENDING"
  | "AMOUNT_MISMATCH"
  | "LATE_PAYMENT"
  | "PROVIDER_OUTAGE"
  | "REDIRECT_RETURN_UNCONFIRMED";

export interface VerificationChecksDTO {
  signatureValid: boolean;
  merchantValid: boolean | null;
  environmentValid: boolean | null;
  orderReferenceValid: boolean | null;
  amountValid: boolean | null;
  currencyValid: boolean | null;
}

export interface PaymentMethodOptionDTO {
  id: string;
  methodCode: string;
  displayName: string;
  methodType: "QRIS" | "VIRTUAL_ACCOUNT" | "E_WALLET" | "SIMULATED";
  institutionCode: string | null;
  description: string | null;
  lifecycleStatus: string;
  checkoutMode: string;
  userFeeAmount: number;
  feeDisclosure: string | null;
  configVersion: number;
  eligible: boolean;
  ineligibleReason: string | null;
}

export interface PaymentInstructionDTO {
  id: string;
  instructionVersion: number;
  instructionType: PaymentInstructionType;
  displayLabel: string | null;
  displayReference: string | null;
  instructionValue: string | null;
  redirectUrl: string | null;
  expiresAt: string | null;
  issuedAt: string;
  isCurrent: boolean;
}

export interface PaymentStatusHistoryDTO {
  id: string;
  fromStatus: PaymentAttemptStatus | null;
  toStatus: PaymentAttemptStatus;
  changeType: PaymentStatusChangeType;
  sourceType: PaymentStatusSourceType;
  reasonCode: string | null;
  reasonDetail: string | null;
  verificationLevel: PaymentVerificationLevel | null;
  createdAt: string;
}

export interface PaymentAttemptDTO {
  id: string;
  paymentAttemptNumber: string;
  orderId: string;
  orderNumberSnapshot: string;
  orderType: "SUBSCRIPTION" | "CONTENT_PURCHASE";
  paymentMethodId: string;
  paymentMethodCodeSnapshot: string;
  paymentMethodNameSnapshot: string;
  providerCode: string;
  providerChannelCode: string;
  environment: ProviderEnvironment;
  amount: number;
  currencyCode: string;
  paymentStatus: PaymentAttemptStatus;
  providerRawStatus: string | null;
  providerPaymentReference: string | null;
  merchantReference: string;
  verificationLevel: PaymentVerificationLevel;
  latePayment: boolean;
  failureCode: string | null;
  failureMessage: string | null;
  reviewReasonCode: string | null;
  initiatedAt: string;
  expiresAt: string | null;
  paidAt: string | null;
  verifiedAt: string | null;
  lastInquiryAt: string | null;
  currentInstruction: PaymentInstructionDTO | null;
  statusHistory: PaymentStatusHistoryDTO[];
}

export interface PaymentProviderEventLogDTO {
  id: string;
  eventType: string;
  providerCode: string;
  environment: ProviderEnvironment;
  eventDedupeKey: string;
  processingStatus: ProviderEventProcessingStatus;
  normalizedStatus: PaymentAttemptStatus | null;
  processingErrorCode: string | null;
  checks: VerificationChecksDTO;
  receivedAt: string;
  processedAt: string | null;
  correlationId: string;
  safeNote: string | null;
}

export interface PaymentOrderSummaryDTO {
  id: string;
  orderNumber: string;
  invoiceNumber: string;
  orderType: "SUBSCRIPTION" | "CONTENT_PURCHASE";
  orderStatus: string;
  checkoutMode: "SIMULATED" | "LIVE";
  totalAmount: number;
  currencyCode: string;
  itemName: string;
  itemDescription: string | null;
  renewalLabel: string;
  expiresAt: string;
  createdAt: string;
}

export interface PaymentContextResponse {
  ok: boolean;
  isDemoMode: boolean;
  environment: ProviderEnvironment;
  user: {
    id: string;
    fullName: string;
    role: string;
    tierLabel: string;
  };
  order: PaymentOrderSummaryDTO | null;
  availableOrders: PaymentOrderSummaryDTO[];
  methods: PaymentMethodOptionDTO[];
  attempts: PaymentAttemptDTO[];
  recentEvents: PaymentProviderEventLogDTO[];
}
