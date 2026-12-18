import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { OrderStatus } from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";

const createOrderSchema = z.object({
  orderType: z.enum(["SUBSCRIPTION", "CONTENT_PURCHASE"]),
  subscriptionAction: z.enum(["NEW", "RENEWAL", "UPGRADE"]).optional(),
  packageVersionId: z.string().uuid().optional(),
  purchaseOfferVersionId: z.string().uuid().optional(),
  idempotencyKey: z.string().min(6).max(100),
  termsVersion: z.string().default("S&K-ORCA-v1.3"),
});

const transitionOrderSchema = z.object({
  orderId: z.string().uuid(),
  toStatus: z.enum([
    "AWAITING_PAYMENT",
    "PAYMENT_CONFIRMED",
    "FULFILLMENT_PENDING",
    "COMPLETED",
    "CANCELLED",
    "EXPIRED",
    "REVIEW_REQUIRED",
  ]),
  reasonCode: z.string().min(3).max(60),
  actorType: z.enum(["USER", "SYSTEM", "PB19", "PB16", "PB20", "ADMIN"]).default("SYSTEM"),
  sourceEventId: z.string().max(150).optional(),
  note: z.string().max(500).optional(),
});

// Transition Matrix DT-17
const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  CREATED: ["AWAITING_PAYMENT", "CANCELLED", "REVIEW_REQUIRED"],
  AWAITING_PAYMENT: ["PAYMENT_CONFIRMED", "CANCELLED", "EXPIRED", "REVIEW_REQUIRED"],
  PAYMENT_CONFIRMED: ["FULFILLMENT_PENDING", "COMPLETED", "REVIEW_REQUIRED"],
  FULFILLMENT_PENDING: ["COMPLETED", "REVIEW_REQUIRED"],
  COMPLETED: ["REVIEW_REQUIRED"],
  CANCELLED: ["REVIEW_REQUIRED"],
  EXPIRED: ["REVIEW_REQUIRED"],
  REVIEW_REQUIRED: ["COMPLETED", "CANCELLED"],
};

export async function handleListOrders() {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const orders = await prisma.order.findMany({
    where: { userId: ctx.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      item: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
    take: 30,
  });

  return NextResponse.json({
    ok: true,
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      invoiceNumber: o.invoiceNumber,
      orderType: o.orderType,
      orderStatus: o.orderStatus,
      subscriptionAction: o.subscriptionAction,
      checkoutMode: o.checkoutMode,
      subtotalAmount: Number(o.subtotalAmount),
      discountAmount: Number(o.discountAmount),
      feeAmount: Number(o.feeAmount),
      taxAmount: Number(o.taxAmount),
      totalAmount: Number(o.totalAmount),
      currencyCode: o.currencyCode,
      termsVersion: o.termsVersion,
      expiresAt: o.expiresAt.toISOString(),
      createdAt: o.createdAt.toISOString(),
      completedAt: o.completedAt?.toISOString() ?? null,
      item: o.item
        ? {
            id: o.item.id,
            itemType: o.item.itemType,
            packageCodeSnapshot: o.item.packageCodeSnapshot,
            itemNameSnapshot: o.item.itemNameSnapshot,
            itemVersionSnapshot: o.item.itemVersionSnapshot,
            accessScopeSnapshot: o.item.accessScopeSnapshot,
            unitPriceAmount: Number(o.item.unitPriceAmount),
            lineTotalAmount: Number(o.item.lineTotalAmount),
          }
        : null,
      statusHistory: o.statusHistory.map((h) => ({
        id: h.id,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        reasonCode: h.reasonCode,
        actorType: h.actorType,
        note: h.note,
        createdAt: h.createdAt.toISOString(),
      })),
    })),
  });
}

export async function handleCreateOrder(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Payload order tidak valid." },
      { status: 400 }
    );
  }

  // Idempotency check per (userId, idempotencyKey) (DT-17)
  const existing = await prisma.order.findUnique({
    where: {
      userId_idempotencyKey: {
        userId: ctx.user.id,
        idempotencyKey: parsed.data.idempotencyKey,
      },
    },
    include: { item: true },
  });
  if (existing) {
    return NextResponse.json({
      ok: true,
      idempotentHit: true,
      order: {
        id: existing.id,
        orderNumber: existing.orderNumber,
        invoiceNumber: existing.invoiceNumber,
        orderStatus: existing.orderStatus,
        totalAmount: Number(existing.totalAmount),
      },
    });
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const stamp = now.toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const orderNumber = `ORD-${stamp}-${suffix}`;
  const invoiceNumber = `INV-${stamp}-${suffix}`;
  const checkoutMode =
    process.env.ORCAPEDIA_CHECKOUT_MODE === "LIVE" ? "LIVE" : "SIMULATED";

  if (parsed.data.orderType === "SUBSCRIPTION") {
    if (!parsed.data.packageVersionId || !parsed.data.subscriptionAction) {
      return NextResponse.json(
        { ok: false, message: "packageVersionId dan subscriptionAction wajib untuk order langganan." },
        { status: 400 }
      );
    }

    const pkgVer = await prisma.subscriptionPackageVersion.findUnique({
      where: { id: parsed.data.packageVersionId },
      include: { subscriptionPackage: true, benefits: true },
    });
    if (!pkgVer || pkgVer.versionStatus !== "PUBLISHED" || pkgVer.priceAmount <= BigInt(0)) {
      return NextResponse.json(
        { ok: false, message: "Versi paket berbayar tidak tersedia atau sudah tidak aktif." },
        { status: 400 }
      );
    }

    const created = await prisma.order.create({
      data: {
        orderNumber,
        invoiceNumber,
        userId: ctx.user.id,
        orderType: "SUBSCRIPTION",
        orderStatus: "CREATED",
        subscriptionAction: parsed.data.subscriptionAction,
        subtotalAmount: pkgVer.priceAmount,
        totalAmount: pkgVer.priceAmount,
        currencyCode: pkgVer.currencyCode,
        idempotencyKey: parsed.data.idempotencyKey,
        invoiceIssuedAt: now,
        invoiceDueAt: expiresAt,
        checkoutMode,
        termsVersion: parsed.data.termsVersion,
        termsAcceptedAt: now,
        expiresAt,
        item: {
          create: {
            itemType: "SUBSCRIPTION_PACKAGE",
            packageVersionId: pkgVer.id,
            packageCodeSnapshot: pkgVer.subscriptionPackage.packageCode,
            itemNameSnapshot: `Paket ${pkgVer.subscriptionPackage.packageName} (1 Bulan)`,
            itemDescriptionSnapshot: pkgVer.termsSummary,
            itemVersionSnapshot: `v${pkgVer.versionNumber}`,
            benefitSnapshot: pkgVer.benefits.map((b) => ({
              code: b.benefitCode,
              label: b.displayLabel,
            })),
            accessScopeSnapshot: "SUBSCRIPTION_PERIOD",
            quantity: 1,
            unitPriceAmount: pkgVer.priceAmount,
            lineTotalAmount: pkgVer.priceAmount,
            currencyCode: pkgVer.currencyCode,
            termsSnapshot: {
              manualRenewal: true,
              termsVersion: parsed.data.termsVersion,
              summary: pkgVer.termsSummary,
            },
          },
        },
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: "CREATED",
            reasonCode: "ORDER_CREATED",
            actorType: "USER",
            actorReference: ctx.user.id,
            note: "Order langganan dibuat dengan snapshot harga & ketentuan permanen.",
          },
        },
      },
    });

    await recordAuditLog({
      eventType: "ORDER_CREATED",
      moduleCode: "PB-17",
      actorUserId: ctx.user.id,
      targetEntity: "orders",
      targetId: created.id,
      metadata: { orderNumber: created.orderNumber, orderType: "SUBSCRIPTION" },
    });

    return NextResponse.json(
      {
        ok: true,
        idempotentHit: false,
        order: {
          id: created.id,
          orderNumber: created.orderNumber,
          invoiceNumber: created.invoiceNumber,
          orderStatus: created.orderStatus,
          totalAmount: Number(created.totalAmount),
        },
      },
      { status: 201 }
    );
  }

  // CONTENT_PURCHASE (PB-16 -> PB-17)
  if (!parsed.data.purchaseOfferVersionId) {
    return NextResponse.json(
      { ok: false, message: "purchaseOfferVersionId wajib untuk pembelian konten satuan." },
      { status: 400 }
    );
  }

  const offerVer = await prisma.learningUnitPurchaseOfferVersion.findUnique({
    where: { id: parsed.data.purchaseOfferVersionId },
    include: { purchaseOffer: { include: { learningUnit: true } } },
  });
  if (!offerVer || offerVer.versionStatus !== "PUBLISHED") {
    return NextResponse.json(
      { ok: false, message: "Penawaran konten tidak tersedia atau sedang dijeda." },
      { status: 400 }
    );
  }

  const created = await prisma.order.create({
    data: {
      orderNumber,
      invoiceNumber,
      userId: ctx.user.id,
      orderType: "CONTENT_PURCHASE",
      orderStatus: "CREATED",
      subscriptionAction: null,
      subtotalAmount: offerVer.priceAmount,
      totalAmount: offerVer.priceAmount,
      currencyCode: offerVer.currencyCode,
      idempotencyKey: parsed.data.idempotencyKey,
      invoiceIssuedAt: now,
      invoiceDueAt: expiresAt,
      checkoutMode,
      termsVersion: parsed.data.termsVersion,
      termsAcceptedAt: now,
      expiresAt,
      item: {
        create: {
          itemType: "LEVEL_3_LEARNING_UNIT",
          purchaseOfferVersionId: offerVer.id,
          learningUnitId: offerVer.purchaseOffer.learningUnitId,
          itemNameSnapshot:
            offerVer.purchaseOffer.learningUnit.title ??
            offerVer.purchaseOffer.offerCode,
          itemDescriptionSnapshot: offerVer.termsText,
          itemVersionSnapshot: `v${offerVer.versionNumber}`,
          accessScopeSnapshot: "LEARNING_UNIT_LIFETIME_PURCHASE",
          quantity: 1,
          unitPriceAmount: offerVer.priceAmount,
          lineTotalAmount: offerVer.priceAmount,
          currencyCode: offerVer.currencyCode,
          termsSnapshot: {
            termsVersion: offerVer.termsVersion,
            summary: offerVer.termsText,
          },
        },
      },
      statusHistory: {
        create: {
          fromStatus: null,
          toStatus: "CREATED",
          reasonCode: "ORDER_CREATED",
          actorType: "USER",
          actorReference: ctx.user.id,
          note: "Order pembelian satuan Level 3 dibuat.",
        },
      },
    },
  });

  await recordAuditLog({
    eventType: "ORDER_CREATED",
    moduleCode: "PB-17",
    actorUserId: ctx.user.id,
    targetEntity: "orders",
    targetId: created.id,
    metadata: { orderNumber: created.orderNumber, orderType: "CONTENT_PURCHASE" },
  });

  return NextResponse.json(
    {
      ok: true,
      idempotentHit: false,
      order: {
        id: created.id,
        orderNumber: created.orderNumber,
        invoiceNumber: created.invoiceNumber,
        orderStatus: created.orderStatus,
        totalAmount: Number(created.totalAmount),
      },
    },
    { status: 201 }
  );
}

export async function handleTransitionOrder(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = transitionOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Payload transisi order tidak valid." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id: parsed.data.orderId } });
  if (!order || order.userId !== ctx.user.id) {
    return NextResponse.json({ ok: false, message: "Order tidak ditemukan." }, { status: 404 });
  }

  const allowed = VALID_TRANSITIONS[order.orderStatus] ?? [];
  if (!allowed.includes(parsed.data.toStatus)) {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_STATE_TRANSITION",
        message: `Transisi status dari ${order.orderStatus} ke ${parsed.data.toStatus} tidak diizinkan.`,
      },
      { status: 409 }
    );
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const upd = await tx.order.update({
      where: { id: order.id },
      data: {
        orderStatus: parsed.data.toStatus,
        completedAt: parsed.data.toStatus === "COMPLETED" ? now : order.completedAt,
        cancelledAt: parsed.data.toStatus === "CANCELLED" ? now : order.cancelledAt,
        expiredAt: parsed.data.toStatus === "EXPIRED" ? now : order.expiredAt,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: order.orderStatus,
        toStatus: parsed.data.toStatus,
        reasonCode: parsed.data.reasonCode,
        actorType: parsed.data.actorType,
        actorReference: ctx.user.id,
        sourceEventId: parsed.data.sourceEventId ?? null,
        note: parsed.data.note ?? null,
      },
    });

    return upd;
  });

  await recordAuditLog({
    eventType: "ORDER_STATUS_TRANSITIONED",
    moduleCode: "PB-17",
    actorUserId: ctx.user.id,
    targetEntity: "orders",
    targetId: updated.id,
    metadata: { from: order.orderStatus, to: updated.orderStatus },
  });

  return NextResponse.json({
    ok: true,
    orderId: updated.id,
    orderStatus: updated.orderStatus,
  });
}
