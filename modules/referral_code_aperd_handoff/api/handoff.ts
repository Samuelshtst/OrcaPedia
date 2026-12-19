import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/shared/lib/auth";
import {
  checkEligibilityQuerySchema,
  conversionCallbackSchema,
  createHandoffSessionSchema,
  dataForwardingDecisionSchema,
  handoffPublicRefSchema,
  resolveRedirectSchema,
} from "../schemas/handoff";
import {
  AperdHandoffError,
  cancelAperdHandoffSession,
  checkAperdHandoffEligibility,
  createAperdHandoffSession,
  getAperdHandoffStatus,
  getHandoffDisclosureAndDataPolicy,
  receiveAperdConversionEvent,
  recordAperdDataForwardingDecision,
  resolveAperdRedirect,
} from "../lib/handoff-service";

function handleError(err: unknown) {
  if (err instanceof AperdHandoffError) {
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
        code: "HANDOFF_INTERNAL_ERROR",
        message:
          "Tautan belum dapat disiapkan. Terjadi gangguan teknis. Tidak ada data yang dikirim dan Anda belum dialihkan.",
      },
    },
    { status: 500 }
  );
}

async function getOptionalUserId(): Promise<string | null> {
  try {
    const session = await getCurrentSession();
    return session?.user.id ?? null;
  } catch {
    return null;
  }
}

export async function handleCheckEligibility(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const parsed = checkEligibilityQuerySchema.safeParse({
      productId: sp.get("productId") ?? "",
      aperdId: sp.get("aperdId") ?? "",
      availabilityMappingId: sp.get("availabilityMappingId") ?? undefined,
      termsVersionId: sp.get("termsVersionId") ?? undefined,
      sourceEntryPoint: sp.get("sourceEntryPoint") ?? undefined,
    });
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_REQUEST",
            message: "Parameter pemeriksaan kelayakan tidak lengkap atau tidak valid.",
            details: parsed.error.flatten(),
          },
        },
        { status: 400 }
      );
    }

    const userId = await getOptionalUserId();
    const data = await checkAperdHandoffEligibility({
      ...parsed.data,
      userId,
    });
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleCreateSession(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createHandoffSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_REQUEST",
            message: "Permintaan sesi perpindahan tidak valid.",
            details: parsed.error.flatten(),
          },
        },
        { status: 400 }
      );
    }

    const userId = await getOptionalUserId();
    const data = await createAperdHandoffSession({
      ...parsed.data,
      userId,
    });
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleGetSessionStatus(publicRef: string) {
  try {
    const ref = handoffPublicRefSchema.safeParse(publicRef);
    if (!ref.success) {
      return NextResponse.json(
        { error: { code: "INVALID_REFERENCE", message: "Referensi sesi tidak valid." } },
        { status: 400 }
      );
    }
    const userId = await getOptionalUserId();
    const data = await getAperdHandoffStatus(ref.data, userId);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleGetSessionDisclosure(publicRef: string) {
  try {
    const ref = handoffPublicRefSchema.safeParse(publicRef);
    if (!ref.success) {
      return NextResponse.json(
        { error: { code: "INVALID_REFERENCE", message: "Referensi sesi tidak valid." } },
        { status: 400 }
      );
    }
    const userId = await getOptionalUserId();
    const data = await getHandoffDisclosureAndDataPolicy(ref.data, userId);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleRecordAuthorization(
  publicRef: string,
  request: NextRequest
) {
  try {
    const ref = handoffPublicRefSchema.safeParse(publicRef);
    if (!ref.success) {
      return NextResponse.json(
        { error: { code: "INVALID_REFERENCE", message: "Referensi sesi tidak valid." } },
        { status: 400 }
      );
    }
    const body = await request.json().catch(() => null);
    const parsed = dataForwardingDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_REQUEST",
            message: "Keputusan persetujuan data tidak valid.",
            details: parsed.error.flatten(),
          },
        },
        { status: 400 }
      );
    }

    const userId = await getOptionalUserId();
    const data = await recordAperdDataForwardingDecision({
      publicReference: ref.data,
      userId,
      ...parsed.data,
    });
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleCancelSession(publicRef: string) {
  try {
    const ref = handoffPublicRefSchema.safeParse(publicRef);
    if (!ref.success) {
      return NextResponse.json(
        { error: { code: "INVALID_REFERENCE", message: "Referensi sesi tidak valid." } },
        { status: 400 }
      );
    }
    const userId = await getOptionalUserId();
    const data = await cancelAperdHandoffSession(ref.data, userId);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleResolveRedirect(
  publicRef: string,
  request: NextRequest
) {
  try {
    const ref = handoffPublicRefSchema.safeParse(publicRef);
    if (!ref.success) {
      return NextResponse.json(
        { error: { code: "INVALID_REFERENCE", message: "Referensi sesi tidak valid." } },
        { status: 400 }
      );
    }
    const body = await request.json().catch(() => null);
    const parsed = resolveRedirectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_REDIRECT_REQUEST",
            message:
              "Tindakan eksplisit pengguna dan token sekali pakai wajib disertakan.",
            details: parsed.error.flatten(),
          },
        },
        { status: 400 }
      );
    }

    const userId = await getOptionalUserId();
    const data = await resolveAperdRedirect({
      publicReference: ref.data,
      userId,
      redirectNonce: parsed.data.redirectNonce,
      explicitUserAction: parsed.data.explicitUserAction,
    });
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

export async function handleConversionCallback(request: NextRequest) {
  try {
    const rawBody = await request.text();
    let jsonBody: unknown;
    try {
      jsonBody = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: { code: "INVALID_JSON", message: "Format payload tidak valid." } },
        { status: 400 }
      );
    }
    const parsed = conversionCallbackSchema.safeParse(jsonBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_CALLBACK_PAYLOAD",
            message: "Skema payload callback tidak sesuai allowlist.",
          },
        },
        { status: 400 }
      );
    }

    const data = await receiveAperdConversionEvent({
      rawBody,
      signatureHeader: request.headers.get("x-aperd-signature"),
      timestampHeader: request.headers.get("x-aperd-timestamp"),
      payload: parsed.data,
    });
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}
