# US-13: Level 3 — Advanced Learning

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-13 |
| ID Product Backlog | PB-13 |
| Nama fitur | Level 3 — Advanced Learning |
| Urutan prioritas | 15 |
| Prioritas | Should |
| Fase rekomendasi | Phase 2 |
| Aktor utama | Pengguna OrcaPedia terdaftar dengan paket Free, Basic, Plus, atau Premium |
| Aktor pendukung | Content Manager, reviewer, PB-03 Authentication & Session Management, PB-08 Dashboard & Personalized Learning Path, PB-09 Education Article Management, PB-10 Education Video Management, PB-11 Canonical Learning Unit, PB-14 Learning Progress & Assessment, PB-15 Subscription Package Management, PB-16 Premium Content Purchase, PB-20 Subscription Activation & Lifecycle Management, PB-30 Admin/RBAC/Audit/Compliance |
| Kebutuhan database | Perlu — schema extension pada mapping kurikulum PB-11; tidak membuat tabel baru khusus PB-13 |
| Sumber utama | PRD OrcaPedia v1.0 §5.4 Level 3, §5.5 Subscription Packages, §6 PB-13, §6.1 Education Center, BR-15–BR-18, BR-27, BR-52; PB-09, PB-10, PB-11, PB-12, PB-14, PB-15, PB-16, PB-20, PB-30 |

## 2. User Story

**Sebagai pengguna OrcaPedia, saya ingin melihat preview dan mengakses materi pembelajaran Level 3 sesuai hak akses yang saya miliki, agar saya dapat mempelajari analisis reksa dana tingkat lanjut melalui pembelian satuan, kredit Plus, atau akses penuh Premium.**

## 3. Deskripsi Fitur

PB-13 menyediakan pengalaman belajar Level 3 — Advanced untuk topik analisis reksa dana tingkat lanjut. Seluruh materi Level 3 berstatus berbayar. Pengguna yang belum memiliki hak akses penuh hanya dapat melihat preview yang dibatasi; preview tidak memberikan akses ke isi materi lengkap, assessment, atau komponen premium lain.

Materi Level 3 sekurang-kurangnya mencakup Advanced Fund Fact Sheet Analysis; analisis volatilitas, drawdown, dan risk-adjusted return; evaluasi konsentrasi dan eksposur portofolio; analisis kinerja terhadap benchmark; analisis perubahan komposisi portofolio; analisis dampak kondisi makroekonomi terhadap karakteristik/kinerja reksa dana; Advanced Mutual Fund Case Study; serta Advanced Simulation dan pembelajaran skenario pasar. Konten disajikan sebagai edukasi deskriptif dan tidak boleh berubah menjadi nasihat investasi personal atau klaim kepastian hasil.

Hak akses mengikuti paket dan entitlement pemiliknya. Free memperoleh preview. Basic dapat membeli materi satuan. Plus memperoleh tiga kredit Level 3 pada setiap periode subscription; kredit tidak rollover. Premium memperoleh akses penuh Level 3 selama subscription aktif. Pembelian satuan yang berhasil tetap tersedia di My Library setelah subscription berakhir sesuai BR-16 dan BR-27.

Untuk mencegah pembelian ganda pada unit pembelajaran yang menggabungkan artikel dan video, satu canonical `learning_unit_id` Level 3 ditetapkan sebagai satu item pembelian/kredit. Dengan demikian, jika artikel dan video dikonfigurasi sebagai satu learning unit, pembelian atau satu kredit membuka seluruh komponen wajib dalam unit tersebut. Harga awal Rp5.000 merupakan harga rencana per learning unit dan dikelola oleh PB-16; PB-13 tidak menyimpan harga atau memproses pembayaran.

PB-13 menggunakan `learning_units`, `learning_unit_versions`, dan `learning_unit_version_contents` milik PB-11. Body artikel dan versi artikel tetap milik PB-09; video, asset, dan playback tetap milik PB-10. PB-13 memeriksa hak akses melalui PB-16 untuk pembelian satuan dan My Library, PB-20 untuk entitlement subscription serta kredit Plus, dan PB-15 untuk informasi benefit paket. Progress, resume, completion, quiz, dan assessment tetap menjadi source of truth PB-14.

Baseline preview ditetapkan sebesar 20% awal isi artikel dan 60 detik awal video. Content Manager dapat menonaktifkan preview untuk unit tertentu atau menetapkan batas yang lebih rendah; batas lebih tinggi dari baseline memerlukan permission reviewer dan audit PB-30. Preview tidak mengurangi kredit, tidak membuat entitlement, dan tidak menghasilkan progress/completion personal PB-14.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

1. Menampilkan katalog dan detail canonical learning unit dengan `level_code = LEVEL_3` dan status versi `PUBLISHED`.
2. Menampilkan label Advanced/berbayar, tujuan pembelajaran, ringkasan, estimasi durasi, format media, dan preview availability.
3. Menyediakan preview artikel maksimum 20% isi awal dan preview video maksimum 60 detik awal sebagai baseline.
4. Menghormati konfigurasi preview per content mapping; preview dapat dinonaktifkan dan limit dapat diturunkan oleh role berwenang.
5. Memeriksa sesi dan identitas akun sebelum memberikan akses penuh atau melakukan redeem kredit.
6. Memeriksa entitlement pembelian satuan dari PB-16, status subscription Premium/Plus dari PB-20, dan benefit paket dari PB-15.
7. Menerapkan prioritas hak akses: pembelian satuan yang sudah dimiliki, Premium aktif, lalu kredit Plus aktif.
8. Memberikan akses penuh kepada Premium selama subscription aktif tanpa mengonsumsi kredit Plus.
9. Memberikan akses penuh kepada Plus setelah satu kredit berhasil di-redeem untuk unit yang diminta; unit yang sama tidak mengonsumsi kredit kedua kali dalam periode yang sama.
10. Menampilkan sisa kredit Plus dan akhir periode yang berlaku melalui kontrak PB-20.
11. Mengarahkan pengguna Basic ke PB-16 untuk pembelian satuan; PB-13 tidak menjalankan checkout atau payment.
12. Menampilkan CTA yang sesuai untuk Free, Basic, Plus, dan Premium tanpa menyamarkan harga atau batas akses.
13. Mengunci kembali akses yang hanya berasal dari subscription ketika subscription tidak aktif/berakhir.
14. Mempertahankan akses terhadap learning unit yang telah dibeli satuan di My Library sesuai entitlement PB-16.
15. Mengakses artikel/video lengkap melalui PB-09/PB-10 hanya setelah full access grant berhasil.
16. Meminta PB-14 memulai/melanjutkan progress hanya setelah akses penuh diberikan; preview tidak menghasilkan progress resmi.
17. Mengarahkan assessment terkait ke PB-14 setelah akses penuh dikonfirmasi; preview tidak membuka assessment atau answer key.
18. Menggunakan canonical `learning_unit_id` yang sama untuk artikel/video dalam satu unit agar pembelian dan redeem kredit tidak terhitung per media.
19. Mempertahankan histori progress per versi unit melalui PB-14 ketika versi kurikulum baru dipublikasikan.
20. Menampilkan status konten tidak tersedia/ditarik tanpa menghapus catatan pembelian atau histori secara diam-diam.
21. Menggunakan RBAC dan audit PB-30 untuk perubahan konfigurasi preview dan status materi.
22. Menampilkan penafian bahwa analisis dan simulasi bersifat edukatif, bukan rekomendasi personal atau jaminan imbal hasil.

### 4.2. Tidak Termasuk (Out of Scope)

1. Membuat atau mengubah canonical learning unit, versi kurikulum, dan mapping media — PB-11.
2. Menulis body artikel, upload/hosting video, subtitle, transcript, dan editorial workflow media — PB-09/PB-10.
3. Menetapkan paket, harga subscription, dan benefit paket — PB-15.
4. Memproses pembelian satuan, order, invoice, pembayaran, refund, dan entitlement pembelian/My Library — PB-16–PB-19.
5. Mengaktifkan, memperpanjang, mengakhiri, atau menghitung subscription serta mengelola grant kredit Plus — PB-20 (benefit didefinisikan PB-15).
6. Menyimpan progress, resume position, completion, quiz, attempt, jawaban, dan hasil assessment — PB-14.
7. Mengelola kuota Level 2 — PB-12.
8. Menyediakan FFS Lab, FFS Explorer, Advanced Simulation tools, dan Sonar Premium Insight — PB-21–PB-23.
9. Memberikan rekomendasi beli/jual/hold personal atau menjamin return.
10. Membuat tabel user, session, subscription, payment, content, learning unit, progress, purchase, atau credit ledger baru di PB-13.

## 5. Aktor dan Hak Akses

| Aktor/kondisi paket | Hak Level 3 | Perilaku sistem |
|---|---|---|
| Visitor / Free | Preview saja | Dapat melihat detail dan preview yang diizinkan; full content dan assessment terkunci. |
| Basic aktif | Preview + pembelian satuan | Full access hanya untuk unit yang entitlement pembeliannya sudah berhasil. |
| Plus aktif | 3 kredit per periode subscription | Satu kredit membuka satu canonical learning unit selama periode subscription berjalan; tidak rollover. |
| Premium aktif | Full access | Seluruh unit Level 3 yang published dapat diakses selama subscription aktif tanpa mengonsumsi kredit. |
| Basic/Plus/Premium tidak aktif | Mengikuti entitlement yang masih valid | Hak subscription terkunci; pembelian satuan tetap berlaku. |

Peran editorial:

- `CONTENT_MANAGER`: mengelola metadata dan mengusulkan konfigurasi preview; tidak dapat menyetujui perubahan sendiri jika segregation of duties diwajibkan.
- `CONTENT_REVIEWER`/permission reviewer: meninjau materi dan konfigurasi preview sebelum publish.
- `COMPLIANCE_OFFICER`: meninjau disclaimer, sumber, risiko bahasa nasihat, dan status konten bila ada isu compliance.
- `SUPER_ADMIN`/role yang ditentukan PB-30: menjalankan tindakan khusus sesuai permission, seluruh perubahan dicatat audit.

## 6. Aturan Paket dan Hak Akses Level 3

| Paket | Hak akses | Hak tambahan/ketentuan |
|---|---|---|
| Free | Preview | Tidak mendapat kredit dan tidak dapat membuka full content. |
| Basic | Pembelian satuan | Harga/item ditampilkan dari PB-16 sebelum transaksi; kepemilikan sukses masuk My Library. |
| Plus | 3 kredit per periode subscription | Kredit dipakai satu kali per learning unit unik dalam periode; sisa kredit hangus pada akhir periode. |
| Premium | Full access | Selama subscription aktif; tidak membuat pembelian satuan atau mengonsumsi kredit. |

Urutan evaluasi akses penuh adalah:

1. Jika pengguna memiliki entitlement pembelian satuan yang valid dari PB-16, berikan full access tanpa memeriksa/ mengurangi kredit.
2. Jika tidak, dan Premium aktif menurut PB-20, berikan full access tanpa mengurangi kredit.
3. Jika tidak, dan Plus aktif dengan kredit tersedia menurut PB-20, lakukan redeem atomik untuk `learning_unit_id` dan periode subscription terkait.
4. Jika tidak, tolak full access dan tampilkan jalur yang sesuai dengan paket pengguna.

Basic bukan paket yang memberikan full Level 3 otomatis. Basic hanya dapat membuka materi satuan yang telah dibeli. Kredit Plus adalah benefit subscription dan tidak berubah menjadi entitlement pembelian permanen.

## 7. Baseline Keputusan Produk

| ID | Keputusan baseline | Alasan/keterangan |
|---|---|---|
| L3-01 | Satu `learning_unit_id` menjadi satu SKU pembelian/kredit. | Menghindari tagihan/kredit ganda ketika artikel dan video merupakan satu unit. |
| L3-02 | Preview artikel default 20% isi awal. | Cukup untuk mengenali struktur dan kualitas materi tanpa memberikan isi lengkap. |
| L3-03 | Preview video default maksimum 60 detik awal. | Memberikan gambaran materi dengan batas durasi yang konsisten. |
| L3-04 | Preview tidak menghasilkan progress resmi atau completion PB-14. | Membedakan eksplorasi gratis dari pembelajaran penuh. |
| L3-05 | Full access dikonfirmasi server-side sebelum konten penuh disajikan. | Mencegah manipulasi state frontend dan akses langsung ke asset. |
| L3-06 | Pembelian satuan tetap tersedia setelah subscription berakhir. | Selaras dengan BR-16 dan BR-27. |
| L3-07 | Plus credits berlaku hanya pada periode subscription terkait dan tidak rollover. | Selaras dengan BR-17. |
| L3-08 | Kredit redeem membuka satu unit selama periode Plus aktif; tidak menjadi owned purchase permanen. | Memisahkan subscription benefit dari pembelian satuan. |
| L3-09 | Premium active mendapatkan Level 3 full access dan tidak mengonsumsi Plus credit. | Selaras dengan BR-18. |
| L3-10 | Harga awal Rp5.000 dikelola PB-16 sebagai konfigurasi harga per unit; PB-13 tidak meng-hardcode harga. | Menjaga pemisahan learning/access dengan commerce. |
| L3-11 | Purchase entitlement mengikuti identitas stabil `learning_unit_id`; versi published terbaru pada unit yang sama ikut terbuka. | Pengguna tidak membayar ulang hanya karena revisi materi pada unit yang sama; progress tetap terikat versi PB-14. |
| L3-12 | Konten yang ditarik karena compliance/keamanan dapat ditahan dari akses; record pembelian tetap dipertahankan untuk penanganan PB-16/support. | Mencegah konten yang bermasalah tetap disajikan tanpa menghapus histori hak pengguna. |

## 8. Acceptance Criteria (Given–When–Then)

### A. Katalog dan Detail Advanced

**AC-01 — Menampilkan katalog Level 3**  
Given pengguna membuka Akademi, when sistem mengambil katalog learning unit, then hanya unit `LEVEL_3` dengan versi `PUBLISHED` dan status tersedia yang ditampilkan sebagai materi Advanced.

**AC-02 — Menandai seluruh materi sebagai berbayar**  
Given unit Level 3 tampil, when detail ditampilkan, then sistem menyertakan label berbayar dan menjelaskan bahwa preview bukan full access.

**AC-03 — Menampilkan metadata unit**  
Given versi unit published valid, when pengguna membuka detail, then sistem menampilkan judul, ringkasan, tujuan pembelajaran, durasi estimasi, topik, media, dan informasi hak akses yang relevan.

**AC-04 — Tidak menampilkan unit draft**  
Given unit masih `DRAFT`, `IN_REVIEW`, `REJECTED`, atau `ARCHIVED`, when katalog dimuat, then unit tidak ditawarkan sebagai materi yang dapat dipelajari.

**AC-05 — Menggunakan canonical learning unit**  
Given artikel dan video dipetakan dalam satu unit Level 3, when unit ditampilkan, then keduanya menggunakan satu `learning_unit_id` dan satu item pembelian/kredit.

### B. Preview

**AC-06 — Preview artikel default 20%**  
Given mapping artikel mengaktifkan preview tanpa override, when visitor meminta preview, then hanya 20% awal isi artikel yang dikirim.

**AC-07 — Preview video default 60 detik**  
Given mapping video mengaktifkan preview tanpa override, when visitor meminta preview, then stream dibatasi maksimum 60 detik awal.

**AC-08 — Menghormati batas preview yang lebih rendah**  
Given reviewer menetapkan batas preview yang lebih rendah, when preview disajikan, then sistem menggunakan batas yang lebih rendah tersebut.

**AC-09 — Preview dinonaktifkan**  
Given `preview_enabled = false`, when pengguna meminta preview, then sistem tidak mengirim isi media dan menampilkan informasi bahwa preview tidak tersedia.

**AC-10 — Preview tidak memberi full access**  
Given pengguna hanya melihat preview, when pengguna mencoba membuka bagian penuh atau endpoint full media, then sistem menolak permintaan tersebut.

**AC-11 — Preview tidak memakai kredit**  
Given pengguna Plus membuka preview, when preview diselesaikan, then saldo kredit Plus tidak berkurang.

**AC-12 — Preview tidak membuat purchase**  
Given pengguna Free atau visitor melihat preview, when preview selesai, then tidak ada order, payment, purchase entitlement, atau My Library ownership yang dibuat.

**AC-13 — Preview tidak mencatat completion PB-14**  
Given pengguna belum memperoleh full access, when ia membaca/menonton preview, then PB-13 tidak mengirim event yang menandai content/unit progress atau completion resmi PB-14.

**AC-14 — Assessment tidak tersedia pada preview**  
Given pengguna hanya memiliki preview access, when ia meminta kuis/assessment unit Level 3, then sistem menolak akses assessment dan tidak mengekspos answer key.

### C. Hak Akses per Paket

**AC-15 — Free hanya memperoleh preview**  
Given pengguna berada pada paket Free, when ia meminta full access tanpa purchase entitlement, then sistem menolak full access dan menampilkan opsi paket yang tersedia sesuai konfigurasi.

**AC-16 — Basic dapat membeli satuan**  
Given pengguna memiliki paket Basic aktif, when ia memilih unit Level 3 yang belum dimiliki, then sistem mengarahkan ke PB-16 dengan `learning_unit_id` sebagai item pembelian.

**AC-17 — Basic tidak otomatis full access**  
Given subscription Basic aktif tetapi tidak ada purchase entitlement, when pengguna meminta full content, then sistem tetap mengunci konten.

**AC-18 — Plus memperoleh tiga kredit per periode**  
Given pengguna memiliki Plus aktif, when status benefit diminta, then sistem membaca kuota tiga kredit dari kontrak PB-20 untuk periode subscription berjalan.

**AC-19 — Redeem kredit Plus**  
Given Plus aktif dan masih memiliki kredit, when pengguna memilih full access pada unit yang belum dimiliki, then PB-20 melakukan redeem satu kredit secara atomik dan PB-13 memberikan full access setelah konfirmasi berhasil.

**AC-20 — Re-access unit Plus tidak mengurangi kredit lagi**  
Given unit sudah di-redeem pada periode Plus yang sama, when pengguna membuka unit itu kembali, then sistem memberikan akses tanpa redeem kredit tambahan.

**AC-21 — Kredit Plus tidak rollover**  
Given periode subscription Plus berakhir, when periode baru dimulai, then kredit yang tersisa dari periode sebelumnya tidak ditambahkan ke kredit periode baru.

**AC-22 — Kredit Plus tidak menjadi kepemilikan permanen**  
Given unit dibuka menggunakan kredit Plus dan tidak dibeli satuan, when subscription Plus tidak aktif, then akses berbasis kredit terkunci kembali.

**AC-23 — Premium full access**  
Given Premium aktif, when pengguna meminta unit Level 3 published, then sistem memberikan full access tanpa memerlukan purchase satuan atau redeem kredit.

**AC-24 — Premium tidak memakai kredit Plus**  
Given entitlement Premium aktif, when unit dibuka, then sistem tidak mengurangi saldo kredit Plus.

**AC-25 — Purchased entitlement diprioritaskan**  
Given pengguna sudah memiliki purchase entitlement valid, when ia membuka unit meskipun juga berlangganan Plus/Premium, then sistem menggunakan purchased entitlement dan tidak mengurangi kredit.

**AC-26 — Purchased entitlement bertahan setelah subscription berakhir**  
Given pengguna membeli unit satuan dengan status purchase berhasil, when subscription Basic/Plus/Premium berakhir, then unit tersebut tetap dapat dibuka melalui My Library sesuai kebijakan pembelian.

**AC-27 — Subscription kedaluwarsa**  
Given akses penuh sebelumnya hanya berasal dari Premium atau kredit Plus, when PB-20 menyatakan entitlement tidak aktif/expired, then PB-13 menolak full access dan menawarkan preview atau opsi yang relevan.

### D. Pembelian, Integrasi, dan Konten

**AC-28 — Payment pending tidak membuka konten**  
Given order purchase dikirim ke PB-16 dan statusnya masih pending, when pengguna meminta full access, then sistem tetap menolak sampai entitlement berhasil terverifikasi.

**AC-29 — Payment success diverifikasi PB-16**  
Given pembayaran satuan telah diverifikasi dan entitlement PB-16 aktif, when pengguna membuka unit, then PB-13 memberikan full access.

**AC-30 — Payment failed/expired/canceled tidak membuka konten**  
Given order satuan berstatus failed, expired, atau canceled, when pengguna meminta full access, then sistem tidak memberikan entitlement.

**AC-31 — Integrasi My Library**  
Given pengguna mempunyai purchased entitlement valid, when ia membuka My Library, then PB-16 menampilkan unit dan PB-13 menyediakan akses ke versi published yang tersedia.

**AC-32 — Satu unit dengan artikel dan video**  
Given satu `learning_unit_id` memiliki mapping artikel dan video, when purchase atau redeem kredit berhasil, then seluruh komponen full yang menjadi bagian unit tersebut dapat diakses tanpa pembelian/kredit per media.

**AC-33 — Aset penuh tidak bocor melalui preview**  
Given pengguna tidak memiliki full access, when ia memeriksa network response atau memanggil URL asset penuh, then asset/token penuh tidak diberikan dan URL preview tidak dapat digunakan untuk mengambil asset penuh.

**AC-34 — Version update pada unit yang sama**  
Given pengguna memiliki purchased entitlement pada `learning_unit_id`, when versi published terbaru diterbitkan pada unit yang sama, then entitlement unit tetap berlaku terhadap versi terbaru; progress versi baru dikelola terpisah PB-14.

**AC-35 — Unit ditarik karena compliance**  
Given unit ditandai unavailable/withdrawn oleh role berwenang, when pengguna meminta akses, then konten tidak disajikan dan status penarikan diinformasikan; entitlement purchase tidak dihapus diam-diam.

### E. Progress, Keamanan, dan Kepatuhan

**AC-36 — Progress full access ke PB-14**  
Given full access berhasil diberikan, when pengguna mulai mempelajari media, then event belajar dikirim ke PB-14 menggunakan `learning_unit_id`, `learning_unit_version_id`, dan content mapping yang valid.

**AC-37 — PB-13 tidak menyimpan progress**  
Given aktivitas belajar berlangsung, when progress/resume/completion diperbarui, then penyimpanan dilakukan PB-14 dan bukan tabel baru PB-13.

**AC-38 — Validasi server-side**  
Given pengguna mengubah state paket, saldo kredit, atau purchase flag di browser, when meminta full access, then backend mengabaikan klaim client dan memverifikasi entitlement ke PB-16/PB-20.

**AC-39 — Login diperlukan untuk hak akses personal**  
Given visitor belum login, when ia meminta full access atau redeem kredit, then sistem meminta login dan tidak membuat entitlement atas identitas anonim.

**AC-40 — Kegagalan layanan entitlement**  
Given PB-16/PB-20 tidak dapat diverifikasi, when pengguna meminta full access, then sistem fail-closed untuk konten penuh, mempertahankan opsi preview yang sah, dan menampilkan pesan gangguan tanpa mengurangi kredit.

**AC-41 — Disclaimer edukasi**  
Given materi Level 3 memuat analisis, skenario, atau contoh, when konten disajikan, then disclaimer menyatakan bahwa materi bersifat edukatif, bukan rekomendasi personal, dan tidak menjamin kinerja masa depan.

**AC-42 — Audit konfigurasi preview**  
Given pengguna dengan permission mengubah preview configuration atau status publikasi, when perubahan disimpan, then actor, waktu, nilai sebelum/sesudah, alasan, dan referensi unit dicatat melalui audit PB-30.

## 9. Business Rules

| ID | Aturan bisnis |
|---|---|
| BR-15 | Seluruh materi Level 3 berstatus berbayar; preview tidak otomatis memberi full access. |
| BR-16 | Materi Level 3 dapat dibeli satuan atau diakses melalui Premium; unit yang berhasil dibeli tetap tersedia di My Library sesuai kebijakan pembelian. |
| BR-17 | Plus memperoleh tiga kredit Level 3 per periode subscription dan kredit tidak rollover. |
| BR-18 | Premium memperoleh full access Level 1–3 dan fasilitas premium selama subscription aktif. |
| BR-27 | Subscription expired mengunci kembali akses yang berasal dari subscription; purchase satuan tetap mengikuti kebijakan pembelian. |
| BR-52 | Konten Level 3 harus ditinjau agar tidak berubah menjadi nasihat investasi atau aktivitas berizin. |
| BR-19 | Progress personal dan completion dikelola PB-14 serta persisten sesuai kebijakan PB-14. |
| L3-01–L3-12 | Baseline granularity unit, preview, prioritas akses, kredit, versioning, dan retensi entitlement ditetapkan pada Bagian 7. |

## 10. Definition of Done

- Satu User Story utama PB-13 telah diimplementasikan sesuai acceptance criteria.
- Katalog hanya menampilkan unit Level 3 published dan tersedia.
- Preview artikel/video dibatasi sesuai konfigurasi; asset full tidak dapat diakses tanpa entitlement.
- Matriks Free/Basic/Plus/Premium konsisten dengan PB-15/PB-20.
- Purchased entitlement diperiksa melalui PB-16; subscription dan kredit Plus melalui PB-20.
- Prioritas entitlement dan idempotent redeem diuji.
- Satu learning unit gabungan artikel/video tidak menimbulkan dua pembelian/kredit.
- Pending/failed/expired/canceled payment tidak membuka full content.
- Purchased item tetap dapat dibuka setelah subscription berakhir.
- Preview tidak menghasilkan progress/completion PB-14; full access mengirim event yang benar.
- Versi kurikulum, entitlement, dan progress tetap terhubung melalui canonical ID yang sama.
- Security test memastikan tidak ada client-side bypass, direct asset access, atau answer-key leakage.
- Disclaimer dan review content sesuai BR-52.
- Semua perubahan konfigurasi preview dan publish memiliki audit PB-30.
- Unit/integration test untuk Free, Basic, Plus, Premium, purchased, expired, dan service failure lulus.

## 11. Referensi dan Traceability

- PRD OrcaPedia v1.0 §5.4 Level 3 — Advanced.
- PRD OrcaPedia v1.0 §5.5 Subscription Packages.
- PRD OrcaPedia v1.0 §6 PB-13, PB-15, PB-16, PB-20.
- PRD OrcaPedia v1.0 BR-15, BR-16, BR-17, BR-18, BR-27, BR-52.
- PB-11 DT-11 — canonical `learning_units`, `learning_unit_versions`, dan `learning_unit_version_contents`.
- PB-14 US/UF/DT-14 — progress, completion, assessment, event contract, dan version-specific progress.
- PB-15 — package/benefit definitions (dependency).
- PB-16 — one-time content purchase dan My Library (dependency).
- PB-20 — subscription lifecycle, Premium entitlement, dan Plus credit period (dependency).
- PB-30 — RBAC, audit, privacy, dan compliance review.
