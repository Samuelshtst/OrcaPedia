# DT-15: Subscription Package Management

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-15 |
| ID Product Backlog | PB-15 |
| Nama fitur | Subscription Package Management |
| Urutan prioritas | 16 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1–2 |
| Keputusan database | Perlu — 3 tabel baru |
| Database owner | PB-15 Subscription Package Management |
| Sumber utama | PRD v1.0 §5.5, §5.6, §7.3–§7.5, §8; BR-11–BR-18, BR-21–BR-27; PB-12 DT-12, PB-13 DT-13, PB-14 DT-14, PB-30 DT-30 |

## 2. Keputusan Kebutuhan Database

**Perlu database.** PB-15 memerlukan penyimpanan master paket, versi harga/masa penawaran, serta benefit yang terstruktur. Informasi tersebut harus menjadi sumber kebenaran yang dapat dibaca pengguna dan modul lain, memiliki histori, mendukung effective date, dan tidak berubah secara retroaktif ketika harga/benefit baru dipublikasikan.

PB-15 hanya menyimpan definisi produk subscription dan benefit katalog. PB-15 **tidak** menyimpan hubungan paket dengan pengguna, subscription aktif, periode subscription per user, order, payment, invoice, purchase satuan, entitlement, saldo kredit, kuota Level 2, sesi FFS Lab, atau penggunaan Advanced Simulation. Semua itu dimiliki modul sesuai domainnya. `package_version_id` menjadi referensi bersama yang disimpan pada order/subscription PB-17/PB-20.

## 3. Prinsip Data dan Ownership

1. `package_code` stabil: `FREE`, `BASIC`, `PLUS`, `PREMIUM`; perubahan nama pemasaran tidak mengubah identitas paket.
2. Harga dan benefit berada pada `subscription_package_versions`, bukan pada master package, agar versioning konsisten.
3. `subscription_package_benefits` berisi satu benefit per `benefit_code` per package version.
4. Published package version dan benefit-nya immutable. Perubahan dibuat sebagai version baru.
5. Free merupakan default package. PB-15 menandai default; assignment ke akun dilakukan PB-20.
6. PB-17/PB-20 harus menyimpan referensi `package_version_id` pada saat transaksi/aktivasi.
7. PB-12, PB-13, PB-16, PB-20, PB-21, dan PB-23 melakukan entitlement/usage enforcement; PB-15 hanya menerbitkan definisi benefit.
8. Tidak ada harga atau benefit yang disimpulkan dari client; package catalog server adalah source of truth.
9. Data harga disimpan dalam integer minor-unit IDR (rupiah penuh) dengan `currency_code = IDR`; tidak menggunakan floating point.
10. Snapshot benefit pada versi paket menghindari perubahan hak pelanggan berjalan ketika benefit baru dipublikasikan.

## 4. Ringkasan Entitas Baru

| No. | Entitas | Status | Fungsi |
|---:|---|---|---|
| 1 | `subscription_packages` | Baru | Identitas stabil paket Free, Basic, Plus, Premium dan pengaturan tampilan/default. |
| 2 | `subscription_package_versions` | Baru | Versi harga, periode penawaran, effective date, terms, dan lifecycle publikasi. |
| 3 | `subscription_package_benefits` | Baru | Matriks benefit dan limit terstruktur per versi paket. |

## 5. Entitas/Tabel Database

### 5.1. `subscription_packages` — Master Identitas Paket

Menyimpan identitas stabil paket. Perubahan harga atau benefit tidak mengubah record master ini.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID master paket. |
| `package_code` | VARCHAR(30) | UNIQUE | Ya | Kode stabil: `FREE`, `BASIC`, `PLUS`, `PREMIUM`. |
| `package_name` | VARCHAR(100) | — | Ya | Nama tampilan paket. |
| `package_description` | TEXT | — | Ya | Ringkasan positioning paket. |
| `is_default` | BOOLEAN | — | Ya | TRUE hanya untuk paket Free. |
| `display_order` | SMALLINT | — | Ya | Urutan paket pada katalog. |
| `package_status` | VARCHAR(20) | — | Ya | `ACTIVE` atau `RETIRED`; status penawaran rinci ada di versi. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu pembuatan. |
| `updated_at` | TIMESTAMPTZ | — | Ya | Waktu perubahan metadata master. |

**Constraints dan validasi:**

- `package_code` hanya salah satu dari `FREE`, `BASIC`, `PLUS`, `PREMIUM` untuk baseline produk.
- Unique `package_code`.
- Hanya satu row dengan `is_default = TRUE`; row tersebut harus `package_code = 'FREE'`.
- `display_order > 0` dan unique jika kebijakan urutan mensyaratkan urutan tunggal.
- Master yang sudah direferensikan versi historis tidak dihapus fisik; gunakan status `RETIRED`.
- `package_status = RETIRED` tidak otomatis menghapus atau menonaktifkan histori versi/order lama.

### 5.2. `subscription_package_versions` — Versi Harga dan Terms

Menyimpan snapshot harga, interval, effective date, dan ketentuan. Satu master package dapat memiliki banyak versi. PB-17/PB-20 mereferensikan versi tertentu agar perubahan harga tidak mengubah transaksi/subscription yang sudah terjadi.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID package version; menjadi `package_version_id` lintas modul. |
| `subscription_package_id` | UUID | FK `subscription_packages.id` | Ya | Master package pemilik. |
| `version_number` | INTEGER | — | Ya | Nomor versi monotonik untuk satu package. |
| `price_amount` | BIGINT | — | Ya | Harga rupiah penuh; Free = 0. |
| `currency_code` | CHAR(3) | — | Ya | `IDR` untuk baseline Indonesia. |
| `billing_interval_unit` | VARCHAR(20) | — | Kondisional | `MONTH` untuk paket paid; NULL untuk Free. |
| `billing_interval_count` | SMALLINT | — | Kondisional | `1` untuk satu bulan; NULL untuk Free. |
| `access_term_mode` | VARCHAR(30) | — | Ya | `NO_EXPIRY` untuk Free; `SUBSCRIPTION_PERIOD` untuk paid. |
| `terms_summary` | TEXT | — | Ya | Ringkasan syarat, manual renewal, expiry, dan fair-use. |
| `effective_from` | TIMESTAMPTZ | — | Ya | Awal penawaran efektif. |
| `effective_to` | TIMESTAMPTZ | — | Tidak | Akhir penawaran jika dijadwalkan berhenti. |
| `version_status` | VARCHAR(20) | — | Ya | `DRAFT`, `IN_REVIEW`, `APPROVED`, `SCHEDULED`, `PUBLISHED`, `REJECTED`, `RETIRED`. |
| `created_by_user_id` | UUID | FK `users.id` PB-02 | Ya | Petugas pembuat draft. |
| `approved_by_user_id` | UUID | FK `users.id` PB-02 | Tidak | Petugas approver. |
| `approved_at` | TIMESTAMPTZ | — | Tidak | Waktu approval. |
| `published_at` | TIMESTAMPTZ | — | Tidak | Waktu publikasi. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu pembuatan row. |

**Constraints dan validasi:**

- Unique (`subscription_package_id`, `version_number`); `version_number > 0`.
- `price_amount >= 0`; `currency_code = 'IDR'` pada baseline.
- Untuk `FREE`: `price_amount = 0`, `billing_interval_unit IS NULL`, `billing_interval_count IS NULL`, `access_term_mode = 'NO_EXPIRY'`.
- Untuk `BASIC`, `PLUS`, `PREMIUM`: `price_amount > 0`, `billing_interval_unit = 'MONTH'`, `billing_interval_count = 1`, `access_term_mode = 'SUBSCRIPTION_PERIOD'`.
- `effective_to` harus NULL atau lebih besar dari `effective_from`.
- Hanya satu versi `PUBLISHED` yang efektif untuk satu master package pada satu timestamp; enforce dengan exclusion/partial constraint atau transaksi publish yang terkunci.
- Versi `PUBLISHED` tidak boleh diubah in-place, termasuk harga, interval, terms, effective date, dan approval metadata.
- Perubahan sesudah publish selalu membuat `version_number` baru.
- `APPROVED` hanya dapat dipublikasikan oleh petugas berpermission; maker tidak boleh approve perubahan komersial yang dibuat sendiri.
- Baris versi yang direferensikan PB-17/PB-20 tidak boleh dihapus fisik.
- Snapshot versi tetap dapat dibaca setelah status `RETIRED` untuk histori order/subscription.

### 5.3. `subscription_package_benefits` — Matriks Benefit

Menyimpan satu benefit yang ditawarkan per package version. Tabel ini memungkinkan benefit katalog dan limit dibaca oleh frontend maupun modul domain tanpa hard-code matrix terpisah.

| Atribut | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID benefit row. |
| `package_version_id` | UUID | FK `subscription_package_versions.id` | Ya | Versi paket pemilik. |
| `benefit_code` | VARCHAR(60) | — | Ya | Kode standar, mis. `LEVEL_1_ACCESS`, `LEVEL_2_ACCESS`, `LEVEL_3_ACCESS`, `QUIZ_PROGRESS`, `FFS_LAB`, `ADVANCED_SIMULATION`, `SONAR_PREMIUM_INSIGHT`. |
| `access_mode` | VARCHAR(30) | — | Ya | `FULL`, `LIMITED`, `PREVIEW_ONLY`, `PURCHASE_SEPARATELY`, `NO_ACCESS`, `BASIC_FEATURES`. |
| `limit_value` | DECIMAL(12,2) | — | Tidak | Nilai batas pemakaian jika benefit terbatas. |
| `limit_unit` | VARCHAR(30) | — | Tidak | `LEARNING_UNIT`, `CREDIT`, `SESSION`, `SIMULATION_RUN`, `PERCENT`, `SECOND`. |
| `period_value` | SMALLINT | — | Tidak | Jumlah periode reset. |
| `period_unit` | VARCHAR(20) | — | Tidak | `HOUR`, `MONTH`; NULL jika tidak berbasis periode. |
| `rollover_allowed` | BOOLEAN | — | Ya | FALSE untuk quota/credit yang tidak rollover. |
| `display_label` | VARCHAR(180) | — | Ya | Label singkat untuk katalog. |
| `terms_text` | TEXT | — | Tidak | Keterangan rinci, kondisi, fair use, dan perilaku expiry. |
| `display_order` | SMALLINT | — | Ya | Urutan baris pada comparison table. |
| `created_at` | TIMESTAMPTZ | — | Ya | Waktu pembuatan. |

**Constraints dan validasi:**

- Unique (`package_version_id`, `benefit_code`).
- Benefit harus menunjuk ke package version yang valid.
- `limit_value` tidak boleh negatif.
- Jika `access_mode = FULL`, `limit_value`, `limit_unit`, `period_value`, dan `period_unit` NULL, kecuali fair-use policy dijelaskan di `terms_text`.
- Jika `access_mode = LIMITED`, `limit_value` dan `limit_unit` wajib; period harus diisi jika limit di-reset berkala.
- Jika `access_mode = PREVIEW_ONLY`, limit preview konten mengikuti policy PB-13, bukan menyimpan content preview detail pada PB-15.
- Jika `access_mode = PURCHASE_SEPARATELY`, terms wajib menjelaskan bahwa harga dan pembelian satuan berada di PB-16.
- Untuk `LEVEL_2_ACCESS` paket Free: `access_mode = LIMITED`, `limit_value = 3`, `limit_unit = LEARNING_UNIT`, `period_value = 5`, `period_unit = HOUR`, `rollover_allowed = FALSE`.
- Untuk `LEVEL_2_ACCESS` Basic/Plus/Premium: `access_mode = FULL` selama subscription aktif.
- Untuk `LEVEL_3_ACCESS` Plus: `limit_value = 3`, `limit_unit = CREDIT`, `period_value = 1`, `period_unit = MONTH`, `rollover_allowed = FALSE`.
- Untuk `FFS_LAB` Plus: `limit_value = 3`, `limit_unit = SESSION`, `period_value = 1`, `period_unit = MONTH`, `rollover_allowed = FALSE`.
- Untuk `ADVANCED_SIMULATION` Plus: baseline `limit_value = 3`, `limit_unit = SIMULATION_RUN`, `period_value = 1`, `period_unit = MONTH`, `rollover_allowed = FALSE`.
- Benefit Free/Basic/Plus/Premium harus memiliki semua `benefit_code` wajib agar katalog tidak memperlihatkan matrix yang setengah kosong.
- `display_order > 0`; urutan konsisten untuk seluruh package versions.
- Published benefit immutable; perubahan harus dilakukan pada package version baru.

## 6. Seed Benefit Matrix Baseline

### 6.1. Ringkasan Harga dan Benefit

| Benefit | Free | Basic | Plus | Premium |
|---|---|---|---|---|
| Harga/bulan | Rp0 | Rp5.000 | Rp15.000 | Rp30.000 |
| Level 1 | Full unlimited | Full unlimited | Full unlimited | Full unlimited |
| Level 2 | 3 unit/5 jam | Unlimited | Unlimited | Unlimited |
| Level 3 | Preview | Pembelian satuan | 3 kredit/periode | Full access |
| Kuis & progress | Fitur dasar | Level 1–2 | Level 1–3 sesuai hak akses | Full |
| Orca FFS Lab | Tidak ada | Tidak ada | Maks. 3 sesi/periode | Full access/fair use |
| Advanced Simulation | Tidak ada | Tidak ada | 3 penggunaan/periode | Full access/fair use |
| Sonar Premium Insight | Tidak ada | Tidak ada | Tidak ada | Full access |

### 6.2. Definisi Reset dan Masa Berlaku

- Periode benefit Level 2 Free mengikuti `5 HOUR` sesuai BR-12; PB-12 menentukan apakah window diinisiasi pada konsumsi pertama dan melakukan reset/enforcement.
- Kredit Level 3 Plus, FFS Lab Plus, dan Advanced Simulation Plus mengikuti satu periode subscription milik PB-20; PB-20/PB-21/PB-23 membuat ledger penggunaan dan tidak rollover.
- Subscription paid menggunakan periode satu bulan kalender; PB-20 menghitung waktu mulai/berakhir yang tepat.
- Premium `FULL` berarti tidak memiliki kuota paket harian/bulanan pada baseline, tetapi tunduk pada fair-use, capacity limit teknis, keamanan, dan anti-abuse.
- Level 1 full unlimited tidak bergantung pada subscription.
- Purchase entitlement Level 3 terpisah dari package version dan tetap dimiliki PB-16.

### 6.3. Definisi FFS Lab Session untuk Benefit Plus

Satu sesi adalah satu workspace analisis untuk satu produk FFS yang berhasil dimulai. Sesi dimulai setelah FFS berhasil dimuat dan workspace siap digunakan; kegagalan load sebelum workspace aktif tidak mengurangi kuota. Sesi berakhir ketika pengguna menutup workspace atau 30 menit tidak ada aktivitas. Memulai workspace analisis baru untuk sesi kerja/produk baru menggunakan satu sesi. PB-21 menyimpan session ledger dan enforce kuota; PB-15 hanya menampilkan ketentuan benefit.

### 6.4. Definisi Advanced Simulation Use untuk Plus

Satu penggunaan adalah satu kali pengguna memulai dan menjalankan satu skenario Advanced Simulation sampai hasil skenario terbentuk. Preview konfigurasi tanpa menjalankan skenario tidak mengurangi kuota. Penggunaan yang gagal sebelum hasil dihitung tidak mengurangi kuota; retry atas skenario yang sama dengan idempotency key tidak boleh menghitung ganda. PB-23 menyimpan usage ledger dan enforce batas 3 per periode.

## 7. Entitas Existing yang Digunakan Kembali

| Entitas/Service | Pemilik | Penggunaan PB-15 | Keputusan |
|---|---|---|---|
| `users` | PB-02 | FK created_by/approved_by | Reuse; tidak menyimpan profile baru. |
| `admin_roles`, `admin_permissions`, `admin_user_roles`, `audit_logs` | PB-30 | Authorization dan audit | Reuse; tidak membuat RBAC/audit baru. |
| User subscription/current entitlement | PB-20 | Tidak dibaca sebagai package master | PB-20 source of truth lifecycle; PB-15 hanya menyediakan package version. |
| Order/package snapshot | PB-17 | Referensi `package_version_id` | PB-17 pemilik order/price snapshot; PB-15 tidak membuat order. |
| Payment/verification | PB-18/PB-19 | Tidak disimpan PB-15 | Reuse owner modules. |
| Level 2 quota window/consumption | PB-12 | Benefit config read-only | PB-12 melakukan quota enforcement. |
| Level 3 purchase entitlement/My Library | PB-16 | Benefit Basic purchase separately | PB-16 melakukan purchase ownership. |
| Plus credit grant/balance/ledger | PB-20 | Benefit Plus 3 credits/period | PB-20 pemilik grant/ledger/redeem. |
| Premium entitlement | PB-20 | Benefit Premium full access | PB-20 pemilik subscription entitlement. |
| FFS Lab session ledger | PB-21 | Benefit Plus 3 sessions/Premium full | PB-21 owner penggunaan. |
| Advanced Simulation usage ledger | PB-23 | Benefit Plus limited/Premium full | PB-23 owner penggunaan. |
| Learning progress | PB-14 | Benefit quiz/progress scope | PB-14 source of truth progress. |

## 8. Relasi Antar-Entitas

```text
subscription_packages (PB-15)
  |--< subscription_package_versions
          |--< subscription_package_benefits
          |
          |--> referenced by PB-17 order.package_version_id
          |--> referenced by PB-20 subscription.package_version_id

users (PB-02)
  |--> subscription_package_versions.created_by_user_id
  |--> subscription_package_versions.approved_by_user_id

PB-30 RBAC / audit_logs
  |--> controls admin create/update/approve/publish/retire operations

PB-20 Subscription Lifecycle
  |--> applies Free default and paid subscription state
  |--> publishes entitlement/credit period for owner modules

PB-12 / PB-13 / PB-16 / PB-21 / PB-23
  |--> read benefit contract and enforce their own access/usage
```

### 8.1. Penjelasan Relasi

1. Satu package master memiliki banyak package version.
2. Setiap package version memiliki satu atau banyak benefit rows.
3. Satu package version hanya boleh memiliki satu benefit untuk setiap `benefit_code`.
4. PB-17 dan PB-20 mereferensikan `subscription_package_versions.id`; tidak menyalin master/benefit ke tabel PB-15 lain.
5. Order/subscription menyimpan referensi versi yang digunakan saat transaksi sehingga perubahan katalog di masa depan tidak mengubah histori.
6. PB-15 tidak mempunyai FK langsung ke user untuk active subscription; status user-plan dimiliki PB-20.
7. `created_by_user_id` dan `approved_by_user_id` mereferensikan `users.id` PB-02; hak operasi tetap divalidasi PB-30.
8. Paket Free adalah satu master dengan `is_default = TRUE`; aktivasi/assignment pengguna dilakukan PB-20.

## 9. Lifecycle dan Status

### 9.1. Package Master Lifecycle

- `ACTIVE`: package master boleh memiliki versi penawaran baru.
- `RETIRED`: package tidak ditawarkan lagi untuk transaksi baru; referensi versi historis tetap dipertahankan.

### 9.2. Package Version Lifecycle

`DRAFT -> IN_REVIEW -> APPROVED -> SCHEDULED -> PUBLISHED -> RETIRED`

- `DRAFT`: konfigurasi dapat diedit oleh pembuat/manager.
- `IN_REVIEW`: menunggu reviewer; perubahan dibatasi.
- `APPROVED`: sudah disetujui, belum tentu efektif.
- `SCHEDULED`: approved dan menunggu `effective_from`.
- `PUBLISHED`: versi aktif yang dapat ditawarkan.
- `REJECTED`: ditolak dengan alasan review; dapat disalin menjadi draft revisi.
- `RETIRED`: tidak ditawarkan lagi, tetapi tetap tersedia bagi histori.
- Saat versi baru efektif, versi terdahulu diberi `effective_to` dan/atau status retired sesuai implementasi; tidak dihapus.

## 10. Data yang Tidak Disimpan PB-15

1. Password, OTP, session token, refresh token, API key, payment credential, atau secret provider.
2. Akun user package assignment, current subscription, subscription status, period start/end, renewal, cancellation, refund, atau cancellation reason.
3. Order, invoice, payment method, payment instruction, payment gateway response, payment webhook, settlement, refund transaction, atau chargeback.
4. Purchase content satuan, harga per learning unit, purchase entitlement, serta My Library ownership.
5. Plus credit grant/balance/ledger/consumption record.
6. Kuota Level 2 user window dan consumption record.
7. FFS Lab session usage dan Advanced Simulation usage event.
8. Learning progress, resume position, assessment answer, quiz attempt, atau score.
9. Body artikel, video binary, subtitle, transcript, FFS source data, atau isi Sonar Insight.
10. Profile risiko, financial readiness, data finansial, atau detail personal pengguna yang tidak diperlukan untuk package catalog.
11. Subscription entitlement snapshot per user; PB-20 yang memiliki.

## 11. Integritas, Security, Privacy, Audit, dan Failure Handling

- Harga akhir dan package version harus diambil dari backend; client tidak boleh mengubah nominal.
- PB-17 wajib melakukan revalidation package version aktif ketika membuat order; jangan percaya price/benefit yang dikirim client.
- Version published immutable agar subscription berjalan tidak berubah secara tidak terduga.
- Admin actions dilindungi RBAC PB-30; maker-checker untuk perubahan harga/benefit.
- Audit PB-30 merekam actor, action, entity, before/after summary, timestamp, approval, dan correlation ID; jangan memasukkan secret/payment data.
- Package catalog response harus konsisten: satu `package_version_id` untuk price dan benefits.
- Bila benefit configuration tidak valid atau incomplete, versi tidak boleh dipublikasikan.
- Bila package service gagal, frontend menampilkan error dan tidak boleh fallback ke data client yang tidak tervalidasi.
- Hard delete dilarang untuk package/version yang telah direferensikan transaksi; gunakan retirement.
- Informasi plan/benefit harus jelas sebelum order; tidak menyembunyikan batas kredit, periode reset, masa berlaku, dan manual renewal.
- Perubahan harga/benefit baru berlaku efektif pada penawaran baru. Tindakan upgrade/downgrade dan perlakuan sisa waktu menjadi domain PB-20 dan harus ditampilkan oleh PB-17 sebelum persetujuan.
- Package benefit bukan bukti entitlement aktif; setiap modul melakukan authorization server-side melalui kontrak PB-20/owner.

## 12. Dampak terhadap Database Terpusat dan Migration Plan

| Area | Dampak |
|---|---|
| PB-02 `users` | Referensi admin creator/approver; tidak mengubah user identity schema. |
| PB-15 | Membuat tiga tabel master, version, benefits. |
| PB-17 | Menambah FK/reference `package_version_id` pada order dan snapshot price/terms di domain PB-17. |
| PB-20 | Menambah FK/reference `package_version_id` pada subscription; menerapkan Free default, period, manual renewal, upgrade/downgrade, expiry, entitlement. |
| PB-12 | Membaca benefit Level 2; tabel quota milik PB-12 tetap. |
| PB-13/PB-16 | Membaca Level 3 benefit; purchase/credit entitlement tetap milik PB-16/PB-20. |
| PB-21 | Membaca FFS Lab limits dan mengelola session ledger sendiri. |
| PB-23 | Membaca Advanced Simulation limits dan mengelola simulation usage ledger sendiri. |
| PB-30 | RBAC, maker-checker, audit log. |

### Migration Sequence

1. Pastikan `users` PB-02 serta RBAC/audit PB-30 tersedia.
2. Buat `subscription_packages` dengan unique `package_code` dan hanya satu default Free.
3. Buat `subscription_package_versions` dengan unique package/version, harga IDR, interval, effective dates, dan lifecycle constraints.
4. Buat `subscription_package_benefits` dengan unique package version/benefit code dan limit-period constraints.
5. Seed master package Free, Basic, Plus, Premium.
6. Seed package version baseline dengan harga PRD dan status awal draft/approved sesuai proses environment; jangan memublikasikan seed sebelum approval product owner.
7. Seed benefit matrix lengkap untuk setiap package version.
8. Validasi snapshot price/benefits terhadap PRD dan test no duplicate benefit.
9. Integrasikan PB-17 agar menggunakan `package_version_id` dan revalidate offer sebelum order.
10. Integrasikan PB-20 untuk Free default, subscription period, manual renewal, expiry, dan entitlement period.
11. Integrasikan PB-12/PB-13/PB-16/PB-21/PB-23 sebagai read-only benefit consumers dan tetap mempertahankan usage ledger di modul owner.
12. Uji price change/versioning, effective date, retirement, stale checkout, upgrade/downgrade, dan historical subscription reference.

### Central Schema Notes

- Gunakan UUID PK dan `TIMESTAMPTZ` untuk waktu.
- Harga memakai `BIGINT` Rupiah; jangan `FLOAT`/`DOUBLE`.
- Gunakan transaction/locking saat publish agar tidak ada dua versi efektif untuk package code yang sama pada saat bersamaan.
- `subscription_package_benefits` harus unik pada (`package_version_id`, `benefit_code`).
- Published version immutability ditegakkan melalui service policy dan database permission/trigger bila diperlukan.
- PB-17/PB-20 memakai FK ke `subscription_package_versions.id`; jangan menyalin nama/price sebagai sumber kebenaran tanpa snapshot order/subscription mereka sendiri.
- Migration dimiliki PB-15 untuk tiga tabel ini; PB-17/PB-20 hanya menambahkan FK di tabel domain masing-masing.

## 13. Kontrak Data/API yang Disarankan

### 13.1. Public Catalog Response

```json
{
  "packageCode": "PLUS",
  "packageVersionId": "<uuid>",
  "name": "Plus",
  "price": { "amount": 15000, "currency": "IDR", "display": "Rp15.000" },
  "billing": { "intervalCount": 1, "intervalUnit": "MONTH", "manualRenewal": true },
  "effectiveFrom": "<ISO-8601>",
  "benefits": [
    { "code": "LEVEL_1_ACCESS", "mode": "FULL", "label": "Level 1 unlimited" },
    { "code": "LEVEL_2_ACCESS", "mode": "FULL", "label": "Level 2 unlimited" },
    { "code": "LEVEL_3_ACCESS", "mode": "LIMITED", "limit": 3, "unit": "CREDIT", "period": "MONTH", "rollover": false },
    { "code": "FFS_LAB", "mode": "LIMITED", "limit": 3, "unit": "SESSION", "period": "MONTH", "rollover": false },
    { "code": "ADVANCED_SIMULATION", "mode": "LIMITED", "limit": 3, "unit": "SIMULATION_RUN", "period": "MONTH", "rollover": false },
    { "code": "SONAR_PREMIUM_INSIGHT", "mode": "NO_ACCESS" }
  ]
}
```

### 13.2. Checkout Handoff

```json
{
  "packageVersionId": "<uuid>",
  "source": "SUBSCRIPTION_CATALOG"
}
```

PB-17 must re-fetch the version from PB-15 and derive actual price/terms server-side. `amount`, `hasPremiumAccess`, `creditBalance`, and similar client-supplied fields are not trusted.

### 13.3. Error Codes

| Code | Arti |
|---|---|
| `PACKAGE_NOT_FOUND` | Master package/version tidak ditemukan. |
| `OFFER_NOT_ACTIVE` | Versi belum efektif atau sudah berakhir/retired untuk order baru. |
| `PACKAGE_VERSION_IMMUTABLE` | Percobaan update langsung pada versi published. |
| `BENEFIT_MATRIX_INVALID` | Benefit wajib tidak lengkap atau konfigurasi tidak valid. |
| `PACKAGE_PERMISSION_DENIED` | Petugas tidak memiliki RBAC permission. |
| `PACKAGE_VERSION_CONFLICT` | Version/effective state berubah sebelum checkout. |

## 14. Definition of Done

- [ ] Tiga tabel PB-15 dibuat sesuai schema dan constraint.
- [ ] Seed empat package code valid; Free satu-satunya default.
- [ ] Harga dan billing interval sesuai PRD.
- [ ] Benefit matrix lengkap dan tidak ada duplikasi benefit code.
- [ ] Limit quota/credit/session/simulation memakai unit dan period yang eksplisit.
- [ ] Price/benefit version published immutable.
- [ ] PB-17/PB-20 mereferensikan package version, bukan mengandalkan client state.
- [ ] PB-12/PB-13/PB-16/PB-21/PB-23 tetap owner access/usage enforcement.
- [ ] RBAC dan audit menggunakan PB-30.
- [ ] Free tidak memerlukan checkout; paid diteruskan ke PB-17.
- [ ] Upgrade/downgrade/renewal/expiry dikelola PB-20.
- [ ] Tests meliputi effective date, retirement, stale version, benefit completeness, price change, and maker-checker.
