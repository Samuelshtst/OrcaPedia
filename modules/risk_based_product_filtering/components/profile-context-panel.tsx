"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  LogIn,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { PersonalFilterContextDTO } from "../types/risk-filter";

interface ProfileContextPanelProps {
  context: PersonalFilterContextDTO;
  personalEnabled: boolean;
  onTogglePersonal: (next: boolean) => void;
  isRulesetBlocked: boolean;
  isPrototype: boolean;
}

export function ProfileContextPanel({
  context,
  personalEnabled,
  onTogglePersonal,
  isRulesetBlocked,
  isPrototype,
}: ProfileContextPanelProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  // State 1: Visitor (belum masuk)
  if (!context.authenticated) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center gap-2 text-[#0F172A]">
          <LogIn className="h-5 w-5 text-[#0D9488]" strokeWidth={2} aria-hidden="true" />
          <h2 className="font-heading text-base font-bold">
            Masuk untuk menyaring sesuai profil
          </h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
          Masuk untuk menyaring sesuai profil risiko Anda. Filter kategori dan
          Manajer Investasi tetap dapat digunakan tanpa akun.
        </p>
        <Link
          href="/masuk"
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
        >
          Masuk
        </Link>
      </div>
    );
  }

  // State 2: Registered tanpa profil risiko
  if (!context.hasValidProfile) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center gap-2 text-[#0F172A]">
          <ClipboardList
            className="h-5 w-5 text-[#0D9488]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <h2 className="font-heading text-base font-bold">
            Selesaikan asesmen risiko dulu
          </h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
          Untuk menyaring sesuai profil, selesaikan asesmen risiko terlebih
          dahulu. Katalog umum tetap dapat Anda jelajahi.
        </p>
        <Link
          href="/asesmen"
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
        >
          Mulai Asesmen
        </Link>
      </div>
    );
  }

  // State 3: Punya profil risiko (termasuk chip Kesiapan Finansial terpisah)
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
              Profil Anda (dari asesmen)
            </p>
            <div className="mt-1 flex items-center gap-2 lg:hidden">
              <span className="font-heading text-sm font-bold text-[#0F172A]">
                {context.riskCategoryLabel}
              </span>
              {context.horizonOptionLabel && (
                <span className="text-xs text-[#475569]">
                  · {context.horizonOptionLabel}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            aria-expanded={mobileExpanded}
            aria-label={mobileExpanded ? "Tutup detail profil" : "Buka detail profil"}
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] text-[#475569] lg:hidden"
          >
            {mobileExpanded ? (
              <ChevronUp className="h-4 w-4" strokeWidth={2} />
            ) : (
              <ChevronDown className="h-4 w-4" strokeWidth={2} />
            )}
          </button>
        </div>

        <dl
          className={`mt-4 space-y-3 text-sm ${
            mobileExpanded ? "block" : "hidden lg:block"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#475569]">Kategori risiko</dt>
            <dd className="inline-flex items-center rounded-lg bg-[#0D9488]/10 px-2.5 py-1 text-xs font-bold text-[#0F766E]">
              {context.riskCategoryLabel}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-3">
            <dt className="shrink-0 text-[#475569]">Tujuan</dt>
            <dd className="text-right font-medium text-[#0F172A]">
              {context.goalOptionLabel ?? "Belum tercatat"}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-3">
            <dt className="shrink-0 text-[#475569]">Horizon</dt>
            <dd className="text-right font-medium text-[#0F172A] tabular-nums">
              {context.horizonOptionLabel ?? "Belum tercatat"}
            </dd>
          </div>
        </dl>

        {/* Readiness Chip terpisah (BR-08, DT-26 §4.1) */}
        <div className="mt-4 border-t border-[#E2E8F0] pt-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
            Kesiapan finansial (terpisah)
          </p>
          {context.isFinanciallyNotReady ? (
            <div className="mt-2 rounded-xl border border-[#F59E0B] bg-[#F59E0B]/10 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#92400E]">
                <AlertTriangle
                  className="h-4 w-4 shrink-0 text-[#D97706]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>Belum Siap Berinvestasi</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#78350F]">
                Ini status terpisah dari kategori risiko. Anda tetap dapat
                membaca katalog; kami sarankan mulai dari panduan dana darurat.
              </p>
              <Link
                href="/foundation"
                className="mt-2 inline-flex min-h-12 items-center text-xs font-semibold text-[#92400E] underline underline-offset-2 hover:text-[#78350F]"
              >
                Lihat panduan dana darurat
              </Link>
            </div>
          ) : context.financialReadinessLabel ? (
            <div className="mt-2 flex items-center gap-2 rounded-xl bg-[#0D9488]/10 px-3 py-2 text-xs font-semibold text-[#0F766E]">
              <ShieldCheck
                className="h-4 w-4 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{context.financialReadinessLabel}</span>
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-[#475569]">
              Status kesiapan finansial belum tercatat pada hasil asesmen Anda.
            </p>
          )}
        </div>

        {/* Toggle Saring sesuai profil Anda */}
        <div className="mt-4 border-t border-[#E2E8F0] pt-4">
          <div className="flex min-h-12 items-center justify-between gap-3">
            <span
              id="personal-filter-switch-label"
              className="text-sm font-semibold text-[#0F172A]"
            >
              Saring sesuai profil Anda
            </span>
            <button
              type="button"
              role="switch"
              aria-labelledby="personal-filter-switch-label"
              aria-checked={personalEnabled && !isRulesetBlocked}
              disabled={isRulesetBlocked}
              onClick={() => onTogglePersonal(!personalEnabled)}
              className="inline-flex min-h-12 items-center px-1 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                  personalEnabled && !isRulesetBlocked
                    ? "bg-[#0D9488]"
                    : "bg-[#CBD5E1]"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    personalEnabled && !isRulesetBlocked
                      ? "translate-x-6"
                      : "translate-x-1"
                  }`}
                />
              </span>
            </button>
          </div>
          {isRulesetBlocked && (
            <p className="mt-1 flex items-start gap-1.5 text-xs text-[#92400E]">
              <ShieldAlert
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>
                Dimatikan sementara karena ruleset aktif belum tersedia.
              </span>
            </p>
          )}

          {!isPrototype && (
            <Link
              href="/asesmen"
              className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC]"
            >
              <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Perbarui asesmen</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
