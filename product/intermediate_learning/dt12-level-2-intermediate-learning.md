# DT-12: Level 2 — Intermediate Learning

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-12 |
| ID Product Backlog | PB-12 |
| ID User Story | US-12 |
| ID User Flow | UF-12 |
| Nama fitur | Level 2 — Intermediate Learning |
| Urutan prioritas | 13 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 |
| Keputusan database | **Perlu** |
| Sumber utama | PRD OrcaPedia v1.0 §5–§8, BR-05, BR-12–BR-14, BR-19–BR-20; PB-11 DT-11; PB-15/PB-20 entitlement contract |

## 2. Keputusan Kebutuhan Database

**Perlu database.** PB-12 harus menyimpan pemakaian kuota Level 2 pengguna Free secara konsisten lintas sesi/perangkat, menegakkan batas tiga unit per periode lima jam, mencegah penghitungan ganda atas artikel dan video dalam satu learning unit, serta menyediakan histori yang dapat diaudit. Penyimpanan hanya di localStorage/client tidak dapat menjadi sumber kebenaran kuota karena mudah dimanipulasi dan tidak konsisten lintas perangkat.

PB-12 tidak membuat ulang data user, learning unit, artikel, video, subscription, entitlement paket, atau learning progress. PB-12 menambahkan penyimpanan khusus quota window dan konsumsi unit Level 2. Keputusan akses unlimited bersumber dari PB-15/PB-20; canonical unit berasal dari PB-11; progress/completion berasal dari PB-14.

## 3. Prinsip Data dan Ownership

| Data | Source of truth | Tanggung jawab PB-12 |
|---|---|---|
| Identitas pengguna | `users` PB-02 | FK `user_id`; tidak menyalin profil. |
| Learning unit dan versi | `learning_units`, `learning_unit_versions`, `learning_unit_version_contents` PB-11 | Read/validate referensi kanonis. |
| Artikel dan versi | `education_articles`, `education_article_versions` PB-09 | Tidak menyimpan body atau salinan artikel. |
| Video dan versi | `education_videos`, `education_video_versions` PB-10 | Tidak menyimpan file atau metadata media duplikat. |
| Subscription/package | PB-15/PB-20 | Meminta entitlement; tidak membuat tabel subscription. |
| Quota window & consumption | PB-12 | Source of truth kuota Free Level 2. |
| Learning progress/completion | PB-14 | Mengirim event; tidak menyimpan progress. |
| Audit dan admin permission | PB-30 | Menggunakan audit/RBAC terpusat. |

## 4. Ringkasan Entitas Baru

| Entitas | Keputusan | Fungsi |
|---|---|---|
| `learning_level2_quota_windows` | Baru | Menyimpan periode akses lima jam per pengguna dan state kuota. |
| `learning_level2_quota_consumptions` | Baru | Mencatat konsumsi unik per learning unit dalam window tertentu. |
| `learning_level2_access_decisions` | Baru (audit operasional) | Menyimpan keputusan akses grant/deny untuk troubleshooting dan traceability, tanpa menyimpan token rahasia. |

Tabel quota hanya berlaku untuk jalur Free. Pengguna dengan entitlement unlimited tidak perlu dibuatkan konsumsi Free.

## 5. Entitas/Tabel Database

### 5.1 `learning_level2_quota_windows` — Baru

Mewakili satu periode kuota Level 2 bagi seorang pengguna Free. Window pertama **tidak dibuat saat katalog dibuka**; window dibuat atomik saat konsumsi unit pertama berhasil. `window_started_at` mencatat konsumsi pertama, sedangkan `window_expires_at` tetap kosong sampai konsumsi unit ketiga; saat itu ditetapkan menjadi lima jam setelah konsumsi ketiga, sesuai keputusan untuk mengikuti PRD §5.4. Countdown hanya ditampilkan setelah kuota tiga unit habis.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID window. |
| `user_id` | UUID | FK `users.id` PB-02 | Ya | Pemilik kuota. |
| `window_started_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Awal window berdasarkan waktu server. |
| `window_expires_at` | TIMESTAMP WITH TIME ZONE | — | Tidak | Akhir cooldown; `NULL` sampai konsumsi ketiga, lalu lima jam setelah konsumsi ketiga. |
| `quota_limit` | SMALLINT | — | Ya | Nilai default konfigurasi 3 unit; simpan snapshot agar histori tidak berubah jika konfigurasi berikutnya diperbarui. |
| `window_status` | VARCHAR(20) | — | Ya | `ACTIVE`, `EXPIRED`, `CLOSED`. |
| `created_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu pencatatan. |
| `updated_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu pembaruan. |

**Constraint dan index:**

- `quota_limit > 0`; untuk policy PRD saat ini nilai aktif adalah 3.
- `window_expires_at IS NULL OR window_expires_at > window_started_at`.
- Durasi cooldown adalah 5 jam dan berawal dari konsumsi ketiga; timestamp awal dan akhir disimpan eksplisit.
- Hanya satu window `ACTIVE` per user pada satu waktu; implementasikan partial unique index (`user_id`) untuk `window_status = ACTIVE`.
- Index (`user_id`, `window_status`), (`user_id`, `window_expires_at DESC`).
- Pembuatan window harus transaction-safe agar dua request awal tidak membuat dua window aktif.
- `user_id` FK `ON DELETE RESTRICT`; penghapusan akun mengikuti kebijakan retensi PB-30/PB-02.
- Window yang expired tidak dihapus hanya untuk mengembalikan kuota; histori dipertahankan sesuai retention policy.

### 5.2 `learning_level2_quota_consumptions` — Baru

Mencatat satu konsumsi untuk satu canonical learning unit dalam satu window. Baris ini tidak mewakili jumlah artikel/video yang dibuka. Satu `learning_unit_id` hanya boleh muncul sekali per window untuk user tersebut.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID konsumsi. |
| `quota_window_id` | UUID | FK `learning_level2_quota_windows.id` | Ya | Window yang mengalokasikan slot. |
| `user_id` | UUID | FK `users.id` PB-02 | Ya | Denormalisasi terkontrol untuk query dan validasi ownership; harus cocok dengan pemilik window. |
| `learning_unit_id` | UUID | FK `learning_units.id` PB-11 | Ya | Identitas kanonis unit, bukan media ID atau version ID. |
| `learning_unit_version_id` | UUID | FK `learning_unit_versions.id` PB-11 | Ya | Versi yang diberikan pada access grant pertama; histori versi tetap dapat ditelusuri. |
| `consumed_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Timestamp server saat slot dikonsumsi. |
| `consumption_status` | VARCHAR(20) | — | Ya | `CONSUMED`, `REVERSED`, `ADJUSTED`; perubahan wajib audit. |
| `idempotency_key` | VARCHAR(120) | UNIQUE | Ya | Kunci untuk retry request yang sama; tidak berisi secret. |
| `reversal_reason` | VARCHAR(500) | — | Tidak | Alasan jika slot dikembalikan melalui proses resmi. |
| `reversed_at` | TIMESTAMP WITH TIME ZONE | — | Tidak | Waktu reversal. |
| `created_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu record dibuat. |

**Constraint dan index:**

- Unique (`quota_window_id`, `learning_unit_id`) untuk mencegah unit sama dihitung dua kali pada window yang sama.
- Unique (`idempotency_key`) untuk idempotensi request.
- `consumption_status` hanya menerima code set yang disepakati.
- `REVERSED` mensyaratkan `reversal_reason` dan `reversed_at` terisi.
- `user_id` harus sama dengan `learning_level2_quota_windows.user_id`; enforce melalui composite FK atau service transaction plus constraint yang sesuai DBMS.
- `learning_unit_id` harus merujuk master PB-11 dengan level `LEVEL_2` pada waktu konsumsi.
- `learning_unit_version_id` harus milik `learning_unit_id` yang sama dan berstatus published ketika access grant dilakukan.
- Index (`user_id`, `consumed_at DESC`), (`quota_window_id`, `consumption_status`), (`learning_unit_id`).
- FK user, window, unit, versi memakai `ON DELETE RESTRICT`.
- Slot terpakai dihitung dari konsumsi berstatus `CONSUMED`; reversal hanya melalui operasi service berizin dan audit, tidak dapat dilakukan oleh pengguna.

### 5.3 `learning_level2_access_decisions` — Baru

Menyimpan ringkasan keputusan otorisasi untuk observability, troubleshooting, dan audit. Tabel ini bukan sumber kebenaran entitlement maupun kuota; hasil perhitungan harus tetap dapat direkonstruksi dari PB-15/PB-20 dan tabel quota window/consumption.

| Kolom | Tipe Data | PK/FK | Wajib | Keterangan/Constraint |
|---|---|---|---|---|
| `id` | UUID | PK | Ya | ID keputusan. |
| `user_id` | UUID | FK `users.id` PB-02 | Ya | Pengguna yang meminta akses. |
| `learning_unit_id` | UUID | FK `learning_units.id` PB-11 | Ya | Unit yang diminta. |
| `learning_unit_version_id` | UUID | FK `learning_unit_versions.id` PB-11 | Tidak | Versi yang diminta/diizinkan jika tersedia. |
| `quota_window_id` | UUID | FK `learning_level2_quota_windows.id` | Tidak | Diisi untuk jalur Free; NULL untuk unlimited atau keputusan sebelum window dibuat. |
| `access_path` | VARCHAR(20) | — | Ya | `FREE_QUOTA`, `SUBSCRIPTION_UNLIMITED`. |
| `decision_status` | VARCHAR(20) | — | Ya | `GRANTED`, `DENIED`, `ERROR`. |
| `reason_code` | VARCHAR(50) | — | Ya | Misalnya `QUOTA_AVAILABLE`, `ALREADY_CONSUMED`, `QUOTA_EXHAUSTED`, `SUBSCRIPTION_ACTIVE`, `NOT_PUBLISHED`, `ENTITLEMENT_UNAVAILABLE`. |
| `entitlement_reference` | VARCHAR(120) | — | Tidak | Referensi opaque dari PB-15/PB-20; bukan salinan detail pembayaran. |
| `request_id` | VARCHAR(120) | UNIQUE | Ya | Trace/request identifier untuk idempotensi observability. |
| `decided_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu keputusan server. |
| `created_at` | TIMESTAMP WITH TIME ZONE | — | Ya | Waktu record dibuat. |

**Constraint dan index:**

- `access_path` hanya menerima `FREE_QUOTA`, `SUBSCRIPTION_UNLIMITED`.
- `decision_status` hanya menerima `GRANTED`, `DENIED`, `ERROR`.
- `reason_code` berasal dari katalog kode yang dikelola aplikasi; jangan menyimpan pesan error mentah berisi data pribadi.
- `request_id` unik untuk mencegah catatan keputusan ganda pada retry yang sama.
- Index (`user_id`, `decided_at DESC`), (`learning_unit_id`, `decided_at DESC`), (`decision_status`, `decided_at DESC`).
- FK memakai `ON DELETE RESTRICT`; retensi dan anonimisasi mengikuti PB-30.
- Jangan menyimpan password, OTP, access token, session token, payment credential, atau payload penuh provider.

## 6. Relasi Antar-Entitas

```text
users (PB-02)
  |--< learning_level2_quota_windows
  |       |--< learning_level2_quota_consumptions
  |       |--< learning_level2_access_decisions
  |
  |--< learning_level2_quota_consumptions
  |       |--> learning_units.id (PB-11 canonical)
  |       |--> learning_unit_versions.id (PB-11)
  |
  |--< learning_level2_access_decisions
          |--> learning_units.id (PB-11)
          |--> learning_unit_versions.id (PB-11, optional)
          |--> learning_level2_quota_windows.id (optional)

Entitlement (PB-15/PB-20)
  |-- read-only decision: Basic/Plus/Premium active => unlimited

learning_units (PB-11)
  |--< learning_unit_versions
          |--< learning_unit_version_contents
                  |--> education_article_versions (PB-09)
                  |--> education_video_versions (PB-10)

PB-14 Progress Service
  |<-- activity event from PB-12; progress/completion stored by PB-14
```

## 7. Aturan Perhitungan Kuota

### 7.1 Kuota Free

- Maksimum konsumsi aktif per window: **3 `learning_unit_id` unik**.
- Durasi window: **5 jam**.
- Slot terpakai dihitung dari jumlah `CONSUMED` unik dalam window aktif.
- Sisa kuota = `quota_limit - COUNT(CONSUMED unique learning_unit_id)`.
- Re-access unit yang sama tidak menambah hitungan.
- Article/video dalam satu unit sama menggunakan satu `learning_unit_id`; tidak boleh menghitung berdasarkan `article_version_id` atau `video_version_id`.
- Window dan konsumsi menggunakan waktu server.

### 7.2 Unlimited Subscriber

- Entitlement aktif Basic/Plus/Premium menghasilkan `SUBSCRIPTION_UNLIMITED`.
- PB-12 tidak membuat quota window atau consumption untuk akses unlimited.
- Paket, status, tanggal mulai/akhir, dan entitlement tetap dikelola PB-15/PB-20.
- Jika subscription tidak aktif, sistem kembali ke jalur Free sesuai policy transisi yang disetujui.

### 7.3 Reset Mechanism — Diputuskan

Keputusan implementasi mengikuti PRD §5.4: tiga unit Level 2 dikonsumsi terlebih dahulu, kemudian cooldown lima jam dimulai pada konsumsi unit ketiga. Sebelum konsumsi ketiga, `window_expires_at` bernilai `NULL` dan UI tidak menampilkan hitung mundur. Setelah cooldown berakhir, kuota tiga unit tersedia kembali. Window dan konsumsi tetap menggunakan waktu server pada produksi.

## 8. Integritas, Concurrency, dan Idempotency

1. Validasi entitlement dan konsumsi dilakukan backend; frontend hanya menampilkan hasil.
2. Membuat window aktif harus transaction-safe dan hanya menghasilkan satu window aktif per user.
3. Mengalokasikan slot dan insert consumption harus dalam satu transaksi DB.
4. Unique (`quota_window_id`, `learning_unit_id`) mencegah konsumsi unit ganda.
5. Unique `idempotency_key` mencegah retry menggandakan konsumsi.
6. Pada slot terakhir dan request paralel, conditional update/row lock harus memastikan hanya satu request berhasil.
7. Jam perangkat tidak digunakan untuk menentukan reset.
8. Reversal slot memerlukan permission, reason, timestamp, dan audit PB-30.
9. Ketika quota service tidak dapat memastikan state, akses unit baru untuk Free harus fail-closed.
10. Subscription unlimited harus diverifikasi melalui kontrak resmi PB-15/PB-20; klaim dari client tidak diterima.

## 9. Data yang Tidak Disimpan PB-12

- Isi artikel, file video, subtitle, dan transkrip.
- Master learning unit, kurikulum, dan media mapping.
- Password, OTP, session token, access token, dan credential.
- Snapshot lengkap subscription, invoice, payment, atau metode pembayaran.
- Progress baca/tonton, completion, skor kuis, dan assessment.
- Profil risiko, financial readiness, dan jawaban asesmen.
- Informasi investasi atau transaksi reksa dana pengguna.

## 10. Retensi, Privacy, dan Audit

- Quota consumption dan access decision merupakan data aktivitas pengguna; batasi akses sesuai purpose dan role.
- Jangan mengumpulkan device fingerprint/IP detail kecuali ada kebutuhan keamanan yang disetujui dan kebijakan privasi mendukung.
- Retensi historis ditentukan kebijakan PB-30 dan kewajiban yang berlaku; reset tidak berarti menghapus histori.
- Pengguna tidak dapat mengedit atau menghapus konsumsi melalui UI.
- Operasi koreksi/reversal oleh petugas harus tercatat dalam audit log PB-30.
- Sediakan minimisasi/anonimisasi sesuai lifecycle data dan hak subjek data yang berlaku.

## 11. Dampak terhadap Database Terpusat

| Modul | Dampak |
|---|---|
| `users` PB-02 | FK saja; tidak mengubah struktur user. |
| `learning_units` / `learning_unit_versions` PB-11 | FK/read; tidak membuat master duplikat. |
| `education_article_versions` PB-09 | Tidak menyimpan konten ulang. |
| `education_video_versions` PB-10 | Tidak menyimpan asset ulang. |
| Subscription/entitlement PB-15/PB-20 | Read-only integration contract; tidak membuat tabel subscription kedua. |
| Learning progress PB-14 | Event integration saja; tidak membuat progress table. |
| Audit/RBAC PB-30 | Menggunakan permission dan audit terpusat; `learning_level2_access_decisions` hanya operational trace PB-12. |
| PB-08 Dashboard | Membaca status kuota dari endpoint PB-12; tidak menyimpan cache sebagai source of truth. |

### Migration Dependency

1. Pastikan migration PB-02 `users` tersedia.
2. Pastikan migration PB-11 canonical `learning_units` dan `learning_unit_versions` tersedia.
3. Buat `learning_level2_quota_windows`.
4. Buat `learning_level2_quota_consumptions` beserta unique constraints.
5. Buat `learning_level2_access_decisions`.
6. Integrasikan read-only entitlement contract PB-15/PB-20.
7. Integrasikan event contract PB-14.
8. Tambahkan seed konfigurasi quota `limit = 3`, `duration = 5 hours` setelah mekanisme reset disetujui PO.

## 12. Kontrak Data/API yang Disarankan

**Quota status response (contoh konseptual; `windowStartedAt` dan `windowExpiresAt` dapat bernilai `null` sebelum konsumsi pertama):**

```json
{
  "accessPath": "FREE_QUOTA",
  "quotaLimit": 3,
  "consumedUnits": 2,
  "remainingUnits": 1,
  "windowStartedAt": "server-timestamp",
  "windowExpiresAt": "server-timestamp",
  "serverTime": "server-timestamp"
}
```

**Access decision response:**

```json
{
  "decision": "GRANTED",
  "learningUnitId": "uuid",
  "accessPath": "FREE_QUOTA",
  "consumptionCreated": true,
  "remainingUnits": 0,
  "resetAt": "server-timestamp"
}
```

Nilai di atas hanya contoh struktur payload, bukan data aktual atau timestamp yang ditetapkan.

## 13. Keputusan yang Memerlukan Persetujuan Product Owner

| ID | Keputusan | Rekomendasi SA | Status |
|---|---|---|---|
| DEC-12-01 | Mekanisme window lima jam | Mulai cooldown lima jam setelah konsumsi unit ketiga, sesuai PRD §5.4 | Diputuskan untuk implementasi 18 Desember 2026 |
| DEC-12-02 | Momen kuota dikonsumsi | Access grant pertama untuk unit baru | Pending PO |
| DEC-12-03 | Re-access unit dalam window | Tidak mengurangi slot kedua kali | Selaras BR-20; detail policy pending |
| DEC-12-04 | Gagal load media setelah konsumsi | Slot dapat dikembalikan hanya melalui rule terkontrol/audit | Pending PO |
| DEC-12-05 | Subscription expired di tengah window | Mulai window Free ketika akses berikutnya diminta | Pending PO |
| DEC-12-06 | Retensi histori kuota | Ikuti retention policy PB-30 | Pending policy |

## 14. Definition of Done

- Semua tiga tabel PB-12 terdefinisi dan migration dependency dipenuhi.
- Constraint unik mencegah konsumsi learning unit ganda dalam window.
- Quota calculation server-side, atomik, idempotent, dan lintas perangkat.
- Entitlement unlimited bersumber dari PB-15/PB-20.
- Artikel/video satu learning unit tidak menghabiskan kuota dua kali.
- PB-14 tetap menjadi pemilik progress/completion.
- Error, retry, reset, expired subscription, dan concurrent request diuji.
- Semua open decision yang memengaruhi implementasi telah diputuskan PO.
