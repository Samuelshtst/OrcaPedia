# DT-30: Database Requirement — Admin, Partnership, Compliance & System Management

## 1. Identitas Dokumentasi

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-30 |
| ID Product Backlog | PB-30 |
| ID User Story | US-30 |
| ID User Flow | UF-30 |
| Nama fitur | Admin, Partnership, Compliance & System Management |
| Prioritas | Must; urutan master ke-9 |
| Fase | Fondasi Phase 1; pengelolaan B2B lanjutan Phase 3 |
| Status kebutuhan database | **Perlu** |
| Sumber utama | PRD OrcaPedia v1.0, Master Product Backlog 30 PB, DT-02, DT-04, dan dokumentasi domain PB terkait |

## 2. Tujuan Dokumentasi

Dokumen ini menentukan kebutuhan data persisten untuk administrasi terpusat, RBAC, audit trail, konfigurasi non-secret, versi dokumen kebijakan/disclaimer, dan pengelolaan B2B Education Partnership. Dokumen juga menetapkan tabel domain yang harus digunakan kembali agar PB-30 tidak membuat data duplikat.

DT-30 adalah bagian dari satu skema database terpusat OrcaPedia (schema-first), bukan database terpisah. Struktur akhir dan migration order harus diselaraskan dalam `db/schema.prisma`/skema terpusat setelah seluruh DT terkait direview.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU database.**

PB-30 perlu menyimpan atau mereferensikan secara persisten:

1. Definisi role dan permission untuk akses administrasi.
2. Penugasan role kepada akun petugas internal dan riwayat pemberian/pencabutan.
3. Audit trail append-only untuk perubahan operasional dan aksi sensitif.
4. Versi konfigurasi sistem non-secret yang dapat diaktifkan/dibatalkan dan ditelusuri.
5. Metadata dokumen kebijakan, terms, privacy notice, consent text, dan disclaimer beserta versi/effective date/review status.
6. Metadata institusi/mitra, perjanjian, program edukasi, materi, dan sponsorship untuk aktivasi B2B sesuai fase.
7. Relasi ke data pemilik domain tanpa membuat salinan akun, konten, paket, order, payment, subscription, produk, MI, APERD, dan availability.

Data teknis observability yang bersifat telemetry/log mentah tidak wajib disimpan pada tabel bisnis PB-30. Sistem dapat menggunakan platform monitoring/logging terpisah; database cukup menyimpan referensi/metadata audit dan konfigurasi yang diperlukan.

## 4. Data yang Dibutuhkan Fitur

### 4.1. Data yang Dibaca

| Data | Sumber | Penggunaan |
|---|---|---|
| Identitas dan status akun petugas | `users` PB-02 | Memastikan user internal aktif. |
| Sesi petugas | `user_sessions` PB-03 | Autentikasi dan validasi sesi. |
| Role/permission | Entitas RBAC PB-30 | Menentukan akses per resource/action. |
| Akun pengguna | `users` PB-02 melalui account service | Lookup dan administrasi akun sesuai permission. |
| Consent | `user_consents` PB-02/PB-04 | Menelusuri histori persetujuan secara read-only. |
| Konten/kurikulum | Modul PB-09–PB-14 | Manajemen melalui API/service pemilik. |
| Kuota, paket, order, pembayaran, subscription | PB-12, PB-13, PB-15–PB-20 | Dashboard operasional melalui service pemilik. |
| FFS Lab/access | PB-21–PB-23 | Monitoring dan akses administratif terbatas. |
| Produk, MI, Bank Kustodian, APERD, availability | PB-24–PB-28 | Master-data administration via service pemilik. |
| Referral/handoff | PB-29 | Menampilkan status integrasi/feature gate. |
| Health/status service dan integrasi | Observability platform | Monitoring operasional. |
| Dokumen kebijakan dan disclaimer | Entitas policy PB-30 | Versi aktif, efektif, dan histori. |
| Data institusi/mitra/program | Entitas B2B PB-30 | Administrasi program edukasi fase lanjut. |

### 4.2. Data Input Petugas

| Data | Tipe umum | Validasi/Aturan | Sumber |
|---|---|---|---|
| Role code/name/description | string | Unik; kode stabil; tidak kosong. | Petugas berwenang |
| Permission code/resource/action | string | Kombinasi kode unik dan hanya berlaku pada resource terdaftar. | Petugas berwenang/konfigurasi |
| User target untuk role assignment | UUID | Harus mengacu ke `users.id` aktif yang merupakan petugas internal. | Pemilihan admin |
| Masa berlaku assignment | timestamp | End time tidak boleh sebelum start time. | Petugas berwenang |
| Alasan pemberian/pencabutan | string | Wajib untuk aksi akses sensitif. | Petugas berwenang |
| Configuration key/value non-secret | string/JSON | Key diizinkan; value mengikuti schema konfigurasi; tidak boleh menyimpan secret. | Petugas berwenang |
| Policy document code/version | string | Kode dokumen dan versi unik; versi published immutable. | Compliance Officer |
| Policy content reference | URI/storage key | Harus mengarah ke storage internal yang disetujui; bukan URL bebas tanpa validasi. | Sistem/dokumen |
| Data mitra dan program | string/UUID/date/enum | Wajib sesuai status, periode, agreement dan scope B2B. | Partnership Manager |
| Audit filters | UUID/string/timestamp | Hanya untuk query; tidak disimpan sebagai data bisnis baru. | Petugas |

### 4.3. Data yang Dihasilkan Sistem

- `admin_role_id`, `permission_id`, dan `role_assignment_id`.
- Status assignment (ACTIVE/REVOKED/EXPIRED) dan masa berlaku.
- `audit_log_id`, actor, action, resource, timestamp, outcome, correlation ID.
- Nomor versi konfigurasi dan policy document.
- Status draft/review/published/archived untuk dokumen dan konfigurasi.
- ID mitra, agreement, program, materi, dan sponsor disclosure (ketika B2B aktif).
- Status monitoring dan waktu pemeriksaan terakhir dari observability provider (tidak seluruhnya harus dipersistenkan dalam tabel bisnis).

## 5. Entitas/Tabel Database

### 5.1. Tabel `users` — Menggunakan Kembali PB-02

`users` tetap menjadi sumber identitas petugas dan pengguna platform. PB-30 tidak membuat tabel `admin_users` atau akun admin yang terpisah.

Atribut terkait yang digunakan:

| Kolom | Tipe | PK/FK | Penggunaan oleh PB-30 |
|---|---|---|---|
| `id` | UUID | PK | Referensi actor dan penerima role. |
| `full_name` | VARCHAR | — | Nama tampilan petugas sesuai izin. |
| `contact_type` | ENUM/VARCHAR | — | Metadata identitas akun; tidak perlu dipaparkan penuh di audit explorer. |
| `contact_value` | VARCHAR | — | Kontak; harus dimasking pada UI operasional bila tidak diperlukan. |
| `account_status` | ENUM/VARCHAR | — | Hanya akun yang diizinkan dapat mengakses admin. |
| `created_at` | TIMESTAMP | — | Audit metadata akun. |
| `updated_at` | TIMESTAMP | — | Audit metadata akun. |

Password hash, verification challenge, dan detail sesi tidak boleh diakses untuk fungsi administrasi umum.

### 5.2. Tabel `user_sessions` — Menggunakan Kembali PB-03

PB-30 menggunakan service autentikasi PB-03 untuk memvalidasi sesi. PB-30 tidak membaca/menyimpan session token secara langsung dan tidak membuat session table baru.

### 5.3. Tabel Baru `admin_roles`

Master role administrasi yang dipakai RBAC. Katalog role final perlu disetujui Product Owner/security owner.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID role. |
| `role_code` | VARCHAR(60) | UNIQUE | Ya | Kode stabil, misalnya `SUPER_ADMIN`, `ADMIN`, `CONTENT_MANAGER`, `COMPLIANCE_OFFICER`, `PARTNERSHIP_MANAGER`, `SUPPORT_OPERATOR`. |
| `role_name` | VARCHAR(120) | — | Ya | Nama tampilan. |
| `description` | VARCHAR(500) | — | Tidak | Deskripsi kewenangan. |
| `is_system_role` | BOOLEAN | — | Ya | Menandai role built-in yang tidak boleh dihapus fisik. |
| `status` | ENUM/VARCHAR(20) | — | Ya | `ACTIVE`, `INACTIVE`, `ARCHIVED`. |
| `created_at` | TIMESTAMP | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu diperbarui. |

**Constraint/index:** `role_code` unik; role system tidak boleh dihapus jika masih menjadi referensi; role nonaktif tidak dapat diberikan untuk assignment baru.

### 5.4. Tabel Baru `admin_permissions`

Katalog permission berdasarkan resource dan action. Backend melakukan evaluasi permission ini; permission bukan sekadar menu UI.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID permission. |
| `permission_code` | VARCHAR(100) | UNIQUE | Ya | Kode unik, misalnya `USER_READ`, `CONTENT_PUBLISH`, `AUDIT_READ`. |
| `resource_code` | VARCHAR(80) | — | Ya | Resource/domain seperti `USER`, `CONTENT`, `PAYMENT`, `POLICY`, `B2B`, `AUDIT`, `SYSTEM_CONFIG`. |
| `action_code` | VARCHAR(40) | — | Ya | Contoh `READ`, `CREATE`, `UPDATE`, `PUBLISH`, `APPROVE`, `REVOKE`, `CONFIGURE`. |
| `description` | VARCHAR(500) | — | Tidak | Penjelasan permission. |
| `is_system_permission` | BOOLEAN | — | Ya | Permission bawaan. |
| `created_at` | TIMESTAMP | — | Ya | Waktu dibuat. |

**Unique constraint:** `permission_code` unik dan kombinasi (`resource_code`, `action_code`) unik untuk katalog yang tidak mendukung duplikasi scope.

### 5.5. Tabel Baru `admin_role_permissions`

Relasi many-to-many role dengan permission.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID relasi. |
| `role_id` | UUID | FK `admin_roles.id` | Ya | Role. |
| `permission_id` | UUID | FK `admin_permissions.id` | Ya | Permission. |
| `granted_at` | TIMESTAMP | — | Ya | Waktu permission diberikan ke role. |
| `granted_by_user_id` | UUID | FK `users.id` | Tidak | Actor pemberi konfigurasi. |

**Constraint:** unique (`role_id`, `permission_id`); FK menggunakan `ON DELETE RESTRICT` untuk role/permission yang telah dipakai.

### 5.6. Tabel Baru `admin_user_roles`

Penugasan role kepada akun petugas internal. Satu user dapat mempunyai lebih dari satu role jika disetujui. Histori penugasan dipertahankan.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID penugasan. |
| `user_id` | UUID | FK `users.id` | Ya | User internal penerima role. |
| `role_id` | UUID | FK `admin_roles.id` | Ya | Role yang diberikan. |
| `assignment_status` | ENUM/VARCHAR(20) | — | Ya | `ACTIVE`, `REVOKED`, `EXPIRED`. |
| `valid_from` | TIMESTAMP | — | Ya | Mulai berlaku. |
| `valid_until` | TIMESTAMP | — | Tidak | Batas akhir; null jika tidak dibatasi waktu sesuai kebijakan. |
| `granted_by_user_id` | UUID | FK `users.id` | Ya | Pemberi role. |
| `revoked_by_user_id` | UUID | FK `users.id` | Tidak | Pencabut role. |
| `grant_reason` | VARCHAR(500) | — | Ya | Alasan pemberian. |
| `revoke_reason` | VARCHAR(500) | — | Tidak | Alasan pencabutan. |
| `granted_at` | TIMESTAMP | — | Ya | Waktu assignment dibuat. |
| `revoked_at` | TIMESTAMP | — | Tidak | Waktu assignment dicabut. |
| `created_at` | TIMESTAMP | — | Ya | Waktu record dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu record diubah. |

**Constraint/index:** `valid_until` harus lebih besar dari `valid_from`; hanya satu assignment aktif untuk kombinasi user-role pada waktu yang sama (gunakan partial unique/exclusion constraint sesuai DB); index (`user_id`, `assignment_status`, `valid_from`) untuk evaluasi role; histori tidak dihapus fisik.

### 5.7. Tabel Baru `audit_logs`

Menyimpan audit trail terpusat untuk perubahan dan akses sensitif di sistem. Audit bersifat append-only dari sisi aplikasi. Metadata before/after hanya berisi field aman yang diperlukan, bukan snapshot penuh tabel.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID audit event. |
| `actor_user_id` | UUID | FK `users.id` | Tidak | Petugas/user actor; null untuk SYSTEM/service actor. |
| `actor_type` | ENUM/VARCHAR(20) | — | Ya | `ADMIN`, `USER`, `SYSTEM`, `INTEGRATION`. |
| `action_code` | VARCHAR(100) | — | Ya | Aksi standar, misalnya `ROLE_GRANTED`, `CONTENT_PUBLISHED`, `POLICY_VERSION_PUBLISHED`. |
| `resource_type` | VARCHAR(80) | — | Ya | Jenis resource yang berubah/diakses. |
| `resource_id` | VARCHAR(100) | — | Tidak | ID objek yang terpengaruh; string mendukung referensi lintas service. |
| `outcome` | ENUM/VARCHAR(20) | — | Ya | `SUCCESS`, `FAILED`, `DENIED`, `PENDING`. |
| `occurred_at` | TIMESTAMP | — | Ya | Waktu event dari server. |
| `correlation_id` | VARCHAR(120) | — | Tidak | Penghubung request lintas service. |
| `request_id` | VARCHAR(120) | — | Tidak | ID request unik. |
| `reason_code` | VARCHAR(80) | — | Tidak | Kode alasan terstruktur. |
| `change_summary` | VARCHAR(1000) | — | Tidak | Ringkasan perubahan tersanitasi. |
| `safe_metadata_json` | JSON | — | Tidak | Metadata minimal dan allow-listed; dilarang memuat secret/PII berlebih. |
| `source_service` | VARCHAR(80) | — | Tidak | Service yang menghasilkan event. |
| `created_at` | TIMESTAMP | — | Ya | Waktu record masuk ke store. |

**Constraint/index:** index (`occurred_at DESC`), (`actor_user_id`, `occurred_at DESC`), (`resource_type`, `resource_id`), (`correlation_id`), (`action_code`, `outcome`). Aplikasi tidak menyediakan UPDATE/DELETE terhadap event historis; koreksi dicatat sebagai event baru. Kebijakan retensi dan archive harus disahkan.

**Keamanan:** jangan simpan password, hash password, OTP plaintext, token sesi, secret integrasi, payment credential, bank/e-wallet credential, jawaban finansial mentah, atau payload personal lengkap. IP/user-agent hanya dapat dicatat jika kebutuhan, dasar, masa retensi, dan kontrol privasinya telah disetujui.

### 5.8. Tabel Baru `system_configuration_versions`

Menyimpan versi konfigurasi operasional yang bukan secret. Satu baris mewakili satu versi key; histori tetap tersedia setelah versi baru aktif.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID versi konfigurasi. |
| `configuration_key` | VARCHAR(120) | — | Ya | Key stabil konfigurasi. |
| `version_number` | INTEGER | — | Ya | Urutan versi positif. |
| `value_json` | JSON | — | Ya | Nilai konfigurasi non-secret sesuai schema key. |
| `environment_code` | VARCHAR(30) | — | Ya | Lingkungan target, misalnya development/staging/production. |
| `status` | ENUM/VARCHAR(20) | — | Ya | `DRAFT`, `ACTIVE`, `INACTIVE`, `ARCHIVED`. |
| `effective_at` | TIMESTAMP | — | Tidak | Waktu mulai efektif. |
| `created_by_user_id` | UUID | FK `users.id` | Ya | Pembuat. |
| `reviewed_by_user_id` | UUID | FK `users.id` | Tidak | Reviewer bila kebijakan memerlukan. |
| `created_at` | TIMESTAMP | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu diperbarui. |

**Constraint:** unique (`configuration_key`, `version_number`, `environment_code`); hanya satu versi ACTIVE pada key+environment pada satu waktu; konfigurasi ACTIVE tidak diubah in-place. `value_json` wajib melalui schema validation dan tidak boleh memuat credential/token/private key/API secret.

### 5.9. Tabel Baru `policy_documents`

Master dokumen kebijakan yang dikelola PB-30, misalnya terms of service, privacy notice, consent text, disclaimer, dan disclosure standar.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID dokumen kebijakan. |
| `document_code` | VARCHAR(80) | UNIQUE | Ya | Kode stabil. |
| `document_name` | VARCHAR(200) | — | Ya | Nama dokumen. |
| `document_type` | ENUM/VARCHAR(40) | — | Ya | `TERMS`, `PRIVACY_NOTICE`, `CONSENT_TEXT`, `DISCLAIMER`, `SPONSOR_DISCLOSURE`, `OTHER`. |
| `owner_role_code` | VARCHAR(60) | — | Ya | Role/unit pemilik dokumen. |
| `status` | ENUM/VARCHAR(20) | — | Ya | `ACTIVE`, `INACTIVE`, `ARCHIVED`. |
| `created_at` | TIMESTAMP | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu diperbarui. |

### 5.10. Tabel Baru `policy_document_versions`

Menyimpan versi konten dokumen. File/dokumen lengkap dapat berada di object storage yang disetujui; database menyimpan referensi dan metadata, bukan rahasia.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID versi dokumen. |
| `policy_document_id` | UUID | FK `policy_documents.id` | Ya | Dokumen induk. |
| `version_code` | VARCHAR(40) | — | Ya | Nomor/label versi. |
| `content_reference` | VARCHAR(500) | — | Ya | Storage key/URI internal tervalidasi. |
| `content_hash` | VARCHAR(128) | — | Ya | Hash integritas konten. |
| `review_status` | ENUM/VARCHAR(20) | — | Ya | `DRAFT`, `IN_REVIEW`, `APPROVED`, `REJECTED`. |
| `publication_status` | ENUM/VARCHAR(20) | — | Ya | `UNPUBLISHED`, `PUBLISHED`, `SUPERSEDED`, `ARCHIVED`. |
| `effective_from` | TIMESTAMP | — | Tidak | Mulai berlaku. |
| `effective_until` | TIMESTAMP | — | Tidak | Akhir berlaku bila ada. |
| `created_by_user_id` | UUID | FK `users.id` | Ya | Pembuat versi. |
| `reviewed_by_user_id` | UUID | FK `users.id` | Tidak | Reviewer. |
| `approved_by_user_id` | UUID | FK `users.id` | Tidak | Approver bila workflow mensyaratkan. |
| `published_at` | TIMESTAMP | — | Tidak | Waktu publikasi. |
| `created_at` | TIMESTAMP | — | Ya | Waktu dibuat. |

**Constraint:** unique (`policy_document_id`, `version_code`); published version immutable; end date tidak boleh sebelum start date; hanya satu versi efektif untuk document_code yang sama pada interval yang beririsan; versi lama tidak dihapus.

**Integrasi `user_consents`:** PB-02/PB-04 tetap menjadi pemilik tabel `user_consents`. Direkomendasikan menambahkan `policy_document_version_id UUID NULL FK policy_document_versions.id` agar tiap consent dapat menaut ke versi dokumen secara eksplisit, sambil mempertahankan `consent_type` dan `document_version` lama untuk backward compatibility. Perubahan ini memerlukan migration dan sinkronisasi DT-02/DT-04; tidak boleh membuat tabel consent baru.

### 5.11. Entitas B2B Baru — Direncanakan untuk Phase 3

Entitas berikut termasuk kebutuhan PB-30 sesuai PRD 5.10, tetapi implementasi dan migration dapat ditunda sampai B2B phase diaktifkan. Tidak termasuk portal institusi mandiri atau HRIS.

#### A. `b2b_partners`

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID institusi/mitra. |
| `partner_code` | VARCHAR(80) | UNIQUE | Ya | Kode mitra. |
| `partner_name` | VARCHAR(200) | — | Ya | Nama institusi/organisasi. |
| `partner_type` | ENUM/VARCHAR(40) | — | Ya | Misalnya perusahaan, universitas, komunitas, institusi lain; code set final disepakati PO. |
| `contact_name` | VARCHAR(150) | — | Tidak | Kontak minimal sesuai kebutuhan operasional. |
| `contact_email` | VARCHAR(254) | — | Tidak | Email kontak, akses terbatas. |
| `contact_phone` | VARCHAR(40) | — | Tidak | Nomor kontak, akses terbatas. |
| `partner_status` | ENUM/VARCHAR(20) | — | Ya | `PROSPECT`, `ACTIVE`, `INACTIVE`, `SUSPENDED`, `ARCHIVED`. |
| `owner_user_id` | UUID | FK `users.id` | Tidak | Petugas internal penanggung jawab. |
| `created_at` | TIMESTAMP | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu diperbarui. |

#### B. `b2b_partner_agreements`

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID perjanjian. |
| `partner_id` | UUID | FK `b2b_partners.id` | Ya | Mitra terkait. |
| `agreement_code` | VARCHAR(100) | UNIQUE | Ya | Nomor/kode referensi perjanjian. |
| `agreement_type` | VARCHAR(60) | — | Ya | Jenis kerja sama edukasi/sponsorship/lisensi. |
| `document_reference` | VARCHAR(500) | — | Tidak | Referensi dokumen pada storage aman. |
| `agreement_status` | ENUM/VARCHAR(20) | — | Ya | `DRAFT`, `IN_REVIEW`, `ACTIVE`, `EXPIRED`, `TERMINATED`. |
| `effective_from` | DATE | — | Tidak | Awal berlaku. |
| `effective_until` | DATE | — | Tidak | Akhir berlaku. |
| `reviewed_by_user_id` | UUID | FK `users.id` | Tidak | Reviewer internal. |
| `created_at` | TIMESTAMP | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu diperbarui. |

#### C. `b2b_education_programs`

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID program. |
| `partner_id` | UUID | FK `b2b_partners.id` | Ya | Institusi penyelenggara/mitra. |
| `agreement_id` | UUID | FK `b2b_partner_agreements.id` | Tidak | Perjanjian yang mendasari program. |
| `program_code` | VARCHAR(100) | UNIQUE | Ya | Kode unik program. |
| `program_name` | VARCHAR(200) | Ya | — | Nama program. |
| `program_type` | ENUM/VARCHAR(40) | — | Ya | `WORKSHOP`, `WEBINAR`, `CONTENT_LICENSE`, `CONTENT_PROVISION`, `LITERACY_PROGRAM`, `SPONSORED_EDUCATION`, `OTHER`. |
| `program_status` | ENUM/VARCHAR(20) | — | Ya | `DRAFT`, `PLANNED`, `ACTIVE`, `COMPLETED`, `CANCELLED`, `ARCHIVED`. |
| `start_at` | TIMESTAMP | — | Tidak | Waktu mulai program. |
| `end_at` | TIMESTAMP | — | Tidak | Waktu akhir program. |
| `program_owner_user_id` | UUID | FK `users.id` | Ya | Petugas internal penanggung jawab. |
| `created_at` | TIMESTAMP | — | Ya | Waktu dibuat. |
| `updated_at` | TIMESTAMP | — | Ya | Waktu diperbarui. |

#### D. `b2b_program_materials`

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID mapping materi. |
| `program_id` | UUID | FK `b2b_education_programs.id` | Ya | Program terkait. |
| `learning_unit_id` | UUID | FK ke master learning unit kanonis PB-11–PB-13, nullable | Tidak | Referensi learning unit yang digunakan. |
| `material_reference` | VARCHAR(500) | — | Tidak | Referensi materi/asset bila bukan learning unit kanonis. |
| `material_title_snapshot` | VARCHAR(200) | — | Ya | Judul yang digunakan pada program untuk histori. |
| `material_type` | ENUM/VARCHAR(40) | — | Ya | `LEARNING_UNIT`, `WORKSHOP_DECK`, `WEBINAR`, `ARTICLE`, `VIDEO`, `OTHER`. |
| `display_order` | INTEGER | — | Ya | Urutan materi; positif. |
| `created_at` | TIMESTAMP | — | Ya | Waktu mapping dibuat. |

**Constraint:** minimal salah satu `learning_unit_id` atau `material_reference` tersedia; referensi learning unit mengikuti master kurikulum, bukan membuat salinan artikel/video. Snapshot hanya menyimpan identitas tampilan yang dibutuhkan untuk histori program.

#### E. `b2b_program_sponsor_disclosures`

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID disclosure. |
| `program_id` | UUID | FK `b2b_education_programs.id` | Ya | Program terkait. |
| `sponsor_partner_id` | UUID | FK `b2b_partners.id` | Tidak | Mitra sponsor jika tercatat sebagai partner. |
| `sponsor_name_snapshot` | VARCHAR(200) | — | Ya | Nama sponsor untuk display historis. |
| `disclosure_text` | VARCHAR(1000) | — | Ya | Label/keterangan sponsor yang ditampilkan. |
| `display_context` | VARCHAR(80) | — | Ya | Penempatan disclosure pada materi/program. |
| `disclosure_status` | ENUM/VARCHAR(20) | — | Ya | `DRAFT`, `APPROVED`, `PUBLISHED`, `ARCHIVED`. |
| `approved_by_user_id` | UUID | FK `users.id` | Tidak | Reviewer/approver. |
| `published_at` | TIMESTAMP | — | Tidak | Waktu label dipublikasikan. |
| `created_at` | TIMESTAMP | — | Ya | Waktu dibuat. |

**Constraint:** program sponsorship tidak boleh published bila disclosure wajib belum approved; sponsor disclosure tidak boleh digunakan sebagai input tersembunyi untuk ranking/filter/perbandingan organik.

## 6. Relasi Antarentitas

```text
users (PB-02)
  |--< admin_user_roles >-- admin_roles
  |                           |--< admin_role_permissions >-- admin_permissions
  |--< audit_logs (actor / grantor / reviewer / approver)
  |--< system_configuration_versions (creator / reviewer)
  |--< policy_document_versions (creator / reviewer / approver)

policy_documents
  |--< policy_document_versions
user_consents (PB-02/PB-04)
  |-- optional FK policy_document_version_id --> policy_document_versions

b2b_partners (Phase 3)
  |--< b2b_partner_agreements
  |--< b2b_education_programs
          |--< b2b_program_materials --> canonical learning_units (PB-11–PB-13)
          |--< b2b_program_sponsor_disclosures

users / content / subscription / payment / mutual fund / APERD domain data
  --> accessed through owning domain services; no duplicate domain tables in PB-30
```

### 6.1. Penjelasan Relasi

1. Satu `users` dapat mempunyai beberapa role assignment historis.
2. Satu role dapat memiliki beberapa permission melalui `admin_role_permissions`.
3. Satu permission dapat dipakai lebih dari satu role.
4. `audit_logs.actor_user_id` mengarah pada user actor bila actor berupa pengguna; event sistem/integrasi dapat mempunyai actor_user_id null dengan `actor_type` yang sesuai.
5. Satu configuration key mempunyai beberapa versi, tetapi hanya satu versi aktif untuk environment dan waktu efektif yang sama.
6. Satu policy document mempunyai banyak version; versi published tidak diubah in-place.
7. Satu pengguna dapat mempunyai beberapa `user_consents`; tiap record tetap disimpan PB-02/PB-04 dan dapat menunjuk ke versi dokumen tertentu.
8. Satu partner dapat memiliki banyak agreement dan program edukasi.
9. Satu program dapat memiliki banyak materi dan disclosure sponsor.
10. Relasi konten, payment, subscription, product, APERD, dan availability tetap dimiliki tabel domain terkait, bukan disalin ke PB-30.

## 7. Data yang Tidak Boleh Disimpan oleh PB-30

- Password, password hash, OTP plaintext, token sesi, private key, API key, payment secret, dan kredensial integrasi.
- PIN/password bank, kredensial e-wallet, data kartu pembayaran, dan detail rekening bank.
- Dana investasi, nomor RDN, SID, posisi unit penyertaan, atau instruksi transaksi reksa dana.
- Salinan akun pengguna, konten artikel/video, learning progress, subscription, order, payment, product, MI, custodian, APERD, atau availability yang dimiliki modul lain.
- Jawaban mentah risk/readiness atau informasi finansial pengguna pada audit log/dashboard admin umum.
- Full request/response body yang berisi data pribadi atau secret ke `audit_logs`.
- HRIS payload, data payroll, instruksi potongan gaji, atau saldo/investasi karyawan.
- Telemetry mentah yang seharusnya ditangani observability platform, kecuali metadata insiden minimal yang dibutuhkan untuk referensi.

## 8. Business Constraints dan Validasi Data

### 8.1. RBAC dan Role Assignment

- Permission diperiksa di backend untuk setiap request.
- Default deny berlaku apabila permission tidak didefinisikan.
- Role code dan permission code harus unik serta stabil.
- Akun penerima role harus berasal dari `users` dan memenuhi status lifecycle yang diizinkan.
- Pemberian role memiliki actor, waktu, alasan, dan masa berlaku.
- Self-escalation dilarang kecuali ada prosedur kontrol terpisah yang disetujui; kontrol final perlu diputuskan security owner.
- Role/permission built-in tidak dapat dihapus fisik setelah dipakai.

### 8.2. Audit Log

- Audit event dibuat pada server, bukan dari data yang dikirim browser.
- Event minimal memuat actor, action, resource, timestamp, outcome, dan correlation ID bila tersedia.
- Event historis append-only dari aplikasi.
- Metadata harus berupa allow-list/whitelist dan disanitasi.
- Retensi, archive, legal hold, dan akses ekspor audit harus disetujui compliance/security owner.
- Untuk operasi penting lintas-service, gunakan transaksi bersama atau transactional outbox/retry sesuai arsitektur teknis agar business write dan audit tidak terpisah tanpa mekanisme pemulihan.

### 8.3. Konfigurasi

- Hanya key yang terdaftar/diizinkan yang dapat diubah.
- `value_json` harus lolos schema validation.
- Secret tidak boleh disimpan pada tabel konfigurasi biasa.
- Versi aktif tidak boleh diedit in-place; perubahan menghasilkan versi baru.
- Environment configuration harus dipisahkan agar nilai dev/staging tidak tercampur production.

### 8.4. Dokumen Kebijakan

- Dokumen wajib mempunyai owner, code, type, dan version.
- Versi published immutable dan tetap bisa ditelusuri.
- Effective date tidak boleh bertentangan untuk versi yang sejenis tanpa aturan transisi.
- Consent record selalu mempertahankan document version saat pengguna bertindak.
- Pengubahan versi dokumen tidak berarti consent lama otomatis berubah atau dianggap diberikan kembali.

### 8.5. B2B Partnership

- Record B2B hanya dapat dibuat/dipublikasikan ketika modul fase terkait diaktifkan.
- Program aktif harus mempunyai periode, partner owner, dan perjanjian yang berlaku bila diwajibkan.
- Materi program harus dapat ditelusuri ke konten/learning unit atau asset yang diizinkan.
- Disclosure sponsorship harus disetujui sebelum publikasi materi terkait.
- Tidak boleh ada payroll, salary deduction, custody, atau transaksi investasi melalui OrcaPedia.
- Data peserta/pengguna tidak diteruskan kepada mitra tanpa dasar pemrosesan, informasi, dan consent bila consent menjadi dasar yang digunakan.

### 8.6. Compliance Gate Agregasi/Referral

- Status gate berasal dari keputusan legal/compliance yang berwenang dan harus memiliki effective status/record.
- Administrator teknis tidak dapat menyamakan perubahan flag dengan bukti izin regulator.
- Referral, conversion tracking, dan komisi hanya aktif bila kontrak, approved mechanism, dan hak data tersedia.
- Komisi/sponsorship tidak boleh memengaruhi ranking atau filter secara tersembunyi.

## 9. Sumber Data dan Kepemilikan Data

| Data | Source of Truth | PB-30 melakukan |
|---|---|---|
| Akun dan status pengguna | `users` PB-02/account service | Admin read/status action dengan permission; tidak membuat `admin_users`. |
| Session | `user_sessions` PB-03/auth service | Memvalidasi melalui auth service; tidak menyalin token. |
| Consent | `user_consents` PB-02/PB-04 | Menyediakan dokumen versi dan audit; histori consent tetap milik domain akun. |
| Artikel/video/kurikulum/quiz | PB-09–PB-14 | Mengontrol akses petugas dan memanggil API pemilik. |
| Kuota, package, entitlement | PB-12/PB-13/PB-15/PB-20/PB-21 | Memanggil service pemilik, tidak membuat ledger duplikat. |
| Order/payment/subscription | PB-17–PB-20 | Lookup/aksi administratif sesuai API pemilik; tidak memaksa payment success. |
| Produk/MI/custodian/APERD | PB-24–PB-28 | Mengelola melalui modul pemilik; tidak membuat master copy. |
| Referral | PB-29 | Menegakkan gate dan memantau status, bukan menciptakan mekanisme tracking palsu. |
| Audit logs/RBAC/config | PB-30 | Pemilik data. |
| Policy document versions | PB-30 | Pemilik metadata versi; PB-02/PB-04 tetap pemilik consent action. |
| B2B partners/programs | PB-30 (Phase 3) | Pemilik data partnership sesuai kontrak dan fase. |
| Health metrics/logs | Observability platform | Menampilkan ringkasan/ref, bukan wajib disimpan ke tabel bisnis. |

## 10. Data Retention, Privacy, dan Auditability

1. Data role assignment dan audit harus memiliki histori; gunakan revoke/archive, bukan hard delete tanpa kebijakan.
2. `audit_logs` harus mempunyai retention policy, legal hold, dan kontrol export yang disetujui sebelum produksi.
3. Data kontak mitra dibatasi pada kebutuhan operasional dan diakses oleh role yang relevan.
4. Policy version yang telah dipakai dalam consent harus dapat diakses kembali selama masa retensi yang berlaku.
5. Permintaan akses/koreksi/penghapusan data subjek data harus mengikuti workflow dan dasar hukum yang ditinjau; PB-30 tidak menghapus histori yang wajib dipertahankan secara otomatis.
6. Database audit tidak boleh menjadi tempat menyalin payload request/response penuh.

## 11. Dampak terhadap Database Terpusat dan Migration Plan

### 11.1. Entitas Baru Fondasi Phase 1

| Entitas | Keputusan | Keterangan |
|---|---|---|
| `admin_roles` | Baru | Master role admin. |
| `admin_permissions` | Baru | Katalog permission resource/action. |
| `admin_role_permissions` | Baru | Relasi role-permission. |
| `admin_user_roles` | Baru | Assignment role ke `users`. |
| `audit_logs` | Baru | Audit event terpusat append-only. |
| `system_configuration_versions` | Baru | Versi konfigurasi non-secret. |
| `policy_documents` | Baru | Master dokumen kebijakan/disclaimer. |
| `policy_document_versions` | Baru | Versi dokumen kebijakan. |

### 11.2. Entitas Baru Phase 3

| Entitas | Keputusan | Keterangan |
|---|---|---|
| `b2b_partners` | Baru, Phase 3 | Institusi/mitra B2B. |
| `b2b_partner_agreements` | Baru, Phase 3 | Metadata perjanjian. |
| `b2b_education_programs` | Baru, Phase 3 | Program edukasi dan periode. |
| `b2b_program_materials` | Baru, Phase 3 | Mapping materi program. |
| `b2b_program_sponsor_disclosures` | Baru, Phase 3 | Disclosure sponsorship. |

### 11.3. Perubahan pada Entitas Existing

| Entitas existing | Perubahan yang disarankan | Alasan |
|---|---|---|
| `user_consents` PB-02 | Tambah `policy_document_version_id UUID NULL` dengan FK ke `policy_document_versions.id`; pertahankan field lama. | Menautkan consent ke versi spesifik secara eksplisit tanpa menghapus backward compatibility. |
| `users` PB-02 | Tidak perlu tabel/kolom admin khusus untuk role jika assignment dipisahkan melalui `admin_user_roles`. | Satu identity source untuk user dan petugas internal. |
| Domain content/subscription/payment/product | Tidak ada tabel duplikasi dari PB-30. | Data owner tetap berada pada modul terkait. |

### 11.4. Urutan Migration yang Disarankan

1. Pastikan `users` dari PB-02 dan `user_sessions` dari PB-03 tersedia.
2. Buat `admin_roles` dan `admin_permissions`.
3. Buat `admin_role_permissions` dan `admin_user_roles`.
4. Seed role/permission awal yang sudah disetujui PO/security owner; hindari hardcode role check di frontend.
5. Buat `audit_logs` dan uji sanitization serta append-only controls.
6. Buat `system_configuration_versions`.
7. Buat `policy_documents` dan `policy_document_versions`.
8. Tambahkan optional reference pada `user_consents` setelah migration PB-02/PB-04 disepakati.
9. B2B tables di-deploy pada migration phase terpisah ketika program B2B siap.
10. Validasi foreign key, index, migration rollback/forward, dan akses service sebelum release.

## 12. Risiko dan Keputusan yang Belum Final

1. Katalog role/permission dan separation-of-duties belum disahkan.
2. Kebijakan two-person approval untuk perubahan high-risk belum ditetapkan.
3. Retention period audit, backup, archive, legal hold, dan export audit belum ditetapkan.
4. Sumber observability, alerting, incident workflow, dan status health check mengikuti technical stack yang dipilih.
5. Redaksi legal, privacy notice, consent, disclaimer, sponsorship disclosure, dan review cadence memerlukan persetujuan legal/compliance.
6. B2B partner/program entity digunakan setelah fase B2B siap; detail atribut peserta tidak ditambahkan sebelum kebutuhan dan dasar pemrosesannya jelas.
7. Feature gate PAJK/referral harus didasarkan pada keputusan legal/compliance tertulis dan kontrak, bukan asumsi implementasi.
8. Definisi internal user/staff lifecycle serta proses offboarding petugas perlu ditetapkan.

## 13. Referensi dan Traceability

- PRD 5.10 Admin & B2B Education Partnership.
- PRD PB-30 (urutan prioritas ke-9; fondasi Phase 1, B2B lanjutan Phase 3).
- PRD BR-36 sampai BR-54, khususnya BR-44 sampai BR-54.
- PRD NFR 8.1 Security & Authentication, 8.2 Privacy & Data Protection, 8.6 Auditability & Traceability, 8.7 Integration & Interoperability.
- DT-02 User Registration: `users`, `user_consents`, `verification_challenges`.
- DT-03 User Login, Logout & Session Management: `user_sessions`.
- DT-04 User Account Management: penggunaan ulang `users`, `user_consents`, dan audit central PB-30.
- PB-09–PB-29: data domain yang tetap menjadi source of truth modul masing-masing.
