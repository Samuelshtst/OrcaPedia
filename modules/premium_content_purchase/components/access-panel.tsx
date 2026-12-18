"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleAlert,
  CirclePlay,
  Clock3,
  Info,
  Layers,
  Library,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { AdvancedLearningUnit } from "@/modules/advanced_learning/types/advanced-learning";
import { formatRupiah } from "../data/premium-content-purchase";
import type {
  PendingContentOrder,
  PurchaseSystemCondition,
  ReadPurchaseOfferResponse,
  UserLearningUnitPurchase,
  UserPackageScenario,
} from "../types/premium-content-purchase";

type AccessPanelProps = {
  unit: AdvancedLearningUnit;
  scenario: UserPackageScenario;
  condition: PurchaseSystemCondition;
  offer: ReadPurchaseOfferResponse;
  activePurchase: UserLearningUnitPurchase | null;
  pendingOrder: PendingContentOrder | null;
  plusCreditsRemaining: number;
  isUnlockedByPlus: boolean;
  onStartPurchase: () => void;
  onCheckPendingStatus: () => void;
  onOpenCreditConfirm: () => void;
  onOpenUnlockedContent: () => void;
  onRetryVerification: () => void;
};

const DISCLAIMER_TEXT =
  "Ini pembayaran layanan edukasi OrcaPedia. Bukan pembelian unit penyertaan reksa dana. OrcaPedia tidak menerima dana investasi.";

export function AccessPanel({
  unit,
  scenario,
  condition,
  offer,
  activePurchase,
  pendingOrder,
  plusCreditsRemaining,
  isUnlockedByPlus,
  onStartPurchase,
  onCheckPendingStatus,
  onOpenCreditConfirm,
  onOpenUnlockedContent,
  onRetryVerification,
}: AccessPanelProps) {
  const isUnitWithheld =
    condition === "unit_withheld" ||
    activePurchase?.contentAvailability === "WITHHELD";

  const disclaimerBlock = (
    <div
      role="note"
      className="mt-4 flex gap-2 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-xs leading-5 text-[#475569]"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
      <p>{DISCLAIMER_TEXT}</p>
    </div>
  );

  // 1. Fail-closed: verification / entitlement service unavailable (EF-08 / EF-09 / EF-10)
  if (condition === "service_unavailable") {
    return (
      <section
        aria-label="Panel akses"
        className="rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-5"
      >
        <div className="flex items-start gap-3">
          <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" strokeWidth={2} />
          <div>
            <h2 className="font-heading text-lg font-bold text-[#0F172A]">
              Akses belum dapat diverifikasi
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#475569]">
              Kami belum dapat memverifikasi akses Anda. Tidak ada tagihan dibuat. Coba lagi sebentar lagi.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetryVerification}
          className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={2} />
          Coba lagi
        </button>
        {disclaimerBlock}
      </section>
    );
  }

  // 2. Unit withheld (AF-12 / EF-14)
  if (isUnitWithheld) {
    return (
      <section
        aria-label="Panel akses"
        className="rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-5"
      >
        <div className="flex items-start gap-3">
          <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" strokeWidth={2} />
          <div>
            <h2 className="font-heading text-lg font-bold text-[#0F172A]">
              Materi sementara tidak tersedia
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#475569]">
              {activePurchase
                ? "Materi sementara tidak tersedia. Kepemilikan Anda tetap aman dan tercatat di My Library."
                : "Materi sementara ditahan karena peninjauan kepatuhan atau ketersediaan. Pembelian baru tidak tersedia saat ini."}
            </p>
          </div>
        </div>
        {activePurchase && (
          <Link
            href="/my-library"
            className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#0D9488] bg-white px-4 text-sm font-semibold text-[#0D9488] transition hover:bg-[#0D9488] hover:text-white"
          >
            <Library className="h-4 w-4" strokeWidth={2} />
            Lihat di My Library
          </Link>
        )}
        {disclaimerBlock}
      </section>
    );
  }

  // 3. Already owned via PB-16 ACTIVE purchase (AF-02 / AF-10: persists even if subscription expired)
  if (scenario !== "visitor" && activePurchase) {
    return (
      <section
        aria-label="Panel akses"
        className="rounded-2xl border border-[#0D9488]/40 bg-white p-5 shadow-xs"
      >
        <div className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-3 text-xs font-semibold text-[#0D9488]">
          <Check className="h-3.5 w-3.5" strokeWidth={2} />
          Dimiliki satuan
        </div>
        <h2 className="mt-3 font-heading text-lg font-bold text-[#0F172A]">
          Anda memiliki unit ini
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-[#475569]">
          Tersimpan di My Library dan tetap milik Anda walau langganan berakhir.
        </p>
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={onOpenUnlockedContent}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0B7F75]"
          >
            Buka materi
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </button>
          <Link
            href="/my-library"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#0D9488] px-4 text-sm font-semibold text-[#0D9488] transition hover:bg-[#0D9488]/5"
          >
            <Library className="h-4 w-4" strokeWidth={2} />
            Buka dari My Library
          </Link>
        </div>
        {disclaimerBlock}
      </section>
    );
  }

  // 4. Visitor (AF-01)
  if (scenario === "visitor") {
    const returnTo = encodeURIComponent(`/belajar/level-3/${unit.slug}`);
    return (
      <section
        aria-label="Panel akses"
        className="rounded-2xl border border-[#E2E8F0] bg-white p-5"
      >
        <div className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#F9FAFB] px-3 text-xs font-semibold text-[#475569]">
          <LockKeyhole className="h-3.5 w-3.5" strokeWidth={2} />
          Preview saja
        </div>
        <h2 className="mt-3 font-heading text-lg font-bold text-[#0F172A]">
          Masuk untuk membeli atau membuka akses
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-[#475569]">
          Masuk ke akun OrcaPedia untuk memeriksa hak paket Anda atau membeli unit ini secara satuan (khusus paket Basic aktif).
        </p>
        <div className="mt-4 space-y-2">
          <Link
            href={`/masuk?return_to=${returnTo}`}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0B7F75]"
          >
            Masuk
          </Link>
          <Link
            href={`/daftar?return_to=${returnTo}`}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#0D9488] px-4 text-sm font-semibold text-[#0D9488] transition hover:bg-[#0D9488]/5"
          >
            Daftar Gratis
          </Link>
        </div>
        {disclaimerBlock}
      </section>
    );
  }

  // 5. Premium active (AF-03) — no per-unit purchase option
  if (scenario === "PREMIUM_ACTIVE") {
    return (
      <section
        aria-label="Panel akses"
        className="rounded-2xl border border-[#0D9488]/40 bg-white p-5"
      >
        <div className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#0F172A] px-3 text-xs font-semibold text-white">
          <Sparkles className="h-3.5 w-3.5 text-[#80CBC4]" strokeWidth={2} />
          Termasuk paket Premium
        </div>
        <h2 className="mt-3 font-heading text-lg font-bold text-[#0F172A]">
          Termasuk di paket Premium
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-[#475569]">
          Termasuk di paket Premium. Tidak ada tagihan tambahan selama langganan Anda aktif.
        </p>
        <button
          type="button"
          onClick={onOpenUnlockedContent}
          className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0B7F75]"
        >
          Buka materi
          <ArrowRight className="h-4 w-4" strokeWidth={2} />
        </button>
        {disclaimerBlock}
      </section>
    );
  }

  // 6. Plus package (AF-04) — credit only, NO per-unit purchase option
  if (scenario === "PLUS_WITH_CREDITS" || scenario === "PLUS_NO_CREDITS") {
    const effectiveCredits = scenario === "PLUS_NO_CREDITS" ? 0 : plusCreditsRemaining;

    if (isUnlockedByPlus) {
      return (
        <section
          aria-label="Panel akses"
          className="rounded-2xl border border-[#0D9488]/40 bg-white p-5"
        >
          <div className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-3 text-xs font-semibold text-[#0D9488]">
            <Layers className="h-3.5 w-3.5" strokeWidth={2} />
            Kredit Plus aktif
          </div>
          <h2 className="mt-3 font-heading text-lg font-bold text-[#0F172A]">
            Unit terbuka dengan kredit Plus
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-[#475569]">
            Akses ini berasal dari kredit paket Plus dan berlaku selama periode langganan (tidak tersimpan sebagai kepemilikan permanen di My Library).
          </p>
          <button
            type="button"
            onClick={onOpenUnlockedContent}
            className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0B7F75]"
          >
            Buka materi
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </button>
          {disclaimerBlock}
        </section>
      );
    }

    if (effectiveCredits > 0) {
      return (
        <section
          aria-label="Panel akses"
          className="rounded-2xl border border-[#80CBC4] bg-white p-5"
        >
          <div className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-3 text-xs font-semibold text-[#0D9488]">
            <Layers className="h-3.5 w-3.5" strokeWidth={2} />
            Paket Plus
          </div>
          <h2 className="mt-3 font-heading text-lg font-bold text-[#0F172A]">
            Pakai 1 kredit Level 3
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-[#475569]">
            Sisa kredit periode ini:{" "}
            <span className="tabular-nums font-semibold text-[#0F172A]">
              {effectiveCredits} dari 3
            </span>
            . Akses berbasis kredit mengikuti periode langganan Plus dan bukan kepemilikan My Library.
          </p>
          <button
            type="button"
            onClick={onOpenCreditConfirm}
            className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0B7F75]"
          >
            Gunakan 1 kredit
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </button>
          {disclaimerBlock}
        </section>
      );
    }

    return (
      <section
        aria-label="Panel akses"
        className="rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-5"
      >
        <div className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#F59E0B]/15 px-3 text-xs font-semibold text-[#92400E]">
          <Clock3 className="h-3.5 w-3.5" strokeWidth={2} />
          Kredit Plus habis (0/3)
        </div>
        <h2 className="mt-3 font-heading text-lg font-bold text-[#0F172A]">
          Kredit periode ini habis
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-[#475569]">
          Kredit periode ini habis. Reset pada 1 Jan 2027. Anda tidak dapat membeli satuan dengan paket Plus.
        </p>
        <Link
          href="/paket"
          className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
        >
          Lihat Premium
          <ArrowRight className="h-4 w-4" strokeWidth={2} />
        </Link>
        {disclaimerBlock}
      </section>
    );
  }

  // 7. Free package (AF-17) or Basic expired — NO purchase button
  if (scenario === "FREE" || scenario === "BASIC_EXPIRED") {
    return (
      <section
        aria-label="Panel akses"
        className="rounded-2xl border border-[#E2E8F0] bg-white p-5"
      >
        <div className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#F9FAFB] px-3 text-xs font-semibold text-[#475569]">
          <LockKeyhole className="h-3.5 w-3.5" strokeWidth={2} />
          {scenario === "FREE" ? "Paket Free · Preview" : "Basic berakhir"}
        </div>
        <h2 className="mt-3 font-heading text-lg font-bold text-[#0F172A]">
          {scenario === "FREE"
            ? "Anda mendapat preview"
            : "Aktifkan Basic untuk membeli satuan"}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-[#475569]">
          {scenario === "FREE"
            ? "Anda mendapat preview. Pembelian satuan tersedia untuk paket Basic aktif."
            : "Langganan Basic Anda telah berakhir. Aktifkan kembali paket Basic untuk membeli unit Level 3 secara satuan, atau pilih Plus/Premium."}
        </p>
        <ul className="mt-4 space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3 text-xs leading-5 text-[#475569]">
          <li>
            <strong className="text-[#0F172A]">Basic:</strong> Akses Level 2 tanpa batas + opsi beli satuan Level 3.
          </li>
          <li>
            <strong className="text-[#0F172A]">Plus:</strong> 3 kredit Level 3 per periode langganan (tidak rollover).
          </li>
          <li>
            <strong className="text-[#0F172A]">Premium:</strong> Akses penuh seluruh Level 3 selama aktif.
          </li>
        </ul>
        <Link
          href="/paket"
          className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0B7F75]"
        >
          Lihat paket
          <ArrowRight className="h-4 w-4" strokeWidth={2} />
        </Link>
        {disclaimerBlock}
      </section>
    );
  }

  // 8. Basic active — eligible for one-time purchase (PB-16)
  const hasPending = Boolean(pendingOrder) || condition === "payment_pending";

  if (hasPending) {
    return (
      <section
        aria-label="Panel akses"
        className="rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-5"
      >
        <div className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#F59E0B]/15 px-3 text-xs font-semibold text-[#92400E]">
          <Clock3 className="h-3.5 w-3.5" strokeWidth={2} />
          Menunggu pembayaran
        </div>
        <h2 className="mt-3 font-heading text-lg font-bold text-[#0F172A]">
          Menunggu konfirmasi pembayaran
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-[#475569]">
          Menunggu konfirmasi pembayaran. Akses penuh belum aktif hingga pembayaran terverifikasi server.
        </p>
        {pendingOrder && (
          <p className="mt-2 tabular-nums text-xs font-semibold text-[#92400E]">
            Ref order: {pendingOrder.orderId} · {formatRupiah(pendingOrder.priceAmount)}
          </p>
        )}
        <button
          type="button"
          onClick={onCheckPendingStatus}
          className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
        >
          Cek status
          <ArrowRight className="h-4 w-4" strokeWidth={2} />
        </button>
        {disclaimerBlock}
      </section>
    );
  }

  if (!offer.purchaseAvailable || offer.priceAmount === null) {
    return (
      <section
        aria-label="Panel akses"
        className="rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-5"
      >
        <div className="flex items-start gap-3">
          <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" strokeWidth={2} />
          <div>
            <h2 className="font-heading text-lg font-bold text-[#0F172A]">
              Pembelian satuan sedang tidak tersedia
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[#475569]">
              Penawaran untuk unit ini sedang dijeda sementara. Anda tetap dapat membaca preview atau memeriksa kembali nanti.
            </p>
          </div>
        </div>
        {disclaimerBlock}
      </section>
    );
  }

  // Price Card (WF-16 C5)
  const displayPrice = condition === "price_changed" ? 5000 : offer.priceAmount;

  return (
    <section
      aria-label="Panel akses beli satuan"
      className="rounded-2xl border border-[#80CBC4] bg-white p-5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-[#0D9488]">
          Beli satuan
        </span>
        <span className="inline-flex items-center rounded-full bg-[#F9FAFB] px-2.5 py-1 text-[11px] font-semibold text-[#475569]">
          v{condition === "price_changed" ? 1 : offer.offerVersionNumber} (simulasi)
        </span>
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <p className="font-heading text-3xl font-bold tabular-nums text-[#0F172A]">
          {formatRupiah(displayPrice)}
        </p>
        <span className="text-xs font-medium text-[#475569]">· sekali bayar</span>
      </div>

      {/* Bracket: 1 unit, 1 harga */}
      <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-3">
        <p className="text-xs font-semibold text-[#0F172A]">
          1 unit, 1 harga: {unit.hasVideo ? "artikel dan video" : "artikel lengkap"}
        </p>
        <ul className="mt-2 space-y-1.5 text-xs text-[#475569]">
          <li className="flex items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 text-[#0D9488]" strokeWidth={2} />
            <span>Artikel lengkap + kuis unit</span>
          </li>
          {unit.hasVideo && (
            <li className="flex items-center gap-2">
              <CirclePlay className="h-3.5 w-3.5 text-[#0D9488]" strokeWidth={2} />
              <span>Video pembahasan penuh</span>
            </li>
          )}
        </ul>
      </div>

      <ul className="mt-4 space-y-2 text-xs leading-5 text-[#475569]">
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
          <span>Akses penuh unit ini, termasuk versi terbaru unit yang sama.</span>
        </li>
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
          <span>Tersimpan di My Library dan tetap milik Anda walau langganan berakhir.</span>
        </li>
        <li className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
          <span>Sekali bayar. Tanpa perpanjangan otomatis.</span>
        </li>
      </ul>

      <button
        type="button"
        onClick={onStartPurchase}
        className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0B7F75]"
      >
        Beli satuan
        <ArrowRight className="h-4 w-4" strokeWidth={2} />
      </button>

      {disclaimerBlock}
    </section>
  );
}
