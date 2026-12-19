# DT-23: Database Requirement — FFS Analysis, Comparison & Simulation Tools

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-23 |
| ID Product Backlog | PB-23 |
| Nama fitur | FFS Analysis, Comparison & Simulation Tools |
| Urutan prioritas | 24 dari 30 |
| Prioritas | Should |
| Fase | Phase 2 |
| Keputusan | **Perlu — 8 entitas baru** |
| Source of truth | PB-23 untuk analysis/comparison/simulation run, historical NAV normalized observations yang digunakan, serta hasil perhitungan PB-23 |
| Dependency utama | PB-15, PB-20, PB-21, PB-22, PB-24, PB-30, approved historical NAV data source |
| Dokumen terkait | PRD §5.5–§5.6, §6.1–§6.2, §7.4, §7.6, §8.3–§8.7; BR-23–BR-25, BR-36–BR-43, BR-49–BR-52; US-23; UF-23; DT-21; DT-22 |

## 2. Tujuan Database Requirement

Database PB-23 menyimpan data time-series NAV historis yang telah dinormalisasi dan disetujui untuk kebutuhan perhitungan, serta menyimpan jejak run analisis, input snapshot, hasil metrik, simulasi DCA, dan skenario Sonar. Struktur harus memungkinkan reproduksi hasil berdasarkan product, snapshot/data series, periode, formula version, parameter, environment, dan waktu run.

PB-23 **tidak** menggantikan master product PB-24, normalized FFS snapshots PB-22, session/kuota PB-21, subscription PB-20, package benefit PB-15, atau content/admin/audit umum PB-30. PB-23 menyimpan foreign key/reference ke data pemiliknya.

## 3. Keputusan Kebutuhan Database

**Perlu database — 8 entitas baru.** Hasil analisis dan simulasi tidak cukup disimpan hanya pada client karena perlu konsistensi lintas perangkat, riwayat, source provenance, formula versioning, auditability, serta perlindungan dari manipulasi input/output.

### 3.1 Entitas Baru

| No. | Entitas | Fungsi | Alasan |
|---:|---|---|---|
| 1 | `fund_nav_observations` | Seri observasi NAB per unit historis per produk dan tanggal, termasuk source, environment, quality, dan verification metadata. | Performance/risk dan DCA memerlukan time series; snapshot FFS periodik PB-22 tidak otomatis cukup. |
| 2 | `ffs_analysis_runs` | Header run Performance, Risk, Comparison, atau Historical Tracking; menyimpan owner/session/tool, periode, status, formula version, parameters, fingerprint, dan environment. | Setiap hasil perlu dapat direproduksi dan dipisahkan per request/run. |
| 3 | `ffs_analysis_run_snapshots` | Mapping run ke satu atau lebih snapshot FFS PB-22 beserta peran dan urutan. | Comparison dan Historical Tracking dapat menggunakan beberapa snapshot tanpa menyalin isi FFS. |
| 4 | `ffs_analysis_metric_results` | Hasil metrik/delta per run, metric code, period, unit, status kalkulasi, dan detail hasil berversi. | Menyimpan hasil analisis terstruktur dan status missing/partial/not calculable. |
| 5 | `dca_simulations` | Header dan parameter setiap DCA simulation run, produk, periode, nominal, frekuensi, kebijakan valuasi, source, formula version, serta summary. | Parameter simulasi dan versi metodologi perlu disimpan terpisah dari titik time series. |
| 6 | `dca_simulation_points` | Detail per jadwal kontribusi: scheduled date, actual valuation date, NAV, nominal, unit, cumulative unit, cumulative contribution, dan value bila dihitung. | Memungkinkan hasil DCA dijelaskan, ditelusuri, dan digambar ulang. |
| 7 | `sonar_scenario_runs` | Header Sonar Behavioral Guard/Advanced Simulation, scenario type/template version, assumptions, input, formula version, dan status. | Skenario harus dapat diulang dan dibedakan dari data aktual. |
| 8 | `sonar_scenario_results` | Output per kategori aset/periode/komponen dari scenario run, termasuk impact value, unit, status, dan detail. | Menyimpan output hipotetis secara terstruktur dan tidak mengubah data portofolio aktual. |

### 3.2 Entitas Existing yang Digunakan

| Entitas/Domain | Pemilik | Perlakuan PB-23 |
|---|---|---|
| `users` | PB-02 | FK `user_id` untuk owner run; tidak membuat tabel user baru. |
| `user_sessions` | PB-03 | Tidak menyalin authentication session; security context divalidasi melalui layanan identitas. |
| package/version/benefit tables | PB-15 | Read/validate benefit version; tidak membuat package table baru. |
| `user_subscriptions`, `subscription_periods` | PB-20 | Tidak menyalin status subscription; runtime entitlement disediakan PB-15/PB-21. |
| `ffs_lab_sessions`, `ffs_lab_usage_ledger` | PB-21 | Menyimpan FK/reference session untuk provenance; tidak membuat session atau kuota PB-23. |
| product master | PB-24 | FK/reference product; tidak membuat produk baru. |
| `ffs_source_documents`, `ffs_snapshots`, `ffs_metric_values`, `ffs_asset_allocations`, `ffs_top_holdings` | PB-22 | Read-only input snapshot. PB-23 tidak mengedit data FFS source. |
| approved source registry/partner data source | PB-30/platform | Referensikan source ID/code; tidak membuat credential/source registry duplikat. |
| content/CMS Sonar, article review, publish status | PB-30 | Reuse; PB-23 hanya menampilkan konten yang eligible. |
| RBAC, audit log, retention, outbox | PB-30/platform | Reuse central control; PB-23 emit domain events/correlation reference. |

### 3.3 Entitas yang Tidak Dibuat

- Tidak membuat ulang `products`, `mutual_fund_products`, MI, APERD, atau kategori; PB-24/PB-27 tetap owner.
- Tidak membuat tabel FFS snapshot/metric/allocation/holdings; PB-22 tetap owner.
- Tidak membuat subscription, quota, entitlement, atau FFS Lab session tables; PB-15/PB-20/PB-21 tetap owner.
- Tidak membuat `sonar_market_pulse_articles`, `monthly_radar_contents`, `horizon_calibration_contents`, atau CMS baru; konten tersebut dikelola PB-30. PB-23 tidak menjadi content management system.
- Tidak membuat user portfolio holdings atau rekening investasi; PRD tidak menyatakan Orca memiliki akses ke data kepemilikan aktual pengguna.
- Tidak membuat tabel perbandingan biaya/minimum pembelian/metode pembayaran/ketersediaan antar-APERD; aspek layanan antar-APERD untuk produk yang sama dimiliki PB-28.
- Tidak membuat transaction/order/payment tables untuk pembelian reksa dana; OrcaPedia tidak memproses transaksi investasi.
- Tidak menyimpan seluruh NAV series hanya dalam JSONB; observasi harus typed/relational agar dapat di-index dan diuji.
- Tidak menyimpan hasil kalkulasi sebagai single unversioned field pada product master; hasil harus terikat ke run dan input reference.

## 4. Relational Overview

```mermaid
erDiagram
    USERS ||--o{ FFS_ANALYSIS_RUNS : owns
    FFS_LAB_SESSIONS ||--o{ FFS_ANALYSIS_RUNS : authorizes
    PRODUCTS ||--o{ FUND_NAV_OBSERVATIONS : has
    PRODUCTS ||--o{ FFS_ANALYSIS_RUNS : analyzed
    FFS_ANALYSIS_RUNS ||--o{ FFS_ANALYSIS_RUN_SNAPSHOTS : uses
    FFS_SNAPSHOTS ||--o{ FFS_ANALYSIS_RUN_SNAPSHOTS : referenced
    FFS_ANALYSIS_RUNS ||--o{ FFS_ANALYSIS_METRIC_RESULTS : produces
    USERS ||--o{ DCA_SIMULATIONS : owns
    FFS_LAB_SESSIONS ||--o{ DCA_SIMULATIONS : authorizes
    PRODUCTS ||--o{ DCA_SIMULATIONS : simulated
    DCA_SIMULATIONS ||--o{ DCA_SIMULATION_POINTS : contains
    USERS ||--o{ SONAR_SCENARIO_RUNS : owns
    FFS_LAB_SESSIONS ||--o{ SONAR_SCENARIO_RUNS : authorizes
    SONAR_SCENARIO_RUNS ||--o{ SONAR_SCENARIO_RESULTS : produces
```

Relasi ke entitas PB-02/PB-21/PB-22/PB-24 adalah logical FK yang harus mengikuti nama dan tipe PK pada central schema Prisma. Jangan menyalin tabel pemilik ke schema PB-23.

## 5. Rincian Struktur Entitas

### 5.1 `fund_nav_observations` — Historical NAV per Unit

**Tujuan:** menyimpan observasi historis NAB per unit yang telah dinormalisasi dari source provider/kanal resmi dengan hak penggunaan yang disetujui. Data ini menjadi input time-series untuk Performance Analyzer, Risk Indicator, dan DCA Simulator.

| Kolom | Tipe rekomendasi | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK | ID observasi. |
| `product_id` | UUID | FK PB-24, NOT NULL | Produk yang memiliki NAV. |
| `nav_date` | DATE | NOT NULL | Tanggal posisi/valuasi yang dilaporkan. |
| `nav_per_unit` | NUMERIC(24,10) | NOT NULL, CHECK > 0 | NAB per unit; precision tidak boleh dipotong saat ingest. |
| `currency_code` | CHAR(3) | NOT NULL | Currency dari sumber. |
| `source_id` | UUID atau VARCHAR sesuai source registry | NOT NULL | Referensi approved data source PB-30/platform. |
| `source_record_ref` | VARCHAR(255) | NULL | Referensi record/file/batch dari source. |
| `source_data_as_of` | TIMESTAMPTZ | NOT NULL | Timestamp/as-of yang dinyatakan source bila ada; nav_date tetap disimpan terpisah. |
| `collected_at` | TIMESTAMPTZ | NOT NULL | Waktu Orca menerima/menarik data. |
| `verified_at` | TIMESTAMPTZ | NULL | Waktu lolos verifikasi source/data quality. |
| `verification_status` | ENUM/VARCHAR | NOT NULL | `PENDING`, `VERIFIED`, `REJECTED`, `QUARANTINED`, `SUPERSEDED`. |
| `quality_status` | ENUM/VARCHAR | NOT NULL | `COMPLETE`, `PARTIAL`, `UNVERIFIED`, `OUTLIER_REVIEW`. |
| `environment` | ENUM/VARCHAR | NOT NULL | `DEMO`, `SANDBOX`, `LIVE`. |
| `dataset_version` | VARCHAR(64) | NOT NULL | Versi batch/dataset. |
| `source_payload_hash` | VARCHAR(128) | NULL | Hash payload sumber; bukan raw credential. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu record dibuat. |

**Constraints dan aturan:**

- Unique candidate `(product_id, nav_date, source_id, environment, dataset_version)` untuk mencegah duplikasi pada dataset version yang sama.
- Kalkulasi LIVE hanya membaca `verification_status = VERIFIED` dan `environment = LIVE`.
- Revisi source tidak menimpa nilai lama; gunakan dataset version/record version baru atau pola supersession yang disetujui.
- Nilai NAV harus > 0. Nilai ekstrem/outlier masuk review/quarantine, bukan otomatis diperbaiki.
- Gunakan decimal/numeric; hindari FLOAT/DOUBLE untuk nilai keuangan.
- Source rights/approval dan source master dimiliki PB-30/platform. `source_id` bukan credentials dan tidak boleh berisi API secret.
- Dataset DEMO harus terpisah secara teknis dan dilabeli di seluruh hasil.

### 5.2 `ffs_analysis_runs` — Header Analysis/Comparison/Tracking Run

**Tujuan:** menyimpan satu eksekusi Performance Analyzer, Risk Indicator, FFS Comparison, atau Historical FFS Tracking.

| Kolom | Tipe rekomendasi | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK | ID run. |
| `user_id` | UUID | FK `users.id`, NOT NULL | Owner run. |
| `ffs_lab_session_id` | UUID | FK `ffs_lab_sessions.id`, NOT NULL | Session context yang memberi akses saat run dibuat. |
| `primary_product_id` | UUID | FK PB-24, NULL | Produk utama; nullable untuk comparison multi-product. |
| `tool_code` | ENUM/VARCHAR | NOT NULL | `PERFORMANCE_ANALYZER`, `RISK_INDICATOR`, `FFS_COMPARISON`, `HISTORICAL_FFS_TRACKING`. |
| `run_status` | ENUM/VARCHAR | NOT NULL | `QUEUED`, `RUNNING`, `COMPLETED`, `PARTIAL`, `NOT_CALCULABLE`, `FAILED`, `TIMED_OUT`, `CANCELED`. |
| `period_start` | DATE | NULL | Awal periode input. |
| `period_end` | DATE | NULL | Akhir periode input. |
| `environment` | ENUM/VARCHAR | NOT NULL | `DEMO`, `SANDBOX`, `LIVE`. |
| `methodology_code` | VARCHAR(80) | NOT NULL | Kode metodologi yang digunakan. |
| `formula_version` | VARCHAR(40) | NOT NULL | Versi formula engine. |
| `parameter_payload` | JSONB | NOT NULL DEFAULT `{}` | Parameter terstruktur yang tervalidasi; versi schema wajib disimpan. |
| `input_manifest` | JSONB | NOT NULL DEFAULT `{}` | Manifest exact input: NAV source ID/dataset version/range, snapshot IDs, schema version, dan reference yang diperlukan untuk reproduksi. Tidak menyimpan raw secret/payload besar. |
| `input_fingerprint` | VARCHAR(128) | NOT NULL | Fingerprint dari product/snapshot/NAV input dan parameter. |
| `idempotency_key` | VARCHAR(128) | NOT NULL | Kunci request untuk mencegah run ganda. |
| `source_quality_status` | ENUM/VARCHAR | NOT NULL | `COMPLETE`, `PARTIAL`, `UNVERIFIED`, `MISMATCHED`. |
| `failure_reason_code` | VARCHAR(80) | NULL | Reason code jika gagal/tidak dapat dihitung. |
| `started_at` | TIMESTAMPTZ | NULL | Waktu mulai engine. |
| `completed_at` | TIMESTAMPTZ | NULL | Waktu selesai. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu request dibuat. |

**Constraints dan aturan:**

- Unique `(user_id, idempotency_key)` atau scope key sesuai strategi idempotency platform.
- `period_end >= period_start` ketika kedua tanggal terisi.
- `COMPLETED` hanya dapat ditetapkan setelah semua output dan references berhasil dipersistenkan.
- Run yang selesai immutable; formula/source update menghasilkan run baru.
- Run history hanya dapat diakses owner atau role berwenang sesuai PB-30.
- `input_manifest` harus menunjuk versi data yang immutable; bila satu run memakai beberapa seri NAV, seluruh `source_id`, `dataset_version`, tanggal/range, environment, dan selection rule dicatat.
- Parameter payload/manifest tidak boleh menyimpan password, token, credential provider, atau data pribadi berlebihan.

### 5.3 `ffs_analysis_run_snapshots` — Snapshot Input per Run

**Tujuan:** menghubungkan run ke satu atau beberapa snapshot FFS PB-22. Dipakai oleh Performance/Risk jika FFS context diperlukan, Comparison, dan Historical Tracking.

| Kolom | Tipe rekomendasi | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK | ID mapping. |
| `analysis_run_id` | UUID | FK `ffs_analysis_runs.id`, NOT NULL | Parent run. |
| `snapshot_id` | UUID | FK PB-22 `ffs_snapshots.id`, NOT NULL | Snapshot sumber. |
| `product_id` | UUID | FK PB-24, NOT NULL | Product reference sesuai snapshot. |
| `input_role` | VARCHAR(40) | NOT NULL | `PRIMARY`, `COMPARISON_ITEM`, `HISTORICAL_BASE`, `HISTORICAL_TARGET`, `CONTEXT`. |
| `display_order` | INTEGER | NOT NULL DEFAULT 1 | Urutan pada output comparison/timeline. |
| `data_as_of` | DATE | NOT NULL | Salinan tanggal data untuk audit/input manifest; source tetap snapshot PB-22. |
| `source_quality_status` | VARCHAR(32) | NOT NULL | Quality status snapshot saat run dibuat. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu mapping dibuat. |

**Constraints dan aturan:**

- Unique `(analysis_run_id, snapshot_id, input_role)` kecuali domain mengizinkan role berbeda untuk snapshot yang sama.
- Snapshot harus `PUBLISHED`, environment cocok, dan product ID cocok dengan mapping.
- PB-23 menyimpan reference dan metadata provenance; tidak menyalin ulang metric/allocation/holdings dari PB-22.
- Untuk Historical Tracking, snapshot base dan target harus milik produk sama; untuk Comparison, product reference dapat berbeda.
- FK delete policy `RESTRICT`; snapshot published tidak boleh cascade deleted.

### 5.4 `ffs_analysis_metric_results` — Hasil Metric/Delta

**Tujuan:** menyimpan hasil metric turunan dari analisis, comparison, dan historical tracking dengan detail metodologi yang memadai.

| Kolom | Tipe rekomendasi | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK | ID hasil metric. |
| `analysis_run_id` | UUID | FK `ffs_analysis_runs.id`, NOT NULL | Parent run. |
| `product_id` | UUID | FK PB-24, NULL | Produk yang terkait; nullable untuk metric tingkat run. |
| `metric_code` | VARCHAR(80) | NOT NULL | `CUMULATIVE_RETURN`, `ANNUALIZED_RETURN`, `VOLATILITY`, `MAX_DRAWDOWN`, `SHARPE_RATIO`, `ABSOLUTE_DELTA`, `RELATIVE_DELTA`, atau kode registry lain. |
| `period_code` | VARCHAR(40) | NULL | Periode/perhitungan yang berlaku. |
| `value_numeric` | NUMERIC(24,10) | NULL | Nilai numeric; null jika tidak calculable. |
| `value_text` | TEXT | NULL | Nilai nonnumeric jika diizinkan registry; tidak menjadi pengganti value numeric. |
| `unit_code` | VARCHAR(32) | NULL | `PERCENT`, `RATIO`, `CURRENCY`, `UNIT`, dll sesuai registry. |
| `calculation_status` | ENUM/VARCHAR | NOT NULL | `CALCULATED`, `PARTIAL`, `NOT_CALCULABLE`, `NOT_COMPARABLE`. |
| `formula_version` | VARCHAR(40) | NOT NULL | Versi formula. |
| `methodology_details` | JSONB | NOT NULL DEFAULT `{}` | Detail input, sampling, annualization, observation count, peak/trough, rounding. |
| `input_reference_hash` | VARCHAR(128) | NOT NULL | Fingerprint input metric. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu hasil disimpan. |

**Constraints dan aturan:**

- Unique candidate `(analysis_run_id, product_id, metric_code, period_code)` untuk mencegah metric ganda tanpa versi yang jelas.
- `value_numeric` harus NULL untuk `NOT_CALCULABLE` kecuali registry secara eksplisit mendefinisikan value khusus; tidak boleh menyimpan 0 sebagai placeholder.
- Formula version harus sama dengan version yang tercatat pada parent run.
- `methodology_details` tidak boleh menyimpan raw API payload atau secrets.

### 5.5 `dca_simulations` — DCA Simulation Header

**Tujuan:** menyimpan setiap konfigurasi dan hasil ringkas satu run DCA Simulator.

| Kolom | Tipe rekomendasi | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK | ID simulasi. |
| `user_id` | UUID | FK `users.id`, NOT NULL | Owner. |
| `ffs_lab_session_id` | UUID | FK `ffs_lab_sessions.id`, NOT NULL | Session context. |
| `product_id` | UUID | FK PB-24, NOT NULL | Produk yang disimulasikan. |
| `simulation_status` | ENUM/VARCHAR | NOT NULL | `QUEUED`, `RUNNING`, `COMPLETED`, `PARTIAL`, `NOT_CALCULABLE`, `FAILED`, `CANCELED`. |
| `simulation_mode` | ENUM/VARCHAR | NOT NULL | `HISTORICAL`, `DEMO`; tidak ada predictive mode pada baseline. |
| `contribution_amount` | NUMERIC(24,8) | NOT NULL CHECK > 0 | Nominal setiap kontribusi berkala. |
| `currency_code` | CHAR(3) | NOT NULL | Currency kontribusi dan NAV. |
| `frequency_code` | VARCHAR(32) | NOT NULL | Frekuensi terdaftar, misalnya `WEEKLY`, `MONTHLY`; registry dapat diperluas setelah PO setuju. |
| `start_date` | DATE | NOT NULL | Tanggal mulai jadwal. |
| `end_date` | DATE | NOT NULL | Tanggal akhir jadwal/valuasi. |
| `valuation_date_policy` | VARCHAR(64) | NOT NULL | Kode policy untuk hari tanpa observasi; versioned/configured. |
| `nav_dataset_version` | VARCHAR(64) | NOT NULL | Versi dataset NAV input. |
| `formula_version` | VARCHAR(40) | NOT NULL | Versi engine DCA. |
| `input_fingerprint` | VARCHAR(128) | NOT NULL | Fingerprint parameter + NAV input. |
| `idempotency_key` | VARCHAR(128) | NOT NULL | Request retry protection. |
| `total_contribution` | NUMERIC(24,8) | NULL | Total setoran ilustratif. |
| `accumulated_units` | NUMERIC(24,10) | NULL | Total unit terakumulasi. |
| `ending_nav` | NUMERIC(24,10) | NULL | NAV akhir yang benar-benar digunakan. |
| `ending_valuation_date` | DATE | NULL | Tanggal NAV akhir. |
| `ending_value` | NUMERIC(24,8) | NULL | Nilai akhir historis. |
| `gain_loss_amount` | NUMERIC(24,8) | NULL | Selisih nilai akhir dengan total kontribusi; bukan guaranteed return. |
| `source_quality_status` | VARCHAR(32) | NOT NULL | `COMPLETE`, `PARTIAL`, `UNVERIFIED`, `DEMO`. |
| `environment` | VARCHAR(16) | NOT NULL | `DEMO`, `SANDBOX`, `LIVE`. |
| `assumption_payload` | JSONB | NOT NULL DEFAULT `{}` | Assumptions, fee treatment, date rule, rounding. |
| `started_at` | TIMESTAMPTZ | NULL | Waktu mulai. |
| `completed_at` | TIMESTAMPTZ | NULL | Waktu selesai. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu dibuat. |

**Constraints dan aturan:**

- `end_date >= start_date`; nominal kontribusi harus positif.
- Unique idempotency key sesuai scope user/service.
- Product, dataset version, environment, dan currency harus cocok.
- `simulation_mode = DEMO` harus menggunakan `environment = DEMO`; hasil DEMO tidak boleh ditandai LIVE.
- Summary fields hanya diisi setelah engine selesai; partial/not calculable harus menampilkan status dan reason.
- Tidak menyimpan rekening, order pembelian reksa dana, atau transaksi riil.

### 5.6 `dca_simulation_points` — Detail Setiap Kontribusi DCA

**Tujuan:** menyimpan hasil per tanggal kontribusi/valuasi untuk menjelaskan perhitungan dan membangun grafik.

| Kolom | Tipe rekomendasi | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK | ID point. |
| `dca_simulation_id` | UUID | FK `dca_simulations.id`, NOT NULL | Parent simulation. |
| `sequence_no` | INTEGER | NOT NULL | Urutan kontribusi. |
| `scheduled_date` | DATE | NOT NULL | Tanggal kontribusi sesuai jadwal. |
| `valuation_date` | DATE | NULL | Tanggal NAV yang benar-benar dipakai. |
| `contribution_amount` | NUMERIC(24,8) | NOT NULL | Setoran ilustratif pada titik ini. |
| `nav_per_unit` | NUMERIC(24,10) | NULL | NAV yang digunakan; nullable bila tidak calculable. |
| `units_purchased` | NUMERIC(24,10) | NULL | Unit ilustratif yang diperoleh. |
| `cumulative_units` | NUMERIC(24,10) | NULL | Unit kumulatif. |
| `cumulative_contribution` | NUMERIC(24,8) | NULL | Total kontribusi kumulatif. |
| `valuation_value` | NUMERIC(24,8) | NULL | Cumulative units × valuation NAV jika tersedia. |
| `point_status` | VARCHAR(32) | NOT NULL | `CALCULATED`, `PARTIAL`, `NO_NAV`, `GAP_EXCEEDED`, `NOT_CALCULABLE`. |
| `nav_observation_ref` | UUID | FK `fund_nav_observations.id`, NULL | Observasi sumber yang dipakai. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu dibuat. |

**Constraints dan aturan:**

- Unique `(dca_simulation_id, sequence_no)` dan `(dca_simulation_id, scheduled_date)` sesuai recurrence rule.
- `valuation_date` dan `nav_observation_ref` harus cocok dengan observasi yang dipilih oleh valuation policy.
- Tidak ada interpolation/forward-fill tanpa rule yang secara eksplisit disetujui dan ditampilkan.
- `units_purchased` dihitung dengan decimal precision yang ditetapkan; rounding disimpan pada methodology details/header.

### 5.7 `sonar_scenario_runs` — Scenario Run Header

**Tujuan:** menyimpan skenario Sonar Behavioral Guard dan Advanced Simulation dengan input, assumptions, scenario template version, dan hasil/status.

| Kolom | Tipe rekomendasi | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK | ID run. |
| `user_id` | UUID | FK `users.id`, NOT NULL | Owner run. |
| `ffs_lab_session_id` | UUID | FK `ffs_lab_sessions.id`, NOT NULL | Session context. |
| `scenario_type` | VARCHAR(48) | NOT NULL | `BEHAVIORAL_GUARD`, `ADVANCED_SIMULATION`. |
| `scenario_template_code` | VARCHAR(80) | NOT NULL | Code template yang diizinkan. |
| `scenario_template_version` | VARCHAR(40) | NOT NULL | Versi skenario. |
| `run_status` | VARCHAR(32) | NOT NULL | `QUEUED`, `RUNNING`, `COMPLETED`, `PARTIAL`, `FAILED`, `TIMED_OUT`. |
| `input_payload` | JSONB | NOT NULL | Input dan shock assumptions yang tervalidasi; schema version disimpan. |
| `assumption_summary` | TEXT | NOT NULL | Penjelasan ringkas asumsi yang ditampilkan ke pengguna. |
| `formula_version` | VARCHAR(40) | NOT NULL | Versi calculation engine. |
| `input_fingerprint` | VARCHAR(128) | NOT NULL | Fingerprint parameter/template/source input. |
| `idempotency_key` | VARCHAR(128) | NOT NULL | Proteksi retry. |
| `environment` | VARCHAR(16) | NOT NULL | `DEMO`, `SANDBOX`, `LIVE`. |
| `failure_reason_code` | VARCHAR(80) | NULL | Reason code. |
| `started_at` | TIMESTAMPTZ | NULL | Waktu start. |
| `completed_at` | TIMESTAMPTZ | NULL | Waktu finish. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu dibuat. |

**Constraints dan aturan:**

- Unique idempotency key berdasarkan owner/scope.
- Input range divalidasi server-side terhadap template version yang approved.
- Scenario allocation tidak boleh diasumsikan sebagai portfolio actual user kecuali sumber actual portfolio telah diizinkan dan disediakan melalui produk yang memiliki kewenangan; baseline PB-23 tidak memiliki integration tersebut.
- Input/result tidak boleh menyimpan credential, account number, atau data personal yang tidak diperlukan.

### 5.8 `sonar_scenario_results` — Output per Scenario Component

**Tujuan:** menyimpan hasil hypothetic per asset class/component/period agar skenario dapat diperiksa dan ditampilkan per komponen.

| Kolom | Tipe rekomendasi | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK | ID result. |
| `scenario_run_id` | UUID | FK `sonar_scenario_runs.id`, NOT NULL | Parent run. |
| `component_code` | VARCHAR(80) | NOT NULL | Asset class, risk factor, or scenario component. |
| `period_code` | VARCHAR(40) | NULL | Horizon/period bila relevan. |
| `base_value` | NUMERIC(24,10) | NULL | Nilai ilustratif sebelum shock. |
| `shock_value` | NUMERIC(12,8) | NULL | Besar shock/parameter yang diaplikasikan. |
| `impact_value` | NUMERIC(24,10) | NULL | Hasil dampak hipotetis. |
| `unit_code` | VARCHAR(32) | NULL | `PERCENT`, `CURRENCY`, `INDEX`, dll. |
| `result_status` | VARCHAR(32) | NOT NULL | `CALCULATED`, `PARTIAL`, `NOT_CALCULABLE`. |
| `result_details` | JSONB | NOT NULL DEFAULT `{}` | Detail formula/assumption per komponen; no credentials. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu dibuat. |

**Constraints dan aturan:**

- Unique `(scenario_run_id, component_code, period_code)` jika satu hasil per komponen/periode.
- Hasil selalu bersifat hipotetis; tidak diubah menjadi actual portfolio value.
- Result hanya dibuat apabila parent run lolos validasi; partial result diberi status eksplisit.

## 6. Data Source, Ownership, dan Input Contract

| Data | Source of truth | Perlakuan PB-23 |
|---|---|---|
| Product identity/name/category | PB-24 | Reference/read-only. |
| APERD service/availability comparison for the same product | PB-27/PB-28 | Outside PB-23; do not copy APERD availability, fee, minimum purchase, or payment channel tables into analysis schema. |
| FFS source documents and published snapshots | PB-22 | Input immutable; reference `snapshot_id`. |
| FFS metric/allocation/holdings | PB-22 | Read-only inputs; no duplication. |
| Daily/periodic NAV per unit series | Approved official/contracted source via source governance PB-30 | Normalize/store approved observation version in `fund_nav_observations`. |
| Package/benefit map | PB-15 | Read at runtime; do not copy as ownership table. |
| Subscription and period | PB-20 | Validate through PB-21/entitlement service. |
| FFS Lab session and usage quota | PB-21 | FK/reference only; not owned by PB-23. |
| Formula, annualization, scenario template/range | Approved formula/config registry PB-30/platform | Store `methodology_code`, `formula_version`, template version, and input snapshot; registry ownership remains centralized. |
| Sonar Market Pulse/Radar/Horizon Calibration content | PB-30 CMS | Read published content and metadata; no duplicate content table. |
| Audit/RBAC/retention | PB-30/platform | Reuse central services. |
| Historical analysis/comparison/simulation outputs | PB-23 | Owned and versioned in PB-23 run/result entities. |

### 6.1 Data yang Wajib Tersedia untuk Historical NAV

PB-23 memerlukan seri NAB per unit berurutan pada frekuensi yang cukup untuk periode/perhitungan yang dipilih. Setiap observasi harus mempunyai sekurang-kurangnya product ID, nav date, NAV per unit, currency, source reference, source data-as-of, collection time, verification status, quality status, dataset version, dan environment.

**Gate implementasi:** sebelum historical NAV source dan usage rights disepakati, Performance Analyzer/Risk Indicator berbasis seri historis dan DCA real belum boleh dipromosikan sebagai LIVE. Data dari PB-22 yang hanya berupa snapshot FFS periodik tidak boleh diubah seolah-olah daily NAV series. Demo dapat memakai dataset sintetis/kurasi yang diberi label DEMO dan dipisahkan pada environment.

## 7. Relasi, FK, dan Kardinalitas

| Parent | Child | Kardinalitas | Relasi |
|---|---|---|---|
| PB-24 product | `fund_nav_observations` | 1:N | Produk memiliki banyak observasi NAV. |
| PB-02 `users` | `ffs_analysis_runs` | 1:N | User memiliki history analysis run. |
| PB-21 `ffs_lab_sessions` | `ffs_analysis_runs` | 1:N logical | Run dibuat dalam session FFS Lab yang valid. |
| PB-24 product | `ffs_analysis_runs` | 1:N logical | Run dapat menunjuk primary product; comparison dapat multi-product. |
| PB-22 `ffs_snapshots` | `ffs_analysis_run_snapshots` | 1:N | Snapshot dapat dipakai pada beberapa run. |
| `ffs_analysis_runs` | `ffs_analysis_run_snapshots` | 1:N | Run menggunakan satu atau lebih snapshot. |
| `ffs_analysis_runs` | `ffs_analysis_metric_results` | 1:N | Run menghasilkan metric/delta results. |
| PB-02 `users` | `dca_simulations` | 1:N | User memiliki DCA runs. |
| PB-21 `ffs_lab_sessions` | `dca_simulations` | 1:N logical | Simulasi dibuat melalui active FFS Lab session. |
| PB-24 product | `dca_simulations` | 1:N | Simulasi terikat pada produk. |
| `dca_simulations` | `dca_simulation_points` | 1:N | Satu simulasi memiliki banyak contribution/valuation points. |
| `fund_nav_observations` | `dca_simulation_points` | 1:N logical | Setiap point merujuk NAV observation yang dipakai. |
| PB-02 `users` | `sonar_scenario_runs` | 1:N | User memiliki scenario runs. |
| PB-21 `ffs_lab_sessions` | `sonar_scenario_runs` | 1:N logical | Scenario berjalan dalam session aktif. |
| `sonar_scenario_runs` | `sonar_scenario_results` | 1:N | Satu scenario run memiliki banyak output components. |

FK delete policy:
- Source NAV observations yang pernah dipakai run tidak boleh dihapus cascade; gunakan superseded/archive dengan retention policy.
- Snapshot PB-22 published yang direferensikan tidak boleh dihapus cascade.
- Run/result dapat di-retain/archive sesuai PB-30 data retention. Hard-delete hanya melalui policy yang sah.
- Owner user deletion/anonymization harus mengikuti PB-30; referensi audit yang wajib dipertahankan dapat memerlukan pseudonymization.

## 8. Index, Unique Constraints, dan Query Patterns

1. `fund_nav_observations(product_id, environment, verification_status, nav_date)` untuk historical range query per produk.
2. Unique `(product_id, nav_date, source_id, environment, dataset_version)` untuk idempotent ingest.
3. `fund_nav_observations(source_id, collected_at DESC)` untuk quality/source monitoring.
4. Untuk volume besar, pertimbangkan partitioning by `nav_date` atau time range setelah volume dan retention ditetapkan; tidak perlu memaksakan partition pada MVP demo.
5. `ffs_analysis_runs(user_id, created_at DESC)` untuk history pengguna.
6. `ffs_analysis_runs(ffs_lab_session_id, tool_code, created_at DESC)` untuk audit tool use.
7. Unique `(user_id, idempotency_key)` atau unique scoped idempotency key pada setiap run header.
8. `ffs_analysis_run_snapshots(analysis_run_id, display_order)` dan `snapshot_id` index untuk lineage.
9. `ffs_analysis_metric_results(analysis_run_id, metric_code)` untuk hasil suatu run.
10. `dca_simulations(user_id, created_at DESC)` dan `(product_id, start_date, end_date, environment)` untuk pencarian.
11. Unique `(dca_simulation_id, sequence_no)` dan `(dca_simulation_id, scheduled_date)` untuk point ordering.
12. `dca_simulation_points(nav_observation_ref)` untuk data lineage.
13. `sonar_scenario_runs(user_id, scenario_type, created_at DESC)` untuk riwayat skenario.
14. Unique `(scenario_run_id, component_code, period_code)` untuk output scenario.
15. Semua query data harus menyertakan filter environment; LIVE API tidak boleh query DEMO/SANDBOX.

## 9. API/Service Contract yang Dibutuhkan

### 9.1 `EvaluateFfsLabToolAccess`

**Input:** authenticated user context, FFS Lab session reference, requested tool code, environment.

**Output:** `allowed`, reason code, package/benefit version reference, session/period reference, allowed tool limits.

**Aturan:** memanggil PB-21 untuk session/access dan PB-15 untuk tool-specific benefit. Tidak mempercayai client package code.

### 9.2 `GetPublishedFfsInputs`

**Input:** product IDs, snapshot IDs/range, environment, session context.

**Output:** published FFS snapshot data, metric values, allocation, holdings, source/date/quality status, schema version.

**Aturan:** read-only dari PB-22; snapshot harus cocok dengan product dan environment.

### 9.3 `QueryHistoricalNavSeries`

**Input:** product ID(s), start/end date, frequency, environment, approved source selection.

**Output:** ordered NAV observations, dataset version, source reference, gap/quality metadata.

**Aturan:** LIVE hanya mengambil verification approved/verified dan usage rights valid; tidak ada interpolation tersembunyi.

### 9.4 `CreateFfsAnalysisRun`

**Input:** tool code, product/snapshot references, period, methodology/formula version, validated parameters, idempotency key.

**Output:** run ID, status, input fingerprint, requested/completed timestamps, error/reason if applicable.

### 9.5 `GetFfsAnalysisRunResult`

**Input:** authenticated owner, run ID.

**Output:** run metadata, source/data_as_of, snapshots, metric results, status, methodology, disclaimer.

**Aturan:** owner check dan session/retention policy; result immutable setelah completed.

### 9.6 `CreateDcaSimulation`

**Input:** product ID, contribution amount, currency, frequency, start/end date, valuation-date policy, environment, idempotency key.

**Output:** simulation ID/status, total contribution, accumulated units, ending value, point reference, source/data version, methodology.

**Aturan:** membutuhkan approved historical NAV series. DEMO harus benar-benar isolated.

### 9.7 `CreateSonarScenarioRun`

**Input:** scenario type, approved template/version, validated parameters/assumptions, session, environment, idempotency key.

**Output:** scenario run ID/status, assumptions, component results, formula/template version.

**Aturan:** server-side range validation; hasil dilabeli hypothetical.

### 9.8 `ListPublishedSonarInsights`

**Input:** insight type, authenticated context, package/benefit context, environment, pagination.

**Output:** published content references, source/date/reviewer/disclosure, publication/update timestamps.

**Aturan:** content body dan approval workflow dimiliki PB-30; PB-23 tidak mem-publish konten sendiri.

### 9.9 `IngestHistoricalNavDataset`

Internal/admin only.

**Input:** source ID, product ID, environment, dataset version, source_as_of, collection timestamp, observation rows, source hash, ingest idempotency/correlation ID.

**Output:** validation summary, accepted/rejected/quarantined row counts, dataset status, approval reference.

**Aturan:** harus memvalidasi source rights, product, unique keys, date sequence, currency, positive NAV, outlier/gap rules, decimal precision, environment, dan approval workflow.

## 10. Formula Registry dan Calculation Governance

### 10.1 Formula yang Dapat Ditangani

| Tool | Metric/Output | Input minimum | Catatan governance |
|---|---|---|---|
| Performance Analyzer | Cumulative return | NAV awal dan akhir yang valid | Definisi tanggal awal/akhir dan distribusi/fee treatment perlu final. |
| Performance Analyzer | Annualized return | NAV awal/akhir, elapsed period, convention | Hanya jika periode dan data memenuhi minimum rule. |
| Risk Indicator | Volatility | Return series dan sampling frequency | Annualization factor wajib tercatat. |
| Risk Indicator | Maximum drawdown | Ordered NAV/wealth series | Simpan peak/trough window. |
| Risk Indicator | Sharpe/risk-adjusted return | Return series dan risk-free series period-aligned | Optional; N/A jika risk-free input tidak valid. |
| FFS Comparison | Side-by-side facts/metrics | Product snapshot dan/atau analysis outputs | Harus menunjukkan source/date, period mismatch, missing value. |
| Historical Tracking | Absolute/relative component change | Minimal dua snapshots dengan compatible code/unit | Mismatch menghasilkan `NOT_COMPARABLE`. |
| DCA Simulator | Contribution/unit accumulation/ending value | Contributions schedule dan NAV observation | Historical simulation; valuation rule harus ditampilkan. |
| Sonar scenario | Hypothetical impact | Approved template, shock assumptions, input allocation | Bukan portfolio actual atau forecast. |

### 10.2 Prinsip Formula Versioning

- Setiap formula memiliki stable `methodology_code`, `formula_version`, effective date, status approval, dan test fixture/reference examples pada formula registry PB-30/platform.
- Run menyimpan exact formula version; update formula tidak mengubah hasil lama.
- Nilai risk-free rate, frequency, annualization factor, rounding, benchmark mapping, dan date alignment yang menjadi parameter harus direkam dalam `methodology_details`.
- Formula hanya boleh aktif setelah test case, data lineage, reviewer, serta Product/Compliance approval yang berlaku.
- Nilai yang tidak dapat dihitung diberi status dan reason code; jangan mengisi 0 agar grafik tampak penuh.

## 11. Data yang Tidak Boleh Disimpan di PB-23

1. Password, OTP, access token, refresh token, cookie, session secret, API key, raw provider secret, atau credentials.
2. Saldo rekening, RDN, payment credential, instruksi order reksa dana, atau data pemindahan dana investasi.
3. Actual portfolio holdings/user investment account yang tidak diperoleh melalui integrasi sah dan tidak termasuk baseline PRD.
4. Duplicate product master, MI, APERD, package, subscription, FFS Lab session/quota, atau FFS snapshot.
5. Duplicate CMS article/body untuk Sonar Market Pulse/Radar/Horizon Calibration; reuse PB-30.
6. Historical NAV series yang hak penggunaan/sumbernya tidak disetujui.
7. Raw personal financial profile answers yang tidak diperlukan untuk tool; gunakan input scenario hypothetical dan data seminimal mungkin.
8. Hidden personal recommendation, suitability score, buy/sell/hold instruction, atau guaranteed return statement.
9. Market/news source payload tidak terbatas atau raw HTML yang belum disanitasi.
10. Live user data di environment DEMO/SANDBOX atau sebaliknya.

## 12. Security, Privacy, Data Integrity, dan Retention

- Seluruh run dan result harus memiliki owner check. Session ID dari client bukan otorisasi tanpa verifikasi PB-21.
- PB-23 tidak mempercayai package code, benefit flags, formula ID, product ID, atau environment claim dari browser tanpa server validation.
- Query selalu menggunakan environment partition dan status verifikasi source.
- Run creation dan result persistence menggunakan transaction/idempotency pattern; retry tidak boleh menduplikasi points/results.
- Formula execution server-side. Browser hanya visualisasi dan input form; hasil server adalah source of truth.
- Published FFS snapshot dan verified NAV dataset yang telah dipakai run tidak diedit in-place; correction membuat version baru.
- Numeric financial values memakai NUMERIC/DECIMAL; timestamp memakai timezone-aware type; date of NAV dipisahkan dari ingest timestamp.
- Raw source payload disimpan hanya jika diperlukan, di lokasi yang disetujui, dengan access control/retention terpisah; hash/reference dapat digunakan untuk provenance.
- API response tidak mengirim storage key, secret, atau personal data yang tidak dibutuhkan.
- User dapat melihat run miliknya sendiri; admin access dan export mengikuti RBAC PB-30.
- Retention run, points, NAV series, content references, and deletion/anonymization ditetapkan PB-30 bersama Product/Compliance sesuai hak penggunaan dan legal hold.
- Untuk tabel NAV ber-volume tinggi, gunakan indeks berdasarkan product/date/environment dan pertimbangkan partitioning setelah throughput/volume terukur.
- Logging menyimpan correlation ID, run ID, error code, duration, formula version; jangan log raw input sensitive atau secret.

## 13. Migration dan Implementasi Bertahap

### Phase A — Formula/Data Contract Readiness

1. Finalisasi benefit key per tool pada PB-15 dan session contract PB-21.
2. Finalisasi schema/input contract PB-22 untuk snapshot published.
3. Tentukan approved historical NAV source, usage rights, granularity, update schedule, data coverage, and data gap/freshness rules.
4. Finalisasi formula registry dan test fixtures.
5. Jika historical source belum ada, aktifkan only DEMO dataset dan label demo; jangan tampilkan hasil live.

### Phase B — Persisted Analysis Runs

1. Migrasi `fund_nav_observations` dengan source/environment/verification fields.
2. Migrasi `ffs_analysis_runs`, `ffs_analysis_run_snapshots`, `ffs_analysis_metric_results`.
3. Implement Performance Analyzer, Risk Indicator, FFS Comparison, Historical FFS Tracking.
4. Uji cross-product, mismatched periods, partial snapshots, missing observations, retries, and replay.

### Phase C — DCA & Sonar Scenario

1. Migrasi `dca_simulations` dan `dca_simulation_points`.
2. Implement date valuation policy, contribution recurrence, units calculation, and reproducibility.
3. Migrasi `sonar_scenario_runs` dan `sonar_scenario_results`.
4. Implement approved templates, shock bounds, user assumptions, and hypothetical labels.
5. Integrasikan Sonar Market Pulse/Radar/Horizon content ke PB-30 CMS.

### Migration Rules

- Nama tabel/field final mengikuti naming convention central Prisma schema.
- Relasi memakai FK ke entity existing yang benar; hindari membuat shadow tables.
- Tambahkan index setelah query pattern diuji dengan dataset realistis.
- Data DEMO seed tidak boleh mengisi namespace LIVE.
- Tidak ada data NAV historis yang diimpor sebelum source rights dan data-quality approval.

## 14. Test Data dan Query Validasi

### 14.1 Test Cases

- Product A memiliki NAV series harian verified LIVE lengkap; Performance/Risk run completed.
- Product B hanya memiliki snapshot FFS bulanan tanpa daily/adequate NAV; DCA real not calculable.
- NAV series memiliki tanggal duplikat pada source+version; unique constraint menolak duplikasi.
- NAV series memiliki gap di luar toleransi; run partial/not calculable.
- Risk-free rate tidak tersedia; Sharpe not calculable sementara volatility tetap dapat dihitung.
- Dua produk memiliki snapshot pada tanggal berbeda; FFS Comparison menampilkan mismatch.
- Historical tracking antara dua snapshot dengan metric code/unit yang sama; absolute/relative delta calculated.
- Historical tracking menghadapi metric definition change; output not comparable.
- DCA contribution schedule jatuh pada hari libur; valuation date sesuai configured policy dan tersimpan.
- Scenario shock berada di luar allowed range; server menolak.
- User mencoba membuka run user lain; access denied.
- Request retry dengan idempotency key sama; tidak ada duplicate run/points.
- DEMO run tidak dapat dibaca melalui LIVE endpoint.
- Sonar content status withdrawn; tidak disajikan sebagai published.

### 14.2 Query Validasi Konseptual

```sql
-- Historical NAV input hanya yang verified dan berada pada environment target
SELECT product_id, nav_date, nav_per_unit, currency_code, source_id, dataset_version
FROM fund_nav_observations
WHERE product_id = :product_id
  AND environment = :environment
  AND verification_status = 'VERIFIED'
  AND nav_date BETWEEN :start_date AND :end_date
ORDER BY nav_date ASC;

-- Hanya hasil analysis run milik user yang sedang login
SELECT id, tool_code, run_status, formula_version, created_at, completed_at
FROM ffs_analysis_runs
WHERE user_id = :authenticated_user_id
ORDER BY created_at DESC;

-- Detail point DCA dan tanggal valuasi yang benar-benar dipakai
SELECT scheduled_date, valuation_date, nav_per_unit, units_purchased,
       cumulative_units, cumulative_contribution, valuation_value, point_status
FROM dca_simulation_points
WHERE dca_simulation_id = :simulation_id
ORDER BY sequence_no;
```

## 15. Risiko Database dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| NAV historical belum tersedia/berhak | Tool real tidak dapat dipakai | Source readiness gate; demo dataset hanya pada DEMO. |
| NAV data volume besar | Query lambat/storage membesar | Range index, batch ingest, partitioning berdasarkan volume, retention. |
| Formula version tidak direkam | Hasil lama tidak bisa direproduksi | Required methodology/formula version pada setiap run. |
| Snapshot mismatch | Comparison/tracking salah | FK snapshot, product match, date/unit compatibility check. |
| Data gap/outlier tersembunyi | Perhitungan bias | Quality status, gap policy, quarantine, no silent fill. |
| Duplicate runs dari retry | Riwayat dan kuota tidak konsisten | Idempotency key dan transaction boundary. |
| Benefit tool tidak konsisten | Unauthorized access | Server-side PB-15/PB-21 access evaluation. |
| Konten Sonar diurus oleh modul baru | CMS duplikasi | Reuse PB-30 content management. |
| Run menyimpan data pribadi berlebih | Risiko privasi/retensi | Data minimization, owner check, retention governance. |

## 16. Ringkasan Keputusan Database

| Area | Keputusan |
|---|---|
| Status database | Perlu |
| Entitas baru | 8 |
| Historical NAV series | Owned PB-23; hanya approved source, normalized, versioned, environment-isolated. |
| Analysis run/results | Owned PB-23 dan immutable setelah completed. |
| FFS inputs | Read-only dari PB-22; hanya reference snapshot, tidak disalin. |
| Product identity | FK/reference PB-24. |
| Access/session | PB-15 benefit + PB-21 session; PB-23 tidak membuat entitlement/quota table. |
| DCA | Header dan points tersimpan; hasil historical/educational. |
| Sonar | Scenario run/results tersimpan; Sonar Market Pulse/Radar/Horizon content reuse PB-30. |
| Formula governance | Central registry/config di PB-30/platform; run menyimpan exact version. |
| Production gate | Historical NAV source, rights, benefit mapping, formula methodology, dan date valuation policy harus disetujui sebelum LIVE. |

## 17. Catatan Implementasi System Analyst

- Satu central schema harus dipertahankan. Tabel PB-23 ditambahkan ke schema utama; jangan membuat Prisma schema terpisah per PB.
- Foreign key names, enum definitions, timestamp conventions, ID types, decimal precision, and soft-delete/archive pattern harus diselaraskan dengan PB-02, PB-15, PB-20, PB-21, PB-22, PB-24, PB-30.
- Tidak semua hasil perlu disimpan sebagai JSONB. Gunakan kolom typed untuk nilai dan key yang sering di-query; JSONB hanya untuk parameter/detail yang bervariasi dan schema-versioned.
- Data historical NAV tidak boleh disalin dari FFS snapshot seolah-olah granularitasnya lebih tinggi.
- Formula contract harus berupa dokumentasi dan test fixtures yang dapat ditinjau, bukan hanya implementasi kode yang tidak terlihat.
- Jika system design memerlukan data-source registry atau formula registry baru, lakukan keputusan arsitektur lintas-PB dan jangan membuat tabel duplikat PB-30 tanpa ADR.
