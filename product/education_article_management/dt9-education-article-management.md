# DT-09: Database Requirement — Education Article Management

## 1. Identitas Dokumentasi

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-09 |
| ID Product Backlog | PB-09 |
| ID User Story | US-09 |
| ID User Flow | UF-09 |
| Nama fitur | Education Article Management |
| Urutan prioritas | 10 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 |
| Keputusan kebutuhan database | Perlu |
| Database utama | Central relational database / schema terpusat OrcaPedia |
| Sumber utama | PRD OrcaPedia v1.0; Master Product Backlog 30 PB; DT-08; DT-30; US-09; UF-09 |

## 2. Tujuan Dokumentasi

Dokumen ini menjelaskan kebutuhan penyimpanan data PB-09 untuk katalog artikel edukasi, versi artikel, taxonomy topik, sumber eksternal, serta metadata editorial. Tujuannya menjaga agar artikel yang ditampilkan selalu menggunakan versi publikasi yang sah, dapat ditelusuri sumber dan review-nya, serta terintegrasi dengan level pembelajaran dan hak akses tanpa menduplikasi data yang dimiliki PB lain.

PB-09 menjadi source of truth untuk data artikel dan versi editorialnya. PB-09 bukan source of truth untuk user/session, profil risiko, learning path, canonical learning unit, video, learning progress, kuota, subscription, entitlement, payment, RBAC, atau audit log.

## 3. Keputusan Kebutuhan Database

### 3.1. Keputusan: Perlu

PB-09 perlu database karena sistem harus menyimpan dan mengelola:

1. Identitas setiap artikel edukasi dan slug halaman detail.
2. Versi artikel dan body/isi artikel yang sedang disusun, direview, disetujui, dipublikasikan, atau diganti.
3. Klasifikasi level pembelajaran untuk pengelompokan katalog.
4. Taxonomy topik yang digunakan bersama artikel dan video.
5. Relasi antara versi artikel dan topik yang terkait.
6. Referensi sumber eksternal yang menjadi dasar artikel.
7. Metadata owner, author, reviewer, status publikasi, tanggal publikasi/pembaruan, dan metadata disclosure.
8. Histori versi yang diperlukan untuk audit editorial dan menjaga agar draft baru tidak langsung menggantikan versi publik.

### 3.2. Entitas Baru Milik PB-09

| Entitas | Status | Fungsi |
|---|---|---|
| `education_articles` | Baru | Identitas stabil artikel, slug, owner, dan status artikel induk. |
| `education_article_versions` | Baru | Snapshot versi editorial: judul, ringkasan, body, level, reviewer, status review/publikasi, dan metadata per versi. |
| `education_topics` | Baru; reusable | Master topik edukasi yang digunakan PB-09 dan dapat digunakan kembali PB-10. |
| `education_article_version_topics` | Baru | Relasi many-to-many antara versi artikel dan topik. |
| `education_article_sources` | Baru | Referensi sumber eksternal per versi artikel. |

### 3.3. Entitas yang Digunakan Kembali

| Entitas/Domain | Source of Truth | Pemakaian oleh PB-09 |
|---|---|---|
| `users` | PB-02 | FK untuk owner, author, reviewer, dan actor petugas. |
| `user_sessions` | PB-03 | Validasi sesi melalui authentication service; token tidak disimpan ulang oleh PB-09. |
| `admin_roles`, `admin_permissions`, `admin_user_roles`, `admin_role_permissions` | PB-30 | Otorisasi aksi editorial melalui RBAC service. |
| `audit_logs` | PB-30 | Audit create/update/review/publish/archive; tidak dibuat tabel audit baru. |
| `learning_path_templates`, `learning_path_template_items`, `user_learning_path_assignments` | PB-08 | Sinyal relevansi artikel melalui relasi canonical learning unit. |
| `learning_units` | PB-11–PB-13 (canonical curriculum entity) | Referensi kurikulum untuk artikel; PB-09 tidak membuat tabel learning unit. |
| `user_consents` dan `policy_document_versions` | PB-02/PB-04/PB-30 | Referensi kebijakan/disclaimer jika perlu ditampilkan; histori consent bukan milik PB-09. |
| Entitlement/kuota Level 2 | PB-12 serta service paket/subscription terkait | Access decision dan consumption sesuai canonical learning unit. |
| Entitlement Level 3 | PB-13/PB-16–PB-20 | Validasi preview/full access; PB-09 tidak mengelola entitlement. |
| Learning progress | PB-14 | Menerima event aktivitas; tidak membuat tabel progres atau completion. |
| Video content | PB-10 | Tidak membuat data video; taxonomy `education_topics` dapat digunakan bersama. |
| Sponsorship disclosure | PB-30 (B2B Phase 3) | Menyimpan external reference ke disclosure yang disetujui; detail disclosure tetap dimiliki PB-30. |

### 3.4. Data yang Tidak Dibuat Ulang oleh PB-09

1. `users`, `user_sessions`, user consent, profil risiko, dan financial readiness.
2. `learning_units` atau tabel duplikat untuk learning path.
3. Tabel video, video playback, subtitle, atau posisi pemutaran milik PB-10.
4. Tabel kuota, subscription, entitlement, pembelian satuan, order, dan payment.
5. Tabel learning progress, quiz, assessment, atau completion milik PB-14.
6. Tabel `admin_roles`, `admin_permissions`, atau `audit_logs` milik PB-30.
7. Tabel sponsor/program B2B; PB-09 hanya menyimpan referensi disclosure yang telah divalidasi.
8. Tabel user-specific recommendation atau personal profile score baru.

## 4. Data yang Dibutuhkan Fitur

### 4.1. Data Identitas Artikel

- Article ID (UUID), article code unik, slug unik.
- Owner/pemilik artikel dan pembuat record.
- Status artikel induk (`DRAFT`, `PUBLISHED`, `ARCHIVED`).
- Waktu dibuat, diperbarui, publikasi terakhir, dan pengarsipan.

### 4.2. Data Versi Artikel

- Version ID, article ID, version number.
- Judul, ringkasan/excerpt, body content, format body.
- Klasifikasi level `LEVEL_1`, `LEVEL_2`, `LEVEL_3`.
- Estimasi waktu baca bila tersedia.
- Cover image/media storage reference bila digunakan.
- Status versi (`DRAFT`, `IN_REVIEW`, `APPROVED`, `REJECTED`, `PUBLISHED`, `SUPERSEDED`).
- Author, reviewer, catatan review, waktu submit/review/publish, waktu perubahan.
- Flag sponsorship dan referensi disclosure PB-30 bila relevan.

### 4.3. Data Topik dan Relasi

- Topic ID, kode, nama, slug, deskripsi, status, urutan tampil.
- Relasi versi artikel terhadap satu atau lebih topik.
- Penanda topik utama dan urutan tampil.

### 4.4. Data Sumber Eksternal

- Judul/nama sumber, penerbit/pemilik sumber, URL, jenis sumber.
- Tanggal publikasi sumber jika tersedia.
- Waktu sumber diakses/diperiksa.
- Catatan kutipan/referensi dan urutan penampilan.

### 4.5. Data yang Dibaca dari Modul Lain

| Data | Source | Keterangan |
|---|---|---|
| Identitas/sesi pengguna | PB-02/PB-03 | Untuk akses personal; tidak diduplikasi. |
| Profil risiko/readiness | PB-06/PB-07 melalui PB-08 | PB-09 tidak mengakses jawaban mentah atau mengalkulasi ulang. |
| Learning path assignment | PB-08 | Mengidentifikasi artikel relevan melalui canonical learning unit. |
| Level/learning unit | PB-11–PB-13 | Source of truth kurikulum dan relasi learning unit-content. |
| Quota Level 2 | PB-12 | Access decision; tidak disimpan sebagai counter lokal PB-09. |
| Entitlement Level 3 | PB-13/PB-16–PB-20 | Access decision; tidak disimpan sebagai hak akses lokal PB-09. |
| Audit | PB-30 | Append-only centralized audit log. |
| Disclosure sponsorship | PB-30 | Referensi dan status disclosure; bukan master disclosure lokal. |

## 5. Entitas/Tabel Database

### 5.1. Tabel `education_articles` — Baru

Menyimpan identitas stabil artikel dan status artikel induk. Isi artikel disimpan pada tabel versi agar revisi yang sedang dikerjakan tidak menimpa versi publikasi.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID artikel. |
| `article_code` | VARCHAR(80) | UNIQUE | Ya | Kode artikel stabil dan unik. |
| `slug` | VARCHAR(220) | UNIQUE | Ya | URL-friendly identifier untuk halaman detail. Simpan lowercase dan format slug tervalidasi. |
| `owner_user_id` | UUID | FK `users.id` | Ya | Pemilik/penanggung jawab konten sesuai BR-49. Harus mempunyai role/permission editorial yang valid. |
| `publication_status` | VARCHAR(20) | — | Ya | `DRAFT`, `PUBLISHED`, `ARCHIVED`. `IN_REVIEW` dikelola pada versi; artikel published dapat tetap tayang ketika draft revisi sedang direview. |
| `created_by_user_id` | UUID | FK `users.id` | Ya | Actor pembuat record artikel. |
| `last_published_at` | TIMESTAMP | — | Tidak | Waktu publikasi versi terbaru yang berhasil. |
| `archived_at` | TIMESTAMP | — | Tidak | Waktu artikel diarsipkan. |
| `created_at` | TIMESTAMP | — | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu record terakhir diperbarui. |

**Constraint dan index:**

- `article_code` dan `slug` unik secara case-insensitive sesuai kemampuan DB/collation.
- `publication_status` hanya menerima nilai yang ditetapkan.
- `publication_status = 'PUBLISHED'` mensyaratkan minimal satu versi artikel berstatus `PUBLISHED`.
- `publication_status = 'ARCHIVED'` mensyaratkan `archived_at` terisi.
- Index (`publication_status`, `last_published_at DESC`) untuk katalog.
- Index pada `owner_user_id` untuk tampilan editorial.
- Gunakan `ON DELETE RESTRICT` terhadap user owner/creator; record historis tidak dihapus hanya karena user nonaktif.

### 5.2. Tabel `education_article_versions` — Baru

Menyimpan konten aktual dan histori revisi. Setiap perubahan material terhadap artikel yang telah dipublikasikan menghasilkan versi baru. Versi yang sudah dipublikasikan tidak boleh diubah in-place.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID versi artikel. |
| `article_id` | UUID | FK `education_articles.id` | Ya | Artikel induk. |
| `version_number` | INTEGER | — | Ya | Nomor versi positif dan berurutan per artikel. |
| `title` | VARCHAR(250) | — | Ya | Judul artikel untuk versi ini. |
| `excerpt` | VARCHAR(600) | — | Ya | Ringkasan untuk kartu/katalog dan preview sesuai kebijakan. |
| `body_format` | VARCHAR(20) | — | Ya | `MARKDOWN` atau `RICH_TEXT_JSON`; format final mengikuti editor yang disepakati. |
| `body_content` | TEXT | — | Ya | Konten artikel versi ini; dirender melalui sanitizer. Untuk format JSON, payload disimpan dalam representasi terstruktur yang tervalidasi. |
| `preview_content` | TEXT | — | Tidak | Potongan preview yang secara eksplisit disetujui untuk Level 3; bukan pengganti body. |
| `education_level_code` | VARCHAR(20) | — | Ya | `LEVEL_1`, `LEVEL_2`, atau `LEVEL_3`; metadata klasifikasi editorial, bukan keputusan entitlement. |
| `estimated_read_minutes` | SMALLINT | — | Tidak | Estimasi waktu baca positif; pedoman PRD 3–5 menit bukan batas wajib. |
| `cover_media_storage_key` | VARCHAR(500) | — | Tidak | Referensi file pada object storage; bukan binary image di database. |
| `version_status` | VARCHAR(20) | — | Ya | `DRAFT`, `IN_REVIEW`, `APPROVED`, `REJECTED`, `PUBLISHED`, `SUPERSEDED`. |
| `author_user_id` | UUID | FK `users.id` | Ya | Pembuat versi/konten. |
| `reviewed_by_user_id` | UUID | FK `users.id` | Tidak | Reviewer yang memutuskan review. |
| `review_notes` | VARCHAR(2000) | — | Tidak | Catatan revisi/penolakan/approval sesuai kebijakan. |
| `submitted_at` | TIMESTAMP | — | Tidak | Waktu versi diajukan ke review. |
| `reviewed_at` | TIMESTAMP | — | Tidak | Waktu review dilakukan. |
| `published_at` | TIMESTAMP | — | Tidak | Waktu versi dipublikasikan. |
| `is_sponsored` | BOOLEAN | — | Ya | Default `FALSE`; true hanya jika ada sponsorship yang harus diungkapkan. |
| `sponsor_disclosure_reference` | VARCHAR(160) | External reference PB-30 | Tidak | Referensi disclosure approved/published yang dimiliki PB-30; bukan FK lokal pada fase awal. Wajib jika `is_sponsored = TRUE`. |
| `created_at` | TIMESTAMP | — | Ya | Waktu versi dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu versi draft terakhir diperbarui. |

**Constraint dan index:**

- Unique (`article_id`, `version_number`).
- `version_number > 0`; `estimated_read_minutes IS NULL OR estimated_read_minutes > 0`.
- `education_level_code` hanya menerima `LEVEL_1`, `LEVEL_2`, `LEVEL_3`.
- `version_status` hanya menerima status yang ditetapkan.
- Status `IN_REVIEW` mensyaratkan `submitted_at` dan metadata minimum terpenuhi.
- Status `APPROVED`/`REJECTED` mensyaratkan `reviewed_by_user_id` dan `reviewed_at` terisi.
- Status `PUBLISHED` mensyaratkan `published_at` terisi dan versi telah approved.
- Partial unique index untuk satu versi berstatus `PUBLISHED` per `article_id` pada satu waktu.
- `is_sponsored = TRUE` mensyaratkan `sponsor_disclosure_reference` terisi dan dapat diverifikasi oleh PB-30 sebelum publikasi.
- Versi `PUBLISHED` dan `SUPERSEDED` bersifat immutable; koreksi menghasilkan versi baru.
- FK `article_id`, `author_user_id`, dan `reviewed_by_user_id` menggunakan `ON DELETE RESTRICT`.
- Index (`article_id`, `version_number DESC`), (`version_status`, `submitted_at`), (`education_level_code`, `version_status`), serta (`published_at DESC`).

### 5.3. Tabel `education_topics` — Baru dan Reusable untuk PB-10

Menyimpan master topik edukasi bersama. PB-09 membuat master awal; PB-10 menggunakan kembali taxonomy yang sama agar kategori artikel dan video tidak berkembang menjadi dua kamus yang berbeda.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID topik. |
| `topic_code` | VARCHAR(80) | UNIQUE | Ya | Kode topik stabil. |
| `topic_name` | VARCHAR(160) | — | Ya | Nama topik yang ditampilkan. |
| `slug` | VARCHAR(180) | UNIQUE | Ya | Slug topik untuk navigasi. |
| `description` | VARCHAR(600) | — | Tidak | Deskripsi ringkas topik. |
| `topic_status` | VARCHAR(20) | — | Ya | `ACTIVE`, `INACTIVE`, `ARCHIVED`. |
| `display_order` | INTEGER | — | Ya | Urutan tampilan non-negatif. |
| `created_by_user_id` | UUID | FK `users.id` | Tidak | Petugas pembuat jika tersedia. |
| `created_at` | TIMESTAMP | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu diperbarui. |

**Constraint dan index:**

- `topic_code` dan `slug` unik.
- Nama topic tidak boleh kosong; `display_order >= 0`.
- Topic `INACTIVE`/`ARCHIVED` tidak dapat dipilih untuk versi artikel baru, tetapi relasi versi historis dipertahankan.
- Index (`topic_status`, `display_order`, `topic_name`).
- Data taxonomy tidak dihapus fisik bila telah dipakai oleh versi artikel/video.

### 5.4. Tabel `education_article_version_topics` — Baru

Tabel junction untuk relasi many-to-many antara versi artikel dan topik.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `article_version_id` | UUID | PK/FK `education_article_versions.id` | Ya | Versi artikel yang terkait. Menjadi bagian composite primary key. |
| `topic_id` | UUID | PK/FK `education_topics.id` | Ya | Topik terkait. Menjadi bagian composite primary key. |
| `is_primary` | BOOLEAN | — | Ya | Menandai satu topik utama pada versi artikel. |
| `display_order` | SMALLINT | — | Ya | Urutan topik pada detail/kartu. |
| `created_at` | TIMESTAMP | — | Ya | Waktu relasi dibuat. |

**Constraint dan index:**

- Composite PK (`article_version_id`, `topic_id`) mencegah relasi duplikat.
- Maksimal satu topik utama per versi artikel (partial unique index/constraint sesuai DB).
- `display_order >= 0`.
- Index (`topic_id`, `article_version_id`) untuk filter katalog per topik.
- FK menggunakan `ON DELETE RESTRICT`; relasi historis tidak hilang saat topik dinonaktifkan.

### 5.5. Tabel `education_article_sources` — Baru

Menyimpan referensi eksternal untuk setiap versi artikel. Referensi harus terikat ke versi yang menggunakan sumber tersebut sehingga sumber historis tidak berubah ketika artikel diperbarui.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID referensi sumber. |
| `article_version_id` | UUID | FK `education_article_versions.id` | Ya | Versi artikel yang menggunakan sumber. |
| `source_type` | VARCHAR(30) | — | Ya | Misalnya `REGULATOR`, `OFFICIAL_DOCUMENT`, `DATA_PROVIDER`, `RESEARCH`, `NEWS`, `OTHER`; daftar final disahkan PO. |
| `source_title` | VARCHAR(250) | — | Ya | Judul/nama dokumen atau halaman sumber. |
| `publisher_name` | VARCHAR(180) | — | Tidak | Penerbit/organisasi pemilik sumber. |
| `source_url` | VARCHAR(1500) | — | Tidak | URL referensi; dapat null bila sumber merupakan dokumen internal/berkas yang direferensikan melalui storage. |
| `source_storage_reference` | VARCHAR(500) | — | Tidak | Storage reference internal untuk dokumen yang tidak memiliki URL publik. |
| `source_published_at` | TIMESTAMP | — | Tidak | Tanggal publikasi sumber apabila diketahui. |
| `accessed_at` | TIMESTAMP | — | Tidak | Waktu sumber diakses/diperiksa. |
| `citation_note` | VARCHAR(1000) | — | Tidak | Catatan singkat konteks kutipan/rujukan. |
| `display_order` | SMALLINT | — | Ya | Urutan tampilan referensi. |
| `created_at` | TIMESTAMP | — | Ya | Waktu referensi dibuat. |

**Constraint dan index:**

- Setidaknya salah satu dari `source_url` atau `source_storage_reference` harus terisi.
- `source_url` harus menggunakan skema protokol yang diizinkan (misalnya HTTPS) melalui validasi aplikasi.
- `display_order >= 0`.
- Index (`article_version_id`, `display_order`).
- FK `article_version_id` menggunakan `ON DELETE RESTRICT` untuk mempertahankan histori sumber.

## 6. Relasi Antarentitas

```text
users (PB-02)
  |--< education_articles.owner_user_id
  |--< education_articles.created_by_user_id
  |--< education_article_versions.author_user_id
  |--< education_article_versions.reviewed_by_user_id
  |--< education_topics.created_by_user_id

education_articles
  |--< education_article_versions
          |--< education_article_version_topics >-- education_topics
          |--< education_article_sources
          |
          └── article content version rendered to users

education_topics (shared education taxonomy)
  ├── article-topic mapping (PB-09)
  └── video-topic mapping (PB-10; reuse topic master)

Canonical curriculum / learning access (PB-11–PB-13)
  └── learning_units
         └── article-video content mapping
                ├── education_articles (PB-09)
                └── video content (PB-10)

PB-08 learning_path_template_items.learning_unit_id
  └──> canonical learning_units
         └── related article references from curriculum mapping

PB-09 access decision --> PB-11/PB-12/PB-13 entitlement services
PB-09 activity event --> PB-14 learning progress
PB-09 audit/disclosure --> PB-30 audit_logs / disclosure service
```

### 6.1. Penjelasan Relasi

1. Satu artikel induk (`education_articles`) dapat memiliki banyak versi.
2. Setiap versi artikel mempunyai satu nomor versi yang unik dalam artikel tersebut.
3. Satu versi artikel dapat memiliki banyak topik melalui `education_article_version_topics`; satu topik dapat dipakai oleh banyak versi artikel.
4. Satu versi artikel dapat mempunyai banyak referensi sumber eksternal.
5. Owner melekat pada artikel induk; author dan reviewer melekat pada versi agar histori tanggung jawab editorial dapat ditelusuri.
6. Versi publikasi aktif adalah satu versi berstatus `PUBLISHED` per artikel. Versi sebelumnya berubah menjadi `SUPERSEDED` setelah versi baru berhasil dipublikasikan.
7. Taxonomy `education_topics` dirancang untuk digunakan kembali oleh PB-10. PB-10 tidak membuat master topik sendiri.
8. `education_level_code` pada versi adalah klasifikasi untuk katalog. Saat versi artikel dipetakan ke canonical learning unit PB-11–PB-13, level harus konsisten dengan `learning_units.level_code`.
9. Relasi artikel/video ke canonical learning unit dimiliki domain kurikulum PB-11–PB-13. PB-09 tidak membuat tabel learning unit atau mapping kurikulum paralel.
10. PB-08 mengambil relevansi melalui learning path dan canonical learning unit; tidak ada tabel rekomendasi per user di PB-09.
11. PB-12/PB-13 memeriksa hak akses; PB-09 hanya mengirim response body yang sesuai access decision.
12. PB-14 menyimpan progres/assessment; PB-09 tidak mempunyai relasi langsung ke tabel progress.
13. PB-30 menyimpan audit dan disclosure sponsor; PB-09 hanya mengirim event dan menyimpan external disclosure reference pada versi jika dibutuhkan.

## 7. Data yang Tidak Boleh Disimpan oleh PB-09

1. Password, password hash, OTP plaintext, session token, API secret, private key, payment credential, atau credential bank/e-wallet.
2. Jawaban mentah kuesioner risiko, hasil scoring duplikat, dan detail financial readiness pengguna.
3. User-specific learning path assignment, progress, assessment score, atau completion state.
4. Kuota Level 2, kredit Level 3, status subscription, payment status, atau purchased entitlement sebagai data source of truth.
5. Data video, subtitle, playback position, atau video processing yang dimiliki PB-10.
6. Master canonical learning unit yang dimiliki PB-11–PB-13.
7. Audit log lokal terpisah dari PB-30.
8. Snapshot penuh profil pribadi pada metadata artikel atau audit log.
9. Binary file besar di relational database jika file dapat disimpan di object storage. Database hanya menyimpan storage key/reference dan metadata.
10. Disclosure sponsorship lengkap sebagai salinan yang tidak disinkronkan; PB-30 tetap pemilik disclosure.

## 8. Business Constraints dan Validasi Data

### 8.1. Validasi Artikel Induk

- `article_code` dan `slug` wajib unik.
- Article owner dan creator harus merujuk ke user internal yang valid dan mempunyai permission sesuai.
- Artikel induk `ARCHIVED` tidak muncul pada katalog publik.
- Article `PUBLISHED` harus mempunyai tepat satu versi publikasi aktif.
- Pengarsipan mengubah status, bukan menghapus record secara fisik.

### 8.2. Validasi Versi Artikel

- Versi artikel bertambah secara monoton per article ID.
- Draft dapat diperbarui; versi `PUBLISHED`/`SUPERSEDED` tidak dapat diubah in-place.
- Status transisi mengikuti workflow: `DRAFT` → `IN_REVIEW` → `APPROVED`/`REJECTED`; versi `APPROVED` dapat dipublikasikan; versi yang digantikan menjadi `SUPERSEDED`.
- Publikasi harus atomic: hanya satu versi `PUBLISHED` aktif per artikel.
- Versi baru tidak menggantikan versi aktif sampai validasi, review, dan publish berhasil.
- `education_level_code` hanya menerima tiga level resmi dan tidak mengatur entitlement secara mandiri.
- Body harus melewati validasi format dan sanitasi.
- Jika `is_sponsored = TRUE`, disclosure reference wajib terisi dan status approval diverifikasi sebelum publish.
- Field preview terpisah dari body penuh. Preview hanya berisi bagian yang memang boleh ditampilkan sebelum entitlement.

### 8.3. Validasi Topik

- Topik baru harus mempunyai code, name, slug, dan status.
- Topik inactive/archived tidak dapat dipilih untuk versi artikel baru.
- Versi artikel historis tetap mempertahankan topic mapping meskipun topik dinonaktifkan.
- Setiap versi artikel published minimal mempunyai satu topik aktif bila aturan katalog mengharuskannya; keputusan final ditetapkan PO.
- Maksimal satu topic ditandai primary.

### 8.4. Validasi Sumber

- Jika artikel menggunakan data/informasi eksternal, sumber harus dicatat dan diverifikasi secara editorial.
- Sumber mengacu pada versi artikel spesifik.
- URL divalidasi; sistem tidak menganggap link selalu available, tetapi menyimpan waktu akses dan metadata sumber.
- Tidak boleh mengisi source placeholder yang tidak dapat ditelusuri.

### 8.5. Validasi Akses dan Integrasi

- Klasifikasi level artikel bukan bukti bahwa pengguna berhak mengaksesnya.
- Level 1 mengikuti PB-11; Level 2 mengikuti PB-12; Level 3 mengikuti PB-13 dan entitlement yang relevan.
- Untuk Level 2/Level 3, akses unit penuh memerlukan mapping canonical learning unit sesuai kontrak PB-11–PB-13. Jika mapping/entitlement tidak tersedia, sistem tidak boleh mengasumsikan bahwa satu article = satu unit.
- Artikel dan video yang berada dalam satu unit tidak boleh menyebabkan konsumsi kuota dua kali.
- PB-09 tidak melakukan decrement kuota langsung dan tidak menulis purchased entitlement.
- Kegagalan service akses pada konten berbayar menghasilkan fail-closed.

### 8.6. Validasi Audit dan Compliance

- Create, update, submit review, approve, reject, publish, archive, dan perubahan metadata sensitif menghasilkan audit event PB-30.
- Audit event berisi actor, action, resource, outcome, waktu, correlation ID, dan metadata minimum yang disanitasi.
- Body artikel penuh, token, credential, atau jawaban finansial tidak disalin ke audit log.
- Klaim return pasti dan nasihat investasi personal tidak boleh diloloskan melalui publish workflow.
- Sponsorship wajib menampilkan disclosure yang approved dan jelas.

## 9. Sumber Data dan Kepemilikan Data

| Data | Source of Truth | Peran PB-09 |
|---|---|---|
| Article identity/slug | `education_articles` PB-09 | Pemilik. |
| Article version/body | `education_article_versions` PB-09 | Pemilik. |
| Education topic taxonomy | `education_topics` PB-09, reusable PB-10 | Pemilik master awal; PB-10 menggunakan kembali. |
| Article-topic relation | `education_article_version_topics` PB-09 | Pemilik. |
| External references | `education_article_sources` PB-09 | Pemilik per versi. |
| Owner/author/reviewer identity | `users` PB-02 | FK/lookup; tidak membuat user table. |
| Authentication/session | PB-03 | Memvalidasi lewat auth service. |
| Admin role/permission | PB-30 | Memeriksa permission editorial. |
| Audit log | PB-30 | Mengirim event audit; tidak menyimpan audit lokal. |
| Risk/readiness/profile | PB-06/PB-07 | Tidak memiliki atau menyalin hasil. |
| Learning path relevance | PB-08 | Mengonsumsi assignment/jalur dan relasi unit yang valid. |
| Canonical learning unit and course mapping | PB-11–PB-13 | Menghubungkan artikel sebagai konten belajar; bukan pemilik. |
| Video content | PB-10 | Tidak dimiliki; hanya memakai taxonomy bersama bila perlu. |
| Access entitlement/quota | PB-11–PB-13/PB-12/PB-16–PB-20 | Mengambil access decision. |
| Learning progress/assessment | PB-14 | Mengirim activity event; tidak memiliki progress. |
| Sponsor disclosure | PB-30 | Menyimpan reference dan memverifikasi status melalui service. |

## 10. Data Lifecycle, Privacy, dan Security

### 10.1. Lifecycle Artikel dan Versi

1. Artikel dibuat dalam status induk `DRAFT` dengan versi awal `DRAFT`.
2. Content Manager memperbarui draft sampai field wajib lengkap.
3. Versi diajukan menjadi `IN_REVIEW`.
4. Reviewer menyetujui (`APPROVED`) atau menolak (`REJECTED`) versi dengan catatan.
5. Publish hanya dapat dilakukan untuk versi approved dan metadata lengkap.
6. Publikasi pertama mengubah artikel induk menjadi `PUBLISHED`.
7. Revisi setelah publikasi membuat versi baru; versi publikasi lama tetap aktif selama proses review versi baru.
8. Setelah versi baru published, versi lama menjadi `SUPERSEDED` dalam transaksi yang sama.
9. Archive mengubah status induk menjadi `ARCHIVED`; histori versi tetap tersedia untuk kebutuhan audit/kurikulum.
10. Hard delete tidak menjadi proses normal. Penghapusan/retention mengikuti kebijakan legal, content governance, dan data retention yang disetujui.

### 10.2. Lifecycle Topik dan Sumber

- Topik dapat diaktifkan, dinonaktifkan, atau diarsipkan; topik yang telah digunakan tidak dihapus fisik.
- Referensi sumber tercatat pada versi spesifik. Saat artikel direvisi, sumber diperbarui pada versi baru sehingga sumber pada versi lama tetap dapat ditelusuri.
- Jika sumber sudah tidak tersedia, metadata citation historis tetap tersimpan; status akses URL dapat ditampilkan sebagai unavailable tanpa mengganti referensi asli.

### 10.3. Privacy dan Security

- Akses admin mengikuti RBAC PB-30 dan sesi PB-03.
- Relevansi profil menggunakan sinyal minimum dari PB-08; PB-09 tidak menyimpan jawaban kuesioner/financial detail pengguna.
- Body artikel yang berstatus draft/review tidak dikirim ke public API.
- Level 2/Level 3 body dikirim setelah access decision; jangan mengandalkan frontend-only paywall.
- Sanitasi content dilakukan pada input dan output; cegah XSS, unsafe link, dan media reference tidak sah.
- Object storage diatur access policy-nya; URL internal tidak menjadi public permanent link tanpa kebijakan.
- Audit log melalui PB-30 hanya berisi metadata aman.

## 11. Dampak terhadap Database Terpusat dan Migration Plan

### 11.1. Ringkasan Entitas Baru

| Entitas | Keputusan | Keterangan |
|---|---|---|
| `education_articles` | Baru Phase 1 | Identitas artikel dan status publikasi induk. |
| `education_article_versions` | Baru Phase 1 | Body dan histori versi artikel. |
| `education_topics` | Baru Phase 1, reusable | Taxonomy bersama artikel/video; PB-10 reuse. |
| `education_article_version_topics` | Baru Phase 1 | Mapping versi artikel dengan topik. |
| `education_article_sources` | Baru Phase 1 | Sumber eksternal per versi. |

### 11.2. Perubahan pada Entitas Existing

| Entitas existing | Perubahan | Alasan |
|---|---|---|
| `users` PB-02 | Tidak ada penambahan kolom wajib. FK owner/author/reviewer menggunakan tabel yang sama. | Satu identity source. |
| `admin_roles`/`admin_permissions` PB-30 | Seed permission editorial seperti `ARTICLE_READ`, `ARTICLE_CREATE`, `ARTICLE_UPDATE`, `ARTICLE_REVIEW`, `ARTICLE_PUBLISH`, `ARTICLE_ARCHIVE` setelah disetujui. | RBAC; bukan tabel role baru. |
| `audit_logs` PB-30 | Tidak ada perubahan skema yang diperlukan; gunakan action/resource code standar. | Audit terpusat. |
| `learning_units` PB-11–PB-13 | Belum dibuat oleh PB-09; relasi artikel-unit ditetapkan saat canonical curriculum schema dibuat. | Hindari duplicate learning unit. |
| `education_topics` PB-09 | Menjadi master yang dipakai kembali PB-10. | Hindari taxonomy artikel/video terpisah. |

### 11.3. Urutan Migration yang Disarankan

1. Pastikan `users` PB-02, `admin_*`/`audit_logs` PB-30, dan service auth PB-03 tersedia.
2. Buat `education_topics` dan seed topic setelah taxonomy disetujui Product Owner.
3. Buat `education_articles`.
4. Buat `education_article_versions` beserta unique version constraint dan partial unique published version index.
5. Buat `education_article_version_topics`.
6. Buat `education_article_sources`.
7. Seed editorial role permissions pada katalog RBAC PB-30; jangan hardcode role check pada frontend.
8. Implementasikan storage reference, sanitization, dan API katalog/detail.
9. Integrasikan access decision dengan PB-11–PB-13. Level 2/Level 3 full access tidak boleh diaktifkan sebelum mapping canonical learning unit dan entitlement contract tersedia.
10. Integrasikan relevansi dengan PB-08 dan activity event dengan PB-14 setelah kontrak data/event disetujui.
11. Integrasikan disclosure reference PB-30 sebelum ada konten sponsored yang dipublikasikan.
12. Validasi migration up/down, FK, unique/partial index, concurrency publish, dan kontrol akses sebelum release.

### 11.4. Catatan Central Schema / Prisma

- Semua entitas PB-09 didefinisikan pada central database schema sesuai pendekatan schema-first proyek.
- Gunakan satu model Prisma untuk setiap tabel; jangan membuat model kedua untuk topik di modul PB-10.
- Relasi versi, topik, dan sumber harus eksplisit dan menggunakan FK/constraint yang konsisten.
- Partial unique index atau constraint yang belum didukung deklarasi ORM dapat ditambahkan melalui migration SQL dan didokumentasikan agar tidak hilang saat migration berikutnya.
- Field status disepakati sebagai enum/code set lintas backend/frontend; hindari perbedaan ejaan status pada API.

## 12. Asumsi dan Keputusan yang Belum Ditetapkan

### 12.1. Asumsi

1. Artikel mempunyai satu level pembelajaran per versi.
2. Topik merupakan taxonomy bersama artikel/video.
3. Artikel dapat mempunyai lebih dari satu topik, tetapi satu topik utama.
4. Versi published immutable; perubahan membuat versi baru.
5. Artikel sponsor membutuhkan disclosure reference dari PB-30.
6. PB-09 tidak membuat canonical learning unit.

### 12.2. Keputusan Wajib Product Owner/Domain Reviewer/Arsitek

1. Daftar topik dan kode taxonomy awal.
2. Default sorting, featured content, search keyword, pagination size, dan cache policy.
3. Kebijakan akses anonim Level 1 dan identity requirement untuk personal relevance.
4. Preview content Level 3 dan apakah excerpt dapat ditampilkan tanpa login.
5. Format konten/editor final serta kebijakan media upload/storage.
6. Apakah owner dan reviewer wajib berbeda; siapa yang boleh publish setelah approval.
7. Source citation schema final dan field wajib per jenis sumber.
8. Disclosure sponsorship integration dan kapan B2B Phase 3 diaktifkan.
9. Mapping article-version ke canonical learning unit pada PB-11–PB-13.
10. Access-check API contract dan konsumsi kuota Level 2 pada PB-12.
11. Activity event contract dan completion criteria PB-14.
12. Retention dan archive policy versi artikel.

### 12.3. Risiko dan Mitigasi

| Risiko | Mitigasi |
|---|---|
| Konten draft/berbayar bocor | Filter publikasi di backend, access check server-side, fail-closed dan cache-aware authorization. |
| Duplikasi learning unit/topik | PB-09 tidak membuat learning unit; `education_topics` reuse PB-10. |
| Level artikel tidak sama dengan kurikulum | Validasi `education_level_code` dengan canonical unit saat mapping. |
| Histori artikel berubah tanpa jejak | Versioning immutable setelah publish dan audit PB-30. |
| Link sumber eksternal tidak valid | Validasi URL/metadata dan simpan access timestamp/citation. |
| Profil personal terpapar berlebihan | Gunakan minimal relevance signal dari PB-08, bukan jawaban mentah. |
| Sponsorship tidak transparan | Required approved disclosure reference sebelum publish sponsored version. |

## 13. Referensi dan Traceability

| Sumber | Relevansi |
|---|---|
| PRD §5.4 | Akses dan cakupan Level 1, Level 2, Level 3. |
| PRD §6 / PB-09 | Education Article Management, urutan prioritas 10, Must, Phase 1. |
| PRD §6.1–§6.2 | Artikel teks edukasi, Education Center, admin dasar. |
| PRD §7.8 / BR-49–BR-53 | Metadata owner/reviewer, sponsorship disclosure, klaim return, batas edukasi/nasihat, privacy. |
| Master Product Backlog PB-09 | Story menemukan/membaca artikel berdasarkan topik, level, dan relevansi profil; Database Perlu. |
| DT-08 | Canonical learning unit berada pada PB-11–PB-13; PB-08 tidak mengikat langsung ID artikel/video. |
| DT-30 / UF-30 | RBAC, audit log, content management melalui modul pemilik, sponsorship disclosure. |
| US-09 / UF-09 | Acceptance criteria dan flow yang menjadi sumber kebutuhan data PB-09. |

## 14. Catatan untuk Role Terkait

### Backend Developer

- Buat API katalog/detail berdasarkan versi published dan taxonomy.
- Integrasikan access check ke PB-11–PB-13 sebelum response body penuh.
- Pastikan level metadata tidak menjadi entitlement source of truth.
- Gunakan outbox/retry atau mekanisme idempotent yang disetujui untuk audit/activity events.

### Database Developer

- Terapkan unique constraint dan partial unique index untuk satu versi published aktif.
- Gunakan `ON DELETE RESTRICT` untuk histori user, article, version, topic, dan source.
- Pastikan relasi `education_topics` digunakan kembali PB-10.
- Jangan membuat `learning_units`, `progress`, `entitlements`, atau `audit_logs` baru pada PB-09.

### Frontend Developer

- Kartu artikel hanya berisi metadata aman; body hanya diambil setelah access decision.
- Tampilkan preview/locked/access-unverified states secara berbeda.
- Render source, update date, disclaimer, sponsor label, dan estimated read time bila tersedia.

### QA / Tester

- Uji semua status artikel dan versi, unique slug, topic mapping, access tier, no content leakage, and reviewer/publish workflow.
- Uji personal relevance fallback ketika PB-08 gagal.
- Uji article opened event tidak otomatis menjadi completion PB-14.

### Product Owner / Domain Reviewer / Compliance

- Menyetujui topic taxonomy, editorial checklist, preview policy, reviewer/publisher permissions, dan disclaimer.
- Memastikan isi artikel sesuai BR-51/BR-52 dan sumber eksternal dapat ditelusuri.
