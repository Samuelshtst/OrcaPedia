import type {
  CatalogueDataMode,
  CatalogueEnvironment,
  InvestmentManagerStatus,
  MutualFundCatalogueStatus,
  MutualFundCategoryCode,
  ProductDataSourceReviewStatus,
  ProductDataSourceType,
} from "@prisma/client";

export type CatalogueSortCode = "name_asc" | "name_desc" | "updated_desc";

export const CATEGORY_LABELS: Record<MutualFundCategoryCode, string> = {
  RDPU: "Reksa Dana Pasar Uang",
  RDPT: "Reksa Dana Pendapatan Tetap",
  RD_CAMPURAN: "Reksa Dana Campuran",
  RD_SAHAM: "Reksa Dana Saham",
};

export const CATEGORY_SHORT_LABELS: Record<MutualFundCategoryCode, string> = {
  RDPU: "RD Pasar Uang",
  RDPT: "RD Pendapatan Tetap",
  RD_CAMPURAN: "RD Campuran",
  RD_SAHAM: "RD Saham",
};

export const CATEGORY_ORDER: MutualFundCategoryCode[] = [
  "RDPU",
  "RDPT",
  "RD_CAMPURAN",
  "RD_SAHAM",
];

export const ALLOWED_PRODUCT_FIELD_COVERAGE = [
  "PRODUCT_NAME",
  "CATEGORY",
  "INVESTMENT_MANAGER",
  "EXTERNAL_CODE",
] as const;

export const ALLOWED_MANAGER_FIELD_COVERAGE = [
  "LEGAL_NAME",
  "DISPLAY_NAME",
  "OFFICIAL_WEBSITE",
  "EXTERNAL_CODE",
] as const;

export const MANDATORY_PRODUCT_SOURCE_FIELDS = [
  "PRODUCT_NAME",
  "CATEGORY",
  "INVESTMENT_MANAGER",
] as const;

export interface ProductProvenanceSummaryDTO {
  sourceId: string;
  sourceType: ProductDataSourceType;
  sourceName: string;
  sourceTitle: string | null;
  sourceReference: string | null;
  fieldCoverage: string[];
  dataAsOf: string | null;
  retrievedAt: string;
  verifiedAt: string | null;
  reviewStatus: ProductDataSourceReviewStatus;
  validUntil: string | null;
}

export interface CatalogueProductDTO {
  id: string;
  externalProductCode: string | null;
  productName: string;
  categoryCode: MutualFundCategoryCode;
  categoryLabel: string;
  categoryShortLabel: string;
  investmentManager: {
    id: string;
    displayName: string;
    legalName: string;
  };
  catalogueStatus: MutualFundCatalogueStatus;
  dataMode: CatalogueDataMode;
  environment: CatalogueEnvironment;
  publishedAt: string | null;
  updatedAt: string;
  sourceSummary: ProductProvenanceSummaryDTO;
}

export interface CatalogueCategoryFilterOptionDTO {
  code: MutualFundCategoryCode;
  label: string;
  shortLabel: string;
  count: number;
}

export interface CatalogueManagerFilterOptionDTO {
  id: string;
  displayName: string;
  productCount: number;
}

export interface CatalogueFilterOptionsDTO {
  environment: CatalogueEnvironment;
  dataMode: CatalogueDataMode;
  totalEligibleCount: number;
  categories: CatalogueCategoryFilterOptionDTO[];
  managers: CatalogueManagerFilterOptionDTO[];
}

export interface CatalogueListResponseDTO {
  environment: CatalogueEnvironment;
  dataMode: CatalogueDataMode;
  items: CatalogueProductDTO[];
  totalCount: number;
  pageSize: number;
  nextCursor: string | null;
  hasMore: boolean;
  appliedFilters: {
    category: MutualFundCategoryCode | null;
    investmentManagerId: string | null;
    keyword: string;
    sort: CatalogueSortCode;
  };
  sortMethodologyNote: string;
}

export interface ProductReferenceDTO {
  id: string;
  externalProductCode: string | null;
  sourceNamespace: string | null;
  productName: string;
  categoryCode: MutualFundCategoryCode;
  categoryLabel: string;
  catalogueStatus: MutualFundCatalogueStatus;
  dataMode: CatalogueDataMode;
  environment: CatalogueEnvironment;
  publishedAt: string | null;
  updatedAt: string;
  investmentManager: {
    id: string;
    legalName: string;
    displayName: string;
    officialWebsiteUrl: string | null;
    managerStatus: InvestmentManagerStatus;
    verifiedAt: string | null;
  };
  sources: ProductProvenanceSummaryDTO[];
}

export interface DuplicateCandidateDTO {
  id: string;
  name: string;
  reason: string;
}

export interface AdminUpsertManagerResultDTO {
  managerId: string;
  managerStatus: InvestmentManagerStatus;
  dataMode: CatalogueDataMode;
  environment: CatalogueEnvironment;
  duplicateCandidates: DuplicateCandidateDTO[];
}

export interface AdminUpsertProductResultDTO {
  productId: string;
  catalogueStatus: MutualFundCatalogueStatus;
  dataMode: CatalogueDataMode;
  environment: CatalogueEnvironment;
  duplicateCandidates: DuplicateCandidateDTO[];
}

export interface AdminPublishProductResultDTO {
  productId: string;
  catalogueStatus: MutualFundCatalogueStatus;
  publishedAt: string;
  verifiedSourceId: string;
}
