# DT-03: Database Requirement — User Login, Logout & Session Management

## 1. Identitas Dokumentasi

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-03 |
| ID Product Backlog | PB-03 |
| ID User Story | US-03 |
| ID User Flow | UF-03 |
| Nama fitur | User Login, Logout & Session Management |
| Status kebutuhan database | **Perlu** |
| Alasan utama | Sistem perlu menghubungkan sesi autentikasi dengan akun pengguna, memvalidasi status sesi, menyimpan waktu penerbitan/kedaluwarsa, dan mencabut sesi saat logout atau ketika sesi dinyatakan tidak valid. |

## 2. Tujuan Dokumentasi

Dokumen ini mengidentifikasi kebutuhan data persisten untuk PB-03, termasuk penggunaan kembali data akun dari PB-02, pencatatan sesi autentikasi, atribut yang diperlukan, tipe data, constraint, serta hubungan dengan database terpusat OrcaPedia.

DT-03 merupakan dokumentasi kebutuhan data per fitur, bukan instruksi untuk membuat database terpisah. Seluruh kebutuhan data PB-01 sampai PB-30 akan dianalisis dan dinormalisasi menjadi satu skema database terpusat sesuai pendekatan schema-first pada panduan Vibe Coding.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU database.**

PB-03 tidak membuat akun baru, tetapi memerlukan data persisten untuk mengelola siklus sesi. Data akun dan password hash menggunakan kembali entitas `users` dari PB-02. PB-03 menambahkan kebutuhan pencatatan sesi melalui entitas `user_sessions`.

Data yang dibutuhkan meliputi:

1. User ID dan status akun untuk menentukan kelayakan login.
2. Kontak utama dan tipe kontak sebagai identifier login.
3. Password hash untuk verifikasi kata sandi.
4. Waktu login terakhir apabila disimpan pada data pengguna.
5. Identitas sesi unik yang terhubung ke pengguna.
6. Waktu sesi dibuat, aktivitas terakhir, dan kedaluwarsa.
7. Status pencabutan sesi dan alasan pencabutan.
8. Hash token/refresh token atau referensi sesi yang aman, apabila mekanisme tersebut digunakan dalam arsitektur final.
9. Peristiwa autentikasi untuk audit melalui mekanisme terpusat PB-30.

Kata sandi plaintext, access token/refresh token asli, cookie autentikasi, dan secret tidak boleh disimpan sebagai nilai plaintext pada database atau log.

## 4. Data yang Dibutuhkan Fitur

### 4.1. Data Akun yang Digunakan Kembali dari PB-02

| No. | Data | Tipe data | Wajib? | Sumber | Kegunaan pada PB-03 |
|---:|---|---|---|---|---|
| 1 | User ID | uuid | Ya | `users.id` dari PB-02 | Mengidentifikasi akun. |
| 2 | Tipe kontak utama | enum/string | Ya | `users.contact_type` | Menentukan identifier berupa email atau nomor telepon. |
| 3 | Kontak utama | string | Ya | `users.contact_value` | Mencari akun berdasarkan identifier login. |
| 4 | Password hash | string | Ya | `users.password_hash` | Memverifikasi kata sandi yang dimasukkan. |
| 5 | Status akun | enum/string | Ya | `users.account_status` | Memastikan akun ACTIVE sebelum sesi dibuat. |
| 6 | Waktu verifikasi kontak | Date | Tidak | `users.contact_verified_at` | Mendukung pemeriksaan status verifikasi jika diperlukan. |
| 7 | Waktu login terakhir | Date | Tidak | Perluasan terkontrol pada `users.last_login_at` | Menyimpan waktu login berhasil terakhir. |

PB-03 tidak membuat duplikasi tabel akun atau menyimpan ulang kata sandi. Apabila `last_login_at` belum tersedia pada model `users`, penambahannya harus dipertimbangkan sebagai perubahan pada schema terpusat dan diselaraskan dengan PB-04 serta fitur terkait.

### 4.2. Data Sesi yang Dikelola Sistem

| No. | Data | Tipe data | Wajib? | Keterangan |
|---:|---|---|---|---|
| 1 | Session ID | uuid | Ya | Identitas unik sesi. |
| 2 | User ID | uuid | Ya | Referensi akun pemilik sesi. |
| 3 | Session/refresh token hash | string | Bergantung arsitektur | Hash token atau referensi rahasia sesi; token asli tidak disimpan. Tidak diperlukan apabila arsitektur final menggunakan mekanisme lain yang setara dan aman. |
| 4 | Session status | enum/string | Ya | Contoh: ACTIVE, REVOKED, EXPIRED. Dapat pula dihitung dari waktu dan status pencabutan. |
| 5 | Issued at | Date | Ya | Waktu sesi dibuat. |
| 6 | Last activity at | Date | Ya | Waktu aktivitas terakhir yang relevan untuk idle timeout. |
| 7 | Expires at | Date | Ya | Batas waktu sesi berlaku. |
| 8 | Revoked at | Date | Tidak | Waktu sesi dicabut; null jika belum dicabut. |
| 9 | Revocation reason | enum/string | Tidak | Contoh: USER_LOGOUT, ADMIN_REVOKE, SECURITY_ACTION, atau null. |
| 10 | Created at | Date | Ya | Waktu record dibuat. |
| 11 | Updated at | Date | Ya | Waktu record diperbarui. |

### 4.3. Data Audit Autentikasi

Peristiwa login berhasil/gagal, logout, sesi kedaluwarsa, dan pencabutan sesi perlu dapat ditelusuri. Data peristiwa direkomendasikan dikirim ke mekanisme audit/security logging terpusat PB-30 agar PB-03 tidak membuat sistem audit yang berdiri sendiri.

Data minimum yang dapat dicatat sesuai kebutuhan dan kebijakan retensi:

| Data | Tipe data | Keterangan |
|---|---|---|
| Event ID | uuid | Identitas unik peristiwa. |
| User ID | uuid nullable | Diisi jika akun dapat diidentifikasi; null jika identifier tidak terhubung ke akun. |
| Event type | string/enum | LOGIN_SUCCESS, LOGIN_FAILED, LOGOUT, SESSION_EXPIRED, SESSION_REVOKED, RATE_LIMITED. |
| Event time | Date | Waktu peristiwa. |
| Result | string/enum | SUCCESS, FAILED, BLOCKED, atau status yang relevan. |
| Correlation/reference ID | string nullable | Referensi untuk penelusuran teknis tanpa menyimpan token asli. |

Penyimpanan alamat IP, user-agent, atau fingerprint perangkat hanya boleh dilakukan apabila memang diperlukan untuk keamanan, memiliki tujuan dan dasar pemrosesan yang jelas, serta mempunyai kebijakan akses dan retensi. Data tersebut tidak wajib menjadi kolom `user_sessions` secara default.

## 5. Entitas/Tabel Database

### 5.1. Tabel `users` (Menggunakan Kembali Entitas PB-02)

PB-03 menggunakan tabel `users` yang telah diperkenalkan pada DT-02. Tidak boleh membuat tabel pengguna baru.

Field yang digunakan:

| Kolom | Tipe | Kegunaan PB-03 |
|---|---|---|
| id | uuid | Menghubungkan sesi dengan pengguna. |
| contact_type | enum/string | Menentukan email atau nomor telepon. |
| contact_value | string | Identifier login yang sudah dinormalisasi. |
| password_hash | string | Verifikasi kata sandi. |
| account_status | enum/string | Pemeriksaan ACTIVE, PENDING_VERIFICATION, atau SUSPENDED. |
| contact_verified_at | Date nullable | Informasi waktu verifikasi kontak. |
| last_login_at | Date nullable (penambahan yang direkomendasikan) | Waktu login berhasil terakhir. |

**Primary Key:** `users.id`.

**Constraint yang digunakan kembali:** keunikan kombinasi `contact_type` dan `contact_value` mengikuti DT-02. PB-03 tidak mengubah aturan keunikan identifier.

**Catatan:** penambahan `last_login_at` merupakan perluasan pada entitas bersama, bukan tabel baru. Perubahan harus dikoordinasikan dengan pemilik fitur PB-02/PB-04 dan skema database terpusat.

### 5.2. Tabel `user_sessions`

Tabel untuk mencatat sesi autentikasi yang dibuat setelah login berhasil. Satu pengguna dapat memiliki lebih dari satu sesi apabila aplikasi mengizinkan login dari beberapa browser/perangkat secara bersamaan. Kebijakan jumlah sesi maksimum, jika diperlukan, harus ditetapkan terpisah.

| Kolom | Tipe | Wajib? | Keterangan/Aturan |
|---|---|---|---|
| id | uuid | Ya | Primary Key; ID unik sesi. |
| user_id | uuid | Ya | Foreign Key ke `users.id`. |
| session_token_hash | string | Bergantung arsitektur | Hash refresh token/session secret atau referensi aman; tidak menyimpan token asli. Dapat diubah mengikuti keputusan arsitektur autentikasi final. |
| status | enum/string | Ya | ACTIVE, REVOKED, atau EXPIRED; status dapat dihitung/diatur sesuai desain. |
| issued_at | Date | Ya | Waktu sesi diterbitkan. |
| last_activity_at | Date | Ya | Waktu aktivitas terakhir untuk evaluasi idle timeout. |
| expires_at | Date | Ya | Waktu kedaluwarsa absolut sesi/refresh session. |
| revoked_at | Date | Tidak | Waktu sesi dicabut. Null apabila belum dicabut. |
| revocation_reason | enum/string | Tidak | Alasan pencabutan, misalnya USER_LOGOUT atau SECURITY_ACTION. |
| created_at | Date | Ya | Waktu record dibuat. |
| updated_at | Date | Ya | Waktu record diperbarui. |

**Primary Key:** `user_sessions.id`.

**Foreign Key:** `user_sessions.user_id` mengacu ke `users.id`.

**Relasi:** satu pengguna dapat memiliki beberapa sesi (`users` 1:N `user_sessions`).

**Constraint dan index yang disarankan:**

- Index pada `user_id` untuk mengambil sesi milik pengguna.
- Index pada `status` dan `expires_at` untuk validasi dan pembersihan sesi kedaluwarsa.
- Jika `session_token_hash` digunakan, nilai harus unik dan tidak boleh null untuk sesi yang memerlukannya.
- Sesi yang telah dicabut tidak boleh diaktifkan kembali; login berikutnya harus membuat sesi baru.
- Sesi tidak boleh digunakan setelah `expires_at` atau setelah `revoked_at` terisi.

### 5.3. Audit Log Autentikasi (Menggunakan Mekanisme PB-30)

PB-03 menghasilkan peristiwa autentikasi, tetapi penyimpanan audit/security log dikelola oleh mekanisme terpusat PB-30. Detail nama tabel final mengikuti DT-30 dan desain schema terpusat.

Jenis peristiwa yang perlu dapat ditelusuri:

- LOGIN_SUCCESS.
- LOGIN_FAILED.
- LOGOUT.
- SESSION_EXPIRED.
- SESSION_REVOKED.
- RATE_LIMITED.

Jangan membuat tabel audit duplikat pada PB-03 jika PB-30 telah menyediakan entitas audit yang dapat digunakan bersama.

## 6. Relasi Antarentitas

```text
users (PB-02)
  |--< user_sessions (PB-03)
  |--< user_consents (PB-02)
  |--< verification_challenges (PB-02)

central_audit_logs (PB-30)
  <-- authentication events emitted by PB-03
```

| Relasi | Kardinalitas | Penjelasan |
|---|---|---|
| users → user_sessions | One-to-Many | Satu akun dapat mempunyai beberapa sesi autentikasi. |
| users → user_consents | One-to-Many | Relasi existing dari PB-02; dicantumkan untuk konteks, bukan dibuat ulang oleh PB-03. |
| users → verification_challenges | One-to-Many | Relasi existing dari PB-02; PB-03 merujuk ke status akun/verifikasi, bukan mengelola OTP registrasi. |
| PB-03 → audit logs PB-30 | Event/reference | PB-03 mengirim peristiwa autentikasi ke mekanisme audit terpusat. |

## 7. Data yang Tidak Boleh Disimpan

- Kata sandi asli/plaintext.
- Access token atau refresh token asli dalam bentuk plaintext apabila token tersebut merupakan rahasia autentikasi.
- Cookie autentikasi mentah.
- Secret signing JWT atau secret aplikasi di database fitur.
- OTP registrasi; data challenge OTP dikelola PB-02 dan tidak boleh disimpan sebagai plaintext.
- PIN, password bank, kredensial e-wallet, data kartu pembayaran, atau data transaksi investasi.
- Dokumen KYC investasi, SID, nomor RDN, atau informasi kepemilikan unit reksa dana.
- IP address, user-agent, atau fingerprint perangkat tanpa kebutuhan, dasar pemrosesan, kontrol akses, dan kebijakan retensi yang jelas.

## 8. Business Constraints dan Validasi Data

| ID | Entitas/Field | Constraint |
|---|---|---|
| DT-AUTH-01 | users.contact_type | Nilai harus EMAIL atau PHONE sesuai definisi PB-02. |
| DT-AUTH-02 | users.contact_value | Pencarian menggunakan nilai yang dinormalisasi dengan aturan PB-02. |
| DT-AUTH-03 | users.password_hash | Digunakan untuk verifikasi hash; kata sandi plaintext tidak boleh disimpan. |
| DT-AUTH-04 | users.account_status | Hanya ACTIVE yang dapat membuat sesi login. |
| DT-AUTH-05 | user_sessions.user_id | Wajib mengacu pada `users.id` yang valid. |
| DT-AUTH-06 | user_sessions.issued_at | Wajib terisi ketika sesi dibuat. |
| DT-AUTH-07 | user_sessions.expires_at | Harus lebih besar daripada `issued_at`. |
| DT-AUTH-08 | user_sessions.last_activity_at | Tidak boleh lebih awal daripada `issued_at` pada sesi baru. |
| DT-AUTH-09 | user_sessions.revoked_at | Jika terisi, sesi tidak dapat digunakan kembali. |
| DT-AUTH-10 | user_sessions.status | Hanya status yang didefinisikan sistem yang diperbolehkan. |
| DT-AUTH-11 | user_sessions.session_token_hash | Jika digunakan, harus unik dan bukan token asli. |
| DT-AUTH-12 | user_sessions | Sesi ditolak apabila waktu kedaluwarsa terlampaui meskipun cookie/token masih tersimpan di browser. |
| DT-AUTH-13 | Audit event | Tidak boleh menyimpan password, raw token, cookie, atau rahasia autentikasi. |
| DT-AUTH-14 | Session retention | Sesi kedaluwarsa/dicabut mengikuti kebijakan retensi dan pembersihan yang disetujui. |

## 9. Sumber Data dan Kepemilikan Data

| Data | Sumber | Pengelola utama |
|---|---|---|
| User ID | Tabel `users` | PB-02 sebagai pembuat akun; digunakan lintas fitur. |
| Email/nomor telepon | Tabel `users` | PB-02 sebagai data awal; PB-04 untuk perubahan akun sesuai otorisasi. |
| Password hash | Tabel `users` | PB-02 saat registrasi; PB-03 saat verifikasi login. |
| Account status | Tabel `users` | Lifecycle akun; PB-30/admin atau proses terkait sesuai kewenangan. |
| Last login at | Sistem autentikasi | PB-03 memperbarui setelah login berhasil. |
| Session record | Sistem autentikasi | PB-03 membuat, memperbarui aktivitas, dan mencabut. |
| Audit event | Sistem autentikasi | PB-03 menghasilkan event; PB-30 mengelola penyimpanan/pemantauan terpusat. |
| Kebijakan durasi sesi | Konfigurasi keamanan | `tech-stack.md`/PB-30 sesuai persetujuan Product Owner. |

## 10. Asumsi dan Batasan

1. Akun dan password hash telah dibuat oleh PB-02 dan tersimpan pada tabel `users`.
2. Identifier login mengikuti kontak utama yang dipilih saat registrasi, berupa email atau nomor telepon.
3. PB-03 tidak membuat akun atau mengubah kontak utama.
4. PB-03 mengelola sesi dan bukan OTP verifikasi registrasi.
5. Sesi aktif dapat dicabut di server agar logout benar-benar mengakhiri akses, bukan hanya menyembunyikan tampilan di browser.
6. Panduan Vibe Coding memberikan contoh JWT pada cookie `httpOnly`; arsitektur final harus dipastikan melalui `tech-stack.md`. Jika JWT digunakan, desain perlu memutuskan masa berlaku access token, refresh token/session record, rotation, dan revocation.
7. Durasi sesi, idle timeout, jumlah sesi maksimum, serta threshold rate limiting belum ditetapkan sebagai angka final pada PRD dan harus disetujui Product Owner/penanggung jawab keamanan.
8. Pencatatan IP address dan user-agent bukan kebutuhan wajib default; penerapannya bergantung pada kebutuhan keamanan, dasar pemrosesan, dan kebijakan retensi.
9. Fitur reset kata sandi, perubahan kata sandi, MFA, serta daftar/perangkat sesi aktif belum masuk cakupan dasar PB-03 sampai ada keputusan tambahan.
10. Seluruh data sesi dan akun akan dinormalisasi dalam satu `db/schema.prisma`. Nama final model/field dapat mengikuti konvensi implementasi tanpa mengubah makna kebutuhan.

## 11. Dampak terhadap Database Terpusat

- PB-03 menggunakan kembali entitas `users` dari PB-02.
- PB-03 menambahkan entitas `user_sessions` pada schema terpusat.
- PB-03 dapat mengusulkan perluasan `users.last_login_at`; perubahan harus ditinjau dampaknya ke PB-02 dan PB-04.
- PB-03 menggunakan mekanisme audit/security logging PB-30 dan tidak membuat tabel audit duplikat bila entitas terpusat telah tersedia.
- PB-04 harus terus menggunakan entitas `users` yang sama.
- PB-05 sampai PB-08 dapat menghubungkan hasil profil dan dashboard menggunakan `users.id` yang sama.
- Perubahan struktur sesi harus mempertimbangkan strategi token yang ditentukan `tech-stack.md`.
- Vibe Coder harus membaca seluruh DT yang relevan sebelum menyusun satu `db/schema.prisma`, menormalisasi entitas, menentukan PK/FK, dan menghindari duplikasi tabel.
- Setiap perubahan terhadap tabel `users` harus disebutkan dampaknya karena tabel tersebut dipakai banyak fitur.

## 12. Referensi dan Traceability

- PRD: `product/_general/prd.md`
- PB: PB-03 — User Login, Logout & Session Management
- US: `us3-user-login-logout-session-management.md`
- UF: `uf3-user-login-logout-session-management.md`
- Fitur sumber data akun: PB-02 User Registration (`users`, `user_consents`, `verification_challenges`).
- Fitur lanjutan: PB-04 User Account Management.
- Fitur pengelola kontrol/audit: PB-30 Admin, Partnership, Compliance & System Management.

## 13. Catatan untuk Role Terkait

- **System Analyst:** memastikan identifier login konsisten dengan PB-02, status akun diperiksa, dan kebijakan sesi/rate limiting disetujui sebelum implementasi.
- **Vibe Coder:** menggunakan satu schema Prisma terpusat, menormalisasi tabel `user_sessions`, menyimpan token dalam bentuk hash bila disimpan, serta menerapkan validasi dan pencabutan sesi di sisi server.
- **QA:** menguji login email/nomor telepon, akun pending/active/suspended, kredensial salah, rate limiting, sesi valid/kedaluwarsa/dicabut, logout, dan replay sesi lama.
- **Admin/Compliance:** menentukan kontrol akses, retensi audit, kebijakan session, dan prosedur penanganan akun suspended.
