import { NextResponse } from "next/server";
import { toAdminJsonResponse } from "@/modules/admin_partnership_compliance_system_management/api/admin";
import { handleOperationalGuardAction } from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import { resolveAdminRoleForRequest } from "@/modules/admin_partnership_compliance_system_management/lib/admin-auth";
import { generateCorrelationId } from "@/modules/admin_partnership_compliance_system_management/lib/security";
import { operationalGuardSchema } from "@/modules/admin_partnership_compliance_system_management/schemas/admin";

export async function POST(req: Request) {
  const auth = await resolveAdminRoleForRequest(req);
  if (!auth.ok) return NextResponse.json({ ok: false, message: auth.message }, { status: auth.status });
  const actorRole = auth.roleCode;
  const body = await req.json().catch(() => null);
  const parsed = operationalGuardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_ERROR",
        correlationId: generateCorrelationId(),
        message: "Permintaan operasional tidak valid.",
      },
      { status: 400 }
    );
  }
  const result = await handleOperationalGuardAction({
    actorRole,
    action: parsed.data.action,
    targetId: parsed.data.targetId,
  });
  return toAdminJsonResponse(result);
}
