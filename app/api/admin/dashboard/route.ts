import { NextResponse } from "next/server";
import { getAdminDashboard } from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import { resolveAdminRoleForRequest } from "@/modules/admin_partnership_compliance_system_management/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await resolveAdminRoleForRequest(req);
  if (!auth.ok) return NextResponse.json({ ok: false, message: auth.message }, { status: auth.status });
  const roleCode = auth.roleCode;
  const data = await getAdminDashboard(roleCode);
  return NextResponse.json(data);
}
