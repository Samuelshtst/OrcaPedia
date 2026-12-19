import { NextResponse } from "next/server";
import {
  getMonitoringAndConfigs,
  recordDeniedAccess,
} from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import {
  hasPermission,
  resolveSimulatedAdminRole,
  ROLE_LABELS,
} from "@/modules/admin_partnership_compliance_system_management/lib/rbac";

export async function GET(req: Request) {
  const roleCode = resolveSimulatedAdminRole(req);
  const canRead =
    hasPermission(roleCode, "MONITORING_READ") ||
    hasPermission(roleCode, "SYSTEM_CONFIG_READ");
  if (!canRead) {
    const correlationId = await recordDeniedAccess({
      roleCode,
      permission: "MONITORING_READ",
      targetEntity: "SystemMonitoring",
    });
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "FORBIDDEN",
        correlationId,
        requiredPermission: "MONITORING_READ",
        message: `Akses ditolak (403). Peran ${ROLE_LABELS[roleCode]} tidak memiliki permission MONITORING_READ.`,
      },
      { status: 403 }
    );
  }
  const data = await getMonitoringAndConfigs();
  return NextResponse.json({ ok: true, ...data });
}
