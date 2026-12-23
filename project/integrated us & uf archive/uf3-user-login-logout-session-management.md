# UF-03: User Flow User Login, Logout & Session Management

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-03 |
| ID Product Backlog | PB-03 |
| ID User Story | US-03 |
| Nama fitur | User Login, Logout & Session Management |
| Aktor utama | Pengguna terdaftar (Registered User) |
| Aktor pendukung | Sistem OrcaPedia |
| Tujuan alur | Mengautentikasi pengguna, membuat dan mempertahankan sesi yang valid, serta mengakhiri sesi secara aman. |
| Kondisi autentikasi | Login belum terautentikasi; logout memerlukan sesi aktif. |

## 2. Tujuan

Menggambarkan interaksi pengguna saat masuk ke akun OrcaPedia menggunakan email atau nomor telepon dan kata sandi, penanganan status akun, pembuatan serta validasi sesi, dan proses logout. Flow juga mencakup kondisi kredensial tidak valid, akun belum terverifikasi, akun ditangguhkan, pembatasan percobaan, serta sesi kedaluwarsa atau dicabut.

## 3. Aktor dan Sistem yang Terlibat

| Aktor/Sistem | Peran |
|---|---|
| Registered User | Memasukkan identifier dan kata sandi, menggunakan aplikasi setelah login, serta memilih logout. |
| OrcaPedia Web Application | Menampilkan form login, memproses permintaan autentikasi, menjaga status sesi, dan menangani navigasi. |
| Authentication Service | Mencari akun, memverifikasi hash kata sandi, memeriksa status akun, membuat, memvalidasi, dan mencabut sesi. Dapat menjadi modul internal aplikasi. |
| Central Database | Menyediakan data akun dari PB-02 dan menyimpan catatan sesi PB-03. |
| PB-02 User Registration | Menyediakan data akun, kontak utama, password hash, status verifikasi, dan alur lanjutan verifikasi akun pending. |
| PB-04 User Account Management | Mengelola profil akun; PB-03 hanya menggunakan data akun yang diperlukan untuk autentikasi. |
| PB-30 Admin, Partnership, Compliance & System Management | Menyediakan kontrol sistem dan mekanisme audit/security logging terpusat. |

## 4. Kondisi Awal (Preconditions)

1. Aplikasi OrcaPedia dapat diakses.
2. Pengguna telah memiliki akun yang dibuat melalui PB-02.
3. Data akun tersedia pada entitas `users` yang sama dengan PB-02.
4. Pengguna mengetahui email atau nomor telepon utama dan kata sandi yang terdaftar.
5. Rute halaman login telah tersedia.
6. Kebijakan autentikasi, konfigurasi cookie/token, masa berlaku sesi, dan rate limiting telah disediakan melalui konfigurasi teknis.
7. Untuk proses logout, pengguna memiliki sesi yang masih teridentifikasi oleh sistem; jika sesi telah habis, sistem tetap dapat membersihkan cookie/token pada sisi klien.

## 5. Pemicu (Trigger)

Alur login dimulai ketika pengguna memilih tombol Masuk atau membuka halaman login. Alur logout dimulai ketika pengguna yang telah terautentikasi memilih menu Logout. Validasi sesi berjalan ketika pengguna membuka atau berinteraksi dengan halaman yang memerlukan autentikasi.

## 6. Main Flow — Alur Utama Login

1. Pengguna membuka landing page atau halaman publik OrcaPedia.
2. Pengguna memilih tombol Masuk.
3. Sistem menampilkan halaman/form login.
4. Pengguna memasukkan email atau nomor telepon yang digunakan saat registrasi.
5. Pengguna memasukkan kata sandi.
6. Pengguna menekan tombol Masuk.
7. Sistem memvalidasi bahwa identifier dan kata sandi telah diisi serta format identifier sesuai.
8. Sistem menormalisasi identifier dengan aturan yang sama seperti PB-02.
9. Sistem mencari akun pada entitas `users` berdasarkan kombinasi `contact_type` dan `contact_value`.
10. Sistem memverifikasi kata sandi terhadap `password_hash` akun yang ditemukan.
11. Jika kredensial cocok, sistem memeriksa `account_status`.
12. Jika status akun adalah ACTIVE, sistem membuat sesi unik yang terhubung dengan `users.id`.
13. Sistem mencatat waktu penerbitan sesi, waktu aktivitas, waktu kedaluwarsa, dan informasi status sesi sesuai kebijakan keamanan.
14. Sistem mengirimkan token/cookie autentikasi menggunakan mekanisme aman yang ditetapkan pada `tech-stack.md`.
15. Sistem memperbarui `last_login_at` apabila field tersebut digunakan pada entitas `users`.
16. Sistem mencatat kejadian login berhasil melalui mekanisme audit/security logging terpusat.
17. Sistem mengarahkan pengguna ke halaman setelah login sesuai konfigurasi aplikasi, misalnya Dashboard.
18. Pengguna dapat berpindah halaman atau melakukan refresh selama sesi masih valid tanpa diminta login ulang.
19. Setiap permintaan ke fitur terlindungi divalidasi menggunakan sesi yang berlaku.
20. Saat pengguna memilih menu Logout, sistem memulai proses pencabutan sesi sebagaimana dijelaskan pada Main Flow Logout.

## 7. Main Flow — Alur Utama Logout

1. Pengguna berada dalam aplikasi dengan sesi aktif.
2. Pengguna membuka menu akun/profil atau navigasi pengguna.
3. Sistem menampilkan opsi Logout.
4. Pengguna memilih Logout.
5. Jika desain UI menggunakan konfirmasi logout, sistem menampilkan dialog konfirmasi.
6. Pengguna mengonfirmasi logout.
7. Sistem mengidentifikasi sesi yang sedang digunakan.
8. Sistem mencabut atau menandai sesi sebagai tidak aktif pada sisi server.
9. Sistem menghapus cookie/token autentikasi dari browser.
10. Sistem mencatat kejadian logout pada mekanisme audit/security logging terpusat.
11. Sistem mengakhiri konteks autentikasi pengguna.
12. Sistem mengarahkan pengguna ke landing page atau halaman login.
13. Pengguna tidak dapat mengakses halaman yang memerlukan autentikasi menggunakan sesi yang telah dicabut.

## 8. Alternative Flow — Alur Alternatif

### AF-01 — Login Menggunakan Email

1. Pengguna memilih/mengetik email pada identifier login.
2. Sistem mengidentifikasi tipe kontak sebagai EMAIL.
3. Sistem menormalisasi email, misalnya dengan menghapus spasi yang tidak relevan dan aturan normalisasi yang disetujui.
4. Sistem mencari akun berdasarkan `contact_type = EMAIL` dan `contact_value` yang sesuai.
5. Jika akun ditemukan dan password cocok serta status ACTIVE, sistem melanjutkan pembuatan sesi.

### AF-02 — Login Menggunakan Nomor Telepon

1. Pengguna memilih/mengetik nomor telepon pada identifier login.
2. Sistem mengidentifikasi tipe kontak sebagai PHONE.
3. Sistem menormalisasi nomor telepon mengikuti aturan yang sama dengan PB-02.
4. Sistem mencari akun berdasarkan `contact_type = PHONE` dan `contact_value` yang sesuai.
5. Jika akun ditemukan dan password cocok serta status ACTIVE, sistem melanjutkan pembuatan sesi.

### AF-03 — Pengguna Sudah Memiliki Sesi Aktif

1. Pengguna membuka halaman login ketika browser masih memiliki sesi yang valid.
2. Sistem memvalidasi sesi yang tersedia.
3. Jika sesi valid, sistem tidak meminta pengguna mengirim kredensial ulang.
4. Sistem mengarahkan pengguna ke halaman setelah login atau mempertahankan halaman publik sesuai konfigurasi aplikasi.

### AF-04 — Akun Pending Verification

1. Pengguna memasukkan identifier dan kata sandi yang benar.
2. Sistem menemukan akun dengan status PENDING_VERIFICATION.
3. Sistem tidak membuat sesi login.
4. Sistem menampilkan pemberitahuan bahwa akun belum terverifikasi.
5. Sistem menyediakan tautan/tindakan untuk melanjutkan proses verifikasi PB-02.
6. Pengguna melanjutkan verifikasi melalui alur PB-02.

### AF-05 — Akun Suspended

1. Pengguna memasukkan identifier dan kata sandi yang benar.
2. Sistem menemukan akun dengan status SUSPENDED.
3. Sistem menolak autentikasi dan tidak membuat sesi.
4. Sistem menampilkan pemberitahuan bahwa akun tidak dapat digunakan dan arahan bantuan yang tersedia.

### AF-06 — Sesi Kedaluwarsa

1. Pengguna membuka halaman/fitur terlindungi dengan sesi yang telah melewati masa berlaku atau idle timeout.
2. Sistem memvalidasi waktu dan status sesi.
3. Sistem menolak sesi.
4. Sistem membersihkan cookie/token yang sudah tidak berlaku apabila memungkinkan.
5. Sistem mengarahkan pengguna ke halaman login dan menampilkan pemberitahuan bahwa sesi telah berakhir.

### AF-07 — Logout Tanpa Konfirmasi

1. Pengguna memilih Logout.
2. Jika aplikasi tidak menerapkan dialog konfirmasi, sistem langsung menjalankan pencabutan sesi.
3. Sistem menghapus cookie/token, mencatat peristiwa logout, dan mengarahkan pengguna ke halaman publik/login.

## 9. Exception Flow — Kondisi Pengecualian

### EF-01 — Identifier atau Kata Sandi Salah

1. Pengguna mengirim identifier dan kata sandi.
2. Sistem tidak menemukan akun yang cocok atau kata sandi tidak cocok dengan hash yang tersimpan.
3. Sistem menolak login.
4. Sistem menampilkan pesan umum seperti “Email/nomor telepon atau kata sandi tidak sesuai.”
5. Sistem tidak mengungkap apakah identifier telah terdaftar.
6. Sistem mencatat kejadian gagal melalui mekanisme keamanan terpusat sesuai kebijakan.
7. Pengguna dapat memperbaiki input dan mencoba kembali selama belum terkena pembatasan.

### EF-02 — Field Kosong atau Format Tidak Valid

1. Pengguna menekan tombol Masuk ketika identifier atau kata sandi kosong/tidak valid.
2. Sistem menjalankan validasi form.
3. Sistem menolak pengiriman autentikasi.
4. Sistem menampilkan pesan validasi pada field terkait.
5. Tidak ada sesi yang dibuat.

### EF-03 — Batas Percobaan Login Tercapai

1. Pengguna melakukan login gagal berulang.
2. Sistem menghitung percobaan sesuai aturan rate limiting yang dikonfigurasi.
3. Ketika ambang tercapai, sistem membatasi percobaan berikutnya atau menerapkan penundaan sementara.
4. Sistem menampilkan pesan aman bahwa percobaan login dibatasi dan informasi kapan pengguna dapat mencoba kembali jika kebijakan mengizinkan.
5. Sistem mencatat peristiwa pembatasan tanpa menyimpan kredensial plaintext.

### EF-04 — Sesi Gagal Dibuat

1. Kredensial valid dan akun ACTIVE.
2. Sistem gagal menyimpan/menerbitkan sesi atau gagal menetapkan cookie/token.
3. Sistem tidak menganggap pengguna sudah login.
4. Sistem menampilkan pesan bahwa login belum berhasil diselesaikan.
5. Sistem memastikan tidak ada sesi aktif parsial yang tidak dapat dikelola.

### EF-05 — Sesi Tidak Ditemukan atau Telah Dicabut

1. Pengguna mengakses halaman terlindungi dengan referensi sesi yang tidak ditemukan atau telah dicabut.
2. Sistem menolak autentikasi.
3. Sistem menghapus cookie/token yang tersisa apabila memungkinkan.
4. Sistem mengarahkan pengguna ke halaman login.

### EF-06 — Kegagalan Server atau Koneksi saat Login

1. Pengguna mengirim form login.
2. Sistem tidak dapat menghubungi database atau layanan autentikasi.
3. Sistem menampilkan pesan bahwa login belum dapat diproses.
4. Sistem tidak membuat sesi dan tidak menampilkan status berhasil tanpa konfirmasi server.
5. Pengguna dapat mencoba kembali setelah layanan pulih.

### EF-07 — Kegagalan Server atau Koneksi saat Logout

1. Pengguna memilih Logout.
2. Sistem gagal menghubungi layanan pencabutan sesi.
3. Sistem tidak boleh menyatakan sesi telah berhasil dicabut di server tanpa konfirmasi.
4. Sistem menghapus cookie/token dari browser sejauh dapat dilakukan dan menampilkan status proses yang sesuai.
5. Mekanisme server-side expiry/revocation tetap harus memastikan sesi tidak dapat dipakai melampaui masa berlakunya.

### EF-08 — Sesi Lama Digunakan Kembali Setelah Logout

1. Pengguna berhasil logout.
2. Browser atau pihak lain mencoba menggunakan token/referensi sesi lama.
3. Sistem memeriksa status sesi pada server.
4. Sistem menemukan sesi telah dicabut.
5. Sistem menolak akses dan meminta autentikasi ulang.

## 10. Kondisi Akhir (Postconditions)

### Login berhasil

- Pengguna terautentikasi sebagai akun ACTIVE.
- Sesi aktif tersimpan/tercatat dan terhubung dengan `users.id`.
- Cookie/token autentikasi diberikan sesuai mekanisme aman.
- Waktu login terakhir diperbarui jika field tersebut digunakan.
- Pengguna diarahkan ke halaman setelah login.

### Login gagal

- Tidak ada sesi baru yang aktif.
- Pesan kesalahan ditampilkan secara aman.
- Percobaan gagal dapat tercatat pada mekanisme keamanan.
- Pengguna tetap berada di halaman login atau mengikuti jalur verifikasi PB-02 jika status akun pending.

### Logout berhasil

- Sesi yang digunakan telah dicabut.
- Cookie/token autentikasi dihapus dari browser.
- Akses ke halaman terlindungi menggunakan sesi lama ditolak.
- Pengguna diarahkan ke halaman publik atau login.

### Sesi kedaluwarsa

- Sesi tidak lagi dapat digunakan.
- Pengguna diminta login ulang.
- Tidak ada hak akses personal yang diberikan berdasarkan sesi kedaluwarsa.

## 11. Business Rules Terkait

| ID | Aturan yang memengaruhi flow |
|---|---|
| BR-05 | Fitur personal memerlukan akun terdaftar dan autentikasi yang sesuai. |
| BR-53 | Pemrosesan data pengguna harus mempunyai dasar dan tujuan yang jelas. |
| AUTH-BR-01 | Identifier login adalah email atau nomor telepon utama dari PB-02. |
| AUTH-BR-02 | Identifier dinormalisasi secara konsisten dengan PB-02. |
| AUTH-BR-03 | Hanya akun ACTIVE yang dapat login. |
| AUTH-BR-04 | Akun PENDING_VERIFICATION diarahkan ke proses verifikasi PB-02. |
| AUTH-BR-05 | Akun SUSPENDED tidak dapat login. |
| AUTH-BR-06 | Kata sandi diverifikasi terhadap hash. |
| AUTH-BR-07 | Pesan kesalahan kredensial tidak boleh mengungkap apakah identifier terdaftar. |
| AUTH-BR-08 | Login berhasil membuat sesi unik. |
| AUTH-BR-09 | Sesi memiliki waktu penerbitan dan kedaluwarsa serta dapat dicabut. |
| AUTH-BR-10 | Logout mencabut sesi di server dan membersihkan token/cookie di browser. |
| AUTH-BR-11 | Sesi kedaluwarsa atau dicabut tidak dapat digunakan kembali. |
| AUTH-BR-12 | Rate limiting diterapkan untuk percobaan login berulang. |
| AUTH-BR-13 | Secret autentikasi disimpan dalam environment/configuration secret. |
| AUTH-BR-14 | Mekanisme token/cookie mengikuti `tech-stack.md`; contoh panduan adalah JWT dengan cookie `httpOnly`. |
| AUTH-BR-15 | PB-03 menggunakan entitas `users` PB-02. |
| AUTH-BR-16 | Aktivitas autentikasi dicatat secara terpusat dengan minimisasi data. |

## 12. Mermaid Flowchart

Diagram berikut menjadi sumber visualisasi flowchart PNG `fc3-user-login-logout-session-management.png`.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna memilih Masuk]
    B --> C[Tampilkan form login]
    C --> D[Masukkan email/nomor telepon dan kata sandi]
    D --> E{Input lengkap dan format valid?}
    E -- Tidak --> F[Tampilkan validasi form]
    F --> D
    E -- Ya --> G[Normalisasi identifier dan cari akun]
    G --> H{Akun ditemukan dan kata sandi cocok?}
    H -- Tidak --> I[Tampilkan pesan kredensial tidak sesuai]
    I --> J{Rate limit tercapai?}
    J -- Ya --> K[Terapkan pembatasan percobaan]
    K --> Z([Selesai / Coba kembali nanti])
    J -- Tidak --> D
    H -- Ya --> L{Status akun?}
    L -- Pending Verification --> M[Arahkan ke verifikasi PB-02]
    M --> Z
    L -- Suspended --> N[Tolak login dan tampilkan pemberitahuan]
    N --> Z
    L -- Active --> O[Buat sesi dan set cookie/token aman]
    O --> P{Sesi berhasil dibuat?}
    P -- Tidak --> Q[Tampilkan kegagalan login]
    Q --> Z
    P -- Ya --> R[Catat login berhasil dan arahkan ke dashboard]
    R --> S[Validasi sesi saat akses fitur terlindungi]
    S --> T{Sesi masih valid?}
    T -- Tidak --> U[Hapus token dan arahkan ke login]
    U --> Z
    T -- Ya --> V[Pengguna menggunakan aplikasi]
    V --> W{Pengguna memilih Logout?}
    W -- Tidak --> S
    W -- Ya --> X[Cabut sesi di server dan hapus cookie/token]
    X --> Y[Catat logout dan arahkan ke halaman publik]
    Y --> Z
```

## 13. Referensi dan Traceability

- PRD: `product/_general/prd.md`
- PB: PB-03 — User Login, Logout & Session Management
- US: `us3-user-login-logout-session-management.md`
- Database Requirement: `dt3-user-login-logout-session-management.md`
- Flowchart visual: `fc3-user-login-logout-session-management.png`
- PB terkait: PB-02 User Registration sebagai sumber akun; PB-04 User Account Management sebagai pengelola profil; PB-30 untuk audit dan kontrol sistem.

## 14. Catatan Implementasi untuk Role Terkait

- **UI/UX Designer:** menyediakan form login, validasi inline, pesan gagal yang aman, status akun pending/suspended, indikator proses, dan menu logout.
- **Vibe Coder:** menggunakan entitas `users` yang sudah ada, memverifikasi password hash, membuat dan memvalidasi sesi, mengamankan cookie/token, menerapkan rate limiting, serta memastikan logout mencabut sesi di server.
- **QA:** menguji login email dan nomor telepon, kredensial salah, status pending/active/suspended, rate limit, sesi lintas halaman/refresh, sesi kedaluwarsa, logout, replay sesi lama, dan kegagalan jaringan.
- **Admin/Compliance:** memastikan kebijakan durasi sesi, keamanan, retensi log, dan penanganan akun suspended ditetapkan oleh pihak berwenang.
