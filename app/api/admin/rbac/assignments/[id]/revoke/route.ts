import { NextResponse } from "next/server";
import { toAdminJsonResponse } from "@/modules/admin_partnership_compliance_system_management/api/admin";
import { revokeRoleAssignment } from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import { resolveAdminRoleForRequest } from "@/modules/admin_partnership_compliance_system_management/lib/admin-auth";
import { generateCorrelationId } from "@/modules/admin_partnership_compliance_system_management/lib/security";
import { revokeRoleSchema } from "@/modules/admin_partnership_compliance_system_management/schemas/admin";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await resolveAdminRoleForRequest(req);
  if (!auth.ok) return NextResponse.json({ ok: false, message: auth.message }, { status: auth.status });
  const actorRole = auth.roleCode;
  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = revokeRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_ERROR",
        correlationId: generateCorrelationId(),
        message: parsed.error.issues[0]?.message ?? "Alasan pencabutan wajib diisi.",
      },
      { status: 400 }
    );
  }
  const result = await revokeRoleAssignment({
    actorRole,
    assignmentId: id,
    revokeReason: parsed.data.revokeReason,
  });
  return toAdminJsonResponse(result);
}
