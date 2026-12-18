# DT-18: Payment Method Management

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-18 |
| ID Product Backlog | PB-18 |
| Nama fitur | Payment Method Management |
| Urutan prioritas | 19 dari 30 |
| Database decision | **Perlu — 3 entitas baru** |
| Entitas | `payment_methods`, `payment_method_provider_mappings`, `payment_method_status_history` |
| Entitas existing yang digunakan | `users`, `orders`, payment attempts/events milik PB-19, admin roles/permissions/audit PB-30 |
| Dokumen terkait | US-18, UF-18, PRD §5.9, §7.5, §8.4, §8.6; BR-28–BR-35; PB-17, PB-19, PB-30 |

## 2. Tujuan Database Requirement

Menentukan struktur penyimpanan katalog dan konfigurasi metode pembayaran agar OrcaPedia hanya menawarkan metode yang benar-benar aktif, didukung provider, eligible untuk order, currency dan environment, serta memiliki histori perubahan yang dapat diaudit. PB-18 menjadi source of truth untuk konfigurasi metode; PB-19 tetap menjadi source of truth untuk payment attempt, instruction, callback, status, verification, dan reconciliation.

## 3. Keputusan Kebutuhan Database

**Perlu database.** Status metode, provider mapping, eligibility, environment, nominal limit, display configuration, effective date, approval reference, dan histori perubahan harus persisten serta konsisten lintas sesi/perangkat. `localStorage` hanya boleh digunakan untuk demonstrasi tampilan dan tidak menjadi sumber kebenaran status metode live.

### 3.1 Entitas Baru

| No. | Entitas | Status | Fungsi |
|---:|---|---|---|
| 1 | `payment_methods` | Baru | Master metode pembayaran, display metadata, lifecycle status, eligibility dan versi konfigurasi. |
| 2 | `payment_method_provider_mappings` | Baru | Mapping metode ke provider/channel code, environment, currency, capabilities, limits, secret reference, dan activation evidence. |
| 3 | `payment_method_status_history` | Baru | Append-only histori perubahan status/configuration dan approval. |

### 3.2 Entitas yang Tidak Dibuat

| Kebutuhan | Pemilik | Keputusan PB-18 |
|---|---|---|
| Order/order item | PB-17 | Read-only eligibility context; tidak membuat order. |
| Payment intent/attempt/instruction/status | PB-19 | Tidak membuat payment ledger atau payment status table. |
| Provider callback/webhook/reconciliation | PB-19 | Tidak menyimpan raw payload atau memverifikasi callback. |
| Subscription/entitlement | PB-20 | Tidak membuat atau mengaktifkan entitlement. |
| User | PB-02 | Reuse `users.id` untuk actor reference bila diperlukan. |
| Admin RBAC/audit | PB-30 | Reuse central RBAC dan audit log. |
| Provider secret | Secret manager/environment | Hanya menyimpan opaque `secret_reference`, bukan plaintext secret. |

## 4. Relational Overview

```text
payment_methods (1)
   |----< payment_method_provider_mappings (many)
   |
   |----< payment_method_status_history (many)

PB-17 orders (read-only request context)
   |---- payment_method_id reference passed to PB-19
PB-19 payment_attempts (owner PB-19)
   |---- references selected payment_method_id + mapping/config version snapshot
PB-30 admin_users / audit_logs (owner PB-30)
   |---- actor/approval/audit references
```

Referensi antar bounded context menggunakan UUID/reference ID dan contract API/event; hard FK lintas domain hanya diterapkan setelah central schema owner menyetujui migration dependency. PB-18 tidak menambahkan FK langsung ke payment attempts milik PB-19.

## 5. Detail Struktur Entitas

### 5.1 `payment_methods` — Master Metode

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID internal metode yang stabil. |
| `method_code` | VARCHAR(50) | UNIQUE | Ya | Contoh `QRIS`, `VA_BCA`, `VA_MANDIRI`, `VA_BRI`, `VA_BNI`, `VA_BANK_JAGO`, `EWALLET_GOPAY`, `EWALLET_SHOPEEPAY`. |
| `display_name` | VARCHAR(100) | — | Ya | Nama kanal yang ditampilkan. |
| `method_type` | VARCHAR(30) | — | Ya | `QRIS`, `VIRTUAL_ACCOUNT`, `E_WALLET`, atau `SIMULATED`. |
| `institution_code` | VARCHAR(50) | — | Tidak | Bank/e-wallet, misalnya `BCA`, `MANDIRI`, `BRI`, `BNI`, `BANK_JAGO`, `GOPAY`, `SHOPEEPAY`. |
| `description` | TEXT | — | Tidak | Deskripsi aman untuk pengguna. |
| `logo_asset_key` | VARCHAR(255) | — | Tidak | Reference asset; bukan file rahasia. |
| `lifecycle_status` | VARCHAR(30) | — | Ya | `PLANNED`, `PENDING_APPROVAL`, `ACTIVE`, `INACTIVE`, `MAINTENANCE`, `RETIRED`. |
| `checkout_mode` | VARCHAR(20) | — | Ya | `LIVE`, `SIMULATED`, atau `BOTH` jika memiliki mapping terpisah dan policy mengizinkan. Default planned channel `LIVE` tetapi inactive; demo menggunakan record/mapping SIMULATED terpisah. |
| `supported_order_types` | JSONB | — | Ya | Array `SUBSCRIPTION`, `CONTENT_PURCHASE`; harus divalidasi schema-side. |
| `supported_currencies` | JSONB | — | Ya | Default target `IDR`; hanya currency yang disupport provider. |
| `display_order` | INTEGER | — | Ya | Urutan tampilan; bukan ranking kualitas. |
| `user_fee_amount` | BIGINT | — | Ya | Biaya eksplisit kepada pengguna dalam minor unit integer; default 0. Fee provider yang ditanggung Orca tidak ditampilkan sebagai user fee. |
| `fee_disclosure` | TEXT | — | Tidak | Penjelasan biaya dan pihak yang membebankan. |
| `effective_from` | TIMESTAMPTZ | — | Tidak | Awal efektif konfigurasi. |
| `effective_until` | TIMESTAMPTZ | — | Tidak | Akhir efektif konfigurasi, nullable. |
| `config_version` | INTEGER | — | Ya | Nomor versi konfigurasi monotonik. |
| `is_deleted` | BOOLEAN | — | Ya | Soft retirement flag; default false. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMPTZ | — | Ya | Waktu diperbarui. |

**Constraints:**
- PK `id`; unique `method_code`.
- `method_type` hanya menerima tipe yang didefinisikan.
- `lifecycle_status` hanya menerima enum di atas.
- `checkout_mode IN ('LIVE','SIMULATED','BOTH')`.
- `supported_order_types` tidak boleh kosong dan hanya berisi tipe order yang dikenal.
- `supported_currencies` tidak boleh kosong; baseline IDR.
- `display_order >= 0`; `user_fee_amount >= 0`.
- `effective_until IS NULL OR effective_until > effective_from`.
- `ACTIVE` bukan satu-satunya syarat tampil: mapping valid, approval, environment, provider health/freshness, order type, currency, amount, dan effective window tetap harus lolos.
- Perubahan konfigurasi membuat versi baru; konfigurasi historis tidak ditimpa untuk transaksi/attempt yang telah berjalan.

### 5.2 `payment_method_provider_mappings` — Provider/Channel Mapping

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID mapping. |
| `payment_method_id` | UUID | FK `payment_methods.id` | Ya | Metode internal yang dipetakan. |
| `provider_code` | VARCHAR(60) | — | Ya | Identifier provider gateway. |
| `provider_channel_code` | VARCHAR(100) | — | Ya | Channel code sesuai dokumentasi provider. |
| `environment` | VARCHAR(20) | — | Ya | `SANDBOX`, `STAGING`, `PRODUCTION`, atau `DEMO`. |
| `currency_code` | CHAR(3) | — | Ya | Currency yang didukung mapping. |
| `supported_order_types` | JSONB | — | Ya | Jenis order yang didukung channel. |
| `minimum_amount` | BIGINT | — | Tidak | Minimum nominal, jika ditentukan provider. |
| `maximum_amount` | BIGINT | — | Tidak | Maximum nominal, jika ditentukan provider. |
| `provider_fee_model` | VARCHAR(30) | — | Tidak | `USER`, `MERCHANT`, `NONE`, `UNKNOWN`; hanya metadata biaya yang telah diverifikasi. |
| `provider_fee_reference` | VARCHAR(255) | — | Tidak | Referensi fee schedule/kontrak, bukan secret. |
| `secret_reference` | VARCHAR(255) | — | Tidak | Opaque reference ke secret manager; tidak menyimpan token/key. |
| `activation_evidence_reference` | VARCHAR(255) | — | Tidak | Referensi dokumen/approval aktivasi yang disimpan pada storage terkendali. |
| `agreement_reference` | VARCHAR(255) | — | Tidak | Referensi kontrak/merchant agreement. |
| `capability_status` | VARCHAR(30) | — | Ya | `UNKNOWN`, `PENDING_TEST`, `READY`, `UNAVAILABLE`, `REVOKED`. |
| `last_health_checked_at` | TIMESTAMPTZ | — | Tidak | Waktu health/capability terakhir diperiksa. |
| `availability_valid_until` | TIMESTAMPTZ | — | Tidak | Batas freshness data availability. |
| `is_enabled` | BOOLEAN | — | Ya | Enable flag mapping; default false. |
| `effective_from` | TIMESTAMPTZ | — | Tidak | Awal efektif mapping. |
| `effective_until` | TIMESTAMPTZ | — | Tidak | Akhir efektif mapping. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMPTZ | — | Ya | Waktu diperbarui. |

**Constraints:**
- PK `id`; FK `payment_method_id` ke `payment_methods.id`.
- Unique (`provider_code`, `provider_channel_code`, `environment`, `currency_code`) untuk mencegah mapping aktif ambigu.
- `environment` hanya menerima nilai yang diizinkan.
- `capability_status` hanya menerima enum di atas.
- `minimum_amount >= 0` bila ada; `maximum_amount > 0` bila ada; jika keduanya ada maka `minimum_amount <= maximum_amount`.
- `is_enabled=true` tidak cukup untuk tampil: `capability_status='READY'`, health fresh, activation evidence/approval valid, method Active, dan effective window harus lolos.
- `PRODUCTION` mapping wajib memiliki `secret_reference` jika provider mensyaratkan credential; reference harus resolve di secret manager saat PB-19 menginisiasi transaksi.
- `DEMO` tidak boleh resolve credential production dan tidak boleh digunakan pada `LIVE` checkout.
- Mapping yang revoked tidak boleh diaktifkan kembali tanpa versi/approval baru.

### 5.3 `payment_method_status_history` — Append-only History

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID history. |
| `payment_method_id` | UUID | FK `payment_methods.id` | Ya | Metode yang berubah. |
| `provider_mapping_id` | UUID | FK `payment_method_provider_mappings.id` | Tidak | Mapping terkait, bila perubahan mapping-specific. |
| `from_status` | VARCHAR(30) | — | Tidak | Status sebelumnya. |
| `to_status` | VARCHAR(30) | — | Ya | Status baru. |
| `change_type` | VARCHAR(40) | — | Ya | `CREATE`, `ACTIVATE`, `DEACTIVATE`, `MAINTENANCE`, `REACTIVATE`, `RETIRE`, `CONFIG_UPDATE`, `APPROVAL`, `REJECTION`, `PROVIDER_UNAVAILABLE`. |
| `reason` | TEXT | — | Ya | Alasan perubahan. |
| `actor_user_id` | UUID | Ref `users.id`/PB-30 | Tidak | Actor manusia; null untuk system/provider event. |
| `actor_type` | VARCHAR(20) | — | Ya | `ADMIN`, `SYSTEM`, `PROVIDER`, `REVIEWER`. |
| `approval_reference` | VARCHAR(255) | — | Tidak | Referensi approval PB-30/workflow. |
| `config_version` | INTEGER | — | Ya | Versi konfigurasi yang terdampak. |
| `correlation_id` | VARCHAR(100) | — | Tidak | Trace ID. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu perubahan. |

**Constraints:**
- PK `id`; FK ke method; FK mapping optional.
- Append-only: application role tidak memiliki permission UPDATE/DELETE untuk history.
- `to_status` harus valid; `from_status` nullable hanya untuk CREATE.
- `reason` wajib non-empty.
- Actor harus teridentifikasi sebagai admin/system/provider/reviewer.
- History menyimpan metadata, tidak menyimpan secret, raw provider payload, PIN, password, OTP, CVV, atau token.

## 6. Seed Data dan Initial State

Katalog target PRD dibuat sebagai `PLANNED`/`INACTIVE` sampai aktivasi benar-benar terverifikasi. Data seed bukan bukti integrasi.

| Method code | Display name | Type | Institution | Initial state |
|---|---|---|---|---|
| `QRIS` | QRIS | `QRIS` | — | PLANNED / INACTIVE |
| `VA_BCA` | Virtual Account BCA | `VIRTUAL_ACCOUNT` | BCA | PLANNED / INACTIVE |
| `VA_MANDIRI` | Virtual Account Mandiri | `VIRTUAL_ACCOUNT` | MANDIRI | PLANNED / INACTIVE |
| `VA_BRI` | Virtual Account BRI | `VIRTUAL_ACCOUNT` | BRI | PLANNED / INACTIVE |
| `VA_BNI` | Virtual Account BNI | `VIRTUAL_ACCOUNT` | BNI | PLANNED / INACTIVE |
| `VA_BANK_JAGO` | Virtual Account Bank Jago | `VIRTUAL_ACCOUNT` | BANK_JAGO | PLANNED / INACTIVE |
| `EWALLET_GOPAY` | GoPay | `E_WALLET` | GOPAY | PLANNED / INACTIVE |
| `EWALLET_SHOPEEPAY` | ShopeePay | `E_WALLET` | SHOPEEPAY | PLANNED / INACTIVE |

Demo records (jika diperlukan) dibuat terpisah dengan `environment=DEMO`, `checkout_mode=SIMULATED`, dan label visual DEMO. Jangan mengubah seed target menjadi Active hanya untuk menampilkan UI.

## 7. Index dan Query Pattern

| Index | Kolom | Tujuan |
|---|---|---|
| `uq_payment_methods_method_code` | `method_code` unique | Lookup stabil. |
| `idx_payment_methods_status_order` | `lifecycle_status, display_order` | Katalog aktif. |
| `idx_payment_method_mappings_method_env` | `payment_method_id, environment, currency_code, is_enabled` | Eligibility lookup. |
| `uq_provider_channel_env_currency` | `provider_code, provider_channel_code, environment, currency_code` unique | Cegah mapping ganda. |
| `idx_provider_mapping_capability` | `capability_status, availability_valid_until` | Filter channel ready/fresh. |
| `idx_payment_method_history_method_time` | `payment_method_id, created_at DESC` | Audit history. |
| `idx_payment_method_history_mapping_time` | `provider_mapping_id, created_at DESC` | Mapping history. |

Query pengguna harus memfilter status, effective date, environment, order type, currency, amount, capability readiness, health freshness, dan approval. Jangan hanya query `lifecycle_status='ACTIVE'`.

## 8. Data Ownership dan Source

| Data | Owner | PB-18 |
|---|---|---|
| Internal payment method catalog | PB-18 | Create/read/update/version. |
| Provider mapping/capability reference | PB-18 with PB-19 ops | Maintain mapping; capability verified with provider/PB-19. |
| Provider credentials | Secret manager | Store reference only. |
| Order and amount | PB-17 | Read-only. |
| Payment attempts/status/instructions | PB-19 | No ownership. |
| Subscription and purchased entitlement | PB-20/PB-16 | No ownership. |
| Admin permissions/audit | PB-30 | Reuse central services. |
| Provider activation agreement | Legal/Finance/Operations | Reference only; no unsupported claims. |

## 9. Data Not to Persist

- Card PAN/CVV, bank PIN/password, wallet password, payment OTP, access token, private key, signing secret, API credential plaintext.
- Raw webhook/callback payload (PB-19 owns secure event processing).
- QR payment image/payload or VA number as reusable method catalog data (per-order instruction belongs PB-19).
- User's bank/e-wallet balance or investment fund data.
- Payment status history (PB-19 owns it); PB-18 only stores method configuration status history.

## 10. Migration Dependencies dan Sequence

1. Reuse `users` dari PB-02 dan RBAC/audit PB-30.
2. Create `payment_methods`.
3. Create `payment_method_provider_mappings` dengan FK ke `payment_methods`.
4. Create `payment_method_status_history` dengan FK ke `payment_methods` dan optional mapping.
5. Seed metode rencana sebagai inactive/planned.
6. Siapkan demo mappings terpisah hanya untuk environment SIMULATED.
7. Integrasikan read API ke PB-17.
8. Integrasikan revalidation contract ke PB-19.
9. Live activation hanya setelah provider contract, channel enablement, sandbox/UAT, credential secret reference, compliance approval, dan monitoring siap.

## 11. Security, Privacy, dan Audit

- Admin endpoints harus enforce RBAC backend, least privilege, dan separation of duties.
- Perubahan live configuration wajib alasan dan approval yang dapat ditelusuri.
- Secrets disimpan di secret manager dan diakses service PB-19; DB hanya menyimpan reference.
- Audit tidak mencatat raw credential atau payment sensitive data.
- `payment_method_status_history` append-only.
- Provider/environment mapping terisolasi; credential staging tidak boleh dipakai production.
- Availability harus memiliki freshness timestamp; stale state fail-closed.

## 12. Keputusan Baseline Implementasi

1. Currency baseline IDR.
2. Delapan kanal PRD disediakan sebagai seed planned/inactive, bukan dianggap live.
3. Phase 1 memakai metode DEMO/SIMULATED dengan badge yang jelas; tidak ada uang nyata berpindah.
4. Phase 2 mengaktifkan metode live bertahap sesuai provider agreement, technical integration, UAT, dan approval.
5. `payment_methods` menyimpan identitas dan kebijakan display; `payment_method_provider_mappings` menyimpan mapping teknis capability tanpa secret.
6. PB-19 melakukan final eligibility revalidation dan seluruh payment processing.
7. Perubahan metode tidak mengubah payment attempt existing; transaksi existing tetap ditangani PB-19.
8. Tidak ada metode investasi/APerD/RDN dalam katalog payment methods layanan OrcaPedia.

## 13. Definition of Done

- [ ] 3 entitas baru dibuat dengan PK/FK/constraints/index sesuai dokumen.
- [ ] Seed 8 kanal PRD berstatus planned/inactive.
- [ ] Demo mapping terpisah dari live mapping.
- [ ] Eligibility filter mempertimbangkan order type, currency, environment, amount, active status, mapping, health freshness, approval.
- [ ] Admin RBAC dan approval melalui PB-30.
- [ ] Status history append-only dan dapat ditelusuri.
- [ ] Tidak ada credential rahasia disimpan plaintext.
- [ ] PB-17 dapat mengonsumsi katalog eligible.
- [ ] PB-19 melakukan revalidation sebelum payment attempt.
- [ ] PB-18 tidak membuat payment attempt, status pembayaran, refund, atau entitlement.
- [ ] Semua AC US-18 lulus.
