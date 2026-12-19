# DT-21: Database Requirement — FFS Lab Access Management

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-21 |
| ID Product Backlog | PB-21 |
| Nama fitur | FFS Lab Access Management |
| Urutan prioritas | 22 dari 30 |
| Prioritas | Should |
| Fase | Phase 2 |
| Keputusan database | **Perlu — 2 entitas baru** |
| Entitas baru | `ffs_lab_sessions`, `ffs_lab_usage_ledger` |
| Entitas existing yang digunakan | `users` (PB-02), package/benefit entities (PB-15), `user_subscriptions` dan `subscription_periods` (PB-20), product reference (PB-24), FFS snapshot/workspace reference (PB-22), RBAC/audit/outbox (PB-30/platform) |
| Dokumen terkait | US-21, UF-21, PRD §5.6, §6.1–§6.2, §7.3, §8.4; BR-05, BR-22–BR-25; DT-15, DT-20, PB-22, PB-23, PB-30 |

## 2. Tujuan Database Requirement

Menentukan kebutuhan penyimpanan untuk lifecycle FFS Lab session dan ledger pemakaian sesi berkuota. PB-21 harus dapat memverifikasi hak akses berdasarkan package benefit PB-15 dan subscription period PB-20, mencatat workspace session, menghitung kuota Plus dengan aman, mencegah duplicate debit, menangani request bersamaan, serta menyediakan histori yang dapat diaudit.

PB-21 menjadi source of truth untuk **FFS Lab session lifecycle** dan **usage debit/adjustment khusus kuota FFS Lab**. PB-21 bukan source of truth untuk subscription, harga, package benefit, produk reksa dana, isi FFS, maupun hasil analisis.

## 3. Keputusan Kebutuhan Database

**Perlu database — 2 entitas baru.** Data session harus bertahan lintas request dan perangkat, memiliki owner, status, timeout, idempotency, dan referensi sumber FFS. Pemakaian kuota Plus harus bersifat transaksional dan tidak dapat ditentukan hanya dari local storage atau counter pada browser.

### 3.1 Entitas Baru

| No. | Entitas | Status | Fungsi |
|---:|---|---|---|
| 1 | `ffs_lab_sessions` | Baru | Header satu workspace session untuk satu user dan satu produk FFS, termasuk status lifecycle, entitlement snapshot reference, subscription/period, workspace reference, inactivity timestamp, dan idempotency. |
| 2 | `ffs_lab_usage_ledger` | Baru | Append-only ledger pemakaian kuota sesi Plus serta reversal/adjustment yang diotorisasi. Net usage dihitung dari ledger per subscription period. |

### 3.2 Entitas yang Tidak Dibuat

| Kebutuhan | Pemilik | Keputusan PB-21 |
|---|---|---|
| User identity/account | PB-02 | Reuse `users.id`; tidak membuat tabel user baru. |
| Package master, package version, benefit matrix | PB-15 | Reuse `subscription_packages`, `subscription_package_versions`, `subscription_package_benefits`; jangan menyalin matriks Free/Basic/Plus/Premium. |
| Subscription assignment/status | PB-20 | Reuse `user_subscriptions`; tidak membuat `ffs_user_entitlements` atau `ffs_subscriptions`. |
| Subscription billing period | PB-20 | Reuse `subscription_periods`; kuota Plus di-scope dengan `subscription_period_id`. |
| Advanced Simulation usage | PB-23 | PB-23 memiliki usage ledger sendiri; PB-21 hanya menyediakan session context bila relevan. |
| FFS source data, NAV, AUM, holdings, breakdown | PB-22 / sumber data terkait | Reuse reference/snapshot ID; tidak menyalin data FFS ke tabel session. |
| Mutual fund product master | PB-24 | Reuse product ID/reference; tidak membuat product table baru. |
| Generic access decision history | PB-30/platform | Audit deny/grant dapat dikirim ke audit sink/outbox; tidak membuat tabel audit kedua. |
| Generic session event table | Tidak diperlukan pada baseline | Current state dan timestamps berada di `ffs_lab_sessions`; perubahan penting dikirim ke central audit/event sink. |
| Generic `user_entitlements` | Tidak diperlukan | Entitlement dihitung dari PB-15 + PB-20; session record hanya menyimpan snapshot reference untuk traceability. |
| Payment, order, refund, invoice | PB-17/PB-19 | Tidak relevan dalam domain FFS Lab session. |
| Content purchase/Level 3 credit | PB-16/PB-20 | Tidak dikelola oleh PB-21. |

## 4. Relational Overview

```text
PB-02 users (owner PB-02)
  | 1
  |----< ffs_lab_sessions (owner PB-21)
                   | 1
                   |----< ffs_lab_usage_ledger (owner PB-21)

PB-15 subscription_package_versions
  |---- ffs_lab_sessions.package_version_id (logical reference)

PB-15 subscription_package_benefits
  |---- entitlement evaluation for benefit_code = FFS_LAB

PB-20 user_subscriptions
  |---- ffs_lab_sessions.subscription_id (logical/physical reference)
  |---- ffs_lab_usage_ledger.subscription_id

PB-20 subscription_periods
  |---- ffs_lab_sessions.subscription_period_id
  |---- ffs_lab_usage_ledger.subscription_period_id

PB-24 mutual_fund_products
  |---- ffs_lab_sessions.product_id (logical/physical reference)

PB-22 FFS data snapshot / workspace runtime
  |---- ffs_lab_sessions.ffs_snapshot_ref / workspace_ref (external reference)

PB-30 audit_logs / outbox / RBAC
  |---- access and lifecycle event delivery; admin adjustment authorization
```

**Catatan arsitektur:** FK lintas PB dapat dibuat secara fisik bila seluruh modul berada pada satu central relational schema dan dependency migration disetujui. Pada service terpisah, gunakan logical reference serta API/event contract. Jangan membuat salinan tabel milik PB-15/PB-20/PB-22/PB-24. Semua tabel baru menjadi bagian central schema sesuai pedoman proyek; jangan membuat database terpisah tanpa keputusan system design.

## 5. Rincian Struktur Entitas

### 5.1 `ffs_lab_sessions` — Session Header dan Lifecycle

Satu row merepresentasikan satu workspace FFS Lab untuk satu user dan satu target produk. Status awal `INITIALIZING`. Session menjadi `ACTIVE` setelah PB-22/runtime menyatakan workspace `READY` dan PB-21 berhasil memvalidasi ulang entitlement. Sesi terminal tidak dapat dibuka kembali.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | Identifier internal session. |
| `session_number` | VARCHAR(50) | UNIQUE | Ya | Nomor sesi untuk tampilan/support; tidak menjadi authorization token. |
| `user_id` | UUID | Logical/physical FK `users.id` PB-02 | Ya | Owner session. |
| `subscription_id` | UUID | Logical/physical ref `user_subscriptions.id` PB-20 | Ya | Assignment subscription yang digunakan saat evaluasi akses. |
| `subscription_period_id` | UUID | Logical/physical ref `subscription_periods.id` PB-20 | Ya | Setiap session yang dibuat harus merujuk period paid yang aktif saat akses diizinkan (Plus atau Premium). Free/Basic ditolak sebelum session dibuat. |
| `package_version_id` | UUID | Logical/physical ref `subscription_package_versions.id` PB-15 | Ya | Versi benefit yang menjadi dasar access decision saat session dimulai. |
| `benefit_code` | VARCHAR(60) | — | Ya | Konstan `FFS_LAB`. |
| `access_mode_snapshot` | VARCHAR(20) | — | Ya | `LIMITED` atau `FULL`; hanya snapshot untuk traceability, bukan source of truth saat revalidation. |
| `session_limit_snapshot` | SMALLINT | — | Tidak | Nilai limit saat session dibuat; 3 untuk baseline Plus. NULL untuk FULL. |
| `session_limit_unit_snapshot` | VARCHAR(20) | — | Tidak | `SESSION`; NULL untuk FULL. |
| `product_id` | UUID | Logical/physical ref product owner PB-24 | Ya | Produk reksa dana yang menjadi konteks workspace. |
| `ffs_snapshot_ref` | VARCHAR(120) | Logical ref PB-22 | Tidak | Identifier snapshot/source FFS yang digunakan; PB-21 tidak menyimpan isi FFS. |
| `workspace_ref` | VARCHAR(120) | Unique/nullable external ref | Tidak | Reference workspace pada PB-22/runtime, diisi setelah tersedia. |
| `session_status` | VARCHAR(20) | — | Ya | `INITIALIZING`, `ACTIVE`, `COMPLETED`, `EXPIRED`, `FAILED`, `REVOKED`. |
| `start_idempotency_key` | VARCHAR(120) | UNIQUE per user/environment | Ya | Mencegah request start yang sama membuat session ganda. Simpan hash bila kebijakan keamanan mengharuskan. |
| `ready_event_ref` | VARCHAR(160) | UNIQUE nullable | Tidak | Stable reference callback/event READY dari PB-22/runtime untuk dedupe. |
| `start_requested_at` | TIMESTAMPTZ | — | Ya | Waktu request inisiasi diterima server. |
| `workspace_ready_at` | TIMESTAMPTZ | — | Tidak | Waktu server mengonfirmasi workspace siap. |
| `last_activity_at` | TIMESTAMPTZ | — | Tidak | Waktu aktivitas/heartbeat valid terakhir; mulai diisi saat ACTIVE. |
| `closed_at` | TIMESTAMPTZ | — | Tidak | Waktu close/expiry/revoke/failure terminal. |
| `end_reason_code` | VARCHAR(60) | — | Tidak | Mis. `USER_CLOSED`, `IDLE_TIMEOUT`, `SUBSCRIPTION_EXPIRED`, `QUOTA_EXHAUSTED`, `LOAD_FAILED`, `ADMIN_REVOKED`. |
| `request_correlation_id` | VARCHAR(120) | — | Tidak | Correlation reference untuk tracing antarservice. |
| `environment` | VARCHAR(20) | — | Ya | `DEMO`, `SANDBOX`, atau `LIVE`; wajib diisolasi. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu row dibuat. |
| `updated_at` | TIMESTAMPTZ | — | Ya | Waktu perubahan terakhir. |

**Aturan dan constraints:**

- `session_number` unique.
- Satu `start_idempotency_key` hanya menghasilkan satu session untuk kombinasi user dan environment. Implementasi dapat memakai composite unique `(user_id, environment, start_idempotency_key)` jika key tidak global.
- `ready_event_ref` unique untuk mencegah satu callback READY diproses lebih dari sekali; NULL diperbolehkan sebelum event diterima.
- `session_status = ACTIVE` mensyaratkan `workspace_ready_at` dan `last_activity_at` terisi.
- `session_status` terminal mensyaratkan `closed_at` terisi. Status terminal: `COMPLETED`, `EXPIRED`, `FAILED`, `REVOKED`.
- `workspace_ready_at >= start_requested_at` jika terisi; `closed_at >= workspace_ready_at` untuk session yang pernah ACTIVE.
- `session_limit_snapshot > 0` hanya untuk access mode `LIMITED`; `FULL` tidak memakai limit paket. Nilai snapshot tidak boleh dipakai untuk mengizinkan akses setelah subscription berakhir.
- Paid session yang diizinkan harus terikat pada subscription dan period PB-20 yang valid pada waktu server; Free/Basic tidak membuat session active.
- `product_id` harus merupakan produk valid yang dapat digunakan pada FFS Lab; validasi availability/data FFS dilakukan dengan PB-22/PB-24.
- `workspace_ref` tidak boleh digunakan sebagai bukti entitlement; tetap validasi session ID/user/owner.
- `environment` tidak boleh berubah setelah session dibuat.
- Perubahan state melalui service command terkontrol; client tidak boleh mengirim `session_status` atau timestamp otoritatif.

### 5.2 `ffs_lab_usage_ledger` — Append-only Plus Session Usage

Ledger ini merupakan source of truth untuk pemakaian kuota paket Plus. Satu debit tercatat ketika workspace mencapai `READY`. Kegagalan sebelum READY tidak membuat debit. Premium tetap memiliki `ffs_lab_sessions` untuk lifecycle, tetapi tidak membuat debit kuota Plus karena benefitnya `FULL`.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | Identifier ledger entry. |
| `user_id` | UUID | Logical/physical FK `users.id` PB-02 | Ya | User yang menggunakan benefit. |
| `subscription_id` | UUID | Logical/physical ref `user_subscriptions.id` PB-20 | Ya | Subscription owner. |
| `subscription_period_id` | UUID | Logical/physical ref `subscription_periods.id` PB-20 | Ya | Quota bucket untuk periode subscription tertentu. |
| `session_id` | UUID | FK/logical ref `ffs_lab_sessions.id` PB-21 | Ya | Session yang mengonsumsi atau dikoreksi. |
| `package_version_id` | UUID | Logical/physical ref PB-15 | Ya | Version benefit yang menghasilkan limit. |
| `benefit_code` | VARCHAR(60) | — | Ya | `FFS_LAB`. |
| `entry_type` | VARCHAR(30) | — | Ya | `SESSION_DEBIT`, `SESSION_REVERSAL`, `ADMIN_ADJUSTMENT`. |
| `quantity_delta` | SMALLINT | — | Ya | Signed unit: debit `+1`, reversal/restore `-1`; adjustment dapat positif/negatif sesuai approved reason. |
| `reason_code` | VARCHAR(60) | — | Ya | `WORKSPACE_READY`, `DUPLICATE_CORRECTION`, `PROVEN_PLATFORM_FAILURE`, `ADMIN_CORRECTION`, dll. |
| `idempotency_key` | VARCHAR(160) | UNIQUE | Ya | Dedupe key untuk entry. |
| `source_event_ref` | VARCHAR(160) | — | Tidak | Stable READY/adjustment event reference. |
| `actor_user_id` | UUID | Logical/physical ref `users.id` PB-02 | Tidak | Admin/operator jika entry merupakan adjustment; NULL untuk system debit. |
| `approved_by_user_id` | UUID | Logical/physical ref `users.id` PB-02 | Tidak | Approver untuk adjustment jika policy maker-checker diwajibkan. |
| `approval_ref` | VARCHAR(120) | — | Tidak | Reference approval/workflow PB-30. |
| `environment` | VARCHAR(20) | — | Ya | `DEMO`, `SANDBOX`, atau `LIVE`; harus sama dengan session dan period environment. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu entry dibuat oleh server. |

**Aturan dan constraints:**

- Ledger bersifat append-only dari sisi aplikasi; koreksi memakai entry kompensasi, bukan update/delete.
- `quantity_delta` untuk `SESSION_DEBIT` harus `+1`; satu session maksimal memiliki satu debit dengan partial unique index pada `session_id` + `entry_type='SESSION_DEBIT'`.
- `SESSION_DEBIT` hanya boleh dibuat untuk subscription Plus/benefit `LIMITED`, saat session berubah ke `ACTIVE` setelah READY.
- `SESSION_REVERSAL` harus mereferensikan session debit yang sudah ada dan memakai reason/approval yang valid; satu debit tidak dapat direversal berulang hingga menghasilkan saldo negatif.
- `ADMIN_ADJUSTMENT` wajib memiliki `actor_user_id`, permission audit PB-30, reason code, dan approval reference sesuai maker-checker policy.
- Kombinasi user/subscription/period/session/environment harus konsisten dengan `ffs_lab_sessions` dan `subscription_periods` PB-20.
- Usage bersih dihitung dengan `SUM(quantity_delta)` per `subscription_period_id` dan benefit. Nilai harus tidak negatif serta tidak melebihi `limit_value` saat debit dilakukan.
- Limit berasal dari `subscription_package_benefits` PB-15; angka tiga bukan parameter yang boleh dikirim client. Snapshot `session_limit_snapshot` membantu traceability, sedangkan limit aktif dievaluasi melalui package version/period valid.
- Ledger dari environment berbeda tidak boleh dijumlahkan.
- Premium tidak membuat row debit Plus; session tetap tercatat di `ffs_lab_sessions`.

## 6. Data Model, Quota Logic, dan Session Lifecycle

### 6.1 Definisi Pemakaian

- Satu session baru dihitung hanya jika workspace satu produk FFS sudah berhasil READY.
- `INITIALIZING` tidak dihitung sebagai pemakaian.
- `FAILED` sebelum READY tidak dihitung.
- Plus: satu `SESSION_DEBIT` per session pada period terkait.
- Premium: tanpa debit quota Plus, namun session lifecycle disimpan.
- Close, inactivity timeout, dan gangguan setelah READY tidak otomatis menghapus debit.
- Koreksi hanya melalui reversal/adjustment yang diaudit.

### 6.2 Quota Bucket

Quota bucket menggunakan `subscription_period_id` PB-20, bukan bulan kalender atau tanggal perangkat. Pada setiap period baru, pemakaian dimulai dari ledger period baru. Tidak ada rollover dari period sebelumnya.

Pseudo-query:

```sql
SELECT COALESCE(SUM(quantity_delta), 0) AS sessions_used
FROM ffs_lab_usage_ledger
WHERE user_id = :user_id
  AND subscription_period_id = :active_period_id
  AND benefit_code = 'FFS_LAB'
  AND environment = :environment;
```

Sisa kuota = `limit_value - sessions_used`. Nilai limit harus berasal dari benefit aktif PB-15 dan package version yang dirujuk PB-20. Query tersebut adalah ilustrasi; implementasi harus memastikan lock/concurrency yang tepat sebelum insert debit.

### 6.3 Transaksi Atomik Saat Workspace READY

Operasi Plus harus berada dalam satu transaction boundary:

1. Lock subscription period/quota scope yang sesuai (misalnya row period PB-20 atau advisory lock berdasarkan period ID/environment).
2. Revalidate subscription/period dan benefit version.
3. Cek session masih `INITIALIZING` serta READY event belum diproses.
4. Hitung net usage period.
5. Jika usage telah mencapai limit, ubah session menjadi `REVOKED`/`FAILED` dengan reason `QUOTA_EXHAUSTED`; jangan insert debit.
6. Jika tersedia, insert satu `SESSION_DEBIT` dengan unique idempotency key.
7. Ubah session menjadi `ACTIVE`, isi `workspace_ready_at` dan `last_activity_at`.
8. Commit seluruh perubahan atomik.

Jika commit gagal, semua perubahan rollback. Retry dengan `ready_event_ref`/idempotency key yang sama harus menghasilkan state sebelumnya tanpa debit ganda.

### 6.4 Premium Full Access

Premium masih harus memiliki subscription dan period yang berlaku. `FULL` berarti tidak menerapkan limit tiga sesi paket Plus. Hal ini tidak berarti akses anonim, akses tanpa batas teknis, atau pengecualian dari security, capacity, fair-use, dan anti-abuse. Session tetap dicatat untuk lifecycle dan audit.

### 6.5 Session Timeout

Idle timeout baseline 30 menit sejak `last_activity_at` terakhir yang sah. Heartbeat atau event yang dianggap aktivitas harus ditentukan pada API contract PB-21/PB-22. Worker boleh melakukan expiry, tetapi setiap request juga harus memeriksa threshold agar keterlambatan worker tidak memperpanjang sesi. Semua timestamp berasal dari server.

### 6.6 Subscription Expiry Saat Session Berjalan

- PB-21 tidak membuat grace period sendiri.
- Setiap operasi workspace yang membutuhkan entitlement melakukan revalidation terhadap subscription period PB-20.
- Bila entitlement tidak berlaku, sesi ditandai `REVOKED` saat proses berikutnya atau lewat event expiry yang dikirim PB-20.
- Workspace runtime harus menghentikan operasi terlindungi setelah menerima revoke/deny. Detail graceful UI shutdown diselesaikan pada system design.

## 7. Relasi, FK, dan Kardinalitas

| Parent | Child | Kardinalitas | Foreign key/reference | Catatan |
|---|---|---|---|---|
| `users` PB-02 | `ffs_lab_sessions` | 1:N | `ffs_lab_sessions.user_id` | User dapat memiliki banyak session historis. |
| `user_subscriptions` PB-20 | `ffs_lab_sessions` | 1:N | `subscription_id` | Setiap session merujuk assignment yang diperiksa. |
| `subscription_periods` PB-20 | `ffs_lab_sessions` | 1:N | `subscription_period_id` | Session paid mengacu period aktif ketika dimulai. |
| `subscription_package_versions` PB-15 | `ffs_lab_sessions` | 1:N | `package_version_id` | Snapshot referensi benefit. |
| Product master PB-24 | `ffs_lab_sessions` | 1:N | `product_id` | Satu produk dapat dibuka pada banyak session. |
| `ffs_lab_sessions` | `ffs_lab_usage_ledger` | 1:0..N | `session_id` | Premium umumnya 0; Plus satu debit dan kompensasi bila diperlukan. |
| `subscription_periods` PB-20 | `ffs_lab_usage_ledger` | 1:N | `subscription_period_id` | Menjadi quota bucket. |
| PB-22 FFS snapshot | `ffs_lab_sessions` | 1:N | `ffs_snapshot_ref` | Logical reference, bukan salinan data. |

**Referential integrity:** jika satu database/central schema, gunakan FK fisik untuk relasi internal yang disetujui. Bila modul lintas service, gunakan logical reference + contract validation. Jangan menghapus parent bersejarah yang telah memiliki session/ledger; gunakan soft retirement atau retention policy yang disetujui.

## 8. Index dan Unique Constraints yang Direkomendasikan

| Nama | Kolom/predicate | Tujuan |
|---|---|---|
| `uq_ffs_lab_session_number` | `session_number` UNIQUE | Nomor sesi unik. |
| `uq_ffs_lab_session_start_idem` | `(user_id, environment, start_idempotency_key)` UNIQUE | Mencegah duplicate start. |
| `uq_ffs_lab_session_ready_event` | `ready_event_ref` UNIQUE WHERE NOT NULL | Dedupe READY callback. |
| `idx_ffs_lab_session_user_status` | `(user_id, session_status, created_at DESC)` | Menampilkan session user dan mencari session aktif. |
| `idx_ffs_lab_session_idle` | `(session_status, last_activity_at)` WHERE `session_status='ACTIVE'` | Worker inactivity expiry. |
| `idx_ffs_lab_session_period` | `(subscription_period_id, session_status, created_at)` | Menelusuri session berdasarkan period. |
| `uq_ffs_usage_idempotency` | `idempotency_key` UNIQUE | Dedupe ledger command. |
| `uq_ffs_usage_session_debit` | `session_id` UNIQUE WHERE `entry_type='SESSION_DEBIT'` | Maksimal satu debit per session. |
| `idx_ffs_usage_period` | `(subscription_period_id, environment, created_at)` | Menghitung usage per period/environment. |
| `idx_ffs_usage_user_period` | `(user_id, subscription_period_id, benefit_code)` | Query quota user. |

Catatan implementasi: partial unique index syntax dapat berbeda menurut DBMS. Bila tidak didukung, enforce dengan unique conditional key atau transactional service constraint. Untuk usage Plus, unique index saja tidak cukup menghindari dua session berbeda melewati limit; tetap gunakan row/advisory lock atau serializable transaction per quota bucket.

## 9. API/Service Contract yang Dibutuhkan

### 9.1 `EvaluateFfsLabAccess`

**Input minimum:**
- `user_id` dari authenticated context, bukan request body yang dipercaya.
- `product_id`.
- `environment`.
- `requested_at` menggunakan clock server.

**Read dependency:**
- Account status PB-02.
- Current subscription assignment dan active period PB-20.
- Package version serta benefit `FFS_LAB` PB-15.
- Product/FFS availability PB-24/PB-22.

**Output minimum:**
- `allowed` boolean.
- `reason_code` bila denied.
- `package_code`, `package_version_id`, `access_mode`.
- `subscription_id`, `subscription_period_id`.
- `limit_value`, `limit_unit`, `sessions_used`, `sessions_remaining` untuk LIMITED.
- `period_starts_at`, `period_ends_at`.
- `environment`.

Output ini adalah evaluation result, bukan tabel entitlement baru. Jangan menerima `package_code`, `sessions_remaining`, atau `period_ends_at` sebagai fakta dari client.

### 9.2 `CreateFfsLabSession`

**Input minimum:** `product_id`, `environment`, `start_idempotency_key`, optional `request_correlation_id`.

**Output:** `session_id`, `session_number`, `session_status=INITIALIZING`, `access_mode`, `workspace_init_reference`, dan response code. Belum ada usage debit pada tahap ini.

### 9.3 `MarkFfsLabWorkspaceReady`

**Input internal/authenticated service:** `session_id`, `ready_event_ref`, `workspace_ref`, `ffs_snapshot_ref`, service identity/signature, correlation ID.

**Output:** status session, result `ACTIVE` atau `REJECTED`, ledger entry reference untuk Plus, reason code. Handler idempotent.

### 9.4 `TouchFfsLabSession` / `CloseFfsLabSession`

- Touch: `session_id` dan activity type dari authenticated client/service; server menetapkan timestamp.
- Close: `session_id`, close reason, actor context.
- Setiap operasi memvalidasi owner, session state, expiry, subscription entitlement, dan environment.

### 9.5 `AdjustFfsLabUsage`

Admin command only; memerlukan session/period reference, adjustment delta, reason, actor, approval reference, idempotency key. Authorization dan maker-checker disediakan PB-30. Client biasa tidak dapat memanggil command ini.

## 10. Ownership dan Sumber Data

| Data | Source of truth | Perlakuan PB-21 |
|---|---|---|
| User identity/status | PB-02 | Reuse/reference dan verifikasi. |
| Package code, package version, limit | PB-15 | Read-only evaluation; session menyimpan version snapshot reference. |
| Subscription status dan period boundary | PB-20 | Read-only verification; tidak menyalin current status menjadi subscription table PB-21. |
| Session ID/status/timestamps | PB-21 | Owned dan persisted. |
| Plus usage debit/reversal/adjustment | PB-21 | Owned append-only ledger. |
| Product identity | PB-24 | Simpan reference saja. |
| FFS source data/snapshot | PB-22 | Simpan external snapshot reference bila tersedia; jangan simpan payload FFS di session. |
| Analysis run/results | PB-22/PB-23 | Tidak disimpan pada tabel PB-21. |
| Admin roles/permissions/central audit | PB-30 | Reuse; PB-21 mengirim event/audit context. |

## 11. Data yang Tidak Boleh Disimpan di PB-21

1. Password, password hash, OTP, refresh token, access token, cookie/session secret.
2. Bank/e-wallet credentials, PIN, payment OTP, CVV, atau data kartu.
3. Copy penuh package master/benefit matrix atau subscription lifecycle.
4. Copy penuh FFS data, NAV, AUM, holdings, asset allocation, dan dokumen fund fact sheet.
5. Hasil analisis, personal risk advice, rekomendasi buy/sell, atau Advanced Simulation output milik PB-22/PB-23.
6. Raw request header atau payload yang mengandung secret/PII yang tidak diperlukan.
7. Browser-reported package, quota, timestamp, subscription status, atau session status sebagai authoritative facts.

## 12. Security, Privacy, Consistency, dan Retention

- Entitlement evaluation wajib server-side dan fail-closed bila PB-15/PB-20 tidak tersedia.
- User hanya dapat melihat/menggunakan session miliknya.
- Session ID bukan bearer credential. Semua operasi tetap membutuhkan authenticated context dan owner check.
- READY callback wajib service-to-service authenticated dan idempotent.
- Waktu readiness, activity, close, timeout, dan period evaluation bersumber dari server.
- Environment DEMO/SANDBOX/LIVE dipisahkan pada query, unique key scope, dan service credential.
- Ledger usage bersifat append-only; tidak boleh hard delete atau update debit historis.
- Admin adjustment memerlukan permission khusus, reason, approval, dan audit PB-30.
- Terapkan rate limit untuk start, heartbeat, reconnect, dan callback.
- Hindari menyimpan data personal yang tidak relevan. `user_id` adalah reference internal, bukan PII tambahan.
- Retention session dan usage ledger ditetapkan bersama legal/compliance PB-30. Jangan menghapus ledger yang masih diperlukan untuk sengketa entitlement, audit, atau kewajiban retensi.

## 13. Migration dan Implementasi Bertahap

1. Pastikan `users` PB-02, package entities PB-15, subscription entities PB-20 dan product reference PB-24 tersedia pada central schema.
2. Tetapkan dependency migration tanpa membuat duplicate user/package/subscription/product tables.
3. Buat enum/check untuk `session_status`, `access_mode_snapshot`, `environment`, `entry_type`, `reason_code` sesuai standard project.
4. Buat `ffs_lab_sessions` dengan FK/logical references, start idempotency, READY idempotency, ownership indexes, dan idle index.
5. Buat `ffs_lab_usage_ledger` dengan unique debit per session, idempotency key, signed quantity, period/user/environment indexes, dan append-only enforcement.
6. Definisikan transaction lock strategy untuk quota bucket per `subscription_period_id` agar concurrent session tidak melewati limit.
7. Definisikan internal service authentication serta READY event contract dengan PB-22.
8. Definisikan session context contract untuk PB-22 dan PB-23; modul pemakai tetap memvalidasi permission saat operasi.
9. Integrasikan audit/outbox PB-30 untuk grant/deny, session lifecycle, timeout, revoke, dan adjustment.
10. Tambahkan worker inactivity expiry 30 menit; request path harus tetap memvalidasi idle threshold.
11. Lakukan migration test, backfill tidak diperlukan pada baseline karena PB-21 belum memiliki histori session lama.
12. Uji environment isolation, rollback, duplicate callback, race condition, dan recovery setelah service/database interruption.

## 14. Test Data dan Query Validasi

| Skenario | Data/Setup | Expected result |
|---|---|---|
| Free | Package Free, benefit NO_ACCESS | Access denied; no session. |
| Basic | Package Basic, benefit NO_ACCESS | Access denied; no session. |
| Plus, usage 0/3 | Period active, benefit LIMITED limit 3 | Session INITIALIZING; no debit until READY. |
| Plus, READY | Session valid and workspace READY | ACTIVE + exactly one debit. |
| Plus, usage 3/3 | Three net debits in same period | New session denied. |
| Plus, next period | New active `subscription_period_id` | Usage starts at 0 for new period. |
| Plus, failed load | Session fails before READY | No debit. |
| Premium | Benefit FULL and active period | Session ACTIVE; no Plus debit. |
| Duplicate READY | Same `ready_event_ref` repeated | One debit only. |
| Race condition | Two READY callbacks, one slot left | One ACTIVE; other rejected. |
| Idle timeout | `last_activity_at` older than 30 minutes | EXPIRED; request rejected. |
| Cross-user access | Different authenticated user accesses session | Denied; no data leakage. |
| Subscription expiry | Active session but period `ends_at <= now` | Operation denied/revoked. |
| Adjustment | Authorized approved correction | Compensating ledger row; history preserved. |

## 15. Risiko Implementasi dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Debit dibuat saat request init, bukan READY | Kuota habis walau workspace gagal load | Pisahkan INITIALIZING dari READY; debit atomik saat activation. |
| Browser menentukan package/quota | Privilege escalation/kuota tidak valid | Semua entitlement dihitung dari PB-15/PB-20 server-side. |
| Race condition | Lebih dari tiga sesi Plus | Lock quota bucket dan transaksi serializable/atomic. |
| READY callback duplicate | Double debit | Unique event ref, idempotency key, unique debit per session. |
| Period dihitung sebagai bulan kalender | Reset/usage salah | Gunakan `subscription_period_id` PB-20. |
| Premium dianggap bebas semua batas teknis | Abuse/outage | `FULL` hanya menghapus kuota paket; capacity/fair-use/security tetap berlaku. |
| PB-21 menduplikasi tabel PB-20/PB-15 | Data konflik | Reuse reference dan bounded-context ownership. |
| Worker expiry terlambat | Session aktif lebih dari 30 menit idle | Validasi inactivity di setiap request selain scheduled worker. |
| Session menjadi credential | Session hijack | Wajib authenticated user + ownership check; opaque session ID bukan token. |
| Koreksi mengubah histori | Audit trail hilang | Append-only ledger dan compensating entries. |

## 16. Ringkasan Keputusan Database

- **Database diperlukan:** Ya.
- **Entitas baru:** `ffs_lab_sessions` dan `ffs_lab_usage_ledger`.
- **Tidak membuat:** `ffs_user_entitlements`, `ffs_lab_session_events`, `subscription` copy, package/benefit copy, product copy, FFS data copy, atau Advanced Simulation usage table.
- **Source of truth entitlement:** PB-15 package benefit + PB-20 subscription assignment/active period.
- **Source of truth session:** `ffs_lab_sessions` milik PB-21.
- **Source of truth Plus usage:** `ffs_lab_usage_ledger` milik PB-21.
- **Kuota:** maksimal tiga debit per active subscription period untuk Plus; reset mengikuti `subscription_period_id`; no rollover.
- **Debit timing:** hanya ketika workspace READY; tidak ada debit jika load gagal sebelum READY.
- **Premium:** full access selama subscription aktif; tidak memakai limit tiga sesi Plus, tetapi session tetap dicatat.
- **Timeout:** 30 menit tanpa aktivitas valid.
- **Integrasi:** PB-15, PB-20, PB-22, PB-23, PB-24, PB-30.
- **FC Markdown:** tidak dibuat. Mermaid disimpan di UF-21; PNG hanya artefak visual tambahan.
