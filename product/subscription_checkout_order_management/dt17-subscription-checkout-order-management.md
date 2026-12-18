# DT-17: Subscription Checkout & Order Management

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-17 |
| ID Product Backlog | PB-17 |
| Nama fitur | Subscription Checkout & Order Management |
| Urutan prioritas | 18 dari 30 |
| Database decision | **Perlu — 3 entitas baru** |
| Entitas | `orders`, `order_items`, `order_status_history` |
| Entitas existing yang digunakan | `users`, package versions, content purchase offers, payment method catalog, payment events, subscription and content entitlement references |
| Dokumen terkait | US-17, UF-17, PRD §5.5, §5.9, §7.5, §8.4, §8.6; PB-15, PB-16, PB-18, PB-19, PB-20, PB-30 |

## 2. Tujuan Database Requirement

Menentukan penyimpanan order dan checkout OrcaPedia agar setiap transaksi layanan subscription atau pembelian konten dapat memiliki identitas unik, satu item dengan snapshot harga/terms yang immutable, lifecycle order yang dapat ditelusuri, dan hubungan yang konsisten ke modul sumber/fulfillment.

PB-17 menjadi source of truth untuk order dan order item. PB-17 tidak menyimpan payment attempt, payment status, payment provider payload, metode pembayaran, subscription, entitlement, atau purchased content. Status pembayaran tetap dimiliki PB-19. Order baru menjadi `COMPLETED` setelah PB-16 atau PB-20 mengonfirmasi fulfillment.

## 3. Keputusan Kebutuhan Database

**Perlu database.** Checkout membutuhkan persistensi lintas sesi/perangkat, identitas order, idempotency, immutable item snapshot, audit status, riwayat transaksi, serta rekonsiliasi payment/fulfillment. Data order tidak aman bila hanya disimpan di browser/localStorage.

### 3.1. Entitas Baru

| No. | Entitas | Status | Fungsi |
|---:|---|---|---|
| 1 | `orders` | Baru | Header order, owner, tipe, status lifecycle, total, currency, idempotency, expiry dan terms acceptance. |
| 2 | `order_items` | Baru | Satu item transaksi dengan source version reference dan immutable snapshot komersial. |
| 3 | `order_status_history` | Baru | Append-only history seluruh perubahan status order. |

### 3.2. Entitas yang Tidak Dibuat

| Kebutuhan | Pemilik | Keputusan PB-17 |
|---|---|---|
| Payment methods | PB-18 | Reuse reference; tidak membuat tabel method. |
| Payment intent/attempt/transaction/verification | PB-19 | Reuse event/reference; tidak menyimpan payment ledger. |
| Package master/version/benefits | PB-15 | Reuse `package_version_id` dan snapshot. |
| Content purchase offer/version | PB-16 | Reuse `purchase_offer_version_id` dan snapshot. |
| Subscription record/entitlement | PB-20 | Reuse service reference; tidak membuat subscription table. |
| Purchased content ownership/My Library | PB-16 | Reuse fulfillment reference; tidak membuat purchase table. |
| User | PB-02 | Reuse `users.id`. |
| Admin RBAC/audit | PB-30 | Reuse authorization and central audit. |
| Invoice/payment receipt document table | PB-17 derived view | Receipt dihasilkan dari order snapshot dan data pembayaran PB-19; tidak perlu tabel tambahan untuk baseline. |

## 4. Relational Overview

```text
PB-02 users
  | 1
  |----< orders (user_id)
              | 1
              |---- 1 order_items (one item per order in baseline)
              |
              |----< order_status_history

order_items
  |---- optional reference: PB-15 subscription_package_versions.id
  |---- optional reference: PB-16 learning_unit_purchase_offer_versions.id
  |---- optional reference: PB-11 learning_units.id (content item only)

orders / order_items
  |---- reference: PB-18 payment_methods.id (selected method handled as payment attempt metadata in PB-19)
  |---- reference: PB-19 payment_attempts / verified_payment_events (no FK ownership in PB-17)
  |---- reference: PB-20 subscriptions / fulfillment acknowledgement
  |---- reference: PB-16 user_learning_unit_purchases / fulfillment acknowledgement
```

**Catatan:** referensi antar bounded context dapat berupa UUID/reference ID dan contract API/event, bukan selalu hard FK lintas service/schema. Apabila semua modul memakai satu PostgreSQL database/schema, constraint referensial lintas modul dapat dibuat hanya setelah central schema owner menyetujui ownership dan migration dependency. Hindari circular hard FK antara `orders` dengan `payments`, `subscriptions`, atau `user_learning_unit_purchases`.

## 5. Detail Struktur Entitas

### 5.1. `orders` — Header Order

Menyimpan satu transaksi layanan OrcaPedia. Satu order memiliki satu item pada baseline MVP, tetapi header dipisahkan dari item untuk menjaga pola relasi transaksi standar dan memungkinkan evolusi multi-item setelah ada keputusan produk.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID internal order. |
| `order_number` | VARCHAR(40) | UNIQUE | Ya | Nomor order publik yang dapat disebutkan pada receipt/support; format final mengikuti standar nomor transaksi. |
| `user_id` | UUID | FK `users.id` PB-02 | Ya | Pemilik order. |
| `order_type` | VARCHAR(30) | — | Ya | `SUBSCRIPTION` atau `CONTENT_PURCHASE`. |
| `order_status` | VARCHAR(30) | — | Ya | `CREATED`, `AWAITING_PAYMENT`, `PAYMENT_CONFIRMED`, `FULFILLMENT_PENDING`, `COMPLETED`, `CANCELLED`, `EXPIRED`, `REVIEW_REQUIRED`. |
| `subscription_action` | VARCHAR(20) | — | Kondisional | `NEW`, `RENEWAL`, `UPGRADE`; wajib untuk order subscription, NULL untuk content purchase. Downgrade tidak membuat paid order baseline. |
| `subtotal_amount` | BIGINT | — | Ya | Total line item sebelum discount/fee/tax; integer IDR. |
| `discount_amount` | BIGINT | — | Ya | Default 0 pada baseline tanpa promo. |
| `fee_amount` | BIGINT | — | Ya | Biaya layanan eksplisit jika berlaku; default 0. Tidak memasukkan provider fee tersembunyi. |
| `tax_amount` | BIGINT | — | Ya | Default 0 kecuali kewajiban tax diputuskan finance/legal dan diinformasikan. |
| `total_amount` | BIGINT | — | Ya | Total akhir yang disetujui pengguna. |
| `currency_code` | CHAR(3) | — | Ya | Default `IDR`. |
| `idempotency_key` | VARCHAR(100) | — | Ya | Unique dalam scope user; mencegah order ganda akibat retry. |
| `invoice_number` | VARCHAR(40) | UNIQUE | Ya | Nomor invoice/billing statement unik yang diterbitkan per order. |
| `invoice_issued_at` | TIMESTAMPTZ | — | Ya | Waktu invoice/billing statement diterbitkan setelah order tersimpan. |
| `invoice_due_at` | TIMESTAMPTZ | — | Ya | Batas pembayaran invoice; default sama dengan `expires_at` dan mengikuti expiry payment instruction yang lebih awal. |
| `checkout_mode` | VARCHAR(20) | — | Ya | `SIMULATED` atau `LIVE`; server/environment-controlled, tidak dapat dipilih bebas dari client. |
| `terms_version` | VARCHAR(40) | — | Ya | Versi terms/order disclosure yang disetujui. |
| `terms_accepted_at` | TIMESTAMPTZ | — | Ya | Waktu persetujuan user. |
| `expires_at` | TIMESTAMPTZ | — | Ya | Batas order; default 24 jam sejak order dibuat dan dapat diperpendek mengikuti provider expiry PB-19. |
| `completed_at` | TIMESTAMPTZ | — | Tidak | Waktu order menjadi completed setelah fulfillment ack. |
| `cancelled_at` | TIMESTAMPTZ | — | Tidak | Waktu cancel valid. |
| `expired_at` | TIMESTAMPTZ | — | Tidak | Waktu expiry. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu order dibuat. |
| `updated_at` | TIMESTAMPTZ | — | Ya | Waktu update terakhir. |

**Constraints dan validasi:**

- PK `id`; unique `order_number`.
- Unique (`user_id`, `idempotency_key`) untuk create-order request yang sama.
- `order_type IN ('SUBSCRIPTION','CONTENT_PURCHASE')`.
- `order_status` hanya menerima status lifecycle yang terdaftar.
- `checkout_mode IN ('SIMULATED','LIVE')`; LIVE hanya untuk environment yang terkoneksi gateway dan dikonfigurasi server-side.
- `subscription_action` wajib salah satu `NEW`,`RENEWAL`,`UPGRADE` ketika `order_type='SUBSCRIPTION'`; harus NULL untuk `CONTENT_PURCHASE`.
- `subtotal_amount > 0`, `discount_amount >= 0`, `fee_amount >= 0`, `tax_amount >= 0`, `total_amount > 0`; `total_amount = subtotal - discount + fee + tax`. Free/default package tidak membuat paid order.
- `currency_code='IDR'` untuk baseline; semua amount integer penuh rupiah dan tidak menggunakan float/decimal yang tidak terkontrol.
- Setelah order dibuat, field finansial, terms, owner, item source, dan checkout mode menjadi immutable. Koreksi dilakukan melalui adjustment/reconciliation event, bukan overwrite snapshot.
- `terms_accepted_at` wajib sebelum `CREATED`; `expires_at` dan `invoice_due_at` wajib ditetapkan server-side saat order dibuat.
- `invoice_due_at <= expires_at` wajib; perubahan keduanya harus konsisten dan due date tidak boleh diperpanjang melampaui expiry payment instruction provider.
- `invoice_issued_at` wajib pada order yang berhasil commit; `invoice_number` immutable dan harus unik. `invoice_due_at` wajib lebih besar dari `invoice_issued_at`, default sama dengan `expires_at`, dan boleh diperpendek jika PB-19 memberi payment instruction expiry yang lebih awal; perubahan due date wajib dicatat pada status/audit history.
- `completed_at` hanya ada ketika `order_status='COMPLETED'`; `cancelled_at` ketika status `CANCELLED`; `expired_at` ketika status `EXPIRED`.
- Tidak menyimpan `payment_status` sebagai sumber kebenaran. Payment status dibaca dari PB-19.
- Tidak menyimpan payment credentials, provider raw payload, card/wallet/bank secret, atau raw webhook.
- Physical delete dilarang setelah order diterbitkan atau direferensikan oleh PB-19/PB-16/PB-20; retensi mengikuti policy PB-30.

### 5.2. `order_items` — Detail Item dan Snapshot Komersial

Satu row merepresentasikan satu produk/layanan yang dibeli. Satu order baseline wajib memiliki tepat satu item dengan quantity 1. Struktur tabel dibuat terpisah agar harga, terms, nama, benefit, dan sumber penawaran dapat di-snapshot secara historis.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID order item. |
| `order_id` | UUID | FK `orders.id` | Ya | Order pemilik; UNIQUE pada baseline untuk enforce satu item per order. |
| `item_type` | VARCHAR(30) | — | Ya | `SUBSCRIPTION_PACKAGE` atau `LEVEL_3_LEARNING_UNIT`. |
| `package_version_id` | UUID | Reference PB-15 `subscription_package_versions.id` | Kondisional | Wajib untuk item subscription; NULL untuk content purchase. |
| `purchase_offer_version_id` | UUID | Reference PB-16 `learning_unit_purchase_offer_versions.id` | Kondisional | Wajib untuk content purchase; NULL untuk subscription. |
| `learning_unit_id` | UUID | Reference PB-11 `learning_units.id` | Kondisional | Wajib untuk content purchase; canonical Level 3. |
| `package_code_snapshot` | VARCHAR(40) | — | Kondisional | Snapshot kode paket, e.g. BASIC/PLUS/PREMIUM. |
| `item_name_snapshot` | VARCHAR(200) | — | Ya | Nama paket atau learning unit saat order. |
| `item_description_snapshot` | TEXT | — | Tidak | Deskripsi jenis akses/isi paket yang disetujui. |
| `item_version_snapshot` | VARCHAR(60) | — | Tidak | Nomor versi paket/offer/terms yang menjadi dasar order. |
| `benefit_snapshot` | JSONB | — | Kondisional | Snapshot benefit package pada subscription item; NULL/empty untuk content purchase jika tidak relevan. |
| `access_scope_snapshot` | VARCHAR(50) | — | Ya | e.g. `SUBSCRIPTION_PERIOD`, `LEARNING_UNIT_LIFETIME_PURCHASE`. |
| `quantity` | INTEGER | — | Ya | Default 1; baseline wajib 1. |
| `unit_price_amount` | BIGINT | — | Ya | Harga per item dari PB-15/PB-16. |
| `line_discount_amount` | BIGINT | — | Ya | Default 0; promo tidak tersedia pada baseline. |
| `line_total_amount` | BIGINT | — | Ya | `quantity * unit_price - discount`. |
| `currency_code` | CHAR(3) | — | Ya | Default `IDR`. |
| `terms_snapshot` | JSONB | — | Ya | Snapshot jenis akses, periode, renewal, no-prorata disclosure, My Library terms, dan ketentuan item lain yang relevan. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu row dibuat. |

**Constraints dan validasi:**

- PK `id`; FK `order_id` ke `orders.id`.
- UNIQUE `order_id` pada baseline untuk satu item per order. Jika produk menyetujui multi-item pada masa depan, constraint dan AC harus direvisi sebelum implementasi.
- `quantity = 1`.
- `item_type='SUBSCRIPTION_PACKAGE'` mensyaratkan `package_version_id IS NOT NULL`, `purchase_offer_version_id IS NULL`, `learning_unit_id IS NULL`.
- `item_type='LEVEL_3_LEARNING_UNIT'` mensyaratkan `purchase_offer_version_id IS NOT NULL`, `learning_unit_id IS NOT NULL`, `package_version_id IS NULL`.
- Untuk content purchase, learning unit yang dirujuk harus `LEVEL_3` pada saat order validasi; PB-16 menjadi owner eligibility check.
- `unit_price_amount > 0`, `line_discount_amount >= 0`, `line_total_amount > 0`, dan perhitungan harus konsisten.
- `currency_code` harus sama dengan `orders.currency_code`.
- Snapshot JSON harus schema-versioned atau memiliki field versi yang jelas; hindari menyimpan PII yang tidak diperlukan atau secrets.
- Semua snapshot komersial immutable setelah order dibuat.
- Order source reference harus tetap dapat dilacak walaupun package/offer version menjadi PAUSED/RETIRED di kemudian hari.

### 5.3. `order_status_history` — Histori Perubahan Status

Mencatat setiap transisi order secara append-only. Entitas ini digunakan untuk customer support, audit, dan rekonsiliasi. Satu perubahan order status harus menyimpan status header dan history row dalam satu transaksi database.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID event history. |
| `order_id` | UUID | FK `orders.id` | Ya | Order pemilik event. |
| `from_status` | VARCHAR(30) | — | Tidak | NULL hanya untuk status pertama saat order dibuat. |
| `to_status` | VARCHAR(30) | — | Ya | Status tujuan lifecycle. |
| `reason_code` | VARCHAR(60) | — | Ya | Alasan terstandar, e.g. `ORDER_CREATED`, `PAYMENT_INITIATED`, `VERIFIED_PAYMENT_SUCCESS`, `FULFILLMENT_ACKNOWLEDGED`, `USER_CANCELLED`, `ORDER_EXPIRED`, `PAYMENT_MISMATCH`, `LATE_PAYMENT_SUCCESS`, `FULFILLMENT_RETRY`. |
| `actor_type` | VARCHAR(30) | — | Ya | `USER`, `SYSTEM`, `PB19`, `PB16`, `PB20`, `ADMIN`. |
| `actor_reference` | VARCHAR(100) | — | Tidak | User/service/admin reference yang aman. |
| `source_event_id` | VARCHAR(150) | — | Tidak | Reference event dari PB-19/PB-16/PB-20; unique nullable bila satu source event hanya boleh membuat satu status transition. |
| `correlation_id` | VARCHAR(100) | — | Tidak | Untuk trace lintas service. |
| `note` | VARCHAR(500) | — | Tidak | Catatan singkat tanpa payment secrets/raw payload. |
| `created_at` | TIMESTAMPTZ | — | Ya | Timestamp server. |

**Constraints dan validasi:**

- PK `id`; FK `order_id` ke `orders.id`.
- `to_status` wajib status order terdaftar; `from_status` NULL atau status terdaftar.
- Append-only: application role normal tidak boleh UPDATE/DELETE record history; koreksi dibuat sebagai event baru.
- UNIQUE (`source_event_id`, `to_status`) ketika keduanya non-null untuk mencegah event sumber yang sama mengulang transisi ke status tujuan yang sama; satu event dapat secara sah memicu lebih dari satu tahap transisi yang berbeda.
- `actor_type` dibatasi enum/check yang disetujui.
- `created_at` dibuat server-side dan tidak dapat diatur client.
- `note` tidak boleh menyimpan PAN/CVV, PIN, password, OTP, API key, session token, raw webhook, atau wallet secret.

## 6. Order Status dan Transition Matrix

| Dari | Ke | Syarat |
|---|---|---|
| — | CREATED | User telah menyetujui summary dan order/item berhasil commit. |
| CREATED | AWAITING_PAYMENT | PB-19 berhasil membuat payment attempt/instruction. |
| CREATED | CANCELLED | Pengguna membatalkan sebelum payment initiation. |
| AWAITING_PAYMENT | PAYMENT_CONFIRMED | Verified payment success event valid dari PB-19. |
| AWAITING_PAYMENT | CANCELLED | User cancel; PB-19 dikonfirmasi belum ada success dan payment tidak dalam status ambigu. |
| AWAITING_PAYMENT | EXPIRED | Batas order/payment instruction lewat dan PB-19 mengonfirmasi belum ada success. |
| PAYMENT_CONFIRMED | FULFILLMENT_PENDING | PB-17 dispatch entitlement activation ke PB-16/PB-20. |
| FULFILLMENT_PENDING | COMPLETED | PB-16/PB-20 mengirim fulfillment acknowledgment success. |
| PAYMENT_CONFIRMED / FULFILLMENT_PENDING | REVIEW_REQUIRED | Mismatch, late/ambiguous event, atau fulfillment tidak dapat direkonsiliasi. |
| EXPIRED / CANCELLED | REVIEW_REQUIRED | Late verified payment success terdeteksi setelah state terminal. |

**Payment status tidak disimpan di order:** PB-19 mengelola setiap attempt dengan status Pending, Success, Failed, Expired, Canceled. Contoh: payment attempt pertama Failed lalu attempt kedua Pending, order dapat tetap `AWAITING_PAYMENT`. Status order tidak boleh menjadi mirror tabel payments.

## 7. Index dan Constraint Tambahan

1. Unique index pada `orders.order_number`.
2. Unique index pada (`orders.user_id`, `orders.idempotency_key`).
3. Index pada (`orders.user_id`, `orders.created_at DESC`) untuk riwayat pengguna.
4. Index pada (`orders.order_status`, `orders.expires_at`) untuk expiry/reconciliation queue.
5. Index pada (`orders.order_type`, `orders.created_at DESC`) untuk reporting.
6. Unique index pada `order_items.order_id` untuk batas satu item per order baseline.
7. Index pada `order_items.package_version_id` dan `purchase_offer_version_id` untuk audit produk sumber.
8. Index pada `order_items.learning_unit_id` untuk content-order reconciliation.
9. Index pada (`order_status_history.order_id`, `order_status_history.created_at`) untuk timeline order.
10. Unique partial composite index pada (`order_status_history.source_event_id`, `order_status_history.to_status`) ketika keduanya non-null.
11. Check constraints untuk order type/status/action, item type/reference exclusivity, quantity=1, currency, nominal nonnegative, dan total calculation.
12. Semua perubahan order dan status history harus atomic dalam satu transaction.

## 8. Seed Data dan Contoh Snapshot

### 8.1. Invoice dan Receipt Baseline

Setiap order yang berhasil dibuat menerbitkan satu invoice/billing statement. Nomor invoice, waktu penerbitan, dan batas pembayaran dicatat pada header `orders`. Isi invoice diturunkan dari order header dan `order_items` snapshot, sehingga satu sumber angka transaksi digunakan oleh checkout, invoice, riwayat, dan receipt. Invoice bukan faktur pajak. Receipt/paid confirmation ditampilkan setelah PB-19 menyediakan informasi pembayaran yang aman dan diverifikasi. Tidak dibuat tabel `invoices` terpisah karena pada baseline relasi invoice selalu satu-ke-satu dengan order dan tidak mempunyai lifecycle terpisah.

### 8.2. Jenis Order Baseline

| `order_type` | `item_type` | Sumber | Contoh |
|---|---|---|---|
| SUBSCRIPTION | SUBSCRIPTION_PACKAGE | PB-15 | Paket Basic Rp5.000/bulan |
| SUBSCRIPTION | SUBSCRIPTION_PACKAGE | PB-15 | Paket Plus Rp15.000/bulan |
| SUBSCRIPTION | SUBSCRIPTION_PACKAGE | PB-15 | Paket Premium Rp30.000/bulan |
| CONTENT_PURCHASE | LEVEL_3_LEARNING_UNIT | PB-16 | Satu learning unit Level 3 Rp5.000 |

Harga adalah baseline PRD dan harus diambil dari versioned source service, bukan hard-coded di PB-17.

### 8.3. Contoh Order Snapshot Subscription

```json
{
  "orderType": "SUBSCRIPTION",
  "subscriptionAction": "NEW",
  "itemType": "SUBSCRIPTION_PACKAGE",
  "packageVersionId": "<pb15-version-id>",
  "packageCode": "BASIC",
  "itemNameSnapshot": "Basic",
  "billingInterval": "MONTHLY",
  "benefitSnapshot": {"level2": "UNLIMITED", "level3PurchaseSeparately": true},
  "quantity": 1,
  "unitPriceAmount": 5000,
  "currency": "IDR",
  "totalAmount": 5000
}
```

### 8.4. Contoh Order Snapshot Content Purchase

```json
{
  "orderType": "CONTENT_PURCHASE",
  "itemType": "LEVEL_3_LEARNING_UNIT",
  "learningUnitId": "<pb11-learning-unit-id>",
  "purchaseOfferVersionId": "<pb16-offer-version-id>",
  "itemNameSnapshot": "Advanced Fund Fact Sheet Analysis",
  "accessScopeSnapshot": "LEARNING_UNIT_LIFETIME_PURCHASE",
  "quantity": 1,
  "unitPriceAmount": 5000,
  "currency": "IDR",
  "totalAmount": 5000
}
```

Nilai ID, title, price, version, dan terms di atas adalah contoh payload konseptual; semua nilai produksi berasal dari PB-15/PB-16 server-side.

## 9. Data Ownership, Source, dan Data yang Tidak Disimpan

| Data | Source of truth | Penyimpanan PB-17 |
|---|---|---|
| User ID | PB-02 | FK reference di `orders.user_id` |
| Package name/version/price/benefits/terms | PB-15 | Snapshot pada `order_items` |
| Learning unit name/offer version/price/terms | PB-16/PB-11 | Stable references + snapshot pada `order_items` |
| Payment method active and label | PB-18 | Reference disimpan oleh PB-19 payment attempt; PB-17 tidak membuat master method |
| Payment status/attempt/provider payment reference | PB-19 | Dibaca melalui service/event; hanya `source_event_id`/correlation reference seperlunya di history |
| Subscription ID/status/period | PB-20 | Tidak disimpan; reference boleh dipakai di audit metadata bila diperlukan |
| Purchased entitlement | PB-16 | Tidak disimpan; fulfillment reference saja |
| Order amount and total | Derived from PB-15/PB-16 server-side snapshot | Disimpan immutable di `orders` dan `order_items` |
| Status history | PB-17 | Append-only di `order_status_history` |
| Invoice/receipt view | Order snapshot + PB-19 safe payment info | Invoice number/issue/due timestamp di order header; content sebagai derived view, tidak memerlukan invoice/receipt table baseline |

**Tidak disimpan pada PB-17:** payment credentials, raw webhook body/signature secrets, card PAN/CVV, PIN, password bank, wallet login, API keys, QR/payment code secrets after provider expiry where not required, raw session token, dan full provider payload yang tidak dibutuhkan.

## 10. Lifecycle dan Retensi

1. Order dan item dibuat setelah user menyetujui order summary.
2. Perubahan order status harus melalui state transition service yang memvalidasi status sebelumnya.
3. Order snapshot, invoice reference, dan status history tidak dihapus ketika order Completed/Cancelled/Expired.
4. Order yang belum dibayar diexpire berdasarkan provider expiry atau default checkout expiry.
5. Completed order tetap menjadi transaction history meskipun subscription kemudian expired.
6. Purchased content yang sudah aktif tetap mengikuti ownership policy PB-16, tidak mengikuti expiry subscription.
7. Refund/reversal mengikuti event PB-19 dan kebijakan entitlement PB-16/PB-20; order/payment history tetap dapat ditelusuri.
8. Retention, masking, and deletion follow PRD privacy requirements and PB-30 policy. No hard delete while legal/audit/transaction retention obligations remain.

## 11. Migration Sequence

1. Pastikan central `db/schema.prisma` atau central schema project sudah memiliki `users` PB-02, package version PB-15, dan purchase offer version/content reference PB-16.
2. Definisikan enum/check untuk `order_type`, `order_status`, `subscription_action`, `checkout_mode`, `item_type`, dan `actor_type`.
3. Buat `orders` dengan FK user, unique order number/invoice number/idempotency, invoice issue/due timestamps, order lifecycle, amount fields, currency, terms, checkout mode, dan expiry timestamps.
4. Buat `order_items` dengan FK order; source reference ke package/offer version dan learning unit; unique order_id dan check item reference exclusivity.
5. Buat `order_status_history` dengan FK order, append-only enforcement, and unique source_event_id.
6. Tambahkan indexes pada history, user history, order status/expiry, item source references.
7. Implementasikan server-side service untuk source validation, price snapshot, create order transaction, idempotent payment initiation, verified event transition, fulfillment command, acknowledgment, and receipt read model.
8. Hubungkan PB-18 active payment methods dan PB-19 payment initiation/verified events; jangan membuat payment table di migration PB-17.
9. Hubungkan PB-16/PB-20 fulfillment callback dengan idempotency dan error/reconciliation queue.
10. Tambahkan simulated environment support dengan data marker/flag server-side, terpisah dari production mode.
12. Buat tests: order idempotency, amount mismatch, order state transitions, late success, expiry race, retry attempts, ownership, and fulfillment ack.

### Central Schema Notes

- `orders` adalah sumber kebenaran tunggal untuk order; `order_items` menyimpan immutable purchase snapshot.
- `order_status_history` append-only dan ditulis atomik dengan header update.
- Payment entities tetap dimiliki PB-19, subscription oleh PB-20, purchased content ownership oleh PB-16.
- Jangan membuat `payments`, `payment_methods`, `subscriptions`, `user_entitlements`, atau `user_learning_unit_purchases` di migration PB-17.
- Untuk arsitektur service terpisah, gunakan stable IDs dan signed service contracts/event; untuk monolith/shared DB, tentukan FK lintas domain secara eksplisit melalui central schema owner.
- Satu order one item baseline ditegakkan dengan unique `order_items.order_id`. Jangan mengimplementasikan cart tanpa perubahan PRD/US/UF/DT.

## 12. API/Service Contract yang Disarankan

Nama route bersifat konseptual; final endpoint mengikuti API standard project.

| Service | Method konseptual | Fungsi |
|---|---|---|
| Create subscription order | `POST /orders/subscription` | Memvalidasi intent PB-20/PB-15 dan membuat order snapshot. |
| Create content order | `POST /orders/content-purchase` | Menerima intent PB-16 dan membuat order snapshot. |
| Get active payment methods | `GET /payment-methods/active` | Delegasi read ke PB-18. |
| Initiate payment | `POST /payments/intents` | Delegasi payment creation ke PB-19. |
| Receive verified payment event | Internal event handler | Memvalidasi event PB-19 dan mengubah lifecycle order. |
| Fulfill subscription | Internal command | Meminta PB-20 aktivasi/renewal/upgrade. |
| Fulfill content purchase | Internal command | Meminta PB-16 purchased entitlement. |
| List user orders | `GET /orders` | Riwayat milik user aktif. |
| Get order detail | `GET /orders/{orderId}` | Snapshot/detail order milik user aktif. |
| Get receipt | `GET /orders/{orderId}/receipt` | Printable receipt dari snapshot + payment summary aman. |
| Cancel unpaid order | `POST /orders/{orderId}/cancel` | Membatalkan order jika belum success/fulfillment. |

### Error Codes

| Code | Arti |
|---|---|
| `ORDER_AUTH_REQUIRED` | Sesi pengguna tidak valid. |
| `ORDER_SOURCE_INVALID` | Intent/source reference tidak valid. |
| `ORDER_ITEM_UNAVAILABLE` | Item atau offer tidak tersedia. |
| `ORDER_ELIGIBILITY_FAILED` | User tidak memenuhi syarat. |
| `ORDER_PRICE_CHANGED` | Sumber harga berubah sebelum confirm. |
| `ORDER_TERMS_NOT_ACCEPTED` | Terms belum disetujui. |
| `ORDER_IDEMPOTENCY_CONFLICT` | Key sama digunakan untuk intent berbeda. |
| `ORDER_NOT_PAYABLE` | Order tidak dapat dibayar pada state ini. |
| `PAYMENT_METHOD_UNAVAILABLE` | Payment method tidak aktif. |
| `PAYMENT_INITIATION_FAILED` | Payment provider gagal membuat attempt. |
| `PAYMENT_EVENT_MISMATCH` | Event tidak cocok dengan order snapshot. |
| `ORDER_ALREADY_PAID` | Verified success sudah diproses. |
| `ORDER_EXPIRED` | Order sudah expired. |
| `ORDER_CANCEL_NOT_ALLOWED` | Cancel tidak diperbolehkan pada state sekarang. |
| `FULFILLMENT_PENDING` | Entitlement masih diproses. |
| `FULFILLMENT_RECONCILIATION_REQUIRED` | Perlu rekonsiliasi manual/operasional. |
| `ORDER_ACCESS_DENIED` | User mencoba membuka order milik user lain. |

## 13. Definition of Done

- [ ] Tiga entitas baru dibuat sesuai schema dan ownership.
- [ ] `orders` dan `order_items` dibuat atomik serta satu item per order pada baseline.
- [ ] Snapshot package/offer/price/terms immutable dan diambil server-side.
- [ ] Payment status tetap dimiliki PB-19; order status PB-17 tidak menduplikasi payment status.
- [ ] Semua lifecycle transition tervalidasi dan tercatat pada append-only history.
- [ ] Idempotency mencakup create order, payment event, dan fulfillment.
- [ ] Late success, mismatch, expiry race, dan fulfillment timeout masuk reconciliation tanpa auto grant.
- [ ] Fulfillment ack PB-16/PB-20 menjadi prasyarat order Completed.
- [ ] Riwayat dan receipt menampilkan snapshot historis.
- [ ] Simulated checkout terpisah dan diberi label; live mode server-configured.
- [ ] Tidak ada payment method/payment/subscription/content ownership table duplikatif.
- [ ] Schema migration, index, constraint, test, dan central schema document diperbarui.
