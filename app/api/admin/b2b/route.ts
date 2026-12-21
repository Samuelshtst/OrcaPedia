import { NextResponse } from "next/server";
import { resolveAdminRoleForRequest } from "@/modules/admin_partnership_compliance_system_management/lib/admin-auth";
import {
  getB2bOverview,
  recordDeniedAccess,
} from "@/modules/admin_partnership_compliance_system_management/lib/admin-service";
import {
  hasPermission,
  ROLE_LABELS,
} from "@/modules/admin_partnership_compliance_system_management/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await resolveAdminRoleForRequest(req);
  if (!auth.ok) return NextResponse.json({ ok: false, message: auth.message }, { status: auth.status });
  const roleCode = auth.roleCode;
  if (!hasPermission(roleCode, "B2B_READ")) {
    const correlationId = await recordDeniedAccess({
      roleCode,
      permission: "B2B_READ",
      targetEntity: "B2bPartner",
    });
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "FORBIDDEN",
        correlationId,
        requiredPermission: "B2B_READ",
        message: `Akses ditolak (403). Peran ${ROLE_LABELS[roleCode]} tidak memiliki permission B2B_READ.`,
      },
      { status: 403 }
    );
  }
  const url = new URL(req.url);
  const b2bActive = url.searchParams.get("b2bActive") === "true";
  const data = await getB2bOverview(b2bActive);
  return NextResponse.json({ ok: true, ...data });
}
