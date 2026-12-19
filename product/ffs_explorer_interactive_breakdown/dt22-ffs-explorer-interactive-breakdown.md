# DT-22: Database Requirement — FFS Explorer & Interactive Breakdown

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-22 |
| ID Product Backlog | PB-22 |
| Nama fitur | FFS Explorer & Interactive Breakdown |
| Keputusan | **Perlu — 5 entitas baru** |
| Source of truth | PB-22 untuk normalized FFS source document reference, snapshot, metric, allocation, dan holdings |
| Dependency utama | PB-21, PB-24, PB-25, PB-23, PB-30 |
| Dokumen acuan | PRD §5.6–§5.7, §7.6, §8.3–§8.7; BR-36–BR-43; US-22; UF-22; DT-21 |

## 2. Tujuan Database Requirement

Database PB-22 menyimpan metadata dokumen sumber FFS, versi snapshot yang telah dinormalisasi, dan komponen terstruktur yang diperlukan untuk Explorer. Data harus dapat ditelusuri dari setiap nilai ke snapshot, produk, dokumen, tanggal data, dan status publikasinya.

Model ini menjadi source of truth data FFS terstruktur bagi PB-22 dan menyediakan contract input bagi PB-23. Database tidak menyimpan hasil analisis turunan atau keputusan investasi personal.

## 3. Keputusan Kebutuhan Database

### 3.1 Entitas Baru

| No. | Entitas | Fungsi | Alasan |
|---:|---|---|---|
| 1 | `ffs_source_documents` | Metadata dokumen/sumber FFS, tipe sumber, lokasi file/URL, periode dokumen, hash, dan status review. | Setiap snapshot harus dapat ditelusuri ke dokumen sumber yang sah. |
| 2 | `ffs_snapshots` | Header snapshot FFS per produk dan tanggal data, versi, status validasi/publikasi, environment, serta quality status. | Mendukung satu versi data konsisten, historis, dan immutable setelah publish. |
| 3 | `ffs_metric_values` | Menyimpan nilai komponen scalar seperti NAB per unit, total NAB, AUM, Expense Ratio, benchmark, dan field faktual lain yang disetujui. | Menyimpan metric dengan label kode, tipe nilai, unit, dan sumber. |
| 4 | `ffs_asset_allocations` | Menyimpan kategori alokasi aset dan bobot/angka terkait pada snapshot. | Satu snapshot mempunyai banyak kategori alokasi; perlu normalisasi. |
| 5 | `ffs_top_holdings` | Menyimpan daftar top holdings, urutan, identitas instrumen yang tersedia, dan bobot. | Satu snapshot mempunyai banyak holdings dan perlu urutan/rincian per baris. |

### 3.2 Entitas yang Tidak Dibuat

- Tidak membuat `products`, `mutual_fund_products`, `fund_managers`, atau `aperds`; identitas produk dimiliki PB-24, sedangkan mapping mitra dimiliki PB-27.
- Tidak membuat ulang tabel `users`, `user_sessions`, subscription, atau FFS Lab session; referensi akses tetap berasal dari PB-02, PB-20, dan PB-21.
- Tidak membuat `ffs_user_entitlements` atau quota table; hak akses dan kuota dimiliki PB-21.
- Tidak membuat tabel analisis `volatility`, `drawdown`, `sharpe_ratio`, `risk_scores`, `performance_analysis`, atau `comparison_results`; itu milik PB-23.
- Tidak membuat tabel ranking/rekomendasi produk.
- Tidak membuat tabel CMS penjelasan baru tanpa keputusan arsitektur; definisi/penjelasan komponen dapat menggunakan configuration/content management PB-30 yang disetujui.
- Tidak membuat tabel generic audit duplikat; admin action dan audit trail umum disediakan PB-30. PB-22 tetap mengirim metadata event yang diperlukan.
- Tidak menyimpan binary PDF/image dokumen besar di relational database. File disimpan pada object storage yang sesuai atau direferensikan melalui URL resmi yang diizinkan.
- Tidak membuat `ffs_import_jobs`/`ffs_component_definitions` sebagai entitas baseline sebelum kebutuhan workflow, scheduling, localization, atau CMS final dikonfirmasi. Jika dibutuhkan saat system design, lakukan ADR dan hindari duplikasi dengan PB-30.

## 4. Relational Overview

```text
PB-24 products (existing; logical reference)
      1
      |
      | product_id
      |                         PB-30 admin/users (existing; actor reference)
      |                                      |
      v                                      v
ffs_source_documents  <--- reviewed_by / created_by (logical ref)
      1
      |
      | source_document_id
      v
ffs_snapshots  ---------------------> PB-21 session validation (runtime only)
      1
      |\
      | \ 
      |  \ 
      v   v
ffs_metric_values   ffs_asset_allocations
      |
      | (independent child set)
      v
ffs_top_holdings

PB-23 consumes published ffs_snapshots + the associated component collections.
```

Relasi detail:

- Satu product pada PB-24 dapat mempunyai banyak source document FFS.
- Satu source document dapat menghasilkan satu atau beberapa snapshot/versi data, selama setiap snapshot merujuk dengan jelas ke dokumen dan `data_as_of`.
- Satu snapshot mempunyai banyak metric values, allocation rows, dan top holdings.
- `product_id`, `created_by`, `reviewed_by`, dan admin actor adalah logical FK/reference lintas bounded context. Gunakan FK fisik hanya bila central schema dan ownership/constraint lintas modul mendukungnya.
- PB-21 memvalidasi session sebelum membaca data, tetapi `session_id` tidak perlu disalin pada setiap baris komponen FFS.

## 5. Rincian Struktur Entitas

### 5.1 `ffs_source_documents` — Metadata Dokumen Sumber

**Tujuan:** Menyimpan identitas dan provenance dokumen FFS atau sumber resmi yang menjadi dasar snapshot.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas dokumen internal. |
| `product_id` | UUID | NOT NULL, logical FK ke PB-24 product | Produk reksa dana yang dirujuk. |
| `source_type` | VARCHAR(32)/ENUM | NOT NULL | `OFFICIAL_MI_DOCUMENT`, `OFFICIAL_MI_WEB`, `APPROVED_PROVIDER`, `CURATED`, `DEMO`. Nilai final diselaraskan dengan governance. |
| `source_name` | VARCHAR(200) | NOT NULL | Nama Manajer Investasi/penerbit/sumber. |
| `document_title` | VARCHAR(300) | NOT NULL | Judul FFS/dokumen sumber. |
| `source_url` | TEXT | NULL | URL sumber resmi apabila tersedia. |
| `storage_object_key` | VARCHAR(500) | NULL | Key object storage privat apabila file disimpan. Bukan URL publik permanen. |
| `mime_type` | VARCHAR(100) | NULL | Contoh application/pdf. |
| `file_size_bytes` | BIGINT | NULL, >= 0 | Ukuran file bila diunduh/disimpan. |
| `file_sha256` | CHAR(64) | NULL | Hash untuk identifikasi integritas file. |
| `reporting_period_start` | DATE | NULL | Awal periode dokumen bila dinyatakan. |
| `reporting_period_end` | DATE | NULL | Akhir periode dokumen bila dinyatakan. |
| `document_published_at` | DATE/TIMESTAMPTZ | NULL | Tanggal publikasi sesuai sumber. |
| `collected_at` | TIMESTAMPTZ | NOT NULL | Waktu dokumen diterima/diambil oleh sistem. |
| `document_status` | VARCHAR(24)/ENUM | NOT NULL | `RECEIVED`, `UNDER_REVIEW`, `ACCEPTED`, `REJECTED`, `ARCHIVED`. |
| `created_by` | UUID | NULL, logical FK PB-30/user | Actor yang menerima/mendaftarkan dokumen. |
| `reviewed_by` | UUID | NULL, logical FK PB-30/user | Reviewer terakhir bila telah direview. |
| `reviewed_at` | TIMESTAMPTZ | NULL | Waktu review. |
| `review_note` | TEXT | NULL | Catatan review/penolakan yang tidak berisi secret. |
| `environment` | VARCHAR(16)/ENUM | NOT NULL | `DEMO`, `SANDBOX`, `LIVE`; isolasi lingkungan. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu record dibuat. |
| `updated_at` | TIMESTAMPTZ | NOT NULL | Waktu perubahan metadata terakhir. |

**Aturan dan constraint:**

- Minimal salah satu `source_url` atau `storage_object_key` harus tersedia untuk dokumen yang dinyatakan dapat ditelusuri; pengecualian memerlukan keputusan data-governance yang didokumentasikan.
- `source_type=DEMO` hanya dapat digunakan pada environment demo/sandbox sesuai kebijakan; sumber demo tidak boleh muncul di LIVE.
- `document_status=ACCEPTED` membutuhkan reviewer/approval reference sesuai PB-30.
- `file_sha256`, bila tersedia, harus berbentuk hash SHA-256 64 karakter hex dan dipakai untuk mendeteksi duplikasi file.
- Tidak menyimpan file binary di kolom relational.
- Source URL harus melewati allowlist/SSRF-safe fetcher jika sistem mengambil file dari URL; jangan menerima URL arbitrary dari browser untuk backend fetch.

### 5.2 `ffs_snapshots` — Header dan Versi Snapshot FFS

**Tujuan:** Menyimpan satu kumpulan nilai terstruktur FFS pada produk dan tanggal data tertentu.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas snapshot. |
| `product_id` | UUID | NOT NULL, logical FK PB-24 | Produk yang datanya direpresentasikan. |
| `source_document_id` | UUID | NOT NULL, FK `ffs_source_documents.id` | Dokumen dasar snapshot. |
| `snapshot_version` | INTEGER | NOT NULL, >= 1 | Versi snapshot untuk kombinasi dokumen/produk/periode sesuai aturan versi. |
| `data_as_of` | DATE | NOT NULL | Tanggal posisi data faktual pada FFS. |
| `reporting_period_start` | DATE | NULL | Awal periode laporan bila relevan. |
| `reporting_period_end` | DATE | NULL | Akhir periode laporan bila relevan. |
| `ingested_at` | TIMESTAMPTZ | NOT NULL | Waktu data diekstrak/diinput ke sistem. |
| `published_at` | TIMESTAMPTZ | NULL | Waktu snapshot dipublikasikan. |
| `snapshot_status` | VARCHAR(24)/ENUM | NOT NULL | `DRAFT`, `VALIDATING`, `READY_FOR_REVIEW`, `PUBLISHED`, `REJECTED`, `ARCHIVED`. |
| `quality_status` | VARCHAR(24)/ENUM | NOT NULL | `COMPLETE`, `PARTIAL`, `UNVERIFIED`; freshness dihitung/dipetakan terpisah. |
| `environment` | VARCHAR(16)/ENUM | NOT NULL | `DEMO`, `SANDBOX`, `LIVE`. |
| `supersedes_snapshot_id` | UUID | NULL, self-reference | Snapshot terdahulu yang digantikan/dikoreksi. |
| `created_by` | UUID | NULL, logical FK PB-30/user | Operator/actor pembuat. |
| `approved_by` | UUID | NULL, logical FK PB-30/user | Reviewer/publisher. |
| `approved_at` | TIMESTAMPTZ | NULL | Waktu persetujuan/publikasi. |
| `validation_summary` | JSONB/TEXT | NULL | Ringkasan error/warning validasi yang tidak mengandung data sensitif. JSON hanya untuk diagnostic terstruktur, bukan penyimpan komponen utama. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu record dibuat. |
| `updated_at` | TIMESTAMPTZ | NOT NULL | Waktu perubahan terakhir sebelum publish. |

**Aturan dan constraint:**

- `snapshot_version >= 1`; versi harus monoton/unik dalam scope aturan versioning yang ditetapkan.
- Kombinasi product, source document, data_as_of, version, dan environment harus memiliki unique/index strategy agar tidak ada duplikasi tidak sengaja.
- `snapshot_status=PUBLISHED` memerlukan `published_at`, approval actor, source document accepted, dan validasi wajib lulus.
- Snapshot published bersifat immutable untuk data content; koreksi menghasilkan snapshot baru dan `supersedes_snapshot_id` bila relevan.
- `data_as_of` tidak boleh diasumsikan sama dengan `ingested_at` atau `published_at`.
- `quality_status=PARTIAL` diperbolehkan hanya bila komponen yang hilang ditandai eksplisit dan approval menyetujui partial publication.
- DEMO/SANDBOX/LIVE diisolasi pada query, role, dan data access.

### 5.3 `ffs_metric_values` — Nilai Komponen FFS Scalar

**Tujuan:** Menyimpan nilai tunggal/numerik/teks yang melekat pada suatu snapshot, misalnya NAB per unit, total NAB, AUM, Expense Ratio, atau benchmark.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas metric row. |
| `snapshot_id` | UUID | NOT NULL, FK `ffs_snapshots.id` ON DELETE RESTRICT | Snapshot induk. |
| `metric_code` | VARCHAR(60) | NOT NULL | Kode stabil, mis. `NAV_PER_UNIT`, `TOTAL_NAV`, `AUM`, `EXPENSE_RATIO`, `BENCHMARK_NAME`. |
| `value_numeric` | DECIMAL(28,10) | NULL | Nilai numerik sesuai sumber. |
| `value_text` | TEXT | NULL | Nilai teks seperti nama benchmark bila bukan numerik. |
| `unit_code` | VARCHAR(32) | NULL | Contoh `IDR_PER_UNIT`, `IDR`, `PERCENT`, `TEXT`. |
| `currency_code` | CHAR(3) | NULL | ISO currency code bila applicable; bukan asumsi semua angka IDR. |
| `period_label` | VARCHAR(80) | NULL | Periode angka bila sumber menyatakannya. |
| `component_status` | VARCHAR(20)/ENUM | NOT NULL | `AVAILABLE`, `MISSING`, `PARTIAL`, `UNVERIFIED`, `OUTDATED`, `DEMO`. |
| `source_page_number` | INTEGER | NULL, >= 1 | Halaman sumber jika diketahui. |
| `source_note` | TEXT | NULL | Konteks/catatan sumber. |
| `display_order` | INTEGER | NULL | Urutan tampilan bila perlu. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu record dibuat. |

**Aturan dan constraint:**

- Tepat satu dari `value_numeric` atau `value_text` harus terisi untuk row `AVAILABLE`; jika status missing/unverified, nilai boleh null.
- `metric_code` berasal dari registry/config yang disetujui. Jangan menyimpan label bebas sebagai identitas metric.
- Unique `(snapshot_id, metric_code)` untuk metric singleton. Bila suatu code memang dapat memiliki banyak nilai/periode, desain ulang memakai `metric_key`/`period_code` eksplisit sebelum implementasi; jangan menonaktifkan uniqueness secara generik.
- Expense ratio disimpan sesuai satuan sumber; jika sumber menyatakan 1,25%, jangan mengubah menjadi 0,0125 tanpa unit contract yang jelas.
- Nilai NAB/AUM tidak boleh diisi dengan nilai default nol ketika sumber tidak menyediakan angka.
- Benchmark text tidak boleh diolah menjadi ranking atau kinerja relatif dalam PB-22.

### 5.4 `ffs_asset_allocations` — Komposisi Alokasi Aset

**Tujuan:** Menyimpan satu baris per kategori alokasi aset yang dilaporkan pada snapshot.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas row alokasi. |
| `snapshot_id` | UUID | NOT NULL, FK `ffs_snapshots.id` ON DELETE RESTRICT | Snapshot induk. |
| `category_code` | VARCHAR(60) | NOT NULL | Kategori stabil/normalized bila dapat dipetakan. |
| `category_label_source` | VARCHAR(160) | NOT NULL | Label kategori persis/terdekat dengan label sumber. |
| `weight_percentage` | DECIMAL(9,6) | NULL, 0–100 bila diketahui | Persentase alokasi sesuai sumber. |
| `market_value_amount` | DECIMAL(28,10) | NULL | Nilai nominal bila sumber menyajikan. |
| `currency_code` | CHAR(3) | NULL | Mata uang untuk market value. |
| `source_page_number` | INTEGER | NULL, >= 1 | Halaman sumber. |
| `display_order` | INTEGER | NOT NULL, >= 0 | Urutan penyajian. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu record dibuat. |

**Aturan dan constraint:**

- Unique `(snapshot_id, category_code, display_order)` atau unique key yang disepakati jika sumber memiliki kategori berulang yang bermakna.
- `weight_percentage` tidak boleh kurang dari 0 atau lebih dari 100 untuk row alokasi persen.
- Jumlah bobot tidak wajib dipaksa tepat 100% pada database karena bisa ada rounding, kategori lain, atau baris yang tidak tersedia; sistem memberi warning/review, tidak auto-normalize.
- Tidak menyimpulkan nilai/jenis aset yang tidak disajikan FFS.
- Kategori sumber disimpan agar mapping kategori standar dapat ditinjau.

### 5.5 `ffs_top_holdings` — Daftar Top Holdings

**Tujuan:** Menyimpan instrumen/issuer yang termasuk Top Holdings sesuai dokumen FFS.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas holding row. |
| `snapshot_id` | UUID | NOT NULL, FK `ffs_snapshots.id` ON DELETE RESTRICT | Snapshot induk. |
| `rank_position` | INTEGER | NOT NULL, >= 1 | Urutan yang ditampilkan sumber; tidak dibuat ulang berdasarkan bobot kecuali sumber memang mengurutkan demikian. |
| `holding_name` | VARCHAR(300) | NOT NULL | Nama instrumen/issuer dari sumber. |
| `instrument_identifier` | VARCHAR(100) | NULL | Kode/ISIN/ticker bila dicantumkan dan tervalidasi. |
| `holding_type` | VARCHAR(80) | NULL | Jenis instrumen menurut sumber. |
| `portfolio_weight_percentage` | DECIMAL(9,6) | NULL, 0–100 | Bobot portofolio jika tersedia. |
| `market_value_amount` | DECIMAL(28,10) | NULL | Nilai nominal jika dicantumkan. |
| `currency_code` | CHAR(3) | NULL | Mata uang nilai nominal. |
| `sector_label` | VARCHAR(160) | NULL | Sektor apabila dicantumkan. |
| `country_code` | CHAR(2) | NULL | Negara apabila dicantumkan/tervalidasi. |
| `source_page_number` | INTEGER | NULL, >= 1 | Halaman sumber. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Waktu row dibuat. |

**Aturan dan constraint:**

- Unique `(snapshot_id, rank_position)` untuk satu daftar Top Holdings pada snapshot.
- `holding_name` wajib berasal dari sumber; identifier tidak boleh ditebak berdasarkan nama.
- Bobot harus dalam rentang 0–100 bila unitnya persen.
- Tidak melakukan enrich sektor/negara/identifier dari sumber eksternal tanpa sumber dan proses validasi yang jelas.
- Daftar yang tersimpan hanya menyatakan holdings yang dilaporkan, bukan keseluruhan portofolio jika FFS hanya menampilkan top holdings.

## 6. Enum, Registry, dan Data Display

Enum/registry yang disarankan (nama final mengikuti standard central schema):

- `FfsSourceType`: `OFFICIAL_MI_DOCUMENT`, `OFFICIAL_MI_WEB`, `APPROVED_PROVIDER`, `CURATED`, `DEMO`.
- `FfsDocumentStatus`: `RECEIVED`, `UNDER_REVIEW`, `ACCEPTED`, `REJECTED`, `ARCHIVED`.
- `FfsSnapshotStatus`: `DRAFT`, `VALIDATING`, `READY_FOR_REVIEW`, `PUBLISHED`, `REJECTED`, `ARCHIVED`.
- `FfsQualityStatus`: `COMPLETE`, `PARTIAL`, `UNVERIFIED`.
- `FfsComponentStatus`: `AVAILABLE`, `MISSING`, `PARTIAL`, `UNVERIFIED`, `OUTDATED`, `DEMO`.
- `FfsEnvironment`: `DEMO`, `SANDBOX`, `LIVE`.

Registry metric code baseline:

| `metric_code` | Data type | Unit guidance | Notes |
|---|---|---|---|
| `NAV_PER_UNIT` | Numeric | currency/unit sesuai sumber | Simpan tanggal data dan currency. |
| `TOTAL_NAV` | Numeric | currency | Hanya bila sumber mendefinisikan total NAB. |
| `AUM` | Numeric | currency | Jangan otomatis menyamakan dengan TOTAL_NAV. |
| `EXPENSE_RATIO` | Numeric | percent | Periode/metodologi jika disajikan. |
| `BENCHMARK_NAME` | Text | text | Hanya nama/keterangan benchmark. |
| `FFS_REPORTED_RETURN_*` | Numeric | percent + period label | Opsional jika dipublikasikan dalam FFS; tidak dihitung oleh PB-22. Analisis tetap PB-23. |

Penjelasan/label komponen adalah controlled metadata. Sebelum menambah tabel localization atau CMS, cek kemampuan PB-30; jangan membuat salinan definisi di setiap snapshot kecuali dibutuhkan sebagai immutable display-label snapshot untuk alasan historis.

## 7. Relasi, FK, dan Kardinalitas

| Parent | Child | Kardinalitas | Relasi |
|---|---|---|---|
| PB-24 product | `ffs_source_documents` | 1:N | Satu produk dapat memiliki banyak dokumen FFS. |
| `ffs_source_documents` | `ffs_snapshots` | 1:N | Satu dokumen dapat menjadi sumber satu atau beberapa snapshot/versi. |
| `ffs_snapshots` | `ffs_metric_values` | 1:N | Satu snapshot memiliki banyak nilai metric. |
| `ffs_snapshots` | `ffs_asset_allocations` | 1:N | Satu snapshot memiliki banyak baris alokasi. |
| `ffs_snapshots` | `ffs_top_holdings` | 1:N | Satu snapshot memiliki banyak holding. |
| PB-30 user/admin | document/snapshot actor fields | 1:N logical | Referensi created/reviewed/approved actor. |
| PB-21 session | PB-22 read operation | runtime | Access validation; tidak harus FK pada data FFS. |
| `ffs_snapshots` | PB-23 analysis record | 1:N logical | PB-23 mereferensikan snapshot published; hasil analisis milik PB-23. |

**ON DELETE:** source document dan snapshot yang telah dipakai/published tidak boleh dihapus cascade. Terapkan `RESTRICT`/soft archive agar provenance tidak rusak. Child component dapat dihapus hanya saat draft import yang belum dipublikasikan dan melalui proses terkontrol; setelah publish, gunakan versi baru.

## 8. Index dan Unique Constraints yang Direkomendasikan

1. `ffs_source_documents(product_id, environment, document_status, collected_at DESC)` untuk daftar sumber pada produk.
2. Unique partial/index `file_sha256 + environment` jika tidak ada duplikasi dokumen yang diperbolehkan; aturan duplikasi lintas produk perlu pengecualian jika satu dokumen secara sah meliputi beberapa produk.
3. `ffs_snapshots(product_id, environment, snapshot_status, data_as_of DESC, published_at DESC)` untuk daftar snapshot user.
4. Unique `(product_id, source_document_id, data_as_of, snapshot_version, environment)` atau aturan key yang final untuk mencegah snapshot duplicate.
5. `ffs_metric_values(snapshot_id, metric_code)` unique untuk metric singleton.
6. `ffs_asset_allocations(snapshot_id, display_order)` dan lookup `(snapshot_id, category_code)`.
7. `ffs_top_holdings(snapshot_id, rank_position)` unique.
8. FK indexes pada seluruh `source_document_id` dan `snapshot_id`.
9. Composite index untuk source/snapshot environment isolation dan status publikasi.
10. Full-text search untuk holdings/metric tidak wajib pada baseline; baru ditambahkan jika eksplorasi membutuhkan pencarian bebas.

## 9. API/Service Contract yang Dibutuhkan

### 9.1 `ListPublishedFfsSnapshots`

**Input:** authenticated context dari PB-21, product_id, environment, pagination.

**Output minimum:** snapshot_id, data_as_of, reporting period, published_at, source summary, quality_status, freshness status, demo label.

**Aturan:** hanya product-snapshot matching, published, environment matching, serta visibility policy yang lolos.

### 9.2 `GetFfsExplorerSnapshot`

**Input:** session context, product_id, snapshot_id, requested schema version.

**Output minimum:**
- product reference/summary;
- snapshot header dan snapshot version;
- source document metadata yang boleh ditampilkan;
- `data_as_of`, `ingested_at`, `published_at`;
- quality/freshness/demo flags;
- component metric rows;
- allocation rows;
- top holdings rows;
- schema version dan correlation ID.

### 9.3 `GetFfsComponentDetail`

**Input:** session context, snapshot_id, component code.

**Output minimum:** component label/code, value(s), unit, data status, page reference, explanation metadata version, limitation/disclaimer.

### 9.4 `ResolveFfsSourceDocument`

**Input:** session context, document_id.

**Output:** safe short-lived URL atau approved external URL; tidak mengirim object storage key atau credential. Harus memvalidasi document visibility dan permission.

### 9.5 `IngestAndValidateFfsSnapshot`

Internal/admin only. Input dokumen/sumber, product reference, data_as_of, extracted component payload, environment, actor, idempotency/correlation reference. Proses membuat draft, validasi, dan output validation errors. Approval/publish terpisah sesuai RBAC PB-30.

### 9.6 `PublishFfsSnapshot`

Admin/reviewer only. Memvalidasi dokumen accepted, validation pass, source/data_as_of, snapshot version, environment, approval, dan audit. Publish berjalan atomik dan menjadikan data content immutable.

### 9.7 `GetPublishedFfsDataForAnalysis`

Service-to-service PB-23. Mengembalikan snapshot ID dan normalized data berdasarkan kontrak schema. Tidak menghitung rasio/indikator analisis; PB-23 bertanggung jawab atas formula, period alignment, dan hasil analisis.

## 10. Ownership dan Sumber Data

| Data | Source of truth | Perlakuan PB-22 |
|---|---|---|
| Product ID, product name, category, MI | PB-24 Product Catalogue | Reference/read-only; jangan duplicate master product. |
| Detail produk dan dokumen pendukung umum | PB-25 Product Detail | Integrasikan source document tanpa menciptakan repositori ganda; keputusan final ownership dokumen perlu ADR. |
| Official FFS document metadata/reference | PB-22, dengan policy PB-30 | Simpan sumber, file reference, hash, tanggal, dan status review. |
| Normalized FFS snapshot | PB-22 | Owned; menyimpan source/date/version/status. |
| NAB, AUM, Expense Ratio, Benchmark values | FFS resmi/approved source | Store exact fact, unit, source page, as-of date; bukan estimasi. |
| Top Holdings | FFS resmi/approved source | Store per row dan reported rank/weight. |
| Asset Allocation | FFS resmi/approved source | Store per category dan percentage/value. |
| Definition/explanation metadata | Content/config approved PB-30 atau controlled code config | Reuse; tidak duplicative. |
| User identity/FFS session | PB-02/PB-21 | Validate at runtime; no ownership duplication. |
| Analysis, comparison, historical delta, simulation | PB-23 | PB-22 hanya menyediakan snapshot input. |
| Audit/reviewer RBAC | PB-30 | Reuse central audit/RBAC; emit event/reference. |

## 11. Data yang Tidak Boleh Disimpan di PB-22

1. Password, OTP, token, cookie, session secret, payment credentials, atau data autentikasi.
2. Duplicate product master, MI master, APERD master, account, subscription, dan package tables.
3. FFS Lab quota/entitlement/session state milik PB-21.
4. User profiling answers atau personal financial data yang tidak diperlukan untuk Explorer.
5. Perhitungan volatilitas, drawdown, Sharpe ratio, risk score, comparison outcome, DCA scenario, Sonar output, atau rekomendasi buy/sell milik PB-23/fitur lain.
6. Angka yang diestimasi/diimputasi untuk menggantikan field FFS yang kosong.
7. Raw secrets, private object storage credentials, unfiltered HTTP headers, atau arbitrary URL fetch targets.
8. Dokumen file binary besar pada kolom DB; simpan pada object storage yang sesuai dan hanya simpan reference/hash.
9. Tracking analytics pengguna secara detail melebihi data minimal yang diperlukan untuk operasional, keamanan, dan audit.

## 12. Security, Privacy, Data Integrity, dan Retention

- Seluruh endpoint user memvalidasi session aktif, owner, product scope, snapshot scope, dan environment melalui server-side contract PB-21.
- PB-22 tidak mempercayai `user_id`, subscription state, atau access mode yang dikirim oleh browser.
- Data demo, sandbox, dan live dipisahkan pada query dan otorisasi.
- Source URL difilter/allow-listed; backend file fetch mencegah SSRF, redirect berbahaya, dan akses metadata internal.
- Object storage private-by-default; gunakan signed URL berumur pendek bila dibutuhkan.
- Snapshot published tidak diubah in-place; update menghasilkan versi baru dan mempertahankan supersession history.
- DB check constraints memvalidasi rentang numeric/unit dasar; rule validasi semantik tetap dilakukan pada ingestion service.
- Semua timestamp menggunakan timezone-aware TIMESTAMPTZ dan tanggal data (`data_as_of`) terpisah dari waktu ingest/publish.
- Decimal digunakan untuk nilai keuangan/persentase; jangan menggunakan floating-point untuk menyimpan nilai sumber.
- Logging menghindari raw document payload besar atau data sensitif yang tidak diperlukan.
- Role operator, reviewer, publisher dan audit mengikuti PB-30. Maker-checker digunakan bila governance mewajibkan.
- Retention dokumen dan snapshot ditetapkan bersama Product/Compliance; published records yang menjadi dasar analisis/audit tidak boleh dihapus tanpa kebijakan yang sah.

## 13. Migration dan Implementasi Bertahap

1. Audit central schema dan PB-24/PB-25 untuk memastikan nama tabel/field product dan ownership dokumen sebelum menentukan FK fisik.
2. Definisikan enum/registry source_type, document_status, snapshot_status, quality_status, environment, metric_code, dan component_status.
3. Buat `ffs_source_documents` dan indeks provenance/duplicate file.
4. Buat `ffs_snapshots` dengan product/source references, versioning, publish status, quality, environment, serta `supersedes_snapshot_id`.
5. Buat child entities `ffs_metric_values`, `ffs_asset_allocations`, dan `ffs_top_holdings` dengan FK, unique constraint, check constraint, dan indexes.
6. Tambahkan transactional publish operation: child rows tervalidasi, snapshot header berubah ke PUBLISHED, publish event/outbox dibuat secara atomik.
7. Terapkan immutability guard setelah publish; perubahan hanya melalui snapshot versi baru.
8. Tambahkan source document resolver dengan allowlist dan object storage policy.
9. Sepakati definisi freshness threshold dan komponen yang wajib tersedia dengan Product/Compliance.
10. Sepakati API schema contract dengan PB-21 (session validation), PB-24 (product identity), PB-25 (document ownership), PB-23 (analysis consumption), PB-30 (RBAC/audit).
11. Seed component code/labels/explanation yang disetujui; jangan membuat tabel CMS baru sebelum audit kemampuan PB-30.
12. Jalankan migration test, environment isolation test, invalid import test, duplicate document test, immutable publish test, rollback, and schema compatibility test.
13. Import historical/demo data hanya jika sumbernya jelas dan label DEMO/SIMULASI dipasang pada seluruh view yang relevan.

## 14. Test Data dan Query Validasi

| Skenario | Setup | Expected result |
|---|---|---|
| Snapshot normal | Product valid, source accepted, snapshot published, all data valid | Explorer returns source/date + components. |
| No FFS | Product valid, no published snapshot | Empty state; no mock numbers. |
| Partial FFS | Snapshot has NAB and AUM only | Available metrics shown; missing components labelled. |
| Demo snapshot | source_type DEMO and environment DEMO | DEMO label; not visible in LIVE. |
| Source missing | Snapshot has no valid source document | Publish blocked. |
| Draft snapshot | snapshot_status DRAFT | User list does not include it. |
| Rejected snapshot | snapshot_status REJECTED | Not visible to user/PB-23. |
| Stale snapshot | data_as_of older than configured threshold | OUTDATED/NEEDS_UPDATE label or blocked per policy. |
| Duplicate metric | same singleton metric_code twice in one snapshot | Unique constraint/validation rejects import. |
| Expense Ratio unit | value 1.25 and unit PERCENT | UI renders 1.25%, no accidental decimal conversion. |
| Missing Expense Ratio | no row for metric | UI says unavailable; never zero. |
| Allocation sum 99.9 | three rows with total 99.9% | Warning/review; no auto-normalize. |
| Allocation >100 | one row 110% | Validation fails. |
| Top holdings rank duplicate | same rank twice | Unique constraint/validation fails. |
| Source URL unsafe | non-allowlisted/internal URL | resolver/fetch blocked. |
| Cross-product snapshot ID | snapshot belongs to another product | Request denied. |
| Cross-environment | LIVE request references DEMO snapshot | Request denied. |
| Published correction | new snapshot version supersedes old | Old version retained; new version becomes selectable when published. |
| PB-23 contract | request latest published snapshot | Returns facts/source/status only; no derived metrics. |

## 15. Risiko Implementasi dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| OCR/parser dianggap selalu akurat | Angka FFS salah tayang | Human review/approval sebelum publish; parsing otomatis bukan baseline. |
| Source document duplikat dengan PB-25 | Data file dan metadata konflik | Audit ownership; gunakan satu document repository/source of truth dan ADR bila perlu. |
| Snapshot tercampur antarperiode | User membaca data yang tidak konsisten | Semua child rows memakai snapshot_id yang sama; no mixed-period query. |
| Data demo terlihat nyata | Misleading user | Environment isolation dan label DEMO end-to-end. |
| Stale data disajikan sebagai terbaru | Salah pemahaman | Freshness config, data_as_of, OUTDATED state. |
| Missing values diisi nol/estimasi | Fakta salah | Null + component status; no imputation. |
| Allocation dipaksa jadi 100% | Mengubah angka dari dokumen | Warn/review, preserve source value. |
| Snapshot published diubah langsung | Audit/history rusak | Immutable publish dan superseding version. |
| Endpoint tanpa session PB-21 | Data protected leak | Server-side session validation on every protected request. |
| Product name disalin ke PB-22 | Product duplication/drift | Reference PB-24. |
| PB-22 tumbuh menjadi PB-23 | Scope overlap dan debt | Limit pada raw FFS facts + educational breakdown; no risk/performance computation or comparison. |
| Arbitrary URL fetch | SSRF/internal network access | Allowlist, resolver, block private IP/redirect and metadata endpoints. |
| Data schema berubah | PB-23 consumer break | API/schema versioning and compatibility tests. |

## 16. Ringkasan Keputusan Database

- **Database diperlukan:** Ya.
- **Entitas baru:** `ffs_source_documents`, `ffs_snapshots`, `ffs_metric_values`, `ffs_asset_allocations`, `ffs_top_holdings`.
- **Product master:** Reuse PB-24.
- **Product detail/document ownership:** Koordinasi dengan PB-25 sebelum physical FK/repository final agar tidak duplicate.
- **Access/session:** Reuse PB-21; tidak ada entitlement/quota table baru.
- **Source of truth FFS normalized data:** PB-22.
- **Source:** dokumen resmi/approved source; source type, date, page reference, URL/storage reference, hash, reviewer, environment, dan status tersimpan.
- **Snapshot:** versioned, product-scoped, date-aware, environment-isolated, immutable after publish.
- **Components:** metric values, asset allocations, top holdings disimpan sebagai child data terstruktur.
- **Missing/partial/outdated/demo:** dinyatakan eksplisit; tidak ada auto-fill/zero default atau auto-normalization.
- **No duplicate CMS:** gunakan metadata explanation dari PB-30/controlled config sebelum mempertimbangkan table baru.
- **PB-23 boundary:** PB-22 memasok fakta FFS; PB-23 menghitung analisis, comparison, historical tracking, dan simulation.
- **FC Markdown:** tidak dibuat. Mermaid disimpan di UF-22; PNG hanya artefak visual tambahan.
