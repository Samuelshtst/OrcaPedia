import { NextResponse } from "next/server";
import { getCurrentSession, hasRole } from "@/shared/lib/auth";
import {
  adjustFfsLabUsageSchema,
  closeFfsLabSessionSchema,
  createFfsLabSessionSchema,
  markFfsLabFailedSchema,
  markFfsLabReadySchema,
  touchFfsLabSessionSchema,
} from "../schemas/ffs-lab-access";
import {
  adjustFfsLabUsage,
  closeFfsLabSession,
  createFfsLabSession,
  getFfsLabUserContext,
  markFfsLabSessionFailed,
  markFfsLabWorkspaceReady,
  touchFfsLabSession,
} from "../lib/access-engine";

export async function handleGetFfsLabContext() {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "UNAUTHENTICATED",
        message: "Silakan masuk terlebih dahulu untuk mengakses Orca FFS Lab.",
      },
      { status: 401 }
    );
  }

  try {
    const context = await getFfsLabUserContext({
      user: {
        id: auth.user.id,
        fullName: auth.user.fullName,
        role: auth.user.role,
      },
    });
    return NextResponse.json(context);
  } catch {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "ENTITLEMENT_SERVICE_UNAVAILABLE",
        message:
          "Kami belum bisa memverifikasi paket Anda. Demi keamanan, sesi baru ditahan sampai verifikasi berhasil.",
      },
      { status: 503 }
    );
  }
}

export async function handleCreateFfsLabSession(request: Request) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_JSON", message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = createFfsLabSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Data permintaan tidak valid.",
      },
      { status: 400 }
    );
  }

  const result = await createFfsLabSession({
    userId: auth.user.id,
    productId: parsed.data.productId,
    startIdempotencyKey: parsed.data.startIdempotencyKey,
    requestCorrelationId: parsed.data.requestCorrelationId,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: result.reasonCode,
        message: result.message,
      },
      { status: result.statusCode }
    );
  }

  return NextResponse.json(result, { status: result.idempotentHit ? 200 : 201 });
}

export async function handleMarkWorkspaceReady(
  sessionId: string,
  request: Request
) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  let body: unknown = {};
  try {
    const text = await request.text();
    if (text.trim().length > 0) body = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_JSON", message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = markFfsLabReadySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Data READY tidak valid.",
      },
      { status: 400 }
    );
  }

  const result = await markFfsLabWorkspaceReady({
    sessionId,
    userId: auth.user.id,
    readyEventRef: parsed.data.readyEventRef,
    workspaceRef: parsed.data.workspaceRef,
    ffsSnapshotRef: parsed.data.ffsSnapshotRef,
    simulateRaceExhaustQuota: parsed.data.simulateRaceExhaustQuota,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, reasonCode: result.reasonCode, message: result.message },
      { status: result.statusCode }
    );
  }

  return NextResponse.json(result);
}

export async function handleMarkSessionFailed(
  sessionId: string,
  request: Request
) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  let body: unknown = {};
  try {
    const text = await request.text();
    if (text.trim().length > 0) body = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_JSON", message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = markFfsLabFailedSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, reasonCode: "VALIDATION_ERROR", message: "Alasan kegagalan tidak valid." },
      { status: 400 }
    );
  }

  const result = await markFfsLabSessionFailed({
    sessionId,
    userId: auth.user.id,
    reasonCode: parsed.data.reasonCode,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, reasonCode: result.reasonCode, message: result.message },
      { status: result.statusCode }
    );
  }

  return NextResponse.json(result);
}

export async function handleTouchSession(sessionId: string, request: Request) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  let body: unknown = {};
  try {
    const text = await request.text();
    if (text.trim().length > 0) body = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_JSON", message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = touchFfsLabSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, reasonCode: "VALIDATION_ERROR", message: "Permintaan aktivitas tidak valid." },
      { status: 400 }
    );
  }

  const result = await touchFfsLabSession({
    sessionId,
    userId: auth.user.id,
    activityType: parsed.data.activityType,
    simulateIdleExpired: parsed.data.simulateIdleExpired,
    simulateSubscriptionExpired: parsed.data.simulateSubscriptionExpired,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: result.reasonCode,
        message: result.message,
        session: "session" in result ? result.session : undefined,
      },
      { status: result.statusCode }
    );
  }

  return NextResponse.json(result);
}

export async function handleCloseSession(sessionId: string, request: Request) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  let body: unknown = {};
  try {
    const text = await request.text();
    if (text.trim().length > 0) body = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_JSON", message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = closeFfsLabSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, reasonCode: "VALIDATION_ERROR", message: "Permintaan penutupan sesi tidak valid." },
      { status: 400 }
    );
  }

  const result = await closeFfsLabSession({
    sessionId,
    userId: auth.user.id,
    reasonCode: parsed.data.reasonCode,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, reasonCode: result.reasonCode, message: result.message },
      { status: result.statusCode }
    );
  }

  return NextResponse.json(result);
}

export async function handleAdjustFfsLabUsage(request: Request) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  if (!hasRole(auth.user, ["ADMIN", "PAYMENT_OPS"])) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "FORBIDDEN_ADMIN_ONLY",
        message: "Penyesuaian kuota FFS Lab hanya dapat dilakukan oleh Admin/Payment Ops.",
      },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_JSON", message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = adjustFfsLabUsageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Data penyesuaian tidak valid.",
      },
      { status: 400 }
    );
  }

  const result = await adjustFfsLabUsage({
    sessionId: parsed.data.sessionId,
    actorUserId: auth.user.id,
    approvedByUserId: parsed.data.approvedByUserId,
    approvalRef: parsed.data.approvalRef,
    entryType: parsed.data.entryType,
    quantityDelta: parsed.data.quantityDelta,
    reasonCode: parsed.data.reasonCode,
    idempotencyKey: parsed.data.idempotencyKey,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, reasonCode: result.reasonCode, message: result.message },
      { status: result.statusCode }
    );
  }

  return NextResponse.json(result);
}
