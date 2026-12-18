export type OrderType = "SUBSCRIPTION" | "CONTENT_PURCHASE";

export type OrderStatus =
  | "CREATED"
  | "AWAITING_PAYMENT"
  | "PAYMENT_CONFIRMED"
  | "FULFILLMENT_PENDING"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED"
  | "REVIEW_REQUIRED";

export type SubscriptionAction = "NEW" | "RENEWAL" | "UPGRADE";

export type CheckoutMode = "SIMULATED" | "LIVE";

export type OrderItemType = "SUBSCRIPTION_PACKAGE" | "LEVEL_3_LEARNING_UNIT";

export type OrderActorType =
  | "USER"
  | "SYSTEM"
  | "PB19"
  | "PB16"
  | "PB20"
  | "ADMIN";

export type OrderReasonCode =
  | "ORDER_CREATED"
  | "PAYMENT_INITIATED"
  | "PAYMENT_ATTEMPT_FAILED"
  | "VERIFIED_PAYMENT_SUCCESS"
  | "FULFILLMENT_DISPATCHED"
  | "FULFILLMENT_ACKNOWLEDGED"
  | "FULFILLMENT_RETRY"
  | "USER_CANCELLED"
  | "ORDER_EXPIRED"
  | "PAYMENT_MISMATCH"
  | "LATE_PAYMENT_SUCCESS";

/**
 * Payment status dimiliki oleh PB-19 (tidak menjadi sumber kebenaran di tabel orders).
 * Ditampilkan terpisah di UI read-model sesuai WF-17 & DT-17 §6.
 */
export type PaymentAttemptStatus =
  | "NONE"
  | "Pending"
  | "Success"
  | "Failed"
  | "Expired"
  | "Canceled";

export type OrderErrorCode =
  | "ORDER_AUTH_REQUIRED"
  | "ORDER_SOURCE_INVALID"
  | "ORDER_ITEM_UNAVAILABLE"
  | "ORDER_ELIGIBILITY_FAILED"
  | "ORDER_PRICE_CHANGED"
  | "ORDER_TERMS_NOT_ACCEPTED"
  | "ORDER_IDEMPOTENCY_CONFLICT"
  | "ORDER_NOT_PAYABLE"
  | "PAYMENT_METHOD_UNAVAILABLE"
  | "PAYMENT_INITIATION_FAILED"
  | "PAYMENT_EVENT_MISMATCH"
  | "ORDER_ALREADY_PAID"
  | "ORDER_EXPIRED"
  | "ORDER_CANCEL_NOT_ALLOWED"
  | "FULFILLMENT_PENDING"
  | "FULFILLMENT_RECONCILIATION_REQUIRED"
  | "ORDER_ACCESS_DENIED";

export interface OrderTermsSnapshot {
  schemaVersion: string;
  termsVersion: string;
  accessType: string;
  billingInterval: "MONTHLY" | "ONE_TIME";
  manualRenewalOnly: boolean;
  noProrataDisclosure?: string;
  myLibraryRetentionNote?: string;
  educationOnlyDisclaimer: string;
}

export interface OrderBenefitSnapshot {
  schemaVersion: string;
  items: string[];
}

/**
 * Entitas `orders` (DT-17 §5.1)
 */
export interface OrderHeader {
  id: string;
  orderNumber: string;
  userId: string;
  orderType: OrderType;
  orderStatus: OrderStatus;
  subscriptionAction: SubscriptionAction | null;
  subtotalAmount: number;
  discountAmount: number;
  feeAmount: number;
  taxAmount: number;
  totalAmount: number;
  currencyCode: "IDR";
  idempotencyKey: string;
  invoiceNumber: string;
  invoiceIssuedAt: string;
  invoiceDueAt: string;
  checkoutMode: CheckoutMode;
  termsVersion: string;
  termsAcceptedAt: string;
  expiresAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  expiredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Entitas `order_items` (DT-17 §5.2) — tepat 1 item per order pada baseline (qty = 1)
 */
export interface OrderItem {
  id: string;
  orderId: string;
  itemType: OrderItemType;
  packageVersionId: string | null;
  purchaseOfferVersionId: string | null;
  learningUnitId: string | null;
  packageCodeSnapshot: string | null;
  itemNameSnapshot: string;
  itemDescriptionSnapshot: string | null;
  itemVersionSnapshot: string | null;
  benefitSnapshot: OrderBenefitSnapshot | null;
  accessScopeSnapshot: "SUBSCRIPTION_PERIOD" | "LEARNING_UNIT_LIFETIME_PURCHASE";
  quantity: 1;
  unitPriceAmount: number;
  lineDiscountAmount: number;
  lineTotalAmount: number;
  currencyCode: "IDR";
  termsSnapshot: OrderTermsSnapshot;
  createdAt: string;
}

/**
 * Entitas `order_status_history` (DT-17 §5.3) — append-only
 */
export interface OrderStatusHistoryEntry {
  id: string;
  orderId: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  reasonCode: OrderReasonCode;
  actorType: OrderActorType;
  actorReference: string | null;
  sourceEventId: string | null;
  correlationId: string | null;
  note: string | null;
  createdAt: string;
}

/**
 * Ringkasan aman dari PB-19 (read-model, tidak disimpan sebagai kepemilikan PB-17).
 */
export interface SafePaymentSummary {
  paymentStatus: PaymentAttemptStatus;
  paymentMethodId: string | null;
  paymentMethodLabel: string | null;
  paymentReference: string | null;
  attemptCount: number;
  instructionCode: string | null;
  instructionExpiresAt: string | null;
  paidAt: string | null;
}

/**
 * Aggregate read-model untuk tampilan checkout, riwayat, drawer detail, invoice, dan receipt.
 */
export interface OrderRecord {
  header: OrderHeader;
  item: OrderItem;
  history: OrderStatusHistoryEntry[];
  paymentSummary: SafePaymentSummary;
  displayNote?: string;
}

export type CheckoutScenarioKey = "new" | "renewal" | "upgrade" | "content";

export interface CheckoutOfferScenario {
  key: CheckoutScenarioKey;
  orderType: OrderType;
  subscriptionAction: SubscriptionAction | null;
  itemType: OrderItemType;
  badgeLabel: string;
  name: string;
  subtitle: string;
  priceAmount: number;
  periodLabel: string;
  currentUserPlan: string;
  versionLabel: string;
  packageVersionId: string | null;
  packageCode: string | null;
  purchaseOfferVersionId: string | null;
  learningUnitId: string | null;
  benefits: string[];
  contextNote: string;
  accessScope: "SUBSCRIPTION_PERIOD" | "LEARNING_UNIT_LIFETIME_PURCHASE";
}

export interface PaymentMethodCatalogItem {
  id: string;
  name: string;
  description: string;
  category: "QRIS" | "VIRTUAL_ACCOUNT" | "EWALLET";
  active: boolean;
  disabledReason?: string;
}

export interface ServiceResult<T> {
  ok: boolean;
  data?: T;
  errorCode?: OrderErrorCode;
  errorMessage?: string;
}
