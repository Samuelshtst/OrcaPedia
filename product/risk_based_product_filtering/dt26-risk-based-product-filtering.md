# DT-26: Database Requirement — Risk-Based Product Filtering

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-26 |
| ID Product Backlog | PB-26 |
| Nama fitur | Risk-Based Product Filtering |
| Urutan prioritas | 27 dari 30 |
| Prioritas | Must |
| Fase | Phase 1 — Core Platform & Education MVP |
| Keputusan | **Perlu — 3 entitas konfigurasi baru** |
| Entitas baru | `product_filter_rule_sets`, `product_filter_profile_rules`, `product_risk_label_mappings` |
| Source of truth | PB-26 untuk versioned filtering methodology/profile rules dan mapping product-risk source labels; PB-05/PB-06/PB-07 untuk personal context; PB-22/PB-25 untuk product risk facts; PB-24 untuk product master |
| Dependency utama | PB-03, PB-05, PB-06, PB-07, PB-22, PB-24, PB-25, PB-30; central schema |
| Dokumen terkait | PRD §5.7, §6.1–§6.2, §7.2, §7.6, §8.3–§8.7; BR-05–BR-10, BR-36–BR-43; US-26; UF-26; DT-05–DT-07, DT-22, DT-24, DT-25, DT-30 |

## 2. Tujuan Database Requirement

PB-26 memerlukan penyimpanan konfigurasi ruleset yang berversi, profile-to-product filter criteria, serta mapping label risiko produk berdasarkan taksonomi sumber. Konfigurasi harus dapat direview, disetujui, diberlakukan pada effective period tertentu, direproduksi, dan diaudit. Hasil filtering dihitung saat request berdasarkan sumber data pemilik; PB-26 tidak perlu menyimpan snapshot hasil filter atau jawaban mentah pengguna pada baseline.

**Prinsip utama:** perbandingan profil risiko pengguna dengan label risiko produk tidak boleh menggunakan asumsi bahwa keduanya memiliki skala yang sama. PB-06 menghasilkan kategori risiko pengguna (`CONSERVATIVE`, `MODERATE`, `AGGRESSIVE`). PB-22/PB-25 dapat menyimpan label risiko produk sebagaimana dinyatakan sumber. PB-26 memerlukan mapping yang secara eksplisit menghubungkan source scheme dan source label ke ordinal comparison level melalui konfigurasi yang disetujui.

Jika source scheme tidak jelas, mapping belum disetujui, atau atribut risk label tidak tersedia/fresh, sistem tidak melakukan risk-band comparison untuk produk tersebut. Filter faktual non-risk dari PB-24 tetap dapat digunakan.

Semua entitas harus masuk ke satu database/schema terpusat OrcaPedia melalui schema-first workflow (misalnya `db/schema.prisma` sesuai standar proyek). Tidak dibuat database terpisah untuk PB-26.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU database — tiga entitas baru.** Kebutuhan persisten timbul karena metodologi filtering dan cross-scheme risk mapping harus terkendali versinya, dapat disetujui, memiliki effective period, dan tidak berubah diam-diam. Penyimpanan hasil per user tidak ditambahkan karena hasil dapat dihitung dari source of truth dan konfigurasi; menyimpan hasil personal tanpa kebutuhan retensi yang jelas justru menggandakan data sensitif.

### 3.1 Entitas Baru

| No. | Entitas | Fungsi | Alasan |
|---:|---|---|---|
| 1 | `product_filter_rule_sets` | Header keluarga/version ruleset, status review/publication, version, methodology code, schema version, effective period, environment, approval metadata, dan config hash. | Memastikan setiap personalized filter menggunakan konfigurasi yang immutable, approved, dan dapat ditelusuri. |
| 2 | `product_filter_profile_rules` | Aturan per kombinasi kategori risiko pengguna dan question/option code tujuan/horizon, termasuk risk threshold, filter criteria, sort priority, warning policy, dan reason code. | Memisahkan aturan profil dari kode UI dan membuat kombinasi kriteria dapat dikendalikan serta divalidasi. |
| 3 | `product_risk_label_mappings` | Mapping exact source scheme + source label ke comparison level/rank dalam satu ruleset, beserta display/source notes. | Mencegah label dari taksonomi berbeda dibandingkan tanpa mapping yang disetujui; unknown label harus tetap unknown. |

### 3.2 Entitas Existing yang Digunakan Kembali

| Entitas/Domain | Pemilik | Penggunaan PB-26 |
|---|---|---|
| `users`, `user_sessions` | PB-02/PB-03 | Authenticated identity dan session validation; tidak dibuat ulang. |
| `risk_assessment_attempts` | PB-05 | Memastikan attempt `SUBMITTED`, ownership, template version, dan submitted time. |
| `risk_assessment_answers` | PB-05 | Read-only goal/horizon answers melalui question/option code; raw answer tidak disalin. |
| `risk_assessment_questions`, `risk_assessment_options` | PB-05 | Validasi question category/code, option code, dan keterkaitan template. |
| `risk_assessment_results` | PB-06 | Current `risk_category`, attempt ID, scoring result ID; tidak dihitung ulang. |
| Financial readiness results/rules | PB-07 | Read-only readiness context; bukan kategori risiko atau filter risk class. |
| `mutual_fund_products`, `investment_managers`, `product_data_sources` | PB-24 | Canonical product ID, kategori, MI, publication status, provenance master. |
| `ffs_source_documents`, `ffs_snapshots`, `ffs_metric_values` | PB-22 | Product risk fact atau field sumber bila ada dalam dokumen/FFS; PB-26 tidak mengubah. |
| `product_detail_versions`, `product_detail_source_refs` | PB-25 | Fallback product-level risk label hanya jika source eksplisit dan belum ada pada PB-22. |
| Generic RBAC, audit, approval event, config governance | PB-30/platform | Actor authorization, review/publish audit, security events. |
| Product catalogue query/index | PB-24 | Candidate set dan basic filter; PB-26 tidak membuat duplicate product catalogue. |

### 3.3 Entitas yang Tidak Dibuat pada Baseline

- Tidak membuat `users`, `risk_profiles`, `risk_assessment_results`, `risk_assessment_answers`, atau `financial_readiness_results` duplikat; gunakan PB-02/PB-05/PB-06/PB-07.
- Tidak membuat `products`, `mutual_fund_products`, `investment_managers`, `product_categories`, atau APERD mapping; gunakan PB-24/PB-27.
- Tidak membuat `product_risk_labels` sebagai duplicate product data; label tetap dimiliki PB-22/PB-25.
- Tidak membuat table `user_product_recommendations`, `suitable_products`, `investment_advice`, atau `risk_suitability_decisions`; PB-26 bukan mesin suitability resmi atau advisory.
- Tidak membuat `product_filter_results`, `product_filter_result_items`, atau persistent ranking history pada baseline; hasil dihitung per request dan tidak menjadi rekam rekomendasi personal.
- Tidak membuat tabel raw filter event berisi jawaban, skor, tujuan finansial, atau profil lengkap. Telemetry minimum dapat memakai platform observability tanpa menyalin data pribadi.
- Tidak membuat table `product_filter_user_preferences` kecuali kelak ada kebutuhan eksplisit menyimpan preference user dan consent/retention policy ditetapkan melalui PB-30/ADR.
- Tidak membuat duplicate source provenance; gunakan `product_data_sources`, `ffs_source_documents`, `ffs_snapshots`, dan `product_detail_source_refs` sesuai pemilik.
- Tidak membuat ranking berdasarkan commission, sponsorship, referral fee, atau promosi tersembunyi.

## 4. Data yang Dibutuhkan Fitur

### 4.1 Personal Context (Read-only)

| Data | Tipe/kontrak | Validasi/Aturan | Source of truth |
|---|---|---|---|
| `authenticated_user_id` | UUID | Diambil dari server-side auth context, bukan request body. | PB-03 |
| `risk_assessment_result_id` | UUID | Current result; harus dimiliki user context. | PB-06 |
| `risk_category` | ENUM/VARCHAR | Hanya `CONSERVATIVE`, `MODERATE`, `AGGRESSIVE`. | PB-06 |
| `attempt_id` | UUID | Attempt harus `SUBMITTED`, owner sama, tidak abandoned. | PB-05 |
| `template_id` / `template_version` | UUID/version | Memvalidasi question/option mapping. | PB-05 |
| `investment_goal_code` | VARCHAR/code | Dari selected option untuk question yang diakui. | PB-05 |
| `investment_horizon_code` | VARCHAR/code | Dari selected option dan template version. | PB-05 |
| `financial_readiness_status` | ENUM/code | Context terpisah, contoh `NOT_READY`; tidak masuk `risk_category`. | PB-07 |
| `profile_calculated_at` / `submitted_at` | TIMESTAMP | Untuk validitas/traceability; bukan penentu kategori baru. | PB-05/PB-06 |

PB-26 tidak menyimpan salinan raw answer atau detail score contribution. Backend dapat menyimpan identifier referensi dalam request context sementara sesuai kebutuhan processing.

### 4.2 Product Context (Read-only)

| Data | Tipe/kontrak | Validasi/Aturan | Source of truth |
|---|---|---|---|
| `product_id` | UUID | Canonical ID harus sama antar-domain. | PB-24 |
| `category_code` | ENUM/reference | `RDPU`, `RDPT`, `RD_CAMPURAN`, `RD_SAHAM`. | PB-24 |
| `investment_manager_id` | UUID | Reference master MI. | PB-24 |
| `catalogue_status`, `environment`, `data_mode` | ENUM | Hanya published/visible dan environment cocok. | PB-24 |
| `product_risk_label` | VARCHAR/code | Fakta label dari sumber, boleh missing. | PB-22/PB-25 |
| `risk_label_scheme` | VARCHAR/code | Identitas taxonomy/source scheme secara eksplisit. | PB-22/PB-25 |
| `source_ref_id` | UUID/typed reference | Source provenance field-level. | PB-22/PB-25 |
| `data_as_of`, `verified_at`, `valid_until` | DATE/TIMESTAMP | Dipakai mengevaluasi freshness/quality. | PB-22/PB-25 |

### 4.3 Runtime Output (Derived, Tidak Dipersistenkan)

| Object | Field penting | Keterangan |
|---|---|---|
| `filter_context` | `risk_category`, goal/horizon code, readiness status, ruleset version | Runtime only; jangan expose raw answers. |
| `product_filter_result` | `product_id`, included/excluded reason code, sort key | Computed response; bukan source of truth baru. |
| `risk_evaluation` | `RISK_CLASSIFIED`, `RISK_UNCLASSIFIED`, `NOT_EVALUATED`, warning code | Risk compare hanya bila mapping valid. |
| `source_metadata` | source ref, scheme, data_as_of, freshness, data mode | Mempertahankan provenance dari owner. |
| `explanation` | public criteria code/label, disclaimer | Konten/wording harus approved. |

## 5. Rincian Entitas Baru

### 5.1 `product_filter_rule_sets` — Header Ruleset Filtering

**Tujuan:** Menyimpan keluarga dan versi metodologi filter yang mengatur kombinasi kategori risiko pengguna, question codes, product criteria, sorting, warning policy, serta effective period. Perubahan metodologi material harus membuat versi baru.

| Field | Tipe Data | PK/FK/Constraint | Null | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | NO | Identitas versi ruleset. |
| `rule_set_code` | VARCHAR(80) | NOT NULL | NO | Kode keluarga ruleset stabil, mis. `PRODUCT_FILTER_BASELINE`. |
| `version_number` | INTEGER | UNIQUE (`rule_set_code`, `version_number`), >= 1 | NO | Versi integer positif. |
| `display_name` | VARCHAR(160) | — | NO | Nama konfigurasi untuk admin/reviewer. |
| `methodology_code` | VARCHAR(80) | NOT NULL | NO | Identitas metodologi filter yang dikenal backend. |
| `methodology_version` | VARCHAR(40) | NOT NULL | NO | Versi logic engine yang kompatibel. |
| `schema_version` | VARCHAR(40) | NOT NULL | NO | Versi skema configuration JSON/criteria contract. |
| `status` | VARCHAR(24)/ENUM | CHECK | NO | `DRAFT`, `PENDING_REVIEW`, `APPROVED`, `PUBLISHED`, `REJECTED`, `RETIRED`. |
| `environment` | VARCHAR(20)/ENUM | Central convention | NO | Environment deployment. |
| `data_mode` | VARCHAR(16)/ENUM | `DEMO` / `LIVE` | NO | Isolasi konfigurasi demo/live. |
| `effective_from` | TIMESTAMPTZ | — | NO | Awal berlaku; server time. |
| `effective_until` | TIMESTAMPTZ | CHECK > effective_from | YES | Akhir berlaku eksklusif bila terisi. |
| `config_hash` | VARCHAR(128) | — | NO | Hash canonical config/rules for integrity. |
| `change_summary` | TEXT | — | YES | Ringkasan perubahan versi. |
| `approved_by_user_id` | UUID | Identity ref PB-02/PB-30 | YES | Approver; role check dilakukan PB-30. |
| `approved_at` | TIMESTAMPTZ | — | YES | Waktu approval. |
| `published_at` | TIMESTAMPTZ | — | YES | Waktu publikasi server-side. |
| `created_by_user_id` | UUID | Identity ref | YES | Pembuat draft. |
| `created_at` | TIMESTAMPTZ | Server-generated | NO | Waktu pembuatan. |
| `updated_at` | TIMESTAMPTZ | Server-generated | NO | Waktu perubahan draft. |

**Constraint dan aturan:**

1. `UNIQUE(rule_set_code, version_number)`.
2. `effective_until IS NULL OR effective_until > effective_from`.
3. Hanya satu ruleset dengan `rule_set_code`, `environment`, `data_mode` yang boleh published/efektif pada satu waktu; gunakan exclusion constraint atau publication transaction/locking yang setara.
4. Ruleset `PUBLISHED` harus memiliki approval yang diwajibkan, config hash, profile rules lengkap, mapping unik, schema validation pass, dan effective window valid.
5. Published configuration immutable. Perubahan membuat `version_number` baru; `RETIRED` tidak menghapus riwayat.
6. `methodology_code/version` harus dikenali backend. Unknown evaluator tidak boleh dieksekusi dari string/JS bebas pada database.
7. Data mode `DEMO` tidak boleh dipakai pada request `LIVE`.
8. Semua perubahan lifecycle menggunakan audit event PB-30; audit failure yang diwajibkan menggagalkan publication.

**Index yang disarankan:**
- Unique `(rule_set_code, version_number)`.
- Index `(status, environment, data_mode, effective_from, effective_until)`.
- Index `(rule_set_code, environment, data_mode, status)`.

### 5.2 `product_filter_profile_rules` — Aturan Filter Berdasarkan Profil Pengguna

**Tujuan:** Menyimpan baris aturan untuk kategori risiko PB-06 serta kombinasi tujuan/horizon yang berasal dari question/option PB-05. Setiap baris merujuk kepada satu ruleset. Nilai maksimum risiko produk hanya diisi setelah metodologi pembanding disetujui; tidak boleh diasumsikan berdasarkan nama kategori.

| Field | Tipe Data | PK/FK/Constraint | Null | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | NO | Identitas profile rule. |
| `rule_set_id` | UUID | FK `product_filter_rule_sets.id`, ON DELETE RESTRICT | NO | Ruleset parent. |
| `profile_category` | VARCHAR(20)/ENUM | CHECK tiga kategori PRD | NO | `CONSERVATIVE`, `MODERATE`, `AGGRESSIVE`. |
| `template_code` | VARCHAR(80) | Template code PB-05 reference | YES | Digunakan bila ruleset terikat ke template tertentu. |
| `goal_question_code` | VARCHAR(80) | PB-05 question code | YES | Question tujuan investasi yang diakui. |
| `goal_option_code` | VARCHAR(100) | PB-05 option code | YES | Nilai tujuan yang cocok; null hanya sebagai wildcard eksplisit dalam rule. |
| `horizon_question_code` | VARCHAR(80) | PB-05 question code | YES | Question jangka waktu yang diakui. |
| `horizon_option_code` | VARCHAR(100) | PB-05 option code | YES | Nilai horizon yang cocok; null hanya sebagai wildcard eksplisit dalam rule. |
| `max_product_risk_level_rank` | SMALLINT | > 0 bila terisi | YES | Batas pembanding risk level product dari mapping; null berarti rule tidak melakukan threshold risk. |
| `preferred_category_codes` | JSONB/ARRAY | Schema/allow-list validated | YES | Kategori produk yang diutamakan jika disetujui methodology. |
| `excluded_category_codes` | JSONB/ARRAY | Schema/allow-list validated | YES | Kategori yang dikecualikan jika disetujui. |
| `sort_priority_code` | VARCHAR(60) | Allow-list backend | NO | Kode urutan yang dapat dijelaskan, bukan formula arbitrary. |
| `warning_policy_code` | VARCHAR(80) | Approved code PB-30/content | YES | Policy warning yang akan dipakai. |
| `public_explanation_code` | VARCHAR(100) | Approved content/config code | NO | Penjelasan kriteria untuk UI. |
| `priority_order` | INTEGER | >= 1 | NO | Urutan rule resolution; tiebreak unik dalam ruleset. |
| `is_enabled` | BOOLEAN | — | NO | Aktivasi pada versi ruleset. |
| `created_at` | TIMESTAMPTZ | Server-generated | NO | Waktu dibuat. |
| `updated_at` | TIMESTAMPTZ | Server-generated | NO | Waktu update draft. |

**Constraint dan aturan:**

1. FK `rule_set_id -> product_filter_rule_sets.id`.
2. `profile_category` hanya salah satu dari tiga kategori PB-06. `NOT_READY` dilarang pada kolom ini.
3. `max_product_risk_level_rank` hanya boleh diisi jika risk mapping rank scale yang sama tersedia pada ruleset dan methodology approved.
4. Question/option code harus ada dalam PB-05 template yang dirujuk; validation dilakukan pada publication menggunakan PB-05 catalogue/schema contract.
5. Null goal/horizon dianggap wildcard hanya jika flag/config eksplisit mengizinkan; jangan menyimpulkan wildcard dari data kosong secara implisit.
6. Unique rule identity perlu mencakup `(rule_set_id, profile_category, template_code, goal_question_code, goal_option_code, horizon_question_code, horizon_option_code)` dengan null-safe uniqueness sesuai DB.
7. `priority_order` unique per ruleset atau diselesaikan dengan explicit deterministic order.
8. `preferred_category_codes`/`excluded_category_codes` hanya menerima code PB-24: `RDPU`, `RDPT`, `RD_CAMPURAN`, `RD_SAHAM`; tidak boleh dipakai bila methodology belum disetujui.
9. Tidak menyimpan user ID, jawaban individu, hasil scoring, atau filter result pada baris profile rule.
10. Published profile rules immutable bersama parent ruleset.

**Index yang disarankan:** `(rule_set_id, profile_category, is_enabled, priority_order)`, serta index question/option code bila dipakai untuk validasi/matching.

### 5.3 `product_risk_label_mappings` — Mapping Label Risiko Produk

**Tujuan:** Menerjemahkan exact product risk label dari suatu source scheme ke comparison rank internal PB-26. Mapping bersifat eksplisit dan harus disetujui. Rank hanya bermakna di dalam `rule_set_id`; tidak boleh dianggap skala universal antar-versi ruleset.

| Field | Tipe Data | PK/FK/Constraint | Null | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | NO | Identitas mapping. |
| `rule_set_id` | UUID | FK `product_filter_rule_sets.id`, ON DELETE RESTRICT | NO | Ruleset pemilik mapping. |
| `source_scheme_code` | VARCHAR(120) | NOT NULL | NO | Exact scheme/taxonomy yang dinyatakan source. |
| `source_label_code` | VARCHAR(120) | NOT NULL | NO | Exact code label, bila source memilikinya. |
| `source_label_text` | VARCHAR(200) | NOT NULL | NO | Label sebagaimana diterbitkan source, simpan case/text untuk audit. |
| `normalized_match_key` | VARCHAR(240) | NOT NULL | NO | Key normalisasi deterministik; tidak boleh menyatukan label berbeda makna. |
| `risk_level_rank` | SMALLINT | CHECK > 0 | NO | Ordinal dalam ruleset ini; semantik didefinisikan methodology approved. |
| `public_band_label_code` | VARCHAR(80) | Approved content code | YES | Label edukatif yang boleh ditampilkan jika disetujui. |
| `source_reference_type` | VARCHAR(40) | Typed source reference | NO | Mis. `PB22_METRIC`, `PB25_DETAIL_SOURCE`, `OFFICIAL_DOCUMENT`. |
| `review_status` | VARCHAR(24)/ENUM | CHECK | NO | `PENDING_REVIEW`, `APPROVED`, `REJECTED`, `RETIRED`. |
| `review_notes` | TEXT | — | YES | Rasional dan bukti mapping; jangan simpan data pribadi. |
| `approved_by_user_id` | UUID | Identity ref PB-30 | YES | Reviewer/approver. |
| `approved_at` | TIMESTAMPTZ | — | YES | Waktu approval. |
| `created_at` | TIMESTAMPTZ | Server-generated | NO | Waktu dibuat. |
| `updated_at` | TIMESTAMPTZ | Server-generated | NO | Waktu update draft. |

**Constraint dan aturan:**

1. FK `rule_set_id -> product_filter_rule_sets.id`.
2. Unique `(rule_set_id, source_scheme_code, normalized_match_key)` untuk mencegah exact label mapping ganda pada ruleset yang sama.
3. Hanya `APPROVED` mapping yang dapat digunakan oleh parent ruleset published.
4. `source_scheme_code` harus dicatat oleh PB-22/PB-25; scheme kosong/tidak dikenal tidak dapat dipetakan.
5. Mapping tidak boleh mengambil source label dari user input/browser.
6. `risk_level_rank` didefinisikan di dalam satu ruleset; jangan membandingkan angka rank antar-ruleset.
7. Mapping yang sudah digunakan ruleset published tidak diubah. Koreksi menggunakan ruleset version baru.
8. `REJECTED`/`RETIRED` tidak dapat dipakai runtime.
9. Data sumber yang `UNVERIFIED`, `REJECTED`, `REVOKED`, `EXPIRED`, stale, atau beda environment tidak memperoleh mapping efektif meskipun baris mapping tersedia.
10. Jangan membuat mapping berdasarkan kategori reksa dana, historical return, nama produk, atau dugaan MI bila tidak ada risk label sumber yang disetujui.

**Index yang disarankan:** `(rule_set_id, source_scheme_code, normalized_match_key, review_status)` dan `(rule_set_id, risk_level_rank)`.

## 6. Relasi Antarentitas

| Relasi | Kardinalitas | Penjelasan |
|---|---|---|
| `product_filter_rule_sets` → `product_filter_profile_rules` | 1 : N | Satu versi ruleset mempunyai banyak baris profile criteria. |
| `product_filter_rule_sets` → `product_risk_label_mappings` | 1 : N | Satu ruleset mempunyai mapping label risiko yang disetujui. |
| PB-06 `risk_assessment_results` → PB-26 runtime | N : 1/read-only | Hasil user digunakan sebagai context, tidak disimpan ulang. |
| PB-05 attempt/answers → PB-26 runtime | N : 1/read-only | Goal/horizon dari attempt submitted. |
| PB-07 readiness result → PB-26 runtime | 1 : 1/read-only per profile context | Readiness terpisah; bukan risk class. |
| PB-24 `mutual_fund_products` → PB-26 runtime | 1 : N/read-only | Candidate product catalogue. |
| PB-22/PB-25 product risk facts → PB-26 runtime | 1 : N/read-only | Label/scheme/source/freshness digunakan untuk matching. |
| PB-30 governance → PB-26 config | 1 : N | RBAC, approval, audit, disclaimer/config review. |

### 6.1 ERD Ringkas

```mermaid
erDiagram
  PRODUCT_FILTER_RULE_SETS ||--o{ PRODUCT_FILTER_PROFILE_RULES : contains
  PRODUCT_FILTER_RULE_SETS ||--o{ PRODUCT_RISK_LABEL_MAPPINGS : maps
  PRODUCT_FILTER_RULE_SETS {
    uuid id PK
    string rule_set_code
    int version_number
    string status
    string environment
    datetime effective_from
    datetime effective_until
  }
  PRODUCT_FILTER_PROFILE_RULES {
    uuid id PK
    uuid rule_set_id FK
    string profile_category
    string goal_option_code
    string horizon_option_code
    int max_product_risk_level_rank
  }
  PRODUCT_RISK_LABEL_MAPPINGS {
    uuid id PK
    uuid rule_set_id FK
    string source_scheme_code
    string normalized_match_key
    int risk_level_rank
    string review_status
  }
```

## 7. Filter Evaluation Logic (Logical Contract)

### 7.1 Input Validation

1. Resolve authenticated user from PB-03 server context.
2. Resolve current PB-06 result and verify its linked PB-05 attempt ownership/status.
3. Validate allowed `risk_category`.
4. Resolve goal/horizon option codes only from submitted attempt and the expected template version.
5. Resolve readiness independently from PB-07; never merge it into profile category.
6. Resolve one effective ruleset matching environment and data mode.
7. Resolve profile rule(s) with deterministic precedence; publication validation must prevent ambiguous overlapping rules.
8. Resolve published product candidate set from PB-24.
9. Resolve approved source product risk label and exact scheme from PB-22/PB-25.
10. Resolve exact matching mapping under selected ruleset.

### 7.2 Evaluation

- Filter by valid, published product category/other factual criteria only when those criteria are part of the approved rule/user selection.
- Determine risk comparison only if product label source, source scheme, mapping status, freshness, and data mode are valid.
- Compare `risk_level_rank` with `max_product_risk_level_rank` only within the selected ruleset.
- Emit warning only when comparison `product_rank > profile_rule.max_product_risk_level_rank` according to the approved methodology.
- If label or mapping is unavailable, emit `RISK_UNCLASSIFIED`/`NOT_EVALUATED`; do not substitute zero/low risk.
- Sort with allow-listed `sort_priority_code` and deterministic tie-breaker. Commercial incentives are excluded.
- Do not create an investment recommendation score or a suitability result.

### 7.3 Output

`product_filter_result` is an API response/DTO only, not a persisted entity. It may include `product_id`, inclusion result, safe public reason code, warning code, data quality/freshness, and rule-set version. It must not expose raw risk score, raw answers, private source URLs, or internal reviewer notes.

## 8. Ownership, Provenance, dan Data yang Tidak Boleh Disimpan

| Data | Owner | PB-26 behavior |
|---|---|---|
| User identity/session | PB-02/PB-03 | Resolve/validate; do not duplicate. |
| Goal/horizon raw answers | PB-05 | Read only submitted option codes; no copy. |
| User risk category | PB-06 | Read current result; no scoring changes. |
| Financial readiness | PB-07 | Read-only, separate context. |
| Product identity/category/MI | PB-24 | Read-only canonical product reference. |
| Product risk label/source scheme | PB-22/PB-25 | Read-only source fact; no inference. |
| Filter methodology/profile rules | PB-26 | Owned, versioned, approved. |
| Cross-scheme risk mappings | PB-26 | Owned, versioned, approved; exact source label only. |
| Generic RBAC/audit/approval | PB-30 | Reuse. |

**Tidak boleh disimpan dalam PB-26:** raw answers PB-05, financial data mentah, total score/scoring details PB-06, complete profile history, duplicate product master, duplicate product source records, persistent per-user recommendations, raw external API credentials, commission-based hidden ranking factors, serta filter logs yang mengandung data personal lebih dari kebutuhan operasional minimum.

## 9. API/Service Contract yang Dibutuhkan

### 9.1 `GetPersonalFilterContext`

**Input:** authenticated server context, environment, data mode.

**Output:** `risk_assessment_result_id`, allowed `risk_category`, `attempt_id`, goal/horizon option codes (only submitted/valid), readiness status as separate field, and profile timestamps. Raw answers/score details are not returned to client.

### 9.2 `GetEffectiveProductFilterRuleset`

**Input:** server timestamp, environment, data mode, methodology code.

**Output:** ruleset ID/version, methodology version, matched profile rules, approved mappings, explanation/warning codes, effective period. Must return exactly one effective ruleset or explicit unavailable/conflict status.

### 9.3 `GetPublishedCatalogueCandidates`

**Input:** selected general filters, environment/data mode, pagination.

**Output:** canonical product IDs and allowed catalogue fields from PB-24.

### 9.4 `GetProductRiskAttributes`

**Input:** canonical product IDs and environment/data mode.

**Output:** exact source risk label, scheme, source reference, verified status, data-as-of, retrieved/verified/valid-until, quality and data mode. Unknown fields remain null/unclassified.

### 9.5 `EvaluateRiskBasedProductFilter`

**Input:** server-derived context, ruleset/version, candidate products, allow-listed user filters, correlation ID.

**Output:** ordered product IDs, inclusion/reason codes, risk evaluation status, warning codes, safe explanation payload, source/freshness metadata, and pagination cursor.

### 9.6 `GetFilterExplanation`

**Input:** ruleset version, public explanation code, applicable filter dimension.

**Output:** approved text/content, methodology summary, limitations and disclaimer. No raw rule JSON or sensitive reviewer note.

## 10. Constraint, Index, dan Query Performance

1. Unique `(rule_set_code, version_number)` on `product_filter_rule_sets`.
2. Index `(status, environment, data_mode, effective_from, effective_until)` to locate active ruleset.
3. Index `(rule_set_id, profile_category, is_enabled, priority_order)` on profile rules.
4. Null-safe unique key for exact profile combination per ruleset, so overlapping active profile rules are rejected.
5. Unique `(rule_set_id, source_scheme_code, normalized_match_key)` on risk mappings.
6. Check constraints for profile category, rule status, mapping review status, and positive risk rank.
7. Exclusion/locking constraint to prevent overlapping effective published rulesets for same code + environment + mode.
8. Product candidate search/index tetap dimiliki PB-24; PB-26 tidak membuat ulang product name/category index.
9. Batch-fetch product risk attributes by canonical product ID; avoid N+1 service calls.
10. Pagination/sort key must be allow-listed and deterministic; use cursor/offset bound with maximum page size.
11. Query planner must evaluate product risk only on the narrowed candidate set when possible.
12. Source freshness validation must not trigger full object/document retrieval for each catalogue card; use source metadata contract.
13. Never log raw personal filter context as SQL parameters in application-level debug logs.
14. Cache key harus memuat ruleset version, environment/data mode, product ID, source snapshot/ref, dan profile-context version/owner; invalidation wajib saat result current/mapping/source berubah.

## 11. Migration dan Seed Strategy

1. Pastikan central schema PB-05, PB-06, PB-07, PB-22, PB-24, PB-25, dan PB-30 sudah memiliki contract yang kompatibel.
2. Buat `product_filter_rule_sets`.
3. Buat `product_filter_profile_rules` dengan FK ke parent ruleset.
4. Buat `product_risk_label_mappings` dengan FK ke parent ruleset.
5. Tambahkan unique/index/check/exclusion constraints setelah referensi enum dan schema central disepakati.
6. Seed satu ruleset `DEMO` dalam status `DRAFT` atau `PENDING_REVIEW`; jangan publish otomatis.
7. Seed profile category codes sebagai controlled values, tetapi jangan menetapkan risk threshold, goal/horizon interpretation, category mapping, atau rank scale tanpa metodologi tertulis yang disetujui.
8. Jangan seed product risk label mapping fiktif atau mock mapping yang tampil sebagai data real.
9. Ruleset `LIVE` hanya dapat dipublikasikan setelah Product Owner/domain reviewer dan compliance reviewer yang ditunjuk memberikan approval.
10. Migration rollback tidak menghapus versi ruleset published yang telah dirujuk; lakukan lifecycle retirement dan pertahankan audit.

## 12. Security, Privacy, dan Governance

- Authorization untuk create/edit/approve/publish/retire ruleset mengikuti RBAC PB-30 dan separation of duties yang disepakati.
- Request personal selalu bind ke user hasil auth context, bukan user ID yang dikirim client.
- Raw answers, profile score details, dan financial data tidak dimasukkan ke URL, analytics event umum, atau log.
- Output API hanya menyediakan public reason code serta warning approved; tidak membocorkan mapping internal detail atau reviewer note.
- Published rule/mapping immutable. Change membuat versi baru dan audit PB-30.
- Mapping hanya berdasarkan source scheme/label yang eksplisit dan approved.
- Product risk label/source update dapat mengubah hasil evaluasi; source timestamp/quality harus terlihat dan cache diinvalidasi.
- Tidak ada ranking komersial tersembunyi dan sponsored placement harus dipisahkan serta diberi label sesuai PRD.
- Filter/warning/disclaimer harus menyatakan bahwa output adalah alat edukasi, bukan nasihat atau official APERD suitability assessment.
- Demo/live context isolation diperiksa oleh backend, bukan hanya UI.

## 13. Test Guidance

| Area | Skenario minimum |
|---|---|
| Profile authentication | Visitor request, valid user, user ID tampering, session expired. |
| Risk result | Current result, old result, no result, invalid category, owner mismatch. |
| PB-05 context | Submitted attempt, incomplete attempt, wrong template, unknown option code. |
| Readiness separation | Ready/Not Ready/unknown; ensure never maps into risk category. |
| Product data | Published/unpublished product, label explicit, missing label, unknown scheme, conflicting labels. |
| Mapping | Exact mapping, missing mapping, duplicate mapping, rejected mapping, cross-ruleset rank misuse. |
| Ruleset | Published/effective, expired, missing, overlapping period, incomplete profile rules, DEMO/LIVE mismatch. |
| Sorting | Deterministic tie-break, sort tampering, commission/sponsorship non-influence. |
| Warning | Higher threshold triggers, equal/below does not, unknown label no warning, warning does not block detail. |
| Privacy | No raw answers in URL/log, no cross-user profile leakage, public explanation only. |
| Availability/resilience | PB-05/06/07 timeout, PB-22/24/25 failure, stale data, partial catalogue. |
| Governance | Unauthorized edit, approval flow, version immutability, audit sink failure. |

## 14. Open Decisions — Harus Disetujui Sebelum Production

1. **Risk-label taxonomy:** sumber resmi mana yang menjadi basis product risk label dan scheme code apa saja yang diakui?
2. **Cross-scheme mapping methodology:** siapa reviewer/approver dan bagaimana bukti pemetaan setiap label ke comparison rank disahkan?
3. **Profile-to-product threshold:** apakah risk category pengguna dapat diberi batas rank produk, dan metodologi apa yang mendasarinya? PRD tidak menetapkan angka/threshold.
4. **Goal/horizon question codes:** kode final dari template PB-05 dan bagaimana perubahan template tetap kompatibel dengan filter rules.
5. **Sorting policy:** kriteria mana yang boleh memengaruhi default order, urutan prioritas, dan penjelasan publik; semua bebas dari insentif komersial tersembunyi.
6. **Product risk label ownership:** field label final berada di PB-22 FFS metric atau PB-25 metadata supplementary, serta source precedence jika konflik.
7. **Freshness thresholds:** batas umur data risk label dan handling ketika field stale.
8. **Guest experience:** filter umum tetap tersedia; keputusan apakah personal filter wajib login sudah dicatat sebagai baseline flow tetapi detail CTA/guest prompt perlu disetujui.
9. **Public warning copy/disclaimer:** final wording dan approval Product Owner/compliance reviewer.
10. **Data retention/telemetry:** apakah metrik penggunaan filter perlu dikumpulkan dalam bentuk agregat anonymized; tidak ada personal result log pada baseline.

## 15. Ringkasan Keputusan

- Database: **Perlu — 3 entitas konfigurasi baru**.
- PB-26 owns versioned filtering rules/profile criteria and exact source-label mapping.
- PB-05/PB-06/PB-07 and PB-22/PB-24/PB-25 remain their own source of truth.
- No persistent per-user recommendation/filter result table in the baseline.
- User `NOT_READY` is not a risk category and does not automatically block catalogue access.
- Unknown/unmapped product risk label stays unclassified; no inferred rank or false warning.
- All filter methodology/sorting must be transparent and commercially neutral.
- All schema changes go through the central schema-first workflow and PB-30 governance.
