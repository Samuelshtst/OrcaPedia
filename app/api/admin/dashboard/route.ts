import { NextResponse } from "next/server";
import { getAdminDashboard } from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import { resolveSimulatedAdminRole } from "@/modules/admin_partnership_compliance_system_management/lib/rbac";

export async function GET(req: Request) {
  const roleCode = resolveSimulatedAdminRole(req);
  const data = await getAdminDashboard(roleCode);
  return NextResponse.json(data);
}
