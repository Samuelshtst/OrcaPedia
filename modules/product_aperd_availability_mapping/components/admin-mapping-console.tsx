"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, History, Plus, X } from "lucide-react";
import type {
  AdminMappingDetailDTO,
  AdminMappingRowDTO,
  AperdAvailabilityStatus,
  AperdSourceType,
} from "../types/aperd-availability";
import {
  AvailabilityStatusBadge,
  formatAperdDate,
  formatTermsMoney,
} from "./status-badge";

type PrototypeRole = "op" | "rev" | "none";

export function AdminMappingConsole({
  prototypeMode,
  prototypeRole,
  initialProtoDetails,
  onToast,
}: {
  prototypeMode: boolean;
  prototypeRole: PrototypeRole;
  initialProtoDetails: AdminMappingDetailDTO[];
  onToast: (msg: string) => void;
}) {
  const [alertMsg, setAlertMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<AdminMappingRowDTO[]>([]);
  const [products, setProducts] = useState<
    Array<{ id: string; productName: string; categoryCode: string }>
  >([]);
  const [aperds, setAperds] = useState<
    Array<{ id: string; displayName: string; partnerStatus: string }>
  >([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminMappingDetailDTO | null>(null);
  const [protoDetails, setProtoDetails] =
    useState<AdminMappingDetailDTO[]>(initialProtoDetails);

  // Filters
  const [filterProduct, setFilterProduct] = useState("");
  const [filterAperd, setFilterAperd] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProductId, setNewProductId] = useState("");
  const [newAperdId, setNewAperdId] = useState("");

  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [evSourceType, setEvSourceType] = useState<AperdSourceType>(
    "OFFICIAL_APERD_DOCUMENT"
  );
  const [evSourceName, setEvSourceName] = useState("Dokumen APERD (sim.)");
  const [evDataAsOf, setEvDataAsOf] = useState("2026-12-15");

  const loadRuntimeList = useCallback(async () => {
    setLoading(true);
    setAlertMsg(null);
    try {
      const qs = new URLSearchParams();
      if (filterProduct) qs.set("productId", filterProduct);
      if (filterAperd) qs.set("aperdId", filterAperd);
      if (filterStatus) qs.set("status", filterStatus);
      const res = await fetch(
        `/api/aperd-availability/admin/mappings?${qs.toString()}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as {
        data?: {
          mappings: AdminMappingRowDTO[];
          products: Array<{ id: string; productName: string; categoryCode: string }>;
          aperds: Array<{ id: string; displayName: string; partnerStatus: string }>;
        };
        error?: { code?: string; message?: string };
      };
      if (!res.ok || !json.data) {
        setAlertMsg(
          json.error?.message ??
            "Anda perlu masuk dengan akun Admin, Reviewer, atau Content Manager untuk mengakses konsol ini."
        );
        setRows([]);
        return;
      }
      setRows(json.data.mappings);
      setProducts(json.data.products);
      setAperds(json.data.aperds);
      if (!newProductId && json.data.products[0]) {
        setNewProductId(json.data.products[0].id);
      }
      if (!newAperdId && json.data.aperds[0]) {
        setNewAperdId(json.data.aperds[0].id);
      }
    } catch {
      setAlertMsg("Gagal memuat daftar mapping APERD.");
    } finally {
      setLoading(false);
    }
  }, [filterProduct, filterAperd, filterStatus, newProductId, newAperdId]);

  const loadRuntimeDetail = useCallback(async (mappingId: string) => {
    try {
      const res = await fetch(
        `/api/aperd-availability/admin/mappings/${mappingId}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as {
        data?: AdminMappingDetailDTO;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setAlertMsg(json.error?.message ?? "Detail mapping belum dapat dimuat.");
        return;
      }
      setDetail(json.data);
    } catch {
      setAlertMsg("Gagal memuat detail mapping.");
    }
  }, []);

  useEffect(() => {
    setAlertMsg(null);
    setSelectedId(null);
    setDetail(null);
    if (prototypeMode) {
      const uniqProducts = Array.from(
        new Map(
          protoDetails.map((d) => [
            d.mapping.productId,
            {
              id: d.mapping.productId,
              productName: d.mapping.productName,
              categoryCode: d.mapping.categoryCode,
            },
          ])
        ).values()
      );
      const uniqAperds = Array.from(
        new Map(
          protoDetails.map((d) => [
            d.mapping.aperdId,
            {
              id: d.mapping.aperdId,
              displayName: d.mapping.aperdName,
              partnerStatus: d.mapping.partnerStatus,
            },
          ])
        ).values()
      );
      setProducts(uniqProducts);
      setAperds(uniqAperds);
      setNewProductId(uniqProducts[0]?.id ?? "");
      setNewAperdId(uniqAperds[0]?.id ?? "");
      return;
    }
    void loadRuntimeList();
  }, [prototypeMode, loadRuntimeList, protoDetails]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    if (prototypeMode) {
      setDetail(protoDetails.find((d) => d.mapping.mappingId === selectedId) ?? null);
    } else {
      void loadRuntimeDetail(selectedId);
    }
  }, [selectedId, prototypeMode, protoDetails, loadRuntimeDetail]);

  const displayedRows = prototypeMode
    ? protoDetails
        .map((d) => d.mapping)
        .filter((m) => (!filterProduct ? true : m.productId === filterProduct))
        .filter((m) => (!filterAperd ? true : m.aperdId === filterAperd))
        .filter((m) => (!filterStatus ? true : m.effectiveStatus === filterStatus))
    : rows;

  const handleAction = async (
    action: "ev" | "av" | "na" | "od"
  ) => {
    if (!detail) return;
    setAlertMsg(null);

    if (prototypeMode) {
      const m = detail.mapping;
      const who =
        prototypeRole === "op"
          ? "Data Operator"
          : prototypeRole === "rev"
            ? "Reviewer"
            : "Tanpa izin";

      if (prototypeRole === "none") {
        setProtoDetails((prev) =>
          prev.map((d) =>
            d.mapping.mappingId === m.mappingId
              ? {
                  ...d,
                  verificationHistory: [
                    {
                      id: `proto-sec-${Date.now()}`,
                      verificationSequence: d.verificationHistory.length + 1,
                      verificationType: "MANUAL_CORRECTION",
                      verificationMethod: "MANUAL_REVIEW",
                      previousStatus: d.mapping.effectiveStatus,
                      resultStatus: d.mapping.effectiveStatus,
                      verificationResult: "REJECTED",
                      reasonCode: "PERMISSION_DENIED",
                      reviewNotes: "Percobaan tanpa izin ditolak.",
                      primarySourceRefId: null,
                      dataAsOf: null,
                      retrievedAt: "2026-12-19T00:00:00.000Z",
                      verifiedAt: null,
                      validUntil: null,
                      verifiedByName: who,
                      approvedByName: null,
                      approvalStatus: "REJECTED",
                      correlationId: `proto-sec-${Date.now()}`,
                      createdAt: "2026-12-19T00:00:00.000Z",
                    },
                    ...d.verificationHistory,
                  ],
                }
              : d
          )
        );
        setAlertMsg(
          "Anda tidak memiliki izin untuk mengubah mapping. Kejadian dicatat. (PERMISSION_DENIED)"
        );
        return;
      }

      if (action === "ev") {
        if (prototypeRole !== "op") {
          setAlertMsg("Lampirkan bukti dilakukan oleh Data Operator.");
          return;
        }
        setShowEvidenceModal(true);
        return;
      }

      if (prototypeRole !== "rev") {
        setAlertMsg(
          "Hanya Reviewer yang dapat menyetujui atau mengubah status. Status dari client tidak dipercaya. (REVIEWER_REQUIRED)"
        );
        return;
      }

      if (action === "od") {
        setProtoDetails((prev) =>
          prev.map((d) =>
            d.mapping.mappingId === m.mappingId
              ? {
                  ...d,
                  mapping: {
                    ...d.mapping,
                    storedStatus: "OUTDATED_NEEDS_UPDATE",
                    effectiveStatus: "OUTDATED_NEEDS_UPDATE",
                    freshnessStatus: "OUTDATED",
                  },
                  verificationHistory: [
                    {
                      id: `proto-od-${Date.now()}`,
                      verificationSequence: d.verificationHistory.length + 1,
                      verificationType: "MANUAL_CORRECTION",
                      verificationMethod: "MANUAL_REVIEW",
                      previousStatus: d.mapping.effectiveStatus,
                      resultStatus: "OUTDATED_NEEDS_UPDATE",
                      verificationResult: "INCONCLUSIVE",
                      reasonCode: "MARKED_OUTDATED",
                      reviewNotes: "Ditandai perlu pembaruan.",
                      primarySourceRefId: null,
                      dataAsOf: null,
                      retrievedAt: "2026-12-19T00:00:00.000Z",
                      verifiedAt: null,
                      validUntil: d.mapping.validUntil,
                      verifiedByName: who,
                      approvedByName: who,
                      approvalStatus: "APPROVED",
                      correlationId: `proto-od-${Date.now()}`,
                      createdAt: "2026-12-19T00:00:00.000Z",
                    },
                    ...d.verificationHistory,
                  ],
                }
              : d
          )
        );
        onToast("Mapping ditandai perlu pembaruan.");
        return;
      }

      if (detail.sources.filter((s) => s.sourceStatus === "ACTIVE").length === 0) {
        setAlertMsg(
          `Bukti diperlukan sebelum status Tersedia / Tidak tersedia dapat disetujui. (EVIDENCE_REQUIRED) — status tetap ${m.effectiveStatus}.`
        );
        return;
      }

      const to: AperdAvailabilityStatus =
        action === "av" ? "AVAILABLE" : "NOT_AVAILABLE";
      const validUntil = "2027-03-19T00:00:00.000Z";
      setProtoDetails((prev) =>
        prev.map((d) =>
          d.mapping.mappingId === m.mappingId
            ? {
                ...d,
                mapping: {
                  ...d.mapping,
                  storedStatus: to,
                  effectiveStatus: to,
                  freshnessStatus: "FRESH",
                  lastVerifiedAt: "2026-12-19T00:00:00.000Z",
                  validUntil,
                },
                verificationHistory: [
                  {
                    id: `proto-ap-${Date.now()}`,
                    verificationSequence: d.verificationHistory.length + 1,
                    verificationType: "RECHECK",
                    verificationMethod: "OFFICIAL_DOCUMENT",
                    previousStatus: d.mapping.effectiveStatus,
                    resultStatus: to,
                    verificationResult:
                      to === "AVAILABLE"
                        ? "CONFIRMED_AVAILABLE"
                        : "CONFIRMED_NOT_AVAILABLE",
                    reasonCode: "EVIDENCE_VERIFIED",
                    reviewNotes:
                      "Disetujui berdasarkan bukti; berlaku 90 hari.",
                    primarySourceRefId: d.sources[0]?.sourceRefId ?? null,
                    dataAsOf: d.sources[0]?.dataAsOf ?? null,
                    retrievedAt: "2026-12-19T00:00:00.000Z",
                    verifiedAt: "2026-12-19T00:00:00.000Z",
                    validUntil,
                    verifiedByName: who,
                    approvedByName: who,
                    approvalStatus: "APPROVED",
                    correlationId: `proto-ap-${Date.now()}`,
                    createdAt: "2026-12-19T00:00:00.000Z",
                  },
                  ...d.verificationHistory,
                ],
              }
            : d
        )
      );
      onToast(`Status disetujui menjadi ${to}. Berlaku s.d. 19 Mar 2027.`);
      return;
    }

    // Runtime database mode
    if (action === "ev") {
      setShowEvidenceModal(true);
      return;
    }

    try {
      const endpoint =
        action === "od"
          ? `/api/aperd-availability/admin/mappings/${detail.mapping.mappingId}/outdated`
          : `/api/aperd-availability/admin/mappings/${detail.mapping.mappingId}/verify`;
      const payload =
        action === "od"
          ? { reasonCode: "MANUAL_REVIEW_DUE" }
          : {
              verificationResult:
                action === "av" ? "CONFIRMED_AVAILABLE" : "CONFIRMED_NOT_AVAILABLE",
              verificationMethod: "OFFICIAL_DOCUMENT",
              validDays: 90,
            };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: { code?: string; message?: string } };
      if (!res.ok) {
        setAlertMsg(
          `${json.error?.message ?? "Tindakan gagal."} (${json.error?.code ?? "ERROR"})`
        );
        return;
      }
      onToast("Status mapping berhasil diperbarui dan dicatat.");
      await loadRuntimeList();
      await loadRuntimeDetail(detail.mapping.mappingId);
    } catch {
      setAlertMsg("Gagal menghubungi server.");
    }
  };

  const handleSaveEvidence = async () => {
    if (!detail || !evDataAsOf) return;
    setAlertMsg(null);
    if (prototypeMode) {
      setProtoDetails((prev) =>
        prev.map((d) =>
          d.mapping.mappingId === detail.mapping.mappingId
            ? {
                ...d,
                mapping: {
                  ...d.mapping,
                  activeSourceCount: d.mapping.activeSourceCount + 1,
                },
                sources: [
                  {
                    sourceRefId: `proto-src-${Date.now()}`,
                    sourceType: evSourceType,
                    sourceName: evSourceName,
                    sourceUrl: null,
                    sourceReference: `SIM-EV-${Date.now()}`,
                    fieldCoverage: ["AVAILABILITY"],
                    dataAsOf: new Date(evDataAsOf).toISOString(),
                    retrievedAt: "2026-12-19T00:00:00.000Z",
                    validUntil: "2027-03-19T00:00:00.000Z",
                    sourceStatus: "ACTIVE",
                  },
                  ...d.sources,
                ],
                verificationHistory: [
                  {
                    id: `proto-ev-${Date.now()}`,
                    verificationSequence: d.verificationHistory.length + 1,
                    verificationType: "SOURCE_CHANGE",
                    verificationMethod: "MANUAL_REVIEW",
                    previousStatus: d.mapping.effectiveStatus,
                    resultStatus: d.mapping.effectiveStatus,
                    verificationResult: "INCONCLUSIVE",
                    reasonCode: "EVIDENCE_SUBMITTED",
                    reviewNotes: `Bukti dilampirkan: ${evSourceName}. Status tetap ${d.mapping.effectiveStatus} sampai disetujui Reviewer.`,
                    primarySourceRefId: null,
                    dataAsOf: new Date(evDataAsOf).toISOString(),
                    retrievedAt: "2026-12-19T00:00:00.000Z",
                    verifiedAt: null,
                    validUntil: null,
                    verifiedByName: "Data Operator",
                    approvedByName: null,
                    approvalStatus: "PENDING",
                    correlationId: `proto-ev-${Date.now()}`,
                    createdAt: "2026-12-19T00:00:00.000Z",
                  },
                  ...d.verificationHistory,
                ],
              }
            : d
        )
      );
      setShowEvidenceModal(false);
      onToast("Bukti sumber dilampirkan. Status menunggu persetujuan Reviewer.");
      return;
    }

    try {
      const res = await fetch(
        `/api/aperd-availability/admin/mappings/${detail.mapping.mappingId}/sources`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceType: evSourceType,
            sourceName: evSourceName,
            fieldCoverage: ["AVAILABILITY"],
            dataAsOf: new Date(evDataAsOf).toISOString(),
            validUntil: new Date(Date.now() + 90 * 86_400_000).toISOString(),
          }),
        }
      );
      const json = (await res.json()) as { error?: { code?: string; message?: string } };
      if (!res.ok) {
        setAlertMsg(
          `${json.error?.message ?? "Gagal menyimpan bukti."} (${json.error?.code ?? "ERROR"})`
        );
        return;
      }
      setShowEvidenceModal(false);
      onToast("Bukti sumber tersimpan. Status tetap sampai disetujui Reviewer.");
      await loadRuntimeList();
      await loadRuntimeDetail(detail.mapping.mappingId);
    } catch {
      setAlertMsg("Gagal menghubungi server.");
    }
  };

  const handleCreateMapping = async () => {
    setAlertMsg(null);
    if (prototypeMode) {
      if (prototypeRole === "none") {
        setAlertMsg("Anda tidak memiliki izin. (PERMISSION_DENIED)");
        return;
      }
      const dup = protoDetails.some(
        (d) =>
          d.mapping.productId === newProductId && d.mapping.aperdId === newAperdId
      );
      setShowAddModal(false);
      if (dup) {
        setAlertMsg(
          "Mapping untuk pasangan produk–APERD ini sudah ada. (MAPPING_DUPLICATE)"
        );
        return;
      }
      const prod = products.find((p) => p.id === newProductId);
      const ap = aperds.find((a) => a.id === newAperdId);
      const newId = `proto-new-${Date.now()}`;
      setProtoDetails((prev) => [
        {
          mapping: {
            mappingId: newId,
            productId: newProductId,
            productName: prod?.productName ?? "Produk",
            categoryCode: prod?.categoryCode ?? "RDPT",
            aperdId: newAperdId,
            aperdName: ap?.displayName ?? "APERD",
            partnerStatus: "ACTIVE",
            storedStatus: "PENDING_VERIFICATION",
            effectiveStatus: "PENDING_VERIFICATION",
            publicationStatus: "PUBLISHED",
            freshnessStatus: "UNVERIFIED",
            lastVerifiedAt: null,
            validUntil: null,
            activeSourceCount: 0,
            currentTermsVersionNumber: null,
            updatedAt: "2026-12-19T00:00:00.000Z",
            environment: "DEMO",
          },
          sources: [],
          termsVersions: [],
          verificationHistory: [
            {
              id: `proto-cr-${Date.now()}`,
              verificationSequence: 1,
              verificationType: "INITIAL",
              verificationMethod: "MANUAL_REVIEW",
              previousStatus: null,
              resultStatus: "PENDING_VERIFICATION",
              verificationResult: "INCONCLUSIVE",
              reasonCode: "MAPPING_CREATED",
              reviewNotes: "Mapping dibuat tanpa bukti → Menunggu verifikasi.",
              primarySourceRefId: null,
              dataAsOf: null,
              retrievedAt: "2026-12-19T00:00:00.000Z",
              verifiedAt: null,
              validUntil: null,
              verifiedByName:
                prototypeRole === "op" ? "Data Operator" : "Reviewer",
              approvedByName: null,
              approvalStatus: "PENDING",
              correlationId: newId,
              createdAt: "2026-12-19T00:00:00.000Z",
            },
          ],
        },
        ...prev,
      ]);
      setSelectedId(newId);
      onToast("Mapping dibuat dengan status awal Menunggu verifikasi.");
      return;
    }

    try {
      const res = await fetch("/api/aperd-availability/admin/mappings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: newProductId, aperdId: newAperdId }),
      });
      const json = (await res.json()) as {
        data?: { mappingId: string };
        error?: { code?: string; message?: string };
      };
      setShowAddModal(false);
      if (!res.ok || !json.data) {
        setAlertMsg(
          `${json.error?.message ?? "Gagal membuat mapping."} (${json.error?.code ?? "ERROR"})`
        );
        return;
      }
      onToast("Mapping baru dibuat dengan status Menunggu verifikasi.");
      await loadRuntimeList();
      setSelectedId(json.data.mappingId);
    } catch {
      setAlertMsg("Gagal menghubungi server.");
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
          Product &amp; APERD Mapping
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Status <strong className="text-[#0F172A]">Tersedia</strong> hanya
          dapat disetujui Reviewer dengan bukti aktif. Membuat mapping tidak
          otomatis membuatnya tersedia.
        </p>
      </div>

      {alertMsg ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#F59E0B] bg-[#F59E0B]/10 p-3.5 text-sm text-[#0F172A]"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{alertMsg}</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4">
        <select
          id="aperd-map-filter-product"
          name="filterProduct"
          aria-label="Filter produk"
          value={filterProduct}
          onChange={(e) => setFilterProduct(e.target.value)}
          className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
        >
          <option value="">Semua produk</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.productName}
            </option>
          ))}
        </select>

        <select
          id="aperd-map-filter-aperd"
          name="filterAperd"
          aria-label="Filter APERD"
          value={filterAperd}
          onChange={(e) => setFilterAperd(e.target.value)}
          className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
        >
          <option value="">Semua APERD</option>
          {aperds.map((a) => (
            <option key={a.id} value={a.id}>
              {a.displayName}
            </option>
          ))}
        </select>

        <select
          id="aperd-map-filter-status"
          name="filterStatus"
          aria-label="Filter status"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
        >
          <option value="">Semua status</option>
          <option value="AVAILABLE">AVAILABLE</option>
          <option value="NOT_AVAILABLE">NOT_AVAILABLE</option>
          <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
          <option value="OUTDATED_NEEDS_UPDATE">OUTDATED_NEEDS_UPDATE</option>
        </select>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="ml-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
        >
          <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          <span>Tambah mapping</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-[#F8FAFC] text-[#475569]">
            <tr>
              <th className="p-3.5 font-semibold">Produk</th>
              <th className="p-3.5 font-semibold">APERD</th>
              <th className="p-3.5 font-semibold">Status</th>
              <th className="p-3.5 font-semibold">Diverifikasi</th>
              <th className="p-3.5 font-semibold">Berlaku s.d.</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-[#64748B]">
                  Memuat daftar mapping…
                </td>
              </tr>
            ) : displayedRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-[#64748B]">
                  Tidak ada mapping yang cocok dengan filter saat ini.
                </td>
              </tr>
            ) : (
              displayedRows.map((m) => (
                <tr
                  key={m.mappingId}
                  tabIndex={0}
                  onClick={() => setSelectedId(m.mappingId)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedId(m.mappingId);
                    }
                  }}
                  className={`cursor-pointer border-t border-[#E2E8F0] transition hover:bg-[#F8FAFC] ${
                    selectedId === m.mappingId ? "bg-[#0D9488]/5" : ""
                  }`}
                >
                  <td className="p-3.5 font-medium text-[#0F172A]">
                    {m.productName}
                  </td>
                  <td className="p-3.5 text-[#334155]">{m.aperdName}</td>
                  <td className="p-3.5">
                    <AvailabilityStatusBadge status={m.effectiveStatus} />
                  </td>
                  <td className="p-3.5 text-[#475569] tabular-nums">
                    {formatAperdDate(m.lastVerifiedAt)}
                  </td>
                  <td className="p-3.5 text-[#475569] tabular-nums">
                    {formatAperdDate(m.validUntil)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!detail ? (
        <p className="text-sm text-[#64748B]">
          Pilih mapping pada tabel untuk melihat ketentuan, bukti, dan riwayat
          verifikasi append-only.
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <h2 className="font-heading text-lg font-bold text-[#0F172A]">
              {detail.mapping.productName} × {detail.mapping.aperdName}
            </h2>
            <div className="mt-2">
              <AvailabilityStatusBadge status={detail.mapping.effectiveStatus} />
            </div>

            <h3 className="mt-4 font-heading text-sm font-semibold text-[#0F172A]">
              Ketentuan (versi{" "}
              <span className="tabular-nums">
                {detail.termsVersions[0]?.versionNumber ?? "belum ada"}
              </span>
              )
            </h3>
            {detail.termsVersions[0] ? (
              <dl className="mt-1.5 space-y-1 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#475569]">Min. beli awal</dt>
                  <dd className="tabular-nums text-[#0F172A]">
                    {formatTermsMoney(
                      detail.termsVersions[0].initialMinimumAmount,
                      detail.termsVersions[0].minimumTermsStatus,
                      detail.termsVersions[0].currencyCode
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#475569]">Min. beli berikutnya</dt>
                  <dd className="tabular-nums text-[#0F172A]">
                    {formatTermsMoney(
                      detail.termsVersions[0].subsequentMinimumAmount,
                      detail.termsVersions[0].subsequentMinimumAmount === null &&
                        detail.termsVersions[0].minimumTermsStatus === "PROVIDED"
                        ? "NOT_PROVIDED"
                        : detail.termsVersions[0].minimumTermsStatus,
                      detail.termsVersions[0].currencyCode
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#475569]">Status biaya</dt>
                  <dd className="text-[#0F172A] tabular-nums">
                    {detail.termsVersions[0].feeTermsStatus === "PROVIDED"
                      ? detail.termsVersions[0].feeComponents
                          ?.map((f) =>
                            f.unit === "PERCENT"
                              ? `${f.value}%`
                              : `Rp${f.value.toLocaleString("id-ID")}`
                          )
                          .join(", ") ?? "Tersedia"
                      : detail.termsVersions[0].feeTermsStatus === "NOT_APPLICABLE"
                        ? "Tidak berlaku"
                        : "Tidak disediakan sumber"}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-1 text-sm text-[#64748B]">
                Belum ada versi ketentuan terpublikasi.
              </p>
            )}
            <p className="mt-1.5 text-[11px] text-[#64748B]">
              Kosong ≠ nol: &ldquo;Tidak disediakan sumber&rdquo; berbeda dari
              Rp0.
            </p>

            <h3 className="mt-4 font-heading text-sm font-semibold text-[#0F172A]">
              Bukti Sumber (<span className="tabular-nums">{detail.sources.length}</span>)
            </h3>
            {detail.sources.length === 0 ? (
              <p className="mt-1 text-sm text-[#64748B]">Belum ada bukti.</p>
            ) : (
              <ul className="mt-1.5 space-y-2 text-sm">
                {detail.sources.map((src) => (
                  <li
                    key={src.sourceRefId}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#0F172A]">
                        {src.sourceName}
                      </span>
                      <span className="rounded bg-[#E2E8F0] px-2 py-0.5 text-[11px] font-semibold text-[#334155]">
                        {src.sourceStatus}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                      Data as-of: {formatAperdDate(src.dataAsOf)} · Diambil:{" "}
                      {formatAperdDate(src.retrievedAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              <button
                type="button"
                onClick={() => void handleAction("ev")}
                className="min-h-[48px] rounded-xl bg-[#0F172A] px-3.5 font-semibold text-white hover:bg-[#1E293B]"
              >
                Lampirkan bukti
              </button>
              <button
                type="button"
                onClick={() => void handleAction("av")}
                className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3.5 font-semibold text-[#0D9488] hover:bg-[#F8FAFC]"
              >
                Setujui Tersedia
              </button>
              <button
                type="button"
                onClick={() => void handleAction("na")}
                className="min-h-[48px] rounded-xl border border-[#CBD5E1] bg-white px-3.5 font-semibold text-[#334155] hover:bg-[#F8FAFC]"
              >
                Setujui Tidak tersedia
              </button>
              <button
                type="button"
                onClick={() => void handleAction("od")}
                className="min-h-[48px] rounded-xl border border-[#F59E0B] bg-white px-3.5 font-semibold text-[#92400E] hover:bg-[#F59E0B]/10"
              >
                Tandai perlu pembaruan
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <h3 className="flex items-center gap-2 font-heading text-lg font-bold text-[#0F172A]">
              <History className="h-5 w-5 text-[#0D9488]" strokeWidth={2} />
              <span>Riwayat verifikasi (append-only)</span>
            </h3>
            <ol className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1 text-sm">
              {detail.verificationHistory.map((h) => (
                <li
                  key={h.id}
                  className="border-l-2 border-[#0D9488] pl-3.5"
                >
                  <div className="font-semibold text-[#0F172A]">
                    {h.verificationResult} → {h.resultStatus}
                  </div>
                  <div className="mt-0.5 text-xs text-[#64748B] tabular-nums">
                    {formatAperdDate(h.createdAt)} ·{" "}
                    {h.approvedByName ?? h.verifiedByName ?? "Sistem"} ·{" "}
                    {h.approvalStatus}
                  </div>
                  {h.reviewNotes ? (
                    <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                      {h.reviewNotes}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* Modal Tambah Mapping */}
      {showAddModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-[#0F172A]">
                Tambah mapping
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Tutup dialog"
                className="grid h-12 w-12 place-items-center rounded-xl hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
            <label htmlFor="aperd-map-new-product" className="mt-3 block text-sm font-medium text-[#0F172A]">
              Produk
              <select
                id="aperd-map-new-product"
                name="newProductId"
                value={newProductId}
                onChange={(e) => setNewProductId(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.productName}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="aperd-map-new-aperd" className="mt-3 block text-sm font-medium text-[#0F172A]">
              APERD
              <select
                id="aperd-map-new-aperd"
                name="newAperdId"
                value={newAperdId}
                onChange={(e) => setNewAperdId(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
              >
                {aperds.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.displayName}
                  </option>
                ))}
              </select>
            </label>
            <p className="mt-3 text-xs text-[#64748B]">
              Status awal selalu <strong>Menunggu verifikasi</strong>.
            </p>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[48px] flex-1 rounded-xl border border-[#CBD5E1] bg-white text-sm font-semibold text-[#0F172A]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleCreateMapping()}
                className="min-h-[48px] flex-1 rounded-xl bg-[#0D9488] text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                Buat
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal Lampirkan Bukti */}
      {showEvidenceModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowEvidenceModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-[#0F172A]">
                Lampirkan bukti
              </h3>
              <button
                type="button"
                onClick={() => setShowEvidenceModal(false)}
                aria-label="Tutup dialog"
                className="grid h-12 w-12 place-items-center rounded-xl hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
            <label htmlFor="aperd-ev-source-type" className="mt-3 block text-sm font-medium text-[#0F172A]">
              Jenis sumber
              <select
                id="aperd-ev-source-type"
                name="evSourceType"
                value={evSourceType}
                onChange={(e) =>
                  setEvSourceType(e.target.value as AperdSourceType)
                }
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
              >
                <option value="OFFICIAL_APERD_DOCUMENT">
                  Dokumen resmi APERD
                </option>
                <option value="PARTNER_CONFIRMATION">
                  Konfirmasi tertulis APERD
                </option>
                <option value="OFFICIAL_APERD_PAGE">
                  Halaman produk resmi APERD
                </option>
                <option value="PARTNER_FEED">Feed mitra</option>
              </select>
            </label>
            <label htmlFor="aperd-ev-source-name" className="mt-3 block text-sm font-medium text-[#0F172A]">
              Nama sumber
              <input
                id="aperd-ev-source-name"
                name="evSourceName"
                type="text"
                value={evSourceName}
                onChange={(e) => setEvSourceName(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
              />
            </label>
            <label htmlFor="aperd-ev-data-as-of" className="mt-3 block text-sm font-medium text-[#0F172A]">
              Tanggal data (as-of)
              <input
                id="aperd-ev-data-as-of"
                name="evDataAsOf"
                type="date"
                value={evDataAsOf}
                onChange={(e) => setEvDataAsOf(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm tabular-nums"
              />
            </label>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowEvidenceModal(false)}
                className="min-h-[48px] flex-1 rounded-xl border border-[#CBD5E1] bg-white text-sm font-semibold text-[#0F172A]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!evDataAsOf || evSourceName.trim().length < 3}
                onClick={() => void handleSaveEvidence()}
                className="min-h-[48px] flex-1 rounded-xl bg-[#0D9488] text-sm font-semibold text-white hover:bg-[#0F766E] disabled:bg-[#CBD5E1]"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
