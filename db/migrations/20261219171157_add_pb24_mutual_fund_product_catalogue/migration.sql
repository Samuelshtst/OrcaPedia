-- CreateTable
CREATE TABLE "investment_managers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "external_manager_code" TEXT,
    "source_namespace" TEXT,
    "legal_name" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "official_website_url" TEXT,
    "manager_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "data_mode" TEXT NOT NULL DEFAULT 'DEMO',
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "verified_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "mutual_fund_products" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "external_product_code" TEXT,
    "source_namespace" TEXT,
    "product_name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "category_code" TEXT NOT NULL,
    "investment_manager_id" TEXT NOT NULL,
    "catalogue_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "data_mode" TEXT NOT NULL DEFAULT 'DEMO',
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "published_at" DATETIME,
    "archived_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "mutual_fund_products_investment_manager_id_fkey" FOREIGN KEY ("investment_manager_id") REFERENCES "investment_managers" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "product_data_sources" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "product_id" TEXT,
    "investment_manager_id" TEXT,
    "source_type" TEXT NOT NULL,
    "source_name" TEXT NOT NULL,
    "source_title" TEXT,
    "source_url" TEXT,
    "source_reference" TEXT,
    "field_coverage" JSONB NOT NULL,
    "data_as_of" DATETIME,
    "retrieved_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verified_at" DATETIME,
    "verified_by_user_id" TEXT,
    "review_status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    "valid_until" DATETIME,
    "data_mode" TEXT NOT NULL DEFAULT 'DEMO',
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "review_notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "product_data_sources_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "mutual_fund_products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_data_sources_investment_manager_id_fkey" FOREIGN KEY ("investment_manager_id") REFERENCES "investment_managers" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_data_sources_verified_by_user_id_fkey" FOREIGN KEY ("verified_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "idx_im_norm_name" ON "investment_managers"("normalized_name");

-- CreateIndex
CREATE INDEX "idx_im_status_env_mode" ON "investment_managers"("manager_status", "environment", "data_mode");

-- CreateIndex
CREATE UNIQUE INDEX "uq_im_ns_code_env_mode" ON "investment_managers"("source_namespace", "external_manager_code", "environment", "data_mode");

-- CreateIndex
CREATE INDEX "idx_mfp_cat_stat_env_mode" ON "mutual_fund_products"("category_code", "catalogue_status", "environment", "data_mode");

-- CreateIndex
CREATE INDEX "idx_mfp_mi_stat_env_mode" ON "mutual_fund_products"("investment_manager_id", "catalogue_status", "environment", "data_mode");

-- CreateIndex
CREATE INDEX "idx_mfp_norm_name" ON "mutual_fund_products"("normalized_name");

-- CreateIndex
CREATE INDEX "idx_mfp_updated_id" ON "mutual_fund_products"("updated_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_mfp_ns_code_env_mode" ON "mutual_fund_products"("source_namespace", "external_product_code", "environment", "data_mode");

-- CreateIndex
CREATE INDEX "idx_pds_prod_rev_valid" ON "product_data_sources"("product_id", "review_status", "valid_until");

-- CreateIndex
CREATE INDEX "idx_pds_mi_rev_valid" ON "product_data_sources"("investment_manager_id", "review_status", "valid_until");

-- CreateIndex
CREATE INDEX "idx_pds_src_ref" ON "product_data_sources"("source_reference");
