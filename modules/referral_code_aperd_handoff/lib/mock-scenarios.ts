import type { HandoffCheckResult, HandoffSessionDTO } from "../types/handoff";

export type HandoffPrototypeScenarioKey =
  | "normal"
  | "consent"
  | "basis"
  | "no-referral"
  | "deep-link"
  | "blocked-unverified"
  | "blocked-partner"
  | "failed"
  | "expired";

export const HANDOFF_SCENARIO_LABELS: Record<
  HandoffPrototypeScenarioKey,
  string
> = {
  normal: "Normal (Kode referral, tanpa data)",
  consent: "Dengan persetujuan data (Registered)",
  basis: "Dasar pemrosesan disetujui",
  "no-referral": "Mitra tanpa referral",
  "deep-link": "Deep link + fallback HTTPS",
  "blocked-unverified": "Diblokir — belum terverifikasi",
  "blocked-partner": "Diblokir — kemitraan nonaktif",
  failed: "Gagal teknis",
  expired: "Sesi kedaluwarsa",
};

const BASE_CHECKS: HandoffCheckResult[] = [
  {
    key: "PRODUCT_PUBLISHED",
    label: "Produk masih terbit di katalog",
    passed: true,
    reasonCode: null,
    detail: "Produk aktif dan terbit pada katalog.",
  },
  {
    key: "PARTNER_ACTIVE",
    label: "APERD aktif dan berstatus mitra",
    passed: true,
    reasonCode: null,
    detail: "Status kemitraan aktif dan disetujui.",
  },
  {
    key: "AVAILABILITY_VERIFIED",
    label: "Ketersediaan produk terverifikasi dan masih berlaku",
    passed: true,
    reasonCode: null,
    detail: "Status tersedia telah diverifikasi dan masih berlaku.",
  },
  {
    key: "REFERRAL_CONFIG_APPROVED",
    label: "Konfigurasi referral disetujui mitra",
    passed: true,
    reasonCode: null,
    detail: "Mekanisme perpindahan resmi telah disetujui mitra.",
  },
];

export function buildPrototypeHandoffSession(options: {
  scenario: HandoffPrototypeScenarioKey;
  isRegistered: boolean;
}): HandoffSessionDTO {
  const { scenario, isRegistered } = options;
  const expiresAt =
    scenario === "expired"
      ? new Date(Date.now() - 60_000).toISOString()
      : new Date(Date.now() + 15 * 60_000).toISOString();

  const checks: HandoffCheckResult[] = BASE_CHECKS.map((c) => {
    if (scenario === "blocked-partner" && c.key === "PARTNER_ACTIVE") {
      return {
        ...c,
        passed: false,
        reasonCode: "PARTNER_INACTIVE",
        detail:
          "Kemitraan dengan APERD ini sedang tidak aktif, sehingga penerusan dinonaktifkan sementara.",
      };
    }
    if (scenario === "blocked-unverified" && c.key === "AVAILABILITY_VERIFIED") {
      return {
        ...c,
        passed: false,
        reasonCode: "AVAILABILITY_PENDING_VERIFICATION",
        detail:
          "Belum bisa dilanjutkan ke Arunika Invest. Ketersediaan produk belum terverifikasi. Kami tidak dapat mengalihkan Anda sampai datanya diverifikasi.",
      };
    }
    if (scenario === "failed" && c.key === "REFERRAL_CONFIG_APPROVED") {
      return {
        ...c,
        passed: false,
        reasonCode: "RESOLVER_TECHNICAL_ERROR",
        detail:
          "Tautan belum dapat disiapkan. Terjadi gangguan teknis. Tidak ada data yang dikirim dan Anda belum dialihkan.",
      };
    }
    return c;
  });

  const isConsent = scenario === "consent" && isRegistered;
  const isBasis = scenario === "basis";
  const isBlocked =
    scenario === "blocked-partner" || scenario === "blocked-unverified";
  const isFailed = scenario === "failed";
  const isExpired = scenario === "expired";

  return {
    publicReference: "HND-20261220-0042",
    sessionStatus: isBlocked
      ? "BLOCKED"
      : isFailed
        ? "FAILED"
        : isExpired
          ? "EXPIRED"
          : isConsent
            ? "AWAITING_AUTHORIZATION"
            : "READY",
    environment: "DEMO",
    dataMode: "DEMO",
    sourceEntryPoint: "MULTI_APERD_COMPARISON",
    correlationId: "corr-demo-20261220-0042",
    expiresAt,
    redirectNonce: isBlocked || isFailed || isExpired || isConsent ? null : "demo-nonce-0042",
    redirectIssuedAt: null,
    redirectConsumedAt: null,
    terminalReasonCode: isBlocked
      ? scenario === "blocked-partner"
        ? "PARTNER_INACTIVE"
        : "AVAILABILITY_PENDING_VERIFICATION"
      : isFailed
        ? "RESOLVER_TECHNICAL_ERROR"
        : isExpired
          ? "SESSION_EXPIRED"
          : null,
    product: {
      productId: "prd-demo-samudra",
      productName: "Samudra Stabil",
      categoryCode: "RDPT",
      categoryLabel: "RD Pendapatan Tetap",
      investmentManagerName: "MI Contoh Nusantara (Simulasi)",
    },
    aperd: {
      aperdId: "27000000-0000-4000-8000-000000000001",
      displayName: "Arunika Invest (Simulasi)",
      shortName: "Arunika Invest",
      partnerStatus: scenario === "blocked-partner" ? "INACTIVE" : "ACTIVE",
      availabilityMappingId: "map-demo-0042",
      availabilityStatus:
        scenario === "blocked-unverified" ? "PENDING_VERIFICATION" : "AVAILABLE",
      termsVersionId: "tv-demo-0042",
      initialMinimumAmount: 10000,
      currencyCode: "IDR",
      dataAsOf: "2026-12-15T00:00:00.000Z",
      isDemo: true,
    },
    referralMechanism:
      scenario === "no-referral"
        ? {
            configurationId: null,
            configurationCode: null,
            mechanismType: "NO_REFERRAL",
            mechanismLabel: "Tanpa referral (situs resmi)",
            hasReferral: false,
            partnerReferralCode: null,
            isDemoCode: true,
            hasDeepLinkFallback: false,
            allowedAppScheme: null,
            destinationHostLabel: null,
            campaignReference: null,
            trackingCapability: "NOT_SUPPORTED",
          }
        : scenario === "deep-link"
          ? {
              configurationId: "cfg-demo-dl",
              configurationCode: "DEMO-REF-DL-01",
              mechanismType: "DEEP_LINK",
              mechanismLabel: "Deep link aplikasi mitra",
              hasReferral: true,
              partnerReferralCode: "ORCA-DEMO-C9P4",
              isDemoCode: true,
              hasDeepLinkFallback: true,
              allowedAppScheme: "aperd-demo",
              destinationHostLabel: null,
              campaignReference: "CAMP-DEMO-2026",
              trackingCapability: "PENDING",
            }
          : {
              configurationId: "cfg-demo-code",
              configurationCode: "DEMO-REF-CODE-01",
              mechanismType: "PARTNER_CODE",
              mechanismLabel: "Kode referral mitra",
              hasReferral: true,
              partnerReferralCode: "ORCA-DEMO-7Q2K",
              isDemoCode: true,
              hasDeepLinkFallback: false,
              allowedAppScheme: null,
              destinationHostLabel: null,
              campaignReference: "CAMP-DEMO-2026",
              trackingCapability: isConsent ? "SUPPORTED" : "NOT_SUPPORTED",
            },
    disclosure: isConsent
      ? {
          recipientAperdId: "27000000-0000-4000-8000-000000000001",
          recipientDisplayName: "Arunika Invest (Simulasi)",
          recipientShortName: "Arunika Invest",
          mode: "EXPLICIT_CONSENT",
          purposeCode: "PREFILL_REGISTRATION",
          purposeLabel: "Mempermudah pendaftaran Anda",
          legalBasisCode: "EXPLICIT_USER_CONSENT",
          legalBasisLabel: "Persetujuan eksplisit Anda",
          legalPolicyRef: "PB30-POLICY-DEMO-v1",
          noticeVersion: "DS-2026.3",
          noticeContentHash: "demo-hash-ds-2026-3",
          dataCategories: ["FULL_NAME", "EMAIL"],
          dataCategoryLabels: ["Nama lengkap", "Alamat email"],
          consentRequired: true,
          noPiiModeAvailable: true,
          neverForwardedSummary:
            "Jawaban profil risiko, kesiapan finansial, KYC/SID, nomor rekening, portofolio, atau kata sandi.",
          authorizationStatus: "PENDING",
          decidedAt: null,
          revokedAt: null,
        }
      : isBasis
        ? {
            recipientAperdId: "27000000-0000-4000-8000-000000000001",
            recipientDisplayName: "Arunika Invest (Simulasi)",
            recipientShortName: "Arunika Invest",
            mode: "APPROVED_LEGAL_BASIS",
            purposeCode: "HANDOFF_ATTRIBUTION_MINIMAL",
            purposeLabel: "Mencatat konteks rujukan produk sesuai perjanjian mitra",
            legalBasisCode: "LEGITIMATE_PARTNER_AGREEMENT_DEMO",
            legalBasisLabel: "Dasar pemrosesan sesuai kebijakan kemitraan (simulasi)",
            legalPolicyRef: "PB30-POLICY-DEMO-v1",
            noticeVersion: "DS-2026.2",
            noticeContentHash: "demo-hash-ds-2026-2",
            dataCategories: ["PRODUCT_REF", "APERD_REF"],
            dataCategoryLabels: ["Referensi produk", "Referensi APERD"],
            consentRequired: false,
            noPiiModeAvailable: true,
            neverForwardedSummary:
              "Jawaban profil risiko, kesiapan finansial, KYC/SID, nomor rekening, portofolio, atau kata sandi.",
            authorizationStatus: "NOT_REQUIRED",
            decidedAt: null,
            revokedAt: null,
          }
        : {
            recipientAperdId: "27000000-0000-4000-8000-000000000001",
            recipientDisplayName: "Arunika Invest (Simulasi)",
            recipientShortName: "Arunika Invest",
            mode: "NO_PERSONAL_DATA",
            purposeCode: "OUTBOUND_PRODUCT_REFERRAL",
            purposeLabel: "Mengalihkan Anda ke APERD tanpa data pribadi",
            legalBasisCode: "NOT_APPLICABLE_NO_PII",
            legalBasisLabel: "Tidak memerlukan data pribadi",
            legalPolicyRef: "PB30-POLICY-DEMO-v1",
            noticeVersion: "DS-2026.1",
            noticeContentHash: "demo-hash-ds-2026-1",
            dataCategories: [],
            dataCategoryLabels: [],
            consentRequired: false,
            noPiiModeAvailable: true,
            neverForwardedSummary:
              "Jawaban profil risiko, kesiapan finansial, KYC/SID, nomor rekening, portofolio, atau kata sandi.",
            authorizationStatus: "NOT_REQUIRED",
            decidedAt: null,
            revokedAt: null,
          },
    checks,
    trackingCapability:
      scenario === "no-referral"
        ? "NOT_SUPPORTED"
        : scenario === "deep-link"
          ? "PENDING"
          : isConsent
            ? "SUPPORTED"
            : "NOT_SUPPORTED",
    providerConversionStatus: null,
    nextPermittedAction: isConsent
      ? "COMPLETE_AUTHORIZATION"
      : isBlocked
        ? "GO_BACK"
        : isFailed || isExpired
          ? "START_NEW_SESSION"
          : "ISSUE_REDIRECT",
    isDemo: true,
  };
}
