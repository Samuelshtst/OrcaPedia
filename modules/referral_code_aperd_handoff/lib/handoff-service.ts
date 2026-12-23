import crypto from "crypto";
import { prisma } from "@/shared/lib/prisma";
import { recordAuditLog } from "@/shared/lib/audit";
import {
  getAperdConversionWebhookSecret,
  getHandoffEnv,
  isAperdConversionCallbackEnabled,
} from "@/shared/lib/env";
import { getAperdMasterById } from "@/modules/product_aperd_availability_mapping/lib/aperd-master-ref";
import { ensureDemoCatalogueDataSeeded } from "@/modules/mutual_fund_product_catalogue/lib/demo-bootstrap";
import { ensureDemoReferralConfigsSeeded } from "./demo-referral-bootstrap";
import {
  CATEGORY_LABELS,
  MECHANISM_LABELS,
  TERMINAL_HANDOFF_STATUSES,
  type ConversionCallbackResultDTO,
  type DataForwardingAuthorizationStatus,
  type HandoffAperdSummaryDTO,
  type HandoffCheckResult,
  type HandoffDisclosureDTO,
  type HandoffEligibilityDTO,
  type HandoffProductSummaryDTO,
  type HandoffRedirectResultDTO,
  type HandoffReferralMechanismDTO,
  type HandoffSessionDTO,
  type HandoffSessionStatus,
  type HandoffSourceEntryPoint,
} from "../types/handoff";
import {
  buildIdempotencyScopeKey,
  decryptReferralCode,
  generatePublicHandoffRef,
  generateRedirectNonce,
  renderSafeDestinationTemplate,
  sha256Hex,
  verifyWebhookSignature,
} from "./security";
import {
  FORBIDDEN_DATA_CATEGORIES,
  getDefaultNoPiiPolicy,
  getPartnerHandoffPolicy,
  NEVER_FORWARDED_SUMMARY,
} from "./policy-ref";

const HANDOFF_SESSION_TTL_MINUTES = 15;
const CURRENT_ENV: "DEMO" | "SANDBOX" | "LIVE" = getHandoffEnv();
const CURRENT_DATA_MODE: "DEMO" | "LIVE" =
  CURRENT_ENV === "LIVE" ? "LIVE" : "DEMO";

export class AperdHandoffError extends Error {
  code: string;
  status: number;
  details?: Record<string, unknown>;

  constructor(
    code: string,
    message: string,
    status = 400,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function isEffectiveNow(
  validFrom: Date | null | undefined,
  validUntil: Date | null | undefined,
  now: Date
): boolean {
  if (validFrom && validFrom > now) return false;
  if (validUntil && validUntil <= now) return false;
  return true;
}

function buildProductSummary(product: {
  id: string;
  productName: string;
  categoryCode: string;
  investmentManager: { displayName: string };
}): HandoffProductSummaryDTO {
  return {
    productId: product.id,
    productName: product.productName,
    categoryCode: product.categoryCode,
    categoryLabel: CATEGORY_LABELS[product.categoryCode] ?? product.categoryCode,
    investmentManagerName: product.investmentManager.displayName,
  };
}

function buildAperdSummary(
  aperd: {
    id: string;
    displayName: string;
    shortName: string;
    partnerStatus: string;
    isDemo: boolean;
  },
  mapping: {
    id: string;
    availabilityStatus: string;
    currentTermsVersionId: string | null;
  } | null,
  terms: {
    id: string;
    initialMinimumAmount: { toString(): string } | null;
    currencyCode: string | null;
    dataAsOf: Date | null;
  } | null
): HandoffAperdSummaryDTO {
  return {
    aperdId: aperd.id,
    displayName: aperd.displayName,
    shortName: aperd.shortName,
    partnerStatus: aperd.partnerStatus,
    availabilityMappingId: mapping?.id ?? null,
    availabilityStatus: mapping?.availabilityStatus ?? "NOT_AVAILABLE",
    termsVersionId: terms?.id ?? mapping?.currentTermsVersionId ?? null,
    initialMinimumAmount: terms?.initialMinimumAmount
      ? Number(terms.initialMinimumAmount.toString())
      : null,
    currencyCode: terms?.currencyCode ?? "IDR",
    dataAsOf: terms?.dataAsOf ? terms.dataAsOf.toISOString() : null,
    isDemo: aperd.isDemo,
  };
}

async function resolveReferralConfiguration(params: {
  aperdId: string;
  productId: string;
  sourceEntryPoint: HandoffSourceEntryPoint;
  now: Date;
}) {
  const { aperdId, productId, sourceEntryPoint, now } = params;

  if (CURRENT_ENV === "DEMO" && CURRENT_DATA_MODE === "DEMO") {
    await ensureDemoReferralConfigsSeeded({
      environment: CURRENT_ENV,
      dataMode: CURRENT_DATA_MODE,
    });
  }

  const candidates = await prisma.aperdReferralConfiguration.findMany({
    where: {
      aperdId,
      environment: CURRENT_ENV,
      dataMode: CURRENT_DATA_MODE,
      approvalStatus: "APPROVED",
      entryPointScope: { in: [sourceEntryPoint, "BOTH"] },
      OR: [{ productId }, { productId: null }],
    },
    orderBy: [{ configurationVersion: "desc" }],
  });

  const effective = candidates.filter((c) =>
    isEffectiveNow(c.validFrom, c.validUntil, now)
  );

  // Prioritaskan product-specific dibanding global; tolak jika ambigu
  const productSpecific = effective.filter((c) => c.productId === productId);
  const pool = productSpecific.length > 0 ? productSpecific : effective;

  if (pool.length === 0) {
    return { config: null, reasonCode: "REFERRAL_CONFIG_UNAVAILABLE" };
  }
  if (pool.length > 1) {
    return { config: null, reasonCode: "REFERRAL_CONFIG_AMBIGUOUS" };
  }

  return { config: pool[0], reasonCode: null };
}

function buildReferralMechanismDTO(
  config: {
    id: string;
    configurationCode: string;
    mechanismType:
      | "PARTNER_CODE"
      | "PARTNER_URL"
      | "DEEP_LINK"
      | "TRACKED_REDIRECT";
    partnerReferralCodeCiphertext: string | null;
    destinationHost: string | null;
    allowedAppScheme: string | null;
    fallbackDestinationTemplate: string | null;
    campaignReference: string | null;
    dataMode: "DEMO" | "LIVE";
  },
  trackingCapability: HandoffReferralMechanismDTO["trackingCapability"]
): HandoffReferralMechanismDTO {
  const decodedCode = decryptReferralCode(config.partnerReferralCodeCiphertext);
  return {
    configurationId: config.id,
    configurationCode: config.configurationCode,
    mechanismType: config.mechanismType,
    mechanismLabel: MECHANISM_LABELS[config.mechanismType],
    hasReferral: true,
    partnerReferralCode: decodedCode,
    isDemoCode: config.dataMode === "DEMO",
    hasDeepLinkFallback: Boolean(config.fallbackDestinationTemplate),
    allowedAppScheme: config.allowedAppScheme,
    destinationHostLabel: config.destinationHost,
    campaignReference: config.campaignReference,
    trackingCapability,
  };
}

function buildDisclosureDTO(options: {
  policy: ReturnType<typeof getDefaultNoPiiPolicy>;
  recipientDisplayName: string;
  recipientShortName: string;
  isAnonymous: boolean;
  authorizationStatus: DataForwardingAuthorizationStatus;
  decidedAt: Date | null;
  revokedAt: Date | null;
}): HandoffDisclosureDTO {
  const {
    policy,
    recipientDisplayName,
    recipientShortName,
    isAnonymous,
    authorizationStatus,
    decidedAt,
    revokedAt,
  } = options;

  // Visitor anonim tidak diminta login atau consent untuk data pribadi (AC-23)
  const effectiveMode =
    isAnonymous && policy.mode === "EXPLICIT_CONSENT"
      ? "NO_PERSONAL_DATA"
      : policy.mode;

  const effectiveCategories =
    effectiveMode === "NO_PERSONAL_DATA" ? [] : policy.dataCategories;
  const effectiveCategoryLabels =
    effectiveMode === "NO_PERSONAL_DATA" ? [] : policy.dataCategoryLabels;

  return {
    recipientAperdId: policy.aperdId,
    recipientDisplayName,
    recipientShortName,
    mode: effectiveMode,
    purposeCode: policy.purposeCode,
    purposeLabel:
      effectiveMode === "NO_PERSONAL_DATA"
        ? `Mengalihkan Anda ke ${recipientShortName} tanpa data pribadi`
        : policy.purposeLabel,
    legalBasisCode:
      effectiveMode === "NO_PERSONAL_DATA"
        ? "NOT_APPLICABLE_NO_PII"
        : policy.legalBasisCode,
    legalBasisLabel:
      effectiveMode === "NO_PERSONAL_DATA"
        ? "Tidak memerlukan data pribadi"
        : policy.legalBasisLabel,
    legalPolicyRef: policy.legalPolicyRef,
    noticeVersion: policy.noticeVersion,
    noticeContentHash: policy.noticeContentHash,
    dataCategories: effectiveCategories,
    dataCategoryLabels: effectiveCategoryLabels,
    consentRequired: effectiveMode === "EXPLICIT_CONSENT",
    noPiiModeAvailable: policy.noPiiModeAvailable,
    neverForwardedSummary: NEVER_FORWARDED_SUMMARY,
    authorizationStatus,
    decidedAt: decidedAt ? decidedAt.toISOString() : null,
    revokedAt: revokedAt ? revokedAt.toISOString() : null,
  };
}

export async function checkAperdHandoffEligibility(params: {
  productId: string;
  aperdId: string;
  availabilityMappingId?: string;
  termsVersionId?: string;
  sourceEntryPoint?: HandoffSourceEntryPoint;
  userId?: string | null;
  correlationId?: string;
}): Promise<HandoffEligibilityDTO> {
  const now = new Date();
  const correlationId = params.correlationId ?? crypto.randomUUID();
  const sourceEntryPoint = params.sourceEntryPoint ?? "MULTI_APERD_COMPARISON";
  const reasonCodes: string[] = [];
  const checks: HandoffCheckResult[] = [];

  if (CURRENT_ENV === "DEMO" && CURRENT_DATA_MODE === "DEMO") {
    await Promise.all([
      ensureDemoCatalogueDataSeeded({
        environment: CURRENT_ENV,
        dataMode: CURRENT_DATA_MODE,
      }),
      ensureDemoReferralConfigsSeeded({
        environment: CURRENT_ENV,
        dataMode: CURRENT_DATA_MODE,
      }),
    ]);
  }

  // 1. Produk terbit di katalog (PB-24)
  const product = await prisma.mutualFundProduct.findFirst({
    where: {
      id: params.productId,
      environment: CURRENT_ENV,
      dataMode: CURRENT_DATA_MODE,
    },
    include: {
      investmentManager: { select: { displayName: true } },
    },
  });

  const productPublished = Boolean(
    product && product.catalogueStatus === "PUBLISHED"
  );
  checks.push({
    key: "PRODUCT_PUBLISHED",
    label: "Produk masih terbit di katalog",
    passed: productPublished,
    reasonCode: productPublished ? null : "PRODUCT_NOT_PUBLISHED",
    detail: productPublished
      ? "Produk aktif dan terbit pada katalog."
      : "Produk tidak ditemukan atau belum berstatus terbit.",
  });
  if (!productPublished) reasonCodes.push("PRODUCT_NOT_PUBLISHED");

  // 2. APERD aktif dan berstatus mitra (PB-30 adapter)
  const aperd = getAperdMasterById(params.aperdId, CURRENT_ENV);
  const policy = aperd
    ? getPartnerHandoffPolicy(aperd.id, CURRENT_ENV) ??
      getDefaultNoPiiPolicy(aperd.id, aperd.shortName)
    : null;

  const partnerActive = Boolean(
    aperd &&
      aperd.partnerStatus === "ACTIVE" &&
      policy &&
      policy.partnerGateApproved
  );
  if (!partnerActive) {
    reasonCodes.push(
      aperd?.partnerStatus !== "ACTIVE"
        ? "PARTNER_INACTIVE"
        : policy?.partnerGateReasonCode ?? "PARTNER_GATE_NOT_APPROVED"
    );
  }
  checks.push({
    key: "PARTNER_ACTIVE",
    label: "APERD aktif dan berstatus mitra",
    passed: partnerActive,
    reasonCode: partnerActive
      ? null
      : aperd?.partnerStatus !== "ACTIVE"
        ? "PARTNER_INACTIVE"
        : policy?.partnerGateReasonCode ?? "PARTNER_GATE_NOT_APPROVED",
    detail: partnerActive
      ? "Status kemitraan aktif dan disetujui."
      : aperd?.partnerStatus !== "ACTIVE"
        ? "Kemitraan dengan APERD ini sedang tidak aktif, sehingga penerusan dinonaktifkan sementara."
        : "Penerusan ke APERD ini sementara dinonaktifkan menunggu persetujuan gerbang kemitraan.",
  });

  // 3. Ketersediaan produk terverifikasi & masih berlaku (PB-27)
  const mapping = await prisma.productAperdAvailability.findFirst({
    where: {
      ...(params.availabilityMappingId
        ? { id: params.availabilityMappingId }
        : {}),
      productId: params.productId,
      aperdId: params.aperdId,
      environment: CURRENT_ENV,
      dataMode: CURRENT_DATA_MODE,
    },
  });

  const mappingValid = Boolean(
    mapping &&
      mapping.publicationStatus === "PUBLISHED" &&
      mapping.availabilityStatus === "AVAILABLE" &&
      (!mapping.validUntil || mapping.validUntil > now)
  );
  if (!mappingValid) {
    reasonCodes.push(
      !mapping
        ? "AVAILABILITY_MAPPING_MISSING"
        : mapping.availabilityStatus !== "AVAILABLE"
          ? `AVAILABILITY_${mapping.availabilityStatus}`
          : "AVAILABILITY_EXPIRED"
    );
  }
  checks.push({
    key: "AVAILABILITY_VERIFIED",
    label: "Ketersediaan produk terverifikasi dan masih berlaku",
    passed: mappingValid,
    reasonCode: mappingValid ? null : reasonCodes[reasonCodes.length - 1],
    detail: mappingValid
      ? "Status tersedia telah diverifikasi dan masih dalam masa berlaku."
      : "Ketersediaan produk belum terverifikasi atau sudah kedaluwarsa. Kami tidak dapat mengalihkan Anda sampai datanya diverifikasi.",
  });

  // Terms version context (optional)
  const terms =
    mapping && (params.termsVersionId || mapping.currentTermsVersionId)
      ? await prisma.productAperdTermsVersion.findFirst({
          where: {
            id: params.termsVersionId ?? mapping.currentTermsVersionId!,
            availabilityId: mapping.id,
            publicationStatus: "PUBLISHED",
          },
          select: {
            id: true,
            initialMinimumAmount: true,
            currencyCode: true,
            dataAsOf: true,
          },
        })
      : null;

  // 4. Konfigurasi referral disetujui mitra (PB-29)
  const { config, reasonCode: configReason } =
    await resolveReferralConfiguration({
      aperdId: params.aperdId,
      productId: params.productId,
      sourceEntryPoint,
      now,
    });

  const configValid = Boolean(config);
  if (!configValid && configReason) {
    reasonCodes.push(configReason);
  }
  checks.push({
    key: "REFERRAL_CONFIG_APPROVED",
    label: "Konfigurasi referral disetujui mitra",
    passed: configValid,
    reasonCode: configValid ? null : configReason,
    detail: configValid
      ? "Mekanisme perpindahan resmi telah disetujui mitra."
      : "Konfigurasi referral belum tersedia atau menunggu persetujuan mitra.",
  });

  const eligible = checks.every((c) => c.passed);
  const trackingCapability = policy?.trackingCapability ?? "NOT_SUPPORTED";

  const disclosurePolicy =
    policy && aperd
      ? (() => {
          const dto = buildDisclosureDTO({
            policy,
            recipientDisplayName: aperd.displayName,
            recipientShortName: aperd.shortName,
            isAnonymous: !params.userId,
            authorizationStatus:
              !params.userId || !policy.consentRequired
                ? "NOT_REQUIRED"
                : "PENDING",
            decidedAt: null,
            revokedAt: null,
          });
          const {
            authorizationStatus: _as,
            decidedAt: _da,
            revokedAt: _ra,
            ...rest
          } = dto;
          void _as;
          void _da;
          void _ra;
          return rest;
        })()
      : null;

  return {
    eligible,
    environment: CURRENT_ENV,
    dataMode: CURRENT_DATA_MODE,
    reasonCodes,
    primaryReasonMessage: eligible
      ? null
      : checks.find((c) => !c.passed)?.detail ??
        "Belum dapat melanjutkan ke APERD tujuan.",
    checks,
    product: product ? buildProductSummary(product) : null,
    aperd: aperd ? buildAperdSummary(aperd, mapping, terms) : null,
    referralMechanism: config
      ? buildReferralMechanismDTO(config, trackingCapability)
      : null,
    disclosurePolicy,
    trackingCapability,
    correlationId,
  };
}

async function mapSessionToDTO(
  sessionId: string,
  options?: { freshRedirectNonce?: string | null }
): Promise<HandoffSessionDTO> {
  const now = new Date();
  const session = await prisma.aperdHandoffSession.findUnique({
    where: { id: sessionId },
    include: {
      product: {
        include: { investmentManager: { select: { displayName: true } } },
      },
      availabilityMapping: true,
      termsVersion: {
        select: {
          id: true,
          initialMinimumAmount: true,
          currencyCode: true,
          dataAsOf: true,
        },
      },
      referralConfiguration: true,
      authorizations: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      events: {
        orderBy: { receivedAt: "desc" },
        take: 20,
      },
    },
  });

  if (!session) {
    throw new AperdHandoffError(
      "SESSION_NOT_FOUND",
      "Sesi perpindahan tidak ditemukan.",
      404
    );
  }

  // Expiry evaluated strictly by server time (DT-29 §5.2 rule 8)
  let effectiveStatus: HandoffSessionStatus = session.sessionStatus;
  if (
    !TERMINAL_HANDOFF_STATUSES.has(effectiveStatus) &&
    session.expiresAt <= now
  ) {
    effectiveStatus = "EXPIRED";
    await prisma.aperdHandoffSession.update({
      where: { id: session.id },
      data: {
        sessionStatus: "EXPIRED",
        terminalReasonCode: "SESSION_EXPIRED",
      },
    });
    await prisma.aperdHandoffEvent.create({
      data: {
        handoffSessionId: session.id,
        aperdId: session.aperdId,
        eventType: "SESSION_EXPIRED",
        eventSource: "SYSTEM",
        stateBefore: session.sessionStatus,
        stateAfter: "EXPIRED",
        correlationId: session.correlationId,
        processingStatus: "PROCESSED",
        reasonCode: "SESSION_EXPIRED",
        processedAt: now,
      },
    });
  }

  const aperd = getAperdMasterById(session.aperdId, session.environment) ?? {
    id: session.aperdId,
    code: "UNKNOWN",
    displayName: "APERD Mitra",
    shortName: "APERD",
    partnerStatus: "INACTIVE",
    dataMode: session.dataMode,
    environment: session.environment,
    isDemo: session.dataMode === "DEMO",
    sourceOwner: "PB30_STUB" as const,
  };

  const policy =
    getPartnerHandoffPolicy(session.aperdId, session.environment) ??
    getDefaultNoPiiPolicy(session.aperdId, aperd.shortName);

  const auth = session.authorizations[0] ?? null;
  const disclosure = buildDisclosureDTO({
    policy,
    recipientDisplayName: aperd.displayName,
    recipientShortName: aperd.shortName,
    isAnonymous: !session.userId,
    authorizationStatus: auth?.authorizationStatus ?? "NOT_REQUIRED",
    decidedAt: auth?.decidedAt ?? null,
    revokedAt: auth?.revokedAt ?? null,
  });

  const conversionEvent = session.events.find(
    (e) =>
      e.eventType === "PROVIDER_CONVERSION_VERIFIED" ||
      e.eventType === "PROVIDER_CONVERSION_RECEIVED"
  );

  const nextPermittedAction: HandoffSessionDTO["nextPermittedAction"] =
    effectiveStatus === "AWAITING_AUTHORIZATION"
      ? "COMPLETE_AUTHORIZATION"
      : effectiveStatus === "READY"
        ? "ISSUE_REDIRECT"
        : effectiveStatus === "BLOCKED" || effectiveStatus === "CANCELED"
          ? "GO_BACK"
          : "START_NEW_SESSION";

  const checks: HandoffCheckResult[] = [
    {
      key: "PRODUCT_PUBLISHED",
      label: "Produk masih terbit di katalog",
      passed: session.product.catalogueStatus === "PUBLISHED",
      reasonCode:
        session.product.catalogueStatus === "PUBLISHED"
          ? null
          : "PRODUCT_NOT_PUBLISHED",
      detail:
        session.product.catalogueStatus === "PUBLISHED"
          ? "Produk aktif dan terbit pada katalog."
          : "Produk tidak lagi terbit.",
    },
    {
      key: "PARTNER_ACTIVE",
      label: "APERD aktif dan berstatus mitra",
      passed: aperd.partnerStatus === "ACTIVE" && policy.partnerGateApproved,
      reasonCode:
        aperd.partnerStatus === "ACTIVE" && policy.partnerGateApproved
          ? null
          : "PARTNER_INACTIVE",
      detail:
        aperd.partnerStatus === "ACTIVE" && policy.partnerGateApproved
          ? "Status kemitraan aktif dan disetujui."
          : "Kemitraan tidak aktif.",
    },
    {
      key: "AVAILABILITY_VERIFIED",
      label: "Ketersediaan produk terverifikasi dan masih berlaku",
      passed:
        session.availabilityMapping.availabilityStatus === "AVAILABLE" &&
        session.availabilityMapping.publicationStatus === "PUBLISHED",
      reasonCode:
        session.availabilityMapping.availabilityStatus === "AVAILABLE"
          ? null
          : "AVAILABILITY_NOT_VERIFIED",
      detail:
        session.availabilityMapping.availabilityStatus === "AVAILABLE"
          ? "Status tersedia telah diverifikasi dan masih berlaku."
          : "Ketersediaan produk belum terverifikasi.",
    },
    {
      key: "REFERRAL_CONFIG_APPROVED",
      label: "Konfigurasi referral disetujui mitra",
      passed: session.referralConfiguration.approvalStatus === "APPROVED",
      reasonCode:
        session.referralConfiguration.approvalStatus === "APPROVED"
          ? null
          : "REFERRAL_CONFIG_UNAVAILABLE",
      detail:
        session.referralConfiguration.approvalStatus === "APPROVED"
          ? "Mekanisme perpindahan resmi telah disetujui mitra."
          : "Konfigurasi referral tidak aktif.",
    },
  ];

  return {
    publicReference: session.publicReference,
    sessionStatus: effectiveStatus,
    environment: session.environment,
    dataMode: session.dataMode,
    sourceEntryPoint: session.sourceEntryPoint,
    correlationId: session.correlationId,
    expiresAt: session.expiresAt.toISOString(),
    redirectNonce: options?.freshRedirectNonce ?? null,
    redirectIssuedAt: session.redirectIssuedAt
      ? session.redirectIssuedAt.toISOString()
      : null,
    redirectConsumedAt: session.redirectConsumedAt
      ? session.redirectConsumedAt.toISOString()
      : null,
    terminalReasonCode: session.terminalReasonCode,
    product: buildProductSummary(session.product),
    aperd: buildAperdSummary(aperd, session.availabilityMapping, session.termsVersion),
    referralMechanism: buildReferralMechanismDTO(
      session.referralConfiguration,
      policy.trackingCapability
    ),
    disclosure,
    checks,
    trackingCapability: policy.trackingCapability,
    providerConversionStatus: conversionEvent
      ? conversionEvent.eventType
      : null,
    nextPermittedAction,
    isDemo: session.dataMode === "DEMO",
  };
}

export async function createAperdHandoffSession(params: {
  productId: string;
  aperdId: string;
  availabilityMappingId?: string;
  termsVersionId?: string;
  sourceEntryPoint: HandoffSourceEntryPoint;
  idempotencyKey: string;
  correlationId?: string;
  userId: string | null;
}): Promise<HandoffSessionDTO> {
  const idempotencyScopeKey = buildIdempotencyScopeKey({
    idempotencyKey: params.idempotencyKey,
    userId: params.userId,
    productId: params.productId,
    aperdId: params.aperdId,
    environment: CURRENT_ENV,
    dataMode: CURRENT_DATA_MODE,
  });

  // Idempotent lookup (DT-29 §5.2 rule 9)
  const existing = await prisma.aperdHandoffSession.findUnique({
    where: { idempotencyScopeKey },
    select: { id: true, userId: true },
  });
  if (existing) {
    if (existing.userId && existing.userId !== params.userId) {
      throw new AperdHandoffError(
        "FORBIDDEN_SESSION_ACCESS",
        "Anda tidak memiliki akses ke sesi perpindahan ini.",
        403
      );
    }
    return mapSessionToDTO(existing.id);
  }

  const eligibility = await checkAperdHandoffEligibility({
    productId: params.productId,
    aperdId: params.aperdId,
    availabilityMappingId: params.availabilityMappingId,
    termsVersionId: params.termsVersionId,
    sourceEntryPoint: params.sourceEntryPoint,
    userId: params.userId,
    correlationId: params.correlationId,
  });

  if (!eligibility.eligible) {
    throw new AperdHandoffError(
      eligibility.reasonCodes[0] ?? "HANDOFF_NOT_ELIGIBLE",
      eligibility.primaryReasonMessage ??
        "Belum bisa dilanjutkan ke APERD tujuan.",
      409,
      {
        reasonCodes: eligibility.reasonCodes,
        checks: eligibility.checks,
      }
    );
  }

  const configId = eligibility.referralMechanism?.configurationId;
  const mappingId = eligibility.aperd?.availabilityMappingId;
  if (!configId || !mappingId) {
    throw new AperdHandoffError(
      "REFERRAL_CONFIG_UNAVAILABLE",
      "Konfigurasi referral mitra tidak tersedia.",
      409
    );
  }

  const policy =
    getPartnerHandoffPolicy(params.aperdId, CURRENT_ENV) ??
    getDefaultNoPiiPolicy(
      params.aperdId,
      eligibility.aperd?.shortName ?? "APERD"
    );

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + HANDOFF_SESSION_TTL_MINUTES * 60_000
  );
  const publicReference = generatePublicHandoffRef();
  const requiresConsent = Boolean(params.userId && policy.consentRequired);
  const initialStatus: HandoffSessionStatus = requiresConsent
    ? "AWAITING_AUTHORIZATION"
    : "READY";
  const nonce = requiresConsent ? null : generateRedirectNonce();

  const created = await prisma.$transaction(async (tx) => {
    const session = await tx.aperdHandoffSession.create({
      data: {
        publicReference,
        userId: params.userId,
        productId: params.productId,
        aperdId: params.aperdId,
        availabilityMappingId: mappingId,
        termsVersionId: eligibility.aperd?.termsVersionId ?? null,
        referralConfigurationId: configId,
        sourceEntryPoint: params.sourceEntryPoint,
        sessionStatus: initialStatus,
        environment: CURRENT_ENV,
        dataMode: CURRENT_DATA_MODE,
        idempotencyKey: params.idempotencyKey,
        idempotencyScopeKey,
        correlationId: eligibility.correlationId,
        redirectNonceHash: nonce?.hash ?? null,
        destinationHost: eligibility.referralMechanism?.destinationHostLabel ?? null,
        eligibilityCheckedAt: now,
        authorizationCheckedAt: requiresConsent ? null : now,
        expiresAt,
      },
    });

    // Buat contextual authorization record bila policy mewajibkan atau mencatat NOT_REQUIRED
    if (policy.mode !== "NO_PERSONAL_DATA" || requiresConsent) {
      await tx.aperdDataForwardingAuthorization.create({
        data: {
          handoffSessionId: session.id,
          userId: params.userId,
          recipientAperdId: params.aperdId,
          purposeCode: policy.purposeCode,
          legalBasisCode: policy.legalBasisCode,
          legalPolicyRef: policy.legalPolicyRef,
          noticeVersion: policy.noticeVersion,
          noticeContentHash: policy.noticeContentHash,
          dataCategories:
            !params.userId && policy.mode === "EXPLICIT_CONSENT"
              ? []
              : policy.dataCategories,
          consentRequired: requiresConsent,
          authorizationStatus: requiresConsent ? "PENDING" : "NOT_REQUIRED",
          decisionChannel: requiresConsent ? null : "SYSTEM_POLICY",
          decidedAt: requiresConsent ? null : now,
          policyCheckedAt: now,
        },
      });
    }

    await tx.aperdHandoffEvent.createMany({
      data: [
        {
          handoffSessionId: session.id,
          aperdId: session.aperdId,
          eventType: "HANDOFF_REQUESTED",
          eventSource: "USER_ACTION",
          stateBefore: null,
          stateAfter: "INITIATED",
          correlationId: session.correlationId,
          processingStatus: "PROCESSED",
          processedAt: now,
        },
        {
          handoffSessionId: session.id,
          aperdId: session.aperdId,
          eventType: "ELIGIBILITY_PASSED",
          eventSource: "SYSTEM",
          stateBefore: "INITIATED",
          stateAfter: initialStatus,
          correlationId: session.correlationId,
          processingStatus: "PROCESSED",
          processedAt: now,
        },
        {
          handoffSessionId: session.id,
          aperdId: session.aperdId,
          eventType: "DISCLOSURE_PRESENTED",
          eventSource: "SYSTEM",
          stateBefore: initialStatus,
          stateAfter: initialStatus,
          correlationId: session.correlationId,
          processingStatus: "PROCESSED",
          processedAt: now,
        },
      ],
    });

    return session;
  });

  await recordAuditLog({
    eventType: "HANDOFF_SESSION_CREATED",
    moduleCode: "PB-29",
    actorUserId: params.userId,
    actorType: params.userId ? "USER" : "SYSTEM",
    targetEntity: "aperd_handoff_sessions",
    targetId: created.id,
    correlationId: created.correlationId,
    metadata: {
      publicReference: created.publicReference,
      aperdId: created.aperdId,
      productId: created.productId,
      environment: created.environment,
      dataMode: created.dataMode,
      sessionStatus: created.sessionStatus,
    },
  });

  return mapSessionToDTO(created.id, {
    freshRedirectNonce: nonce?.raw ?? null,
  });
}

async function getAuthorizedSession(publicReference: string, userId: string | null) {
  const session = await prisma.aperdHandoffSession.findUnique({
    where: { publicReference },
    include: {
      authorizations: { orderBy: { createdAt: "desc" }, take: 1 },
      referralConfiguration: true,
    },
  });

  if (!session) {
    throw new AperdHandoffError(
      "SESSION_NOT_FOUND",
      "Sesi perpindahan tidak ditemukan.",
      404
    );
  }
  if (session.userId && session.userId !== userId) {
    throw new AperdHandoffError(
      "FORBIDDEN_SESSION_ACCESS",
      "Anda tidak memiliki akses ke sesi perpindahan ini.",
      403
    );
  }
  return session;
}

export async function getAperdHandoffStatus(
  publicReference: string,
  userId: string | null
): Promise<HandoffSessionDTO> {
  const session = await getAuthorizedSession(publicReference, userId);
  return mapSessionToDTO(session.id);
}

export async function getHandoffDisclosureAndDataPolicy(
  publicReference: string,
  userId: string | null
): Promise<HandoffDisclosureDTO> {
  const dto = await getAperdHandoffStatus(publicReference, userId);
  return dto.disclosure;
}

export async function recordAperdDataForwardingDecision(params: {
  publicReference: string;
  userId: string | null;
  decision: "ACCEPT" | "DECLINE" | "REVOKE";
  noticeVersion: string;
  acceptedDataCategories: string[];
  decisionChannel: "WEB" | "MOBILE_WEB" | "APP";
}): Promise<HandoffSessionDTO> {
  const session = await getAuthorizedSession(
    params.publicReference,
    params.userId
  );
  const now = new Date();

  if (TERMINAL_HANDOFF_STATUSES.has(session.sessionStatus)) {
    throw new AperdHandoffError(
      "SESSION_TERMINAL",
      "Sesi sudah berakhir dan tidak dapat diperbarui.",
      409
    );
  }
  if (session.expiresAt <= now) {
    await prisma.aperdHandoffSession.update({
      where: { id: session.id },
      data: { sessionStatus: "EXPIRED", terminalReasonCode: "SESSION_EXPIRED" },
    });
    throw new AperdHandoffError(
      "SESSION_EXPIRED",
      "Sesi telah kedaluwarsa. Mulai sesi baru untuk melanjutkan.",
      410
    );
  }

  const auth = session.authorizations[0];
  if (!auth) {
    throw new AperdHandoffError(
      "AUTHORIZATION_NOT_APPLICABLE",
      "Sesi ini tidak memerlukan persetujuan data pribadi.",
      400
    );
  }
  if (auth.noticeVersion !== params.noticeVersion) {
    throw new AperdHandoffError(
      "STALE_NOTICE_VERSION",
      "Versi pemberitahuan data sudah berubah. Muat ulang halaman sebelum memilih.",
      409
    );
  }

  // Tolak field sensitif atau di luar allowlist (DT-29 §5.3 rule 6–7)
  const allowedCategories = Array.isArray(auth.dataCategories)
    ? (auth.dataCategories as string[])
    : [];
  for (const cat of params.acceptedDataCategories) {
    if (
      FORBIDDEN_DATA_CATEGORIES.has(cat) ||
      !allowedCategories.includes(cat)
    ) {
      throw new AperdHandoffError(
        "INVALID_DATA_CATEGORY_SCOPE",
        "Kategori data yang diminta tidak termasuk dalam kebijakan yang disetujui.",
        400
      );
    }
  }

  let newAuthStatus: DataForwardingAuthorizationStatus;
  if (params.decision === "ACCEPT") {
    newAuthStatus = "ACCEPTED";
  } else if (params.decision === "DECLINE") {
    // Menolak consent TIDAK menghalangi jalur tanpa data pribadi (AC-19)
    newAuthStatus = "DECLINED";
  } else {
    if (auth.forwardingStartedAt) {
      throw new AperdHandoffError(
        "FORWARDING_ALREADY_STARTED",
        "Data sudah diteruskan. Ajukan permintaan hak data melalui kanal resmi kami.",
        409
      );
    }
    newAuthStatus = "REVOKED";
  }

  // Saat ACCEPT atau DECLINE, sesi berpindah ke READY (jika REVOKE, kembali ke AWAITING_AUTHORIZATION)
  const newSessionStatus: HandoffSessionStatus =
    params.decision === "REVOKE" ? "AWAITING_AUTHORIZATION" : "READY";
  const nonce =
    newSessionStatus === "READY" ? generateRedirectNonce() : null;

  await prisma.$transaction(async (tx) => {
    await tx.aperdDataForwardingAuthorization.update({
      where: { id: auth.id },
      data: {
        authorizationStatus: newAuthStatus,
        decisionChannel: params.decisionChannel,
        decidedAt: params.decision === "REVOKE" ? auth.decidedAt : now,
        revokedAt: params.decision === "REVOKE" ? now : null,
      },
    });

    await tx.aperdHandoffSession.update({
      where: { id: session.id },
      data: {
        sessionStatus: newSessionStatus,
        authorizationCheckedAt: now,
        redirectNonceHash: nonce?.hash ?? null,
      },
    });

    await tx.aperdHandoffEvent.create({
      data: {
        handoffSessionId: session.id,
        aperdId: session.aperdId,
        eventType: "AUTHORIZATION_RECORDED",
        eventSource: "USER_ACTION",
        stateBefore: session.sessionStatus,
        stateAfter: newSessionStatus,
        correlationId: session.correlationId,
        processingStatus: "PROCESSED",
        reasonCode: `AUTH_${newAuthStatus}`,
        processedAt: now,
      },
    });
  });

  return mapSessionToDTO(session.id, {
    freshRedirectNonce: nonce?.raw ?? null,
  });
}

export async function cancelAperdHandoffSession(
  publicReference: string,
  userId: string | null
): Promise<HandoffSessionDTO> {
  const session = await getAuthorizedSession(publicReference, userId);
  const now = new Date();

  if (TERMINAL_HANDOFF_STATUSES.has(session.sessionStatus)) {
    return mapSessionToDTO(session.id);
  }

  await prisma.$transaction(async (tx) => {
    await tx.aperdHandoffSession.update({
      where: { id: session.id },
      data: {
        sessionStatus: "CANCELED",
        redirectNonceHash: null,
        terminalReasonCode: "USER_CANCELED",
      },
    });
    await tx.aperdHandoffEvent.create({
      data: {
        handoffSessionId: session.id,
        aperdId: session.aperdId,
        eventType: "SESSION_CANCELED",
        eventSource: "USER_ACTION",
        stateBefore: session.sessionStatus,
        stateAfter: "CANCELED",
        correlationId: session.correlationId,
        processingStatus: "PROCESSED",
        reasonCode: "USER_CANCELED",
        processedAt: now,
      },
    });
  });

  return mapSessionToDTO(session.id);
}

export async function resolveAperdRedirect(params: {
  publicReference: string;
  userId: string | null;
  redirectNonce: string;
  explicitUserAction: true;
}): Promise<HandoffRedirectResultDTO> {
  const session = await getAuthorizedSession(
    params.publicReference,
    params.userId
  );
  const now = new Date();

  if (session.expiresAt <= now) {
    await prisma.aperdHandoffSession.update({
      where: { id: session.id },
      data: { sessionStatus: "EXPIRED", terminalReasonCode: "SESSION_EXPIRED" },
    });
    throw new AperdHandoffError(
      "SESSION_EXPIRED",
      "Sesi telah kedaluwarsa. Mulai sesi baru untuk melanjutkan.",
      410
    );
  }

  if (TERMINAL_HANDOFF_STATUSES.has(session.sessionStatus)) {
    throw new AperdHandoffError(
      "SESSION_TERMINAL",
      "Tautan untuk sesi ini sudah diterbitkan atau sesi telah berakhir.",
      409
    );
  }

  if (session.sessionStatus !== "READY") {
    throw new AperdHandoffError(
      "SESSION_NOT_READY",
      "Selesaikan tinjauan dan keputusan data terlebih dahulu sebelum membuka APERD.",
      409
    );
  }

  // Verifikasi one-time nonce hash (cegah replay)
  const providedHash = sha256Hex(params.redirectNonce);
  if (!session.redirectNonceHash || session.redirectNonceHash !== providedHash) {
    throw new AperdHandoffError(
      "INVALID_REDIRECT_TOKEN",
      "Token perpindahan tidak valid atau sudah digunakan.",
      403
    );
  }

  // Revalidasi ulang sebelum redirect (AC-03–09, DT-29 §9.5)
  const recheck = await checkAperdHandoffEligibility({
    productId: session.productId,
    aperdId: session.aperdId,
    availabilityMappingId: session.availabilityMappingId,
    termsVersionId: session.termsVersionId ?? undefined,
    sourceEntryPoint: session.sourceEntryPoint,
    userId: session.userId,
    correlationId: session.correlationId,
  });

  if (!recheck.eligible) {
    await prisma.$transaction(async (tx) => {
      await tx.aperdHandoffSession.update({
        where: { id: session.id },
        data: {
          sessionStatus: "BLOCKED",
          redirectNonceHash: null,
          terminalReasonCode: recheck.reasonCodes[0] ?? "REVALIDATION_FAILED",
        },
      });
      await tx.aperdHandoffEvent.create({
        data: {
          handoffSessionId: session.id,
          aperdId: session.aperdId,
          eventType: "SESSION_BLOCKED",
          eventSource: "SYSTEM",
          stateBefore: session.sessionStatus,
          stateAfter: "BLOCKED",
          correlationId: session.correlationId,
          processingStatus: "PROCESSED",
          reasonCode: recheck.reasonCodes[0] ?? "REVALIDATION_FAILED",
          processedAt: now,
        },
      });
    });
    throw new AperdHandoffError(
      recheck.reasonCodes[0] ?? "REVALIDATION_FAILED",
      recheck.primaryReasonMessage ??
        "Status ketersediaan atau kemitraan berubah sebelum pengalihan.",
      409
    );
  }

  const config = session.referralConfiguration;
  if (!config.destinationTemplate) {
    throw new AperdHandoffError(
      "DESTINATION_UNAVAILABLE",
      "Tujuan pengalihan resmi belum dikonfigurasi.",
      409
    );
  }

  let primary: { url: string; host: string; scheme: string };
  let fallbackUrl: string | null = null;
  try {
    primary = renderSafeDestinationTemplate(
      config.destinationTemplate,
      {
        click_ref: session.publicReference,
        product_ref: session.productId,
      },
      {
        expectedHost: config.destinationHost,
        allowedAppScheme: config.allowedAppScheme,
      }
    );

    if (config.fallbackDestinationTemplate) {
      fallbackUrl = renderSafeDestinationTemplate(
        config.fallbackDestinationTemplate,
        {
          click_ref: session.publicReference,
          product_ref: session.productId,
        },
        { expectedHost: config.destinationHost }
      ).url;
    }
  } catch (err) {
    const reason =
      err instanceof Error ? err.message : "DESTINATION_VALIDATION_FAILED";
    await prisma.aperdHandoffEvent.create({
      data: {
        handoffSessionId: session.id,
        aperdId: session.aperdId,
        eventType: "REDIRECT_FAILED",
        eventSource: "SYSTEM",
        stateBefore: session.sessionStatus,
        stateAfter: "FAILED",
        correlationId: session.correlationId,
        processingStatus: "REJECTED",
        reasonCode: reason.slice(0, 80),
        processedAt: now,
      },
    });
    throw new AperdHandoffError(
      "DESTINATION_VALIDATION_FAILED",
      "Tautan tujuan tidak lolos validasi keamanan.",
      400
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.aperdHandoffSession.update({
      where: { id: session.id },
      data: {
        sessionStatus: "REDIRECT_ISSUED",
        redirectNonceHash: null,
        destinationHost: primary.host,
        destinationReference: `DEST-${session.publicReference}`,
        redirectIssuedAt: now,
        redirectConsumedAt: now,
      },
    });

    await tx.aperdHandoffEvent.createMany({
      data: [
        {
          handoffSessionId: session.id,
          aperdId: session.aperdId,
          eventType: "REDIRECT_ISSUED",
          eventSource: "USER_ACTION",
          stateBefore: "READY",
          stateAfter: "REDIRECT_ISSUED",
          correlationId: session.correlationId,
          processingStatus: "PROCESSED",
          reasonCode: "EXPLICIT_USER_REDIRECT",
          processedAt: now,
        },
        {
          handoffSessionId: session.id,
          aperdId: session.aperdId,
          eventType: "OUTBOUND_CLICK",
          eventSource: "USER_ACTION",
          stateBefore: "REDIRECT_ISSUED",
          stateAfter: "REDIRECT_ISSUED",
          correlationId: session.correlationId,
          processingStatus: "PROCESSED",
          reasonCode: "NOT_A_CONVERSION",
          processedAt: now,
        },
      ],
    });
  });

  await recordAuditLog({
    eventType: "HANDOFF_REDIRECT_ISSUED",
    moduleCode: "PB-29",
    actorUserId: session.userId,
    actorType: session.userId ? "USER" : "SYSTEM",
    targetEntity: "aperd_handoff_sessions",
    targetId: session.id,
    correlationId: session.correlationId,
    metadata: {
      publicReference: session.publicReference,
      aperdId: session.aperdId,
      destinationHost: primary.host,
      mechanismType: config.mechanismType,
      isConversion: false,
    },
  });

  return {
    publicReference: session.publicReference,
    sessionStatus: "REDIRECT_ISSUED",
    redirectUrl: primary.url,
    fallbackUrl,
    mechanismType: config.mechanismType,
    destinationHost: primary.host,
    redirectIssuedAt: now.toISOString(),
    isDemoSimulated: session.dataMode === "DEMO",
    trackingCapability: recheck.trackingCapability,
    conversionNote:
      "Klik keluar dari OrcaPedia bukan bukti Anda sudah mendaftar atau bertransaksi.",
  };
}

export async function receiveAperdConversionEvent(params: {
  rawBody: string;
  signatureHeader: string | null;
  timestampHeader: string | null;
  payload: {
    aperdId: string;
    providerEventId: string;
    providerEventType: string;
    handoffPublicReference?: string;
    correlationId?: string;
    occurredAt?: string;
    idempotencyKey?: string;
  };
}): Promise<ConversionCallbackResultDTO> {
  // Feature-gated (DT-29 §9.6 & §13.8)
  if (!isAperdConversionCallbackEnabled()) {
    throw new AperdHandoffError(
      "CONVERSION_CALLBACK_DISABLED",
      "Endpoint callback konversi belum diaktifkan.",
      403
    );
  }

  const secret = getAperdConversionWebhookSecret();
  if (!secret) {
    throw new AperdHandoffError(
      "WEBHOOK_SECRET_NOT_CONFIGURED",
      "Konfigurasi keamanan callback belum siap.",
      503
    );
  }

  const sigCheck = verifyWebhookSignature({
    rawBody: params.rawBody,
    signatureHeader: params.signatureHeader,
    timestampHeader: params.timestampHeader,
    secret,
  });

  const payloadHash = sha256Hex(params.rawBody);
  const correlationId = params.payload.correlationId ?? crypto.randomUUID();
  const now = new Date();

  if (!sigCheck.ok) {
    await prisma.aperdHandoffEvent.create({
      data: {
        handoffSessionId: null,
        aperdId: params.payload.aperdId,
        eventType: "PROVIDER_CONVERSION_REJECTED",
        eventSource: "APERD_SERVER",
        providerEventId: params.payload.providerEventId,
        providerEventType: params.payload.providerEventType,
        correlationId,
        providerPayloadHash: payloadHash,
        signatureVerified: false,
        processingStatus: "REJECTED",
        reasonCode: sigCheck.reasonCode,
        processedAt: now,
      },
    });
    return {
      status: "REJECTED",
      reasonCode: sigCheck.reasonCode,
      correlationId,
      eventId: null,
    };
  }

  // Deduplication check
  const duplicate = await prisma.aperdHandoffEvent.findUnique({
    where: {
      aperdId_providerEventId: {
        aperdId: params.payload.aperdId,
        providerEventId: params.payload.providerEventId,
      },
    },
    select: { id: true },
  });
  if (duplicate) {
    return {
      status: "DUPLICATE",
      reasonCode: "DUPLICATE_PROVIDER_EVENT",
      correlationId,
      eventId: duplicate.id,
    };
  }

  // Validasi allowlist event type dari policy mitra
  const policy = getPartnerHandoffPolicy(params.payload.aperdId, CURRENT_ENV);
  if (
    !policy ||
    !policy.allowedConversionEventTypes.includes(params.payload.providerEventType)
  ) {
    const quarantined = await prisma.aperdHandoffEvent.create({
      data: {
        handoffSessionId: null,
        aperdId: params.payload.aperdId,
        eventType: "PROVIDER_CONVERSION_REJECTED",
        eventSource: "APERD_SERVER",
        providerEventId: params.payload.providerEventId,
        providerEventType: params.payload.providerEventType,
        idempotencyKey: params.payload.idempotencyKey ?? null,
        correlationId,
        providerPayloadHash: payloadHash,
        signatureVerified: true,
        processingStatus: "QUARANTINED",
        reasonCode: "DISALLOWED_EVENT_TYPE",
        processedAt: now,
      },
    });
    return {
      status: "QUARANTINED",
      reasonCode: "DISALLOWED_EVENT_TYPE",
      correlationId,
      eventId: quarantined.id,
    };
  }

  // Korelasi ke handoff session
  const session = params.payload.handoffPublicReference
    ? await prisma.aperdHandoffSession.findFirst({
        where: {
          publicReference: params.payload.handoffPublicReference,
          aperdId: params.payload.aperdId,
          environment: CURRENT_ENV,
          dataMode: CURRENT_DATA_MODE,
        },
        select: { id: true, correlationId: true },
      })
    : null;

  if (!session) {
    const quarantined = await prisma.aperdHandoffEvent.create({
      data: {
        handoffSessionId: null,
        aperdId: params.payload.aperdId,
        eventType: "PROVIDER_CONVERSION_RECEIVED",
        eventSource: "APERD_SERVER",
        providerEventId: params.payload.providerEventId,
        providerEventType: params.payload.providerEventType,
        idempotencyKey: params.payload.idempotencyKey ?? null,
        correlationId,
        providerPayloadHash: payloadHash,
        signatureVerified: true,
        processingStatus: "QUARANTINED",
        reasonCode: "UNMATCHED_HANDOFF_SESSION",
        providerOccurredAt: params.payload.occurredAt
          ? new Date(params.payload.occurredAt)
          : null,
        processedAt: now,
      },
    });
    return {
      status: "QUARANTINED",
      reasonCode: "UNMATCHED_HANDOFF_SESSION",
      correlationId,
      eventId: quarantined.id,
    };
  }

  const verified = await prisma.aperdHandoffEvent.create({
    data: {
      handoffSessionId: session.id,
      aperdId: params.payload.aperdId,
      eventType: "PROVIDER_CONVERSION_VERIFIED",
      eventSource: "APERD_SERVER",
      providerEventId: params.payload.providerEventId,
      providerEventType: params.payload.providerEventType,
      idempotencyKey: params.payload.idempotencyKey ?? null,
      correlationId: session.correlationId,
      providerPayloadHash: payloadHash,
      signatureVerified: true,
      processingStatus: "VERIFIED",
      reasonCode: "PROVIDER_EVENT_VERIFIED",
      providerOccurredAt: params.payload.occurredAt
        ? new Date(params.payload.occurredAt)
        : null,
      processedAt: now,
    },
  });

  return {
    status: "VERIFIED",
    reasonCode: "PROVIDER_EVENT_VERIFIED",
    correlationId: session.correlationId,
    eventId: verified.id,
  };
}
