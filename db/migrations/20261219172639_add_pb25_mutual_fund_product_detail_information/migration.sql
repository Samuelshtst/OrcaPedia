-- CreateTable
CREATE TABLE "product_detail_versions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "product_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "bank_custodian_name" TEXT,
    "product_risk_label" TEXT,
    "risk_label_scheme" TEXT,
    "publication_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "data_mode" TEXT NOT NULL DEFAULT 'DEMO',
    "valid_from" DATETIME,
    "valid_until" DATETIME,
    "published_at" DATETIME,
    "created_by" TEXT,
    "reviewed_by" TEXT,
    "reviewed_at" DATETIME,
    "review_note" TEXT,
    "supersedes_version_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "product_detail_versions_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "mutual_fund_products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_detail_versions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_detail_versions_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_detail_versions_supersedes_version_id_fkey" FOREIGN KEY ("supersedes_version_id") REFERENCES "product_detail_versions" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "product_detail_source_refs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "product_detail_version_id" TEXT NOT NULL,
    "field_code" TEXT NOT NULL,
    "source_owner_domain" TEXT NOT NULL,
    "source_record_type" TEXT NOT NULL,
    "source_record_id" TEXT NOT NULL,
    "source_document_page" TEXT,
    "source_url_snapshot" TEXT,
    "source_label" TEXT NOT NULL,
    "data_as_of" DATETIME,
    "retrieved_at" DATETIME NOT NULL,
    "verified_at" DATETIME,
    "verification_status" TEXT NOT NULL DEFAULT 'PENDING',
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "primary_verified_key" TEXT,
    "notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "product_detail_source_refs_product_detail_version_id_fkey" FOREIGN KEY ("product_detail_version_id") REFERENCES "product_detail_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "idx_pdv_prod_mode_pub_valid" ON "product_detail_versions"("product_id", "data_mode", "publication_status", "valid_from", "valid_until");

-- CreateIndex
CREATE UNIQUE INDEX "uq_pdv_prod_ver_mode" ON "product_detail_versions"("product_id", "version_number", "data_mode");

-- CreateIndex
CREATE UNIQUE INDEX "uq_pdsr_primary_verified" ON "product_detail_source_refs"("primary_verified_key");

-- CreateIndex
CREATE INDEX "idx_pdsr_ver_field_status" ON "product_detail_source_refs"("product_detail_version_id", "field_code", "verification_status");

-- CreateIndex
CREATE INDEX "idx_pdsr_owner_type_id" ON "product_detail_source_refs"("source_owner_domain", "source_record_type", "source_record_id");
