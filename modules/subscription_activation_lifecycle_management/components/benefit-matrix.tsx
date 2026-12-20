"use client";

import Link from "next/link";
import { Check, ChevronDown, Minus } from "lucide-react";
import type { SubscriptionBenefitCode, SubscriptionPackageCode } from "@prisma/client";
import { formatRupiah } from "@/shared/lib/format";
import type { PackageComparisonColumnDTO } from "../types/subscription-lifecycle";

const BENEFIT_ROWS: Array<{
  code: SubscriptionBenefitCode;
  label: string;
}> = [
  { code: "LEVEL_1_ACCESS", label: "Materi Level 1 (Foundation)" },
  { code: "LEVEL_2_ACCESS", label: "Materi Level 2 (Intermediate)" },
  { code: "LEVEL_3_ACCESS", label: "Materi Level 3 (Advanced)" },
  { code: "QUIZ_PROGRESS", label: "Kuis & Pelacakan Progres" },
  { code: "FFS_LAB", label: "Orca FFS Lab" },
  { code: "ADVANCED_SIMULATION", label: "Simulasi Lanjutan" },
  { code: "SONAR_PREMIUM_INSIGHT", label: "Sonar Premium Insight" },
];

/**
 * BenefitMatrix WF-20 §4:
 * Membandingkan paket dari sumber katalog PB-15 dan menandai paket aktif (✓).
 * Penggunaan sesi FFS Lab dicatat oleh PB-21, bukan di sini.
 */
export function BenefitMatrix({
  catalog,
  activePackageCode,
  isPaidActive,
}: {
  catalog: PackageComparisonColumnDTO[];
  activePackageCode: SubscriptionPackageCode;
  isPaidActive: boolean;
}) {
  const paidPackages = catalog.filter((p) => p.packageCode !== "FREE");
  const effectiveActiveCode: SubscriptionPackageCode =
    activePackageCode === "FREE" || isPaidActive ? activePackageCode : "FREE";

  return (
    <section
      id="benefit-paket"
      aria-label="Benefit paket langganan"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#0F172A]">
            Benefit Paket Langganan
          </h2>
          <p className="mt-0.5 text-xs text-[#475569]">
            Hak akses dihitung server-side dari katalog PB-15 dan periode aktif
            Anda.
          </p>
        </div>
        <Link
          href="/ffs-lab"
          className="inline-flex min-h-12 items-center text-xs font-semibold text-[#0D9488] underline-offset-2 hover:underline"
        >
          Kelola sesi di Orca FFS Lab →
        </Link>
      </div>

      {/* Desktop Table */}
      <div className="mt-4 hidden overflow-x-auto sm:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E2E8F0]">
              <th className="py-3 pr-3 text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Fasilitas
              </th>
              {paidPackages.map((pkg) => {
                const isCurrent = pkg.packageCode === effectiveActiveCode;
                return (
                  <th
                    key={pkg.packageId}
                    className={`px-3 py-3 text-center ${
                      isCurrent ? "rounded-t-xl bg-teal-50/70" : ""
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5 font-heading font-bold text-[#0F172A]">
                      <span>{pkg.packageName}</span>
                      {isCurrent && (
                        <span
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0D9488] text-white"
                          title="Paket aktif Anda"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2} />
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-[#475569] tabular-nums">
                      {formatRupiah(pkg.priceAmount)}/bln
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {BENEFIT_ROWS.map((row) => (
              <tr key={row.code}>
                <td className="py-3 pr-3 font-medium text-[#0F172A]">
                  {row.label}
                </td>
                {paidPackages.map((pkg) => {
                  const isCurrent = pkg.packageCode === effectiveActiveCode;
                  const b = pkg.benefits.find((x) => x.benefitCode === row.code);
                  const noAccess = !b || b.accessMode === "NO_ACCESS";
                  return (
                    <td
                      key={`${pkg.packageId}-${row.code}`}
                      className={`px-3 py-3 text-center text-xs ${
                        isCurrent ? "bg-teal-50/40 font-semibold text-[#0F172A]" : "text-[#475569]"
                      }`}
                    >
                      {noAccess ? (
                        <span className="inline-flex items-center justify-center text-slate-400">
                          <Minus className="h-4 w-4" strokeWidth={2} />
                        </span>
                      ) : (
                        b.displayLabel
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Accordion */}
      <div className="mt-4 space-y-2 sm:hidden">
        {paidPackages.map((pkg) => {
          const isCurrent = pkg.packageCode === effectiveActiveCode;
          return (
            <details
              key={pkg.packageId}
              open={isCurrent}
              className={`group rounded-xl border ${
                isCurrent
                  ? "border-teal-300 bg-teal-50/30"
                  : "border-[#E2E8F0] bg-[#F9FAFB]"
              }`}
            >
              <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="font-heading text-sm font-bold text-[#0F172A]">
                    {pkg.packageName}
                  </span>
                  {isCurrent && (
                    <span className="rounded-full bg-[#0D9488] px-2 py-0.5 text-[11px] font-semibold text-white">
                      Aktif
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#475569] tabular-nums">
                    {formatRupiah(pkg.priceAmount)}/bln
                  </span>
                  <ChevronDown
                    className="h-4 w-4 text-[#475569] transition-transform group-open:rotate-180"
                    strokeWidth={2}
                  />
                </div>
              </summary>
              <ul className="space-y-2 border-t border-[#E2E8F0] px-4 py-3 text-xs">
                {BENEFIT_ROWS.map((row) => {
                  const b = pkg.benefits.find((x) => x.benefitCode === row.code);
                  return (
                    <li
                      key={`${pkg.packageId}-m-${row.code}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="text-[#475569]">{row.label}</span>
                      <span className="text-right font-medium text-[#0F172A]">
                        {!b || b.accessMode === "NO_ACCESS"
                          ? "Tidak tersedia"
                          : b.displayLabel}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>
    </section>
  );
}
