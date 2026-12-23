# UF-15: Subscription Package Management

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-15 |
| ID Product Backlog | PB-15 |
| Nama fitur | Subscription Package Management |
| Urutan prioritas | 16 |
| Aktor utama | Pengguna OrcaPedia |
| Aktor pendukung | Package Manager/Admin, Reviewer, PB-17 Checkout, PB-20 Subscription Lifecycle, PB-30 RBAC/Audit, seluruh modul benefit |
| Hasil utama | Pengguna melihat katalog paket yang valid dan dapat meneruskan paket berbayar ke checkout PB-17 |
| Sumber | PRD v1.0 §5.5, §7.3–§7.5, BR-11–BR-18, BR-21–BR-27; US-15 |

## 2. Tujuan User Flow

Menjelaskan alur katalog paket dan pengelolaan versi paket dari pembuatan konfigurasi hingga dipublikasikan, serta alur pengguna membandingkan benefit dan memilih paket. PB-15 menjadi source of truth katalog harga/benefit, sedangkan PB-17 mengelola checkout, PB-19 memverifikasi pembayaran, PB-20 mengelola subscription/entitlement, PB-12 mengelola kuota Level 2, PB-16 mengelola pembelian satuan, PB-21 mengelola sesi FFS Lab, dan PB-23 mengelola penggunaan Advanced Simulation.

## 3. Aktor dan Tanggung Jawab

| Aktor/Komponen | Tanggung Jawab |
|---|---|
| Pengguna/Visitor | Membuka katalog, melihat detail, membandingkan paket, memilih Free atau paket berbayar. |
| Package Catalog Service (PB-15) | Mengambil satu versi published yang efektif serta seluruh benefit pada versi tersebut. |
| Package Manager | Membuat draft paket/version, harga dan benefit, mengirim review. |
| Reviewer/Approver | Meninjau perubahan harga/benefit dan menyetujui publikasi sesuai permission. |
| PB-30 RBAC/Audit | Memvalidasi permission dan merekam perubahan konfigurasi. |
| PB-17 Checkout | Membuat order dari package version pilihan dan menampilkan terms sebelum pembayaran. |
| PB-20 Subscription Lifecycle | Menerapkan Free default, aktivasi paket berbayar, masa subscription, renewal manual, upgrade/downgrade, expiry. |
| PB-12 | Menegakkan kuota Level 2 Free atau unlimited untuk subscriber aktif. |
| PB-13/PB-16 | Menegakkan akses Level 3 sesuai pembelian, kredit Plus, atau Premium. |
| PB-21 | Menegakkan kuota FFS Lab Plus dan Premium. |
| PB-23 | Menegakkan Advanced Simulation Plus/Premium. |

## 4. Preconditions

1. Package catalog service dapat diakses.
2. Terdapat minimal satu versi package yang sudah `PUBLISHED` dan berada dalam rentang tanggal efektif.
3. Setiap versi published memiliki satu record benefit untuk setiap benefit code yang diwajibkan.
4. Paket Free tersedia sebagai default package.
5. Pengguna harus login untuk fitur personal dan melanjutkan checkout; katalog dapat dilihat oleh visitor.
6. Petugas yang melakukan konfigurasi paket memiliki permission PB-30 yang sesuai.
7. Untuk publikasi, versi telah melewati approval dan tanggal efektif tidak bertentangan dengan versi yang sedang berlaku.

## 5. Trigger

- Pengguna membuka halaman Subscription/Pricing.
- Pengguna memilih detail salah satu paket.
- Pengguna memilih Free atau menekan CTA berlangganan.
- Package Manager membuat atau mengubah draft package version.
- Reviewer menyetujui atau menolak draft.
- Package Manager memublikasikan atau menjadwalkan versi yang telah disetujui.
- PB-17/PB-20 meminta detail package version berdasarkan ID.

## 6. Main Flow A — Pengguna Melihat Katalog Paket

1. Pengguna membuka halaman paket OrcaPedia.
2. Frontend meminta daftar package version yang dapat ditawarkan dari PB-15.
3. PB-15 memfilter `PUBLISHED` package version yang `effective_from <= now` dan `effective_to` masih kosong atau lebih besar dari waktu saat ini.
4. PB-15 mengambil semua benefit berdasarkan `package_version_id` untuk setiap paket.
5. PB-15 memvalidasi bahwa setiap paket memiliki kode, harga, interval, dan benefit minimum yang lengkap.
6. PB-15 mengurutkan paket berdasarkan `display_order` dari master package.
7. Frontend menampilkan Free, Basic, Plus, dan Premium beserta harga, periode, dan matriks benefit.
8. Pengguna memilih paket untuk membaca rincian benefit.
9. PB-15 menampilkan batas dan syarat benefit secara eksplisit, termasuk unit/period, rollover, masa akses, manual renewal, dan fair-use jika relevan.
10. Pengguna memilih paket Free atau paket berbayar.
11. Jika Free, sistem meneruskan permintaan assignment/default access ke PB-20 tanpa order berbayar.
12. Jika berbayar, sistem meneruskan `package_version_id` ke PB-17.
13. PB-17 mengambil ulang versi aktif dari PB-15, menyusun order summary dan menampilkan harga/terms sebelum pengguna menyetujui checkout.
14. PB-15 tidak memproses payment atau mengaktifkan subscription.
15. Flow selesai setelah Free diteruskan ke PB-20 atau paket berbayar diteruskan ke PB-17.

## 7. Main Flow B — Admin Mengelola Versi Paket

1. Package Manager login ke admin portal.
2. Admin portal meminta validasi session dan permission kepada PB-30.
3. Sistem memastikan petugas memiliki permission package read/create/update.
4. Package Manager membuka master paket atau membuat draft version baru untuk paket yang sudah ada.
5. Sistem memuat package code stabil dan versi terakhir yang telah dipublikasikan.
6. Package Manager memasukkan harga, currency, billing interval, effective date, terms, display settings, dan benefit matrix.
7. Sistem memvalidasi aturan paket: Free Rp0 tanpa billing period berbayar; Basic/Plus/Premium harga > 0 dan interval satu bulan; benefit code tidak duplikat; semua benefit wajib lengkap.
8. Jika valid, sistem menyimpan package version dalam status `DRAFT`.
9. Package Manager mengirim draft untuk review; status berubah menjadi `IN_REVIEW`.
10. Reviewer membuka draft dan membandingkan perbedaan harga/benefit dengan versi published sebelumnya.
11. PB-30 memvalidasi permission reviewer; pembuat draft tidak boleh menyetujui perubahan komersial yang sama.
12. Reviewer memilih approve atau reject.
13. Jika reject, status menjadi `REJECTED`, catatan review disimpan, dan draft kembali ke Package Manager untuk revisi.
14. Jika approve, status menjadi `APPROVED`.
15. Package Manager memublikasikan sekarang atau menjadwalkan waktu efektif.
16. Jika waktu efektif di masa depan, status `SCHEDULED`; jika efektif sekarang, status menjadi `PUBLISHED`.
17. PB-15 mempertahankan versi sebelumnya untuk histori dan referensi order/subscription yang sudah ada.
18. PB-30 mencatat audit event create/update/approve/publish/retire.
19. Flow selesai.

## 8. Alternative Flow

### AF-01 — Pengguna Memilih Free
PB-15 mengonfirmasi bahwa Free memiliki harga Rp0 dan tidak membutuhkan checkout. PB-20 menangani default assignment atau aktivasi Free. PB-15 tidak membuat order.

### AF-02 — Pengguna Basic Membutuhkan Level 3
Katalog menampilkan “Pembelian satuan” sebagai opsi terpisah. Pengguna diarahkan ke PB-16. PB-15 tidak memasukkan harga konten satuan ke harga Basic.

### AF-03 — Pengguna Plus Melihat Kredit Level 3
Katalog menampilkan 3 kredit per periode subscription dan no rollover. Sisa kredit aktual hanya dibaca dari PB-20; PB-15 tidak menghitung saldo.

### AF-04 — Pengguna Plus Melihat Sesi FFS Lab
Katalog menampilkan maksimal 3 sesi per periode. Detail definisi sesi dan sisa penggunaan aktual dibaca dari PB-21.

### AF-05 — Pengguna Plus Melihat Advanced Simulation
Katalog menampilkan maksimal 3 penggunaan per periode sebagai baseline benefit. Sisa penggunaan aktual dibaca dari PB-23.

### AF-06 — Pengguna Premium Melihat Fasilitas Premium
Katalog menyatakan Level 3, FFS Lab, Advanced Simulation, dan Sonar Premium Insight full access selama subscription aktif. PB-20 dan modul pemilik masing-masing melakukan enforcement.

### AF-07 — Paket Berbayar Sudah Dipilih tetapi Belum Login
Sistem menyimpan hanya navigasi/intent sementara tanpa membuat order. Pengguna diarahkan login/registrasi. Setelah autentikasi, sistem mengambil ulang package version yang aktif; harga lama tidak dipercaya dari client.

### AF-08 — Pengguna Memiliki Subscription Aktif dan Memilih Upgrade
PB-15 memberikan detail versi tujuan ke PB-17. PB-17/PB-20 menampilkan dampak upgrade, waktu efektif, serta kebijakan tanpa prorata otomatis sebelum meminta persetujuan. Setelah payment terverifikasi, PB-20 menerapkan upgrade.

### AF-09 — Pengguna Memilih Downgrade
PB-15 memberikan informasi benefit paket tujuan. PB-20 menjadwalkan downgrade untuk akhir periode subscription aktif; paket berjalan tetap berlaku hingga expiry.

### AF-10 — Harga Baru Dijadwalkan
Versi baru berstatus `SCHEDULED` dan katalog terus menampilkan versi lama sampai waktu efektif. Pada saat efektif, katalog mengganti versi penawaran baru tanpa mengubah versi histori.

### AF-11 — Paket Tidak Lagi Dijual
Package version menjadi `RETIRED` atau memiliki `effective_to`. Katalog tidak menawarkannya untuk order baru, tetapi PB-17/PB-20 tetap dapat membaca snapshot versi lama.

### AF-12 — Paket Free Tetap Tersedia
Jika seluruh paket paid tidak tersedia sementara, Free tetap ditampilkan selama versi Free valid. Tidak ada upsell yang memblokir akses gratis.

### AF-13 — Perbandingan di Mobile
Frontend menampilkan kartu paket bertumpuk atau comparison accordion; urutan dan isi benefit harus sama dengan desktop.

## 9. Exception Flow

### EF-01 — Tidak Ada Versi Published
PB-15 tidak mengarang harga/benefit. Sistem menampilkan pesan bahwa paket sementara tidak dapat dimuat dan menawarkan retry.

### EF-02 — Versi Belum Efektif atau Sudah Expired
Versi tidak dimasukkan katalog aktif. Jika diminta berdasarkan ID untuk order baru, PB-15 mengembalikan `OFFER_NOT_ACTIVE`.

### EF-03 — Benefit Matrix Tidak Lengkap
Versi tidak dapat di-approve/publish jika benefit wajib atau metadata harga/interval tidak lengkap.

### EF-04 — Duplicate Benefit Code
Unique constraint menolak benefit duplikat untuk package version yang sama.

### EF-05 — Harga Tidak Valid
Harga negatif, currency tidak didukung, Free dengan nominal non-zero, atau paid package tanpa billing interval ditolak.

### EF-06 — Perubahan Versi Published
Update in-place ditolak. Admin harus membuat package version baru.

### EF-07 — Admin Tidak Memiliki Permission
Operasi write, approve, publish, atau retire ditolak oleh backend RBAC PB-30.

### EF-08 — Maker-Checker Conflict
Petugas yang membuat draft tidak dapat menyetujui draft perubahan harga/benefit yang sama.

### EF-09 — Checkout Memakai Versi Stale
PB-17 meminta ulang versi aktif. Jika version ID sudah tidak aktif, PB-15 mengembalikan konflik dan pengguna diminta meninjau ulang paket/harga.

### EF-10 — Package Service Tidak Tersedia
Sistem menampilkan error state. Frontend tidak boleh menggunakan harga/benefit yang berasal dari state client atau cache tanpa versi/effective date tervalidasi.

### EF-11 — Audit Service Gagal
Operasi komersial sensitif seperti approval/publish/price change tidak boleh dianggap selesai jika audit wajib tidak berhasil ditulis; transaksi konfigurasi di-retry secara aman atau dibatalkan.

### EF-12 — Package Version Direferensikan Histori
Permintaan hard delete ditolak. Gunakan retirement/soft lifecycle agar referensi PB-17/PB-20 tetap valid.

## 10. Postconditions

1. Pengguna dapat melihat katalog paket yang memiliki harga, periode, dan benefit dalam versi yang konsisten.
2. Pilihan Free diteruskan ke PB-20 tanpa order berbayar.
3. Pilihan paid diteruskan ke PB-17 dengan `package_version_id` yang valid.
4. PB-15 tidak mengaktifkan subscription, tidak memberi entitlement, dan tidak memverifikasi pembayaran.
5. Package version published tidak berubah; perubahan berikutnya menggunakan versi baru.
6. Admin changes memiliki audit trail PB-30.
7. Modul pemilik benefit tetap menjalankan enforcement masing-masing.

## 11. Business Rules

- BR-21 harga awal: Free Rp0; Basic Rp5.000/bulan; Plus Rp15.000/bulan; Premium Rp30.000/bulan.
- BR-22 Basic: Level 2 unlimited, tanpa FFS Lab interaktif.
- BR-23 Plus: maksimal 3 sesi FFS Lab per periode subscription.
- BR-24 Premium: full access FFS Lab selama subscription aktif.
- BR-25 definisi sesi, batas kredit, masa berlaku, dan kondisi penggunaan wajib dijelaskan.
- BR-26 renewal manual; auto-renewal tidak aktif tanpa persetujuan eksplisit.
- BR-27 subscription expiry mengunci access dari paket; purchase satuan tetap mengikuti purchase policy.
- BR-11/12/14/15/16/17/18 mendasari matrix Level 1/2/3.

## 12. Mermaid Flowchart

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka katalog paket]
    B --> C[PB-15 mengambil versi published dan effective]
    C --> D{Versi paket dan benefit valid?}
    D -- Tidak --> E[ Tampilkan error katalog / retry ]
    D -- Ya --> F[Tampilkan harga, periode, dan benefit]
    F --> G[Pengguna memilih paket]
    G --> H{Paket Free?}
    H -- Ya --> I[Teruskan default assignment ke PB-20]
    H -- Tidak --> J[Login/session validation]
    J --> K[Ambil ulang package version aktif]
    K --> L{Version masih aktif?}
    L -- Tidak --> M[Minta pengguna meninjau ulang paket]
    L -- Ya --> N[Teruskan package_version_id ke PB-17]
    N --> O[PB-17 menampilkan order summary dan terms]
    O --> P([Selesai di PB-15])
    I --> P

    subgraph Admin_Package_Management[Admin Package Management]
      Q[Admin membuat draft package version] --> R[Validasi harga dan benefit matrix]
      R --> S{Konfigurasi valid?}
      S -- Tidak --> T[Perbaiki draft]
      T --> R
      S -- Ya --> U[Submit untuk review]
      U --> V[Reviewer / RBAC PB-30]
      V --> W{Approved?}
      W -- Tidak --> X[Rejected + review notes]
      X --> T
      W -- Ya --> Y[Publish atau schedule]
      Y --> Z[Audit PB-30 dan immutable version]
    end
```
