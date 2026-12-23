# UF-02: User Flow — User Registration

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-02 |
| ID Product Backlog | PB-02 |
| ID User Story | US-02 |
| Nama fitur | User Registration |
| Aktor utama | Pengunjung yang belum memiliki akun (Visitor) |
| Tujuan alur | Membuat akun OrcaPedia, memverifikasi kontak apabila diwajibkan, dan memperoleh status akun Active. |
| Kondisi autentikasi | Pengunjung belum login dan belum memiliki akun aktif. |
| Status database | Perlu |

## 2. Tujuan

Menggambarkan urutan proses pengunjung saat membuat akun OrcaPedia, mulai dari membuka form registrasi, mengisi data, menyetujui syarat penggunaan dan pemberitahuan privasi, memvalidasi kontak, melakukan verifikasi OTP, hingga akun berstatus Active dan pengguna diarahkan ke halaman Login PB-03.

## 3. Aktor dan Sistem yang Terlibat

| Aktor/Sistem | Peran |
|---|---|
| Visitor | Mengisi data registrasi, menyetujui ketentuan, dan memasukkan kode verifikasi. |
| OrcaPedia Web Application | Menampilkan form, memvalidasi input, menyimpan akun pending, dan menampilkan hasil proses. |
| User Registration Service | Memeriksa keunikan kontak, membuat akun, dan mengelola status registrasi. |
| Verification Service | Membuat/mengelola OTP serta memverifikasi kode sesuai mode demo atau produksi. |
| Consent/Privacy Configuration | Menyediakan versi syarat penggunaan dan pemberitahuan privasi yang berlaku. |
| PB-03 User Login, Logout & Session Management | Menangani login dan pembuatan sesi setelah akun berhasil diaktifkan. |
| Notification Provider (produksi) | Mengirim kode OTP ke email atau nomor telepon melalui kanal yang dikonfigurasi. |

## 4. Kondisi Awal (Preconditions)

1. Aplikasi OrcaPedia dapat diakses melalui browser.
2. Pengunjung belum memiliki akun aktif atau belum login.
3. Halaman registrasi PB-02 tersedia.
4. Versi syarat penggunaan dan pemberitahuan/kebijakan privasi yang berlaku telah tersedia.
5. Aturan validasi nama, kontak, dan kata sandi telah dikonfigurasi.
6. Mode aplikasi telah ditentukan: demo/pengujian atau produksi.
7. Untuk produksi, kanal pengiriman OTP telah dikonfigurasi dan dapat digunakan; untuk demo, mekanisme OTP simulasi tersedia.

## 5. Pemicu (Trigger)

Pengunjung memilih tombol **Daftar** dari landing page atau memilih tautan registrasi yang tersedia pada halaman publik.

## 6. Main Flow — Alur Utama

1. Pengunjung membuka halaman registrasi OrcaPedia.
2. Sistem menampilkan form registrasi yang mencakup:
   - nama lengkap;
   - email atau nomor telepon sebagai satu kontak utama;
   - kata sandi;
   - konfirmasi kata sandi;
   - tautan syarat penggunaan;
   - pemberitahuan/kebijakan privasi dan kontrol persetujuan/pengakuan yang diwajibkan.
3. Pengunjung mengisi nama lengkap.
4. Pengunjung memasukkan satu kontak utama berupa email atau nomor telepon.
5. Sistem mengidentifikasi tipe kontak dan melakukan normalisasi format awal.
6. Pengunjung membuat kata sandi dan mengisi konfirmasi kata sandi.
7. Pengunjung membaca syarat penggunaan serta pemberitahuan/kebijakan privasi, lalu melakukan persetujuan/pengakuan yang diwajibkan.
8. Pengunjung menekan tombol **Daftar**.
9. Sistem memvalidasi seluruh field wajib, format nama dan kontak, kebijakan kata sandi, kesesuaian konfirmasi kata sandi, serta status persetujuan.
10. Jika seluruh input valid, sistem memeriksa keunikan kontak utama yang telah dinormalisasi.
11. Jika kontak belum digunakan, sistem membuat record akun dengan status **Pending Verification** dan menyimpan hash kata sandi serta catatan versi/waktu persetujuan.
12. Sistem membuat verification challenge untuk kontak utama pengguna.
13. Sistem memeriksa mode aplikasi:
    - **Mode demo/pengujian:** sistem menampilkan notifikasi kode simulasi `123456` dan instruksi untuk memasukkannya pada form verifikasi.
    - **Mode produksi:** sistem membuat kode verifikasi yang aman dan mengirimkannya melalui kanal email atau SMS/kanal lain yang telah dikonfigurasi; kode rahasia tidak ditampilkan pada layar.
14. Sistem menampilkan halaman/form **Verifikasi Kontak**.
15. Pengunjung memasukkan kode verifikasi.
16. Sistem memeriksa apakah challenge masih aktif, belum kedaluwarsa, belum mencapai batas percobaan, dan kode yang dimasukkan sesuai.
17. Jika kode valid, sistem menandai challenge sebagai digunakan, mencatat waktu verifikasi, dan mengubah status akun menjadi **Active**.
18. Sistem menampilkan pesan bahwa registrasi berhasil.
19. Sistem mengarahkan pengguna ke halaman Login PB-03. PB-02 tidak membuat sesi login.
20. Alur selesai.

## 7. Alternative Flow — Alur Alternatif

### AF-01 — Pengunjung Memilih Kontak Email

1. Pengunjung memasukkan alamat email sebagai kontak utama.
2. Sistem mengenali tipe kontak sebagai email.
3. Sistem menormalisasi email, termasuk penghapusan spasi di awal/akhir dan aturan normalisasi yang ditetapkan.
4. Pada mode produksi, sistem mengirim kode verifikasi ke email tersebut.
5. Pengunjung memasukkan kode yang diterima.
6. Jika kode valid, sistem mengaktifkan akun dan melanjutkan ke langkah 18 Main Flow.

### AF-02 — Pengunjung Memilih Kontak Nomor Telepon

1. Pengunjung memasukkan nomor telepon sebagai kontak utama.
2. Sistem mengenali tipe kontak sebagai nomor telepon.
3. Sistem memvalidasi dan menormalisasi nomor berdasarkan format nomor telepon yang didukung.
4. Pada mode produksi, sistem mengirim kode verifikasi melalui kanal yang telah dikonfigurasi untuk nomor tersebut.
5. Pengunjung memasukkan kode yang diterima.
6. Jika kode valid, sistem mengaktifkan akun dan melanjutkan ke langkah 18 Main Flow.

### AF-03 — Kontak Sudah Terdaftar dan Akun Aktif

1. Pengunjung mengirim form dengan email/nomor telepon yang telah digunakan akun aktif.
2. Sistem menolak pembuatan akun baru.
3. Sistem menampilkan pesan bahwa kontak telah terdaftar.
4. Sistem menyediakan tautan ke halaman Login PB-03.
5. Jika pengunjung memilih Masuk, sistem mengalihkan ke PB-03; jika tidak, pengunjung dapat memperbaiki kontak atau meninggalkan halaman.

### AF-04 — Kontak Terdaftar pada Akun Pending Verification

1. Pengunjung mengirim form menggunakan kontak yang sudah memiliki akun berstatus Pending Verification.
2. Sistem tidak membuat akun duplikat.
3. Sistem memberi tahu bahwa proses registrasi belum selesai.
4. Sistem menyediakan opsi melanjutkan verifikasi atau meminta kode baru sesuai aturan cooldown dan batas pengiriman ulang.
5. Pengunjung melanjutkan verifikasi dengan challenge yang masih berlaku atau challenge baru.

### AF-05 — Pengunjung Meminta Kode Verifikasi Baru

1. Pengunjung berada pada halaman Verifikasi Kontak.
2. Pengunjung memilih **Kirim Ulang Kode**.
3. Sistem memeriksa apakah cooldown pengiriman ulang telah selesai dan batas pengiriman ulang belum tercapai.
4. Jika memenuhi ketentuan, sistem membuat challenge baru dan menonaktifkan challenge sebelumnya.
5. Sistem menampilkan instruksi atau mengirim kode sesuai mode demo/produksi.
6. Pengunjung memasukkan kode terbaru.

### AF-06 — Pengunjung Memperbaiki Input Form

1. Sistem menemukan satu atau lebih field tidak valid.
2. Sistem menampilkan pesan pada field yang relevan.
3. Pengunjung memperbaiki nilai yang salah.
4. Pengunjung menekan Daftar kembali.
5. Sistem mengulangi validasi dari langkah 9 Main Flow.

### AF-07 — Pengunjung Kembali ke Login

1. Pengunjung membuka form registrasi.
2. Pengunjung menyadari telah mempunyai akun.
3. Pengunjung memilih tautan **Sudah punya akun? Masuk**.
4. Sistem mengarahkan pengunjung ke halaman Login PB-03.
5. Alur PB-02 berakhir.

## 8. Exception Flow — Kondisi Pengecualian

### EF-01 — Nama atau Kontak Tidak Valid

1. Pengunjung mengirim form dengan nama kosong/tidak valid atau kontak kosong/tidak sesuai format.
2. Sistem menolak permintaan.
3. Sistem menampilkan pesan validasi pada field yang bermasalah.
4. Tidak ada akun baru yang dibuat.
5. Pengunjung dapat memperbaiki input dan mengulang proses.

### EF-02 — Kata Sandi Tidak Memenuhi Kebijakan

1. Pengunjung memasukkan kata sandi yang tidak memenuhi kebijakan atau konfirmasi yang berbeda.
2. Sistem menolak permintaan.
3. Sistem menampilkan aturan kata sandi dan/atau pesan bahwa konfirmasi tidak sama.
4. Pengunjung memperbaiki kata sandi dan mengirim ulang form.

### EF-03 — Persetujuan Wajib Belum Diberikan

1. Pengunjung belum menyetujui syarat penggunaan atau belum melakukan pengakuan/penerimaan pemberitahuan privasi yang diwajibkan.
2. Pengunjung menekan Daftar.
3. Sistem menolak pengajuan dan menandai kontrol persetujuan yang belum diselesaikan.
4. Tidak ada akun baru yang dibuat.

### EF-04 — Kode Verifikasi Salah

1. Pengunjung memasukkan kode verifikasi yang tidak sesuai.
2. Sistem menolak kode dan menambah jumlah percobaan.
3. Sistem menampilkan pesan kesalahan dan sisa percobaan apabila aman untuk ditampilkan.
4. Jika batas percobaan belum tercapai, pengunjung dapat mencoba kembali.
5. Jika batas percobaan tercapai, challenge dinonaktifkan dan pengunjung harus meminta kode baru setelah memenuhi ketentuan.

### EF-05 — Kode Verifikasi Kedaluwarsa

1. Pengunjung memasukkan kode setelah melewati masa berlaku.
2. Sistem menolak kode dan menandai challenge sebagai kedaluwarsa.
3. Sistem menampilkan informasi bahwa kode tidak berlaku.
4. Pengunjung dapat meminta kode baru apabila cooldown dan batas pengiriman ulang memungkinkan.

### EF-06 — Layanan Pengiriman OTP Gagal (Produksi)

1. Sistem mencoba mengirim kode verifikasi melalui penyedia yang dikonfigurasi.
2. Penyedia tidak merespons atau mengembalikan kegagalan.
3. Sistem tidak mengaktifkan akun.
4. Sistem menampilkan pesan bahwa kode belum dapat dikirim dan menyediakan opsi mencoba kembali.
5. Sistem mencatat kegagalan teknis tanpa menyimpan kode OTP atau kata sandi dalam log.

### EF-07 — Penyimpanan Akun Gagal

1. Pengunjung mengirim data registrasi yang valid.
2. Sistem gagal menyimpan akun atau catatan persetujuan.
3. Transaksi penyimpanan dibatalkan secara konsisten agar tidak meninggalkan akun aktif atau catatan yang tidak lengkap.
4. Sistem menampilkan pesan bahwa registrasi belum berhasil.
5. Pengunjung dapat mencoba kembali.

### EF-08 — Kegagalan Jaringan saat Verifikasi

1. Pengunjung mengirim kode verifikasi.
2. Koneksi terputus sebelum sistem mengembalikan hasil.
3. Sistem tidak menampilkan status berhasil tanpa konfirmasi server.
4. Pengunjung dapat memeriksa status verifikasi atau mengulangi pengiriman kode.
5. Sistem harus mencegah verifikasi ganda terhadap challenge yang sama.

## 9. Kondisi Akhir (Postconditions)

### Jika berhasil

- Akun pengguna tersimpan dengan status Active.
- Kontak utama telah diverifikasi dan waktu verifikasi tercatat.
- Kata sandi tersimpan dalam bentuk hash.
- Catatan persetujuan syarat penggunaan dan pemberitahuan privasi tersimpan beserta versi dokumen dan waktu.
- Challenge verifikasi ditandai telah digunakan dan tidak dapat digunakan kembali.
- Pengguna diarahkan ke halaman Login PB-03.
- Sesi login belum dibuat oleh PB-02.

### Jika belum berhasil

- Akun tidak boleh berstatus Active sebelum verifikasi yang diwajibkan berhasil.
- Kesalahan input atau verifikasi ditampilkan dengan pesan yang dapat ditindaklanjuti.
- Akun pending yang sudah dibuat dapat melanjutkan verifikasi sesuai aturan.
- Tidak ada kata sandi atau OTP plaintext yang disimpan dalam log.

## 10. Business Rules Terkait

| ID | Aturan yang memengaruhi flow |
|---|---|
| BR-05 | Fitur personal seperti penyimpanan profil, progres, subscription, dan riwayat membutuhkan akun terdaftar serta autentikasi yang sesuai. |
| BR-53 | Pemrosesan data pengguna harus mempunyai dasar pemrosesan, tujuan, batas penggunaan, dan mekanisme pemenuhan hak subjek data sesuai ketentuan. |
| REG-BR-01 | Nama lengkap dan satu kontak utama berupa email atau nomor telepon wajib diberikan. |
| REG-BR-02 | Kontak yang telah dinormalisasi harus unik. |
| REG-BR-03 | Akun menunggu verifikasi dengan status Pending Verification apabila verifikasi diwajibkan. |
| REG-BR-04 | Akun hanya berubah menjadi Active setelah verifikasi berhasil. |
| REG-BR-05 | OTP tetap `123456` hanya boleh digunakan pada lingkungan demo/pengujian. |
| REG-BR-06 | OTP produksi harus aman, memiliki masa berlaku dan batas percobaan, serta dikirim melalui kanal yang dikonfigurasi. |
| REG-BR-07 | Masa berlaku, cooldown, dan batas percobaan harus dapat dikonfigurasi; nilai awal yang direkomendasikan adalah 5 menit, 60 detik, dan 5 percobaan. |
| REG-BR-08 | Persetujuan/pengakuan wajib harus direkam bersama versi dokumen dan waktu. |
| REG-BR-10 | Password disimpan sebagai hash. |
| REG-BR-11 | OTP tidak disimpan sebagai plaintext. |
| REG-BR-12 | PB-02 tidak membuat sesi login; pengguna diarahkan ke PB-03. |
| REG-BR-13 | Registrasi OrcaPedia bukan KYC atau pembukaan rekening investasi. |

## 11. Mermaid Flowchart

Diagram berikut menjadi sumber visualisasi flowchart PNG `fc2-userregistration.png`.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengunjung memilih Daftar]
    B --> C[Tampilkan form registrasi]
    C --> D[Isi nama, email/nomor HP, password, konfirmasi, dan persetujuan]
    D --> E{Input lengkap dan valid?}
    E -- Tidak --> F[Tampilkan pesan validasi]
    F --> D
    E -- Ya --> G{Kontak sudah terdaftar?}
    G -- Ya, akun aktif --> H[Tampilkan pesan kontak terdaftar dan tautan Login]
    H --> Z([Selesai])
    G -- Ya, pending --> I[Tawarkan lanjutkan verifikasi/kirim ulang]
    I --> M[Proses verifikasi kontak]
    G -- Tidak --> J[Buat akun Pending Verification dan catat persetujuan]
    J --> K[Buat challenge OTP]
    K --> L{Mode aplikasi?}
    L -- Demo --> L1[Tampilkan OTP simulasi 123456]
    L -- Produksi --> L2[Kirim OTP melalui kanal terkonfigurasi]
    L1 --> M
    L2 --> M
    M --> N[Pengguna memasukkan OTP]
    N --> O{OTP valid, aktif, dan belum kedaluwarsa?}
    O -- Tidak --> P[Tampilkan kesalahan dan periksa batas percobaan]
    P --> Q{Masih dapat mencoba?}
    Q -- Ya --> N
    Q -- Tidak --> R[Nonaktifkan challenge dan tawarkan kirim ulang]
    R --> S{Cooldown dan batas kirim ulang terpenuhi?}
    S -- Ya --> K
    S -- Tidak --> M
    O -- Ya --> T[Aktifkan akun dan catat waktu verifikasi]
    T --> U[Tampilkan registrasi berhasil]
    U --> V[Alihkan ke Login PB-03]
    V --> Z
```

## 12. Referensi dan Traceability

- PRD: `product/_general/prd.md`
- PB: PB-02 — User Registration
- US: `us2-userregistration.md`
- Database: `dt2-userregistration.md`
- Flowchart visual: `fc2-userregistration.png`
- Fitur terkait: PB-01 Landing Page & Navigation, PB-03 User Login, Logout & Session Management, PB-04 User Account Management, dan PB-30 Admin, Partnership, Compliance & System Management.

## 13. Catatan Implementasi untuk Role Terkait

- **UI/UX Designer:** menyediakan form registrasi, pesan validasi per field, tampilan persetujuan, layar OTP, countdown, pengiriman ulang kode, serta status berhasil/gagal.
- **Vibe Coder:** memvalidasi input di client dan server; normalisasi kontak dilakukan sebelum pemeriksaan keunikan; password di-hash; OTP demo dipisahkan melalui konfigurasi environment; OTP produksi menggunakan provider yang sah; akun tidak aktif sebelum verifikasi berhasil.
- **QA:** menguji data valid/tidak valid, kontak duplikat, akun pending, kata sandi tidak sesuai, persetujuan tidak diberikan, OTP benar/salah/kedaluwarsa, resend, batas percobaan, gangguan provider, penyimpanan gagal, serta memastikan PB-02 tidak membuat sesi login.

## 14. Catatan Parameter yang Perlu Disetujui

| Parameter | Nilai rekomendasi awal | Status |
|---|---|---|
| Minimum panjang kata sandi | 8 karakter | Perlu diselaraskan dengan kebijakan keamanan/tech-stack |
| Masa berlaku OTP produksi | 5 menit | Usulan, dapat dikonfigurasi |
| Cooldown pengiriman ulang OTP | 60 detik | Usulan, dapat dikonfigurasi |
| Maksimum percobaan per challenge | 5 kali | Usulan, dapat dikonfigurasi |
| OTP mode demo | `123456` | Hanya untuk demo/pengujian |
| Redirect setelah registrasi | Halaman Login PB-03 | Sesuai pemisahan tanggung jawab PB |
```

cat > /mnt/data/orcapedia_pb02/dt2-userregistration.md <<'EOF'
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
6. Riwayat challenge verifikasi untuk memastikan kode memiliki masa berlaku, batas percobaan, dan tidak dapat digunakan kembali.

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
