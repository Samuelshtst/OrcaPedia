# DT-20: Database Requirement — Subscription Activation & Lifecycle Management

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-20 |
| ID Product Backlog | PB-20 |
| Nama fitur | Subscription Activation & Lifecycle Management |
| Urutan prioritas | 21 dari 30 |
| Prioritas | Must |
| Fase | Phase 2 |
| Keputusan database | **Perlu — 4 entitas baru** |
| Entitas baru | `user_subscriptions`, `subscription_periods`, `subscription_status_history`, `subscription_benefit_ledger` |
| Entitas existing yang digunakan | `users` (PB-02), `subscription_packages`, `subscription_package_versions`, `subscription_package_benefits` (PB-15), `orders`, `order_items` (PB-17), payment verified event/reference (PB-19), RBAC/audit/outbox PB-30/platform |
| Dokumen terkait | US-20, UF-20, PRD §5.5, §5.9, §7.3–§7.5, §8.4, §8.6; BR-05, BR-11–BR-18, BR-21–BR-27, BR-31–BR-35; DT-15, DT-17, DT-19, DT-30 |

## 2. Tujuan Database Requirement

Menentukan penyimpanan subscription assignment per pengguna, periode akses berbayar, histori perubahan lifecycle, dan ledger kredit Level 3 untuk paket Plus. Database harus mendukung aktivasi setelah fulfillment PB-17, renewal manual, expiration, entitlement evaluation, idempotency, concurrency, audit, serta pemisahan hak akses subscription dari pembelian konten satuan.

PB-20 menjadi source of truth untuk hubungan pengguna dengan paket subscription, periode subscription, status lifecycle, dan kredit Level 3 Plus. Master paket, version harga/terms, dan benefit katalog tetap menjadi milik PB-15. Order dan item pembelian tetap milik PB-17. Payment attempt dan verified payment facts tetap milik PB-19. PB-20 tidak mengaktifkan subscription dari callback payment secara langsung; PB-17 mengirim fulfillment command setelah order dinyatakan eligible.

Satu user hanya boleh memiliki satu subscription assignment current/active pada suatu waktu. Riwayat paket sebelumnya tetap disimpan. Paid subscription memiliki period dengan batas waktu yang eksplisit. Free assignment tidak memiliki billing period/expiry. Hak akses paket dibaca dari package version dan active period. Tidak perlu membuat tabel umum `user_entitlements` terpisah untuk setiap benefit karena itu akan menduplikasi matriks benefit PB-15 dan berisiko tidak konsisten. Entitlement dasar dihitung server-side dari subscription status + active period + package benefits.

## 3. Keputusan Kebutuhan Database

**Perlu database — 4 entitas baru.** Penyimpanan persisten dibutuhkan karena subscription bertahan melewati sesi login, pembayaran asynchronous, renewal manual, batas periode, expiry job, perubahan package version, dan pemakaian kredit. Local storage/browser state tidak cukup untuk menentukan entitlement yang bernilai komersial.

### 3.1 Entitas Baru

| No. | Entitas | Status | Fungsi |
|---:|---|---|---|
| 1 | `user_subscriptions` | Baru | Header subscription assignment pengguna, package version reference, lifecycle status, renewal mode, source order dan concurrency version. Menyimpan baik assignment Free maupun paid. |
| 2 | `subscription_periods` | Baru | Setiap periode paid subscription yang memiliki sequence, start/end, package version, action, dan source order/payment verification reference. |
| 3 | `subscription_status_history` | Baru | Append-only histori transisi status/plan, trigger, actor, reason, source event dan correlation. |
| 4 | `subscription_benefit_ledger` | Baru | Grant, redemption, expiry, dan adjustment kredit Level 3 Plus per period; balance merupakan hasil agregasi ledger. |

### 3.2 Entitas yang Tidak Dibuat

| Kebutuhan | Pemilik | Keputusan PB-20 |
|---|---|---|
| User/account | PB-02 | Reuse `users.id`; tidak membuat `user_profiles`/`subscription_users`. |
| Subscription package master | PB-15 | Reuse `subscription_packages`. |
| Price/terms/benefit version | PB-15 | Reuse immutable `subscription_package_versions` dan `subscription_package_benefits`. |
| Order/order item/order lifecycle | PB-17 | Reuse `orders` dan `order_items`; simpan logical reference dan snapshot metadata minimum. |
| Payment attempt/payment status/provider event | PB-19 | Reuse verified payment/order reference; tidak membuat tabel payment kedua. |
| Purchased Level 3 content ownership/My Library | PB-16 | Tetap PB-16; PB-20 hanya memeriksa/mengelola kredit Plus melalui contract. |
| Level 2 Free quota window | PB-12 | Tidak membuat quota table PB-12 di PB-20. |
| FFS Lab session/usage ledger | PB-21 | PB-20 menyediakan plan entitlement; session counter dan use record milik PB-21. |
| Advanced Simulation usage | PB-23 | PB-20/PB-15 menyediakan benefit; execution/usage ledger milik PB-23. |
| Generic `user_entitlements` table | Tidak diperlukan pada baseline | Entitlement umum dihitung dari subscription + period + package benefit. Avoid duplicate grant table. |
| Auto-renew payment mandate/card token | Belum disetujui | Tidak dibuat untuk baseline manual renewal. |
| Refund/chargeback/settlement ledger | Belum ditetapkan | Tidak dibuat pada scope ini. |
| RBAC/admin/audit logs | PB-30 | Reuse central roles, permissions, audit. PB-20 tetap menyimpan subscription lifecycle history/credit ledger domain-specific. |

## 4. Relational Overview

```text
PB-02 users (owner PB-02)
  | 1
  |----< user_subscriptions (owner PB-20)
                 | 1
                 |----< subscription_periods
                 |             | 1
                 |             |----< subscription_benefit_ledger
                 |
                 |----< subscription_status_history

PB-15 subscription_packages
  |---- user_subscriptions.package_id (logical/physical reference)
PB-15 subscription_package_versions
  |---- user_subscriptions.package_version_id
  |---- subscription_periods.package_version_id
  |---- subscription_benefit_ledger.package_version_id (snapshot/reference)
PB-15 subscription_package_benefits
  |---- entitlement evaluation by benefit_code/access_mode/limit

PB-17 orders/order_items (owner PB-17)
  |---- user_subscriptions.source_order_id (logical reference)
  |---- subscription_periods.source_order_id (logical reference)
PB-19 verified payment event / attempt reference (owner PB-19)
  |---- subscription_periods.verified_payment_reference (logical reference)

PB-16 content purchase ownership (separate)
  |---- may request/redeem Plus Level 3 credit through PB-20 contract
PB-21 FFS Lab session/usage (separate)
PB-23 Advanced Simulation usage (separate)
PB-30 users/roles/audit/outbox (shared infrastructure)
```

**Catatan relasi lintas domain:** `user_id`, `package_id`, `package_version_id`, `order_id`, `order_item_id`, `verified_payment_reference`, `actor_user_id`, dan downstream resource reference dapat menjadi FK fisik hanya jika central schema dan migration dependency disetujui. Pada modular service terpisah gunakan logical reference + API/event contract; jangan membuat circular dependency atau salinan tabel owner. Jangan membuat FK ke payment provider event jika event disimpan dalam bounded context terpisah; simpan stable verified event ID/reference.

## 5. Detail Struktur Entitas

### 5.1 `user_subscriptions` — Subscription Assignment Header

Satu record mewakili satu assignment paket untuk satu user, termasuk Free default atau paid subscription. Ketika user pindah dari Free ke paid, histori Free dipertahankan dan paid assignment dibuat/diaktifkan. Jika desain produk memilih satu record lifecycle yang berubah paket, history harus tetap merekam transisi; baseline tabel ini mendukung histori assignment yang jelas dengan satu current assignment per user.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID internal subscription assignment. |
| `subscription_number` | VARCHAR(50) | UNIQUE | Ya | Nomor subscription yang dapat ditampilkan pada account/operations. |
| `user_id` | UUID | Logical/physical FK `users.id` PB-02 | Ya | Pengguna pemilik subscription. |
| `package_id` | UUID | Logical/physical ref `subscription_packages.id` PB-15 | Ya | Identitas stabil paket. |
| `package_version_id` | UUID | Logical/physical ref `subscription_package_versions.id` PB-15 | Ya | Versi benefit/terms yang berlaku pada assignment saat ini. |
| `subscription_kind` | VARCHAR(20) | — | Ya | `FREE` atau `PAID`. |
| `subscription_status` | VARCHAR(20) | — | Ya | `ACTIVE`, `EXPIRED`, `SUSPENDED`, `CANCELLED`, `TERMINATED`. `ACTIVE` tetap harus lulus validasi periode pada paid plan. |
| `renewal_mode` | VARCHAR(30) | — | Ya | `MANUAL` sebagai baseline; `EXPLICIT_AUTO_RENEW` hanya setelah fitur + consent resmi. |
| `auto_renew_consent_version` | VARCHAR(50) | — | Tidak | Versi consent bila auto renewal kelak diaktifkan. |
| `auto_renew_consented_at` | TIMESTAMPTZ | — | Tidak | Timestamp consent eksplisit; wajib jika renewal mode auto. |
| `started_at` | TIMESTAMPTZ | — | Ya | Waktu assignment dibuat/berlaku pertama kali. |
| `ended_at` | TIMESTAMPTZ | — | Tidak | Waktu assignment tidak lagi current/berlaku, jika ada. |
| `end_reason_code` | VARCHAR(60) | — | Tidak | `REPLACED_BY_PAID`, `PERIOD_EXPIRED`, `ADMIN_TERMINATION`, `POLICY_CANCELLATION`, dll. |
| `source_order_id` | UUID | Logical ref `orders.id` PB-17 | Tidak | Order awal yang menyebabkan paid assignment. NULL untuk Free. |
| `source_order_item_id` | UUID | Logical ref `order_items.id` PB-17 | Tidak | Item paket yang dibeli. |
| `last_fulfillment_event_id` | VARCHAR(120) | — | Tidak | Stable event/command reference terakhir yang berhasil diproses. |
| `environment` | VARCHAR(20) | — | Ya | `LIVE`, `SANDBOX`, atau `DEMO`; environment harus terisolasi. |
| `row_version` | BIGINT | — | Ya | Optimistic locking/concurrency version. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu pembuatan. |
| `updated_at` | TIMESTAMPTZ | — | Ya | Waktu perubahan. |

**Constraints dan validasi:**
- `subscription_number` unique; `user_id` wajib dan harus cocok dengan user pada order/event.
- `subscription_kind = FREE` harus merujuk package code `FREE`, version harga 0 dan `NO_EXPIRY`; `source_order_id`/`source_order_item_id` null; `renewal_mode=MANUAL`.
- `subscription_kind = PAID` harus merujuk package selain FREE dan membutuhkan paid period yang valid serta source order/fulfillment reference.
- `renewal_mode=EXPLICIT_AUTO_RENEW` hanya diizinkan jika consent version dan timestamp tersedia; tidak digunakan dalam baseline.
- Maksimal satu assignment `ACTIVE/current` per kombinasi `user_id + environment`; implementasikan partial unique index atau tabel pointer current yang disetujui arsitek. Jangan mengandalkan UI untuk mencegah duplikasi.
- `ended_at` harus lebih besar/sama dengan `started_at` bila terisi.
- Package version yang direferensikan tidak boleh dihapus; version retired tetap dibaca untuk histori.
- Transisi status melalui service/command terkontrol, bukan update bebas dari client.
- Perubahan package version tidak mengubah period historis atau snapshot order yang sudah ada.

**Catatan model histori:** `user_subscriptions` merepresentasikan assignment plan yang memiliki lifecycle. Bila implementasi memilih satu subscription ID yang sama untuk upgrade, record `subscription_status_history` wajib menyimpan from/to package version dan period reference. Bila implementasi membuat assignment baru, assignment lama harus ditutup dalam transaksi yang sama. Pilihan fisik record replacement ditetapkan pada system design, tetapi unique current assignment dan traceability wajib dipertahankan.

### 5.2 `subscription_periods` — Paid Subscription Period

Satu record mewakili satu billing/access period berbayar. Free tidak memiliki row period. Renewal menghasilkan row period baru dan tidak menimpa histori periode lama.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID periode subscription. |
| `subscription_id` | UUID | FK `user_subscriptions.id` | Ya | Subscription assignment pemilik periode. |
| `period_sequence` | INTEGER | — | Ya | Nomor period berurutan dalam subscription. |
| `package_version_id` | UUID | Logical/physical ref PB-15 `subscription_package_versions.id` | Ya | Versi paket yang berlaku selama periode ini. |
| `period_action` | VARCHAR(20) | — | Ya | `NEW`, `RENEWAL`, atau `UPGRADE`, mengikuti action PB-17. |
| `period_status` | VARCHAR(20) | — | Ya | `SCHEDULED`, `ACTIVE`, `EXPIRED`, `VOIDED`, `UNDER_REVIEW`. |
| `starts_at` | TIMESTAMPTZ | — | Ya | Awal akses, inclusive; timestamp disimpan UTC. |
| `ends_at` | TIMESTAMPTZ | — | Ya | Batas akhir akses, exclusive; dihitung sebagai satu bulan kalender sesuai aturan yang dikonfigurasi. |
| `source_order_id` | UUID | Logical ref PB-17 `orders.id` | Ya | Order yang membayar periode. |
| `source_order_item_id` | UUID | Logical ref PB-17 `order_items.id` | Ya | Item paket pada order. |
| `verified_payment_reference` | VARCHAR(120) | Logical ref PB-19 | Ya | Reference stable ke payment verification fact yang diterima PB-17. Hindari raw provider payload. |
| `fulfillment_event_id` | VARCHAR(120) | — | Ya | Event/command idempotency key dari PB-17. |
| `previous_period_id` | UUID | FK `subscription_periods.id` | Tidak | Periode predecessor jika renewal berurutan. |
| `price_amount_snapshot` | BIGINT | — | Ya | Harga order snapshot dalam IDR rupiah penuh. |
| `currency_code` | CHAR(3) | — | Ya | `IDR` untuk baseline Indonesia. |
| `terms_version_snapshot` | VARCHAR(50) | — | Tidak | Versi terms/offer dari package version/order. |
| `effective_policy_snapshot` | JSONB | — | Tidak | Hanya metadata policy adjustment/effective date yang disetujui; jangan menyimpan arbitrary payload. |
| `activated_at` | TIMESTAMPTZ | — | Ya | Waktu aktivasi yang diputuskan PB-20. |
| `expired_at` | TIMESTAMPTZ | — | Tidak | Waktu saat lifecycle worker memproyeksikan period expired. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu pembuatan. |

**Constraints dan validasi:**
- Unique (`subscription_id`, `period_sequence`); `period_sequence > 0`.
- Unique (`source_order_id`, `source_order_item_id`) untuk memastikan satu order item tidak mengaktifkan period lebih dari sekali.
- `ends_at > starts_at`; akses berlaku pada `starts_at <= now < ends_at`.
- Tidak boleh ada overlapping period aktif untuk user/environment kecuali model upgrade yang disetujui dan transition-nya terdefinisi eksplisit.
- Renewal sebelum expiry dimulai pada `previous_period.ends_at`; renewal setelah expiry mengikuti effective time pada fulfillment contract.
- Satu bulan kalender tidak boleh dipaksa menjadi 30 hari; aturan EOM/leap-year harus ditetapkan dan diuji.
- `verified_payment_reference` wajib untuk LIVE paid period. Demo/simulation wajib ditandai environment dan mempunyai simulator reference, tidak dapat dipakai oleh production.
- Period status tidak dapat diedit dari frontend; perubahan dicatat di history.
- Package version harus sama dengan package snapshot di order item PB-17.
- `price_amount_snapshot >= 0`; paid subscription period harus bernilai positif kecuali approved zero-price campaign yang kelak mempunyai policy sendiri.

### 5.3 `subscription_status_history` — Append-only Lifecycle History

Mencatat assignment, activation, renewal, package transition, expiry, suspend, reinstate, cancel/terminate, period correction dan perubahan penting lainnya. Histori tidak digunakan sebagai satu-satunya sumber current status; current projection ada di `user_subscriptions`/`subscription_periods`.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID histori. |
| `subscription_id` | UUID | FK `user_subscriptions.id` | Ya | Subscription terkait. |
| `period_id` | UUID | FK `subscription_periods.id` | Tidak | Period terkait bila event bersifat period-specific. |
| `event_type` | VARCHAR(40) | — | Ya | `FREE_ASSIGNED`, `ACTIVATED`, `RENEWED`, `UPGRADED`, `EXPIRED`, `SUSPENDED`, `REINSTATED`, `CANCELLED`, `TERMINATED`, `CORRECTED`. |
| `from_status` | VARCHAR(20) | — | Tidak | Status sebelum perubahan. |
| `to_status` | VARCHAR(20) | — | Tidak | Status sesudah perubahan. |
| `from_package_version_id` | UUID | Logical ref PB-15 | Tidak | Version sebelum perubahan paket. |
| `to_package_version_id` | UUID | Logical ref PB-15 | Tidak | Version sesudah perubahan paket. |
| `reason_code` | VARCHAR(60) | — | Ya | Reason standar, mis. `ORDER_FULFILLMENT`, `PERIOD_RENEWAL`, `PERIOD_END`, `ADMIN_SUSPEND`. |
| `source_type` | VARCHAR(30) | — | Ya | `PB02_EVENT`, `PB17_COMMAND`, `LIFECYCLE_WORKER`, `ADMIN`, `RECONCILIATION`. |
| `source_event_id` | VARCHAR(120) | — | Tidak | Stable event/command reference. |
| `actor_user_id` | UUID | Logical ref PB-02/PB-30 | Tidak | Actor admin bila ada. Null untuk system actor. |
| `correlation_id` | VARCHAR(120) | — | Tidak | Distributed trace/correlation reference. |
| `safe_metadata` | JSONB | — | Tidak | Allowlisted safe fields only; tidak berisi payment secret/raw payload. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu event dicatat. |

**Constraints dan validasi:**
- Append-only: aplikasi tidak boleh update/delete row; correction dilakukan dengan event baru.
- Unique dedupe key (`source_type`, `source_event_id`, `event_type`) jika source event tersedia.
- `from_status`/`to_status` harus sesuai transition matrix.
- Actor admin harus berasal dari authenticated RBAC identity; system source memiliki actor null/technical identity.
- Reason code wajib untuk suspend/cancel/terminate/correction.
- Metadata disanitasi dan berukuran terbatas; hindari menyimpan PII dan snapshot penuh user/order/payment.

### 5.4 `subscription_benefit_ledger` — Plus Level 3 Credit Ledger

Ledger mencatat movement kredit Level 3 dari paket Plus. Saldo dihitung dari agregasi entry ledger per subscription period dan `benefit_code`. Grant dibuat satu kali pada awal period Plus; redemption dilakukan melalui contract PB-16; sisa kredit ditutup ketika period berakhir. Tidak ada kolom balance yang dapat diubah bebas sebagai source of truth.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID ledger entry. |
| `subscription_id` | UUID | FK `user_subscriptions.id` | Ya | Subscription pemilik kredit. |
| `subscription_period_id` | UUID | FK `subscription_periods.id` | Ya | Period yang menghasilkan kredit. |
| `package_version_id` | UUID | Logical/physical ref PB-15 | Ya | Versi paket Plus yang menetapkan benefit. |
| `benefit_code` | VARCHAR(60) | — | Ya | `LEVEL_3_ACCESS` untuk baseline credit ledger ini. |
| `entry_type` | VARCHAR(20) | — | Ya | `GRANT`, `REDEEM`, `EXPIRE`, `ADJUSTMENT`, `REVERSAL`. |
| `quantity_delta` | INTEGER | — | Ya | Delta kredit; grant positif, redeem/expire negatif, adjustment sesuai policy. |
| `balance_after` | INTEGER | — | Tidak | Optional cached projection untuk read; bukan satu-satunya source of truth dan harus konsisten dengan ledger. |
| `source_module` | VARCHAR(30) | — | Ya | `PB20`, `PB16`, `ADMIN`, `LIFECYCLE_WORKER`. |
| `source_reference` | VARCHAR(120) | — | Tidak | Order/content fulfillment/event/approval reference. |
| `idempotency_key` | VARCHAR(160) | UNIQUE | Ya | Mencegah grant/redeem/expire/adjustment duplikat. |
| `reason_code` | VARCHAR(60) | — | Ya | `PLUS_PERIOD_GRANT`, `CONTENT_REDEMPTION`, `PERIOD_END_UNUSED_CREDIT`, `APPROVED_CORRECTION`. |
| `expires_at` | TIMESTAMPTZ | — | Tidak | Batas masa berlaku kredit; sama dengan period end untuk Plus. |
| `actor_user_id` | UUID | Logical ref PB-02/PB-30 | Tidak | Actor jika manual/admin. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu entry. |

**Constraints dan validasi:**
- Foreign key `subscription_id` dan `subscription_period_id` harus konsisten (period milik subscription yang sama).
- `quantity_delta` tidak boleh 0; grant tiga kredit hanya untuk eligible Plus package version.
- Unique idempotency key wajib; satu period hanya boleh memiliki satu initial grant `LEVEL_3_ACCESS`.
- Balance dihitung dari `SUM(quantity_delta)` per period/benefit. Hasil tidak boleh negatif.
- Redemption memerlukan period aktif, subscription Plus ACTIVE, dan sisa saldo mencukupi.
- Entry `EXPIRE` menutup kredit tersisa pada `ends_at`; tidak ada carry-forward ke period baru.
- Ledger bersifat append-only. Pembetulan menggunakan adjustment/reversal entry baru dengan reason dan actor/approval.
- Konten yang berhasil di-redeem tetap harus memperoleh ownership di PB-16; PB-20 ledger tidak menggantikan My Library entitlement.

## 6. Status Model dan Transition Rules

### 6.1 Status Subscription

| Status | Makna | Hak akses paket paid |
|---|---|---|
| `ACTIVE` | Assignment berlaku. Untuk paid, tetap membutuhkan period aktif pada waktu pemeriksaan. | Diizinkan sesuai benefit dan period. |
| `EXPIRED` | Masa akses terakhir berakhir dan tidak ada period berikutnya yang aktif. | Ditolak. |
| `SUSPENDED` | Dihentikan sementara berdasarkan policy/operasi berwenang. | Ditolak selama suspend. |
| `CANCELLED` | Assignment dibatalkan sesuai cancellation policy. | Ditolak berdasarkan effective time/policy. |
| `TERMINATED` | Assignment dihentikan secara final. | Ditolak. |

### 6.2 Status Period

| Status | Makna |
|---|---|
| `SCHEDULED` | Period telah dibuat tetapi `starts_at` belum tercapai. |
| `ACTIVE` | Period berada pada interval `starts_at <= now < ends_at`. |
| `EXPIRED` | `now >= ends_at`, tidak ada successor yang mengambil alih akses, dan period ditutup. |
| `VOIDED` | Period dibatalkan melalui koreksi/policy yang disetujui sebelum/selama aktivasi. |
| `UNDER_REVIEW` | Terdapat mismatch/order/payment/adjustment yang memerlukan review. |

### 6.3 Transition Baseline

- Free assignment: tidak ada → `ACTIVE` (kind `FREE`, no expiry).
- Paid NEW: Free/none → `ACTIVE` setelah command fulfillment eligible; period dibuat.
- Renewal: active/expired paid → period baru `SCHEDULED` atau `ACTIVE` tergantung effective time; sequence bertambah.
- Expiry: paid active → `EXPIRED` saat akhir period tercapai dan tidak ada successor yang valid.
- Suspend: active → `SUSPENDED` oleh operasi berwenang.
- Reinstate: suspended → active hanya jika paid period masih valid atau approval/policy menyatakan effective state lain.
- Upgrade: package version transition hanya setelah action `UPGRADE` dan policy/effective time valid.
- Downgrade: unsupported pada baseline PB-17; tidak ada transition otomatis.
- Cancellation/termination: mengikuti policy formal; tidak menyimpulkan refund/prorata.

## 7. Index dan Query Pattern

| Index/Constraint | Kolom | Tujuan |
|---|---|---|
| `uq_subscription_number` | `user_subscriptions.subscription_number` UNIQUE | Lookup subscription. |
| `idx_user_subscriptions_user_status` | `user_subscriptions.user_id, subscription_status` | Cari assignment milik user. |
| `uq_user_current_subscription` | Partial unique `user_id, environment WHERE subscription_status='ACTIVE' AND ended_at IS NULL` | Maksimal satu active/current assignment per environment; gunakan predicate sesuai model current pointer. |
| `idx_subscription_period_active_window` | `subscription_periods.subscription_id, starts_at, ends_at, period_status` | Evaluasi active period. |
| `uq_subscription_period_sequence` | `subscription_id, period_sequence` UNIQUE | Urutan period. |
| `uq_subscription_period_order_item` | `source_order_id, source_order_item_id` UNIQUE | Mencegah satu item mengaktifkan period ganda. |
| `idx_subscription_period_expiry` | `period_status, ends_at` | Reminder/expiry worker. |
| `idx_subscription_history_timeline` | `subscription_id, created_at DESC` | Histori user/operations. |
| `uq_subscription_history_source_event` | `source_type, source_event_id, event_type` UNIQUE (partial bila nullable) | Dedupe lifecycle event. |
| `uq_subscription_benefit_idempotency` | `idempotency_key` UNIQUE | Dedupe ledger. |
| `idx_benefit_ledger_period` | `subscription_period_id, benefit_code, created_at` | Hitung saldo period. |

## 8. Idempotency, Concurrency, dan Transaction Integrity

1. **Default Free idempotency:** unique event ID/account activation source key. Pemeriksaan serta insert harus atomik. Retry tidak boleh menghasilkan assignment ganda.
2. **Paid fulfillment idempotency:** gunakan `fulfillment_event_id` dan unique order item source. Command dengan key sama/fingerprint sama mengembalikan acknowledgement sebelumnya; key sama/fingerprint berbeda menjadi conflict.
3. **Activation transaction:** perubahan `user_subscriptions`, insert `subscription_periods`, status history, initial credit grant, dan outbox event berada dalam satu transaction boundary sesuai arsitektur.
4. **One current assignment:** gunakan unique partial constraint/locking berdasarkan user + environment sehingga concurrent `NEW`/`RENEWAL` tidak menghasilkan dua assignment aktif.
5. **Period sequencing:** lock subscription row atau optimistic version saat menentukan next `period_sequence` dan previous period. Unique constraint tetap menjadi final guard.
6. **Calendar interval:** perhitungan `MONTH x 1` menggunakan shared domain function/timezone rule yang sama untuk checkout, renewal, display, dan expiry. Jangan menghitung `30 days` sebagai pengganti bulan kalender.
7. **No overlap:** period active/scheduled tidak boleh overlap secara tidak sengaja. Upgrade/plan transition menggunakan policy/effective date eksplisit dan validasi exclusion/transaction.
8. **Credit grant:** unique key (`subscription_period_id`, `benefit_code`, `GRANT`) memastikan satu grant tiga kredit per Plus period.
9. **Credit redemption:** transaksi saldo harus atomic. Lock ledger aggregate/materialized balance atau gunakan serializable/optimistic concurrency untuk mencegah double spend lintas device.
10. **Ledger immutability:** jangan update saldo sebagai satu-satunya bukti; tulis ledger entry dan perbarui optional projection secara atomik.
11. **Expiry authorization:** entitlement check membandingkan server timestamp dengan `starts_at`/`ends_at`; worker delay tidak memperpanjang akses.
12. **Outbox:** buat `SubscriptionActivated`, `SubscriptionRenewed`, `SubscriptionExpired`, `SubscriptionSuspended`, dan benefit event dalam transaction yang sama dengan state write. Downstream wajib idempotent.
13. **Late payment:** PB-20 hanya memproses bila PB-17 mengirim fulfillment eligible. PB-19 success fact yang terlambat tidak menjadi izin aktivasi mandiri.
14. **Environment isolation:** subscription ID, order/payment reference, and event must carry environment. Demo event cannot cross into LIVE.

## 9. Data Ownership dan Source

| Data | Owner | Peran PB-20 |
|---|---|---|
| User identity/account status | PB-02 | Reuse user ID; listen to account activation event. |
| Package identity | PB-15 | Reference `subscription_packages`. |
| Package version/price/interval/terms | PB-15 | Reference `subscription_package_versions`; keep order terms snapshot where needed. |
| Package benefit definitions | PB-15 | Evaluate entitlement by benefit code/access mode/limit. |
| User subscription assignment/status | PB-20 | Source of truth in `user_subscriptions`. |
| Paid subscription period | PB-20 | Source of truth in `subscription_periods`. |
| Subscription lifecycle history | PB-20 | Append-only `subscription_status_history`. |
| Plus Level 3 credit balance/ledger | PB-20 | Source of truth in `subscription_benefit_ledger`; PB-16 calls redemption contract. |
| Order/order item and order lifecycle | PB-17 | Validate/read; source reference only. PB-17 invokes fulfillment and owns completed status. |
| Payment attempt/payment verification | PB-19 | Trust only verified fact forwarded by PB-17; reference only. |
| Purchased content/My Library entitlement | PB-16 | PB-20 does not own; only provides Plus credit eligibility/debit contract. |
| Free Level 2 quota | PB-12 | Not owned or calculated by PB-20. |
| FFS Lab session count/access execution | PB-21 | PB-20 provides plan entitlement; PB-21 owns session ledger. |
| Advanced Simulation usage | PB-23 | PB-20/PB-15 provides benefit; PB-23 owns execution ledger. |
| Admin role/permission/audit | PB-30 | Reuse; PB-20 writes business history and emits safe audit context. |

## 10. Data yang Tidak Boleh Disimpan PB-20

1. Password, password hash, OTP, session token atau secret akun; dimiliki PB-02/PB-03 sesuai domain.
2. API key/payment provider signing secret, PIN, password bank/e-wallet, payment OTP, CVV, kartu penuh, atau saldo rekening.
3. Raw provider webhook/payment payload; PB-19 menyimpan safe metadata/event reference sesuai kebijakan.
4. Duplicate package master/price/benefit catalog dari PB-15.
5. Duplicate order/order item/invoice data dari PB-17.
6. Duplicate payment attempt/payment status/provider event dari PB-19.
7. Purchased content ownership atau My Library rows yang dimiliki PB-16.
8. Level 2 quota window yang dimiliki PB-12.
9. FFS Lab session/usage records yang dimiliki PB-21.
10. Advanced Simulation run/usage records yang dimiliki PB-23.
11. User investment assets, RDN balance, mutual fund subscription/redemption, atau dana investasi.
12. Data PII tidak relevan pada `safe_metadata`, status history, atau credit ledger.

## 11. Retensi, Privacy, dan Security

- User subscription, period, source references, status history dan credit ledger diperlakukan sebagai catatan transaksi/layanan penting; retention period dan archive schedule harus disetujui legal/compliance sebelum live.
- Akses read/write mengikuti owner authorization: pengguna hanya dapat membaca subscription miliknya; operations/admin memakai RBAC PB-30.
- Perubahan period, expiry date, package version, status, serta credit ledger memerlukan service authorization, audit dan reason code.
- `subscription_status_history` dan `subscription_benefit_ledger` append-only dari sisi aplikasi. Koreksi memakai compensating event/entry baru.
- Gunakan encryption at rest/in transit serta secret management untuk service-to-service credentials.
- Jangan mengembalikan internal order/payment references yang tidak diperlukan ke frontend.
- Cache entitlement harus memiliki bounded TTL dan invalidation/event handling saat activation, upgrade, expiry, suspend, reinstate.
- Saat entitlement backend gagal, protected paid content/feature menggunakan fail-closed; jangan menganggap user aktif berdasarkan cache tak tervalidasi selamanya.
- Audit metadata bersifat minimal, allowlisted, dan tidak menyalin payload pribadi/payment penuh.

## 12. Migration Dependencies dan Sequence

1. Pastikan PB-02 `users` dan account status tersedia.
2. Pastikan PB-15 `subscription_packages`, `subscription_package_versions`, dan `subscription_package_benefits` sudah dimigrasikan serta Free default/version telah dipublikasikan.
3. Pastikan PB-17 order schema mendukung `SUBSCRIPTION`, `SUBSCRIPTION_PACKAGE`, action `NEW`, `RENEWAL`, `UPGRADE`, source order/item, serta fulfillment orchestration.
4. Pastikan PB-19 dapat menerbitkan verified payment fact ke PB-17; PB-20 tidak mengambil alih provider verification.
5. Definisikan enum/check: `subscription_kind`, `subscription_status`, `renewal_mode`, `period_action`, `period_status`, `history_event_type`, `benefit_entry_type`, `environment`.
6. Buat `user_subscriptions` dengan user/package references, current assignment guard, lifecycle fields, renewal mode, environment, dan row version.
7. Buat `subscription_periods` dengan subscription FK, unique sequence, unique order item, start/end, package version, payment verification reference, effective policy metadata, dan expiry index.
8. Buat `subscription_status_history` append-only dengan event/source dedupe key dan timeline index.
9. Buat `subscription_benefit_ledger` dengan idempotency key, period FK, benefit code, delta quantity, expiry dan append-only enforcement.
10. Implementasikan service transaction untuk Free assignment, paid activation, renewal, upgrade guard, expiry, suspend/reinstate, dan credit grant/redemption.
11. Tambahkan transactional outbox/event contract untuk activation/renewal/expiry/status/benefit update.
12. Integrasikan PB-16 untuk check/redeem Level 3 Plus credits tanpa membuat My Library record di PB-20.
13. Integrasikan PB-21/PB-23 untuk entitlement reads; usage ledger tetap pada modul masing-masing.
14. Uji duplicate event, race conditions, expired worker delay, concurrent renewal, calendar-month/EOM, late payment, environment isolation, and credit double-spend.
15. Jangan menjalankan live activation sebelum payment and order contracts, policy upgrade/cancellation, calendar-month rules, and retention decision siap.

### Central Schema Notes

- `user_subscriptions` merupakan source of truth assignment paket pengguna; pastikan hanya ada satu current assignment per user/environment.
- `subscription_periods` menyimpan histori periode paid; jangan menimpa period lama ketika renewal.
- `subscription_status_history` dan `subscription_benefit_ledger` adalah append-only business ledgers.
- Tidak perlu membuat tabel `user_entitlements`, `subscription_invoices`, `subscription_payments`, `payment_transactions`, `user_learning_unit_purchases`, atau `ffs_lab_sessions` pada migration PB-20.
- `package_version_id` mengarah ke PB-15; order/payment references mengarah secara logical ke PB-17/PB-19; hindari duplikasi master.
- Subscription entitlement dihitung dari `user_subscriptions + subscription_periods + subscription_package_benefits`; cache adalah projection, bukan authority.
- FFS Lab, Level 2 quota, dan Advanced Simulation execution tetap dikelola PB-21, PB-12, PB-23.

## 13. API/Service Contract yang Disarankan

### 13.1 `AssignFreeSubscription`

Trigger: `UserAccountActivated` PB-02.

Input minimum: `user_id`, `account_event_id`, `occurred_at`, `environment`, `idempotency_key`, `correlation_id`.

Output: `subscription_id`, `package_version_id`, `status`, `assigned_at`, `result` (`CREATED`/`ALREADY_ASSIGNED`/`REJECTED`).

### 13.2 `FulfillSubscriptionOrder`

Caller: PB-17 only, via authenticated internal service contract.

Input minimum:

```json
{
  "order_id": "<pb17-order-id>",
  "order_item_id": "<pb17-item-id>",
  "user_id": "<user-id>",
  "subscription_action": "NEW",
  "package_version_id": "<pb15-version-id>",
  "verified_payment_reference": "<pb19-verified-reference>",
  "fulfillment_event_id": "<stable-event-id>",
  "environment": "LIVE",
  "effective_at": "<approved-iso-timestamp>",
  "terms_snapshot_reference": "<order-item-snapshot-ref>",
  "idempotency_key": "<unique-key>",
  "correlation_id": "<trace-id>"
}
```

Output minimum: `result`, `subscription_id`, `period_id`, `period_status`, `starts_at`, `ends_at`, `fulfillment_event_id`, `reason_code` if rejected/review.

Validation: caller PB-17 identity, order/item eligibility, subscription action, user owner, package version/snapshot, payment verified reference for LIVE, amount/currency/terms, environment, idempotency, and approved upgrade policy where relevant.

### 13.3 `GetSubscriptionEntitlement`

Input: `user_id`, `benefit_code`, optional `resource_id`, `requested_at` derived server-side, `environment`.

Output: `allowed`, `subscription_status`, `package_code`, `package_version_id`, `period_id`, `starts_at`, `ends_at`, `access_mode`, `limit_value`, `limit_unit`, `reason_code`.

### 13.4 `RedeemSubscriptionCredit`

Caller: PB-16 authenticated internal service.

Input: `user_id`, `subscription_period_id`, `benefit_code=LEVEL_3_ACCESS`, `quantity`, `learning_unit_id`, `fulfillment_reference`, `idempotency_key`.

Output: `approved`, `remaining_credits`, `ledger_entry_id`, `reason_code`.

PB-20 only debits credit; PB-16 creates final content purchase ownership/My Library entitlement after successful redemption result.

### 13.5 `FulfillmentAcknowledged`

PB-20 → PB-17: stable result event/response. PB-17 remains order lifecycle owner; duplicate acknowledgement must be safe.

## 14. Open Decisions / Dependencies Before Production

1. **Month boundary rule:** specify one-month calendar algorithm for 29th/30th/31st, leap year and timezone display. No silent 30-day fallback.
2. **Renewal after expiry:** define whether start time is payment verification, fulfillment acceptance, or a separate effective timestamp; baseline uses explicit PB-17/PB-20 contract effective time.
3. **Upgrade policy:** define immediate vs next period, prorated charge/credit, remainder handling, and how payment amount is computed by PB-17.
4. **Downgrade:** PB-17 baseline excludes action `DOWNGRADE`; define commercial policy and add contract before development.
5. **Cancellation/refund:** determine immediate vs end-of-period cancellation, eligibility, refund, prorata, chargeback, and access behavior.
6. **Grace period:** determine whether delayed renewal/provider settlement permits any limited recovery. No access is extended without verified order fulfillment.
7. **Reminder schedule/channels:** decide cadence and event ownership with PB-30 notification capability.
8. **Free package changes:** decide whether new Free version applies only to new accounts or also existing Free assignment, and how to apply without affecting historical plan references.
9. **Credit consumption policy:** confirm whether one Plus credit maps to one Level 3 learning unit purchase and how reversal is handled if PB-16 fulfillment fails after debit.
10. **Retention and legal hold:** define retention for periods, subscription history, benefit ledger and audit records.

## 15. Definition of Done

- [ ] Four entities are created with documented ownership, PK/FK/logical references, indexes, constraints and migration order.
- [ ] Default Free assignment is idempotent, no-expiry and does not create a paid period.
- [ ] Paid activation can only be triggered by authenticated PB-17 fulfillment after PB-19 verified payment.
- [ ] Package version and order snapshot are consistent; no price/benefit retroactive rewrite.
- [ ] One current subscription assignment per user/environment is enforced under concurrent requests.
- [ ] Period history is immutable and renewal period does not overwrite prior period.
- [ ] Calendar month, start-inclusive/end-exclusive, EOM/leap year and timezone behavior are deterministic and tested.
- [ ] Manual renewal and no auto-renew baseline enforced.
- [ ] Expiration blocks paid entitlement even if lifecycle worker is delayed.
- [ ] Plus Level 3 grant is three credits per eligible period, idempotent, non-rollover, and protected from concurrent double redemption.
- [ ] Basic/Plus/Premium entitlement is derived from PB-15 benefit catalog and active subscription period.
- [ ] FFS session, Level 2 quota, Advanced Simulation usage and purchased content are not duplicated in PB-20.
- [ ] Status history and credit ledger are append-only and auditable.
- [ ] Lifecycle outbox/events integrate with PB-08/PB-12/PB-13/PB-16/PB-17/PB-21/PB-23.
- [ ] DEMO/SIMULATED events cannot activate LIVE subscription.
- [ ] Tests cover activation, duplicate fulfillment, renewal, expiry, upgrade guard, suspend/reinstate, redemption, late payment and reconciliation.
