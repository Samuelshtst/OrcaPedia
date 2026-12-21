import { NextResponse } from "next/server";
import { toAdminJsonResponse } from "@/modules/admin_partnership_compliance_system_management/api/admin";
import { attemptActivateComplianceGate } from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import { resolveAdminRoleForRequest } from "@/modules/admin_partnership_compliance_system_management/lib/admin-auth";
import { generateCorrelationId } from "@/modules/admin_partnership_compliance_system_management/lib/security";
import { activateGateSchema } from "@/modules/admin_partnership_compliance_system_management/schemas/admin";

export async function POST(req: Request) {
  const auth = await resolveAdminRoleForRequest(req);
  if (!auth.ok) return NextResponse.json({ ok: false, message: auth.message }, { status: auth.status });
  const actorRole = auth.roleCode;
  const body = await req.json().catch(() => null);
  const parsed = activateGateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_ERROR",
        correlationId: generateCorrelationId(),
        message: "Kode gate wajib diisi.",
      },
      { status: 400 }
    );
  }
  const result = await attemptActivateComplianceGate({
    actorRole,
    gateCode: parsed.data.gateCode,
  });
  return toAdminJsonResponse(result);
}
