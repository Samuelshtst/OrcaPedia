import { NextResponse } from "next/server";
import { toAdminJsonResponse } from "@/modules/admin_partnership_compliance_system_management/api/admin";
import { activateSystemConfigVersion } from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import { resolveAdminRoleForRequest } from "@/modules/admin_partnership_compliance_system_management/lib/admin-auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await resolveAdminRoleForRequest(req);
  if (!auth.ok) return NextResponse.json({ ok: false, message: auth.message }, { status: auth.status });
  const actorRole = auth.roleCode;
  const { id } = await context.params;
  const result = await activateSystemConfigVersion({
    actorRole,
    configVersionId: id,
  });
  return toAdminJsonResponse(result);
}
