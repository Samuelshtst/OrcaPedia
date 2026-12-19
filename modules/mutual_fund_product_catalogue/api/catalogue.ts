import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/shared/lib/auth";
import { filtersQuerySchema } from "../schemas/catalogue";
import {
  archiveMutualFundProduct,
  CatalogueServiceError,
  createOrUpdateInvestmentManager,
  createOrUpdateMutualFundProduct,
  getMutualFundProductCatalogueFilters,
  getMutualFundProductReference,
  listMutualFundProducts,
  publishMutualFundProduct,
} from "../lib/catalogue-engine";

function handleError(err: unknown) {
  if (err instanceof CatalogueServiceError) {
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
        code: "CATALOGUE_INTERNAL_ERROR",
        message: "Katalog belum dapat dimuat saat ini. Silakan coba lagi sebentar.",
      },
    },
    { status: 500 }
  );
}

export async function handleListCatalogue(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const raw: Record<string, unknown> = {
      category: sp.get("category") || undefined,
      investmentManagerId: sp.get("investmentManagerId") || undefined,
      keyword: sp.get("keyword") ?? undefined,
      sort: sp.get("sort") || undefined,
      cursor: sp.get("cursor") || undefined,
      limit: sp.get("limit") || undefined,
    };
    const data = await listMutualFundProducts(raw);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleGetCatalogueFilters(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const parsed = filtersQuerySchema.safeParse({
      category: sp.get("category") || undefined,
    });
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_FILTER_QUERY",
            message: "Parameter kategori tidak valid.",
          },
        },
        { status: 400 }
      );
    }
    const data = await getMutualFundProductCatalogueFilters(parsed.data.category);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleGetProductReference(productId: string) {
  try {
    const data = await getMutualFundProductReference(productId);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminUpsertManager(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await createOrUpdateInvestmentManager(
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminUpsertProduct(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await createOrUpdateMutualFundProduct(
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminPublishProduct(
  request: NextRequest,
  productId: string
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => ({}));
    const data = await publishMutualFundProduct(
      productId,
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminArchiveProduct(
  request: NextRequest,
  productId: string
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await archiveMutualFundProduct(
      productId,
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}
