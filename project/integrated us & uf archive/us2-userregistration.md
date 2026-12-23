# US-02: User Registration

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-02 |
| ID Product Backlog | PB-02 |
| Nama fitur | User Registration |
| Urutan prioritas | 2 |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 — Core Platform & Education MVP |
| Aktor utama | Pengunjung yang belum memiliki akun (Visitor) |
| Status database | **Perlu** |
| Referensi utama | `product/_general/prd.md`, bagian 5.3, 6, 7.2, 8.1, 8.2, dan 9.1; Master Product Backlog PB-02 |

## 2. User Story

**Sebagai pengunjung yang belum memiliki akun, saya ingin mendaftarkan diri dengan mengisi nama lengkap, email atau nomor telepon, kata sandi, melakukan verifikasi kontak apabila mekanisme verifikasi digunakan, serta menyetujui syarat penggunaan dan pemberitahuan privasi, agar saya memiliki akun OrcaPedia yang terverifikasi dan dapat menggunakan fitur platform yang memerlukan autentikasi.**

## 3. Deskripsi Fitur

User Registration merupakan proses bagi pengunjung yang belum mempunyai akun untuk membuat akun OrcaPedia. Fitur ini menjadi pintu masuk ke layanan personal yang memerlukan akun, seperti penyimpanan hasil profil risiko, progres pembelajaran, kuota Level 2, subscription, riwayat pembayaran, dan pengelolaan akun.

Pada proses registrasi, pengguna mengisi informasi akun yang diperlukan, memasukkan satu kontak utama berupa alamat email atau nomor telepon, membuat kata sandi, mengonfirmasi kata sandi, serta menyetujui syarat penggunaan dan menerima pemberitahuan/kebijakan privasi. Sistem memvalidasi format dan keunikan kontak sebelum membuat akun.

Apabila verifikasi kontak diterapkan, akun dibuat dengan status **Pending Verification** sampai pengguna memasukkan kode verifikasi yang benar dan masih berlaku. Setelah kontak berhasil diverifikasi, status akun berubah menjadi **Active**. Pengguna kemudian diarahkan ke halaman Login yang dikelola oleh PB-03. PB-02 tidak membuat sesi login.

Untuk demonstrasi MVP, mekanisme OTP dapat menggunakan kode simulasi `123456` yang ditampilkan melalui notifikasi di layar. Kode tetap tersebut hanya boleh digunakan pada lingkungan demo/pengujian dan tidak boleh digunakan pada produksi. Pada implementasi produksi, kode harus dibuat secara aman dan dikirim melalui kanal email atau SMS/kanal lain yang telah dipilih dan diintegrasikan secara sah.

Registrasi akun OrcaPedia bukan proses pembukaan rekening investasi. Pengisian data KYC, penerbitan SID, pembukaan RDN, serta proses registrasi dan transaksi investasi tetap menjadi tanggung jawab APERD atau pihak berwenang terkait.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

- Menyediakan halaman/form registrasi yang dapat diakses pengunjung.
- Mengumpulkan nama lengkap.
- Mengumpulkan satu kontak utama berupa email atau nomor telepon.
- Mengidentifikasi tipe kontak yang digunakan, yaitu email atau nomor telepon.
- Mengumpulkan kata sandi dan konfirmasi kata sandi.
- Memvalidasi kelengkapan dan format input.
- Memvalidasi kesesuaian kata sandi dan konfirmasi kata sandi.
- Menerapkan aturan minimum kata sandi sesuai kebijakan keamanan aplikasi.
- Memeriksa apakah kontak utama yang telah dinormalisasi sudah digunakan oleh akun lain.
- Menampilkan syarat penggunaan dan pemberitahuan/kebijakan privasi yang berlaku.
- Merekam persetujuan syarat penggunaan dan pengakuan/penerimaan pemberitahuan privasi beserta versi dokumen dan waktu persetujuan.
- Membuat akun dengan status awal Pending Verification apabila verifikasi kontak diperlukan.
- Menyediakan verifikasi kontak dengan OTP sesuai mode implementasi.
- Menyediakan pengiriman ulang kode verifikasi dengan pembatasan waktu dan percobaan.
- Mengubah status akun menjadi Active setelah verifikasi kontak berhasil.
- Menampilkan pemberitahuan keberhasilan dan mengarahkan pengguna ke halaman Login PB-03.
- Menyimpan password dalam bentuk hash, bukan plaintext.
- Menangani input tidak valid, kontak yang sudah terdaftar, kode verifikasi salah/kedaluwarsa, serta kegagalan sistem.

### 4.2. Tidak Termasuk (Out of Scope)

- Login, logout, pembuatan sesi, refresh token, dan pengelolaan sesi; ditangani PB-03.
- Pengelolaan atau perubahan profil akun setelah registrasi; ditangani PB-04.
- Kuesioner profil risiko dan penilaian kesiapan finansial; ditangani PB-05 sampai PB-07.
- Proses KYC, penerbitan SID, pembukaan RDN, dan pembukaan rekening investasi; dilakukan melalui APERD/pihak terkait.
- Proses transaksi pembelian atau pencairan reksa dana.
- Pengiriman OTP produksi melalui SMS/email gateway sungguhan pada MVP demo; integrasi produksi menjadi dependensi implementasi lanjutan.
- Fitur pemulihan kata sandi; ditangani pada cakupan autentikasi PB-03 apabila ditetapkan.
- Persetujuan pemasaran/promosi yang bersifat opsional; bila kelak ditambahkan, persetujuan tersebut harus terpisah dan tidak dicentang secara default.

## 5. Acceptance Criteria

Kriteria penerimaan menggunakan format **Given – When – Then** dan harus dapat diuji.

### AC-01 — Akses Halaman Registrasi

- **Given** pengunjung belum memiliki akun dan berada di landing page atau halaman publik,
- **When** pengunjung memilih tombol Daftar,
- **Then** sistem mengarahkan pengunjung ke halaman registrasi PB-02.

### AC-02 — Tampilan Form Registrasi

- **Given** pengunjung membuka halaman registrasi,
- **When** halaman berhasil dimuat,
- **Then** sistem menampilkan form yang memuat nama lengkap, email atau nomor telepon sebagai kontak utama, kata sandi, konfirmasi kata sandi, tautan syarat penggunaan, pemberitahuan/kebijakan privasi, serta kontrol persetujuan yang diwajibkan.

### AC-03 — Validasi Nama Lengkap

- **Given** pengunjung berada pada form registrasi,
- **When** pengunjung mengosongkan nama lengkap atau memasukkan nilai yang tidak memenuhi validasi,
- **Then** sistem menolak pengajuan dan menampilkan pesan validasi pada field terkait.

### AC-04 — Kontak Utama Wajib dan Valid

- **Given** pengunjung mengisi form registrasi,
- **When** pengunjung tidak mengisi kontak utama atau format email/nomor telepon tidak valid,
- **Then** sistem menolak pengajuan dan menjelaskan format kontak yang harus diperbaiki.

### AC-05 — Kontak Utama Unik

- **Given** pengunjung memasukkan email atau nomor telepon yang telah dinormalisasi,
- **When** kontak tersebut sudah terdaftar pada akun lain,
- **Then** sistem tidak membuat akun duplikat dan menampilkan informasi bahwa kontak telah digunakan, disertai jalur menuju Login PB-03.

### AC-06 — Validasi Kata Sandi

- **Given** pengunjung mengisi kata sandi,
- **When** kata sandi tidak memenuhi kebijakan minimum atau konfirmasi kata sandi tidak sama,
- **Then** sistem menolak pengajuan dan menampilkan pesan yang menjelaskan perbaikan yang diperlukan.

### AC-07 — Persetujuan Syarat Penggunaan dan Privasi

- **Given** pengunjung mengisi seluruh data registrasi,
- **When** pengunjung belum menyetujui syarat penggunaan atau belum menyelesaikan tindakan pengakuan/penerimaan pemberitahuan privasi yang diwajibkan,
- **Then** sistem tidak mengizinkan registrasi dilanjutkan dan menunjukkan kontrol yang harus diselesaikan.

### AC-08 — Pengiriman Form Registrasi yang Valid

- **Given** seluruh field wajib valid, kontak belum digunakan, kata sandi dan konfirmasi sesuai, serta persetujuan wajib telah diberikan,
- **When** pengunjung menekan tombol Daftar,
- **Then** sistem memproses permintaan registrasi dan membuat akun dengan status Pending Verification apabila verifikasi kontak diwajibkan.

### AC-09 — Kode Verifikasi pada Mode Demo

- **Given** aplikasi berjalan pada lingkungan demo/pengujian dan akun menunggu verifikasi,
- **When** sistem menampilkan proses verifikasi kontak,
- **Then** sistem memberikan instruksi kode simulasi `123456` melalui notifikasi/komponen demo agar alur dapat diuji tanpa SMS/email gateway sungguhan; kode ini tidak boleh digunakan pada lingkungan produksi.

### AC-10 — Kode Verifikasi pada Mode Produksi

- **Given** aplikasi berjalan pada lingkungan produksi dan kanal verifikasi telah dikonfigurasi,
- **When** akun menunggu verifikasi,
- **Then** sistem membuat kode verifikasi yang aman dan mengirimkannya ke kontak utama pengguna melalui kanal yang telah dikonfigurasi, tanpa menampilkan kode rahasia pada layar aplikasi atau log.

### AC-11 — Verifikasi Kontak Berhasil

- **Given** akun berstatus Pending Verification dan pengguna menerima kode verifikasi yang masih berlaku,
- **When** pengguna memasukkan kode yang benar sebelum batas waktu dan batas percobaan tercapai,
- **Then** sistem menandai challenge sebagai telah digunakan, mencatat waktu verifikasi, dan mengubah status akun menjadi Active.

### AC-12 — Kode Verifikasi Salah

- **Given** akun sedang menunggu verifikasi,
- **When** pengguna memasukkan kode yang tidak sesuai,
- **Then** sistem menolak verifikasi, menampilkan pesan kesalahan, dan memperbarui jumlah percobaan tanpa mengaktifkan akun.

### AC-13 — Kode Verifikasi Kedaluwarsa atau Batas Percobaan Tercapai

- **Given** kode verifikasi telah melewati masa berlaku atau jumlah percobaan maksimum telah tercapai,
- **When** pengguna mengirimkan kode tersebut,
- **Then** sistem menolak kode dan menyediakan proses meminta kode baru sesuai pembatasan pengiriman ulang.

### AC-14 — Pengiriman Ulang Kode Verifikasi

- **Given** akun masih berstatus Pending Verification,
- **When** masa tunggu pengiriman ulang telah terpenuhi dan pengguna meminta kode baru,
- **Then** sistem menerbitkan challenge baru, menonaktifkan challenge sebelumnya, serta mengirimkan/menampilkan instruksi sesuai mode demo atau produksi.

### AC-15 — Registrasi Berhasil dan Pengalihan ke Login

- **Given** kontak pengguna berhasil diverifikasi dan status akun telah menjadi Active,
- **When** proses registrasi selesai,
- **Then** sistem menampilkan pemberitahuan keberhasilan dan mengarahkan pengguna ke halaman Login PB-03; PB-02 tidak membuat sesi login.

### AC-16 — Perlindungan Kata Sandi dan Kode Verifikasi

- **Given** data registrasi dan verifikasi diproses atau disimpan,
- **When** sistem menyimpan data atau menulis log,
- **Then** kata sandi hanya disimpan dalam bentuk hash, kode OTP tidak disimpan dalam bentuk plaintext, dan data rahasia tidak ditampilkan pada log atau respons yang tidak berwenang.

### AC-17 — Kegagalan Penyimpanan atau Layanan Verifikasi

- **Given** pengunjung telah mengirimkan data registrasi yang valid,
- **When** penyimpanan akun atau layanan verifikasi mengalami gangguan,
- **Then** sistem menampilkan pemberitahuan bahwa proses belum selesai, tidak mengaktifkan akun, dan menyediakan tindakan mencoba kembali atau meminta pengiriman ulang tanpa membuat akun aktif ganda.

### AC-18 — Tidak Ada Proses KYC Investasi

- **Given** pengunjung menyelesaikan registrasi OrcaPedia,
- **When** akun berhasil dibuat,
- **Then** sistem tidak meminta dokumen KYC investasi, SID, RDN, atau data pembukaan rekening investasi sebagai bagian dari PB-02.

## 6. Business Rules Terkait

### 6.1. Aturan dari PRD

| ID Aturan | Aturan |
|---|---|
| BR-05 | Fitur personal seperti penyimpanan profil, progres, subscription, dan riwayat membutuhkan akun terdaftar serta autentikasi yang sesuai. |
| BR-53 | Pemrosesan data pengguna harus mempunyai dasar pemrosesan, tujuan, batas penggunaan, dan mekanisme pemenuhan hak subjek data sesuai ketentuan. |
| NFR 8.1 | Password harus disimpan dalam bentuk hash yang aman, bukan plaintext. |
| NFR 8.2 | Data yang dikumpulkan harus diminimalkan, tujuan pemrosesan dijelaskan, dan persetujuan harus dapat dibuktikan apabila digunakan sebagai dasar pemrosesan. |

### 6.2. Aturan Khusus Fitur Registrasi

| ID Aturan | Aturan |
|---|---|
| REG-BR-01 | Pengunjung harus memberikan nama lengkap dan satu kontak utama berupa email atau nomor telepon. |
| REG-BR-02 | Kontak utama yang telah dinormalisasi harus unik untuk mencegah akun duplikat. Normalisasi email dan nomor telepon dilakukan sebelum pemeriksaan keunikan. |
| REG-BR-03 | Akun yang memerlukan verifikasi kontak harus berstatus Pending Verification sampai verifikasi berhasil. |
| REG-BR-04 | Akun hanya berubah menjadi Active setelah kode verifikasi valid dan masih berlaku berhasil diverifikasi. |
| REG-BR-05 | Pada lingkungan demo/pengujian, OTP dapat menggunakan kode simulasi `123456`; mekanisme ini dilarang digunakan sebagai autentikasi produksi. |
| REG-BR-06 | Pada produksi, OTP harus dibuat secara aman, memiliki masa berlaku, batas percobaan, pembatasan pengiriman ulang, dan dikirim melalui kanal yang telah dikonfigurasi. |
| REG-BR-07 | Nilai masa berlaku OTP, batas percobaan, dan cooldown pengiriman ulang harus dapat dikonfigurasi. Nilai awal yang direkomendasikan untuk validasi: masa berlaku 5 menit, cooldown 60 detik, dan maksimum 5 percobaan per challenge. Nilai final harus disetujui Product Owner dan ditinjau tim teknis/keamanan. |
| REG-BR-08 | Syarat penggunaan dan pemberitahuan/kebijakan privasi harus ditampilkan dengan versi yang berlaku dan tindakan persetujuan/pengakuan wajib harus direkam. |
| REG-BR-09 | Persetujuan untuk pemasaran/promosi, jika kelak disediakan, harus terpisah dari persetujuan wajib dan tidak boleh dicentang secara default. |
| REG-BR-10 | Password tidak boleh disimpan atau dicatat dalam bentuk plaintext; penyimpanan menggunakan algoritma hashing yang ditetapkan pada `tech-stack.md`. |
| REG-BR-11 | Kode OTP tidak boleh disimpan dalam bentuk plaintext setelah dibuat; sistem menyimpan representasi hash atau mekanisme aman setara. |
| REG-BR-12 | PB-02 tidak membuat sesi login. Setelah akun aktif, pengguna diarahkan ke PB-03 untuk login. |
| REG-BR-13 | Registrasi OrcaPedia tidak menggantikan KYC, penerbitan SID, pembukaan RDN, atau registrasi investor pada APERD. |

## 7. Kondisi dan Batasan

1. PB-02 hanya menangani pembuatan akun OrcaPedia dan verifikasi kontak pada proses registrasi.
2. Satu kontak utama berupa email atau nomor telepon wajib diberikan. Dukungan penyimpanan kontak sekunder dapat ditangani melalui PB-04.
3. Status Pending Verification tidak boleh memperoleh akses ke fitur personal yang mensyaratkan akun aktif dan autentikasi.
4. Setelah verifikasi berhasil, pengguna diarahkan ke PB-03; proses login dan pembuatan sesi tidak termasuk PB-02.
5. OTP `123456` merupakan kode demonstrasi saja. Integrasi pengiriman OTP produksi merupakan dependensi implementasi lanjutan.
6. Rekomendasi masa berlaku, cooldown, dan batas percobaan OTP harus dapat dikonfigurasi dan belum dianggap sebagai keputusan final sampai disetujui Product Owner.
7. Pengumpulan data dibatasi pada kebutuhan pembuatan akun; data KYC investasi tidak dikumpulkan dalam fitur ini.
8. Pesan untuk kontak yang sudah terdaftar harus informatif tetapi tidak boleh membocorkan informasi akun kepada pihak yang tidak berwenang secara berlebihan.
9. Jika pengguna menutup halaman setelah akun berstatus Pending Verification, sistem harus memungkinkan proses verifikasi dilanjutkan melalui mekanisme yang ditentukan pada PB-02/PB-03 tanpa membuat akun duplikat.

## 8. Referensi dan Traceability

- PRD: `product/_general/prd.md`
- Master Product Backlog: PB-02 — User Registration
- User Flow: `uf2-userregistration.md`
- Database Requirement: `dt2-userregistration.md`
- Flowchart visual: `fc2-userregistration.png`
- Fitur terkait: PB-01 Landing Page & Navigation, PB-03 User Login, Logout & Session Management, PB-04 User Account Management, dan PB-30 Admin, Partnership, Compliance & System Management.

## 9. Catatan untuk Review

1. Bentuk kontak utama pada MVP ditetapkan sebagai satu field yang menerima email atau nomor telepon. Keputusan mendukung email dan nomor telepon sekaligus sebagai kontak utama/sekunder dapat dikembangkan melalui PB-04.
2. Aturan minimum kata sandi disarankan minimal 8 karakter sebagai baseline awal, sedangkan ketentuan kompleksitas final harus mengikuti kebijakan keamanan pada `tech-stack.md`.
3. Nilai masa berlaku OTP 5 menit, cooldown 60 detik, dan maksimum 5 percobaan merupakan rekomendasi awal yang masih memerlukan persetujuan Product Owner.
4. Perbedaan mode demo dan produksi harus diterapkan melalui konfigurasi lingkungan, bukan hanya menyembunyikan kode demo pada antarmuka.
5. Penggunaan dasar pemrosesan, persetujuan, dan pemberitahuan privasi harus ditinjau agar tidak seluruh pemrosesan data dipaksakan menggunakan satu checkbox persetujuan.
