# DT-13: Level 3 — Advanced Learning

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-13 |
| ID Product Backlog | PB-13 |
| ID User Story | US-13 |
| ID User Flow | UF-13 |
| Nama fitur | Level 3 — Advanced Learning |
| Urutan prioritas | 15 |
| Prioritas | Should |
| Fase rekomendasi | Phase 2 |
| Keputusan database | **Perlu — schema extension pada tabel PB-11; tidak membuat tabel baru khusus PB-13** |
| Sumber utama | PRD OrcaPedia v1.0 §5.4 Level 3, §5.5 Subscription Packages, §6 PB-13/PB-15/PB-16/PB-20, BR-15–BR-18, BR-27, BR-52; PB-09 DT-09, PB-10 DT-10, PB-11 DT-11, PB-12 DT-12, PB-14 DT-14, PB-15/PB-16/PB-20, PB-30 DT-30 |
| Prinsip desain | Canonical learning unit, service ownership, no duplicate purchase/credit/progress/subscription tables, server-side authorization, versioned curriculum, no full asset leakage |

## 2. Tujuan dan Keputusan Kebutuhan Database

**Keputusan: Perlu database, tetapi PB-13 tidak memerlukan tabel relasional baru milik fiturnya.** PB-13 membutuhkan metadata preview yang persisten dan berversi pada canonical media mapping PB-11. Karena `learning_unit_version_contents` sudah menjadi tempat relasi exact article/video version dan unit version, konfigurasi preview ditambahkan di tabel tersebut melalui migration terkoordinasi PB-11.

PB-13 sendiri adalah access orchestration layer. Ia membaca master kurikulum PB-11, metadata media PB-09/PB-10, purchase entitlement PB-16, subscription/benefit/credit PB-20, dan progress PB-14. PB-13 tidak boleh membuat salinan tabel purchase, My Library, credit ledger, subscription, payment, user progress, atau media content.

### 2.1. Alasan Schema Extension

1. Preview perlu ditentukan per content mapping karena sebuah learning unit dapat berisi artikel, video, atau kombinasi keduanya.
2. Batas preview perlu tetap sama untuk setiap request dan tidak boleh dikendalikan frontend.
3. Konfigurasi harus ikut versioning kurikulum sehingga perubahan preview dibuat pada versi unit baru, bukan menimpa mapping published yang sudah digunakan.
4. Article preview menggunakan batas persentase, sedangkan video preview menggunakan batas detik; satu unit dapat memiliki kedua jenis media.
5. Access decision dan entitlement sudah dimiliki PB-16/PB-20; menambah tabel akses PB-13 akan menciptakan duplikasi source of truth.

## 3. Prinsip Data dan Ownership

| Data | Source of truth | Penggunaan PB-13 |
|---|---|---|
| User/account | `users` PB-02 | Identitas dari session context; tidak membuat user baru. |
| Authentication/session | PB-03 | Validasi sesi; tidak menyimpan token/sesi ulang. |
| Canonical unit | `learning_units` PB-11 | FK/read untuk ID stabil unit. |
| Unit version | `learning_unit_versions` PB-11 | Read versi Level 3 published. |
| Media composition & preview settings | `learning_unit_version_contents` PB-11 (diperluas) | Read content mapping dan batas preview. |
| Article content/version | PB-09 | Meminta preview terbatas atau full content. |
| Video asset/version | PB-10 | Meminta preview stream atau full playback. |
| Topic taxonomy | `education_topics` PB-09 | Diturunkan dari mapping topic media; tidak membuat taxonomy kedua. |
| Basic/Plus/Premium package benefits | PB-15 | Read benefit/label paket. |
| One-time purchase entitlement & My Library | PB-16 | Read purchased ownership dan link pembelian. |
| Plus credit balance/redeem & Premium entitlement | PB-20 | Read status dan redeem atomik. |
| Learning progress, resume, assessment | PB-14 | Event handoff setelah full access; bukan tabel PB-13. |
| RBAC, audit, privacy, compliance | PB-30 | Reuse permission/audit/policy. |

## 4. Ringkasan Kebutuhan Data

| Kelompok data | Dibutuhkan | Disimpan oleh PB-13? | Sumber/pemilik |
|---|---|---|---|
| Canonical unit ID dan level | Ya | Tidak | PB-11 |
| Versi unit dan status publikasi | Ya | Tidak | PB-11 |
| Exact article/video mapping | Ya | Tidak | PB-11 |
| Batas preview artikel/video | Ya | Tidak di tabel PB-13; schema extension | PB-11 mapping |
| Full media body / file / stream | Ya saat granted | Tidak | PB-09/PB-10 |
| Package/benefit status | Ya | Tidak | PB-15/PB-20 |
| Purchase entitlement | Ya | Tidak | PB-16 |
| Plus credit grant/balance/transaction | Ya | Tidak | PB-20 |
| Premium active entitlement | Ya | Tidak | PB-20 |
| My Library list | Ya | Tidak | PB-16 |
| Progress/resume/completion/assessment | Ya setelah full access | Tidak | PB-14 |
| Access response per request | Ya | Tidak sebagai tabel bisnis; structured operational log sesuai kebijakan PB-30 | PB-13 orchestration; audit service PB-30 bila perlu |
| Order/payment/refund | Hanya untuk status yang ditampilkan | Tidak | PB-16–PB-19 |

## 5. Schema Extension — Existing PB-11 Table

### 5.1. `learning_unit_version_contents` — Tambahan Kolom pada Tabel PB-11

PB-11 DT-11 sudah mendefinisikan tabel ini sebagai mapping exact article/video version dalam satu `learning_unit_version`. PB-13 meminta kolom preview berikut. Tabel tetap dimiliki PB-11; PB-13 hanya mengonsumsi konfigurasi dan menetapkan kebutuhan perubahan skema.

| Kolom tambahan | Tipe data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `preview_enabled` | BOOLEAN | — | Ya | Menentukan apakah mapping media boleh ditampilkan sebagai preview; default `TRUE` untuk Level 3 setelah kurasi. |
| `preview_limit_percent` | DECIMAL(5,2) | — | Kondisional | Limit artikel berbasis persentase; default 20.00. Hanya digunakan untuk `content_type = ARTICLE`. |
| `preview_limit_seconds` | INTEGER | — | Kondisional | Limit video berbasis detik; default 60. Hanya digunakan untuk `content_type = VIDEO`. |

**Constraint dan validasi:**

- Untuk `content_type = ARTICLE`: `preview_limit_percent` boleh bernilai 0–20.00 pada baseline; `preview_limit_seconds IS NULL`.
- Untuk `content_type = VIDEO`: `preview_limit_seconds` boleh bernilai 0–60; `preview_limit_percent IS NULL`.
- Tepat satu preview limit boleh terisi jika `preview_enabled = TRUE`, berdasarkan media type.
- Jika `preview_enabled = FALSE`, kedua kolom limit boleh `NULL`; service tidak boleh mengirim konten preview.
- Tidak boleh ada preview limit negatif atau lebih besar dari baseline default tanpa change approval PB-30 dan revisi policy yang disetujui.
- Limit yang lebih rendah diperbolehkan oleh Content Manager; limit yang lebih tinggi dari default memerlukan reviewer/compliance approval dan audit trail.
- Konfigurasi preview pada published mapping bersifat immutable. Perubahan dibuat melalui `learning_unit_version` baru sesuai versioning PB-11.
- Default di-seed untuk mapping Level 3 baru: ARTICLE 20.00%, VIDEO 60 detik. Level 1/2 tidak memperoleh perilaku preview berbayar hanya karena kolom ini tersedia.
- Validasi media type harus mengacu `content_type` pada mapping; jangan menebak tipe dari filename atau URL.
- PB-11 owner melakukan migration dan schema validation; PB-13 tidak membuat migration paralel yang menciptakan tabel duplikat.

**Catatan:** batas preview maksimum mengikuti baseline produk. Jika business owner di kemudian hari mengizinkan persentase/durasi lebih besar, hal tersebut harus diputuskan sebagai perubahan konfigurasi/policy dan melalui review konten.

## 6. Entitas Existing yang Digunakan Kembali

| Entitas/Service | Pemilik | Penggunaan PB-13 | Keputusan |
|---|---|---|---|
| `users` | PB-02 | FK/identity dari authenticated context | Reuse; tidak diubah. |
| `user_sessions` | PB-03 | Authenticated session validation | Reuse service; token tidak disalin. |
| `learning_units` | PB-11 | Stable SKU/learning unit identity | Reuse; satu ID untuk artikel/video satu unit. |
| `learning_unit_versions` | PB-11 | Level, published version, curriculum metadata | Reuse; tidak membuat version table kedua. |
| `learning_unit_version_contents` | PB-11 | Article/video mapping dan preview settings | Reuse dengan schema extension §5.1. |
| `education_articles` / `education_article_versions` | PB-09 | Preview/full article content | Reuse; body tidak disalin. |
| `education_videos` / `education_video_versions` | PB-10 | Preview/full video playback | Reuse; binary/stream tidak disalin. |
| `education_topics` | PB-09 | Kategori/topik tampilan | Reuse. |
| `subscription_packages` dan package benefit configuration | PB-15 | Nama paket dan manfaat hak Level 3 | Reuse; PB-13 tidak menyimpan harga paket. |
| Subscription records/entitlements | PB-20 | Active Premium/Plus state and period | Reuse; tidak membuat subscription table. |
| Plus credit grant/balance/transaction | PB-20 | Pemeriksaan dan redeem tiga kredit/period | Reuse; atomik di PB-20. |
| Purchase/owned content entitlement | PB-16 | Akses satuan dan ownership My Library | Reuse; stable `learning_unit_id` sebagai item. |
| Order/payment records | PB-16–PB-19 | Status purchase yang ditampilkan | Read-only status; tidak menulis transaksi. |
| `user_learning_unit_progress` | PB-14 | Progress per user/unit version | Reuse; PB-13 mengirim event, tidak menulis langsung. |
| `user_learning_content_progress` | PB-14 | Article/video progress dan resume | Reuse. |
| `learning_activity_events` | PB-14 | Activity events after full access | Reuse event contract. |
| `learning_assessments`, questions/options/attempts/answers | PB-14 | Assessment terkait learning unit | Reuse; answer key tetap di PB-14. |
| `audit_logs`, RBAC tables | PB-30 | Audit konfigurasi preview, publish, withdrawal | Reuse. |

## 7. Entitlement Decision Model

### 7.1. Access Source dan Prioritas

| Urutan | Kondisi | Source | Access result | Expiry |
|---:|---|---|---|---|
| 1 | Purchased entitlement valid untuk `learning_unit_id` | PB-16 | `FULL_ACCESS` | Tidak kedaluwarsa sesuai purchase policy; `NULL` expiry di response |
| 2 | Premium aktif | PB-20 | `FULL_ACCESS` | Akhir periode Premium |
| 3 | Plus aktif dan kredit dapat di-redeem | PB-20 | `FULL_ACCESS` | Akhir periode subscription terkait |
| 4 | Basic aktif tanpa purchase | PB-16/PB-20 | `PREVIEW_ONLY` + purchase CTA | Preview tidak kedaluwarsa selain mengikuti availability konten |
| 5 | Free/visitor | PB-15/session context | `PREVIEW_ONLY` | Preview tidak kedaluwarsa selain mengikuti availability konten |

### 7.2. Rules untuk Credit Plus

- PB-15 mendefinisikan Plus memperoleh tiga kredit Level 3 per periode subscription.
- PB-20 menerbitkan grant, menyimpan saldo/ledger, menentukan period boundary, dan melakukan redeem secara atomik.
- Satu redeem dikaitkan dengan `(user_id, learning_unit_id, subscription_period_id)`.
- Unit sama yang telah di-redeem tidak mengonsumsi kredit kedua kali pada periode sama.
- Kredit yang belum digunakan tidak rollover ke periode berikutnya.
- Credit-redeemed access adalah subscription-derived access, bukan permanent purchased ownership.
- Premium active path tidak mengurangi kredit Plus.
- Purchased ownership selalu diperiksa terlebih dahulu agar user tidak kehilangan kredit untuk unit yang sudah dibeli.
- Jika redeem gagal karena concurrency/credit exhausted, tidak boleh ada `FULL_ACCESS` grant.

### 7.3. Rules Pembelian Satuan

- PB-16 mengelola order, checkout, pembayaran, purchase entitlement, dan My Library.
- Harga awal Rp5.000 per canonical learning unit adalah harga rencana pada PRD; harga aktual harus dibaca dari konfigurasi/offer PB-16.
- PB-13 tidak menulis nominal harga tetap, membuat order, menerima callback payment, atau memverifikasi pembayaran sendiri.
- Satu `learning_unit_id` adalah satu item pembelian/kredit walau memiliki lebih dari satu media mapping.
- Purchase entitlement melekat pada stable `learning_unit_id`, sehingga versi published baru pada unit sama ikut tersedia sesuai policy.
- Entitlement harus aktif hanya setelah status payment diverifikasi PB-19 dan purchase ownership diaktifkan PB-16.
- Pembelian satuan yang valid tetap muncul di My Library setelah subscription berakhir sesuai BR-16/BR-27.

## 8. Preview dan Full Content Delivery

### 8.1. Preview Artikel

- Default preview 20% pertama isi artikel; implementasi menghitung berdasarkan unit konten yang konsisten (mis. normalized character/block count) dan tidak menerima batas dari client.
- Server hanya mengirim blok/fragmen yang berada dalam preview range.
- API preview tidak boleh mengirim body lengkap lalu menyembunyikannya di frontend.
- Link/attachment internal yang mengarah ke full content tidak ikut dikirim bila berada di luar preview.

### 8.2. Preview Video

- Default preview maksimum 60 detik awal.
- Preview delivery menggunakan asset/stream capability terpisah atau authorization yang membatasi range/duration.
- Signed URL full video tidak boleh diberikan pada client tanpa full access.
- Seek ke waktu setelah batas preview ditolak di server/player authorization.

### 8.3. Full Content

- Full media hanya diberikan setelah purchase, Premium, atau Plus credit grant terverifikasi.
- Access grant membawa opaque reference dari owner service; PB-13 tidak mengirim saldo/credential sensitif ke frontend.
- Media provider memvalidasi access context sebelum mengirim full asset/stream.
- Untuk sesi subscription, access validity mengikuti batas periode dan revalidation policy PB-20.
- Assessment dan answer key tidak pernah dimasukkan dalam preview response.

## 9. Progress dan Versioning

- PB-13 tidak menyimpan progress atau resume state.
- Setelah full access granted, player/reader meneruskan event ke PB-14 menggunakan `learning_unit_id`, `learning_unit_version_id`, dan `learning_unit_version_content_id`.
- Preview event boleh dihitung sebagai analytics aggregate non-personal sesuai privacy policy, tetapi tidak membuat official progress/completion PB-14.
- PB-14 menyimpan progress version-specific dan histori assessment.
- Purchase entitlement mengikuti stable `learning_unit_id`; progress tetap terpisah untuk masing-masing `learning_unit_version_id`.
- Jika versi baru diterbitkan, purchased ownership tetap membuka versi terbaru pada unit sama; progress terhadap versi baru mengikuti kebijakan PB-14 (baru dari 0% pada versi baru).
- Jika unit ditarik karena compliance/security, PB-13 menghentikan delivery; PB-16/support menangani informasi entitlement/pembelian dan kebijakan tindak lanjut.

## 10. Data yang Tidak Disimpan PB-13

1. Password, OTP, session token, refresh token, API key, dan credential.
2. Body artikel, binary video, subtitle, transcript, signed media URL, atau provider secret.
3. Data user profile duplikat.
4. Subscription package, subscription lifecycle, order, invoice, payment status ledger, metode pembayaran, refund, atau chargeback record.
5. One-time purchase record, purchase entitlement, My Library ownership, atau refund entitlement.
6. Plus credit grant/balance/ledger/consumption record.
7. Premium subscription entitlement snapshot sebagai source of truth.
8. User progress, resume position, completion, assessment attempt, answer, atau score.
9. Profil risiko/financial readiness atau data finansial yang tidak relevan dengan pembelajaran.
10. Access decision history dalam tabel baru PB-13; logging operasional dilakukan melalui observability dan PB-30 audit sesuai event significance/policy.

## 11. Security, Privacy, Audit, dan Failure Handling

- Authorization dilakukan server-side dan setiap request full access memvalidasi ulang opaque entitlement reference.
- Tidak menerima `isPremium`, `hasPurchased`, `creditBalance`, atau package code dari client sebagai bukti hak akses.
- Preview/full endpoint dan media capabilities dipisahkan.
- Credit redeem harus atomik dan idempotent; retry tidak boleh mengurangi kredit dua kali.
- Jika PB-16/PB-20 tidak tersedia, full access ditolak sementara (fail-closed); jangan fallback ke client cache sebagai kebenaran.
- Gunakan short-lived delivery capability untuk subscription content; masa berlaku mengikuti PB-20/provider policy.
- Audit PB-30 digunakan untuk perubahan preview limit, approval, publish, withdrawal, dan emergency block; jangan menulis secret/token ke audit payload.
- Request access normal tidak perlu membuat business-table log per klik kecuali policy monitoring mengharuskan; observability harus minim data personal.
- Konten Level 3 ditinjau agar analisis deskriptif tidak menjadi personal investment advice; hindari klaim guaranteed return sesuai BR-52 dan BR-51.
- Data personal dan log mengikuti purpose limitation, minimization, retention, dan deletion lifecycle PB-30.

## 12. Dampak terhadap Database Terpusat dan Migration Plan

| Area | Dampak |
|---|---|
| PB-11 `learning_unit_version_contents` | Tambah tiga kolom preview per media mapping (§5.1). Pemilik tabel PB-11 menjalankan migration. |
| PB-11 `learning_units`/`learning_unit_versions` | Read-only; tidak menambah canonical unit table. |
| PB-09/PB-10 | Read-only content delivery; preview endpoints harus mendukung bounded response/range. |
| PB-15 | Menyediakan benefit matrix dan package metadata. |
| PB-16 | Menyediakan single-purchase SKU/entitlement, price offer, dan My Library. |
| PB-20 | Menyediakan Premium entitlement, Plus credits, period, redeem operation. |
| PB-14 | Menyediakan progress/assessment. PB-13 mengirim event setelah full access. |
| PB-30 | Menyediakan RBAC/audit/compliance. |

### Migration Sequence

1. Pastikan migration PB-11 canonical schema telah diterapkan.
2. Tambahkan `preview_enabled`, `preview_limit_percent`, dan `preview_limit_seconds` pada `learning_unit_version_contents` melalui migration milik schema PB-11.
3. Backfill mapping Level 3 existing: ARTICLE `preview_enabled=TRUE`, `preview_limit_percent=20.00`; VIDEO `preview_enabled=TRUE`, `preview_limit_seconds=60`.
4. Validasi check constraint sesuai `content_type` dan preview status.
5. Pastikan perubahan published mapping dibuat melalui unit version baru; jangan update in-place setelah publish.
6. Pastikan PB-09/PB-10 preview endpoint benar-benar membatasi content delivery.
7. Integrasikan PB-15 package benefits, PB-16 purchase/My Library, dan PB-20 subscription/credit contract.
8. Pastikan PB-20 memiliki unique/idempotent credit redemption per user/unit/subscription period.
9. Uji PB-14 event contract hanya setelah full access.
10. Tambahkan security test untuk direct asset URL, expired subscription, race condition, serta preview leakage.

### Central Schema Notes

- Satu schema terpusat (schema-first) tetap menjadi sumber definisi struktur database.
- PB-13 tidak membuat model/tabel `level3_entitlements`, `level3_purchases`, `plus_credits`, `my_library_items`, `user_level3_progress`, atau `learning_content_access` karena seluruhnya milik service terkait.
- Perubahan pada tabel PB-11 harus disepakati dan didokumentasikan sebagai schema amendment PB-11 agar tidak ada dua migration owner.
- Jika implementation stack memakai ORM, nama relasi/constraint mengikuti schema central; tidak membuat table karena nama di dokumen semata.

## 13. Kontrak Data/API yang Disarankan

### 13.1. Preview Request

```json
{
  "learningUnitId": "uuid",
  "learningUnitVersionId": "uuid",
  "contentMappingId": "uuid",
  "requestedAccess": "PREVIEW"
}
```

Preview limit diambil dari server-side mapping; request client tidak boleh membawa nilai limit sebagai otoritas.

### 13.2. Full Access Request

```json
{
  "learningUnitId": "uuid",
  "learningUnitVersionId": "uuid",
  "requestedAccess": "FULL_CONTENT",
  "requestId": "opaque-id"
}
```

### 13.3. Access Decision Response

```json
{
  "decision": "GRANTED",
  "accessSource": "PURCHASED",
  "learningUnitId": "uuid",
  "learningUnitVersionId": "uuid",
  "accessValidUntil": null,
  "entitlementReference": "opaque-reference"
}
```

`accessSource` adalah salah satu nilai aktual: `PURCHASED`, `PREMIUM_SUBSCRIPTION`, atau `PLUS_CREDIT`. Untuk preview, keputusan menggunakan `PREVIEW_GRANTED` dan mengembalikan bounded content capability, bukan full media URL.

### 13.4. Error/Denial Codes

| Code | Arti | Perilaku UI |
|---|---|---|
| `LOGIN_REQUIRED` | Full access memerlukan sesi | Arahkan login. |
| `PREVIEW_DISABLED` | Preview tidak tersedia | Tampilkan info; jangan expose content. |
| `PURCHASE_REQUIRED` | Tidak ada paid entitlement | CTA beli/upgrade sesuai paket. |
| `PLUS_CREDIT_EXHAUSTED` | Kredit Plus habis | Tampilkan periode dan opsi sah. |
| `SUBSCRIPTION_EXPIRED` | Subscription tidak aktif | Cek purchase; jika tidak ada, kunci full access. |
| `ENTITLEMENT_SERVICE_UNAVAILABLE` | PB-16/PB-20 tidak dapat diverifikasi | Fail-closed, retry. |
| `UNIT_NOT_AVAILABLE` | Unit ditarik/arsip | Tampilkan status unavailable. |
| `MEDIA_NOT_READY` | Media belum siap | Retry/support; jangan berikan link rusak. |
| `PREVIEW_LIMIT_INVALID` | Konfigurasi tidak valid | Fail-closed dan catat error konfigurasi. |

## 14. Definition of Done

- Tidak ada tabel bisnis baru PB-13 yang menduplikasi owner service.
- Schema extension pada `learning_unit_version_contents` terdokumentasi dan disepakati PB-11.
- Preview limit artikel/video tersimpan server-side dan immutable per published version.
- Free, Basic, Plus, Premium, dan purchased access memiliki hasil yang berbeda dan teruji.
- Priority purchased > Premium > Plus credit berjalan dengan benar.
- Plus credit redeem atomik, idempotent, tidak rollover, dan tidak memberi permanent purchase entitlement.
- Premium access tidak mengurangi kredit.
- Subscription expiry mengunci subscription-derived access namun tidak purchase ownership.
- Payment pending/failure tidak memberikan full access.
- Satu canonical unit combined article/video hanya menjadi satu item purchase/credit.
- Full content/assessment tidak bocor melalui preview atau direct URL.
- Preview tidak menghasilkan official PB-14 progress/completion.
- Full access meneruskan event ke PB-14.
- Disclaimer dan compliance review memenuhi BR-52.

## 15. Referensi dan Traceability

- PRD OrcaPedia v1.0 §5.4, §5.5, §6 PB-13/PB-15/PB-16/PB-20, BR-15–BR-18, BR-27, BR-52.
- PB-11 DT-11 — canonical unit, version, media mapping.
- PB-12 DT-12 — canonical unit as learning quota basis.
- PB-14 US/UF/DT-14 — progress, assessment, completion, event and version rules.
- PB-15 — package and benefits.
- PB-16 — one-time purchase and My Library.
- PB-20 — subscription lifecycle and Plus/Premium entitlement.
- PB-30 — RBAC, audit, compliance, and privacy.
