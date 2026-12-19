import { NextResponse } from "next/server";
import { toAdminJsonResponse } from "@/modules/admin_partnership_compliance_system_management/api/admin";
import { updatePolicyVersionStatus } from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import { resolveSimulatedAdminRole } from "@/modules/admin_partnership_compliance_system_management/lib/rbac";
import { generateCorrelationId } from "@/modules/admin_partnership_compliance_system_management/lib/security";
import { updatePolicyVersionStatusSchema } from "@/modules/admin_partnership_compliance_system_management/schemas/admin";

export async function POST(
  req: Request,
  context: { params: Promise<{ versionId: string }> }
) {
  const actorRole = resolveSimulatedAdminRole(req);
  const { versionId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = updatePolicyVersionStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_ERROR",
        correlationId: generateCorrelationId(),
        message: "Aksi status dokumen tidak valid.",
      },
      { status: 400 }
    );
  }
  const result = await updatePolicyVersionStatus({
    actorRole,
    versionId,
    action: parsed.data.action,
  });
  return toAdminJsonResponse(result);
}
