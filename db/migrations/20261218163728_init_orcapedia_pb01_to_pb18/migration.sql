-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "full_name" TEXT NOT NULL,
    "contact_type" TEXT NOT NULL,
    "contact_value" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'USER',
    "account_status" TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "contact_verified_at" DATETIME,
    "last_login_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "user_consents" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "consent_type" TEXT NOT NULL,
    "document_version" TEXT NOT NULL,
    "accepted" BOOLEAN NOT NULL,
    "accepted_at" DATETIME,
    "action_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_consents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "user_contact_change_requests" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "new_contact_type" TEXT NOT NULL,
    "new_contact_value" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "expires_at" DATETIME NOT NULL,
    "verified_at" DATETIME,
    "canceled_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "user_contact_change_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "verification_challenges" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "purpose" TEXT NOT NULL DEFAULT 'REGISTRATION',
    "contact_change_request_id" TEXT,
    "channel" TEXT NOT NULL,
    "otp_hash" TEXT NOT NULL,
    "expires_at" DATETIME NOT NULL,
    "attempts_used" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 5,
    "resend_count" INTEGER NOT NULL DEFAULT 0,
    "sent_at" DATETIME,
    "consumed_at" DATETIME,
    "invalidated_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "verification_challenges_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "verification_challenges_contact_change_request_id_fkey" FOREIGN KEY ("contact_change_request_id") REFERENCES "user_contact_change_requests" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "user_sessions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "session_token_hash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "issued_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_activity_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" DATETIME NOT NULL,
    "revoked_at" DATETIME,
    "revocation_reason" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "user_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "risk_assessment_templates" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "template_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "effective_from" DATETIME,
    "effective_until" DATETIME,
    "published_at" DATETIME,
    "supersedes_template_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "risk_assessment_templates_supersedes_template_id_fkey" FOREIGN KEY ("supersedes_template_id") REFERENCES "risk_assessment_templates" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "risk_assessment_questions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "template_id" TEXT NOT NULL,
    "question_code" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "question_text" TEXT NOT NULL,
    "helper_text" TEXT,
    "question_type" TEXT NOT NULL DEFAULT 'SINGLE_CHOICE',
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "display_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "risk_assessment_questions_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "risk_assessment_templates" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "risk_assessment_options" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "question_id" TEXT NOT NULL,
    "option_code" TEXT NOT NULL,
    "option_label" TEXT NOT NULL,
    "helper_text" TEXT,
    "display_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "risk_assessment_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "risk_assessment_questions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "risk_assessment_attempts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "started_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_saved_at" DATETIME,
    "submitted_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "risk_assessment_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_assessment_attempts_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "risk_assessment_templates" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "risk_assessment_answers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "attempt_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "selected_option_id" TEXT NOT NULL,
    "answered_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "risk_assessment_answers_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "risk_assessment_attempts" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_assessment_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "risk_assessment_questions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_assessment_answers_selected_option_id_fkey" FOREIGN KEY ("selected_option_id") REFERENCES "risk_assessment_options" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "risk_scoring_rule_sets" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "template_id" TEXT NOT NULL,
    "rule_set_code" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "calculation_method_code" TEXT,
    "calculation_method_version" TEXT,
    "score_scale_min" DECIMAL,
    "score_scale_max" DECIMAL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "effective_from" DATETIME,
    "effective_until" DATETIME,
    "published_at" DATETIME,
    "archived_at" DATETIME,
    "approved_by_user_id" TEXT,
    "approved_at" DATETIME,
    "change_note" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "risk_scoring_rule_sets_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "risk_assessment_templates" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_scoring_rule_sets_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "risk_scoring_question_rules" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rule_set_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "is_scored" BOOLEAN NOT NULL DEFAULT true,
    "weight_factor" DECIMAL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "risk_scoring_question_rules_rule_set_id_fkey" FOREIGN KEY ("rule_set_id") REFERENCES "risk_scoring_rule_sets" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_scoring_question_rules_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "risk_assessment_questions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "risk_scoring_option_rules" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rule_set_id" TEXT NOT NULL,
    "question_rule_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "option_id" TEXT NOT NULL,
    "score_value" DECIMAL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "risk_scoring_option_rules_rule_set_id_fkey" FOREIGN KEY ("rule_set_id") REFERENCES "risk_scoring_rule_sets" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_scoring_option_rules_question_rule_id_fkey" FOREIGN KEY ("question_rule_id") REFERENCES "risk_scoring_question_rules" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_scoring_option_rules_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "risk_assessment_questions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_scoring_option_rules_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "risk_assessment_options" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "risk_scoring_classification_bands" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rule_set_id" TEXT NOT NULL,
    "risk_category" TEXT NOT NULL,
    "score_min" DECIMAL NOT NULL,
    "score_max" DECIMAL NOT NULL,
    "min_inclusive" BOOLEAN NOT NULL DEFAULT true,
    "max_inclusive" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "risk_scoring_classification_bands_rule_set_id_fkey" FOREIGN KEY ("rule_set_id") REFERENCES "risk_scoring_rule_sets" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "risk_assessment_results" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "attempt_id" TEXT NOT NULL,
    "rule_set_id" TEXT NOT NULL,
    "total_score" DECIMAL NOT NULL,
    "risk_category" TEXT NOT NULL,
    "calculation_method_code" TEXT NOT NULL,
    "calculation_method_version" TEXT NOT NULL,
    "calculated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "supersedes_result_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "risk_assessment_results_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "risk_assessment_attempts" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_assessment_results_rule_set_id_fkey" FOREIGN KEY ("rule_set_id") REFERENCES "risk_scoring_rule_sets" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_assessment_results_supersedes_result_id_fkey" FOREIGN KEY ("supersedes_result_id") REFERENCES "risk_assessment_results" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "risk_assessment_score_details" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "result_id" TEXT NOT NULL,
    "answer_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "option_id" TEXT NOT NULL,
    "score_value_snapshot" DECIMAL,
    "weight_factor_snapshot" DECIMAL,
    "contribution_value" DECIMAL,
    "calculation_detail_code" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "risk_assessment_score_details_result_id_fkey" FOREIGN KEY ("result_id") REFERENCES "risk_assessment_results" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_assessment_score_details_answer_id_fkey" FOREIGN KEY ("answer_id") REFERENCES "risk_assessment_answers" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_assessment_score_details_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "risk_assessment_questions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "risk_assessment_score_details_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "risk_assessment_options" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "financial_readiness_rule_sets" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "template_id" TEXT NOT NULL,
    "rule_set_code" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "evaluation_method_code" TEXT,
    "aggregation_method_code" TEXT,
    "ready_status_code" TEXT,
    "not_ready_status_code" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "effective_from" DATETIME,
    "effective_until" DATETIME,
    "published_at" DATETIME,
    "archived_at" DATETIME,
    "approved_by_user_id" TEXT,
    "approved_at" DATETIME,
    "change_note" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "financial_readiness_rule_sets_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "risk_assessment_templates" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_readiness_rule_sets_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "financial_readiness_criteria" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rule_set_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "criterion_code" TEXT NOT NULL,
    "evaluation_operator" TEXT NOT NULL,
    "outcome_code" TEXT NOT NULL,
    "priority_order" INTEGER,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "financial_readiness_criteria_rule_set_id_fkey" FOREIGN KEY ("rule_set_id") REFERENCES "financial_readiness_rule_sets" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_readiness_criteria_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "risk_assessment_questions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "financial_readiness_criterion_options" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "criterion_id" TEXT NOT NULL,
    "option_id" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "financial_readiness_criterion_options_criterion_id_fkey" FOREIGN KEY ("criterion_id") REFERENCES "financial_readiness_criteria" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_readiness_criterion_options_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "risk_assessment_options" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "asset_allocation_illustration_sets" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "allocation_set_code" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "risk_category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "allocation_model_code" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "effective_from" DATETIME,
    "effective_until" DATETIME,
    "published_at" DATETIME,
    "archived_at" DATETIME,
    "approved_by_user_id" TEXT,
    "approved_at" DATETIME,
    "disclaimer_content_code" TEXT,
    "change_note" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "asset_allocation_illustration_sets_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "asset_allocation_illustration_components" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "illustration_set_id" TEXT NOT NULL,
    "component_code" TEXT NOT NULL,
    "display_label" TEXT NOT NULL,
    "allocation_percentage" DECIMAL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "asset_allocation_illustration_components_illustration_set_id_fkey" FOREIGN KEY ("illustration_set_id") REFERENCES "asset_allocation_illustration_sets" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "financial_readiness_results" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "attempt_id" TEXT NOT NULL,
    "risk_assessment_result_id" TEXT NOT NULL,
    "rule_set_id" TEXT NOT NULL,
    "readiness_status" TEXT NOT NULL,
    "reason_codes" JSONB,
    "allocation_illustration_set_id" TEXT,
    "evaluated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "financial_readiness_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_readiness_results_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "risk_assessment_attempts" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_readiness_results_risk_assessment_result_id_fkey" FOREIGN KEY ("risk_assessment_result_id") REFERENCES "risk_assessment_results" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_readiness_results_rule_set_id_fkey" FOREIGN KEY ("rule_set_id") REFERENCES "financial_readiness_rule_sets" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_readiness_results_allocation_illustration_set_id_fkey" FOREIGN KEY ("allocation_illustration_set_id") REFERENCES "asset_allocation_illustration_sets" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_path_templates" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "template_code" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "target_risk_category_code" TEXT,
    "target_readiness_status_code" TEXT,
    "target_learning_stage_code" TEXT,
    "match_priority" INTEGER NOT NULL DEFAULT 0,
    "is_fallback" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "effective_from" DATETIME,
    "effective_until" DATETIME,
    "published_at" DATETIME,
    "archived_at" DATETIME,
    "approved_by_user_id" TEXT,
    "approved_at" DATETIME,
    "change_note" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "learning_path_templates_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_path_template_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "template_id" TEXT NOT NULL,
    "learning_unit_id" TEXT NOT NULL,
    "sequence_order" INTEGER NOT NULL,
    "item_role" TEXT NOT NULL DEFAULT 'CORE',
    "reason_code" TEXT,
    "display_rationale" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "learning_path_template_items_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "learning_path_templates" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_path_template_items_learning_unit_id_fkey" FOREIGN KEY ("learning_unit_id") REFERENCES "learning_units" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "user_learning_path_assignments" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "risk_assessment_result_id" TEXT,
    "financial_readiness_result_id" TEXT,
    "learning_stage_code" TEXT,
    "assignment_status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "assignment_reason_code" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "source_context_hash" TEXT,
    "assigned_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" DATETIME,
    "superseded_at" DATETIME,
    "replaced_by_assignment_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "user_learning_path_assignments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_learning_path_assignments_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "learning_path_templates" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_learning_path_assignments_risk_assessment_result_id_fkey" FOREIGN KEY ("risk_assessment_result_id") REFERENCES "risk_assessment_results" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_learning_path_assignments_financial_readiness_result_id_fkey" FOREIGN KEY ("financial_readiness_result_id") REFERENCES "financial_readiness_results" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_learning_path_assignments_replaced_by_assignment_id_fkey" FOREIGN KEY ("replaced_by_assignment_id") REFERENCES "user_learning_path_assignments" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "education_topics" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "topic_code" TEXT NOT NULL,
    "topic_name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "topic_status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_by_user_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "education_topics_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "education_articles" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "article_code" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "owner_user_id" TEXT NOT NULL,
    "publication_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "created_by_user_id" TEXT NOT NULL,
    "last_published_at" DATETIME,
    "archived_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "education_articles_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "education_articles_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "education_article_versions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "article_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "body_format" TEXT NOT NULL DEFAULT 'MARKDOWN',
    "body_content" TEXT NOT NULL,
    "preview_content" TEXT,
    "education_level_code" TEXT NOT NULL,
    "estimated_read_minutes" INTEGER,
    "cover_media_storage_key" TEXT,
    "version_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "author_user_id" TEXT NOT NULL,
    "reviewed_by_user_id" TEXT,
    "review_notes" TEXT,
    "submitted_at" DATETIME,
    "reviewed_at" DATETIME,
    "published_at" DATETIME,
    "is_sponsored" BOOLEAN NOT NULL DEFAULT false,
    "sponsor_disclosure_reference" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "education_article_versions_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "education_articles" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "education_article_versions_author_user_id_fkey" FOREIGN KEY ("author_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "education_article_versions_reviewed_by_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "education_article_version_topics" (
    "article_version_id" TEXT NOT NULL,
    "topic_id" TEXT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("article_version_id", "topic_id"),
    CONSTRAINT "education_article_version_topics_article_version_id_fkey" FOREIGN KEY ("article_version_id") REFERENCES "education_article_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "education_article_version_topics_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "education_topics" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "education_article_sources" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "article_version_id" TEXT NOT NULL,
    "source_type" TEXT NOT NULL,
    "source_title" TEXT NOT NULL,
    "publisher_name" TEXT,
    "source_url" TEXT,
    "source_storage_reference" TEXT,
    "source_published_at" DATETIME,
    "accessed_at" DATETIME,
    "citation_note" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "education_article_sources_article_version_id_fkey" FOREIGN KEY ("article_version_id") REFERENCES "education_article_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "education_videos" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "video_code" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "owner_user_id" TEXT NOT NULL,
    "publication_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "created_by_user_id" TEXT NOT NULL,
    "last_published_at" DATETIME,
    "archived_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "education_videos_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "education_videos_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "education_video_versions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "video_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "education_level_code" TEXT NOT NULL,
    "duration_seconds" INTEGER,
    "thumbnail_storage_key" TEXT,
    "hosting_provider_code" TEXT,
    "delivery_mode" TEXT NOT NULL,
    "provider_asset_reference" TEXT,
    "source_storage_key" TEXT,
    "preview_asset_reference" TEXT,
    "preview_duration_seconds" INTEGER,
    "media_processing_status" TEXT NOT NULL DEFAULT 'PENDING',
    "processing_started_at" DATETIME,
    "processing_completed_at" DATETIME,
    "processing_failure_code" TEXT,
    "version_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "author_user_id" TEXT NOT NULL,
    "reviewed_by_user_id" TEXT,
    "review_notes" TEXT,
    "submitted_at" DATETIME,
    "reviewed_at" DATETIME,
    "published_at" DATETIME,
    "is_sponsored" BOOLEAN NOT NULL DEFAULT false,
    "sponsor_disclosure_reference" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "education_video_versions_video_id_fkey" FOREIGN KEY ("video_id") REFERENCES "education_videos" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "education_video_versions_author_user_id_fkey" FOREIGN KEY ("author_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "education_video_versions_reviewed_by_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "education_video_version_topics" (
    "video_version_id" TEXT NOT NULL,
    "topic_id" TEXT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("video_version_id", "topic_id"),
    CONSTRAINT "education_video_version_topics_video_version_id_fkey" FOREIGN KEY ("video_version_id") REFERENCES "education_video_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "education_video_version_topics_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "education_topics" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "education_video_version_text_tracks" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "video_version_id" TEXT NOT NULL,
    "track_type" TEXT NOT NULL,
    "language_code" TEXT NOT NULL,
    "track_format" TEXT NOT NULL,
    "storage_key" TEXT,
    "provider_track_reference" TEXT,
    "track_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_by_user_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "education_video_version_text_tracks_video_version_id_fkey" FOREIGN KEY ("video_version_id") REFERENCES "education_video_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "education_video_version_text_tracks_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "education_video_sources" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "video_version_id" TEXT NOT NULL,
    "source_type" TEXT NOT NULL,
    "source_title" TEXT NOT NULL,
    "publisher_name" TEXT,
    "source_url" TEXT,
    "source_storage_reference" TEXT,
    "rights_basis_code" TEXT NOT NULL,
    "rights_reference" TEXT,
    "valid_from" DATETIME,
    "valid_until" DATETIME,
    "attribution_text" TEXT,
    "verified_by_user_id" TEXT,
    "verified_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "education_video_sources_video_version_id_fkey" FOREIGN KEY ("video_version_id") REFERENCES "education_video_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "education_video_sources_verified_by_user_id_fkey" FOREIGN KEY ("verified_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_units" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "unit_code" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT,
    "level_code" TEXT,
    "publication_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "published_at" DATETIME,
    "current_published_version_id" TEXT,
    "owner_user_id" TEXT NOT NULL,
    "created_by_user_id" TEXT NOT NULL,
    "archived_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "learning_units_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_units_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_units_current_published_version_id_fkey" FOREIGN KEY ("current_published_version_id") REFERENCES "learning_unit_versions" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_unit_versions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "learning_unit_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "learning_objectives" JSONB NOT NULL,
    "level_code" TEXT NOT NULL,
    "estimated_duration_minutes" INTEGER,
    "version_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "author_user_id" TEXT NOT NULL,
    "reviewed_by_user_id" TEXT,
    "review_notes" TEXT,
    "submitted_at" DATETIME,
    "reviewed_at" DATETIME,
    "published_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "learning_unit_versions_learning_unit_id_fkey" FOREIGN KEY ("learning_unit_id") REFERENCES "learning_units" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_unit_versions_author_user_id_fkey" FOREIGN KEY ("author_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_unit_versions_reviewed_by_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_unit_version_contents" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "learning_unit_version_id" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "article_version_id" TEXT,
    "video_version_id" TEXT,
    "display_order" INTEGER NOT NULL,
    "content_role" TEXT NOT NULL DEFAULT 'CORE',
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "preview_enabled" BOOLEAN NOT NULL DEFAULT false,
    "preview_limit_percent" DECIMAL,
    "preview_limit_seconds" INTEGER,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "learning_unit_version_contents_learning_unit_version_id_fkey" FOREIGN KEY ("learning_unit_version_id") REFERENCES "learning_unit_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_unit_version_contents_article_version_id_fkey" FOREIGN KEY ("article_version_id") REFERENCES "education_article_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_unit_version_contents_video_version_id_fkey" FOREIGN KEY ("video_version_id") REFERENCES "education_video_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_level2_quota_windows" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "window_started_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "window_expires_at" DATETIME,
    "quota_limit" INTEGER NOT NULL DEFAULT 3,
    "window_status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "learning_level2_quota_windows_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_level2_quota_consumptions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "quota_window_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "learning_unit_id" TEXT NOT NULL,
    "learning_unit_version_id" TEXT NOT NULL,
    "consumed_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "consumption_status" TEXT NOT NULL DEFAULT 'CONSUMED',
    "idempotency_key" TEXT NOT NULL,
    "reversal_reason" TEXT,
    "reversed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "learning_level2_quota_consumptions_quota_window_id_fkey" FOREIGN KEY ("quota_window_id") REFERENCES "learning_level2_quota_windows" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_level2_quota_consumptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_level2_quota_consumptions_learning_unit_id_fkey" FOREIGN KEY ("learning_unit_id") REFERENCES "learning_units" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_level2_quota_consumptions_learning_unit_version_id_fkey" FOREIGN KEY ("learning_unit_version_id") REFERENCES "learning_unit_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_level2_access_decisions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "learning_unit_id" TEXT NOT NULL,
    "learning_unit_version_id" TEXT,
    "quota_window_id" TEXT,
    "access_path" TEXT NOT NULL,
    "decision_status" TEXT NOT NULL,
    "reason_code" TEXT NOT NULL,
    "entitlement_reference" TEXT,
    "request_id" TEXT NOT NULL,
    "decided_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "learning_level2_access_decisions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_level2_access_decisions_learning_unit_id_fkey" FOREIGN KEY ("learning_unit_id") REFERENCES "learning_units" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_level2_access_decisions_learning_unit_version_id_fkey" FOREIGN KEY ("learning_unit_version_id") REFERENCES "learning_unit_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_level2_access_decisions_quota_window_id_fkey" FOREIGN KEY ("quota_window_id") REFERENCES "learning_level2_quota_windows" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "user_learning_unit_progress" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "learning_unit_id" TEXT NOT NULL,
    "learning_unit_version_id" TEXT NOT NULL,
    "progress_status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "progress_percent" DECIMAL NOT NULL DEFAULT 0,
    "required_components_total" INTEGER NOT NULL DEFAULT 0,
    "required_components_completed" INTEGER NOT NULL DEFAULT 0,
    "started_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_activity_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" DATETIME,
    "completion_policy_version" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "user_learning_unit_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_learning_unit_progress_learning_unit_id_fkey" FOREIGN KEY ("learning_unit_id") REFERENCES "learning_units" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_learning_unit_progress_learning_unit_version_id_fkey" FOREIGN KEY ("learning_unit_version_id") REFERENCES "learning_unit_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "user_learning_content_progress" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "learning_unit_version_content_id" TEXT NOT NULL,
    "content_progress_status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "progress_percent" DECIMAL NOT NULL DEFAULT 0,
    "playback_position_seconds" INTEGER,
    "reading_position_anchor" TEXT,
    "reading_progress_percent" DECIMAL,
    "watched_duration_seconds" INTEGER,
    "watched_segments" JSONB,
    "started_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_activity_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "user_learning_content_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_learning_content_progress_learning_unit_version_content_id_fkey" FOREIGN KEY ("learning_unit_version_content_id") REFERENCES "learning_unit_version_contents" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_activity_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "event_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "learning_unit_id" TEXT NOT NULL,
    "learning_unit_version_id" TEXT NOT NULL,
    "learning_unit_version_content_id" TEXT,
    "event_type" TEXT NOT NULL,
    "source_module" TEXT NOT NULL,
    "source_event_at" DATETIME NOT NULL,
    "received_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "progress_percent" DECIMAL,
    "position_seconds" INTEGER,
    "payload_metadata" JSONB,
    "processing_status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "processed_at" DATETIME,
    "rejection_code" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "learning_activity_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_activity_events_learning_unit_id_fkey" FOREIGN KEY ("learning_unit_id") REFERENCES "learning_units" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_activity_events_learning_unit_version_id_fkey" FOREIGN KEY ("learning_unit_version_id") REFERENCES "learning_unit_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_activity_events_learning_unit_version_content_id_fkey" FOREIGN KEY ("learning_unit_version_content_id") REFERENCES "learning_unit_version_contents" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_assessments" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "learning_unit_version_id" TEXT NOT NULL,
    "assessment_code" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "instructions" TEXT,
    "assessment_type" TEXT NOT NULL DEFAULT 'QUIZ',
    "is_required_for_unit_completion" BOOLEAN NOT NULL DEFAULT true,
    "requires_pass_for_completion" BOOLEAN NOT NULL DEFAULT true,
    "pass_score_percent" DECIMAL NOT NULL DEFAULT 70,
    "max_attempts" INTEGER,
    "time_limit_seconds" INTEGER,
    "assessment_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "created_by_user_id" TEXT NOT NULL,
    "reviewed_by_user_id" TEXT,
    "submitted_at" DATETIME,
    "reviewed_at" DATETIME,
    "published_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "learning_assessments_learning_unit_version_id_fkey" FOREIGN KEY ("learning_unit_version_id") REFERENCES "learning_unit_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_assessments_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_assessments_reviewed_by_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_assessment_questions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "assessment_id" TEXT NOT NULL,
    "question_code" TEXT NOT NULL,
    "question_order" INTEGER NOT NULL,
    "question_type" TEXT NOT NULL DEFAULT 'SINGLE_CHOICE',
    "question_text" TEXT NOT NULL,
    "explanation_text" TEXT,
    "points" DECIMAL NOT NULL DEFAULT 50,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "learning_assessment_questions_assessment_id_fkey" FOREIGN KEY ("assessment_id") REFERENCES "learning_assessments" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_assessment_options" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "question_id" TEXT NOT NULL,
    "option_code" TEXT NOT NULL,
    "option_order" INTEGER NOT NULL,
    "option_text" TEXT NOT NULL,
    "is_correct" BOOLEAN NOT NULL DEFAULT false,
    "rationale_text" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "learning_assessment_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "learning_assessment_questions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_assessment_attempts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "assessment_id" TEXT NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "attempt_status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "started_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_activity_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submitted_at" DATETIME,
    "graded_at" DATETIME,
    "points_earned" DECIMAL,
    "points_possible" DECIMAL,
    "score_percent" DECIMAL,
    "passed" BOOLEAN,
    "idempotency_key" TEXT NOT NULL,
    "submission_idempotency_key" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "learning_assessment_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_assessment_attempts_assessment_id_fkey" FOREIGN KEY ("assessment_id") REFERENCES "learning_assessments" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_assessment_answers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "attempt_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "answer_payload" JSONB NOT NULL,
    "is_correct" BOOLEAN,
    "points_awarded" DECIMAL,
    "answered_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "graded_at" DATETIME,
    CONSTRAINT "learning_assessment_answers_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "learning_assessment_attempts" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_assessment_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "learning_assessment_questions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "subscription_packages" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "package_code" TEXT NOT NULL,
    "package_name" TEXT NOT NULL,
    "package_description" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL,
    "package_status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "subscription_package_versions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "subscription_package_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "price_amount" BIGINT NOT NULL,
    "currency_code" TEXT NOT NULL DEFAULT 'IDR',
    "billing_interval_unit" TEXT,
    "billing_interval_count" INTEGER,
    "access_term_mode" TEXT NOT NULL,
    "terms_summary" TEXT NOT NULL,
    "effective_from" DATETIME NOT NULL,
    "effective_to" DATETIME,
    "version_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "created_by_user_id" TEXT NOT NULL,
    "approved_by_user_id" TEXT,
    "approved_at" DATETIME,
    "published_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "subscription_package_versions_subscription_package_id_fkey" FOREIGN KEY ("subscription_package_id") REFERENCES "subscription_packages" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "subscription_package_versions_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "subscription_package_versions_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "subscription_package_benefits" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "package_version_id" TEXT NOT NULL,
    "benefit_code" TEXT NOT NULL,
    "access_mode" TEXT NOT NULL,
    "limit_value" DECIMAL,
    "limit_unit" TEXT,
    "period_value" INTEGER,
    "period_unit" TEXT,
    "rollover_allowed" BOOLEAN NOT NULL DEFAULT false,
    "display_label" TEXT NOT NULL,
    "terms_text" TEXT,
    "display_order" INTEGER NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "subscription_package_benefits_package_version_id_fkey" FOREIGN KEY ("package_version_id") REFERENCES "subscription_package_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_unit_purchase_offers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "learning_unit_id" TEXT NOT NULL,
    "offer_code" TEXT NOT NULL,
    "offer_status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "created_by_user_id" TEXT NOT NULL,
    "updated_by_user_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "learning_unit_purchase_offers_learning_unit_id_fkey" FOREIGN KEY ("learning_unit_id") REFERENCES "learning_units" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_unit_purchase_offers_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_unit_purchase_offers_updated_by_user_id_fkey" FOREIGN KEY ("updated_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "learning_unit_purchase_offer_versions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "purchase_offer_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "price_amount" BIGINT NOT NULL,
    "currency_code" TEXT NOT NULL DEFAULT 'IDR',
    "billing_type" TEXT NOT NULL DEFAULT 'ONE_TIME',
    "access_scope" TEXT NOT NULL DEFAULT 'LEARNING_UNIT',
    "terms_version" TEXT NOT NULL,
    "terms_text" TEXT NOT NULL,
    "effective_from" DATETIME NOT NULL,
    "effective_to" DATETIME,
    "version_status" TEXT NOT NULL DEFAULT 'DRAFT',
    "created_by_user_id" TEXT NOT NULL,
    "approved_by_user_id" TEXT,
    "approved_at" DATETIME,
    "published_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "learning_unit_purchase_offer_versions_purchase_offer_id_fkey" FOREIGN KEY ("purchase_offer_id") REFERENCES "learning_unit_purchase_offers" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_unit_purchase_offer_versions_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "learning_unit_purchase_offer_versions_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "user_learning_unit_purchases" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "learning_unit_id" TEXT NOT NULL,
    "purchase_offer_version_id" TEXT NOT NULL,
    "source_order_id" TEXT NOT NULL,
    "source_order_item_id" TEXT NOT NULL,
    "verified_payment_event_id" TEXT NOT NULL,
    "payment_reference" TEXT NOT NULL,
    "entitlement_status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "purchased_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "suspended_at" DATETIME,
    "revoked_at" DATETIME,
    "status_reason_code" TEXT,
    "status_reason_note" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "user_learning_unit_purchases_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_learning_unit_purchases_learning_unit_id_fkey" FOREIGN KEY ("learning_unit_id") REFERENCES "learning_units" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_learning_unit_purchases_purchase_offer_version_id_fkey" FOREIGN KEY ("purchase_offer_version_id") REFERENCES "learning_unit_purchase_offer_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_learning_unit_purchases_source_order_id_fkey" FOREIGN KEY ("source_order_id") REFERENCES "orders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "user_learning_unit_purchases_source_order_item_id_fkey" FOREIGN KEY ("source_order_item_id") REFERENCES "order_items" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "order_number" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "order_type" TEXT NOT NULL,
    "order_status" TEXT NOT NULL DEFAULT 'CREATED',
    "subscription_action" TEXT,
    "subtotal_amount" BIGINT NOT NULL,
    "discount_amount" BIGINT NOT NULL DEFAULT 0,
    "fee_amount" BIGINT NOT NULL DEFAULT 0,
    "tax_amount" BIGINT NOT NULL DEFAULT 0,
    "total_amount" BIGINT NOT NULL,
    "currency_code" TEXT NOT NULL DEFAULT 'IDR',
    "idempotency_key" TEXT NOT NULL,
    "invoice_number" TEXT NOT NULL,
    "invoice_issued_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "invoice_due_at" DATETIME NOT NULL,
    "checkout_mode" TEXT NOT NULL DEFAULT 'SIMULATED',
    "terms_version" TEXT NOT NULL,
    "terms_accepted_at" DATETIME NOT NULL,
    "expires_at" DATETIME NOT NULL,
    "completed_at" DATETIME,
    "cancelled_at" DATETIME,
    "expired_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "order_id" TEXT NOT NULL,
    "item_type" TEXT NOT NULL,
    "package_version_id" TEXT,
    "purchase_offer_version_id" TEXT,
    "learning_unit_id" TEXT,
    "package_code_snapshot" TEXT,
    "item_name_snapshot" TEXT NOT NULL,
    "item_description_snapshot" TEXT,
    "item_version_snapshot" TEXT,
    "benefit_snapshot" JSONB,
    "access_scope_snapshot" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit_price_amount" BIGINT NOT NULL,
    "line_discount_amount" BIGINT NOT NULL DEFAULT 0,
    "line_total_amount" BIGINT NOT NULL,
    "currency_code" TEXT NOT NULL DEFAULT 'IDR',
    "terms_snapshot" JSONB NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "order_items_package_version_id_fkey" FOREIGN KEY ("package_version_id") REFERENCES "subscription_package_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "order_items_purchase_offer_version_id_fkey" FOREIGN KEY ("purchase_offer_version_id") REFERENCES "learning_unit_purchase_offer_versions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "order_items_learning_unit_id_fkey" FOREIGN KEY ("learning_unit_id") REFERENCES "learning_units" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "order_status_history" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "order_id" TEXT NOT NULL,
    "from_status" TEXT,
    "to_status" TEXT NOT NULL,
    "reason_code" TEXT NOT NULL,
    "actor_type" TEXT NOT NULL,
    "actor_reference" TEXT,
    "source_event_id" TEXT,
    "correlation_id" TEXT,
    "note" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "order_status_history_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "payment_methods" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "method_code" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "method_type" TEXT NOT NULL,
    "institution_code" TEXT,
    "description" TEXT,
    "logo_asset_key" TEXT,
    "lifecycle_status" TEXT NOT NULL DEFAULT 'PLANNED',
    "checkout_mode" TEXT NOT NULL DEFAULT 'LIVE',
    "supported_order_types" JSONB NOT NULL,
    "supported_currencies" JSONB NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "user_fee_amount" BIGINT NOT NULL DEFAULT 0,
    "fee_disclosure" TEXT,
    "effective_from" DATETIME,
    "effective_until" DATETIME,
    "config_version" INTEGER NOT NULL DEFAULT 1,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "payment_method_provider_mappings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "payment_method_id" TEXT NOT NULL,
    "provider_code" TEXT NOT NULL,
    "provider_channel_code" TEXT NOT NULL,
    "environment" TEXT NOT NULL,
    "currency_code" TEXT NOT NULL DEFAULT 'IDR',
    "supported_order_types" JSONB NOT NULL,
    "minimum_amount" BIGINT,
    "maximum_amount" BIGINT,
    "provider_fee_model" TEXT,
    "provider_fee_reference" TEXT,
    "secret_reference" TEXT,
    "activation_evidence_reference" TEXT,
    "agreement_reference" TEXT,
    "capability_status" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "last_health_checked_at" DATETIME,
    "availability_valid_until" DATETIME,
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "effective_from" DATETIME,
    "effective_until" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "payment_method_provider_mappings_payment_method_id_fkey" FOREIGN KEY ("payment_method_id") REFERENCES "payment_methods" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "payment_method_status_history" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "payment_method_id" TEXT NOT NULL,
    "provider_mapping_id" TEXT,
    "from_status" TEXT,
    "to_status" TEXT NOT NULL,
    "change_type" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "actor_type" TEXT NOT NULL,
    "approval_reference" TEXT,
    "config_version" INTEGER NOT NULL,
    "correlation_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_method_status_history_payment_method_id_fkey" FOREIGN KEY ("payment_method_id") REFERENCES "payment_methods" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payment_method_status_history_provider_mapping_id_fkey" FOREIGN KEY ("provider_mapping_id") REFERENCES "payment_method_provider_mappings" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "payment_method_status_history_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "event_type" TEXT NOT NULL,
    "module_code" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "actor_type" TEXT NOT NULL DEFAULT 'USER',
    "target_entity" TEXT,
    "target_id" TEXT,
    "result" TEXT NOT NULL DEFAULT 'SUCCESS',
    "correlation_id" TEXT,
    "metadata" JSONB,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "users_account_status_idx" ON "users"("account_status");

-- CreateIndex
CREATE UNIQUE INDEX "users_contact_type_contact_value_key" ON "users"("contact_type", "contact_value");

-- CreateIndex
CREATE INDEX "user_consents_user_id_consent_type_action_at_idx" ON "user_consents"("user_id", "consent_type", "action_at");

-- CreateIndex
CREATE INDEX "user_contact_change_requests_user_id_status_idx" ON "user_contact_change_requests"("user_id", "status");

-- CreateIndex
CREATE INDEX "user_contact_change_requests_new_contact_type_new_contact_value_idx" ON "user_contact_change_requests"("new_contact_type", "new_contact_value");

-- CreateIndex
CREATE INDEX "verification_challenges_user_id_purpose_created_at_idx" ON "verification_challenges"("user_id", "purpose", "created_at");

-- CreateIndex
CREATE INDEX "verification_challenges_contact_change_request_id_idx" ON "verification_challenges"("contact_change_request_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_session_token_hash_key" ON "user_sessions"("session_token_hash");

-- CreateIndex
CREATE INDEX "user_sessions_user_id_idx" ON "user_sessions"("user_id");

-- CreateIndex
CREATE INDEX "user_sessions_status_expires_at_idx" ON "user_sessions"("status", "expires_at");

-- CreateIndex
CREATE INDEX "risk_assessment_templates_status_effective_from_effective_until_idx" ON "risk_assessment_templates"("status", "effective_from", "effective_until");

-- CreateIndex
CREATE UNIQUE INDEX "risk_assessment_templates_template_code_version_key" ON "risk_assessment_templates"("template_code", "version");

-- CreateIndex
CREATE INDEX "risk_assessment_questions_template_id_is_active_display_order_idx" ON "risk_assessment_questions"("template_id", "is_active", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "risk_assessment_questions_template_id_question_code_key" ON "risk_assessment_questions"("template_id", "question_code");

-- CreateIndex
CREATE UNIQUE INDEX "risk_assessment_questions_template_id_display_order_key" ON "risk_assessment_questions"("template_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "risk_assessment_options_question_id_option_code_key" ON "risk_assessment_options"("question_id", "option_code");

-- CreateIndex
CREATE UNIQUE INDEX "risk_assessment_options_question_id_display_order_key" ON "risk_assessment_options"("question_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "risk_assessment_options_id_question_id_key" ON "risk_assessment_options"("id", "question_id");

-- CreateIndex
CREATE INDEX "risk_assessment_attempts_user_id_status_updated_at_idx" ON "risk_assessment_attempts"("user_id", "status", "updated_at");

-- CreateIndex
CREATE INDEX "risk_assessment_attempts_template_id_status_idx" ON "risk_assessment_attempts"("template_id", "status");

-- CreateIndex
CREATE INDEX "risk_assessment_answers_selected_option_id_idx" ON "risk_assessment_answers"("selected_option_id");

-- CreateIndex
CREATE UNIQUE INDEX "risk_assessment_answers_attempt_id_question_id_key" ON "risk_assessment_answers"("attempt_id", "question_id");

-- CreateIndex
CREATE INDEX "risk_scoring_rule_sets_template_id_status_effective_from_effective_until_idx" ON "risk_scoring_rule_sets"("template_id", "status", "effective_from", "effective_until");

-- CreateIndex
CREATE UNIQUE INDEX "risk_scoring_rule_sets_template_id_rule_set_code_version_key" ON "risk_scoring_rule_sets"("template_id", "rule_set_code", "version");

-- CreateIndex
CREATE UNIQUE INDEX "risk_scoring_question_rules_rule_set_id_question_id_key" ON "risk_scoring_question_rules"("rule_set_id", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "risk_scoring_question_rules_id_question_id_key" ON "risk_scoring_question_rules"("id", "question_id");

-- CreateIndex
CREATE INDEX "risk_scoring_option_rules_rule_set_id_question_id_option_id_idx" ON "risk_scoring_option_rules"("rule_set_id", "question_id", "option_id");

-- CreateIndex
CREATE UNIQUE INDEX "risk_scoring_option_rules_question_rule_id_option_id_key" ON "risk_scoring_option_rules"("question_rule_id", "option_id");

-- CreateIndex
CREATE INDEX "risk_scoring_classification_bands_rule_set_id_score_min_score_max_idx" ON "risk_scoring_classification_bands"("rule_set_id", "score_min", "score_max");

-- CreateIndex
CREATE UNIQUE INDEX "risk_scoring_classification_bands_rule_set_id_risk_category_key" ON "risk_scoring_classification_bands"("rule_set_id", "risk_category");

-- CreateIndex
CREATE INDEX "risk_assessment_results_attempt_id_is_current_idx" ON "risk_assessment_results"("attempt_id", "is_current");

-- CreateIndex
CREATE UNIQUE INDEX "risk_assessment_results_attempt_id_rule_set_id_key" ON "risk_assessment_results"("attempt_id", "rule_set_id");

-- CreateIndex
CREATE INDEX "risk_assessment_score_details_result_id_idx" ON "risk_assessment_score_details"("result_id");

-- CreateIndex
CREATE INDEX "risk_assessment_score_details_answer_id_idx" ON "risk_assessment_score_details"("answer_id");

-- CreateIndex
CREATE INDEX "risk_assessment_score_details_question_id_idx" ON "risk_assessment_score_details"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "risk_assessment_score_details_result_id_question_id_key" ON "risk_assessment_score_details"("result_id", "question_id");

-- CreateIndex
CREATE INDEX "financial_readiness_rule_sets_template_id_status_effective_from_effective_until_idx" ON "financial_readiness_rule_sets"("template_id", "status", "effective_from", "effective_until");

-- CreateIndex
CREATE UNIQUE INDEX "financial_readiness_rule_sets_template_id_rule_set_code_version_key" ON "financial_readiness_rule_sets"("template_id", "rule_set_code", "version");

-- CreateIndex
CREATE INDEX "financial_readiness_criteria_rule_set_id_question_id_idx" ON "financial_readiness_criteria"("rule_set_id", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "financial_readiness_criteria_rule_set_id_criterion_code_key" ON "financial_readiness_criteria"("rule_set_id", "criterion_code");

-- CreateIndex
CREATE UNIQUE INDEX "financial_readiness_criteria_rule_set_id_question_id_criterion_code_key" ON "financial_readiness_criteria"("rule_set_id", "question_id", "criterion_code");

-- CreateIndex
CREATE INDEX "financial_readiness_criterion_options_criterion_id_idx" ON "financial_readiness_criterion_options"("criterion_id");

-- CreateIndex
CREATE INDEX "financial_readiness_criterion_options_option_id_idx" ON "financial_readiness_criterion_options"("option_id");

-- CreateIndex
CREATE UNIQUE INDEX "financial_readiness_criterion_options_criterion_id_option_id_key" ON "financial_readiness_criterion_options"("criterion_id", "option_id");

-- CreateIndex
CREATE INDEX "asset_allocation_illustration_sets_risk_category_status_effective_from_effective_until_idx" ON "asset_allocation_illustration_sets"("risk_category", "status", "effective_from", "effective_until");

-- CreateIndex
CREATE UNIQUE INDEX "asset_allocation_illustration_sets_allocation_set_code_version_risk_category_key" ON "asset_allocation_illustration_sets"("allocation_set_code", "version", "risk_category");

-- CreateIndex
CREATE INDEX "asset_allocation_illustration_components_illustration_set_id_display_order_idx" ON "asset_allocation_illustration_components"("illustration_set_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "asset_allocation_illustration_components_illustration_set_id_component_code_key" ON "asset_allocation_illustration_components"("illustration_set_id", "component_code");

-- CreateIndex
CREATE UNIQUE INDEX "asset_allocation_illustration_components_illustration_set_id_display_order_key" ON "asset_allocation_illustration_components"("illustration_set_id", "display_order");

-- CreateIndex
CREATE INDEX "financial_readiness_results_user_id_evaluated_at_idx" ON "financial_readiness_results"("user_id", "evaluated_at");

-- CreateIndex
CREATE INDEX "financial_readiness_results_attempt_id_idx" ON "financial_readiness_results"("attempt_id");

-- CreateIndex
CREATE INDEX "financial_readiness_results_rule_set_id_evaluated_at_idx" ON "financial_readiness_results"("rule_set_id", "evaluated_at");

-- CreateIndex
CREATE INDEX "financial_readiness_results_risk_assessment_result_id_idx" ON "financial_readiness_results"("risk_assessment_result_id");

-- CreateIndex
CREATE UNIQUE INDEX "financial_readiness_results_attempt_id_rule_set_id_key" ON "financial_readiness_results"("attempt_id", "rule_set_id");

-- CreateIndex
CREATE INDEX "learning_path_templates_status_effective_from_effective_until_idx" ON "learning_path_templates"("status", "effective_from", "effective_until");

-- CreateIndex
CREATE INDEX "learning_path_templates_target_readiness_status_code_target_risk_category_code_target_learning_stage_code_match_priority_idx" ON "learning_path_templates"("target_readiness_status_code", "target_risk_category_code", "target_learning_stage_code", "match_priority");

-- CreateIndex
CREATE UNIQUE INDEX "learning_path_templates_template_code_version_key" ON "learning_path_templates"("template_code", "version");

-- CreateIndex
CREATE UNIQUE INDEX "learning_path_template_items_template_id_sequence_order_key" ON "learning_path_template_items"("template_id", "sequence_order");

-- CreateIndex
CREATE UNIQUE INDEX "learning_path_template_items_template_id_learning_unit_id_key" ON "learning_path_template_items"("template_id", "learning_unit_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_learning_path_assignments_idempotency_key_key" ON "user_learning_path_assignments"("idempotency_key");

-- CreateIndex
CREATE INDEX "user_learning_path_assignments_user_id_assignment_status_assigned_at_idx" ON "user_learning_path_assignments"("user_id", "assignment_status", "assigned_at");

-- CreateIndex
CREATE INDEX "user_learning_path_assignments_template_id_idx" ON "user_learning_path_assignments"("template_id");

-- CreateIndex
CREATE INDEX "user_learning_path_assignments_risk_assessment_result_id_idx" ON "user_learning_path_assignments"("risk_assessment_result_id");

-- CreateIndex
CREATE INDEX "user_learning_path_assignments_financial_readiness_result_id_idx" ON "user_learning_path_assignments"("financial_readiness_result_id");

-- CreateIndex
CREATE UNIQUE INDEX "education_topics_topic_code_key" ON "education_topics"("topic_code");

-- CreateIndex
CREATE UNIQUE INDEX "education_topics_slug_key" ON "education_topics"("slug");

-- CreateIndex
CREATE INDEX "education_topics_topic_status_display_order_topic_name_idx" ON "education_topics"("topic_status", "display_order", "topic_name");

-- CreateIndex
CREATE UNIQUE INDEX "education_articles_article_code_key" ON "education_articles"("article_code");

-- CreateIndex
CREATE UNIQUE INDEX "education_articles_slug_key" ON "education_articles"("slug");

-- CreateIndex
CREATE INDEX "education_articles_publication_status_last_published_at_idx" ON "education_articles"("publication_status", "last_published_at");

-- CreateIndex
CREATE INDEX "education_articles_owner_user_id_idx" ON "education_articles"("owner_user_id");

-- CreateIndex
CREATE INDEX "education_article_versions_article_id_version_number_idx" ON "education_article_versions"("article_id", "version_number");

-- CreateIndex
CREATE INDEX "education_article_versions_version_status_submitted_at_idx" ON "education_article_versions"("version_status", "submitted_at");

-- CreateIndex
CREATE INDEX "education_article_versions_education_level_code_version_status_idx" ON "education_article_versions"("education_level_code", "version_status");

-- CreateIndex
CREATE INDEX "education_article_versions_published_at_idx" ON "education_article_versions"("published_at");

-- CreateIndex
CREATE UNIQUE INDEX "education_article_versions_article_id_version_number_key" ON "education_article_versions"("article_id", "version_number");

-- CreateIndex
CREATE INDEX "education_article_version_topics_topic_id_article_version_id_idx" ON "education_article_version_topics"("topic_id", "article_version_id");

-- CreateIndex
CREATE INDEX "education_article_sources_article_version_id_display_order_idx" ON "education_article_sources"("article_version_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "education_videos_video_code_key" ON "education_videos"("video_code");

-- CreateIndex
CREATE UNIQUE INDEX "education_videos_slug_key" ON "education_videos"("slug");

-- CreateIndex
CREATE INDEX "education_videos_publication_status_last_published_at_idx" ON "education_videos"("publication_status", "last_published_at");

-- CreateIndex
CREATE INDEX "education_videos_owner_user_id_idx" ON "education_videos"("owner_user_id");

-- CreateIndex
CREATE INDEX "education_video_versions_video_id_version_number_idx" ON "education_video_versions"("video_id", "version_number");

-- CreateIndex
CREATE INDEX "education_video_versions_version_status_submitted_at_idx" ON "education_video_versions"("version_status", "submitted_at");

-- CreateIndex
CREATE INDEX "education_video_versions_education_level_code_version_status_idx" ON "education_video_versions"("education_level_code", "version_status");

-- CreateIndex
CREATE INDEX "education_video_versions_media_processing_status_idx" ON "education_video_versions"("media_processing_status");

-- CreateIndex
CREATE INDEX "education_video_versions_published_at_idx" ON "education_video_versions"("published_at");

-- CreateIndex
CREATE UNIQUE INDEX "education_video_versions_video_id_version_number_key" ON "education_video_versions"("video_id", "version_number");

-- CreateIndex
CREATE INDEX "education_video_version_topics_topic_id_video_version_id_idx" ON "education_video_version_topics"("topic_id", "video_version_id");

-- CreateIndex
CREATE INDEX "education_video_version_text_tracks_video_version_id_track_status_idx" ON "education_video_version_text_tracks"("video_version_id", "track_status");

-- CreateIndex
CREATE INDEX "education_video_version_text_tracks_language_code_track_type_idx" ON "education_video_version_text_tracks"("language_code", "track_type");

-- CreateIndex
CREATE UNIQUE INDEX "education_video_version_text_tracks_video_version_id_track_type_language_code_track_format_key" ON "education_video_version_text_tracks"("video_version_id", "track_type", "language_code", "track_format");

-- CreateIndex
CREATE INDEX "education_video_sources_video_version_id_idx" ON "education_video_sources"("video_version_id");

-- CreateIndex
CREATE INDEX "education_video_sources_rights_basis_code_valid_until_idx" ON "education_video_sources"("rights_basis_code", "valid_until");

-- CreateIndex
CREATE UNIQUE INDEX "learning_units_unit_code_key" ON "learning_units"("unit_code");

-- CreateIndex
CREATE UNIQUE INDEX "learning_units_slug_key" ON "learning_units"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "learning_units_current_published_version_id_key" ON "learning_units"("current_published_version_id");

-- CreateIndex
CREATE INDEX "learning_units_publication_status_published_at_idx" ON "learning_units"("publication_status", "published_at");

-- CreateIndex
CREATE INDEX "learning_units_level_code_publication_status_idx" ON "learning_units"("level_code", "publication_status");

-- CreateIndex
CREATE INDEX "learning_units_owner_user_id_idx" ON "learning_units"("owner_user_id");

-- CreateIndex
CREATE INDEX "learning_unit_versions_learning_unit_id_version_number_idx" ON "learning_unit_versions"("learning_unit_id", "version_number");

-- CreateIndex
CREATE INDEX "learning_unit_versions_level_code_version_status_idx" ON "learning_unit_versions"("level_code", "version_status");

-- CreateIndex
CREATE INDEX "learning_unit_versions_version_status_published_at_idx" ON "learning_unit_versions"("version_status", "published_at");

-- CreateIndex
CREATE UNIQUE INDEX "learning_unit_versions_learning_unit_id_version_number_key" ON "learning_unit_versions"("learning_unit_id", "version_number");

-- CreateIndex
CREATE INDEX "learning_unit_version_contents_learning_unit_version_id_display_order_idx" ON "learning_unit_version_contents"("learning_unit_version_id", "display_order");

-- CreateIndex
CREATE INDEX "learning_unit_version_contents_article_version_id_idx" ON "learning_unit_version_contents"("article_version_id");

-- CreateIndex
CREATE INDEX "learning_unit_version_contents_video_version_id_idx" ON "learning_unit_version_contents"("video_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_unit_version_contents_learning_unit_version_id_display_order_key" ON "learning_unit_version_contents"("learning_unit_version_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "learning_unit_version_contents_learning_unit_version_id_article_version_id_key" ON "learning_unit_version_contents"("learning_unit_version_id", "article_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_unit_version_contents_learning_unit_version_id_video_version_id_key" ON "learning_unit_version_contents"("learning_unit_version_id", "video_version_id");

-- CreateIndex
CREATE INDEX "learning_level2_quota_windows_user_id_window_status_idx" ON "learning_level2_quota_windows"("user_id", "window_status");

-- CreateIndex
CREATE INDEX "learning_level2_quota_windows_user_id_window_expires_at_idx" ON "learning_level2_quota_windows"("user_id", "window_expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "learning_level2_quota_consumptions_idempotency_key_key" ON "learning_level2_quota_consumptions"("idempotency_key");

-- CreateIndex
CREATE INDEX "learning_level2_quota_consumptions_user_id_consumed_at_idx" ON "learning_level2_quota_consumptions"("user_id", "consumed_at");

-- CreateIndex
CREATE INDEX "learning_level2_quota_consumptions_quota_window_id_consumption_status_idx" ON "learning_level2_quota_consumptions"("quota_window_id", "consumption_status");

-- CreateIndex
CREATE INDEX "learning_level2_quota_consumptions_learning_unit_id_idx" ON "learning_level2_quota_consumptions"("learning_unit_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_level2_quota_consumptions_quota_window_id_learning_unit_id_key" ON "learning_level2_quota_consumptions"("quota_window_id", "learning_unit_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_level2_access_decisions_request_id_key" ON "learning_level2_access_decisions"("request_id");

-- CreateIndex
CREATE INDEX "learning_level2_access_decisions_user_id_decided_at_idx" ON "learning_level2_access_decisions"("user_id", "decided_at");

-- CreateIndex
CREATE INDEX "learning_level2_access_decisions_learning_unit_id_decided_at_idx" ON "learning_level2_access_decisions"("learning_unit_id", "decided_at");

-- CreateIndex
CREATE INDEX "learning_level2_access_decisions_decision_status_decided_at_idx" ON "learning_level2_access_decisions"("decision_status", "decided_at");

-- CreateIndex
CREATE INDEX "user_learning_unit_progress_user_id_last_activity_at_idx" ON "user_learning_unit_progress"("user_id", "last_activity_at");

-- CreateIndex
CREATE INDEX "user_learning_unit_progress_user_id_progress_status_idx" ON "user_learning_unit_progress"("user_id", "progress_status");

-- CreateIndex
CREATE INDEX "user_learning_unit_progress_learning_unit_id_progress_status_idx" ON "user_learning_unit_progress"("learning_unit_id", "progress_status");

-- CreateIndex
CREATE INDEX "user_learning_unit_progress_learning_unit_version_id_idx" ON "user_learning_unit_progress"("learning_unit_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_learning_unit_progress_user_id_learning_unit_version_id_key" ON "user_learning_unit_progress"("user_id", "learning_unit_version_id");

-- CreateIndex
CREATE INDEX "user_learning_content_progress_user_id_last_activity_at_idx" ON "user_learning_content_progress"("user_id", "last_activity_at");

-- CreateIndex
CREATE INDEX "user_learning_content_progress_learning_unit_version_content_id_idx" ON "user_learning_content_progress"("learning_unit_version_content_id");

-- CreateIndex
CREATE INDEX "user_learning_content_progress_user_id_content_progress_status_idx" ON "user_learning_content_progress"("user_id", "content_progress_status");

-- CreateIndex
CREATE UNIQUE INDEX "user_learning_content_progress_user_id_learning_unit_version_content_id_key" ON "user_learning_content_progress"("user_id", "learning_unit_version_content_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_activity_events_event_id_key" ON "learning_activity_events"("event_id");

-- CreateIndex
CREATE INDEX "learning_activity_events_user_id_received_at_idx" ON "learning_activity_events"("user_id", "received_at");

-- CreateIndex
CREATE INDEX "learning_activity_events_learning_unit_id_source_event_at_idx" ON "learning_activity_events"("learning_unit_id", "source_event_at");

-- CreateIndex
CREATE INDEX "learning_activity_events_processing_status_received_at_idx" ON "learning_activity_events"("processing_status", "received_at");

-- CreateIndex
CREATE INDEX "learning_activity_events_learning_unit_version_content_id_source_event_at_idx" ON "learning_activity_events"("learning_unit_version_content_id", "source_event_at");

-- CreateIndex
CREATE INDEX "learning_assessments_learning_unit_version_id_assessment_status_idx" ON "learning_assessments"("learning_unit_version_id", "assessment_status");

-- CreateIndex
CREATE INDEX "learning_assessments_assessment_code_version_number_idx" ON "learning_assessments"("assessment_code", "version_number");

-- CreateIndex
CREATE UNIQUE INDEX "learning_assessments_learning_unit_version_id_assessment_code_version_number_key" ON "learning_assessments"("learning_unit_version_id", "assessment_code", "version_number");

-- CreateIndex
CREATE UNIQUE INDEX "learning_assessment_questions_assessment_id_question_code_key" ON "learning_assessment_questions"("assessment_id", "question_code");

-- CreateIndex
CREATE UNIQUE INDEX "learning_assessment_questions_assessment_id_question_order_key" ON "learning_assessment_questions"("assessment_id", "question_order");

-- CreateIndex
CREATE UNIQUE INDEX "learning_assessment_options_question_id_option_code_key" ON "learning_assessment_options"("question_id", "option_code");

-- CreateIndex
CREATE UNIQUE INDEX "learning_assessment_options_question_id_option_order_key" ON "learning_assessment_options"("question_id", "option_order");

-- CreateIndex
CREATE UNIQUE INDEX "learning_assessment_attempts_idempotency_key_key" ON "learning_assessment_attempts"("idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "learning_assessment_attempts_submission_idempotency_key_key" ON "learning_assessment_attempts"("submission_idempotency_key");

-- CreateIndex
CREATE INDEX "learning_assessment_attempts_user_id_assessment_id_attempt_number_idx" ON "learning_assessment_attempts"("user_id", "assessment_id", "attempt_number");

-- CreateIndex
CREATE INDEX "learning_assessment_attempts_user_id_started_at_idx" ON "learning_assessment_attempts"("user_id", "started_at");

-- CreateIndex
CREATE INDEX "learning_assessment_attempts_assessment_id_attempt_status_idx" ON "learning_assessment_attempts"("assessment_id", "attempt_status");

-- CreateIndex
CREATE UNIQUE INDEX "learning_assessment_attempts_user_id_assessment_id_attempt_number_key" ON "learning_assessment_attempts"("user_id", "assessment_id", "attempt_number");

-- CreateIndex
CREATE UNIQUE INDEX "learning_assessment_answers_attempt_id_question_id_key" ON "learning_assessment_answers"("attempt_id", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_packages_package_code_key" ON "subscription_packages"("package_code");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_packages_display_order_key" ON "subscription_packages"("display_order");

-- CreateIndex
CREATE INDEX "subscription_package_versions_subscription_package_id_version_status_effective_from_idx" ON "subscription_package_versions"("subscription_package_id", "version_status", "effective_from");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_package_versions_subscription_package_id_version_number_key" ON "subscription_package_versions"("subscription_package_id", "version_number");

-- CreateIndex
CREATE INDEX "subscription_package_benefits_package_version_id_display_order_idx" ON "subscription_package_benefits"("package_version_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_package_benefits_package_version_id_benefit_code_key" ON "subscription_package_benefits"("package_version_id", "benefit_code");

-- CreateIndex
CREATE UNIQUE INDEX "learning_unit_purchase_offers_learning_unit_id_key" ON "learning_unit_purchase_offers"("learning_unit_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_unit_purchase_offers_offer_code_key" ON "learning_unit_purchase_offers"("offer_code");

-- CreateIndex
CREATE INDEX "learning_unit_purchase_offer_versions_purchase_offer_id_version_status_effective_from_idx" ON "learning_unit_purchase_offer_versions"("purchase_offer_id", "version_status", "effective_from");

-- CreateIndex
CREATE UNIQUE INDEX "learning_unit_purchase_offer_versions_purchase_offer_id_version_number_key" ON "learning_unit_purchase_offer_versions"("purchase_offer_id", "version_number");

-- CreateIndex
CREATE UNIQUE INDEX "user_learning_unit_purchases_source_order_item_id_key" ON "user_learning_unit_purchases"("source_order_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_learning_unit_purchases_verified_payment_event_id_key" ON "user_learning_unit_purchases"("verified_payment_event_id");

-- CreateIndex
CREATE INDEX "user_learning_unit_purchases_user_id_entitlement_status_purchased_at_idx" ON "user_learning_unit_purchases"("user_id", "entitlement_status", "purchased_at");

-- CreateIndex
CREATE INDEX "user_learning_unit_purchases_user_id_learning_unit_id_entitlement_status_idx" ON "user_learning_unit_purchases"("user_id", "learning_unit_id", "entitlement_status");

-- CreateIndex
CREATE UNIQUE INDEX "orders_order_number_key" ON "orders"("order_number");

-- CreateIndex
CREATE UNIQUE INDEX "orders_invoice_number_key" ON "orders"("invoice_number");

-- CreateIndex
CREATE INDEX "orders_user_id_created_at_idx" ON "orders"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "orders_order_status_expires_at_idx" ON "orders"("order_status", "expires_at");

-- CreateIndex
CREATE INDEX "orders_order_type_created_at_idx" ON "orders"("order_type", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "orders_user_id_idempotency_key_key" ON "orders"("user_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "order_items_order_id_key" ON "order_items"("order_id");

-- CreateIndex
CREATE INDEX "order_items_package_version_id_idx" ON "order_items"("package_version_id");

-- CreateIndex
CREATE INDEX "order_items_purchase_offer_version_id_idx" ON "order_items"("purchase_offer_version_id");

-- CreateIndex
CREATE INDEX "order_items_learning_unit_id_idx" ON "order_items"("learning_unit_id");

-- CreateIndex
CREATE INDEX "order_status_history_order_id_created_at_idx" ON "order_status_history"("order_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "order_status_history_source_event_id_to_status_key" ON "order_status_history"("source_event_id", "to_status");

-- CreateIndex
CREATE UNIQUE INDEX "payment_methods_method_code_key" ON "payment_methods"("method_code");

-- CreateIndex
CREATE INDEX "payment_methods_lifecycle_status_display_order_idx" ON "payment_methods"("lifecycle_status", "display_order");

-- CreateIndex
CREATE INDEX "payment_method_provider_mappings_payment_method_id_environment_currency_code_is_enabled_idx" ON "payment_method_provider_mappings"("payment_method_id", "environment", "currency_code", "is_enabled");

-- CreateIndex
CREATE INDEX "payment_method_provider_mappings_capability_status_availability_valid_until_idx" ON "payment_method_provider_mappings"("capability_status", "availability_valid_until");

-- CreateIndex
CREATE UNIQUE INDEX "payment_method_provider_mappings_provider_code_provider_channel_code_environment_currency_code_key" ON "payment_method_provider_mappings"("provider_code", "provider_channel_code", "environment", "currency_code");

-- CreateIndex
CREATE INDEX "payment_method_status_history_payment_method_id_created_at_idx" ON "payment_method_status_history"("payment_method_id", "created_at");

-- CreateIndex
CREATE INDEX "payment_method_status_history_provider_mapping_id_created_at_idx" ON "payment_method_status_history"("provider_mapping_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_module_code_event_type_created_at_idx" ON "audit_logs"("module_code", "event_type", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_user_id_created_at_idx" ON "audit_logs"("actor_user_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_target_entity_target_id_idx" ON "audit_logs"("target_entity", "target_id");
