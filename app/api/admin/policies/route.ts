import { NextResponse } from "next/server";
import { resolveAdminRoleForRequest } from "@/modules/admin_partnership_compliance_system_management/lib/admin-auth";
import {
  listPolicyDocuments,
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
  if (!hasPermission(roleCode, "POLICY_READ")) {
    const correlationId = await recordDeniedAccess({
      roleCode,
      permission: "POLICY_READ",
      targetEntity: "PolicyDocument",
    });
    return NextResponse.json(
      {
        ok: false,
        reasonCode: "FORBIDDEN",
        correlationId,
        requiredPermission: "POLICY_READ",
        message: `Akses ditolak (403). Peran ${ROLE_LABELS[roleCode]} tidak memiliki permission POLICY_READ.`,
      },
      { status: 403 }
    );
  }
  const data = await listPolicyDocuments();
  return NextResponse.json({ ok: true, ...data });
}
