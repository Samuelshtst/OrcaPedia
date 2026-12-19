import { NextRequest, NextResponse } from "next/server";
import {
  checkAperdHandoffEligibility,
  getComparableTerms,
  getMultiAperdComparison,
  listComparisonProviders,
  MultiAperdComparisonError,
} from "../lib/comparison-service";

function handleError(err: unknown) {
  if (err instanceof MultiAperdComparisonError) {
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
        code: "COMPARISON_INTERNAL_ERROR",
        message:
          "Data perbandingan belum dapat dimuat. Kami tidak menampilkan data lama sebagai data terkini.",
      },
    },
    { status: 500 }
  );
}

export async function handleGetMultiAperdComparison(
  productId: string,
  request: NextRequest
) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await getMultiAperdComparison(productId, {
      status: sp.get("status") ?? undefined,
      sort: sp.get("sort") ?? undefined,
      cursor: sp.get("cursor") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
      locale: sp.get("locale") ?? undefined,
      schemaVersion: sp.get("schemaVersion") ?? undefined,
    });
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleListComparisonProviders(
  productId: string,
  request: NextRequest
) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await listComparisonProviders(productId, {
      status: sp.get("status") ?? undefined,
      cursor: sp.get("cursor") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleGetComparableTerms(
  productId: string,
  request: NextRequest
) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await getComparableTerms(productId, {
      mappingIds: sp.get("mappingIds") ?? "",
      termCodes: sp.get("termCodes") ?? undefined,
    });
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleCheckHandoffEligibility(
  productId: string,
  request: NextRequest
) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await checkAperdHandoffEligibility(productId, {
      aperdId: sp.get("aperdId") ?? "",
      mappingId: sp.get("mappingId") ?? undefined,
      termsVersionId: sp.get("termsVersionId") ?? undefined,
    });
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}
