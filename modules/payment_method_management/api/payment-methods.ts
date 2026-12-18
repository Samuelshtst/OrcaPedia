import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/lib/prisma";
import { getCurrentSession, hasRole } from "@/shared/lib/auth";
import { recordAuditLog } from "@/shared/lib/audit";

const updatePaymentMethodStatusSchema = z.object({
  paymentMethodId: z.string().uuid(),
  toStatus: z.enum([
    "PLANNED",
    "PENDING_APPROVAL",
    "ACTIVE",
    "INACTIVE",
    "MAINTENANCE",
    "RETIRED",
  ]),
  changeType: z.enum([
    "ACTIVATE",
    "DEACTIVATE",
    "MAINTENANCE",
    "REACTIVATE",
    "RETIRE",
    "CONFIG_UPDATE",
    "APPROVAL",
    "REJECTION",
  ]),
  reason: z.string().trim().min(5, "Alasan perubahan status wajib diisi minimal 5 karakter."),
  expectedConfigVersion: z.number().int().positive(),
  approvalReference: z.string().max(255).optional(),
});

export async function handleListPaymentMethods(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("mode") === "LIVE" ? "LIVE" : "SIMULATED";
  const orderType = searchParams.get("orderType") ?? "SUBSCRIPTION";
  const amount = Number(searchParams.get("amount") ?? "5000");
  const includeAll = searchParams.get("includeAll") === "true";

  const now = new Date();
  const methods = await prisma.paymentMethod.findMany({
    where: { isDeleted: false },
    orderBy: { displayOrder: "asc" },
    include: {
      providerMappings: true,
      statusHistory: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });

  const evaluated = methods.map((m) => {
    const supportedOrderTypes = Array.isArray(m.supportedOrderTypes)
      ? (m.supportedOrderTypes as string[])
      : [];
    const supportedCurrencies = Array.isArray(m.supportedCurrencies)
      ? (m.supportedCurrencies as string[])
      : [];

    const modeMatches =
      m.checkoutMode === "BOTH" || m.checkoutMode === mode;

    const validMapping = m.providerMappings.find((pm) => {
      const envMatch =
        mode === "SIMULATED" ? pm.environment === "DEMO" : pm.environment === "PRODUCTION";
      const healthFresh =
        !pm.availabilityValidUntil || pm.availabilityValidUntil > now;
      const minOk =
        pm.minimumAmount === null || BigInt(Math.max(0, Math.floor(amount))) >= pm.minimumAmount;
      const maxOk =
        pm.maximumAmount === null || BigInt(Math.max(0, Math.floor(amount))) <= pm.maximumAmount;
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
      modeMatches &&
      supportedOrderTypes.includes(orderType) &&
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
      displayOrder: m.displayOrder,
      userFeeAmount: Number(m.userFeeAmount),
      feeDisclosure: m.feeDisclosure,
      configVersion: m.configVersion,
      eligible,
      ineligibleReason: eligible
        ? null
        : m.lifecycleStatus !== "ACTIVE"
          ? `STATUS_${m.lifecycleStatus}`
          : !modeMatches
            ? "CHECKOUT_MODE_MISMATCH"
            : "PROVIDER_MAPPING_NOT_READY",
      recentHistory: m.statusHistory.map((h) => ({
        id: h.id,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        changeType: h.changeType,
        reason: h.reason,
        actorType: h.actorType,
        createdAt: h.createdAt.toISOString(),
      })),
    };
  });

  return NextResponse.json({
    ok: true,
    checkoutMode: mode,
    methods: includeAll ? evaluated : evaluated.filter((m) => m.eligible),
  });
}

export async function handleUpdatePaymentMethodStatus(req: Request) {
  const ctx = await getCurrentSession();
  if (!ctx || !hasRole(ctx.user, ["PAYMENT_OPS", "REVIEWER", "ADMIN"])) {
    await recordAuditLog({
      eventType: "PAYMENT_METHOD_PERMISSION_DENIED",
      moduleCode: "PB-18",
      actorUserId: ctx?.user.id ?? null,
      result: "BLOCKED",
    });
    return NextResponse.json(
      {
        ok: false,
        code: "PAYMENT_METHOD_PERMISSION_DENIED",
        message: "Anda tidak memiliki izin operasional untuk mengubah metode pembayaran.",
      },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = updatePaymentMethodStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Payload tidak valid." },
      { status: 400 }
    );
  }

  const method = await prisma.paymentMethod.findUnique({
    where: { id: parsed.data.paymentMethodId },
  });
  if (!method) {
    return NextResponse.json({ ok: false, message: "Metode pembayaran tidak ditemukan." }, { status: 404 });
  }

  // Optimistic locking menggunakan configVersion (DT-18)
  if (method.configVersion !== parsed.data.expectedConfigVersion) {
    return NextResponse.json(
      {
        ok: false,
        code: "VERSION_CONFLICT",
        message: "Konfigurasi metode pembayaran telah berubah oleh operator lain. Muat ulang data.",
      },
      { status: 409 }
    );
  }

  const nextVersion = method.configVersion + 1;
  const updated = await prisma.$transaction(async (tx) => {
    const upd = await tx.paymentMethod.update({
      where: { id: method.id },
      data: {
        lifecycleStatus: parsed.data.toStatus,
        configVersion: nextVersion,
      },
    });

    await tx.paymentMethodStatusHistory.create({
      data: {
        paymentMethodId: method.id,
        fromStatus: method.lifecycleStatus,
        toStatus: parsed.data.toStatus,
        changeType: parsed.data.changeType,
        reason: parsed.data.reason,
        actorUserId: ctx.user.id,
        actorType: ctx.user.role === "REVIEWER" ? "REVIEWER" : "ADMIN",
        approvalReference: parsed.data.approvalReference ?? null,
        configVersion: nextVersion,
      },
    });

    return upd;
  });

  await recordAuditLog({
    eventType: "PAYMENT_METHOD_STATUS_UPDATED",
    moduleCode: "PB-18",
    actorUserId: ctx.user.id,
    actorType: "ADMIN",
    targetEntity: "payment_methods",
    targetId: updated.id,
    metadata: {
      methodCode: updated.methodCode,
      from: method.lifecycleStatus,
      to: updated.lifecycleStatus,
      configVersion: nextVersion,
    },
  });

  return NextResponse.json({
    ok: true,
    paymentMethod: {
      id: updated.id,
      methodCode: updated.methodCode,
      lifecycleStatus: updated.lifecycleStatus,
      configVersion: updated.configVersion,
    },
  });
}
