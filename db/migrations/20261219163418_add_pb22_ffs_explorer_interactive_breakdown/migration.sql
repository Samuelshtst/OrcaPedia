-- CreateTable
CREATE TABLE "ffs_source_documents" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "product_id" TEXT NOT NULL,
    "source_type" TEXT NOT NULL,
    "source_name" TEXT NOT NULL,
    "document_title" TEXT NOT NULL,
    "source_url" TEXT,
    "storage_object_key" TEXT,
    "mime_type" TEXT,
    "file_size_bytes" BIGINT,
    "file_sha256" TEXT,
    "reporting_period_start" DATETIME,
    "reporting_period_end" DATETIME,
    "document_published_at" DATETIME,
    "collected_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "document_status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "created_by" TEXT,
    "reviewed_by" TEXT,
    "reviewed_at" DATETIME,
    "review_note" TEXT,
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "ffs_source_documents_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_source_documents_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ffs_snapshots" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "snapshot_code" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "source_document_id" TEXT NOT NULL,
    "snapshot_version" INTEGER NOT NULL DEFAULT 1,
    "data_as_of" DATETIME NOT NULL,
    "reporting_period_label" TEXT,
    "reporting_period_start" DATETIME,
    "reporting_period_end" DATETIME,
    "ingested_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "published_at" DATETIME,
    "snapshot_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "quality_status" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "supersedes_snapshot_id" TEXT,
    "created_by" TEXT,
    "approved_by" TEXT,
    "approved_at" DATETIME,
    "validation_summary" JSONB,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "ffs_snapshots_source_document_id_fkey" FOREIGN KEY ("source_document_id") REFERENCES "ffs_source_documents" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_snapshots_supersedes_snapshot_id_fkey" FOREIGN KEY ("supersedes_snapshot_id") REFERENCES "ffs_snapshots" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ffs_snapshots_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_snapshots_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ffs_metric_values" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "snapshot_id" TEXT NOT NULL,
    "metric_code" TEXT NOT NULL,
    "value_numeric" DECIMAL,
    "value_text" TEXT,
    "unit_code" TEXT,
    "currency_code" TEXT,
    "period_label" TEXT,
    "component_status" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "source_page_number" INTEGER,
    "source_note" TEXT,
    "display_order" INTEGER,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ffs_metric_values_snapshot_id_fkey" FOREIGN KEY ("snapshot_id") REFERENCES "ffs_snapshots" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ffs_asset_allocations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "snapshot_id" TEXT NOT NULL,
    "category_code" TEXT NOT NULL,
    "category_label_source" TEXT NOT NULL,
    "weight_percentage" DECIMAL,
    "market_value_amount" DECIMAL,
    "currency_code" TEXT,
    "source_page_number" INTEGER,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ffs_asset_allocations_snapshot_id_fkey" FOREIGN KEY ("snapshot_id") REFERENCES "ffs_snapshots" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ffs_top_holdings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "snapshot_id" TEXT NOT NULL,
    "rank_position" INTEGER NOT NULL,
    "holding_name" TEXT NOT NULL,
    "instrument_identifier" TEXT,
    "holding_type" TEXT,
    "portfolio_weight_percentage" DECIMAL,
    "market_value_amount" DECIMAL,
    "currency_code" TEXT,
    "sector_label" TEXT,
    "country_code" TEXT,
    "source_page_number" INTEGER,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ffs_top_holdings_snapshot_id_fkey" FOREIGN KEY ("snapshot_id") REFERENCES "ffs_snapshots" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "idx_fsd_product_env_status" ON "ffs_source_documents"("product_id", "environment", "document_status", "collected_at");

-- CreateIndex
CREATE INDEX "idx_fsd_sha_env" ON "ffs_source_documents"("file_sha256", "environment");

-- CreateIndex
CREATE UNIQUE INDEX "uq_fs_snapshot_code" ON "ffs_snapshots"("snapshot_code");

-- CreateIndex
CREATE INDEX "idx_fs_product_env_pub" ON "ffs_snapshots"("product_id", "environment", "snapshot_status", "data_as_of", "published_at");

-- CreateIndex
CREATE INDEX "idx_fs_source_doc" ON "ffs_snapshots"("source_document_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_fs_product_doc_asof_ver_env" ON "ffs_snapshots"("product_id", "source_document_id", "data_as_of", "snapshot_version", "environment");

-- CreateIndex
CREATE INDEX "idx_fmv_snapshot" ON "ffs_metric_values"("snapshot_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_fmv_snapshot_metric" ON "ffs_metric_values"("snapshot_id", "metric_code");

-- CreateIndex
CREATE INDEX "idx_faa_snapshot_order" ON "ffs_asset_allocations"("snapshot_id", "display_order");

-- CreateIndex
CREATE INDEX "idx_faa_snapshot_cat" ON "ffs_asset_allocations"("snapshot_id", "category_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_faa_snapshot_cat_order" ON "ffs_asset_allocations"("snapshot_id", "category_code", "display_order");

-- CreateIndex
CREATE INDEX "idx_fth_snapshot" ON "ffs_top_holdings"("snapshot_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_fth_snapshot_rank" ON "ffs_top_holdings"("snapshot_id", "rank_position");
