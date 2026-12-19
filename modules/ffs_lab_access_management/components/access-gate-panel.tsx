"use client";

import Link from "next/link";
import {
  AlertTriangle,
  FlaskConical,
  Gauge,
  LoaderCircle,
  Lock,
} from "lucide-react";
import type {
  FfsLabAccessEvaluationDTO,
  SimulatedFfsProductDTO,
} from "../types/ffs-lab-access";

function formatShortDateId(iso: string | null): string {
  if (!iso) return "periode berikutnya";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "periode berikutnya";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

interface AccessGatePanelProps {
  evaluation: FfsLabAccessEvaluationDTO;
  products: SimulatedFfsProductDTO[];
  selectedProductId: string;
  onSelectProduct: (productId: string) => void;
  onRequestStart: () => void;
  onRetryVerification: () => void;
  isStarting: boolean;
}

export function AccessGatePanel({
  evaluation,
  products,
  selectedProductId,
  onSelectProduct,
  onRequestStart,
  onRetryVerification,
  isStarting,
}: AccessGatePanelProps) {
  const { gateState, packageName } = evaluation;

  if (gateState === "ANON") {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center sm:p-8">
        <Lock
          strokeWidth={2}
          className="mx-auto h-10 w-10 text-[#0D9488]"
          aria-hidden="true"
        />
        <h2 className="font-heading mt-3 text-xl font-bold text-[#0F172A]">
          Masuk untuk membuka FFS Lab
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#475569]">
          FFS Lab adalah fitur personal. Masuk terlebih dahulu agar paket
          langganan dan kuota sesi Anda dapat diperiksa oleh sistem.
        </p>
        <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Link
            href="/masuk?next=/ffs-lab"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-6 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
          >
            Masuk
          </Link>
          <Link
            href="/daftar"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-6 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
          >
            Daftar Gratis
          </Link>
        </div>
      </div>
    );
  }

  if (gateState === "NO_ACCESS") {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <div className="flex gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#0D9488]/10 text-[#0D9488]">
            <FlaskConical strokeWidth={2} className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-bold text-[#0F172A]">
              FFS Lab belum termasuk paket {packageName || "Free"}
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Workspace analisis interaktif tersedia di paket Plus dan Premium.
              Materi Level 1 dan Level 2 tetap dapat Anda pelajari.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E2E8F0] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-heading font-bold text-[#0F172A]">Plus</span>
              <span className="tabular-nums text-xs font-medium text-[#475569]">
                Rp15.000/bln
              </span>
            </div>
            <p className="mt-1 text-sm text-[#475569]">
              3 sesi FFS Lab per periode langganan (tanpa rollover).
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-heading font-bold text-[#0F172A]">
                Premium
              </span>
              <span className="tabular-nums text-xs font-medium text-[#475569]">
                Rp30.000/bln
              </span>
            </div>
            <p className="mt-1 text-sm text-[#475569]">
              Akses penuh FFS Lab selama langganan aktif (tunduk fair-use).
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <Link
            href="/paket"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
          >
            Lihat paket
          </Link>
          <Link
            href="/belajar/level-2"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
          >
            Belajar baca FFS di Level 2
          </Link>
        </div>
      </div>
    );
  }

  if (gateState === "EXPIRED") {
    const renewPrice =
      evaluation.packageCode === "PREMIUM" ? "Rp30.000" : "Rp15.000";
    return (
      <div className="space-y-4">
        <div
          role="alert"
          className="flex gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4"
        >
          <Lock
            strokeWidth={2}
            className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]"
          />
          <div className="text-sm">
            <p className="font-semibold text-[#0F172A]">
              Langganan {packageName || "Plus"} berakhir: akses FFS Lab terkunci
            </p>
            <p className="mt-0.5 text-[#475569]">
              Tidak ada masa tenggang. Perpanjang manual untuk melanjutkan;
              riwayat sesi lama Anda tetap tersimpan.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Link
            href="/akun/langganan"
            className="tabular-nums inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
          >
            Perpanjang manual · {renewPrice}
          </Link>
          <Link
            href="/paket"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
          >
            Lihat paket lain
          </Link>
        </div>
      </div>
    );
  }

  if (gateState === "ERROR") {
    return (
      <div className="space-y-4">
        <div
          role="alert"
          className="flex gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4"
        >
          <AlertTriangle
            strokeWidth={2}
            className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]"
          />
          <div className="text-sm">
            <p className="font-semibold text-[#0F172A]">
              Kami belum bisa memverifikasi paket Anda
            </p>
            <p className="mt-0.5 text-[#475569]">
              Demi keamanan, sesi baru ditahan sampai verifikasi berhasil. Kuota
              Anda tidak terpengaruh.
            </p>
          </div>
        </div>
        <div>
          <button
            type="button"
            onClick={onRetryVerification}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 sm:w-auto"
          >
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  if (gateState === "QUOTA_ZERO") {
    const limit = evaluation.limitValue ?? 3;
    const resetDate = formatShortDateId(evaluation.periodEndsAt);
    return (
      <div className="space-y-4">
        <div
          role="alert"
          className="flex gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4"
        >
          <Gauge
            strokeWidth={2}
            className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]"
          />
          <div className="text-sm">
            <p className="tabular-nums font-semibold text-[#0F172A]">
              Kuota sesi periode ini sudah habis ({evaluation.sessionsUsed}/
              {limit})
            </p>
            <p className="mt-0.5 text-[#475569]">
              Sesi baru tersedia mulai {resetDate} saat periode baru dimulai.
              Sisa sesi tidak dibawa ke periode berikutnya.
            </p>
          </div>
        </div>
        <div>
          <Link
            href="/paket"
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 sm:w-auto"
          >
            Bandingkan dengan Premium
          </Link>
        </div>
      </div>
    );
  }

  // ALLOWED_LIMITED (Plus) atau ALLOWED_FULL (Premium)
  const isLimited = gateState === "ALLOWED_LIMITED";

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
      <h2 className="font-heading text-lg font-bold text-[#0F172A]">
        Mulai workspace baru
      </h2>
      <p className="mt-1 text-sm text-[#475569]">
        Pilih satu produk FFS (data simulasi). Satu workspace = satu produk ={" "}
        {isLimited ? "1 sesi" : "1 sesi tercatat, tanpa kuota paket"}.
      </p>

      <div
        role="radiogroup"
        aria-label="Produk FFS"
        className="mt-4 grid gap-3 sm:grid-cols-2"
      >
        {products.map((product) => {
          const checked = selectedProductId === product.id;
          return (
            <label
              key={product.id}
              className={`block min-h-[48px] cursor-pointer rounded-xl border p-4 transition ${
                checked
                  ? "border-[#0D9488] bg-[#0D9488]/5 ring-1 ring-[#0D9488]"
                  : "border-[#E2E8F0] bg-white hover:border-slate-300"
              }`}
            >
              <input
                type="radio"
                name="ffs-product"
                value={product.id}
                checked={checked}
                onChange={() => onSelectProduct(product.id)}
                className="sr-only"
              />
              <span className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold text-[#0F172A]">
                  {product.name}
                </span>
                <span className="inline-flex shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-[#475569]">
                  {product.category}
                </span>
              </span>
              <span className="tabular-nums mt-1.5 block text-xs text-[#475569]">
                Risiko {product.riskProfile} · AUM {product.aumDisplay}
              </span>
              <span className="mt-0.5 block text-[11px] text-[#475569]">
                FFS per {product.ffsAsOf} · simulasi
              </span>
            </label>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="button"
          disabled={isStarting || !selectedProductId}
          onClick={onRequestStart}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white transition hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-slate-400 sm:w-auto"
        >
          {isStarting ? (
            <>
              <LoaderCircle strokeWidth={2} className="h-5 w-5 animate-spin" />
              Memulai…
            </>
          ) : (
            "Mulai workspace"
          )}
        </button>
        <span className="text-xs text-[#475569]">
          {isLimited
            ? "Kuota dipotong hanya setelah workspace siap."
            : "Akses penuh selama langganan aktif, tunduk pada fair-use."}
        </span>
      </div>
    </div>
  );
}
