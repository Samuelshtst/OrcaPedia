import crypto from "crypto";
import { NextResponse } from "next/server";
import type {
  PaymentAttempt,
  PaymentInstruction,
  PaymentProviderEvent,
  PaymentStatusHistory,
  PaymentStatusSourceType,
  ProviderEnvironment,
} from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";
import {
  getCheckoutMode,
  isPaymentWebhookSecretConfigured,
} from "@/shared/lib/env";
import {
  fulfillSubscriptionOrder,
  getActiveSubscriptionSnapshot,
} from "@/modules/subscription_activation_lifecycle_management/lib/lifecycle-engine";
import { fulfillContentPurchaseOrder } from "@/modules/premium_content_purchase/api/purchases";
import {
  initiatePaymentSchema,
  inquiryPaymentSchema,
  providerWebhookSchema,
  simulateProviderEventSchema,
} from "../schemas/payment-processing";
import {
  computeRequestFingerprint,
  computeWebhookSignature,
  decryptInstructionValue,
  encryptInstructionValue,
  maskReference,
  sanitizeEventSummary,
  sha256Hex,
  verifyWebhookSignature,
} from "../lib/crypto";
import {
  evaluatePaymentTransition,
  normalizeProviderRawStatus,
} from "../lib/state-machine";
import type {
  PaymentAttemptDTO,
  PaymentInstructionDTO,
  PaymentMethodOptionDTO,
  PaymentOrderSummaryDTO,
  PaymentProviderEventLogDTO,
} from "../types/payment-processing";

const INQUIRY_COOLDOWN_MS = 8_000;
const DEFAULT_ATTEMPT_TTL_MS = 30 * 60 * 1000; // 30 menit

function getTargetEnvironment(mode: "SIMULATED" | "LIVE"): ProviderEnvironment {
  return mode === "LIVE" ? "PRODUCTION" : "DEMO";
}

function formatVaNumber(bankCode: string | null, attemptSuffix: string): string {
  const prefixMap: Record<string, string> = {
    BCA: "3901",
    MANDIRI: "8801",
    BRI: "2621",
    BNI: "8241",
    JAGO: "5421",
  };
  const prefix = prefixMap[bankCode ?? "BCA"] ?? "3901";
  const numeric = String(parseInt(attemptSuffix, 16) % 100000000).padStart(8, "0");
  return `${prefix} 0812 ${numeric.slice(0, 4)} ${numeric.slice(4, 8)}`;
}

function toInstructionDTO(
  instr: PaymentInstruction,
  allowDecrypt: boolean
): PaymentInstructionDTO {
  const decrypted = allowDecrypt
    ? decryptInstructionValue(instr.encryptedInstructionValue)
    : null;
  return {
    id: instr.id,
    instructionVersion: instr.instructionVersion,
    instructionType: instr.instructionType,
    displayLabel: instr.displayLabel,
    displayReference: instr.displayReference,
    instructionValue: decrypted,
    redirectUrl: allowDecrypt ? instr.redirectUrl : null,
    expiresAt: instr.expiresAt ? instr.expiresAt.toISOString() : null,
    issuedAt: instr.issuedAt.toISOString(),
    isCurrent: instr.isCurrent,
  };
}

function toAttemptDTO(
  attempt: PaymentAttempt & {
    instructions: PaymentInstruction[];
    statusHistory: PaymentStatusHistory[];
  }
): PaymentAttemptDTO {
  const currentInstr =
    attempt.instructions.find((i) => i.isCurrent) ??
    attempt.instructions[0] ??
    null;
  const allowDecrypt =
    attempt.paymentStatus === "PENDING" ||
    attempt.paymentStatus === "INITIATING";

  return {
    id: attempt.id,
    paymentAttemptNumber: attempt.paymentAttemptNumber,
    orderId: attempt.orderId,
    orderNumberSnapshot: attempt.orderNumberSnapshot,
    orderType: attempt.orderType,
    paymentMethodId: attempt.paymentMethodId,
    paymentMethodCodeSnapshot: attempt.paymentMethodCodeSnapshot,
    paymentMethodNameSnapshot: attempt.paymentMethodNameSnapshot,
    providerCode: attempt.providerCode,
    providerChannelCode: attempt.providerChannelCode,
    environment: attempt.environment,
    amount: Number(attempt.amount),
    currencyCode: attempt.currencyCode,
    paymentStatus: attempt.paymentStatus,
    providerRawStatus: attempt.providerRawStatus,
    providerPaymentReference: attempt.providerPaymentReference,
    merchantReference: attempt.merchantReference,
    verificationLevel: attempt.verificationLevel,
    latePayment: attempt.latePayment,
    failureCode: attempt.failureCode,
    failureMessage: attempt.failureMessage,
    reviewReasonCode: attempt.reviewReasonCode,
    initiatedAt: attempt.initiatedAt.toISOString(),
    expiresAt: attempt.expiresAt ? attempt.expiresAt.toISOString() : null,
    paidAt: attempt.paidAt ? attempt.paidAt.toISOString() : null,
    verifiedAt: attempt.verifiedAt ? attempt.verifiedAt.toISOString() : null,
    lastInquiryAt: attempt.lastInquiryAt
      ? attempt.lastInquiryAt.toISOString()
      : null,
    currentInstruction: currentInstr
      ? toInstructionDTO(currentInstr, allowDecrypt)
      : null,
    statusHistory: attempt.statusHistory.map((h) => ({
      id: h.id,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      changeType: h.changeType,
      sourceType: h.sourceType,
      reasonCode: h.reasonCode,
      reasonDetail: h.reasonDetail,
      verificationLevel: h.verificationLevel,
      createdAt: h.createdAt.toISOString(),
    })),
  };
}

function toEventLogDTO(ev: PaymentProviderEvent): PaymentProviderEventLogDTO {
  const summary =
    ev.sanitizedPayloadSummary &&
    typeof ev.sanitizedPayloadSummary === "object" &&
    !Array.isArray(ev.sanitizedPayloadSummary)
      ? (ev.sanitizedPayloadSummary as Record<string, unknown>)
      : null;
  const safeNote =
    summary && typeof summary.note === "string" ? summary.note : null;

  return {
    id: ev.id,
    eventType: ev.eventType,
    providerCode: ev.providerCode,
    environment: ev.environment,
    eventDedupeKey: ev.eventDedupeKey,
    processingStatus: ev.processingStatus,
    normalizedStatus: ev.normalizedStatus,
    processingErrorCode: ev.processingErrorCode,
    checks: {
      signatureValid: ev.signatureValid,
      merchantValid: ev.merchantValid,
      environmentValid: ev.environmentValid,
      orderReferenceValid: ev.orderReferenceValid,
      amountValid: ev.amountValid,
      currencyValid: ev.currencyValid,
    },
    receivedAt: ev.receivedAt.toISOString(),
    processedAt: ev.processedAt ? ev.processedAt.toISOString() : null,
    correlationId: ev.correlationId,
    safeNote,
  };
}

async function evaluateMethodsForOrder(params: {
  mode: "SIMULATED" | "LIVE";
  orderType: "SUBSCRIPTION" | "CONTENT_PURCHASE";
  amount: number;
}): Promise<PaymentMethodOptionDTO[]> {
  const now = new Date();
  const targetEnv = getTargetEnvironment(params.mode);

  const methods = await prisma.paymentMethod.findMany({
    where: {
      isDeleted: false,
      OR: [{ checkoutMode: params.mode }, { checkoutMode: "BOTH" }],
    },
    orderBy: { displayOrder: "asc" },
    include: { providerMappings: true },
  });

  return methods.map((m) => {
    const supportedOrderTypes = Array.isArray(m.supportedOrderTypes)
      ? (m.supportedOrderTypes as string[])
      : [];
    const supportedCurrencies = Array.isArray(m.supportedCurrencies)
      ? (m.supportedCurrencies as string[])
      : [];

    const validMapping = m.providerMappings.find((pm) => {
      const envMatch = pm.environment === targetEnv;
      const healthFresh =
        !pm.availabilityValidUntil || pm.availabilityValidUntil > now;
      const minOk =
        pm.minimumAmount === null ||
        BigInt(Math.max(0, Math.floor(params.amount))) >= pm.minimumAmount;
      const maxOk =
        pm.maximumAmount === null ||
        BigInt(Math.max(0, Math.floor(params.amount))) <= pm.maximumAmount;
      return (
        envMatch &&
        pm.isEnabled &&
        pm.capabilityStatus === "READY" &&
        healthFresh &&
        minOk &&
        maxOk
      );
    });

    const eligible =
      m.lifecycleStatus === "ACTIVE" &&
      supportedOrderTypes.includes(params.orderType) &&
      supportedCurrencies.includes("IDR") &&
      Boolean(validMapping);

    return {
      id: m.id,
      methodCode: m.methodCode,
      displayName: m.displayName,
      methodType: m.methodType,
      institutionCode: m.institutionCode,
      description: m.description,
      lifecycleStatus: m.lifecycleStatus,
      checkoutMode: m.checkoutMode,
      userFeeAmount: Number(m.userFeeAmount),
      feeDisclosure: m.feeDisclosure,
      configVersion: m.configVersion,
      eligible,
      ineligibleReason: eligible
        ? null
        : m.lifecycleStatus === "MAINTENANCE"
          ? "MAINTENANCE"
          : m.lifecycleStatus !== "ACTIVE"
            ? `STATUS_${m.lifecycleStatus}`
            : "PROVIDER_MAPPING_NOT_READY",
    };
  });
}

export async function handleGetPaymentContext(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, message: "Sesi tidak aktif. Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const requestedOrderId = searchParams.get("orderId");

  const orders = await prisma.order.findMany({
    where: { userId: ctx.user.id },
    orderBy: { createdAt: "desc" },
    include: { item: true },
    take: 20,
  });

  const toOrderSummary = (
    o: (typeof orders)[number]
  ): PaymentOrderSummaryDTO => ({
    id: o.id,
    orderNumber: o.orderNumber,
    invoiceNumber: o.invoiceNumber,
    orderType: o.orderType,
    orderStatus: o.orderStatus,
    checkoutMode: o.checkoutMode,
    totalAmount: Number(o.totalAmount),
    currencyCode: o.currencyCode,
    itemName:
      o.item?.itemNameSnapshot ??
      (o.orderType === "SUBSCRIPTION"
        ? "Paket Langganan OrcaPedia"
        : "Materi Level 3 Satuan"),
    itemDescription: o.item?.itemDescriptionSnapshot ?? null,
    renewalLabel:
      o.orderType === "SUBSCRIPTION"
        ? "Manual (tanpa auto-debit)"
        : "Sekali bayar (My Library)",
    expiresAt: o.expiresAt.toISOString(),
    createdAt: o.createdAt.toISOString(),
  });

  const selectedOrder = requestedOrderId
    ? orders.find((o) => o.id === requestedOrderId) ?? null
    : orders.find((o) =>
        ["CREATED", "AWAITING_PAYMENT", "REVIEW_REQUIRED"].includes(
          o.orderStatus
        )
      ) ??
      orders[0] ??
      null;

  const mode = selectedOrder?.checkoutMode ?? getCheckoutMode();
  const environment = getTargetEnvironment(mode);
  const methods = await evaluateMethodsForOrder({
    mode,
    orderType: selectedOrder?.orderType ?? "SUBSCRIPTION",
    amount: selectedOrder ? Number(selectedOrder.totalAmount) : 5000,
  });

  const attempts = selectedOrder
    ? await prisma.paymentAttempt.findMany({
        where: { orderId: selectedOrder.id, userId: ctx.user.id },
        orderBy: { createdAt: "desc" },
        include: {
          instructions: { orderBy: { instructionVersion: "desc" } },
          statusHistory: { orderBy: { createdAt: "asc" } },
        },
      })
    : [];

  const attemptIds = attempts.map((a) => a.id);
  const recentEvents =
    attemptIds.length > 0
      ? await prisma.paymentProviderEvent.findMany({
          where: { paymentAttemptId: { in: attemptIds } },
          orderBy: { receivedAt: "desc" },
          take: 25,
        })
      : [];

  const subSnap = await getActiveSubscriptionSnapshot({
    userId: ctx.user.id,
  });

  return NextResponse.json({
    ok: true,
    isDemoMode: environment !== "PRODUCTION",
    environment,
    user: {
      id: ctx.user.id,
      fullName: ctx.user.fullName,
      role: ctx.user.role,
      tierLabel:
        ctx.user.role === "USER"
          ? `Paket ${subSnap.packageName}`
          : ctx.user.role,
    },
    order: selectedOrder ? toOrderSummary(selectedOrder) : null,
    availableOrders: orders.map(toOrderSummary),
    methods,
    attempts: attempts.map(toAttemptDTO),
    recentEvents: recentEvents.map(toEventLogDTO),
  });
}

export async function handleInitiatePayment(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, message: "Sesi tidak aktif. Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Format payload tidak valid." },
      { status: 400 }
    );
  }

  const parsed = initiatePaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message:
          parsed.error.issues[0]?.message ?? "Payload inisiasi tidak valid.",
      },
      { status: 400 }
    );
  }

  const { orderId, paymentMethodId, idempotencyKey } = parsed.data;

  // 1. Validasi order & ownership dari PB-17 (server-side source of truth)
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { item: true },
  });
  if (!order || order.userId !== ctx.user.id) {
    return NextResponse.json(
      { ok: false, message: "Pesanan tidak ditemukan atau bukan milik Anda." },
      { status: 404 }
    );
  }

  const now = new Date();
  const environment = getTargetEnvironment(order.checkoutMode);

  if (order.totalAmount <= BigInt(0) || order.currencyCode !== "IDR") {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_ORDER_AMOUNT",
        message: "Nominal atau mata uang pesanan tidak valid untuk diproses.",
      },
      { status: 400 }
    );
  }

  // 2. Cek idempotency (environment, orderId, idempotencyKey)
  const requestFingerprint = computeRequestFingerprint({
    orderId: order.id,
    paymentMethodId,
    amount: Number(order.totalAmount),
    currencyCode: order.currencyCode,
    environment,
  });

  const existingByKey = await prisma.paymentAttempt.findUnique({
    where: {
      environment_orderId_idempotencyKey: {
        environment,
        orderId: order.id,
        idempotencyKey,
      },
    },
    include: {
      instructions: { orderBy: { instructionVersion: "desc" } },
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });

  if (existingByKey) {
    if (existingByKey.requestFingerprint !== requestFingerprint) {
      return NextResponse.json(
        {
          ok: false,
          code: "IDEMPOTENCY_CONFLICT",
          message:
            "Kunci idempotency sudah dipakai untuk parameter pembayaran yang berbeda.",
        },
        { status: 409 }
      );
    }
    return NextResponse.json({
      ok: true,
      idempotentHit: true,
      attempt: toAttemptDTO(existingByKey),
    });
  }

  // 3. Cek eligibility order & cegah pembayaran ganda
  if (
    order.orderStatus !== "CREATED" &&
    order.orderStatus !== "AWAITING_PAYMENT"
  ) {
    return NextResponse.json(
      {
        ok: false,
        code: "ORDER_NOT_PAYABLE",
        message: `Pesanan berstatus ${order.orderStatus} dan tidak dapat membuat percobaan pembayaran baru.`,
      },
      { status: 409 }
    );
  }

  if (order.expiresAt <= now) {
    return NextResponse.json(
      {
        ok: false,
        code: "ORDER_EXPIRED",
        message: "Batas waktu pesanan sudah berakhir. Buat pesanan baru di Checkout.",
      },
      { status: 409 }
    );
  }

  const existingSuccess = await prisma.paymentAttempt.findFirst({
    where: { orderId: order.id, paymentStatus: "SUCCESS" },
  });
  if (existingSuccess) {
    return NextResponse.json(
      {
        ok: false,
        code: "ORDER_ALREADY_PAID",
        message:
          "Pesanan ini sudah memiliki pembayaran terverifikasi berhasil. Tidak perlu membayar ulang.",
      },
      { status: 409 }
    );
  }

  // 4. Revalidasi metode pembayaran & provider mapping dari PB-18 (TOCTOU guard)
  const method = await prisma.paymentMethod.findUnique({
    where: { id: paymentMethodId },
    include: { providerMappings: true },
  });

  if (!method || method.isDeleted || method.lifecycleStatus !== "ACTIVE") {
    const label = method?.displayName ?? "Metode pembayaran";
    return NextResponse.json(
      {
        ok: false,
        code: "PAYMENT_METHOD_UNAVAILABLE",
        message:
          method?.lifecycleStatus === "MAINTENANCE"
            ? `${label} sedang pemeliharaan. Pilih metode lain.`
            : `${label} sedang tidak aktif. Pilih metode pembayaran lain.`,
      },
      { status: 409 }
    );
  }

  const supportedOrderTypes = Array.isArray(method.supportedOrderTypes)
    ? (method.supportedOrderTypes as string[])
    : [];
  const supportedCurrencies = Array.isArray(method.supportedCurrencies)
    ? (method.supportedCurrencies as string[])
    : [];

  const mapping = method.providerMappings.find((pm) => {
    const envMatch = pm.environment === environment;
    const healthFresh =
      !pm.availabilityValidUntil || pm.availabilityValidUntil > now;
    const minOk =
      pm.minimumAmount === null || order.totalAmount >= pm.minimumAmount;
    const maxOk =
      pm.maximumAmount === null || order.totalAmount <= pm.maximumAmount;
    return (
      envMatch &&
      pm.isEnabled &&
      pm.capabilityStatus === "READY" &&
      healthFresh &&
      minOk &&
      maxOk
    );
  });

  if (
    !supportedOrderTypes.includes(order.orderType) ||
    !supportedCurrencies.includes(order.currencyCode) ||
    !mapping
  ) {
    return NextResponse.json(
      {
        ok: false,
        code: "PROVIDER_MAPPING_NOT_READY",
        message:
          "Kanal penyedia untuk metode ini belum siap atau tidak mendukung nominal pesanan.",
      },
      { status: 409 }
    );
  }

  // 5. Buat PaymentAttempt + PaymentInstruction (terenkripsi) + PaymentStatusHistory secara atomik
  const stamp = now.toISOString().slice(2, 10).replace(/-/g, "");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const paymentAttemptNumber = `PAY-${stamp}-${suffix}`;
  const merchantReference = `MRC-${stamp}-${suffix}`;
  const providerPaymentReference =
    environment === "DEMO" ? `SIM-${stamp}-${suffix}` : `PGW-${stamp}-${suffix}`;
  const correlationId = crypto.randomUUID();
  const attemptExpiresAt = new Date(
    Math.min(now.getTime() + DEFAULT_ATTEMPT_TTL_MS, order.expiresAt.getTime())
  );

  let instructionType: "QRIS" | "VIRTUAL_ACCOUNT" | "REDIRECT_URL" = "QRIS";
  let displayLabel = "Pindai QR dengan aplikasi bank atau e-wallet";
  let plaintextInstruction = "";
  let displayReference = "";
  let redirectUrl: string | null = null;

  if (method.methodType === "VIRTUAL_ACCOUNT") {
    instructionType = "VIRTUAL_ACCOUNT";
    displayLabel = `Nomor Virtual Account ${method.institutionCode ?? "Bank"}`;
    plaintextInstruction = formatVaNumber(method.institutionCode, suffix);
    displayReference = maskReference(plaintextInstruction);
  } else if (method.methodType === "E_WALLET") {
    instructionType = "REDIRECT_URL";
    displayLabel = `Lanjutkan pembayaran di aplikasi ${method.displayName}`;
    plaintextInstruction = `EWALLET-${merchantReference}`;
    displayReference = `Halaman ${method.displayName} (Simulasi)`;
    redirectUrl = `https://demo-gateway.orcapedia.id/pay/${merchantReference}`;
  } else {
    instructionType = "QRIS";
    displayLabel = "Pindai QRIS untuk membayar";
    plaintextInstruction = `00020101021226580014ID.ORCAPEDIA.DEMO520482995303360540${Number(order.totalAmount)}5802ID5909ORCAPEDIA6007JAKARTA62180514${merchantReference}6304DEMO`;
    displayReference = `QRIS · ${paymentAttemptNumber}`;
  }

  const encryptedValue = encryptInstructionValue(plaintextInstruction);

  const created = await prisma.$transaction(async (tx) => {
    const attempt = await tx.paymentAttempt.create({
      data: {
        paymentAttemptNumber,
        orderId: order.id,
        orderNumberSnapshot: order.orderNumber,
        userId: ctx.user.id,
        orderType: order.orderType,
        paymentMethodId: method.id,
        paymentMethodCodeSnapshot: method.methodCode,
        paymentMethodNameSnapshot: method.displayName,
        providerMappingId: mapping.id,
        providerMappingVersion: method.configVersion,
        providerCode: mapping.providerCode,
        providerChannelCode: mapping.providerChannelCode,
        environment,
        amount: order.totalAmount,
        currencyCode: order.currencyCode,
        paymentStatus: "PENDING",
        providerRawStatus: "WAITING_PAYMENT",
        providerPaymentReference,
        merchantReference,
        idempotencyKey,
        requestFingerprint,
        providerAccountReference: "ORCA_DEFAULT",
        initiatedAt: now,
        providerCreatedAt: now,
        expiresAt: attemptExpiresAt,
        verificationLevel: "NOT_VERIFIED",
        instructions: {
          create: {
            instructionVersion: 1,
            instructionType,
            displayLabel,
            displayReference,
            encryptedInstructionValue: encryptedValue,
            redirectUrl,
            expiresAt: attemptExpiresAt,
            issuedAt: now,
            isCurrent: true,
          },
        },
        statusHistory: {
          create: [
            {
              fromStatus: null,
              toStatus: "INITIATING",
              changeType: "CREATED",
              sourceType: environment === "DEMO" ? "SIMULATOR" : "SYSTEM",
              actorUserId: ctx.user.id,
              reasonCode: "ATTEMPT_CREATED",
              reasonDetail: `Inisiasi pembayaran untuk ${order.orderNumber} via ${method.displayName}.`,
              verificationLevel: "NOT_VERIFIED",
              correlationId,
            },
            {
              fromStatus: "INITIATING",
              toStatus: "PENDING",
              changeType: "INSTRUCTION_ISSUED",
              sourceType: environment === "DEMO" ? "SIMULATOR" : "PROVIDER",
              reasonCode: "PROVIDER_INSTRUCTION_READY",
              reasonDetail: `Instruksi ${instructionType} diterbitkan oleh ${mapping.providerCode}.`,
              verificationLevel: "NOT_VERIFIED",
              correlationId,
            },
          ],
        },
      },
      include: {
        instructions: { orderBy: { instructionVersion: "desc" } },
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    });

    // Boundary contract ke PB-17: transisikan CREATED -> AWAITING_PAYMENT
    if (order.orderStatus === "CREATED") {
      await tx.order.update({
        where: { id: order.id },
        data: { orderStatus: "AWAITING_PAYMENT" },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: "CREATED",
          toStatus: "AWAITING_PAYMENT",
          reasonCode: "PAYMENT_ATTEMPT_INITIATED",
          actorType: "PB19",
          actorReference: attempt.paymentAttemptNumber,
          correlationId,
          note: `Menunggu pembayaran melalui ${method.displayName} (${attempt.paymentAttemptNumber}).`,
        },
      });
    }

    return attempt;
  });

  await recordAuditLog({
    eventType: "PAYMENT_ATTEMPT_INITIATED",
    moduleCode: "PB-19",
    actorUserId: ctx.user.id,
    actorType: "USER",
    targetEntity: "payment_attempts",
    targetId: created.id,
    correlationId,
    metadata: {
      paymentAttemptNumber: created.paymentAttemptNumber,
      orderNumber: created.orderNumberSnapshot,
      methodCode: created.paymentMethodCodeSnapshot,
      environment: created.environment,
      amount: Number(created.amount),
    },
  });

  return NextResponse.json(
    {
      ok: true,
      idempotentHit: false,
      attempt: toAttemptDTO(created),
    },
    { status: 201 }
  );
}

/**
 * Core processor untuk callback/webhook provider (dipakai oleh /webhook maupun /simulate DEMO).
 */
async function processProviderEventCore(params: {
  rawPayloadString: string;
  data: {
    providerCode: string;
    providerAccountReference: string;
    environment: ProviderEnvironment;
    providerEventId?: string;
    eventType: string;
    providerPaymentReference: string;
    merchantReference: string;
    providerOrderReference?: string;
    amount: number;
    currencyCode: string;
    providerRawStatus: string;
    signature: string;
    providerEventAt?: string;
  };
  sourceType: PaymentStatusSourceType;
  actorUserId?: string | null;
  note?: string;
  skipAutoFulfill?: boolean;
}) {
  const { rawPayloadString, data, sourceType, actorUserId, note, skipAutoFulfill } = params;
  const now = new Date();
  const correlationId = crypto.randomUUID();
  const payloadHash = sha256Hex(rawPayloadString);

  const eventDedupeKey = data.providerEventId
    ? `${data.providerCode}:${data.environment}:${data.providerEventId}`
    : `${data.providerCode}:${data.environment}:${payloadHash.slice(0, 40)}`;

  // 1. Deduplikasi idempoten
  const existingEvent = await prisma.paymentProviderEvent.findUnique({
    where: { eventDedupeKey },
  });
  if (existingEvent) {
    return {
      statusCode: 200,
      body: {
        ok: true,
        duplicate: true,
        processingStatus: "DUPLICATE" as const,
        event: toEventLogDTO(existingEvent),
        message:
          "Event penyedia duplikat terdeteksi dan diabaikan secara idempoten.",
      },
    };
  }

  // 2. Cek 0: Pastikan secret webhook PRODUCTION telah terkonfigurasi (fail-closed)
  if (
    data.environment === "PRODUCTION" &&
    !isPaymentWebhookSecretConfigured("PRODUCTION")
  ) {
    return {
      statusCode: 503,
      body: {
        ok: false,
        code: "WEBHOOK_SECRET_NOT_CONFIGURED",
        message: "Konfigurasi keamanan webhook pembayaran produksi belum siap.",
      },
    };
  }

  // 2. Cek 1: Signature verification (HMAC-SHA256 timing-safe)
  const signatureValid = verifyWebhookSignature(
    {
      environment: data.environment,
      providerCode: data.providerCode,
      merchantReference: data.merchantReference,
      providerPaymentReference: data.providerPaymentReference,
      amount: data.amount,
      currencyCode: data.currencyCode,
      providerRawStatus: data.providerRawStatus,
    },
    data.signature
  );

  // Cari attempt terkait untuk trace & matching
  const attempt = await prisma.paymentAttempt.findFirst({
    where: {
      merchantReference: data.merchantReference,
      providerCode: data.providerCode,
    },
    include: {
      order: true,
      instructions: { orderBy: { instructionVersion: "desc" } },
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });

  const safeSummary = sanitizeEventSummary({
    eventType: data.eventType,
    providerRawStatus: data.providerRawStatus,
    amount: data.amount,
    currencyCode: data.currencyCode,
    merchantReference: data.merchantReference,
    providerPaymentReference: data.providerPaymentReference,
    note: note ?? null,
  });

  if (!signatureValid) {
    const rejected = await prisma.paymentProviderEvent.create({
      data: {
        providerCode: data.providerCode,
        providerAccountReference: data.providerAccountReference,
        environment: data.environment,
        providerEventId: data.providerEventId ?? null,
        eventDedupeKey,
        eventType: data.eventType,
        providerPaymentReference: data.providerPaymentReference,
        merchantReference: data.merchantReference,
        providerOrderReference: data.providerOrderReference ?? null,
        paymentAttemptId: attempt?.id ?? null,
        payloadHash,
        sanitizedPayloadSummary: safeSummary,
        signatureValid: false,
        merchantValid: null,
        environmentValid: null,
        amountValid: null,
        currencyValid: null,
        orderReferenceValid: null,
        providerEventAt: data.providerEventAt
          ? new Date(data.providerEventAt)
          : now,
        receivedAt: now,
        processingStatus: "REJECTED_SIGNATURE",
        processingErrorCode: "INVALID_WEBHOOK_SIGNATURE",
        processedAt: now,
        correlationId,
      },
    });

    await recordAuditLog({
      eventType: "PAYMENT_WEBHOOK_REJECTED_SIGNATURE",
      moduleCode: "PB-19",
      actorUserId: actorUserId ?? null,
      actorType: sourceType === "SIMULATOR" ? "SYSTEM" : "PROVIDER",
      targetEntity: "payment_provider_events",
      targetId: rejected.id,
      result: "BLOCKED",
      correlationId,
      metadata: {
        merchantReference: data.merchantReference,
        environment: data.environment,
      },
    });

    return {
      statusCode: 200,
      body: {
        ok: false,
        processingStatus: "REJECTED_SIGNATURE" as const,
        event: toEventLogDTO(rejected),
        message:
          "Signature event penyedia tidak valid. Status pembayaran tidak diubah.",
      },
    };
  }

  // 3. Cek keberadaan attempt
  if (!attempt) {
    const unmatched = await prisma.paymentProviderEvent.create({
      data: {
        providerCode: data.providerCode,
        providerAccountReference: data.providerAccountReference,
        environment: data.environment,
        providerEventId: data.providerEventId ?? null,
        eventDedupeKey,
        eventType: data.eventType,
        providerPaymentReference: data.providerPaymentReference,
        merchantReference: data.merchantReference,
        providerOrderReference: data.providerOrderReference ?? null,
        paymentAttemptId: null,
        payloadHash,
        sanitizedPayloadSummary: safeSummary,
        signatureValid: true,
        orderReferenceValid: false,
        providerEventAt: data.providerEventAt
          ? new Date(data.providerEventAt)
          : now,
        receivedAt: now,
        processingStatus: "UNMATCHED",
        processingErrorCode: "ATTEMPT_NOT_FOUND",
        processedAt: now,
        correlationId,
      },
    });

    return {
      statusCode: 202,
      body: {
        ok: true,
        processingStatus: "UNMATCHED" as const,
        event: toEventLogDTO(unmatched),
        message: "Event tercatat sebagai unmatched untuk rekonsiliasi.",
      },
    };
  }

  // 4. Cek 2..6: Merchant, Environment, Order Reference, Amount, Currency
  const merchantValid =
    attempt.providerAccountReference === data.providerAccountReference;
  const environmentValid = attempt.environment === data.environment;
  const orderReferenceValid =
    !data.providerOrderReference ||
    data.providerOrderReference === attempt.orderNumberSnapshot;
  const amountValid = BigInt(data.amount) === attempt.amount;
  const currencyValid =
    data.currencyCode.toUpperCase() === attempt.currencyCode.toUpperCase();

  const allChecksPassed =
    merchantValid &&
    environmentValid &&
    orderReferenceValid &&
    amountValid &&
    currencyValid;

  const normalizedStatus = normalizeProviderRawStatus(data.providerRawStatus);

  if (!allChecksPassed || !normalizedStatus) {
    const mismatchCode = !amountValid
      ? "AMOUNT_MISMATCH"
      : !currencyValid
        ? "CURRENCY_MISMATCH"
        : !environmentValid
          ? "ENVIRONMENT_MISMATCH"
          : !merchantValid
            ? "MERCHANT_MISMATCH"
            : !orderReferenceValid
              ? "ORDER_REF_MISMATCH"
              : "UNKNOWN_PROVIDER_STATUS";

    const result = await prisma.$transaction(async (tx) => {
      const ev = await tx.paymentProviderEvent.create({
        data: {
          providerCode: data.providerCode,
          providerAccountReference: data.providerAccountReference,
          environment: data.environment,
          providerEventId: data.providerEventId ?? null,
          eventDedupeKey,
          eventType: data.eventType,
          providerPaymentReference: data.providerPaymentReference,
          merchantReference: data.merchantReference,
          providerOrderReference: data.providerOrderReference ?? null,
          paymentAttemptId: attempt.id,
          payloadHash,
          sanitizedPayloadSummary: safeSummary,
          signatureValid: true,
          merchantValid,
          environmentValid,
          amountValid,
          currencyValid,
          orderReferenceValid,
          providerEventAt: data.providerEventAt
            ? new Date(data.providerEventAt)
            : now,
          receivedAt: now,
          processingStatus: "REJECTED_MISMATCH",
          normalizedStatus,
          processingErrorCode: mismatchCode,
          processedAt: now,
          correlationId,
        },
      });

      const updatedAttempt = await tx.paymentAttempt.update({
        where: { id: attempt.id },
        data: {
          reviewReasonCode: mismatchCode,
          lastProviderEventAt: now,
        },
        include: {
          instructions: { orderBy: { instructionVersion: "desc" } },
          statusHistory: { orderBy: { createdAt: "asc" } },
        },
      });

      await tx.paymentStatusHistory.create({
        data: {
          paymentAttemptId: attempt.id,
          fromStatus: attempt.paymentStatus,
          toStatus: attempt.paymentStatus,
          changeType: "VERIFICATION_FAILED",
          sourceType,
          providerEventId: ev.id,
          actorUserId: actorUserId ?? null,
          reasonCode: mismatchCode,
          reasonDetail:
            "Data event penyedia tidak cocok dengan snapshot pesanan (nominal/mata uang/referensi). Ditahan untuk pemeriksaan manual.",
          verificationLevel: attempt.verificationLevel,
          correlationId,
        },
      });

      return { ev, updatedAttempt };
    });

    await recordAuditLog({
      eventType: "PAYMENT_VERIFICATION_MISMATCH",
      moduleCode: "PB-19",
      actorUserId: actorUserId ?? null,
      actorType: sourceType === "SIMULATOR" ? "SYSTEM" : "PROVIDER",
      targetEntity: "payment_attempts",
      targetId: attempt.id,
      result: "BLOCKED",
      correlationId,
      metadata: {
        mismatchCode,
        paymentAttemptNumber: attempt.paymentAttemptNumber,
      },
    });

    return {
      statusCode: 200,
      body: {
        ok: true,
        processingStatus: "REJECTED_MISMATCH" as const,
        requiresReview: true,
        event: toEventLogDTO(result.ev),
        attempt: toAttemptDTO(result.updatedAttempt),
        message:
          "Ketidakcocokan verifikasi terdeteksi. Status tetap dipertahankan dan ditandai untuk pemeriksaan.",
      },
    };
  }

  // 5. Evaluasi State Machine DT-19 §6.2
  const decision = evaluatePaymentTransition({
    currentStatus: attempt.paymentStatus,
    incomingStatus: normalizedStatus,
    orderStatus: attempt.order.orderStatus,
  });

  // Cek apakah order sudah memiliki attempt lain yang SUCCESS (duplicate charge guard)
  const otherSuccess =
    decision.nextStatus === "SUCCESS"
      ? await prisma.paymentAttempt.findFirst({
          where: {
            orderId: attempt.orderId,
            paymentStatus: "SUCCESS",
            id: { not: attempt.id },
          },
        })
      : null;

  const finalRequiresReview = decision.requiresReview || Boolean(otherSuccess);
  const finalReviewCode = otherSuccess
    ? "DUPLICATE_SUCCESSFUL_ATTEMPT"
    : decision.requiresReview
      ? decision.reasonCode
      : null;

  const txResult = await prisma.$transaction(async (tx) => {
    const processingStatus = decision.isStale
      ? "STALE"
      : finalRequiresReview
        ? "REVIEW_REQUIRED"
        : "PROCESSED";

    const ev = await tx.paymentProviderEvent.create({
      data: {
        providerCode: data.providerCode,
        providerAccountReference: data.providerAccountReference,
        environment: data.environment,
        providerEventId: data.providerEventId ?? null,
        eventDedupeKey,
        eventType: data.eventType,
        providerPaymentReference: data.providerPaymentReference,
        merchantReference: data.merchantReference,
        providerOrderReference: data.providerOrderReference ?? null,
        paymentAttemptId: attempt.id,
        payloadHash,
        sanitizedPayloadSummary: safeSummary,
        signatureValid: true,
        merchantValid,
        environmentValid,
        amountValid,
        currencyValid,
        orderReferenceValid,
        providerEventAt: data.providerEventAt
          ? new Date(data.providerEventAt)
          : now,
        receivedAt: now,
        processingStatus,
        normalizedStatus,
        processingErrorCode: finalReviewCode,
        processedAt: now,
        correlationId,
      },
    });

    if (decision.shouldUpdateAttempt) {
      const isSuccess = decision.nextStatus === "SUCCESS";
      const isTerminal =
        isSuccess ||
        decision.nextStatus === "FAILED" ||
        decision.nextStatus === "EXPIRED" ||
        decision.nextStatus === "CANCELED";

      await tx.paymentAttempt.update({
        where: { id: attempt.id },
        data: {
          paymentStatus: decision.nextStatus,
          providerRawStatus: data.providerRawStatus,
          providerPaymentReference: data.providerPaymentReference,
          lastProviderEventAt: now,
          paidAt: isSuccess ? now : attempt.paidAt,
          verifiedAt: isSuccess ? now : attempt.verifiedAt,
          verificationLevel: isSuccess
            ? "PROVIDER_CONFIRMED"
            : "SIGNATURE_VERIFIED",
          latePayment: decision.isLatePayment || attempt.latePayment,
          reviewReasonCode: finalReviewCode ?? attempt.reviewReasonCode,
          failureCode:
            decision.nextStatus === "FAILED" ? "PROVIDER_DECLINED" : null,
          failureMessage:
            decision.nextStatus === "FAILED"
              ? "Pembayaran belum berhasil dikonfirmasi oleh penyedia."
              : null,
        },
      });

      if (isTerminal) {
        await tx.paymentInstruction.updateMany({
          where: { paymentAttemptId: attempt.id, isCurrent: true },
          data: { isCurrent: false },
        });
      }

      await tx.paymentStatusHistory.create({
        data: {
          paymentAttemptId: attempt.id,
          fromStatus: attempt.paymentStatus,
          toStatus: decision.nextStatus,
          changeType: decision.changeType,
          sourceType,
          providerEventId: ev.id,
          actorUserId: actorUserId ?? null,
          reasonCode: decision.reasonCode,
          reasonDetail: decision.reasonDetail,
          verificationLevel: isSuccess
            ? "PROVIDER_CONFIRMED"
            : "SIGNATURE_VERIFIED",
          correlationId,
        },
      });

      // Boundary contract PB-19 -> PB-17 (order transition)
      if (isSuccess && !finalRequiresReview && !decision.isLatePayment) {
        if (
          attempt.order.orderStatus === "CREATED" ||
          attempt.order.orderStatus === "AWAITING_PAYMENT"
        ) {
          await tx.order.update({
            where: { id: attempt.orderId },
            data: {
              orderStatus: skipAutoFulfill
                ? "FULFILLMENT_PENDING"
                : "PAYMENT_CONFIRMED",
            },
          });
          await tx.orderStatusHistory.create({
            data: {
              orderId: attempt.orderId,
              fromStatus: attempt.order.orderStatus,
              toStatus: "PAYMENT_CONFIRMED",
              reasonCode: "VERIFIED_PAYMENT_RECEIVED",
              actorType: "PB19",
              actorReference: attempt.paymentAttemptNumber,
              sourceEventId: ev.id,
              correlationId,
              note:
                "Pembayaran terverifikasi server-side oleh PB-19; diteruskan ke PB-17 untuk pemenuhan layanan.",
            },
          });
          if (skipAutoFulfill) {
            await tx.orderStatusHistory.create({
              data: {
                orderId: attempt.orderId,
                fromStatus: "PAYMENT_CONFIRMED",
                toStatus: "FULFILLMENT_PENDING",
                reasonCode: "FULFILLMENT_DEFERRED_DEMO",
                actorType: "PB19",
                actorReference: attempt.paymentAttemptNumber,
                sourceEventId: `${ev.id}:deferred`,
                correlationId,
                note: "Simulasi mode demo: pemenuhan ditunda untuk pengujian aktivasi tertunda.",
              },
            });
          }
        }
      } else if (finalRequiresReview || decision.isLatePayment) {
        if (attempt.order.orderStatus !== "REVIEW_REQUIRED") {
          await tx.order.update({
            where: { id: attempt.orderId },
            data: { orderStatus: "REVIEW_REQUIRED" },
          });
          await tx.orderStatusHistory.create({
            data: {
              orderId: attempt.orderId,
              fromStatus: attempt.order.orderStatus,
              toStatus: "REVIEW_REQUIRED",
              reasonCode: finalReviewCode ?? "PAYMENT_REVIEW_REQUIRED",
              actorType: "PB19",
              actorReference: attempt.paymentAttemptNumber,
              sourceEventId: ev.id,
              correlationId,
              note:
                "Pembayaran terlambat atau memerlukan rekonsiliasi manual; aktivasi otomatis ditahan.",
            },
          });
        }
      }
    } else {
      // Event stale / out-of-order: catat di history tanpa downgrade
      await tx.paymentStatusHistory.create({
        data: {
          paymentAttemptId: attempt.id,
          fromStatus: attempt.paymentStatus,
          toStatus: attempt.paymentStatus,
          changeType: "PROVIDER_UPDATE",
          sourceType,
          providerEventId: ev.id,
          actorUserId: actorUserId ?? null,
          reasonCode: decision.reasonCode,
          reasonDetail: decision.reasonDetail,
          verificationLevel: attempt.verificationLevel,
          correlationId,
        },
      });
    }

    const refreshed = await tx.paymentAttempt.findUniqueOrThrow({
      where: { id: attempt.id },
      include: {
        instructions: { orderBy: { instructionVersion: "desc" } },
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    });
    const refreshedOrder = await tx.order.findUniqueOrThrow({
      where: { id: attempt.orderId },
    });

    return { ev, refreshed, refreshedOrder, processingStatus };
  });

  let finalOrderStatus = txResult.refreshedOrder.orderStatus;
  let fulfilled = false;

  // Dispatch auto-fulfillment ke PB-20 (langganan) atau PB-16 (konten satuan)
  // setelah transaksi PB-19 mengonfirmasi pembayaran (kecuali skipAutoFulfill di mode demo).
  if (
    decision.shouldUpdateAttempt &&
    decision.nextStatus === "SUCCESS" &&
    !finalRequiresReview &&
    !decision.isLatePayment &&
    !skipAutoFulfill &&
    (finalOrderStatus === "PAYMENT_CONFIRMED" ||
      finalOrderStatus === "FULFILLMENT_PENDING")
  ) {
    if (attempt.orderType === "SUBSCRIPTION") {
      const fulfillRes = await fulfillSubscriptionOrder({
        orderId: attempt.orderId,
        userId: attempt.userId,
        fulfillmentEventId: `fulfill:${txResult.ev.id}`,
        approvedUpgradePolicy: true,
        correlationId,
      });
      fulfilled = fulfillRes.ok;
    } else if (attempt.orderType === "CONTENT_PURCHASE") {
      const fulfillRes = await fulfillContentPurchaseOrder({
        orderId: attempt.orderId,
        userId: attempt.userId,
        verifiedPaymentEventId: txResult.ev.id,
        paymentReference: data.providerPaymentReference,
        correlationId,
      });
      fulfilled = fulfillRes.ok;
    }

    const latestOrder = await prisma.order.findUnique({
      where: { id: attempt.orderId },
      select: { orderStatus: true },
    });
    if (latestOrder) {
      finalOrderStatus = latestOrder.orderStatus;
    }
  }

  await recordAuditLog({
    eventType: `PAYMENT_EVENT_${txResult.processingStatus}`,
    moduleCode: "PB-19",
    actorUserId: actorUserId ?? null,
    actorType: sourceType === "SIMULATOR" ? "SYSTEM" : "PROVIDER",
    targetEntity: "payment_attempts",
    targetId: attempt.id,
    correlationId,
    metadata: {
      paymentAttemptNumber: attempt.paymentAttemptNumber,
      paymentStatus: txResult.refreshed.paymentStatus,
      orderStatus: finalOrderStatus,
      fulfilled,
      latePayment: txResult.refreshed.latePayment,
    },
  });

  return {
    statusCode: 200,
    body: {
      ok: true,
      processingStatus: txResult.processingStatus,
      isStale: decision.isStale,
      isLatePayment: decision.isLatePayment,
      requiresReview: finalRequiresReview,
      fulfilled,
      event: toEventLogDTO(txResult.ev),
      attempt: toAttemptDTO(txResult.refreshed),
      orderStatus: finalOrderStatus,
      message: fulfilled
        ? attempt.orderType === "SUBSCRIPTION"
          ? "Pembayaran terverifikasi dan paket langganan Anda sudah aktif."
          : "Pembayaran terverifikasi dan materi sudah tersedia di My Library."
        : decision.reasonDetail,
    },
  };
}

export async function handleProviderWebhook(req: Request) {
  const rawPayloadString = await req.text();
  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawPayloadString);
  } catch {
    return NextResponse.json(
      { ok: false, message: "Payload webhook bukan JSON yang valid." },
      { status: 400 }
    );
  }

  const parsed = providerWebhookSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message:
          parsed.error.issues[0]?.message ?? "Struktur webhook tidak valid.",
      },
      { status: 400 }
    );
  }

  const result = await processProviderEventCore({
    rawPayloadString,
    data: parsed.data,
    sourceType: parsed.data.environment === "DEMO" ? "SIMULATOR" : "PROVIDER",
  });

  return NextResponse.json(result.body, { status: result.statusCode });
}

export async function handlePaymentInquiry(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, message: "Sesi tidak aktif." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Payload inquiry tidak valid." },
      { status: 400 }
    );
  }

  const parsed = inquiryPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "ID attempt tidak valid." },
      { status: 400 }
    );
  }

  const attempt = await prisma.paymentAttempt.findUnique({
    where: { id: parsed.data.attemptId },
    include: {
      instructions: { orderBy: { instructionVersion: "desc" } },
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!attempt || attempt.userId !== ctx.user.id) {
    return NextResponse.json(
      { ok: false, message: "Percobaan pembayaran tidak ditemukan." },
      { status: 404 }
    );
  }

  const now = new Date();
  if (
    attempt.lastInquiryAt &&
    now.getTime() - attempt.lastInquiryAt.getTime() < INQUIRY_COOLDOWN_MS
  ) {
    const remainingSec = Math.ceil(
      (INQUIRY_COOLDOWN_MS - (now.getTime() - attempt.lastInquiryAt.getTime())) /
        1000
    );
    return NextResponse.json(
      {
        ok: false,
        code: "INQUIRY_COOLDOWN",
        retryAfterSeconds: remainingSec,
        message: `Tunggu ${remainingSec} detik sebelum memperbarui status kembali.`,
      },
      { status: 429 }
    );
  }

  const updated = await prisma.paymentAttempt.update({
    where: { id: attempt.id },
    data: { lastInquiryAt: now },
    include: {
      instructions: { orderBy: { instructionVersion: "desc" } },
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });

  // Tidak menandai EXPIRED sepihak saat countdown habis; tunggu konfirmasi penyedia (BR-21)
  const pastExpiry = Boolean(updated.expiresAt && updated.expiresAt <= now);
  const message =
    updated.paymentStatus === "PENDING"
      ? pastExpiry
        ? "Menunggu konfirmasi kedaluwarsa dari penyedia. Status belum diubah sepihak."
        : "Belum ada konfirmasi final dari penyedia pembayaran."
      : `Status pembayaran saat ini: ${updated.paymentStatus}.`;

  return NextResponse.json({
    ok: true,
    attempt: toAttemptDTO(updated),
    cooldownSeconds: INQUIRY_COOLDOWN_MS / 1000,
    message,
  });
}

export async function handleSimulateProviderEvent(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, message: "Sesi tidak aktif." },
      { status: 401 }
    );
  }

  if (getCheckoutMode() === "LIVE") {
    return NextResponse.json(
      {
        ok: false,
        code: "SIMULATOR_DISABLED_IN_LIVE",
        message: "Simulator penyedia tidak tersedia pada lingkungan produksi.",
      },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Payload simulasi tidak valid." },
      { status: 400 }
    );
  }

  const parsed = simulateProviderEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Skenario tidak valid." },
      { status: 400 }
    );
  }

  const { attemptId, scenario, skipAutoFulfill } = parsed.data;
  const attempt = await prisma.paymentAttempt.findUnique({
    where: { id: attemptId },
    include: { order: true },
  });

  if (!attempt || attempt.userId !== ctx.user.id) {
    return NextResponse.json(
      { ok: false, message: "Percobaan pembayaran tidak ditemukan." },
      { status: 404 }
    );
  }

  if (attempt.environment !== "DEMO") {
    return NextResponse.json(
      {
        ok: false,
        code: "NON_DEMO_ATTEMPT",
        message: "Simulasi hanya diizinkan pada percobaan berlingkungan DEMO.",
      },
      { status: 403 }
    );
  }

  // Skenario non-webhook (outage & redirect unconfirmed)
  if (scenario === "PROVIDER_OUTAGE") {
    await recordAuditLog({
      eventType: "PAYMENT_PROVIDER_OUTAGE_SIMULATED",
      moduleCode: "PB-19",
      actorUserId: ctx.user.id,
      targetEntity: "payment_attempts",
      targetId: attempt.id,
      result: "FAILED",
      metadata: { paymentAttemptNumber: attempt.paymentAttemptNumber },
    });
    return NextResponse.json(
      {
        ok: false,
        code: "PROVIDER_OUTAGE",
        message:
          "Penyedia pembayaran sedang mengalami gangguan. Status terakhir Anda dipertahankan. Jangan bayar dua kali.",
      },
      { status: 503 }
    );
  }

  if (scenario === "REDIRECT_RETURN_UNCONFIRMED") {
    return NextResponse.json({
      ok: true,
      processingStatus: "RECEIVED",
      redirectUnconfirmed: true,
      message:
        "Kembali dari halaman penyedia belum berarti pembayaran berhasil. Akses baru aktif setelah verifikasi server selesai.",
    });
  }

  // Untuk LATE_PAYMENT, transisikan order menjadi EXPIRED terlebih dahulu (simulasi order kedaluwarsa sebelum webhook datang)
  if (
    scenario === "LATE_PAYMENT" &&
    attempt.order.orderStatus !== "EXPIRED" &&
    attempt.order.orderStatus !== "CANCELLED"
  ) {
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: attempt.orderId },
        data: { orderStatus: "EXPIRED", expiredAt: new Date() },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: attempt.orderId,
          fromStatus: attempt.order.orderStatus,
          toStatus: "EXPIRED",
          reasonCode: "SIMULATED_ORDER_EXPIRED_BEFORE_LATE_PAYMENT",
          actorType: "SYSTEM",
          note: "Simulasi pesanan kedaluwarsa sebelum callback pembayaran masuk.",
        },
      });
    });
  }

  const baseRawStatus: Record<string, string> = {
    SUCCESS: "SETTLED",
    FAILED: "FAILED",
    EXPIRED: "EXPIRED",
    CANCELED: "CANCELED",
    INVALID_SIGNATURE: "SETTLED",
    DUPLICATE_SUCCESS: "SETTLED",
    OUT_OF_ORDER_PENDING: "PENDING",
    AMOUNT_MISMATCH: "SETTLED",
    LATE_PAYMENT: "SETTLED",
  };

  const providerRawStatus = baseRawStatus[scenario] ?? "PENDING";
  const amount =
    scenario === "AMOUNT_MISMATCH"
      ? Number(attempt.amount) + 1000
      : Number(attempt.amount);
  const providerPaymentReference =
    attempt.providerPaymentReference ?? `SIM-${Date.now()}`;

  // Untuk DUPLICATE_SUCCESS, gunakan ulang providerEventId dari event sebelumnya jika sudah ada
  let providerEventId = `evt-sim-${scenario.toLowerCase()}-${Date.now()}`;
  if (scenario === "DUPLICATE_SUCCESS") {
    const prevSuccess = await prisma.paymentProviderEvent.findFirst({
      where: {
        paymentAttemptId: attempt.id,
        normalizedStatus: "SUCCESS",
        providerEventId: { not: null },
      },
      orderBy: { receivedAt: "desc" },
    });
    if (prevSuccess?.providerEventId) {
      providerEventId = prevSuccess.providerEventId;
    } else {
      providerEventId = `evt-sim-success-fixed-${attempt.paymentAttemptNumber}`;
    }
  }

  const validSignature = computeWebhookSignature({
    environment: "DEMO",
    providerCode: attempt.providerCode,
    merchantReference: attempt.merchantReference,
    providerPaymentReference,
    amount,
    currencyCode: attempt.currencyCode,
    providerRawStatus,
  });

  const payload = {
    providerCode: attempt.providerCode,
    providerAccountReference: attempt.providerAccountReference,
    environment: "DEMO" as const,
    providerEventId,
    eventType: `simulator.${scenario.toLowerCase()}`,
    providerPaymentReference,
    merchantReference: attempt.merchantReference,
    providerOrderReference: attempt.orderNumberSnapshot,
    amount,
    currencyCode: attempt.currencyCode,
    providerRawStatus,
    signature:
      scenario === "INVALID_SIGNATURE"
        ? "0000000000000000000000000000000000000000000000000000000000000000"
        : validSignature,
    providerEventAt: new Date().toISOString(),
  };

  const result = await processProviderEventCore({
    rawPayloadString: JSON.stringify(payload),
    data: payload,
    sourceType: "SIMULATOR",
    actorUserId: ctx.user.id,
    note: `Simulasi DEMO: ${scenario}`,
    skipAutoFulfill: Boolean(skipAutoFulfill),
  });

  return NextResponse.json(result.body, { status: result.statusCode });
}
