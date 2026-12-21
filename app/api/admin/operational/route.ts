import { NextResponse } from "next/server";
import { resolveAdminRoleForRequest } from "@/modules/admin_partnership_compliance_system_management/lib/admin-auth";
import {
  getOperationalSummary,
  recordDeniedAccess,
} from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import {
  hasPermission,
  ROLE_LABELS,
} from "@/modules/admin_partnership_compliance_system_management/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await resolveAdminRoleForRequest(req);
  if (!auth.ok) return NextResponse.json({ ok: false, message: auth.message }, { status: auth.status });
  const roleCode = auth.roleCode;
  if (!hasPermission(roleCode, "OPERATIONAL_READ")) {
    const correlationId = await recordDeniedAccess({
      roleCode,
      permission: "OPERATIONAL_READ",
      targetEntity: "OperationalSummary",
    });
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "FORBIDDEN",
        correlationId,
        requiredPermission: "OPERATIONAL_READ",
        message: `Akses ditolak (403). Peran ${ROLE_LABELS[roleCode]} tidak memiliki permission OPERATIONAL_READ.`,
      },
      { status: 403 }
    );
  }
  const data = await getOperationalSummary();
  return NextResponse.json({ ok: true, ...data });
}
