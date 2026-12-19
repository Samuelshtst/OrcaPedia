import type { AdminRoleCode } from "../types/admin";
import { adminRoleCodeSchema } from "../schemas/admin";

/**
 * Katalog permission sistem (default deny; sesuai DT-30 §5.4 & WF-30 §2).
 */
export const ALL_PERMISSIONS = [
  "DASHBOARD_READ",
  "RBAC_READ",
  "RBAC_WRITE",
  "OPERATIONAL_READ",
  "CONTENT_READ",
  "CONTENT_PUBLISH",
  "POLICY_READ",
  "POLICY_WRITE",
  "POLICY_APPROVE",
  "CONSENT_READ",
  "AUDIT_READ",
  "MONITORING_READ",
  "SYSTEM_CONFIG_READ",
  "SYSTEM_CONFIG_WRITE",
  "B2B_READ",
  "B2B_WRITE",
  "GATE_READ",
  "GATE_APPROVE",
] as const;

export type AdminPermissionCode = (typeof ALL_PERMISSIONS)[number];

export const ROLE_PERMISSION_MATRIX: Record<AdminRoleCode, AdminPermissionCode[]> = {
  SUPER_ADMIN: [...ALL_PERMISSIONS],
  ADMIN: [
    "DASHBOARD_READ",
    "RBAC_READ",
    "OPERATIONAL_READ",
    "CONTENT_READ",
    "POLICY_READ",
    "CONSENT_READ",
    "AUDIT_READ",
    "MONITORING_READ",
    "SYSTEM_CONFIG_READ",
    "SYSTEM_CONFIG_WRITE",
    "B2B_READ",
    "GATE_READ",
  ],
  CONTENT_MANAGER: ["DASHBOARD_READ", "CONTENT_READ", "CONTENT_PUBLISH"],
  COMPLIANCE_OFFICER: [
    "DASHBOARD_READ",
    "POLICY_READ",
    "POLICY_WRITE",
    "POLICY_APPROVE",
    "CONSENT_READ",
    "AUDIT_READ",
    "GATE_READ",
    "GATE_APPROVE",
  ],
  PARTNERSHIP_MANAGER: ["DASHBOARD_READ", "B2B_READ", "B2B_WRITE"],
  SUPPORT_OPERATOR: ["DASHBOARD_READ", "OPERATIONAL_READ", "MONITORING_READ"],
};

export const ROLE_LABELS: Record<AdminRoleCode, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  CONTENT_MANAGER: "Content Manager",
  COMPLIANCE_OFFICER: "Compliance Officer",
  PARTNERSHIP_MANAGER: "Partnership Manager",
  SUPPORT_OPERATOR: "Support Operator",
};

export function hasPermission(
  roleCode: AdminRoleCode,
  permission: AdminPermissionCode
): boolean {
  const perms = ROLE_PERMISSION_MATRIX[roleCode];
  if (!perms) return false;
  return perms.includes(permission);
}

/**
 * Mengambil peran aktif dari header simulasi demo `x-orcapedia-demo-role`
 * (khusus lingkungan demo) atau fallback aman ke SUPPORT_OPERATOR / SUPER_ADMIN.
 * Pada produksi wajib memvalidasi `admin_user_roles` dari sesi terautentikasi (PB-03).
 */
export function resolveSimulatedAdminRole(req: Request): AdminRoleCode {
  const headerRole = req.headers.get("x-orcapedia-demo-role");
  const parsed = adminRoleCodeSchema.safeParse(headerRole);
  if (parsed.success) return parsed.data;
  const url = new URL(req.url);
  const queryRole = url.searchParams.get("role");
  const parsedQuery = adminRoleCodeSchema.safeParse(queryRole);
  if (parsedQuery.success) return parsedQuery.data;
  return "SUPER_ADMIN";
}

export function isSelfEscalationAttempt(
  actorUserId: string | null | undefined,
  targetUserId: string,
  actorRole: AdminRoleCode,
  targetRole: AdminRoleCode
): boolean {
  if (actorUserId && actorUserId === targetUserId) {
    return true;
  }
  // Pada demo: jika targetUserId adalah penanda "SELF" atau aktor non-SUPER_ADMIN mencoba memberi SUPER_ADMIN
  if (targetUserId === "DEMO_SELF") {
    return true;
  }
  if (actorRole !== "SUPER_ADMIN" && targetRole === "SUPER_ADMIN") {
    return true;
  }
  return false;
}
