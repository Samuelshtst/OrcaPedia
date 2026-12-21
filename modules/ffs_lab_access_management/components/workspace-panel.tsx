"use client";

import Link from "next/link";
import { ArrowRight, FlaskConical, LoaderCircle, ShieldCheck } from "lucide-react";
import {
  FFS_HOTSPOT_FIELDS,
  findSimulatedProductById,
  type FfsHotspotKey,
} from "../data/simulated-products";
import type {
  FfsLabSessionDTO,
  SimulatedFfsProductDTO,
} from "../types/ffs-lab-access";
import { SessionStatusBadge } from "./session-status-badge";

function formatMmSs(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface WorkspacePanelProps {
  session: FfsLabSessionDTO;
  products?: SimulatedFfsProductDTO[];
  isDemoMode: boolean;
  isLimited: boolean;
  idleRemainingSeconds: number;
  selectedHotspot: FfsHotspotKey | null;
  busyAction: boolean;
  onSelectHotspot: (key: FfsHotspotKey) => void;
  onSendHeartbeat: () => void;
  onReconnect: () => void;
  onCloseSession: () => void;
  onSimReady: () => void;
  onSimReadyDuplicate: () => void;
  onSimFailLoad: () => void;
  onSimRaceExhaust: () => void;
  onSimIdleExpire: () => void;
  onSimSubscriptionExpire: () => void;
}

export function WorkspacePanel({
  session,
  products,
  isDemoMode,
  isLimited,
  idleRemainingSeconds,
  selectedHotspot,
  busyAction,
  onSelectHotspot,
  onSendHeartbeat,
  onReconnect,
  onCloseSession,
  onSimReady,
  onSimReadyDuplicate,
  onSimFailLoad,
  onSimRaceExhaust,
  onSimIdleExpire,
  onSimSubscriptionExpire,
}: WorkspacePanelProps) {
  const product =
    products?.find((p) => p.id === session.productId) ??
    findSimulatedProductById(session.productId);

  if (session.sessionStatus === "INITIALIZING") {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <LoaderCircle
              strokeWidth={2}
              className="h-7 w-7 shrink-0 animate-spin text-[#0D9488]"
            />
            <div>
              <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                Menyiapkan workspace…
              </h2>
              <p className="tabular-nums text-sm text-[#475569]">
                {session.productName} · {session.sessionNumber}
              </p>
            </div>
          </div>

          <div className="mt-4 animate-pulse space-y-2" aria-hidden="true">
            <div className="h-3 w-3/4 rounded bg-[#E2E8F0]" />
            <div className="h-3 w-1/2 rounded bg-[#E2E8F0]" />
          </div>

          <p className="mt-4 flex gap-2 text-sm text-[#0F172A]">
            <ShieldCheck
              strokeWidth={2}
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
            />
            <span>
              Kuota belum dipotong. Potongan hanya terjadi setelah workspace
              siap.
            </span>
          </p>
        </div>

        {isDemoMode && (
          <div className="rounded-2xl border border-dashed border-[#F59E0B] bg-[#F59E0B]/5 p-4">
            <p className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
              <FlaskConical strokeWidth={2} className="h-4 w-4" />
              SIMULATOR (hanya DEMO)
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busyAction}
                onClick={onSimReady}
                className="min-h-[48px] rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 disabled:opacity-50"
              >
                Workspace READY
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={onSimReadyDuplicate}
                className="min-h-[48px] rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 disabled:opacity-50"
              >
                Kirim READY 2×
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={onSimFailLoad}
                className="min-h-[48px] rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 disabled:opacity-50"
              >
                Gagal memuat FFS
              </button>
              {isLimited && (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={onSimRaceExhaust}
                  className="min-h-[48px] rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Kuota diambil sesi lain
                </button>
              )}
            </div>
            <p className="mt-2 text-xs text-[#475569]">
              Event READY dikirim otomatis dari server workspace yang
              terverifikasi, bukan dari browser.
            </p>
          </div>
        )}
      </div>
    );
  }

  // ACTIVE workspace
  const activeField = FFS_HOTSPOT_FIELDS.find((f) => f.key === selectedHotspot);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <SessionStatusBadge status={session.sessionStatus} />
              <span className="tabular-nums text-xs text-[#475569]">
                {session.sessionNumber}
              </span>
            </div>
            <h2 className="font-heading mt-1.5 text-lg font-bold text-[#0F172A]">
              {session.productName}
            </h2>
          </div>

          <div className="text-left sm:text-right">
            <span className="block text-xs text-[#475569]">
              Tidak aktif dalam
            </span>
            <span className="font-heading tabular-nums text-xl font-bold text-[#0F172A]">
              {formatMmSs(idleRemainingSeconds)}
            </span>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[200px_1fr]">
          <div
            role="group"
            aria-label="Komponen FFS"
            className="space-y-2"
          >
            {FFS_HOTSPOT_FIELDS.map((field) => {
              const isSelected = selectedHotspot === field.key;
              return (
                <button
                  key={field.key}
                  type="button"
                  disabled={busyAction}
                  onClick={() => onSelectHotspot(field.key)}
                  className={`min-h-[48px] w-full rounded-xl border px-3.5 text-left text-sm font-semibold transition ${
                    isSelected
                      ? "border-[#0D9488] bg-[#0D9488]/5 text-[#0F172A]"
                      : "border-[#E2E8F0] bg-white text-[#0F172A] hover:border-slate-300"
                  }`}
                >
                  {field.label}
                </button>
              );
            })}
          </div>

          <div
            aria-live="polite"
            className="min-h-[150px] rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4"
          >
            {activeField && product ? (
              <div>
                <p className="font-semibold text-[#0F172A]">
                  {activeField.label}
                </p>
                <p className="tabular-nums mt-1.5 text-sm text-[#0F172A]">
                  {product[activeField.key]}
                </p>
                <p className="mt-4 text-[11px] text-[#475569]">
                  {product.sourceNote}
                </p>
              </div>
            ) : (
              <p className="text-sm text-[#475569]">
                Pilih komponen FFS di sebelah kiri untuk melihat penjelasannya.
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Link
            href={`/ffs-lab/explorer?productId=${encodeURIComponent(session.productId)}`}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-teal-700"
          >
            <span>Buka FFS Explorer Penuh</span>
            <ArrowRight strokeWidth={2} className="h-4 w-4" />
          </Link>
          <Link
            href={`/ffs-lab/analysis?productId=${encodeURIComponent(session.productId)}`}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#0D9488] bg-teal-50 px-5 text-sm font-semibold text-teal-800 transition hover:bg-teal-100"
          >
            <span>Buka Analisis & Simulasi FFS</span>
            <ArrowRight strokeWidth={2} className="h-4 w-4" />
          </Link>
          <button
            type="button"
            disabled={busyAction}
            onClick={onSendHeartbeat}
            className="min-h-[48px] rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 disabled:opacity-50"
          >
            Kirim aktivitas
          </button>
          <button
            type="button"
            disabled={busyAction}
            onClick={onReconnect}
            className="min-h-[48px] rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 disabled:opacity-50"
          >
            Muat ulang halaman
          </button>
          <button
            type="button"
            disabled={busyAction}
            onClick={onCloseSession}
            className="min-h-[48px] rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            Tutup workspace
          </button>
        </div>

        <p className="mt-3 text-xs text-[#475569]">
          Pratinjau workspace interaktif. Gunakan FFS Explorer atau Analisis &amp;
          Simulasi FFS untuk bedah lengkap. Seluruh analisis bersifat edukatif,
          bukan nasihat jual-beli.
        </p>
      </div>

      {isDemoMode && (
        <div className="rounded-2xl border border-dashed border-[#F59E0B] bg-[#F59E0B]/5 p-4">
          <p className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
            <FlaskConical strokeWidth={2} className="h-4 w-4" />
            SIMULATOR (hanya DEMO)
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busyAction}
              onClick={onSimIdleExpire}
              className="min-h-[48px] rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 disabled:opacity-50"
            >
              Percepat 30 menit tanpa aktivitas
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={onSimSubscriptionExpire}
              className="min-h-[48px] rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 disabled:opacity-50"
            >
              Langganan berakhir
            </button>
          </div>
          <p className="mt-2 text-xs text-[#475569]">
            Setelah &ldquo;Langganan berakhir&rdquo;, klik komponen FFS atau
            kirim aktivitas: server menolak operasi dan mencabut sesi tanpa masa
            tenggang.
          </p>
        </div>
      )}
    </div>
  );
}
