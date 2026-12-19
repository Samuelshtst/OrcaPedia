import { toAdminJsonResponse } from "@/modules/admin_partnership_compliance_system_management/api/admin";
import { activateSystemConfigVersion } from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import { resolveSimulatedAdminRole } from "@/modules/admin_partnership_compliance_system_management/lib/rbac";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actorRole = resolveSimulatedAdminRole(req);
  const { id } = await context.params;
  const result = await activateSystemConfigVersion({
    actorRole,
    configVersionId: id,
  });
  return toAdminJsonResponse(result);
}
