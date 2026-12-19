-- CreateTable
CREATE TABLE "user_subscriptions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "subscription_number" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "package_id" TEXT NOT NULL,
    "package_version_id" TEXT NOT NULL,
    "subscription_kind" TEXT NOT NULL,
    "subscription_status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "renewal_mode" TEXT NOT NULL DEFAULT 'MANUAL',
    "auto_renew_consent_version" TEXT,
    "auto_renew_consented_at" DATETIME,
    "started_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" DATETIME,
    "end_reason_code" TEXT,
    "source_order_id" TEXT,
    "source_order_item_id" TEXT,
    "last_fulfillment_event_id" TEXT,
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "row_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "user_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_subscriptions_package_id_fkey" FOREIGN KEY ("package_id") REFERENCES "subscription_packages" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_subscriptions_package_version_id_fkey" FOREIGN KEY ("package_version_id") REFERENCES "subscription_package_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_subscriptions_source_order_id_fkey" FOREIGN KEY ("source_order_id") REFERENCES "orders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_subscriptions_source_order_item_id_fkey" FOREIGN KEY ("source_order_item_id") REFERENCES "order_items" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "subscription_periods" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "subscription_id" TEXT NOT NULL,
    "period_sequence" INTEGER NOT NULL,
    "package_version_id" TEXT NOT NULL,
    "period_action" TEXT NOT NULL,
    "period_status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "starts_at" DATETIME NOT NULL,
    "ends_at" DATETIME NOT NULL,
    "source_order_id" TEXT NOT NULL,
    "source_order_item_id" TEXT NOT NULL,
    "verified_payment_reference" TEXT NOT NULL,
    "fulfillment_event_id" TEXT NOT NULL,
    "previous_period_id" TEXT,
    "price_amount_snapshot" BIGINT NOT NULL,
    "currency_code" TEXT NOT NULL DEFAULT 'IDR',
    "terms_version_snapshot" TEXT,
    "effective_policy_snapshot" JSONB,
    "activated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expired_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "subscription_periods_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "user_subscriptions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "subscription_periods_package_version_id_fkey" FOREIGN KEY ("package_version_id") REFERENCES "subscription_package_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "subscription_periods_source_order_id_fkey" FOREIGN KEY ("source_order_id") REFERENCES "orders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "subscription_periods_source_order_item_id_fkey" FOREIGN KEY ("source_order_item_id") REFERENCES "order_items" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "subscription_periods_previous_period_id_fkey" FOREIGN KEY ("previous_period_id") REFERENCES "subscription_periods" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "subscription_status_history" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "subscription_id" TEXT NOT NULL,
    "period_id" TEXT,
    "event_type" TEXT NOT NULL,
    "from_status" TEXT,
    "to_status" TEXT,
    "from_package_version_id" TEXT,
    "to_package_version_id" TEXT,
    "reason_code" TEXT NOT NULL,
    "source_type" TEXT NOT NULL,
    "source_event_id" TEXT,
    "actor_user_id" TEXT,
    "correlation_id" TEXT,
    "safe_metadata" JSONB,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "subscription_status_history_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "user_subscriptions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "subscription_status_history_period_id_fkey" FOREIGN KEY ("period_id") REFERENCES "subscription_periods" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "subscription_status_history_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "subscription_benefit_ledger" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "subscription_id" TEXT NOT NULL,
    "subscription_period_id" TEXT NOT NULL,
    "package_version_id" TEXT NOT NULL,
    "benefit_code" TEXT NOT NULL DEFAULT 'LEVEL_3_ACCESS',
    "entry_type" TEXT NOT NULL,
    "quantity_delta" INTEGER NOT NULL,
    "balance_after" INTEGER,
    "source_module" TEXT NOT NULL,
    "source_reference" TEXT,
    "idempotency_key" TEXT NOT NULL,
    "reason_code" TEXT NOT NULL,
    "expires_at" DATETIME,
    "actor_user_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "subscription_benefit_ledger_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "user_subscriptions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "subscription_benefit_ledger_subscription_period_id_fkey" FOREIGN KEY ("subscription_period_id") REFERENCES "subscription_periods" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "subscription_benefit_ledger_package_version_id_fkey" FOREIGN KEY ("package_version_id") REFERENCES "subscription_package_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "subscription_benefit_ledger_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_us_subscription_number" ON "user_subscriptions"("subscription_number");

-- CreateIndex
CREATE INDEX "idx_us_user_status" ON "user_subscriptions"("user_id", "subscription_status");

-- CreateIndex
CREATE INDEX "idx_us_user_env_status" ON "user_subscriptions"("user_id", "environment", "subscription_status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_sp_fulfillment_event" ON "subscription_periods"("fulfillment_event_id");

-- CreateIndex
CREATE INDEX "idx_sp_active_window" ON "subscription_periods"("subscription_id", "starts_at", "ends_at", "period_status");

-- CreateIndex
CREATE INDEX "idx_sp_expiry" ON "subscription_periods"("period_status", "ends_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_sp_sub_seq" ON "subscription_periods"("subscription_id", "period_sequence");

-- CreateIndex
CREATE UNIQUE INDEX "uq_sp_order_item" ON "subscription_periods"("source_order_id", "source_order_item_id");

-- CreateIndex
CREATE INDEX "idx_ssh_timeline" ON "subscription_status_history"("subscription_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ssh_source_event" ON "subscription_status_history"("source_type", "source_event_id", "event_type");

-- CreateIndex
CREATE UNIQUE INDEX "uq_sbl_idempotency" ON "subscription_benefit_ledger"("idempotency_key");

-- CreateIndex
CREATE INDEX "idx_sbl_period_benefit" ON "subscription_benefit_ledger"("subscription_period_id", "benefit_code", "created_at");
