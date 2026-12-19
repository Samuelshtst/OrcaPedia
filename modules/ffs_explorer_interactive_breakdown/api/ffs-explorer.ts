import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession, hasRole } from "@/shared/lib/auth";
import {
  ExplorerContextQuerySchema,
  FfsExplorerComponentKeySchema,
  IngestFfsSnapshotSchema,
  PublishFfsSnapshotSchema,
  SnapshotDetailQuerySchema,
} from "../schemas/ffs-explorer";
import {
  getFfsComponentDetail,
  getFfsExplorerSnapshot,
  getFfsExplorerUserContext,
  ingestAndValidateFfsSnapshot,
  publishFfsSnapshot,
  resolveFfsSourceDocument,
} from "../lib/explorer-engine";

export async function handleGetFfsExplorerContext(req: NextRequest) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk untuk membuka FFS Explorer." },
      { status: 401 }
    );
  }
  const user = auth.user;

  const parsed = ExplorerContextQuerySchema.safeParse({
    productId: req.nextUrl.searchParams.get("productId") ?? undefined,
    snapshotId: req.nextUrl.searchParams.get("snapshotId") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_QUERY", message: "Parameter kueri tidak valid." },
      { status: 400 }
    );
  }

  const result = await getFfsExplorerUserContext({
    user: { id: user.id, fullName: user.fullName, role: user.role },
    productId: parsed.data.productId,
    snapshotId: parsed.data.snapshotId,
  });

  if (!result.ok) {
    return NextResponse.json(result, { status: result.statusCode });
  }

  return NextResponse.json(result);
}

export async function handleGetFfsSnapshotDetail(
  req: NextRequest,
  snapshotId: string
) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }
  const user = auth.user;

  const parsed = SnapshotDetailQuerySchema.safeParse({
    productId: req.nextUrl.searchParams.get("productId") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_QUERY", message: "Parameter produk tidak valid." },
      { status: 400 }
    );
  }

  const result = await getFfsExplorerSnapshot({
    userId: user.id,
    snapshotId,
    productId: parsed.data.productId,
  });

  if (!result.ok) {
    return NextResponse.json(result, { status: result.statusCode });
  }

  return NextResponse.json(result);
}

export async function handleGetFfsComponentDetail(
  _req: NextRequest,
  snapshotId: string,
  componentCode: string
) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }
  const user = auth.user;

  const parsedKey = FfsExplorerComponentKeySchema.safeParse(componentCode);
  if (!parsedKey.success) {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_COMPONENT_CODE", message: "Kode komponen FFS tidak dikenali." },
      { status: 400 }
    );
  }

  const result = await getFfsComponentDetail({
    userId: user.id,
    snapshotId,
    componentKey: parsedKey.data,
  });

  if (!result.ok) {
    return NextResponse.json(result, { status: result.statusCode });
  }

  return NextResponse.json(result);
}

export async function handleResolveFfsDocument(
  _req: NextRequest,
  documentId: string
) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }
  const user = auth.user;

  const result = await resolveFfsSourceDocument({
    userId: user.id,
    documentId,
  });

  if (!result.ok) {
    return NextResponse.json(result, { status: result.statusCode });
  }

  return NextResponse.json(result);
}

export async function handleAdminIngestSnapshot(req: NextRequest) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Autentikasi diperlukan." },
      { status: 401 }
    );
  }
  const user = auth.user;

  if (!hasRole(user, ["ADMIN", "CONTENT_MANAGER"])) {
    return NextResponse.json(
      { ok: false, reasonCode: "FORBIDDEN", message: "Hanya Admin atau Content Manager yang dapat melakukan ingest snapshot FFS." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, reasonCode: "INVALID_JSON", message: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = IngestFfsSnapshotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_FAILED",
        message: "Payload ingest FFS tidak valid.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const result = await ingestAndValidateFfsSnapshot({
    actorUserId: user.id,
    input: parsed.data,
  });

  if (!result.ok) {
    return NextResponse.json(result, { status: result.statusCode });
  }

  return NextResponse.json(result, { status: 201 });
}

export async function handleAdminPublishSnapshot(
  req: NextRequest,
  snapshotId: string
) {
  const auth = await getCurrentSession();
  if (!auth) {
    return NextResponse.json(
      { ok: false, reasonCode: "UNAUTHENTICATED", message: "Autentikasi diperlukan." },
      { status: 401 }
    );
  }
  const user = auth.user;

  if (!hasRole(user, ["ADMIN", "REVIEWER"])) {
    return NextResponse.json(
      { ok: false, reasonCode: "FORBIDDEN", message: "Hanya Admin atau Reviewer yang dapat memublikasikan snapshot FFS." },
      { status: 403 }
    );
  }

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const parsed = PublishFfsSnapshotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, reasonCode: "VALIDATION_FAILED", message: "Parameter publikasi tidak valid." },
      { status: 400 }
    );
  }

  const result = await publishFfsSnapshot({
    snapshotId,
    actorUserId: user.id,
    allowPartialPublication: parsed.data.allowPartialPublication,
    approvalNote: parsed.data.approvalNote,
  });

  if (!result.ok) {
    return NextResponse.json(result, { status: result.statusCode });
  }

  return NextResponse.json(result);
}
