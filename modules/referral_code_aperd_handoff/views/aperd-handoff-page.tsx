"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FlaskConical,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  UserRoundCheck,
} from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { useAuthStatus } from "@/shared/lib/use-auth-status";
import type {
  HandoffCheckResult,
  HandoffRedirectResultDTO,
  HandoffSessionDTO,
  HandoffSourceEntryPoint,
} from "../types/handoff";
import {
  buildPrototypeHandoffSession,
  HANDOFF_SCENARIO_LABELS,
  type HandoffPrototypeScenarioKey,
} from "../lib/mock-scenarios";
import {
  HandoffStepper,
  type HandoffStepNumber,
} from "../components/handoff-stepper";
import { HandoffSidebar } from "../components/handoff-sidebar";
import { HandoffReviewPanel } from "../components/handoff-review-panel";
import { HandoffResultPanel } from "../components/handoff-result-panel";

type UiPhase = "CHECKING" | "BLOCKED" | "FAILED" | "REVIEW" | "READY" | "RESULT";

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `hnd-${crypto.randomUUID()}`;
  }
  return `hnd-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function AperdHandoffPage({
  productId,
  aperdId,
  availabilityMappingId,
  termsVersionId,
  sourceEntryPoint = "MULTI_APERD_COMPARISON",
  backHref,
}: {
  productId: string;
  aperdId: string;
  availabilityMappingId?: string;
  termsVersionId?: string;
  sourceEntryPoint?: HandoffSourceEntryPoint;
  backHref?: string;
}) {
  const isAuthenticated = useAuthStatus();

  const [prototypeMode, setPrototypeMode] = useState(false);
  const [protoScenario, setProtoScenario] =
    useState<HandoffPrototypeScenarioKey>("normal");
  const [protoIsRegistered, setProtoIsRegistered] = useState(true);
  const [showSimPanel, setShowSimPanel] = useState(false);

  const [phase, setPhase] = useState<UiPhase>("CHECKING");
  const [checkIndex, setCheckIndex] = useState(0);
  const [session, setSession] = useState<HandoffSessionDTO | null>(null);
  const [checks, setChecks] = useState<HandoffCheckResult[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [savingDecision, setSavingDecision] = useState(false);
  const [issuingRedirect, setIssuingRedirect] = useState(false);
  const [redirectResult, setRedirectResult] =
    useState<HandoffRedirectResultDTO | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [msRemaining, setMsRemaining] = useState(15 * 60_000);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3500);
  }, []);

  const resolvedBackHref =
    backHref && backHref.startsWith("/")
      ? backHref
      : `/katalog/${encodeURIComponent(productId)}/bandingkan`;

  const initializeSession = useCallback(async () => {
    setPhase("CHECKING");
    setCheckIndex(0);
    setErrorMessage(null);
    setErrorCode(null);
    setRedirectResult(null);

    if (prototypeMode) {
      const mock = buildPrototypeHandoffSession({
        scenario: protoScenario,
        isRegistered: protoIsRegistered,
      });
      setSession(mock);
      setChecks(mock.checks);
      setMsRemaining(
        Math.max(0, new Date(mock.expiresAt).getTime() - Date.now())
      );

      // Animate 4 checks sequentially
      for (let i = 1; i <= mock.checks.length; i++) {
        await new Promise((r) => setTimeout(r, 180));
        setCheckIndex(i);
      }

      if (mock.sessionStatus === "BLOCKED") {
        setErrorCode(mock.terminalReasonCode);
        setErrorMessage(
          mock.checks.find((c) => !c.passed)?.detail ??
            "Belum dapat melanjutkan ke APERD tujuan."
        );
        setPhase("BLOCKED");
        return;
      }
      if (mock.sessionStatus === "FAILED") {
        setErrorCode(mock.terminalReasonCode);
        setErrorMessage(
          "Tautan belum dapat disiapkan. Terjadi gangguan teknis. Tidak ada data yang dikirim dan Anda belum dialihkan."
        );
        setPhase("FAILED");
        return;
      }
      if (mock.sessionStatus === "EXPIRED") {
        setPhase("RESULT");
        return;
      }
      setPhase("REVIEW");
      return;
    }

    if (!aperdId) {
      setErrorCode("MISSING_APERD_ID");
      setErrorMessage(
        "APERD tujuan belum dipilih. Kembali ke halaman perbandingan untuk memilih APERD."
      );
      setPhase("BLOCKED");
      return;
    }

    try {
      const qs = new URLSearchParams({
        productId,
        aperdId,
        sourceEntryPoint,
      });
      if (availabilityMappingId)
        qs.set("availabilityMappingId", availabilityMappingId);
      if (termsVersionId) qs.set("termsVersionId", termsVersionId);

      const eligRes = await fetch(
        `/api/aperd-handoff/eligibility?${qs.toString()}`,
        { cache: "no-store" }
      );
      const eligJson = (await eligRes.json()) as {
        data?: {
          eligible: boolean;
          checks: HandoffCheckResult[];
          reasonCodes: string[];
          primaryReasonMessage: string | null;
        };
        error?: { code?: string; message?: string };
      };

      if (!eligRes.ok || !eligJson.data) {
        setErrorCode(eligJson.error?.code ?? "ELIGIBILITY_ERROR");
        setErrorMessage(
          eligJson.error?.message ??
            "Tautan belum dapat disiapkan. Terjadi gangguan teknis. Tidak ada data yang dikirim dan Anda belum dialihkan."
        );
        setPhase("FAILED");
        return;
      }

      setChecks(eligJson.data.checks);
      for (let i = 1; i <= eligJson.data.checks.length; i++) {
        await new Promise((r) => setTimeout(r, 180));
        setCheckIndex(i);
      }

      if (!eligJson.data.eligible) {
        setErrorCode(eligJson.data.reasonCodes[0] ?? "HANDOFF_BLOCKED");
        setErrorMessage(
          eligJson.data.primaryReasonMessage ??
            "Belum dapat melanjutkan ke APERD tujuan."
        );
        setPhase("BLOCKED");
        return;
      }

      const createRes = await fetch("/api/aperd-handoff/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          aperdId,
          availabilityMappingId,
          termsVersionId,
          sourceEntryPoint,
          idempotencyKey: generateIdempotencyKey(),
        }),
      });
      const createJson = (await createRes.json()) as {
        data?: HandoffSessionDTO;
        error?: { code?: string; message?: string };
      };

      if (!createRes.ok || !createJson.data) {
        setErrorCode(createJson.error?.code ?? "SESSION_CREATE_FAILED");
        setErrorMessage(
          createJson.error?.message ??
            "Tautan belum dapat disiapkan. Terjadi gangguan teknis. Tidak ada data yang dikirim dan Anda belum dialihkan."
        );
        setPhase(createRes.status === 409 ? "BLOCKED" : "FAILED");
        return;
      }

      setSession(createJson.data);
      setMsRemaining(
        Math.max(0, new Date(createJson.data.expiresAt).getTime() - Date.now())
      );
      setPhase("REVIEW");
    } catch {
      setErrorCode("NETWORK_ERROR");
      setErrorMessage(
        "Tautan belum dapat disiapkan. Terjadi gangguan teknis. Tidak ada data yang dikirim dan Anda belum dialihkan."
      );
      setPhase("FAILED");
    }
  }, [
    prototypeMode,
    protoScenario,
    protoIsRegistered,
    productId,
    aperdId,
    availabilityMappingId,
    termsVersionId,
    sourceEntryPoint,
  ]);

  useEffect(() => {
    void initializeSession();
  }, [initializeSession]);

  // Countdown timer
  useEffect(() => {
    if (!session || phase === "RESULT" || session.sessionStatus === "EXPIRED") {
      return;
    }
    const timer = setInterval(() => {
      const left = Math.max(
        0,
        new Date(session.expiresAt).getTime() - Date.now()
      );
      setMsRemaining(left);
      if (left === 0) {
        setSession((curr) =>
          curr ? { ...curr, sessionStatus: "EXPIRED" } : curr
        );
        setPhase("RESULT");
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [session, phase]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Kode ${code} disalin.`);
    } catch {
      showToast("Gagal menyalin kode. Salin secara manual.");
    }
  };

  const handleConsentDecision = async (
    decision: "ACCEPT" | "DECLINE" | "REVOKE"
  ) => {
    if (!session) return;
    if (prototypeMode) {
      const nextAuthStatus =
        decision === "ACCEPT"
          ? "ACCEPTED"
          : decision === "DECLINE"
            ? "DECLINED"
            : "PENDING";
      setSession({
        ...session,
        sessionStatus:
          decision === "REVOKE" ? "AWAITING_AUTHORIZATION" : "READY",
        redirectNonce: decision === "REVOKE" ? null : "demo-nonce-0042",
        disclosure: {
          ...session.disclosure,
          authorizationStatus: nextAuthStatus,
          decidedAt:
            decision === "REVOKE" ? null : new Date().toISOString(),
          revokedAt:
            decision === "REVOKE" ? new Date().toISOString() : null,
        },
      });
      showToast(
        decision === "ACCEPT"
          ? "Izin dicatat untuk APERD ini saja (simulasi)."
          : decision === "DECLINE"
            ? "Data pribadi tidak akan dikirim (simulasi)."
            : "Izin dicabut (simulasi)."
      );
      return;
    }

    setSavingDecision(true);
    try {
      const res = await fetch(
        `/api/aperd-handoff/sessions/${encodeURIComponent(session.publicReference)}/authorization`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            noticeVersion: session.disclosure.noticeVersion,
            acceptedDataCategories:
              decision === "ACCEPT" ? session.disclosure.dataCategories : [],
            decisionChannel: "WEB",
          }),
        }
      );
      const json = (await res.json()) as {
        data?: HandoffSessionDTO;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        showToast(json.error?.message ?? "Gagal menyimpan pilihan data.");
        return;
      }
      setSession(json.data);
      showToast(
        decision === "ACCEPT"
          ? `Izin dicatat untuk ${session.aperd.shortName} saja.`
          : decision === "DECLINE"
            ? "Data pribadi tidak akan dikirim."
            : "Izin dicabut."
      );
    } catch {
      showToast("Terjadi gangguan jaringan saat menyimpan pilihan data.");
    } finally {
      setSavingDecision(false);
    }
  };

  const handleCancel = async () => {
    if (!session) return;
    if (prototypeMode) {
      setSession({ ...session, sessionStatus: "CANCELED" });
      setPhase("RESULT");
      return;
    }
    try {
      const res = await fetch(
        `/api/aperd-handoff/sessions/${encodeURIComponent(session.publicReference)}/cancel`,
        { method: "POST" }
      );
      const json = (await res.json()) as { data?: HandoffSessionDTO };
      if (res.ok && json.data) {
        setSession(json.data);
      } else {
        setSession({ ...session, sessionStatus: "CANCELED" });
      }
    } catch {
      setSession({ ...session, sessionStatus: "CANCELED" });
    }
    setPhase("RESULT");
  };

  const handleIssueRedirect = async () => {
    if (!session) return;
    setIssuingRedirect(true);

    if (prototypeMode) {
      await new Promise((r) => setTimeout(r, 350));
      setRedirectResult({
        publicReference: session.publicReference,
        sessionStatus: "REDIRECT_ISSUED",
        redirectUrl: "https://simulasi.orcapedia.id/aperd/demo",
        fallbackUrl: session.referralMechanism.hasDeepLinkFallback
          ? "https://simulasi.orcapedia.id/aperd/fallback"
          : null,
        mechanismType: session.referralMechanism.mechanismType,
        destinationHost: "simulasi.orcapedia.id",
        redirectIssuedAt: new Date().toISOString(),
        isDemoSimulated: true,
        trackingCapability: session.trackingCapability,
        conversionNote:
          "Klik keluar dari OrcaPedia bukan bukti Anda sudah mendaftar atau bertransaksi.",
      });
      setSession({
        ...session,
        sessionStatus: "REDIRECT_ISSUED",
        redirectNonce: null,
        redirectIssuedAt: new Date().toISOString(),
      });
      setIssuingRedirect(false);
      setPhase("RESULT");
      return;
    }

    if (!session.redirectNonce) {
      showToast("Token perpindahan sudah digunakan. Mulai sesi baru.");
      setIssuingRedirect(false);
      return;
    }

    try {
      const res = await fetch(
        `/api/aperd-handoff/sessions/${encodeURIComponent(session.publicReference)}/redirect`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            redirectNonce: session.redirectNonce,
            explicitUserAction: true,
          }),
        }
      );
      const json = (await res.json()) as {
        data?: HandoffRedirectResultDTO;
        error?: { code?: string; message?: string };
      };
      if (!res.ok || !json.data) {
        showToast(
          json.error?.message ?? "Tautan belum dapat diterbitkan. Coba lagi."
        );
        if (res.status === 409 || res.status === 410) {
          setPhase("BLOCKED");
          setErrorCode(json.error?.code ?? "REDIRECT_BLOCKED");
          setErrorMessage(
            json.error?.message ?? "Status berubah sebelum pengalihan."
          );
        }
        return;
      }

      setRedirectResult(json.data);
      setSession({
        ...session,
        sessionStatus: "REDIRECT_ISSUED",
        redirectNonce: null,
        redirectIssuedAt: json.data.redirectIssuedAt,
      });
      setPhase("RESULT");
    } catch {
      showToast("Terjadi gangguan teknis saat menerbitkan tautan.");
    } finally {
      setIssuingRedirect(false);
    }
  };

  const activeStep: HandoffStepNumber = useMemo(() => {
    if (phase === "CHECKING" || phase === "BLOCKED" || phase === "FAILED") {
      return 1;
    }
    if (phase === "REVIEW") return 2;
    return 3;
  }, [phase]);

  const isUserLoggedIn = prototypeMode ? protoIsRegistered : isAuthenticated;

  return (
    <div className="min-h-screen bg-[#F9FAFB] font-sans text-[#0F172A]">
      {/* Banner MODE DEMO permanen */}
      <div className="flex items-center justify-center gap-2 bg-[#FEF3C7] px-3 py-1.5 text-center text-xs font-semibold text-[#92400E]">
        <FlaskConical className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>
          MODE DEMO / SANDBOX — tidak ada data nyata dikirim dan tidak ada
          perpindahan ke APERD yang sebenarnya.
        </span>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-4">
            <BrandLogo />
            <nav
              aria-label="Navigasi utama"
              className="hidden items-center gap-1 text-sm font-semibold text-[#475569] md:flex"
            >
              <Link
                href="/foundation"
                className="inline-flex min-h-[48px] items-center rounded-xl px-3.5 hover:bg-[#F1F5F9]"
              >
                Belajar
              </Link>
              <Link
                href="/katalog"
                className="inline-flex min-h-[48px] items-center rounded-xl bg-[#0F172A] px-3.5 text-white"
              >
                Katalog Produk
              </Link>
              <Link
                href="/ffs-lab"
                className="inline-flex min-h-[48px] items-center rounded-xl px-3.5 hover:bg-[#F1F5F9]"
              >
                Sonar
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {isUserLoggedIn ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] px-3 py-1.5 text-xs font-semibold text-[#0F766E]">
                <UserRoundCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                <span>Terdaftar</span>
              </span>
            ) : (
              <div className="flex items-center gap-2">
                <span className="inline-flex rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-semibold text-[#475569]">
                  Visitor
                </span>
                <Link
                  href="/masuk"
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
                >
                  Masuk
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
          <Link href={`/katalog/${encodeURIComponent(productId)}`} className="hover:text-[#0F172A]">
            Detail Produk
          </Link>
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          <Link href={resolvedBackHref} className="hover:text-[#0F172A]">
            Bandingkan APERD
          </Link>
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          <span className="font-semibold text-[#0F172A]">Lanjut ke APERD</span>
        </nav>

        {/* Panel Simulasi collapsible (khusus demo/mockup WF-29) */}
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowSimPanel((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#334155] hover:bg-[#F1F5F9]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Panel Simulasi ({prototypeMode ? "Aktif" : "Data DB"})</span>
          </button>

          {showSimPanel && (
            <div className="mt-2 rounded-2xl border border-[#CBD5E1] bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#0F172A]">
                  Pilih mode sumber data & skenario demo PB-29
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={!prototypeMode}
                    onClick={() => setPrototypeMode(false)}
                    className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${
                      !prototypeMode
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-[#CBD5E1] bg-white text-[#334155]"
                    }`}
                  >
                    Data Database (API)
                  </button>
                  <button
                    type="button"
                    aria-pressed={prototypeMode}
                    onClick={() => setPrototypeMode(true)}
                    className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${
                      prototypeMode
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-[#CBD5E1] bg-white text-[#334155]"
                    }`}
                  >
                    Simulasi Skenario WF-29
                  </button>
                </div>
              </div>

              {prototypeMode && (
                <div className="mt-3 space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      Object.keys(
                        HANDOFF_SCENARIO_LABELS
                      ) as HandoffPrototypeScenarioKey[]
                    ).map((key) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={protoScenario === key}
                        onClick={() => setProtoScenario(key)}
                        className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${
                          protoScenario === key
                            ? "border-[#0F172A] bg-[#0F172A] text-white"
                            : "border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F1F5F9]"
                        }`}
                      >
                        {HANDOFF_SCENARIO_LABELS[key]}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1 text-xs">
                    <span className="text-[#64748B]">Status akun simulasi:</span>
                    <button
                      type="button"
                      onClick={() => setProtoIsRegistered((v) => !v)}
                      className="rounded-lg border border-[#CBD5E1] px-2.5 py-1 font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
                    >
                      {protoIsRegistered ? "Terdaftar (login)" : "Visitor (anonim)"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Stepper 3 langkah */}
        <HandoffStepper activeStep={activeStep} />

        {/* Layout 2 kolom (konten dulu, sidebar di bawah pada mobile) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {phase === "CHECKING" && (
              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                <h1 className="font-heading text-xl font-bold text-[#0F172A]">
                  Memeriksa apakah Anda bisa lanjut
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                  Kami memeriksa ulang data terbaru sebelum mengalihkan Anda.
                </p>

                <ul className="mt-5 space-y-3">
                  {(checks.length > 0
                    ? checks
                    : [
                        {
                          key: "PRODUCT_PUBLISHED",
                          label: "Produk masih terbit di katalog",
                          passed: false,
                          reasonCode: null,
                          detail: "",
                        },
                        {
                          key: "PARTNER_ACTIVE",
                          label: "APERD aktif dan berstatus mitra",
                          passed: false,
                          reasonCode: null,
                          detail: "",
                        },
                        {
                          key: "AVAILABILITY_VERIFIED",
                          label:
                            "Ketersediaan produk terverifikasi dan masih berlaku",
                          passed: false,
                          reasonCode: null,
                          detail: "",
                        },
                        {
                          key: "REFERRAL_CONFIG_APPROVED",
                          label: "Konfigurasi referral disetujui mitra",
                          passed: false,
                          reasonCode: null,
                          detail: "",
                        },
                      ]
                  ).map((c, idx) => {
                    const checked = idx < checkIndex;
                    return (
                      <li
                        key={c.key}
                        className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm"
                      >
                        {checked ? (
                          c.passed ? (
                            <CheckCircle2
                              className="h-5 w-5 shrink-0 text-[#0D9488]"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                          ) : (
                            <AlertTriangle
                              className="h-5 w-5 shrink-0 text-[#92400E]"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                          )
                        ) : (
                          <Loader2
                            className="h-5 w-5 shrink-0 animate-spin text-[#0F172A]"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        )}
                        <span className="font-medium text-[#0F172A]">
                          {c.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {(phase === "BLOCKED" || phase === "FAILED") && (
              <section className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-6 shadow-sm">
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="mt-0.5 h-6 w-6 shrink-0 text-[#92400E]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <div>
                    <h1 className="font-heading text-xl font-bold text-[#92400E]">
                      {phase === "BLOCKED"
                        ? "Perpindahan belum bisa dilanjutkan"
                        : "Tautan belum dapat disiapkan"}
                    </h1>
                    <p className="mt-1.5 text-sm text-[#92400E]">
                      {errorMessage}
                    </p>
                    {errorCode && (
                      <p className="mt-2 font-mono text-xs text-[#92400E]/80">
                        Kode alasan: {errorCode}
                      </p>
                    )}
                  </div>
                </div>

                {checks.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {checks.map((c) => (
                      <li
                        key={c.key}
                        className="flex items-center gap-2.5 rounded-xl bg-white/80 px-3.5 py-2.5 text-xs font-medium text-[#0F172A]"
                      >
                        {c.passed ? (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-[#0D9488]"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        ) : (
                          <AlertTriangle
                            className="h-4 w-4 shrink-0 text-[#92400E]"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        )}
                        <span>{c.label}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <Link
                    href={resolvedBackHref}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>Pilih APERD lain</span>
                  </Link>
                  {phase === "FAILED" && (
                    <button
                      type="button"
                      onClick={() => void initializeSession()}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
                    >
                      <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                      <span>Coba lagi</span>
                    </button>
                  )}
                </div>
              </section>
            )}

            {phase === "REVIEW" && session && (
              <HandoffReviewPanel
                session={session}
                savingDecision={savingDecision}
                onCopyCode={handleCopyCode}
                onConsentDecision={handleConsentDecision}
                onProceedToReady={() => setPhase("READY")}
                onCancel={handleCancel}
              />
            )}

            {phase === "READY" && session && (
              <section className="rounded-2xl border border-[#99F6E4] bg-white p-6 shadow-sm">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F0FDFA] text-[#0D9488]">
                    <CheckCircle2 className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div>
                    <h1 className="font-heading text-xl font-bold text-[#0F172A]">
                      Semua pemeriksaan lolos
                    </h1>
                    <p className="mt-1 text-sm text-[#475569]">
                      Tekan tombol di bawah untuk membuka{" "}
                      <strong className="font-semibold text-[#0F172A]">
                        {session.aperd.shortName}
                      </strong>
                      . Tautan bersifat sekali pakai dan berlaku singkat.
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleIssueRedirect}
                    disabled={issuingRedirect}
                    className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-6 text-sm font-bold text-white transition hover:bg-[#0F766E] disabled:opacity-70"
                  >
                    {issuingRedirect ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
                        <span>Menyiapkan tautan...</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {session.referralMechanism.hasReferral
                            ? `Buka ${session.aperd.shortName}`
                            : `Buka situs resmi ${session.aperd.shortName}`}
                        </span>
                        <ExternalLink className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase("REVIEW")}
                    disabled={issuingRedirect}
                    className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F1F5F9]"
                  >
                    Tinjau ulang
                  </button>
                </div>

                <p className="mt-3 text-xs text-[#64748B]">
                  Tidak ada pengalihan otomatis. Anda tetap di OrcaPedia sampai
                  menekan tombol di atas.
                </p>
              </section>
            )}

            {phase === "RESULT" && session && (
              <HandoffResultPanel
                session={session}
                redirectResult={redirectResult}
                backHref={resolvedBackHref}
                onStartNewSession={() => void initializeSession()}
              />
            )}
          </div>

          <div className="lg:col-span-4">
            {session ? (
              <HandoffSidebar session={session} msRemaining={msRemaining} />
            ) : (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                <div className="h-5 w-40 animate-pulse rounded bg-[#E2E8F0]" />
                <div className="mt-4 space-y-3">
                  <div className="h-4 w-full animate-pulse rounded bg-[#F1F5F9]" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-[#F1F5F9]" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-[#F1F5F9]" />
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer Kepatuhan */}
      <footer className="mt-12 border-t border-[#E2E8F0] bg-[#0F172A] text-white">
        <div className="mx-auto max-w-6xl px-4 py-8 text-xs text-[#CBD5E1]">
          <p className="font-heading text-sm font-bold text-white">OrcaPedia</p>
          <p className="mt-2 max-w-3xl leading-relaxed">
            OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek.
            Registrasi, KYC, pembukaan rekening, pembayaran investasi, dan
            transaksi dilakukan di APERD.
          </p>
        </div>
      </footer>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
