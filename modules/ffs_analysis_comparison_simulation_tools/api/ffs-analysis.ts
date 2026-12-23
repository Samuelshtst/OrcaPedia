import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/shared/lib/auth";
import {
  createAnalysisRunSchema,
  createDcaSimulationSchema,
  createSonarScenarioSchema,
  ingestNavDatasetSchema,
} from "../schemas/ffs-analysis";
import {
  createDcaSimulation,
  createFfsComparisonRun,
  createHistoricalTrackingRun,
  createPerformanceRiskRun,
  createSonarScenarioRun,
  getFfsAnalysisContext,
  getFfsAnalysisRunResult,
  ingestHistoricalNavDataset,
} from "../lib/analysis-engine";

export async function handleGetFfsAnalysisContext() {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "UNAUTHENTICATED",
        message: "Silakan masuk untuk menggunakan alat analisis Orca FFS Lab.",
      },
      { status: 401 }
    );
  }

  const context = await getFfsAnalysisContext({
    user: {
      id: auth.user.id,
      fullName: auth.user.fullName,
      role: auth.user.role,
    },
  });

  return NextResponse.json(context, { status: 200 });
}

export async function handleCreateAnalysisRun(req: NextRequest) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "UNAUTHENTICATED",
        message: "Silakan masuk untuk menjalankan analisis.",
      },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_JSON", message: "Format payload tidak valid." },
      { status: 400 }
    );
  }

  const parsed = createAnalysisRunSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Parameter analisis tidak valid.",
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (
    data.toolCode === "PERFORMANCE_ANALYZER" ||
    data.toolCode === "RISK_INDICATOR"
  ) {
    const res = await createPerformanceRiskRun({
      userId: auth.user.id,
      toolCode: data.toolCode,
      productId: data.productId,
      periodStart: data.periodStart,
      periodEnd: data.periodEnd,
      simulatePartialGap: data.simulatePartialGap,
      idempotencyKey: data.idempotencyKey,
    });
    if (!res.ok) {
      return NextResponse.json(res, { status: res.statusCode });
    }
    return NextResponse.json({ ok: true, result: res.result }, { status: 200 });
  }

  if (data.toolCode === "FFS_COMPARISON") {
    const res = await createFfsComparisonRun({
      userId: auth.user.id,
      productIds: data.productIds,
      sortBy: data.sortBy,
      idempotencyKey: data.idempotencyKey,
    });
    if (!res.ok) {
      return NextResponse.json(res, { status: res.statusCode });
    }
    return NextResponse.json({ ok: true, result: res.result }, { status: 200 });
  }

  if (data.toolCode === "HISTORICAL_FFS_TRACKING") {
    const res = await createHistoricalTrackingRun({
      userId: auth.user.id,
      productId: data.productId,
      baseSnapshotId: data.baseSnapshotId,
      targetSnapshotId: data.targetSnapshotId,
      simulateDefinitionChange: data.simulateDefinitionChange,
      idempotencyKey: data.idempotencyKey,
    });
    if (!res.ok) {
      return NextResponse.json(res, { status: res.statusCode });
    }
    return NextResponse.json({ ok: true, result: res.result }, { status: 200 });
  }

  return NextResponse.json(
    { ok: false, reasonCode: "UNSUPPORTED_TOOL", message: "Kode alat tidak didukung." },
    { status: 400 }
  );
}

export async function handleGetAnalysisRunDetail(
  _req: NextRequest,
  runId: string
) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  const res = await getFfsAnalysisRunResult({
    userId: auth.user.id,
    runId,
  });
  if (!res.ok) {
    return NextResponse.json(res, { status: res.statusCode });
  }
  return NextResponse.json({ ok: true, run: res.run }, { status: 200 });
}

export async function handleCreateDcaSimulation(req: NextRequest) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_JSON", message: "Format payload tidak valid." },
      { status: 400 }
    );
  }

  const parsed = createDcaSimulationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Parameter DCA tidak valid.",
      },
      { status: 400 }
    );
  }

  const res = await createDcaSimulation({
    userId: auth.user.id,
    input: parsed.data,
  });
  if (!res.ok) {
    return NextResponse.json(res, { status: res.statusCode });
  }
  return NextResponse.json({ ok: true, result: res.result }, { status: 200 });
}

export async function handleCreateSonarScenario(req: NextRequest) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_JSON", message: "Format payload tidak valid." },
      { status: 400 }
    );
  }

  const parsed = createSonarScenarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Parameter skenario Sonar tidak valid.",
      },
      { status: 400 }
    );
  }

  const res = await createSonarScenarioRun({
    userId: auth.user.id,
    input: parsed.data,
  });
  if (!res.ok) {
    return NextResponse.json(res, { status: res.statusCode });
  }
  return NextResponse.json({ ok: true, result: res.result }, { status: 200 });
}

export async function handleAdminIngestNavDataset(req: NextRequest) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  if (auth.user.role !== "ADMIN" && auth.user.role !== "CONTENT_MANAGER") {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "FORBIDDEN_ROLE",
        message: "Hanya Admin atau Content Manager yang dapat mengimpor dataset NAB.",
      },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_JSON", message: "Format payload tidak valid." },
      { status: 400 }
    );
  }

  const parsed = ingestNavDatasetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Payload ingest NAB tidak valid.",
      },
      { status: 400 }
    );
  }

  const res = await ingestHistoricalNavDataset({
    actorUserId: auth.user.id,
    actorRole: auth.user.role,
    input: parsed.data,
  });
  if (!res.ok) {
    return NextResponse.json(res, { status: res.statusCode });
  }
  return NextResponse.json(res, { status: 201 });
}
