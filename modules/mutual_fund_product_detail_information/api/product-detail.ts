import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/shared/lib/auth";
import { performanceQuerySchema } from "../schemas/product-detail";
import {
  addProductDetailSourceRef,
  archiveProductDetailVersion,
  createProductDetailDraftVersion,
  getProductAvailabilitySummary,
  getProductDetail,
  getProductPerformance,
  listProductDetailDocuments,
  ProductDetailServiceError,
  publishProductDetailVersion,
  resolveProductDocument,
  revokeProductDetailSourceRef,
} from "../lib/product-detail-engine";

function handleError(err: unknown) {
  if (err instanceof ProductDetailServiceError) {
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
        code: "PRODUCT_DETAIL_INTERNAL_ERROR",
        message: "Detail produk belum dapat dimuat saat ini. Silakan coba lagi sebentar.",
      },
    },
    { status: 500 }
  );
}

export async function handleGetProductDetail(productId: string) {
  try {
    const data = await getProductDetail(productId);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleGetProductPerformance(
  request: NextRequest,
  productId: string
) {
  try {
    const periodRaw = request.nextUrl.searchParams.get("period") || undefined;
    const parsed = performanceQuerySchema.safeParse({ period: periodRaw });
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_PERIOD",
            message: "Periode kinerja yang diminta tidak didukung.",
          },
        },
        { status: 400 }
      );
    }
    const data = await getProductPerformance(productId, parsed.data.period);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleListProductDocuments(productId: string) {
  try {
    const data = await listProductDetailDocuments(productId);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleResolveProductDocument(
  productId: string,
  documentId: string
) {
  try {
    const data = await resolveProductDocument(productId, documentId);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleGetProductAvailability(productId: string) {
  try {
    const data = await getProductAvailabilitySummary(productId);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminCreateDetailVersion(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await createProductDetailDraftVersion(
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminAddDetailSourceRef(
  request: NextRequest,
  versionId: string
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await addProductDetailSourceRef(
      versionId,
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminPublishDetailVersion(
  request: NextRequest,
  versionId: string
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => ({}));
    const data = await publishProductDetailVersion(
      versionId,
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminArchiveDetailVersion(
  request: NextRequest,
  versionId: string
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await archiveProductDetailVersion(
      versionId,
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminRevokeDetailSourceRef(
  request: NextRequest,
  sourceRefId: string
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => ({}));
    const data = await revokeProductDetailSourceRef(
      sourceRefId,
      body,
      session ? { id: session.user.id, role: session.user.role } : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}
