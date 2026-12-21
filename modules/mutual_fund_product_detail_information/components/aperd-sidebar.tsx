"use client";

import Link from "next/link";
import { ArrowRight, FlaskConical } from "lucide-react";
import type {
  DetailAperdAvailabilityDTO,
  DetailAperdItemDTO,
} from "../types/product-detail";
import { formatDetailDate } from "./detail-badges";
import { PartialErrorCard } from "./detail-sections";

export function AperdAvailabilityCard({
  productId,
  availability,
  isAuthenticated,
  onRetry,
  onSelectHandoff,
  onCompareAperd,
}: {
  productId?: string;
  availability: DetailAperdAvailabilityDTO;
  isAuthenticated: boolean;
  onRetry: () => void;
  onSelectHandoff: (item: DetailAperdItemDTO) => void;
  onCompareAperd: () => void;
}) {
  return (
    <section
      id="aperd"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5"
    >
      <h2 className="font-heading text-lg font-bold text-[#0F172A]">
        Ketersediaan di APERD
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-[#475569]">
        Minimum pembelian dan ketentuan biaya berbeda tiap APERD.
      </p>

      <div className="mt-4">
        {availability.sectionStatus === "ERROR" ? (
          <PartialErrorCard
            title="Ketersediaan APERD"
            message={availability.errorMessage}
            onRetry={onRetry}
          />
        ) : availability.items.length === 0 ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm">
            <p className="font-semibold text-[#0F172A]">
              Ketersediaan belum terkonfirmasi.
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              {availability.emptyMessage ||
                "Kami belum memiliki APERD terverifikasi untuk produk ini, sehingga tombol lanjut tidak ditampilkan."}
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {availability.items.map((item) => {
              const badge =
                item.status === "AVAILABLE"
                  ? {
                      text: "Tersedia",
                      cls: "bg-[#0D9488]/10 text-[#0D9488]",
                    }
                  : item.status === "PENDING_VERIFICATION"
                    ? {
                        text: "Menunggu verifikasi",
                        cls: "bg-[#F59E0B]/20 text-[#92400E]",
                      }
                    : item.status === "OUTDATED_NEEDS_UPDATE"
                      ? {
                          text: "Perlu pembaruan",
                          cls: "bg-[#F59E0B]/15 text-[#92400E] border border-dashed border-[#F59E0B]",
                        }
                      : {
                          text: "Tidak tersedia",
                          cls: "bg-[#F1F5F9] text-[#475569]",
                        };
              return (
                <li
                  key={item.aperdId}
                  className="rounded-xl border border-[#E2E8F0] p-3.5 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0F172A]">
                      {item.aperdName}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                    >
                      {badge.text}
                    </span>
                  </div>

                  {item.status === "AVAILABLE" ? (
                    <>
                      <p className="mt-2 text-xs leading-relaxed text-[#475569] tabular-nums">
                        Min. beli{" "}
                        <strong className="text-[#0F172A]">
                          {item.minimumPurchaseLabel ?? "Sesuai ketentuan APERD"}
                        </strong>{" "}
                        · diverifikasi {formatDetailDate(item.verifiedAt)}
                      </p>
                      {item.feeSummary ? (
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {item.feeSummary}
                        </p>
                      ) : null}
                      {item.handoffEligible ? (
                        <button
                          type="button"
                          onClick={() => onSelectHandoff(item)}
                          className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
                        >
                          Lanjut ke {item.aperdName}
                        </button>
                      ) : null}
                    </>
                  ) : item.status === "PENDING_VERIFICATION" ? (
                    <p className="mt-2 text-xs text-[#64748B]">
                      Belum bisa dipastikan. Tidak ditampilkan sebagai tersedia.
                    </p>
                  ) : item.status === "OUTDATED_NEEDS_UPDATE" ? (
                    <p className="mt-2 text-xs text-[#64748B]">
                      Masa berlaku habis. Tidak ditampilkan sebagai terkini.
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {productId ? (
        <Link
          href={`/katalog/${encodeURIComponent(productId)}/aperd`}
          className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC]"
        >
          <span>Lihat semua ketersediaan APERD</span>
          <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </Link>
      ) : null}

      {availability.items.length > 0 && productId ? (
        <Link
          href={`/katalog/${encodeURIComponent(productId)}/bandingkan`}
          className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC]"
        >
          Bandingkan APERD
        </Link>
      ) : isAuthenticated && availability.items.length > 0 ? (
        <button
          type="button"
          onClick={onCompareAperd}
          className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC]"
        >
          Bandingkan APERD
        </button>
      ) : null}
    </section>
  );
}

export function FfsLabCtaCard({
  isAuthenticated,
  productId,
}: {
  isAuthenticated: boolean;
  productId?: string;
}) {
  const ffsHref = productId
    ? `/ffs-lab?productId=${encodeURIComponent(productId)}`
    : "/ffs-lab";
  return (
    <section className="rounded-2xl bg-[#0F172A] p-5 text-sm text-white">
      <div className="flex items-center gap-2 font-semibold">
        <FlaskConical
          className="h-5 w-5 text-[#80CBC4]"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span className="font-heading text-base">Orca FFS Lab</span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
        Bedah komponen Fund Fact Sheet produk ini secara interaktif sesuai hak
        akses paket Anda.
      </p>
      <Link
        href={isAuthenticated ? ffsHref : `/masuk?next=${encodeURIComponent(ffsHref)}`}
        className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
      >
        {isAuthenticated ? "Buka FFS Lab" : "Masuk untuk membuka"}
        <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </Link>
    </section>
  );
}

export function StickyMobileCta({
  verifiedAperd,
  onSelectHandoff,
}: {
  verifiedAperd: DetailAperdItemDTO | null;
  onSelectHandoff: (item: DetailAperdItemDTO) => void;
}) {
  if (!verifiedAperd) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8F0] bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
      <button
        type="button"
        onClick={() => onSelectHandoff(verifiedAperd)}
        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
      >
        Lanjut ke {verifiedAperd.aperdName}
        <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
