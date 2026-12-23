# UF-24: User Flow — Mutual Fund Product Catalogue

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-24 |
| ID Product Backlog | PB-24 |
| Nama fitur | Mutual Fund Product Catalogue |
| Urutan prioritas | 25 dari 30 |
| Prioritas | Must |
| Fase | Phase 1 — data kurasi |
| Aktor utama | Visitor / Registered User |
| Aktor pendukung | OrcaPedia Catalogue Service, PB-25 Product Detail, PB-26 Risk-Based Filtering, PB-27 Availability Mapping, PB-30 Admin/Governance |
| Trigger utama | Pengguna membuka katalog, memilih kategori, mencari produk, mengubah filter/sort, atau memilih detail produk. |
| Output utama | Daftar produk terpublikasi yang sesuai query/filter, metadata sumber/update, atau product ID kanonis untuk PB-25. |
| Dokumen terkait | US-24, DT-24, PRD §5.7, §5.10, §6.1–§6.2, §7.6, BR-01–BR-04, BR-36–BR-43, BR-49–BR-54; PB-22, PB-23, PB-25–PB-30 |

## 2. Tujuan dan Batas Proses

User Flow ini menjelaskan bagaimana pengguna menemukan produk reksa dana melalui katalog publik OrcaPedia, menelusuri empat kategori, mencari nama produk/Manajer Investasi, menggunakan filter dasar, mengurutkan hasil, melihat metadata sumber, dan meneruskan product ID ke PB-25.

PB-24 adalah pemilik master product dan master Manajer Investasi. Flow ini tidak menghitung kesesuaian profil risiko (PB-26), tidak menyediakan seluruh detail produk (PB-25), tidak menentukan availability per APERD (PB-27), dan tidak menjalankan transaksi pembelian unit penyertaan.

## 3. Aktor dan Tanggung Jawab

| Aktor/Komponen | Tanggung jawab |
|---|---|
| Visitor | Membuka katalog publik, menjelajahi kategori, dan mencari produk. |
| Registered User | Menggunakan fungsi katalog yang sama; fitur personal lanjutan mengikuti autentikasi dan entitlement PB terkait. |
| Catalogue UI | Mengirim keyword, kategori, MI filter, sort, pagination, serta menampilkan state hasil. |
| PB-24 Catalogue Service | Memvalidasi query, membaca master product/MI, memfilter status/environment, menerapkan sorting/pagination, dan mengembalikan metadata publik. |
| Product/MI Master Data | Menjadi source of truth nama, kategori, canonical ID, relasi MI, dan status publikasi. |
| Product Source Governance | Memastikan sumber, data-as-of, retrieval time, verification status, dan mode data memenuhi kebijakan. |
| PB-25 Product Detail | Menerima canonical product ID untuk detail produk. |
| PB-26 Risk-Based Filtering | Menangani filter edukatif berdasarkan hasil profil risiko/tujuan/horizon. |
| PB-27 Availability Mapping | Menentukan status ketersediaan produk pada APERD berdasarkan verifikasi per relasi. |
| PB-30 Admin/Governance | Menyediakan RBAC, audit, reviewer workflow, dan kontrol publikasi umum. |

## 4. Preconditions

1. Catalogue Service dan database schema terpusat tersedia.
2. Empat category code baseline telah ditetapkan: `RDPU`, `RDPT`, `RD_CAMPURAN`, `RD_SAHAM`.
3. Master Manajer Investasi dan produk memiliki canonical ID yang stabil.
4. Produk yang dapat dilihat publik berstatus `PUBLISHED` dan memiliki relasi MI valid.
5. Data produk published memiliki source record yang relevan dan metadata waktu sesuai BR-36.
6. Environment request telah ditetapkan secara server-side; DEMO dan LIVE dipisahkan.
7. Aturan visibility untuk source status/freshness telah dikonfigurasi oleh data governance.
8. Endpoint PB-25 tersedia untuk menerima canonical product ID bila pengguna memilih detail.
9. Untuk workflow admin, petugas telah login dan memiliki permission PB-30 yang sesuai.

## 5. Trigger

- Visitor/Registered User memilih menu “Katalog Reksa Dana”.
- Pengguna memilih kategori RDPU/RDPT/RD Campuran/RD Saham.
- Pengguna memasukkan keyword nama produk atau Manajer Investasi.
- Pengguna memilih filter kategori atau MI.
- Pengguna mengubah sort atau pagination.
- Pengguna menekan kartu/tombol “Lihat Detail”.
- Petugas berwenang membuat, memperbarui, mereview, publish, unpublish, atau archive master produk melalui administrasi PB-30/owner service.

## 6. Main Flow

### MF-01 — Pengguna Membuka Katalog Default

1. Pengguna membuka menu “Katalog Reksa Dana”.
2. UI meminta katalog dengan environment yang ditentukan oleh server, tanpa mengizinkan client mengganti LIVE/DEMO secara bebas.
3. PB-24 memvalidasi format query, sort code, pagination, dan batas page size.
4. PB-24 menerapkan filter environment yang benar.
5. PB-24 memilih produk berstatus `PUBLISHED`, visible, mempunyai relasi MI valid, dan memenuhi source/quality visibility policy.
6. PB-24 mengambil nama produk, category, nama MI, mode data, serta waktu pembaruan yang layak ditampilkan.
7. PB-24 menerapkan default sort netral yang telah ditentukan dan tie-breaker stabil.
8. PB-24 mengembalikan halaman pertama, metadata pagination, kategori yang tersedia, dan status empty/loading/error yang relevan.
9. UI menampilkan kartu produk dan navigasi kategori.
10. UI menampilkan label DEMO/SIMULASI jika seluruh katalog berada pada mode demo; katalog LIVE tidak mencampur record DEMO.

### MF-02 — Pengguna Menelusuri Kategori dan Filter Dasar

1. Pengguna memilih satu kategori atau filter Manajer Investasi.
2. UI menyusun query filter dan mengirimkannya ke PB-24.
3. PB-24 memvalidasi category code/manager ID dan memastikan filter berasal dari daftar yang valid.
4. PB-24 menerapkan filter kategori/MI terhadap record yang telah lolos visibility.
5. Bila keyword masih aktif, PB-24 menggabungkan keyword dan filter dengan operasi AND.
6. PB-24 menghitung/menyusun result set dan pagination sesuai sort yang dipilih.
7. PB-24 mengembalikan daftar produk, total/cursor bila tersedia, serta filter context.
8. UI memperbarui daftar produk dan chip/filter aktif.
9. Jika hasil kosong, UI menampilkan empty state beserta tindakan menghapus filter.
10. Filter profil risiko, tujuan, atau horizon tidak dieksekusi pada flow ini; UI mengarahkan ke PB-26 bila pengguna memilih kapabilitas tersebut.

### MF-03 — Pengguna Mencari Produk atau Manajer Investasi

1. Pengguna memasukkan keyword.
2. UI memangkas spasi awal/akhir dan mengirimkan keyword, filter aktif, sort, serta pagination awal.
3. PB-24 memvalidasi panjang/karakter input dan melakukan normalisasi spasi serta pencocokan case-insensitive.
4. PB-24 mencari pada nama produk dan nama MI yang terhubung.
5. PB-24 mengecualikan record non-published, data mode yang tidak sesuai environment, dan record yang gagal visibility policy.
6. PB-24 menggabungkan keyword dengan filter kategori/MI yang aktif.
7. PB-24 menyusun hasil secara deterministik.
8. PB-24 mengembalikan hasil serta metadata paging.
9. UI menampilkan hasil pencarian atau empty state.
10. Pengguna dapat menghapus keyword dan kembali ke katalog/filter sebelumnya.

### MF-04 — Pengguna Membuka Detail Produk

1. Pengguna memilih satu kartu produk.
2. UI mengirim canonical `product_id` ke PB-24 untuk validasi visibility atau meneruskan navigasi ke PB-25.
3. PB-24 memastikan product ID ada, environment sesuai, dan status produk masih dapat dilihat.
4. PB-24 mengembalikan canonical product reference yang diizinkan.
5. UI meneruskan product ID ke PB-25.
6. PB-25 memuat detail dari pemilik data terkait dan menampilkan source, data-as-of, update time, serta disclaimer sesuai field masing-masing.
7. Jika record berubah menjadi inactive/archived di antara tampilan katalog dan pembukaan detail, UI menampilkan kondisi tidak tersedia di katalog dan menawarkan kembali ke daftar.

### MF-05 — Petugas Mengelola dan Mempublikasikan Produk

1. Petugas internal login ke panel administrasi.
2. PB-30 memvalidasi role/permission untuk tindakan katalog.
3. Petugas membuka form tambah/ubah data MI atau produk.
4. Catalogue Service memvalidasi field wajib, kategori, relasi MI, environment/data mode, dan source record.
5. Catalogue Service memeriksa kode eksternal dan kandidat duplikasi berdasarkan nama ternormalisasi + MI.
6. Record disimpan sebagai `DRAFT` atau perubahan diajukan untuk review; data existing yang sudah direferensikan tidak dihapus fisik.
7. Reviewer yang berwenang memeriksa sumber, waktu data, kelengkapan, dan konsistensi kategori/MI.
8. Petugas meminta publish.
9. Catalogue Service melakukan validasi final atas relasi MI, source status, mandatory fields, duplicate review, dan environment.
10. Jika lulus, record berubah menjadi `PUBLISHED` dan `published_at` dicatat; bila gagal, publish ditolak dengan reason code.
11. PB-30 menerima audit event actor/action/resource/outcome/correlation ID.
12. Record yang dipublikasikan mulai muncul pada katalog sesuai cache invalidation/freshness policy.

## 7. Alternative Flow

### AF-01 — Pengguna Memilih RDPU
1. Pengguna memilih kategori RDPU.
2. PB-24 menerapkan filter `category_code=RDPU`.
3. Sistem menampilkan produk RDPU published yang memenuhi environment dan source policy.

### AF-02 — Pengguna Memilih RDPT
1. Pengguna memilih kategori RDPT.
2. PB-24 menerapkan filter `category_code=RDPT`.
3. Sistem menampilkan produk RDPT eligible.

### AF-03 — Pengguna Memilih RD Campuran
1. Pengguna memilih kategori RD Campuran.
2. PB-24 menerapkan filter `category_code=RD_CAMPURAN`.
3. Sistem menampilkan produk RD Campuran eligible.

### AF-04 — Pengguna Memilih RD Saham
1. Pengguna memilih kategori RD Saham.
2. PB-24 menerapkan filter `category_code=RD_SAHAM`.
3. Sistem menampilkan produk RD Saham eligible.

### AF-05 — Pengguna Mencari Nama MI
1. Pengguna memasukkan nama/fragmen MI.
2. PB-24 mencocokkan nama MI dan mengambil produk yang terhubung.
3. Sistem menampilkan seluruh produk eligible dari MI tersebut.

### AF-06 — Pengguna Mengombinasikan Keyword dan Kategori
1. Keyword tetap aktif.
2. Pengguna memilih kategori.
3. PB-24 menerapkan keyword AND category.

### AF-07 — Pengguna Mengombinasikan Kategori dan MI
1. Pengguna memilih kategori dan MI.
2. PB-24 menerapkan kedua filter dengan operasi AND.
3. Sistem menampilkan hasil irisan filter.

### AF-08 — Pengguna Mengurutkan Nama A–Z
1. Pengguna memilih sort A–Z.
2. PB-24 menggunakan nama produk ternormalisasi dan tie-breaker stabil.
3. UI menampilkan label sort aktif.

### AF-09 — Pengguna Mengurutkan Nama Z–A
1. Pengguna memilih sort Z–A.
2. PB-24 mengurutkan secara terbalik dengan tie-breaker yang konsisten.
3. UI memperbarui daftar.

### AF-10 — Pengguna Mengurutkan Pembaruan Terbaru
1. Pengguna memilih “Terbaru diperbarui”.
2. PB-24 mengurutkan berdasarkan timestamp update yang didefinisikan.
3. UI menampilkan label basis tanggal yang dipakai.

### AF-11 — Pengguna Menghapus Keyword
1. Pengguna menghapus keyword.
2. PB-24 menjalankan ulang query dengan filter lain tetap aktif.
3. UI menampilkan katalog yang sesuai filter tersisa.

### AF-12 — Pengguna Menghapus Satu Filter
1. Pengguna menghapus satu chip filter.
2. PB-24 mempertahankan filter lain dan keyword.
3. Hasil diperbarui.

### AF-13 — Pengguna Menghapus Semua Filter
1. Pengguna memilih “Reset”.
2. UI menghapus seluruh filter dan keyword.
3. PB-24 mengembalikan katalog default pada environment yang sama.

### AF-14 — Pengguna Memuat Halaman Berikutnya
1. Pengguna memilih load more/halaman selanjutnya.
2. PB-24 memvalidasi cursor/page context.
3. Sistem mengambil batch berikut dengan sort/tie-breaker yang sama.

### AF-15 — Katalog Berisi Data DEMO
1. Environment demo dipilih oleh deployment/test context.
2. PB-24 mengambil hanya record `data_mode=DEMO`.
3. UI memberi label SIMULASI pada daftar dan/atau kartu.

### AF-16 — Pengguna Memilih Filter Profil Risiko
1. Pengguna memilih tindakan filter berdasarkan profil risiko.
2. PB-24 tidak menjalankan perhitungan suitability.
3. Sistem meneruskan ke PB-26 dengan product ID/canonical catalogue context.

### AF-17 — Pengguna Memilih Informasi Ketersediaan APERD
1. Pengguna meminta daftar APERD yang menyediakan produk.
2. PB-24 mengirim canonical product ID ke PB-27/PB-25.
3. PB-27 menentukan status berdasarkan mapping dan verifikasi; PB-24 tidak membuat asumsi availability.

### AF-18 — Record Katalog Diperbarui Ketika Pengguna Menjelajah
1. Record berubah saat pengguna masih berada pada daftar.
2. PB-24 mengembalikan versi/cursor context atau meminta refresh bila snapshot query tidak lagi konsisten.
3. UI memuat ulang halaman pertama dengan filter yang sama.

## 8. Exception Flow

### EF-01 — Catalogue Service Tidak Tersedia
1. Request tidak dapat diproses.
2. Sistem menampilkan error state dan opsi retry.
3. Cache hanya boleh ditampilkan jika masih memenuhi freshness/visibility policy.

### EF-02 — Database Timeout
1. Query timeout atau koneksi gagal.
2. Sistem mencatat error teknis dengan correlation ID.
3. UI tidak menampilkan daftar kosong seolah-olah tidak ada produk; tampilkan error state.

### EF-03 — Category Code Tidak Dikenal
1. Request membawa category code di luar enum baseline.
2. PB-24 menolak request dengan validation error.
3. UI meminta pengguna memilih kategori yang tersedia.

### EF-04 — Manager ID Tidak Valid
1. Filter membawa MI ID yang tidak ditemukan/tidak eligible.
2. PB-24 menolak atau mengembalikan hasil kosong sesuai kontrak.
3. UI menawarkan reset filter.

### EF-05 — Keyword Melampaui Batas
1. Keyword melebihi batas karakter atau pola input yang diperbolehkan.
2. PB-24 menolak query dan mengembalikan pesan validasi.

### EF-06 — Query Injection atau Input Berbahaya
1. Keyword mengandung payload yang menyerupai query injection/markup berbahaya.
2. PB-24 memperlakukan input sebagai parameter pencarian, melakukan escaping/validation, dan tidak mengeksekusinya.
3. Request dibatasi atau ditolak sesuai security policy.

### EF-07 — Tidak Ada Produk Eligible
1. Query valid tetapi hasil tidak ada.
2. PB-24 mengembalikan empty result.
3. UI menampilkan empty state dengan tindakan clear filters.

### EF-08 — Product Draft Diminta Langsung
1. Pengguna menebak/mengirim product ID berstatus DRAFT.
2. PB-24 menolak referensi publik.
3. UI menampilkan not found/unavailable tanpa mengekspos data draft.

### EF-09 — Product Inactive/Archived Diminta
1. Product ID berstatus INACTIVE/ARCHIVED.
2. PB-24 menolak public visibility.
3. UI kembali ke katalog atau menampilkan informasi tidak tersedia.

### EF-10 — Source Record Tidak Valid
1. Source wajib tidak ditemukan, rejected, expired, atau verification state tidak memenuhi policy.
2. PB-24 menahan publish/visibility.
3. Reviewer diminta memperbarui sumber atau mengoreksi data.

### EF-11 — Relasi MI Hilang/Inactive
1. Product terkait MI yang tidak valid atau tidak visible.
2. PB-24 menolak publikasi/menahan produk dari daftar.
3. Data owner memperbaiki relasi.

### EF-12 — Potensi Produk Duplikat
1. Kode eksternal atau kombinasi nama + MI mendeteksi kandidat duplikasi.
2. Sistem membuat duplicate warning dan menghentikan auto-publish.
3. Reviewer menentukan merge/correction/manual resolution tanpa hard delete otomatis.

### EF-13 — DEMO Diminta dari LIVE atau Sebaliknya
1. Request environment tidak cocok dengan data mode.
2. Server memaksakan context environment dan menolak pencampuran data.
3. UI menampilkan label/notice yang sesuai atau error bila context tidak valid.

### EF-14 — Product Berubah Setelah Daftar Ditampilkan
1. Product menjadi inactive/archived sebelum detail dibuka.
2. PB-24 memvalidasi ulang product ID.
3. Navigasi ke PB-25 diblokir dan UI menampilkan status perubahan.

### EF-15 — Audit Service Tidak Tersedia pada Publish
1. Aksi create/update/publish membutuhkan audit event tetapi audit sink PB-30 tidak tersedia.
2. Sistem menerapkan kebijakan transaksi: aksi kritis publish tidak boleh dinyatakan berhasil tanpa audit event durable/outbox sesuai rancangan platform.
3. Admin mendapat status belum tersimpan/tertunda dan correlation ID.

### EF-16 — User Tidak Memiliki Permission Admin
1. Petugas mengirim perintah update/publish tanpa permission.
2. Backend memvalidasi melalui PB-30 dan menolak aksi.
3. Aksi ditangkap sebagai security event tanpa mengungkap detail sensitif.

### EF-17 — Pagination Cursor Tidak Valid/Expired
1. Client mengirim cursor salah, rusak, atau sudah kedaluwarsa.
2. PB-24 menolak cursor dan mengembalikan kode refresh-required.
3. UI memulai ulang query pada halaman pertama dengan filter yang sama.

### EF-18 — Rate Limit Terlampaui
1. Client mengirim pencarian berulang melebihi batas.
2. PB-24 menerapkan rate limit dan mengembalikan retry-after.
3. UI memberi informasi untuk mencoba kembali.

### EF-19 — Cache Stale
1. Cache katalog melewati freshness threshold atau produk telah berubah status.
2. Sistem melakukan refresh atau menyajikan data dengan stale label hanya bila policy mengizinkan.
3. Cache lama tidak boleh menampilkan product yang telah ditarik/diarsipkan bila visibility invalidation kritis.

### EF-20 — Downstream Service PB-25/PB-26/PB-27 Tidak Tersedia
1. Pengguna memilih detail, filter risiko, atau ketersediaan.
2. PB-24 mengirim canonical product reference tetapi downstream gagal.
3. UI menampilkan fungsi yang sedang tidak tersedia dan tetap mempertahankan konteks katalog; PB-24 tidak mengarang detail/availability.

## 9. Preconditions Ringkas per Aksi

| Aksi | Preconditions |
|---|---|
| List katalog | Environment server-side valid; query/page size valid. |
| Filter kategori | Category code termasuk empat kategori baseline. |
| Filter MI | `investment_manager_id` valid dan record eligible. |
| Search | Keyword dinormalisasi dan panjang input berada dalam batas. |
| Sort | Sort code termasuk daftar yang didukung. |
| Open detail | Product ID kanonis dan visibility masih valid. |
| Create/update product | Admin/service actor terautentikasi, RBAC valid, payload/source tersedia. |
| Publish product | Mandatory fields, MI relation, source, data mode, duplicate review, dan audit readiness valid. |

## 10. Postconditions

### 10.1 Sukses

- Pengguna menerima daftar produk yang memenuhi kategori, keyword, filter, sort, status, environment, dan visibility policy.
- Setiap record memiliki canonical product ID dan relasi MI yang konsisten.
- Metadata sumber dan waktu pembaruan tersedia untuk transparency/disclosure.
- Product ID dapat diteruskan ke PB-25/PB-26/PB-27 tanpa membuat master record baru.
- Admin action yang berhasil memiliki audit event melalui PB-30.

### 10.2 Gagal/Tidak Memenuhi Syarat

- Draft, inactive, archived, source-invalid, atau environment-mismatch tidak tampil pada katalog publik.
- Request invalid ditolak dengan reason code; tidak ada record master yang berubah.
- Produk DEMO tidak bercampur dengan LIVE.
- Produk yang tidak memiliki availability verification tidak dinyatakan tersedia pada APERD.
- Kegagalan downstream tidak membuat sistem menampilkan nilai/availability palsu.

## 11. Business Rules

1. Hanya empat kategori baseline yang diperbolehkan pada katalog awal.
2. Produk published wajib mempunyai nama, kategori, relasi MI valid, sumber, dan metadata update yang diwajibkan.
3. Data source/as-of date, retrieval timestamp, dan verification timestamp adalah atribut yang berbeda dan tidak boleh saling menggantikan.
4. Record demo harus diberi label dan environment terisolasi.
5. Product ID stabil; koreksi atribut tidak mengubah identity.
6. Produk tidak dihapus secara fisik setelah direferensikan domain downstream.
7. Product existence di katalog tidak sama dengan availability pada APERD.
8. Filter risiko, detail, FFS analysis, APERD availability, dan referral diproses oleh PB pemilik masing-masing.
9. Search baseline hanya nama produk dan nama MI; pencarian seluruh FFS merupakan scope lain.
10. Sort default harus transparan; tidak ada ranking yang dipengaruhi komisi/sponsor/referral.
11. Kinerja historis wajib ditampilkan dengan periode dan tanggal serta disclaimer di PB-25/PB-23.
12. OrcaPedia tidak menjual unit penyertaan atau memproses transaksi reksa dana.

## 12. Mermaid Flowchart

```mermaid
flowchart TD
    A([User membuka Katalog Reksa Dana]) --> B[UI meminta daftar katalog]
    B --> C{Query, sort, pagination valid?}
    C -- Tidak --> X[Return validation error]
    C -- Ya --> D[PB-24 menentukan environment server-side]
    D --> E[Query product + MI master]
    E --> F[Filter PUBLISHED, visible, source valid, environment sesuai]
    F --> G{Ada hasil?}
    G -- Tidak --> H[Empty state + clear filter]
    G -- Ya --> I[Apply keyword, kategori, MI filter]
    I --> J[Apply neutral sort + stable pagination]
    J --> K[Tampilkan kartu produk + MI + kategori + update/source]
    K --> L{User memilih tindakan?}
    L -- Cari/filter/sort --> M[Update query dan reset page]
    M --> E
    L -- Lihat detail --> N[Validate canonical product ID]
    N --> O{Masih visible?}
    O -- Tidak --> P[Tampilkan unavailable + kembali ke katalog]
    O -- Ya --> Q[Handoff product ID ke PB-25]
    L -- Filter profil risiko --> R[Handoff ke PB-26]
    L -- Cek APERD --> S[Handoff ke PB-27]
    H --> T([Selesai])
    X --> T
    P --> T
    Q --> T
    R --> T
    S --> T
```

## 13. Traceability

| Kebutuhan | Source/Rule | Implementasi Flow |
|---|---|---|
| Empat kategori produk | PRD §5.7, BR-01 | MF-01, MF-02, AF-01–AF-04 |
| Sumber dan waktu pembaruan | BR-36 | MF-01, MF-05, EF-10 |
| Data demo diberi label | BR-37 | MF-01, AF-15, EF-13 |
| Availability per APERD | BR-38–BR-39 | AF-17, EF-20 |
| Filter dan sort transparan | BR-41–BR-42 | MF-02, MF-03, AF-08–AF-10 |
| Detail dan dokumen produk | PRD §5.7 | MF-04 -> PB-25 |
| Risk based filtering | BR-43 | AF-16 -> PB-26 |
| Product ownership/admin | PRD §5.10, DT-30 | MF-05, EF-15–EF-16 |
| Batas peran Orca | BR-02–BR-04, BR-51–BR-54 | MF-04, EF-20 |
