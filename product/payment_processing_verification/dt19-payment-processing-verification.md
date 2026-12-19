# DT-19: Payment Processing & Verification

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-19 |
| ID Product Backlog | PB-19 |
| Nama fitur | Payment Processing & Verification |
| Urutan prioritas | 20 dari 30 |
| Database decision | **Perlu — 4 entitas baru** |
| Entitas | `payment_attempts`, `payment_instructions`, `payment_provider_events`, `payment_status_history` |
| Entitas existing yang digunakan | `orders`, `order_items`, `payment_methods`, `payment_method_provider_mappings`, `users`, RBAC/audit PB-30, outbox/inbox infrastructure bila sudah tersedia |
| Dokumen terkait | US-19, UF-19, PRD §5.9, §7.5, §8.4, §8.6; BR-28–BR-35; PB-17, PB-18, PB-20, PB-30 |

## 2. Tujuan Database Requirement

Menentukan struktur data untuk mencatat seluruh percobaan pembayaran atas order layanan OrcaPedia, instruksi pembayaran yang diterbitkan provider untuk setiap attempt, event provider yang diterima, hasil verifikasi, normalized payment status, serta histori perubahan yang dapat diaudit.

PB-19 menjadi source of truth untuk payment attempt dan payment status. Satu order PB-17 dapat memiliki lebih dari satu attempt (misalnya attempt pertama Failed lalu pengguna mencoba metode lain), tetapi maksimal satu payment Success yang dapat diterima sebagai pembayaran yang sah untuk pemenuhan order normal. Bila ditemukan lebih dari satu transaksi provider yang sukses untuk order yang sama, semua bukti dipertahankan dan kasus masuk reconciliation/review; jangan menghasilkan fulfillment ganda.

PB-19 tidak menjadi pemilik order/order item, katalog metode pembayaran, subscription, atau purchased content. PB-19 tidak mengaktifkan entitlement dan tidak mengubah order lifecycle. Data order/amount/currency dibaca dari PB-17; metode/provider mapping dibaca dari PB-18; verified event dikirim ke PB-17. PB-17 memutuskan order transition dan meneruskan fulfillment ke PB-16/PB-20.

## 3. Keputusan Kebutuhan Database

**Perlu database.** Payment processing membutuhkan identitas attempt yang persisten, idempotency lintas retry, instruksi yang terikat ke attempt, deduplikasi event provider, hasil verifikasi, status history append-only, receipt reference, monitoring Pending lama, dan rekonsiliasi. Browser state/session memory tidak memadai karena callback provider dapat datang asynchronous, berulang, terlambat, atau setelah pengguna menutup browser.

### 3.1. Entitas Baru

| No. | Entitas | Status | Fungsi |
|---:|---|---|---|
| 1 | `payment_attempts` | Baru | Header setiap percobaan pembayaran, order link, nominal/currency snapshot, method/provider/environment snapshot, internal status, expiry, idempotency dan verification metadata. |
| 2 | `payment_instructions` | Baru | Instruksi per attempt (QRIS/VA/redirect/payment code) dengan masa berlaku, encrypted fields/secure reference dan access control. |
| 3 | `payment_provider_events` | Baru | Inbox event/callback/inquiry provider, event dedupe key, payload hash, safe summary, verification/processing status dan correlation data. |
| 4 | `payment_status_history` | Baru | Append-only riwayat normalized status, verification and reconciliation transitions beserta source/actor/reason. |

### 3.2. Entitas yang Tidak Dibuat

| Kebutuhan | Pemilik | Keputusan PB-19 |
|---|---|---|
| Order/order item/order lifecycle/invoice | PB-17 | Reuse ID/reference dan order snapshot dari PB-17; tidak membuat ulang. |
| Payment method catalog | PB-18 | Reuse `payment_methods` dan `payment_method_provider_mappings`; attempt menyimpan snapshot ID/config version. |
| User/account | PB-02 | Reuse user reference dari order; tidak membuat user table baru. |
| Subscription/entitlement/purchased content | PB-20/PB-16 | Tidak membuat tabel entitlement dan tidak mengaktifkan akses. |
| Provider credential/signing secret | Secret manager | Simpan `secret_reference` pada konfigurasi; tidak menyimpan secret plaintext. |
| Central RBAC/audit | PB-30 | Reuse role/permission dan audit platform; payment event/status history tetap dicatat PB-19. |
| Invoice/receipt document | PB-17 | PB-17 menyimpan invoice/order snapshot; PB-19 menyediakan payment metadata untuk receipt. |
| Refund/chargeback/dispute/settlement ledger | Belum ditetapkan | Tidak dibuat pada baseline; memerlukan scope/policy/provider decision terpisah. |
| Raw callback archive | Tidak diperlukan secara default | Simpan sanitized summary + payload hash; raw payload tidak disimpan kecuali kebutuhan legal/operations dan retention telah disetujui. |

## 4. Relational Overview

```text
PB-17 orders (owner PB-17; logical reference)
  | 1
  |----< payment_attempts (owner PB-19)
              | 1
              |---- 0..1 payment_instructions (current instruction; versioning may allow >1)
              |
              |----< payment_status_history
              |
              |----< payment_provider_events (matched event)

PB-18 payment_methods (owner PB-18)
  |---- payment_attempts.payment_method_id (snapshot/reference)
PB-18 payment_method_provider_mappings
  |---- payment_attempts.provider_mapping_id (snapshot/reference)

payment_provider_events
  |---- unique event_dedupe_key for idempotency
  |---- optional payment_attempt_id when matched
  |---- safe provider refs, hash, verification/processing metadata

payment_attempts SUCCESS
  |---- transactional outbox / verified event contract (platform infra)
  |---- PB-17 receives PaymentVerified; PB-17 owns order transition

PB-30 users/roles/audit
  |---- actor reference for manual inquiry/review
```

**Catatan relasi lintas domain:** `order_id`, `payment_method_id`, `provider_mapping_id`, dan `user_id` adalah logical reference ke bounded context pemilik. Jika OrcaPedia memakai satu PostgreSQL schema terpusat dan central schema owner menyetujui migration dependency, FK dapat diterapkan. Jika modul dipisah service/schema, gunakan contract/API/event dan jangan membuat hard FK lintas service. Hindari circular FK atau membuat salinan tabel master PB-17/PB-18.

## 5. Detail Struktur Entitas

### 5.1. `payment_attempts` — Header Percobaan Pembayaran

Satu record mewakili satu percobaan pembayaran untuk satu order. Bila pengguna mencoba lagi setelah Failed/Expired/Canceled, record baru dibuat; attempt terdahulu tidak ditimpa.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID internal attempt yang immutable. |
| `payment_attempt_number` | VARCHAR(50) | UNIQUE | Ya | Reference attempt yang dapat ditampilkan kepada pengguna/operations. |
| `order_id` | UUID | Logical ref PB-17 `orders.id` | Ya | Order sumber; bukan pemilik order. |
| `order_number_snapshot` | VARCHAR(50) | — | Ya | Snapshot nomor order untuk matching/operations; source tetap PB-17. |
| `user_id` | UUID | Logical ref PB-02/PB-17 | Ya | Owner reference untuk authorization/read model; tidak menggantikan ownership check PB-17. |
| `order_type` | VARCHAR(30) | — | Ya | `SUBSCRIPTION` atau `CONTENT_PURCHASE`; reject tipe lain. |
| `payment_method_id` | UUID | Logical ref PB-18 | Ya | Metode yang dipilih. |
| `payment_method_code_snapshot` | VARCHAR(50) | — | Ya | Snapshot code saat attempt dibuat, misalnya `QRIS`, `VA_BCA`. |
| `payment_method_name_snapshot` | VARCHAR(100) | — | Ya | Snapshot label metode untuk receipt/history. |
| `provider_mapping_id` | UUID | Logical ref PB-18 | Ya | Mapping provider/channel yang digunakan. |
| `provider_mapping_version` | INTEGER | — | Tidak | Versi config mapping yang tervalidasi, jika PB-18 menyediakan version. |
| `provider_code` | VARCHAR(50) | — | Ya | Provider/acquirer identifier internal. |
| `provider_channel_code` | VARCHAR(100) | — | Ya | Channel code provider sesuai mapping saat initiation. |
| `environment` | VARCHAR(20) | — | Ya | `DEMO`, `SANDBOX`, atau `PRODUCTION`; konsisten dengan mapping provider. |
| `amount` | BIGINT | — | Ya | Nominal integer rupiah dari order PB-17; tidak menerima floating point. |
| `currency_code` | CHAR(3) | — | Ya | ISO 4217; baseline `IDR`. |
| `payment_status` | VARCHAR(20) | — | Ya | `INITIATING`, `PENDING`, `SUCCESS`, `FAILED`, `EXPIRED`, `CANCELED`, `REVIEW_REQUIRED` (internal workflow extension). Public normalized status minimum mengikuti PRD. |
| `provider_raw_status` | VARCHAR(100) | — | Tidak | Raw status code aman dari provider untuk trace; tidak otoritatif untuk UI. |
| `provider_payment_reference` | VARCHAR(150) | — | Tidak | Provider transaction/payment ID; unique per provider/account/environment jika provider menjamin. |
| `merchant_reference` | VARCHAR(100) | UNIQUE* | Ya | Reference unik yang dibuat OrcaPedia untuk mengaitkan transaksi di provider; unique scope perlu memperhatikan merchant/environment. |
| `idempotency_key` | VARCHAR(128) | UNIQUE* | Ya | Key request PB-17→PB-19 untuk mencegah pembuatan attempt ganda; uniqueness scope user/service+environment. |
| `request_fingerprint` | CHAR(64) | — | Ya | Hash atas inti request yang dinormalisasi untuk memastikan idempotency key tidak dipakai ulang dengan payload berbeda. |
| `provider_account_reference` | VARCHAR(100) | — | Tidak | Non-secret merchant/account alias untuk audit/matching. |
| `initiated_at` | TIMESTAMPTZ | — | Ya | Waktu attempt dibuat. |
| `provider_created_at` | TIMESTAMPTZ | — | Tidak | Waktu provider mengonfirmasi payment object dibuat. |
| `expires_at` | TIMESTAMPTZ | — | Tidak | Expiry instruksi/attempt dari provider atau checkout policy. |
| `paid_at` | TIMESTAMPTZ | — | Tidak | Waktu pembayaran dinyatakan berhasil oleh provider setelah verifikasi. |
| `verified_at` | TIMESTAMPTZ | — | Tidak | Waktu verifikasi server-side sukses. |
| `verification_level` | VARCHAR(30) | — | Ya | `NOT_VERIFIED`, `SIGNATURE_VERIFIED`, `PROVIDER_CONFIRMED`, `REVIEW_CONFIRMED`; nilai final berdasarkan policy. |
| `late_payment` | BOOLEAN | — | Ya | Default false; true bila success terverifikasi tiba setelah order expiry/cancellation atau kondisi terminal. |
| `last_provider_event_at` | TIMESTAMPTZ | — | Tidak | Timestamp event provider terakhir yang relevan. |
| `failure_code` | VARCHAR(80) | — | Tidak | Kode error normalized yang aman. |
| `failure_message` | VARCHAR(500) | — | Tidak | Pesan aman untuk UI/operations; tidak menyimpan raw payload/secret. |
| `review_reason_code` | VARCHAR(80) | — | Tidak | Reason code untuk mismatch, conflicting event, duplicate charge, late payment, dll. |
| `created_at` | TIMESTAMPTZ | — | Ya | Timestamp create. |
| `updated_at` | TIMESTAMPTZ | — | Ya | Timestamp update. |

**Constraints dan aturan integritas:**
- PK `id`; unique `payment_attempt_number`.
- Unique scope untuk (`environment`, `provider_code`, `provider_account_reference`, `merchant_reference`). Jangan mengasumsikan provider reference global unique lintas merchant/environment.
- Unique idempotency scope (`environment`, `order_id`, `idempotency_key`) atau scope service request yang ditetapkan API gateway.
- Jika `payment_status='SUCCESS'`, maka `verified_at` wajib terisi, `verification_level` harus memenuhi policy, dan `provider_payment_reference` wajib ada untuk LIVE (SIMULATED menggunakan simulator reference).
- `amount > 0`; `currency_code` hanya currency yang didukung; baseline IDR.
- `order_type` hanya `SUBSCRIPTION`/`CONTENT_PURCHASE`.
- Nilai `payment_status` dibatasi enum dan transition rules. `REVIEW_REQUIRED` adalah operational flag/state; bila public state tetap Pending, UI menampilkan status “Perlu pemeriksaan” hanya sesuai policy.
- `paid_at` tidak boleh diisi pada Pending/Failed/Expired/Canceled tanpa bukti provider yang diverifikasi.
- Attempt baru dilarang jika order sudah memiliki success terverifikasi; pemeriksaan concurrency dilakukan transactionally/lock order payment scope.
- Payment success faktual untuk late order dicatat `SUCCESS` + `late_payment=true` atau equivalent normalized success plus review flag. Jangan mengubah fakta provider menjadi Failed hanya karena order terminal.
- Snapshot method/provider config tidak berubah setelah initiation; perubahan PB-18 hanya berlaku bagi attempt baru.

### 5.2. `payment_instructions` — Instruksi Pembayaran Per Attempt

Satu attempt dapat memiliki satu instruksi aktif; jika provider menghasilkan beberapa versi instruksi akibat refresh/reissue, simpan versi terpisah atau immutable version reference. Instruksi tidak boleh digunakan untuk order lain.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID instruksi. |
| `payment_attempt_id` | UUID | FK logical/physical `payment_attempts.id` | Ya | Attempt pemilik. |
| `instruction_version` | INTEGER | — | Ya | Versi instruksi per attempt. |
| `instruction_type` | VARCHAR(30) | — | Ya | `QRIS`, `VIRTUAL_ACCOUNT`, `REDIRECT_URL`, `PAYMENT_CODE`, `OTHER`. |
| `display_label` | VARCHAR(120) | — | Tidak | Label aman, misalnya “Pindai QR untuk membayar”. |
| `display_reference` | VARCHAR(160) | — | Tidak | Data display non-sensitive atau masked reference. |
| `encrypted_instruction_value` | BYTEA/TEXT | — | Kondisional | Ciphertext untuk QR payload, VA number, token/code atau instruksi sensitif; encryption key berada di KMS/secret manager. |
| `secure_value_reference` | VARCHAR(255) | — | Kondisional | Opaque reference ke secure store jika tidak disimpan langsung. |
| `redirect_url` | TEXT | — | Kondisional | URL redirect yang tervalidasi/allowlisted; harus menghindari token leakage dan tidak memuat secret yang dapat dipakai ulang. |
| `qr_asset_reference` | VARCHAR(255) | — | Tidak | Secure asset reference untuk QR image jika provider mengembalikan image. Akses dibatasi dan link bertanda tangan berumur pendek bila diperlukan. |
| `expires_at` | TIMESTAMPTZ | — | Tidak | Waktu instruksi tidak berlaku. |
| `issued_at` | TIMESTAMPTZ | — | Ya | Waktu provider menerbitkan instruksi. |
| `is_current` | BOOLEAN | — | Ya | Menandai instruksi terbaru yang dapat digunakan. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu dibuat. |

**Constraints dan security:**
- FK `payment_attempt_id` ke `payment_attempts.id`; unique (`payment_attempt_id`, `instruction_version`).
- Maksimal satu instruksi `is_current=true` per attempt (partial unique index jika DB mendukung).
- Tidak boleh menyimpan PIN/password bank/e-wallet, OTP pembayaran, CVV, card PAN, API key atau credential provider.
- Instruksi sensitif dienkripsi at-rest dan hanya di-decrypt pada server response yang authorized; jangan memasukkan plaintext ke application log, analytics atau error tracker.
- `redirect_url` hanya boleh menggunakan HTTPS dan host provider yang terdaftar; cegah open redirect.
- Saat expired/reissued, instruksi lama menjadi non-current; tidak dihapus sebelum retention policy mengizinkan.
- QR/VA/payment code harus diperlakukan sebagai per-attempt instruction, bukan sebagai master method metadata PB-18.

### 5.3. `payment_provider_events` — Inbox Event Provider

Mencatat callback/webhook dan hasil inquiry yang menjadi input perubahan status. Raw request body tidak disimpan secara default; verifikasi signature dilakukan terhadap raw bytes in-memory sesuai kebutuhan provider, lalu hanya metadata aman yang dipersist.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID event internal. |
| `provider_code` | VARCHAR(50) | — | Ya | Provider asal. |
| `provider_account_reference` | VARCHAR(100) | — | Tidak | Merchant/account alias non-secret. |
| `environment` | VARCHAR(20) | — | Ya | `DEMO`, `SANDBOX`, `PRODUCTION`. |
| `provider_event_id` | VARCHAR(150) | — | Tidak | Event ID dari provider bila tersedia. |
| `event_dedupe_key` | VARCHAR(180) | UNIQUE | Ya | Deterministic dedupe key; dibuat oleh adapter jika provider tidak menyediakan event ID. |
| `event_type` | VARCHAR(100) | — | Ya | Event/provider notification category. |
| `provider_payment_reference` | VARCHAR(150) | — | Tidak | Reference transaksi dari provider. |
| `merchant_reference` | VARCHAR(100) | — | Tidak | Reference yang dibuat OrcaPedia. |
| `provider_order_reference` | VARCHAR(100) | — | Tidak | Order/invoice reference yang diterima provider. |
| `payment_attempt_id` | UUID | Logical/physical FK `payment_attempts.id` | Tidak | Diisi setelah event berhasil dicocokkan; null untuk unmatched event. |
| `payload_hash` | CHAR(64) | — | Ya | SHA-256 hash dari raw payload/request canonical representation untuk integrity/deduplication, bukan secret. |
| `sanitized_payload_summary` | JSONB | — | Tidak | Allowlisted metadata yang disanitasi; schema/version per provider adapter; tidak berisi secret/raw PII yang tak diperlukan. |
| `signature_valid` | BOOLEAN | — | Ya | Hasil authenticity verification. |
| `merchant_valid` | BOOLEAN | — | Tidak | Hasil matching account/merchant. |
| `environment_valid` | BOOLEAN | — | Tidak | Hasil matching environment. |
| `amount_valid` | BOOLEAN | — | Tidak | Hasil nominal validation. |
| `currency_valid` | BOOLEAN | — | Tidak | Hasil currency validation. |
| `order_reference_valid` | BOOLEAN | — | Tidak | Hasil order matching. |
| `provider_event_at` | TIMESTAMPTZ | — | Tidak | Waktu event pada sisi provider. |
| `received_at` | TIMESTAMPTZ | — | Ya | Waktu diterima OrcaPedia. |
| `processing_status` | VARCHAR(30) | — | Ya | `RECEIVED`, `VERIFIED`, `PROCESSED`, `DUPLICATE`, `REJECTED_SIGNATURE`, `REJECTED_MISMATCH`, `UNMATCHED`, `STALE`, `REVIEW_REQUIRED`, `FAILED_PROCESSING`. |
| `normalized_status` | VARCHAR(20) | — | Tidak | Status internal hasil mapping bila sudah tersedia. |
| `processing_error_code` | VARCHAR(80) | — | Tidak | Kode error aman. |
| `processed_at` | TIMESTAMPTZ | — | Tidak | Waktu selesai diproses. |
| `correlation_id` | VARCHAR(100) | — | Ya | Trace ID lintas service. |

**Constraints dan aturan integritas:**
- PK `id`; unique `event_dedupe_key` wajib untuk idempotency.
- Jika `provider_event_id` tersedia dan stabil, unique composite (`provider_code`, `provider_account_reference`, `environment`, `provider_event_id`).
- `payment_attempt_id` optional karena event unmatched harus tetap tercatat untuk operations.
- `normalized_status` hanya boleh salah satu status internal yang disepakati.
- `signature_valid=false` tidak boleh mengubah `payment_attempts.payment_status` atau menghasilkan verified event.
- `processing_status='PROCESSED'` hanya setelah validation + status transition + outbox event (bila success) tersimpan secara konsisten.
- `sanitized_payload_summary` mengikuti allowlist dan schema version; tidak menyimpan raw body, bearer token, signature secret, OTP, PIN, password, PAN, CVV atau credential.
- Event history immutable; update hanya pada processing metadata melalui service role terbatas. Event source content tidak dapat diedit oleh operator.

### 5.4. `payment_status_history` — Append-only Status/Verification History

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID history. |
| `payment_attempt_id` | UUID | FK `payment_attempts.id` | Ya | Attempt yang berubah. |
| `from_status` | VARCHAR(30) | — | Tidak | Status sebelumnya; null saat attempt dibuat. |
| `to_status` | VARCHAR(30) | — | Ya | Status tujuan/internal state. |
| `change_type` | VARCHAR(40) | — | Ya | `CREATED`, `INITIATION_SENT`, `INSTRUCTION_ISSUED`, `PROVIDER_UPDATE`, `VERIFICATION_PASSED`, `VERIFICATION_FAILED`, `INQUIRY_RESULT`, `EXPIRED`, `CANCELED`, `REVIEW_FLAGGED`, `REVIEW_RESOLVED`, `LATE_PAYMENT`. |
| `source_type` | VARCHAR(20) | — | Ya | `SYSTEM`, `PROVIDER`, `SCHEDULER`, `OPERATOR`, `SIMULATOR`. |
| `provider_event_id` | UUID | Logical/physical FK `payment_provider_events.id` | Tidak | Event yang menyebabkan perubahan, bila ada. |
| `actor_user_id` | UUID | Logical ref PB-30/users | Tidak | Admin/operator actor jika perubahan manual. |
| `reason_code` | VARCHAR(80) | — | Tidak | Reason code normalized. |
| `reason_detail` | VARCHAR(500) | — | Tidak | Penjelasan aman tanpa raw payload/credential. |
| `verification_level` | VARCHAR(30) | — | Tidak | Level verification sesudah perubahan. |
| `correlation_id` | VARCHAR(100) | — | Tidak | Trace ID. |
| `created_at` | TIMESTAMPTZ | — | Ya | Timestamp event. |

**Constraints:**
- PK `id`; FK `payment_attempt_id` wajib; FK provider event optional.
- Append-only: role aplikasi tidak memiliki UPDATE/DELETE untuk history. Koreksi dilakukan melalui record baru.
- `to_status` harus valid dan transition harus sesuai state machine.
- Manual operator action wajib actor/reason dan RBAC validation.
- SIMULATOR event harus dilabeli source/environment DEMO dan tidak boleh masuk production event stream.

## 6. Status Model dan Transition Rules

### 6.1 Status Internal Minimum

| Status | Makna | Boleh memberi entitlement? |
|---|---|---|
| `PENDING` | Payment request ada, provider belum mengonfirmasi hasil final. | Tidak |
| `SUCCESS` | Pembayaran berhasil dan verifikasi server-side lengkap. | Dapat menjadi dasar verified event ke PB-17; PB-19 tetap tidak memberi entitlement langsung. |
| `FAILED` | Provider secara sah mengonfirmasi attempt gagal dan tidak berhasil dibayar. | Tidak |
| `EXPIRED` | Payment instruction/attempt melewati expiry dan provider memastikan tidak ada success. | Tidak |
| `CANCELED` | Attempt dibatalkan secara terverifikasi sesuai provider capability. | Tidak |
| `REVIEW_REQUIRED` | Flag/state operasional internal untuk konflik/mismatch/late payment; bukan pengganti fakta status provider bila status faktual sudah diketahui. | Tidak sampai review dan order workflow menyelesaikan kasus. |

### 6.2 Transition Baseline

| Current | Event/Condition | Next | Catatan |
|---|---|---|---|
| `INITIATING` | Provider object dibuat | `PENDING` | Instruction dapat disimpan. |
| `INITIATING` | Provider memastikan create request gagal | `FAILED` | Jika timeout/unknown, jangan gunakan Failed spekulatif. |
| `PENDING` | Verified provider success | `SUCCESS` | Wajib full validation. |
| `PENDING` | Verified failed | `FAILED` | Provider state final. |
| `PENDING` | Verified expired | `EXPIRED` | Pastikan tidak ada success yang masih mungkin. |
| `PENDING` | Verified canceled | `CANCELED` | Provider status sesuai. |
| `SUCCESS` | Event Pending/Failed lama | `SUCCESS` | Catat stale/out-of-order; jangan downgrade. |
| Terminal | Contradictory provider evidence | Review flag | Pertahankan histori dan jalankan inquiry. |
| `SUCCESS` | Order PB-17 sudah terminal | `SUCCESS` + `late_payment=true`/review flag | Catat fakta pembayaran; PB-17 menangani order review, no auto-fulfillment. |

**Catatan:** provider adapter dapat memiliki raw states lebih banyak (settled, captured, authorized, processing, waiting, denied, etc.). Mapping ke lima status PRD harus eksplisit per provider. Status `authorized`/`captured` tidak otomatis Success jika provider contract mengharuskan settlement/paid confirmation terlebih dahulu.

## 7. Index dan Query Pattern

| Index | Kolom | Tujuan |
|---|---|---|
| `uq_payment_attempt_number` | `payment_attempt_number` unique | Lookup internal. |
| `uq_payment_attempt_idempotency_scope` | `environment, order_id, idempotency_key` unique | Cegah initiation duplikat. |
| `uq_payment_attempt_merchant_reference` | `environment, provider_code, provider_account_reference, merchant_reference` unique | Matching request/provider. |
| `idx_payment_attempts_order_created` | `order_id, created_at DESC` | Daftar attempts per order. |
| `idx_payment_attempts_user_created` | `user_id, created_at DESC` | Payment history per user. |
| `idx_payment_attempts_status_expiry` | `payment_status, expires_at` | Pending inquiry/expiry jobs. |
| `idx_payment_attempts_provider_reference` | `provider_code, provider_payment_reference` | Provider inquiry/reconciliation. |
| `uq_payment_instruction_attempt_version` | `payment_attempt_id, instruction_version` unique | Versi instruksi. |
| `uq_payment_instruction_current` | Partial unique `payment_attempt_id WHERE is_current=true` | Maksimal satu instruction current. |
| `uq_provider_event_dedupe_key` | `event_dedupe_key` unique | Idempotent event intake. |
| `uq_provider_event_provider_id` | `provider_code, provider_account_reference, environment, provider_event_id` unique when not null | Dedupe by provider event ID. |
| `idx_provider_events_attempt_received` | `payment_attempt_id, received_at DESC` | Audit attempts. |
| `idx_provider_events_status_received` | `processing_status, received_at` | Unmatched/retry processing queue. |
| `idx_payment_status_history_attempt_time` | `payment_attempt_id, created_at DESC` | Timeline detail. |

Query payment history wajib memfilter `user_id` melalui server session dan order owner confirmation dari PB-17; jangan mengandalkan UUID secrecy sebagai authorization. Query pending harus mempertimbangkan status, `expires_at`, provider capability dan last inquiry time untuk mencegah provider request berlebihan.

## 8. Idempotency, Verification, dan Transaction Integrity

1. **Initiation idempotency:** unique constraint pada scope order/environment/idempotency key. Simpan `request_fingerprint`; key sama tetapi fingerprint berbeda ditolak sebagai conflict.
2. **Provider event idempotency:** unique dedupe key pada inbox. Duplicate delivery hanya mengembalikan acknowledgement yang sesuai protokol dan tidak membuat history/outbox berulang.
3. **Status transition atomicity:** update `payment_attempts`, append `payment_status_history`, update `payment_provider_events`, dan create outbox message berada pada satu transaksi database/transactional boundary yang sesuai.
4. **Concurrency:** lock/compare-and-swap attempt dan payment scope order sehingga dua webhook success pada dua attempts tidak menghasilkan dua verified fulfillment events.
5. **Outbox:** event ke PB-17 dibuat dalam transaksi yang sama dengan status Success. Delivery dapat diulang; PB-17 wajib dedupe berdasarkan verified event ID/idempotency key.
6. **Signature verification:** dilakukan sesuai provider specification; jika membutuhkan raw body, gunakan in-memory request bytes dan jangan persist raw body secara default.
7. **Matching:** merchant/account + environment + provider reference + merchant/order reference + amount + currency wajib cocok sebelum Success.
8. **Unknown/timeout:** status unknown tidak disamakan dengan Failed atau Success; lakukan inquiry sebelum request ulang.
9. **Late payment:** success provider tetap dicatat sebagai fakta payment; flag `late_payment` dikirim ke PB-17 untuk order review.
10. **No entitlement in PB-19:** PB-19 hanya menghasilkan verified payment event; order and fulfillment orchestration tetap PB-17.

## 9. Data Ownership dan Source

| Data | Owner | Peran PB-19 |
|---|---|---|
| Order ID/order number/order type/amount/currency/order lifecycle | PB-17 | Read/validate; store immutable snapshot references as needed. |
| Payment method master/config/mapping/version | PB-18 | Read/validate; store selected reference and snapshot. |
| Payment attempt/instruction/payment status | PB-19 | Source of truth; create/read/update with controlled lifecycle. |
| Provider raw state and transaction reference | Payment provider → PB-19 | Verify, normalize and retain safe reference metadata. |
| Secret API key/signing secret/private key | Secret manager | Resolve by reference only; never store plaintext. |
| Subscription entitlement | PB-20 | No ownership; only PB-17 invokes fulfillment after success. |
| Purchased learning-unit entitlement | PB-16 | No ownership; only PB-17 invokes fulfillment after success. |
| Admin authorization/audit identity | PB-30 | Reuse RBAC and central audit. |
| Payment receipt / billing statement | PB-17 | Supply payment metadata to PB-17; no duplicate order/invoice master. |
| Verified payment event | PB-19 publisher → PB-17 consumer | Publish idempotent contract via outbox. |

## 10. Data Not to Persist

- Bank/e-wallet password, PIN, payment OTP, CVV, raw card PAN, account login credential, user wallet access credential.
- API secret, webhook signing secret, private key, bearer token, provider credential plaintext.
- Full raw webhook body by default. Prefer payload hash + allowlisted safe summary; exception only after legal/security/retention approval.
- Unmasked sensitive payment instruction in application logs, analytics, browser telemetry, error tracker, or URLs that may leak through referrer logs.
- User bank balance, investment portfolio, RDN details or fund subscription/redemption data.
- Duplicate order/invoice/item/entitlement data already owned by PB-17/PB-16/PB-20.

**Instruksi yang memang dibutuhkan untuk pengguna:** VA number, QR payment payload/image reference, payment code atau redirect instruction dapat disimpan secara encrypted/secure reference karena diperlukan untuk membayar. Penyimpanan tersebut wajib terbatas per-attempt, masked saat tidak diperlukan, authorized per owner, tidak dicatat ke log, dan di-retain hanya sesuai operational/legal policy.

## 11. Retention, Privacy, dan Security

- Definisikan retention period untuk payment attempt, provider event metadata, receipt reference, instruksi sensitif, dan audit trail sebelum production launch; lama retensi harus divalidasi legal/compliance/provider contract.
- `payment_instructions` perlu at-rest encryption dan kontrol decryption minimal; key berada pada KMS/secret manager dengan rotation policy.
- Webhook endpoint harus menggunakan TLS, signature validation, replay protection/timestamp window bila provider mendukung, rate limiting dan monitoring.
- Raw payload tidak dicatat ke logs; sanitized event summary mengikuti allowlist per adapter.
- Payment detail API wajib melakukan ownership check ke order PB-17, bukan hanya memeriksa user_id field request.
- Admin Payment Operations menggunakan RBAC PB-30, least privilege, segregation of duties dan audit per action.
- SIMULATED/SANDBOX/PRODUCTION harus dipisahkan oleh credential, endpoints, merchant accounts, event source dan downstream consumer control.
- Data payment hanya dipakai untuk memproses layanan OrcaPedia, bukti transaksi, security, support dan kewajiban yang sah; tidak untuk profil investasi.

## 12. Migration Dependencies dan Sequence

1. Reuse `orders`/`order_items` PB-17; definisikan contract read/validation untuk order status, order owner, amount, currency, expiry dan order type.
2. Reuse `payment_methods` dan `payment_method_provider_mappings` PB-18; definisikan method revalidation API/contract dan config version snapshot.
3. Reuse `users` PB-02 serta RBAC/audit PB-30.
4. Create `payment_attempts` dengan logical refs ke PB-17/PB-18 dan unique constraints idempotency/merchant reference.
5. Create `payment_instructions` dengan per-attempt version, encrypted values/secure reference dan owner authorization.
6. Create `payment_provider_events` dengan event dedupe key dan sanitized payload summary.
7. Create `payment_status_history` sebagai append-only history.
8. Siapkan transactional outbox/inbox infrastructure (reuse platform generic tables bila sudah tersedia; jangan membuat duplikasi table outbox khusus payment jika generic pattern tersedia).
9. Implement provider adapter sandbox dan status mapping; lakukan UAT end-to-end callback/retry/timeout/duplicate/out-of-order/mismatch.
10. Aktifkan LIVE hanya per provider/channel setelah merchant agreement, credentials, signature verification, webhook reachability, operational runbook, reconciliation dan approval lengkap.

## 13. Phase 1 Simulation dan Phase 2 Live

| Komponen | Phase 1 — DEMO/SIMULATED | Phase 2 — LIVE |
|---|---|---|
| Payment attempt | Dibuat pada environment DEMO dengan label jelas. | Dibuat pada SANDBOX/UAT lalu PRODUCTION setelah approval. |
| Payment result | Hanya simulator server-side terotorisasi; bukan parameter bebas browser. | Hanya provider response/callback/inquiry terverifikasi. |
| Instruksi | Contoh instruksi demo; tidak menggunakan rekening/channel nyata. | Instruksi per attempt dari provider live. |
| Event source | `SIMULATOR`, environment DEMO. | `PROVIDER`, environment PRODUCTION. |
| Verified event | Event demo tidak boleh masuk production fulfillment. | Event verified diteruskan ke PB-17. |
| Secret | Demo credentials terpisah/no production credentials. | Secret manager production dengan least privilege. |
| UI | Label DEMO/SIMULASI konsisten. | Jangan menyatakan method live sebelum PB-18 dan provider channel ready. |

## 14. Open Decisions / Dependencies Before Production

1. Provider/gateway yang akan dipilih dan provider-specific API/callback specification.
2. Merchant account/entity, channel enablement, settlement/merchant agreement, dan bukti aktivasi.
3. Definisi expiry default dan sumber authoritative expiry (provider vs PB-17 checkout limit) per payment channel.
4. Provider status mapping (raw codes → Pending/Success/Failed/Expired/Canceled) termasuk arti authorized/captured/settled.
5. Webhook signature method, replay window, IP policy (jika relevan), retry schedule dan acknowledgement semantics.
6. Provider inquiry API availability, rate limits, dan safe retry strategy saat timeout.
7. Retention legal/compliance untuk attempt, event metadata, receipt, VA/QR instructions, dan audit trail.
8. Kebijakan duplicate successful payment, refund, partial refund, chargeback dan dispute (out of scope baseline; wajib dirancang sebelum dukungan live bila dibutuhkan).
9. Apakah encrypted instruction values disimpan langsung dalam database (BYTEA/TEXT ciphertext) atau secure storage reference digunakan.
10. Generic transactional outbox/inbox implementation dan ownership platform-level.

## 15. Definition of Done

- [ ] 4 entitas baru tersedia dengan PK, logical/physical FK, constraints dan indexes.
- [ ] Order dan method context divalidasi dari PB-17/PB-18; browser tidak menjadi source of truth.
- [ ] Attempt baru memiliki idempotency key dan snapshot data yang tidak berubah.
- [ ] Retry menghasilkan attempt baru; attempt lama tetap bisa ditelusuri.
- [ ] Payment instruction disimpan per-attempt dan dilindungi encryption/authorization/expiry.
- [ ] Provider event inbox memiliki unique dedupe key dan payload safe-summary policy.
- [ ] Signature/authenticity verification dan matching merchant/environment/reference/amount/currency berjalan.
- [ ] Lima status minimum PRD terimplementasi dan transition rules diuji.
- [ ] Duplicate, out-of-order, late, unknown, timeout, mismatch dan provider outage ditangani fail-safe.
- [ ] Status history append-only.
- [ ] Verified payment event diterbitkan ke PB-17 melalui outbox/idempotent contract.
- [ ] PB-19 tidak membuat order, mengubah order lifecycle, atau mengaktifkan entitlement.
- [ ] User payment history dan receipt metadata dapat diambil dengan owner authorization.
- [ ] DEMO/SANDBOX/PRODUCTION terisolasi.
- [ ] Tidak ada raw credential/PIN/password/OTP/CVV atau raw webhook body di database/log secara default.
- [ ] RBAC, audit, monitoring, inquiry dan operations runbook tersedia.
- [ ] Semua AC US-19 lulus.
