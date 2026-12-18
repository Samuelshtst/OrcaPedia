export type OfferStatus = "ACTIVE" | "RETIRED";

export type OfferVersionStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "APPROVED"
  | "SCHEDULED"
  | "PUBLISHED"
  | "PAUSED"
  | "REJECTED"
  | "RETIRED";

export type EntitlementStatus = "ACTIVE" | "SUSPENDED" | "REVOKED";

export type ContentAvailabilityStatus = "AVAILABLE" | "WITHHELD";

export type PurchaseStatusReasonCode =
  | "VERIFIED_REFUND"
  | "CHARGEBACK_CONFIRMED"
  | "ADMIN_COMPLIANCE_ACTION"
  | "DUPLICATE_RECONCILIATION";

/**
 * DT-16 §5.1 — Master Offer per canonical Level 3 Learning Unit
 */
export type LearningUnitPurchaseOffer = {
  id: string;
  learningUnitId: string;
  offerCode: string;
  offerStatus: OfferStatus;
  createdByUserId: string;
  updatedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * DT-16 §5.2 — Immutable published price & terms version
 */
export type LearningUnitPurchaseOfferVersion = {
  id: string;
  purchaseOfferId: string;
  versionNumber: number;
  priceAmount: number;
  currencyCode: "IDR";
  billingType: "ONE_TIME";
  accessScope: "LEARNING_UNIT";
  termsVersion: string;
  termsText: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  versionStatus: OfferVersionStatus;
  createdByUserId: string;
  approvedByUserId: string | null;
  approvedAt: string | null;
  publishedAt: string | null;
  createdAt: string;
};

/**
 * DT-16 §5.3 — Purchased entitlement (source of truth for My Library read model)
 */
export type UserLearningUnitPurchase = {
  id: string;
  userId: string;
  learningUnitId: string;
  purchaseOfferVersionId: string;
  sourceOrderId: string;
  sourceOrderItemId: string;
  verifiedPaymentEventId: string;
  paymentReference: string;
  entitlementStatus: EntitlementStatus;
  purchasedAt: string;
  suspendedAt: string | null;
  revokedAt: string | null;
  statusReasonCode: PurchaseStatusReasonCode | null;
  statusReasonNote: string | null;
  createdAt: string;
  updatedAt: string;
  /** Snapshot metadata for My Library display (read from PB-11 / PB-17 in production) */
  unitSlug: string;
  unitTitle: string;
  unitCode: string;
  unitVersionNumber: number;
  priceAmountSnapshot: number;
  offerVersionNumber: number;
  contentAvailability: ContentAvailabilityStatus;
};

/**
 * DT-16 §13.1 — Read Purchase Offer response contract
 */
export type ReadPurchaseOfferResponse = {
  learningUnitId: string;
  learningLevel: "LEVEL_3";
  purchaseAvailable: boolean;
  offerVersionId: string | null;
  offerVersionNumber: number | null;
  priceAmount: number | null;
  currency: "IDR";
  billingType: "ONE_TIME";
  accessScope: "LEARNING_UNIT";
  termsVersion: string | null;
  termsText: string | null;
};

/**
 * DT-16 §13.2 — Create Purchase Intent (PB-16 -> PB-17)
 */
export type CreatePurchaseIntentPayload = {
  userId: string;
  itemType: "LEVEL_3_LEARNING_UNIT";
  learningUnitId: string;
  purchaseOfferVersionId: string;
  idempotencyKey: string;
};

/**
 * DT-16 §13.3 — Verified Payment Event (PB-19 -> PB-16)
 */
export type VerifiedPaymentEvent = {
  eventId: string;
  eventType: "CONTENT_PURCHASE_PAYMENT_SUCCEEDED";
  orderId: string;
  orderItemId: string;
  userId: string;
  learningUnitId: string;
  purchaseOfferVersionId: string;
  verifiedAmount: number;
  currency: "IDR";
  paymentReference: string;
  verifiedAt: string;
};

/**
 * Simulated Pending Order reference (owned by PB-17 in production)
 */
export type PendingContentOrder = {
  orderId: string;
  orderItemId: string;
  learningUnitId: string;
  purchaseOfferVersionId: string;
  priceAmount: number;
  currency: "IDR";
  createdAt: string;
  expiresAt: string;
};

export type UserPackageScenario =
  | "visitor"
  | "FREE"
  | "BASIC_ACTIVE"
  | "BASIC_EXPIRED"
  | "PLUS_WITH_CREDITS"
  | "PLUS_NO_CREDITS"
  | "PREMIUM_ACTIVE";

export type PurchaseSystemCondition =
  | "normal"
  | "price_changed"
  | "offer_paused"
  | "unit_withheld"
  | "payment_pending"
  | "service_unavailable";

export type LibraryFilter = "all" | "active" | "history";

export type FulfillmentResult =
  | {
      ok: true;
      idempotentReplay: boolean;
      purchase: UserLearningUnitPurchase;
    }
  | {
      ok: false;
      code:
        | "INVALID_EVENT"
        | "AMOUNT_MISMATCH"
        | "CURRENCY_MISMATCH"
        | "OFFER_VERSION_NOT_FOUND"
        | "ALREADY_OWNED";
      message: string;
    };
