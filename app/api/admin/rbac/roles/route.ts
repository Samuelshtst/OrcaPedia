import { NextResponse } from "next/server";
import {
  getRbacOverview,
  recordDeniedAccess,
} from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import {
  hasPermission,
  resolveSimulatedAdminRole,
  ROLE_LABELS,
} from "@/modules/admin_partnership_compliance_system_management/lib/rbac";

export async function GET(req: Request) {
  const roleCode = resolveSimulatedAdminRole(req);
  if (!hasPermission(roleCode, "RBAC_READ")) {
    const correlationId = await recordDeniedAccess({
      roleCode,
      permission: "RBAC_READ",
      targetEntity: "AdminRole",
    });
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "FORBIDDEN",
        correlationId,
        requiredPermission: "RBAC_READ",
        message: `Akses ditolak (403). Peran ${ROLE_LABELS[roleCode]} tidak memiliki permission RBAC_READ.`,
      },
      { status: 403 }
    );
  }
  const data = await getRbacOverview();
  return NextResponse.json({ ok: true, ...data });
}
