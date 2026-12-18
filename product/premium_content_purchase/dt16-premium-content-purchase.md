# DT-16: Premium Content Purchase

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-16 |
| ID Product Backlog | PB-16 |
| Nama fitur | Premium Content Purchase |
| Urutan prioritas | 17 |
| Prioritas | Should |
| Fase rekomendasi | Phase 2 |
| Keputusan database | Perlu — 3 entitas baru untuk offer, offer version, dan purchased entitlement; My Library bukan tabel baru |
| Database owner | PB-16 Premium Content Purchase |
| Sumber utama | PRD v1.0 §1.4, §5.4(C), §5.5, §5.9, §6 PB-13/PB-15–PB-20, §7.3–§7.5, §8 NFR, §9.1; BR-15–BR-18, BR-27–BR-35; PB-11 DT-11, PB-13 DT-13, PB-14 DT-14, PB-15 DT-15, PB-17–PB-20, PB-30 DT-30 |

## 2. Keputusan Kebutuhan Database

**Perlu database.** PB-16 memerlukan penyimpanan katalog offer per canonical Level 3 learning unit, riwayat versi harga/terms, dan bukti purchased entitlement yang terbentuk setelah pembayaran sukses diverifikasi. Entitlement harus tetap dapat dibaca pada My Library setelah subscription berakhir, lintas perangkat, serta setelah materi memperoleh versi published baru.

PB-16 **tidak membuat tabel order, order item, invoice, checkout, payment, payment method, atau My Library terpisah**. PB-17 merupakan pemilik order/checkout; PB-18 merupakan pemilik metode pembayaran; PB-19 merupakan pemilik payment processing/verification. PB-16 mengirim purchase intent ke PB-17 dan menerima verified event dari PB-19 untuk menerbitkan purchased entitlement. My Library merupakan query/read model atas histori `user_learning_unit_purchases`; status `ACTIVE` dapat dibuka, sedangkan `SUSPENDED`/`REVOKED` hanya ditampilkan sebagai histori.

Satu item pembelian adalah stable `learning_unit_id` dari PB-11, bukan satu artikel/video. Jika satu unit terdiri atas artikel dan video, satu entitlement membuka seluruh komponen wajib dalam unit tersebut. Purchase entitlement melekat pada stable unit, sementara progress membaca/menonton versi tertentu tetap dimiliki PB-14.

## 3. Prinsip Data dan Ownership

1. Hanya unit dengan `learning_level = LEVEL_3` yang dapat memiliki purchase offer.
2. `learning_unit_id` merupakan canonical reference dari PB-11 dan menjadi SKU yang stabil untuk pembelian satuan.
3. Satu user hanya boleh memiliki satu purchased entitlement aktif untuk satu `learning_unit_id`.
4. Satu entitlement harus dapat ditelusuri ke offer version, order item PB-17, dan verified payment event PB-19.
5. Harga awal Rp5.000 per learning unit dalam IDR mengikuti asumsi PRD; harga aktual berasal dari `learning_unit_purchase_offer_versions` yang aktif.
6. Offer version yang telah dipublikasikan immutable. Perubahan harga/terms dibuat sebagai versi baru.
7. PB-17 menyimpan order/order-item snapshot harga yang ditagihkan; PB-16 tidak membuat snapshot order/payment duplikat.
8. Purchased entitlement hanya dibuat setelah event Success server-side dari PB-19 diverifikasi dan dicocokkan dengan order item.
9. Event pembayaran/fulfillment idempotent; callback berulang tidak membuat ownership ganda.
10. Purchase entitlement mengikuti stable `learning_unit_id`, tidak kedaluwarsa karena subscription berakhir, dan dapat membuka versi published baru sesuai kontrak PB-13.
11. My Library adalah read model atas histori purchased entitlement; status `ACTIVE` dapat dibuka, sedangkan `SUSPENDED`/`REVOKED` ditampilkan sebagai histori. Subscription access dan Plus credit access tidak disamakan dengan ownership permanen.
12. Premium aktif mendapatkan Level 3 melalui PB-20; PB-16 tidak menawarkan charge satuan untuk unit yang sama selama Premium entitlement aktif.
13. Purchase satuan hanya tersedia untuk pengguna Basic dengan subscription aktif. Free hanya memperoleh preview; Plus hanya menggunakan kredit Level 3 melalui PB-20 (3 kredit per periode tanpa rollover); Premium memperoleh full access selama subscription aktif. Tidak ada purchase satuan PB-16 untuk Free/Plus/Premium.
14. Refund/reversal ditangani PB-17/PB-19. PB-16 hanya menerima event reversal terverifikasi untuk mengubah status entitlement.
15. Data order/payment lengkap, provider secret, raw webhook, dan payment credential tidak disimpan PB-16.
16. Tabel menggunakan schema database terpusat/schema-first. Tidak boleh membuat model/tabel duplikat di modul lain.

## 4. Ringkasan Entitas Baru

| No. | Entitas | Status | Fungsi |
|---:|---|---|---|
| 1 | `learning_unit_purchase_offers` | Baru | Identitas offer untuk menjual satu canonical Level 3 learning unit. |
| 2 | `learning_unit_purchase_offer_versions` | Baru | Versi harga, currency, terms, validity period, dan publication lifecycle. |
| 3 | `user_learning_unit_purchases` | Baru | Purchased entitlement user setelah verified payment; source of truth My Library. |

**Tidak dibuat:** `my_library_items`, `content_purchase_orders`, `content_purchase_payments`, `user_content_cart`, `purchase_payment_webhooks`, atau tabel order/payment lokal PB-16. Semua data tersebut dimiliki/read dari PB-17/PB-18/PB-19.

## 5. Entitas/Tabel Database

### 5.1. `learning_unit_purchase_offers` — Master Offer per Learning Unit

Satu record offer mengidentifikasi satu SKU pembelian satuan yang stabil. Offer mengacu ke `learning_units.id` milik PB-11; harga/terms tidak diletakkan pada master, tetapi pada versi offer.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID master offer. |
| `learning_unit_id` | UUID | FK `learning_units.id` PB-11, UNIQUE | Ya | Canonical learning unit Level 3 yang dijual. |
| `offer_code` | VARCHAR(80) | UNIQUE | Ya | Kode stabil offer/SKU; misalnya `L3-<unit-code>`. |
| `offer_status` | VARCHAR(20) | — | Ya | `ACTIVE` atau `RETIRED`; penawaran rinci berada pada status versi. |
| `created_by_user_id` | UUID | FK `users.id` PB-02 | Ya | Petugas pembuat offer. |
| `updated_by_user_id` | UUID | FK `users.id` PB-02 | Tidak | Petugas terakhir memperbarui metadata offer. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu pembuatan. |
| `updated_at` | TIMESTAMPTZ | — | Ya | Waktu perubahan metadata master. |

**Constraints dan validasi:**

- Unique `learning_unit_id`: baseline satu offer master per canonical learning unit.
- Unique `offer_code`.
- `offer_status` hanya `ACTIVE` atau `RETIRED`.
- FK `learning_unit_id` harus mengacu pada `learning_units.id` PB-11; proses create/publish memvalidasi `learning_level = LEVEL_3`.
- Unit tidak boleh dihapus fisik jika pernah ditawarkan atau dibeli; gunakan lifecycle status pada PB-11 dan/atau offer.
- Offer master `RETIRED` tidak ditawarkan untuk purchase baru; entitlement yang sudah aktif tidak otomatis dihapus.
- Perubahan harga tidak boleh mengubah master; gunakan versi pada 5.2.
- Petugas create/update harus memiliki permission PB-30; `created_by_user_id`/`updated_by_user_id` menunjuk `users.id` yang relevan.

### 5.2. `learning_unit_purchase_offer_versions` — Versi Harga dan Terms

Menyimpan harga, currency, periode efektif, terms, dan status publikasi. Satu offer dapat memiliki beberapa versi. PB-17 mereferensikan versi ini dan menyimpan order snapshot agar harga tetap konsisten setelah transaksi dibuat.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID offer version; digunakan oleh PB-17 sebagai referensi offer. |
| `purchase_offer_id` | UUID | FK `learning_unit_purchase_offers.id` | Ya | Master offer pemilik. |
| `version_number` | INTEGER | — | Ya | Nomor versi monotonik per offer. |
| `price_amount` | BIGINT | — | Ya | Harga rupiah penuh; baseline awal `5000`. |
| `currency_code` | CHAR(3) | — | Ya | `IDR`. |
| `billing_type` | VARCHAR(20) | — | Ya | `ONE_TIME`; tidak ada recurring charge. |
| `access_scope` | VARCHAR(30) | — | Ya | `LEARNING_UNIT`; satu item mencakup semua media mapping dalam unit. |
| `terms_version` | VARCHAR(40) | — | Ya | Identifier versi syarat pembelian. |
| `terms_text` | TEXT | — | Ya | Ketentuan one-time purchase, My Library, content availability, dan refund/reversal. |
| `effective_from` | TIMESTAMPTZ | — | Ya | Awal offer version efektif. |
| `effective_to` | TIMESTAMPTZ | — | Tidak | Akhir masa efektif jika dijadwalkan berhenti. |
| `version_status` | VARCHAR(20) | — | Ya | `DRAFT`, `IN_REVIEW`, `APPROVED`, `SCHEDULED`, `PUBLISHED`, `PAUSED`, `REJECTED`, `RETIRED`. |
| `created_by_user_id` | UUID | FK `users.id` PB-02 | Ya | Petugas pembuat versi. |
| `approved_by_user_id` | UUID | FK `users.id` PB-02 | Tidak | Reviewer/approver. |
| `approved_at` | TIMESTAMPTZ | — | Tidak | Waktu approval. |
| `published_at` | TIMESTAMPTZ | — | Tidak | Waktu publikasi. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu pembuatan. |

**Constraints dan validasi:**

- Unique (`purchase_offer_id`, `version_number`); `version_number > 0`.
- `price_amount > 0`; `currency_code = 'IDR'` pada baseline Indonesia.
- `billing_type = 'ONE_TIME'` dan `access_scope = 'LEARNING_UNIT'` pada baseline.
- `terms_version` wajib; terms harus menyebut ownership My Library dan kemungkinan konten unavailable/takedown.
- `effective_to` harus NULL atau lebih besar dari `effective_from`.
- Maksimal satu versi `PUBLISHED` yang efektif untuk satu master offer pada timestamp sama; enforce melalui exclusion/partial constraint atau transaction lock saat publish.
- `PUBLISHED` immutable untuk harga, currency, scope, terms, effective dates, dan approval metadata. Perubahan selalu membuat versi baru.
- Maker tidak boleh menjadi approver versinya sendiri (maker-checker PB-30).
- `PAUSED` menghentikan pembelian baru tetapi tidak mencabut ownership yang sudah aktif.
- `RETIRED` menyimpan histori; record tidak dihapus karena dapat direferensikan oleh order dan entitlement lama.
- Versi yang telah direferensikan oleh PB-17/PB-16 tidak boleh dihapus fisik.

### 5.3. `user_learning_unit_purchases` — Purchased Entitlement

Satu record merepresentasikan kepemilikan satu learning unit oleh satu user setelah pembayaran sukses terverifikasi. Record ini menjadi sumber data My Library. Entitlement berorientasi stable `learning_unit_id`, bukan media atau versi tertentu.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID purchase entitlement. |
| `user_id` | UUID | FK `users.id` PB-02 | Ya | Pemilik entitlement. |
| `learning_unit_id` | UUID | FK `learning_units.id` PB-11 | Ya | Stable canonical unit yang dimiliki. |
| `purchase_offer_version_id` | UUID | FK `learning_unit_purchase_offer_versions.id` | Ya | Versi harga/terms yang digunakan saat order dibuat. |
| `source_order_id` | UUID | Referensi PB-17 `orders.id` (kontrak lintas modul) | Ya | Order yang membentuk purchase. |
| `source_order_item_id` | UUID | Referensi PB-17 `order_items.id` (kontrak lintas modul), UNIQUE | Ya | Order item spesifik; satu order item hanya boleh mengaktifkan satu entitlement. |
| `verified_payment_event_id` | VARCHAR(150) | Referensi event PB-19, UNIQUE | Ya | ID event payment success yang sudah diverifikasi. |
| `payment_reference` | VARCHAR(150) | — | Ya | Reference transaksi provider dari PB-19; bukan credential. |
| `entitlement_status` | VARCHAR(20) | — | Ya | `ACTIVE`, `SUSPENDED`, `REVOKED`. |
| `purchased_at` | TIMESTAMPTZ | — | Ya | Timestamp verified purchase/activation. |
| `suspended_at` | TIMESTAMPTZ | — | Tidak | Waktu entitlement disuspend. |
| `revoked_at` | TIMESTAMPTZ | — | Tidak | Waktu entitlement dicabut. |
| `status_reason_code` | VARCHAR(50) | — | Tidak | Kode alasan suspend/revoke, mis. `VERIFIED_REFUND`, `CHARGEBACK_CONFIRMED`, `ADMIN_COMPLIANCE_ACTION`, `DUPLICATE_RECONCILIATION`. |
| `status_reason_note` | VARCHAR(500) | — | Tidak | Catatan ringkas, tidak menyimpan raw payment payload atau data sensitif. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMPTZ | — | Ya | Waktu perubahan status. |

**Constraints dan validasi:**

- FK `user_id` ke `users.id` PB-02.
- FK `learning_unit_id` ke `learning_units.id` PB-11 dan harus `LEVEL_3` saat fulfillment.
- FK `purchase_offer_version_id` ke versi offer yang digunakan saat order item dibuat; versi harus historis-valid walaupun kemudian retired.
- `source_order_item_id` UNIQUE agar satu order item tidak membuat entitlement ganda.
- `verified_payment_event_id` UNIQUE agar event fulfillment tidak dipakai dua kali untuk order berbeda.
- Partial unique (`user_id`, `learning_unit_id`) WHERE `entitlement_status = 'ACTIVE'` untuk mencegah dua ownership aktif bagi user/unit yang sama; implementasi dapat memakai partial index DB yang mendukungnya.
- `payment_reference` nonblank; bukan provider secret, token, card PAN, atau raw webhook payload.
- `purchased_at` hanya dapat diisi dari server timestamp setelah verified payment event diterima; client tidak dapat menulis timestamp/ownership.
- `ACTIVE` tidak memiliki `revoked_at`; `SUSPENDED` memiliki `suspended_at`; `REVOKED` memiliki `revoked_at` dan `status_reason_code`.
- Perubahan status harus melalui command/service terotorisasi, dengan audit event PB-30.
- Tidak ada `expires_at` untuk purchased ownership normal; subscription expiry tidak mengubah status record ini.
- Jika konten ditarik, PB-13 availability mengontrol delivery; tidak perlu mengubah purchase status menjadi revoked hanya karena konten sementara unavailable.
- Untuk re-purchase setelah entitlement sebelumnya direvoke karena refund/reversal, partial unique memungkinkan entitlement baru setelah rekonsiliasi final; histori lama tetap dipertahankan.

## 6. Seed Data dan Offer Baseline

### 6.1. Harga Awal

| Atribut | Baseline |
|---|---|
| Item penjualan | Satu canonical `learning_unit_id` Level 3 |
| Harga awal | Rp5.000 |
| Currency | IDR |
| Billing type | One-time |
| Renewal | Tidak ada |
| Access scope | Seluruh konten yang menjadi komponen satu learning unit |
| Ownership | Persisten di My Library setelah payment verified |
| Version binding | Entitlement melekat pada stable learning unit; versi latest published mengikuti availability PB-13 |

Rp5.000 merupakan harga awal dalam PRD §9.1 yang masih dapat diuji melalui willingness-to-pay. Admin dapat memperbarui harga menggunakan offer version baru dengan persetujuan; jangan hard-code nominal pada PB-13/frontend.

### 6.2. Contoh Offer

| Learning unit | Level | Offer status | Price | Catatan |
|---|---|---|---:|---|
| L3-FfS-Advanced-01 | LEVEL_3 | PUBLISHED | Rp5.000 | Contoh ilustratif; ID/unit aktual berasal dari PB-11. |
| L3-Risk-Analysis-01 | LEVEL_3 | PUBLISHED | Rp5.000 | Contoh ilustratif; ID/unit aktual berasal dari PB-11. |
| L2-Intermediate-01 | LEVEL_2 | Tidak eligible | — | Tidak boleh dijual lewat PB-16. |

## 7. Entitas Existing yang Digunakan Kembali

| Entitas/Service | Pemilik | Penggunaan PB-16 | Keputusan |
|---|---|---|---|
| `users` | PB-02 | FK user, actor offer creator/approver | Reuse; tidak membuat account table. |
| `learning_units` | PB-11 | Canonical SKU dan eligibility `LEVEL_3` | Reuse; tidak membuat content SKU table duplikat. |
| `learning_unit_versions` | PB-11 | Current published version dan detail My Library | Reuse; entitlement tetap stable-unit level. |
| `learning_unit_version_contents` | PB-11 | Daftar artikel/video dalam satu unit | Reuse; bukan item price per media. |
| Article/video content | PB-09/PB-10 | Delivery detail setelah access grant | Tidak disalin ke PB-16. |
| Preview/access orchestration | PB-13 | Eligibility/availability dan request purchased entitlement | PB-13 tetap access gate. |
| Package benefit catalog | PB-15 | Informasi Free/Basic/Plus/Premium; hanya Basic aktif memiliki `PURCHASE_SEPARATELY` | Read-only. |
| `orders`/`order_items` (canonical name TBD) | PB-17 | Order source dan order item reference | Owner PB-17; PB-16 tidak membuat order. |
| Payment method catalog | PB-18 | Menyajikan active methods saat checkout | Owner PB-18. |
| Payment verification event/payment record | PB-19 | Verified success/reversal event | Owner PB-19; PB-16 hanya menyimpan reference. |
| Subscription/Premium/Plus credit ledger | PB-20 | Check active Premium/Plus and credit route | Owner PB-20; tidak menyimpan balance. |
| Learning progress/assessment | PB-14 | Event setelah full access | Owner PB-14; no progress table PB-16. |
| Admin roles/permissions/audit | PB-30 | Authorization, maker-checker, audit | Reuse; no duplicate RBAC/audit table. |

## 8. Relasi Antar-Entitas

```text
PB-11: learning_units
   | 1
   |---- 0..1 learning_unit_purchase_offers (PB-16)
              | 1
              |----< learning_unit_purchase_offer_versions
                         | 1
                         |----< PB-17 order_items.purchase_offer_version_id (reference)

PB-02: users
   | 1
   |----< user_learning_unit_purchases (PB-16)

PB-11: learning_units
   | 1
   |----< user_learning_unit_purchases.learning_unit_id

PB-17: orders / order_items
   |---- order/order item reference on purchased entitlement

PB-19: verified payment event
   |---- verified_payment_event_id / payment_reference

PB-13: Level 3 access gate
   |---- queries ACTIVE purchased entitlement by user_id + learning_unit_id

PB-16: user_learning_unit_purchases (ACTIVE)
   |---- drives My Library read model

PB-14: progress and assessment
   |---- receives learning activity after full content access
```

### 8.1. Relasi dan Cardinality

1. Satu canonical learning unit memiliki maksimal satu master offer aktif pada baseline.
2. Satu master offer memiliki banyak offer version.
3. Satu offer version dapat direferensikan oleh banyak order item pada waktu yang berbeda.
4. Satu user dapat memiliki banyak purchased learning units.
5. Satu learning unit dapat dimiliki banyak user.
6. Satu source order item maksimal membuat satu entitlement.
7. Satu verified payment event hanya dapat mengaktifkan fulfillment yang sesuai dengan order item yang diverifikasi.
8. Satu user hanya boleh memiliki satu entitlement `ACTIVE` untuk learning unit yang sama.
9. My Library merupakan projection/query dari histori entitlement (ACTIVE/SUSPENDED/REVOKED) dan metadata PB-11/PB-13; hanya ACTIVE yang dapat dibuka.
10. PB-16 tidak memiliki FK ke subscription record, payment method record, atau Plus credit ledger; semua dibaca melalui service owner.

## 9. Lifecycle dan State Transition

### 9.1. Purchase Offer Lifecycle

`DRAFT -> IN_REVIEW -> APPROVED -> SCHEDULED -> PUBLISHED -> PAUSED -> PUBLISHED / RETIRED`

- `DRAFT`: offer/version dapat diedit oleh maker.
- `IN_REVIEW`: menunggu review dan tidak dapat dijual.
- `APPROVED`: telah disetujui reviewer.
- `SCHEDULED`: menunggu `effective_from`.
- `PUBLISHED`: dapat dibeli selama rentang effective date.
- `PAUSED`: penjualan baru dihentikan sementara; ownership yang ada tetap berlaku.
- `REJECTED`: ditolak dengan alasan; perubahan dilakukan melalui draft versi baru.
- `RETIRED`: tidak dijual lagi; histori order/ownership tetap direferensikan.

### 9.2. Purchased Entitlement Lifecycle

`(verified payment success) -> ACTIVE -> SUSPENDED -> ACTIVE / REVOKED`

atau

`(verified payment success) -> ACTIVE -> REVOKED`

- Entitlement hanya lahir setelah verified payment success PB-19.
- `ACTIVE`: user memiliki purchased ownership pada stable learning unit.
- `SUSPENDED`: akses dihentikan sementara karena reversal sedang ditangani atau compliance action yang sah; histori purchase tetap ada.
- `REVOKED`: ownership sudah dicabut berdasarkan verified refund/reversal atau keputusan compliance yang memiliki dasar dan audit.
- Content unavailable/takedown tidak otomatis berarti purchase entitlement revoked. PB-13 mengontrol media delivery, My Library menampilkan availability.
- Entitlement normal tidak memiliki expiry subscription.

## 10. Data yang Tidak Disimpan PB-16

1. Password, OTP, session token, refresh token, API key, secret, payment credential, PIN bank/wallet, atau card data.
2. Raw payment provider webhook, settlement record, payment gateway response, payment method configuration, atau invoice — PB-17/PB-18/PB-19.
3. `orders`, `order_items`, order summary, checkout session, cart, atau invoice — PB-17.
4. Subscription user, `subscription_period`, Premium entitlement, Plus credit grant/balance/ledger/redeem — PB-20.
5. Body artikel, video binary, subtitle, transcript, signed URL, atau content media mapping — PB-09/PB-10/PB-11.
6. Learning progress, reading completion, video watched segments, resume position, quiz answer, assessment score — PB-14.
7. Table `my_library_items` yang menduplikasi `user_learning_unit_purchases`.
8. Data investasi, saldo reksa dana, RDN, SID, KYC, order subscription/redemption reksa dana, atau credential APERD.
9. Raw data personal yang tidak diperlukan untuk purchase, ownership, audit, atau support.

## 11. Security, Privacy, Audit, dan Failure Handling

- Semua ownership query wajib dibatasi `user_id` dari sesi server-side; jangan percaya user ID dari client.
- Price and offer status diambil dari DB/server; client tidak dapat mengubah harga.
- PB-16 hanya menerima verified event dari PB-19 dengan signature/service identity dan correlation reference.
- Aktivasi entitlement harus satu transaksi atomic dan idempotent.
- Unique constraint order item + partial unique user/unit active mencegah duplicate fulfillment/purchase.
- Gunakan row lock/advisory lock pada proses entitlement jika perlu menghadapi dua fulfillment bersamaan.
- Jika payment verification, offer, unit availability, atau user ownership service tidak tersedia, fail-closed.
- Jangan mengirim konten penuh sebelum PB-13 memvalidasi purchase/other valid entitlement.
- My Library tidak boleh menjadi bukti akses dari client; PB-13 memeriksa ulang entitlement server-side.
- Audit PB-30 mencatat offer create/update/approve/publish/pause/retire, entitlement activate/suspend/revoke, actor/service, request/event ID, timestamp, dan reason code.
- Hindari raw webhook, secret, token, rekening pembayaran, dan data kartu pada audit log.
- Data purchase dan personal data mengikuti purpose limitation, retention, access control, dan deletion policy PB-30.
- Jika konten ditarik, ownership tidak dihapus; media delivery ditahan dan kasus ditangani sesuai kebijakan support/compliance.

## 12. Dampak terhadap Database Terpusat dan Migration Plan

| Area | Dampak |
|---|---|
| PB-11 `learning_units` | Read FK/reference; tidak menambah canonical unit table. Pastikan `learning_level` dan status publication tersedia. |
| PB-11 `learning_unit_versions`/contents | My Library mengacu ke stable unit dan membaca published version terkini melalui PB-13. |
| PB-13 | Tambahkan/read contract check purchased ownership dari PB-16; PB-13 tetap owner access gate. |
| PB-15 | Baca benefit Basic/Plus/Premium dan informasi `PURCHASE_SEPARATELY`; tidak ada duplikasi benefit. |
| PB-17 | Harus menyediakan order + order item content purchase dengan `learning_unit_id`, `purchase_offer_version_id`, amount, currency, idempotency, dan status. |
| PB-18 | Checkout membaca metode aktif; PB-16 tidak menambah tabel payment method. |
| PB-19 | Mengirim verified payment success/reversal event dengan event ID, order item ID, amount/currency, reference. |
| PB-20 | Menyediakan Premium status, Plus credit availability/redeem, dan status subscription Basic aktif. |
| PB-14 | Progress tetap disimpan hanya di PB-14; event mulai/lanjut belajar diserahkan ke PB-14. |
| PB-30 | Reuse RBAC, maker-checker, audit. |

### 12.1. Migration Sequence

1. Pastikan migration PB-11 canonical schema (learning_units/versions/content mappings) telah diterapkan.
2. Pastikan data `learning_level = LEVEL_3`, status published, dan stable learning unit ID tervalidasi.
3. Buat `learning_unit_purchase_offers` dengan FK ke canonical learning unit PB-11.
4. Buat `learning_unit_purchase_offer_versions` beserta unique version, price check, lifecycle, dan effective date constraints.
5. Seed offer per unit Level 3 yang disetujui untuk dijual; harga awal Rp5.000 IDR sesuai baseline.
6. Buat `user_learning_unit_purchases` dengan FK user/unit/offer version, order item reference, payment event reference, dan entitlement status.
7. Tambahkan unique constraint `source_order_item_id` dan `verified_payment_event_id` serta partial unique index active per `(user_id, learning_unit_id)`.
8. Tetapkan kontrak final PB-17 untuk order/order item ID dan PB-19 untuk verified event ID; map physical FK setelah nama tabel owner disepakati.
9. Implementasikan service-to-service purchase intent PB-16 -> PB-17; PB-17 harus mengambil harga dari offer version di server dan menyimpan immutable order snapshot.
10. Implementasikan verified payment event PB-19 -> PB-16; validasi order/user/unit/offer/amount/currency dan idempotency.
11. Implementasikan `user_learning_unit_purchases` fulfillment transaction; jangan aktivasi dari frontend/callback client.
12. Implementasikan My Library sebagai query/view terproteksi atas histori purchased entitlements (ACTIVE/SUSPENDED/REVOKED) dan metadata PB-11/PB-13.
13. Integrasikan PB-13 access request dengan PB-16 purchase ownership, PB-20 Premium/Plus credit route, serta fail-closed behavior.
14. Tambahkan audit event ke PB-30 untuk perubahan offer dan entitlement lifecycle.
15. Uji subscription expiry: purchase entitlement tetap aktif; Plus credit/Premium access tidak ditampilkan sebagai purchased My Library ownership.
16. Uji version update unit: purchased access tetap melekat stable ID, progress versi baru dikelola PB-14.
17. Uji duplicate event, concurrent purchase, mismatch amount/currency, pending/failed/expired/canceled, refund/reversal, offer pause, dan content takedown.

### 12.2. Central Schema Notes

- Gunakan satu schema terpusat (schema-first) sebagai sumber definisi model dan relasi.
- PB-16 hanya membuat tiga entitas baru pada §4; tidak membuat tabel order/payment/subscription/progress/content/library terpisah.
- Nama fisik tabel PB-17 (`orders`, `order_items`) dan PB-19 payment event harus dikonfirmasi pada DT owner sebelum physical FK migration diselesaikan.
- Jika ORM tidak mendukung partial unique indexes, enforce active ownership uniqueness melalui transaction lock + unique strategy yang ekuivalen; aturan bisnis tetap wajib dijaga database/service.
- My Library dapat diwujudkan sebagai API/read query atau database view; jangan persist duplicate row dengan source entitlement lain.
- Published offer version harus immutable; edit selalu menghasilkan row versi baru.

## 13. Kontrak API/Service yang Disarankan

### 13.1. Read Purchase Offer

```json
{
  "learningUnitId": "<uuid>"
}
```

Response konseptual:

```json
{
  "learningUnitId": "<uuid>",
  "learningLevel": "LEVEL_3",
  "purchaseAvailable": true,
  "offerVersionId": "<uuid>",
  "priceAmount": 5000,
  "currency": "IDR",
  "billingType": "ONE_TIME",
  "accessScope": "LEARNING_UNIT"
}
```

### 13.2. Create Purchase Intent (PB-16 -> PB-17)

```json
{
  "userId": "<authenticated-user-id>",
  "itemType": "LEVEL_3_LEARNING_UNIT",
  "learningUnitId": "<uuid>",
  "purchaseOfferVersionId": "<uuid>",
  "idempotencyKey": "<opaque-unique-request-id>"
}
```

PB-17 mengambil `priceAmount` dan currency dari offer version di server; tidak menerima harga client sebagai source of truth.

### 13.3. Verified Payment Event (PB-19 -> PB-16)

```json
{
  "eventId": "<verified-event-id>",
  "eventType": "CONTENT_PURCHASE_PAYMENT_SUCCEEDED",
  "orderId": "<pb17-order-id>",
  "orderItemId": "<pb17-order-item-id>",
  "userId": "<user-id>",
  "learningUnitId": "<learning-unit-id>",
  "purchaseOfferVersionId": "<offer-version-id>",
  "verifiedAmount": 5000,
  "currency": "IDR",
  "paymentReference": "<provider-payment-reference>",
  "verifiedAt": "<server-timestamp>"
}
```

### 13.4. My Library Response

```json
{
  "items": [
    {
      "purchaseId": "<uuid>",
      "learningUnitId": "<uuid>",
      "title": "<current-published-title-from-PB11>",
      "level": "LEVEL_3",
      "purchaseStatus": "ACTIVE",
      "purchasedAt": "<timestamp>",
      "contentAvailability": "AVAILABLE",
      "accessSource": "PURCHASED"
    }
  ],
  "nextCursor": null
}
```

My Library dapat menyertakan status entitlement `ACTIVE`, `SUSPENDED`, atau `REVOKED`; hanya ACTIVE yang dapat meminta full access. My Library tidak mengembalikan body artikel, media binary, provider secret, full access token, atau payment credential. PB-13 melakukan access authorization sebelum mengirim konten.

## 14. Checklist Validasi Database

- [ ] Hanya satu canonical Level 3 learning unit yang dijual per offer.
- [ ] Harga awal Rp5.000 IDR dan berubah melalui version baru.
- [ ] Offer published immutable dan effective date divalidasi.
- [ ] PB-17 menjadi owner order/order item/checkout; PB-18 metode pembayaran; PB-19 payment verification.
- [ ] PB-16 tidak membuat order/payment table.
- [ ] Purchased entitlement baru aktif setelah verified payment event.
- [ ] Event id dan order item reference idempotent/unique.
- [ ] Satu user/unit hanya memiliki satu purchased entitlement aktif.
- [ ] Free/Basic/Plus/Premium diperiksa sesuai benefit PB-15/PB-20; purchase satuan hanya Basic aktif, Plus credit-only, Premium full access.
- [ ] My Library merupakan query atas histori purchase entitlement dan statusnya, tanpa tabel terpisah.
- [ ] Purchase mengikuti stable learning unit ID dan subscription expiry tidak menghapus ownership.
- [ ] Content takedown/reversal tidak menghapus histori purchase.
- [ ] Progress dan assessment tetap dimiliki PB-14.
- [ ] RBAC/audit memakai PB-30.
- [ ] Central schema dan migration ownership diselaraskan dengan owner PB-11/PB-17/PB-19.

---

**Akhir Database Requirement DT-16 — Premium Content Purchase**
