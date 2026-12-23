# US-04: User Account Management

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-04 |
| ID Product Backlog | PB-04 |
| Nama fitur | User Account Management |
| Urutan prioritas | 4 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 — Core Platform & Education MVP |
| Aktor utama | Pengguna terdaftar (Registered User) |
| Aktor pendukung | Sistem OrcaPedia, Verification Service, Notification Provider (produksi) |
| Status database | **Perlu** |
| Referensi utama | `product/_general/prd.md`, bagian 1.6, 4, 5.3, 6, 7.2, 8.1, 8.2, dan 8.4; Master Product Backlog PB-04; DT-02; US/UF/DT-03 |

## 2. User Story

**Sebagai pengguna terdaftar, saya ingin melihat dan memperbarui informasi profil serta pengaturan akun yang diizinkan, termasuk mengelola informasi kontak dan preferensi akun, agar data akun saya tetap akurat dan saya dapat mengelola penggunaan layanan OrcaPedia.**

## 3. Deskripsi Fitur

User Account Management menyediakan area akun yang hanya dapat digunakan oleh pengguna yang telah login. Pengguna dapat melihat informasi akun miliknya, memperbarui nama lengkap, mengajukan perubahan kontak utama, serta mengelola preferensi komunikasi opsional yang disediakan OrcaPedia.

PB-04 menggunakan kembali akun pada entitas `users` yang dibuat oleh PB-02 dan digunakan oleh PB-03. Fitur ini tidak membuat akun baru atau tabel profil duplikat. Nama lengkap dapat diperbarui pada record pengguna yang sama. Kontak utama (email atau nomor telepon) tidak langsung diganti ketika pengguna mengirim perubahan; sistem membuat permintaan perubahan dan mengharuskan pengguna membuktikan kepemilikan kontak baru melalui proses verifikasi. Kontak lama tetap menjadi kontak akun/login sampai verifikasi kontak baru berhasil.

Untuk preferensi akun, cakupan awal yang dapat ditelusuri dari dokumentasi PB-02 adalah persetujuan komunikasi pemasaran/promosi yang bersifat opsional dan terpisah dari persetujuan wajib registrasi. PB-04 menyediakan pengelolaan pilihan tersebut melalui riwayat `user_consents`. Jenis komunikasi dan teks persetujuan harus dikonfigurasi serta disetujui oleh pengelola konten/compliance. Pemberitahuan layanan yang esensial—misalnya keamanan akun atau informasi status transaksi layanan—tidak diperlakukan sebagai komunikasi promosi yang dapat dimatikan melalui preferensi ini.

PB-04 bukan fitur pengelolaan rekening investasi. KYC, SID, RDN, data kepemilikan unit reksa dana, dan transaksi investasi tetap berada pada APERD. Informasi profil risiko dan kesiapan finansial dikelola pada PB-05 sampai PB-07, bukan disunting dari halaman profil akun PB-04.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

- Menyediakan halaman Profil/Akun yang hanya dapat diakses oleh pengguna dengan sesi autentikasi valid dari PB-03.
- Menampilkan informasi milik pengguna yang sedang login, sekurang-kurangnya nama lengkap, tipe dan kontak utama, status verifikasi kontak, status akun, serta tanggal pembuatan akun apabila tersedia.
- Memungkinkan pengguna memperbarui nama lengkap (`users.full_name`) setelah validasi input.
- Menampilkan kontak utama saat ini tanpa membuka data milik pengguna lain.
- Memungkinkan pengguna mengajukan perubahan tipe/nilai kontak utama dari EMAIL ke EMAIL/PHONE atau sebaliknya sesuai format yang didukung PB-02.
- Memvalidasi format serta keunikan kontak baru sebelum dan pada saat perubahan dikomit.
- Menyimpan permintaan perubahan kontak sebagai status menunggu verifikasi; kontak lama tetap aktif sampai kontak baru diverifikasi.
- Mengirim challenge/OTP ke kontak baru melalui mekanisme verifikasi PB-02 yang diperluas untuk tujuan `CONTACT_CHANGE`.
- Memverifikasi OTP dengan aturan masa berlaku, batas percobaan, pengiriman ulang, dan invalidasi yang mengikuti konfigurasi Verification Service PB-02.
- Mengganti `users.contact_type`, `users.contact_value`, dan `users.contact_verified_at` secara atomik setelah OTP valid dan kontak baru masih tersedia.
- Menampilkan status permintaan perubahan kontak, misalnya menunggu verifikasi, berhasil, kedaluwarsa, atau dibatalkan.
- Memungkinkan pengguna membatalkan permintaan perubahan kontak yang masih menunggu verifikasi.
- Menyediakan pengaturan persetujuan komunikasi edukasi/pemasaran/promosi yang bersifat opsional, apabila kategori dan teks persetujuannya telah dikonfigurasi.
- Menyimpan setiap perubahan pilihan komunikasi sebagai catatan baru pada `user_consents` agar riwayat tindakan pengguna dapat ditelusuri; pilihan awal tidak boleh diasumsikan telah diberikan.
- Menampilkan pilihan komunikasi terkini berdasarkan catatan consent terbaru untuk tipe consent terkait.
- Menjaga preferensi komunikasi opsional terpisah dari syarat penggunaan, pemberitahuan privasi, dan notifikasi layanan yang wajib/operasional.
- Menampilkan konfirmasi ketika pembaruan berhasil dan pesan yang aman ketika proses gagal.
- Mengirim peristiwa pembaruan profil, perubahan kontak, pembatalan permintaan, serta perubahan preferensi ke mekanisme audit terpusat PB-30 dengan minimisasi data.
- Memperbarui `users.updated_at` setiap terjadi perubahan data akun yang relevan.

### 4.2. Tidak Termasuk (Out of Scope)

- Registrasi akun, aktivasi akun awal, OTP registrasi, login, logout, dan pengelolaan sesi autentikasi; ditangani PB-02 dan PB-03.
- Pemulihan/reset kata sandi, perubahan kata sandi, MFA, pengelolaan daftar perangkat, serta pencabutan sesi seluruh perangkat; belum menjadi cakupan yang didefinisikan pada PB-04 dan memerlukan keputusan Product Owner serta penyelarasan dengan PB-03.
- Penghapusan permanen akun, penutupan akun, atau permintaan penghapusan data; memerlukan kebijakan retensi, dasar pemrosesan, dan alur pemenuhan hak subjek data yang ditetapkan terpisah.
- Penambahan beberapa kontak sekunder atau pengelolaan buku alamat. PB-02 DT menyebut kontak sekunder dapat ditambahkan apabila dibutuhkan, tetapi jumlah, fungsi, dan prioritasnya belum ditetapkan. Cakupan awal PB-04 mengelola satu kontak utama.
- Perubahan status akun ACTIVE/SUSPENDED oleh pengguna; status akun dikelola oleh proses lifecycle dan administrator yang berwenang.
- Perubahan jawaban, skor, kategori profil risiko, atau status kesiapan finansial; ditangani PB-05, PB-06, dan PB-07.
- Perubahan data KYC, SID, RDN, rekening bank, portofolio, atau instruksi transaksi reksa dana.
- Pengaturan bahasa, tema tampilan, preferensi perangkat, dan konfigurasi notifikasi granular lain yang belum didefinisikan pada PRD.
- Pengelolaan dokumen syarat penggunaan dan pemberitahuan privasi; dikelola secara terpusat melalui PB-30.
- Pengiriman komunikasi promosi jika belum ada konfigurasi kanal, dasar pemrosesan, teks persetujuan, dan mekanisme pengiriman yang disetujui.

## 5. Acceptance Criteria

### AC-01 — Akses Halaman Akun

**Given** pengguna memiliki sesi autentikasi yang valid, **When** pengguna membuka menu Profil/Akun, **Then** sistem menampilkan halaman akun milik pengguna tersebut.

### AC-02 — Akses Tanpa Autentikasi

**Given** pengguna tidak memiliki sesi valid atau sesi telah kedaluwarsa/dicabut, **When** pengguna membuka halaman Profil/Akun, **Then** sistem menolak akses dan mengarahkan pengguna ke proses login PB-03.

### AC-03 — Menampilkan Informasi Akun Sendiri

**Given** pengguna berhasil membuka halaman akun, **When** sistem memuat data profil, **Then** sistem hanya menampilkan data yang terkait dengan `users.id` dari sesi aktif, termasuk nama lengkap, kontak utama, status verifikasi, dan status akun yang bersifat read-only.

### AC-04 — Memperbarui Nama Lengkap

**Given** pengguna berada pada halaman akun dan nama baru telah diisi dengan format yang valid, **When** pengguna menyimpan perubahan, **Then** sistem memperbarui `users.full_name` untuk akun tersebut, memperbarui `users.updated_at`, dan menampilkan konfirmasi berhasil.

### AC-05 — Validasi Nama Lengkap

**Given** nama lengkap kosong atau tidak memenuhi batas validasi aplikasi, **When** pengguna mencoba menyimpan perubahan, **Then** sistem menolak pembaruan, mempertahankan data sebelumnya, dan menampilkan pesan validasi pada field terkait.

### AC-06 — Menampilkan Kontak Utama

**Given** pengguna membuka pengaturan kontak, **When** sistem memuat informasi akun, **Then** sistem menampilkan tipe dan nilai kontak utama serta status verifikasinya tanpa menampilkan kontak milik akun lain.

### AC-07 — Mengajukan Perubahan Kontak

**Given** pengguna memasukkan tipe dan kontak baru yang formatnya valid, **When** pengguna mengirim permintaan perubahan kontak, **Then** sistem memeriksa konflik kontak, membuat permintaan berstatus `PENDING_VERIFICATION`, dan memulai verifikasi ke kontak baru.

### AC-08 — Kontak Lama Tetap Berlaku Selama Verifikasi

**Given** permintaan perubahan kontak masih berstatus `PENDING_VERIFICATION`, **When** pengguna melihat profil atau melakukan login, **Then** kontak utama pada `users` belum berubah dan tetap menggunakan kontak lama.

### AC-09 — Perubahan Kontak Setelah OTP Valid

**Given** permintaan perubahan kontak masih aktif dan OTP yang dimasukkan valid, belum kedaluwarsa, belum digunakan, serta kontak baru masih unik, **When** pengguna menyelesaikan verifikasi, **Then** sistem secara atomik memperbarui tipe/nilai kontak utama dan `contact_verified_at`, menandai permintaan selesai, serta menginvalidasi challenge terkait yang tidak lagi berlaku.

### AC-10 — OTP Tidak Valid atau Kedaluwarsa

**Given** pengguna memasukkan OTP yang salah, sudah digunakan, kedaluwarsa, atau telah mencapai batas percobaan, **When** sistem memverifikasi challenge, **Then** sistem menolak perubahan kontak, tidak mengubah kontak utama, dan menampilkan status yang sesuai.

### AC-11 — Kontak Baru Telah Digunakan

**Given** kontak baru telah dipakai oleh akun lain atau menjadi konflik saat proses komit, **When** pengguna mengajukan atau mengonfirmasi perubahan kontak, **Then** sistem menolak perubahan, mempertahankan kontak lama, dan meminta pengguna menggunakan kontak lain.

### AC-12 — Membatalkan Perubahan Kontak

**Given** permintaan perubahan kontak masih menunggu verifikasi, **When** pengguna memilih Batalkan, **Then** sistem menandai permintaan dan challenge aktif sebagai dibatalkan/invalidated, sementara kontak utama tetap tidak berubah.

### AC-13 — Preferensi Komunikasi Bersifat Opsional

**Given** preferensi komunikasi telah dikonfigurasi dan pengguna membuka pengaturan akun, **When** pengguna memilih aktif/nonaktif untuk komunikasi edukasi atau pemasaran yang bersifat opsional, **Then** sistem menyimpan tindakan tersebut sebagai catatan `user_consents` dengan `consent_type` yang sesuai.

### AC-14 — Tidak Mengasumsikan Persetujuan Awal

**Given** belum terdapat catatan consent komunikasi opsional untuk pengguna, **When** halaman preferensi dibuka, **Then** sistem menampilkan status belum memberikan persetujuan/nonaktif secara default dan tidak mengirim komunikasi promosi atas dasar persetujuan yang tidak tercatat.

### AC-15 — Riwayat Perubahan Preferensi

**Given** pengguna mengubah preferensi komunikasi lebih dari satu kali, **When** sistem menyimpan perubahan, **Then** setiap tindakan disimpan sebagai catatan historis dan status terkini ditentukan dari catatan terakhir yang valid; catatan persetujuan sebelumnya tidak dihapus/ditimpa.

### AC-16 — Pemberitahuan Layanan Tetap Terpisah

**Given** pengguna menonaktifkan komunikasi promosi/edukasi opsional, **When** sistem perlu mengirim pemberitahuan layanan yang esensial sesuai kebijakan, **Then** preferensi promosi tidak dianggap sebagai penolakan terhadap pemberitahuan layanan yang wajib/operasional.

### AC-17 — Isolasi Data Antar Akun

**Given** pengguna A sedang login, **When** pengguna mencoba mengakses atau mengubah resource akun pengguna B melalui parameter atau request yang dimanipulasi, **Then** sistem menolak tindakan dan tidak membaca atau mengubah data pengguna B.

### AC-18 — Kegagalan Sistem atau Koneksi

**Given** proses pembaruan profil, permintaan kontak, verifikasi, atau preferensi mengalami kegagalan server/database/koneksi, **When** sistem tidak menerima konfirmasi penyimpanan berhasil, **Then** sistem tidak menampilkan status berhasil, tidak membuat perubahan parsial yang tidak konsisten, dan memberikan pesan kegagalan yang sesuai.

### AC-19 — Pencatatan Audit dan Minimisasi Data

**Given** terjadi pembaruan profil, perubahan kontak, pembatalan permintaan, atau perubahan consent, **When** sistem mencatat peristiwa, **Then** event diteruskan ke audit terpusat PB-30 tanpa menyimpan password, OTP plaintext, token sesi, atau data rahasia lain.

### AC-20 — Konsistensi Data Akun

**Given** perubahan profil/kontak berhasil, **When** pengguna memuat ulang halaman atau login kembali, **Then** sistem menampilkan data terbaru yang tersimpan pada akun yang sama dan tidak membuat record `users` baru.

## 6. Business Rules Terkait

| ID | Aturan |
|---|---|
| BR-05 | Fitur personal membutuhkan akun terdaftar serta autentikasi yang sesuai. |
| BR-53 | Pemrosesan data pengguna harus memiliki dasar pemrosesan, tujuan, batas penggunaan, dan mekanisme pemenuhan hak subjek data. |
| ACC-BR-01 | PB-04 hanya mengelola data akun milik `users.id` yang terikat pada sesi aktif. |
| ACC-BR-02 | Nama lengkap dapat diperbarui oleh pemilik akun setelah lolos validasi. |
| ACC-BR-03 | Kontak utama hanya boleh berubah setelah kepemilikan kontak baru diverifikasi. |
| ACC-BR-04 | Kontak lama tetap menjadi kontak akun/login selama permintaan kontak baru belum diverifikasi. |
| ACC-BR-05 | Kontak baru harus dinormalisasi mengikuti aturan PB-02 dan tetap unik pada pasangan `contact_type` + `contact_value`. |
| ACC-BR-06 | Verifikasi kontak PB-04 menggunakan Verification Service dan entitas `verification_challenges` PB-02 yang diperluas dengan purpose perubahan kontak; OTP tidak boleh disimpan sebagai plaintext. |
| ACC-BR-07 | Setiap permintaan perubahan kontak yang belum selesai dapat dibatalkan atau kedaluwarsa dan tidak boleh dipakai ulang setelah selesai. |
| ACC-BR-08 | Satu akun hanya boleh memiliki satu permintaan perubahan kontak utama yang berstatus pending pada satu waktu; permintaan sebelumnya harus diselesaikan, dibatalkan, atau diinvalidasi sebelum permintaan baru aktif. |
| ACC-BR-09 | Perubahan kontak harus dikomit dalam transaksi database setelah OTP valid dan pemeriksaan keunikan terakhir berhasil. |
| ACC-BR-10 | Preferensi komunikasi pemasaran/promosi bersifat opsional, terpisah dari persetujuan wajib registrasi, dan default-nya tidak aktif apabila tidak ada consent tercatat. |
| ACC-BR-11 | Perubahan preferensi consent dicatat secara historis; status terkini mengikuti record terakhir untuk jenis consent terkait. |
| ACC-BR-12 | Penonaktifan komunikasi promosi tidak otomatis menonaktifkan pemberitahuan layanan esensial. |
| ACC-BR-13 | PB-04 menggunakan kembali entitas `users`, `user_consents`, dan `verification_challenges`; tidak boleh membuat entitas akun/consent/OTP duplikat. |
| ACC-BR-14 | PB-04 tidak mengubah status akun ACTIVE/SUSPENDED dan tidak mengelola profil risiko atau data KYC investasi. |
| ACC-BR-15 | Aktivitas perubahan akun diteruskan ke audit log PB-30 dengan prinsip minimisasi data. |
| ACC-BR-16 | Durasi challenge, batas percobaan, cooldown resend, retensi data, dan kebijakan sesi mengikuti konfigurasi keamanan yang disetujui; nilai final tidak ditetapkan oleh PB-04. |

## 7. Kondisi dan Batasan

1. Pengguna sudah memiliki akun dari PB-02, statusnya memungkinkan login, dan sesi autentikasi dikelola PB-03.
2. PB-04 tidak mengganti atau membuat ulang identitas pengguna. `users.id` tetap menjadi identitas utama lintas fitur.
3. Cakupan kontak tahap awal adalah satu kontak utama. Kontak sekunder belum disertakan karena jumlah, tujuan, dan mekanisme penggunaannya belum ditetapkan pada Master Product Backlog.
4. Perubahan kontak utama membutuhkan verifikasi kontak baru; kontak yang belum diverifikasi tidak boleh dipakai sebagai kontak utama/login.
5. PB-04 menggunakan pola OTP PB-02; konfigurasi waktu kedaluwarsa, percobaan maksimum, dan cooldown tidak ditetapkan ulang di dokumen ini.
6. Preferensi akun yang ditetapkan untuk cakupan awal adalah consent komunikasi edukasi/pemasaran opsional, selaras dengan catatan DT-02 bahwa consent pemasaran harus dipisahkan dari consent wajib. Kategori komunikasi dan konten persetujuannya perlu dikelola PB-30.
7. Persetujuan untuk komunikasi promosi tidak boleh dicentang otomatis atau disimpulkan dari persetujuan syarat penggunaan/pemberitahuan privasi.
8. Perubahan kontak yang sukses memperbarui kredensial identifier yang digunakan PB-03. Kebijakan apakah perubahan kontak mewajibkan autentikasi ulang atau pencabutan sesi lain perlu ditetapkan melalui keputusan keamanan dan integrasi PB-03.
9. Perubahan kata sandi, reset password, penutupan akun, dan penghapusan data belum ditetapkan dalam ruang lingkup PB-04.
10. UI dapat menampilkan data kontak yang dimasking sebagian untuk mengurangi paparan data pribadi; format masking mengikuti pedoman UI/security.
11. Komunikasi promosi tidak dikirim sebelum kanal, provider, dasar pemrosesan, teks consent, dan mekanisme unsubscribe/withdrawal tersedia.
12. Seluruh data diproses sesuai kebijakan privasi, kontrol akses, retensi, dan minimisasi data OrcaPedia.

## 8. Referensi dan Traceability

- PRD: `product/_general/prd.md` — bagian 1.6, 4, 5.3, 6, 7.2, 8.1, 8.2, dan 8.4.
- Master Product Backlog: PB-04 — User Account Management.
- Sumber data akun: PB-02 User Registration (`users`, `user_consents`, `verification_challenges`).
- Fitur autentikasi: PB-03 User Login, Logout & Session Management (`user_sessions`).
- Fitur lanjutan: PB-05 Risk Profiling Assessment dan PB-30 Admin, Partnership, Compliance & System Management.

## 9. Catatan untuk Review

- Product Owner perlu mengonfirmasi cakupan preferensi komunikasi yang tampil pada MVP (kategori, wording consent, dan kanal yang didukung).
- Product Owner/penanggung jawab keamanan perlu memutuskan apakah perubahan kontak utama memerlukan re-authentication dan apakah sesi lain harus dicabut setelah kontak berubah.
- Penanggung jawab produk perlu memutuskan apakah kontak sekunder akan masuk backlog lanjutan.
- Perubahan password, penghapusan akun, dan pemenuhan hak penghapusan data memerlukan definisi fitur serta kebijakan tersendiri.

---
