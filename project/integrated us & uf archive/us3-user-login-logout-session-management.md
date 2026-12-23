# US-03: User Login, Logout & Session Management

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-03 |
| ID Product Backlog | PB-03 |
| Nama fitur | User Login, Logout & Session Management |
| Urutan prioritas | 3 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 — Core Platform & Education MVP |
| Aktor utama | Pengguna terdaftar (Registered User) |
| Aktor pendukung | Sistem OrcaPedia |
| Status database | **Perlu** |
| Referensi utama | `product/_general/prd.md`, bagian 1.6, 4.3, 5.3, 6, 7.2, 8.1, dan 8.4; Master Product Backlog PB-03; dokumentasi PB-02 |

## 2. User Story

**Sebagai pengguna terdaftar, saya ingin masuk ke akun OrcaPedia menggunakan email atau nomor telepon dan kata sandi, mempertahankan sesi selama masih berlaku, serta dapat keluar dari akun dengan aman, agar saya dapat mengakses fitur personal OrcaPedia dan melindungi akun ketika selesai menggunakan aplikasi.**

## 3. Deskripsi Fitur

User Login, Logout & Session Management merupakan fitur autentikasi yang memungkinkan pengguna terdaftar mengakses akun OrcaPedia, mempertahankan status autentikasi selama sesi masih berlaku, dan mengakhiri sesi secara aman ketika memilih logout atau ketika sesi tidak lagi valid.

Fitur login menggunakan kontak utama yang telah didaftarkan pada PB-02, yaitu email atau nomor telepon, beserta kata sandi. Sistem mencocokkan kontak dengan data akun dan memverifikasi kata sandi terhadap hash yang tersimpan pada entitas `users`. Sistem hanya mengizinkan akun berstatus **ACTIVE** untuk membuat sesi login.

Jika akun masih berstatus **PENDING_VERIFICATION**, sistem tidak membuat sesi dan mengarahkan pengguna untuk melanjutkan verifikasi melalui proses PB-02. Jika akun berstatus **SUSPENDED**, akses login ditolak dan pengguna memperoleh pemberitahuan yang sesuai tanpa membocorkan informasi keamanan internal.

Setelah autentikasi berhasil, sistem membuat sesi pengguna dan memberikan mekanisme autentikasi yang aman. Sesi harus memiliki waktu kedaluwarsa, dapat divalidasi pada permintaan berikutnya, serta dapat dicabut ketika pengguna melakukan logout. Pendekatan implementasi harus konsisten dengan `tech-stack.md`; panduan Vibe Coding memberikan contoh JWT pada cookie `httpOnly`. Token atau secret tidak boleh disimpan di repository atau dikirim ke JavaScript sisi klien jika menggunakan cookie `httpOnly`.

PB-03 menggunakan kembali entitas `users` yang dibuat oleh PB-02 dan tidak membuat tabel akun baru. PB-03 membutuhkan pencatatan sesi yang dapat divalidasi/dicabut. Catatan aktivitas autentikasi dan audit keamanan dapat menggunakan mekanisme terpusat PB-30.

PB-03 tidak mencakup proses registrasi, verifikasi OTP registrasi, perubahan data profil, maupun KYC investasi. Fitur pemulihan kata sandi belum ditetapkan sebagai bagian ruang lingkup PB-03 dan dicatat sebagai kebutuhan yang perlu keputusan Product Owner apabila akan dikembangkan.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

- Menyediakan halaman/form login yang dapat diakses dari tombol Masuk pada landing page.
- Menerima satu identifier login berupa email atau nomor telepon yang terdaftar sebagai kontak utama pada PB-02.
- Menerima kata sandi pengguna.
- Memvalidasi bahwa identifier dan kata sandi wajib diisi serta format identifier sesuai tipenya.
- Menormalisasi identifier sebelum pencarian akun, mengikuti aturan normalisasi yang digunakan PB-02.
- Mencari akun berdasarkan kombinasi `contact_type` dan `contact_value` pada entitas `users`.
- Memverifikasi kata sandi yang dimasukkan terhadap `password_hash` yang tersimpan; kata sandi tidak boleh dibandingkan atau disimpan sebagai plaintext.
- Mengizinkan login hanya untuk akun berstatus ACTIVE.
- Menangani akun PENDING_VERIFICATION dengan mengarahkan pengguna ke proses verifikasi PB-02 tanpa membuat sesi login.
- Menolak login untuk akun SUSPENDED atau akun yang tidak memenuhi ketentuan akses.
- Menampilkan pesan kegagalan autentikasi yang aman dan tidak mengungkap apakah identifier tertentu terdaftar atau tidak.
- Membuat sesi autentikasi setelah login berhasil.
- Menyimpan identitas sesi dan waktu penerbitan, aktivitas, kedaluwarsa, serta pencabutan sesi sesuai kebutuhan implementasi.
- Mempertahankan sesi ketika pengguna berpindah halaman atau memuat ulang aplikasi selama sesi masih valid.
- Memvalidasi sesi pada akses ke fitur yang membutuhkan autentikasi.
- Mengakhiri sesi saat pengguna menekan tombol Logout.
- Mencabut/menginaktivasi sesi di sisi server dan menghapus cookie/token autentikasi dari browser saat logout.
- Mengakhiri akses ketika sesi kedaluwarsa atau tidak valid dan mengarahkan pengguna kembali ke halaman Login.
- Memperbarui `last_login_at` pada akun setelah autentikasi berhasil, apabila field tersebut digunakan dalam skema terpusat.
- Mencatat kejadian login berhasil, login gagal, logout, serta pencabutan sesi melalui mekanisme audit/security logging yang terpusat.
- Menerapkan pembatasan percobaan login dan kontrol terhadap percobaan berulang sesuai kebijakan keamanan yang ditetapkan.
- Menampilkan pesan proses, keberhasilan, dan kegagalan secara jelas tanpa membocorkan detail sensitif.

### 4.2. Tidak Termasuk (Out of Scope)

- Pembuatan akun baru dan pengumpulan persetujuan registrasi; ditangani PB-02 User Registration.
- Pembuatan dan verifikasi OTP untuk aktivasi akun registrasi; ditangani PB-02.
- Pengelolaan nama, kontak, dan informasi profil setelah akun dibuat; ditangani PB-04 User Account Management.
- Kuesioner profil risiko dan penilaian kesiapan finansial; ditangani PB-05 sampai PB-07.
- KYC, pembukaan rekening investasi, penerbitan SID, RDN, dan transaksi reksa dana; dilakukan di APERD/pihak berwenang terkait.
- Perubahan kata sandi dari halaman pengaturan akun; belum termasuk PB-03 kecuali ditetapkan terpisah oleh Product Owner.
- Pemulihan/reset kata sandi melalui email atau OTP; belum ditetapkan sebagai bagian ruang lingkup PB-03 dan memerlukan keputusan Product Owner.
- Multi-factor authentication (MFA) di luar mekanisme autentikasi yang ditetapkan untuk MVP; dapat menjadi pengembangan lanjutan.
- Pengelolaan daftar seluruh perangkat/sesi aktif dan fungsi logout dari perangkat lain; belum menjadi cakupan eksplisit PB-03 dan dapat ditambahkan setelah kebutuhan dikonfirmasi.
- Manajemen role administrator dan hak akses operasional secara menyeluruh; dikelola dalam PB-30, sementara PB-03 hanya menggunakan status dan role yang disediakan sistem.

## 5. Acceptance Criteria

Kriteria penerimaan menggunakan format **Given – When – Then** dan harus dapat diuji.

### AC-01 — Akses Halaman Login

- **Given** pengunjung berada pada landing page atau halaman publik,
- **When** pengunjung memilih tombol Masuk,
- **Then** sistem mengarahkan pengunjung ke halaman login OrcaPedia.

### AC-02 — Tampilan Form Login

- **Given** pengguna membuka halaman login,
- **When** halaman berhasil dimuat,
- **Then** sistem menampilkan field email/nomor telepon, kata sandi, tombol Masuk, serta tautan untuk kembali atau menuju halaman registrasi.

### AC-03 — Validasi Field Wajib

- **Given** pengguna berada pada form login,
- **When** pengguna mengirim form dengan identifier atau kata sandi kosong,
- **Then** sistem menolak permintaan dan menampilkan pesan validasi pada field yang belum diisi.

### AC-04 — Validasi Format Identifier

- **Given** pengguna mengisi identifier login,
- **When** nilai identifier tidak sesuai format email atau nomor telepon yang didukung,
- **Then** sistem menolak permintaan dan menampilkan petunjuk format identifier yang dapat diterima.

### AC-05 — Login Berhasil dengan Email

- **Given** pengguna memiliki akun ACTIVE dan email yang dimasukkan cocok dengan kontak utama yang tersimpan,
- **When** pengguna memasukkan kata sandi yang benar dan menekan tombol Masuk,
- **Then** sistem memverifikasi kredensial, membuat sesi autentikasi, dan mengarahkan pengguna ke halaman setelah login sesuai konfigurasi aplikasi.

### AC-06 — Login Berhasil dengan Nomor Telepon

- **Given** pengguna memiliki akun ACTIVE dan nomor telepon yang dimasukkan cocok dengan kontak utama yang tersimpan,
- **When** pengguna memasukkan kata sandi yang benar dan menekan tombol Masuk,
- **Then** sistem memverifikasi kredensial, membuat sesi autentikasi, dan mengarahkan pengguna ke halaman setelah login sesuai konfigurasi aplikasi.

### AC-07 — Identifier atau Kata Sandi Tidak Cocok

- **Given** pengguna mengirim identifier dan kata sandi,
- **When** identifier tidak ditemukan atau kata sandi tidak cocok dengan hash yang tersimpan,
- **Then** sistem menolak login dan menampilkan pesan kegagalan autentikasi yang tidak membedakan secara eksplisit apakah identifier terdaftar atau kata sandi salah.

### AC-08 — Akun Belum Terverifikasi

- **Given** pengguna memasukkan kredensial yang benar untuk akun berstatus PENDING_VERIFICATION,
- **When** sistem memeriksa status akun,
- **Then** sistem tidak membuat sesi login dan mengarahkan pengguna ke proses melanjutkan verifikasi PB-02.

### AC-09 — Akun Ditangguhkan

- **Given** pengguna memasukkan kredensial yang benar untuk akun berstatus SUSPENDED,
- **When** sistem memeriksa status akun,
- **Then** sistem menolak login, tidak membuat sesi, dan menampilkan pemberitahuan bahwa akun tidak dapat digunakan serta arahan bantuan yang tersedia.

### AC-10 — Pembatasan Percobaan Login

- **Given** terjadi percobaan login gagal berulang pada identifier, alamat jaringan, atau konteks yang dipantau sistem,
- **When** ambang pembatasan yang dikonfigurasi tercapai,
- **Then** sistem menerapkan rate limit atau penundaan sementara sesuai kebijakan keamanan dan menampilkan pesan yang aman.

### AC-11 — Pembuatan Sesi Setelah Autentikasi Berhasil

- **Given** kredensial benar dan status akun ACTIVE,
- **When** sistem menyelesaikan autentikasi,
- **Then** sistem membuat sesi dengan identitas unik, waktu penerbitan, waktu kedaluwarsa, dan status aktif; sesi terhubung ke `users.id`.

### AC-12 — Sesi Bertahan Saat Navigasi

- **Given** pengguna telah login dan sesi masih valid,
- **When** pengguna berpindah halaman atau memuat ulang aplikasi,
- **Then** sistem tetap mengenali pengguna sebagai terautentikasi tanpa meminta login ulang selama sesi belum kedaluwarsa atau dicabut.

### AC-13 — Akses Fitur yang Memerlukan Autentikasi

- **Given** pengguna mengakses halaman/fitur yang mensyaratkan login,
- **When** sesi pengguna valid,
- **Then** sistem mengizinkan akses sesuai status akun dan hak akses pengguna.

### AC-14 — Akses Tanpa Sesi Valid

- **Given** pengguna membuka halaman/fitur yang memerlukan autentikasi tanpa sesi valid,
- **When** sistem memeriksa autentikasi,
- **Then** sistem menolak akses ke fitur terlindungi dan mengarahkan pengguna ke halaman login dengan informasi yang sesuai.

### AC-15 — Logout Berhasil

- **Given** pengguna memiliki sesi aktif,
- **When** pengguna memilih Logout dan mengonfirmasi tindakan apabila konfirmasi diterapkan,
- **Then** sistem mencabut sesi di sisi server, menghapus cookie/token autentikasi dari browser, dan mengarahkan pengguna ke halaman publik atau login.

### AC-16 — Sesi Kedaluwarsa

- **Given** sesi pengguna telah melewati waktu kedaluwarsa atau batas idle yang dikonfigurasi,
- **When** pengguna mengakses fitur terlindungi,
- **Then** sistem menolak sesi tersebut, mengakhiri akses, dan meminta pengguna login kembali.

### AC-17 — Sesi Tidak Dapat Digunakan Kembali Setelah Logout

- **Given** pengguna telah berhasil logout dari suatu sesi,
- **When** cookie/token atau referensi sesi lama digunakan kembali untuk mengakses fitur terlindungi,
- **Then** sistem menolak akses karena sesi sudah dicabut atau tidak valid.

### AC-18 — Kegagalan Sistem atau Koneksi

- **Given** pengguna mengirim permintaan login atau logout,
- **When** server, layanan autentikasi, atau jaringan mengalami gangguan,
- **Then** sistem menampilkan pesan bahwa proses belum dapat diselesaikan, tidak menampilkan status berhasil tanpa konfirmasi server, dan menjaga status sesi tetap konsisten.

### AC-19 — Tidak Menyimpan Kredensial dalam Bentuk Plaintext

- **Given** pengguna berhasil atau gagal melakukan login,
- **When** sistem memproses kredensial,
- **Then** kata sandi tidak disimpan atau dicatat sebagai plaintext pada database, log, analytics, maupun pesan error.

### AC-20 — Pencatatan Aktivitas Autentikasi

- **Given** terjadi login berhasil, login gagal, logout, sesi kedaluwarsa, atau pencabutan sesi,
- **When** peristiwa autentikasi diproses,
- **Then** sistem mengirim/mencatat peristiwa yang relevan ke mekanisme logging/audit terpusat sesuai kebijakan retensi dan perlindungan data.

## 6. Business Rules Terkait

| ID Aturan | Aturan |
|---|---|
| BR-05 | Fitur personal seperti penyimpanan profil, progres, subscription, dan riwayat membutuhkan akun terdaftar serta autentikasi yang sesuai. |
| BR-53 | Pemrosesan data pengguna harus mempunyai dasar pemrosesan, tujuan, batas penggunaan, dan mekanisme pemenuhan hak subjek data sesuai ketentuan. |
| AUTH-BR-01 | Login menggunakan kontak utama yang terdaftar pada PB-02, yaitu email atau nomor telepon, dan kata sandi. |
| AUTH-BR-02 | Identifier harus dinormalisasi dengan aturan yang konsisten dengan PB-02 sebelum pencarian akun. |
| AUTH-BR-03 | Hanya akun berstatus ACTIVE yang dapat membuat sesi login. |
| AUTH-BR-04 | Akun PENDING_VERIFICATION tidak boleh memperoleh sesi login; pengguna diarahkan ke proses verifikasi PB-02. |
| AUTH-BR-05 | Akun SUSPENDED tidak dapat login sampai statusnya diubah oleh pihak yang berwenang. |
| AUTH-BR-06 | Kata sandi harus diverifikasi terhadap hash; sistem tidak menyimpan kata sandi plaintext. |
| AUTH-BR-07 | Pesan kegagalan kredensial tidak boleh mengungkap apakah identifier tertentu terdaftar. |
| AUTH-BR-08 | Setiap login berhasil menghasilkan sesi unik yang terhubung ke satu akun pengguna. |
| AUTH-BR-09 | Sesi mempunyai waktu penerbitan dan kedaluwarsa serta dapat dicabut. Nilai durasi/idle timeout ditetapkan dalam kebijakan keamanan dan konfigurasi teknis. |
| AUTH-BR-10 | Logout harus mencabut sesi pada sisi server dan menghapus token/cookie autentikasi di sisi klien. |
| AUTH-BR-11 | Sesi yang telah kedaluwarsa atau dicabut tidak boleh digunakan kembali. |
| AUTH-BR-12 | Sistem menerapkan rate limiting atau kontrol percobaan berulang; ambang batas harus dapat dikonfigurasi dan disetujui. |
| AUTH-BR-13 | Secret autentikasi hanya disimpan pada environment/configuration secret dan tidak boleh di-commit ke repository. |
| AUTH-BR-14 | Sesi login harus menggunakan mekanisme penyimpanan token/cookie yang aman; contoh arsitektur pada panduan Vibe Coding menggunakan JWT pada cookie `httpOnly`, tetapi detail final mengikuti `tech-stack.md`. |
| AUTH-BR-15 | PB-03 menggunakan entitas `users` dari PB-02 dan tidak membuat tabel akun baru. |
| AUTH-BR-16 | Aktivitas autentikasi dicatat melalui mekanisme logging/audit terpusat dengan prinsip minimisasi data. |
| AUTH-BR-17 | PB-03 tidak mengelola KYC, RDN, atau transaksi reksa dana. |
| AUTH-BR-18 | Pemulihan kata sandi, perubahan kata sandi, MFA, dan pengelolaan seluruh perangkat/sesi belum termasuk ruang lingkup dasar PB-03 sampai disetujui sebagai kebutuhan tambahan. |

## 7. Kondisi dan Batasan

1. Pengguna harus sudah mempunyai akun OrcaPedia yang dibuat melalui PB-02.
2. Login menggunakan satu identifier utama berupa email atau nomor telepon sesuai `contact_type` dan `contact_value` pada tabel `users`.
3. Akun yang belum menyelesaikan verifikasi kontak tetap berstatus PENDING_VERIFICATION dan harus melanjutkan proses PB-02.
4. Akun SUSPENDED tidak dapat masuk meskipun kata sandi benar.
5. Pengelolaan status akun dan perubahan profil bukan kewenangan PB-03; PB-03 hanya membaca status untuk menentukan akses.
6. Sesi login harus tetap dikenali lintas halaman selama masih valid, tetapi tidak boleh bertahan setelah dicabut atau kedaluwarsa.
7. Durasi sesi, idle timeout, cookie attributes, token rotation, serta ambang rate limiting harus ditetapkan di `tech-stack.md` atau kebijakan keamanan dan tidak diasumsikan sebagai nilai final dalam dokumen ini.
8. Implementasi demo dan produksi harus dibedakan. Demo boleh menggunakan konfigurasi lokal/simulasi; produksi wajib menerapkan pengelolaan secret, hash password, cookie/token aman, dan validasi sesi di sisi server.
9. Apabila pengguna membuka halaman publik ketika masih login, sistem dapat mempertahankan sesi dan menampilkan status akun sesuai rancangan UI; hal ini tidak mengubah kewajiban validasi server.
10. PB-03 tidak membuat, memverifikasi, atau mengirim OTP registrasi; proses tersebut merupakan bagian PB-02.

## 8. Referensi dan Traceability

- PRD: `product/_general/prd.md`
- Master Product Backlog: PB-03 — User Login, Logout & Session Management
- User Story: `us3-user-login-logout-session-management.md`
- User Flow: `uf3-user-login-logout-session-management.md`
- Database Requirement: `dt3-user-login-logout-session-management.md`
- Flowchart visual: `fc3-user-login-logout-session-management.png`
- Fitur terkait: PB-02 User Registration sebagai sumber akun/kontak/hash kata sandi/verifikasi; PB-04 User Account Management sebagai pengelola profil akun; PB-30 sebagai pengelola kontrol sistem, keamanan, dan audit.

## 9. Catatan untuk Review

- Product Owner perlu menyetujui kebijakan durasi sesi, idle timeout, ambang percobaan login, dan apakah fitur pemulihan kata sandi akan dimasukkan ke PB-03 atau menjadi kebutuhan terpisah.
- Vibe Coder perlu mengacu pada `tech-stack.md` untuk menentukan implementasi access token, refresh token/session identifier, cookie `httpOnly`, dan mekanisme pencabutan sesi.
- PB-03 harus menggunakan data `users` yang sudah dibuat PB-02; tidak boleh membuat tabel `users` kedua.
- Implementasi logout perlu diuji pada sisi server dan browser agar sesi/token lama tidak dapat dipakai ulang.
