# UF-01: User Flow Landing Page & Navigation

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-01 |
| ID Product Backlog | PB-01 |
| ID User Story | US-01 |
| Nama fitur | Landing Page & Navigation |
| Aktor utama | Pengunjung (Visitor) |
| Tujuan alur | Pengunjung memahami OrcaPedia dan menemukan tindakan berikutnya melalui navigasi halaman publik. |
| Kondisi autentikasi | Tidak diperlukan untuk mengakses landing page. |

## 2. Tujuan

Menggambarkan urutan interaksi pengunjung saat membuka landing page OrcaPedia, menelusuri informasi produk dan layanan, melihat transparansi peran OrcaPedia, serta memilih navigasi ke section halaman, registrasi, atau login.

## 3. Aktor dan Sistem yang Terlibat

| Aktor/Sistem | Peran |
|---|---|
| Visitor | Membuka landing page, membaca informasi, dan memilih navigasi. |
| OrcaPedia Web Application | Memuat konten publik, menampilkan section, dan menangani navigasi. |
| PB-02 User Registration | Menangani proses registrasi setelah pengunjung memilih Daftar. |
| PB-03 User Login, Logout & Session Management | Menangani proses login setelah pengunjung memilih Masuk. |
| Content/Configuration Source | Menyediakan konten landing page statis atau konfigurasi yang telah dirilis. |

## 4. Kondisi Awal (Preconditions)

1. Aplikasi OrcaPedia dapat diakses melalui alamat web utama.
2. Konten landing page telah disiapkan dan dirilis.
3. Pengunjung memiliki browser dan koneksi yang memadai.
4. Pengunjung tidak diwajibkan memiliki akun atau login untuk melihat halaman publik.
5. Rute tujuan Daftar dan Masuk telah ditentukan oleh implementasi PB-02 dan PB-03 sebelum tombol terkait diaktifkan.

## 5. Pemicu (Trigger)

Pengunjung membuka alamat utama OrcaPedia atau memilih tautan yang mengarahkan ke halaman utama.

## 6. Main Flow — Alur Utama

1. Pengunjung membuka alamat utama OrcaPedia.
2. Sistem menerima permintaan halaman utama.
3. Sistem memuat struktur halaman dan konten publik yang telah dikonfigurasi.
4. Sistem menampilkan hero section yang berisi identitas OrcaPedia, tagline, ringkasan value proposition, dan tombol Daftar serta Masuk.
5. Sistem menampilkan navigasi utama menuju section informasi pada landing page.
6. Pengunjung membaca bagian spesialisasi produk reksa dana yang mencakup RDPU, RDPT, RD Campuran, dan RD Saham.
7. Pengunjung membaca ringkasan layanan OrcaPedia, meliputi edukasi, pembelajaran FFS, simulasi/insight edukatif, dan agregasi informasi produk.
8. Pengunjung membaca gambaran cara kerja OrcaPedia dari pemahaman profil/kesiapan, pembelajaran, penelusuran/perbandingan produk, hingga handoff ke APERD.
9. Pengunjung membaca bagian transparansi yang menjelaskan posisi OrcaPedia serta batas layanan, termasuk bahwa transaksi reksa dana dilakukan di APERD.
10. Pengunjung menentukan tindakan selanjutnya:
    - memilih menu section untuk membaca bagian lain;
    - memilih Daftar untuk berpindah ke proses PB-02;
    - memilih Masuk untuk berpindah ke proses PB-03; atau
    - meninggalkan halaman.
11. Jika pengunjung memilih menu section, sistem menggulirkan tampilan ke section yang sesuai dan pengunjung dapat melanjutkan penelusuran.
12. Jika pengunjung memilih Daftar, sistem mengarahkan pengunjung ke rute registrasi PB-02. Alur PB-01 berakhir pada perpindahan tersebut.
13. Jika pengunjung memilih Masuk, sistem mengarahkan pengunjung ke rute login PB-03. Alur PB-01 berakhir pada perpindahan tersebut.
14. Jika pengunjung meninggalkan halaman, alur berakhir tanpa membuat atau mengubah data pengguna.

## 7. Alternative Flow — Alur Alternatif

### AF-01 — Navigasi melalui Menu Desktop

1. Pengunjung memilih salah satu item navigasi.
2. Sistem memeriksa tujuan navigasi.
3. Jika tujuan berupa section pada halaman yang sama, sistem menggulirkan halaman ke section tersebut.
4. Pengunjung dapat melanjutkan membaca informasi lain.

### AF-02 — Navigasi melalui Menu Mobile

1. Pengunjung membuka landing page melalui perangkat mobile.
2. Sistem menampilkan navigasi dalam bentuk menu responsif.
3. Pengunjung membuka menu navigasi.
4. Sistem menampilkan daftar tujuan navigasi yang tersedia.
5. Pengunjung memilih salah satu tujuan.
6. Sistem menutup menu dan mengarahkan tampilan ke section atau rute tujuan.

### AF-03 — Pengunjung Langsung Memilih Daftar

1. Pengunjung membuka landing page.
2. Pengunjung tidak menelusuri seluruh section.
3. Pengunjung langsung memilih tombol Daftar.
4. Sistem mengarahkan pengunjung ke proses registrasi PB-02.
5. Alur PB-01 berakhir.

### AF-04 — Pengunjung Langsung Memilih Masuk

1. Pengunjung membuka landing page.
2. Pengunjung langsung memilih tombol Masuk.
3. Sistem mengarahkan pengunjung ke proses login PB-03.
4. Alur PB-01 berakhir.

## 8. Exception Flow — Kondisi Pengecualian

### EF-01 — Halaman Gagal Dimuat

1. Pengunjung membuka alamat utama OrcaPedia.
2. Sistem gagal memuat halaman karena gangguan jaringan atau server.
3. Sistem menampilkan pesan bahwa halaman belum dapat dimuat.
4. Sistem menyediakan tindakan untuk mencoba memuat ulang halaman.
5. Jika pemuatan ulang berhasil, sistem menampilkan landing page dan melanjutkan Main Flow.
6. Jika tetap gagal, pengunjung dapat meninggalkan halaman; tidak ada data pengguna yang dibuat oleh PB-01.

### EF-02 — Tujuan Navigasi Tidak Tersedia

1. Pengunjung memilih item navigasi.
2. Sistem mendeteksi bahwa section/rute tujuan tidak tersedia atau belum diaktifkan.
3. Sistem tidak mengarahkan pengunjung ke halaman kosong atau tautan rusak.
4. Sistem menampilkan pemberitahuan yang sesuai atau menyembunyikan tautan yang belum aktif.
5. Pengunjung tetap berada pada landing page.

### EF-03 — Konten Layanan Belum Tersedia

1. Sistem memuat konfigurasi layanan landing page.
2. Sistem mendeteksi layanan belum tersedia secara operasional.
3. Sistem hanya menampilkan layanan tersebut dengan label rencana/pengembangan yang jelas, atau tidak menampilkannya sebagai layanan aktif.
4. Sistem tidak memberikan kesan bahwa fitur yang belum aktif sudah dapat digunakan.

## 9. Kondisi Akhir (Postconditions)

- Landing page berhasil ditampilkan dan dapat dinavigasi tanpa autentikasi; atau
- Pengunjung diarahkan ke rute registrasi PB-02; atau
- Pengunjung diarahkan ke rute login PB-03; atau
- Pengunjung meninggalkan halaman tanpa perubahan data.

PB-01 tidak membuat akun, menyimpan profil risiko, mencatat transaksi, atau mengubah subscription pengguna.

## 10. Business Rules Terkait

| ID | Aturan yang memengaruhi flow |
|---|---|
| BR-01 | Fokus produk OrcaPedia terbatas pada RDPU, RDPT, RD Campuran, dan RD Saham. |
| BR-02 | OrcaPedia bukan APERD atau MI dan tidak menjual unit penyertaan reksa dana atas nama sendiri. |
| BR-03 | OrcaPedia tidak menerima, menampung, menguasai, atau menyimpan dana investasi pengguna. |
| BR-04 | KYC, pembukaan rekening investasi, dan transaksi reksa dana dilakukan di APERD. |
| BR-40 | Kinerja historis harus disertai periode/tanggal data dan disclaimer jika ditampilkan. |
| BR-41 | Informasi perbandingan harus transparan dan tidak memihak. |
| BR-50 | Konten sponsor diberi label dan dipisahkan dari hasil organik. |
| BR-51 | Tidak boleh ada klaim atau implikasi keuntungan pasti. |

## 11. Mermaid Flowchart

Diagram berikut menjadi sumber visualisasi flowchart PNG `fc1-landingpage&navigation.png`.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengunjung membuka alamat utama OrcaPedia]
    B --> C{Halaman berhasil dimuat?}
    C -- Tidak --> D[Tampilkan pesan halaman gagal dimuat]
    D --> E{Pengunjung mencoba lagi?}
    E -- Ya --> B
    E -- Tidak --> Z([Selesai])
    C -- Ya --> F[Tampilkan hero, identitas, tagline, dan navigasi]
    F --> G[Tampilkan spesialisasi, layanan, cara kerja, dan transparansi]
    G --> H{Tindakan pengunjung?}
    H -- Pilih section --> I[Gulir ke section yang dipilih]
    I --> H
    H -- Daftar --> J[Alihkan ke proses registrasi PB-02]
    J --> Z
    H -- Masuk --> K[Alihkan ke proses login PB-03]
    K --> Z
    H -- Keluar --> Z
```

## 12. Referensi dan Traceability

- PRD: `product/_general/prd.md`
- PB: PB-01 — Landing Page & Navigation
- US: `us1-landingpage&navigation.md`
- Database: `dt1-landingpage&navigation.md`
- PNG: `fc1-landingpage&navigation.png`
- Fitur lanjutan yang dirujuk: PB-02 dan PB-03.

## 13. Catatan Implementasi untuk Role Terkait

- **UI/UX Designer:** setiap section pada Main Flow menjadi komponen/area tampilan; navigasi harus responsif.
- **Vibe Coder:** implementasikan konten publik dan navigasi section; proses registrasi/login tetap menggunakan modul PB-02/PB-03.
- **QA:** menguji akses tanpa login, seluruh tautan internal, navigasi desktop/mobile, CTA Daftar/Masuk, kondisi halaman gagal, dan validitas klaim informasi.
