"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  Compass,
  FlaskConical,
  Info,
  Layers,
  LayoutDashboard,
  ShieldCheck,
  UserRound,
  Waves,
  X,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import type {
  BenefitLimitUnit,
  BenefitCode,
  PackageCode,
  SubscriptionPackage,
  SubscriptionPackageBenefit,
  SubscriptionPackageCatalog,
} from "../types/subscription-package";

type UserScenario = "visitor" | PackageCode;
type CatalogScenario =
  | "published"
  | "paid-unavailable"
  | "service-error"
  | "offer-updated";

type DialogState =
  | { kind: "login"; code: PackageCode }
  | { kind: "summary"; code: PackageCode; storageError?: string }
  | { kind: "downgrade"; code: PackageCode }
  | { kind: "stale"; code: PackageCode; previousPrice: number; newPrice: number }
  | { kind: "handoff"; code: PackageCode; packageVersionId: string };

type RevisedOffer = {
  code: PackageCode;
  price: number;
  versionId: string;
};

const DEMO_SESSION_KEY = "orcapedia-demo-session";
const VALID_PACKAGE_CODES: PackageCode[] = ["FREE", "BASIC", "PLUS", "PREMIUM"];

function isPackageCode(value: unknown): value is PackageCode {
  return (
    typeof value === "string" &&
    VALID_PACKAGE_CODES.includes(value as PackageCode)
  );
}

function readValidLocalSession(): { name?: string; expiresAt: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { name?: string; expiresAt?: number };
    if (typeof parsed.expiresAt !== "number" || parsed.expiresAt <= Date.now()) {
      return null;
    }
    return { name: parsed.name, expiresAt: parsed.expiresAt };
  } catch {
    return null;
  }
}

const benefitRows: {
  code: BenefitCode;
  title: string;
  description: string;
}[] = [
  {
    code: "LEVEL_1_ACCESS",
    title: "Level 1: Foundation",
    description: "Seluruh materi dasar tersedia gratis tanpa batas untuk semua paket.",
  },
  {
    code: "LEVEL_2_ACCESS",
    title: "Level 2: Intermediate",
    description:
      "Paket Free memperoleh tiga unit materi dalam periode lima jam; paket berbayar mendapat akses tanpa batas selama aktif.",
  },
  {
    code: "LEVEL_3_ACCESS",
    title: "Level 3: Advanced",
    description:
      "Free mendapat preview, Basic membeli materi satuan, Plus mendapat kredit bulanan, dan Premium mendapat akses penuh.",
  },
  {
    code: "QUIZ_PROGRESS",
    title: "Kuis dan progres belajar",
    description: "Cakupan kuis mengikuti level materi yang tersedia pada paket.",
  },
  {
    code: "FFS_LAB",
    title: "Orca FFS Lab",
    description:
      "Ketentuan sesi, batas idle, dan kondisi kegagalan sebelum workspace aktif dijelaskan sesuai paket.",
  },
  {
    code: "ADVANCED_SIMULATION",
    title: "Advanced Simulation",
    description:
      "Penggunaan Plus tidak rollover; kegagalan sebelum hasil simulasi terbentuk tidak mengurangi kuota.",
  },
  {
    code: "SONAR_PREMIUM_INSIGHT",
    title: "Sonar Premium Insight",
    description: "Insight berkala untuk pembelajaran, bukan saran membeli atau menjual.",
  },
];

const packageIcons = {
  FREE: Compass,
  BASIC: BookOpen,
  PLUS: Layers,
  PREMIUM: Waves,
} as const;

const packageCardStyles: Record<PackageCode, string> = {
  FREE: "border-[#E2E8F0]",
  BASIC: "border-[#E2E8F0]",
  PLUS: "border-[#80CBC4] ring-1 ring-[#80CBC4]",
  PREMIUM: "border-[#E2E8F0]",
};

const rank: Record<PackageCode, number> = {
  FREE: 0,
  BASIC: 1,
  PLUS: 2,
  PREMIUM: 3,
};

const limitUnitLabels: Record<BenefitLimitUnit, string> = {
  LEARNING_UNIT: "unit materi",
  CREDIT: "kredit",
  SESSION: "sesi",
  SIMULATION_RUN: "penggunaan simulasi",
};

function formatPrice(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatEffectiveDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function benefitFor(
  plan: SubscriptionPackage,
  code: BenefitCode,
): SubscriptionPackageBenefit {
  const result = plan.version.benefits.find((item) => item.code === code);
  if (!result) {
    throw new Error(`Benefit ${code} tidak tersedia untuk paket ${plan.code}.`);
  }
  return result;
}

function compareLabel(benefit: SubscriptionPackageBenefit) {
  return benefit.label;
}

function CatalogBenefitDetail({
  benefit,
}: {
  benefit: SubscriptionPackageBenefit;
}) {
  return (
    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
      <div>
        <dt className="text-[#475569]">Akses</dt>
        <dd className="mt-1 font-semibold">{benefit.label}</dd>
      </div>
      {benefit.limitValue !== undefined && benefit.limitUnit && (
        <div>
          <dt className="text-[#475569]">Batas</dt>
          <dd className="mt-1 font-semibold">
            {benefit.limitValue} {limitUnitLabels[benefit.limitUnit]}
          </dd>
        </div>
      )}
      {benefit.periodUnit && benefit.periodValue !== undefined && (
        <div>
          <dt className="text-[#475569]">Periode reset</dt>
          <dd className="mt-1 font-semibold">
            Setiap {benefit.periodValue}{" "}
            {benefit.periodUnit === "HOUR" ? "jam" : "bulan"}
          </dd>
        </div>
      )}
      {benefit.limitValue !== undefined && (
        <div>
          <dt className="text-[#475569]">Sisa penggunaan</dt>
          <dd className="mt-1 font-semibold">
            {benefit.rolloverAllowed ? "Dibawa ke periode berikutnya" : "Tidak dibawa"}
          </dd>
        </div>
      )}
      {benefit.terms && (
        <div className="sm:col-span-2">
          <dt className="text-[#475569]">Ketentuan</dt>
          <dd className="mt-1 leading-6">{benefit.terms}</dd>
        </div>
      )}
    </dl>
  );
}

export function SubscriptionPackageManagementPage({
  catalog,
}: {
  catalog: SubscriptionPackageCatalog;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const hasManualScenarioOverrideRef = useRef(false);
  const [userScenario, setUserScenario] = useState<UserScenario>("visitor");
  const [activePeriodEndsAt, setActivePeriodEndsAt] = useState<string | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [authUserName, setAuthUserName] = useState<string | null>(null);
  const [isUsingDemoOverride, setIsUsingDemoOverride] = useState(false);
  const [catalogScenario, setCatalogScenario] =
    useState<CatalogScenario>("published");
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [detailCode, setDetailCode] = useState<BenefitCode | null>(null);
  const [catalogVersion, setCatalogVersion] = useState(catalog.versionNumber);
  const [revisedOffer, setRevisedOffer] = useState<RevisedOffer | null>(null);
  const [dbVersionMap, setDbVersionMap] = useState<
    Partial<
      Record<
        PackageCode,
        {
          packageVersionId: string;
          priceAmount: number;
          versionNumber: number;
          effectiveFrom: string;
        }
      >
    >
  >({});

  useEffect(() => {
    let cancelled = false;
    fetch("/api/packages", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            packages?: Array<{
              packageCode: string;
              version?: {
                packageVersionId: string;
                priceAmount: number;
                versionNumber: number;
                effectiveFrom: string;
              };
            }>;
          } | null
        ) => {
          if (cancelled || !data?.ok || !Array.isArray(data.packages)) return;
          const nextMap: typeof dbVersionMap = {};
          for (const pkg of data.packages) {
            if (isPackageCode(pkg.packageCode) && pkg.version?.packageVersionId) {
              nextMap[pkg.packageCode] = {
                packageVersionId: pkg.version.packageVersionId,
                priceAmount: pkg.version.priceAmount,
                versionNumber: pkg.version.versionNumber,
                effectiveFrom: pkg.version.effectiveFrom,
              };
            }
          }
          setDbVersionMap(nextMap);
        }
      )
      .catch(() => {
        // Fallback ke katalog statis bila DB katalog sementara tidak dapat dijangkau
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const applyAuthenticatedFallback = (name?: string) => {
      if (cancelled) return;
      setAuthUserName(name && name.trim() ? name : "Pengguna");
      if (!hasManualScenarioOverrideRef.current) {
        setUserScenario("FREE");
        setIsUsingDemoOverride(false);
      }
    };

    const localSession = readValidLocalSession();
    if (localSession) {
      applyAuthenticatedFallback(localSession.name);
    }

    const syncSession = async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as {
            authenticated?: boolean;
            expiresAt?: string;
            user?: { fullName?: string; contactValue?: string };
          };

          if (cancelled) return;

          if (data?.authenticated && data.user) {
            const fullName = data.user.fullName?.trim() || "Pengguna";
            const expMs = data.expiresAt
              ? new Date(data.expiresAt).getTime()
              : Date.now() + 24 * 60 * 60 * 1000;

            try {
              window.sessionStorage.setItem(
                DEMO_SESSION_KEY,
                JSON.stringify({
                  name: fullName,
                  identifier: data.user.contactValue ?? "",
                  expiresAt: expMs,
                }),
              );
            } catch {
              // Abaikan bila sessionStorage tidak tersedia
            }

            let resolvedPlan: PackageCode = "FREE";
            let resolvedActiveEndsAt: string | null = null;
            try {
              const subRes = await fetch("/api/subscriptions", {
                cache: "no-store",
              });
              if (subRes.ok) {
                const subData = (await subRes.json()) as {
                  ok?: boolean;
                  subscription?: {
                    packageCode?: string;
                    subscriptionKind?: string;
                    effectiveStatus?: string;
                    activePeriod?: { endsAt?: string | null } | null;
                  };
                };
                if (
                  subData?.ok &&
                  subData.subscription &&
                  isPackageCode(subData.subscription.packageCode)
                ) {
                  const isPaidActive =
                    subData.subscription.subscriptionKind === "PAID" &&
                    (subData.subscription.effectiveStatus === "ACTIVE" ||
                      subData.subscription.effectiveStatus === "EXPIRING_SOON");
                  resolvedPlan = isPaidActive
                    ? subData.subscription.packageCode
                    : "FREE";
                  resolvedActiveEndsAt = isPaidActive
                    ? (subData.subscription.activePeriod?.endsAt ?? null)
                    : null;
                }
              }
            } catch {
              // Tetap gunakan paket FREE sebagai default aman bila gagal mengambil langganan
            }

            if (cancelled) return;
            setAuthUserName(fullName);
            if (!hasManualScenarioOverrideRef.current) {
              setUserScenario(resolvedPlan);
              setActivePeriodEndsAt(resolvedActiveEndsAt);
              setIsUsingDemoOverride(false);
            }
            return;
          }

          if (data?.authenticated === false) {
            setAuthUserName(null);
            if (!hasManualScenarioOverrideRef.current) {
              setUserScenario("visitor");
              setActivePeriodEndsAt(null);
              setIsUsingDemoOverride(false);
            }
            return;
          }
        }
      } catch {
        // Fallback ke sesi lokal yang valid bila permintaan jaringan gagal
      }

      const fallback = readValidLocalSession();
      if (fallback) {
        applyAuthenticatedFallback(fallback.name);
      } else if (!cancelled) {
        setAuthUserName(null);
        if (!hasManualScenarioOverrideRef.current) {
          setUserScenario("visitor");
          setActivePeriodEndsAt(null);
          setIsUsingDemoOverride(false);
        }
      }
    };

    syncSession().finally(() => {
      if (!cancelled) setSessionLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const element = dialogRef.current;
    if (!element) return;

    if (dialog && !element.open) {
      element.showModal();
    } else if (!dialog && element.open) {
      element.close();
    }
  }, [dialog]);

  useEffect(() => {
    const element = detailDialogRef.current;
    if (!element) return;

    if (detailCode && !element.open) {
      element.showModal();
    } else if (!detailCode && element.open) {
      element.close();
    }
  }, [detailCode]);

  const currentPlan = userScenario === "visitor" ? null : userScenario;
  const offers = useMemo(
    () =>
      catalog.packages
        .slice()
        .sort((left, right) => left.displayOrder - right.displayOrder),
    [catalog.packages],
  );

  const offerFor = (plan: SubscriptionPackage) => {
    if (revisedOffer?.code === plan.code) {
      return {
        price: revisedOffer.price,
        versionId: revisedOffer.versionId,
        versionNumber: 2,
      };
    }
    const dbVer = dbVersionMap[plan.code];
    if (dbVer) {
      return {
        price: dbVer.priceAmount,
        versionId: dbVer.packageVersionId,
        versionNumber: dbVer.versionNumber,
      };
    }
    return {
      price: plan.version.priceAmount,
      versionId: plan.version.id,
      versionNumber: plan.version.versionNumber,
    };
  };

  const getPlan = (code: PackageCode) => {
    const plan = offers.find((item) => item.code === code);
    if (!plan) throw new Error(`Paket ${code} tidak tersedia di katalog.`);
    return plan;
  };

  const choosePackage = (code: PackageCode) => {
    if (sessionLoading && !currentPlan) return;
    if (currentPlan === code) return;
    if (catalogScenario === "paid-unavailable" && code !== "FREE") return;

    const plan = getPlan(code);
    const offer = offerFor(plan);
    if (
      catalogScenario === "offer-updated" &&
      code !== "FREE" &&
      !revisedOffer
    ) {
      setDialog({
        kind: "stale",
        code,
        previousPrice: offer.price,
        newPrice: offer.price + 1000,
      });
      return;
    }

    if (code === "FREE" && userScenario === "visitor") {
      router.push("/daftar");
      return;
    }

    if (!currentPlan && code !== "FREE") {
      setDialog({ kind: "login", code });
      return;
    }

    if (currentPlan && rank[code] < rank[currentPlan]) {
      setDialog({ kind: "downgrade", code });
      return;
    }

    setDialog({ kind: "summary", code });
  };

  const prepareHandoff = (code: PackageCode) => {
    const plan = getPlan(code);
    const offer = offerFor(plan);

    try {
      window.sessionStorage.setItem(
        "orcapedia-demo-package-handoff",
        JSON.stringify({
          packageVersionId: offer.versionId,
          packageCode: plan.code,
          packageName: plan.name,
          priceAmount: offer.price,
          versionNumber: offer.versionNumber,
          currentUserPlan: currentPlan ? getPlan(currentPlan).name : undefined,
          source: "SUBSCRIPTION_CATALOG",
        }),
      );
      setDialog({
        kind: "handoff",
        code,
        packageVersionId: offer.versionId,
      });
    } catch {
      setDialog({
        kind: "summary",
        code,
        storageError:
          "Pilihan belum dapat disiapkan di browser ini. Tidak ada order atau pembayaran yang dibuat.",
      });
    }
  };

  const publishDemoUpdate = (
    code: PackageCode,
    price: number,
  ) => {
    const plan = getPlan(code);
    setRevisedOffer({
      code,
      price,
      versionId: plan.version.demoNextVersionId,
    });
    setCatalogVersion(2);
    setCatalogScenario("published");
    setDialog({ kind: "summary", code });
  };

  const closeDialog = () => setDialog(null);
  const showError = catalogScenario === "service-error";

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3"
      >
        Lewati ke konten
      </a>

      <DemoBanner
        label="DATA SIMULASI"
        description="Harga, benefit paket, dan handoff checkout berjalan dalam mode simulasi."
      />

      <SiteHeader
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Belajar", href: "/education" },
          { label: "Level 3", href: "/belajar/level-3" },
          { label: "Katalog", href: "/katalog" },
          { label: "Paket", href: "/paket", active: true },
        ]}
        rightSlot={
          sessionLoading && !authUserName ? (
            <div
              aria-hidden="true"
              className="h-12 w-28 animate-pulse rounded-xl bg-[#E2E8F0]/70"
            />
          ) : userScenario === "visitor" ? (
            <div className="flex items-center gap-2">
              <Link href="/masuk" className="hidden min-h-12 items-center rounded-xl px-3 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB] sm:inline-flex">
                Masuk
              </Link>
              <Link href="/daftar" className="inline-flex min-h-12 items-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E]">
                Daftar Gratis
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full bg-[#0F172A] px-3 py-2 text-xs font-semibold text-white md:inline-flex">
                {getPlan(userScenario).name}
                {isUsingDemoOverride ? " (demo)" : ""}
              </span>
              <Link
                href="/dashboard"
                className="hidden min-h-12 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F9FAFB] sm:inline-flex"
              >
                <LayoutDashboard className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
                <span>Dashboard</span>
              </Link>
              <Link
                href="/akun"
                aria-label="Pengaturan Akun"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F9FAFB]"
              >
                <UserRound className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
                <span className="hidden sm:inline">
                  {authUserName ? authUserName.split(" ")[0] : "Akun"}
                </span>
              </Link>
            </div>
          )
        }
      />

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-14 pt-6">
        <section className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white px-5 py-7 md:px-8 md:py-9">
          <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border border-[#0D9488]/10" />
          <div className="pointer-events-none absolute -right-2 -top-14 h-48 w-48 rounded-full border border-[#0D9488]/10" />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-2">
              {isPrototypeMode() && (
                <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#F59E0B]/20 px-3 text-xs font-bold text-[#78350F]">
                  <FlaskConical className="h-4 w-4" strokeWidth={2} />
                  DATA SIMULASI
                </span>
              )}
              <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#E2E8F0] px-3 text-xs font-medium tabular-nums text-[#475569]">
                <BadgeCheck className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
                Katalog versi {catalogVersion},{" "}
                <span>
                  efektif{" "}
                  {formatEffectiveDate(
                    revisedOffer
                      ? "2026-12-18T00:00:00+07:00"
                      : catalog.effectiveFrom,
                  )}
                </span>
              </span>
            </div>
            <h1 className="mt-4 font-heading text-[28px] font-bold leading-tight md:text-4xl">
              Paket Belajar
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[#475569] md:text-base">
              Level 1 gratis untuk semua. Paket berbayar menambah kedalaman
              belajar dan fasilitas analisis—pilih sesuai kebutuhan Anda.
            </p>
            <p className="mt-4 flex max-w-3xl items-start gap-2 rounded-xl border border-[#80CBC4]/60 bg-[#0D9488]/5 p-3 text-sm leading-6">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
              <span>
                Pembayaran pada halaman ini hanya untuk layanan belajar OrcaPedia,
                bukan pembelian unit penyertaan reksa dana.
              </span>
            </p>
          </div>
        </section>

        {isPrototypeMode() && (
        <section
          aria-label="Kontrol skenario simulasi"
          className="mt-4 grid gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#FFF9ED] p-4 md:grid-cols-[1fr_1fr_auto] md:items-center"
        >
          <label className="grid gap-1.5 text-sm font-semibold">
            Pengguna (simulasi)
            <select
              value={userScenario}
              onChange={(event) => {
                hasManualScenarioOverrideRef.current = true;
                setIsUsingDemoOverride(true);
                setActivePeriodEndsAt(null);
                setUserScenario(event.target.value as UserScenario);
              }}
              className="min-h-12 rounded-xl border border-[#E2E8F0] bg-white px-3 font-normal"
            >
              <option value="visitor">Visitor (belum masuk)</option>
              <option value="FREE">Masuk, paket Free</option>
              <option value="BASIC">Masuk, paket Basic</option>
              <option value="PLUS">Masuk, paket Plus</option>
              <option value="PREMIUM">Masuk, paket Premium</option>
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-semibold">
            Kondisi katalog (simulasi)
            <select
              value={catalogScenario}
              onChange={(event) => {
                setCatalogScenario(event.target.value as CatalogScenario);
                setDialog(null);
              }}
              className="min-h-12 rounded-xl border border-[#E2E8F0] bg-white px-3 font-normal"
            >
              <option value="published">Penawaran tersedia</option>
              <option value="paid-unavailable">Paket berbayar tidak tersedia</option>
              <option value="service-error">Layanan katalog gagal</option>
              <option value="offer-updated">Penawaran diperbarui</option>
            </select>
          </label>
            <p className="text-xs leading-5 text-[#78350F] md:max-w-56">
              {authUserName && !isUsingDemoOverride
                ? `Tersinkron dengan sesi akun ${authUserName}. Ubah dropdown untuk menguji skenario lain.`
                : "Harga, versi, dan checkout pada halaman ini berjalan dalam mode simulasi."}
            </p>
        </section>
        )}

        {catalogScenario === "paid-unavailable" && (
          <div
            className="mt-5 flex items-start gap-3 rounded-xl border border-[#F59E0B]/50 bg-[#FFF9ED] p-4 text-sm leading-6"
            role="status"
          >
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" strokeWidth={2} />
            <p>
              Paket berbayar sedang tidak bisa dipilih. Paket Free dan seluruh
              materi Level 1 tetap tersedia.
            </p>
          </div>
        )}

        {showError ? (
          <section
            className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center md:p-10"
            role="alert"
          >
            <CircleAlert className="mx-auto h-9 w-9 text-[#92400E]" strokeWidth={2} />
            <h2 className="mt-3 font-heading text-xl font-bold">
              Paket belum dapat dimuat
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#475569]">
              Kami tidak menampilkan harga sementara agar informasi yang keliru
              tidak digunakan. Silakan coba lagi.
            </p>
            <button
              type="button"
              onClick={() => setCatalogScenario("published")}
              className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
            >
              Coba lagi <ChevronRight className="h-4 w-4" strokeWidth={2} />
            </button>
          </section>
        ) : (
          <>
            <section aria-label="Pilihan paket" className="mt-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {offers.map((plan) => {
                  const Icon = packageIcons[plan.code];
                  const offer = offerFor(plan);
                  const isCurrent = currentPlan === plan.code;
                  const paidUnavailable =
                    catalogScenario === "paid-unavailable" &&
                    plan.code !== "FREE";
                  const isDowngrade =
                    currentPlan !== null &&
                    rank[plan.code] < rank[currentPlan];
                  const actionLabel = isCurrent
                    ? "Paket Anda saat ini"
                    : paidUnavailable
                      ? "Sementara tidak tersedia"
                      : isDowngrade
                        ? plan.code === "FREE"
                          ? "Cara kembali ke Free"
                          : `Cara pindah ke ${plan.name}`
                        : currentPlan && rank[plan.code] > rank[currentPlan]
                          ? `Upgrade ke ${plan.name}`
                          : plan.code === "FREE" && userScenario === "visitor"
                            ? "Daftar gratis"
                            : userScenario === "visitor"
                              ? `Pilih ${plan.name}`
                              : `Pilih ${plan.name}`;

                  return (
                    <article
                      key={plan.code}
                      className={`flex flex-col rounded-2xl border bg-white p-5 shadow-sm ${packageCardStyles[plan.code]} ${isCurrent ? "bg-[#F9FAFB]" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#0D9488]/10 text-[#0D9488]">
                          <Icon className="h-5 w-5" strokeWidth={2} />
                        </span>
                        {isCurrent ? (
                          <span className="rounded-full bg-[#0F172A] px-2.5 py-1 text-[11px] font-semibold text-white">
                            Paket Anda saat ini
                          </span>
                        ) : null}
                      </div>
                      <h2 className="mt-4 font-heading text-xl font-bold">
                        {plan.name}
                      </h2>
                      <p className="mt-1 min-h-10 text-sm leading-5 text-[#475569]">
                        {plan.description}
                      </p>
                      <p className="mt-4 flex items-baseline gap-1">
                        <span className="font-heading tabular-nums text-2xl font-bold">
                          {formatPrice(offer.price)}
                        </span>
                        {plan.code !== "FREE" && (
                          <span className="text-sm text-[#475569]">/ bulan</span>
                        )}
                      </p>
                      <ul className="mt-4 grid flex-1 content-start gap-2.5 text-sm leading-5 text-[#475569]">
                        {plan.highlights.map((highlight) => (
                          <li key={highlight} className="flex gap-2">
                            <Check
                              className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                              strokeWidth={2}
                            />
                            <span>{highlight}</span>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        disabled={isCurrent || paidUnavailable}
                        onClick={() => choosePackage(plan.code)}
                        className={`mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${
                          isCurrent || paidUnavailable
                            ? "cursor-not-allowed border border-[#E2E8F0] bg-[#F9FAFB] text-[#64748B]"
                            : isDowngrade
                              ? "border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]"
                              : plan.code === "FREE"
                                ? "border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F9FAFB]"
                                : "bg-[#0D9488] text-white hover:bg-[#0B7F75]"
                        }`}
                      >
                        {actionLabel}
                        {!isCurrent && !paidUnavailable && (
                          isDowngrade ? (
                            <Info className="h-4 w-4 shrink-0" strokeWidth={2} />
                          ) : (
                            <ArrowRight className="h-4 w-4" strokeWidth={2} />
                          )
                        )}
                      </button>
                      <p className="mt-2 text-center text-xs tabular-nums text-[#64748B]">
                        Penawaran versi {offer.versionNumber}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="mt-10" aria-labelledby="comparison-title">
              <div className="mb-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0D9488]">
                  Hak akses tiap paket
                </p>
                <h2
                  id="comparison-title"
                  className="mt-1 font-heading text-2xl font-bold"
                >
                  Perbandingan benefit
                </h2>
                <p className="mt-1 text-sm leading-6 text-[#475569]">
                  Setiap batas mencantumkan unit dan periode. Pilih detail untuk
                  melihat ketentuan penggunaan.
                </p>
              </div>

              <div className="hidden overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white md:block">
                <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0]">
                      <th scope="col" className="w-56 p-4 font-semibold">
                        Fasilitas
                      </th>
                      {offers.map((plan) => (
                        <th
                          key={plan.code}
                          scope="col"
                          className={`p-4 font-heading font-semibold ${
                            currentPlan === plan.code ? "bg-[#0D9488]/5" : ""
                          }`}
                        >
                          {plan.name}
                          <span className="mt-1 block font-sans text-xs font-normal tabular-nums text-[#475569]">
                            {formatPrice(offerFor(plan).price)}
                            {plan.code !== "FREE" ? " / bulan" : ""}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {benefitRows.map((row) => (
                      <tr
                        key={row.code}
                        className="border-b border-[#E2E8F0] last:border-0"
                      >
                        <th scope="row" className="p-4 align-top">
                          <span className="block font-semibold">{row.title}</span>
                          <button
                            type="button"
                            onClick={() => setDetailCode(row.code)}
                            className="mt-1 inline-flex min-h-12 items-center gap-1 text-xs font-semibold text-[#0D9488] underline-offset-2 hover:underline"
                          >
                            Detail <Info className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                        </th>
                        {offers.map((plan) => (
                          <td
                            key={plan.code}
                            className={`p-4 align-top leading-5 ${
                              currentPlan === plan.code ? "bg-[#0D9488]/5" : ""
                            }`}
                          >
                            {compareLabel(benefitFor(plan, row.code))}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid gap-3 md:hidden">
                {benefitRows.map((row) => (
                  <article
                    key={row.code}
                    className="rounded-2xl border border-[#E2E8F0] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-heading font-semibold">{row.title}</h3>
                      <button
                        type="button"
                        onClick={() => setDetailCode(row.code)}
                        className="inline-flex min-h-12 shrink-0 items-center gap-1 text-xs font-semibold text-[#0D9488]"
                        aria-label={`Detail ${row.title}`}
                      >
                        Detail <Info className="h-4 w-4" strokeWidth={2} />
                      </button>
                    </div>
                    <dl className="mt-2 divide-y divide-[#E2E8F0]">
                      {offers.map((plan) => (
                        <div
                          key={plan.code}
                          className={`flex min-h-12 items-center justify-between gap-3 py-2 text-sm ${
                            currentPlan === plan.code ? "font-semibold text-[#0D9488]" : ""
                          }`}
                        >
                          <dt>{plan.name}</dt>
                          <dd className="text-right">
                            {compareLabel(benefitFor(plan, row.code))}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </article>
                ))}
              </div>
            </section>

            <section className="mt-10" aria-labelledby="terms-title">
              <h2
                id="terms-title"
                className="font-heading text-2xl font-bold"
              >
                Hal yang perlu Anda tahu
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    icon: CalendarDays,
                    title: "Perpanjangan manual",
                    text: "Tidak ada perpanjangan otomatis kecuali Anda menyetujuinya secara eksplisit.",
                  },
                  {
                    icon: Clock3,
                    title: "Masa akses",
                    text: "Paket berbayar berlaku satu bulan kalender sejak aktif.",
                  },
                  {
                    icon: ArrowRight,
                    title: "Upgrade",
                    text: "Upgrade berlaku setelah pembayaran terverifikasi. Tidak ada prorata otomatis.",
                  },
                  {
                    icon: ChevronRight,
                    title: "Turun paket",
                    text: "Perpanjangan bersifat manual tanpa tagihan otomatis. Untuk pindah ke paket lebih rendah, biarkan periode aktif berakhir lalu pilih paket baru.",
                  },
                  {
                    icon: Layers,
                    title: "Kredit dan sesi",
                    text: "Kredit, sesi, dan penggunaan yang tidak terpakai tidak dibawa ke periode berikutnya.",
                  },
                  {
                    icon: BookOpen,
                    title: "Konten satuan",
                    text: "Materi Level 3 yang dibeli satuan tetap ada di My Library setelah paket berakhir.",
                  },
                ].map((term) => {
                  const Icon = term.icon;
                  return (
                    <article
                      key={term.title}
                      className="flex gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#80CBC4]/25 text-[#0B5E57]">
                        <Icon className="h-5 w-5" strokeWidth={2} />
                      </span>
                      <div>
                        <h3 className="font-heading text-sm font-semibold">{term.title}</h3>
                        <p className="mt-1 text-sm leading-5 text-[#475569]">
                          {term.text}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}

        <aside className="mt-8 flex items-start gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-xs leading-5 text-[#475569]">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
          <p>
            Materi edukasi, bukan nasihat investasi. Kinerja masa lalu tidak
            menjamin kinerja masa depan. OrcaPedia tidak menerima dana pembelian
            reksa dana; KYC dan transaksi investasi dilakukan di APERD.
          </p>
        </aside>
      </main>

      <ComplianceFooter />

      <dialog
        ref={dialogRef}
        onClose={closeDialog}
        onClick={(event) => {
          if (event.target === dialogRef.current) closeDialog();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-3xl border-0 bg-transparent p-0 text-[#0F172A] backdrop:bg-[#0F172A]/60"
      >
        {dialog && (
          <div className="rounded-3xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0D9488]">
                  {dialog.kind === "stale"
                    ? "Penawaran diperbarui"
                    : dialog.kind === "downgrade"
                      ? "Cara pindah paket"
                      : dialog.kind === "handoff"
                        ? "Pilihan disiapkan"
                        : "Paket belajar"}
                </p>
                <h2 className="mt-1 font-heading text-xl font-bold sm:text-2xl">
                  {dialog.kind === "login"
                    ? "Masuk untuk melanjutkan"
                    : dialog.kind === "summary"
                      ? "Ringkasan pilihan"
                      : dialog.kind === "downgrade"
                        ? `Pindah ke ${getPlan(dialog.code).name}`
                        : dialog.kind === "stale"
                          ? "Tinjau perubahan harga"
                          : "Pilihan paket tersimpan"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDialog}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#E2E8F0] hover:bg-[#F9FAFB]"
                aria-label="Tutup dialog"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            {dialog.kind === "login" ? (
              <>
                <p className="mt-4 text-sm leading-6 text-[#475569]">
                  Anda memilih paket {getPlan(dialog.code).name}. Masuk atau
                  daftar terlebih dahulu. Harga dan benefit harus ditinjau
                  kembali sebelum checkout.
                </p>
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeDialog}
                    className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold"
                  >
                    Nanti saja
                  </button>
                  <Link
                    href={`/masuk?packageVersionId=${offerFor(getPlan(dialog.code)).versionId}`}
                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white"
                  >
                    Masuk
                  </Link>
                  <Link
                    href={`/daftar?packageVersionId=${offerFor(getPlan(dialog.code)).versionId}`}
                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white"
                  >
                    Daftar Gratis
                  </Link>
                </div>
              </>
            ) : dialog.kind === "stale" ? (
              <>
                <p className="mt-4 text-sm leading-6 text-[#475569]">
                  Harga paket {getPlan(dialog.code).name} berubah pada katalog
                  penawaran terbaru. Tinjau harga terbaru sebelum melanjutkan.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F9FAFB] p-4">
                  <div>
                    <p className="text-xs text-[#475569]">Harga sebelumnya</p>
                    <p className="mt-1 tabular-nums font-heading text-lg font-bold line-through">
                      {formatPrice(dialog.previousPrice)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#475569]">Harga versi terbaru</p>
                    <p className="mt-1 tabular-nums font-heading text-lg font-bold">
                      {formatPrice(dialog.newPrice)} / bulan
                    </p>
                  </div>
                </div>
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeDialog}
                    className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      publishDemoUpdate(dialog.code, dialog.newPrice)
                    }
                    className="min-h-12 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white"
                  >
                    Tinjau paket terbaru
                  </button>
                </div>
              </>
            ) : dialog.kind === "downgrade" ? (
              <>
                <div className="mt-4 space-y-3 text-sm leading-6 text-[#475569]">
                  <p>
                    Paket Anda saat ini menggunakan{" "}
                    <strong className="text-[#0F172A]">
                      perpanjangan manual (tanpa auto-debit atau tagihan otomatis)
                    </strong>
                    .
                  </p>
                  {activePeriodEndsAt ? (
                    <p className="rounded-xl border border-[#80CBC4]/60 bg-[#0D9488]/5 px-3.5 py-2.5 text-[#0F172A]">
                      Periode aktif Anda berakhir pada{" "}
                      <strong className="tabular-nums">
                        {formatEffectiveDate(activePeriodEndsAt)}
                      </strong>
                      .
                    </p>
                  ) : null}
                  {dialog.code === "FREE" ? (
                    <p>
                      Anda tidak perlu membatalkan atau menjadwalkan apa pun.
                      Cukup tidak memperpanjang paket saat ini—setelah masa aktif
                      berakhir, akun Anda otomatis kembali ke paket Free tanpa
                      biaya tambahan.
                    </p>
                  ) : (
                    <p>
                      Untuk menjaga sisa masa aktif yang sudah dibayar (tanpa
                      prorata), silakan nikmati paket saat ini hingga periode
                      berakhir. Setelah periode selesai, Anda dapat langsung
                      memilih paket {getPlan(dialog.code).name} untuk periode
                      berikutnya.
                    </p>
                  )}
                  <p className="text-xs leading-5 text-[#64748B]">
                    Materi Level 3 yang Anda beli secara satuan tetap tersimpan
                    di My Library meski paket berubah atau berakhir.
                  </p>
                </div>
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeDialog}
                    className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                  >
                    Tutup
                  </button>
                  <Link
                    href="/akun/langganan"
                    onClick={closeDialog}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
                  >
                    Lihat Langganan Saya
                    <ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </Link>
                </div>
              </>
            ) : dialog.kind === "handoff" ? (
              <>
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#80CBC4] bg-[#0D9488]/5 p-4">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
                  <p className="text-sm leading-6">
                    Pilihan <strong>{getPlan(dialog.code).name}</strong> siap
                    dilanjutkan ke halaman Checkout.
                  </p>
                </div>
                <p className="mt-3 text-sm leading-6 text-[#475569]">
                  Belum ada order, pembayaran, atau hak akses yang dibuat.
                  Lanjutkan ke halaman Checkout untuk meninjau ringkasan
                  order dan mengonfirmasi transaksi.
                </p>
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeDialog}
                    className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#0F172A]"
                  >
                    Tutup
                  </button>
                  <Link
                    href={`/checkout?package=${dialog.code}&packageVersionId=${encodeURIComponent(dialog.packageVersionId)}`}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
                  >
                    Lanjutkan ke Checkout
                    <ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </Link>
                </div>
              </>
            ) : (
              <>
                {(() => {
                  const plan = getPlan(dialog.code);
                  const offer = offerFor(plan);
                  const isFree = dialog.code === "FREE";
                  return (
                    <>
                      <div className="mt-4 rounded-2xl border border-[#E2E8F0] bg-[#F9FAFB] p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-heading text-lg font-bold">
                            {plan.name}
                          </p>
                          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#475569]">
                            Versi {offer.versionNumber}
                          </span>
                        </div>
                        <p className="mt-2 tabular-nums font-heading text-2xl font-bold">
                          {formatPrice(offer.price)}
                          {!isFree && (
                            <span className="font-sans text-sm font-normal text-[#475569]">
                              {" "}
                              per bulan
                            </span>
                          )}
                        </p>
                        <p className="mt-2 text-xs leading-5 text-[#475569]">
                          {isFree
                            ? "Tidak ada pembayaran."
                            : "Satu bulan kalender, perpanjangan manual."}
                        </p>
                      </div>
                      <ul className="mt-4 grid gap-2 text-sm leading-5 text-[#475569]">
                        {plan.highlights.map((highlight) => (
                          <li key={highlight} className="flex gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
                            {highlight}
                          </li>
                        ))}
                      </ul>
                      {!isFree && (
                        <p className="mt-4 rounded-xl bg-[#FFF9ED] p-3 text-xs leading-5 text-[#78350F]">
                          Upgrade berlaku setelah pembayaran terverifikasi,
                          tanpa prorata otomatis. Belum ada order atau
                          pembayaran yang dibuat hingga Anda mengonfirmasi di
                          halaman Checkout.
                        </p>
                      )}
                      {dialog.storageError && (
                        <p className="mt-4 rounded-xl border border-[#F59E0B]/50 bg-[#FFF9ED] p-3 text-sm text-[#78350F]" role="alert">
                          {dialog.storageError}
                        </p>
                      )}
                      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <button
                          type="button"
                          onClick={closeDialog}
                          className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold"
                        >
                          Batal
                        </button>
                        {!isFree && (
                          <Link
                            href={`/checkout?package=${dialog.code}&packageVersionId=${encodeURIComponent(offer.versionId)}`}
                            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0B7F75]"
                          >
                            Lanjutkan ke Checkout
                            <ArrowRight className="h-4 w-4" strokeWidth={2} />
                          </Link>
                        )}
                      </div>
                    </>
                  );
                })()}
              </>
            )}
          </div>
        )}
      </dialog>

      <dialog
        ref={detailDialogRef}
        onClose={() => setDetailCode(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setDetailCode(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-3xl border-0 bg-transparent p-0 text-[#0F172A] backdrop:bg-[#0F172A]/60"
      >
        {detailCode && (
          <div className="rounded-3xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0D9488]">
                  Detail benefit
                </p>
                <h2 className="mt-1 font-heading text-xl font-bold">
                  {benefitRows.find((row) => row.code === detailCode)?.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailCode(null)}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#E2E8F0]"
                aria-label="Tutup detail benefit"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
            <p className="mt-2 text-sm leading-6 text-[#475569]">
              {benefitRows.find((row) => row.code === detailCode)?.description}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {offers.map((plan) => (
                <article
                  key={plan.code}
                  className="rounded-2xl border border-[#E2E8F0] p-4"
                >
                  <h3 className="font-heading font-semibold">{plan.name}</h3>
                  <CatalogBenefitDetail
                    benefit={benefitFor(plan, detailCode)}
                  />
                </article>
              ))}
            </div>
            <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-[#475569]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" strokeWidth={2} />
              Hak akses dan penggunaan harus dikonfirmasi oleh layanan paket
              terkait; katalog tidak mengaktifkan entitlement.
            </p>
          </div>
        )}
      </dialog>
    </div>
  );
}
