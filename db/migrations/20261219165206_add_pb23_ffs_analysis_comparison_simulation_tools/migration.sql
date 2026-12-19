-- CreateTable
CREATE TABLE "fund_nav_observations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "product_id" TEXT NOT NULL,
    "nav_date" DATETIME NOT NULL,
    "nav_per_unit" DECIMAL NOT NULL,
    "currency_code" TEXT NOT NULL DEFAULT 'IDR',
    "source_id" TEXT NOT NULL,
    "source_record_ref" TEXT,
    "source_data_as_of" DATETIME NOT NULL,
    "collected_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verified_at" DATETIME,
    "verification_status" TEXT NOT NULL DEFAULT 'PENDING',
    "quality_status" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "dataset_version" TEXT NOT NULL,
    "source_payload_hash" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ffs_analysis_runs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "ffs_lab_session_id" TEXT NOT NULL,
    "primary_product_id" TEXT,
    "tool_code" TEXT NOT NULL,
    "run_status" TEXT NOT NULL DEFAULT 'QUEUED',
    "period_start" DATETIME,
    "period_end" DATETIME,
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "methodology_code" TEXT NOT NULL,
    "formula_version" TEXT NOT NULL,
    "parameter_payload" JSONB NOT NULL,
    "input_manifest" JSONB NOT NULL,
    "input_fingerprint" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "source_quality_status" TEXT NOT NULL DEFAULT 'COMPLETE',
    "failure_reason_code" TEXT,
    "started_at" DATETIME,
    "completed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ffs_analysis_runs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_analysis_runs_ffs_lab_session_id_fkey" FOREIGN KEY ("ffs_lab_session_id") REFERENCES "ffs_lab_sessions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ffs_analysis_run_snapshots" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "analysis_run_id" TEXT NOT NULL,
    "snapshot_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "input_role" TEXT NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 1,
    "data_as_of" DATETIME NOT NULL,
    "source_quality_status" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ffs_analysis_run_snapshots_analysis_run_id_fkey" FOREIGN KEY ("analysis_run_id") REFERENCES "ffs_analysis_runs" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ffs_analysis_run_snapshots_snapshot_id_fkey" FOREIGN KEY ("snapshot_id") REFERENCES "ffs_snapshots" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ffs_analysis_metric_results" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "analysis_run_id" TEXT NOT NULL,
    "product_id" TEXT,
    "metric_code" TEXT NOT NULL,
    "period_code" TEXT,
    "value_numeric" DECIMAL,
    "value_text" TEXT,
    "unit_code" TEXT,
    "calculation_status" TEXT NOT NULL,
    "formula_version" TEXT NOT NULL,
    "methodology_details" JSONB NOT NULL,
    "input_reference_hash" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ffs_analysis_metric_results_analysis_run_id_fkey" FOREIGN KEY ("analysis_run_id") REFERENCES "ffs_analysis_runs" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "dca_simulations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "ffs_lab_session_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "simulation_status" TEXT NOT NULL DEFAULT 'QUEUED',
    "simulation_mode" TEXT NOT NULL DEFAULT 'HISTORICAL',
    "contribution_amount" DECIMAL NOT NULL,
    "currency_code" TEXT NOT NULL DEFAULT 'IDR',
    "frequency_code" TEXT NOT NULL,
    "start_date" DATETIME NOT NULL,
    "end_date" DATETIME NOT NULL,
    "valuation_date_policy" TEXT NOT NULL,
    "nav_dataset_version" TEXT NOT NULL,
    "formula_version" TEXT NOT NULL,
    "input_fingerprint" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "total_contribution" DECIMAL,
    "accumulated_units" DECIMAL,
    "ending_nav" DECIMAL,
    "ending_valuation_date" DATETIME,
    "ending_value" DECIMAL,
    "gain_loss_amount" DECIMAL,
    "source_quality_status" TEXT NOT NULL DEFAULT 'COMPLETE',
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "assumption_payload" JSONB NOT NULL,
    "started_at" DATETIME,
    "completed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "dca_simulations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "dca_simulations_ffs_lab_session_id_fkey" FOREIGN KEY ("ffs_lab_session_id") REFERENCES "ffs_lab_sessions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "dca_simulation_points" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dca_simulation_id" TEXT NOT NULL,
    "sequence_no" INTEGER NOT NULL,
    "scheduled_date" DATETIME NOT NULL,
    "valuation_date" DATETIME,
    "contribution_amount" DECIMAL NOT NULL,
    "nav_per_unit" DECIMAL,
    "units_purchased" DECIMAL,
    "cumulative_units" DECIMAL,
    "cumulative_contribution" DECIMAL,
    "valuation_value" DECIMAL,
    "point_status" TEXT NOT NULL,
    "nav_observation_ref" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "dca_simulation_points_dca_simulation_id_fkey" FOREIGN KEY ("dca_simulation_id") REFERENCES "dca_simulations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "dca_simulation_points_nav_observation_ref_fkey" FOREIGN KEY ("nav_observation_ref") REFERENCES "fund_nav_observations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "sonar_scenario_runs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "ffs_lab_session_id" TEXT NOT NULL,
    "scenario_type" TEXT NOT NULL,
    "scenario_template_code" TEXT NOT NULL,
    "scenario_template_version" TEXT NOT NULL,
    "run_status" TEXT NOT NULL DEFAULT 'QUEUED',
    "input_payload" JSONB NOT NULL,
    "assumption_summary" TEXT NOT NULL,
    "formula_version" TEXT NOT NULL,
    "input_fingerprint" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'DEMO',
    "failure_reason_code" TEXT,
    "started_at" DATETIME,
    "completed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "sonar_scenario_runs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "sonar_scenario_runs_ffs_lab_session_id_fkey" FOREIGN KEY ("ffs_lab_session_id") REFERENCES "ffs_lab_sessions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "sonar_scenario_results" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "scenario_run_id" TEXT NOT NULL,
    "component_code" TEXT NOT NULL,
    "period_code" TEXT,
    "base_value" DECIMAL,
    "shock_value" DECIMAL,
    "impact_value" DECIMAL,
    "unit_code" TEXT,
    "result_status" TEXT NOT NULL,
    "result_details" JSONB NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "sonar_scenario_results_scenario_run_id_fkey" FOREIGN KEY ("scenario_run_id") REFERENCES "sonar_scenario_runs" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "idx_fno_prod_env_ver_date" ON "fund_nav_observations"("product_id", "environment", "verification_status", "nav_date");

-- CreateIndex
CREATE INDEX "idx_fno_src_collected" ON "fund_nav_observations"("source_id", "collected_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_fno_prod_date_src_env_ver" ON "fund_nav_observations"("product_id", "nav_date", "source_id", "environment", "dataset_version");

-- CreateIndex
CREATE INDEX "idx_far_user_created" ON "ffs_analysis_runs"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_far_session_tool" ON "ffs_analysis_runs"("ffs_lab_session_id", "tool_code", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_far_user_idem" ON "ffs_analysis_runs"("user_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "idx_fars_run_order" ON "ffs_analysis_run_snapshots"("analysis_run_id", "display_order");

-- CreateIndex
CREATE INDEX "idx_fars_snapshot" ON "ffs_analysis_run_snapshots"("snapshot_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_fars_run_snap_role" ON "ffs_analysis_run_snapshots"("analysis_run_id", "snapshot_id", "input_role");

-- CreateIndex
CREATE INDEX "idx_famr_run_metric" ON "ffs_analysis_metric_results"("analysis_run_id", "metric_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_famr_run_prod_metric_period" ON "ffs_analysis_metric_results"("analysis_run_id", "product_id", "metric_code", "period_code");

-- CreateIndex
CREATE INDEX "idx_dca_user_created" ON "dca_simulations"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_dca_prod_range_env" ON "dca_simulations"("product_id", "start_date", "end_date", "environment");

-- CreateIndex
CREATE UNIQUE INDEX "uq_dca_user_idem" ON "dca_simulations"("user_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "idx_dcasp_nav_ref" ON "dca_simulation_points"("nav_observation_ref");

-- CreateIndex
CREATE UNIQUE INDEX "uq_dcasp_sim_seq" ON "dca_simulation_points"("dca_simulation_id", "sequence_no");

-- CreateIndex
CREATE UNIQUE INDEX "uq_dcasp_sim_sched" ON "dca_simulation_points"("dca_simulation_id", "scheduled_date");

-- CreateIndex
CREATE INDEX "idx_ssr_user_type_created" ON "sonar_scenario_runs"("user_id", "scenario_type", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ssr_user_idem" ON "sonar_scenario_runs"("user_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ssres_run_comp_period" ON "sonar_scenario_results"("scenario_run_id", "component_code", "period_code");
