"use client";

import {
  Activity,
  FileCheck2,
  Handshake,
  KeyRound,
  LayoutDashboard,
  Layers,
  Lock,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import type { AdminMenuKey, AdminRoleCode } from "../types/admin";
import { hasPermission, type AdminPermissionCode } from "../lib/rbac";

export interface AdminNavItem {
  key: AdminMenuKey;
  label: string;
  requiredPermission: AdminPermissionCode;
  icon: typeof LayoutDashboard;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { key: "dashboard", label: "Dasbor", requiredPermission: "DASHBOARD_READ", icon: LayoutDashboard },
  { key: "rbac", label: "Akses & Role", requiredPermission: "RBAC_READ", icon: KeyRound },
  { key: "operational", label: "Operasional (baca)", requiredPermission: "OPERATIONAL_READ", icon: Layers },
  { key: "policies", label: "Kebijakan & Disclaimer", requiredPermission: "POLICY_READ", icon: FileCheck2 },
  { key: "audit", label: "Audit Log", requiredPermission: "AUDIT_READ", icon: ScrollText },
  { key: "monitoring", label: "Monitoring & Konfigurasi", requiredPermission: "MONITORING_READ", icon: Activity },
  { key: "b2b", label: "Kemitraan B2B", requiredPermission: "B2B_READ", icon: Handshake },
  { key: "gate", label: "Compliance Gate", requiredPermission: "GATE_READ", icon: ShieldCheck },
];

export function AdminSidebar({
  activeMenu,
  roleCode,
  onSelect,
}: {
  activeMenu: AdminMenuKey;
  roleCode: AdminRoleCode;
  onSelect: (key: AdminMenuKey) => void;
}) {
  return (
    <nav aria-label="Menu Konsol Admin" className="space-y-1">
      {ADMIN_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const allowed = hasPermission(roleCode, item.requiredPermission);
        const isActive = activeMenu === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.key)}
            className={`w-full min-h-[48px] flex items-center justify-between gap-2 rounded-xl px-3.5 text-left text-sm font-semibold transition-colors ${
              isActive
                ? "bg-[#0F172A] text-white"
                : allowed
                  ? "text-[#0F172A] hover:bg-slate-100"
                  : "text-slate-400 hover:bg-slate-50"
            }`}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span className="truncate">{item.label}</span>
            </span>
            {!allowed && (
              <Lock
                className={`h-3.5 w-3.5 shrink-0 ${isActive ? "text-amber-300" : "text-slate-400"}`}
                strokeWidth={2}
                aria-label="Di luar peran Anda"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
