# DT-27: Database Requirement — Product & APERD Availability Mapping

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-27 |
| ID Product Backlog | PB-27 |
| Nama fitur | Product & APERD Availability Mapping |
| Urutan prioritas | 28 dari 30 |
| Prioritas | Must |
| Fase | Phase 3 untuk availability/integrasi dan kerja sama aktual; simulasi DEMO dapat Phase 1 |
| Keputusan | **Perlu — 4 entitas baru** |
| Entitas baru | `product_aperd_availability`, `product_aperd_terms_versions`, `product_aperd_verification_records`, `product_aperd_source_refs` |
| Existing master | `mutual_fund_products` (PB-24), APERD master (PB-30), `users`/RBAC/audit (platform/PB-30) |
| Source of truth | PB-27 untuk relasi availability produk–APERD, provider-specific terms version, verification history, dan source references |
| Dependency utama | PB-24, PB-25, PB-28, PB-29, PB-30; approved APERD source/partner agreements; central schema |
| Dokumen terkait | PRD §5.7–§5.8, §5.10, §6.1–§6.2, §7.6–§7.8, §8.3–§8.7; BR-36–BR-48, BR-54; US-27; UF-27; DT-24; DT-25; PB-28; PB-29; PB-30 |

## 2. Tujuan Database Requirement

Menentukan kebutuhan penyimpanan untuk pemetaan ketersediaan produk reksa dana pada tiap APERD, mengelola ketentuan minimum pembelian/biaya/provider terms secara berversi, menyimpan catatan verifikasi append-only, dan menjaga provenance sumber. Data harus memungkinkan consumer membedakan Available, Not Available, Pending Verification, dan Outdated/Needs Update berdasarkan evidence serta validity/freshness yang disetujui.

PB-27 menjadi source of truth untuk availability mapping dan provider-specific terms. PB-27 **tidak** menjadi source of truth untuk master product PB-24, master APERD PB-30, dokumen/FFS PB-22, detail produk umum PB-25, analisis PB-23, comparison presentation PB-28, atau referral/handoff PB-29.

Semua entitas ditambahkan pada satu central database/schema OrcaPedia melalui schema-first workflow (`db/schema.prisma` atau schema utama yang ditetapkan tim). Tidak membuat database atau master APERD baru per PB.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU database — empat entitas baru.** Availability merupakan relasi persisten many-to-many antara produk dan APERD, memiliki status lifecycle, bukti/verifikasi, ketentuan provider-specific, versi, tanggal berlaku, auditability, dan kebutuhan integrasi downstream. Menyimpan data hanya dalam JSON hard-coded atau frontend state tidak memenuhi kebutuhan historis dan integritas.

### 3.1 Entitas Baru

| No. | Entitas | Fungsi | Alasan |
|---:|---|---|---|
| 1 | `product_aperd_availability` | Header mapping satu pasangan canonical product–APERD–environment beserta effective status, current verification reference, validity, dan lifecycle. | Menjamin availability selalu dipetakan per pasangan; satu produk dapat punya banyak APERD dan sebaliknya. |
| 2 | `product_aperd_terms_versions` | Versi ketentuan pembelian/layanan yang berlaku untuk satu pasangan, misalnya minimum pembelian awal/berikutnya, biaya, metode pembayaran, dan terms notes. | Terms berbeda per APERD dan berubah dari waktu ke waktu; versi lama perlu dipertahankan. |
| 3 | `product_aperd_verification_records` | Append-only record untuk setiap pemeriksaan/refresh/approval, hasil, status sebelum/sesudah, waktu, verifier, dan reason. | Menyediakan audit trail dan membuktikan status Available berasal dari proses verifikasi. |
| 4 | `product_aperd_source_refs` | Metadata provenance/evidence: jenis sumber, nama, URL/reference aman, source date, retrieved-at, validity, hash/reference file, status sumber, serta kaitan ke mapping/verification/terms. | Setiap status/terms perlu dapat ditelusuri ke sumber; dokumen binary tidak disimpan langsung di relational DB. |

### 3.2 Entitas Existing yang Digunakan Kembali

| Entitas/Domain | Owner | Perlakuan PB-27 |
|---|---|---|
| `mutual_fund_products` | PB-24 | Reuse canonical `product_id`; read-only. |
| Investment manager master | PB-24 | Tidak membuat ulang MI; hanya menjadi identitas produk melalui PB-24. |
| APERD/partner master | PB-30 | Reuse canonical `aperd_id`, nama, status, identitas/legal metadata, dan partner state; tidak membuat `aperds` duplicate table. |
| `users` / identity | PB-02/platform | Reference actor `created_by`, `verified_by`, `approved_by` melalui shared user identity. |
| RBAC/permission | PB-30 | Reuse untuk create/edit/verify/publish/archive. |
| Generic audit log/outbox | PB-30/platform | Reuse; PB-27 emits domain events and actor/action metadata. |
| Product FFS/source documents | PB-22 | Reuse only if source evidence is an authorized FFS/document reference; PB-27 does not copy FFS. |
| Product detail | PB-25 | PB-25 reads published APERD availability; no duplication. |
| Referral code/deep link/consent/handoff | PB-29 | PB-27 only supplies availability eligibility/reference. |

### 3.3 Entitas yang Tidak Dibuat pada Baseline

- Tidak membuat `aperds`/`aperd_master` karena master APERD merupakan bagian administrasi/partner master PB-30.
- Tidak membuat `mutual_fund_products`, `investment_managers`, atau shadow product catalogue; gunakan PB-24.
- Tidak membuat `product_aperd_referrals`, `referral_codes`, `handoff_events`, atau conversion table; owner PB-29.
- Tidak membuat `multi_aperd_comparison_results`; PB-28 mengelola experience/comparison logic dan dapat menghitung output saat request.
- Tidak membuat tabel transaksi reksa dana, subscription/redemption, investor account, RDN, settlement, atau custody.
- Tidak membuat payment method catalogue Orca; PB-18 adalah payment method untuk layanan OrcaPedia, bukan metode pembayaran investasi di APERD.
- Tidak menyalin dokumen PDF/image binary ke DB; gunakan secure object storage or approved document reference.
- Tidak membuat generic RBAC, user, audit, compliance policy, atau consent table duplikat; gunakan PB-02/PB-30/shared platform.
- Tidak membuat persistent public comparison ranking table pada baseline; PB-28 dapat mengorkestrasi response dari PB-27.
- Tidak membuat scraper/import scheduler/partner API credential table sebelum integrasi, kontrak, security model, dan deployment disetujui. Integration config memakai platform secret/config management PB-30.

## 4. Data yang Dibutuhkan Fitur

### 4.1 Canonical Product dan APERD Context (Read-only)

| Data | Tipe/kontrak | Source of truth | Validasi |
|---|---|---|---|
| `product_id` | UUID | PB-24 `mutual_fund_products.id` | Wajib canonical ID; product harus visible/published untuk public publication. |
| Product name/category | VARCHAR/ENUM | PB-24 | Display/read-only; tidak membuat produk dari free text. |
| Product catalogue status | ENUM/VARCHAR | PB-24 | Archived/inactive product tidak dapat menjadi pilihan publik/handoff. |
| `aperd_id` | UUID | APERD master PB-30 | Wajib canonical ID dari master; bukan free text. |
| APERD display name/status | VARCHAR/ENUM | PB-30 | Master harus aktif/eligible menurut partner policy. |
| `environment` / `data_mode` | ENUM/VARCHAR | Trusted platform context | `DEMO` dan `LIVE` terisolasi; client tidak boleh menentukan sendiri. |

### 4.2 Availability Evidence dan Verification

| Data | Tipe/kontrak | Validasi/Aturan |
|---|---|---|
| `availability_status` | Enum/string | `PENDING_VERIFICATION`, `AVAILABLE`, `NOT_AVAILABLE`, `OUTDATED_NEEDS_UPDATE`; controlled transition. |
| Source type/name/reference | Enum + text/reference | Allowlist source type; source harus dapat ditelusuri dan boleh digunakan. |
| `data_as_of` | DATE/TIMESTAMPTZ nullable | Kapan informasi sumber berlaku/dirujuk; tidak sama dengan waktu retrieval. |
| `retrieved_at` | TIMESTAMPTZ | Server timestamp ketika sumber diterima. |
| `verified_at` | TIMESTAMPTZ nullable | Waktu pemeriksaan berhasil/ditandatangani reviewer. |
| `valid_until` | TIMESTAMPTZ nullable | Expiry hasil verifikasi sesuai approved freshness policy. |
| `verification_method` | ENUM/string | Manual document, partner confirmation, approved API/feed, atau method allowlisted lain. |
| `verified_by` | UUID nullable | Actor identity dari PB-02/PB-30, atau service principal yang disetujui. |
| Evidence hash/reference | VARCHAR/JSON refs | Integrity/provenance; no large binary in relational DB. |
| Verification reason/result | Controlled code + text | Dapat menjelaskan Available/Not Available/Pending/Conflict/Failed. |

### 4.3 Provider-specific Terms

| Field | Tipe/kontrak | Validasi/Aturan |
|---|---|---|
| Minimum initial purchase | DECIMAL(20,4) nullable | Nilai hanya jika source menyebut; currency dan basis wajib bila nilai terisi. |
| Minimum subsequent purchase | DECIMAL(20,4) nullable | Dapat berbeda dari initial minimum; jangan salin asumsi. |
| Currency | CHAR(3) nullable | ISO currency code sesuai central schema; wajib untuk nominal monetary. |
| Fee components | Structured rows/JSON schema-controlled | Fee kind, amount/rate, unit, basis, effective period, source ref; field allowlist. |
| Payment methods | JSON/normalized enum list | APERD methods only; not Orca service checkout methods. |
| Other terms | TEXT/JSON schema-controlled | Hanya informasi relevan dan berasal dari sumber; no free-form financial promises. |
| Field status | Enum/code | `PROVIDED`, `NOT_PROVIDED`, `NOT_APPLICABLE`, `PENDING_VERIFICATION`, `CONFLICT_REVIEW`. |
| Effective period | TIMESTAMPTZ pair | Validity start/end; no overlapping active published versions per pair/field policy. |

### 4.4 Data Output (API View; bukan tabel tambahan)

| Output | Field penting |
|---|---|
| `product_reference` | product_id, product_name, category_code |
| `aperd_reference` | aperd_id, display_name, partner_status |
| `availability` | mapping_id, effective_status, status_label, verified_at, valid_until, freshness_status |
| `terms` | terms_version_id, minimums, fees, payment_methods, field status, effective dates |
| `provenance` | source_ref_id, source_type/name, approved visible reference, data_as_of, retrieved_at, verified_at |
| `environment` | DEMO/LIVE flag matching request context |
| `eligibility` | `available_for_display`, `eligible_for_comparison`, `eligible_for_handoff_check` with reason codes; not personal suitability |

## 5. Rincian Entitas Baru

### 5.1 `product_aperd_availability` — Header Mapping Product–APERD

**Tujuan:** Menyimpan satu mapping logis untuk satu pasangan product–APERD pada satu data mode/environment. Tabel ini menjadi current state/read model availability, sedangkan setiap pemeriksaan/status transition disimpan terpisah pada verification records.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas mapping. |
| `product_id` | UUID | NOT NULL, FK ke `mutual_fund_products.id` PB-24 | Canonical product ID; tidak boleh diganti. |
| `aperd_id` | UUID | NOT NULL, logical/physical FK ke APERD master PB-30 | Canonical APERD ID. |
| `environment` | VARCHAR(16)/ENUM | NOT NULL | `DEMO` atau `LIVE`/sesuai central environment contract. |
| `data_mode` | VARCHAR(16)/ENUM | NOT NULL | Data mode trusted, tidak diisi client. |
| `availability_status` | VARCHAR(32)/ENUM | NOT NULL | Baseline: `PENDING_VERIFICATION`, `AVAILABLE`, `NOT_AVAILABLE`, `OUTDATED_NEEDS_UPDATE`. |
| `current_verification_id` | UUID | NULL, FK/logical ref ke `product_aperd_verification_records.id` | Verification record yang mendukung current state. |
| `current_terms_version_id` | UUID | NULL, FK/logical ref ke `product_aperd_terms_versions.id` | Versi terms yang menjadi current published. |
| `last_verified_at` | TIMESTAMPTZ | NULL | Ringkasan waktu verifikasi terbaru yang berhasil. |
| `valid_until` | TIMESTAMPTZ | NULL | Expiry status availability; null berarti belum ada validity yang dapat dipakai untuk public Available kecuali policy menetapkan aturan eksplisit lain. |
| `next_review_at` | TIMESTAMPTZ | NULL | Target refresh/review berikutnya. |
| `publication_status` | VARCHAR(24)/ENUM | NOT NULL | `DRAFT`, `PENDING_REVIEW`, `PUBLISHED`, `SUSPENDED`, `ARCHIVED`. |
| `environment_key` | VARCHAR(64) | NOT NULL | Optional partition/tenant key jika diperlukan central schema. |
| `created_by` | UUID | NULL, shared actor reference | User/service principal pembuat. |
| `updated_by` | UUID | NULL, shared actor reference | User/service principal terakhir mengubah draft/current config. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Server generated UTC. |
| `updated_at` | TIMESTAMPTZ | NOT NULL | Server generated UTC. |

**Primary Key:** `id`.

**Foreign Key:**
- `product_id -> mutual_fund_products.id` (PB-24).
- `aperd_id -> APERD master ID` (PB-30; physical FK bila central DB/schema memungkinkan).
- `current_verification_id -> product_aperd_verification_records.id` (circular FK may be deferred/implemented after table creation).
- `current_terms_version_id -> product_aperd_terms_versions.id` (same central schema).

**Unique Constraint:** `UNIQUE(product_id, aperd_id, environment)` atau kombinasi central tenant/environment key yang disepakati; satu pair tidak boleh mempunyai duplicate active header record.

**Index yang disarankan:**
- `(product_id, availability_status, publication_status, environment)` untuk product detail.
- `(aperd_id, availability_status, publication_status, environment)` untuk provider view.
- `(valid_until, availability_status)` untuk stale detection.
- `(next_review_at, publication_status)` untuk refresh queue.

**Business constraints:**
1. Satu mapping record mewakili satu product–APERD pair per environment.
2. Mapping baru selalu `PENDING_VERIFICATION` dan tidak otomatis `AVAILABLE`.
3. `AVAILABLE` membutuhkan reference verification valid, `last_verified_at`, dan validity/freshness yang memenuhi policy.
4. `NOT_AVAILABLE` membutuhkan evidence verified yang secara eksplisit menyatakan tidak tersedia.
5. Source failure/no response tidak boleh menghasilkan `NOT_AVAILABLE`.
6. Product/APerD master archive/nonactive menyebabkan public visibility/hand-off eligibility diblokir sesuai status owner.
7. `valid_until` terlewati menyebabkan effective state Outdated/Needs Update; read service wajib mengevaluasi expiry walaupun scheduler terlambat.
8. Tidak menghapus mapping fisik yang pernah dipublikasikan; archive/suspend retains history.
9. DEMO tidak pernah dipakai untuk menyatakan LIVE availability.

### 5.2 `product_aperd_terms_versions` — Versi Terms Pembelian dan Layanan

**Tujuan:** Menyimpan ketentuan yang berlaku pada produk tertentu di APERD tertentu. Terms bersifat versioned karena minimum pembelian, fee, metode pembayaran, atau kebijakan provider dapat berubah tanpa mengubah identitas mapping.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas versi terms. |
| `availability_id` | UUID | NOT NULL, FK ke `product_aperd_availability.id` | Pair product–APERD pemilik terms. |
| `version_number` | INTEGER | NOT NULL, >=1 | Versi meningkat per availability pair. |
| `initial_minimum_amount` | DECIMAL(20,4) | NULL | Minimum initial purchase jika tersedia. |
| `subsequent_minimum_amount` | DECIMAL(20,4) | NULL | Minimum subsequent purchase jika tersedia. |
| `currency_code` | CHAR(3) | NULL | Wajib jika amount monetary diisi. |
| `minimum_terms_status` | VARCHAR(24)/ENUM | NOT NULL | `PROVIDED`, `NOT_PROVIDED`, `NOT_APPLICABLE`, `PENDING_VERIFICATION`, `CONFLICT_REVIEW`. |
| `fee_components` | JSONB/schema-controlled | NULL | Daftar komponen fee: fee_code, fee_type, amount/rate, currency, basis, description. Validasi server-side terhadap schema/allow-list. |
| `fee_terms_status` | VARCHAR(24)/ENUM | NOT NULL | Status kelengkapan/verifikasi fee terpisah dari availability. |
| `aperd_payment_methods` | JSONB/ENUM[] | NULL | Metode yang diizinkan sumber APERD; bukan daftar metode checkout Orca. |
| `payment_methods_status` | VARCHAR(24)/ENUM | NOT NULL | Status penyediaan field methods. |
| `terms_notes` | TEXT | NULL | Ringkasan ketentuan yang sumbernya jelas; bukan tempat memasukkan asumsi. |
| `source_ref_id` | UUID | NULL, FK/logical ref ke source refs | Source utama versi terms; field-level references dapat ditambah bila diperlukan. |
| `terms_fingerprint` | VARCHAR(128) | NOT NULL | Hash dari normalized terms untuk idempotency/change detection. |
| `publication_status` | VARCHAR(24)/ENUM | NOT NULL | `DRAFT`, `PENDING_REVIEW`, `PUBLISHED`, `REJECTED`, `SUPERSEDED`, `ARCHIVED`. |
| `valid_from` | TIMESTAMPTZ | NULL | Awal periode berlaku. |
| `valid_until` | TIMESTAMPTZ | NULL | Akhir periode berlaku. |
| `data_as_of` | TIMESTAMPTZ/DATE | NULL | Tanggal fakta terms menurut source. |
| `retrieved_at` | TIMESTAMPTZ | NOT NULL | Server timestamp penerimaan data. |
| `verified_at` | TIMESTAMPTZ | NULL | Timestamp review/verification. |
| `created_by` | UUID | NULL | Shared user/service actor. |
| `reviewed_by` | UUID | NULL | Shared reviewer identity. |
| `published_at` | TIMESTAMPTZ | NULL | Set oleh server saat publish. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Server timestamp. |
| `updated_at` | TIMESTAMPTZ | NOT NULL | Server timestamp selama draft. |

**Primary Key:** `id`.

**Foreign Key:** `availability_id -> product_aperd_availability.id`; `source_ref_id -> product_aperd_source_refs.id` (deferred/circular if source reference points to terms); actor refs ke shared identity.

**Unique Constraint:** `UNIQUE(availability_id, version_number)` dan `UNIQUE(availability_id, terms_fingerprint, publication_status)` atau idempotency strategy setara untuk import duplicate.

**Index yang disarankan:** `(availability_id, publication_status, valid_from, valid_until)`; `(retrieved_at DESC)`; `(valid_until, publication_status)`.

**Business constraints:**
1. Terms milik satu pasangan product–APERD saja; tidak boleh dipakai ulang sebagai terms universal provider lain.
2. Amount harus `>= 0`; currency wajib bila monetary amount diisi; nominal unknown harus NULL + status `NOT_PROVIDED`, bukan 0.
3. Fee component harus memiliki basis jelas (misalnya nominal tetap atau persentase atas basis tertentu); nilai tanpa unit/basis ditolak.
4. Effective date tidak boleh invalid; overlapping published versions diselesaikan oleh policy temporal.
5. Published version immutable; perubahan membuat version baru.
6. Terms validity/freshness dievaluasi terpisah dari availability validity.
7. Payment methods adalah metode yang disediakan APERD untuk pembelian produk investasi; bukan metode pembayaran subscription OrcaPedia.
8. Source conflict tidak boleh diselesaikan dengan last-write-wins tanpa review.
9. Data DEMO tidak dapat menjadi terms LIVE.

**Catatan normalisasi fee:** Jika fee components berkembang menjadi query/filter multidimensional, array JSONB perlu dievaluasi untuk dipecah menjadi child table `product_aperd_fee_components` melalui ADR. Baseline memakai schema-controlled structure supaya tidak membuat tabel tambahan tanpa kebutuhan query yang telah disepakati.

### 5.3 `product_aperd_verification_records` — Histori Verifikasi Append-only

**Tujuan:** Menyimpan setiap pemeriksaan availability dan terms serta status transition. Record ini menjadi evidence trail dari status current pada header mapping.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas pemeriksaan. |
| `availability_id` | UUID | NOT NULL, FK ke mapping | Pair yang diperiksa. |
| `verification_sequence` | INTEGER | NOT NULL, >=1 | Nomor urut pemeriksaan per mapping. |
| `verification_type` | VARCHAR(32)/ENUM | NOT NULL | `INITIAL`, `RECHECK`, `SCHEDULED_REFRESH`, `SOURCE_CHANGE`, `TERMS_REVIEW`, `MANUAL_CORRECTION`. |
| `verification_method` | VARCHAR(32)/ENUM | NOT NULL | `OFFICIAL_API`, `PARTNER_FEED`, `OFFICIAL_DOCUMENT`, `PARTNER_CONFIRMATION`, `MANUAL_REVIEW`, sesuai allowlist. |
| `previous_status` | VARCHAR(32)/ENUM | NULL | Effective status sebelum pemeriksaan. |
| `result_status` | VARCHAR(32)/ENUM | NOT NULL | Status hasil pemeriksaan yang diusulkan/disahkan. |
| `verification_result` | VARCHAR(32)/ENUM | NOT NULL | `CONFIRMED_AVAILABLE`, `CONFIRMED_NOT_AVAILABLE`, `INCONCLUSIVE`, `FAILED`, `CONFLICT`, `APPROVED`, `REJECTED`. |
| `reason_code` | VARCHAR(64) | NULL | Controlled reason. |
| `review_notes` | TEXT | NULL | Catatan reviewer tanpa secret atau data personal yang tidak perlu. |
| `primary_source_ref_id` | UUID | NULL, FK/logical ref | Source utama pemeriksaan. |
| `data_as_of` | TIMESTAMPTZ/DATE | NULL | Waktu/tanggal fakta source. |
| `retrieved_at` | TIMESTAMPTZ | NOT NULL | Server timestamp source diterima. |
| `verified_at` | TIMESTAMPTZ | NULL | Waktu verifikasi selesai. |
| `valid_until` | TIMESTAMPTZ | NULL | Hasil verifikasi berlaku sampai waktu ini bila ditetapkan. |
| `verified_by` | UUID | NULL | Reviewer/service principal shared identity. |
| `approved_by` | UUID | NULL | Approver terpisah bila policy mensyaratkan. |
| `approval_status` | VARCHAR(24)/ENUM | NOT NULL | `NOT_REQUIRED`, `PENDING`, `APPROVED`, `REJECTED`. |
| `idempotency_key` | VARCHAR(128) | NULL | Unique per source/event context untuk mencegah duplicate processing. |
| `correlation_id` | UUID/VARCHAR | NULL | Trace request/import end-to-end. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Server timestamp; record append-only. |

**Primary Key:** `id`.

**Foreign Key:** `availability_id -> product_aperd_availability.id`; `primary_source_ref_id -> product_aperd_source_refs.id`; `verified_by`/`approved_by` ke shared identity/service principal.

**Unique Constraint:** `UNIQUE(availability_id, verification_sequence)`; partial unique `(idempotency_key)` ketika non-null sesuai database.

**Index yang disarankan:** `(availability_id, verified_at DESC)`; `(result_status, created_at DESC)`; `(approval_status, created_at)`; `(correlation_id)`.

**Business constraints:**
1. Verification record bersifat append-only; tidak boleh delete/update result fields setelah commit kecuali retention/security policy yang terdokumentasi mewajibkan masking tertentu.
2. Hasil `FAILED` atau `INCONCLUSIVE` tidak dapat menjadi dasar `AVAILABLE`.
3. Approval/segregation mengikuti RBAC policy PB-30.
4. Mapping header diubah dalam transaksi yang sama dengan record verification dan audit/outbox event yang diwajibkan.
5. `verified_at` hanya diisi saat pemeriksaan konklusif berhasil; tidak sama dengan `created_at`.
6. Duplicate source event dengan idempotency key yang sama tidak membuat perubahan state berulang.

### 5.4 `product_aperd_source_refs` — Source/Provenance dan Evidence References

**Tujuan:** Menyimpan metadata sumber untuk availability/terms/verifikasi. Tabel menyimpan pointer dan metadata, bukan binary source file atau credential.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas source reference. |
| `availability_id` | UUID | NOT NULL, FK ke mapping | Pair product–APERD yang didukung source. |
| `source_type` | VARCHAR(32)/ENUM | NOT NULL | `OFFICIAL_APERD_PAGE`, `OFFICIAL_APERD_DOCUMENT`, `PARTNER_CONFIRMATION`, `APPROVED_API`, `PARTNER_FEED`, `OTHER_APPROVED`. |
| `source_name` | VARCHAR(200) | NOT NULL | Nama dokumen/portal/feed/konfirmasi. |
| `source_url` | TEXT | NULL | HTTPS URL yang aman dan diizinkan; tidak auto-fetch arbitrary URL. |
| `source_reference` | VARCHAR(512) | NULL | ID dokumen/email/ticket/partner record; hindari menyimpan isi pesan personal yang tak perlu. |
| `object_storage_ref` | VARCHAR(512) | NULL | Pointer ke object storage controlled bila evidence disimpan internal. |
| `content_sha256` | CHAR(64) | NULL | Hash untuk integrity check bila file tersedia. |
| `field_coverage` | JSONB | NULL | Allowlist kode field yang didukung source, misalnya availability/minimum/fees/payment methods. |
| `data_as_of` | TIMESTAMPTZ/DATE | NULL | Waktu fakta sumber berlaku. |
| `retrieved_at` | TIMESTAMPTZ | NOT NULL | Waktu sistem menerima sumber. |
| `valid_until` | TIMESTAMPTZ | NULL | Masa berlaku/review due dari source/evidence bila ditetapkan. |
| `source_status` | VARCHAR(24)/ENUM | NOT NULL | `ACTIVE`, `EXPIRED`, `REVOKED`, `SUPERSEDED`, `REJECTED`. |
| `access_basis_ref` | VARCHAR(128) | NULL | Pointer kontrak/hak akses/data use policy PB-30; bukan isi rahasia. |
| `created_by` | UUID | NULL | Shared identity/service actor. |
| `reviewed_by` | UUID | NULL | Reviewer source reference. |
| `reviewed_at` | TIMESTAMPTZ | NULL | Waktu source review. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Server timestamp. |
| `updated_at` | TIMESTAMPTZ | NOT NULL | Server timestamp pada draft. |

**Primary Key:** `id`.

**Foreign Key:** `availability_id -> product_aperd_availability.id`; actor refs ke shared identity. Verification/terms menunjuk `source_ref_id` dengan typed logical reference/physical FK dalam central schema.

**Index yang disarankan:** `(availability_id, source_status, valid_until)`; `(content_sha256)` bila deduplication/file evidence lookup dibutuhkan; index pada source type dan retrieved date bila dipakai refresh queue.

**Business constraints:**
1. Minimal satu source reference aktif harus mendukung field/status yang dipublikasikan.
2. `source_url` tidak boleh mengandung credential/token dan harus lolos allowlist/URL validation.
3. Raw document disimpan pada object storage yang aman, bukan kolom relational.
4. Revoked/expired source tidak boleh mendukung status current `AVAILABLE` tanpa replacement/review decision.
5. `field_coverage` divalidasi dengan allowlist; client tidak bebas mendeklarasikan semua field.
6. Source ref tidak boleh berpindah ke pasangan product–APERD lain tanpa review/new record.
7. Evidence reference mempertahankan provenance; tidak mengklaim akses API/feed bila tidak benar-benar ada.

## 6. Relasi, FK, dan Kardinalitas

| Relasi | Kardinalitas | Aturan |
|---|---|---|
| PB-24 `mutual_fund_products` -> `product_aperd_availability` | 1 : N | Satu produk dapat tersedia pada banyak APERD; canonical ID dipakai. |
| PB-30 APERD master -> `product_aperd_availability` | 1 : N | Satu APERD dapat menyediakan banyak produk; master tidak diduplikasi. |
| `product_aperd_availability` -> `product_aperd_terms_versions` | 1 : N | Versi terms per pasangan; paling banyak satu active published version per effective window sesuai policy. |
| `product_aperd_availability` -> `product_aperd_verification_records` | 1 : N | Setiap pemeriksaan dan status transition disimpan. |
| `product_aperd_availability` -> `product_aperd_source_refs` | 1 : N | Satu pasangan memiliki beberapa bukti/sumber dan versi source. |
| `product_aperd_source_refs` -> verification records | 1 : N / logical | Satu source dapat dipakai pada beberapa pemeriksaan yang relevan; setiap pemeriksaan mengacu pada evidence yang digunakan. |
| `product_aperd_source_refs` -> terms versions | 1 : N / logical | Source yang sama dapat mendukung versi terms yang berbeda hanya bila evidence memang mencakup periode/field tersebut. |
| PB-27 -> PB-25/PB-28/PB-29 | Read contracts | Consumer membaca published state; tidak mengubah source owner. |

### 6.1 ERD Ringkas

```text
PB-24 mutual_fund_products (canonical product_id)      PB-30 APERD master (canonical aperd_id)
                   \                                            /
                    \                                          /
                     +------ product_aperd_availability -------+
                                      | 1
                    +-----------------+------------------+
                    |                 |                  |
                    v N               v N                v N
      product_aperd_terms_versions  verification_records  source_refs
                    |                 |                  |
                    +-----------------+------------------+
                           typed source references

PB-25 Product Detail      <- published availability + terms
PB-28 Multi-APERD Compare  <- batch availability + terms per APERD
PB-29 Referral/Handoff    <- availability eligibility only; referral data owned by PB-29
PB-30                     <- RBAC, approval, audit, source/legal governance
```

**Catatan central schema:** logical FK pada tabel milik PB-30 harus dipetakan pada nama model/field canonical setelah master schema PB-30 direview. Jangan membuat tabel `aperds` baru hanya untuk menghindari dependency; gunakan relation ke APERD master yang sudah ada atau disepakati pada central schema.

## 7. Effective Status dan Lifecycle Logic

### 7.1 Aturan Effective Availability

1. Query harus mencocokkan product ID, APERD ID, environment, data mode, publication visibility, dan status master owner.
2. Mapping tanpa current verification record/source valid tidak dapat `AVAILABLE`.
3. Jika approval policy membutuhkan reviewer, verification record tanpa approval tidak efektif.
4. Jika `valid_until <= now` atau source yang menjadi dasar sudah expired/revoked, status efektif menjadi `OUTDATED_NEEDS_UPDATE` atau disembunyikan sesuai policy; jangan melayani sebagai current Available.
5. `NOT_AVAILABLE` harus didukung evidence yang konklusif. `PENDING_VERIFICATION` bukan Not Available.
6. Status pada header merupakan current projection. Verification records adalah history; read-service tetap melakukan check expiry untuk mencegah scheduler delay menyebabkan stale Available.
7. Status terms dievaluasi terpisah. Availability dapat `AVAILABLE` sementara minimum/fee masih `NOT_PROVIDED` atau terms version `OUTDATED`.
8. APERD inactive/product archived/compliance gate blocked membuat public/handoff eligibility false meskipun history status pernah Available.

### 7.2 Source Freshness

`data_as_of`, `retrieved_at`, `verified_at`, `valid_until`, dan `updated_at` harus berbeda makna. `updated_at` DB tidak membuktikan data eksternal baru diverifikasi. Freshness threshold ditentukan per provider/source/field dan disetujui PB-30/PO; PRD tidak menetapkan satu TTL global.

### 7.3 Terms Field Nullability

- Numeric value `NULL` + status `NOT_PROVIDED`: sumber tidak mencantumkan nilai.
- Numeric value `0`: hanya dipakai jika sumber secara eksplisit menyatakan nilai nol.
- `NOT_APPLICABLE`: field memang tidak relevan dan reviewer/kontrak data menyatakannya.
- `PENDING_VERIFICATION`: data telah diperoleh tetapi belum disahkan.
- `CONFLICT_REVIEW`: sumber tidak sejalan; field tidak boleh disajikan sebagai fakta final.

## 8. Ownership, Source, dan Data yang Tidak Boleh Disimpan

| Data | Source of truth | Perlakuan PB-27 |
|---|---|---|
| Canonical product/name/category/MI | PB-24 | Read-only reference. |
| APERD identity/status/legal master | PB-30 | Read-only reference; no duplicate master. |
| Product–APERD availability | PB-27 | Owned, versioned status/history. |
| Minimum purchase/fee/payment terms by APERD | APERD official source/partner evidence | Owned as provider-specific versioned terms. |
| Availability verification and evidence metadata | PB-27 | Owned; append-only record and typed refs. |
| FFS documents and product metrics | PB-22 | Reference only if a permitted source; no duplicate. |
| Product detail orchestration | PB-25 | Consumer. |
| Multi-APERD comparison result/UI | PB-28 | Consumer; PB-27 no ranking. |
| Referral code, deep link, consent, conversion event | PB-29 | Not owned by PB-27. |
| RBAC/audit/legal policy and partner approval | PB-30 | Reuse central service; no duplicate. |

**Data yang tidak boleh disimpan dalam PB-27:**
1. User password, OTP, login token, bank/e-wallet credential, payment secret, APERD user password, PIN, or API secret in plaintext.
2. Investor KYC/SID, account number/rekening investasi, portfolio holdings at user level, or transactions.
3. Purchase/subscription/redemption order details and settlement records.
4. Duplicate product/MI/APerD masters, FFS binary, normalized FFS snapshots, or historic NAV series.
5. Referral code/deep link ownership, user consent record, or conversion tracking data except typed reference to PB-29 where needed.
6. Unlicensed/unauthorized data source content, arbitrary scraped content, or confidential partner material outside approved access purpose.
7. Data estimates/inferred minimum purchases, fee percentages, availability, or fabricated source evidence.
8. Full private email/message threads or personal data not needed for verification; use evidence references and minimal review notes.
9. Object-storage credentials, API credentials, tokens, signed URL secrets, or unfiltered provider callback payloads.

## 9. API/Service Contract yang Dibutuhkan

### 9.1 `ListProductAperdAvailability`

**Input:** canonical `product_id`, trusted environment/data mode, optional status filter, cursor/page size, caller context.

**Output:** pair mapping ID, APERD ID/name/status, effective availability status, verification summary, source summary, `data_as_of`, `retrieved_at`, `verified_at`, `valid_until`, freshness, current terms version summary, DEMO label.

**Aturan:** no inferred APERD; Available requires verified/current source and partner/product eligibility.

### 9.2 `GetProductAperdTerms`

**Input:** availability mapping ID or product ID + APERD ID, trusted environment, requested terms schema version.

**Output:** current published terms version, minimum amounts/currency, fee components with basis/unit, APERD payment methods, field-level data states, effective dates, source/timestamps.

**Aturan:** fields with missing or conflicting data must be represented explicitly; no `NULL -> 0` conversion.

### 9.3 `CreateProductAperdMapping`

**Input:** product ID, APERD ID, environment from server context, source draft reference, actor/idempotency key.

**Output:** mapping ID, initial `PENDING_VERIFICATION`, duplicate check result, draft status.

**Aturan:** server-side RBAC; unique product/APerD pair; cannot create Available by client payload.

### 9.4 `SubmitProductAperdVerification`

**Input:** availability ID, verification method, source references, proposed result, data-as-of, validity and reviewer context.

**Output:** verification record ID, approval state, resulting effective status, reason code.

**Aturan:** evidence validation, approval workflow, append-only record, atomic update, idempotency.

### 9.5 `PublishProductAperdTermsVersion`

**Input:** availability ID, normalized terms payload, field status, source refs, effective dates, actor/reviewer.

**Output:** terms_version_id, version number, publication status, validation warnings/conflicts.

**Aturan:** field/unit/currency validation; immutable published version; conflict review.

### 9.6 `GetAvailabilityEligibilityForHandoff`

**Input:** product ID, APERD ID, environment, caller PB-29 and compliance policy context.

**Output:** eligible boolean, availability status, freshness status, partner active flag, compliance gate result/reference, reason codes.

**Aturan:** does not return referral code; PB-29 owns link/code, consent and actual handoff.

### 9.7 `RefreshProductAperdAvailability`

Internal/operator/scheduler only. Uses approved adapter/source, idempotency key, source authorization and retry policy. A failed refresh must not extend current validity or fabricate successful verification.

## 10. Constraint, Index, dan Query Performance

1. Unique `(product_id, aperd_id, environment)` pada mapping header.
2. FK/index `product_id` dan `aperd_id` untuk detail/product/provider query.
3. Index `(product_id, availability_status, publication_status, environment)` untuk PB-25.
4. Index `(aperd_id, availability_status, publication_status, environment)` untuk provider view/admin.
5. Index `(valid_until, availability_status)` dan `(next_review_at, publication_status)` untuk stale/refresh queue.
6. Unique `(availability_id, version_number)` untuk terms versions.
7. Index `(availability_id, publication_status, valid_from, valid_until)` untuk effective terms lookup.
8. Unique `(availability_id, verification_sequence)` dan partial unique idempotency key bila non-null.
9. Index `(availability_id, verified_at DESC)` untuk history.
10. Index `(availability_id, source_status, valid_until)` untuk source eligibility.
11. Include environment/data mode in query/unique policy; do not rely only on frontend filter.
12. Use cursor pagination for product/provider batch outputs; avoid unbounded joins to evidence records for public catalogue cards.
13. Store monetary values as Decimal with explicit currency; percentages/fees use explicit basis/unit and avoid floating point.
14. `fee_components` JSONB must use a schema version and validation; if querying individual fee dimensions becomes frequent, evaluate a dedicated child table via ADR.
15. Do not create generic indexes on large free-text review notes unless search requirements justify it.

## 11. Migration dan Seed Strategy

### Phase 1 — DEMO/Curated Simulation

- Create four new entities within central schema.
- Seed only controlled demo products/APERD pairs with `data_mode=DEMO` and visible DEMO label.
- Do not present seeded examples as current market facts.
- APERD demo fixtures should use clearly marked demo identities; no implied partnership.
- Create examples for Available, Not Available, Pending Verification, Outdated, partial terms and missing terms to test UI states.
- Verify consumer contract with PB-25/PB-28 using fixtures.

### Phase 2 — Controlled Partner Data Preparation

- Import/curate source references only after access rights and data ownership are documented.
- Agree terms schema, minimum/fee units, source timestamps, refresh cadence, and reviewer responsibilities.
- Test idempotent import, correction, source revocation, and stale handling.

### Phase 3 — LIVE Availability and Partner Integration

- Enable only APERD master/partner approved by PB-30.
- Add API/feed adapters only where technical access and agreement exist.
- Configure per-source freshness/validity; no universal TTL assumptions.
- Run shadow verification, compare provider responses/manual evidence, then publish after approval.
- Activate commercial referral/aggregation paths only after required legal/compliance/regulatory gate. PB-27 technical deployment alone is not authorization.

### Migration Rules

- Do not infer pairs by cross-joining all products and APERD masters.
- Do not migrate demo availability into LIVE.
- Duplicate pair candidates must be reconciled before unique constraint activation.
- Preserve historical verification evidence and terms version when importing legacy information.
- Source data without provenance remains Pending Verification; never bulk-mark Available.
- APERD master references must resolve to PB-30 canonical IDs.

## 12. Security, Privacy, dan Governance

- All admin mutations use PB-30 server-side RBAC; frontend hiding is not authorization.
- Reviewer/approval segregation follows configured PB-30 policy.
- Source URLs must be validated/allowlisted; avoid SSRF, open redirects, and arbitrary server-side fetch.
- API/feed credentials and partner secrets live in secret manager/environment, not DB plaintext or repository.
- Public response exposes only approved source references; do not leak private partner documents, access tokens, or signed object keys.
- Verification history and audit events are append-only/traceable.
- Environment/data mode is resolved on server; DEMO cannot leak into LIVE.
- Terms and evidence are only stored/processed within permitted contractual purposes.
- Do not collect investor personal data or credentials; PB-27 is product/provider data, not investor transaction management.
- Regulatory/commercial gate status is consumed from approved compliance process PB-30, not inferred by feature code.

## 13. Test Guidance

1. Create one product and multiple APERD mappings; verify pair isolation.
2. Try duplicate product–APERD–environment and confirm unique conflict/idempotent handling.
3. New mapping without source must remain Pending Verification.
4. Attempt to write Available from public/client request; server rejects.
5. Verify source available -> Available only after approval and validity.
6. Verify source unavailable -> Not Available only with conclusive evidence.
7. Verify source missing/timeout -> Pending/Outdated, not Not Available.
8. Expire validity and confirm effective Outdated on read even before scheduler run.
9. Confirm terms minimum amounts have currency and unknown remains NULL/status Not Provided.
10. Confirm `0` is only stored when source explicitly declares zero.
11. Publish terms v1 then v2; v1 remains queryable as history, only effective version exposed.
12. Create source conflict; disputed field is withheld pending review.
13. Test source revocation and mapping re-verification.
14. Verify source timestamps are distinct and accurately presented.
15. Confirm DEMO fixtures cannot appear in LIVE response.
16. Confirm product archived or APERD inactive blocks public/handoff eligibility.
17. Confirm PB-25 response preserves provider-specific terms and source metadata.
18. Confirm PB-28 can compare many APERD without a merged universal minimum/fee.
19. Confirm PB-29 availability gate does not return referral code and rejects stale/pending mapping.
20. Confirm referral tracking and fee claims are not emitted without PB-29 contract.
21. Verify unauthorized create/edit/verify/publish is rejected server-side.
22. Verify approval segregation policy.
23. Verify idempotent import and retry does not create duplicate verification.
24. Verify failed refresh does not extend valid_until.
25. Verify source URL validation blocks private IP/local metadata/arbitrary fetch targets according to security policy.
26. Verify all write transaction failures rollback mapping/verification/terms state.
27. Verify audit correlation IDs and actor/reason metadata are emitted without secrets.
28. Verify no investment transaction, KYC, custody, or user credentials are persisted.

## 14. Open Decisions — Harus Disetujui Sebelum Production

1. Canonical APERD master schema, ownership, legal/partner status fields, and partner approval state in PB-30.
2. Source types, evidence retention, access basis, and rights to display/synchronize APERD product availability and terms.
3. Freshness/TTL by source, field group, and APERD; no single universal value exists in PRD.
4. Whether each APERD provides official API/feed, partner portal, signed document, or manual confirmation.
5. Fee component schema, basis/currency/tax treatment, and which fees may be publicly displayed.
6. Policy for unknown/incomplete terms and terms validity independent from availability validity.
7. Reviewer/approver segregation and operational SLA for pending verification.
8. Mapping eligibility rules for PB-29 and how PB-30 regulatory/commercial gate is represented.
9. Consumer API schema versioning and public source display policy.
10. Handling discontinued products, APERD exit, suspended APERD, and historical availability display policy.

## 15. Ringkasan Keputusan

- Database: **Perlu — 4 entitas baru** (`product_aperd_availability`, `product_aperd_terms_versions`, `product_aperd_verification_records`, `product_aperd_source_refs`).
- PB-24 owns canonical product; PB-30 owns APERD master.
- One mapping header per product–APERD–environment; no cross-join assumptions.
- Available only after evidence-based verification and unexpired validity.
- Not Available requires a positive verified signal; no-data/timeout is Pending or Outdated.
- Minimum/fees/payment methods/terms are APERD-specific and versioned; unknown is not zero.
- Verification and source history remain auditable; published terms are immutable.
- PB-25/PB-28 consume read-only data; PB-29 uses eligibility only and owns referral/handoff.
- No investment transaction, KYC, custody, or commission/tracking claim in PB-27.
- DEMO/LIVE isolation, RBAC, audit and regulatory gate use shared platform/PB-30.
