"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlaskConical } from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import {
  buildDemoScenarioContext,
  FFS_LAB_DEMO_SCENARIO_OPTIONS,
} from "../data/demo-scenarios";
import {
  findSimulatedProductById,
  SIMULATED_FFS_PRODUCTS,
  type FfsHotspotKey,
} from "../data/simulated-products";
import type {
  FfsLabContextResponse,
  FfsLabDemoScenarioId,
  FfsLabSessionDTO,
} from "../types/ffs-lab-access";
import { AccessGatePanel } from "../components/access-gate-panel";
import { QuotaAndHistorySidebar } from "../components/quota-and-history-sidebar";
import { QuotaConfirmModal } from "../components/quota-confirm-modal";
import {
  PackageChipBadge,
  SessionOutcomeAlert,
} from "../components/session-status-badge";
import { WorkspacePanel } from "../components/workspace-panel";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "OP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function makeShortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return name || "Pengguna";
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

export function FfsLabAccessPage() {
  const [loading, setLoading] = useState(true);
  const [scenario, setScenario] = useState<FfsLabDemoScenarioId>("LIVE_DB");
  const [serverContext, setServerContext] =
    useState<FfsLabContextResponse | null>(null);
  const [serverUnauth, setServerUnauth] = useState(false);
  const [serverError, setServerError] = useState(false);

  // State khusus saat berada di mode pratinjau skenario DEMO (bukan LIVE_DB)
  const [previewContext, setPreviewContext] =
    useState<FfsLabContextResponse | null>(null);
  const [previewSubExpiredFlag, setPreviewSubExpiredFlag] = useState(false);
  const [liveSubExpiredFlag, setLiveSubExpiredFlag] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState<string>(
    SIMULATED_FFS_PRODUCTS[1]?.id ?? SIMULATED_FFS_PRODUCTS[0].id
  );
  const [requestedProductId, setRequestedProductId] = useState<string | null>(
    null
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<FfsHotspotKey | null>(
    null
  );
  const [lastOutcomeReason, setLastOutcomeReason] = useState<string | null>(
    null
  );
  const [idleRemaining, setIdleRemaining] = useState<number>(1800);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoReadyRef = useRef<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const fetchServerContext = useCallback(async () => {
    setLoading(true);
    setServerError(false);
    try {
      const res = await fetch("/api/ffs-lab", { cache: "no-store" });
      if (res.status === 401) {
        setServerUnauth(true);
        setServerContext(null);
      } else if (!res.ok) {
        setServerError(true);
        setServerUnauth(false);
        setServerContext(null);
      } else {
        const data = (await res.json()) as FfsLabContextResponse;
        setServerUnauth(false);
        setServerError(false);
        setServerContext(data);
        if (data.activeSession?.idleRemainingSeconds != null) {
          setIdleRemaining(data.activeSession.idleRemainingSeconds);
        }
      }
    } catch {
      setServerError(true);
      setServerContext(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const qs = new URLSearchParams(window.location.search);
      const pid = qs.get("productId")?.trim();
      if (pid) {
        setRequestedProductId(pid);
        setSelectedProductId(pid);
      }
    }
    void fetchServerContext();
  }, [fetchServerContext]);

  const handleScenarioChange = (next: FfsLabDemoScenarioId) => {
    setScenario(next);
    setLastOutcomeReason(null);
    setSelectedHotspot(null);
    setConfirmOpen(false);
    setPreviewSubExpiredFlag(false);
    setLiveSubExpiredFlag(false);

    if (next === "LIVE_DB") {
      setPreviewContext(null);
      void fetchServerContext();
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const built = buildDemoScenarioContext(next);
      setPreviewContext(built);
      setIdleRemaining(1800);
      setLoading(false);
    }, 280);
  };

  // Konteks aktif yang dirender
  const activeContext: FfsLabContextResponse = useMemo(() => {
    if (scenario !== "LIVE_DB" && previewContext) {
      return previewContext;
    }
    if (serverContext) {
      return serverContext;
    }
    if (serverError) {
      return buildDemoScenarioContext("err");
    }
    if (serverUnauth) {
      return buildDemoScenarioContext("anon");
    }
    return buildDemoScenarioContext("anon");
  }, [scenario, previewContext, serverContext, serverError, serverUnauth]);

  const isPreviewMode = scenario !== "LIVE_DB";
  const activeSession = activeContext.activeSession;
  const evaluation = activeContext.evaluation;

  // Sinkronkan selectedProductId dengan daftar produk katalog dari server
  useEffect(() => {
    const prods = activeContext.products;
    if (prods.length === 0) return;
    if (requestedProductId && prods.some((p) => p.id === requestedProductId)) {
      setSelectedProductId(requestedProductId);
      return;
    }
    setSelectedProductId((cur) =>
      prods.some((p) => p.id === cur) ? cur : prods[0].id
    );
  }, [activeContext.products, requestedProductId]);

  // Sinkronkan countdown idle saat activeSession berubah
  useEffect(() => {
    if (!activeSession || activeSession.sessionStatus !== "ACTIVE") return;
    if (activeSession.idleRemainingSeconds != null) {
      setIdleRemaining(activeSession.idleRemainingSeconds);
    }
  }, [activeSession]);

  // Interval countdown 1 detik untuk sesi ACTIVE
  useEffect(() => {
    if (!activeSession || activeSession.sessionStatus !== "ACTIVE") return;
    const timer = setInterval(() => {
      setIdleRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (isPreviewMode) {
            setPreviewContext((cur) => {
              if (!cur || !cur.activeSession) return cur;
              const expiredSess: FfsLabSessionDTO = {
                ...cur.activeSession,
                sessionStatus: "EXPIRED",
                closedAt: new Date().toISOString(),
                endReasonCode: "IDLE_TIMEOUT",
                idleRemainingSeconds: 0,
              };
              return {
                ...cur,
                activeSession: null,
                sessions: cur.sessions.map((s) =>
                  s.id === expiredSess.id ? expiredSess : s
                ),
              };
            });
            setLastOutcomeReason("IDLE_TIMEOUT");
          } else {
            void fetchServerContext();
            setLastOutcomeReason("IDLE_TIMEOUT");
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeSession, isPreviewMode, fetchServerContext]);

  // Auto-ready untuk mode live_like_demo agar sesi INITIALIZING tidak macet selamanya
  useEffect(() => {
    if (
      isPrototypeMode() ||
      isPreviewMode ||
      !activeSession ||
      activeSession.sessionStatus !== "INITIALIZING" ||
      busyAction
    ) {
      return;
    }
    if (autoReadyRef.current === activeSession.id) {
      return;
    }
    autoReadyRef.current = activeSession.id;
    const targetSessionId = activeSession.id;

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/ffs-lab/sessions/${targetSessionId}/ready`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              readyEventRef: `auto-ready-${targetSessionId}`,
            }),
          }
        );
        const data = (await res.json().catch(() => null)) as {
          result?: string;
          reasonCode?: string;
        } | null;
        if (data?.result === "FAILED" || data?.result === "REVOKED") {
          setLastOutcomeReason(data.reasonCode ?? "QUOTA_EXHAUSTED");
        }
        await fetchServerContext();
      } catch {
        // Biarkan pengguna mencoba ulang via muat ulang halaman
        autoReadyRef.current = null;
      }
    }, 1100);

    return () => window.clearTimeout(timer);
  }, [activeSession, busyAction, fetchServerContext, isPreviewMode]);

  const selectedProduct = useMemo(
    () =>
      activeContext.products.find((p) => p.id === selectedProductId) ??
      findSimulatedProductById(selectedProductId) ??
      activeContext.products[0] ??
      SIMULATED_FFS_PRODUCTS[0],
    [activeContext.products, selectedProductId]
  );

  const requestedProductMismatch = useMemo(() => {
    if (!requestedProductId || !activeSession) return null;
    if (activeSession.productId === requestedProductId) return null;
    return (
      activeContext.products.find((p) => p.id === requestedProductId) ?? null
    );
  }, [requestedProductId, activeSession, activeContext.products]);

  // Mulai sesi (buka modal konfirmasi untuk Plus, langsung start untuk Premium)
  const handleRequestStart = () => {
    if (isStarting) return;
    if (evaluation.gateState === "ALLOWED_LIMITED") {
      setConfirmOpen(true);
    } else {
      void executeStartSession();
    }
  };

  const executeStartSession = async () => {
    setConfirmOpen(false);
    if (isStarting) return;
    setIsStarting(true);
    setLastOutcomeReason(null);
    setSelectedHotspot(null);

    if (isPreviewMode) {
      setTimeout(() => {
        const prod = selectedProduct;
        const num = String(Math.floor(1000 + Math.random() * 9000));
        const newSess: FfsLabSessionDTO = {
          id: `demo-sess-${num}-${Date.now()}`,
          sessionNumber: `FL-${num}`,
          productId: prod.id,
          productName: prod.name,
          productCategory: prod.category,
          ffsSnapshotRef: prod.snapshotRef,
          workspaceRef: null,
          accessModeSnapshot: evaluation.accessMode,
          sessionLimitSnapshot: evaluation.limitValue,
          sessionStatus: "INITIALIZING",
          startRequestedAt: new Date().toISOString(),
          workspaceReadyAt: null,
          lastActivityAt: null,
          closedAt: null,
          endReasonCode: null,
          debited: false,
          environment: "DEMO",
          idleRemainingSeconds: null,
        };
        setPreviewContext((cur) =>
          cur
            ? {
                ...cur,
                activeSession: newSess,
                sessions: [newSess, ...cur.sessions],
              }
            : cur
        );
        setIsStarting(false);
      }, 350);
      return;
    }

    try {
      const res = await fetch("/api/ffs-lab/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProductId,
          startIdempotencyKey: `start-${crypto.randomUUID()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.message ?? "Gagal memulai workspace FFS Lab.");
      }
      await fetchServerContext();
    } catch {
      showToast("Terjadi gangguan saat memulai workspace.");
    } finally {
      setIsStarting(false);
    }
  };

  // Simulator: Workspace READY (atau READY 2x / Race)
  const handleSimReady = async (opts?: {
    duplicate?: boolean;
    raceExhaust?: boolean;
  }) => {
    if (!activeSession || busyAction) return;
    setBusyAction(true);

    if (isPreviewMode) {
      setPreviewContext((cur) => {
        if (!cur || !cur.activeSession) return cur;
        const sess = cur.activeSession;
        const nowIso = new Date().toISOString();

        if (previewSubExpiredFlag) {
          const revoked: FfsLabSessionDTO = {
            ...sess,
            sessionStatus: "REVOKED",
            closedAt: nowIso,
            endReasonCode: "SUBSCRIPTION_EXPIRED",
          };
          setLastOutcomeReason("SUBSCRIPTION_EXPIRED");
          return {
            ...cur,
            evaluation: { ...cur.evaluation, allowed: false, gateState: "EXPIRED" },
            activeSession: null,
            sessions: cur.sessions.map((s) => (s.id === sess.id ? revoked : s)),
          };
        }

        const isLimited = cur.evaluation.accessMode === "LIMITED";
        const limit = cur.evaluation.limitValue ?? 3;
        let nextLedger = [...cur.usageLedger];

        if (opts?.raceExhaust && isLimited) {
          while (nextLedger.reduce((a, e) => a + e.quantityDelta, 0) < limit) {
            nextLedger = [
              {
                id: `demo-race-${Date.now()}-${Math.random()}`,
                sessionId: "demo-other",
                sessionNumber: "FL-lain",
                entryType: "SESSION_DEBIT",
                quantityDelta: 1,
                reasonCode: "WORKSPACE_READY",
                sourceEventRef: "ready-other",
                approvalRef: null,
                environment: "DEMO",
                createdAt: nowIso,
              },
              ...nextLedger,
            ];
          }
          const failedRace: FfsLabSessionDTO = {
            ...sess,
            sessionStatus: "FAILED",
            closedAt: nowIso,
            endReasonCode: "QUOTA_EXHAUSTED",
          };
          setLastOutcomeReason("QUOTA_EXHAUSTED");
          return {
            ...cur,
            evaluation: {
              ...cur.evaluation,
              allowed: false,
              gateState: "QUOTA_ZERO",
              sessionsUsed: limit,
              sessionsRemaining: 0,
            },
            activeSession: null,
            sessions: cur.sessions.map((s) => (s.id === sess.id ? failedRace : s)),
            usageLedger: nextLedger,
          };
        }

        const usedBefore = nextLedger.reduce((a, e) => a + e.quantityDelta, 0);
        if (isLimited && usedBefore >= limit) {
          const failedQuota: FfsLabSessionDTO = {
            ...sess,
            sessionStatus: "FAILED",
            closedAt: nowIso,
            endReasonCode: "QUOTA_EXHAUSTED",
          };
          setLastOutcomeReason("QUOTA_EXHAUSTED");
          return {
            ...cur,
            evaluation: {
              ...cur.evaluation,
              allowed: false,
              gateState: "QUOTA_ZERO",
              sessionsUsed: usedBefore,
              sessionsRemaining: 0,
            },
            activeSession: null,
            sessions: cur.sessions.map((s) => (s.id === sess.id ? failedQuota : s)),
          };
        }

        if (isLimited) {
          nextLedger = [
            {
              id: `demo-led-${Date.now()}`,
              sessionId: sess.id,
              sessionNumber: sess.sessionNumber,
              entryType: "SESSION_DEBIT",
              quantityDelta: 1,
              reasonCode: "WORKSPACE_READY",
              sourceEventRef: `ready-${sess.sessionNumber}`,
              approvalRef: null,
              environment: "DEMO",
              createdAt: nowIso,
            },
            ...nextLedger,
          ];
        }

        const usedAfter = nextLedger.reduce((a, e) => a + e.quantityDelta, 0);
        const activated: FfsLabSessionDTO = {
          ...sess,
          sessionStatus: "ACTIVE",
          workspaceRef: `ws-${sess.sessionNumber.toLowerCase()}`,
          workspaceReadyAt: nowIso,
          lastActivityAt: nowIso,
          debited: isLimited,
          idleRemainingSeconds: 1800,
        };

        return {
          ...cur,
          evaluation: {
            ...cur.evaluation,
            sessionsUsed: isLimited ? usedAfter : 0,
            sessionsRemaining: isLimited ? Math.max(0, limit - usedAfter) : null,
            gateState:
              isLimited && usedAfter >= limit
                ? "QUOTA_ZERO"
                : cur.evaluation.gateState,
            allowed: isLimited ? usedAfter < limit : true,
          },
          activeSession: activated,
          sessions: cur.sessions.map((s) => (s.id === sess.id ? activated : s)),
          usageLedger: nextLedger,
        };
      });

      setIdleRemaining(1800);
      if (opts?.duplicate) {
        showToast("Event READY duplikat diabaikan (idempoten): debit tetap 1.");
      }
      setBusyAction(false);
      return;
    }

    try {
      const eventRef = `ready-${activeSession.id}-${Date.now()}`;
      const payload = {
        readyEventRef: eventRef,
        simulateRaceExhaustQuota: opts?.raceExhaust ?? false,
      };

      const res1 = await fetch(`/api/ffs-lab/sessions/${activeSession.id}/ready`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data1 = await res1.json();

      if (opts?.duplicate) {
        const res2 = await fetch(
          `/api/ffs-lab/sessions/${activeSession.id}/ready`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );
        const data2 = await res2.json();
        if (data2?.idempotentHit) {
          showToast(
            "Event READY duplikat diabaikan server (idempoten): debit tetap 1."
          );
        }
      } else if (data1?.result === "FAILED" || data1?.result === "REVOKED") {
        setLastOutcomeReason(data1.reasonCode ?? "QUOTA_EXHAUSTED");
      }

      await fetchServerContext();
    } catch {
      showToast("Gagal memproses event READY workspace.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleSimFailLoad = async () => {
    if (!activeSession || busyAction) return;
    setBusyAction(true);

    if (isPreviewMode) {
      setPreviewContext((cur) => {
        if (!cur || !cur.activeSession) return cur;
        const failed: FfsLabSessionDTO = {
          ...cur.activeSession,
          sessionStatus: "FAILED",
          closedAt: new Date().toISOString(),
          endReasonCode: "LOAD_FAILED",
          debited: false,
        };
        return {
          ...cur,
          activeSession: null,
          sessions: cur.sessions.map((s) => (s.id === failed.id ? failed : s)),
        };
      });
      setLastOutcomeReason("LOAD_FAILED");
      setBusyAction(false);
      return;
    }

    try {
      await fetch(`/api/ffs-lab/sessions/${activeSession.id}/fail`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reasonCode: "LOAD_FAILED" }),
      });
      setLastOutcomeReason("LOAD_FAILED");
      await fetchServerContext();
    } catch {
      showToast("Gagal mensimulasikan kegagalan pemuatan.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleTouchActivity = async (opts?: {
    activityType?: "HEARTBEAT" | "HOTSPOT_INSPECT" | "RECONNECT";
    hotspotKey?: FfsHotspotKey;
    simulateIdleExpired?: boolean;
  }) => {
    if (!activeSession || busyAction) return;
    setBusyAction(true);

    if (isPreviewMode) {
      if (opts?.simulateIdleExpired) {
        setPreviewContext((cur) => {
          if (!cur || !cur.activeSession) return cur;
          const expSess: FfsLabSessionDTO = {
            ...cur.activeSession,
            sessionStatus: "EXPIRED",
            closedAt: new Date().toISOString(),
            endReasonCode: "IDLE_TIMEOUT",
          };
          return {
            ...cur,
            activeSession: null,
            sessions: cur.sessions.map((s) => (s.id === expSess.id ? expSess : s)),
          };
        });
        setLastOutcomeReason("IDLE_TIMEOUT");
        setBusyAction(false);
        return;
      }

      if (previewSubExpiredFlag) {
        setPreviewContext((cur) => {
          if (!cur || !cur.activeSession) return cur;
          const revoked: FfsLabSessionDTO = {
            ...cur.activeSession,
            sessionStatus: "REVOKED",
            closedAt: new Date().toISOString(),
            endReasonCode: "SUBSCRIPTION_EXPIRED",
          };
          return {
            ...cur,
            evaluation: { ...cur.evaluation, allowed: false, gateState: "EXPIRED" },
            activeSession: null,
            sessions: cur.sessions.map((s) => (s.id === revoked.id ? revoked : s)),
          };
        });
        setLastOutcomeReason("SUBSCRIPTION_EXPIRED");
        setBusyAction(false);
        return;
      }

      if (opts?.hotspotKey) setSelectedHotspot(opts.hotspotKey);
      setIdleRemaining(1800);
      if (opts?.activityType === "RECONNECT") {
        showToast("Reconnect: sesi yang sama dipulihkan, tanpa debit baru.");
      } else if (opts?.activityType === "HEARTBEAT") {
        showToast("Aktivitas tercatat: batas 30 menit dihitung ulang.");
      }
      setBusyAction(false);
      return;
    }

    try {
      const res = await fetch(`/api/ffs-lab/sessions/${activeSession.id}/touch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activityType: opts?.activityType ?? "HEARTBEAT",
          hotspotKey: opts?.hotspotKey,
          simulateIdleExpired: opts?.simulateIdleExpired ?? false,
          simulateSubscriptionExpired: liveSubExpiredFlag,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        if (
          data?.reasonCode === "IDLE_TIMEOUT" ||
          data?.reasonCode === "SUBSCRIPTION_EXPIRED" ||
          data?.reasonCode === "PLAN_UPGRADED"
        ) {
          setLastOutcomeReason(data.reasonCode);
        } else {
          showToast(data?.message ?? "Operasi sesi ditolak oleh server.");
        }
        await fetchServerContext();
      } else {
        if (opts?.hotspotKey) setSelectedHotspot(opts.hotspotKey);
        if (data.session?.idleRemainingSeconds != null) {
          setIdleRemaining(data.session.idleRemainingSeconds);
        } else {
          setIdleRemaining(1800);
        }
        if (opts?.activityType === "RECONNECT") {
          showToast("Reconnect: sesi yang sama dipulihkan, tanpa debit baru.");
        } else if (opts?.activityType === "HEARTBEAT") {
          showToast("Aktivitas tercatat: batas 30 menit dihitung ulang.");
        }
      }
    } catch {
      showToast("Gagal mengirim aktivitas ke server.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleCloseSession = async () => {
    if (!activeSession || busyAction) return;
    setBusyAction(true);

    if (isPreviewMode) {
      setPreviewContext((cur) => {
        if (!cur || !cur.activeSession) return cur;
        const closed: FfsLabSessionDTO = {
          ...cur.activeSession,
          sessionStatus: "COMPLETED",
          closedAt: new Date().toISOString(),
          endReasonCode: "USER_CLOSED",
        };
        return {
          ...cur,
          activeSession: null,
          sessions: cur.sessions.map((s) => (s.id === closed.id ? closed : s)),
        };
      });
      setLastOutcomeReason("USER_CLOSED");
      setBusyAction(false);
      return;
    }

    try {
      await fetch(`/api/ffs-lab/sessions/${activeSession.id}/close`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reasonCode: "USER_CLOSED" }),
      });
      setLastOutcomeReason("USER_CLOSED");
      await fetchServerContext();
    } catch {
      showToast("Gagal menutup workspace.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleRetryVerification = () => {
    if (isPreviewMode) {
      setLoading(true);
      setTimeout(() => {
        setLoading(false);
        showToast(
          "Verifikasi masih gagal (simulasi). Pilih skenario lain atau Data Akun Saat Ini."
        );
      }, 600);
      return;
    }
    void fetchServerContext();
  };

  const isGuestHeader = evaluation.gateState === "ANON";

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A] antialiased">
      {activeContext.isDemoMode && (
        <DemoBanner
          label="DEMO / SIMULASI"
          description="Data produk fiktif; gunakan pemilih skenario untuk meninjau seluruh status akses PB-21."
        >
          <label className="flex items-center gap-2 text-xs text-[#92400E]">
            <span className="font-semibold">Skenario:</span>
            <select
              value={scenario}
              onChange={(e) =>
                handleScenarioChange(e.target.value as FfsLabDemoScenarioId)
              }
              className="min-h-12 rounded-xl border border-[#F59E0B]/50 bg-white px-2.5 text-xs font-semibold text-[#0F172A]"
            >
              {FFS_LAB_DEMO_SCENARIO_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </DemoBanner>
      )}

      <SiteHeader
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Belajar", href: "/education" },
          { label: "Katalog", href: "/katalog" },
          { label: "Paket", href: "/paket" },
          { label: "FFS Lab", href: "/ffs-lab", active: true },
        ]}
        rightSlot={
          <div className="flex items-center gap-2 text-sm">
            {isGuestHeader ? (
              <Link
                href="/masuk?next=/ffs-lab"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F9FAFB]"
              >
                Masuk
              </Link>
            ) : (
              <>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0F172A] text-xs font-bold text-white">
                  {getInitials(activeContext.user.fullName)}
                </span>
                <span className="hidden font-semibold text-[#0F172A] sm:inline">
                  {makeShortName(activeContext.user.fullName)}
                </span>
                {evaluation.packageName ? (
                  <PackageChipBadge label={evaluation.packageName} />
                ) : null}
              </>
            )}
          </div>
        }
      />

      {/* Konten Utama */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {loading ? (
          <div className="animate-pulse space-y-4" aria-busy="true">
            <div className="h-8 w-1/3 rounded bg-[#E2E8F0]" />
            <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
              <div className="h-72 rounded-2xl bg-[#E2E8F0]" />
              <div className="h-72 rounded-2xl bg-[#E2E8F0]" />
            </div>
          </div>
        ) : (
          <>
            <div>
              <h1 className="font-heading text-[28px] font-bold leading-tight text-[#0F172A] md:text-4xl">
                Orca FFS Lab
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                Bedah Fund Fact Sheet secara interaktif untuk belajar, bukan
                rekomendasi jual-beli.
              </p>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
              <section className="space-y-4" aria-live="polite">
                {lastOutcomeReason && !activeSession ? (
                  <SessionOutcomeAlert reasonCode={lastOutcomeReason} />
                ) : null}

                {requestedProductMismatch && activeSession ? (
                  <div className="rounded-2xl border border-[#F59E0B]/50 bg-[#FFFBEB] p-4 text-sm text-[#0F172A]">
                    <p className="font-semibold text-[#92400E]">
                      Produk pilihan Anda berbeda dengan sesi aktif
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#78350F]">
                      Anda datang dari halaman{" "}
                      <strong>{requestedProductMismatch.name}</strong>, sementara
                      sesi workspace saat ini membuka{" "}
                      <strong>{activeSession.productName}</strong>.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link
                        href={`/ffs-lab/explorer?productId=${encodeURIComponent(requestedProductMismatch.id)}`}
                        className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-4 text-xs font-semibold text-white transition hover:bg-teal-700"
                      >
                        Buka di FFS Explorer
                      </Link>
                      <Link
                        href={`/ffs-lab/analysis?productId=${encodeURIComponent(requestedProductMismatch.id)}`}
                        className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#0F172A] transition hover:bg-slate-50"
                      >
                        Buka di Analisis FFS
                      </Link>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={async () => {
                          setSelectedProductId(requestedProductMismatch.id);
                          await handleCloseSession();
                        }}
                        className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#F59E0B]/50 bg-white px-4 text-xs font-semibold text-[#92400E] transition hover:bg-[#FEF3C7] disabled:opacity-60"
                      >
                        Tutup Sesi &amp; Ganti Produk
                      </button>
                    </div>
                  </div>
                ) : null}

                {activeSession ? (
                  <WorkspacePanel
                    session={activeSession}
                    products={activeContext.products}
                    isDemoMode={isPrototypeMode() && activeContext.isDemoMode}
                    isLimited={evaluation.accessMode === "LIMITED"}
                    idleRemainingSeconds={idleRemaining}
                    selectedHotspot={selectedHotspot}
                    busyAction={busyAction}
                    onSelectHotspot={(key) =>
                      void handleTouchActivity({
                        activityType: "HOTSPOT_INSPECT",
                        hotspotKey: key,
                      })
                    }
                    onSendHeartbeat={() =>
                      void handleTouchActivity({ activityType: "HEARTBEAT" })
                    }
                    onReconnect={() =>
                      void handleTouchActivity({ activityType: "RECONNECT" })
                    }
                    onCloseSession={() => void handleCloseSession()}
                    onSimReady={() => void handleSimReady()}
                    onSimReadyDuplicate={() =>
                      void handleSimReady({ duplicate: true })
                    }
                    onSimFailLoad={() => void handleSimFailLoad()}
                    onSimRaceExhaust={() =>
                      void handleSimReady({ raceExhaust: true })
                    }
                    onSimIdleExpire={() =>
                      void handleTouchActivity({ simulateIdleExpired: true })
                    }
                    onSimSubscriptionExpire={() => {
                      if (isPreviewMode) {
                        setPreviewSubExpiredFlag(true);
                      } else {
                        setLiveSubExpiredFlag(true);
                      }
                      showToast(
                        "Simulasi: langganan berakhir. Operasi workspace berikutnya akan ditolak."
                      );
                    }}
                  />
                ) : (
                  <AccessGatePanel
                    evaluation={evaluation}
                    products={activeContext.products}
                    selectedProductId={selectedProductId}
                    onSelectProduct={setSelectedProductId}
                    onRequestStart={handleRequestStart}
                    onRetryVerification={handleRetryVerification}
                    isStarting={isStarting}
                  />
                )}
              </section>

              <aside>
                <QuotaAndHistorySidebar
                  evaluation={evaluation}
                  sessions={activeContext.sessions}
                  usageLedger={activeContext.usageLedger}
                />
              </aside>
            </div>
          </>
        )}
      </main>

      {/* Modal Konfirmasi Kuota (Plus) */}
      <QuotaConfirmModal
        open={confirmOpen}
        limitValue={evaluation.limitValue ?? 3}
        sessionsRemaining={evaluation.sessionsRemaining ?? 0}
        productName={selectedProduct.name}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void executeStartSession()}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 px-4"
        >
          <div className="rounded-xl bg-[#0F172A] px-4 py-2.5 text-sm text-white shadow-lg">
            {toast}
          </div>
        </div>
      )}

      {/* Footer Kepatuhan Navy */}
      <ComplianceFooter
        className="mt-8"
        extraNote={
          <p>
            Orca FFS Lab adalah alat bantu belajar. Hasil analisis bersifat
            edukatif, bukan nasihat atau instruksi jual-beli.
          </p>
        }
      />
    </div>
  );
}
