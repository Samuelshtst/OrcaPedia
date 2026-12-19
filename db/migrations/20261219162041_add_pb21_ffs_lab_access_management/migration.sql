-- CreateTable
CREATE TABLE "ffs_lab_sessions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "session_number" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "subscription_period_id" TEXT NOT NULL,
    "package_version_id" TEXT NOT NULL,
    "benefit_code" TEXT NOT NULL DEFAULT 'FFS_LAB',
    "access_mode_snapshot" TEXT NOT NULL,
    "session_limit_snapshot" INTEGER,
    "session_limit_unit_snapshot" TEXT,
    "product_id" TEXT NOT NULL,
    "ffs_snapshot_ref" TEXT,
    "workspace_ref" TEXT,
    "session_status" TEXT NOT NULL DEFAULT 'INITIALIZING',
    "start_idempotency_key" TEXT NOT NULL,
    "ready_event_ref" TEXT,
    "start_requested_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "workspace_ready_at" DATETIME,
    "last_activity_at" DATETIME,
    "closed_at" DATETIME,
    "end_reason_code" TEXT,
    "request_correlation_id" TEXT,
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "ffs_lab_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_lab_sessions_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "user_subscriptions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_lab_sessions_subscription_period_id_fkey" FOREIGN KEY ("subscription_period_id") REFERENCES "subscription_periods" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_lab_sessions_package_version_id_fkey" FOREIGN KEY ("package_version_id") REFERENCES "subscription_package_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ffs_lab_usage_ledger" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "subscription_period_id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "package_version_id" TEXT NOT NULL,
    "benefit_code" TEXT NOT NULL DEFAULT 'FFS_LAB',
    "entry_type" TEXT NOT NULL,
    "quantity_delta" INTEGER NOT NULL,
    "reason_code" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "debit_dedupe_key" TEXT,
    "source_event_ref" TEXT,
    "actor_user_id" TEXT,
    "approved_by_user_id" TEXT,
    "approval_ref" TEXT,
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ffs_lab_usage_ledger_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_lab_usage_ledger_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "user_subscriptions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_lab_usage_ledger_subscription_period_id_fkey" FOREIGN KEY ("subscription_period_id") REFERENCES "subscription_periods" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_lab_usage_ledger_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "ffs_lab_sessions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_lab_usage_ledger_package_version_id_fkey" FOREIGN KEY ("package_version_id") REFERENCES "subscription_package_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_lab_usage_ledger_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_lab_usage_ledger_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_fls_session_number" ON "ffs_lab_sessions"("session_number");

-- CreateIndex
CREATE UNIQUE INDEX "uq_fls_workspace_ref" ON "ffs_lab_sessions"("workspace_ref");

-- CreateIndex
CREATE UNIQUE INDEX "uq_fls_ready_event" ON "ffs_lab_sessions"("ready_event_ref");

-- CreateIndex
CREATE INDEX "idx_fls_user_status" ON "ffs_lab_sessions"("user_id", "session_status", "created_at");

-- CreateIndex
CREATE INDEX "idx_fls_idle" ON "ffs_lab_sessions"("session_status", "last_activity_at");

-- CreateIndex
CREATE INDEX "idx_fls_period" ON "ffs_lab_sessions"("subscription_period_id", "session_status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_fls_start_idem" ON "ffs_lab_sessions"("user_id", "environment", "start_idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "uq_flul_idempotency" ON "ffs_lab_usage_ledger"("idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "uq_flul_session_debit" ON "ffs_lab_usage_ledger"("debit_dedupe_key");

-- CreateIndex
CREATE INDEX "idx_flul_period" ON "ffs_lab_usage_ledger"("subscription_period_id", "environment", "created_at");

-- CreateIndex
CREATE INDEX "idx_flul_user_period" ON "ffs_lab_usage_ledger"("user_id", "subscription_period_id", "benefit_code");
