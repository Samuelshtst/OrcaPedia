-- CreateTable
CREATE TABLE "product_filter_rule_sets" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rule_set_code" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "display_name" TEXT NOT NULL,
    "methodology_code" TEXT NOT NULL,
    "methodology_version" TEXT NOT NULL,
    "schema_version" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "data_mode" TEXT NOT NULL DEFAULT 'DEMO',
    "effective_from" DATETIME NOT NULL,
    "effective_until" DATETIME,
    "config_hash" TEXT NOT NULL,
    "change_summary" TEXT,
    "approved_by_user_id" TEXT,
    "approved_at" DATETIME,
    "published_at" DATETIME,
    "created_by_user_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "product_filter_rule_sets_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_filter_rule_sets_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "product_filter_profile_rules" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rule_set_id" TEXT NOT NULL,
    "profile_category" TEXT NOT NULL,
    "template_code" TEXT,
    "goal_question_code" TEXT,
    "goal_option_code" TEXT,
    "horizon_question_code" TEXT,
    "horizon_option_code" TEXT,
    "allow_wildcard" BOOLEAN NOT NULL DEFAULT false,
    "rule_match_key" TEXT NOT NULL,
    "max_product_risk_level_rank" INTEGER,
    "preferred_category_codes" JSONB,
    "excluded_category_codes" JSONB,
    "sort_priority_code" TEXT NOT NULL,
    "warning_policy_code" TEXT,
    "public_explanation_code" TEXT NOT NULL,
    "priority_order" INTEGER NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "product_filter_profile_rules_rule_set_id_fkey" FOREIGN KEY ("rule_set_id") REFERENCES "product_filter_rule_sets" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "product_risk_label_mappings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rule_set_id" TEXT NOT NULL,
    "source_scheme_code" TEXT NOT NULL,
    "source_label_code" TEXT NOT NULL,
    "source_label_text" TEXT NOT NULL,
    "normalized_match_key" TEXT NOT NULL,
    "risk_level_rank" INTEGER NOT NULL,
    "public_band_label_code" TEXT,
    "source_reference_type" TEXT NOT NULL,
    "review_status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    "review_notes" TEXT,
    "approved_by_user_id" TEXT,
    "approved_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "product_risk_label_mappings_rule_set_id_fkey" FOREIGN KEY ("rule_set_id") REFERENCES "product_filter_rule_sets" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_risk_label_mappings_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "idx_pfrs_stat_env_mode_eff" ON "product_filter_rule_sets"("status", "environment", "data_mode", "effective_from", "effective_until");

-- CreateIndex
CREATE INDEX "idx_pfrs_code_env_mode_stat" ON "product_filter_rule_sets"("rule_set_code", "environment", "data_mode", "status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_pfrs_code_ver" ON "product_filter_rule_sets"("rule_set_code", "version_number");

-- CreateIndex
CREATE INDEX "idx_pfpr_rs_cat_en_prio" ON "product_filter_profile_rules"("rule_set_id", "profile_category", "is_enabled", "priority_order");

-- CreateIndex
CREATE UNIQUE INDEX "uq_pfpr_ruleset_match_key" ON "product_filter_profile_rules"("rule_set_id", "rule_match_key");

-- CreateIndex
CREATE UNIQUE INDEX "uq_pfpr_ruleset_priority" ON "product_filter_profile_rules"("rule_set_id", "priority_order");

-- CreateIndex
CREATE INDEX "idx_prlm_lookup" ON "product_risk_label_mappings"("rule_set_id", "source_scheme_code", "normalized_match_key", "review_status");

-- CreateIndex
CREATE INDEX "idx_prlm_rs_rank" ON "product_risk_label_mappings"("rule_set_id", "risk_level_rank");

-- CreateIndex
CREATE UNIQUE INDEX "uq_prlm_rs_scheme_key" ON "product_risk_label_mappings"("rule_set_id", "source_scheme_code", "normalized_match_key");
