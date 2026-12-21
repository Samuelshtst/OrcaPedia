import type {
  CatalogueDataMode,
  CatalogueEnvironment,
  MutualFundCategoryCode,
  Prisma,
  UserRole,
} from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { recordAuditLog } from "@/shared/lib/audit";
import { getCatalogueMode } from "@/shared/lib/env";
import { ensureDemoCatalogueDataSeeded } from "./demo-bootstrap";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  CATEGORY_SHORT_LABELS,
  MANDATORY_PRODUCT_SOURCE_FIELDS,
  type AdminPublishProductResultDTO,
  type AdminUpsertManagerResultDTO,
  type AdminUpsertProductResultDTO,
  type CatalogueFilterOptionsDTO,
  type CatalogueListResponseDTO,
  type CatalogueProductDTO,
  type CatalogueSortCode,
  type DuplicateCandidateDTO,
  type ProductProvenanceSummaryDTO,
  type ProductReferenceDTO,
} from "../types/catalogue";
import {
  archiveProductSchema,
  listCatalogueQuerySchema,
  publishProductSchema,
  upsertInvestmentManagerSchema,
  upsertMutualFundProductSchema,
} from "../schemas/catalogue";

export class CatalogueServiceError extends Error {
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
    this.name = "CatalogueServiceError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function normalizeSearchText(raw: string): string {
  return raw.toLowerCase().replace(/\s+/g, " ").trim();
}

export function resolveCatalogueRuntimeContext(): {
  environment: CatalogueEnvironment;
  dataMode: CatalogueDataMode;
} {
  const modeEnv = getCatalogueMode();
  if (modeEnv === "LIVE") {
    return { environment: "LIVE", dataMode: "LIVE" };
  }
  if (modeEnv === "SANDBOX") {
    return { environment: "SANDBOX", dataMode: "DEMO" };
  }
  return { environment: "DEMO", dataMode: "DEMO" };
}

export function validateSafeHttpsUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new CatalogueServiceError(
      "INVALID_SOURCE_URL",
      "Format URL sumber tidak valid.",
      400
    );
  }
  if (parsed.protocol !== "https:") {
    throw new CatalogueServiceError(
      "INVALID_SOURCE_URL_PROTOCOL",
      "URL sumber wajib menggunakan protokol HTTPS.",
      400
    );
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host.startsWith("169.254.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new CatalogueServiceError(
      "SSRF_BLOCKED_URL",
      "URL sumber mengarah ke host internal yang tidak diizinkan.",
      400
    );
  }
  return parsed.toString();
}

function parseFieldCoverage(raw: Prisma.JsonValue): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((x): x is string => typeof x === "string");
  }
  return [];
}

function coversMandatoryProductFields(coverage: string[]): boolean {
  const set = new Set(coverage);
  return MANDATORY_PRODUCT_SOURCE_FIELDS.every((field) => set.has(field));
}

function toProvenanceDTO(src: {
  id: string;
  sourceType: ProductProvenanceSummaryDTO["sourceType"];
  sourceName: string;
  sourceTitle: string | null;
  sourceReference: string | null;
  fieldCoverage: Prisma.JsonValue;
  dataAsOf: Date | null;
  retrievedAt: Date;
  verifiedAt: Date | null;
  reviewStatus: ProductProvenanceSummaryDTO["reviewStatus"];
  validUntil: Date | null;
}): ProductProvenanceSummaryDTO {
  return {
    sourceId: src.id,
    sourceType: src.sourceType,
    sourceName: src.sourceName,
    sourceTitle: src.sourceTitle,
    sourceReference: src.sourceReference,
    fieldCoverage: parseFieldCoverage(src.fieldCoverage),
    dataAsOf: src.dataAsOf ? src.dataAsOf.toISOString() : null,
    retrievedAt: src.retrievedAt.toISOString(),
    verifiedAt: src.verifiedAt ? src.verifiedAt.toISOString() : null,
    reviewStatus: src.reviewStatus,
    validUntil: src.validUntil ? src.validUntil.toISOString() : null,
  };
}

function buildEligibleProductWhere(
  environment: CatalogueEnvironment,
  dataMode: CatalogueDataMode,
  now: Date
): Prisma.MutualFundProductWhereInput {
  return {
    catalogueStatus: "PUBLISHED",
    environment,
    dataMode,
    investmentManager: {
      managerStatus: "ACTIVE",
      environment,
      dataMode,
    },
    dataSources: {
      some: {
        reviewStatus: "VERIFIED",
        environment,
        dataMode,
        OR: [{ validUntil: null }, { validUntil: { gt: now } }],
      },
    },
  };
}

function selectBestVerifiedSource<
  T extends {
    fieldCoverage: Prisma.JsonValue;
    dataAsOf: Date | null;
    verifiedAt: Date | null;
    retrievedAt: Date;
    reviewStatus: string;
    validUntil: Date | null;
  },
>(sources: T[], now: Date): T | null {
  const valid = sources.filter(
    (s) =>
      s.reviewStatus === "VERIFIED" &&
      (s.validUntil === null || s.validUntil > now) &&
      coversMandatoryProductFields(parseFieldCoverage(s.fieldCoverage))
  );
  if (valid.length === 0) return null;
  valid.sort((a, b) => {
    const aTime = (a.dataAsOf ?? a.verifiedAt ?? a.retrievedAt).getTime();
    const bTime = (b.dataAsOf ?? b.verifiedAt ?? b.retrievedAt).getTime();
    return bTime - aTime;
  });
  return valid[0];
}

function getSortMethodologyNote(sort: CatalogueSortCode): string {
  if (sort === "updated_desc") {
    return "Diurutkan berdasarkan tanggal pembaruan sumber data terbaru. Ini bukan peringkat kualitas, dan tidak dipengaruhi komisi atau sponsor.";
  }
  return "Diurutkan alfabetis berdasarkan nama produk. Ini bukan peringkat kualitas, dan tidak dipengaruhi komisi atau sponsor.";
}

/**
 * DT-24 §9.1 & §9.3: List & Search Mutual Fund Products (public read-only)
 */
export async function listMutualFundProducts(
  rawInput: Record<string, unknown>,
  overrideContext?: {
    environment: CatalogueEnvironment;
    dataMode: CatalogueDataMode;
  }
): Promise<CatalogueListResponseDTO> {
  const parsed = listCatalogueQuerySchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new CatalogueServiceError(
      "INVALID_CATALOGUE_QUERY",
      parsed.error.issues[0]?.message ?? "Parameter pencarian katalog tidak valid.",
      400
    );
  }

  const { category, investmentManagerId, keyword, sort, cursor, limit } = parsed.data;
  const ctx = overrideContext ?? resolveCatalogueRuntimeContext();
  await ensureDemoCatalogueDataSeeded(ctx);
  const now = new Date();
  const normalizedKeyword = normalizeSearchText(keyword);

  const where: Prisma.MutualFundProductWhereInput = {
    ...buildEligibleProductWhere(ctx.environment, ctx.dataMode, now),
    ...(category ? { categoryCode: category } : {}),
    ...(investmentManagerId ? { investmentManagerId } : {}),
    ...(normalizedKeyword
      ? {
          OR: [
            { normalizedName: { contains: normalizedKeyword } },
            {
              investmentManager: {
                normalizedName: { contains: normalizedKeyword },
              },
            },
          ],
        }
      : {}),
  };

  const rows = await prisma.mutualFundProduct.findMany({
    where,
    include: {
      investmentManager: {
        select: {
          id: true,
          displayName: true,
          legalName: true,
        },
      },
      dataSources: {
        where: {
          reviewStatus: "VERIFIED",
          environment: ctx.environment,
          dataMode: ctx.dataMode,
          OR: [{ validUntil: null }, { validUntil: { gt: now } }],
        },
      },
    },
  });

  // Pastikan hanya produk yang benar-benar memiliki source yang mencakup field wajib
  const eligible: Array<{
    dto: CatalogueProductDTO;
    sortDateMs: number;
  }> = [];

  for (const row of rows) {
    const bestSource = selectBestVerifiedSource(row.dataSources, now);
    if (!bestSource) continue;
    const sortDateMs = (
      bestSource.dataAsOf ??
      row.publishedAt ??
      row.updatedAt
    ).getTime();

    eligible.push({
      sortDateMs,
      dto: {
        id: row.id,
        externalProductCode: row.externalProductCode,
        productName: row.productName,
        categoryCode: row.categoryCode,
        categoryLabel: CATEGORY_LABELS[row.categoryCode],
        categoryShortLabel: CATEGORY_SHORT_LABELS[row.categoryCode],
        investmentManager: {
          id: row.investmentManager.id,
          displayName: row.investmentManager.displayName,
          legalName: row.investmentManager.legalName,
        },
        catalogueStatus: row.catalogueStatus,
        dataMode: row.dataMode,
        environment: row.environment,
        publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
        updatedAt: row.updatedAt.toISOString(),
        sourceSummary: toProvenanceDTO(bestSource),
      },
    });
  }

  // Sort deterministik dengan tie-breaker id ASC (DB-24-18 & DB-24-19)
  eligible.sort((a, b) => {
    let cmp = 0;
    if (sort === "name_asc") {
      cmp = a.dto.productName.localeCompare(b.dto.productName, "id");
    } else if (sort === "name_desc") {
      cmp = b.dto.productName.localeCompare(a.dto.productName, "id");
    } else {
      cmp = b.sortDateMs - a.sortDateMs;
    }
    return cmp !== 0 ? cmp : a.dto.id.localeCompare(b.dto.id);
  });

  const totalCount = eligible.length;
  let offset = 0;
  if (cursor) {
    const parsedOffset = Number.parseInt(cursor, 10);
    if (Number.isNaN(parsedOffset) || parsedOffset < 0) {
      throw new CatalogueServiceError(
        "INVALID_CURSOR",
        "Cursor pagination tidak valid.",
        400
      );
    }
    offset = parsedOffset;
  }

  const sliced = eligible.slice(offset, offset + limit).map((e) => e.dto);
  const nextOffset = offset + sliced.length;
  const hasMore = nextOffset < totalCount;

  return {
    environment: ctx.environment,
    dataMode: ctx.dataMode,
    items: sliced,
    totalCount,
    pageSize: limit,
    nextCursor: hasMore ? String(nextOffset) : null,
    hasMore,
    appliedFilters: {
      category: category ?? null,
      investmentManagerId: investmentManagerId ?? null,
      keyword,
      sort,
    },
    sortMethodologyNote: getSortMethodologyNote(sort),
  };
}

/**
 * DT-24 §9.2: Get Catalogue Filters (kategori + count + hanya MI eligible)
 */
export async function getMutualFundProductCatalogueFilters(
  category?: MutualFundCategoryCode,
  overrideContext?: {
    environment: CatalogueEnvironment;
    dataMode: CatalogueDataMode;
  }
): Promise<CatalogueFilterOptionsDTO> {
  const ctx = overrideContext ?? resolveCatalogueRuntimeContext();
  await ensureDemoCatalogueDataSeeded(ctx);
  const now = new Date();

  const rows = await prisma.mutualFundProduct.findMany({
    where: buildEligibleProductWhere(ctx.environment, ctx.dataMode, now),
    include: {
      investmentManager: {
        select: { id: true, displayName: true },
      },
      dataSources: {
        where: {
          reviewStatus: "VERIFIED",
          environment: ctx.environment,
          dataMode: ctx.dataMode,
          OR: [{ validUntil: null }, { validUntil: { gt: now } }],
        },
      },
    },
  });

  const eligibleRows = rows.filter(
    (r) => selectBestVerifiedSource(r.dataSources, now) !== null
  );

  const countByCat: Record<MutualFundCategoryCode, number> = {
    RDPU: 0,
    RDPT: 0,
    RD_CAMPURAN: 0,
    RD_SAHAM: 0,
  };

  const managerMap = new Map<
    string,
    { id: string; displayName: string; productCount: number }
  >();

  for (const row of eligibleRows) {
    countByCat[row.categoryCode] += 1;
    if (!category || row.categoryCode === category) {
      const existing = managerMap.get(row.investmentManager.id);
      if (existing) {
        existing.productCount += 1;
      } else {
        managerMap.set(row.investmentManager.id, {
          id: row.investmentManager.id,
          displayName: row.investmentManager.displayName,
          productCount: 1,
        });
      }
    }
  }

  const managers = Array.from(managerMap.values()).sort((a, b) =>
    a.displayName.localeCompare(b.displayName, "id")
  );

  return {
    environment: ctx.environment,
    dataMode: ctx.dataMode,
    totalEligibleCount: eligibleRows.length,
    categories: CATEGORY_ORDER.map((code) => ({
      code,
      label: CATEGORY_LABELS[code],
      shortLabel: CATEGORY_SHORT_LABELS[code],
      count: countByCat[code],
    })),
    managers,
  };
}

/**
 * DT-24 §9.4: Get Canonical Product Reference (read-only contract untuk PB-25/26/27/22/23)
 * Memvalidasi ulang visibilitas produk (EF-14).
 */
export async function getMutualFundProductReference(
  productId: string,
  overrideContext?: {
    environment: CatalogueEnvironment;
    dataMode: CatalogueDataMode;
  }
): Promise<ProductReferenceDTO> {
  if (!productId || !productId.trim()) {
    throw new CatalogueServiceError(
      "INVALID_PRODUCT_ID",
      "Canonical product ID wajib diisi.",
      400
    );
  }

  const ctx = overrideContext ?? resolveCatalogueRuntimeContext();
  await ensureDemoCatalogueDataSeeded(ctx);
  const now = new Date();

  const product = await prisma.mutualFundProduct.findUnique({
    where: { id: productId },
    include: {
      investmentManager: true,
      dataSources: {
        where: {
          reviewStatus: "VERIFIED",
          environment: ctx.environment,
          dataMode: ctx.dataMode,
          OR: [{ validUntil: null }, { validUntil: { gt: now } }],
        },
        orderBy: { retrievedAt: "desc" },
      },
    },
  });

  if (
    !product ||
    product.environment !== ctx.environment ||
    product.dataMode !== ctx.dataMode ||
    product.catalogueStatus !== "PUBLISHED" ||
    product.investmentManager.managerStatus !== "ACTIVE"
  ) {
    throw new CatalogueServiceError(
      "PRODUCT_UNAVAILABLE",
      "Produk ini sudah tidak ditampilkan di katalog.",
      404
    );
  }

  const bestSource = selectBestVerifiedSource(product.dataSources, now);
  if (!bestSource) {
    throw new CatalogueServiceError(
      "PRODUCT_SOURCE_EXPIRED",
      "Sumber data produk ini sedang ditinjau ulang sehingga belum dapat ditampilkan.",
      404
    );
  }

  return {
    id: product.id,
    externalProductCode: product.externalProductCode,
    sourceNamespace: product.sourceNamespace,
    productName: product.productName,
    categoryCode: product.categoryCode,
    categoryLabel: CATEGORY_LABELS[product.categoryCode],
    catalogueStatus: product.catalogueStatus,
    dataMode: product.dataMode,
    environment: product.environment,
    publishedAt: product.publishedAt ? product.publishedAt.toISOString() : null,
    updatedAt: product.updatedAt.toISOString(),
    investmentManager: {
      id: product.investmentManager.id,
      legalName: product.investmentManager.legalName,
      displayName: product.investmentManager.displayName,
      officialWebsiteUrl: product.investmentManager.officialWebsiteUrl,
      managerStatus: product.investmentManager.managerStatus,
      verifiedAt: product.investmentManager.verifiedAt
        ? product.investmentManager.verifiedAt.toISOString()
        : null,
    },
    sources: product.dataSources.map(toProvenanceDTO),
  };
}

function assertAdminRole(
  actor: { id: string; role: UserRole } | null,
  allowedRoles: UserRole[],
  actionName: string
): { id: string; role: UserRole } {
  if (!actor || !allowedRoles.includes(actor.role)) {
    throw new CatalogueServiceError(
      "CATALOGUE_PERMISSION_DENIED",
      `Anda tidak memiliki izin untuk menjalankan aksi ${actionName}.`,
      403
    );
  }
  return actor;
}

/**
 * DT-24 §9.5 (MI): Create or Update Investment Manager + Source Provenance
 */
export async function createOrUpdateInvestmentManager(
  rawPayload: unknown,
  actor: { id: string; role: UserRole } | null
): Promise<AdminUpsertManagerResultDTO> {
  let authorized: { id: string; role: UserRole };
  try {
    authorized = assertAdminRole(
      actor,
      ["ADMIN", "CONTENT_MANAGER"],
      "createOrUpdateInvestmentManager"
    );
  } catch (err) {
    await recordAuditLog({
      eventType: "CATALOGUE_MANAGER_WRITE_DENIED",
      moduleCode: "PB-24",
      actorUserId: actor?.id ?? null,
      actorType: "USER",
      targetEntity: "investment_managers",
      result: "BLOCKED",
    });
    throw err;
  }

  const parsed = upsertInvestmentManagerSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new CatalogueServiceError(
      "INVALID_MANAGER_PAYLOAD",
      parsed.error.issues[0]?.message ?? "Payload Manajer Investasi tidak valid.",
      400
    );
  }

  const data = parsed.data;
  const safeWebsite = validateSafeHttpsUrl(data.officialWebsiteUrl);
  const safeSourceUrl = validateSafeHttpsUrl(data.source.sourceUrl);
  const normalizedName = normalizeSearchText(data.displayName);

  // Cek konflik kode eksternal pada namespace yang sama (DB-24-02)
  if (data.externalManagerCode && data.sourceNamespace) {
    const conflict = await prisma.investmentManager.findUnique({
      where: {
        sourceNamespace_externalManagerCode_environment_dataMode: {
          sourceNamespace: data.sourceNamespace,
          externalManagerCode: data.externalManagerCode,
          environment: data.environment,
          dataMode: data.dataMode,
        },
      },
    });
    if (conflict && conflict.id !== data.id) {
      throw new CatalogueServiceError(
        "DUPLICATE_EXTERNAL_MANAGER_CODE",
        "Kode eksternal Manajer Investasi sudah digunakan pada namespace yang sama.",
        409,
        { existingManagerId: conflict.id }
      );
    }
  }

  // Deteksi duplicate candidate berbasis normalizedName (tidak auto-merge)
  const candidates = await prisma.investmentManager.findMany({
    where: {
      normalizedName,
      environment: data.environment,
      dataMode: data.dataMode,
      ...(data.id ? { id: { not: data.id } } : {}),
    },
    select: { id: true, displayName: true },
    take: 5,
  });

  const duplicateCandidates: DuplicateCandidateDTO[] = candidates.map((c) => ({
    id: c.id,
    name: c.displayName,
    reason: "Nama tampilan ternormalisasi sama pada environment dan mode yang sama.",
  }));

  const now = new Date();
  const isVerifiedSource = data.source.reviewStatus === "VERIFIED";

  const manager = await prisma.$transaction(async (tx) => {
    const saved = data.id
      ? await tx.investmentManager.update({
          where: { id: data.id },
          data: {
            externalManagerCode: data.externalManagerCode ?? null,
            sourceNamespace: data.sourceNamespace ?? null,
            legalName: data.legalName,
            displayName: data.displayName,
            normalizedName,
            officialWebsiteUrl: safeWebsite,
            ...(data.managerStatus ? { managerStatus: data.managerStatus } : {}),
            ...(data.managerStatus === "ACTIVE" && isVerifiedSource
              ? { verifiedAt: now }
              : {}),
          },
        })
      : await tx.investmentManager.create({
          data: {
            externalManagerCode: data.externalManagerCode ?? null,
            sourceNamespace: data.sourceNamespace ?? null,
            legalName: data.legalName,
            displayName: data.displayName,
            normalizedName,
            officialWebsiteUrl: safeWebsite,
            managerStatus: data.managerStatus ?? "DRAFT",
            dataMode: data.dataMode,
            environment: data.environment,
            verifiedAt:
              data.managerStatus === "ACTIVE" && isVerifiedSource ? now : null,
          },
        });

    // XOR: investmentManagerId terisi, productId = null
    await tx.productDataSource.create({
      data: {
        investmentManagerId: saved.id,
        productId: null,
        sourceType: data.source.sourceType,
        sourceName: data.source.sourceName,
        sourceTitle: data.source.sourceTitle ?? null,
        sourceUrl: safeSourceUrl,
        sourceReference: data.source.sourceReference ?? null,
        fieldCoverage: data.source.fieldCoverage,
        dataAsOf: data.source.dataAsOf ? new Date(data.source.dataAsOf) : null,
        retrievedAt: now,
        verifiedAt: isVerifiedSource ? now : null,
        verifiedByUserId: isVerifiedSource ? authorized.id : null,
        reviewStatus: data.source.reviewStatus,
        validUntil: data.source.validUntil
          ? new Date(data.source.validUntil)
          : null,
        dataMode: data.dataMode,
        environment: data.environment,
        reviewNotes: data.source.reviewNotes ?? null,
      },
    });

    return saved;
  });

  await recordAuditLog({
    eventType: data.id ? "CATALOGUE_MANAGER_UPDATED" : "CATALOGUE_MANAGER_CREATED",
    moduleCode: "PB-24",
    actorUserId: authorized.id,
    actorType: authorized.role === "ADMIN" ? "ADMIN" : "USER",
    targetEntity: "investment_managers",
    targetId: manager.id,
    result: "SUCCESS",
    metadata: {
      managerStatus: manager.managerStatus,
      environment: manager.environment,
      dataMode: manager.dataMode,
      duplicateCandidateCount: duplicateCandidates.length,
    },
  });

  return {
    managerId: manager.id,
    managerStatus: manager.managerStatus,
    dataMode: manager.dataMode,
    environment: manager.environment,
    duplicateCandidates,
  };
}

/**
 * DT-24 §9.5 (Produk): Create or Update Mutual Fund Product (canonical UUID immutable)
 */
export async function createOrUpdateMutualFundProduct(
  rawPayload: unknown,
  actor: { id: string; role: UserRole } | null
): Promise<AdminUpsertProductResultDTO> {
  let authorized: { id: string; role: UserRole };
  try {
    authorized = assertAdminRole(
      actor,
      ["ADMIN", "CONTENT_MANAGER"],
      "createOrUpdateMutualFundProduct"
    );
  } catch (err) {
    await recordAuditLog({
      eventType: "CATALOGUE_PRODUCT_WRITE_DENIED",
      moduleCode: "PB-24",
      actorUserId: actor?.id ?? null,
      actorType: "USER",
      targetEntity: "mutual_fund_products",
      result: "BLOCKED",
    });
    throw err;
  }

  const parsed = upsertMutualFundProductSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new CatalogueServiceError(
      "INVALID_PRODUCT_PAYLOAD",
      parsed.error.issues[0]?.message ?? "Payload produk reksa dana tidak valid.",
      400
    );
  }

  const data = parsed.data;
  const normalizedName = normalizeSearchText(data.productName);

  // Validasi FK MI harus ada & environment/dataMode konsisten (DB-24-05)
  const manager = await prisma.investmentManager.findUnique({
    where: { id: data.investmentManagerId },
  });
  if (!manager) {
    throw new CatalogueServiceError(
      "INVESTMENT_MANAGER_NOT_FOUND",
      "Manajer Investasi yang dirujuk tidak ditemukan.",
      404
    );
  }
  if (
    manager.environment !== data.environment ||
    manager.dataMode !== data.dataMode
  ) {
    throw new CatalogueServiceError(
      "ENVIRONMENT_MISMATCH",
      "Environment atau data mode produk harus selaras dengan Manajer Investasi.",
      400
    );
  }

  // Cek konflik kode eksternal pada namespace sama (DB-24-06)
  if (data.externalProductCode && data.sourceNamespace) {
    const conflict = await prisma.mutualFundProduct.findUnique({
      where: {
        sourceNamespace_externalProductCode_environment_dataMode: {
          sourceNamespace: data.sourceNamespace,
          externalProductCode: data.externalProductCode,
          environment: data.environment,
          dataMode: data.dataMode,
        },
      },
    });
    if (conflict && conflict.id !== data.id) {
      throw new CatalogueServiceError(
        "DUPLICATE_EXTERNAL_PRODUCT_CODE",
        "Kode eksternal produk sudah digunakan pada namespace yang sama.",
        409,
        { existingProductId: conflict.id }
      );
    }
  }

  // Duplicate candidate detection: normalizedName + MI (DB-24-07, no auto-merge)
  const sameNameRows = await prisma.mutualFundProduct.findMany({
    where: {
      normalizedName,
      investmentManagerId: data.investmentManagerId,
      environment: data.environment,
      dataMode: data.dataMode,
      ...(data.id ? { id: { not: data.id } } : {}),
    },
    select: { id: true, productName: true },
    take: 5,
  });

  const duplicateCandidates: DuplicateCandidateDTO[] = sameNameRows.map((c) => ({
    id: c.id,
    name: c.productName,
    reason: "Nama produk ternormalisasi dan Manajer Investasi sama — perlu tinjauan manual.",
  }));

  const safeSourceUrl = data.source
    ? validateSafeHttpsUrl(data.source.sourceUrl)
    : null;
  const now = new Date();

  const product = await prisma.$transaction(async (tx) => {
    const saved = data.id
      ? await tx.mutualFundProduct.update({
          where: { id: data.id },
          data: {
            externalProductCode: data.externalProductCode ?? null,
            sourceNamespace: data.sourceNamespace ?? null,
            productName: data.productName,
            normalizedName,
            categoryCode: data.categoryCode,
            investmentManagerId: data.investmentManagerId,
          },
        })
      : await tx.mutualFundProduct.create({
          data: {
            externalProductCode: data.externalProductCode ?? null,
            sourceNamespace: data.sourceNamespace ?? null,
            productName: data.productName,
            normalizedName,
            categoryCode: data.categoryCode,
            investmentManagerId: data.investmentManagerId,
            catalogueStatus: "DRAFT",
            dataMode: data.dataMode,
            environment: data.environment,
          },
        });

    if (data.source) {
      const isVerified = data.source.reviewStatus === "VERIFIED";
      // XOR: productId terisi, investmentManagerId = null
      await tx.productDataSource.create({
        data: {
          productId: saved.id,
          investmentManagerId: null,
          sourceType: data.source.sourceType,
          sourceName: data.source.sourceName,
          sourceTitle: data.source.sourceTitle ?? null,
          sourceUrl: safeSourceUrl,
          sourceReference: data.source.sourceReference ?? null,
          fieldCoverage: data.source.fieldCoverage,
          dataAsOf: data.source.dataAsOf ? new Date(data.source.dataAsOf) : null,
          retrievedAt: now,
          verifiedAt: isVerified ? now : null,
          verifiedByUserId: isVerified ? authorized.id : null,
          reviewStatus: data.source.reviewStatus,
          validUntil: data.source.validUntil
            ? new Date(data.source.validUntil)
            : null,
          dataMode: data.dataMode,
          environment: data.environment,
          reviewNotes: data.source.reviewNotes ?? null,
        },
      });
    }

    return saved;
  });

  await recordAuditLog({
    eventType: data.id ? "CATALOGUE_PRODUCT_UPDATED" : "CATALOGUE_PRODUCT_CREATED",
    moduleCode: "PB-24",
    actorUserId: authorized.id,
    actorType: authorized.role === "ADMIN" ? "ADMIN" : "USER",
    targetEntity: "mutual_fund_products",
    targetId: product.id,
    result: "SUCCESS",
    metadata: {
      categoryCode: product.categoryCode,
      catalogueStatus: product.catalogueStatus,
      environment: product.environment,
      dataMode: product.dataMode,
      duplicateCandidateCount: duplicateCandidates.length,
    },
  });

  return {
    productId: product.id,
    catalogueStatus: product.catalogueStatus,
    dataMode: product.dataMode,
    environment: product.environment,
    duplicateCandidates,
  };
}

/**
 * DT-24 §9.6: Publish Mutual Fund Product (validasi MI aktif + source VERIFIED & belum expired)
 */
export async function publishMutualFundProduct(
  productId: string,
  rawPayload: unknown,
  actor: { id: string; role: UserRole } | null
): Promise<AdminPublishProductResultDTO> {
  let authorized: { id: string; role: UserRole };
  try {
    authorized = assertAdminRole(
      actor,
      ["ADMIN", "REVIEWER"],
      "publishMutualFundProduct"
    );
  } catch (err) {
    await recordAuditLog({
      eventType: "CATALOGUE_PRODUCT_PUBLISH_DENIED",
      moduleCode: "PB-24",
      actorUserId: actor?.id ?? null,
      actorType: "USER",
      targetEntity: "mutual_fund_products",
      targetId: productId,
      result: "BLOCKED",
    });
    throw err;
  }

  const parsed = publishProductSchema.safeParse(rawPayload ?? {});
  if (!parsed.success) {
    throw new CatalogueServiceError(
      "INVALID_PUBLISH_PAYLOAD",
      parsed.error.issues[0]?.message ?? "Payload publikasi tidak valid.",
      400
    );
  }

  const now = new Date();
  const product = await prisma.mutualFundProduct.findUnique({
    where: { id: productId },
    include: {
      investmentManager: true,
      dataSources: true,
    },
  });

  if (!product) {
    throw new CatalogueServiceError(
      "PRODUCT_NOT_FOUND",
      "Produk reksa dana tidak ditemukan.",
      404
    );
  }

  if (product.catalogueStatus === "ARCHIVED") {
    throw new CatalogueServiceError(
      "ARCHIVED_PRODUCT_TERMINAL",
      "Produk berstatus ARCHIVED bersifat terminal pada baseline dan tidak dapat dipublikasikan langsung.",
      409
    );
  }

  if (product.investmentManager.managerStatus !== "ACTIVE") {
    throw new CatalogueServiceError(
      "MANAGER_NOT_ACTIVE",
      "Manajer Investasi harus berstatus ACTIVE sebelum produk dapat dipublikasikan.",
      422
    );
  }

  const matchingSources = parsed.data.sourceId
    ? product.dataSources.filter((s) => s.id === parsed.data.sourceId)
    : product.dataSources;

  const validSource = selectBestVerifiedSource(
    matchingSources.filter(
      (s) =>
        s.environment === product.environment && s.dataMode === product.dataMode
    ),
    now
  );

  if (!validSource) {
    throw new CatalogueServiceError(
      "MISSING_VERIFIED_SOURCE",
      "Publikasi diblokir: produk wajib memiliki sumber data berstatus VERIFIED yang belum kedaluwarsa dan mencakup nama, kategori, serta Manajer Investasi.",
      422
    );
  }

  const updated = await prisma.mutualFundProduct.update({
    where: { id: product.id },
    data: {
      catalogueStatus: "PUBLISHED",
      publishedAt: now,
    },
  });

  await recordAuditLog({
    eventType: "CATALOGUE_PRODUCT_PUBLISHED",
    moduleCode: "PB-24",
    actorUserId: authorized.id,
    actorType: authorized.role === "ADMIN" ? "ADMIN" : "REVIEWER",
    targetEntity: "mutual_fund_products",
    targetId: updated.id,
    result: "SUCCESS",
    metadata: {
      verifiedSourceId: validSource.id,
      environment: updated.environment,
      dataMode: updated.dataMode,
      reviewNotes: parsed.data.reviewNotes ?? null,
    },
  });

  return {
    productId: updated.id,
    catalogueStatus: updated.catalogueStatus,
    publishedAt: updated.publishedAt!.toISOString(),
    verifiedSourceId: validSource.id,
  };
}

/**
 * DT-24 §5.2 & §11: Archive Mutual Fund Product (no hard delete)
 */
export async function archiveMutualFundProduct(
  productId: string,
  rawPayload: unknown,
  actor: { id: string; role: UserRole } | null
): Promise<{ productId: string; catalogueStatus: "ARCHIVED"; archivedAt: string }> {
  let authorized: { id: string; role: UserRole };
  try {
    authorized = assertAdminRole(
      actor,
      ["ADMIN", "REVIEWER"],
      "archiveMutualFundProduct"
    );
  } catch (err) {
    await recordAuditLog({
      eventType: "CATALOGUE_PRODUCT_ARCHIVE_DENIED",
      moduleCode: "PB-24",
      actorUserId: actor?.id ?? null,
      actorType: "USER",
      targetEntity: "mutual_fund_products",
      targetId: productId,
      result: "BLOCKED",
    });
    throw err;
  }

  const parsed = archiveProductSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new CatalogueServiceError(
      "INVALID_ARCHIVE_PAYLOAD",
      parsed.error.issues[0]?.message ?? "Alasan pengarsipan wajib diisi.",
      400
    );
  }

  const existing = await prisma.mutualFundProduct.findUnique({
    where: { id: productId },
  });
  if (!existing) {
    throw new CatalogueServiceError(
      "PRODUCT_NOT_FOUND",
      "Produk reksa dana tidak ditemukan.",
      404
    );
  }

  const now = new Date();
  const archived = await prisma.mutualFundProduct.update({
    where: { id: productId },
    data: {
      catalogueStatus: "ARCHIVED",
      archivedAt: now,
    },
  });

  await recordAuditLog({
    eventType: "CATALOGUE_PRODUCT_ARCHIVED",
    moduleCode: "PB-24",
    actorUserId: authorized.id,
    actorType: authorized.role === "ADMIN" ? "ADMIN" : "REVIEWER",
    targetEntity: "mutual_fund_products",
    targetId: archived.id,
    result: "SUCCESS",
    metadata: {
      previousStatus: existing.catalogueStatus,
      reason: parsed.data.reason,
    },
  });

  return {
    productId: archived.id,
    catalogueStatus: "ARCHIVED",
    archivedAt: now.toISOString(),
  };
}
