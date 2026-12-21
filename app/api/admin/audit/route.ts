import { NextResponse } from "next/server";
import { resolveAdminRoleForRequest } from "@/modules/admin_partnership_compliance_system_management/lib/admin-auth";
import {
  listAuditLogs,
  recordDeniedAccess,
} from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import {
  hasPermission,
  ROLE_LABELS,
} from "@/modules/admin_partnership_compliance_system_management/lib/rbac";
import { auditQuerySchema } from "@/modules/admin_partnership_compliance_system_management/schemas/admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await resolveAdminRoleForRequest(req);
  if (!auth.ok) return NextResponse.json({ ok: false, message: auth.message }, { status: auth.status });
  const roleCode = auth.roleCode;
  if (!hasPermission(roleCode, "AUDIT_READ")) {
    const correlationId = await recordDeniedAccess({
      roleCode,
      permission: "AUDIT_READ",
      targetEntity: "AuditLog",
    });
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "FORBIDDEN",
        correlationId,
        requiredPermission: "AUDIT_READ",
        message: `Akses ditolak (403). Peran ${ROLE_LABELS[roleCode]} tidak memiliki permission AUDIT_READ.`,
      },
      { status: 403 }
    );
  }

  const url = new URL(req.url);
  const parsed = auditQuerySchema.safeParse({
    q: url.searchParams.get("q") ?? undefined,
    result: url.searchParams.get("result") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
  });

  const data = await listAuditLogs(
    parsed.success ? parsed.data : { result: "ALL", limit: 50 }
  );
  return NextResponse.json({ ok: true, ...data });
}
