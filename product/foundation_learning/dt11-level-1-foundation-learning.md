# DT-11: Level 1 — Foundation Learning

## 1. Identitas Dokumentasi

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-11 |
| ID Product Backlog | PB-11 |
| Nama fitur | Level 1 — Foundation Learning |
| Urutan prioritas | 12 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 |
| Kebutuhan database | Perlu |
| Sumber utama | PRD OrcaPedia v1.0 §5.4, §6, §7.3, §8; Master Product Backlog 30 PB; PB-08 DT-08; PB-09 DT-09; PB-10 DT-10; PB-30 DT-30 |
| Prinsip desain | Canonical schema, normalized data, single source of truth, versioned curriculum, no duplicate access/progress/entitlement data |

## 2. Tujuan Dokumentasi

Dokumen ini mendefinisikan kebutuhan data untuk menyediakan materi Level 1 Foundation secara gratis dan unlimited serta menetapkan struktur canonical learning unit yang digunakan lintas Level 1–3.

PB-08 telah mendefinisikan `learning_path_template_items.learning_unit_id` sebagai referensi ke master learning unit kanonis yang namanya dan PK-nya harus ditetapkan pada PB-11–PB-13. PB-09 dan PB-10 secara eksplisit tidak membuat learning unit; keduanya menyediakan versi artikel dan video. Karena itu PB-11 menetapkan `learning_units` sebagai master identitas unit, `learning_unit_versions` untuk versi kurikulum, serta `learning_unit_version_contents` untuk menghubungkan unit dengan versi artikel/video.

PB-11 menjadi source of truth bagi identitas dan komposisi kurikulum Level 1 serta keputusan akses gratis-unlimited untuk unit Level 1. PB-11 bukan source of truth bagi body artikel, asset video, topic taxonomy, user/session, personalisasi, learning progress, completion, kuota Level 2, entitlement Level 3, subscription, payment, audit log, atau consent. Data tersebut tetap berada pada modul pemiliknya.

## 3. Keputusan Kebutuhan Database

### 3.1. Keputusan: Perlu

Database diperlukan karena fitur harus:

1. Menyimpan identitas stabil setiap learning unit agar dapat direferensikan PB-08, PB-12, PB-13, dan PB-14.
2. Menyimpan versi kurikulum, level, judul, ringkasan, tujuan pembelajaran, estimasi durasi, status review, serta histori publikasi.
3. Menghubungkan satu learning unit dengan satu atau beberapa versi artikel PB-09 dan/atau versi video PB-10 dalam urutan yang ditentukan.
4. Memastikan satu kombinasi artikel-video tetap direpresentasikan sebagai satu canonical learning unit bila dikonfigurasi demikian.
5. Menjamin validasi level, status publication, dan kesiapan media sebelum unit dipublikasikan.
7. Mendukung histori perubahan kurikulum tanpa menimpa versi published yang masih digunakan.
8. Menyediakan dasar keputusan akses Level 1 tanpa menyimpan entitlement atau quota per pengguna.
9. Menyediakan foreign key yang konsisten dengan `learning_path_template_items.learning_unit_id` dari PB-08.

### 3.2. Entitas Baru Milik PB-11

| No. | Entitas/Tabel | Keputusan | Tujuan |
|---:|---|---|---|
| 1 | `learning_units` | Baru | Identitas stabil/kanonis learning unit yang direferensikan seluruh fitur kurikulum. |
| 2 | `learning_unit_versions` | Baru | Snapshot metadata, level, tujuan, status editorial, dan versi publikasi kurikulum. |
| 3 | `learning_unit_version_contents` | Baru | Mapping ordered content ke versi artikel PB-09 atau versi video PB-10. |

PB-11 tidak membuat tabel topik baru. Topik suatu learning unit diturunkan dari relasi content version ke taxonomy `education_topics` milik PB-09. Apabila kebutuhan kurasi topik pada level unit berubah, perubahan harus dibahas sebagai kontrak kurikulum bersama, bukan langsung menambah taxonomy paralel.

### 3.3. Entitas Existing yang Digunakan Kembali

| Entitas | Sumber/PB pemilik | Penggunaan PB-11 |
|---|---|---|
| `users` | PB-02 | FK owner, creator, author, reviewer, dan actor editorial. |
| `user_sessions`/session service | PB-03 | Validasi sesi untuk tindakan personal/editorial; tidak membuat sesi baru. |
| `admin_roles`, `admin_permissions`, `admin_user_roles`, `admin_role_permissions` | PB-30 | RBAC untuk pengelolaan kurikulum. |
| `audit_logs` | PB-30 | Audit create/update/submit/approve/publish/archive. |
| `education_topics` | PB-09 | Topic master yang dipakai bersama artikel/video. |
| `education_articles`, `education_article_versions` | PB-09 | Referensi exact article version dalam learning unit. Body artikel tetap milik PB-09. |
| `education_videos`, `education_video_versions` | PB-10 | Referensi exact video version dalam learning unit. Asset/playback tetap milik PB-10. |
| `education_article_version_topics`, `education_video_version_topics` | PB-09/PB-10 | Sumber topic yang dapat diturunkan pada tampilan learning unit. |
| `learning_path_templates`, `learning_path_template_items`, `user_learning_path_assignments` | PB-08 | `learning_path_template_items.learning_unit_id` menunjuk `learning_units.id`. |
| `risk_assessment_results`, `financial_readiness_results` | PB-06/PB-07 | Sinyal personalisasi yang digunakan PB-08; bukan data PB-11. |
| Learning progress/resume/completion/assessment | PB-14 | Menerima `learning_unit_id` dan event aktivitas; PB-11 tidak menyimpan progress. |
| Level 2 quota and consumption ledger | PB-12 | Menggunakan canonical `learning_unit_id` sebagai basis satu unit konsumsi. |
| Level 3 entitlement/purchase | PB-13/PB-16–PB-20 | Menggunakan canonical unit/content reference untuk validasi paid access. |
| Subscription/package | PB-15/PB-20 | Tidak memengaruhi akses Level 1. |

### 3.4. Data yang Tidak Dibuat Ulang oleh PB-11

1. Tidak membuat tabel `users`, `user_sessions`, atau profil risiko/readiness.
2. Tidak membuat ulang `education_topics`.
3. Tidak membuat tabel body artikel, video binary, asset, subtitle, transcript, dan editorial source milik PB-09/PB-10.
4. Tidak membuat tabel `learning_path_templates`, `learning_path_template_items`, atau assignment PB-08.
5. Tidak membuat `user_learning_progress`, resume position, completion, quiz, assessment, atau learning history; seluruhnya milik PB-14.
7. Tidak membuat `user_level1_entitlements`, Level 1 usage counter, quota ledger, reset window, atau access history sebagai prasyarat hak akses Level 1.
8. Tidak membuat subscription, order, payment, purchase, refund, atau credit ledger.
9. Tidak membuat topic mapping paralel pada tingkat unit bila dapat diturunkan dari content versions yang terkait.
10. Tidak menyimpan file artikel/video sebagai blob pada relational database PB-11.

Keputusan Level 1 `FULL_ACCESS` merupakan aturan layanan berdasarkan unit `LEVEL_1` yang published dan valid. Tidak ada record hak akses per pengguna yang perlu dibuat untuk merepresentasikan aturan gratis-unlimited.

## 4. Data yang Dibutuhkan Fitur

### 4.1. Data Identitas Learning Unit

| Data | Sumber | Penggunaan | Persistensi PB-11 |
|---|---|---|---|
| Unit ID | Central DB | Primary key referensi kanonis | Ya (`learning_units.id`) |
| Unit code | Product/Curriculum Manager | Kode unit stabil dan unik | Ya |
| Slug | Curriculum Manager | Route/detail URL | Ya |
| Lifecycle status | Editorial workflow | Draft/published/archived pada level unit induk | Ya |
| Owner/creator | PB-03/PB-30 context | Traceability editorial | Ya sebagai FK user |

### 4.2. Data Versi Kurikulum

| Data | Sumber | Penggunaan | Persistensi PB-11 |
|---|---|---|---|
| Version number | PB-11 service | Histori perubahan kurikulum | Ya |
| Title/summary | Curriculum Manager | Metadata katalog/detail | Ya |
| Learning objectives | Curriculum Manager/domain reviewer | Tujuan edukasi | Ya |
| Level code | Curriculum Manager/approved rules | Menentukan level unit; PB-11 hanya publish `LEVEL_1` | Ya |
| Estimated duration | Curriculum Manager/content metadata | Pedoman tampilan, bukan gate akses | Ya, nullable |
| Version status | Editorial workflow | Draft/review/approved/published/superseded | Ya |
| Author/reviewer/timestamps | PB-03/PB-30 context | Traceability | Ya |

### 4.3. Data Komposisi Media

| Data | Sumber | Penggunaan | Persistensi PB-11 |
|---|---|---|---|
| Content type | Mapping curator | `ARTICLE` atau `VIDEO` | Ya |
| Article version ID | PB-09 | Exact versi artikel yang menjadi bagian unit | Ya sebagai FK |
| Video version ID | PB-10 | Exact versi video yang menjadi bagian unit | Ya sebagai FK |
| Display order | Curriculum Manager | Urutan penyajian media | Ya |
| Content role | Curriculum Manager | Misalnya `CORE` atau `SUPPLEMENTARY` | Ya |
| Is required | Curriculum Manager | Metadata untuk konsumsi PB-14; bukan completion rule PB-11 | Ya |

### 4.4. Data yang Dibaca dari Modul Lain

| Data | Sumber | Penggunaan |
|---|---|---|
| Article publication status/level/title/body/source | PB-09 | Validasi dan penyajian artikel. |
| Video publication status/level/asset readiness/title/stream | PB-10 | Validasi dan pemutaran video. |
| Topic mapping | PB-09/PB-10 melalui `education_topics` | Menampilkan topik unit tanpa taxonomy kedua. |
| Learning path item | PB-08 | Entry point dan urutan personal; hanya referensi unit kanonis. |
| User/session | PB-02/PB-03 | Personal event atau petugas editorial. |
| Progress and completion | PB-14 | Read-only display/event response bila tersedia. |
| Subscription state | PB-15/PB-20 | Tidak diperlukan untuk menentukan hak akses Level 1. |

## 5. Entitas/Tabel Database

### 5.1. Tabel `learning_units` — Baru, Canonical Master

Menyimpan identitas stabil suatu learning unit. Satu record tetap menjadi referensi meskipun metadata kurikulum atau komposisi media berubah melalui versi baru.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | Primary key kanonis yang direferensikan PB-08/PB-12/PB-13/PB-14. |
| `unit_code` | VARCHAR(80) | UNIQUE | Ya | Kode unit stabil, misalnya `L1-RD-INTRO-001`; pola final disetujui PO. |
| `slug` | VARCHAR(180) | UNIQUE | Ya | Slug URL stabil dan case-insensitive unique. |
| `title` | VARCHAR(200) | — | Kondisional | Proyeksi judul versi published aktif; NULL sebelum publikasi pertama, wajib jika master `PUBLISHED`. Memenuhi kontrak minimum PB-08. |
| `level_code` | VARCHAR(20) | — | Kondisional | Proyeksi level versi published aktif; NULL sebelum publikasi pertama, wajib jika master `PUBLISHED`. Untuk PB-11 harus `LEVEL_1`. |
| `publication_status` | VARCHAR(20) | — | Ya | `DRAFT`, `PUBLISHED`, `ARCHIVED` sebagai status aggregate master. |
| `published_at` | TIMESTAMP | — | Tidak | Waktu versi aktif terakhir dipublikasikan; memenuhi kontrak minimum PB-08. |
| `current_published_version_id` | UUID | FK `learning_unit_versions.id` | Kondisional | Pointer ke versi published aktif; NULL sebelum publikasi pertama, wajib jika master `PUBLISHED`. FK ditambahkan setelah tabel versi dibuat. |
| `owner_user_id` | UUID | FK `users.id` | Ya | Pemilik konten/kurikulum. |
| `created_by_user_id` | UUID | FK `users.id` | Ya | Petugas pembuat record. |
| `archived_at` | TIMESTAMP | — | Tidak | Waktu unit diarsipkan; wajib jika status archived. |
| `created_at` | TIMESTAMP | — | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu record terakhir diperbarui. |

**Constraint dan index:**

- `unit_code` dan `slug` harus unik tanpa memperhatikan kapitalisasi.
- `publication_status` hanya menerima code set yang disepakati.
- Status master `PUBLISHED` mensyaratkan `title`, `level_code`, `published_at`, dan `current_published_version_id` terisi; pointer harus menunjuk versi `PUBLISHED` milik unit yang sama.
- `title`, `level_code`, `publication_status`, `published_at`, dan `current_published_version_id` pada master merupakan proyeksi transaksi dari versi published aktif untuk memenuhi kontrak PB-08. `learning_unit_versions` tetap menjadi source of truth histori; proyeksi master hanya diperbarui secara atomik ketika versi baru dipublikasikan.
- `level_code` hanya menerima `LEVEL_1`, `LEVEL_2`, atau `LEVEL_3`; PB-11 hanya mempublikasikan `LEVEL_1`.
- `publication_status = ARCHIVED` mensyaratkan `archived_at` terisi; unarchive harus melalui permission dan workflow yang sah.
- Index (`publication_status`, `published_at DESC`) untuk katalog Foundation.
- Index (`owner_user_id`) untuk daftar kurikulum milik petugas.
- FK owner/creator menggunakan `ON DELETE RESTRICT`; user nonaktif tidak boleh menghapus histori kurikulum.
- Penghapusan fisik learning unit yang sudah pernah dirujuk PB-08/PB-14 tidak diperbolehkan; gunakan archive.

### 5.2. Tabel `learning_unit_versions` — Baru

Menyimpan snapshot metadata dan aturan kurikulum per versi. Satu learning unit dapat memiliki beberapa versi, tetapi hanya satu versi `PUBLISHED` aktif untuk pengguna pada satu waktu.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID versi kurikulum. |
| `learning_unit_id` | UUID | FK `learning_units.id` | Ya | Unit induk. |
| `version_number` | INTEGER | — | Ya | Nomor versi positif dan berurutan per unit. |
| `title` | VARCHAR(200) | — | Ya | Judul unit untuk katalog/detail. |
| `summary` | VARCHAR(1000) | — | Ya | Ringkasan isi dan konteks pembelajaran. |
| `learning_objectives` | JSON/JSONB | — | Ya | Daftar tujuan pembelajaran terstruktur; validasi array teks non-empty. |
| `level_code` | VARCHAR(20) | — | Ya | `LEVEL_1`, `LEVEL_2`, atau `LEVEL_3`; PB-11 hanya membuat/mempublikasikan `LEVEL_1`. |
| `estimated_duration_minutes` | SMALLINT | — | Tidak | Estimasi durasi total; boleh dihitung/diisi sesuai policy, bukan akses gate. |
| `version_status` | VARCHAR(20) | — | Ya | `DRAFT`, `IN_REVIEW`, `APPROVED`, `REJECTED`, `PUBLISHED`, `SUPERSEDED`. |
| `author_user_id` | UUID | FK `users.id` | Ya | Petugas penyusun versi. |
| `reviewed_by_user_id` | UUID | FK `users.id` | Tidak | Reviewer yang memutuskan review. |
| `review_notes` | TEXT | — | Tidak | Catatan approval, rejection, atau revisi. |
| `submitted_at` | TIMESTAMP | — | Tidak | Waktu versi diajukan review. |
| `reviewed_at` | TIMESTAMP | — | Tidak | Waktu review dilakukan. |
| `published_at` | TIMESTAMP | — | Tidak | Waktu publikasi versi. |
| `created_at` | TIMESTAMP | — | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu draft terakhir diperbarui. |

**Constraint dan index:**

- Unique (`learning_unit_id`, `version_number`); `version_number > 0`.
- `level_code` hanya `LEVEL_1`, `LEVEL_2`, `LEVEL_3`; untuk PB-11 publish path hanya `LEVEL_1` yang diterima.
- `estimated_duration_minutes IS NULL OR estimated_duration_minutes > 0`.
- `learning_objectives` wajib berupa array/object JSON yang lolos schema validation; jangan menyimpan free-form script/HTML.
- Status `IN_REVIEW` mensyaratkan `submitted_at` dan metadata minimum lengkap.
- Status `APPROVED`/`REJECTED` mensyaratkan `reviewed_by_user_id` dan `reviewed_at`.
- Status `PUBLISHED` mensyaratkan approval, `published_at`, minimal satu content mapping valid, serta kesesuaian level setiap media.
- Partial unique index untuk satu `version_status = 'PUBLISHED'` per `learning_unit_id` pada satu waktu.
- Published/superseded versions bersifat immutable; perubahan dilakukan dengan versi baru.
- Index (`learning_unit_id`, `version_number DESC`), (`level_code`, `version_status`), (`version_status`, `published_at DESC`).
- FK `learning_unit_id`, author, reviewer memakai `ON DELETE RESTRICT`.

### 5.3. Tabel `learning_unit_version_contents` — Baru

Menghubungkan versi kurikulum dengan exact article version PB-09 atau exact video version PB-10. Satu unit dapat berisi artikel, video, atau kombinasi keduanya. Baris ini bukan salinan metadata/body media; hanya mapping kurikulum dan urutan penyajian.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | Primary key mapping media. |
| `learning_unit_version_id` | UUID | FK `learning_unit_versions.id` | Ya | Versi unit yang memiliki content item. |
| `content_type` | VARCHAR(20) | — | Ya | `ARTICLE` atau `VIDEO`. |
| `article_version_id` | UUID | FK `education_article_versions.id` PB-09 | Kondisional | Wajib jika `content_type = ARTICLE`; harus NULL untuk VIDEO. |
| `video_version_id` | UUID | FK `education_video_versions.id` PB-10 | Kondisional | Wajib jika `content_type = VIDEO`; harus NULL untuk ARTICLE. |
| `display_order` | SMALLINT | — | Ya | Urutan penyajian positif di dalam versi learning unit. |
| `content_role` | VARCHAR(20) | — | Ya | `CORE` atau `SUPPLEMENTARY`; code set final disepakati PO. |
| `is_required` | BOOLEAN | — | Ya | Metadata kurikulum untuk PB-14; tidak menetapkan completion di PB-11. |
| `created_at` | TIMESTAMP | — | Ya | Waktu mapping dibuat. |

**Constraint dan index:**

- Check constraint: tepat satu dari `article_version_id` atau `video_version_id` harus terisi.
- Check constraint: `content_type = ARTICLE` mensyaratkan `article_version_id IS NOT NULL` dan `video_version_id IS NULL`; aturan sebaliknya berlaku untuk VIDEO.
- Unique (`learning_unit_version_id`, `display_order`) agar tidak ada dua item pada urutan sama.
- Unique (`learning_unit_version_id`, `article_version_id`) untuk baris ARTICLE; unique (`learning_unit_version_id`, `video_version_id`) untuk baris VIDEO agar satu versi media tidak terduplikasi di unit versi yang sama.
- `display_order > 0`.
- `content_role` hanya menerima code set yang disepakati.
- Index (`learning_unit_version_id`, `display_order`), (`article_version_id`), (`video_version_id`).
- FK ke unit version/article version/video version memakai `ON DELETE RESTRICT` agar referensi historis tidak putus.
- Validasi publish di service: artikel harus mempunyai versi published yang valid pada PB-09; video harus mempunyai versi published serta media delivery `READY`/`NOT_REQUIRED` yang tervalidasi pada PB-10.
- `education_level_code` pada media version wajib sama dengan `learning_unit_versions.level_code`.
- Setiap learning unit version yang akan published harus mempunyai minimal satu mapping valid.
- Kebijakan reuse satu content version pada beberapa learning unit aktif perlu disetujui PO. Sampai kebijakan ditetapkan, service kurikulum harus mencegah mapping aktif yang dapat mengakibatkan konten sama dihitung sebagai beberapa unit konsumsi pada PB-12.

## 6. Hubungan Antar-Entitas

```text
users (PB-02)
  |--< learning_units.owner_user_id
  |--< learning_units.created_by_user_id
  |--< learning_unit_versions.author_user_id
  |--< learning_unit_versions.reviewed_by_user_id

learning_units (PB-11 canonical identity)
  |--< learning_unit_versions
          |--< learning_unit_version_contents
          |       |--> education_article_versions (PB-09, nullable per row)
          |       |--> education_video_versions (PB-10, nullable per row)
          |
          |-- level_code = LEVEL_1 / LEVEL_2 / LEVEL_3

learning_path_template_items (PB-08)
  |--> learning_units.id

PB-14 progress/assessment
  |--> learning_units.id (+ optional learning_unit_versions.id by PB-14 contract)

PB-12 Level 2 quota
  |--> learning_units.id as canonical consumption unit
```

### 6.1. Penjelasan Relasi

1. Satu `learning_units` dapat mempunyai banyak `learning_unit_versions`.
2. `learning_units.current_published_version_id` menunjuk versi aktif milik unit yang sama. Relasi ini melengkapi partial unique index dan harus diverifikasi oleh service/database constraint yang sesuai.
3. `learning_units.title`, `level_code`, `publication_status`, dan `published_at` merupakan proyeksi metadata versi aktif agar PB-08 dapat membaca kontrak minimum tanpa join historis untuk setiap kartu; histori tetap berada pada `learning_unit_versions`.
4. Hanya satu versi berstatus `PUBLISHED` yang aktif per `learning_unit_id` pada satu waktu.
3. Satu `learning_unit_version` mempunyai satu atau banyak `learning_unit_version_contents`.
4. Setiap mapping content item merujuk tepat satu exact article version atau exact video version.
5. Satu unit dapat berupa article-only, video-only, atau gabungan article-video.
7. `education_article_versions` dan `education_video_versions` tetap menjadi source of truth untuk body, asset, sumber media, level metadata, dan status publikasi masing-masing.
8. Level unit didefinisikan pada `learning_unit_versions.level_code`; semua media version yang terhubung harus mempunyai level yang sama.
9. Topic learning unit diturunkan dari topic mapping versi artikel/video melalui `education_topics` PB-09; PB-11 tidak membuat tabel taxonomy/topik kedua.
10. PB-08 `learning_path_template_items.learning_unit_id` mengarah ke `learning_units.id`, sesuai kontrak awal DT-08. Tidak diperlukan tabel unit baru pada PB-08.
11. PB-12 menggunakan stable `learning_unit_id` sebagai dasar konsumsi kuota Level 2. Apabila artikel dan video berada pada satu unit, keduanya tidak boleh mengonsumsi kuota terpisah.
12. PB-14 menggunakan stable `learning_unit_id` untuk progress; penggunaan `learning_unit_version_id` sebagai snapshot histori ditetapkan pada DT-14.
13. PB-11 tidak mempunyai relasi ke tabel pembayaran/subscription untuk memutuskan akses Level 1.

## 7. Data Lifecycle dan Status

### 7.1. Lifecycle Learning Unit Induk

| Status | Makna | Akses pengguna |
|---|---|---|
| `DRAFT` | Record identitas unit sedang disusun. | Tidak ditampilkan. |
| `PUBLISHED` | Memiliki versi kurikulum published aktif. | Dapat diakses sesuai level dan access policy. Untuk Level 1: full access gratis unlimited. |
| `ARCHIVED` | Unit tidak lagi ditawarkan sebagai materi aktif. | Tidak tersedia untuk akses baru melalui katalog umum. |

### 7.2. Lifecycle Versi Kurikulum

| Status | Makna | Akses publik |
|---|---|---|
| `DRAFT` | Metadata/komposisi sedang disusun. | Tidak. |
| `IN_REVIEW` | Menunggu pemeriksaan reviewer. | Tidak; versi lama tetap aktif jika ada. |
| `APPROVED` | Disetujui tetapi belum dipublikasikan. | Belum. |
| `REJECTED` | Ditolak dan memerlukan revisi. | Tidak. |
| `PUBLISHED` | Menjadi versi aktif pengguna. | Ya jika unit dan semua media valid. |
| `SUPERSEDED` | Digantikan versi baru yang dipublikasikan. | Bukan versi aktif; dipertahankan untuk histori sesuai kebijakan. |

### 7.3. Lifecycle Mapping Content

1. Content Manager memilih exact versi artikel/video yang telah dipublikasikan di modul pemilik.
2. Service PB-11 menyimpan mapping beserta `content_type`, `display_order`, `content_role`, dan `is_required`.
3. Saat submit/review/publish, PB-11 memvalidasi existence, publication status, asset readiness video, dan level match.
4. Jika versi media direvisi, mapping baru harus menunjuk versi baru melalui versi kurikulum baru jika perubahan berdampak pada materi yang disajikan.
5. Mapping pada versi kurikulum published tidak diubah in-place.
7. Penghapusan fisik media version yang sudah dirujuk dilarang; lifecycle media dikelola PB-09/PB-10.

### 7.4. Lifecycle Access Level 1

1. Request membawa `learning_unit_id` atau slug.
2. Backend mengambil unit dan versi published aktif.
3. Sistem memastikan `level_code = LEVEL_1` serta content reference valid.
4. Sistem mengembalikan `FULL_ACCESS` tanpa memeriksa subscription/payment/quota.
5. Tidak ada ledger, counter, reset timestamp, atau user entitlement yang dibuat.
7. Selama unit tetap published, pengguna dapat mengakses dan mengulang tanpa batas.

## 8. Aturan Integritas dan Validasi Data

### 8.1. Validasi Identitas

- `unit_code` dan `slug` wajib unik.
- Unit yang pernah dipublikasikan atau direferensikan modul lain tidak dihapus secara fisik; gunakan archive.
- Owner/creator harus merujuk user valid yang mempunyai identitas di PB-02.

### 8.2. Validasi Versi

- Nomor versi harus positif, unik, dan meningkat per unit.
- Satu unit hanya boleh memiliki satu versi published aktif.
- Metadata published bersifat immutable.
- `LEVEL_1` adalah satu-satunya level yang dipublikasikan melalui PB-11. Master schema tetap mendukung `LEVEL_2`/`LEVEL_3` agar tidak perlu membuat tabel berbeda pada PB-12/PB-13.
- Published version wajib mempunyai satu atau lebih content items valid.

### 8.3. Validasi Komposisi Media

- Setiap row mapping harus mempunyai `content_type` ARTICLE atau VIDEO dan tepat satu FK media version.
- Exact article/video version harus ada dan tidak dihapus secara fisik.
- Artikel wajib `PUBLISHED`; video wajib `PUBLISHED` serta delivery siap/tervalidasi.
- Level versi media harus sama dengan level unit.
- Tidak boleh ada duplikasi referensi media dalam versi unit yang sama atau nomor urut ganda.
- Komposisi artikel+video tidak menimbulkan dua `learning_unit_id`; satu unit canonical menjadi acuan.
- Jika konten direuse dalam beberapa unit, kebijakan harus secara eksplisit menjamin konsumsi PB-12 tidak bisa digandakan.

### 8.4. Validasi Hak Akses Level 1

- Level 1 gratis dan unlimited sebagaimana BR-11.
- Tidak boleh ada pengecekan subscription, paid entitlement, credit, atau quota sebagai prasyarat Level 1.
- Tidak ada kuota unit, counter, reset window, atau rate cap bisnis untuk akses Level 1.
- Proteksi teknis terhadap abuse (misalnya rate limiting infrastruktur) tidak boleh diimplementasikan sebagai kuota pembelajaran yang mengurangi hak unlimited secara fungsional.
- Status archived/draft/unpublished tetap dapat menolak akses; gratis-unlimited tidak berarti konten yang belum dipublikasikan dapat dibuka.

### 8.5. Validasi Integrasi dan Progress

- PB-08 hanya mereferensikan `learning_units.id` stabil.
- PB-14 menjadi satu-satunya pemilik progress, resume, completion, quiz, dan assessment.
- Event ke PB-14 minimal mengandung event ID/idempotency key, user ID jika tersedia, learning unit ID, unit version ID, content version reference, event type, dan occurred_at sesuai kontrak PB-14.
- Kegagalan PB-14 tidak mengubah access decision Level 1.
- PB-09/PB-10 tetap memvalidasi body/playback access pada masing-masing API; PB-11 tidak boleh menyediakan bypass.

### 8.6. Validasi Audit dan Compliance

- Aksi editorial memerlukan RBAC PB-30.
- Publish/archive/version replacement wajib dapat ditelusuri di `audit_logs` PB-30.
- Jangan simpan token sesi, secret provider, password, OTP, signed media URL, atau personal financial raw data pada tabel PB-11.
- Source/disclaimer/sponsorship metadata tetap diambil dari PB-09/PB-10/PB-30 dan disajikan sesuai kebutuhan.

## 9. Kebutuhan Data yang Tidak Perlu Disimpan di PB-11

1. Password hash, OTP, session token, credential, API key, dan secret — PB-02/PB-03/secret manager.
2. Body artikel, media binary, thumbnail, subtitle, transkrip, manifest, signed URL, atau playback token — PB-09/PB-10/object storage/provider.
3. Duplicate topic master atau tag table — PB-09 `education_topics`.
4. User risk profile, risk score, readiness answer, atau asset allocation result — PB-05–PB-07.
5. Personalized learning path, matching condition, dan assignment — PB-08.
7. Quota/consumption Level 2, reset timer, atau subscriber Level 2 entitlement — PB-12/PB-15/PB-20.
8. Level 3 preview entitlement, credit, purchase, My Library, atau paid access ledger — PB-13/PB-16–PB-20.
9. Subscription package, order, payment, refund, payment method, VA/QRIS payload, dan e-wallet credential — PB-15–PB-20.
10. Learning progress, resume position, completion, quiz answer, assessment score, atau user learning history — PB-14.
11. FFS data, fund product, MI, APERD, RDN, portfolio, transaksi, atau instruksi investasi — modul terkait; sebagian merupakan out-of-scope OrcaPedia.
12. User-specific entitlement Level 1 atau access counter karena hak akses dihitung dari level/status publikasi.
13. Learning unit recommendation snapshot per pengguna; PB-08 memiliki assignment.

## 10. Index, Performance, dan Keamanan

### 10.1. Index yang Disarankan

- `learning_units`: unique (`unit_code`), unique (`slug`), index (`publication_status`, `published_at DESC`), index (`level_code`, `publication_status`), index (`owner_user_id`).
- `learning_unit_versions`: unique (`learning_unit_id`, `version_number`), partial unique satu `PUBLISHED` per `learning_unit_id`, index (`level_code`, `version_status`), index (`version_status`, `published_at DESC`), index (`learning_unit_id`, `version_number DESC`).
- `learning_unit_version_contents`: unique (`learning_unit_version_id`, `display_order`), unique per media version di dalam unit version, index (`article_version_id`), index (`video_version_id`), index (`learning_unit_version_id`, `display_order`).
- Query katalog utama memakai filter `level_code = LEVEL_1`, `version_status = PUBLISHED`, master status `PUBLISHED`, dan `archived_at IS NULL`.

### 10.2. Performance

- Ambil versi published aktif dan media mapping melalui query terstruktur/batched query; hindari N+1 query untuk setiap media.
- Metadata daftar unit dapat dicache dengan cache key yang memuat unit/version/publish status. Cache invalidation dilakukan saat publish/archive.
- Jangan cache body/asset content pada PB-11; PB-09/PB-10 menentukan cache/content delivery policy.
- Cache katalog tidak boleh mengembalikan versi draft/archived setelah status berubah.
- Topic filter diturunkan melalui mapping topic konten PB-09/PB-10 dan harus menggunakan index yang dimiliki modul tersebut.

### 10.3. Keamanan dan Privasi

- Akses publik/personal Level 1 dikontrol server-side; jangan mempercayai `level_code` yang dikirim client tanpa lookup database.
- Editorial API memerlukan session PB-03 dan permission PB-30.
- Validasi status publikasi dan media references dilakukan kembali pada detail/content retrieval untuk mencegah stale link.
- Jangan memasukkan body konten draft atau media private ke HTML/payload katalog.
- Akses anonim versus login-required harus menjadi policy eksplisit setelah keputusan PO; jangan mengaitkannya dengan subscription.
- Audit log tidak menyimpan data rahasia atau seluruh body artikel/media.
- Infrastruktur rate limiting untuk melindungi availability tidak boleh mengurangi hak unlimited sebagai business entitlement.

## 11. Dampak terhadap Database Terpusat dan Migration Plan

### 11.1. Ringkasan Entitas Baru

| Entitas | Keputusan | Keterangan |
|---|---|---|
| `learning_units` | Baru Phase 1 | Master canonical ID yang dipakai PB-08/PB-11–PB-14. |
| `learning_unit_versions` | Baru Phase 1 | Versi kurikulum, level code, metadata, review, dan publication. |
| `learning_unit_version_contents` | Baru Phase 1 | Mapping exact article/video versions dari PB-09/PB-10. |

### 11.2. Perubahan pada Entitas Existing

| Entitas existing | Perubahan | Alasan |
|---|---|---|
| `users` PB-02 | Tidak ada perubahan wajib; hanya FK actor/owner/editorial. | Satu identity source. |
| `education_topics` PB-09 | Tidak membuat perubahan/tabel master baru; topic unit diturunkan melalui content mapping. | Hindari duplicate taxonomy. |
| `education_article_versions` PB-09 | Direferensikan oleh `article_version_id`; level/published status divalidasi. | Article body/version tetap milik PB-09. |
| `education_video_versions` PB-10 | Direferensikan oleh `video_version_id`; level/status/asset readiness divalidasi. | Video/stream tetap milik PB-10. |
| `learning_path_template_items` PB-08 | Pastikan FK `learning_unit_id` mengarah ke `learning_units.id` PB-11; jika PB-08 migration telah dibuat tanpa FK, tambahkan FK migration forward-only. | Menetapkan kontrak yang selama ini ditandai pending di DT-08. |
| `learning_path_templates`/assignments PB-08 | Tidak ada perubahan wajib. | Tetap owner personalisasi. |
| Progress/assessment PB-14 | Belum dibuat oleh PB-11; DT-14 harus menggunakan canonical `learning_units.id` dan dapat menyimpan version snapshot sesuai keputusan. | Single source of truth. |
| Quota Level 2 PB-12 | Tidak ada tabel pada PB-11; PB-12 memakai `learning_unit_id` sebagai unit consumption. | Mencegah artikel dan video satu unit dihitung terpisah. |
| RBAC/audit PB-30 | Seed permission kurikulum bila belum ada; gunakan `audit_logs` yang sama. | Admin governance terpusat. |

### 11.3. Urutan Migration yang Disarankan

1. Pastikan migrasi users PB-02, session PB-03, RBAC/audit PB-30, taxonomy/content PB-09/PB-10 tersedia atau disusun dalam urutan dependency yang benar.
2. Buat `learning_units` dengan unique `unit_code`/`slug`, proyeksi `title`/`level_code`/`publication_status`/`published_at` untuk kontrak PB-08, owner, dan timestamps. `current_published_version_id` dapat ditambahkan setelah tabel versi tersedia.
3. Buat `learning_unit_versions` dengan FK ke master, unique version number, valid level/status code, dan partial unique published active version.
4. Tambahkan FK `learning_units.current_published_version_id -> learning_unit_versions.id` melalui migration setelah kedua tabel tersedia; validasi bahwa versi yang ditunjuk milik unit yang sama.
5. Buat `learning_unit_version_contents` dengan FK ke learning unit version serta article/video version PB-09/PB-10, check content type/FK, unique order, dan index.
6. Tambahkan/validasi FK `learning_path_template_items.learning_unit_id -> learning_units.id` dari PB-08. Bila migration PB-08 sudah diterapkan sebelum master tabel ada, gunakan migration tambahan yang forward-only; jangan mengedit migration yang sudah berjalan.
7. Finalisasi permission editorial seperti `CURRICULUM_READ`, `CURRICULUM_CREATE`, `CURRICULUM_UPDATE`, `CURRICULUM_SUBMIT`, `CURRICULUM_REVIEW`, `CURRICULUM_PUBLISH`, dan `CURRICULUM_ARCHIVE` melalui RBAC PB-30. Kode permission adalah rekomendasi dan harus disetujui.
8. Implementasikan validation service yang memeriksa status article/video version, asset readiness, level match, minimal content item, dan version concurrency.
9. Seed/konfigurasi kurikulum Level 1 awal berdasarkan daftar materi PRD §5.4.A setelah Product Owner/domain reviewer menyetujui pembagian learning unit dan media mapping.
10. Integrasikan endpoint access decision Level 1: hanya published + LEVEL_1 yang menghasilkan `FULL_ACCESS`; tidak ada subscription/quota/credit check.
11. Integrasikan media retrieval ke PB-09/PB-10 dan event aktivitas ke PB-14 saat kontrak PB-14 tersedia.
12. Validasi FK, unique constraints, partial unique index, check constraint, migration up/down, concurrency publish, cache invalidation, dan regression ke PB-08/PB-09/PB-10.
13. Rilis production hanya setelah policy akses anonim Level 1 dan review/compliance control diputuskan.

### 11.4. Catatan Central Schema / Prisma

- Seluruh tabel berada pada satu `db/schema.prisma`; jangan membuat schema database per fitur.
- Nama model Prisma disarankan `LearningUnit`, `LearningUnitVersion`, dan `LearningUnitVersionContent`.
- Gunakan relation ke model `User`, `EducationArticleVersion`, dan `EducationVideoVersion` yang sudah dimiliki modul lain; jangan mendefinisikan ulang model identik.
- Field `articleVersionId` dan `videoVersionId` nullable dan menggunakan check constraint SQL untuk memastikan tepat satu relasi terisi sesuai `contentType`.
- Partial unique index untuk satu versi `PUBLISHED` aktif per learning unit dapat memerlukan SQL migration manual. Pastikan migration tersebut tetap version-controlled dan jangan mengedit migration yang telah diterapkan.
- JSON/JSONB `learningObjectives` harus divalidasi di application layer dengan schema yang konsisten; tidak boleh menyimpan HTML/script bebas.
- `learning_unit_version_contents` menyimpan foreign key/reference saja; media binary dan body konten tetap di storage/provider/modul asal.
- PB-08 harus mengacu pada PK `LearningUnit.id` yang sama; jangan membuat model `CourseUnit` atau `FoundationUnit` terpisah dengan makna identik.

## 12. Asumsi dan Keputusan yang Belum Ditetapkan

### 12.1. Asumsi

1. `learning_units` adalah canonical master lintas Level 1–3 dan dibangun di PB-11 karena menjadi dependensi paling awal.
2. `learning_units` memuat proyeksi `title`, `level_code`, `publication_status`, dan `published_at` sesuai kontrak minimum PB-08; metadata historis lengkap tetap disimpan pada `learning_unit_versions`.
3. `learning_unit_versions` membedakan identitas stabil dengan snapshot kurikulum yang immutable setelah published.
4. `learning_unit_version_contents` menghubungkan exact version media agar perubahan artikel/video tidak diam-diam mengubah kurikulum lama.
5. Satu unit dapat memiliki artikel, video, atau kombinasi; satu unit ID menjadi pengenal untuk grouping dan konsumsi kuota masa depan.
6. `level_code` berada pada versi kurikulum dan harus konsisten dengan semua media version yang direferensikan.
7. Topik unit diturunkan dari mapping konten ke `education_topics` PB-09; PB-11 tidak membuat taxonomy baru.
8. Level 1 `FULL_ACCESS` ditentukan dari status publikasi dan `LEVEL_1`; tidak ada entitlement per user atau quota ledger.
9. Akses anonim/non-anonim harus diputuskan PO; entitlement free/unlimited tetap tidak bergantung subscription.
10. Media version dan learning unit version yang pernah dipakai tidak dihapus fisik; gunakan versioning/archive.
11. PB-12/PB-13 menggunakan tiga tabel canonical yang sama untuk Level 2/3 tanpa membuat master duplikat.

### 12.2. Keputusan Wajib Product Owner/Domain Reviewer/Arsitek

1. Akses anonim Level 1 versus login-required; PRD menyebut seluruh pengguna tetapi definisi Visitor hanya menegaskan akses landing page. Putuskan sebelum produksi.
2. Struktur kurikulum awal dan pembagian topik PRD menjadi learning unit terpisah.
3. Aturan reuse satu content version pada beberapa learning unit aktif; rekomendasi awal: batasi satu mapping aktif untuk mencegah quota duplication di PB-12.
4. Apakah `learning_objectives` cukup disimpan sebagai JSON atau perlu tabel terpisah bila perlu multibahasa/versi terstruktur.
5. Reviewer independen/four-eyes control untuk kurikulum Level 1.
6. Cara menetapkan `estimated_duration_minutes`: manual, akumulasi durasi media, atau tidak ditampilkan bila belum tersedia.
7. Partial availability: jika salah satu media di unit combined unavailable, apakah unit tetap dapat diakses dengan media yang tersedia atau unit ditarik sementara.
8. PB-14 event contract dan apakah progress mencatat stable unit ID saja atau juga versi unit/media.
9. Kebijakan retensi historical curriculum versions dan archive.
10. Permission code final untuk editorial learning unit dan relasi audit PB-30.

### 12.3. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Master learning unit ganda di PB-08/PB-11/PB-12/PB-13 | Path, quota, progress mengarah pada ID yang berbeda | Tetapkan satu `learning_units` canonical pada PB-11 dan gunakan FK yang sama. |
| Artikel-video satu topik memiliki dua ID unit | Kuota Level 2 berpotensi dihitung dua kali | Mapping keduanya ke satu `learning_unit_version_id`; quota menggunakan stable unit ID. |
| Level unit tidak sama dengan media | Access policy tidak sesuai | Validasi level sebelum approval/publish dan saat content retrieval. |
| Revisi media mengubah isi unit historis | Histori/progress tidak dapat ditelusuri | Simpan exact content version IDs dan versioning unit. |
| Akses Level 1 tergantung payment/subscription service | Materi gratis terblokir | Rule Level 1 tidak memanggil paid entitlement. |
| Konten tak diterbitkan terekspos | Risiko editorial/compliance | Server-side publish check di PB-11 dan ulangi validasi PB-09/PB-10. |
| Progress disimpan di beberapa modul | Konflik status/resume/completion | Hanya PB-14 yang menyimpan progress. |
| Kebijakan akses anonim belum jelas | Inconsistent route/access behavior | PO menetapkan policy; pisahkan login requirement dari no-cost entitlement. |

## 13. Referensi dan Traceability

| Referensi | Bagian relevan |
|---|---|
| Master Product Backlog PB-11 | User Story akses gratis unlimited semua materi artikel/video Level 1. |
| PRD §5.4.A | Materi Foundation dan aturan 100% Free. |
| PRD §5.4 — Prinsip penyajian konten | Article/video dapat dikelompokkan menjadi satu learning unit. |
| PRD §6 / PB-11 | Penyediaan seluruh materi Foundation secara gratis unlimited. |
| PRD §7.3 / BR-11 | Akses seluruh Level 1 tanpa batas. |
| PRD §7.3 / BR-19–BR-20 | Progress tersimpan oleh akun serta satu unit artikel-video. |
| PB-08 DT-08 §5.3/§6 | `learning_path_template_items.learning_unit_id` menunggu canonical master PB-11–PB-13. |
| PB-09 DT-09 §3/§5/§6 | Artikel dan taxonomy dikelola PB-09; `learning_units` tidak dibuat di PB-09. |
| PB-10 DT-10 §3/§5/§6 | Video dan media delivery dikelola PB-10; `learning_units` tidak dibuat di PB-10. |
| PB-14 | Progress, resume, completion, quiz, dan assessment. |
| PB-30 | RBAC, audit log, policy, dan compliance. |

## 14. Catatan untuk Role Terkait

### Backend Developer

- Sediakan satu canonical curriculum service yang dapat dipakai PB-11/PB-12/PB-13.
- Implementasikan Level 1 access decision berdasarkan `LEVEL_1` + publication validity tanpa dependency ke payment/subscription service.
- Lakukan revalidation pada article/video version melalui PB-09/PB-10 sebelum menyajikan media.
- Gunakan idempotency untuk event ke PB-14; jangan menyimpan progress lokal.

### Database Developer

- Implementasikan tiga tabel canonical pada central `db/schema.prisma`.
- Pertahankan field minimum PB-08 pada `LearningUnit`: `id`, `unitCode`, `title`, `levelCode`, `publicationStatus`, `publishedAt`, dan `updatedAt`; proyeksi title/level/published pointer harus diperbarui atomik saat publish.
- Tambahkan FK `currentPublishedVersionId` ke `LearningUnitVersion` dan FK PB-08 ke `LearningUnit.id` setelah master/versi tersedia.
- Terapkan unique version, display order, content type check, and partial unique active version.
- Pertahankan foreign key exact content version; jangan menyalin media metadata atau membuat unit duplikat.

### Frontend Developer

- Render katalog dan detail unit berdasarkan response PB-11.
- Jangan hardcode Level 1 list atau paywall/kuota pada komponen UI.
- Gunakan `display_order` dan `content_role`; render media dari PB-09/PB-10.
- Tampilkan availability/error per item dan jangan membuat status completion sendiri.

### QA / Tester

- Buat test matrix akses Level 1 untuk berbagai paket termasuk expired subscription.
- Pastikan tidak ada paid entitlement/quota check, purchase prompt, countdown, ataupun counter.
- Uji article-only/video-only/combined, exact version mapping, mismatch level, publish/archive, concurrency, serta PB-08/PB-14 outage.
- Uji bahwa PB-11 tidak menulis user progress/entitlement/quota.

### Product Owner / Domain Reviewer / Compliance

- Setujui materi/urutan kurikulum Level 1, mapping ke artikel/video, dan kebijakan visitor.
- Pastikan semua materi memiliki owner/reviewer, sumber saat diperlukan, disclaimer, disclosure, serta tidak memuat janji hasil investasi.
