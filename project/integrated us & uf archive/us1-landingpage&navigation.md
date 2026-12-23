# US-01: Landing Page & Navigation

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-01 |
| ID Product Backlog | PB-01 |
| Nama fitur | Landing Page & Navigation |
| Prioritas | Must |
| Fase rekomendasi | Phase 1 — Core Platform & Education MVP |
| Aktor utama | Pengunjung (Visitor) |
| Status database | Tidak Perlu |
| Referensi utama | PRD OrcaPedia v1.0, Bagian 1, 5.1, 5.3, 6, dan 7 |

## 2. User Story

**Sebagai pengunjung, saya ingin melihat landing page yang menjelaskan identitas, spesialisasi, layanan, keunggulan, dan cara kerja OrcaPedia serta dapat menavigasi halaman utama, agar saya memahami manfaat platform dan dapat menemukan layanan atau tindakan berikutnya dengan mudah.**

## 3. Deskripsi Fitur

Landing Page & Navigation merupakan halaman publik pertama yang menjadi titik masuk pengunjung ke OrcaPedia. Halaman ini memperkenalkan OrcaPedia sebagai platform yang berspesialisasi pada edukasi, pembelajaran analisis, dan agregasi informasi produk reksa dana.

Landing page menyampaikan informasi utama mengenai:

1. Identitas merek OrcaPedia dan tagline **“Paham Reksa Dana Sebelum Melangkah.”**
2. Fokus produk pada Reksa Dana Pasar Uang (RDPU), Reksa Dana Pendapatan Tetap (RDPT), Reksa Dana Campuran, dan Reksa Dana Saham.
3. Layanan utama, yaitu edukasi reksa dana, pembelajaran Fund Fact Sheet (FFS), simulasi/insight edukatif, serta informasi dan perbandingan produk lintas APERD.
4. Gambaran cara kerja OrcaPedia dari pengenalan profil risiko, pembelajaran, penelusuran/perbandingan produk, hingga handoff ke APERD.
5. Penjelasan transparan bahwa OrcaPedia bukan APERD atau Manajer Investasi, tidak menerima/menyimpan dana investasi, dan tidak memproses transaksi reksa dana.
6. Navigasi menuju bagian informasi pada landing page serta tindakan Daftar dan Masuk.

Landing page harus dapat diakses tanpa autentikasi. Proses registrasi dan login tidak termasuk penyelesaian PB-01; tombol Daftar dan Masuk hanya mengarahkan pengunjung ke proses yang dikelola oleh PB-02 dan PB-03.

Informasi tentang APERD atau mitra hanya boleh ditampilkan sebagai kemitraan aktif apabila hubungan kerja sama dan status informasinya telah diverifikasi. OrcaPedia tidak boleh menampilkan klaim seolah-olah OrcaPedia sendiri merupakan pihak yang berizin sebagai APERD atau telah memperoleh persetujuan OJK.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

- Menampilkan hero section yang memuat nama OrcaPedia, tagline, ringkasan proposisi nilai, dan ajakan untuk memulai.
- Menjelaskan spesialisasi OrcaPedia pada empat kategori reksa dana.
- Menampilkan ringkasan layanan edukasi, FFS Learning, simulasi/insight edukatif, dan agregasi informasi produk.
- Menampilkan gambaran cara kerja OrcaPedia dalam tahapan ringkas.
- Menampilkan prinsip netralitas informasi dan batas layanan OrcaPedia.
- Menyediakan navigasi menuju bagian/section landing page yang tersedia.
- Menyediakan tombol Daftar dan Masuk yang mengarah ke fitur autentikasi terkait.
- Menyediakan navigasi responsif untuk desktop dan perangkat mobile.
- Menampilkan disclaimer yang relevan, termasuk bahwa kinerja masa lalu tidak menjamin kinerja masa depan apabila informasi kinerja historis disebutkan.

### 4.2. Tidak Termasuk (Out of Scope)

- Proses pengisian formulir registrasi, verifikasi akun, login, logout, dan pengelolaan sesi; ditangani PB-02 sampai PB-04.
- Kuesioner, perhitungan, dan penentuan profil risiko; ditangani PB-05 sampai PB-07.
- Penyajian artikel dan pemutaran video edukasi; ditangani PB-09 sampai PB-14.
- Penyajian katalog, detail, filter, dan perbandingan produk aktual; ditangani PB-24 sampai PB-28.
- Proses referral dan pengalihan ke APERD; ditangani PB-29.
- Pengelolaan konten dinamis melalui admin/CMS; berada pada cakupan administrasi PB-30 apabila kelak diaktifkan.
- Penyimpanan data pengunjung, akun, preferensi, aktivitas, atau transaksi pada database oleh PB-01.

## 5. Acceptance Criteria

Kriteria penerimaan menggunakan format **Given – When – Then** dan harus dapat diuji.

### AC-01 — Akses Publik Landing Page

- **Given** pengunjung belum login dan membuka alamat utama OrcaPedia,
- **When** halaman berhasil dimuat,
- **Then** sistem menampilkan landing page tanpa mewajibkan pengunjung melakukan registrasi atau login.

### AC-02 — Identitas dan Positioning OrcaPedia

- **Given** pengunjung berada pada landing page,
- **When** hero section ditampilkan,
- **Then** halaman menampilkan nama OrcaPedia, tagline “Paham Reksa Dana Sebelum Melangkah.”, dan penjelasan singkat bahwa OrcaPedia berfokus pada edukasi, pembelajaran analisis, dan agregasi informasi produk reksa dana.

### AC-03 — Spesialisasi Produk Reksa Dana

- **Given** pengunjung melihat bagian spesialisasi produk,
- **When** bagian tersebut ditampilkan,
- **Then** sistem menjelaskan empat kategori fokus OrcaPedia, yaitu RDPU, RDPT, RD Campuran, dan RD Saham, tanpa menampilkan kategori produk investasi lain sebagai fokus utama.

### AC-04 — Ringkasan Layanan OrcaPedia

- **Given** pengunjung menelusuri bagian layanan,
- **When** bagian layanan ditampilkan,
- **Then** sistem menjelaskan layanan edukasi reksa dana, pembelajaran FFS, simulasi/insight edukatif, dan agregasi informasi/perbandingan produk Multi-APERD sesuai ruang lingkup PRD.

### AC-05 — Gambaran Cara Kerja

- **Given** pengunjung membuka bagian cara kerja OrcaPedia,
- **When** urutan layanan ditampilkan,
- **Then** sistem menjelaskan alur ringkas dari pemahaman profil/kesiapan pengguna, pembelajaran reksa dana, penelusuran/perbandingan produk, hingga pengalihan ke APERD apabila pengguna memilih melanjutkan.

### AC-06 — Transparansi Peran dan Batas Layanan

- **Given** pengunjung membuka bagian transparansi atau informasi layanan,
- **When** informasi batas layanan ditampilkan,
- **Then** halaman menjelaskan bahwa OrcaPedia bukan APERD atau Manajer Investasi, tidak menerima atau menyimpan dana investasi, dan tidak melakukan transaksi pembelian maupun pencairan reksa dana.

### AC-07 — Transparansi Informasi Mitra

- **Given** landing page menampilkan nama, logo, atau klaim kemitraan APERD,
- **When** informasi mitra dipublikasikan,
- **Then** informasi tersebut hanya ditampilkan apabila hubungan kerja sama dan status informasinya telah diverifikasi; sistem tidak boleh menyatakan OrcaPedia sebagai pihak yang berizin OJK apabila tidak demikian.

### AC-08 — Navigasi Antar-Section

- **Given** pengunjung berada pada landing page,
- **When** pengunjung memilih salah satu menu navigasi yang mengarah ke section halaman,
- **Then** sistem mengarahkan tampilan ke section yang sesuai dan tidak menghasilkan tautan internal yang rusak.

### AC-09 — Navigasi ke Registrasi

- **Given** pengunjung berada pada landing page,
- **When** pengunjung memilih tombol Daftar,
- **Then** sistem mengarahkan pengunjung ke halaman atau rute registrasi yang dikelola PB-02; proses registrasi selanjutnya berada di luar PB-01.

### AC-10 — Navigasi ke Login

- **Given** pengunjung berada pada landing page,
- **When** pengunjung memilih tombol Masuk,
- **Then** sistem mengarahkan pengunjung ke halaman atau rute login yang dikelola PB-03; proses autentikasi selanjutnya berada di luar PB-01.

### AC-11 — Navigasi Responsif

- **Given** pengunjung mengakses landing page melalui perangkat desktop maupun mobile,
- **When** halaman dan menu navigasi ditampilkan,
- **Then** konten tetap terbaca, elemen tidak saling bertumpuk, dan menu navigasi dapat digunakan pada ukuran layar yang didukung.

### AC-12 — Informasi dan Tautan Tidak Tersedia

- **Given** suatu tujuan navigasi atau informasi layanan belum tersedia/diaktifkan,
- **When** landing page dirender,
- **Then** sistem tidak menampilkan tautan aktif yang mengarah ke halaman kosong atau rusak; status layanan yang belum tersedia harus dijelaskan secara transparan apabila tetap ditampilkan.

## 6. Business Rules Terkait

| ID Aturan | Aturan |
|---|---|
| BR-01 | OrcaPedia berfokus pada RDPU, RDPT, RD Campuran, dan RD Saham. |
| BR-02 | OrcaPedia bukan APERD atau Manajer Investasi dan tidak menjual unit penyertaan reksa dana atas nama sendiri. |
| BR-03 | OrcaPedia tidak menerima, menampung, menguasai, atau menyimpan dana investasi pengguna. |
| BR-04 | KYC, pembukaan rekening investasi, pembayaran pembelian reksa dana, dan transaksi dilakukan di APERD. |
| BR-40 | Informasi kinerja historis harus mencantumkan periode/tanggal data serta disclaimer bahwa kinerja masa lalu tidak menjamin kinerja masa depan, apabila informasi tersebut ditampilkan. |
| BR-41 | Informasi filter dan perbandingan harus menggunakan metodologi yang transparan dan tidak memihak. |
| BR-50 | Konten sponsor harus diberi label jelas dan dipisahkan dari informasi atau perbandingan organik. |
| BR-51 | Konten tidak boleh menyatakan atau menyiratkan keuntungan yang pasti. |

## 7. Kondisi dan Batasan

1. Landing page bersifat publik dan tidak memerlukan akun.
2. PB-01 hanya mengelola tampilan dan navigasi halaman publik; tindakan autentikasi diproses oleh PB-02 dan PB-03.
3. Konten landing page pada MVP diasumsikan berupa konten statis atau konfigurasi yang dikelola melalui repositori. Pengelolaan konten dinamis melalui database/CMS bukan bagian dari PB-01.
4. Informasi layanan yang belum tersedia secara operasional harus diberi label sebagai rencana/pengembangan atau tidak ditampilkan sebagai layanan aktif.
5. Nama dan logo APERD hanya dapat dipublikasikan sesuai dasar penggunaan dan status kerja sama yang sah.
6. Tidak ada klaim bahwa OrcaPedia telah memperoleh izin PAJK/OJK kecuali status tersebut telah benar-benar diperoleh dan disetujui untuk dipublikasikan.

## 8. Referensi dan Traceability

- PRD: `product/_general/prd.md`
- Master Product Backlog: PB-01 — Landing Page & Navigation
- User Flow: `uf1-landingpage&navigation.md`
- Database Requirement: `dt1-landingpage&navigation.md`
- Flowchart visual: `fc1-landingpage&navigation.png`
- PB terkait: PB-02 User Registration, PB-03 User Login, Logout & Session Management, dan PB-30 Admin, Partnership, Compliance & System Management.

## 9. Catatan untuk Review

- Route teknis untuk registrasi dan login mengikuti keputusan routing aplikasi; PB-01 hanya menentukan tujuan navigasinya.
- Daftar section final dan konten copywriting rinci dapat diselaraskan oleh UI/UX Designer berdasarkan PRD dan brand guideline.
- Status setiap klaim kemitraan harus dikonfirmasi sebelum halaman dipublikasikan.
