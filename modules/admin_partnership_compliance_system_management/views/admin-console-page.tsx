"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Menu, ShieldAlert, X } from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { useAuthSession } from "@/shared/lib/use-auth-status";
import type {
  AdminDashboardDTO,
  AdminMenuKey,
  AdminRoleCode,
  AdminRoleSummaryDTO,
  AdminUserRoleAssignmentDTO,
  AuditLogItemDTO,
  B2bOverviewDTO,
  ComplianceGateDTO,
  ConsentRecordReadOnlyDTO,
  OperationalSummaryDTO,
  PolicyDocumentDTO,
  ServiceHealthItemDTO,
  SystemConfigVersionDTO,
} from "../types/admin";
import { ROLE_LABELS } from "../lib/rbac";
import {
  AccessDeniedCard,
  AuditDetailDrawer,
  GrantRoleModal,
  RejectionModal,
} from "../components/admin-modals";
import { ADMIN_NAV_ITEMS, AdminSidebar } from "../components/admin-sidebar";
import { SectionDashboard } from "../components/section-dashboard";
import { SectionRbac } from "../components/section-rbac";
import { SectionOperational } from "../components/section-operational";
import { SectionPolicies } from "../components/section-policies";
import { SectionAudit } from "../components/section-audit";
import { SectionMonitoringConfig } from "../components/section-monitoring-config";
import { SectionB2b } from "../components/section-b2b";
import { SectionGate } from "../components/section-gate";

type ToastState = { message: string; ref?: string; tone: "success" | "warning" } | null;

type ForbiddenState = { permission: string; correlationId?: string } | null;

function mapSessionRoleToAdmin(role: string | null | undefined): AdminRoleCode {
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
      return "SUPPORT_OPERATOR";
  }
}

export function AdminConsolePage({
  initialSessionRole = null,
}: {
  initialSessionRole?: string | null;
} = {}) {
  const isPrototype = isPrototypeMode();
  const auth = useAuthSession();
  const [roleCode, setRoleCode] = useState<AdminRoleCode>(() =>
    initialSessionRole ? mapSessionRoleToAdmin(initialSessionRole) : "SUPER_ADMIN"
  );
  const [activeMenu, setActiveMenu] = useState<AdminMenuKey>("dashboard");
  const [b2bActive, setB2bActive] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isPrototype && auth.isStaff && auth.user?.role) {
      setRoleCode(mapSessionRoleToAdmin(auth.user.role));
    }
  }, [isPrototype, auth.isStaff, auth.user?.role]);

  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState<ForbiddenState>(null);

  const [dashboard, setDashboard] = useState<AdminDashboardDTO | null>(null);
  const [rbac, setRbac] = useState<{
    dataSource: "DATABASE" | "DEMO_FALLBACK";
    roles: AdminRoleSummaryDTO[];
    assignments: AdminUserRoleAssignmentDTO[];
    staffCandidates: { id: string; fullName: string; maskedContact: string }[];
  } | null>(null);
  const [operational, setOperational] = useState<OperationalSummaryDTO | null>(null);
  const [policies, setPolicies] = useState<{
    dataSource: "DATABASE" | "DEMO_FALLBACK";
    documents: PolicyDocumentDTO[];
    consents: ConsentRecordReadOnlyDTO[];
  } | null>(null);
  const [audit, setAudit] = useState<{
    dataSource: "DATABASE" | "DEMO_FALLBACK";
    logs: AuditLogItemDTO[];
  } | null>(null);
  const [auditQuery, setAuditQuery] = useState("");
  const [auditFilter, setAuditFilter] = useState("ALL");
  const [monitoring, setMonitoring] = useState<{
    dataSource: "DATABASE" | "DEMO_FALLBACK";
    services: ServiceHealthItemDTO[];
    configs: SystemConfigVersionDTO[];
  } | null>(null);
  const [b2b, setB2b] = useState<B2bOverviewDTO | null>(null);
  const [gates, setGates] = useState<ComplianceGateDTO[] | null>(null);

  const [grantModalOpen, setGrantModalOpen] = useState(false);
  const [grantSubmitting, setGrantSubmitting] = useState(false);
  const [selectedAudit, setSelectedAudit] = useState<AuditLogItemDTO | null>(null);
  const [rejection, setRejection] = useState<{
    title: string;
    message: string;
    reasonCode: string;
    correlationId: string;
  } | null>(null);
  const [toast, setToast] = useState<ToastState>(null);

  const showToast = useCallback(
    (message: string, ref?: string, tone: "success" | "warning" = "success") => {
      setToast({ message, ref, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 5000);
    },
    []
  );

  const headersForRole = useCallback(
    (role: AdminRoleCode) => ({
      "Content-Type": "application/json",
      "x-orcapedia-demo-role": role,
    }),
    []
  );

  const loadCurrentSection = useCallback(
    async (menu: AdminMenuKey, role: AdminRoleCode) => {
      setLoading(true);
      setForbidden(null);
      const headers = { "x-orcapedia-demo-role": role };

      try {
        if (menu === "dashboard") {
          const res = await fetch(`/api/admin/dashboard?role=${role}`, { headers });
          const json = await res.json();
          setDashboard(json);
        } else if (menu === "rbac") {
          const res = await fetch(`/api/admin/rbac/roles?role=${role}`, { headers });
          const json = await res.json();
          if (res.status === 403) {
            setForbidden({ permission: json.requiredPermission ?? "RBAC_READ", correlationId: json.correlationId });
          } else {
            setRbac(json);
          }
        } else if (menu === "operational") {
          const res = await fetch(`/api/admin/operational?role=${role}`, { headers });
          const json = await res.json();
          if (res.status === 403) {
            setForbidden({ permission: json.requiredPermission ?? "OPERATIONAL_READ", correlationId: json.correlationId });
          } else {
            setOperational(json);
          }
        } else if (menu === "policies") {
          const [polRes, conRes] = await Promise.all([
            fetch(`/api/admin/policies?role=${role}`, { headers }),
            fetch(`/api/admin/consents?role=${role}`, { headers }),
          ]);
          const polJson = await polRes.json();
          if (polRes.status === 403) {
            setForbidden({ permission: polJson.requiredPermission ?? "POLICY_READ", correlationId: polJson.correlationId });
          } else {
            const conJson = conRes.ok ? await conRes.json() : { consents: [] };
            setPolicies({
              dataSource: polJson.dataSource,
              documents: polJson.documents ?? [],
              consents: conJson.consents ?? [],
            });
          }
        } else if (menu === "audit") {
          const params = new URLSearchParams({
            role,
            result: auditFilter,
            ...(auditQuery ? { q: auditQuery } : {}),
          });
          const res = await fetch(`/api/admin/audit?${params.toString()}`, { headers });
          const json = await res.json();
          if (res.status === 403) {
            setForbidden({ permission: json.requiredPermission ?? "AUDIT_READ", correlationId: json.correlationId });
          } else {
            setAudit({ dataSource: json.dataSource, logs: json.logs ?? [] });
          }
        } else if (menu === "monitoring") {
          const res = await fetch(`/api/admin/monitoring-config?role=${role}`, { headers });
          const json = await res.json();
          if (res.status === 403) {
            setForbidden({ permission: json.requiredPermission ?? "MONITORING_READ", correlationId: json.correlationId });
          } else {
            setMonitoring({
              dataSource: json.dataSource,
              services: json.services ?? [],
              configs: json.configs ?? [],
            });
          }
        } else if (menu === "b2b") {
          const res = await fetch(`/api/admin/b2b?role=${role}&b2bActive=${String(b2bActive)}`, { headers });
          const json = await res.json();
          if (res.status === 403) {
            setForbidden({ permission: json.requiredPermission ?? "B2B_READ", correlationId: json.correlationId });
          } else {
            setB2b(json);
          }
        } else if (menu === "gate") {
          const res = await fetch(`/api/admin/gates?role=${role}`, { headers });
          const json = await res.json();
          if (res.status === 403) {
            setForbidden({ permission: json.requiredPermission ?? "GATE_READ", correlationId: json.correlationId });
          } else {
            setGates(json.gates ?? []);
          }
        }
      } catch {
        showToast("Gagal memuat data konsol. Silakan coba lagi.", undefined, "warning");
      } finally {
        setLoading(false);
      }
    },
    [auditFilter, auditQuery, b2bActive, showToast]
  );

  useEffect(() => {
    if (!isPrototype && (auth.loading || !auth.isStaff)) return;
    void loadCurrentSection(activeMenu, roleCode);
  }, [activeMenu, roleCode, loadCurrentSection, isPrototype, auth.loading, auth.isStaff]);

  async function handleGrantRole(payload: {
    targetUserId: string;
    roleCode: AdminRoleCode;
    grantReason: string;
  }) {
    setGrantSubmitting(true);
    try {
      const res = await fetch("/api/admin/rbac/assignments", {
        method: "POST",
        headers: headersForRole(roleCode),
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      setGrantModalOpen(false);
      if (!res.ok) {
        setRejection({
          title:
            json.reasonCode === "SELF_ESCALATION_BLOCKED"
              ? "Eskalasi diri ditolak"
              : "Penugasan role ditolak",
          message: json.message,
          reasonCode: json.reasonCode ?? "FORBIDDEN",
          correlationId: json.correlationId ?? "—",
        });
      } else {
        showToast(json.message, json.correlationId);
        void loadCurrentSection("rbac", roleCode);
      }
    } finally {
      setGrantSubmitting(false);
    }
  }

  async function handleRevokeRole(assignmentId: string) {
    const res = await fetch(`/api/admin/rbac/assignments/${assignmentId}/revoke`, {
      method: "POST",
      headers: headersForRole(roleCode),
      body: JSON.stringify({ revokeReason: "Dicabut melalui konsol admin." }),
    });
    const json = await res.json();
    if (!res.ok) {
      setRejection({
        title: "Pencabutan role ditolak",
        message: json.message,
        reasonCode: json.reasonCode ?? "FORBIDDEN",
        correlationId: json.correlationId ?? "—",
      });
    } else {
      showToast(json.message, json.correlationId);
      void loadCurrentSection("rbac", roleCode);
    }
  }

  async function handleOperationalGuard(
    action: "PAYMENT_STATUS_OVERRIDE" | "AVAILABILITY_FORCE_PUBLISH" | "QUOTA_FORWARD_PB20",
    targetId: string
  ) {
    const res = await fetch("/api/admin/operational/guard", {
      method: "POST",
      headers: headersForRole(roleCode),
      body: JSON.stringify({ action, targetId }),
    });
    const json = await res.json();
    if (!res.ok) {
      setRejection({
        title:
          json.reasonCode === "PAYMENT_STATUS_NOT_OVERRIDABLE"
            ? "Override pembayaran ditolak"
            : "Publikasi tanpa bukti ditolak",
        message: json.message,
        reasonCode: json.reasonCode ?? "DENIED",
        correlationId: json.correlationId ?? "—",
      });
    } else {
      showToast(json.message, json.correlationId);
    }
  }

  async function handleCreatePolicyDraft(
    docId: string,
    versionCode: string,
    contentReference: string
  ) {
    const res = await fetch(`/api/admin/policies/${docId}/versions`, {
      method: "POST",
      headers: headersForRole(roleCode),
      body: JSON.stringify({ versionCode, contentReference }),
    });
    const json = await res.json();
    if (!res.ok) {
      setRejection({
        title: "Pembuatan draf ditolak",
        message: json.message,
        reasonCode: json.reasonCode ?? "VALIDATION_ERROR",
        correlationId: json.correlationId ?? "—",
      });
    } else {
      showToast(json.message, json.correlationId);
      void loadCurrentSection("policies", roleCode);
    }
  }

  async function handleUpdatePolicyStatus(
    versionId: string,
    action: "SUBMIT_REVIEW" | "APPROVE_PUBLISH"
  ) {
    const res = await fetch(`/api/admin/policies/versions/${versionId}/status`, {
      method: "POST",
      headers: headersForRole(roleCode),
      body: JSON.stringify({ action }),
    });
    const json = await res.json();
    if (!res.ok) {
      setRejection({
        title: "Perubahan status kebijakan ditolak",
        message: json.message,
        reasonCode: json.reasonCode ?? "FORBIDDEN",
        correlationId: json.correlationId ?? "—",
      });
    } else {
      showToast(json.message, json.correlationId);
      void loadCurrentSection("policies", roleCode);
    }
  }

  async function handleSaveConfigDraft(key: string, env: string, jsonText: string) {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(jsonText) as Record<string, unknown>;
    } catch {
      showToast("Format JSON tidak valid. Periksa sintaks sebelum menyimpan.", undefined, "warning");
      return;
    }

    const res = await fetch("/api/admin/monitoring-config/versions", {
      method: "POST",
      headers: headersForRole(roleCode),
      body: JSON.stringify({
        configurationKey: key,
        environmentCode: env,
        valueJson: parsed,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setRejection({
        title:
          json.reasonCode === "CONFIG_SECRET_REJECTED"
            ? "Konfigurasi berisi rahasia ditolak"
            : "Penyimpanan konfigurasi ditolak",
        message: json.message,
        reasonCode: json.reasonCode ?? "CONFIG_SECRET_REJECTED",
        correlationId: json.correlationId ?? "—",
      });
    } else {
      showToast(json.message, json.correlationId);
      void loadCurrentSection("monitoring", roleCode);
    }
  }

  async function handleActivateConfig(id: string) {
    const res = await fetch(`/api/admin/monitoring-config/versions/${id}/activate`, {
      method: "POST",
      headers: headersForRole(roleCode),
    });
    const json = await res.json();
    if (!res.ok) {
      setRejection({
        title: "Aktivasi konfigurasi ditolak",
        message: json.message,
        reasonCode: json.reasonCode ?? "FORBIDDEN",
        correlationId: json.correlationId ?? "—",
      });
    } else {
      showToast(json.message, json.correlationId);
      void loadCurrentSection("monitoring", roleCode);
    }
  }

  async function handleActivateGate(gateCode: string) {
    const res = await fetch("/api/admin/gates/activate", {
      method: "POST",
      headers: headersForRole(roleCode),
      body: JSON.stringify({ gateCode }),
    });
    const json = await res.json();
    if (!res.ok) {
      setRejection({
        title: "Aktivasi compliance gate ditolak",
        message: json.message,
        reasonCode: json.reasonCode ?? "COMPLIANCE_PREREQUISITE_MISSING",
        correlationId: json.correlationId ?? "—",
      });
    } else {
      showToast(json.message, json.correlationId);
    }
  }

  const activeNav = ADMIN_NAV_ITEMS.find((i) => i.key === activeMenu);

  if (!isPrototype && auth.loading && !initialSessionRole) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F9FAFB] text-[#0F172A]">
        <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
          <div className="mx-auto flex min-h-16 max-w-6xl items-center px-4 py-1.5">
            <BrandLogo />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10" aria-busy="true">
          <div className="h-10 w-64 animate-pulse rounded-xl bg-[#E2E8F0]" />
          <div className="mt-6 h-64 animate-pulse rounded-2xl bg-[#E2E8F0]" />
        </main>
        <ComplianceFooter />
      </div>
    );
  }

  if (!isPrototype && !auth.loading && !auth.isStaff) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F9FAFB] text-[#0F172A]">
        <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
          <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 py-1.5">
            <BrandLogo />
            <Link
              href={auth.authenticated ? "/dashboard" : "/masuk"}
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E]"
            >
              {auth.authenticated ? "Ke Dashboard" : "Masuk"}
            </Link>
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-12">
          <div className="w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#F59E0B]/15 text-[#92400E]">
              <ShieldAlert className="h-6 w-6" strokeWidth={2} />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-bold text-[#0F172A]">
              Akses Konsol Admin Terbatas
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              {auth.authenticated
                ? "Akun Anda tidak memiliki peran staf atau administrator untuk membuka Konsol Admin."
                : "Silakan masuk menggunakan akun administrator atau staf untuk mengakses Konsol Admin."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/masuk"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                Masuk
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
              >
                Kembali ke Dashboard
              </Link>
            </div>
          </div>
        </main>
        <ComplianceFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F9FAFB] text-[#0F172A]">
      {/* Banner LINGKUNGAN DEMO permanen */}
      <DemoBanner
        maxWidth="7xl"
        label="LINGKUNGAN DEMO"
        description="Konsol admin simulasi. Semua nama, data, dan peristiwa fiktif; tidak ada perubahan nyata pada layanan produksi."
      />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 py-1.5">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo />
            <span className="hidden sm:inline-flex items-center rounded-full bg-[#0F172A]/5 border border-[#E2E8F0] px-2.5 py-0.5 font-heading text-xs font-semibold text-[#0F172A]">
              Konsol Admin
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {isPrototype ? (
              <>
                <label htmlFor="admin-sim-b2b-desktop" className="hidden md:inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] cursor-pointer">
                  <input
                    id="admin-sim-b2b-desktop"
                    name="b2bActiveDesktop"
                    type="checkbox"
                    checked={b2bActive}
                    onChange={(e) => setB2bActive(e.target.checked)}
                    className="h-4 w-4 accent-[#0D9488]"
                  />
                  Fase B2B aktif (sim)
                </label>

                <select
                  id="admin-sim-role-select"
                  name="simulatedRoleCode"
                  aria-label="Pemilih peran simulasi"
                  value={roleCode}
                  onChange={(e) => setRoleCode(e.target.value as AdminRoleCode)}
                  className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs sm:text-sm font-semibold text-[#0F172A]"
                >
                  {(Object.keys(ROLE_LABELS) as AdminRoleCode[]).map((code) => (
                    <option key={code} value={code}>
                      {ROLE_LABELS[code]}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <span className="inline-flex min-h-10 items-center rounded-full border border-[#0D9488]/30 bg-[#0D9488]/10 px-3.5 text-xs font-semibold text-[#0D9488]">
                {ROLE_LABELS[roleCode]}
              </span>
            )}

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden flex h-12 w-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" strokeWidth={2} /> : <Menu className="h-5 w-5" strokeWidth={2} />}
            </button>
          </div>
        </div>

        {/* Menu mobile */}
        {mobileMenuOpen && (
          <div className="lg:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[#E2E8F0] bg-white px-4 py-3 space-y-3">
            {isPrototype && (
            <label htmlFor="admin-sim-b2b-mobile" className="flex min-h-[48px] items-center gap-2 rounded-xl border border-[#CBD5E1] bg-slate-50 px-3 text-xs font-semibold text-[#0F172A]">
              <input
                id="admin-sim-b2b-mobile"
                name="b2bActiveMobile"
                type="checkbox"
                checked={b2bActive}
                onChange={(e) => setB2bActive(e.target.checked)}
                className="h-4 w-4 accent-[#0D9488]"
              />
              Fase B2B aktif (sim)
            </label>
            )}
            <AdminSidebar
              activeMenu={activeMenu}
              roleCode={roleCode}
              onSelect={(k) => {
                setActiveMenu(k);
                setMobileMenuOpen(false);
              }}
            />
          </div>
        )}
      </header>

      {/* Main Layout */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-6 items-start">
          {/* Sidebar Desktop */}
          <aside className="hidden lg:block sticky top-22 rounded-2xl border border-[#E2E8F0] bg-white p-3">
            <AdminSidebar
              activeMenu={activeMenu}
              roleCode={roleCode}
              onSelect={(k) => setActiveMenu(k)}
            />
          </aside>

          {/* Content Area */}
          <div className="min-w-0">
            {loading ? (
              <div className="space-y-4" aria-busy="true">
                <div className="h-8 w-56 animate-pulse rounded-xl bg-slate-200" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200" />
                  ))}
                </div>
                <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
              </div>
            ) : forbidden ? (
              <AccessDeniedCard
                roleCode={roleCode}
                permission={forbidden.permission || activeNav?.requiredPermission || "UNKNOWN"}
                correlationId={forbidden.correlationId}
              />
            ) : activeMenu === "dashboard" && dashboard ? (
              <SectionDashboard
                data={dashboard}
                roleCode={roleCode}
                onNavigate={(k) => setActiveMenu(k)}
                onInspectAudit={(entry) => setSelectedAudit(entry)}
              />
            ) : activeMenu === "rbac" && rbac ? (
              <SectionRbac
                roleCode={roleCode}
                dataSource={rbac.dataSource}
                roles={rbac.roles}
                assignments={rbac.assignments}
                onOpenGrant={() => setGrantModalOpen(true)}
                onRevoke={handleRevokeRole}
              />
            ) : activeMenu === "operational" && operational ? (
              <SectionOperational
                data={operational}
                onGuardAction={handleOperationalGuard}
              />
            ) : activeMenu === "policies" && policies ? (
              <SectionPolicies
                roleCode={roleCode}
                dataSource={policies.dataSource}
                documents={policies.documents}
                consents={policies.consents}
                onCreateDraft={handleCreatePolicyDraft}
                onUpdateStatus={handleUpdatePolicyStatus}
              />
            ) : activeMenu === "audit" && audit ? (
              <SectionAudit
                dataSource={audit.dataSource}
                logs={audit.logs}
                searchQuery={auditQuery}
                resultFilter={auditFilter}
                onSearchChange={setAuditQuery}
                onFilterChange={setAuditFilter}
                onSelectEntry={(entry) => setSelectedAudit(entry)}
              />
            ) : activeMenu === "monitoring" && monitoring ? (
              <SectionMonitoringConfig
                roleCode={roleCode}
                dataSource={monitoring.dataSource}
                services={monitoring.services}
                configs={monitoring.configs}
                onSaveDraft={handleSaveConfigDraft}
                onActivate={handleActivateConfig}
              />
            ) : activeMenu === "b2b" && b2b ? (
              <SectionB2b data={b2b} />
            ) : activeMenu === "gate" && gates ? (
              <SectionGate
                roleCode={roleCode}
                gates={gates}
                onAttemptActivate={handleActivateGate}
              />
            ) : null}
          </div>
        </div>
      </main>

      {/* Footer Kepatuhan */}
      <ComplianceFooter
        maxWidth="7xl"
        extraNote={
          <p>Konsol ini hanya untuk petugas berwenang; seluruh aksi tercatat.</p>
        }
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 max-w-sm rounded-2xl border px-4 py-3 text-sm font-medium shadow-xl ${
            toast.tone === "warning"
              ? "border-amber-300 bg-amber-50 text-amber-900"
              : "border-teal-300 bg-white text-[#0F172A]"
          }`}
        >
          <p>{toast.message}</p>
          {toast.ref && (
            <p className="mt-1 text-xs font-semibold text-teal-800 tabular-nums">
              Ref: {toast.ref}
            </p>
          )}
        </div>
      )}

      {/* Modals & Drawers */}
      <GrantRoleModal
        open={grantModalOpen}
        candidates={rbac?.staffCandidates ?? []}
        submitting={grantSubmitting}
        onClose={() => setGrantModalOpen(false)}
        onSubmit={handleGrantRole}
      />

      <RejectionModal
        open={Boolean(rejection)}
        title={rejection?.title ?? ""}
        message={rejection?.message ?? ""}
        reasonCode={rejection?.reasonCode ?? ""}
        correlationId={rejection?.correlationId ?? ""}
        onClose={() => setRejection(null)}
      />

      <AuditDetailDrawer
        entry={selectedAudit}
        onClose={() => setSelectedAudit(null)}
      />
    </div>
  );
}
