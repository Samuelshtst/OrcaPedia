# UF-09: User Flow — Education Article Management

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-09 |
| ID Product Backlog | PB-09 |
| ID User Story | US-09 |
| Nama fitur | Education Article Management |
| Urutan prioritas | 10 |
| Aktor utama | Pengguna OrcaPedia |
| Aktor pendukung | Content Manager, reviewer/petugas yang berwenang, PB-03, PB-08, PB-11–PB-13, PB-14, PB-30 |
| Trigger | Pengguna membuka Education Center, memilih topik/level, atau membuka detail artikel; petugas berwenang menjalankan workflow editorial |
| Kondisi awal | Education Center tersedia; artikel/taxonomy telah tersimpan; akses penuh ditentukan oleh modul learning access; workflow editorial memerlukan sesi dan permission petugas |
| Hasil akhir | Pengguna melihat katalog/detail artikel yang sesuai hak akses, atau petugas menyelesaikan/menjalankan workflow editorial sesuai permission dan status review |

## 2. Tujuan

Menjelaskan proses penemuan dan pembacaan artikel edukasi berdasarkan topik, level pembelajaran, dan relevansi profil; pengambilan versi artikel yang sedang dipublikasikan; pemeriksaan hak akses melalui modul pemilik; serta workflow editorial pendukung untuk membuat, mereview, menerbitkan, memperbarui, dan mengarsipkan artikel.

PB-09 tidak menjadi pemilik keputusan kuota, entitlement, progress completion, atau canonical learning unit. Keputusan tersebut tetap berada pada PB-11–PB-14 dan modul entitlement terkait.

## 3. Aktor dan Sistem yang Terlibat

- **Pengguna:** menelusuri katalog, memilih artikel, dan membaca isi penuh/preview sesuai hak akses.
- **Content Manager:** membuat draft, mengelola metadata, mengajukan review, dan memperbarui artikel.
- **Reviewer/petugas berwenang:** memeriksa isi, sumber, disclaimer, dan disclosure; menyetujui atau menolak versi artikel.
- **PB-03 Authentication & Session Management:** memvalidasi sesi pengguna/petugas bila fitur memerlukannya.
- **PB-08 Dashboard & Personalized Learning Path:** menyediakan assignment/jalur belajar sebagai sinyal relevansi.
- **PB-11–PB-13 Learning Access & Curriculum:** menjadi pemilik canonical learning unit serta pemeriksaan akses sesuai level/kurikulum.
- **PB-12 Level 2 Access:** memeriksa kuota Level 2 dan aturan konsumsi learning unit.
- **PB-13/PB-16–PB-20 Entitlement:** memeriksa hak akses Level 3 yang berasal dari paket/pembelian.
- **PB-14 Learning Progress & Assessment:** menerima event aktivitas dan menentukan progres/penyelesaian.
- **PB-30 Admin/RBAC/Audit/Compliance:** menyediakan permission petugas, audit log, dan referensi disclosure sponsorship.
- **Database dan object storage:** menyimpan metadata, versi artikel, sumber, dan referensi media.

## 4. Kondisi Awal (Preconditions)

1. Education Center dapat diakses pada environment yang aktif.
2. Taxonomy topik tersedia; artikel yang akan ditampilkan memiliki versi publikasi yang valid.
3. Artikel yang ditampilkan pada katalog publik tidak berstatus archive dan memiliki versi aktif `PUBLISHED`.
4. Untuk menampilkan relevansi personal, pengguna mempunyai identitas dan data/jalur PB-08 yang dapat digunakan. Jika tidak tersedia, katalog umum tetap dapat ditampilkan.
5. Untuk akses Level 2/Level 3, service learning access/entitlement tersedia dan menerima identitas artikel/unit sesuai kontrak integrasi.
6. Pengguna tidak memperoleh hak akses hanya karena membuka halaman katalog atau detail.
7. Petugas editorial mempunyai akun aktif, sesi valid, dan permission yang sesuai dari PB-30.
8. Reviewer/petugas mempunyai otorisasi untuk memeriksa atau mempublikasikan versi artikel.

## 5. Pemicu (Trigger)

- Pengguna memilih menu Education Center.
- Pengguna memilih topik atau level pembelajaran.
- Pengguna memilih kartu artikel dari katalog atau Personalized Learning Path.
- Content Manager membuat/memperbarui artikel atau mengajukan versi untuk review.
- Reviewer menyetujui/menolak versi artikel.
- Petugas berwenang menerbitkan atau mengarsipkan artikel.

## 6. Main Flow — Menemukan dan Membaca Artikel

1. Pengguna membuka menu Education Center.
2. Frontend mengirim permintaan katalog artikel beserta filter topik/level jika ada.
3. Backend PB-09 memvalidasi parameter, lalu mengambil artikel induk yang tidak diarsipkan dan mempunyai versi publikasi aktif.
4. Backend mengambil metadata versi publikasi aktif, topik aktif, klasifikasi level, waktu publikasi/pembaruan, dan estimasi waktu baca bila tersedia.
5. Jika pengguna mempunyai sesi/identitas yang valid, PB-09 meminta sinyal relevansi/jalur belajar dari PB-08. PB-09 tidak membaca atau menghitung ulang jawaban asesmen secara langsung.
6. PB-09 mencocokkan artikel terhadap relasi artikel–canonical learning unit yang disediakan oleh domain kurikulum PB-11–PB-13 dan assignment PB-08. Jika relasi tidak tersedia, artikel tetap dapat tampil pada katalog umum tanpa label relevansi personal.
7. Backend menyusun hasil katalog berdasarkan filter aktif. Urutan default mengikuti kebijakan katalog yang disepakati; jika belum ditetapkan, gunakan urutan publikasi terbaru yang konsisten.
8. Frontend menampilkan katalog yang dikelompokkan berdasarkan topik/level dan menampilkan penanda relevansi hanya bila sinyalnya valid.
9. Pengguna memilih satu artikel.
10. Frontend mengirim article ID/slug ke backend PB-09.
11. Backend mencari artikel dan mengambil versi `PUBLISHED` aktif. Draft, versi review, rejected, dan versi lama yang sudah superseded tidak digunakan sebagai isi publik.
12. Backend memeriksa klasifikasi level dan mapping learning unit yang berlaku.
13. Untuk permintaan isi penuh, backend meminta keputusan akses kepada service pemilik PB-11–PB-13/entitlement. Untuk Level 2, PB-12 menangani kuota; untuk Level 3, entitlement pemilik menentukan apakah pengguna mendapat preview atau full access.
14. Jika keputusan akses mengizinkan isi penuh, PB-09 mengembalikan body artikel versi publikasi aktif beserta topik, tanggal publikasi/pembaruan, referensi, disclaimer, dan disclosure sponsor bila ada.
15. Jika keputusan hanya mengizinkan preview, PB-09 hanya mengembalikan bagian preview yang disetujui dan tidak mengirim body penuh.
16. Frontend merender artikel dengan sanitasi/format aman, menampilkan sumber dan disclosure secara jelas, serta mempertahankan label level/hak akses.
17. Jika integrasi aktivitas diaktifkan, PB-09 mengirim event `ARTICLE_OPENED`/referensi konten ke PB-14. Event tersebut tidak otomatis menyatakan learning unit selesai.
18. Pengguna membaca artikel atau kembali ke katalog.
19. Flow selesai.

## 7. Alternative Flow — Alur Alternatif

### AF-01 — Pengguna Belum Memiliki Profil/Jalur Pembelajaran

1. Pengguna membuka katalog tanpa profil risiko/readiness atau tanpa assignment PB-08.
2. PB-09 tidak menampilkan label personalisasi yang tidak didukung data.
3. Katalog umum tetap ditampilkan berdasarkan topik dan level.
4. Pengguna tetap dapat menelusuri artikel yang aksesnya diizinkan.

### AF-02 — Service Personalisasi PB-08 Tidak Tersedia

1. PB-09 meminta sinyal relevansi ke PB-08.
2. PB-08 tidak tersedia atau timeout.
3. PB-09 mencatat kegagalan dependensi untuk observability.
4. PB-09 mengembalikan katalog umum tanpa personal relevance.
5. Kegagalan personalisasi tidak menggagalkan akses katalog umum.

### AF-03 — Pengguna Memfilter Berdasarkan Topik

1. Pengguna memilih topik aktif.
2. PB-09 memvalidasi topik dan mengembalikan artikel terpublikasi yang berelasi dengan topik tersebut.
3. Bila tidak ada hasil, frontend menampilkan empty state dan opsi menghapus filter.

### AF-04 — Pengguna Memfilter Berdasarkan Level

1. Pengguna memilih `LEVEL_1`, `LEVEL_2`, atau `LEVEL_3`.
2. PB-09 memvalidasi kode level.
3. Sistem mengembalikan artikel terpublikasi yang mempunyai klasifikasi level sesuai.
4. Label level tidak dianggap sebagai hak akses; hak akses tetap diperiksa saat detail diminta.

### AF-05 — Artikel Level 1 Diakses

1. Pengguna membuka artikel Level 1 yang terpublikasi.
2. PB-09 meminta keputusan akses kepada PB-11.
3. PB-11 mengonfirmasi akses Level 1 gratis dan unlimited sesuai BR-11.
4. PB-09 mengirim isi penuh tanpa meminta subscription berbayar.

### AF-06 — Artikel Level 2 Diakses dengan Kuota Free Tersedia

1. Pengguna membuka artikel Level 2 yang telah terhubung ke canonical learning unit.
2. PB-09 meneruskan identitas learning unit dan identitas pengguna ke PB-12.
3. PB-12 memeriksa kuota Free dan aturan periode lima jam.
4. Jika masih tersedia, PB-12 memberikan keputusan akses dan mengelola konsumsi unit sesuai kontraknya.
5. PB-09 mengirim isi artikel yang diizinkan.

### AF-07 — Artikel Level 2 Diakses oleh Subscriber Aktif

1. Pengguna membuka artikel Level 2.
2. PB-12 memeriksa entitlement subscription melalui modul pemilik.
3. Jika paket Basic, Plus, atau Premium aktif, PB-12 memberikan akses unlimited Level 2.
4. PB-09 mengirim isi penuh tanpa membuat ledger kuota Level 2 sendiri.

### AF-08 — Artikel Level 3 Ditampilkan sebagai Preview

1. Pengguna memilih artikel Level 3 tanpa entitlement akses penuh.
2. PB-13/entitlement mengembalikan keputusan `PREVIEW_ONLY`/locked sesuai kebijakan.
3. PB-09 mengambil preview yang disetujui saja.
4. Frontend menampilkan informasi harga/hak akses melalui modul pemilik yang relevan bila tersedia; PB-09 tidak membuat order atau payment.

### AF-09 — Artikel Level 3 Diakses Penuh

1. Pengguna membuka artikel Level 3.
2. PB-13/entitlement memverifikasi hak akses dari pembelian satuan atau paket Premium yang aktif.
3. Jika valid, PB-09 mengirim isi penuh versi publikasi aktif.
4. PB-09 tidak mengaktifkan atau memperpanjang entitlement.

### AF-10 — Artikel Dibuka dari Personalized Learning Path

1. Pengguna memilih artikel dari jalur PB-08.
2. PB-09 menerima referensi learning unit/article mapping yang tervalidasi.
3. Sistem mengambil versi publikasi aktif.
4. Sistem memeriksa akses melalui modul pemilik dan menampilkan artikel.
5. Jika mapping tidak ditemukan, sistem kembali ke artikel detail normal atau menampilkan kondisi konten tidak tersedia; sistem tidak menebak mapping.

### AF-11 — Content Manager Membuat Draft Artikel

1. Content Manager membuka modul artikel pada admin dashboard.
2. PB-30 memvalidasi sesi, status akun, dan permission `ARTICLE_CREATE`/permission ekuivalen.
3. Petugas mengisi judul, slug, ringkasan, body, level, topik, owner, sumber eksternal bila digunakan, dan metadata opsional.
4. Backend PB-09 memvalidasi field, kode topik aktif, sanitasi konten, dan slug unik.
5. Sistem membuat record artikel induk serta versi awal berstatus `DRAFT`.
6. Event pembuatan dicatat pada audit PB-30.
7. Artikel belum tampil pada katalog publik.

### AF-12 — Content Manager Memperbarui Draft

1. Content Manager membuka artikel yang belum dipublikasikan atau draft revisi.
2. PB-30 memeriksa permission update.
3. Sistem memvalidasi status versi dan expected version/optimistic lock.
4. Perubahan disimpan pada versi draft yang sama sebelum diajukan review.
5. Timestamp pembaruan diperbarui dan audit event dikirim.

### AF-13 — Content Manager Mengajukan Review

1. Content Manager memilih draft yang telah lengkap.
2. Sistem memeriksa owner, author, level, topik aktif, body, sumber eksternal bila diperlukan, disclaimer, dan disclosure sponsorship bila relevan.
3. Jika lengkap, versi berubah menjadi `IN_REVIEW`.
4. Sistem mencatat waktu pengajuan serta audit event.
5. Artikel yang sebelumnya sudah published tetap menampilkan versi publikasi lama selama review revisi berlangsung.

### AF-14 — Reviewer Menolak Versi

1. Reviewer membuka antrian versi `IN_REVIEW`.
2. PB-30 memvalidasi permission review/approve.
3. Reviewer memeriksa kualitas, sumber, disclaimer, klaim, dan disclosure.
4. Reviewer memilih `REJECTED` dan memberi catatan alasan.
5. Sistem mencatat reviewer, waktu, dan catatan review.
6. Versi ditolak tidak dipublikasikan; Content Manager dapat membuat perbaikan dan mengajukan ulang sesuai aturan versi.

### AF-15 — Reviewer Menyetujui dan Petugas Mempublikasikan

1. Reviewer memeriksa versi `IN_REVIEW`.
2. Jika seluruh ketentuan dipenuhi, reviewer mengubah status menjadi `APPROVED`.
3. Petugas dengan permission publish memicu publikasi.
4. PB-09 memvalidasi ulang status versi, metadata wajib, topik, sumber, sponsorship disclosure, dan compliance rules.
5. Dalam satu transaksi, versi baru menjadi `PUBLISHED`; versi publikasi sebelumnya menjadi `SUPERSEDED` bila ada; record artikel induk menjadi `PUBLISHED`.
6. Sistem memperbarui waktu publikasi dan mengirim audit event.
7. Artikel versi baru muncul pada katalog.

### AF-16 — Revisi atas Artikel yang Telah Dipublikasikan

1. Content Manager membuka artikel published dan memilih buat revisi.
2. PB-09 membuat versi baru berdasarkan versi yang sedang dipublikasikan.
3. Versi baru berstatus `DRAFT`; versi lama tetap menjadi versi publik.
4. Content Manager mengubah konten dan mengajukan review.
5. Hanya setelah approved dan dipublikasikan, versi baru menggantikan versi aktif.

### AF-17 — Petugas Mengarsipkan Artikel

1. Petugas dengan permission archive memilih artikel.
2. PB-09 meminta alasan/status archive sesuai kebijakan.
3. Sistem memeriksa bahwa pengarsipan tidak merusak relasi historis learning unit atau progres.
4. Status artikel induk berubah menjadi `ARCHIVED`.
5. Artikel hilang dari katalog publik; versi, sumber, mapping historis, dan audit tetap dipertahankan.

### AF-18 — Artikel Menggunakan Sumber Eksternal

1. Content Manager menambahkan referensi eksternal pada versi artikel.
2. PB-09 memvalidasi format URL, judul sumber, publisher, dan timestamp akses sesuai field wajib yang ditetapkan.
3. Referensi tersimpan pada versi artikel tertentu.
4. Saat detail ditampilkan, sumber yang terhubung ke versi aktif ditampilkan kepada pengguna.

### AF-19 — Artikel Bersponsor

1. Content Manager menandai versi artikel sebagai sponsored.
2. Sistem meminta referensi disclosure PB-30 yang disetujui.
3. PB-09 memvalidasi status disclosure melalui mekanisme PB-30.
4. Jika disclosure belum approved/published, proses publikasi ditolak.
5. Jika valid, label sponsorship ditampilkan secara jelas pada kartu/detail sesuai placement yang disetujui.

## 8. Exception Flow — Kondisi Pengecualian

### EF-01 — Sesi Petugas Tidak Valid atau Kedaluwarsa

1. PB-03 menolak sesi petugas.
2. PB-09 menolak operasi editorial dan tidak memproses perubahan.
3. Frontend meminta petugas login kembali.

### EF-02 — Permission Editorial Tidak Memadai

1. PB-30 tidak menemukan permission untuk aksi yang diminta.
2. PB-09 menolak create/update/review/publish/archive pada backend.
3. Tidak ada perubahan data; percobaan sensitif dicatat sesuai kebijakan audit.

### EF-03 — Artikel Tidak Ditemukan atau Sudah Diarsipkan

1. Pengguna membuka route artikel yang tidak ada atau telah diarsipkan.
2. PB-09 tidak menemukan artikel yang dapat ditampilkan publik.
3. Sistem mengembalikan status not found/unavailable dan tidak membocorkan draft/histori.

### EF-04 — Artikel Belum Memiliki Versi Publikasi

1. Article ID valid tetapi belum ada versi `PUBLISHED`.
2. PB-09 menolak permintaan isi penuh publik.
3. Sistem menampilkan kondisi konten belum tersedia.

### EF-05 — Service Learning Access Tidak Tersedia

1. PB-09 meminta access decision kepada PB-11–PB-13/entitlement.
2. Service timeout atau tidak dapat diverifikasi.
3. Untuk konten yang memerlukan entitlement, PB-09 tidak mengirim isi penuh.
4. Sistem menampilkan akses sementara tidak dapat diverifikasi.

### EF-06 — Artikel Level 2/3 Belum Terhubung ke Learning Unit

1. Artikel diklasifikasikan Level 2 atau Level 3 tetapi mapping canonical learning unit belum tersedia.
2. PB-09 tidak mengasumsikan satu artikel sama dengan satu unit kuota/kredit.
3. Isi penuh tidak disediakan sampai mapping dan kontrak entitlement disiapkan.
4. Admin menerima status mapping belum lengkap.

### EF-07 — Versi Publikasi Aktif Tidak Konsisten

1. Database menghasilkan nol atau lebih dari satu versi publikasi aktif untuk artikel yang sama.
2. PB-09 menghentikan penyajian body dan menghasilkan error operasional.
3. Insiden dicatat; sistem tidak memilih versi secara acak.

### EF-08 — Profil/Jalur Pengguna Tidak Konsisten

1. PB-08 mengembalikan assignment yang tidak cocok dengan versi learning unit atau status konten saat ini.
2. PB-09 tidak menampilkan artikel sebagai personal relevance.
3. Katalog umum tetap tersedia.

### EF-09 — Slug atau Article Code Duplikat

1. Petugas membuat atau memperbarui identitas artikel dengan nilai yang telah digunakan.
2. Constraint database menolak penyimpanan.
3. Sistem meminta slug/article code yang unik tanpa menimpa artikel lain.

### EF-10 — Metadata Editorial Wajib Tidak Lengkap

1. Petugas mengajukan review/publish tanpa owner, author, reviewer, level, topik, atau field wajib lain.
2. PB-09 mengembalikan daftar field yang belum lengkap.
3. Status versi tidak berubah menjadi published.

### EF-11 — Sumber Eksternal Wajib Tidak Valid

1. Artikel menggunakan informasi/data eksternal tetapi referensi yang diwajibkan tidak tersedia atau tidak valid.
2. PB-09 memblokir proses review/publikasi sesuai checklist editorial.
3. Draft tetap dapat diperbaiki.

### EF-12 — Sponsorship Disclosure Tidak Valid atau Tidak Tersedia

1. Versi artikel ditandai sponsored, tetapi PB-30 tidak memberikan disclosure approved/published yang valid.
2. PB-09 menolak publikasi atau penyajian materi sponsor sesuai fail-closed policy.
3. Tidak ada konten sponsor tanpa label yang diwajibkan.

### EF-13 — Konten Mengandung Script atau Markup Berbahaya

1. Payload body mengandung script aktif, event handler, URL berbahaya, atau markup yang dilarang.
2. Validator/sanitizer menolak atau menghapus bagian yang tidak aman sesuai kebijakan.
3. Sistem tidak menyimpan/merender script berbahaya.

### EF-14 — Konten Mengandung Klaim Return Pasti atau Nasihat Personal

1. Reviewer/validator mendeteksi pernyataan yang melanggar BR-51/BR-52.
2. Versi tidak dapat dipublikasikan sampai diperbaiki dan direview ulang.
3. Catatan review mencantumkan alasan penolakan/revisi.

### EF-15 — Konflik Perubahan Bersamaan

1. Dua petugas mengubah versi yang sama.
2. Expected version/updated_at tidak sesuai.
3. Sistem menolak stale update atau meminta reload.
4. Perubahan terbaru tidak tertimpa secara diam-diam.

### EF-16 — Kegagalan Database atau Object Storage

1. Penyimpanan artikel, referensi, atau media gagal.
2. Transaksi tidak menyatakan sukses bila data utama belum tersimpan secara konsisten.
3. Sistem mengembalikan error dan correlation ID; file orphan ditangani oleh proses cleanup yang disetujui.

### EF-17 — Article Activity Event Gagal Dikirim ke PB-14

1. Artikel berhasil ditampilkan tetapi event pembukaan tidak dapat dikirim ke PB-14.
2. PB-09 tidak mengubah status artikel maupun menyatakan unit selesai.
3. Event dapat dikirim ulang melalui mekanisme retry/outbox bila arsitektur menggunakannya; deduplication key mengikuti kontrak PB-14.

### EF-18 — PB-08 Tidak Tersedia

1. PB-09 tidak dapat mengambil sinyal relevansi.
2. Sistem menampilkan katalog umum dan tidak menampilkan rekomendasi personal seolah valid.
3. Status kegagalan dependensi dicatat untuk monitoring.

## 9. Kondisi Akhir (Postconditions)

### 9.1. Katalog/Detail Berhasil Ditampilkan

1. Pengguna hanya melihat artikel dan versi yang layak ditampilkan secara publik.
2. Filter topik dan level diterapkan sesuai metadata publikasi.
3. Label relevansi hanya muncul jika relasi PB-08 dan learning unit valid.
4. Isi penuh/preview mengikuti keputusan access service, bukan parameter frontend.
5. Sumber, update date, disclaimer, dan sponsor disclosure (bila ada) ditampilkan sesuai versi aktif.
6. Event aktivitas diteruskan ke PB-14 bila kontrak integrasi aktif; PB-09 tidak menetapkan completion.

### 9.2. Workflow Editorial Berhasil

1. Artikel dan versi mempunyai status yang dapat ditelusuri.
2. Owner, author, reviewer, timestamp, sumber, dan disclosure tercatat sesuai kebutuhan.
3. Hanya versi approved yang dipublikasikan.
4. Revisi tidak menimpa versi publikasi sampai versi baru disetujui dan dipublikasikan.
5. Perubahan editorial menghasilkan audit event PB-30.

### 9.3. Proses Ditolak/Gagal

1. Tidak ada body konten berbayar yang dikirim saat entitlement tidak dapat diverifikasi.
2. Tidak ada perubahan editorial tidak sah yang disimpan.
3. Status/error reason dan correlation ID tersedia untuk pemeriksaan sesuai permission.
4. Katalog umum tetap dapat berfungsi saat personalisasi gagal, selama service konten tersedia.

## 10. Business Rules Terkait

- **BR-05:** Aksi personal memerlukan identitas/autentikasi sesuai kebijakan.
- **BR-11–BR-18:** Level 1, Level 2, Level 3, kuota, pembelian satuan, Plus credits, dan Premium entitlement mengikuti domain learning access/subscription.
- **BR-19–BR-20:** Progres dan penghitungan learning unit dikelola PB-14/PB-12; artikel dan video dapat dihitung sebagai satu unit apabila kurikulum menyatakannya demikian.
- **BR-27:** Hak akses subscription mengikuti masa aktif; konten satuan tetap sesuai kebijakan.
- **BR-49:** Metadata owner/reviewer, publication status, update date, dan external references wajib.
- **BR-50:** Sponsorship harus dilabeli jelas dan tidak memengaruhi ranking/perbandingan organik.
- **BR-51:** Tidak boleh ada klaim atau implikasi keuntungan pasti.
- **BR-52:** Konten premium/analisis tidak boleh menjadi nasihat investasi yang memerlukan izin.
- **BR-53:** Data yang digunakan untuk relevansi harus mematuhi ketentuan pemrosesan data pribadi.

## 11. Mermaid Flowchart

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka Education Center]
    B --> C[PB-09 mengambil artikel published dan metadata]
    C --> D{Profil atau learning path tersedia?}
    D -- Ya --> E[Ambil sinyal relevansi dari PB-08]
    D -- Tidak --> F[Katalog umum berdasarkan topik dan level]
    E --> G[Susun katalog dan tampilkan artikel]
    F --> G
    G --> H[Pengguna memilih artikel]
    H --> I[Ambil versi published aktif]
    I --> J{Versi publikasi valid?}
    J -- Tidak --> X[Konten tidak tersedia]
    J -- Ya --> K[Periksa level dan mapping learning unit]
    K --> L[Request access decision ke PB-11 sampai PB-13]
    L --> M{Hak akses penuh?}
    M -- Ya --> N[Kirim body artikel penuh]
    M -- Tidak --> O{Preview diizinkan?}
    O -- Ya --> P[Kirim preview saja]
    O -- Tidak --> Q[Tampilkan status terkunci atau akses belum terverifikasi]
    N --> R[Render artikel, sumber, disclaimer, dan disclosure]
    P --> R
    Q --> S([Selesai])
    R --> T[Kirim event pembukaan ke PB-14 bila aktif]
    T --> U[Tampilkan artikel kepada pengguna]
    U --> S
    X --> S
```

## 12. Referensi dan Traceability

| Referensi | Kaitan pada flow |
|---|---|
| Master Product Backlog PB-09 | Penemuan, pengelompokan, dan pembacaan artikel teks. |
| PRD §5.4 | Pengelompokan Level 1–3 dan aturan akses. |
| PRD §7.8 / BR-49–BR-53 | Metadata editorial, sumber, sponsorship, klaim return, batas edukasi, dan privacy. |
| PB-08 | Personal relevance melalui assignment learning path. |
| PB-11–PB-13 | Canonical learning unit dan pengendalian akses konten. |
| PB-12 | Kuota Level 2; PB-09 tidak menghitung kuota lokal. |
| PB-14 | Progress/assessment dan event aktivitas. |
| PB-30 | RBAC petugas, audit log, dan disclosure sponsorship. |

## 13. Catatan Implementasi untuk Role Terkait

### Frontend Developer

- Buat tampilan katalog bertopik, filter level, kartu artikel, halaman detail, dan state `FULL_ACCESS`, `PREVIEW`, `LOCKED`, atau `ACCESS_UNVERIFIED` berdasarkan response backend.
- Jangan memuat body penuh terlebih dahulu lalu menutupnya dengan paywall di sisi browser.
- Render konten terstruktur secara aman, termasuk referensi, tanggal, disclaimer, dan sponsor label.
- Sediakan fallback katalog umum saat personalisasi tidak tersedia.

### Backend Developer

- Gunakan current published version, bukan draft/review.
- Setiap request detail melakukan access check server-side melalui domain pemilik.
- Pastikan mapping Level 2/Level 3 ke learning unit tersedia sebelum mengaktifkan consumption/entitlement.
- Kirim event ke PB-14 secara idempotent bila kontrak sudah ditetapkan.
- Untuk mutasi editorial, periksa permission lewat PB-30 dan catat audit event.

### Database Developer

- Gunakan tabel artikel dan versi yang dimiliki PB-09.
- Jangan membuat ulang `learning_units`, progress, entitlement, video, atau audit log.
- Pastikan hanya ada satu versi `PUBLISHED` aktif per artikel dan versi historis tidak dihapus fisik.
- `education_topics` menjadi master taxonomy yang dapat digunakan PB-10.

### QA / Tester

- Turunkan test case dari setiap AF/EF dan AC.
- Uji draft tidak tampil, review/approval, version replacement, archive, akses tier, preview, source reference, disclosure sponsor, dan fallback personalisasi.
- Uji response API dan cache untuk memastikan body Level 2/Level 3 tidak bocor.

### Product Owner / Domain Reviewer / Compliance

- Putuskan aturan taxonomy, sorting, search, akses anonim Level 1, preview Level 3, reviewer independence, dan disclaimer.
- Meninjau sumber dan akurasi konten serta memastikan BR-51/BR-52 dipenuhi.
- Menyetujui kontrak mapping canonical learning unit bersama PB-11–PB-13 dan event progress bersama PB-14.
