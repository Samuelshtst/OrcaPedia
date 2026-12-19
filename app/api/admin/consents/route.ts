import { NextResponse } from "next/server";
import {
  listConsentsReadOnly,
  recordDeniedAccess,
} from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import {
  hasPermission,
  resolveSimulatedAdminRole,
  ROLE_LABELS,
} from "@/modules/admin_partnership_compliance_system_management/lib/rbac";

export async function GET(req: Request) {
  const roleCode = resolveSimulatedAdminRole(req);
  if (!hasPermission(roleCode, "CONSENT_READ")) {
    const correlationId = await recordDeniedAccess({
      roleCode,
      permission: "CONSENT_READ",
      targetEntity: "UserConsent",
    });
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "FORBIDDEN",
        correlationId,
        requiredPermission: "CONSENT_READ",
        message: `Akses ditolak (403). Peran ${ROLE_LABELS[roleCode]} tidak memiliki permission CONSENT_READ.`,
      },
      { status: 403 }
    );
  }
  const data = await listConsentsReadOnly();
  return NextResponse.json({ ok: true, ...data });
}
