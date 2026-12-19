import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/shared/lib/auth";
import {
  AperdAvailabilityError,
  attachProductAperdSourceRef,
  createProductAperdMapping,
  getAdminMappingDetail,
  getAvailabilityEligibilityForHandoff,
  getProductAperdTerms,
  listAdminProductAperdMappings,
  listProductAperdAvailability,
  markMappingOutdated,
  publishProductAperdTermsVersion,
  revokeProductAperdSourceRef,
  submitProductAperdVerification,
} from "../lib/availability-engine";

function handleError(err: unknown) {
  if (err instanceof AperdAvailabilityError) {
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
        code: "APERD_AVAILABILITY_INTERNAL_ERROR",
        message: "Ketersediaan APERD belum dapat dimuat saat ini. Coba lagi sebentar.",
      },
    },
    { status: 500 }
  );
}

export async function handleListProductAperdAvailability(
  productId: string,
  request: NextRequest
) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await listProductAperdAvailability(productId, {
      status: sp.get("status") || undefined,
      sort: sp.get("sort") || undefined,
    });
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleGetProductAperdTerms(
  productId: string,
  aperdId: string
) {
  try {
    const data = await getProductAperdTerms(productId, aperdId);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleGetHandoffEligibility(
  productId: string,
  aperdId: string
) {
  try {
    const data = await getAvailabilityEligibilityForHandoff(productId, aperdId);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminListMappings(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    const sp = request.nextUrl.searchParams;
    const data = await listAdminProductAperdMappings(
      {
        productId: sp.get("productId") || undefined,
        aperdId: sp.get("aperdId") || undefined,
        status: sp.get("status") || undefined,
      },
      session
        ? { id: session.user.id, role: session.user.role, fullName: session.user.fullName }
        : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminCreateMapping(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await createProductAperdMapping(
      body,
      session
        ? { id: session.user.id, role: session.user.role, fullName: session.user.fullName }
        : null
    );
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminGetMappingDetail(mappingId: string) {
  try {
    const session = await getCurrentSession();
    const data = await getAdminMappingDetail(
      mappingId,
      session
        ? { id: session.user.id, role: session.user.role, fullName: session.user.fullName }
        : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminAttachSource(
  mappingId: string,
  request: NextRequest
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await attachProductAperdSourceRef(
      mappingId,
      body,
      session
        ? { id: session.user.id, role: session.user.role, fullName: session.user.fullName }
        : null
    );
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminVerifyMapping(
  mappingId: string,
  request: NextRequest
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await submitProductAperdVerification(
      mappingId,
      body,
      session
        ? { id: session.user.id, role: session.user.role, fullName: session.user.fullName }
        : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminMarkOutdated(
  mappingId: string,
  request: NextRequest
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => ({}));
    const data = await markMappingOutdated(
      mappingId,
      body,
      session
        ? { id: session.user.id, role: session.user.role, fullName: session.user.fullName }
        : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminPublishTerms(
  mappingId: string,
  request: NextRequest
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => null);
    const data = await publishProductAperdTermsVersion(
      mappingId,
      body,
      session
        ? { id: session.user.id, role: session.user.role, fullName: session.user.fullName }
        : null
    );
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleAdminRevokeSource(
  sourceRefId: string,
  request: NextRequest
) {
  try {
    const session = await getCurrentSession();
    const body = await request.json().catch(() => ({}));
    const data = await revokeProductAperdSourceRef(
      sourceRefId,
      body,
      session
        ? { id: session.user.id, role: session.user.role, fullName: session.user.fullName }
        : null
    );
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}
