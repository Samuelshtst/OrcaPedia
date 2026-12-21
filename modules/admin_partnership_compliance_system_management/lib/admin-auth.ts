import type { AdminRoleCode } from "../types/admin";
import { getCurrentSession } from "@/shared/lib/auth";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { resolveSimulatedAdminRole } from "./rbac";

export type AdminAuthResult =
  | { ok: true; roleCode: AdminRoleCode; userId: string | null }
  | { ok: false; status: 401 | 403; message: string };

export function mapUserRoleToAdminRoleCode(role: string | null | undefined): AdminRoleCode | null {
  switch (role?.toUpperCase()) {
    case "ADMIN":
      return "SUPER_ADMIN";
    case "CONTENT_MANAGER":
      return "CONTENT_MANAGER";
    case "REVIEWER":
      return "COMPLIANCE_OFFICER";
    case "PAYMENT_OPS":
      return "SUPPORT_OPERATOR";
    default:
      return null;
  }
}

/**
 * Menyelesaikan peran admin untuk seluruh API route `/api/admin/**`.
 * - Mode `prototype`: menggunakan `resolveSimulatedAdminRole(req)` agar QA dapat berpindah peran.
 * - Mode `live_like_demo` (default): wajib menggunakan sesi terautentikasi (`getCurrentSession()`)
 *   dan menolak pengunjung anonim (401) atau akun non-staf (403).
 */
export async function resolveAdminRoleForRequest(req: Request): Promise<AdminAuthResult> {
  if (isPrototypeMode()) {
    return { ok: true, roleCode: resolveSimulatedAdminRole(req), userId: null };
  }

  const ctx = await getCurrentSession();
  if (!ctx) {
    return {
      ok: false,
      status: 401,
      message: "Silakan masuk dengan akun staf untuk mengakses Konsol Admin.",
    };
  }

  const mappedRole = mapUserRoleToAdminRoleCode(ctx.user.role);
  if (!mappedRole) {
    return {
      ok: false,
      status: 403,
      message: "Akun Anda tidak memiliki izin akses Konsol Admin.",
    };
  }

  return {
    ok: true,
    roleCode: mappedRole,
    userId: ctx.user.id,
  };
}
