# DT-24: Database Requirement — Mutual Fund Product Catalogue

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-24 |
| ID Product Backlog | PB-24 |
| ID User Story | US-24 |
| ID User Flow | UF-24 |
| Nama fitur | Mutual Fund Product Catalogue |
| Urutan prioritas | 25 dari 30 |
| Prioritas | Must |
| Fase | Phase 1 — data kurasi |
| Keputusan database | **Perlu — 3 entitas baru** |
| Entitas baru | `investment_managers`, `mutual_fund_products`, `product_data_sources` |
| Source of truth | PB-24 untuk master produk, master MI, relasi produk–MI, dan provenance data katalog |
| Dependency utama | PB-22, PB-23, PB-25, PB-26, PB-27, PB-30; platform user/auth dan central schema |
| Dokumen terkait | PRD §1.5, §5.7, §5.10, §6.1–§6.2, §7.6, §8.3–§8.7; BR-01–BR-04, BR-36–BR-43, BR-49–BR-54; US-24; UF-24; DT-22, DT-23, DT-30 |

## 2. Tujuan Database Requirement

Database PB-24 menyimpan master Manajer Investasi, master produk reksa dana, relasi produk–MI, dan jejak sumber yang menjadi dasar atribut katalog. Struktur harus menyediakan satu canonical product ID yang stabil bagi PB-22, PB-23, PB-25, PB-26, PB-27, PB-28, dan PB-29.

PB-24 menjadi source of truth untuk identitas katalog, bukan source of truth untuk setiap informasi produk yang berubah secara berkala. Data FFS dan snapshot tetap dimiliki PB-22; historical NAV serta kalkulasi dimiliki PB-23; detail/atribut tambahan produk diorkestrasi PB-25 dengan merujuk sumber pemilik; dan availability per APERD dimiliki PB-27.

Dokumen ini merupakan bagian dari satu database/schema terpusat OrcaPedia. Seluruh perubahan akhir harus diselaraskan melalui schema-first workflow pada `db/schema.prisma` (atau format schema terpusat yang ditetapkan tim), bukan membuat database baru per PB.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU database — 3 entitas baru.** Data katalog bersifat persisten dan memiliki relasi, identitas kanonis, lifecycle publikasi, source provenance, serta kebutuhan integrasi lintas-PB. Data tidak cukup disimpan sebagai array hard-coded di UI.

### 3.1 Entitas Baru

| No. | Entitas | Fungsi | Alasan |
|---:|---|---|---|
| 1 | `investment_managers` | Master identitas Manajer Investasi, nama kanonis/tampilan, identifier eksternal bila ada, official website, status, environment/mode, dan timestamp verifikasi sumber master. | Satu MI dapat mengelola banyak produk. Nama MI tidak boleh diketik ulang sebagai string bebas pada tiap produk. |
| 2 | `mutual_fund_products` | Master produk reksa dana: canonical UUID, kode eksternal dengan namespace sumber, nama, nama ternormalisasi, kategori, relasi MI, status lifecycle katalog, mode/environment, serta timestamp publikasi/update. | Menjadi identitas produk tunggal dan referensi stabil seluruh domain downstream. |
| 3 | `product_data_sources` | Source/provenance records untuk atribut master katalog; menyimpan source type/name/URL/reference, field coverage, data-as-of, retrieval, verification, status review, reviewer, dan environment. | Memenuhi BR-36 dan membantu memastikan produk published memiliki sumber yang dapat ditelusuri. |

### 3.2 Entitas Existing yang Digunakan Kembali

| Entitas/Domain | Pemilik | Penggunaan PB-24 |
|---|---|---|
| `users`, `user_sessions` | PB-02/PB-03 | Validasi admin actor melalui identity/auth service; PB-24 tidak menyalin user/session. |
| RBAC roles/permissions, audit/outbox | PB-30 | Memeriksa permission untuk create/update/publish/archive dan mengirim audit event. |
| FFS source documents dan `ffs_snapshots` | PB-22 | Menggunakan product ID yang sama; PB-24 tidak membuat ulang dokumen/snapshot. |
| `fund_nav_observations` dan analysis outputs | PB-23 | Menggunakan canonical product ID sebagai referensi; tidak menyalin series/hasil. |
| Detail produk dan dokumen tambahan | PB-25/PB-22 | Menerima product ID; data detail berasal dari owner terkait. |
| Risk profile dan filter results | PB-05–PB-07/PB-26 | Handoff product IDs; PB-24 tidak menyimpan hasil suitability/filter personal. |
| Product–APERD mapping | PB-27 | Menggunakan `mutual_fund_products.id` sebagai FK/reference; tidak mengasumsikan availability. |
| Multi-APERD comparison | PB-28 | Menggunakan product reference dan availability records PB-27. |
| Referral/handoff | PB-29 | Menggunakan product reference; referral details tetap di PB-29. |

### 3.3 Entitas yang Tidak Dibuat pada Baseline

- Tidak membuat `product_categories`; empat kategori bersifat bounded enum/reference code dan tidak memiliki kebutuhan lifecycle mandiri pada baseline.
- Tidak membuat tabel APERD atau product–APERD mapping; pemiliknya PB-27 dan data admin terkait PB-30.
- Tidak membuat tabel Bank Kustodian terpisah pada PB-24; atribut ini menjadi bagian informasi detail PB-25/FFS PB-22 apabila sumber tersedia.
- Tidak membuat tabel FFS documents, NAV observations, product returns, risk scores, rankings, DCA, atau comparison results.
- Tidak membuat tabel `product_catalogue_audit_logs`; audit umum disediakan PB-30.
- Tidak membuat `product_prices` atau `product_performance` dalam master katalog; NAB/AUM/kinerja bersifat time-based dan dimiliki PB-22/PB-23/PB-25 sesuai data source.
- Tidak membuat tabel admin product editor atau admin accounts; reuse RBAC/admin service PB-30.
- Tidak membuat product availability field sebagai boolean di master produk; ketersediaan harus dipecah per APERD pada PB-27.

## 4. Data yang Dibutuhkan Fitur

### 4.1 Data Input Master Manajer Investasi

| Data | Tipe | Validasi/Aturan | Sumber |
|---|---|---|---|
| Canonical MI ID | UUID | Dibuat sistem; immutable. | Catalogue Service |
| Nama legal/kanonis | VARCHAR | Wajib; trim/normalisasi; tidak boleh kosong. | Sumber resmi/terverifikasi |
| Nama tampilan | VARCHAR | Wajib; dapat berbeda dari nama legal hanya bila disetujui. | Data owner/reviewer |
| External manager code | VARCHAR nullable | Unique per namespace/source bila tersedia; tidak diasumsikan unik global. | Provider resmi |
| Official website URL | VARCHAR nullable | HTTPS atau URL dengan protokol/domain yang disetujui; bukan arbitrary fetch target. | Sumber resmi |
| MI status | ENUM/VARCHAR | `ACTIVE`, `INACTIVE`, `ARCHIVED` baseline. | Data governance |
| Data mode/environment | ENUM/VARCHAR | LIVE/DEMO sesuai arsitektur platform. | Ingestion/configuration |
| Source reference | FK/source record relation | Wajib ada source valid sebelum publikasi MI yang tampil. | `product_data_sources` yang terhubung ke MI |
| Verified at/by | TIMESTAMP/UUID nullable | Diisi setelah review; actor direferensikan melalui audit PB-30. | Reviewer |

### 4.2 Data Input Master Produk

| Data | Tipe | Validasi/Aturan | Sumber |
|---|---|---|---|
| Canonical product ID | UUID | Dibuat sistem; immutable. | Catalogue Service |
| External product code | VARCHAR nullable | Namespace sumber wajib bila code tidak globally unique. | MI/data provider/official registry |
| Product name | VARCHAR | Wajib; bukan whitespace; batas karakter ditetapkan service. | MI/dokumen resmi/sumber berizin |
| Normalized product name | VARCHAR | Dibentuk sistem untuk pencarian/duplicate detection; bukan field input bebas. | Catalogue Service |
| Category code | ENUM/VARCHAR | Hanya `RDPU`, `RDPT`, `RD_CAMPURAN`, `RD_SAHAM`. | Sumber resmi/reviewer |
| Investment manager ID | UUID FK | Wajib untuk product published; MI harus valid/visible. | `investment_managers` |
| Catalogue status | ENUM/VARCHAR | `DRAFT`, `PUBLISHED`, `INACTIVE`, `ARCHIVED`. | Catalogue workflow |
| Data mode | ENUM/VARCHAR | `LIVE` atau `DEMO`; tidak dapat diset oleh public client. | Trusted ingestion/admin service |
| Environment | ENUM/VARCHAR | `LIVE`, `DEMO`/`SANDBOX` sesuai standar deployment; penamaan final central schema. | Runtime/ingestion config |
| Published at | TIMESTAMP nullable | Diisi oleh server ketika publish berhasil. | Catalogue Service |
| Created/updated at | TIMESTAMP | Server-generated UTC timestamp. | Catalogue Service |

**Catatan:** Kategori risiko tidak dibuat sebagai atribut wajib master PB-24. Bila ditampilkan sebagai fakta, risk label harus berasal dari sumber yang bertanggung jawab dan detail/provenance ditangani PB-25 atau data domain yang disetujui; penilaian profil risiko pengguna tetap PB-26. Bank Kustodian, NAB, AUM, performance, Expense Ratio, holdings, allocation, minimum purchase, dan dokumen FFS tidak menjadi master field PB-24.

### 4.3 Data Source/Provenance

| Data | Tipe | Validasi/Aturan | Sumber |
|---|---|---|---|
| Source ID | UUID | Dibuat sistem. | Catalogue Service |
| Product ID | UUID FK nullable | Diisi bila source mendukung atribut produk; mutually exclusive dengan `investment_manager_id`. | `mutual_fund_products` |
| Investment Manager ID | UUID FK nullable | Diisi bila source mendukung master MI; mutually exclusive dengan `product_id`. | `investment_managers` |
| Source type | ENUM/VARCHAR | Misalnya OFFICIAL_MI, OFFICIAL_DOCUMENT, LICENSED_PROVIDER, APPROVED_PUBLICATION; daftar final dikonfigurasi. | Data Governance |
| Source name/title | VARCHAR | Wajib dan deskriptif. | Sumber |
| Source URL/reference | TEXT/VARCHAR | URL valid HTTPS atau internal document reference; SSRF/arbitrary fetch diblokir. | Sumber resmi/approved |
| Field coverage | JSON/JSONB | Daftar field code yang didukung sumber; schema validation; tidak menyimpan payload rahasia. | Ingestion/reviewer |
| Data as-of date | DATE/TIMESTAMP nullable | Tanggal keadaan data yang dinyatakan sumber; tidak sama dengan retrieval time. | Sumber |
| Retrieved at | TIMESTAMP | Waktu sistem mengambil/menerima referensi data. | Catalogue Service |
| Verified at/by | TIMESTAMP/UUID nullable | Waktu dan reviewer yang memverifikasi sumber. | Reviewer |
| Review status | ENUM/VARCHAR | `PENDING_REVIEW`, `VERIFIED`, `REJECTED`, `EXPIRED`, `REVOKED`. | Data Governance |
| Valid until | TIMESTAMP nullable | Batas freshness bila ditetapkan berdasarkan sumber/field. | Data Governance |
| Environment/data mode | ENUM/VARCHAR | LIVE/DEMO terisolasi. | Ingestion/configuration |
| Notes/reason | VARCHAR/TEXT nullable | Alasan review, koreksi, rejection/expiry. | Reviewer |

### 4.4 Data Output Sistem

- Canonical `product_id` dan `investment_manager_id`.
- Product name, category code/label, dan MI name.
- Catalogue lifecycle status dan data mode.
- Product-source references dan field coverage yang diizinkan.
- `data_as_of`, `retrieved_at`, `verified_at`, `updated_at`, `published_at` sesuai konteks.
- Duplicate candidates/warnings dan validation error codes untuk workflow admin.
- Cursor/page metadata, result count (bila dihitung), selected filters, dan sort code.

## 5. Struktur Entitas dan Atribut

### 5.1 Tabel `investment_managers` — Master Manajer Investasi

| Kolom | Tipe Data | PK/FK/Constraint | Null | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | NO | Canonical manager ID; dibuat sistem dan immutable. |
| `external_manager_code` | VARCHAR(100) | Nullable; unique composite dengan `source_namespace` bila tersedia | YES | Identifier eksternal; bukan unique global tanpa namespace. |
| `source_namespace` | VARCHAR(80) | Part of unique key bila code tersedia | YES | Identitas issuer/provider kode eksternal. |
| `legal_name` | VARCHAR(200) | NOT NULL | NO | Nama legal/kanonis MI sesuai sumber terverifikasi. |
| `display_name` | VARCHAR(200) | NOT NULL | NO | Nama yang ditampilkan di UI. |
| `normalized_name` | VARCHAR(220) | Indexed | NO | Nama normalisasi untuk search/duplicate detection. |
| `official_website_url` | TEXT | URL validation | YES | Website resmi jika tersedia dan disetujui. |
| `manager_status` | VARCHAR(20)/ENUM | `DRAFT`, `ACTIVE`, `INACTIVE`, `ARCHIVED` | NO | Status katalog; bukan pernyataan lisensi aktif tanpa sumber. |
| `data_mode` | VARCHAR(10)/ENUM | `LIVE`, `DEMO` | NO | Pemisah data nyata dan demo. |
| `environment` | VARCHAR(20)/ENUM | Central environment convention | NO | Isolasi environment. |
| `verified_at` | TIMESTAMP | — | YES | Waktu verifikasi master MI. |
| `created_at` | TIMESTAMP | Server-generated | NO | Waktu dibuat. |
| `updated_at` | TIMESTAMP | Server-generated | NO | Waktu diubah. |

**Primary Key:** `id`.

**Unique/index yang disarankan:**
- Unique (`source_namespace`, `external_manager_code`) ketika keduanya tidak null.
- Index `normalized_name` untuk pencarian MI.
- Index (`manager_status`, `environment`, `data_mode`) untuk visibility.
- Tidak menerapkan unique `legal_name` global tanpa proses deduplication karena variasi penulisan dapat terjadi.

### 5.2 Tabel `mutual_fund_products` — Master Produk Reksa Dana

| Kolom | Tipe Data | PK/FK/Constraint | Null | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | NO | Canonical product ID; immutable dan dipakai lintas-PB. |
| `external_product_code` | VARCHAR(120) | Nullable; unique composite dengan namespace | YES | Kode produk dari sumber resmi/provider. |
| `source_namespace` | VARCHAR(80) | Part of unique key bila code tersedia | YES | Issuer/provider code namespace. |
| `product_name` | VARCHAR(240) | NOT NULL | NO | Nama produk sebagaimana sumber. |
| `normalized_name` | VARCHAR(260) | Indexed | NO | Normalisasi nama untuk search/deduplication. |
| `category_code` | VARCHAR(20)/ENUM | Check allowed four categories | NO | `RDPU`, `RDPT`, `RD_CAMPURAN`, `RD_SAHAM`. |
| `investment_manager_id` | UUID | FK `investment_managers.id`, ON DELETE RESTRICT | NO | MI pengelola produk. |
| `catalogue_status` | VARCHAR(20)/ENUM | `DRAFT`, `PUBLISHED`, `INACTIVE`, `ARCHIVED` | NO | Lifecycle publikasi katalog. |
| `data_mode` | VARCHAR(10)/ENUM | `LIVE`, `DEMO` | NO | Penanda data aktual/terkurasi atau demo. |
| `environment` | VARCHAR(20)/ENUM | Central convention | NO | Environment deployment/data. |
| `published_at` | TIMESTAMP | — | YES | Waktu publikasi server-side. |
| `created_at` | TIMESTAMP | Server-generated | NO | Waktu dibuat. |
| `updated_at` | TIMESTAMP | Server-generated | NO | Waktu terakhir diubah. |
| `archived_at` | TIMESTAMP | — | YES | Waktu diarsipkan; tidak hard delete. |

**Primary Key:** `id`.

**Foreign Key:** `investment_manager_id -> investment_managers.id`.

**Unique/index yang disarankan:**
- Unique (`source_namespace`, `external_product_code`) bila keduanya tersedia.
- Index (`category_code`, `catalogue_status`, `environment`, `data_mode`).
- Index (`investment_manager_id`, `catalogue_status`, `environment`).
- Index `normalized_name` atau trigram/full-text sesuai search engine final.
- Index (`updated_at`, `id`) untuk sort terbaru dengan tie-breaker.
- Product name + MI dapat digunakan untuk duplicate candidate detection, tetapi tidak unique hard constraint baseline karena perlu review manual untuk nama yang mirip/berubah.

**Lifecycle:** `DRAFT -> PUBLISHED -> INACTIVE/ARCHIVED`; `INACTIVE` dapat dipublikasikan kembali setelah review dan validasi ulang. `ARCHIVED` bersifat terminal pada baseline; bila reactivation dibutuhkan, tentukan workflow/ADR.

### 5.3 Tabel `product_data_sources` — Provenance Sumber Produk

| Kolom | Tipe Data | PK/FK/Constraint | Null | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | NO | Source record ID. |
| `product_id` | UUID | FK `mutual_fund_products.id`, ON DELETE RESTRICT | YES | Produk yang didukung; wajib jika source scope produk. |
| `investment_manager_id` | UUID | FK `investment_managers.id`, ON DELETE RESTRICT | YES | MI yang didukung; wajib jika source scope MI. |
| `source_type` | VARCHAR(40)/ENUM | Controlled list | NO | Jenis sumber resmi/approved provider. |
| `source_name` | VARCHAR(200) | NOT NULL | NO | Nama penerbit/provider. |
| `source_title` | VARCHAR(300) | — | YES | Judul dokumen/halaman bila tersedia. |
| `source_url` | TEXT | URL validation/HTTPS policy | YES | URL resmi; untuk private storage gunakan internal reference. |
| `source_reference` | VARCHAR(500) | — | YES | Document ID/reference dari PB-22/PB-25/provider bila tidak menyimpan URL. |
| `field_coverage` | JSON/JSONB | Schema validated | NO | Field codes yang didukung, mis. `PRODUCT_NAME`, `CATEGORY`, `INVESTMENT_MANAGER`. |
| `data_as_of` | DATE/TIMESTAMP | — | YES | Tanggal data yang dinyatakan sumber. |
| `retrieved_at` | TIMESTAMP | Server-generated | NO | Saat source diambil/diterima. |
| `verified_at` | TIMESTAMP | — | YES | Saat reviewer menyelesaikan verifikasi. |
| `verified_by_user_id` | UUID | Reference `users.id` via identity service/optional FK per central schema | YES | Reviewer; audit event tetap melalui PB-30. |
| `review_status` | VARCHAR(24)/ENUM | `PENDING_REVIEW`, `VERIFIED`, `REJECTED`, `EXPIRED`, `REVOKED` | NO | Status validitas source. |
| `valid_until` | TIMESTAMP | — | YES | Batas freshness bila berlaku. |
| `data_mode` | VARCHAR(10)/ENUM | `LIVE`, `DEMO` | NO | Isolasi sumber demo/real. |
| `environment` | VARCHAR(20)/ENUM | Central convention | NO | Environment. |
| `review_notes` | TEXT | — | YES | Catatan reviewer/rejection/expiry. |
| `created_at` | TIMESTAMP | Server-generated | NO | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | Server-generated | NO | Waktu record diubah. |

**Primary Key:** `id`.

**Foreign Key:** `product_id -> mutual_fund_products.id` atau `investment_manager_id -> investment_managers.id`; optional actor reference ke `users.id` mengikuti central identity contract. Tambahkan CHECK constraint yang memastikan tepat satu dari `product_id` dan `investment_manager_id` terisi (XOR), sehingga source record tidak orphan dan tidak ambigu.

**Aturan:** satu produk dapat memiliki banyak source record; beberapa source dapat mencakup beberapa field. `field_coverage` wajib divalidasi terhadap allow-list, bukan menerima field bebas dari client. Source record yang sudah dipakai untuk publikasi tidak dihapus fisik; statusnya diubah menjadi `REJECTED`/`EXPIRED`/`REVOKED`, lalu ditambahkan source record baru.

### 5.4 Category Reference (Enum, Bukan Tabel)

| Code | Label UI |
|---|---|
| `RDPU` | Reksa Dana Pasar Uang |
| `RDPT` | Reksa Dana Pendapatan Tetap |
| `RD_CAMPURAN` | Reksa Dana Campuran |
| `RD_SAHAM` | Reksa Dana Saham |

Tambahkan check constraint/enum agar hanya empat code yang dapat disimpan. Perubahan label UI tidak mengubah category code dan tidak membuat produk existing kehilangan referensi.

## 6. Relasi, FK, dan Kardinalitas

| Relasi | Kardinalitas | Aturan |
|---|---|---|
| `investment_managers` -> `mutual_fund_products` | 1 : N | Satu MI dapat memiliki banyak produk; setiap product published harus mempunyai satu MI valid. |
| `investment_managers` -> `product_data_sources` | 1 : N | Source dapat mendukung atribut master MI; gunakan `investment_manager_id` pada source record. |
| `mutual_fund_products` -> `product_data_sources` | 1 : N | Satu produk dapat mempunyai beberapa source record; source wajib relevan untuk atribut yang dipublikasikan. |
| `mutual_fund_products` -> `ffs_snapshots` | 1 : N (referensi lintas domain) | Snapshot PB-22 menggunakan canonical product ID; PB-24 tidak memiliki tabel snapshot. |
| `mutual_fund_products` -> `fund_nav_observations` | 1 : N (referensi lintas domain) | Historical NAV PB-23 menggunakan canonical product ID; PB-24 tidak menyimpan observasi NAV. |
| `mutual_fund_products` -> product details | 1 : 1/1 : N per versi/record (PB-25) | PB-25 memakai canonical product ID dan mengelola data detailnya sesuai model final. |
| `mutual_fund_products` -> availability mappings | 1 : N (PB-27) | Satu produk dapat dipetakan ke beberapa APERD; availability tidak disimpan di PB-24. |

### 6.1 Relational Overview

```text
investment_managers (1) --(N) mutual_fund_products (1) --(N) product_data_sources
       |                         |
       |                         `-- canonical product_id dipakai oleh:
       |                              |-- ffs_snapshots (PB-22)
       |                              |-- fund_nav_observations (PB-23)
       |                              |-- product_details (PB-25)
       |                              |-- risk filter context (PB-26)
       |                              `-- availability mappings (PB-27)
       `-----------------------(N) product_data_sources

Constraint: setiap product_data_sources record memilih tepat satu owner target:
product_id XOR investment_manager_id.
```

Untuk `product_data_sources`, setiap record harus terhubung ke tepat satu target: MI atau produk. Jangan mengisi kedua foreign key sekaligus.

PB-22/PB-23/PB-25/PB-26/PB-27 are references/contracts to the same canonical `product_id`; the physical FK strategy across bounded contexts must follow the central schema architecture. Do not create shadow product master tables per PB.

## 7. Ownership, Source, and Data Contract

| Data | Source of truth | Perlakuan PB-24 |
|---|---|---|
| Product ID/name/category/catalogue status | PB-24 | Owns and maintains. |
| Investment Manager ID/name | PB-24 | Owns canonical master and product relation. |
| Product source evidence for catalogue attributes | PB-24 `product_data_sources` with PB-30 governance | Owns provenance records and publication eligibility. |
| Bank Kustodian | PB-25/approved FFS source PB-22 | Reference/read from owner; no duplicate master field in PB-24. |
| NAB/NAB per unit/AUM/Expense Ratio/Allocation/Holdings/Benchmark | PB-22 source data | PB-24 does not store; catalog card can link/display from owner contract only if dated. |
| Historical NAV and performance/risk analytics | PB-23 | PB-24 supplies canonical product ID. |
| Risk profile/user suitability context | PB-05–PB-07/PB-26 | No user profile data stored in PB-24. |
| Minimum purchase/fees/APerD specific terms | PB-27 (possibly detail presentation PB-25) | No availability/terms copied to master product. |
| APERD master and product mapping | PB-27 / admin data service PB-30 | Not owned in PB-24. |
| Audit actor/action/outcome | PB-30 | PB-24 emits audit event; does not create audit log table. |
| Product display/cache | Catalogue API/cache | Derived, invalidatable; database master remains source of truth. |

### 7.1 Source and Freshness Rules

1. `data_as_of` means date the source's facts refer to.
2. `retrieved_at` means timestamp OrcaPedia received/retrieved the source.
3. `verified_at` means timestamp a responsible reviewer confirmed the source/content.
4. `updated_at` means database record metadata changed; it does not prove underlying source facts are current.
5. A source's freshness threshold may differ by field/source and must be configurable/approved; do not invent one fixed universal expiry for all products.
6. A published product must link to a current/accepted source record for mandatory identity/category/manager fields.
7. If source has expired/rejected, product must be re-reviewed, hidden, or explicitly marked with approved stale disclosure; never silently remain fresh.
8. A record being present in the catalogue does not imply it is sold or available on every APERD.

## 8. Index, Unique Constraint, and Query Patterns

1. Unique (`source_namespace`, `external_manager_code`) when both are non-null.
2. Unique (`source_namespace`, `external_product_code`) when both are non-null.
3. Index `investment_managers.normalized_name` for case-insensitive MI search.
4. Index `mutual_fund_products.normalized_name` for product search.
5. Index (`category_code`, `catalogue_status`, `environment`, `data_mode`) for category listing/visibility.
6. Index (`investment_manager_id`, `catalogue_status`, `environment`, `data_mode`) for MI filter.
7. Index (`updated_at DESC`, `id`) for recent update sort with stable cursor.
8. Index (`product_id`, `review_status`, `valid_until`) and (`investment_manager_id`, `review_status`, `valid_until`) on product_data_sources for source eligibility.
9. Optional trigram/full-text index only if search volume/engine justifies it; baseline supports bounded keyword search.
10. Index `source_reference` only if source ID lookup is a supported query.
11. Avoid joining `product_data_sources` for every search row without visibility cache/exists subquery; keep catalogue list response lean.
12. Include environment/data mode in unique/index/query partition strategy so DEMO and LIVE do not mix.

## 9. API/Service Contract yang Dibutuhkan

### 9.1 `ListMutualFundProducts`

- Input: environment, optional category, optional MI ID, keyword, sort code, cursor, page size.
- Output: product ID/name/category, MI ID/name, data mode, published status, source update metadata, next cursor.
- Must query only visible/published products under the same environment/data mode.

### 9.2 `GetMutualFundProductCatalogueFilters`

- Input: environment and optional category.
- Output: supported categories and eligible MI choices with optional counts.
- Must not return MI without eligible product unless admin context explicitly requests all masters.

### 9.3 `SearchMutualFundProducts`

- Input: keyword, environment, category/MI filters, sort, pagination.
- Output: same public DTO as list; search scope limited to normalized product/MI name.

### 9.4 `GetMutualFundProductReference`

- Input: product ID and service caller identity.
- Output: canonical reference and fields necessary for downstream relationship.
- Consumer services have read-only contract; no downstream service may mutate master product directly.

### 9.5 `CreateOrUpdateMutualFundProduct`

- Input: trusted admin/ingestion payload, source reference, data mode, actor, idempotency/correlation ID.
- Output: validation summary, duplicate candidates, canonical IDs, current state.
- RBAC evaluated server-side through PB-30.

### 9.6 `PublishMutualFundProduct`

- Input: product ID, source/review reference, authorized actor.
- Output: publication state and validation summary.
- Only succeeds after mandatory fields, manager relation, source evidence, environment, duplicate review, and audit readiness pass.

## 10. Data yang Tidak Boleh Disimpan pada PB-24

1. User password, OTP, access token, session secret, payment secret, atau credential.
2. Risk profiling answers, individual readiness, financial situation, or personal suitability records.
3. Subscription/package/order/payment/quota/FFS Lab session data.
4. FFS file binary, snapshot, metric values, top holdings, and asset allocation; owner PB-22.
5. Historical NAV time series, calculation results, DCA output, risk/performance analytics; owner PB-23.
6. APERD availability, minimum purchase by APERD, fees, provider payment method, or referral status; owner PB-27/PB-29.
7. Product detail snapshot fields such as Bank Kustodian and periodic performance/NAV/AUM unless a separate ADR explicitly assigns ownership; default PB-25/PB-22/PB-23.
8. Duplicate MI/product master table in PB-25/PB-26/PB-27; those domains use canonical IDs.
9. General audit/RBAC/policy document tables; owner PB-30.
10. Unverified external data, estimated product facts, synthetic LIVE values, or DEMO without label/environment.

## 11. Security, Privacy, and Data Integrity

- Public catalogue DTO exposes only fields approved for public display.
- Admin writes require PB-30 RBAC permission; UI hiding is not access control.
- Source URLs must be validated and must not be fetched server-side without domain allow-list and SSRF protections.
- `product_id` and `investment_manager_id` are immutable UUIDs; renaming does not change identifiers.
- FK uses `ON DELETE RESTRICT` for any product/MI referenced by downstream tables.
- Use lifecycle status rather than hard delete.
- Catalogue query always applies environment and data mode server-side.
- Publish flow validates source review and MI/product relation atomically or with durable workflow state.
- Update/publish/archive action emits PB-30 audit event with actor, role, permission, entity ID, before/after reference or redacted diff, outcome, timestamp, correlation ID.
- No personal user profiling information is copied to product catalogue.
- Source data must be used within rights/terms and retention rules.

## 12. Migration dan Implementasi Bertahap

### Phase 1 — Curated Catalogue MVP

1. Establish enum category, product status, manager status, data mode, environment, and source review status in central schema.
2. Create investment_managers.
3. Create mutual_fund_products and FK to investment_managers.
4. Create product_data_sources and FK to mutual_fund_products.
5. Add constraints/indexes and admin service interfaces.
6. Import curated records into DRAFT with source, data-as-of/retrieval timestamps, and reviewer metadata.
7. Conduct duplicate resolution and source verification.
8. Publish only approved products.
9. Implement catalogue list, category navigation, search, filters, sort, and pagination.
10. Test canonical product ID integration with PB-25/PB-26/PB-27 and consumers PB-22/PB-23.

### Phase 2/3 — Expanded Data and Integration

- Add further licensed/approved data sources only after contractual/data rights review.
- Connect PB-22 FFS snapshots and PB-23 NAV/analysis by product ID without duplicating facts.
- Connect PB-27 mapping per APERD; availability must remain separately verified.
- Extend search indexing when measured traffic and search requirements justify it.
- Add MI historical alias/versioning only if actual data reconciliation requires it and an ADR approves.

### Migration Rules

- No destructive migration that drops product IDs used downstream.
- Before assigning a canonical product ID, run deduplication on external code namespace and normalized name + MI.
- If duplicate records are consolidated, preserve alias/mapping history and update foreign keys through an explicit migration plan; do not silently re-point production records.
- All LIVE seed/import data requires recorded source and rights evidence.
- Demo fixtures use a separate environment/mode and are clearly labelled.
- If an MI is inactive/archived, product publication requires review; do not automatically imply that its products remain investable/available.

## 13. Test Cases and Validation

| ID | Scenario | Expected result |
|---|---|---|
| DB-24-01 | Create MI with valid source | Insert succeeds as DRAFT/reviewable record. |
| DB-24-02 | MI duplicate external code in same namespace | Unique conflict or duplicate candidate returned. |
| DB-24-03 | Create product with allowed category and valid MI | Product inserted; canonical UUID assigned. |
| DB-24-04 | Create product with category outside four codes | Constraint/validation rejects. |
| DB-24-05 | Product references non-existent MI | FK rejects transaction. |
| DB-24-06 | Duplicate product external code namespace | Unique conflict or controlled duplicate review. |
| DB-24-07 | Same normalized name and MI | Duplicate warning; no automatic destructive merge. |
| DB-24-08 | Product published without source evidence | Publish blocked. |
| DB-24-09 | Source review status REJECTED/EXPIRED | Publish or public visibility blocked according to policy. |
| DB-24-10 | Published product with all source checks valid | Visible to list/search in matching environment. |
| DB-24-11 | DRAFT/INACTIVE/ARCHIVED product query | Not returned by public catalogue. |
| DB-24-12 | DEMO record queried by LIVE environment | No result; no cross-mode leakage. |
| DB-24-13 | Category filter | Only category-matching eligible records returned. |
| DB-24-14 | MI filter | Only products linked to selected MI returned. |
| DB-24-15 | Search by product name | Matching eligible products returned. |
| DB-24-16 | Search by MI name | All eligible products associated with that MI returned. |
| DB-24-17 | Combined keyword + category + MI filters | All criteria applied with AND. |
| DB-24-18 | Sort by name/update timestamp | Deterministic order with stable tie-breaker. |
| DB-24-19 | Pagination across unchanged query | No duplicate or missing rows. |
| DB-24-20 | Product rename | Canonical product ID remains unchanged. |
| DB-24-21 | Archive referenced product | FK remains valid; lifecycle state changes only. |
| DB-24-22 | Read from PB-22/PB-23/PB-25/PB-27 | Consumers resolve same canonical product ID. |
| DB-24-23 | Unauthorized admin publish | Operation denied and security/audit event emitted. |
| DB-24-24 | Source metadata dates | data_as_of, retrieved_at, verified_at, updated_at remain distinct. |
| DB-24-25 | APERD availability absent | Product remains a catalogue record but is not described as available to buy. |
| DB-24-26 | Audit sink unavailable during critical publish | Publish does not report success without durable audit/outbox handling. |

## 14. Risiko Database dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Product duplicate | FFS, NAV, detail, dan APERD mapping terpecah ke ID berbeda. | Canonical ID, external namespace code, normalized name + MI detection, review/merge protocol. |
| Source stale/invalid | Informasi katalog menyesatkan. | Source records, freshness threshold per data type, review status, hide/hold publish. |
| Data DEMO bercampur LIVE | Pengguna salah memahami data simulasi sebagai aktual. | Server-side environment/data mode isolation, query guards, explicit labels. |
| Product existence dianggap availability | Pengguna mengira semua produk dapat dibeli di semua APERD. | Pisahkan PB-24 dan PB-27; availability hanya dari verified mapping. |
| Field duplication antar-PB | Data saling bertentangan. | Ownership matrix, canonical product ID, read API contract, no shadow tables. |
| MI rename/duplicate | Produk terpecah atau nama tidak konsisten. | Canonical MI ID, alias/historical version only through ADR, duplicate review. |
| Hard delete product | Foreign key/analysis history rusak. | Restrict delete, lifecycle state, archival. |
| Search cost/latency | Katalog lambat. | Normalized index, pagination, result limits, optional search engine after measurement. |
| Sponsorship bias | Kepercayaan pengguna berkurang dan konflik kepentingan. | Neutral sorting, sponsor disclosure, audit and policy separation. |

## 15. Ringkasan Keputusan

| Aspek | Keputusan |
|---|---|
| Database | **Perlu** |
| Jumlah entitas baru | **3** |
| Entitas | `investment_managers`, `mutual_fund_products`, `product_data_sources` |
| Kategori baseline | RDPU, RDPT, RD_CAMPURAN, RD_SAHAM |
| MI relation | N produk : 1 MI; MI dapat memiliki banyak produk |
| Product ID | Canonical UUID, immutable |
| Search | Nama produk dan nama MI |
| Filter PB-24 | Kategori dan Manajer Investasi |
| Risk filtering | PB-26 |
| Detail product | PB-25 |
| FFS data | PB-22 |
| Analysis/NAV history | PB-23 |
| APERD availability | PB-27 |
| Audit/RBAC | PB-30 |
| Source provenance | `product_data_sources` |
| Product delete | Lifecycle status; hard delete restricted |
| Data mode | DEMO dan LIVE terisolasi |

## 16. Catatan System Analyst

1. Ketiga entitas menjadi bagian schema terpusat, bukan schema/database terpisah per Product Backlog.
2. `mutual_fund_products.id` adalah canonical product ID; PB-22/PB-23/PB-25/PB-26/PB-27/PB-28/PB-29 harus menggunakan ID yang sama.
3. PB-24 memiliki master MI agar relasi produk–MI dapat dinormalisasi; PB-30 menyediakan admin governance/RBAC dan tidak menjadi pemilik duplikat tabel produk.
4. `product_data_sources` bukan audit log. Source provenance menunjukkan asal fakta; audit PB-30 menunjukkan actor dan perubahan operasional.
5. Data dinamis seperti NAV, AUM, kinerja, FFS, dan availability harus tetap di owner masing-masing; jangan menyimpan salinan untuk mempercepat UI sebelum kebutuhan dan cache invalidation dirancang.
6. Product catalogue Phase 1 dapat menggunakan 6–8 produk kurasi sebagaimana rekomendasi PRD, tetapi jumlah tersebut bukan hard constraint dan setiap real record wajib memiliki sumber serta hak penggunaan.
7. External product code uniqueness, source freshness threshold, manager alias, dan strategi merge duplicate merupakan keputusan yang harus disahkan Data Owner/PO sebelum production.
8. Rincian physical schema, enum reuse, environment strategy, indexing strategy, API gateway, cache, and outbox implementation wajib diselaraskan ke `tech-stack.md`, `db/schema.prisma`, dan System Design sebelum coding.
