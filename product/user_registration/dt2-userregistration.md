# DT-02: Database Requirement — User Registration

## 1. Identitas Dokumentasi

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-02 |
| ID Product Backlog | PB-02 |
| ID User Story | US-02 |
| ID User Flow | UF-02 |
| Nama fitur | User Registration |
| Status kebutuhan database | **Perlu** |
| Alasan utama | Fitur membuat akun pengguna, menyimpan identitas akun, status verifikasi, hash kata sandi, serta bukti versi dan waktu persetujuan syarat penggunaan/pemberitahuan privasi. Data tersebut harus tersedia setelah pengguna menutup halaman atau berpindah perangkat. |

## 2. Tujuan Dokumentasi

Dokumen ini mengidentifikasi data persisten yang diperlukan oleh PB-02 User Registration, atribut setiap entitas, tipe data, aturan validasi, serta relasi dengan entitas yang akan digunakan oleh fitur lain. Dokumen DT-02 merupakan kebutuhan data per fitur dan bukan instruksi untuk membuat database terpisah.

Seluruh rancangan PB-01 sampai PB-30 akan dianalisis dan dinormalisasi menjadi satu skema database terpusat, sesuai pendekatan schema-first pada panduan Vibe Coding.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU database.**

PB-02 membuat akun yang harus tetap tersedia setelah proses registrasi selesai. Sistem perlu menyimpan:

1. Identitas dasar pengguna.
2. Kontak utama dan tipe kontak yang digunakan.
3. Hash kata sandi.
4. Status akun dan waktu verifikasi kontak.
5. Catatan persetujuan/pengakuan syarat penggunaan serta pemberitahuan privasi, termasuk versi dokumen dan waktu tindakan.
6. Riwayat challenge verifikasi untuk memastikan kode memiliki masa berlaku, batas percobaan, pengiriman ulang, dan pencegahan penggunaan ulang kode.

Data yang bersifat sementara seperti kode OTP asli tidak boleh disimpan sebagai plaintext. Pada mode demo, kode tetap `123456` hanya untuk simulasi; mekanisme ini tidak boleh diterapkan pada produksi.

## 4. Data yang Dibutuhkan Fitur

### 4.1. Data Input Pengguna

| No. | Data | Tipe data | Wajib? | Validasi/Aturan | Sumber |
|---:|---|---|---|---|---|
| 1 | Nama lengkap | string | Ya | Tidak boleh kosong; panjang dan karakter mengikuti aturan validasi aplikasi. | Input pengguna |
| 2 | Kontak utama | string | Ya | Berupa email atau nomor telepon; format divalidasi sesuai tipe kontak. | Input pengguna |
| 3 | Tipe kontak | enum/string | Ya | EMAIL atau PHONE; ditentukan dari format/pilihan pengguna. | Sistem dari input |
| 4 | Kata sandi | string (transien) | Ya | Mengikuti kebijakan kata sandi; nilai asli hanya digunakan saat proses hashing. | Input pengguna |
| 5 | Konfirmasi kata sandi | string (transien) | Ya | Harus sama dengan kata sandi; tidak perlu disimpan sebagai data permanen. | Input pengguna |
| 6 | Persetujuan syarat penggunaan | boolean | Ya | Harus true sebelum registrasi diproses. | Tindakan pengguna |
| 7 | Pengakuan/penerimaan pemberitahuan privasi | boolean | Ya | Harus terpenuhi sesuai desain persetujuan dan dasar pemrosesan yang berlaku. | Tindakan pengguna |
| 8 | Versi syarat penggunaan | string | Ya | Versi dokumen yang ditampilkan ketika persetujuan diberikan. | Konfigurasi sistem |
| 9 | Versi pemberitahuan privasi | string | Ya | Versi dokumen yang ditampilkan ketika pengakuan/penerimaan diberikan. | Konfigurasi sistem |

### 4.2. Data yang Dibuat atau Dikelola Sistem

| No. | Data | Tipe data | Keterangan |
|---:|---|---|---|
| 1 | User ID | uuid | Identitas unik akun. |
| 2 | Password hash | string | Hasil hashing kata sandi; bukan kata sandi asli. |
| 3 | Account status | enum/string | Contoh: PENDING_VERIFICATION, ACTIVE, SUSPENDED. |
| 4 | Contact verified at | Date | Waktu kontak utama berhasil diverifikasi; null sebelum verifikasi. |
| 5 | Created at | Date | Waktu akun dibuat. |
| 6 | Updated at | Date | Waktu data akun terakhir diperbarui. |
| 7 | Consent record ID | uuid | Identitas catatan persetujuan/pengakuan. |
| 8 | Accepted at | Date | Waktu tindakan persetujuan/pengakuan dilakukan. |
| 9 | Verification challenge ID | uuid | Identitas setiap challenge verifikasi. |
| 10 | OTP hash | string | Representasi hash kode verifikasi; OTP plaintext tidak disimpan. |
| 11 | OTP expires at | Date | Batas waktu berlakunya kode. |
| 12 | Attempt count | number:int | Jumlah percobaan verifikasi pada challenge. |
| 13 | Consumed at | Date | Waktu challenge berhasil digunakan; null jika belum digunakan. |

## 5. Entitas/Tabel Database

### 5.1. Tabel `users`

Tabel utama untuk menyimpan akun OrcaPedia. Tabel ini akan digunakan kembali oleh PB-03, PB-04, PB-05, PB-08, PB-14, PB-15, PB-16, dan fitur lain yang memerlukan identitas pengguna.

| Kolom | Tipe | Wajib? | Keterangan/Aturan |
|---|---|---|---|
| id | uuid | Ya | Primary Key; ID unik pengguna. |
| full_name | string | Ya | Nama lengkap dari input registrasi. |
| contact_type | enum/string | Ya | EMAIL atau PHONE. |
| contact_value | string | Ya | Kontak utama yang telah dinormalisasi. |
| password_hash | string | Ya | Hash kata sandi; tidak boleh menyimpan plaintext. |
| account_status | enum/string | Ya | PENDING_VERIFICATION, ACTIVE, atau SUSPENDED sesuai lifecycle akun. |
| contact_verified_at | Date | Tidak | Waktu verifikasi kontak berhasil. Null ketika belum diverifikasi. |
| created_at | Date | Ya | Timestamp pembuatan akun. |
| updated_at | Date | Ya | Timestamp pembaruan data akun. |

**Primary Key:** `users.id`.

**Unique Constraint:** kombinasi `contact_type` dan `contact_value` harus unik setelah normalisasi agar email/nomor telepon yang sama tidak dapat digunakan untuk membuat akun duplikat pada tipe kontak yang sama.

**Index yang disarankan:** indeks unik pada (`contact_type`, `contact_value`) dan indeks pada `account_status` bila diperlukan untuk pencarian akun pending/aktif.

### 5.2. Tabel `user_consents`

Tabel untuk merekam tindakan persetujuan/pengakuan dokumen yang dilakukan pengguna pada saat registrasi. Tabel dibuat terpisah agar versi dokumen dan waktu persetujuan dapat ditelusuri serta perubahan versi dokumen tidak menghapus bukti versi sebelumnya.

| Kolom | Tipe | Wajib? | Keterangan/Aturan |
|---|---|---|---|
| id | uuid | Ya | Primary Key; ID unik catatan consent. |
| user_id | uuid | Ya | Foreign Key ke `users.id`. |
| consent_type | enum/string | Ya | Contoh: TERMS_OF_SERVICE atau PRIVACY_NOTICE_ACKNOWLEDGEMENT. |
| document_version | string | Ya | Versi dokumen yang ditampilkan. |
| accepted | boolean | Ya | Bernilai true untuk tindakan wajib yang berhasil direkam. |
| accepted_at | Date | Ya | Waktu persetujuan/pengakuan. |
| created_at | Date | Ya | Waktu record dibuat. |

**Primary Key:** `user_consents.id`.

**Foreign Key:** `user_consents.user_id` mengacu ke `users.id`.

**Relasi:** satu pengguna dapat memiliki beberapa catatan persetujuan (`users` 1:N `user_consents`).

**Catatan:** persetujuan pemasaran/promosi yang bersifat opsional, apabila kelak dibuat, harus mempunyai `consent_type` terpisah dan tidak boleh dianggap sebagai syarat wajib registrasi.

### 5.3. Tabel `verification_challenges`

Tabel untuk mengelola OTP atau challenge verifikasi kontak. Challenge dibuat ketika akun menunggu verifikasi dan digunakan untuk mengatur masa berlaku, jumlah percobaan, pengiriman ulang, serta pencegahan penggunaan ulang kode.

| Kolom | Tipe | Wajib? | Keterangan/Aturan |
|---|---|---|---|
| id | uuid | Ya | Primary Key; ID unik challenge. |
| user_id | uuid | Ya | Foreign Key ke `users.id`. |
| channel | enum/string | Ya | EMAIL atau SMS/kanal yang dikonfigurasi sesuai `contact_type`. |
| otp_hash | string | Ya | Hash kode OTP; tidak menyimpan kode plaintext. Pada mode demo, implementasi tetap harus menghindari penyimpanan kode rahasia secara permanen. |
| expires_at | Date | Ya | Waktu kedaluwarsa challenge. |
| attempts_used | number:int | Ya | Jumlah percobaan yang telah dilakukan; nilai awal 0. |
| max_attempts | number:int | Ya | Batas percobaan untuk challenge tersebut. |
| resend_count | number:int | Ya | Jumlah permintaan pengiriman ulang yang tercatat sesuai kebijakan. |
| sent_at | Date | Tidak | Waktu challenge dikirim; dapat null pada mode demo sebelum ditampilkan. |
| consumed_at | Date | Tidak | Waktu challenge berhasil digunakan; null jika belum digunakan. |
| invalidated_at | Date | Tidak | Waktu challenge dinonaktifkan/dibatalkan; null jika masih dapat digunakan. |
| created_at | Date | Ya | Waktu challenge dibuat. |

**Primary Key:** `verification_challenges.id`.

**Foreign Key:** `verification_challenges.user_id` mengacu ke `users.id`.

**Relasi:** satu pengguna dapat mempunyai beberapa riwayat challenge (`users` 1:N `verification_challenges`). Hanya challenge terbaru yang masih aktif dan belum kedaluwarsa yang boleh dipakai untuk verifikasi.

**Catatan keamanan:** OTP plaintext tidak boleh dicatat pada database, application log, analytics, atau error report. Challenge yang sudah kedaluwarsa/terpakai/dibatalkan tidak boleh digunakan kembali.

## 6. Relasi Antarentitas

```text
users
  |--< user_consents
  |--< verification_challenges
```

| Relasi | Kardinalitas | Penjelasan |
|---|---|---|
| users → user_consents | One-to-Many | Satu pengguna dapat memiliki beberapa catatan persetujuan untuk jenis dan versi dokumen yang berbeda. |
| users → verification_challenges | One-to-Many | Satu pengguna dapat memiliki beberapa challenge, misalnya karena kode kedaluwarsa atau dikirim ulang. |

`users` adalah entitas induk. `user_consents` dan `verification_challenges` tidak boleh berdiri tanpa referensi pengguna yang valid.

## 7. Data yang Tidak Boleh Disimpan oleh PB-02

- Kata sandi asli/plaintext.
- Kode OTP asli/plaintext setelah proses pembuatan/pengiriman.
- Dokumen KYC investasi yang menjadi tanggung jawab APERD.
- SID, nomor RDN, rekening investasi, dan data kepemilikan unit penyertaan.
- Informasi kartu pembayaran, PIN, password bank, atau kredensial e-wallet.
- Data yang tidak diperlukan untuk pembentukan akun dan verifikasi kontak.

## 8. Business Constraints dan Validasi Data

| ID | Entitas/Field | Constraint |
|---|---|---|
| DT-REG-01 | users.full_name | Wajib diisi dan lolos validasi input. |
| DT-REG-02 | users.contact_type | Hanya nilai EMAIL atau PHONE yang diizinkan. |
| DT-REG-03 | users.contact_value | Wajib, dinormalisasi, dan unik bersama contact_type. |
| DT-REG-04 | users.password_hash | Wajib; hanya hash yang boleh disimpan. |
| DT-REG-05 | users.account_status | Akun baru berstatus PENDING_VERIFICATION jika verifikasi diwajibkan. |
| DT-REG-06 | users.contact_verified_at | Diisi setelah verifikasi berhasil; tidak boleh diisi sebelum itu. |
| DT-REG-07 | user_consents.accepted | Catatan persetujuan/pengakuan wajib hanya dibuat jika tindakan pengguna telah dilakukan. |
| DT-REG-08 | user_consents.document_version | Harus mengacu pada versi dokumen yang benar-benar ditampilkan pada saat tindakan. |
| DT-REG-09 | verification_challenges.otp_hash | Tidak menyimpan OTP plaintext. |
| DT-REG-10 | verification_challenges.expires_at | Harus lebih besar dari waktu challenge dibuat. |
| DT-REG-11 | verification_challenges.attempts_used | Tidak boleh negatif dan tidak boleh melewati max_attempts untuk tetap valid. |
| DT-REG-12 | verification_challenges.consumed_at | Setelah terisi, challenge tidak dapat digunakan kembali. |

## 9. Sumber Data dan Kepemilikan Data

| Data | Sumber | Pengelola utama |
|---|---|---|
| Nama lengkap | Input pengunjung | PB-02 User Registration; perubahan selanjutnya PB-04 |
| Kontak utama | Input pengunjung | PB-02; perubahan selanjutnya PB-04 |
| Kata sandi | Input pengunjung, lalu di-hash | PB-02 saat pembuatan; autentikasi selanjutnya PB-03 |
| Status akun | Sistem | PB-02 saat registrasi; lifecycle akun lintas fitur |
| Versi syarat penggunaan | Konfigurasi dokumen | PB-30/Admin/Compliance |
| Versi pemberitahuan privasi | Konfigurasi dokumen | PB-30/Admin/Compliance |
| Waktu persetujuan | Sistem saat tindakan pengguna | PB-02 dan audit/compliance terkait |
| OTP challenge | Sistem verifikasi | PB-02; implementasi provider pada tahap produksi |

## 10. Asumsi dan Batasan

1. Form registrasi MVP menggunakan satu kontak utama berupa email atau nomor telepon.
2. Kontak kedua/sekunder, jika diperlukan, dapat ditambahkan pada PB-04 User Account Management.
3. OTP demo menggunakan kode `123456` dan hanya berlaku pada lingkungan demo/pengujian.
4. Produksi memerlukan kode OTP yang dibuat secara aman serta penyedia pengiriman email/SMS/kanal lain yang dikonfigurasi.
5. Nilai masa berlaku 5 menit, cooldown 60 detik, dan maksimum 5 percobaan merupakan rekomendasi awal yang dapat dikonfigurasi dan memerlukan persetujuan Product Owner.
6. Kata sandi minimum 8 karakter merupakan rekomendasi awal yang harus diselaraskan dengan kebijakan keamanan pada `tech-stack.md`.
7. PB-02 tidak mengelola sesi login; sesi merupakan tanggung jawab PB-03.
8. PB-02 tidak melakukan KYC atau pembukaan rekening investasi.
9. Record akun pending harus dapat dilanjutkan proses verifikasinya tanpa membuat akun duplikat.
10. Masa retensi data challenge yang sudah kedaluwarsa/terpakai harus ditetapkan pada kebijakan retensi dan keamanan; data tersebut tidak disimpan tanpa batas waktu.

## 11. Dampak terhadap Database Terpusat

- PB-02 memperkenalkan entitas utama `users` yang akan direferensikan oleh PB-03 sampai fitur personal lain.
- PB-02 memperkenalkan `user_consents` untuk bukti persetujuan/pengakuan dokumen.
- PB-02 memperkenalkan `verification_challenges` untuk proses verifikasi kontak.
- PB-03 harus menggunakan entitas `users` yang sama, bukan membuat tabel akun baru.
- PB-04 harus memperbarui entitas pengguna yang sama dan menambahkan data profil/kontak sekunder jika disetujui, bukan menduplikasi identitas pengguna.
- PB-30 dapat mengelola dokumen versi, kebijakan privasi, serta audit log secara terpusat.
- Seluruh entitas akan dinormalisasi ke satu `db/schema.prisma`; nama final model/field dapat mengikuti konvensi implementasi, tetapi makna dan constraint harus konsisten dengan DT ini.
- Perubahan tabel yang digunakan fitur lain harus ditinjau dampaknya sebelum migrasi.

## 12. Referensi dan Traceability

- PRD: `product/_general/prd.md`
- PB: PB-02 — User Registration
- US: `us2-userregistration.md`
- UF: `uf2-userregistration.md`
- Flowchart visual: `fc2-userregistration.png`
- Fitur yang menggunakan kembali data pengguna: PB-03, PB-04, PB-05 sampai PB-08, PB-14 sampai PB-20, serta PB-30.

## 13. Catatan untuk Role Terkait

- **System Analyst:** memastikan kebutuhan akun, consent, dan verification challenge konsisten dengan US/UF dan tidak menambahkan data KYC investasi.
- **Vibe Coder:** menormalisasi kontak, menerapkan unique constraint, menyimpan password hash, mengelola OTP secara aman, serta menggunakan schema database terpusat.
- **QA:** menguji keunikan kontak, status pending/active, bukti consent, challenge kedaluwarsa/terpakai, dan larangan penyimpanan plaintext.
- **Admin/Compliance:** memastikan versi syarat penggunaan dan pemberitahuan privasi yang ditampilkan benar, serta mengelola kebijakan retensi dan audit sesuai kewenangan.
