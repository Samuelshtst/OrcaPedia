# DT-28: Database Requirement — Multi-APERD Product Comparison

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-28 |
| ID Product Backlog | PB-28 |
| ID User Story | US-28 |
| ID User Flow | UF-28 |
| Nama fitur | Multi-APERD Product Comparison |
| Urutan prioritas | 29 dari 30 |
| Prioritas | Must |
| Fase rekomendasi | Phase 3 — setelah kesiapan data, kontrak, dan regulatory/commercial gate yang relevan |
| Keputusan kebutuhan database | **Perlu — menggunakan entitas existing; tidak menambah tabel baru pada baseline** |
| Entitas baru | Tidak ada pada baseline |
| Entitas existing utama | `mutual_fund_products` (PB-24); APERD master (PB-30); `product_aperd_availability`, `product_aperd_terms_versions`, `product_aperd_verification_records`, `product_aperd_source_refs` (PB-27) |
| Source of truth | PB-27 untuk availability, terms, verification, dan source evidence; PB-24 untuk canonical product; PB-30 untuk master APERD/partner status |
| Dependency utama | PB-24, PB-25, PB-27, PB-29, PB-30; approved provider data/terms and integration agreement |
| Dokumen terkait | PRD §5.7–§5.8, §6.1–§6.2, §7.6–§7.7, §8.3–§8.7; BR-36–BR-48, BR-50, BR-54; US-28; UF-28; DT-24; DT-25; DT-27; PB-29; PB-30 |

## 2. Tujuan Database Requirement

Menentukan kebutuhan data untuk membangun perbandingan layanan beberapa APERD atas satu produk reksa dana yang sama. PB-28 harus membaca identitas canonical product dari PB-24, APERD master dari PB-30, dan availability/terms/evidence dari PB-27, kemudian menyusun comparison DTO secara dinamis.

PB-28 berfungsi sebagai **read-only comparison/presentation layer**. Nilai minimum pembelian, biaya, metode pembayaran, status availability, verification history, source references, effective period, dan timestamps tidak boleh disalin menjadi source of truth baru. Data tersebut tetap dimiliki PB-27 dan diambil melalui service/API contract yang terdokumentasi.

Master Product Backlog mengklasifikasikan database PB-28 sebagai **Perlu**. Klasifikasi tersebut dipenuhi dengan ketergantungan pada database persisten domain PB-24, PB-27, dan PB-30. Akan tetapi, kebutuhan PB-28 pada baseline tidak memerlukan entitas persisten khusus baru karena comparison merupakan hasil gabungan dari data existing dan dapat dibentuk saat request. Karena itu keputusan database adalah **Perlu — reuse existing; zero new table**. Jangan mengartikan “Perlu” sebagai kewajiban membuat tabel hasil perbandingan.

PB-28 tidak menyimpan user-selected provider, filter, sort, atau comparison result secara permanen pada baseline. Presentation state dapat dikelola di client/server session selama halaman aktif. Bila kelak dibutuhkan saved comparison, history, atau analytics event yang persisten, perubahan harus diajukan sebagai kebutuhan baru/ADR dan tidak otomatis ditambahkan ke schema PB-28 saat ini.

Seluruh model existing berada dalam satu central database/schema OrcaPedia melalui schema-first workflow (`db/schema.prisma` atau sumber schema terpusat yang ditetapkan tim). PB-28 tidak membuat database tersendiri.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU database — menggunakan kembali entitas existing dan tidak membuat tabel baru.**

Alasan:

1. Comparison tidak mungkin dibangun hanya dari frontend/hard-coded values karena availability, minimum pembelian, fee, payment methods, evidence, validity, serta terms version merupakan data persisten yang dikelola PB-27.
2. Canonical product dan master APERD harus berasal dari sumber identitas resmi (PB-24/PB-30).
3. Status dan terms harus mengikuti current published version, environment, approval, serta freshness dari owner; PB-28 tidak boleh memiliki salinan yang berbeda.
4. Hasil comparison secara default merupakan read model on-demand, bukan transaksi atau record bisnis yang perlu disimpan.
5. Penyimpanan comparison result akan menggandakan data PB-27, berisiko stale, serta membuat sumber kebenaran ganda tanpa kebutuhan produk yang eksplisit.

### 3.1 Entitas Existing yang Digunakan Kembali

| No. | Entitas/Domain | Owner | Field/Informasi yang digunakan | Perlakuan PB-28 |
|---:|---|---|---|---|
| 1 | `mutual_fund_products` | PB-24 | `id`, canonical product ID, product name, category, MI reference, catalogue status, environment/data mode | Read-only; menjadi anchor comparison. |
| 2 | APERD/partner master (nama model final dari PB-30) | PB-30 | `aperd_id`, display/legal name, partner status, visibility, environment, approved status | Read-only; tidak membuat `aperds` duplicate table. |
| 3 | `product_aperd_availability` | PB-27 | mapping ID, `product_id`, `aperd_id`, effective availability status, current verification reference, environment/data mode, validity | Read-only; status harus merupakan effective status, bukan hanya raw stored status. |
| 4 | `product_aperd_terms_versions` | PB-27 | terms version ID, minimum purchase, fee components, payment methods, field states, currency/unit/basis, `valid_from`, `valid_until`, publication status | Read-only; gunakan published/effective version. |
| 5 | `product_aperd_verification_records` | PB-27 | verification result/status, verified time, reviewer/approval reference, reason code | Read-only; gunakan summary yang layak diungkap. |
| 6 | `product_aperd_source_refs` | PB-27 | source ID/type/name/reference, data-as-of, retrieved-at, verified-at, validity, public visibility | Read-only; jangan mengirim secret/private source detail. |
| 7 | `users` / identity actor (jika dibutuhkan platform) | PB-02/platform | authenticated user reference only | PB-28 tidak memerlukan user financial profile; hanya akses/session policy jika diberlakukan. |
| 8 | RBAC/audit/analytics infrastructure | PB-30/platform | permission/policy, security event, approved analytics event if required | Reuse; jangan membuat audit/analytics table generik. |

### 3.2 Entitas yang Tidak Dibuat pada Baseline

| Entitas yang tidak dibuat | Alasan |
|---|---|
| `multi_aperd_comparison_results` | Result dapat dibentuk dari read data PB-27 saat request; tidak ada requirement saved comparison/history dalam PRD. |
| `multi_aperd_comparison_sessions` | Session comparison hanya presentation state; tidak ada kebutuhan lifecycle persisten. |
| `multi_aperd_comparison_items` | Provider rows adalah DTO hasil query, bukan entity bisnis baru. |
| `aperds` / `aperd_master` | Master APERD dimiliki PB-30. |
| `mutual_fund_products` | Master product dimiliki PB-24. |
| `product_aperd_availability` / terms / verification / source refs | Semua dimiliki PB-27; PB-28 hanya consumer. |
| `referral_codes`, `referral_links`, `handoff_events`, `conversion_events`, `consent_records` | Referral/handoff dan consent data transfer dimiliki PB-29. |
| `comparison_rankings` / `provider_scores` | Baseline melarang score/ranking atau label “best” otomatis yang tidak disepakati dan berisiko bias. |
| `user_risk_comparison_profiles` | Perbandingan layanan antar-APERD tidak membutuhkan jawaban risk profiling atau financial readiness pengguna. |
| `product_comparison_results` | Perbandingan beberapa produk FFS/return/risk merupakan PB-23, bukan PB-28. |
| Generic audit/log tables | Reuse PB-30/platform observability. |

## 4. Data Contract dan Read Model

### 4.1 Input Contract — `GetMultiAperdComparison`

**Input minimum:**

| Parameter | Tipe | Validasi |
|---|---|---|
| `product_id` | UUID | Wajib; canonical ID PB-24; satu product ID per request. |
| `environment` | Enum/string dari server context | Tidak dipercaya dari public client; wajib sama untuk seluruh sumber. |
| `data_mode` | `LIVE`/`DEMO` dari server context | Terisolasi; DEMO tidak boleh masuk LIVE. |
| `status_filter` | Array enum optional | Allow-list: `AVAILABLE`, `NOT_AVAILABLE`, `PENDING_VERIFICATION`, `OUTDATED_NEEDS_UPDATE`. |
| `sort_code` | Enum optional | Allow-list: `APERD_NAME_ASC` default, `MINIMUM_INITIAL_ASC/DESC`, atau `MINIMUM_SUBSEQUENT_ASC/DESC` bila comparable. Fee sort hanya tersedia untuk fee type/basis tertentu yang didefinisikan. |
| `sort_direction` | Enum optional | ASC/DESC; kombinasi sort harus valid. |
| `cursor` / `page_size` | String/integer optional | Pagination/batch rule ditetapkan technical specification; bounds divalidasi. |
| `locale` | String optional | Untuk label UI saja; tidak mengubah fakta/angka dari source. |
| `schema_version` | String optional | Versi DTO response untuk kompatibilitas consumer. |

### 4.2 Output Contract — `MultiAperdComparisonDTO`

Output adalah response/view model, bukan tabel baru.

| Object | Field penting | Source |
|---|---|---|
| `product_context` | `product_id`, name, category, MI reference, catalogue status, data mode | PB-24 |
| `provider[]` | `aperd_id`, display name, partner state, mapping ID, effective availability, status reason | PB-30 + PB-27 |
| `terms.minimum_purchase` | initial/subsequent amount, currency, amount basis, field state, effective period | PB-27 |
| `terms.fees[]` | fee code/type, value, currency, unit, basis, condition, field state, validity | PB-27 |
| `terms.payment_methods[]` | method code/label, availability state, channel notes | PB-27 |
| `source_metadata[]` | source type/name, allowed source ref, `data_as_of`, `retrieved_at`, `verified_at`, `valid_until`, freshness | PB-27 |
| `comparability` | `is_comparable`, reason codes, normalized compare key if allowed, warnings | PB-28 derived validation |
| `handoff_context` | product ID, APERD ID, mapping ID, terms version ID, eligibility reference | PB-27/PB-29 contract; no referral secret |
| `disclosures[]` | informational comparison disclaimer, missing data caveat, stale/DEMO labels | approved content/config PB-30 |
| `meta` | environment, data mode, generated time, partial failure, schema version, correlation ID | Platform/PB-28 |

### 4.3 Field State Semantics

| State | Makna | Treatment |
|---|---|---|
| `AVAILABLE_VALUE` | Nilai bersumber, valid, dan boleh ditampilkan. | Tampilkan dengan unit/basis/timestamp. |
| `NOT_PROVIDED` | Sumber tidak memberikan field tersebut. | Unknown; jangan isi nol. |
| `NOT_APPLICABLE` | Field memang tidak relevan menurut sumber/terms yang disetujui. | Tampilkan N/A dengan alasan jika tersedia. |
| `PENDING_VERIFICATION` | Data ada tetapi belum diverifikasi. | Warning; tidak comparable/current. |
| `CONFLICT_REVIEW` | Terdapat perbedaan sumber yang belum diselesaikan. | Jangan pilih nilai otomatis. |
| `OUTDATED` | Data melewati validity/freshness. | Jangan tampilkan sebagai current. |
| `SERVICE_UNAVAILABLE` | Data owner tidak dapat diakses. | Error/partial state; bukan Not Available. |
| `EXPLICIT_ZERO` | Sumber menyatakan nilai nol secara eksplisit. | Tampilkan nol hanya dengan evidence dan makna yang tepat. |

`NULL`, zero, `NOT_PROVIDED`, `NOT_APPLICABLE`, dan `SERVICE_UNAVAILABLE` bukan keadaan yang dapat dipertukarkan.

## 5. Peraturan Komparabilitas

### 5.1 Minimum Pembelian

Minimum pembelian dapat dibandingkan langsung hanya apabila:
- field mewakili jenis minimum yang sama (mis. minimum pembelian awal dibanding awal; berikutnya dibanding berikutnya);
- currency sama atau tidak memerlukan konversi;
- amount basis dan kondisi berlaku diketahui;
- effective period/terms version valid pada waktu request;
- status field bukan pending, conflict, outdated, atau service unavailable.

Jika APERD A menyatakan minimum awal dan APERD B hanya memberi minimum berikutnya, keduanya tidak boleh diurutkan dalam satu sort minimum yang sama.

### 5.2 Fee/Biaya

Fee harus disimpan/dibaca sebagai komponen, bukan dijumlahkan secara otomatis. Comparability mensyaratkan fee type, basis, unit, currency, taxable/condition metadata bila tersedia, dan periode berlaku yang kompatibel.

Contoh perbedaan yang tidak otomatis comparable:
- nominal tetap versus percentage of transaction amount;
- fee per order versus fee per unit/per periode;
- fee pembelian versus fee redemption;
- angka dengan currency berbeda;
- biaya yang berlaku pada kondisi tertentu versus biaya umum.

Baseline tidak menetapkan satu “total cost score”. Jika komparabilitas tidak terpenuhi, UI menampilkan nilai dan basis masing-masing tanpa mengurutkannya sebagai pemenang.

### 5.3 Metode Pembayaran

Metode pembayaran yang ditampilkan merupakan metode pembayaran pada APERD untuk transaksi investasi menurut informasi sumber PB-27. Metode tersebut tidak boleh disamakan dengan payment method PB-18 yang dipakai untuk membayar subscription atau konten OrcaPedia.

Daftar method dapat dibandingkan secara informasional (mis. provider memiliki metode X/Y), tetapi tidak menghasilkan ranking otomatis tanpa kriteria yang disetujui.

### 5.4 Availability

Availability dan kelengkapan terms adalah dua dimensi berbeda. Provider dapat mempunyai status Available dengan minimum pembelian yang `NOT_PROVIDED`. PB-28 tidak menurunkan status availability hanya karena field terms kosong.

## 6. Relasi, FK, dan Kardinalitas

PB-28 tidak memiliki relasi persistensi baru. Relasi dibaca melalui canonical key dan service contract:

| Relasi | Kardinalitas | Perlakuan PB-28 |
|---|---|---|
| PB-24 `mutual_fund_products` -> PB-27 `product_aperd_availability` | 1 : N (cross-domain) | Satu produk mempunyai nol atau banyak provider mapping; read-only. |
| PB-30 APERD master -> PB-27 `product_aperd_availability` | 1 : N (cross-domain) | Satu APERD mempunyai banyak product mapping; read-only. |
| PB-27 `product_aperd_availability` -> `product_aperd_terms_versions` | 1 : N | PB-28 membaca current published/effective version. |
| PB-27 `product_aperd_availability` -> verification/source refs | 1 : N | PB-28 membaca current summary/evidence metadata yang eligible untuk publikasi. |
| PB-28 -> PB-29 | Service handoff contract | `product_id`, `aperd_id`, mapping/terms refs, context; PB-29 owns referral lifecycle. |

### 6.1 Logical Data Flow

```text
PB-24 mutual_fund_products (canonical product_id)
                    |
                    | same product_id
                    v
PB-27 product_aperd_availability (N APERD mappings)
        |                    |                     |
        v                    v                     v
   terms_versions     verification_records     source_refs
        |                    |                     |
        +--------------------+---------------------+
                             |
                             v
                  PB-28 Comparison Service
                  - read/validate provider rows
                  - validate unit, currency, basis
                  - compose response DTO
                  - filter/sort presentation
                  - no persistent result table
                             |
                 +-----------+-----------+
                 |                       |
                 v                       v
           PB-25 Detail               PB-29 Handoff
           (entry point)              (referral/consent/link)

PB-30 owns APERD master, partner status, RBAC, approval and audit.
```

## 7. Source Ownership dan Batas Penyimpanan

| Data | Owner/source of truth | Perlakuan PB-28 |
|---|---|---|
| Product identity/category/MI | PB-24 | Read-only. |
| APERD identity/legal/partner state | PB-30 | Read-only. |
| Availability mapping/status | PB-27 | Read-only effective state. |
| Minimum purchase/fee/payment terms | PB-27 | Read-only published effective terms. |
| Verification/source/timestamps | PB-27 | Read-only; expose only public-safe reference. |
| Comparison comparability state | PB-28 | Derived at request; not persistent baseline. |
| Filter/sort UI state | Client/presentation layer | In-memory/query params; no DB table. |
| Referral code/link/deep link/consent | PB-29 | Never persist in PB-28. |
| Generic audit/security/analytics | PB-30/platform | Reuse; analytics only if explicitly approved. |

### 7.1 Data yang Tidak Boleh Disimpan oleh PB-28

1. Duplicate master product, MI, or APERD.
2. Duplicate availability/terms/verification/source records from PB-27.
3. Referral code, deep link, tracking token, consent record, or conversion status owned by PB-29.
4. User risk profile answers, financial readiness, KYC/SID, account number, bank/e-wallet credentials, or portfolio data.
5. Mutual fund purchase/redemption order, settlement, payment, or custody data.
6. Comparison winners, provider rankings, recommendation scores, or hidden commercial weighting.
7. Persisted comparison snapshots/history until a product requirement and retention policy are approved.
8. Provider private API credentials, access tokens, signed URL secrets, object storage keys, or source content without publication rights.
9. Estimated minimum purchases, calculated synthetic fee totals, or guessed payment methods.
10. LIVE and DEMO values in the same read result.

## 8. Freshness, Consistency, and Failure Handling

1. PB-28 must call/read PB-27 effective status and published terms; raw stored status alone is insufficient.
2. `data_as_of`, `retrieved_at`, `verified_at`, `valid_until`, and `updated_at` retain their distinct meanings.
3. Freshness threshold is owned by PB-27/PB-30 policy. PB-28 must not invent a universal TTL.
4. Each fee/minimum field may have a different source and timestamp; don't collapse all to a page-level timestamp.
5. PB-27 timeout is not evidence of APERD Not Available.
6. Partial provider failure must not erase successful rows from other APERDs.
7. PB-28 may use cache only as a derived read model. Before labeling data current, its cache age must pass the owner freshness policy or a validation call must be made.
8. Duplicate current mapping for one product–APERD–environment is a data integrity issue; PB-28 must not display duplicate provider identity as separate APERDs.
9. A disabled/blocked APERD in PB-30 must not be presented as active handoff destination.
10. Product ID/environment/data mode mismatch is rejected and logged through platform/PB-30.
11. Missing field and failed service call have distinct state codes.
12. No conversion of `NULL` to zero, no guessed fee, and no automatic currency conversion.

## 9. Sorting and Neutrality Contract

### 9.1 Default Order

Baseline default sort is a neutral stable ordering (recommended: APERD display name ascending, with canonical `aperd_id` as deterministic tie-breaker). This is a display convention, not a quality ranking.

### 9.2 User-Selected Sort

Possible fields may be exposed only when corresponding source metadata meets comparability requirements:
- minimum initial purchase ascending/descending;
- minimum subsequent purchase ascending/descending;
- specific fee component ascending/descending, but only when fee code, type, basis, unit, currency, effective period, and status are compatible.

Sort eligibility must be returned as metadata, e.g. `is_comparable` plus reason codes. Provider rows with missing/non-comparable values must be separated and visibly labeled.

### 9.3 Prohibited Default Ranking

PB-28 baseline does not compute:
- overall best APERD score;
- cheapest APERD badge based on unlike fee structures;
- provider popularity/sponsorship ordering;
- commission/referral fee ordering;
- personal-fit ranking using financial profile.

Any future weighted comparison or composite score requires a separate approved methodology, conflict-of-interest review, transparent disclosure, and change to PRD/acceptance criteria. It is not implied by current PB-28.

## 10. API/Service Contract yang Dibutuhkan

### 10.1 `GetMultiAperdComparison`

**Input:** `product_id`, trusted environment/data mode, optional status filter, sort code/direction, cursor/page size, locale/schema version.

**Output:** product context; array of provider identity/status; current availability mapping reference; terms version and provider-specific terms; field states; source/timestamps/freshness; comparability metadata; disclosure; correlation ID; partial failure metadata.

**Aturan:** one canonical product per request; read-only; no APERD/provider inferred; no unapproved score/ranking.

### 10.2 `ListComparisonProviders`

**Input:** `product_id`, trusted environment/data mode, optional effective availability states, cursor.

**Output:** list of APERD identity, mapping reference, effective status, partner status, and current terms summary.

**Aturan:** source is PB-27/PB-30; absent mapping is not `NOT_AVAILABLE`.

### 10.3 `GetComparableTerms`

**Input:** product ID, array of provider mapping IDs, requested term codes, environment.

**Output:** normalized display rows with original source value, currency, units, fee basis, field state, effective time, and source refs. The service may return `is_comparable=false` and reason codes; it must not fabricate a normalized value.

### 10.4 `CheckAperdHandoffEligibility`

**Input:** product ID, APERD ID, mapping ID, terms version reference, environment, PB-29 caller identity.

**Output:** eligibility state/reason reference only. Referral code/link, consent and conversion tracking are not returned by PB-28.

### 10.5 `RecordComparisonAnalyticsEvent` (Optional, not baseline DB)

Only if PO approves measurement of comparison view/outbound click. Route to shared analytics/event infrastructure PB-30/platform. Define event minimization, purpose, consent/legal basis where relevant, and retention. Do not create a PB-28 comparison-result table for analytics.

## 11. Index, Query, and Performance Considerations

Indexes belong to owner tables PB-24/PB-27/PB-30, not duplicated in PB-28. PB-28 requires the following query capabilities from PB-27:

1. Batch list mappings by `(product_id, environment, data_mode)` with effective status and pagination.
2. Fetch current published terms for a list of mapping IDs in a single batch.
3. Fetch verification/source summaries for those mappings without exposing private fields.
4. Resolve APERD identity for a list of `aperd_id` values in one batch.
5. Stable pagination using server cursor and deterministic tie-breakers.
6. Query plan should avoid N+1 requests for every provider row.
7. Sort may occur in PB-28 response/service layer after comparability validation, or via owner-supported query only when it does not change source state.
8. Any cache key must include product ID, environment, data mode, effective state/schema version, and terms/verification version references.
9. Cache invalidation must respond to PB-27 availability/terms publication or expiry events when such event infrastructure exists.

## 12. Security, Privacy, and Compliance

- PB-28 reads approved public/provider information only; use service-to-service authorization for PB-27/PB-30.
- Trusted environment is server-derived. Never rely on a client-supplied LIVE flag.
- Sanitize source URLs and use PB-27 safe source reference resolver; do not expose raw storage path, secret, credential, or private partner endpoint.
- Do not fetch arbitrary URL from user-supplied parameters; SSRF/open redirect protections remain with approved source/document resolver.
- Comparison does not need user risk assessment data. Do not join or export risk answers, financial readiness, KYC/SID, or account data.
- Handoff only through PB-29, which handles its own consent/data-forwarding/legal basis check.
- No product transaction, fund custody, KYC, or investment execution in PB-28.
- Ordering must be neutral and auditable; commercial interest cannot secretly influence output.
- If data is Demo, prominent visible label and environment isolation are required.

## 13. Migration and Schema Impact

**Baseline migration impact: no new database table / no new relation.**

1. Reuse `mutual_fund_products` and product source identity PB-24.
2. Reuse APERD master PB-30.
3. Reuse all PB-27 mapping, terms, verification, and source reference entities without schema duplication.
4. Add/update API DTO/type definitions, service layer, validation schema, and UI; these are application-level artifacts, not table migrations.
5. Add no Prisma model for `multi_aperd_comparison_results`, `comparison_sessions`, or `comparison_items` in baseline.
6. If comparison analytics are approved, map events to central analytics/event infrastructure PB-30/platform.
7. If saved comparison is introduced, create a separate change request/ADR and assess retention, user identity, data freshness, source versioning, and deletion policy before any table addition.

All DB migrations affecting PB-24/PB-27/PB-30 remain owned by the corresponding feature/source owner; PB-28 cannot directly mutate their schema without coordinated schema review.

## 14. Testing Guidance

### Functional
- One product with multiple APERDs.
- Only one mapped APERD.
- No mapping, pending, not available, outdated, and active partner combinations.
- Availability Available but terms incomplete.
- Minimum purchase initial/subsequent handling.
- Fee with same vs different basis/currency.
- Payment methods as APERD method, not Orca payment method.
- Sorting comparable values with unknown values separated.
- Filtering changes presentation only.
- Handoff context goes to PB-29 and no referral code is created by PB-28.

### Data Integrity
- Same product ID on every row.
- Correct APERD master identity and active status.
- No duplicate current provider mapping.
- Source, timestamps, valid-until and terms version preserved.
- No DEMO-to-LIVE leakage.
- No NULL-to-zero conversion.

### Failure & Security
- PB-27 timeout, PB-30 identity lookup failure, partial provider response.
- Invalid sort/status parameters.
- Unsafe/private source URL.
- Attempted client environment override.
- Unauthorized access to APERD data/reference.
- PB-29 eligibility deny/unavailable.

## 15. Open Decisions

1. Final comparison field list and display priority beyond minimum purchase, fees, and payment methods.
2. Fee comparability matrix and approved normalization rules (if any).
3. Maximum providers/columns shown at once and responsive layout strategy.
4. Default display policy for Pending/Not Available/Outdated providers.
5. Visitor/public access policy versus registered-user access.
6. Sorting options allowed in first production release.
7. Freshness/validity policy per APERD/source/terms field — owned by PB-27/PB-30.
8. Which APERD terms/source fields may be exposed publicly under each partner agreement.
9. Whether comparison views/outbound clicks require analytics event; use PB-30/platform if approved.
10. Whether product owners later require saved comparison/history; not part of baseline.
