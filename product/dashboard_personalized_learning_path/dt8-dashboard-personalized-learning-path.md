# DT-08: Database Requirement — Dashboard & Personalized Learning Path

## 1. Identitas Dokumentasi

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-08 |
| ID Product Backlog | PB-08 |
| Nama fitur | Dashboard & Personalized Learning Path |
| Keputusan database | **Perlu** |
| Pola implementasi | Dashboard aggregator/read composition + versioned learning-path configuration + user assignment |
| Database utama | Database terpusat aplikasi OrcaPedia (schema-first) |
| Pemilik fitur | PB-08 untuk konfigurasi dan assignment learning path; modul domain lain tetap memiliki sumber datanya |
| Referensi | PRD OrcaPedia v1.0, Master Product Backlog 30 PB, US-08, UF-08, PB-05–PB-07 |

## 2. Tujuan Dokumentasi

Dokumen ini mendefinisikan data yang diperlukan PB-08 untuk menyajikan dashboard personal dan personalized learning path. Keputusan **Perlu** tidak berarti PB-08 harus membuat salinan seluruh data yang tampil. Dashboard menggabungkan data dari domain pemilik, sedangkan PB-08 menyimpan konfigurasi template, item template, dan assignment agar jalur belajar berversi serta dapat ditelusuri.

PB-08 tidak menjadi source of truth untuk profil risiko, financial readiness, learning progress, kuota akses, subscription, pembayaran, maupun konten artikel/video. Data tersebut tetap dibaca dari service/tabel domain masing-masing melalui kontrak internal.

## 3. Keputusan Kebutuhan Database

### 3.1. Keputusan: Perlu

PB-08 memerlukan database untuk:

1. Menyimpan template personalized learning path yang dapat dipublikasikan, diberi versi, dan disetujui.
2. Menyimpan urutan learning unit dalam setiap template.
3. Memetakan template dengan kondisi personalisasi yang tersedia, seperti readiness status, risk category, dan learning stage bila sumbernya sudah disetujui.
4. Menyimpan assignment pengguna terhadap versi template tertentu dan referensi sumber profil yang digunakan.
5. Mencegah assignment aktif ganda melalui idempotency dan unique constraint.
6. Menjaga histori versi template dan histori assignment ketika profil atau kurikulum berubah.

### 3.2. Entitas Baru Milik PB-08

| No. | Entitas/Tabel | Keputusan | Tujuan |
|---:|---|---|---|
| 1 | `learning_path_templates` | Baru | Menyimpan identitas, versi, aturan matching, status publikasi, dan periode berlaku template. |
| 2 | `learning_path_template_items` | Baru | Menyimpan urutan learning unit dan metadata penyajian per template. |
| 3 | `user_learning_path_assignments` | Baru | Menyimpan template/version yang ditetapkan untuk user serta snapshot referensi sumber personalisasi. |

### 3.3. Entitas yang Digunakan Kembali

| Entitas | Sumber/PB pemilik | Penggunaan PB-08 |
|---|---|---|
| `users` | PB-02 | Ownership assignment dan autentikasi. |
| `risk_assessment_results` | PB-06 | Kategori risiko yang digunakan untuk personalisasi. |
| `financial_readiness_results` | PB-07 | Readiness status yang digunakan untuk personalisasi. |
| `risk_assessment_attempts` | PB-05 | Traceability hasil profil jika dibutuhkan melalui result relation. |
| Master learning unit kanonis | PB-11–PB-13/kurikulum | Referensi item template; nama final harus disepakati sebagai master bersama. |
| Artikel dan video edukasi | PB-09/PB-10 | Konten media yang ditautkan oleh learning unit, bukan disalin PB-08. |
| Learning progress/assessment | PB-14 | Source of truth progres dan posisi pembelajaran. |
| Level 2 quota usage | PB-12 | Source of truth penggunaan kuota dan `reset_at`. |
| Subscription/entitlement | PB-15/PB-20 | Source of truth paket, status, periode, dan hak akses. |
| FFS Lab usage/entitlement | PB-21 | Source of truth kuota sesi dan akses FFS Lab jika ditampilkan. |
| Audit log | PB-30 | Audit perubahan template, approval, dan aksi admin sesuai kebijakan. |

### 3.4. Data yang Tidak Dibuat Ulang oleh PB-08

- Tidak membuat tabel dashboard snapshot permanen sebagai sumber kebenaran baru pada tahap awal.
- Tidak membuat tabel `user_learning_progress` karena progres menjadi milik PB-14.
- Tidak membuat tabel `user_level2_quota` karena kuota dan reset dikelola PB-12.
- Tidak membuat tabel `user_subscriptions` atau payment/order karena menjadi milik PB-15–PB-20.
- Tidak menyalin jawaban kuesioner, skor, kategori risiko, dan readiness result.
- Tidak menyalin artikel, video, atau data learning unit menjadi tabel konten kedua.

Cache/read model teknis hanya boleh ditambahkan jika ada kebutuhan performa terukur. Cache harus bersifat turunan, memiliki TTL/invalidation policy, dan tidak menjadi source of truth.

## 4. Data yang Dibutuhkan Fitur

### 4.1. Data Identitas dan Ownership

| Data | Sumber | Penggunaan | Persistensi PB-08 |
|---|---|---|---|
| `user_id` | PB-03 session/auth context, FK `users.id` | Query data personal dan owner assignment. | Disimpan sebagai FK pada assignment. |
| `account_status` | `users` PB-02 | Validasi akun sesuai policy. | Tidak disalin ke tabel PB-08. |
| Role/access context | PB-03/PB-30 RBAC | Memastikan akses dashboard personal. | Tidak disimpan ulang. |

### 4.2. Data Profile untuk Personalisasi

| Data | Sumber | Penggunaan | Catatan |
|---|---|---|---|
| `risk_assessment_result_id` | `risk_assessment_results` PB-06 | Referensi hasil risk classification yang digunakan. | Nullable jika belum ada hasil. |
| `risk_category` | PB-06 | Kriteria pencocokan template. | Hanya kategori resmi: Conservative, Moderate, Aggressive. |
| `financial_readiness_result_id` | `financial_readiness_results` PB-07 | Referensi hasil readiness yang digunakan. | Nullable jika belum ada hasil. |
| `readiness_status_code` | PB-07 | Prioritas template, terutama status Belum Siap Berinvestasi. | Simpan referensi pada assignment; jangan hardcode nama status positif yang belum diputuskan. |
| `learning_stage_code` | PB-14/kurikulum jika kelak tersedia | Personalisasi berdasarkan tahap belajar. | Opsional dan tidak boleh diinferensikan tanpa rule/source. |
| `profile_evaluated_at` | PB-06/PB-07 | Freshness dan traceability. | Dapat disimpan sebagai metadata snapshot jika kontrak mengizinkan. |

### 4.3. Data Learning Path Configuration

| Data | Sumber | Penggunaan |
|---|---|---|
| Template code/title/description | PB-08/PB-30 | Identitas dan penjelasan jalur. |
| Version/status/effective period | PB-08/PB-30 | Memastikan template published dan efektif. |
| Matching conditions | PB-08 | Memilih template yang sesuai dengan profil/learning stage. |
| Priority/fallback flag | PB-08 | Menentukan aturan pencocokan dan jalur umum. |
| Learning unit ID | Master kurikulum PB-11–PB-13 | Referensi materi yang ditampilkan pada learning path. |
| Sequence order | PB-08 | Urutan pembelajaran. |
| Rationale/reason code | PB-08/content owner | Menjelaskan relevansi topik secara edukatif. |
| Mandatory/optional flag | PB-08/kurikulum | Menandai posisi unit pada jalur. |

### 4.4. Data Dashboard yang Diambil dari Modul Lain

| Data | Source of truth | Tindakan PB-08 |
|---|---|---|
| Total learning units completed / progress percentage | PB-14 | Read-only; gunakan definisi progress PB-14. |
| Last/current/next learning unit | PB-14 | Read-only; gabungkan dengan item template. |
| Level 2 quota used/remaining/reset time | PB-12 | Read-only; jangan menghitung reset sendiri. |
| Subscription package/status/start/end | PB-15/PB-20 | Read-only; jangan mengaktifkan entitlement. |
| Level 3 credit remaining | Entitlement/learning access module terkait | Read-only; tampilkan hanya jika tersedia. |
| FFS Lab session quota | PB-21 | Read-only; tampilkan hanya jika tersedia. |
| Learning unit publication/access metadata | PB-11–PB-13 dan access module | Read-only; filter item yang boleh ditampilkan. |

### 4.5. Data Respons dan Freshness

Dashboard API disarankan mengembalikan:

- `generated_at`: waktu respons agregator dibentuk.
- `source_updated_at`: waktu data terakhir diperbarui oleh sumber bila tersedia.
- `source_status`: status komponen `AVAILABLE`, `NOT_YET_COMPLETED`, `NOT_AVAILABLE`, `STALE`, atau `ERROR` (nama enum final diseragamkan saat API design).
- `is_demo`: penanda data demo bila modul sumber menggunakannya.
- `correlation_id`: identifier untuk log lintas layanan.

Data respons tersebut tidak perlu disimpan permanen sebagai tabel dashboard.

## 5. Entitas/Tabel Database

### 5.1. Tabel `users` — Menggunakan Kembali PB-02

PB-08 menggunakan tabel `users` yang sudah diperkenalkan pada PB-02.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | Identitas user. Direferensikan oleh assignment. |
| `account_status` | ENUM/VARCHAR | — | Ya | Status akun untuk pemeriksaan sesuai policy. |

PB-08 tidak boleh menambahkan duplikasi tabel user atau menyimpan kredensial di tabel dashboard.

### 5.2. Tabel `learning_path_templates` — Baru

Menyimpan template jalur belajar yang berversi. Satu template adalah satu versi konfigurasi yang dapat dipublikasikan; perubahan material dibuat sebagai versi baru, bukan mengubah template published.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | Primary key. |
| `template_code` | VARCHAR(80) | — | Ya | Kode keluarga template yang stabil; contoh format kode harus ditetapkan tim produk. |
| `version` | INTEGER | — | Ya | Versi positif; kombinasi `template_code + version` unik. |
| `title` | VARCHAR(180) | — | Ya | Nama learning path untuk ditampilkan. |
| `description` | TEXT | — | Tidak | Deskripsi umum tujuan pembelajaran. |
| `target_risk_category_code` | VARCHAR(30) | — | Tidak | Target kategori risiko: `CONSERVATIVE`, `MODERATE`, `AGGRESSIVE`; NULL berarti tidak membatasi kategori. |
| `target_readiness_status_code` | VARCHAR(50) | — | Tidak | Target readiness code dari PB-07; NULL berarti tidak membatasi readiness. Kode status harus terdaftar pada konfigurasi PB-07. |
| `target_learning_stage_code` | VARCHAR(50) | — | Tidak | Tahap belajar bila sumber/classification tersebut disepakati; NULL berarti tidak membatasi. |
| `match_priority` | INTEGER | — | Ya | Prioritas eksplisit ketika lebih dari satu template cocok; nilai dan arah prioritas ditetapkan aturan engine. |
| `is_fallback` | BOOLEAN | — | Ya | Menandai template umum untuk kondisi tanpa personalisasi khusus. Maksimal satu fallback published per scope/locale bila aturan produk memerlukannya. |
| `status` | ENUM/VARCHAR(20) | — | Ya | `DRAFT`, `UNDER_REVIEW`, `PUBLISHED`, `ARCHIVED`. |
| `effective_from` | TIMESTAMP | — | Published: ya | Waktu mulai berlaku. |
| `effective_until` | TIMESTAMP | — | Tidak | Waktu akhir berlaku; harus setelah `effective_from`. |
| `published_at` | TIMESTAMP | — | Published: ya | Waktu publikasi. |
| `approved_by_user_id` | UUID | FK `users.id` | Published: ya | Admin/reviewer yang menyetujui sesuai RBAC PB-30. |
| `approved_at` | TIMESTAMP | — | Published: ya | Waktu approval. |
| `change_note` | TEXT | — | Disarankan | Alasan pembuatan/perubahan versi dan referensi keputusan. |
| `created_at` | TIMESTAMP | — | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu metadata terakhir berubah sebelum publish. |
| `archived_at` | TIMESTAMP | — | Tidak | Waktu template diarsipkan. |

**Constraint/index yang direkomendasikan:**

- Unique (`template_code`, `version`).
- Check `version > 0`, `match_priority >= 0`, dan `effective_until IS NULL OR effective_until > effective_from`.
- Index pada (`status`, `effective_from`, `effective_until`).
- Index pada kombinasi kondisi matching (`target_readiness_status_code`, `target_risk_category_code`, `target_learning_stage_code`, `match_priority`).
- Validasi maksimal fallback published mengikuti scope yang ditetapkan; jangan mengandalkan frontend.
- Setelah `PUBLISHED`, kolom konfigurasi matching dan konten tidak boleh diubah. Perubahan dibuat sebagai versi baru.

### 5.3. Tabel `learning_path_template_items` — Baru

Menyimpan daftar learning unit yang membentuk satu versi template.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | Primary key. |
| `template_id` | UUID | FK `learning_path_templates.id` | Ya | Template versi tertentu. |
| `learning_unit_id` | UUID | FK ke master learning unit kanonis | Ya | Referensi learning unit, bukan ID artikel/video individual. Nama tabel/PK kanonis harus disepakati pada PB-11–PB-13. |
| `sequence_order` | INTEGER | — | Ya | Urutan item pada jalur; positif. |
| `item_role` | ENUM/VARCHAR(20) | — | Ya | Misalnya `CORE` atau `OPTIONAL`; enum final mengikuti implementasi kurikulum. |
| `reason_code` | VARCHAR(80) | — | Tidak | Kode alasan edukatif yang dapat dipetakan ke label/deskripsi. |
| `display_rationale` | VARCHAR(500) | — | Tidak | Penjelasan singkat mengapa materi disertakan; tidak boleh berisi instruksi transaksi. |
| `is_active` | BOOLEAN | — | Ya | Status pemakaian item di template draft; pada versi published perubahan memerlukan versi baru. |
| `created_at` | TIMESTAMP | — | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu record diperbarui selama draft. |

**Constraint/index yang direkomendasikan:**

- Unique (`template_id`, `sequence_order`).
- Unique (`template_id`, `learning_unit_id`) kecuali pengulangan satu unit secara eksplisit disetujui oleh Product Owner.
- Check `sequence_order > 0`.
- FK `template_id` memakai `ON DELETE RESTRICT` untuk menjaga referensi histori.
- FK `learning_unit_id` juga `RESTRICT`; learning unit sebaiknya diarsipkan, bukan dihapus fisik, bila pernah dirujuk.
- Published template dan items bersifat immutable.

### 5.4. Tabel `user_learning_path_assignments` — Baru

Menyimpan assignment pengguna ke satu versi template dan referensi sumber personalisasi yang digunakan saat assignment dibuat. Assignment tidak menyimpan status penyelesaian learning unit; progres tetap berada di PB-14.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | Primary key assignment. |
| `user_id` | UUID | FK `users.id` | Ya | Pemilik jalur. |
| `template_id` | UUID | FK `learning_path_templates.id` | Ya | Template version yang ditetapkan. |
| `risk_assessment_result_id` | UUID | FK `risk_assessment_results.id` | Tidak | Snapshot referensi hasil risiko PB-06 yang digunakan untuk matching. |
| `financial_readiness_result_id` | UUID | FK `financial_readiness_results.id` | Tidak | Snapshot referensi readiness PB-07 yang digunakan untuk matching. |
| `learning_stage_code` | VARCHAR(50) | — | Tidak | Tahap belajar yang digunakan jika tersedia dan berasal dari sumber terverifikasi. |
| `assignment_status` | ENUM/VARCHAR(20) | — | Ya | `ACTIVE`, `COMPLETED`, `SUPERSEDED`, `CANCELLED`. |
| `assignment_reason_code` | VARCHAR(80) | — | Ya | Alasan/konteks assignment, misalnya profil baru, fallback, atau refresh yang disetujui. |
| `idempotency_key` | VARCHAR(160) | — | Ya | Kunci unik untuk mencegah assignment duplikat pada request/event yang sama. |
| `source_context_hash` | VARCHAR(128) | — | Tidak | Hash dari source identifiers/version yang sudah dinormalisasi; bukan hash jawaban mentah atau data sensitif. |
| `assigned_at` | TIMESTAMP | — | Ya | Waktu assignment dibuat. |
| `completed_at` | TIMESTAMP | — | Tidak | Waktu assignment dinyatakan completed menurut kontrak PB-14/kurikulum. |
| `superseded_at` | TIMESTAMP | — | Tidak | Waktu assignment digantikan. |
| `replaced_by_assignment_id` | UUID | FK ke `user_learning_path_assignments.id` | Tidak | Referensi assignment pengganti. |
| `created_at` | TIMESTAMP | — | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu status/metadata diperbarui. |

**Constraint/index yang direkomendasikan:**

- Unique (`idempotency_key`).
- Index (`user_id`, `assignment_status`, `assigned_at DESC`).
- Index pada `template_id`, `risk_assessment_result_id`, dan `financial_readiness_result_id`.
- Check timestamp: `completed_at` tidak sebelum `assigned_at`; `superseded_at` tidak sebelum `assigned_at`.
- Hanya satu assignment `ACTIVE` per user untuk scope learning path utama; implementasikan partial unique index jika DB mendukung. Jika kelak ada beberapa jenis path, tambahkan `path_scope_code` dan ubah constraint secara terencana.
- FK memakai `ON DELETE RESTRICT`; histori assignment harus tetap dapat ditelusuri.
- Status `COMPLETED` hanya ditetapkan berdasarkan kontrak completion PB-14/kurikulum, bukan karena semua halaman dashboard sempat dibuka.

### 5.5. Kontrak Master Learning Unit — Ketergantungan Kurikulum PB-11–PB-13

PB-08 membutuhkan satu master entity kanonis untuk setiap learning unit. Satu learning unit dapat memuat artikel dan video terkait sebagai satu unit terintegrasi apabila kurikulum mengonfigurasikannya demikian. PB-08 tidak boleh mengikat path item langsung ke ID artikel/video, karena satu learning unit dapat menghubungkan lebih dari satu format konten dan aturan kuota PB-12 menghitung learning unit sesuai konfigurasi.

Nama tabel dan struktur final master learning unit ditetapkan dalam dokumentasi PB-11–PB-13. Kontrak minimum yang dibutuhkan PB-08:

| Atribut minimum | Tipe yang disarankan | Keterangan |
|---|---|---|
| `id` | UUID | PK kanonis yang direferensikan `learning_path_template_items.learning_unit_id`. |
| `unit_code` | VARCHAR(80) | Kode stabil unik. |
| `title` | VARCHAR(200) | Judul materi. |
| `level_code` | ENUM/VARCHAR | `LEVEL_1`, `LEVEL_2`, `LEVEL_3`. |
| `publication_status` | ENUM/VARCHAR | Minimal dapat membedakan draft/published/archived. |
| `published_at` | TIMESTAMP nullable | Waktu publikasi. |
| `updated_at` | TIMESTAMP | Waktu pembaruan. |

**Keputusan integrasi:** sebelum migration PB-08 diterapkan ke production schema, master learning unit harus sudah didefinisikan atau dibuat sebagai bagian dari fondasi kurikulum. PB-08 tidak membuat tabel kedua dengan makna learning unit yang sama.

## 6. Relasi Antarentitas

```text
users (PB-02)
  └──< user_learning_path_assignments (PB-08)
         ├──> learning_path_templates (PB-08, specific version)
         ├──> risk_assessment_results (PB-06, optional snapshot)
         └──> financial_readiness_results (PB-07, optional snapshot)

learning_path_templates (PB-08)
  └──< learning_path_template_items (PB-08)
          └──> learning_units (canonical curriculum entity, PB-11–PB-13)
                    ├── related article content (PB-09)
                    └── related video content (PB-10)

Dashboard read-only aggregation:
  PB-14 progress summary
  PB-12 Level 2 quota summary
  PB-15/PB-20 subscription + entitlements
  PB-21 FFS Lab entitlement (if exposed)
```

### 6.1. Penjelasan Relasi

1. Satu `users` dapat mempunyai beberapa assignment historis, tetapi hanya satu assignment utama berstatus `ACTIVE` pada satu waktu sesuai constraint awal.
2. Satu `learning_path_template` adalah satu versi konfigurasi dan mempunyai banyak `learning_path_template_items`.
3. Setiap `learning_path_template_item` menunjuk ke satu learning unit kanonis; referensi tidak diarahkan langsung ke artikel/video.
4. Satu assignment menunjuk pada template/version tertentu sehingga perubahan versi template tidak mengubah jalur yang telah ditetapkan secara retroaktif.
5. Assignment dapat merujuk ke hasil risk assessment dan readiness yang digunakan saat pencocokan. Referensi nullable memungkinkan fallback untuk user yang belum menyelesaikan asesmen.
6. Progres unit diambil dari PB-14 dengan kombinasi user dan learning unit; tidak ada relasi progress baru pada PB-08.
7. Quota dan subscription diambil secara read-only dari modul sumber dan tidak memiliki FK baru ke tabel PB-08.

## 7. Data yang Tidak Boleh Disimpan oleh PB-08

1. Password, password hash, OTP, verification token, session token, dan secret autentikasi.
2. Jawaban mentah PB-05 apabila tidak diperlukan untuk assignment; cukup simpan result ID dan kode status/kategori yang telah diproses.
3. Salinan seluruh skor, detail scoring, readiness answers, atau financial condition.
4. Salinan progress detail, quiz answers, assessment score, watch position, atau completion ledger dari PB-14.
5. Salinan quota usage, reset calculation, Level 3 credit ledger, atau FFS Lab session ledger.
6. Salinan subscription, order, payment, VA, QRIS payload, e-wallet credential, atau data pembayaran.
7. Data rekening bank, RDN, dana, unit penyertaan, atau instruksi transaksi investasi.
8. Data profil pihak lain atau personal data yang tidak dibutuhkan untuk personalisasi edukasi.
9. Angka progres/kuota yang dikarang saat service sumber tidak tersedia.

## 8. Business Constraints dan Validasi Data

### 8.1. Validasi Template

- Template yang dipakai harus `PUBLISHED`, approved, dan efektif pada saat assignment dipilih.
- `template_code + version` harus unik.
- Versi published tidak boleh diubah secara in-place.
- Kondisi `target_risk_category_code` hanya menerima tiga kategori resmi PB-06 atau NULL.
- `target_readiness_status_code` harus berasal dari code set PB-07 yang disahkan.
- `target_learning_stage_code` hanya diisi bila code set dan sumbernya telah disetujui.
- Matching priority dan fallback harus deterministik; tidak boleh bergantung pada urutan hasil query yang tidak ditetapkan.

### 8.2. Validasi Item Template

- Semua item harus menunjuk ke learning unit kanonis yang ada.
- Unit harus eligible untuk tampil di jalur pada saat assignment dibuat.
- `sequence_order` harus positif dan unik dalam satu template version.
- Tidak ada item dengan learning unit duplikat dalam satu template, kecuali keputusan produk secara eksplisit mengizinkan pengulangan.
- Item wajib yang invalid membuat template tidak eligible; skip item opsional hanya jika aturan kurikulum mengizinkan.

### 8.3. Validasi Assignment

- `user_id` harus berasal dari session context.
- Template version harus published/valid.
- Referensi profile result, jika disimpan, harus milik user yang sama.
- `idempotency_key` wajib unik.
- Race condition dua request assignment harus ditangani unique constraint dan transaction.
- Maksimal satu assignment utama ACTIVE per user pada model scope awal.
- Saat assignment diganti, status assignment sebelumnya diperbarui secara eksplisit menjadi `SUPERSEDED`; histori tidak dihapus.

### 8.4. Validasi Output Dashboard

- Kategori risiko dan readiness status disimpan/ditampilkan sebagai atribut berbeda.
- Progress, quota, subscription, dan FFS Lab entitlement hanya berasal dari layanan pemilik.
- Nilai `0` hanya boleh ditampilkan jika sumber secara eksplisit mengembalikan nilai nol; error/unknown tidak boleh dipetakan ke nol.
- Timestamp sumber dan status ketersediaan diteruskan bila tersedia.
- Demo data harus membawa `is_demo`/metadata demo.
- Dashboard tidak memberi entitlement dan tidak memberi rekomendasi beli/jual.

## 9. Sumber Data dan Kepemilikan Data

| Data | Owner/source | PB-08 access | Keterangan |
|---|---|---|---|
| User identity | PB-02/PB-03 | Read | Hanya identitas yang dibutuhkan. |
| Risk category | PB-06 | Read | Kategori hasil scoring final. |
| Readiness status | PB-07 | Read | Terpisah dari risk category. |
| Learning path templates/items | PB-08/PB-30 governance | Read/write sesuai RBAC | Konfigurasi inti PB-08. |
| User path assignment | PB-08 | Read/write | Snapshot assignment berversi. |
| Learning unit metadata | PB-11–PB-13 | Read | Master unit kanonis. |
| Article/video media | PB-09/PB-10 | Read | Diakses melalui learning unit. |
| Learning progress | PB-14 | Read | Source of truth tetap PB-14. |
| Level 2 quota | PB-12 | Read | Sisa dan reset time dihitung PB-12. |
| Subscription | PB-15/PB-20 | Read | Paket, status, dan periode. |
| FFS Lab usage | PB-21 | Read | Ringkasan akses jika ditampilkan. |
| Audit log | PB-30 | Write via audit service | Tidak membuat audit ledger kedua. |

## 10. Data Lifecycle, Privacy, dan Security

### 10.1. Lifecycle Learning Path Template

1. Template dibuat sebagai `DRAFT` oleh role berwenang.
2. Item learning unit dan kriteria matching disusun.
3. Template masuk `UNDER_REVIEW`.
4. Reviewer melakukan validasi relevansi, sequencing, ketersediaan konten, dan batas edukasi.
5. Setelah approval, template dipublikasikan dengan `effective_from`.
6. Template published dianggap immutable. Perubahan material menghasilkan versi baru.
7. Versi yang tidak lagi digunakan dapat `ARCHIVED`; histori assignment tetap merujuk ke versi lama.

### 10.2. Lifecycle Assignment

1. Saat user pertama kali memenuhi kondisi, service matching memilih template yang valid.
2. PB-08 membuat assignment dengan idempotency key dan source profile references.
3. Progress unit tetap diperbarui di PB-14.
4. Assignment dapat tetap ACTIVE, menjadi COMPLETED sesuai completion contract, atau SUPERSEDED ketika digantikan oleh assignment baru berdasarkan policy.
5. Assignment historis tidak dihapus secara fisik selama periode retensi yang disetujui.

### 10.3. Retensi dan Penghapusan

- Masa retensi assignment dan audit mengikuti kebijakan retensi data personal OrcaPedia dan persetujuan legal/privacy.
- Penghapusan akun mengikuti proses privacy/account deletion terpusat; penghapusan/anonimisasi FK harus memperhitungkan kebutuhan histori dan kewajiban retensi.
- PB-08 tidak boleh mempertahankan personal data lebih lama dari tujuan yang sah.
- Template yang tidak berisi personal data dapat dipertahankan sebagai konfigurasi historis.

### 10.4. Security

- Semua endpoint dashboard memerlukan autentikasi.
- Semua query assignment wajib filter `user_id` dari server context.
- Admin create/update/publish template harus memakai RBAC PB-30 dan audit.
- Database credential dan secret hanya berada pada environment backend.
- Rate limiting dan query limits diterapkan pada dashboard aggregator untuk mengurangi penyalahgunaan.
- Error response tidak boleh mengungkap data user lain atau struktur rahasia internal.

## 11. Asumsi dan Keputusan yang Belum Ditetapkan

### 11.1. Asumsi

1. Satu learning unit menjadi objek kanonis kurikulum dan dapat menghubungkan artikel/video terkait.
2. PB-14 menjadi pemilik detail progress dan dapat menyediakan ringkasan yang diperlukan dashboard.
3. PB-12/PB-20/PB-21 menyediakan ringkasan kuota/entitlement melalui service contract.
4. Dashboard tahap awal tidak perlu menyimpan snapshot gabungan untuk persistensi; response dibentuk saat request dengan strategi cache setelah dievaluasi.
5. Template version yang sudah published tidak diubah in-place.
6. Pengguna tanpa hasil profil tetap dapat memperoleh fallback path umum.

### 11.2. Keputusan Wajib Product Owner/Domain Reviewer/Arsitek

1. Nama tabel master learning unit dan owner final (PB-11–PB-13 atau curriculum domain bersama) sebelum FK PB-08 dibuat.
2. Daftar template awal untuk kombinasi readiness, risk category, dan learner stage.
3. Daftar/readiness status code yang digunakan dalam matching, khususnya code Belum Siap Berinvestasi dari PB-07.
4. Sumber dan definisi `learning_stage_code`.
5. Algoritma priority/matching ketika beberapa template cocok.
6. Definisi satu active path per user atau dukungan path dengan scope berbeda.
7. Kapan assignment di-refresh: hasil asesmen baru, perubahan progress stage, template baru, atau tindakan pengguna.
8. Kebijakan perubahan status assignment dan definisi completion bersama PB-14.
9. Apakah item wajib yang tidak tersedia membuat template gagal total atau boleh dilewati.
10. Definisi dashboard progress, tampilan per-level, dan jumlah item yang dipratinjau.
11. SLA/freshness, cache policy, dan strategi partial response.
12. Data ringkasan entitlement apa saja yang ditampilkan pada dashboard awal.
13. Retensi assignment dan audit sesuai kebijakan privacy/legal.

### 11.3. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Master learning unit belum tersedia | FK item template tidak dapat dibuat secara konsisten. | Tetapkan satu master canonical sebelum migration PB-08; jangan membuat tabel duplikat. |
| Data sumber tidak seragam | Tampilan dashboard tidak sinkron. | Definisikan API contracts, timestamps, source status, dan owner. |
| Perhitungan progress berbeda | Persentase menyesatkan. | PB-14 menetapkan definisi; PB-08 hanya menampilkan. |
| Assignment ganda | Jalur pengguna tidak konsisten. | Idempotency key, unique constraint, dan transaction. |
| Template berubah tanpa version | Histori path rusak. | Immutable published version dan assignment referensi ke version ID. |
| Learning path dianggap rekomendasi investasi | Risiko kepatuhan dan salah persepsi. | Gunakan rationale edukatif; larang CTA transaksi dan ranking produk. |
| Readiness tercampur risk category | Status belum siap disalahartikan. | Simpan dua referensi dan dua label yang berbeda. |

## 12. Dampak terhadap Database Terpusat

### 12.1. Ringkasan Perubahan

| Area | Perubahan |
|---|---|
| `users` | Tidak mengubah struktur; direferensikan FK. |
| PB-06/PB-07 results | Tidak mengubah struktur; dibaca dan direferensikan optional. |
| `learning_path_templates` | Tabel baru. |
| `learning_path_template_items` | Tabel baru. |
| `user_learning_path_assignments` | Tabel baru. |
| Master `learning_units` | Prasyarat canonical curriculum; harus ditetapkan PB-11–PB-13 sebelum migration final. |
| PB-14 progress | Tidak diduplikasi. |
| PB-12 quota | Tidak diduplikasi. |
| PB-15/PB-20 subscription | Tidak diduplikasi. |
| PB-21 FFS Lab usage | Tidak diduplikasi. |
| Audit | Menggunakan audit service terpusat PB-30. |

### 12.2. Constraint dan Index Minimum

1. Unique `learning_path_templates(template_code, version)`.
2. Unique `learning_path_template_items(template_id, sequence_order)`.
3. Unique `learning_path_template_items(template_id, learning_unit_id)` sesuai aturan no-repeat.
4. Unique `user_learning_path_assignments(idempotency_key)`.
5. Index assignment berdasarkan (`user_id`, `assignment_status`, `assigned_at`).
6. Index template berdasarkan status dan effective period.
7. Partial unique index untuk satu assignment `ACTIVE` per user pada scope utama jika DB mendukung.
8. FK dengan `ON DELETE RESTRICT` untuk menjaga histori template, learning unit, result, dan assignment.

### 12.3. Rekomendasi Kontrak Data untuk API Dashboard

Response yang disarankan memiliki bentuk konseptual berikut (nama field final diseragamkan pada API design):

```json
{
  "generated_at": "timestamp",
  "profile": {
    "risk_category": "CONSERVATIVE | MODERATE | AGGRESSIVE | null",
    "readiness_status_code": "source-defined-code | null",
    "source_status": "AVAILABLE | NOT_YET_COMPLETED | ERROR"
  },
  "progress": {
    "completed_count": "number | null",
    "total_count": "number | null",
    "progress_percent": "number | null",
    "last_learning_unit_id": "uuid | null",
    "source_status": "AVAILABLE | NOT_AVAILABLE | ERROR"
  },
  "access": {
    "package_code": "FREE | BASIC | PLUS | PREMIUM | null",
    "subscription_status": "source-defined-status | null",
    "level_2_remaining": "number | null",
    "level_2_reset_at": "timestamp | null",
    "level_3_credits_remaining": "number | null",
    "ffs_lab_sessions_remaining": "number | null"
  },
  "learning_path": {
    "assignment_id": "uuid | null",
    "template_code": "string | null",
    "template_version": "number | null",
    "items": []
  }
}
```

Kontrak ini merupakan ilustrasi struktur, bukan definisi API final. Field yang tidak didukung sumber harus dikembalikan sebagai `null` atau status unavailable, bukan nilai default yang menyesatkan. `user_id` tidak perlu diterima dari client untuk menentukan ownership.

### 12.4. Migration Order dan Dependency

1. Pastikan tabel `users`, `risk_assessment_results`, dan `financial_readiness_results` tersedia sesuai PB-02/PB-06/PB-07.
2. Tetapkan canonical `learning_units` beserta status publication pada curriculum domain PB-11–PB-13.
3. Buat `learning_path_templates`.
4. Buat `learning_path_template_items` dengan FK ke canonical learning units.
5. Buat `user_learning_path_assignments` dengan FK ke user, template, dan profile results.
6. Tambahkan unique/index/check constraints.
7. Seed template hanya setelah kurikulum, ruleset matching, dan konten telah disetujui.
8. Integrasikan PB-14, PB-12, PB-15/PB-20, dan PB-21 melalui API/service contract, bukan salinan tabel.

## 13. Referensi dan Traceability

| Sumber | Bagian |
|---|---|
| PRD §1.5 | Batasan edukasi dan larangan nasihat/transaksi personal. |
| PRD §3.1–§3.2 | Segmen belajar dan status Belum Siap Berinvestasi. |
| PRD §5.3–§5.5 | Customer journey, access levels, dan subscription. |
| PRD §6.1 | Definisi PB-08. |
| PRD BR-05–BR-27 | Autentikasi, profile, education access, progress, subscription. |
| Master Product Backlog | Keputusan database PB-08: Perlu dan scope User Story. |
| PB-06 DT | Struktur `risk_assessment_results`. |
| PB-07 DT | Struktur `financial_readiness_results`. |
| PB-12/PB-14/PB-15/PB-20/PB-21 | Kontrak quota, progress, subscription, entitlement. |

## 14. Catatan untuk Role Terkait

### Backend Developer

- Buat aggregator read endpoint dengan per-user ownership dan partial failure handling.
- Template matcher menggunakan data code yang tervalidasi, tidak menerima query filter mentah dari browser untuk mengubah aturan.
- Assignment harus idempotent dan atomik.
- Semua domain service lain dipanggil melalui interface/API, tidak mengakses schema internal secara sembarang.

### Database Developer

- Terapkan tiga tabel PB-08 sesuai definisi.
- Pastikan canonical learning unit diputuskan sebelum foreign key final.
- Terapkan immutability pada versi published melalui service permission/trigger bila diperlukan.
- Terapkan FK/index/unique constraints sesuai bagian 12.

### Frontend Developer

- Response aggregator harus mendukung data parsial dan metadata freshness.
- Jangan menyimpan nilai quota/progress yang diubah browser sebagai data resmi.
- Pastikan label risk category/readiness terpisah.

### QA / Tester

- Uji matching multi-template dan tie-break priority.
- Uji profile missing, Belum Siap, subscriber/Free, zero quota, and source timeout.
- Uji assignment idempotency dan satu active path per user.
- Uji bahwa membuka item dari dashboard tidak bypass entitlement.

### Product Owner / Domain Reviewer / Compliance

- Menyetujui template, alasan edukatif, mapping profile, dan lifecycle assignment.
- Menyetujui definisi progres bersama PB-14.
- Menyetujui kebijakan data minimization dan retensi.
