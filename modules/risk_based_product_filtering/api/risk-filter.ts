import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/shared/lib/auth";
import {
  approveRuleSet,
  createDraftRuleSet,
  evaluateRiskBasedProductFilter,
  getFilterExplanation,
  getPersonalFilterContext,
  listAdminRuleSets,
  publishRuleSet,
  retireRuleSet,
  RiskFilterServiceError,
  submitRuleSetForReview,
  upsertProfileRule,
  upsertRiskLabelMapping,
} from "../lib/risk-filter-engine";

function handleError(err: unknown) {
  if (err instanceof RiskFilterServiceError) {
    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          ...(err.details ? { details: err.details } : {}),
        },
      },
      { status: err.status }
    );
  }
  return NextResponse.json(
    {
      error: {
        code: "RISK_FILTER_INTERNAL_ERROR",
        message:
          "Penyaringan berbasis profil risiko belum dapat dimuat saat ini. Silakan coba lagi sebentar.",
      },
    },
    { status: 500 }
  );
}

export async function handleEvaluateRiskFilter(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    const sp = request.nextUrl.searchParams;
    const rawQuery: Record<string, unknown> = {
      personal: sp.get("personal") ?? undefined,
      category: sp.get("category") || undefined,
      investmentManagerId: sp.get("investmentManagerId") || undefined,
      keyword: sp.get("keyword") ?? undefined,
      sort: sp.get("sort") || undefined,
      limit: sp.get("limit") || undefined,
    };

    // Penting (DT-26 §12): userId selalu dari server auth context, abaikan parameter client
    const data = await evaluateRiskBasedProductFilter({
      rawQuery,
      authenticatedUserId: session ? session.user.id : null,
    });
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleGetPersonalContext() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        {
          error: {
            code: "UNAUTHENTICATED",
            message: "Masuk terlebih dahulu untuk melihat konteks profil risiko Anda.",
          },
        },
        { status: 401 }
      );
    }
    const data = await getPersonalFilterContext(session.user.id);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleGetFilterExplanation(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await getFilterExplanation({
      code: sp.get("code") || undefined,
      ruleSetCode: sp.get("ruleSetCode") || undefined,
      versionNumber: sp.get("versionNumber") || undefined,
    });
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminListRuleSets() {
  try {
    const session = await getCurrentSession();
    const data = await listAdminRuleSets(
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminCreateDraftRuleSet(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await createDraftRuleSet(
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminUpsertProfileRule(
  request: NextRequest,
  ruleSetId: string
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await upsertProfileRule(
      ruleSetId,
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminUpsertRiskMapping(
  request: NextRequest,
  ruleSetId: string
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await upsertRiskLabelMapping(
      ruleSetId,
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminSubmitRuleSet(ruleSetId: string) {
  try {
    const session = await getCurrentSession();
    const data = await submitRuleSetForReview(
      ruleSetId,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminApproveRuleSet(
  request: NextRequest,
  ruleSetId: string
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => ({}));
    const data = await approveRuleSet(
      ruleSetId,
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminPublishRuleSet(ruleSetId: string) {
  try {
    const session = await getCurrentSession();
    const data = await publishRuleSet(
      ruleSetId,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminRetireRuleSet(
  request: NextRequest,
  ruleSetId: string
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await retireRuleSet(
      ruleSetId,
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}
