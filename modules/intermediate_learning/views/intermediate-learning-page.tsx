"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Check,
  CircleAlert,
  CirclePlay,
  Clock3,
  FileText,
  FlaskConical,
  Infinity as InfinityIcon,
  Info,
  RefreshCw,
  Route,
  UserRound,
  WifiOff,
  X,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { PreviewVideoPlayer } from "@/modules/advanced_learning/components/preview-video-player";
import {
  consumeLevel2Unit,
  currentLevel2Quota,
  emptyLevel2Quota,
  getLevel2AccessState,
  LEVEL2_COOLDOWN_MS,
  LEVEL2_QUOTA_LIMIT,
} from "@/modules/intermediate_learning/actions/quota";
import {
  intermediateLearningTopics,
  intermediateLearningUnits,
} from "@/modules/intermediate_learning/data/intermediate-learning";
import type {
  IntermediateLearningUnit,
  LearningPlan,
  LearningServiceCondition,
  Level2QuotaState,
  UnitAccessState,
} from "@/modules/intermediate_learning/types/intermediate-learning";

const SESSION_KEY = "orcapedia-demo-session";
const SCENARIO_KEY = "orcapedia-dashboard-scenario";
const QUOTA_KEY = "orcapedia-level2-demo-quota-v1";

const planLabels: Record<LearningPlan, string> = {
  FREE: "Free",
  BASIC: "Basic",
  PLUS: "Plus",
  PREMIUM: "Premium",
};

const accessLabels: Record<UnitAccessState, string> = {
  unlimited: "Tanpa batas",
  reaccess: "Buka lagi tanpa slot",
  new: "Memakai 1 slot",
  waiting: "Menunggu reset",
  unavailable: "Layanan kuota tertunda",
};

const accessStyles: Record<UnitAccessState, string> = {
  unlimited: "bg-[#0D9488]/10 text-[#0B5E57]",
  reaccess: "bg-[#80CBC4]/30 text-[#0B5E57]",
  new: "bg-[#E2E8F0] text-[#475569]",
  waiting: "bg-[#F59E0B]/15 text-[#92400E]",
  unavailable: "bg-[#F59E0B]/15 text-[#92400E]",
};

type DialogState =
  | { kind: "confirm"; unitId: string }
  | { kind: "exhausted" }
  | { kind: "unavailable" }
  | { kind: "reader"; unitId: string; access: "unlimited" | "reaccess" | "new" };

function isPlan(value: string): value is LearningPlan {
  return value === "FREE" || value === "BASIC" || value === "PLUS" || value === "PREMIUM";
}

function isServiceCondition(value: string): value is LearningServiceCondition {
  return value === "normal" ||
    value === "entitlement-pending" ||
    value === "quota-unavailable" ||
    value === "progress-sync-pending";
}

function isQuotaState(value: unknown): value is Level2QuotaState {
  if (typeof value !== "object" || value === null) return false;
  const quota = value as Partial<Level2QuotaState>;
  if (
    !Array.isArray(quota.consumedUnitIds) ||
    !quota.consumedUnitIds.every((id) =>
      typeof id === "string" && intermediateLearningUnits.some((unit) => unit.id === id),
    ) ||
    new Set(quota.consumedUnitIds).size !== quota.consumedUnitIds.length ||
    quota.consumedUnitIds.length > LEVEL2_QUOTA_LIMIT
  ) {
    return false;
  }

  if (quota.resetAt !== null && (typeof quota.resetAt !== "number" || !Number.isFinite(quota.resetAt))) {
    return false;
  }

  return quota.consumedUnitIds.length !== LEVEL2_QUOTA_LIMIT || quota.resetAt !== null;
}

function formatCountdown(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

function getTopicLabel(topic: IntermediateLearningUnit["topic"]) {
  return intermediateLearningTopics.find((item) => item.code === topic)?.label ?? "Materi";
}

export function IntermediateLearningPage() {
  const isPrototype = isPrototypeMode();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [userName, setUserName] = useState("Pengguna");
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);
  const [quota, setQuota] = useState<Level2QuotaState>(emptyLevel2Quota);
  const [quotaReady, setQuotaReady] = useState(false);
  const [quotaError, setQuotaError] = useState("");
  const [now, setNow] = useState<number | null>(null);
  const [plan, setPlan] = useState<LearningPlan>("FREE");
  const [condition, setCondition] = useState<LearningServiceCondition>("normal");
  const [dbUnitIdBySlug, setDbUnitIdBySlug] = useState<Record<string, string>>({});
  const [learningPathUnitSlugs, setLearningPathUnitSlugs] = useState<string[] | null>(null);
  const [progressBySlug, setProgressBySlug] = useState<
    Record<string, { status: string; progressPercent: number }>
  >({});
  const [topicFilter, setTopicFilter] = useState<"all" | IntermediateLearningUnit["topic"]>("all");
  const [learningPathOnly, setLearningPathOnly] = useState(false);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [readerTab, setReaderTab] = useState<"article" | "video">("article");
  const [toast, setToast] = useState("");

  useEffect(() => {
    let cancelled = false;

    const applyLocalFallback = () => {
      let rawSession: string | null;
      try {
        rawSession = window.sessionStorage.getItem(SESSION_KEY);
      } catch {
        router.replace("/masuk?reason=required");
        return;
      }

      if (!rawSession) {
        router.replace("/masuk?reason=required");
        return;
      }

      let session: { name?: unknown; expiresAt?: unknown };
      try {
        session = JSON.parse(rawSession) as { name?: unknown; expiresAt?: unknown };
      } catch {
        window.sessionStorage.removeItem(SESSION_KEY);
        router.replace("/masuk?reason=required");
        return;
      }

      if (typeof session.expiresAt !== "number" || session.expiresAt <= Date.now()) {
        window.sessionStorage.removeItem(SESSION_KEY);
        router.replace("/masuk?reason=ended");
        return;
      }

      if (typeof session.name === "string" && session.name.trim()) {
        setUserName(session.name.trim());
      }
      setSessionExpiresAt(session.expiresAt);
      setNow(Date.now());
      try {
        const savedQuota = window.sessionStorage.getItem(QUOTA_KEY);
        if (savedQuota !== null) {
          const parsed: unknown = JSON.parse(savedQuota);
          if (isQuotaState(parsed)) {
            const currentQuota = currentLevel2Quota(parsed, Date.now());
            setQuota(currentQuota);
          }
        }
      } catch {
        // ignore
      }
      setQuotaReady(true);
      setSessionReady(true);
    };

    type QuotaPayload = {
      ok?: boolean;
      packageCode?: string;
      consumedUnitIds?: string[];
      consumedUnitSlugs?: string[];
      units?: Array<{ id: string; slug: string; unitCode: string }>;
      learningPathUnitSlugs?: string[];
      progressBySlug?: Record<string, { status: string; progressPercent: number }>;
      windowExpiresAt?: string | null;
    };

    const applyQuotaPayload = (qData: QuotaPayload) => {
      if (qData.packageCode && isPlan(qData.packageCode)) {
        setPlan(qData.packageCode);
      }
      const unitMap: Record<string, string> = {};
      if (Array.isArray(qData.units)) {
        for (const u of qData.units) {
          unitMap[u.slug] = u.id;
        }
      }
      setDbUnitIdBySlug(unitMap);
      if (Array.isArray(qData.learningPathUnitSlugs)) {
        setLearningPathUnitSlugs(qData.learningPathUnitSlugs);
      }
      setProgressBySlug(qData.progressBySlug ?? {});

      const matchedBySlug = Array.isArray(qData.consumedUnitSlugs)
        ? intermediateLearningUnits
            .filter(
              (unit) =>
                unit.slug && qData.consumedUnitSlugs!.includes(unit.slug),
            )
            .map((unit) => unit.id)
        : [];
      const matchedById = Array.isArray(qData.consumedUnitIds)
        ? qData.consumedUnitIds.filter((id) =>
            intermediateLearningUnits.some((unit) => unit.id === id),
          )
        : [];
      const serverIds = Array.from(
        new Set([...matchedBySlug, ...matchedById]),
      );
      const resetAt = qData.windowExpiresAt
        ? new Date(qData.windowExpiresAt).getTime()
        : null;
      setQuota({
        consumedUnitIds: serverIds,
        resetAt: serverIds.length >= LEVEL2_QUOTA_LIMIT ? resetAt : null,
      });
    };

    const refreshQuotaAndProgress = async () => {
      try {
        const res = await fetch("/api/level-2/quota", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const qData = (await res.json()) as QuotaPayload;
        if (!cancelled && qData?.ok) {
          applyQuotaPayload(qData);
        }
      } catch {
        // Biarkan state saat ini bila gangguan jaringan sementara
      }
    };

    const syncFromDb = async () => {
      try {
        const [sessionRes, quotaRes] = await Promise.all([
          fetch("/api/auth/session", { cache: "no-store" }),
          fetch("/api/level-2/quota", { cache: "no-store" }),
        ]);

        if (cancelled) return;

        if (sessionRes.ok) {
          const data = (await sessionRes.json()) as {
            authenticated?: boolean;
            expiresAt?: string;
            user?: { fullName?: string; contactValue?: string };
          };
          if (data?.authenticated && data.user) {
            const fullName = data.user.fullName?.trim() || "Pengguna";
            const expMs = data.expiresAt
              ? new Date(data.expiresAt).getTime()
              : Date.now() + 30 * 60 * 1000;
            setUserName(fullName);
            setSessionExpiresAt(expMs);
            setNow(Date.now());
            try {
              window.sessionStorage.setItem(
                SESSION_KEY,
                JSON.stringify({
                  name: fullName,
                  identifier: data.user.contactValue ?? "",
                  expiresAt: expMs,
                }),
              );
            } catch {
              // ignore
            }

            if (quotaRes.ok) {
              const qData = (await quotaRes.json()) as QuotaPayload;
              if (!cancelled && qData?.ok) {
                applyQuotaPayload(qData);
              }
            }

            setQuotaReady(true);
            setSessionReady(true);
            return;
          }

          if (data?.authenticated === false) {
            router.replace("/masuk?reason=required");
            return;
          }
        }
      } catch {
        // Fallback ke sessionStorage lokal bila jaringan gagal
      }

      if (!cancelled) {
        if (isPrototype) {
          applyLocalFallback();
        } else {
          setQuotaError("Koneksi ke layanan kuota sementara terganggu. Muat ulang halaman untuk mencoba kembali.");
          setQuotaReady(true);
          setSessionReady(true);
        }
      }
    };

    void syncFromDb();

    const onFocus = () => {
      void refreshQuotaAndProgress();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshQuotaAndProgress();
      }
    };

    if (!isPrototype) {
      window.addEventListener("focus", onFocus);
      document.addEventListener("visibilitychange", onVisibilityChange);
    }

    return () => {
      cancelled = true;
      if (!isPrototype) {
        window.removeEventListener("focus", onFocus);
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
    };
  }, [isPrototype, router]);

  useEffect(() => {
    if (sessionExpiresAt === null) return;
    const timer = window.setInterval(() => {
      if (Date.now() >= sessionExpiresAt) {
        window.sessionStorage.removeItem(SESSION_KEY);
        router.replace("/masuk?reason=ended");
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [router, sessionExpiresAt]);

  useEffect(() => {
    if (quota.resetAt === null || !quotaReady) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [quota.resetAt, quotaReady]);

  useEffect(() => {
    if (now === null || quota.resetAt === null || now < quota.resetAt) return;
    const resetQuota = emptyLevel2Quota();
    try {
      window.sessionStorage.setItem(QUOTA_KEY, JSON.stringify(resetQuota));
      setQuota(resetQuota);
      setDialog(null);
      setToast("Kuota Level 2 Anda sudah kembali: 3 slot tersedia.");
      setQuotaError("");
    } catch {
      setQuotaError("Kuota simulasi tidak dapat diperbarui. Coba pulihkan status demo.");
    }
  }, [now, quota.resetAt]);

  useEffect(() => {
    const element = dialogRef.current;
    if (!element) return;
    if (dialog && !element.open) element.showModal();
    if (!dialog && element.open) element.close();
  }, [dialog]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const currentQuota = useMemo(
    () => currentLevel2Quota(quota, now ?? Date.now()),
    [quota, now],
  );
  const remaining = Math.max(0, LEVEL2_QUOTA_LIMIT - currentQuota.consumedUnitIds.length);
  const waitingForReset = currentQuota.resetAt !== null && remaining === 0;
  const hasUnlimitedAccess = plan !== "FREE" && condition !== "entitlement-pending";
  const resetCountdown =
    currentQuota.resetAt !== null && now !== null
      ? formatCountdown(currentQuota.resetAt - now)
      : null;
  const resetProgress =
    currentQuota.resetAt !== null
      ? Math.min(
          100,
          Math.max(
            0,
            (1 - (currentQuota.resetAt - (now ?? Date.now())) / LEVEL2_COOLDOWN_MS) * 100,
          ),
        )
      : 0;

  const completedLevel2Count = useMemo(
    () =>
      intermediateLearningUnits.filter(
        (unit) => unit.slug && progressBySlug[unit.slug]?.status === "COMPLETED",
      ).length,
    [progressBySlug],
  );

  const isInActiveLearningPath = (unit: IntermediateLearningUnit) => {
    if (!isPrototype && learningPathUnitSlugs !== null) {
      return Boolean(unit.slug && learningPathUnitSlugs.includes(unit.slug));
    }
    return unit.inLearningPath;
  };

  const visibleUnits = useMemo(
    () =>
      intermediateLearningUnits.filter(
        (unit) =>
          (topicFilter === "all" || unit.topic === topicFilter) &&
          (!learningPathOnly ||
            (!isPrototype && learningPathUnitSlugs !== null
              ? Boolean(unit.slug && learningPathUnitSlugs.includes(unit.slug))
              : unit.inLearningPath)),
      ),
    [isPrototype, learningPathOnly, learningPathUnitSlugs, topicFilter],
  );

  const saveQuota = (nextQuota: Level2QuotaState) => {
    try {
      window.sessionStorage.setItem(QUOTA_KEY, JSON.stringify(nextQuota));
      setQuota(nextQuota);
      setNow(Date.now());
      setQuotaError("");
      return true;
    } catch {
      setQuotaError("Status kuota simulasi tidak dapat disimpan. Unit baru ditunda agar kuota tetap akurat.");
      return false;
    }
  };

  const getUnitAccess = (unitId: string) => {
    const access = getLevel2AccessState({
      unitId,
      plan,
      condition,
      quota: currentQuota,
      now: now ?? Date.now(),
    });
    if (quotaError && access !== "unlimited" && access !== "reaccess") return "unavailable";
    return access;
  };

  const openUnit = (unit: IntermediateLearningUnit) => {
    const access = getUnitAccess(unit.id);
    if (access === "unavailable") {
      setDialog({ kind: "unavailable" });
      return;
    }
    if (access === "waiting") {
      setDialog({ kind: "exhausted" });
      return;
    }
    if (access === "new") {
      setDialog({ kind: "confirm", unitId: unit.id });
      return;
    }
    setReaderTab("article");
    setDialog({ kind: "reader", unitId: unit.id, access });
  };

  const confirmOpen = async (unit: IntermediateLearningUnit) => {
    const access = getUnitAccess(unit.id);
    if (access !== "new") {
      if (access === "waiting") setDialog({ kind: "exhausted" });
      else if (access === "unavailable") setDialog({ kind: "unavailable" });
      else {
        setReaderTab("article");
        setDialog({ kind: "reader", unitId: unit.id, access });
      }
      return;
    }

    const dbUnitId = unit.slug ? dbUnitIdBySlug[unit.slug] : undefined;
    if (!isPrototype && !hasUnlimitedAccess && dbUnitId) {
      try {
        const res = await fetch("/api/level-2/quota", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ learningUnitId: dbUnitId }),
        });
        if (res.status === 429) {
          const data = (await res.json().catch(() => null)) as {
            windowExpiresAt?: string | null;
          } | null;
          setQuota({
            consumedUnitIds: intermediateLearningUnits
              .slice(0, LEVEL2_QUOTA_LIMIT)
              .map((u) => u.id),
            resetAt: data?.windowExpiresAt
              ? new Date(data.windowExpiresAt).getTime()
              : Date.now() + LEVEL2_COOLDOWN_MS,
          });
          setDialog({ kind: "exhausted" });
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as {
            granted?: boolean;
            windowExpiresAt?: string | null;
          };
          if (data.granted) {
            const mergedIds = Array.from(
              new Set([...quota.consumedUnitIds, unit.id]),
            );
            setQuota({
              consumedUnitIds: mergedIds,
              resetAt: data.windowExpiresAt
                ? new Date(data.windowExpiresAt).getTime()
                : quota.resetAt,
            });
            setNow(Date.now());
            setReaderTab("article");
            setDialog({ kind: "reader", unitId: unit.id, access: "new" });
            return;
          }
        }
      } catch {
        setQuotaError("Status kuota belum dapat disinkronkan. Coba lagi sebentar lagi.");
        setDialog({ kind: "unavailable" });
        return;
      }
    }

    const nextQuota = consumeLevel2Unit(
      currentLevel2Quota(quota, Date.now()),
      unit.id,
      Date.now(),
    );
    if (!nextQuota) {
      setDialog({ kind: "exhausted" });
      return;
    }
    if (!saveQuota(nextQuota)) {
      setDialog({ kind: "unavailable" });
      return;
    }
    setReaderTab("article");
    setDialog({ kind: "reader", unitId: unit.id, access: "new" });
  };

  const setSimulatedQuota = (value: string) => {
    const count = Number(value);
    const ids = intermediateLearningUnits.slice(0, count).map((unit) => unit.id);
    const nextQuota: Level2QuotaState = {
      consumedUnitIds: ids,
      resetAt: count === LEVEL2_QUOTA_LIMIT ? Date.now() + LEVEL2_COOLDOWN_MS : null,
    };
    saveQuota(nextQuota);
    setDialog(null);
  };

  const recoverQuota = () => {
    if (saveQuota(emptyLevel2Quota())) {
      setDialog(null);
      setToast("Status kuota simulasi telah dipulihkan.");
    }
  };

  const fastForwardReset = () => {
    if (currentQuota.resetAt === null) return;
    saveQuota({ ...currentQuota, resetAt: Date.now() + 3000 });
  };

  const selectedUnit =
    dialog?.kind === "reader" || dialog?.kind === "confirm"
      ? intermediateLearningUnits.find((unit) => unit.id === dialog.unitId)
      : undefined;

  if (!sessionReady) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F9FAFB]" aria-label="Memeriksa sesi">
        <div className="h-10 w-10 animate-pulse rounded-full bg-[#80CBC4]/40" />
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      <DemoBanner
        label="DATA SIMULASI"
        description="Paket, kuota, dan hitung mundur tersimpan di browser; belum terhubung ke layanan produksi."
      />

      <SiteHeader
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Pusat Edukasi", href: "/education" },
          { label: "Level 1", href: "/foundation" },
          { label: "Level 2", href: "/belajar/level-2", active: true },
          { label: "Level 3", href: "/belajar/level-3" },
          { label: "My Library", href: "/my-library" },
        ]}
        rightSlot={
          <Link href="/akun" className="inline-flex min-h-12 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-[#475569] hover:text-[#0F172A]">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#0F172A] text-white">
              {userName.slice(0, 1).toUpperCase()}
            </span>
            <span className="hidden sm:inline">{userName}</span>
            <UserRound className="h-4 w-4 md:hidden" strokeWidth={2} />
          </Link>
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-14 pt-6">
        <p className="text-sm text-[#475569]">
          Belajar / <span className="font-medium text-[#0F172A]">Level 2</span>
        </p>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-heading text-[28px] font-bold leading-tight md:text-4xl">Level 2: Intermediate</h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-6 text-[#475569]">
              Belajar membaca dan membandingkan informasi produk reksa dana lebih dalam.
            </p>
            {!isPrototype && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-3 py-1 text-xs font-semibold tabular-nums text-[#0D9488]">
                <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                Progres Level 2 Anda: {completedLevel2Count} dari {intermediateLearningUnits.length} unit selesai
              </p>
            )}
          </div>
          {isPrototype && (
            <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#475569]">
              <FlaskConical className="h-3.5 w-3.5" /> Data simulasi
            </span>
          )}
        </div>

        <div role="note" className="mt-4 flex gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm leading-6 text-[#475569]">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" />
          <p>
            Materi ini bersifat edukatif, bukan nasihat investasi. Kinerja masa lalu tidak menjamin
            kinerja masa depan.
          </p>
        </div>

        {isPrototype && (
        <section className="mt-4 rounded-xl border border-dashed border-[#CBD5E1] bg-white p-4" aria-label="Panel simulasi">
          <div className="flex flex-wrap items-center gap-3">
            <p className="mr-1 text-sm font-semibold text-[#475569]">Panel simulasi (prototipe)</p>
            <label className="flex min-h-12 items-center gap-2 text-sm text-[#475569]">
              Paket
              <select
                value={plan}
                onChange={(event) => {
                  if (isPlan(event.target.value)) setPlan(event.target.value);
                }}
                className="min-h-12 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[#0F172A]"
              >
                {Object.entries(planLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <label className="flex min-h-12 items-center gap-2 text-sm text-[#475569]">
              Gangguan
              <select
                value={condition}
                onChange={(event) => {
                  if (isServiceCondition(event.target.value)) setCondition(event.target.value);
                }}
                className="min-h-12 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[#0F172A]"
              >
                <option value="normal">Tidak ada</option>
                <option value="entitlement-pending">Status paket tidak pasti</option>
                <option value="quota-unavailable">Layanan kuota tidak tersedia</option>
                <option value="progress-sync-pending">Sinkron progres tertunda</option>
              </select>
            </label>
            <label className="flex min-h-12 items-center gap-2 text-sm text-[#475569]">
              Kuota demo
              <select
                value={String(currentQuota.consumedUnitIds.length)}
                onChange={(event) => setSimulatedQuota(event.target.value)}
                className="min-h-12 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[#0F172A]"
              >
                <option value="0">Belum dimulai</option>
                <option value="1">Terpakai 1</option>
                <option value="2">Terpakai 2</option>
                <option value="3">Habis (3)</option>
              </select>
            </label>
            <button
              type="button"
              onClick={fastForwardReset}
              disabled={currentQuota.resetAt === null}
              className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 text-sm font-semibold text-[#475569] enabled:hover:border-[#0D9488] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className="h-4 w-4" /> Percepat reset
            </button>
          </div>
        </section>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="order-2 min-w-0 lg:order-1" aria-label="Katalog unit Level 2">
            {condition === "entitlement-pending" && (
              <div role="status" className="mb-4 flex gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#475569]">
                <CircleAlert className="h-5 w-5 shrink-0 text-[#92400E]" />
                <p>Kami sedang memeriksa status paket Anda. Selama belum terkonfirmasi, akses mengikuti ketentuan Free.</p>
              </div>
            )}
            {condition === "quota-unavailable" && !hasUnlimitedAccess && (
              <div role="status" className="mb-4 flex gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#475569]">
                <WifiOff className="h-5 w-5 shrink-0 text-[#92400E]" />
                <p>Layanan kuota sedang tidak tersedia. Unit baru ditunda sementara agar kuota Anda tetap akurat. Unit yang sudah dibuka tetap dapat diakses.</p>
              </div>
            )}
            {condition === "progress-sync-pending" && (
              <div role="status" className="mb-4 flex gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 text-sm text-[#475569]">
                <RefreshCw className="h-5 w-5 shrink-0" />
                <p>Sinkronisasi progres simulasi tertunda. Akses unit tidak terpengaruh.</p>
              </div>
            )}
            {quotaError && !hasUnlimitedAccess && (
              <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#475569]">
                <p>{quotaError}</p>
                <button type="button" onClick={recoverQuota} className="min-h-12 rounded-lg border border-[#E2E8F0] bg-white px-4 font-semibold text-[#0F172A]">
                  Pulihkan status demo
                </button>
              </div>
            )}

            <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
              <div className="flex w-full min-w-0 max-w-full gap-2 overflow-x-auto pb-1 sm:w-auto" role="group" aria-label="Filter topik">
                <button
                  type="button"
                  aria-pressed={topicFilter === "all"}
                  onClick={() => setTopicFilter("all")}
                  className={`min-h-12 shrink-0 rounded-full border px-4 text-sm font-semibold ${topicFilter === "all" ? "border-[#0F172A] bg-[#0F172A] text-white" : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0D9488]"}`}
                >
                  Semua
                </button>
                {intermediateLearningTopics.map((topic) => (
                  <button
                    key={topic.code}
                    type="button"
                    aria-pressed={topicFilter === topic.code}
                    onClick={() => setTopicFilter(topic.code)}
                    className={`min-h-12 shrink-0 rounded-full border px-4 text-sm font-semibold ${topicFilter === topic.code ? "border-[#0F172A] bg-[#0F172A] text-white" : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0D9488]"}`}
                  >
                    {topic.label}
                  </button>
                ))}
              </div>
              <label className="inline-flex min-h-12 items-center gap-2 text-sm text-[#475569]">
                <input
                  type="checkbox"
                  checked={learningPathOnly}
                  onChange={(event) => setLearningPathOnly(event.target.checked)}
                  className="h-4 w-4 accent-[#0D9488]"
                />
                Hanya jalur belajar saya
              </label>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {visibleUnits.map((unit) => {
                const access = getUnitAccess(unit.id);
                const formats = unit.video ? "Artikel · Video" : "Artikel";
                const unitProg = unit.slug ? progressBySlug[unit.slug] : undefined;
                const isCompleted = unitProg?.status === "COMPLETED";
                const isInProgress = Boolean(unitProg) && !isCompleted;
                const actionLabel =
                  access === "waiting"
                    ? "Menunggu reset"
                    : access === "unavailable"
                      ? "Coba lagi nanti"
                      : access === "reaccess" || (isCompleted && access === "unlimited")
                        ? "Buka lagi"
                        : isInProgress && access === "unlimited"
                          ? "Lanjutkan belajar"
                          : "Buka unit";
                return (
                  <article key={unit.id} className="flex min-h-[280px] flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#80CBC4]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#475569]">{getTopicLabel(unit.topic)}</span>
                      {isInActiveLearningPath(unit) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#80CBC4]/25 px-2.5 py-1 text-xs font-semibold text-[#0F172A]">
                          <Route className="h-3.5 w-3.5" /> Jalur belajar Anda
                        </span>
                      )}
                    </div>
                    <h2 className="mt-3 font-heading text-lg font-bold leading-snug">{unit.title}</h2>
                    <p className="mt-2 flex-1 text-sm leading-6 text-[#475569]">{unit.summary}</p>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" strokeWidth={2} /> ±{unit.durationMinutes} menit</span>
                        <span className="inline-flex items-center gap-1"><FileText className="h-3.5 w-3.5" strokeWidth={2} /> {formats}</span>
                      </div>
                      {isCompleted ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0D9488]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0D9488]">
                          <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          Selesai
                        </span>
                      ) : isInProgress ? (
                        <span className="inline-flex shrink-0 items-center rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#475569]">
                          Progres · {Math.round(unitProg!.progressPercent)}%
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
                      <span className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${accessStyles[access]}`}>
                        {access === "unlimited" ? <InfinityIcon className="h-3.5 w-3.5" /> : access === "reaccess" ? <RefreshCw className="h-3.5 w-3.5" /> : access === "unavailable" ? <WifiOff className="h-3.5 w-3.5" /> : <Clock3 className="h-3.5 w-3.5" />}
                        {accessLabels[access]}
                      </span>
                      <button
                        type="button"
                        onClick={() => openUnit(unit)}
                        className="min-h-12 rounded-xl bg-[#0F172A] px-4 text-sm font-semibold text-white transition hover:bg-[#0D9488]"
                      >
                        {actionLabel}
                      </button>
                    </div>
                  </article>
                );
              })}
              {visibleUnits.length === 0 && (
                <p className="rounded-xl border border-dashed border-[#E2E8F0] bg-white p-6 text-sm text-[#475569]">
                  Belum ada unit pada filter ini.
                </p>
              )}
            </div>
          </section>

          <aside className="order-1 self-start lg:sticky lg:top-24 lg:order-2">
            {hasUnlimitedAccess ? (
              <section className="rounded-2xl border border-[#E2E8F0] border-l-[6px] border-l-[#0D9488] bg-white p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#0D9488] text-white">
                    <InfinityIcon className="h-6 w-6" />
                  </span>
                  <h2 className="font-heading text-lg font-bold">Akses tanpa batas</h2>
                </div>
                <p className="mt-3 text-sm leading-6 text-[#475569]">
                  {isPrototype
                    ? `Paket ${planLabels[plan]} aktif pada skenario simulasi ini. Semua unit Level 2 dapat dibuka tanpa kuota.`
                    : `Paket ${planLabels[plan]} Anda aktif. Semua unit Level 2 dapat dibuka tanpa kuota.`}
                </p>
                <Link href="/paket" className="mt-3 inline-flex min-h-12 items-center text-sm font-semibold text-[#0D9488] hover:underline">
                  Informasi paket belajar
                </Link>
              </section>
            ) : (
              <section className={`rounded-2xl border border-[#E2E8F0] bg-white p-5 ${waitingForReset ? "border-l-[6px] border-l-[#F59E0B] bg-[#FFFBEB]" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-lg font-bold">Kuota belajar Level 2</h2>
                  <span className="rounded-full bg-[#F9FAFB] px-2.5 py-1 text-xs font-semibold text-[#475569]">Free</span>
                </div>
                <div className="mt-4 flex items-center gap-2" role="img" aria-label={`${currentQuota.consumedUnitIds.length} dari 3 slot terpakai`}>
                  {[0, 1, 2].map((slot) => (
                    <span
                      key={slot}
                      className={`grid h-9 w-9 place-items-center rounded-lg ${slot < currentQuota.consumedUnitIds.length ? "bg-[#0F172A] text-white" : "border-2 border-dashed border-[#0D9488]"}`}
                    >
                      {slot < currentQuota.consumedUnitIds.length && <Check className="h-4 w-4" />}
                    </span>
                  ))}
                  <span className="ml-1 text-sm text-[#475569]">
                    <strong className="tabular-nums text-[#0F172A]">{remaining}</strong> dari 3 unit tersisa
                  </span>
                </div>
                {quotaError ? (
                  <p className="mt-4 text-sm text-[#92400E]">Kuota belum dapat dipastikan. Unit baru ditunda.</p>
                ) : waitingForReset && resetCountdown ? (
                  <>
                    <p className="mt-4 text-sm text-[#475569]">
                      Kuota kembali dalam <strong className="tabular-nums text-[#0F172A]">{resetCountdown}</strong>
                    </p>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div
                        className="h-full bg-[#F59E0B]"
                        style={{ width: `${resetProgress}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <p className="mt-4 text-sm leading-6 text-[#475569]">
                    {currentQuota.consumedUnitIds.length === 0
                      ? "Periode kuota belum dimulai. Lima jam dihitung setelah unit gratis ketiga digunakan."
                      : "Lima jam sampai kuota kembali dimulai setelah unit gratis ketiga digunakan."}
                  </p>
                )}
                <p className="mt-4 flex gap-2 text-[13px] leading-5 text-[#475569]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  Satu unit dihitung satu slot, meskipun berisi artikel dan video. Membuka ulang unit yang sama tidak memakai slot lagi.
                </p>
                {waitingForReset && (
                  <p className="mt-3 text-[13px] leading-5 text-[#475569]">
                    Unit yang sudah dibuka tetap dapat dibaca ulang. <Link href="/foundation" className="font-semibold text-[#0D9488] underline">Level 1 selalu gratis.</Link>
                  </p>
                )}
                {isPrototype && (
                  <p className="mt-3 text-xs text-[#64748B]">Angka dan waktu di kartu ini hanya simulasi browser, bukan status kuota server.</p>
                )}
              </section>
            )}
          </aside>
        </div>
      </main>

      <ComplianceFooter />

      <dialog
        ref={dialogRef}
        onCancel={(event) => {
          event.preventDefault();
          setDialog(null);
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) setDialog(null);
        }}
        className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border-0 bg-white p-5 text-[#0F172A] shadow-xl backdrop:bg-[#0F172A]/60 md:m-auto md:max-w-2xl md:rounded-2xl md:p-7"
      >
        {(dialog?.kind === "confirm" || dialog?.kind === "exhausted" || dialog?.kind === "unavailable") && (
          <div>
            <div className="flex items-start justify-between gap-3">
              <h2 id="level2-dialog-title" className="font-heading text-xl font-bold">
                {dialog.kind === "confirm" ? "Buka unit ini?" : dialog.kind === "exhausted" ? "Kuota Level 2 sedang habis" : "Layanan kuota tidak tersedia"}
              </h2>
              <button type="button" onClick={() => setDialog(null)} aria-label="Tutup dialog" className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#E2E8F0] hover:border-[#0D9488]">
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
            <div className="mt-3 text-sm leading-6 text-[#475569]">
              {dialog.kind === "confirm" && selectedUnit ? (
                <>
                  <p className="font-semibold text-[#0F172A]">{selectedUnit.title}</p>
                  <p className="mt-1 tabular-nums">
                    Unit ini memakai 1 dari {remaining} slot tersisa.
                    {selectedUnit.video ? " Artikel dan videonya tetap dihitung sebagai satu slot." : ""}
                  </p>
                </>
              ) : dialog.kind === "exhausted" ? (
                <>
                  <p>Kuota tiga unit Anda sudah terpakai. Lima jam dihitung sejak unit ketiga dibuka.</p>
                  <p className="mt-2">Unit yang sudah dibuka tetap dapat dibaca ulang. Level 1 selalu gratis.</p>
                </>
              ) : (
                <p>Unit baru ditunda agar kuota Anda tetap akurat. Coba lagi sebentar lagi; unit yang sudah dibuka tetap dapat diakses.</p>
              )}
            </div>
            {dialog.kind === "exhausted" && resetCountdown && (
              <p className="mt-3 text-sm font-semibold text-[#92400E]">
                Kuota kembali dalam <span className="tabular-nums">{resetCountdown}</span>
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setDialog(null)} className="min-h-12 rounded-xl border border-[#E2E8F0] px-5 font-semibold hover:border-[#0D9488]">
                {dialog.kind === "confirm" ? "Batal" : "Mengerti"}
              </button>
              {dialog.kind === "confirm" && selectedUnit && (
                <button autoFocus type="button" onClick={() => void confirmOpen(selectedUnit)} className="min-h-12 rounded-xl bg-[#0F172A] px-5 font-semibold text-white hover:bg-[#0D9488]">
                  Buka unit
                </button>
              )}
            </div>
          </div>
        )}

        {dialog?.kind === "reader" && selectedUnit && (() => {
          const selectedUnitProg = selectedUnit.slug
            ? progressBySlug[selectedUnit.slug]
            : undefined;
          const selectedUnitCompleted = selectedUnitProg?.status === "COMPLETED";
          return (
          <article>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0D9488]">{getTopicLabel(selectedUnit.topic)}</p>
                <h2 id="level2-dialog-title" className="mt-1 font-heading text-xl font-bold leading-snug">{selectedUnit.title}</h2>
              </div>
              <button type="button" onClick={() => setDialog(null)} aria-label="Tutup materi" className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#E2E8F0] hover:border-[#0D9488]">
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#80CBC4]/30 px-3 text-xs font-semibold text-[#0B5E57]">
                {dialog.access === "unlimited" ? <InfinityIcon className="h-3.5 w-3.5" /> : dialog.access === "reaccess" ? <RefreshCw className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                {dialog.access === "unlimited" ? "Akses tanpa batas" : dialog.access === "reaccess" ? "Dibuka ulang tanpa slot" : "1 slot digunakan"}
              </span>
              {selectedUnitCompleted ? (
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-3 text-xs font-semibold text-[#0D9488]">
                  <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  Selesai · 100%
                </span>
              ) : selectedUnitProg ? (
                <span className="inline-flex min-h-9 items-center rounded-full bg-[#F1F5F9] px-3 text-xs font-semibold tabular-nums text-[#475569]">
                  Progres · {Math.round(selectedUnitProg.progressPercent)}%
                </span>
              ) : null}
              {condition === "progress-sync-pending" && (
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#E2E8F0] px-3 text-xs font-semibold text-[#475569]">
                    <RefreshCw className="h-3.5 w-3.5" /> Sinkronisasi progres tertunda
                </span>
              )}
            </div>
            <div className="mt-4 inline-flex gap-1 rounded-xl bg-[#E2E8F0] p-1" role="tablist" aria-label="Format materi">
              <button
                type="button"
                role="tab"
                aria-selected={readerTab === "article"}
                onClick={() => setReaderTab("article")}
                className={`min-h-12 rounded-lg px-4 text-sm font-semibold ${readerTab === "article" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"}`}
              >
                Artikel
              </button>
              {selectedUnit.video && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={readerTab === "video"}
                  onClick={() => setReaderTab("video")}
                  className={`min-h-12 rounded-lg px-4 text-sm font-semibold ${readerTab === "video" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"}`}
                >
                  Video
                </button>
              )}
            </div>
            {readerTab === "article" ? (
              <section role="tabpanel" className="mt-5">
                <h3 className="font-heading text-lg font-bold">{selectedUnit.article.title}</h3>
                <div className="mt-3 space-y-3 text-[15px] leading-7 text-[#475569]">
                  {selectedUnit.article.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </div>
                <div className="mt-5 rounded-xl bg-[#F9FAFB] p-4">
                  <h4 className="font-heading font-bold">Poin penting</h4>
                  <ul className="mt-3 space-y-2">
                    {selectedUnit.article.keyPoints.map((point) => (
                      <li key={point} className="flex gap-2 text-sm leading-6 text-[#475569]">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-[#0D9488]" /> {point}
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            ) : selectedUnit.video ? (
              <section role="tabpanel" className="mt-5">
                <PreviewVideoPlayer
                  key={selectedUnit.id}
                  title={selectedUnit.video.title}
                  hasFullAccess={true}
                  previewEnabled={true}
                  previewLimitSeconds={null}
                  totalDurationSeconds={selectedUnit.video.durationMinutes * 60}
                />
              </section>
            ) : null}
            <p className="mt-5 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3 text-xs leading-5 text-[#475569]">
              Materi ini edukasi, bukan nasihat investasi. Kinerja masa lalu tidak menjamin kinerja masa depan.
              {selectedUnit.video ? " Berpindah antara artikel dan video tidak memakai slot tambahan." : ""}
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
              <button type="button" onClick={() => setDialog(null)} className="min-h-12 w-full rounded-xl bg-[#0F172A] px-5 font-semibold text-white hover:bg-[#0D9488] sm:w-auto">
                Kembali ke katalog
              </button>
              {selectedUnit.slug && (
                <Link
                  href={`/belajar/progres/${selectedUnit.slug}`}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#0D9488] bg-white px-5 text-sm font-semibold text-[#0D9488] hover:bg-[#0D9488] hover:text-white sm:w-auto"
                >
                  {selectedUnitCompleted ? "Lihat progres & hasil kuis" : "Kerjakan kuis & catat progres"}
                </Link>
              )}
            </div>
          </article>
          );
        })()}
      </dialog>

      {toast && (
        <div role="status" className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md rounded-xl bg-[#0F172A] px-4 py-3 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
