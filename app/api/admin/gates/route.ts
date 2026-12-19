import { NextResponse } from "next/server";
import {
  listComplianceGates,
  recordDeniedAccess,
} from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import {
  hasPermission,
  resolveSimulatedAdminRole,
  ROLE_LABELS,
} from "@/modules/admin_partnership_compliance_system_management/lib/rbac";

export async function GET(req: Request) {
  const roleCode = resolveSimulatedAdminRole(req);
  if (!hasPermission(roleCode, "GATE_READ")) {
    const correlationId = await recordDeniedAccess({
      roleCode,
      permission: "GATE_READ",
      targetEntity: "ComplianceGate",
    });
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "FORBIDDEN",
        correlationId,
        requiredPermission: "GATE_READ",
        message: `Akses ditolak (403). Peran ${ROLE_LABELS[roleCode]} tidak memiliki permission GATE_READ.`,
      },
      { status: 403 }
    );
  }
  const gates = await listComplianceGates();
  return NextResponse.json({ ok: true, gates });
}
