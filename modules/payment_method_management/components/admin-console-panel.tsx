"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CircleDashed,
  History,
  Info,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import type {
  AdminRole,
  PaymentMethod,
  PaymentMethodLifecycleStatus,
  PaymentMethodStore,
  ProviderEnvironment,
} from "../types/payment-method";
import {
  type AdminMutationType,
  evaluateLivePrerequisites,
  executeAdminAction,
  formatMethodTypeLabel,
  formatRupiah,
  formatTimestampId,
  getMappingForMethod,
  isHealthFresh,
} from "../data/payment-method-catalog";
import { DemoBadge, StatusBadge } from "./status-badges";
import { ReasonModal } from "./payment-method-modals";

type PendingReasonAction = {
  method: PaymentMethod;
  action: "request_activate" | "approve_activate" | "set_maintenance" | "deactivate";
  title: string;
  description: string;
  showEffectiveFrom: boolean;
};

export function AdminConsolePanel({
  store,
  role,
  onStoreChange,
  onToast,
}: {
  store: PaymentMethodStore;
  role: AdminRole;
  onStoreChange: (nextStore: PaymentMethodStore) => void;
  onToast: (message: string, isWarning?: boolean) => void;
}) {
  const [envFilter, setEnvFilter] = useState<"ALL" | ProviderEnvironment>("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | PaymentMethodLifecycleStatus
  >("ALL");
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(
    store.methods[0]?.id ?? null,
  );
  const [adminAlert, setAdminAlert] = useState<{
    message: string;
    code?: string;
  } | null>(null);
  const [reasonAction, setReasonAction] = useState<PendingReasonAction | null>(
    null,
  );

  const sortedMethods = useMemo(() => {
    return [...store.methods]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .filter((method) => {
        if (statusFilter !== "ALL" && method.lifecycleStatus !== statusFilter) {
          return false;
        }
        if (envFilter !== "ALL") {
          const mapping = getMappingForMethod(method.id, store.mappings);
          const inferredEnv: ProviderEnvironment =
            mapping?.environment ??
            (method.checkoutMode === "SIMULATED" ? "DEMO" : "PRODUCTION");
          if (inferredEnv !== envFilter) return false;
        }
        return true;
      });
  }, [store.methods, store.mappings, envFilter, statusFilter]);

  const activeMethod = useMemo(() => {
    return (
      store.methods.find((m) => m.id === selectedMethodId) ??
      sortedMethods[0] ??
      null
    );
  }, [store.methods, selectedMethodId, sortedMethods]);

  const activeMapping = activeMethod
    ? getMappingForMethod(activeMethod.id, store.mappings)
    : null;

  const activeHistory = useMemo(() => {
    if (!activeMethod) return [];
    return store.history.filter((h) => h.paymentMethodId === activeMethod.id);
  }, [store.history, activeMethod]);

  const runDirectAction = (
    method: PaymentMethod,
    action: AdminMutationType,
    reason?: string,
    effectiveFrom?: string | null,
  ) => {
    setAdminAlert(null);
    const result = executeAdminAction(store, {
      methodId: method.id,
      action,
      role,
      reason,
      effectiveFrom,
    });

    if (result.store !== store) {
      onStoreChange(result.store);
    }

    if (!result.ok || result.errorCode) {
      setAdminAlert({
        message: result.message,
        code: result.errorCode,
      });
    }

    onToast(result.message, result.isWarning || !result.ok);
  };

  const handleActionClick = (
    method: PaymentMethod,
    action: AdminMutationType,
  ) => {
    setAdminAlert(null);

    if (
      action === "move_up" ||
      action === "move_down" ||
      action === "simulate_conflict"
    ) {
      runDirectAction(method, action);
      return;
    }

    // Jika tanpa izin, langsung jalankan agar SECURITY_EVENT tercatat
    if (role === "none") {
      runDirectAction(method, action);
      return;
    }

    // Cek awal prasyarat sebelum membuka modal alasan untuk request_activate
    if (action === "request_activate") {
      if (role !== "ops") {
        onToast(
          "Pengajuan aktivasi hanya dilakukan oleh Payment Ops Admin.",
          true,
        );
        return;
      }
      if (method.lifecycleStatus === "ACTIVE") {
        onToast(`${method.displayName} sudah berstatus ACTIVE.`, true);
        return;
      }
      const mapping = getMappingForMethod(method.id, store.mappings);
      const prereqs = evaluateLivePrerequisites(method, mapping);
      if (
        !prereqs.hasValidMapping ||
        !prereqs.hasValidAgreement ||
        !prereqs.isCapabilityReady ||
        !prereqs.hasSecretReference ||
        !prereqs.hasActivationEvidence
      ) {
        runDirectAction(method, "request_activate");
        return;
      }
      setReasonAction({
        method,
        action: "request_activate",
        title: `Ajukan Aktivasi ${method.displayName}`,
        description:
          "Perubahan status akan dicatat ke riwayat append-only dan memerlukan approval Compliance Reviewer jika belum disetujui.",
        showEffectiveFrom: true,
      });
      return;
    }

    if (action === "approve_activate") {
      if (role !== "reviewer") {
        onToast(
          "Hanya Compliance Reviewer yang dapat menyetujui aktivasi live.",
          true,
        );
        return;
      }
      if (method.lifecycleStatus !== "PENDING_APPROVAL") {
        onToast(
          "Tidak ada pengajuan aktivasi yang sedang menunggu approval.",
          true,
        );
        return;
      }
      setReasonAction({
        method,
        action: "approve_activate",
        title: `Setujui Aktivasi ${method.displayName}`,
        description:
          "Konfirmasi bahwa bukti provider, perjanjian, capability READY, dan secret reference telah diverifikasi.",
        showEffectiveFrom: true,
      });
      return;
    }

    if (action === "set_maintenance" || action === "deactivate") {
      if (role !== "ops") {
        onToast("Aksi operasional hanya dilakukan oleh Payment Ops Admin.", true);
        return;
      }
      setReasonAction({
        method,
        action,
        title:
          action === "set_maintenance"
            ? `Set Maintenance ${method.displayName}`
            : `Nonaktifkan ${method.displayName}`,
        description:
          "Hanya berlaku untuk initiation pembayaran baru. Attempt berjalan tetap ditangani sistem verifikasi pembayaran.",
        showEffectiveFrom: false,
      });
    }
  };

  const prereqs = activeMethod
    ? evaluateLivePrerequisites(activeMethod, activeMapping)
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold leading-tight text-[#0F172A] md:text-4xl">
          Payment Method Management
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
          Katalog target PRD tidak sama dengan bukti integrasi. Metode live
          hanya tampil di checkout setelah prasyarat provider, environment, dan
          approval dua pihak terpenuhi.{" "}
          <strong className="font-semibold text-[#0F172A]">
            Tidak ada secret plaintext yang disimpan atau ditampilkan.
          </strong>
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-sm">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="pm-admin-env-filter" className="flex items-center gap-2 text-xs font-medium text-[#475569]">
            <span>Environment</span>
            <select
              id="pm-admin-env-filter"
              name="envFilter"
              value={envFilter}
              onChange={(event) =>
                setEnvFilter(event.target.value as "ALL" | ProviderEnvironment)
              }
              className="min-h-12 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium text-[#0F172A]"
            >
              <option value="ALL">Semua</option>
              <option value="DEMO">DEMO</option>
              <option value="PRODUCTION">PRODUCTION</option>
            </select>
          </label>

          <label htmlFor="pm-admin-status-filter" className="flex items-center gap-2 text-xs font-medium text-[#475569]">
            <span>Status</span>
            <select
              id="pm-admin-status-filter"
              name="statusFilter"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value as "ALL" | PaymentMethodLifecycleStatus,
                )
              }
              className="min-h-12 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium text-[#0F172A]"
            >
              <option value="ALL">Semua</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
              <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
              <option value="PLANNED">PLANNED</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </label>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-[#475569]">
          <Info className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
          <span>Seed rencana ≠ bukti integrasi live</span>
        </div>
      </div>

      {adminAlert && (
        <div
          role="alert"
          className="flex gap-3 rounded-xl border border-[#F59E0B] bg-[#FFFBEB] p-4 text-sm text-[#92400E]"
        >
          <TriangleAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
            strokeWidth={2}
          />
          <div>
            <span>{adminAlert.message}</span>
            {adminAlert.code && (
              <code className="ml-2 rounded bg-white/80 px-1.5 py-0.5 text-xs font-semibold">
                {adminAlert.code}
              </code>
            )}
          </div>
        </div>
      )}

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white md:block">
        <table className="w-full min-w-[740px] text-left text-sm">
          <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475569]">
            <tr>
              <th className="p-3.5">#</th>
              <th className="p-3.5">Metode</th>
              <th className="p-3.5">Tipe</th>
              <th className="p-3.5">Mode</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Health</th>
              <th className="p-3.5">Versi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {sortedMethods.map((method, idx) => {
              const mapping = getMappingForMethod(method.id, store.mappings);
              const fresh = isHealthFresh(mapping);
              const isSelected = activeMethod?.id === method.id;

              return (
                <tr
                  key={method.id}
                  tabIndex={0}
                  onClick={() => setSelectedMethodId(method.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedMethodId(method.id);
                    }
                  }}
                  className={`cursor-pointer transition hover:bg-[#F8FAFC] ${
                    isSelected ? "bg-[#F0FDFA]" : ""
                  }`}
                >
                  <td className="p-3.5 tabular-nums text-[#475569]">
                    {idx + 1}
                  </td>
                  <td className="p-3.5">
                    <div className="font-semibold text-[#0F172A]">
                      {method.displayName}
                    </div>
                    <div className="text-xs text-[#64748B]">
                      {method.methodCode}
                    </div>
                  </td>
                  <td className="p-3.5 text-[#475569]">
                    {formatMethodTypeLabel(method.methodType)}
                  </td>
                  <td className="p-3.5">
                    {method.checkoutMode === "SIMULATED" ? (
                      <DemoBadge compact />
                    ) : (
                      <span className="text-xs font-semibold text-[#0F172A]">
                        LIVE
                      </span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <StatusBadge status={method.lifecycleStatus} />
                  </td>
                  <td className="p-3.5 text-xs">
                    {method.lifecycleStatus === "PLANNED" ? (
                      <span className="text-[#94A3B8]">—</span>
                    ) : fresh ? (
                      <span className="font-medium text-[#0D9488]">Fresh</span>
                    ) : (
                      <span className="font-semibold text-[#B45309]">
                        Stale
                      </span>
                    )}
                  </td>
                  <td className="p-3.5 font-medium tabular-nums text-[#475569]">
                    v{method.configVersion}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {sortedMethods.map((method, idx) => {
          const mapping = getMappingForMethod(method.id, store.mappings);
          const fresh = isHealthFresh(mapping);
          const isSelected = activeMethod?.id === method.id;

          return (
            <button
              key={method.id}
              type="button"
              onClick={() => setSelectedMethodId(method.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                isSelected
                  ? "border-2 border-[#0D9488] bg-[#F0FDFA]"
                  : "border-[#E2E8F0] bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs text-[#64748B]">
                    #{idx + 1} · {formatMethodTypeLabel(method.methodType)}
                  </span>
                  <div className="font-heading text-base font-bold text-[#0F172A]">
                    {method.displayName}
                  </div>
                </div>
                <StatusBadge status={method.lifecycleStatus} />
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                <span>
                  Mode:{" "}
                  <strong className="text-[#0F172A]">
                    {method.checkoutMode === "SIMULATED" ? "DEMO" : "LIVE"}
                  </strong>
                </span>
                <span>
                  Health:{" "}
                  <strong className={fresh ? "text-[#0D9488]" : "text-[#B45309]"}>
                    {method.lifecycleStatus === "PLANNED"
                      ? "—"
                      : fresh
                        ? "Fresh"
                        : "Stale"}
                  </strong>
                </span>
                <span className="tabular-nums">v{method.configVersion}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Detail & Append-only History */}
      {activeMethod && prereqs ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Panel Detail + Prasyarat + Aksi */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                  {activeMethod.displayName}
                </h2>
                <p className="mt-0.5 text-xs tabular-nums text-[#475569]">
                  Konfigurasi v{activeMethod.configVersion} · Order:{" "}
                  {activeMethod.supportedOrderTypes.join(", ")} · IDR · Fee user{" "}
                  {formatRupiah(activeMethod.userFeeAmount)}
                </p>
              </div>
              <StatusBadge status={activeMethod.lifecycleStatus} />
            </div>

            {/* Mapping ringkas tanpa secret plaintext */}
            <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3.5 text-xs text-[#475569]">
              <p className="font-semibold text-[#0F172A]">
                Provider Mapping (tanpa credential plaintext)
              </p>
              {activeMapping ? (
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  <div>
                    Provider:{" "}
                    <strong className="text-[#0F172A]">
                      {activeMapping.providerCode}
                    </strong>
                  </div>
                  <div>
                    Channel:{" "}
                    <strong className="text-[#0F172A]">
                      {activeMapping.providerChannelCode}
                    </strong>
                  </div>
                  <div>
                    Env:{" "}
                    <strong className="text-[#0F172A]">
                      {activeMapping.environment}
                    </strong>
                  </div>
                  <div>
                    Capability:{" "}
                    <strong className="text-[#0F172A]">
                      {activeMapping.capabilityStatus}
                    </strong>
                  </div>
                  <div className="tabular-nums">
                    Min/Max:{" "}
                    <strong className="text-[#0F172A]">
                      {formatRupiah(activeMapping.minimumAmount ?? 0)} –{" "}
                      {formatRupiah(activeMapping.maximumAmount ?? 0)}
                    </strong>
                  </div>
                  <div className="truncate">
                    Secret Ref:{" "}
                    <code className="rounded bg-white px-1 text-[11px] text-[#0F172A]">
                      {activeMapping.secretReference ?? "Belum diatur"}
                    </code>
                  </div>
                </div>
              ) : (
                <p className="mt-1">
                  Belum ada provider mapping untuk metode ini.
                </p>
              )}
            </div>

            {/* Checklist 6 prasyarat aktivasi live */}
            <div className="mt-4">
              <h3 className="font-heading text-sm font-semibold text-[#0F172A]">
                Prasyarat aktivasi live (6 item)
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {[
                  {
                    ok: prereqs.hasValidMapping,
                    label: "Provider mapping valid & unik",
                  },
                  {
                    ok: prereqs.hasValidAgreement,
                    label: "Perjanjian/aktivasi provider berlaku",
                  },
                  {
                    ok: prereqs.isCapabilityReady,
                    label: "Capability READY (sudah diuji)",
                  },
                  {
                    ok: prereqs.hasSecretReference,
                    label: "Secret reference tersedia (bukan plaintext)",
                  },
                  {
                    ok: prereqs.hasActivationEvidence,
                    label: "Bukti aktivasi terlampir",
                  },
                  {
                    ok: prereqs.hasReviewerApproval,
                    label: "Approval Compliance Reviewer (dua pihak)",
                  },
                ].map((item) => (
                  <li
                    key={item.label}
                    className="flex items-start gap-2 text-[#0F172A]"
                  >
                    {item.ok ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                        strokeWidth={2}
                      />
                    ) : (
                      <CircleDashed
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8]"
                        strokeWidth={2}
                      />
                    )}
                    <span className={item.ok ? "" : "text-[#475569]"}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Tombol aksi RBAC */}
            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              <button
                type="button"
                onClick={() =>
                  handleActionClick(activeMethod, "request_activate")
                }
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0F172A] px-3.5 font-semibold text-white hover:bg-[#1E293B]"
              >
                Ajukan Aktivasi
              </button>
              <button
                type="button"
                onClick={() =>
                  handleActionClick(activeMethod, "approve_activate")
                }
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#0D9488] bg-[#F0FDFA] px-3.5 font-semibold text-[#0D9488] hover:bg-[#CCFBF1]"
              >
                Setujui (Reviewer)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleActionClick(activeMethod, "set_maintenance")
                }
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-3.5 font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
              >
                Maintenance
              </button>
              <button
                type="button"
                onClick={() => handleActionClick(activeMethod, "deactivate")}
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-3.5 font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
              >
                Nonaktifkan
              </button>
              <button
                type="button"
                aria-label="Naikkan urutan tampil"
                onClick={() => handleActionClick(activeMethod, "move_up")}
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F9FAFB]"
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2} />
              </button>
              <button
                type="button"
                aria-label="Turunkan urutan tampil"
                onClick={() => handleActionClick(activeMethod, "move_down")}
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F9FAFB]"
              >
                <ArrowDown className="h-4 w-4" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={() =>
                  handleActionClick(activeMethod, "simulate_conflict")
                }
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#F59E0B]/50 bg-[#FFFBEB] px-3.5 font-medium text-[#92400E] hover:bg-[#FEF3C7]"
              >
                Simulasi konflik versi
              </button>
            </div>
          </section>

          {/* Riwayat Append-only */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
            <h3 className="flex items-center gap-2 font-heading text-lg font-bold text-[#0F172A]">
              <History className="h-5 w-5 text-[#0D9488]" strokeWidth={2} />
              Riwayat (append-only)
            </h3>

            <ol className="mt-4 max-h-96 space-y-3 overflow-y-auto pr-1 text-sm">
              {activeHistory.length === 0 ? (
                <li className="text-[#475569]">
                  Belum ada perubahan pada metode ini di sesi simulasi.
                </li>
              ) : (
                activeHistory.map((item) => (
                  <li
                    key={item.id}
                    className={`border-l-2 pl-3 ${
                      item.changeType === "SECURITY_EVENT"
                        ? "border-[#F59E0B]"
                        : "border-[#0D9488]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[#0F172A]">
                      {item.changeType === "SECURITY_EVENT" && (
                        <ShieldAlert
                          className="h-4 w-4 text-[#F59E0B]"
                          strokeWidth={2}
                        />
                      )}
                      <span>{item.changeType}</span>
                      <span className="font-normal text-[#475569]">
                        {item.fromStatus ? `${item.fromStatus} → ` : ""}
                        {item.toStatus} · v{item.configVersion}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      {formatTimestampId(item.createdAt)} · {item.actorLabel} ·{" "}
                      <code>{item.correlationId}</code>
                      {item.approvalReference
                        ? ` · Ref: ${item.approvalReference}`
                        : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-[#0F172A]">
                      Alasan: {item.reason}
                    </p>
                  </li>
                ))
              )}
            </ol>

            <p className="mt-4 border-t border-[#E2E8F0] pt-3 text-xs text-[#475569]">
              Riwayat bersifat append-only (tidak dapat diedit atau dihapus) dan
              tidak memuat secret, PIN, OTP, CVV, atau payload mentah provider.
            </p>
          </section>
        </div>
      ) : (
        <p className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-sm text-[#475569]">
          Pilih metode pada tabel untuk melihat prasyarat, konfigurasi, aksi,
          dan riwayat perubahan.
        </p>
      )}

      <ReasonModal
        open={reasonAction !== null}
        title={reasonAction?.title ?? ""}
        description={reasonAction?.description}
        showEffectiveFrom={reasonAction?.showEffectiveFrom}
        onCancel={() => setReasonAction(null)}
        onConfirm={(reason, effectiveFrom) => {
          if (!reasonAction) return;
          const { method, action } = reasonAction;
          setReasonAction(null);
          runDirectAction(method, action, reason, effectiveFrom);
        }}
      />
    </div>
  );
}
