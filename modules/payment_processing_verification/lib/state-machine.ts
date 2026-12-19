import type {
  PaymentAttemptStatus,
  PaymentStatusChangeType,
} from "../types/payment-processing";

const RAW_STATUS_MAP: Record<string, PaymentAttemptStatus> = {
  SETTLED: "SUCCESS",
  PAID: "SUCCESS",
  SUCCESS: "SUCCESS",
  SETTLEMENT: "SUCCESS",
  PENDING: "PENDING",
  WAITING: "PENDING",
  PROCESSING: "PENDING",
  AUTHORIZED: "PENDING",
  FAILED: "FAILED",
  DENIED: "FAILED",
  REJECTED: "FAILED",
  DECLINED: "FAILED",
  EXPIRED: "EXPIRED",
  TIMEOUT_EXPIRED: "EXPIRED",
  CANCELED: "CANCELED",
  CANCELLED: "CANCELED",
  VOIDED: "CANCELED",
};

export function normalizeProviderRawStatus(
  raw: string
): PaymentAttemptStatus | null {
  const key = raw.trim().toUpperCase();
  return RAW_STATUS_MAP[key] ?? null;
}

export interface TransitionDecision {
  nextStatus: PaymentAttemptStatus;
  shouldUpdateAttempt: boolean;
  isStale: boolean;
  isLatePayment: boolean;
  requiresReview: boolean;
  changeType: PaymentStatusChangeType;
  reasonCode: string;
  reasonDetail: string;
}

/**
 * State Machine DT-19 §6.2:
 * - SUCCESS tidak pernah di-downgrade oleh event Pending/Failed/Expired/Canceled lama (stale).
 * - SUCCESS pada order yang sudah terminal (EXPIRED/CANCELLED) dicatat faktual SUCCESS + latePayment=true.
 * - Bukti kontradiktif pada status terminal non-success ditandai REVIEW_REQUIRED.
 */
export function evaluatePaymentTransition(params: {
  currentStatus: PaymentAttemptStatus;
  incomingStatus: PaymentAttemptStatus;
  orderStatus: string;
}): TransitionDecision {
  const { currentStatus, incomingStatus, orderStatus } = params;
  const orderIsTerminal =
    orderStatus === "EXPIRED" ||
    orderStatus === "CANCELLED" ||
    orderStatus === "COMPLETED";

  // 1. Jika sudah SUCCESS, jangan pernah downgrade!
  if (currentStatus === "SUCCESS") {
    if (incomingStatus === "SUCCESS") {
      return {
        nextStatus: "SUCCESS",
        shouldUpdateAttempt: false,
        isStale: true,
        isLatePayment: false,
        requiresReview: false,
        changeType: "PROVIDER_UPDATE",
        reasonCode: "ALREADY_SUCCESS",
        reasonDetail: "Attempt sudah berstatus SUCCESS; event diabaikan secara idempoten.",
      };
    }
    return {
      nextStatus: "SUCCESS",
      shouldUpdateAttempt: false,
      isStale: true,
      isLatePayment: false,
      requiresReview: false,
      changeType: "PROVIDER_UPDATE",
      reasonCode: "STALE_OUT_OF_ORDER_EVENT",
      reasonDetail: `Event ${incomingStatus} diterima setelah status SUCCESS; dicatat sebagai stale tanpa downgrade.`,
    };
  }

  // 2. Incoming SUCCESS
  if (incomingStatus === "SUCCESS") {
    if (orderIsTerminal) {
      return {
        nextStatus: "SUCCESS",
        shouldUpdateAttempt: true,
        isStale: false,
        isLatePayment: true,
        requiresReview: true,
        changeType: "LATE_PAYMENT",
        reasonCode: "LATE_PAYMENT_AFTER_ORDER_TERMINAL",
        reasonDetail:
          "Pembayaran terverifikasi sukses setelah pesanan berakhir/dibatalkan; masuk pemeriksaan manual tanpa aktivasi otomatis.",
      };
    }
    if (
      currentStatus === "FAILED" ||
      currentStatus === "EXPIRED" ||
      currentStatus === "CANCELED"
    ) {
      return {
        nextStatus: "SUCCESS",
        shouldUpdateAttempt: true,
        isStale: false,
        isLatePayment: true,
        requiresReview: true,
        changeType: "REVIEW_FLAGGED",
        reasonCode: "CONTRADICTORY_SUCCESS_ON_TERMINAL_ATTEMPT",
        reasonDetail: `Bukti SUCCESS diterima pada attempt berstatus ${currentStatus}; fakta dicatat dan diteruskan untuk rekonsiliasi.`,
      };
    }
    return {
      nextStatus: "SUCCESS",
      shouldUpdateAttempt: true,
      isStale: false,
      isLatePayment: false,
      requiresReview: false,
      changeType: "VERIFICATION_PASSED",
      reasonCode: "PAYMENT_VERIFIED_SUCCESS",
      reasonDetail: "Seluruh 6 pemeriksaan verifikasi server-side lolos; pembayaran terkonfirmasi.",
    };
  }

  // 3. Dari PENDING / INITIATING ke status final non-success
  if (currentStatus === "PENDING" || currentStatus === "INITIATING") {
    if (incomingStatus === "PENDING") {
      return {
        nextStatus: "PENDING",
        shouldUpdateAttempt: false,
        isStale: false,
        isLatePayment: false,
        requiresReview: false,
        changeType: "PROVIDER_UPDATE",
        reasonCode: "STILL_PENDING",
        reasonDetail: "Penyedia belum memberikan konfirmasi final.",
      };
    }
    if (incomingStatus === "FAILED") {
      return {
        nextStatus: "FAILED",
        shouldUpdateAttempt: true,
        isStale: false,
        isLatePayment: false,
        requiresReview: false,
        changeType: "PROVIDER_UPDATE",
        reasonCode: "PROVIDER_CONFIRMED_FAILED",
        reasonDetail: "Penyedia pembayaran mengonfirmasi transaksi belum berhasil.",
      };
    }
    if (incomingStatus === "EXPIRED") {
      return {
        nextStatus: "EXPIRED",
        shouldUpdateAttempt: true,
        isStale: false,
        isLatePayment: false,
        requiresReview: false,
        changeType: "EXPIRED",
        reasonCode: "PROVIDER_CONFIRMED_EXPIRED",
        reasonDetail: "Penyedia memastikan batas waktu pembayaran berakhir tanpa pembayaran masuk.",
      };
    }
    if (incomingStatus === "CANCELED") {
      return {
        nextStatus: "CANCELED",
        shouldUpdateAttempt: true,
        isStale: false,
        isLatePayment: false,
        requiresReview: false,
        changeType: "CANCELED",
        reasonCode: "PROVIDER_CONFIRMED_CANCELED",
        reasonDetail: "Percobaan pembayaran dibatalkan secara terverifikasi.",
      };
    }
  }

  // 4. Terminal non-success menerima event non-success lama
  return {
    nextStatus: currentStatus,
    shouldUpdateAttempt: false,
    isStale: true,
    isLatePayment: false,
    requiresReview: false,
    changeType: "PROVIDER_UPDATE",
    reasonCode: "STALE_EVENT_ON_TERMINAL_ATTEMPT",
    reasonDetail: `Event ${incomingStatus} diabaikan karena attempt sudah pada status ${currentStatus}.`,
  };
}
