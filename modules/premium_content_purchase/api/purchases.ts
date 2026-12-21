import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";

const fulfillSchema = z.object({
  orderId: z.string().uuid(),
  verifiedPaymentEventId: z.string().min(6).max(150),
  paymentReference: z.string().min(4).max(150),
});

export async function handleGetMyLibrary() {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  // My Library adalah read model atas user_learning_unit_purchases (DT-16)
  const purchases = await prisma.userLearningUnitPurchase.findMany({
    where: { userId: ctx.user.id },
    orderBy: { purchasedAt: "desc" },
    include: {
      learningUnit: {
        select: {
          id: true,
          unitCode: true,
          slug: true,
          title: true,
          publicationStatus: true,
        },
      },
      purchaseOfferVersion: {
        select: { id: true, versionNumber: true, priceAmount: true, currencyCode: true },
      },
      sourceOrder: {
        select: { id: true, orderNumber: true, invoiceNumber: true },
      },
    },
  });

  return NextResponse.json({
    ok: true,
    items: purchases.map((p) => ({
      id: p.id,
      learningUnitId: p.learningUnitId,
      unitCode: p.learningUnit.unitCode,
      slug: p.learningUnit.slug,
      title: p.learningUnit.title,
      unitPublicationStatus: p.learningUnit.publicationStatus,
      entitlementStatus: p.entitlementStatus,
      purchasedAt: p.purchasedAt.toISOString(),
      suspendedAt: p.suspendedAt?.toISOString() ?? null,
      revokedAt: p.revokedAt?.toISOString() ?? null,
      statusReasonCode: p.statusReasonCode,
      priceAmount: Number(p.purchaseOfferVersion.priceAmount),
      currencyCode: p.purchaseOfferVersion.currencyCode,
      orderNumber: p.sourceOrder.orderNumber,
      paymentReference: p.paymentReference,
    })),
  });
}

export async function fulfillContentPurchaseOrder(params: {
  orderId: string;
  userId: string;
  verifiedPaymentEventId: string;
  paymentReference: string;
  correlationId?: string;
}) {
  const correlationId = params.correlationId ?? crypto.randomUUID();
  const now = new Date();

  const existing = await prisma.userLearningUnitPurchase.findUnique({
    where: { verifiedPaymentEventId: params.verifiedPaymentEventId },
  });
  if (existing) {
    return {
      ok: true as const,
      statusCode: 200,
      idempotentHit: true,
      purchaseId: existing.id,
      entitlementStatus: existing.entitlementStatus,
    };
  }

  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: { item: true },
  });

  if (
    !order ||
    order.userId !== params.userId ||
    order.orderType !== "CONTENT_PURCHASE" ||
    !order.item ||
    !order.item.learningUnitId ||
    !order.item.purchaseOfferVersionId
  ) {
    return {
      ok: false as const,
      statusCode: 404,
      message: "Order pembelian konten tidak ditemukan.",
    };
  }

  const txResult = await prisma.$transaction(async (tx) => {
    let purchase = await tx.userLearningUnitPurchase.findFirst({
      where: {
        userId: order.userId,
        learningUnitId: order.item!.learningUnitId!,
        entitlementStatus: "ACTIVE",
      },
    });
    let created = false;
    if (!purchase) {
      purchase = await tx.userLearningUnitPurchase.create({
        data: {
          userId: order.userId,
          learningUnitId: order.item!.learningUnitId!,
          purchaseOfferVersionId: order.item!.purchaseOfferVersionId!,
          sourceOrderId: order.id,
          sourceOrderItemId: order.item!.id,
          verifiedPaymentEventId: params.verifiedPaymentEventId,
          paymentReference: params.paymentReference,
          entitlementStatus: "ACTIVE",
        },
      });
      created = true;
    }

    await tx.order.update({
      where: { id: order.id },
      data: {
        orderStatus: "COMPLETED",
        completedAt: now,
      },
    });

    await tx.orderStatusHistory.upsert({
      where: {
        sourceEventId_toStatus: {
          sourceEventId: params.verifiedPaymentEventId,
          toStatus: "COMPLETED",
        },
      },
      update: {},
      create: {
        orderId: order.id,
        fromStatus: order.orderStatus,
        toStatus: "COMPLETED",
        reasonCode: "CONTENT_PURCHASE_FULFILLED",
        actorType: "PB16",
        actorReference: purchase.id,
        sourceEventId: params.verifiedPaymentEventId,
        correlationId,
        note: `Materi "${order.item!.itemNameSnapshot}" telah tersedia di My Library.`,
      },
    });

    return { purchase, created };
  });

  if (txResult.created) {
    await recordAuditLog({
      eventType: "CONTENT_PURCHASE_FULFILLED",
      moduleCode: "PB-16",
      actorUserId: params.userId,
      actorType: "SYSTEM",
      targetEntity: "user_learning_unit_purchases",
      targetId: txResult.purchase.id,
      correlationId,
      metadata: { orderId: order.id },
    });
  }

  return {
    ok: true as const,
    statusCode: 200,
    idempotentHit: !txResult.created,
    purchaseId: txResult.purchase.id,
    entitlementStatus: txResult.purchase.entitlementStatus,
  };
}

export async function handleFulfillContentPurchase(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    return NextResponse.json({ ok: false, message: "Sesi tidak aktif." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = fulfillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Payload fulfillment tidak valid." }, { status: 400 });
  }

  const res = await fulfillContentPurchaseOrder({
    orderId: parsed.data.orderId,
    userId: ctx.user.id,
    verifiedPaymentEventId: parsed.data.verifiedPaymentEventId,
    paymentReference: parsed.data.paymentReference,
  });

  return NextResponse.json(res, { status: res.statusCode });
}
