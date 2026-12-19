-- CreateTable
CREATE TABLE "payment_attempts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "payment_attempt_number" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "order_number_snapshot" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "order_type" TEXT NOT NULL,
    "payment_method_id" TEXT NOT NULL,
    "payment_method_code_snapshot" TEXT NOT NULL,
    "payment_method_name_snapshot" TEXT NOT NULL,
    "provider_mapping_id" TEXT NOT NULL,
    "provider_mapping_version" INTEGER,
    "provider_code" TEXT NOT NULL,
    "provider_channel_code" TEXT NOT NULL,
    "environment" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "currency_code" TEXT NOT NULL DEFAULT 'IDR',
    "payment_status" TEXT NOT NULL DEFAULT 'INITIATING',
    "provider_raw_status" TEXT,
    "provider_payment_reference" TEXT,
    "merchant_reference" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "request_fingerprint" TEXT NOT NULL,
    "provider_account_reference" TEXT NOT NULL DEFAULT 'ORCA_DEFAULT',
    "initiated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "provider_created_at" DATETIME,
    "expires_at" DATETIME,
    "paid_at" DATETIME,
    "verified_at" DATETIME,
    "verification_level" TEXT NOT NULL DEFAULT 'NOT_VERIFIED',
    "late_payment" BOOLEAN NOT NULL DEFAULT false,
    "last_provider_event_at" DATETIME,
    "last_inquiry_at" DATETIME,
    "failure_code" TEXT,
    "failure_message" TEXT,
    "review_reason_code" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "payment_attempts_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payment_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payment_attempts_payment_method_id_fkey" FOREIGN KEY ("payment_method_id") REFERENCES "payment_methods" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payment_attempts_provider_mapping_id_fkey" FOREIGN KEY ("provider_mapping_id") REFERENCES "payment_method_provider_mappings" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "payment_instructions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "payment_attempt_id" TEXT NOT NULL,
    "instruction_version" INTEGER NOT NULL DEFAULT 1,
    "instruction_type" TEXT NOT NULL,
    "display_label" TEXT,
    "display_reference" TEXT,
    "encrypted_instruction_value" TEXT,
    "secure_value_reference" TEXT,
    "redirect_url" TEXT,
    "qr_asset_reference" TEXT,
    "expires_at" DATETIME,
    "issued_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_instructions_payment_attempt_id_fkey" FOREIGN KEY ("payment_attempt_id") REFERENCES "payment_attempts" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "payment_provider_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider_code" TEXT NOT NULL,
    "provider_account_reference" TEXT,
    "environment" TEXT NOT NULL,
    "provider_event_id" TEXT,
    "event_dedupe_key" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "provider_payment_reference" TEXT,
    "merchant_reference" TEXT,
    "provider_order_reference" TEXT,
    "payment_attempt_id" TEXT,
    "payload_hash" TEXT NOT NULL,
    "sanitized_payload_summary" JSONB,
    "signature_valid" BOOLEAN NOT NULL,
    "merchant_valid" BOOLEAN,
    "environment_valid" BOOLEAN,
    "amount_valid" BOOLEAN,
    "currency_valid" BOOLEAN,
    "order_reference_valid" BOOLEAN,
    "provider_event_at" DATETIME,
    "received_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processing_status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "normalized_status" TEXT,
    "processing_error_code" TEXT,
    "processed_at" DATETIME,
    "correlation_id" TEXT NOT NULL,
    CONSTRAINT "payment_provider_events_payment_attempt_id_fkey" FOREIGN KEY ("payment_attempt_id") REFERENCES "payment_attempts" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "payment_status_history" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "payment_attempt_id" TEXT NOT NULL,
    "from_status" TEXT,
    "to_status" TEXT NOT NULL,
    "change_type" TEXT NOT NULL,
    "source_type" TEXT NOT NULL,
    "provider_event_id" TEXT,
    "actor_user_id" TEXT,
    "reason_code" TEXT,
    "reason_detail" TEXT,
    "verification_level" TEXT,
    "correlation_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_status_history_payment_attempt_id_fkey" FOREIGN KEY ("payment_attempt_id") REFERENCES "payment_attempts" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payment_status_history_provider_event_id_fkey" FOREIGN KEY ("provider_event_id") REFERENCES "payment_provider_events" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payment_status_history_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_pa_attempt_number" ON "payment_attempts"("payment_attempt_number");

-- CreateIndex
CREATE INDEX "idx_pa_order_created" ON "payment_attempts"("order_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_pa_user_created" ON "payment_attempts"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_pa_status_expiry" ON "payment_attempts"("payment_status", "expires_at");

-- CreateIndex
CREATE INDEX "idx_pa_provider_ref" ON "payment_attempts"("provider_code", "provider_payment_reference");

-- CreateIndex
CREATE UNIQUE INDEX "uq_pa_idem_scope" ON "payment_attempts"("environment", "order_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "uq_pa_merchant_ref" ON "payment_attempts"("environment", "provider_code", "provider_account_reference", "merchant_reference");

-- CreateIndex
CREATE INDEX "idx_pi_attempt_current" ON "payment_instructions"("payment_attempt_id", "is_current");

-- CreateIndex
CREATE UNIQUE INDEX "uq_pi_attempt_version" ON "payment_instructions"("payment_attempt_id", "instruction_version");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ppe_dedupe_key" ON "payment_provider_events"("event_dedupe_key");

-- CreateIndex
CREATE INDEX "idx_ppe_attempt_received" ON "payment_provider_events"("payment_attempt_id", "received_at");

-- CreateIndex
CREATE INDEX "idx_ppe_status_received" ON "payment_provider_events"("processing_status", "received_at");

-- CreateIndex
CREATE INDEX "idx_psh_attempt_time" ON "payment_status_history"("payment_attempt_id", "created_at");
