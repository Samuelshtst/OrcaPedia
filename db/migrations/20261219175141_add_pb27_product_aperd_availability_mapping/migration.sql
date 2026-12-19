-- CreateTable
CREATE TABLE "product_aperd_availability" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "product_id" TEXT NOT NULL,
    "aperd_id" TEXT NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "data_mode" TEXT NOT NULL DEFAULT 'DEMO',
    "availability_status" TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "current_verification_id" TEXT,
    "current_terms_version_id" TEXT,
    "last_verified_at" DATETIME,
    "valid_until" DATETIME,
    "next_review_at" DATETIME,
    "publication_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "environment_key" TEXT NOT NULL DEFAULT 'DEFAULT',
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "product_aperd_availability_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "mutual_fund_products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_aperd_availability_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_aperd_availability_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "product_aperd_terms_versions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "availability_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "initial_minimum_amount" DECIMAL,
    "subsequent_minimum_amount" DECIMAL,
    "currency_code" TEXT,
    "minimum_terms_status" TEXT NOT NULL DEFAULT 'NOT_PROVIDED',
    "fee_components" JSONB,
    "fee_terms_status" TEXT NOT NULL DEFAULT 'NOT_PROVIDED',
    "aperd_payment_methods" JSONB,
    "payment_methods_status" TEXT NOT NULL DEFAULT 'NOT_PROVIDED',
    "terms_notes" TEXT,
    "source_ref_id" TEXT,
    "terms_fingerprint" TEXT NOT NULL,
    "publication_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "valid_from" DATETIME,
    "valid_until" DATETIME,
    "data_as_of" DATETIME,
    "retrieved_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verified_at" DATETIME,
    "created_by" TEXT,
    "reviewed_by" TEXT,
    "published_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "product_aperd_terms_versions_availability_id_fkey" FOREIGN KEY ("availability_id") REFERENCES "product_aperd_availability" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_aperd_terms_versions_source_ref_id_fkey" FOREIGN KEY ("source_ref_id") REFERENCES "product_aperd_source_refs" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "product_aperd_terms_versions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_aperd_terms_versions_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "product_aperd_verification_records" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "availability_id" TEXT NOT NULL,
    "verification_sequence" INTEGER NOT NULL,
    "verification_type" TEXT NOT NULL,
    "verification_method" TEXT NOT NULL,
    "previous_status" TEXT,
    "result_status" TEXT NOT NULL,
    "verification_result" TEXT NOT NULL,
    "reason_code" TEXT,
    "review_notes" TEXT,
    "primary_source_ref_id" TEXT,
    "data_as_of" DATETIME,
    "retrieved_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verified_at" DATETIME,
    "valid_until" DATETIME,
    "verified_by" TEXT,
    "approved_by" TEXT,
    "approval_status" TEXT NOT NULL DEFAULT 'PENDING',
    "idempotency_key" TEXT,
    "correlation_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "product_aperd_verification_records_availability_id_fkey" FOREIGN KEY ("availability_id") REFERENCES "product_aperd_availability" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_aperd_verification_records_primary_source_ref_id_fkey" FOREIGN KEY ("primary_source_ref_id") REFERENCES "product_aperd_source_refs" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "product_aperd_verification_records_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_aperd_verification_records_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "product_aperd_source_refs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "availability_id" TEXT NOT NULL,
    "source_type" TEXT NOT NULL,
    "source_name" TEXT NOT NULL,
    "source_url" TEXT,
    "source_reference" TEXT,
    "object_storage_ref" TEXT,
    "content_sha256" TEXT,
    "field_coverage" JSONB NOT NULL,
    "data_as_of" DATETIME,
    "retrieved_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_until" DATETIME,
    "source_status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "access_basis_ref" TEXT,
    "created_by" TEXT,
    "reviewed_by" TEXT,
    "reviewed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "product_aperd_source_refs_availability_id_fkey" FOREIGN KEY ("availability_id") REFERENCES "product_aperd_availability" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_aperd_source_refs_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_aperd_source_refs_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "idx_paa_prod_stat_pub_env" ON "product_aperd_availability"("product_id", "availability_status", "publication_status", "environment");

-- CreateIndex
CREATE INDEX "idx_paa_aperd_stat_pub_env" ON "product_aperd_availability"("aperd_id", "availability_status", "publication_status", "environment");

-- CreateIndex
CREATE INDEX "idx_paa_valid_stat" ON "product_aperd_availability"("valid_until", "availability_status");

-- CreateIndex
CREATE INDEX "idx_paa_review_pub" ON "product_aperd_availability"("next_review_at", "publication_status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_paa_prod_aperd_env" ON "product_aperd_availability"("product_id", "aperd_id", "environment");

-- CreateIndex
CREATE INDEX "idx_patv_avail_pub_eff" ON "product_aperd_terms_versions"("availability_id", "publication_status", "valid_from", "valid_until");

-- CreateIndex
CREATE INDEX "idx_patv_retrieved" ON "product_aperd_terms_versions"("retrieved_at");

-- CreateIndex
CREATE INDEX "idx_patv_valid_pub" ON "product_aperd_terms_versions"("valid_until", "publication_status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_patv_avail_ver" ON "product_aperd_terms_versions"("availability_id", "version_number");

-- CreateIndex
CREATE UNIQUE INDEX "uq_patv_avail_fp_pub" ON "product_aperd_terms_versions"("availability_id", "terms_fingerprint", "publication_status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_pavr_idem_key" ON "product_aperd_verification_records"("idempotency_key");

-- CreateIndex
CREATE INDEX "idx_pavr_avail_ver" ON "product_aperd_verification_records"("availability_id", "verified_at");

-- CreateIndex
CREATE INDEX "idx_pavr_res_created" ON "product_aperd_verification_records"("result_status", "created_at");

-- CreateIndex
CREATE INDEX "idx_pavr_app_created" ON "product_aperd_verification_records"("approval_status", "created_at");

-- CreateIndex
CREATE INDEX "idx_pavr_corr" ON "product_aperd_verification_records"("correlation_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_pavr_avail_seq" ON "product_aperd_verification_records"("availability_id", "verification_sequence");

-- CreateIndex
CREATE INDEX "idx_pasr_avail_stat_valid" ON "product_aperd_source_refs"("availability_id", "source_status", "valid_until");

-- CreateIndex
CREATE INDEX "idx_pasr_sha256" ON "product_aperd_source_refs"("content_sha256");

-- CreateIndex
CREATE INDEX "idx_pasr_type_ret" ON "product_aperd_source_refs"("source_type", "retrieved_at");
