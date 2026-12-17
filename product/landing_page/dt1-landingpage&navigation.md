# DT-01: Database Requirement — Landing Page & Navigation

## 1. Identitas Dokumentasi

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-01 |
| ID Product Backlog | PB-01 |
| ID User Story | US-01 |
| ID User Flow | UF-01 |
| Nama fitur | Landing Page & Navigation |
| Status kebutuhan database | **Tidak Perlu** |
| Alasan utama | Landing page menggunakan konten publik statis/konfigurasi aplikasi dan navigasi ke section atau rute fitur lain. PB-01 tidak menyimpan data transaksi atau data personal pengguna. |

## 2. Tujuan Dokumentasi

Dokumen ini mengidentifikasi apakah PB-01 membutuhkan penyimpanan data persisten pada database serta mencatat informasi yang diperlukan untuk menampilkan landing page.

## 3. Keputusan Kebutuhan Database

**Keputusan: TIDAK PERLU database khusus untuk PB-01.**

Berdasarkan ruang lingkup PB-01 dan User Flow, landing page hanya menampilkan informasi publik yang telah ditentukan dan mengarahkan pengunjung ke section atau rute fitur lain. Pengunjung tidak membuat atau mengubah data personal, profil risiko, progres edukasi, subscription, pembayaran, atau data produk melalui PB-01.

Konten landing page pada MVP diasumsikan disimpan sebagai konten statis atau konfigurasi pada repositori aplikasi. Karena itu, PB-01 tidak memerlukan tabel database baru, primary key, foreign key, atau relasi database khusus.

## 4. Data/Informasi yang Tetap Dibutuhkan untuk Tampilan

Informasi berikut dibutuhkan oleh antarmuka, tetapi tidak perlu disimpan sebagai record database pada PB-01.

| No. | Informasi/elemen | Contoh isi | Sumber/penyimpanan yang disarankan | Perlu database? |
|---:|---|---|---|---|
| 1 | Nama merek | OrcaPedia | Konfigurasi/konten statis aplikasi | Tidak |
| 2 | Tagline | Paham Reksa Dana Sebelum Melangkah. | Konfigurasi/konten statis aplikasi | Tidak |
| 3 | Ringkasan positioning | Platform edukasi, pembelajaran analisis, dan agregasi informasi reksa dana | Konten statis yang ditinjau sebelum rilis | Tidak |
| 4 | Deskripsi kategori produk | RDPU, RDPT, RD Campuran, RD Saham | Konten statis | Tidak |
| 5 | Ringkasan layanan | Education Center, FFS Learning, simulasi/insight, agregasi informasi produk | Konten statis | Tidak |
| 6 | Tahapan cara kerja | Pemetaan profil/kesiapan, belajar, menelusuri/membandingkan produk, handoff ke APERD | Konten statis | Tidak |
| 7 | Pernyataan transparansi | Bukan APERD/MI, tidak menyimpan dana investasi, transaksi di APERD | Konten statis yang ditinjau compliance | Tidak |
| 8 | Label kemitraan | Nama/logo mitra yang telah diverifikasi dan disetujui untuk dipublikasikan | Konfigurasi rilis/konten terverifikasi; data mitra operasional dikelola pada cakupan PB-30/PB-27 | Tidak untuk PB-01 |
| 9 | Label disclaimer | Kinerja masa lalu tidak menjamin kinerja masa depan, bila kinerja historis disebut | Konten statis yang ditinjau compliance | Tidak |
| 10 | Navigasi section | ID/anchor section pada landing page | Konfigurasi routing/komponen frontend | Tidak |
| 11 | Tujuan tombol Daftar | Rute registrasi PB-02 | Konfigurasi routing aplikasi | Tidak |
| 12 | Tujuan tombol Masuk | Rute login PB-03 | Konfigurasi routing aplikasi | Tidak |
| 13 | Teks footer | Nama merek dan informasi publik yang disetujui | Konten statis | Tidak |

## 5. Entitas/Tabel Database

Tidak ada entitas atau tabel database yang dibuat khusus oleh PB-01.

| Elemen database | Keputusan |
|---|---|
| Tabel baru | Tidak ada |
| Primary key | Tidak berlaku |
| Foreign key | Tidak berlaku |
| Relasi antarentitas | Tidak berlaku |
| Migrasi database | Tidak diperlukan untuk PB-01 |

## 6. Data yang Tidak Boleh Disimpan oleh PB-01

PB-01 tidak bertanggung jawab menyimpan:

- Identitas atau kredensial akun pengguna.
- Data profil risiko atau kesiapan finansial.
- Progres artikel/video dan hasil kuis.
- Data subscription, kredit, dan pembelian konten.
- Order, instruksi pembayaran, dan status pembayaran.
- Data kepemilikan investasi atau transaksi reksa dana.
- Data personal yang akan diteruskan ke APERD.

Data tersebut ditangani oleh Product Backlog yang relevan dan mengikuti rancangan database terpusat.

## 7. Asumsi dan Batasan

1. Konten landing page pada MVP bersifat statis atau konfigurasi yang berada pada repositori aplikasi.
2. Perubahan teks atau section landing page dilakukan melalui perubahan konten/kode dan proses rilis, bukan melalui CRUD database PB-01.
3. Jika kelak diperlukan CMS agar administrator dapat mengubah hero, section, banner, atau footer tanpa deployment, kebutuhan tersebut harus ditinjau sebagai perluasan PB-30 dan database requirement terkait.
4. Jika kelak dilakukan pencatatan analitik pengunjung, kebutuhan tersebut harus dinilai terpisah, termasuk sumber data, persetujuan/cookie jika relevan, retensi, dan aksesnya. Hal tersebut tidak diasumsikan sebagai kebutuhan database PB-01 saat ini.
5. Informasi kemitraan dan klaim kepatuhan wajib diverifikasi sebelum dipublikasikan.
6. Tidak ada URL eksternal, nama mitra aktif, atau klaim izin yang boleh dibuat berdasarkan asumsi.

## 8. Dampak terhadap Database Terpusat

- PB-01 tidak menambahkan model/tabel pada `db/schema.prisma`.
- Vibe Coder tetap membaca dokumen DT-01 bersama seluruh DT fitur lain sebelum menyusun schema database terpusat.
- Jika implementasi PB-30 membutuhkan penyimpanan konten landing page secara dinamis, entitasnya harus dirancang pada cakupan PB-30 dan keterkaitannya dengan PB-01 dicatat.

## 9. Referensi dan Traceability

- PRD: `product/_general/prd.md`
- PB: PB-01 — Landing Page & Navigation
- US: `us1-landingpage&navigation.md`
- UF: `uf1-landingpage&navigation.md`
- Flowchart visual: `fc1-landingpage&navigation.png`
- Fitur terkait: PB-02 User Registration, PB-03 User Login, Logout & Session Management, PB-27 Product & APERD Availability Mapping, dan PB-30 Admin, Partnership, Compliance & System Management.
