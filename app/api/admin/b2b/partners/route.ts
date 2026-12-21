import { NextResponse } from "next/server";
import { toAdminJsonResponse } from "@/modules/admin_partnership_compliance_system_management/api/admin";
import { createB2bPartner } from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import { resolveAdminRoleForRequest } from "@/modules/admin_partnership_compliance_system_management/lib/admin-auth";
import { generateCorrelationId } from "@/modules/admin_partnership_compliance_system_management/lib/security";
import { createB2bPartnerSchema } from "@/modules/admin_partnership_compliance_system_management/schemas/admin";

export async function POST(req: Request) {
  const auth = await resolveAdminRoleForRequest(req);
  if (!auth.ok) return NextResponse.json({ ok: false, message: auth.message }, { status: auth.status });
  const actorRole = auth.roleCode;
  const body = await req.json().catch(() => null);
  const parsed = createB2bPartnerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "VALIDATION_ERROR",
        correlationId: generateCorrelationId(),
        message: parsed.error.issues[0]?.message ?? "Data mitra B2B tidak valid.",
      },
      { status: 400 }
    );
  }
  const result = await createB2bPartner({
    actorRole,
    moduleEnabled: Boolean(body?.moduleEnabled),
    ...parsed.data,
  });
  return toAdminJsonResponse(result);
}
