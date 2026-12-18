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

  // Idempotent check terhadap verifiedPaymentEventId (DT-16)
  const existing = await prisma.userLearningUnitPurchase.findUnique({
    where: { verifiedPaymentEventId: parsed.data.verifiedPaymentEventId },
  });
  if (existing) {
    return NextResponse.json({
      ok: true,
      idempotentHit: true,
      purchaseId: existing.id,
      entitlementStatus: existing.entitlementStatus,
    });
  }

  const order = await prisma.order.findUnique({
    where: { id: parsed.data.orderId },
    include: { item: true },
  });

  if (
    !order ||
    order.userId !== ctx.user.id ||
    order.orderType !== "CONTENT_PURCHASE" ||
    !order.item ||
    !order.item.learningUnitId ||
    !order.item.purchaseOfferVersionId
  ) {
    return NextResponse.json(
      { ok: false, message: "Order pembelian konten tidak ditemukan." },
      { status: 404 }
    );
  }

  const purchase = await prisma.userLearningUnitPurchase.create({
    data: {
      userId: order.userId,
      learningUnitId: order.item.learningUnitId,
      purchaseOfferVersionId: order.item.purchaseOfferVersionId,
      sourceOrderId: order.id,
      sourceOrderItemId: order.item.id,
      verifiedPaymentEventId: parsed.data.verifiedPaymentEventId,
      paymentReference: parsed.data.paymentReference,
      entitlementStatus: "ACTIVE",
    },
  });

  await recordAuditLog({
    eventType: "CONTENT_PURCHASE_FULFILLED",
    moduleCode: "PB-16",
    actorUserId: ctx.user.id,
    actorType: "SYSTEM",
    targetEntity: "user_learning_unit_purchases",
    targetId: purchase.id,
    metadata: { orderId: order.id },
  });

  return NextResponse.json({
    ok: true,
    idempotentHit: false,
    purchaseId: purchase.id,
    entitlementStatus: purchase.entitlementStatus,
  });
}
