import crypto from "crypto";
import type {
  AperdAvailabilityStatus as PrismaAvailStatus,
  CatalogueDataMode,
  CatalogueEnvironment,
  Prisma,
  UserRole,
} from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { recordAuditLog } from "@/shared/lib/audit";
import { decimalToNumber } from "@/shared/lib/format";
import { CATEGORY_LABELS } from "@/modules/mutual_fund_product_catalogue/types/catalogue";
import { resolveCatalogueRuntimeContext } from "@/modules/mutual_fund_product_catalogue/lib/catalogue-engine";
import { ensureDemoCatalogueDataSeeded } from "@/modules/mutual_fund_product_catalogue/lib/demo-bootstrap";
import {
  getAperdMasterById,
  listAperdMasters,
} from "./aperd-master-ref";
import type {
  AdminMappingDetailDTO,
  AdminMappingRowDTO,
  AperdAvailabilityStatus,
  AperdFreshnessStatus,
  AperdSourceSummaryDTO,
  AperdTermsSummaryDTO,
  AperdVerificationRecordDTO,
  FeeComponentDTO,
  HandoffEligibilityCheckDTO,
  ProductAperdAvailabilityCountsDTO,
  ProductAperdAvailabilityItemDTO,
  ProductAperdAvailabilityListResponseDTO,
} from "../types/aperd-availability";
import {
  adminListMappingsQuerySchema,
  attachSourceRefSchema,
  createMappingSchema,
  listAvailabilityQuerySchema,
  markOutdatedSchema,
  publishTermsVersionSchema,
  revokeSourceRefSchema,
  verifyMappingSchema,
} from "../schemas/aperd-availability";

export class AperdAvailabilityError extends Error {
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
    this.name = "AperdAvailabilityError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export interface ActorContext {
  id: string;
  role: UserRole;
  fullName?: string;
}

export interface RuntimeContextOverride {
  environment: CatalogueEnvironment;
  dataMode: CatalogueDataMode;
  now?: Date;
}

const STATUS_LABELS: Record<AperdAvailabilityStatus, string> = {
  AVAILABLE: "Tersedia",
  NOT_AVAILABLE: "Tidak tersedia",
  PENDING_VERIFICATION: "Menunggu verifikasi",
  OUTDATED_NEEDS_UPDATE: "Perlu pembaruan",
};

const COMPLIANCE_DISCLAIMER =
  "Informasi ketersediaan bersifat edukatif dan dapat berubah. OrcaPedia bukan APERD, tidak menghimpun dana masyarakat, dan bukan penjual efek. Bukan nasihat investasi.";

const NEUTRAL_METHODOLOGY_NOTE =
  "Diurutkan berdasarkan nama APERD. Tidak dipengaruhi komisi atau sponsor.";

function isPrivateOrBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "::1" ||
    h === "[::1]" ||
    h.endsWith(".local") ||
    h.endsWith(".internal")
  ) {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

export function validateSafeSourceUrl(
  rawUrl: string | null | undefined
): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new AperdAvailabilityError(
      "INVALID_SOURCE_URL",
      "Format URL sumber tidak valid.",
      400
    );
  }
  if (parsed.protocol !== "https:") {
    throw new AperdAvailabilityError(
      "INVALID_SOURCE_URL",
      "URL sumber wajib menggunakan protokol HTTPS yang aman.",
      400
    );
  }
  if (parsed.username || parsed.password) {
    throw new AperdAvailabilityError(
      "SOURCE_URL_HAS_CREDENTIALS",
      "URL sumber tidak boleh mengandung kredensial atau token.",
      400
    );
  }
  if (isPrivateOrBlockedHostname(parsed.hostname)) {
    throw new AperdAvailabilityError(
      "SOURCE_URL_BLOCKED",
      "URL sumber mengarah ke alamat lokal/privat yang tidak diizinkan.",
      400
    );
  }
  const lowerQuery = parsed.search.toLowerCase();
  if (
    lowerQuery.includes("token=") ||
    lowerQuery.includes("apikey=") ||
    lowerQuery.includes("api_key=") ||
    lowerQuery.includes("secret=") ||
    lowerQuery.includes("password=")
  ) {
    throw new AperdAvailabilityError(
      "SOURCE_URL_HAS_SECRET",
      "URL sumber tidak boleh mengandung parameter token atau rahasia.",
      400
    );
  }
  return parsed.toString();
}

function parseDateInput(raw: string | null | undefined, fieldLabel: string): Date | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) {
    throw new AperdAvailabilityError(
      "INVALID_DATE",
      `Format tanggal ${fieldLabel} tidak valid.`,
      400
    );
  }
  return d;
}

function toStringArray(jsonVal: unknown): string[] {
  if (!Array.isArray(jsonVal)) return [];
  return jsonVal.filter((v): v is string => typeof v === "string");
}

function toFeeComponents(jsonVal: unknown): FeeComponentDTO[] | null {
  if (!Array.isArray(jsonVal)) return null;
  const out: FeeComponentDTO[] = [];
  for (const item of jsonVal) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    if (
      typeof obj.feeCode === "string" &&
      typeof obj.feeType === "string" &&
      typeof obj.value === "number" &&
      typeof obj.unit === "string" &&
      typeof obj.basis === "string"
    ) {
      out.push({
        feeCode: obj.feeCode,
        feeType: obj.feeType as FeeComponentDTO["feeType"],
        value: obj.value,
        unit: obj.unit as FeeComponentDTO["unit"],
        currencyCode:
          typeof obj.currencyCode === "string" ? obj.currencyCode : null,
        basis: obj.basis,
        description:
          typeof obj.description === "string" ? obj.description : null,
      });
    }
  }
  return out;
}

function mapSourceSummary(src: {
  id: string;
  sourceType: string;
  sourceName: string;
  sourceUrl: string | null;
  sourceReference: string | null;
  fieldCoverage: unknown;
  dataAsOf: Date | null;
  retrievedAt: Date;
  validUntil: Date | null;
  sourceStatus: string;
}): AperdSourceSummaryDTO {
  return {
    sourceRefId: src.id,
    sourceType: src.sourceType as AperdSourceSummaryDTO["sourceType"],
    sourceName: src.sourceName,
    sourceUrl: src.sourceUrl,
    sourceReference: src.sourceReference,
    fieldCoverage: toStringArray(src.fieldCoverage),
    dataAsOf: src.dataAsOf ? src.dataAsOf.toISOString() : null,
    retrievedAt: src.retrievedAt.toISOString(),
    validUntil: src.validUntil ? src.validUntil.toISOString() : null,
    sourceStatus: src.sourceStatus as AperdSourceSummaryDTO["sourceStatus"],
  };
}

function mapTermsSummary(
  tv: {
    id: string;
    versionNumber: number;
    publicationStatus: string;
    initialMinimumAmount: { toNumber: () => number } | number | string | null;
    subsequentMinimumAmount: { toNumber: () => number } | number | string | null;
    currencyCode: string | null;
    minimumTermsStatus: string;
    feeComponents: unknown;
    feeTermsStatus: string;
    aperdPaymentMethods: unknown;
    paymentMethodsStatus: string;
    termsNotes: string | null;
    validFrom: Date | null;
    validUntil: Date | null;
    dataAsOf: Date | null;
    retrievedAt: Date;
    verifiedAt: Date | null;
    sourceRefId: string | null;
  },
  now: Date
): AperdTermsSummaryDTO {
  const isOutdated = Boolean(tv.validUntil && tv.validUntil.getTime() <= now.getTime());
  return {
    termsVersionId: tv.id,
    versionNumber: tv.versionNumber,
    publicationStatus: tv.publicationStatus as AperdTermsSummaryDTO["publicationStatus"],
    initialMinimumAmount: decimalToNumber(tv.initialMinimumAmount),
    subsequentMinimumAmount: decimalToNumber(tv.subsequentMinimumAmount),
    currencyCode: tv.currencyCode,
    minimumTermsStatus: tv.minimumTermsStatus as AperdTermsSummaryDTO["minimumTermsStatus"],
    feeComponents: toFeeComponents(tv.feeComponents),
    feeTermsStatus: tv.feeTermsStatus as AperdTermsSummaryDTO["feeTermsStatus"],
    aperdPaymentMethods: tv.aperdPaymentMethods
      ? toStringArray(tv.aperdPaymentMethods)
      : null,
    paymentMethodsStatus: tv.paymentMethodsStatus as AperdTermsSummaryDTO["paymentMethodsStatus"],
    termsNotes: tv.termsNotes,
    validFrom: tv.validFrom ? tv.validFrom.toISOString() : null,
    validUntil: tv.validUntil ? tv.validUntil.toISOString() : null,
    dataAsOf: tv.dataAsOf ? tv.dataAsOf.toISOString() : null,
    retrievedAt: tv.retrievedAt.toISOString(),
    verifiedAt: tv.verifiedAt ? tv.verifiedAt.toISOString() : null,
    sourceRefId: tv.sourceRefId,
    isOutdated,
  };
}

function isSourceCurrentlyValid(
  src: { sourceStatus: string; validUntil: Date | null } | null,
  now: Date
): boolean {
  if (!src) return false;
  if (src.sourceStatus !== "ACTIVE") return false;
  if (src.validUntil && src.validUntil.getTime() <= now.getTime()) return false;
  return true;
}

export function evaluateEffectiveStatus(params: {
  storedStatus: PrismaAvailStatus;
  currentVerificationId: string | null;
  lastVerifiedAt: Date | null;
  validUntil: Date | null;
  primarySource: { sourceStatus: string; validUntil: Date | null } | null;
  latestApprovalStatus?: string | null;
  now: Date;
}): {
  effectiveStatus: AperdAvailabilityStatus;
  freshnessStatus: AperdFreshnessStatus;
  reasonCodes: string[];
} {
  const {
    storedStatus,
    currentVerificationId,
    lastVerifiedAt,
    validUntil,
    primarySource,
    latestApprovalStatus,
    now,
  } = params;

  if (storedStatus === "PENDING_VERIFICATION") {
    return {
      effectiveStatus: "PENDING_VERIFICATION",
      freshnessStatus: "UNVERIFIED",
      reasonCodes: ["PENDING_VERIFICATION"],
    };
  }

  if (storedStatus === "OUTDATED_NEEDS_UPDATE") {
    return {
      effectiveStatus: "OUTDATED_NEEDS_UPDATE",
      freshnessStatus: "OUTDATED",
      reasonCodes: ["MARKED_OUTDATED"],
    };
  }

  // Untuk AVAILABLE atau NOT_AVAILABLE wajib ada verifikasi approved + bukti + belum kedaluwarsa
  if (!currentVerificationId || !lastVerifiedAt) {
    return {
      effectiveStatus: "PENDING_VERIFICATION",
      freshnessStatus: "UNVERIFIED",
      reasonCodes: ["MISSING_VERIFICATION_REF"],
    };
  }

  if (latestApprovalStatus && latestApprovalStatus !== "APPROVED" && latestApprovalStatus !== "NOT_REQUIRED") {
    return {
      effectiveStatus: "PENDING_VERIFICATION",
      freshnessStatus: "UNVERIFIED",
      reasonCodes: ["APPROVAL_REQUIRED"],
    };
  }

  if (!validUntil || validUntil.getTime() <= now.getTime()) {
    return {
      effectiveStatus: "OUTDATED_NEEDS_UPDATE",
      freshnessStatus: "OUTDATED",
      reasonCodes: ["VALIDITY_EXPIRED"],
    };
  }

  if (!isSourceCurrentlyValid(primarySource, now)) {
    return {
      effectiveStatus: "OUTDATED_NEEDS_UPDATE",
      freshnessStatus: "OUTDATED",
      reasonCodes: ["SOURCE_REVOKED_OR_EXPIRED"],
    };
  }

  return {
    effectiveStatus: storedStatus,
    freshnessStatus: "FRESH",
    reasonCodes:
      storedStatus === "AVAILABLE"
        ? ["VERIFIED_AVAILABLE"]
        : ["CONFIRMED_NOT_AVAILABLE"],
  };
}

function getRuntimeContext(override?: RuntimeContextOverride) {
  if (override) {
    return {
      environment: override.environment,
      dataMode: override.dataMode,
      now: override.now ?? new Date(),
    };
  }
  const base = resolveCatalogueRuntimeContext();
  return { ...base, now: new Date() };
}

function computeTermsFingerprint(payload: Record<string, unknown>): string {
  const canonical = JSON.stringify(payload);
  return crypto.createHash("sha256").update(canonical).digest("hex");
}

function resolveUserDisplay(u: { fullName: string } | null | undefined): string | null {
  return u ? u.fullName : null;
}

async function assertOperatorOrAdmin(
  actor: ActorContext | null,
  actionName: string,
  targetId?: string
): Promise<ActorContext> {
  if (!actor) {
    await recordAuditLog({
      eventType: "APERD_MAPPING_PERMISSION_DENIED",
      moduleCode: "PB-27",
      actorUserId: null,
      actorType: "USER",
      targetEntity: "product_aperd_availability",
      targetId: targetId ?? null,
      result: "BLOCKED",
      metadata: { actionName, reason: "UNAUTHENTICATED" },
    });
    throw new AperdAvailabilityError(
      "UNAUTHENTICATED",
      "Anda harus masuk terlebih dahulu untuk mengakses manajemen mapping APERD.",
      401
    );
  }
  if (
    actor.role !== "ADMIN" &&
    actor.role !== "CONTENT_MANAGER" &&
    actor.role !== "REVIEWER"
  ) {
    await recordAuditLog({
      eventType: "APERD_MAPPING_PERMISSION_DENIED",
      moduleCode: "PB-27",
      actorUserId: actor.id,
      actorType: "USER",
      targetEntity: "product_aperd_availability",
      targetId: targetId ?? null,
      result: "BLOCKED",
      metadata: { actionName, role: actor.role },
    });
    throw new AperdAvailabilityError(
      "PERMISSION_DENIED",
      "Anda tidak memiliki izin untuk mengubah mapping APERD. Kejadian ini telah dicatat.",
      403
    );
  }
  return actor;
}

async function assertReviewerOrAdmin(
  actor: ActorContext | null,
  actionName: string,
  targetId?: string
): Promise<ActorContext> {
  const authed = await assertOperatorOrAdmin(actor, actionName, targetId);
  if (authed.role !== "ADMIN" && authed.role !== "REVIEWER") {
    await recordAuditLog({
      eventType: "APERD_MAPPING_PERMISSION_DENIED",
      moduleCode: "PB-27",
      actorUserId: authed.id,
      actorType: "USER",
      targetEntity: "product_aperd_availability",
      targetId: targetId ?? null,
      result: "BLOCKED",
      metadata: { actionName, role: authed.role, reason: "REVIEWER_REQUIRED" },
    });
    throw new AperdAvailabilityError(
      "REVIEWER_REQUIRED",
      "Hanya Reviewer yang dapat menyetujui atau mengubah status ketersediaan APERD.",
      403
    );
  }
  return authed;
}

// ============================================================================
// 1. PUBLIC READ CONTRACTS (DT-27 §9.1, §9.2, §9.6)
// ============================================================================

export async function listProductAperdAvailability(
  productId: string,
  rawQuery?: Record<string, unknown>,
  override?: RuntimeContextOverride
): Promise<ProductAperdAvailabilityListResponseDTO> {
  const parsed = listAvailabilityQuerySchema.safeParse(rawQuery ?? {});
  if (!parsed.success) {
    throw new AperdAvailabilityError(
      "INVALID_QUERY",
      "Parameter filter atau urutan ketersediaan APERD tidak valid.",
      400
    );
  }
  const { status: statusFilter, sort } = parsed.data;
  const ctx = getRuntimeContext(override);
  await ensureDemoCatalogueDataSeeded(ctx);

  // Validasi canonical product (PB-24) — isolasi environment & dataMode
  const product = await prisma.mutualFundProduct.findFirst({
    where: {
      id: productId,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
      catalogueStatus: "PUBLISHED",
    },
    include: {
      investmentManager: true,
    },
  });

  if (!product || product.investmentManager.managerStatus !== "ACTIVE") {
    throw new AperdAvailabilityError(
      "PRODUCT_NOT_FOUND",
      "Produk reksa dana tidak ditemukan atau tidak lagi tersedia di katalog publik.",
      404
    );
  }

  const rows = await prisma.productAperdAvailability.findMany({
    where: {
      productId: product.id,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
      publicationStatus: "PUBLISHED",
    },
    include: {
      sourceRefs: {
        orderBy: { retrievedAt: "desc" },
      },
      termsVersions: {
        where: { publicationStatus: "PUBLISHED" },
        orderBy: { versionNumber: "desc" },
      },
      verificationRecords: {
        orderBy: { verificationSequence: "desc" },
      },
    },
  });

  const counts: ProductAperdAvailabilityCountsDTO = {
    total: 0,
    AVAILABLE: 0,
    PENDING_VERIFICATION: 0,
    NOT_AVAILABLE: 0,
    OUTDATED_NEEDS_UPDATE: 0,
  };

  const evaluatedItems: ProductAperdAvailabilityItemDTO[] = [];

  for (const row of rows) {
    const aperd = getAperdMasterById(row.aperdId, ctx.environment);
    if (!aperd) continue;

    const currentVer =
      row.verificationRecords.find((v) => v.id === row.currentVerificationId) ??
      row.verificationRecords[0] ??
      null;

    const primarySource =
      (currentVer?.primarySourceRefId
        ? row.sourceRefs.find((s) => s.id === currentVer.primarySourceRefId)
        : null) ??
      row.sourceRefs[0] ??
      null;

    const evalResult = evaluateEffectiveStatus({
      storedStatus: row.availabilityStatus,
      currentVerificationId: row.currentVerificationId,
      lastVerifiedAt: row.lastVerifiedAt,
      validUntil: row.validUntil,
      primarySource: primarySource
        ? {
            sourceStatus: primarySource.sourceStatus,
            validUntil: primarySource.validUntil,
          }
        : null,
      latestApprovalStatus: currentVer?.approvalStatus ?? null,
      now: ctx.now,
    });

    const partnerActive = aperd.partnerStatus === "ACTIVE";
    const eligibleForHandoff =
      partnerActive &&
      evalResult.effectiveStatus === "AVAILABLE" &&
      evalResult.freshnessStatus === "FRESH";

    const reasonCodes = [...evalResult.reasonCodes];
    if (!partnerActive) reasonCodes.push("PARTNER_INACTIVE");

    const currentTermsRow =
      row.termsVersions.find((t) => t.id === row.currentTermsVersionId) ??
      row.termsVersions[0] ??
      null;

    counts.total += 1;
    counts[evalResult.effectiveStatus] += 1;

    evaluatedItems.push({
      mappingId: row.id,
      productId: row.productId,
      aperd,
      storedStatus: row.availabilityStatus,
      effectiveStatus: evalResult.effectiveStatus,
      statusLabel: STATUS_LABELS[evalResult.effectiveStatus],
      publicationStatus: row.publicationStatus,
      freshnessStatus: evalResult.freshnessStatus,
      lastVerifiedAt: row.lastVerifiedAt ? row.lastVerifiedAt.toISOString() : null,
      validUntil: row.validUntil ? row.validUntil.toISOString() : null,
      nextReviewAt: row.nextReviewAt ? row.nextReviewAt.toISOString() : null,
      dataAsOf: primarySource?.dataAsOf
        ? primarySource.dataAsOf.toISOString()
        : currentVer?.dataAsOf
          ? currentVer.dataAsOf.toISOString()
          : null,
      retrievedAt: primarySource?.retrievedAt
        ? primarySource.retrievedAt.toISOString()
        : currentVer?.retrievedAt
          ? currentVer.retrievedAt.toISOString()
          : null,
      source: primarySource ? mapSourceSummary(primarySource) : null,
      terms: currentTermsRow ? mapTermsSummary(currentTermsRow, ctx.now) : null,
      eligibility: {
        availableForDisplay: true,
        eligibleForComparison: eligibleForHandoff,
        eligibleForHandoffCheck: eligibleForHandoff,
        reasonCodes,
      },
      isDemo: ctx.dataMode === "DEMO",
      environment: ctx.environment,
    });
  }

  const filtered = evaluatedItems
    .filter((item) => (!statusFilter ? true : item.effectiveStatus === statusFilter))
    .sort((a, b) => {
      const cmp = a.aperd.displayName.localeCompare(b.aperd.displayName, "id-ID");
      if (cmp !== 0) return sort === "az" ? cmp : -cmp;
      return a.aperd.id.localeCompare(b.aperd.id);
    });

  return {
    product: {
      id: product.id,
      productName: product.productName,
      categoryCode: product.categoryCode,
      categoryLabel: CATEGORY_LABELS[product.categoryCode],
      investmentManagerName: product.investmentManager.displayName,
      catalogueStatus: product.catalogueStatus,
      isDemo: product.dataMode === "DEMO",
    },
    environment: ctx.environment,
    dataMode: ctx.dataMode,
    isDemo: ctx.dataMode === "DEMO",
    evaluatedAt: ctx.now.toISOString(),
    sortOrder: sort,
    methodologyNote: NEUTRAL_METHODOLOGY_NOTE,
    counts,
    items: filtered,
    disclaimer: COMPLIANCE_DISCLAIMER,
  };
}

export async function getProductAperdTerms(
  productId: string,
  aperdId: string,
  override?: RuntimeContextOverride
): Promise<{
  mappingId: string;
  productId: string;
  aperdId: string;
  aperdName: string;
  effectiveStatus: AperdAvailabilityStatus;
  terms: AperdTermsSummaryDTO | null;
  source: AperdSourceSummaryDTO | null;
}> {
  const ctx = getRuntimeContext(override);
  await ensureDemoCatalogueDataSeeded(ctx);
  const mapping = await prisma.productAperdAvailability.findFirst({
    where: {
      productId,
      aperdId,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
      publicationStatus: "PUBLISHED",
    },
    include: {
      sourceRefs: { orderBy: { retrievedAt: "desc" } },
      termsVersions: {
        where: { publicationStatus: "PUBLISHED" },
        orderBy: { versionNumber: "desc" },
      },
      verificationRecords: {
        orderBy: { verificationSequence: "desc" },
      },
    },
  });

  if (!mapping) {
    throw new AperdAvailabilityError(
      "MAPPING_NOT_FOUND",
      "Pemetaan produk dan APERD tidak ditemukan.",
      404
    );
  }

  const aperd = getAperdMasterById(mapping.aperdId, ctx.environment);
  const currentVer =
    mapping.verificationRecords.find((v) => v.id === mapping.currentVerificationId) ??
    mapping.verificationRecords[0] ??
    null;
  const primarySource =
    (currentVer?.primarySourceRefId
      ? mapping.sourceRefs.find((s) => s.id === currentVer.primarySourceRefId)
      : null) ??
    mapping.sourceRefs[0] ??
    null;
  const evalResult = evaluateEffectiveStatus({
    storedStatus: mapping.availabilityStatus,
    currentVerificationId: mapping.currentVerificationId,
    lastVerifiedAt: mapping.lastVerifiedAt,
    validUntil: mapping.validUntil,
    primarySource: primarySource
      ? {
          sourceStatus: primarySource.sourceStatus,
          validUntil: primarySource.validUntil,
        }
      : null,
    latestApprovalStatus: currentVer?.approvalStatus ?? null,
    now: ctx.now,
  });

  const tv =
    mapping.termsVersions.find((t) => t.id === mapping.currentTermsVersionId) ??
    mapping.termsVersions[0] ??
    null;

  return {
    mappingId: mapping.id,
    productId: mapping.productId,
    aperdId: mapping.aperdId,
    aperdName: aperd?.displayName ?? "APERD Tidak Dikenal",
    effectiveStatus: evalResult.effectiveStatus,
    terms: tv ? mapTermsSummary(tv, ctx.now) : null,
    source: primarySource ? mapSourceSummary(primarySource) : null,
  };
}

/**
 * DT-27 §9.6: Kontrak kelayakan handoff untuk PB-29.
 * TIDAK mengembalikan referral code, referral URL, ataupun data consent (milik PB-29).
 */
export async function getAvailabilityEligibilityForHandoff(
  productId: string,
  aperdId: string,
  override?: RuntimeContextOverride
): Promise<HandoffEligibilityCheckDTO> {
  const ctx = getRuntimeContext(override);
  await ensureDemoCatalogueDataSeeded(ctx);
  const aperd = getAperdMasterById(aperdId, ctx.environment);
  const product = await prisma.mutualFundProduct.findFirst({
    where: {
      id: productId,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
    },
    include: { investmentManager: true },
  });

  const productActive = Boolean(
    product &&
      product.catalogueStatus === "PUBLISHED" &&
      product.investmentManager.managerStatus === "ACTIVE"
  );
  const partnerActive = Boolean(aperd && aperd.partnerStatus === "ACTIVE");

  if (!productActive || !partnerActive) {
    const reasons: string[] = [];
    if (!productActive) reasons.push("PRODUCT_NOT_ACTIVE");
    if (!partnerActive) reasons.push("PARTNER_NOT_ACTIVE");
    return {
      productId,
      aperdId,
      aperdName: aperd?.displayName ?? "APERD",
      eligible: false,
      effectiveStatus: null,
      freshnessStatus: "MISSING",
      partnerActive,
      productActive,
      complianceGatePassed: false,
      verifiedAt: null,
      validUntil: null,
      reasonCodes: reasons,
      disclaimer: COMPLIANCE_DISCLAIMER,
    };
  }

  const mapping = await prisma.productAperdAvailability.findFirst({
    where: {
      productId,
      aperdId,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
      publicationStatus: "PUBLISHED",
    },
    include: {
      sourceRefs: true,
      verificationRecords: { orderBy: { verificationSequence: "desc" } },
    },
  });

  if (!mapping) {
    return {
      productId,
      aperdId,
      aperdName: aperd!.displayName,
      eligible: false,
      effectiveStatus: null,
      freshnessStatus: "MISSING",
      partnerActive,
      productActive,
      complianceGatePassed: false,
      verifiedAt: null,
      validUntil: null,
      reasonCodes: ["MAPPING_NOT_FOUND"],
      disclaimer: COMPLIANCE_DISCLAIMER,
    };
  }

  const currentVer =
    mapping.verificationRecords.find((v) => v.id === mapping.currentVerificationId) ??
    mapping.verificationRecords[0] ??
    null;
  const primarySource = currentVer?.primarySourceRefId
    ? mapping.sourceRefs.find((s) => s.id === currentVer.primarySourceRefId) ?? null
    : mapping.sourceRefs[0] ?? null;

  const evalResult = evaluateEffectiveStatus({
    storedStatus: mapping.availabilityStatus,
    currentVerificationId: mapping.currentVerificationId,
    lastVerifiedAt: mapping.lastVerifiedAt,
    validUntil: mapping.validUntil,
    primarySource: primarySource
      ? {
          sourceStatus: primarySource.sourceStatus,
          validUntil: primarySource.validUntil,
        }
      : null,
    latestApprovalStatus: currentVer?.approvalStatus ?? null,
    now: ctx.now,
  });

  const eligible =
    evalResult.effectiveStatus === "AVAILABLE" &&
    evalResult.freshnessStatus === "FRESH";

  return {
    productId,
    aperdId,
    aperdName: aperd!.displayName,
    eligible,
    effectiveStatus: evalResult.effectiveStatus,
    freshnessStatus: evalResult.freshnessStatus,
    partnerActive,
    productActive,
    complianceGatePassed: eligible,
    verifiedAt: mapping.lastVerifiedAt ? mapping.lastVerifiedAt.toISOString() : null,
    validUntil: mapping.validUntil ? mapping.validUntil.toISOString() : null,
    reasonCodes: evalResult.reasonCodes,
    disclaimer: COMPLIANCE_DISCLAIMER,
  };
}

// ============================================================================
// 2. ADMIN CONSOLE & LIFECYCLE WORKFLOW (RBAC PB-30)
// ============================================================================

export async function listAdminProductAperdMappings(
  rawQuery: Record<string, unknown> | undefined,
  actor: ActorContext | null,
  override?: RuntimeContextOverride
): Promise<{
  mappings: AdminMappingRowDTO[];
  products: Array<{ id: string; productName: string; categoryCode: string }>;
  aperds: Array<{ id: string; displayName: string; partnerStatus: string }>;
}> {
  await assertOperatorOrAdmin(actor, "LIST_MAPPINGS");
  const parsed = adminListMappingsQuerySchema.safeParse(rawQuery ?? {});
  if (!parsed.success) {
    throw new AperdAvailabilityError("INVALID_QUERY", "Filter admin tidak valid.", 400);
  }
  const ctx = getRuntimeContext(override);
  await ensureDemoCatalogueDataSeeded(ctx);

  const where: Prisma.ProductAperdAvailabilityWhereInput = {
    environment: ctx.environment,
    dataMode: ctx.dataMode,
    ...(parsed.data.productId ? { productId: parsed.data.productId } : {}),
    ...(parsed.data.aperdId ? { aperdId: parsed.data.aperdId } : {}),
  };

  const [rows, products] = await Promise.all([
    prisma.productAperdAvailability.findMany({
      where,
      include: {
        product: true,
        sourceRefs: true,
        termsVersions: {
          where: { publicationStatus: "PUBLISHED" },
          orderBy: { versionNumber: "desc" },
        },
        verificationRecords: { orderBy: { verificationSequence: "desc" } },
      },
      orderBy: [{ updatedAt: "desc" }],
    }),
    prisma.mutualFundProduct.findMany({
      where: { environment: ctx.environment, dataMode: ctx.dataMode },
      select: { id: true, productName: true, categoryCode: true },
      orderBy: { productName: "asc" },
    }),
  ]);

  const aperds = listAperdMasters({
    environment: ctx.environment,
    includeInactive: true,
  });

  const mappedRows: AdminMappingRowDTO[] = [];
  for (const row of rows) {
    const aperd = getAperdMasterById(row.aperdId, ctx.environment);
    const currentVer =
      row.verificationRecords.find((v) => v.id === row.currentVerificationId) ??
      row.verificationRecords[0] ??
      null;
    const primarySource =
      (currentVer?.primarySourceRefId
        ? row.sourceRefs.find((s) => s.id === currentVer.primarySourceRefId)
        : null) ??
      row.sourceRefs[0] ??
      null;

    const evalResult = evaluateEffectiveStatus({
      storedStatus: row.availabilityStatus,
      currentVerificationId: row.currentVerificationId,
      lastVerifiedAt: row.lastVerifiedAt,
      validUntil: row.validUntil,
      primarySource: primarySource
        ? {
            sourceStatus: primarySource.sourceStatus,
            validUntil: primarySource.validUntil,
          }
        : null,
      latestApprovalStatus: currentVer?.approvalStatus ?? null,
      now: ctx.now,
    });

    if (parsed.data.status && evalResult.effectiveStatus !== parsed.data.status) {
      continue;
    }

    const activeSourceCount = row.sourceRefs.filter((s) =>
      isSourceCurrentlyValid(
        { sourceStatus: s.sourceStatus, validUntil: s.validUntil },
        ctx.now
      )
    ).length;

    const currentTv =
      row.termsVersions.find((t) => t.id === row.currentTermsVersionId) ??
      row.termsVersions[0] ??
      null;

    mappedRows.push({
      mappingId: row.id,
      productId: row.productId,
      productName: row.product.productName,
      categoryCode: row.product.categoryCode,
      aperdId: row.aperdId,
      aperdName: aperd?.displayName ?? row.aperdId,
      partnerStatus: aperd?.partnerStatus ?? "INACTIVE",
      storedStatus: row.availabilityStatus,
      effectiveStatus: evalResult.effectiveStatus,
      publicationStatus: row.publicationStatus,
      freshnessStatus: evalResult.freshnessStatus,
      lastVerifiedAt: row.lastVerifiedAt ? row.lastVerifiedAt.toISOString() : null,
      validUntil: row.validUntil ? row.validUntil.toISOString() : null,
      activeSourceCount,
      currentTermsVersionNumber: currentTv?.versionNumber ?? null,
      updatedAt: row.updatedAt.toISOString(),
      environment: row.environment,
    });
  }

  return {
    mappings: mappedRows,
    products,
    aperds: aperds.map((a) => ({
      id: a.id,
      displayName: a.displayName,
      partnerStatus: a.partnerStatus,
    })),
  };
}

export async function getAdminMappingDetail(
  mappingId: string,
  actor: ActorContext | null,
  override?: RuntimeContextOverride
): Promise<AdminMappingDetailDTO> {
  await assertOperatorOrAdmin(actor, "GET_MAPPING_DETAIL", mappingId);
  const ctx = getRuntimeContext(override);
  await ensureDemoCatalogueDataSeeded(ctx);

  const row = await prisma.productAperdAvailability.findFirst({
    where: {
      id: mappingId,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
    },
    include: {
      product: true,
      sourceRefs: { orderBy: { createdAt: "desc" } },
      termsVersions: { orderBy: { versionNumber: "desc" } },
      verificationRecords: {
        orderBy: { verificationSequence: "desc" },
        include: {
          verifier: { select: { fullName: true } },
          approver: { select: { fullName: true } },
        },
      },
    },
  });

  if (!row) {
    throw new AperdAvailabilityError("MAPPING_NOT_FOUND", "Mapping tidak ditemukan.", 404);
  }

  const aperd = getAperdMasterById(row.aperdId, ctx.environment);
  const currentVer =
    row.verificationRecords.find((v) => v.id === row.currentVerificationId) ??
    row.verificationRecords[0] ??
    null;
  const primarySource =
    (currentVer?.primarySourceRefId
      ? row.sourceRefs.find((s) => s.id === currentVer.primarySourceRefId)
      : null) ??
    row.sourceRefs[0] ??
    null;

  const evalResult = evaluateEffectiveStatus({
    storedStatus: row.availabilityStatus,
    currentVerificationId: row.currentVerificationId,
    lastVerifiedAt: row.lastVerifiedAt,
    validUntil: row.validUntil,
    primarySource: primarySource
      ? {
          sourceStatus: primarySource.sourceStatus,
          validUntil: primarySource.validUntil,
        }
      : null,
    latestApprovalStatus: currentVer?.approvalStatus ?? null,
    now: ctx.now,
  });

  const activeSourceCount = row.sourceRefs.filter((s) =>
    isSourceCurrentlyValid(
      { sourceStatus: s.sourceStatus, validUntil: s.validUntil },
      ctx.now
    )
  ).length;

  const currentTv =
    row.termsVersions.find((t) => t.id === row.currentTermsVersionId) ?? null;

  const verificationHistory: AperdVerificationRecordDTO[] =
    row.verificationRecords.map((v) => ({
      id: v.id,
      verificationSequence: v.verificationSequence,
      verificationType: v.verificationType,
      verificationMethod: v.verificationMethod,
      previousStatus: v.previousStatus,
      resultStatus: v.resultStatus,
      verificationResult: v.verificationResult,
      reasonCode: v.reasonCode,
      reviewNotes: v.reviewNotes,
      primarySourceRefId: v.primarySourceRefId,
      dataAsOf: v.dataAsOf ? v.dataAsOf.toISOString() : null,
      retrievedAt: v.retrievedAt.toISOString(),
      verifiedAt: v.verifiedAt ? v.verifiedAt.toISOString() : null,
      validUntil: v.validUntil ? v.validUntil.toISOString() : null,
      verifiedByName: resolveUserDisplay(v.verifier),
      approvedByName: resolveUserDisplay(v.approver),
      approvalStatus: v.approvalStatus,
      correlationId: v.correlationId,
      createdAt: v.createdAt.toISOString(),
    }));

  return {
    mapping: {
      mappingId: row.id,
      productId: row.productId,
      productName: row.product.productName,
      categoryCode: row.product.categoryCode,
      aperdId: row.aperdId,
      aperdName: aperd?.displayName ?? row.aperdId,
      partnerStatus: aperd?.partnerStatus ?? "INACTIVE",
      storedStatus: row.availabilityStatus,
      effectiveStatus: evalResult.effectiveStatus,
      publicationStatus: row.publicationStatus,
      freshnessStatus: evalResult.freshnessStatus,
      lastVerifiedAt: row.lastVerifiedAt ? row.lastVerifiedAt.toISOString() : null,
      validUntil: row.validUntil ? row.validUntil.toISOString() : null,
      activeSourceCount,
      currentTermsVersionNumber: currentTv?.versionNumber ?? null,
      updatedAt: row.updatedAt.toISOString(),
      environment: row.environment,
    },
    sources: row.sourceRefs.map(mapSourceSummary),
    termsVersions: row.termsVersions.map((t) => mapTermsSummary(t, ctx.now)),
    verificationHistory,
  };
}

export async function createProductAperdMapping(
  rawBody: unknown,
  actor: ActorContext | null,
  override?: RuntimeContextOverride
): Promise<{ mappingId: string; status: AperdAvailabilityStatus }> {
  const authed = await assertOperatorOrAdmin(actor, "CREATE_MAPPING");
  const parsed = createMappingSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new AperdAvailabilityError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data mapping tidak valid.",
      400
    );
  }

  // DT-27 §9.3: Tidak mengizinkan client menetapkan status AVAILABLE secara langsung
  if (
    parsed.data.availabilityStatus &&
    parsed.data.availabilityStatus !== "PENDING_VERIFICATION"
  ) {
    throw new AperdAvailabilityError(
      "CLIENT_STATUS_FORBIDDEN",
      "Mapping baru selalu berstatus PENDING_VERIFICATION. Status tidak dapat ditetapkan langsung oleh client.",
      400
    );
  }

  const ctx = getRuntimeContext(override);
  await ensureDemoCatalogueDataSeeded(ctx);

  const product = await prisma.mutualFundProduct.findFirst({
    where: {
      id: parsed.data.productId,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
    },
  });
  if (!product) {
    throw new AperdAvailabilityError(
      "PRODUCT_NOT_FOUND",
      "Produk kanonikal tidak ditemukan pada lingkungan ini.",
      404
    );
  }

  const aperd = getAperdMasterById(parsed.data.aperdId, ctx.environment);
  if (!aperd) {
    throw new AperdAvailabilityError(
      "APERD_NOT_FOUND",
      "APERD master tidak ditemukan pada lingkungan ini.",
      404
    );
  }

  const existing = await prisma.productAperdAvailability.findUnique({
    where: {
      productId_aperdId_environment: {
        productId: product.id,
        aperdId: aperd.id,
        environment: ctx.environment,
      },
    },
  });
  if (existing) {
    throw new AperdAvailabilityError(
      "MAPPING_DUPLICATE",
      "Mapping untuk pasangan produk–APERD ini sudah ada.",
      409,
      { existingMappingId: existing.id }
    );
  }

  const correlationId = crypto.randomUUID();
  const created = await prisma.$transaction(async (tx) => {
    const mapping = await tx.productAperdAvailability.create({
      data: {
        productId: product.id,
        aperdId: aperd.id,
        environment: ctx.environment,
        dataMode: ctx.dataMode,
        availabilityStatus: "PENDING_VERIFICATION",
        publicationStatus: "PUBLISHED",
        environmentKey: ctx.environment,
        nextReviewAt: parseDateInput(parsed.data.nextReviewAt, "tinjauan berikutnya"),
        createdBy: authed.id,
        updatedBy: authed.id,
      },
    });
    const ver = await tx.productAperdVerificationRecord.create({
      data: {
        availabilityId: mapping.id,
        verificationSequence: 1,
        verificationType: "INITIAL",
        verificationMethod: "MANUAL_REVIEW",
        previousStatus: null,
        resultStatus: "PENDING_VERIFICATION",
        verificationResult: "INCONCLUSIVE",
        reasonCode: "MAPPING_CREATED",
        reviewNotes: "Mapping dibuat tanpa bukti → Menunggu verifikasi.",
        retrievedAt: ctx.now,
        verifiedBy: authed.id,
        approvalStatus: "PENDING",
        correlationId,
      },
    });
    await tx.productAperdAvailability.update({
      where: { id: mapping.id },
      data: { currentVerificationId: ver.id },
    });
    return mapping;
  });

  await recordAuditLog({
    eventType: "APERD_MAPPING_CREATED",
    moduleCode: "PB-27",
    actorUserId: authed.id,
    actorType: authed.role === "ADMIN" ? "ADMIN" : "USER",
    targetEntity: "product_aperd_availability",
    targetId: created.id,
    correlationId,
    metadata: {
      productId: product.id,
      aperdId: aperd.id,
      environment: ctx.environment,
      initialStatus: "PENDING_VERIFICATION",
    },
  });

  return { mappingId: created.id, status: "PENDING_VERIFICATION" };
}

export async function attachProductAperdSourceRef(
  mappingId: string,
  rawBody: unknown,
  actor: ActorContext | null,
  override?: RuntimeContextOverride
): Promise<AperdSourceSummaryDTO> {
  const authed = await assertOperatorOrAdmin(actor, "ATTACH_SOURCE_REF", mappingId);
  const parsed = attachSourceRefSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new AperdAvailabilityError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data bukti sumber tidak valid.",
      400
    );
  }
  const ctx = getRuntimeContext(override);
  await ensureDemoCatalogueDataSeeded(ctx);

  const mapping = await prisma.productAperdAvailability.findFirst({
    where: {
      id: mappingId,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
    },
    include: {
      verificationRecords: { orderBy: { verificationSequence: "desc" }, take: 1 },
    },
  });
  if (!mapping) {
    throw new AperdAvailabilityError("MAPPING_NOT_FOUND", "Mapping tidak ditemukan.", 404);
  }

  const safeUrl = validateSafeSourceUrl(parsed.data.sourceUrl);
  const dataAsOf = parseDateInput(parsed.data.dataAsOf, "data as-of");
  const validUntil = parseDateInput(parsed.data.validUntil, "masa berlaku sumber");
  if (dataAsOf && dataAsOf.getTime() > ctx.now.getTime() + 86_400_000) {
    throw new AperdAvailabilityError(
      "INVALID_DATA_AS_OF",
      "Tanggal data (as-of) tidak boleh berada di masa depan.",
      400
    );
  }

  const correlationId = crypto.randomUUID();
  const nextSeq = (mapping.verificationRecords[0]?.verificationSequence ?? 0) + 1;

  const created = await prisma.$transaction(async (tx) => {
    const src = await tx.productAperdSourceRef.create({
      data: {
        availabilityId: mapping.id,
        sourceType: parsed.data.sourceType,
        sourceName: parsed.data.sourceName,
        sourceUrl: safeUrl,
        sourceReference: parsed.data.sourceReference ?? null,
        objectStorageRef: parsed.data.objectStorageRef ?? null,
        contentSha256: parsed.data.contentSha256 ?? null,
        fieldCoverage: parsed.data.fieldCoverage,
        dataAsOf,
        retrievedAt: ctx.now,
        validUntil,
        sourceStatus: "ACTIVE",
        accessBasisRef: parsed.data.accessBasisRef ?? null,
        createdBy: authed.id,
      },
    });

    // Catat ke riwayat append-only tanpa mengubah status header ke AVAILABLE
    await tx.productAperdVerificationRecord.create({
      data: {
        availabilityId: mapping.id,
        verificationSequence: nextSeq,
        verificationType: "SOURCE_CHANGE",
        verificationMethod: "MANUAL_REVIEW",
        previousStatus: mapping.availabilityStatus,
        resultStatus: mapping.availabilityStatus,
        verificationResult: "INCONCLUSIVE",
        reasonCode: "EVIDENCE_SUBMITTED",
        reviewNotes: `Bukti dilampirkan: ${src.sourceName}. Status tetap ${mapping.availabilityStatus} sampai disetujui Reviewer.`,
        primarySourceRefId: src.id,
        dataAsOf,
        retrievedAt: ctx.now,
        verifiedBy: authed.id,
        approvalStatus: "PENDING",
        correlationId,
      },
    });

    await tx.productAperdAvailability.update({
      where: { id: mapping.id },
      data: { updatedBy: authed.id },
    });

    return src;
  });

  await recordAuditLog({
    eventType: "APERD_SOURCE_ATTACHED",
    moduleCode: "PB-27",
    actorUserId: authed.id,
    actorType: authed.role === "ADMIN" ? "ADMIN" : "USER",
    targetEntity: "product_aperd_source_refs",
    targetId: created.id,
    correlationId,
    metadata: {
      mappingId: mapping.id,
      sourceType: created.sourceType,
      fieldCoverage: parsed.data.fieldCoverage,
    },
  });

  return mapSourceSummary(created);
}

export async function submitProductAperdVerification(
  mappingId: string,
  rawBody: unknown,
  actor: ActorContext | null,
  override?: RuntimeContextOverride
): Promise<{
  verificationId: string;
  effectiveStatus: AperdAvailabilityStatus;
  approvalStatus: string;
  idempotentHit: boolean;
}> {
  const authed = await assertReviewerOrAdmin(actor, "VERIFY_MAPPING", mappingId);
  const parsed = verifyMappingSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new AperdAvailabilityError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Payload verifikasi tidak valid.",
      400
    );
  }
  const ctx = getRuntimeContext(override);
  await ensureDemoCatalogueDataSeeded(ctx);

  // Idempotency check
  if (parsed.data.idempotencyKey) {
    const existingVer = await prisma.productAperdVerificationRecord.findUnique({
      where: { idempotencyKey: parsed.data.idempotencyKey },
    });
    if (existingVer) {
      return {
        verificationId: existingVer.id,
        effectiveStatus: existingVer.resultStatus,
        approvalStatus: existingVer.approvalStatus,
        idempotentHit: true,
      };
    }
  }

  const mapping = await prisma.productAperdAvailability.findFirst({
    where: {
      id: mappingId,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
    },
    include: {
      sourceRefs: { orderBy: { createdAt: "desc" } },
      verificationRecords: { orderBy: { verificationSequence: "desc" }, take: 1 },
    },
  });
  if (!mapping) {
    throw new AperdAvailabilityError("MAPPING_NOT_FOUND", "Mapping tidak ditemukan.", 404);
  }

  const conclusive =
    parsed.data.verificationResult === "CONFIRMED_AVAILABLE" ||
    parsed.data.verificationResult === "CONFIRMED_NOT_AVAILABLE";

  const chosenSource = parsed.data.primarySourceRefId
    ? mapping.sourceRefs.find((s) => s.id === parsed.data.primarySourceRefId) ?? null
    : mapping.sourceRefs.find((s) =>
        isSourceCurrentlyValid(
          { sourceStatus: s.sourceStatus, validUntil: s.validUntil },
          ctx.now
        )
      ) ?? null;

  if (conclusive) {
    if (
      !chosenSource ||
      !isSourceCurrentlyValid(
        { sourceStatus: chosenSource.sourceStatus, validUntil: chosenSource.validUntil },
        ctx.now
      )
    ) {
      throw new AperdAvailabilityError(
        "EVIDENCE_REQUIRED",
        "Bukti sumber aktif diperlukan sebelum status Tersedia atau Tidak tersedia dapat disetujui.",
        400
      );
    }

    // Segregation of Duties: Reviewer tidak boleh menyetujui bukti yang ia buat sendiri (kecuali override ADMIN)
    if (chosenSource.createdBy === authed.id && authed.role === "REVIEWER") {
      throw new AperdAvailabilityError(
        "APPROVAL_SEGREGATION_REQUIRED",
        "Bukti tidak dapat disetujui oleh akun yang sama dengan pengunggah bukti.",
        403
      );
    }
  }

  const nextStatus: PrismaAvailStatus =
    parsed.data.verificationResult === "CONFIRMED_AVAILABLE"
      ? "AVAILABLE"
      : parsed.data.verificationResult === "CONFIRMED_NOT_AVAILABLE"
        ? "NOT_AVAILABLE"
        : "PENDING_VERIFICATION";

  const validUntil = conclusive
    ? new Date(ctx.now.getTime() + parsed.data.validDays * 86_400_000)
    : mapping.validUntil;

  const nextSeq = (mapping.verificationRecords[0]?.verificationSequence ?? 0) + 1;
  const correlationId = crypto.randomUUID();

  const ver = await prisma.$transaction(async (tx) => {
    const createdVer = await tx.productAperdVerificationRecord.create({
      data: {
        availabilityId: mapping.id,
        verificationSequence: nextSeq,
        verificationType: parsed.data.verificationType,
        verificationMethod: parsed.data.verificationMethod,
        previousStatus: mapping.availabilityStatus,
        resultStatus: nextStatus,
        verificationResult: parsed.data.verificationResult,
        reasonCode:
          parsed.data.reasonCode ??
          (conclusive ? "EVIDENCE_VERIFIED" : "VERIFICATION_INCONCLUSIVE"),
        reviewNotes:
          parsed.data.reviewNotes ??
          (conclusive
            ? `Disetujui menjadi ${nextStatus} berdasarkan bukti; berlaku ${parsed.data.validDays} hari.`
            : "Pemeriksaan belum konklusif; status tidak dinaikkan ke AVAILABLE."),
        primarySourceRefId: chosenSource?.id ?? null,
        dataAsOf: chosenSource?.dataAsOf ?? null,
        retrievedAt: chosenSource?.retrievedAt ?? ctx.now,
        verifiedAt: conclusive ? ctx.now : null,
        validUntil: conclusive ? validUntil : null,
        verifiedBy: authed.id,
        approvedBy: conclusive ? authed.id : null,
        approvalStatus: conclusive ? "APPROVED" : "PENDING",
        idempotencyKey: parsed.data.idempotencyKey ?? null,
        correlationId,
      },
    });

    if (conclusive) {
      await tx.productAperdAvailability.update({
        where: { id: mapping.id },
        data: {
          availabilityStatus: nextStatus,
          currentVerificationId: createdVer.id,
          lastVerifiedAt: ctx.now,
          validUntil,
          nextReviewAt: validUntil
            ? new Date(validUntil.getTime() - 14 * 86_400_000)
            : null,
          publicationStatus: "PUBLISHED",
          updatedBy: authed.id,
        },
      });
      if (chosenSource) {
        await tx.productAperdSourceRef.update({
          where: { id: chosenSource.id },
          data: {
            reviewedBy: authed.id,
            reviewedAt: ctx.now,
          },
        });
      }
    }

    return createdVer;
  });

  await recordAuditLog({
    eventType: conclusive
      ? "APERD_MAPPING_VERIFIED"
      : "APERD_MAPPING_VERIFICATION_INCONCLUSIVE",
    moduleCode: "PB-27",
    actorUserId: authed.id,
    actorType: authed.role === "ADMIN" ? "ADMIN" : "REVIEWER",
    targetEntity: "product_aperd_availability",
    targetId: mapping.id,
    correlationId,
    metadata: {
      verificationId: ver.id,
      previousStatus: mapping.availabilityStatus,
      resultStatus: nextStatus,
      verificationResult: parsed.data.verificationResult,
      sourceRefId: chosenSource?.id ?? null,
    },
  });

  return {
    verificationId: ver.id,
    effectiveStatus: nextStatus,
    approvalStatus: ver.approvalStatus,
    idempotentHit: false,
  };
}

export async function markMappingOutdated(
  mappingId: string,
  rawBody: unknown,
  actor: ActorContext | null,
  override?: RuntimeContextOverride
): Promise<{ mappingId: string; effectiveStatus: AperdAvailabilityStatus }> {
  const authed = await assertReviewerOrAdmin(actor, "MARK_OUTDATED", mappingId);
  const parsed = markOutdatedSchema.safeParse(rawBody ?? {});
  if (!parsed.success) {
    throw new AperdAvailabilityError("VALIDATION_ERROR", "Catatan tidak valid.", 400);
  }
  const ctx = getRuntimeContext(override);
  await ensureDemoCatalogueDataSeeded(ctx);

  const mapping = await prisma.productAperdAvailability.findFirst({
    where: {
      id: mappingId,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
    },
    include: {
      verificationRecords: { orderBy: { verificationSequence: "desc" }, take: 1 },
    },
  });
  if (!mapping) {
    throw new AperdAvailabilityError("MAPPING_NOT_FOUND", "Mapping tidak ditemukan.", 404);
  }

  const nextSeq = (mapping.verificationRecords[0]?.verificationSequence ?? 0) + 1;
  const correlationId = crypto.randomUUID();

  await prisma.$transaction(async (tx) => {
    const ver = await tx.productAperdVerificationRecord.create({
      data: {
        availabilityId: mapping.id,
        verificationSequence: nextSeq,
        verificationType: "MANUAL_CORRECTION",
        verificationMethod: "MANUAL_REVIEW",
        previousStatus: mapping.availabilityStatus,
        resultStatus: "OUTDATED_NEEDS_UPDATE",
        verificationResult: "INCONCLUSIVE",
        reasonCode: parsed.data.reasonCode,
        reviewNotes:
          parsed.data.reviewNotes ?? "Ditandai perlu pembaruan oleh Reviewer.",
        retrievedAt: ctx.now,
        verifiedBy: authed.id,
        approvedBy: authed.id,
        approvalStatus: "APPROVED",
        correlationId,
      },
    });
    await tx.productAperdAvailability.update({
      where: { id: mapping.id },
      data: {
        availabilityStatus: "OUTDATED_NEEDS_UPDATE",
        currentVerificationId: ver.id,
        updatedBy: authed.id,
      },
    });
  });

  await recordAuditLog({
    eventType: "APERD_MAPPING_MARKED_OUTDATED",
    moduleCode: "PB-27",
    actorUserId: authed.id,
    actorType: authed.role === "ADMIN" ? "ADMIN" : "REVIEWER",
    targetEntity: "product_aperd_availability",
    targetId: mapping.id,
    correlationId,
    metadata: {
      previousStatus: mapping.availabilityStatus,
      reasonCode: parsed.data.reasonCode,
    },
  });

  return { mappingId: mapping.id, effectiveStatus: "OUTDATED_NEEDS_UPDATE" };
}

export async function publishProductAperdTermsVersion(
  mappingId: string,
  rawBody: unknown,
  actor: ActorContext | null,
  override?: RuntimeContextOverride
): Promise<AperdTermsSummaryDTO> {
  const authed = await assertOperatorOrAdmin(actor, "PUBLISH_TERMS", mappingId);
  const parsed = publishTermsVersionSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new AperdAvailabilityError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Payload ketentuan tidak valid.",
      400
    );
  }
  const ctx = getRuntimeContext(override);
  await ensureDemoCatalogueDataSeeded(ctx);

  const mapping = await prisma.productAperdAvailability.findFirst({
    where: {
      id: mappingId,
      environment: ctx.environment,
      dataMode: ctx.dataMode,
    },
    include: {
      termsVersions: { orderBy: { versionNumber: "desc" } },
      sourceRefs: true,
    },
  });
  if (!mapping) {
    throw new AperdAvailabilityError("MAPPING_NOT_FOUND", "Mapping tidak ditemukan.", 404);
  }

  if (parsed.data.sourceRefId) {
    const src = mapping.sourceRefs.find((s) => s.id === parsed.data.sourceRefId);
    if (!src) {
      throw new AperdAvailabilityError(
        "SOURCE_REF_MISMATCH",
        "Referensi sumber bukan milik pasangan produk–APERD ini.",
        400
      );
    }
  }

  const fingerprint = computeTermsFingerprint({
    initialMinimumAmount: parsed.data.initialMinimumAmount ?? null,
    subsequentMinimumAmount: parsed.data.subsequentMinimumAmount ?? null,
    currencyCode: parsed.data.currencyCode ?? null,
    minimumTermsStatus: parsed.data.minimumTermsStatus,
    feeComponents: parsed.data.feeComponents ?? null,
    feeTermsStatus: parsed.data.feeTermsStatus,
    aperdPaymentMethods: parsed.data.aperdPaymentMethods ?? null,
    paymentMethodsStatus: parsed.data.paymentMethodsStatus,
    termsNotes: parsed.data.termsNotes ?? null,
  });

  const duplicate = mapping.termsVersions.find(
    (t) =>
      t.termsFingerprint === fingerprint && t.publicationStatus === "PUBLISHED"
  );
  if (duplicate) {
    throw new AperdAvailabilityError(
      "TERMS_DUPLICATE",
      "Versi ketentuan yang identik sudah dipublikasikan.",
      409,
      { existingVersionNumber: duplicate.versionNumber }
    );
  }

  const nextVersion = (mapping.termsVersions[0]?.versionNumber ?? 0) + 1;
  const correlationId = crypto.randomUUID();

  const created = await prisma.$transaction(async (tx) => {
    // Versi lama tetap tersimpan utuh sebagai history (SUPERSEDED), tidak pernah dihapus/ditimpa
    await tx.productAperdTermsVersion.updateMany({
      where: {
        availabilityId: mapping.id,
        publicationStatus: "PUBLISHED",
      },
      data: { publicationStatus: "SUPERSEDED" },
    });

    const tv = await tx.productAperdTermsVersion.create({
      data: {
        availabilityId: mapping.id,
        versionNumber: nextVersion,
        initialMinimumAmount: parsed.data.initialMinimumAmount ?? null,
        subsequentMinimumAmount: parsed.data.subsequentMinimumAmount ?? null,
        currencyCode: parsed.data.currencyCode ?? null,
        minimumTermsStatus: parsed.data.minimumTermsStatus,
        feeComponents: (parsed.data.feeComponents ?? undefined) as
          | Prisma.InputJsonValue
          | undefined,
        feeTermsStatus: parsed.data.feeTermsStatus,
        aperdPaymentMethods: (parsed.data.aperdPaymentMethods ?? undefined) as
          | Prisma.InputJsonValue
          | undefined,
        paymentMethodsStatus: parsed.data.paymentMethodsStatus,
        termsNotes: parsed.data.termsNotes ?? null,
        sourceRefId: parsed.data.sourceRefId ?? null,
        termsFingerprint: fingerprint,
        publicationStatus: "PUBLISHED",
        validFrom: parseDateInput(parsed.data.validFrom, "validFrom") ?? ctx.now,
        validUntil: parseDateInput(parsed.data.validUntil, "validUntil"),
        dataAsOf: parseDateInput(parsed.data.dataAsOf, "dataAsOf"),
        retrievedAt: ctx.now,
        verifiedAt:
          authed.role === "REVIEWER" || authed.role === "ADMIN" ? ctx.now : null,
        createdBy: authed.id,
        reviewedBy:
          authed.role === "REVIEWER" || authed.role === "ADMIN"
            ? authed.id
            : null,
        publishedAt: ctx.now,
      },
    });

    await tx.productAperdAvailability.update({
      where: { id: mapping.id },
      data: {
        currentTermsVersionId: tv.id,
        updatedBy: authed.id,
      },
    });

    return tv;
  });

  await recordAuditLog({
    eventType: "APERD_TERMS_PUBLISHED",
    moduleCode: "PB-27",
    actorUserId: authed.id,
    actorType: authed.role === "ADMIN" ? "ADMIN" : "USER",
    targetEntity: "product_aperd_terms_versions",
    targetId: created.id,
    correlationId,
    metadata: {
      mappingId: mapping.id,
      versionNumber: nextVersion,
      termsFingerprint: fingerprint,
    },
  });

  return mapTermsSummary(created, ctx.now);
}

export async function revokeProductAperdSourceRef(
  sourceRefId: string,
  rawBody: unknown,
  actor: ActorContext | null,
  override?: RuntimeContextOverride
): Promise<AperdSourceSummaryDTO> {
  const authed = await assertReviewerOrAdmin(actor, "REVOKE_SOURCE_REF", sourceRefId);
  const parsed = revokeSourceRefSchema.safeParse(rawBody ?? {});
  if (!parsed.success) {
    throw new AperdAvailabilityError("VALIDATION_ERROR", "Alasan pencabutan tidak valid.", 400);
  }
  const ctx = getRuntimeContext(override);
  await ensureDemoCatalogueDataSeeded(ctx);

  const src = await prisma.productAperdSourceRef.findUnique({
    where: { id: sourceRefId },
    include: { availability: true },
  });
  if (!src || src.availability.environment !== ctx.environment) {
    throw new AperdAvailabilityError("SOURCE_NOT_FOUND", "Sumber tidak ditemukan.", 404);
  }

  const updated = await prisma.productAperdSourceRef.update({
    where: { id: src.id },
    data: {
      sourceStatus: "REVOKED",
      reviewedBy: authed.id,
      reviewedAt: ctx.now,
    },
  });

  await recordAuditLog({
    eventType: "APERD_SOURCE_REVOKED",
    moduleCode: "PB-27",
    actorUserId: authed.id,
    actorType: authed.role === "ADMIN" ? "ADMIN" : "REVIEWER",
    targetEntity: "product_aperd_source_refs",
    targetId: updated.id,
    metadata: {
      mappingId: src.availabilityId,
      reason: parsed.data.reason ?? "REVOKED_BY_REVIEWER",
    },
  });

  return mapSourceSummary(updated);
}

/**
 * DT-27 §9.7: Simulasi/stub refresh internal yang gagal TIDAK boleh memperpanjang valid_until.
 */
export async function refreshProductAperdAvailability(
  mappingId: string,
  simulateFailure: boolean,
  override?: RuntimeContextOverride
): Promise<{ ok: boolean; validUntil: string | null; reasonCode: string }> {
  const ctx = getRuntimeContext(override);
  await ensureDemoCatalogueDataSeeded(ctx);
  const mapping = await prisma.productAperdAvailability.findFirst({
    where: { id: mappingId, environment: ctx.environment },
    include: {
      verificationRecords: { orderBy: { verificationSequence: "desc" }, take: 1 },
    },
  });
  if (!mapping) {
    throw new AperdAvailabilityError("MAPPING_NOT_FOUND", "Mapping tidak ditemukan.", 404);
  }

  const nextSeq = (mapping.verificationRecords[0]?.verificationSequence ?? 0) + 1;
  if (simulateFailure) {
    await prisma.productAperdVerificationRecord.create({
      data: {
        availabilityId: mapping.id,
        verificationSequence: nextSeq,
        verificationType: "SCHEDULED_REFRESH",
        verificationMethod: "APPROVED_API" === "APPROVED_API" ? "OFFICIAL_API" : "OFFICIAL_API",
        previousStatus: mapping.availabilityStatus,
        resultStatus: mapping.availabilityStatus,
        verificationResult: "FAILED",
        reasonCode: "REFRESH_SOURCE_TIMEOUT",
        reviewNotes: "Refresh gagal; valid_until tidak diperpanjang.",
        retrievedAt: ctx.now,
        approvalStatus: "NOT_REQUIRED",
        correlationId: crypto.randomUUID(),
      },
    });
    return {
      ok: false,
      validUntil: mapping.validUntil ? mapping.validUntil.toISOString() : null,
      reasonCode: "REFRESH_SOURCE_TIMEOUT",
    };
  }

  return {
    ok: true,
    validUntil: mapping.validUntil ? mapping.validUntil.toISOString() : null,
    reasonCode: "REFRESH_NO_CHANGE",
  };
}
