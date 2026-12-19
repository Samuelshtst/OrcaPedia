# DT-25: Database Requirement — Mutual Fund Product Detail & Information

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-25 |
| ID Product Backlog | PB-25 |
| Nama fitur | Mutual Fund Product Detail & Information |
| Urutan prioritas | 26 dari 30 |
| Prioritas | Must |
| Fase | Phase 1 — data kurasi |
| Keputusan | **Perlu — 2 entitas baru** |
| Entitas baru | `product_detail_versions`, `product_detail_source_refs` |
| Source of truth | PB-25 untuk supplementary product detail metadata yang tidak dimiliki PB-22/PB-24; data FFS PB-22; performance/historical NAV PB-23; identity PB-24; availability PB-27 |
| Dependency utama | PB-22, PB-23, PB-24, PB-26, PB-27, PB-28, PB-29, PB-30; central schema |
| Dokumen terkait | PRD §5.7–§5.8, §6.1–§6.2, §7.6–§7.8, §8.3–§8.7; BR-36–BR-48, BR-49–BR-54; US-25; UF-25; DT-22, DT-23, DT-24, DT-27, DT-30 |

## 2. Tujuan Database Requirement

PB-25 mengorkestrasi detail produk dengan menggabungkan beberapa bounded context. Database PB-25 hanya menyimpan metadata detail tambahan yang memang belum menjadi source of truth domain lain (baseline: Bank Kustodian dan label risiko produk apabila tidak tersedia dari normalized FFS/source PB-22), beserta versi publikasi dan referensi provenance per field.

PB-25 **tidak membuat salinan data** nama/kategori/MI, FFS snapshot/metrics, historical NAV/performance outputs, APERD mapping, minimum purchase, biaya, atau dokumen binary. Nilai tersebut dibaca dari owner masing-masing saat menyusun detail view. Penyimpanan cache/read model, bila kelak diperlukan untuk performa, harus diperlakukan sebagai derived projection non-authoritative dengan invalidation/rebuild contract dan ADR; bukan source of truth.

Dokumen ini bagian dari satu database/schema terpusat OrcaPedia. Semua entitas dan migrasi harus ditambahkan melalui schema-first workflow di `db/schema.prisma` atau format central schema yang ditetapkan tim; tidak membuat database terpisah per PB.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU database — dua entitas baru.** Metadata detail tambahan dapat berubah, perlu review/publikasi, provenance, versioning, data mode, serta riwayat efektif. Referensi source perlu melekat pada field spesifik agar data detail dapat diaudit. Sementara itu sebagian besar detail page bersifat read orchestration atas data existing dan tidak membutuhkan penyimpanan duplikat.

### 3.1 Entitas Baru

| No. | Entitas | Fungsi | Alasan |
|---:|---|---|---|
| 1 | `product_detail_versions` | Menyimpan versi metadata detail tambahan per canonical product: Bank Kustodian dan label/klasifikasi risiko produk bila PB-22 atau sumber lain yang disetujui belum menyediakan field tersebut; status review/publish, mode, dan masa berlaku. | Field tambahan memerlukan owner, review, versioning, dan tidak boleh disimpan sebagai kolom liar pada master PB-24. |
| 2 | `product_detail_source_refs` | Menghubungkan setiap field pada versi detail dengan bukti sumber yang dimiliki PB-22 atau PB-24/sumber resmi yang disetujui; menyimpan typed reference, page/section, data-as-of, retrieved/verified time, dan field-level status. | Memastikan BR-36 terpenuhi per field dan mencegah satu generic source timestamp dipakai untuk semua detail. |

### 3.2 Domain/Entitas Existing yang Digunakan Kembali

| Entitas/Domain | Pemilik | Penggunaan PB-25 |
|---|---|---|
| `mutual_fund_products`, `investment_managers` | PB-24 | Canonical product identity, category, product name, MI identity; read-only reference. |
| `product_data_sources` | PB-24 | Reference provenance untuk master product/MI attributes; tidak disalin ke tabel baru. |
| `ffs_source_documents` | PB-22 | Source document metadata, approved document resolver, document title and date. |
| `ffs_snapshots` | PB-22 | Published snapshot, data-as-of, environment, quality status; FFS metrics must share snapshot ID. |
| `ffs_metric_values` | PB-22 | NAB/NAB per unit, AUM, Expense Ratio, benchmark, Bank Kustodian or other approved scalar facts when included in FFS. |
| `ffs_asset_allocations` | PB-22 | Asset Allocation rows. |
| `ffs_top_holdings` | PB-22 | Top Holdings rows. |
| `fund_nav_observations` | PB-23 | Historical NAV time series; not copied. |
| `ffs_analysis_runs`, `ffs_analysis_metric_results` | PB-23 | Performance and risk result payload references; not recalculated or stored in PB-25. |
| `product_aperd_availability` / mapping entities | PB-27 | Availability, minimum purchase, fees, and APERD-specific terms; exact entity name follows DT-27. |
| `users`, `user_sessions` | PB-02/PB-03 | Identity/session validation where required; no duplicate user tables. |
| RBAC, approval, generic audit, outbox | PB-30/platform | Permissions, reviewer identity, generic audit, and integration events. |

### 3.3 Entitas yang Tidak Dibuat pada Baseline

- Tidak membuat `products`, `mutual_fund_products`, `fund_managers`, atau `investment_managers`; canonical master tetap PB-24.
- Tidak membuat `product_details` generik yang menyalin seluruh response gabungan PB-22/PB-23/PB-27.
- Tidak membuat `product_detail_performance`, `product_returns`, `product_risk_metrics`, `product_nav_history`, atau `product_valuation`; data dan hasil historis menjadi owner PB-22/PB-23.
- Tidak membuat `product_aperd_availability`, `product_minimum_purchases`, atau `product_aperd_fees`; dimiliki PB-27 dan berbeda per APERD.
- Tidak membuat `ffs_documents`, `product_documents`, atau object storage repository baru; metadata/dokumen FFS dikelola PB-22. PB-25 menggunakan document reference.
- Tidak membuat `product_detail_cache` sebagai source of truth. Cache teknis merupakan optimasi non-authoritative dan memerlukan ADR bila hendak dipersistenkan.
- Tidak membuat audit log generik atau reviewer user table; gunakan PB-30.
- Tidak membuat risk suitability/recommendation table; PB-26 mengelola filter berbasis profil dan disclosure.

## 4. Data yang Dibutuhkan Fitur

### 4.1 Data Input ke Detail Aggregator (Read-only)

| Data | Tipe/kontrak | Validasi/Aturan | Source of truth |
|---|---|---|---|
| Canonical product ID | UUID | Wajib; harus identik pada semua downstream response. | PB-24 `mutual_fund_products.id` |
| Product name | VARCHAR | Hanya dari produk published/visible. | PB-24 |
| Category code | ENUM/REFERENCE | `RDPU`, `RDPT`, `RD_CAMPURAN`, `RD_SAHAM`. | PB-24 |
| Investment Manager | UUID + display name | MI reference valid dan visible. | PB-24 |
| Bank Kustodian | Metric/source field | Ditampilkan hanya bila sumber valid; tidak boleh inferred. | PB-22 metric atau PB-25 metadata fallback |
| Product risk label | Source label/code | Hanya label yang benar-benar dinyatakan sumber; bukan user profile score. | PB-22 or PB-25 metadata fallback |
| NAV/NAV per unit | Decimal + currency/unit + as-of | Snapshot/source verified; preserve precision/unit. | PB-22 |
| AUM | Decimal + currency + as-of | Nilai dan tanggal berasal dari source yang sama. | PB-22 |
| Expense Ratio | Decimal + unit | Unit percent/fraction jelas; no double conversion. | PB-22 |
| Asset Allocation | Array rows | `snapshot_id` sama; weights preserve source. | PB-22 |
| Top Holdings | Array rows | Rank/name/weight per snapshot. | PB-22 |
| Benchmark | Text/metric | As reported by the source; do not infer. | PB-22 |
| Historical performance | Versioned metric result | Includes metric kind, period, date range, methodology/formula version, quality. | PB-23 |
| FFS document | Typed document reference | Approved/visible, access through resolver only. | PB-22 |
| APERD availability | Array per provider | `Available` only verified; provider-specific timestamp. | PB-27 |
| Minimum purchase, fees, terms | Provider-specific values | Never flatten into one universal product term. | PB-27 |
| Source metadata | Owner/source ref/data-as-of/retrieved/verified | Per data group; timestamps distinct. | Respective owner |
| Data mode/environment | Enum | Must match server request context. | Platform/each owner |

### 4.2 Data Persisted by PB-25

PB-25 persists only additional detail facts that cannot be obtained from PB-22 or PB-24 normalized source records and have an approved source. Baseline examples:

- `bank_custodian_name`: only if not already available as a metric in the selected PB-22 snapshot.
- `product_risk_label`: only if not already available from PB-22 and the source explicitly publishes a product-level risk label/classification.

The system must not populate these fields by inference. If PB-22 later includes the same field, a source precedence policy must decide the authoritative value; PB-25 cannot silently override a conflicting fact.

### 4.3 Output Model (API View, not a new database table)

| Object | Important fields |
|---|---|
| `product_identity` | product_id, product_name, category, investment_manager, publication status |
| `detail_metadata` | bank_custodian, product_risk_label, field provenance refs |
| `ffs_summary` | snapshot_id, data_as_of, published_at, quality/freshness, component groups |
| `ffs_metrics` | metric_code, value, type, unit, source reference, data_as_of |
| `asset_allocations` | category, value/weight, unit, order, snapshot_id |
| `top_holdings` | instrument identity/name, rank, weight, snapshot_id |
| `performance` | metric_code, value, return type, period, date range, formula version, status |
| `documents` | document_id, title, document type, period, published date, resolver availability |
| `aperd_availability` | APERD ID/name, status, verified_at, minimum purchase, fees, terms |
| `source_metadata[]` | owner domain, source label/reference, data_as_of, retrieved_at, verified_at, freshness, data_mode |
| `disclosures[]` | historical performance disclaimer, educational/risk disclaimer, demo warning, APERD handoff note |

No aggregate output is written to a table by default. It is assembled server-side from domain service responses.

## 5. Rincian Struktur Entitas Baru

### 5.1 `product_detail_versions` — Metadata Detail Tambahan per Versi

**Tujuan:** Menyimpan informasi detail tambahan yang tidak tersedia pada master PB-24 dan belum tersedia sebagai field normalized PB-22. Satu canonical product dapat mempunyai beberapa versi metadata; versi published sebelumnya tetap dapat ditelusuri.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas versi detail. |
| `product_id` | UUID | NOT NULL, logical FK `mutual_fund_products.id` (PB-24) | Canonical product reference; immutable. |
| `version_number` | INTEGER | NOT NULL, >= 1 | Nomor versi per product. |
| `bank_custodian_name` | VARCHAR(200) | NULL | Nama Bank Kustodian sebagaimana tercantum pada sumber; NULL bila tidak tersedia. |
| `product_risk_label` | VARCHAR(80) | NULL | Label risiko produk persis seperti dari sumber, bukan user risk profile. |
| `risk_label_scheme` | VARCHAR(120) | NULL | Nama skema/klasifikasi sumber bila dinyatakan; tidak dibuat oleh Orca secara otomatis. |
| `publication_status` | VARCHAR(24)/ENUM | NOT NULL | `DRAFT`, `PENDING_REVIEW`, `PUBLISHED`, `REJECTED`, `ARCHIVED`. |
| `data_mode` | VARCHAR(16)/ENUM | NOT NULL | `LIVE` atau `DEMO`; sesuai data contract central schema. |
| `valid_from` | TIMESTAMPTZ | NULL | Awal masa berlaku versi, bila ditentukan. |
| `valid_until` | TIMESTAMPTZ | NULL | Akhir masa berlaku; harus lebih besar dari valid_from jika keduanya ada. |
| `published_at` | TIMESTAMPTZ | NULL | Diisi server saat status menjadi PUBLISHED. |
| `created_by` | UUID | NULL, logical actor ref PB-30/user | Admin/content/data operator pembuat record. |
| `reviewed_by` | UUID | NULL, logical actor ref PB-30/user | Reviewer berwenang. |
| `reviewed_at` | TIMESTAMPTZ | NULL | Waktu review. |
| `review_note` | TEXT | NULL | Catatan review, koreksi, atau alasan rejection. Tidak boleh berisi secret. |
| `supersedes_version_id` | UUID | NULL, self FK | Versi terdahulu yang digantikan, jika ada. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Server-generated UTC. |
| `updated_at` | TIMESTAMPTZ | NOT NULL | Server-generated UTC. |

**Primary Key:** `id`.

**Foreign Key/logical reference:**
- `product_id -> mutual_fund_products.id` (PB-24); implementasikan sebagai physical FK bila central schema berada pada database yang sama.
- `supersedes_version_id -> product_detail_versions.id` (self reference, nullable).
- `created_by`/`reviewed_by` -> shared user identity PB-02/PB-30 sesuai architecture.

**Constraint dan business rule:**
1. Unique `(product_id, version_number, data_mode)`.
2. Hanya ada satu versi `PUBLISHED` yang berlaku pada satu waktu untuk kombinasi product dan data_mode, kecuali model temporal disetujui berbeda.
3. `PUBLISHED` mensyaratkan reviewer, `reviewed_at`, `published_at`, dan minimal satu `product_detail_source_refs` yang valid untuk setiap field non-null.
4. `bank_custodian_name` dan `product_risk_label` boleh NULL; tidak boleh diberi placeholder text yang kemudian dianggap fakta.
5. `product_risk_label` harus berasal dari klasifikasi yang dinyatakan sumber; `risk_label_scheme` harus null jika sumber tidak menyebut skema.
6. Perubahan terhadap versi published menghasilkan versi baru, bukan overwrite diam-diam.
7. `valid_until > valid_from` bila kedua nilai diisi.
8. `data_mode=DEMO` tidak boleh dibaca dari LIVE request.
9. Product ID tidak boleh diubah saat nama produk dikoreksi.
10. Source conflict harus ditangani melalui review/precedence rule, bukan last-write-wins tanpa evidence.

### 5.2 `product_detail_source_refs` — Provenance Field-Level

**Tujuan:** Menghubungkan nilai spesifik dalam `product_detail_versions` dengan sumber yang menjadi buktinya. Record ini menyimpan typed reference ke source owner, bukan menyalin dokumen atau source record.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas source reference. |
| `product_detail_version_id` | UUID | NOT NULL, FK `product_detail_versions.id` | Versi detail yang dibuktikan. |
| `field_code` | VARCHAR(64) | NOT NULL | Contoh `BANK_CUSTODIAN_NAME`, `PRODUCT_RISK_LABEL`. |
| `source_owner_domain` | VARCHAR(24)/ENUM | NOT NULL | `PB22`, `PB24`, atau `APPROVED_EXTERNAL` sesuai allowlist. |
| `source_record_type` | VARCHAR(48) | NOT NULL | Contoh `FFS_SOURCE_DOCUMENT`, `FFS_METRIC_VALUE`, `PRODUCT_DATA_SOURCE`, `OFFICIAL_SOURCE_REFERENCE`. |
| `source_record_id` | UUID/VARCHAR(200) | NOT NULL | ID record pada domain owner; polymorphic reference, divalidasi service layer. |
| `source_document_page` | VARCHAR(32) | NULL | Nomor halaman/section bila relevan. |
| `source_url_snapshot` | TEXT | NULL | URL canonical source untuk transparansi; hanya URL allowlisted/HTTPS, bukan secret/signed private URL. |
| `source_label` | VARCHAR(200) | NOT NULL | Nama sumber yang dapat ditampilkan ke pengguna. |
| `data_as_of` | DATE/TIMESTAMPTZ | NULL | Tanggal keadaan data sebagaimana dinyatakan sumber. |
| `retrieved_at` | TIMESTAMPTZ | NOT NULL | Waktu source evidence diterima/diperiksa oleh sistem. |
| `verified_at` | TIMESTAMPTZ | NULL | Waktu bukti diverifikasi. |
| `verification_status` | VARCHAR(24)/ENUM | NOT NULL | `PENDING`, `VERIFIED`, `REJECTED`, `EXPIRED`, `REVOKED`. |
| `is_primary` | BOOLEAN | NOT NULL, DEFAULT false | Penanda sumber utama untuk field tersebut; harus ada aturan unique untuk satu primary verified per versi/field. |
| `notes` | TEXT | NULL | Catatan review terbatas, tidak berisi credentials/PII tak perlu. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Server-generated UTC. |

**Primary Key:** `id`.

**Foreign Key:**
- `product_detail_version_id -> product_detail_versions.id`, ON DELETE RESTRICT untuk versi published.
- `source_record_id` adalah typed polymorphic reference ke owner domain PB-22/PB-24/approved external; validasi existence, ownership, product ID, environment, dan access policy dilakukan service integration. Jangan membuat tabel dokumen atau sumber duplikat.

**Constraint dan business rule:**
1. Field code hanya dari allowlist `BANK_CUSTODIAN_NAME`, `PRODUCT_RISK_LABEL` pada baseline.
2. Setiap non-null field pada versi published wajib memiliki minimal satu source ref dengan `verification_status=VERIFIED`.
3. Hanya satu primary source aktif per `(product_detail_version_id, field_code)` kecuali multi-source reconciliation rule ditetapkan.
4. `source_owner_domain` dan `source_record_type` harus sesuai kombinasi yang diizinkan.
5. Source ref product ID harus cocok dengan product ID versi metadata.
6. `data_as_of`, `retrieved_at`, dan `verified_at` merupakan waktu yang berbeda; tidak boleh saling diisi hanya demi melengkapi field.
7. URL harus di-allowlist, HTTPS, dan divalidasi; tidak boleh melakukan arbitrary fetch atau SSRF.
8. Source references yang expired/revoked tidak boleh mendukung field `PUBLISHED` tanpa replacement/decision review.
9. Source reference merupakan evidence pointer, bukan penyimpanan isi file/binary.

## 6. Relational Overview

```text
PB-24 (existing)
mutual_fund_products (canonical product_id)
        | 1
        |---------------------------+
        |                           |
        v                           v
product_detail_versions (PB-25)   PB-22 ffs_snapshots / ffs_metric_values
        |                           | \
        | 1                         |  \-- ffs_source_documents (PDF reference)
        |                           |
        | N                         |
        v                           |
product_detail_source_refs --------+
        |
        +--> typed source ref to PB-22 document/metric
        +--> typed source ref to PB-24 product_data_sources

PB-23: fund_nav_observations + ffs_analysis_runs/results (read-only)
PB-27: product–APERD availability/minimum/fee/terms (read-only)
PB-30: RBAC, reviewer, approval, audit, data policy
```

### Kardinalitas dan relasi

| Relasi | Kardinalitas | Keterangan |
|---|---|---|
| PB-24 `mutual_fund_products` -> PB-25 `product_detail_versions` | 1 : N | Satu product dapat memiliki beberapa versi metadata detail. |
| PB-25 `product_detail_versions` -> `product_detail_source_refs` | 1 : N | Satu versi memiliki satu atau lebih provenance refs; field non-null butuh verified reference. |
| PB-24 `mutual_fund_products` -> PB-22 `ffs_snapshots` | 1 : N (cross-domain) | Satu product dapat memiliki beberapa FFS snapshots. PB-25 tidak memiliki tabel snapshot. |
| PB-22 `ffs_snapshots` -> PB-22 metric/allocation/holdings | 1 : N | PB-25 membaca satu snapshot context; tidak menyalin child data. |
| PB-24 `mutual_fund_products` -> PB-23 NAV/analysis | 1 : N (cross-domain) | PB-25 reads by canonical product ID. |
| PB-24 `mutual_fund_products` -> PB-27 availability mapping | 1 : N (cross-domain) | Minimum/fee/availability berbeda per APERD. |

## 7. Data Source, Freshness, dan Precedence

### 7.1 Ownership per field/group

| Data yang tampil | Owner/source of truth | Tindakan PB-25 |
|---|---|---|
| Product name, category, MI | PB-24 | Read-only; canonical identity. |
| Bank Kustodian | PB-22 jika tercantum di FFS; PB-25 metadata fallback hanya bila tidak ada field PB-22 dan source approved | Tampilkan sumber aktif; conflict wajib review. |
| Product-level risk label | PB-22/official approved source; PB-25 metadata fallback bila field belum tersedia | Tampilkan label sumber, bukan skor user. |
| NAB/NAB per unit, AUM, Expense Ratio, benchmark | PB-22 published metric snapshot | Read-only; one snapshot context. |
| Asset Allocation, Top Holdings | PB-22 | Read-only; source snapshot ID sama. |
| Historical performance / risk metrics | PB-23 | Read-only; show formula/period/data end. |
| FFS documents | PB-22 | Document ID and secure resolver only. |
| APERD availability/minimum/fees/terms | PB-27 | Read-only; per APERD. |
| Source update/freshness | Each data owner | Preserve timestamps and owner freshness state. |
| Demo label/environment | Platform and source owner | Enforce environment isolation. |

### 7.2 Precedence untuk field yang beririsan

1. Jika PB-22 memiliki field published/verified dalam snapshot yang dipilih dan field itu didefinisikan sebagai source of truth, gunakan PB-22.
2. PB-25 metadata fallback hanya digunakan saat field tersebut memang tidak disediakan oleh PB-22 dan sumber field-level telah diverifikasi.
3. Jika PB-22 dan metadata PB-25 sama-sama menyediakan nilai yang berbeda, jangan memilih berdasarkan timestamp semata. Tandai conflict dan lakukan review oleh data owner.
4. PB-24 `product_data_sources` mendukung provenance master product/MI; tidak otomatis menjadi sumber nilai FFS yang lebih baru.
5. PB-27 menjadi satu-satunya sumber minimum pembelian dan biaya APERD-specific.
6. PB-23 menjadi satu-satunya sumber output analisis performance/risk; PB-25 tidak menghitung ulang.

### 7.3 Timestamp Envelope untuk Setiap Data Group

| Timestamp | Makna | Owner |
|---|---|---|
| `data_as_of` | Kapan fakta/angka menggambarkan kondisi produk. | PB-22/PB-23/PB-27 atau source detail |
| `retrieved_at` / `ingested_at` | Kapan sistem menerima data dari source. | Domain owner |
| `verified_at` | Kapan data/sumber diverifikasi. | Domain owner/reviewer |
| `published_at` | Kapan versi dipublikasikan kepada konsumen. | Domain owner |
| `last_updated_at` | Kapan metadata record berubah; bukan berarti fakta sumber berubah. | Domain owner |
| `freshness_status` | Status fresh/stale/outdated sesuai policy. | Domain owner/PB-30 policy |

Jangan menampilkan satu timestamp global bila nilai pada bagian detail memiliki tanggal data berbeda.

## 8. Integritas, Validation Rules, dan Data Quality

1. Setiap downstream response harus membawa canonical product ID yang sama; reject mismatch.
2. PB-24 identity/publication check dilakukan sebelum sumber lain dipanggil.
3. Snapshot FFS harus published, approved, environment match, and product match.
4. FFS components displayed as a group must refer to one snapshot ID.
5. NAV/AUM may have different as-of dates only when displayed as different source/data groups; never imply same date.
6. Performance must include period, date range, data coverage/quality, and formula version or methodology reference.
7. APERD Available requires PB-27 verified state and within freshness validity.
8. Missing is distinct from zero, not applicable, and unavailable due to service failure.
9. Null fields are not auto-filled with default numbers or generated labels.
10. Product-level risk label must not be equated with personal risk profile or suitability outcome.
11. Bank custodian/risk detail version published needs field provenance per non-null field.
12. Demo records must not be accessible in LIVE query path.
13. External URL allowlisting and document resolver must prevent SSRF/open redirect and object store leakage.
14. Source revocation/expiration triggers recalculation/review of dependent published detail version.
15. Source discrepancy is logged and suppresses disputed field until authoritative owner decision.
16. No user personal data needs to persist in the product detail metadata tables.

## 9. API/Service Contract yang Dibutuhkan

### 9.1 `GetProductDetail`

**Input:** product_id, environment (server context), locale, requested sections, optional response schema version.

**Output minimum:**
- Product identity from PB-24.
- Optional supplementary metadata version reference PB-25.
- FFS summary/snapshot reference and component groups PB-22.
- Performance metrics and period PB-23.
- Document references/resolver affordance PB-22.
- APERD availability and partner-specific minimum/fees PB-27.
- Per-group source/freshness/data-mode envelope.
- Disclosures and action eligibility.
- correlation_id, generated_at, partial status, schema version.

**Behavior:** validate PB-24 first; gather source groups with bounded timeouts; reject product/environment mismatch; return partial payload where safe; do not calculate upstream metrics.

### 9.2 `GetProductDetailMetadataVersion`

**Input:** product_id, environment, server-side date/time.

**Output:** latest applicable published metadata version and field values with source refs; null if no approved supplementary metadata exists.

### 9.3 `ListProductDetailDocuments`

PB-25 does not own this storage endpoint. Proxy/forward to PB-22 service with canonical product ID and current access context. PB-22 owns document status and authorization.

### 9.4 `ResolveProductDocument`

Forward `document_id` to PB-22 secure resolver. The response may be a short-lived resource URL/stream. Do not return object storage key or raw credentials.

### 9.5 `GetProductPerformance`

Forward product ID and allowed period key to PB-23. PB-23 returns status, data range, result metrics, formula/methodology, source/quality, and disclaimers. PB-25 only formats the result.

### 9.6 `GetProductAvailabilitySummary`

Forward product ID to PB-27. Return APERD ID/name, availability status, verified_at, data_as_of/retrieved_at, minimum purchase, applicable fee/terms, source, and action eligibility. No local boolean cache may override PB-27 verified status.

## 10. Indexing dan Query Performance

1. `product_detail_versions(product_id, data_mode, publication_status, valid_from, valid_until)` for latest applicable published metadata.
2. Unique `(product_id, version_number, data_mode)`.
3. `product_detail_source_refs(product_detail_version_id, field_code, verification_status)` for field evidence lookup.
4. Unique partial index ensuring a single primary verified source per `(product_detail_version_id, field_code)` where database supports partial index.
5. Index `source_owner_domain, source_record_type, source_record_id` for support and provenance lookup; polymorphic FK existence remains service validated.
6. Query PB-22 by `(product_id, snapshot_status, environment, data_as_of DESC)` through PB-22 contract; do not duplicate its indexes in PB-25.
7. Batch or parallel fetch domain groups; prevent N+1 requests.
8. Cache only by canonical product ID + environment + source version; TTL is defined per source owner.
9. Do not cache document signed URLs beyond their TTL.
10. Avoid a persistent detail aggregate table unless performance testing proves necessity and an ADR defines invalidation/rebuild semantics.

## 11. Security, Privacy, dan Audit

- Public product detail should not expose admin-only source notes, review comments, internal object storage keys, or reviewer personal data.
- Admin create/update/publish uses PB-30 RBAC; public client cannot change `data_mode`, `publication_status`, product ID, source owner, or verification status.
- Reviewer/actor identity must be resolved via shared identity and audit service; do not create local admin credentials.
- Every metadata create/update/review/publish/archive is audited in PB-30.
- Document resolver uses access authorization and short-lived delivery mechanism.
- No account passwords, OTP, session secret, bank credentials, investment transaction data, or unnecessary PII are stored.
- Do not forward user profile/risk answers to source providers from PB-25.

## 12. Data yang Tidak Boleh Disimpan di PB-25

1. Duplicate product name/category/MI master or APERD master.
2. Copies of FFS binary, FFS snapshot, normalized FFS metrics, allocations, and holdings.
3. Historical NAV series, performance calculations, risk metrics, formula outputs, DCA simulation outputs.
4. Product availability, minimum purchase, APERD-specific fees/terms as local source-of-truth records.
5. User risk answers, user suitability decisions, personal investment recommendations.
6. Bank/e-wallet credentials or any investment purchase funds/instructions.
7. Permanent signed document URL, private object storage key, secret, or credential.
8. Generic duplicated audit log and admin user table.
9. Placeholder metrics such as zero/estimated value for missing fields.
10. Sponsored/ranking score influencing fact presentation without explicit disclosure and independent business policy.

## 13. Migration dan Implementasi

1. Confirm canonical product schema and field names from DT-24 before migration.
2. Add `product_detail_versions` with logical/physical reference to `mutual_fund_products.id`.
3. Add `product_detail_source_refs` with FK to versions and typed references to PB-22/PB-24 source records.
4. Seed no fabricated Bank Custodian or risk label values. Use empty table until an approved source is curated.
5. Add publication workflow with draft/review/publish through PB-30 RBAC.
6. Add service-level validator requiring source ref for every non-null detail field.
7. Add integration adapters for PB-22, PB-23, and PB-27 using canonical product ID.
8. Add partial-response and stale-data test cases.
9. Do not migrate duplicated FFS/performance/availability values into PB-25.
10. Add an ADR if product detail cache/projection becomes necessary.

## 14. Database Testing Requirements

| Test ID | Skenario | Expected |
|---|---|---|
| DB25-01 | Create draft metadata with Bank Custodian | Record stored with product ID and DRAFT status. |
| DB25-02 | Publish non-null field without source ref | Publish rejected. |
| DB25-03 | Publish field with pending source ref | Publish rejected. |
| DB25-04 | Publish field with verified field-level source | Publish allowed after reviewer/RBAC validation. |
| DB25-05 | Duplicate version number for same product/mode | Unique constraint rejects. |
| DB25-06 | Two active published versions at same effective time | Unique temporal rule/service validation rejects. |
| DB25-07 | Source product ID differs from metadata product ID | Reference validation fails. |
| DB25-08 | Source ref expired/revoked | Field no longer eligible; review required. |
| DB25-09 | DEMO metadata requested under LIVE | Query returns no DEMO row. |
| DB25-10 | PB-22 provides Bank Custodian metric | PB-25 fallback metadata does not override without approved precedence. |
| DB25-11 | Conflicting Bank Custodian values across sources | Field suppressed/conflict raised until review. |
| DB25-12 | PB-23 performance output unavailable | No PB-25 performance record fabricated. |
| DB25-13 | Minimum purchase differs across APERDs | Values remain separate under PB-27 references. |
| DB25-14 | Product archived on PB-24 | Detail page is not publicly retrievable as active. |
| DB25-15 | Delete published metadata version | RESTRICT/soft archive; provenance remains traceable. |

## 15. Open Decisions / Assumptions

| ID | Item | Baseline | Required decision |
|---|---|---|---|
| DT25-OD-01 | Bank Kustodian ownership | PB-22 first; PB-25 fallback only if absent. | Confirm exact metric code / mapping in PB-22. |
| DT25-OD-02 | Product risk label source | Official/approved label only; no inferred classification. | Confirm label taxonomy and provenance. |
| DT25-OD-03 | FFS document owner | PB-22 source document repository and resolver. | Confirm contract and public/authorized access. |
| DT25-OD-04 | Historical performance method | PB-23. | Confirm return types, date range, annualization, methodology, and data coverage. |
| DT25-OD-05 | APERD minimum purchase | PB-27 per partner mapping. | Confirm exact source fields and freshness. |
| DT25-OD-06 | Freshness threshold | Each owner publishes policy; PB-30 governance. | Set threshold per field/frequency after source discovery. |
| DT25-OD-07 | Page cache | Non-persistent or external cache as derived data only. | Set TTL and invalidation after integration tests. |

## 16. Kesimpulan Database Requirement

- Keputusan **Perlu database**, tetapi hanya dua entitas PB-25 untuk metadata detail tambahan yang belum dimiliki domain lain dan field-level provenance.
- PB-24 tetap pemilik canonical product identity.
- PB-22 tetap pemilik dokumen FFS, snapshot, dan fakta FFS yang dinormalisasi.
- PB-23 tetap pemilik historical NAV dan hasil perhitungan performance/risk.
- PB-27 tetap pemilik availability, minimum purchase, biaya, dan ketentuan per APERD.
- PB-25 bertindak sebagai detail aggregator/presentation layer; tidak membuat master atau data time-series duplikat.
- Seluruh perubahan wajib mengikuti central schema-first workflow dan audit PB-30.
