# US-16: Premium Content Purchase

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-16 |
| ID Product Backlog | PB-16 |
| Nama fitur | Premium Content Purchase |
| Urutan prioritas | 17 |
| Prioritas | Should |
| Fase rekomendasi | Phase 2 |
| Aktor utama | Pengguna OrcaPedia dengan paket Basic aktif yang ingin memiliki materi Level 3 secara satuan |
| Aktor pendukung | Content/Offer Manager, reviewer, PB-03 Authentication, PB-11 Canonical Learning Unit, PB-13 Advanced Learning & Access Gate, PB-15 Subscription Package Management, PB-17 Checkout & Order Management, PB-18 Payment Method Management, PB-19 Payment Processing & Verification, PB-20 Subscription Lifecycle & Plus Credit, PB-30 RBAC/Audit/Compliance |
| Kebutuhan database | Perlu — 3 entitas baru untuk penawaran pembelian per learning unit, versi harga penawaran, dan entitlement hasil pembelian terverifikasi; My Library dibentuk sebagai read model dari entitlement, bukan tabel duplikat |
| Sumber utama | PRD OrcaPedia v1.0 §1.4, §3.2, §4.2, §5.4, §5.5, §5.9, §6 PB-13/PB-15–PB-20, §7.3–§7.5, §8 NFR, §9.1; BR-15–BR-18, BR-27–BR-35; PB-11 DT-11, PB-13 US/UF/DT-13, PB-14 DT-14, PB-15 US/UF/DT-15, PB-17–PB-20 (kontrak dependensi), PB-30 DT-30 |

## 2. User Story

**Sebagai pengguna OrcaPedia dengan paket Basic aktif, saya ingin membeli materi Level 3 secara satuan dan mengaksesnya kembali melalui My Library, agar saya dapat mempelajari materi Advanced tanpa harus bergantung pada masa aktif subscription.**

## 3. Deskripsi Fitur

PB-16 menyediakan mekanisme pembelian satuan untuk materi Level 3 (Advanced Learning) dan mempertahankan hak akses konten yang berhasil dibeli pada My Library. Satu item yang dijual adalah satu canonical `learning_unit_id` milik PB-11, bukan satu artikel, satu video, atau satu media mapping. Dengan demikian, apabila satu learning unit dikonfigurasi memiliki artikel dan video sebagai komponen materi yang saling melengkapi, satu kali pembelian memberikan akses penuh terhadap seluruh komponen yang termasuk pada learning unit tersebut. Pembelian tidak boleh dihitung dua kali berdasarkan jumlah media.

Harga awal yang digunakan sebagai baseline adalah **Rp5.000 per learning unit**, sesuai asumsi produk pada PRD §9.1. Harga tersebut merupakan harga awal yang masih dapat diuji dan diubah melalui versi offer baru. Harga yang ditampilkan harus berasal dari penawaran aktif PB-16, sedangkan harga final dan snapshot item pada order ditetapkan serta disimpan oleh PB-17. Perubahan harga tidak boleh mengubah nominal order yang sudah dibuat.

PB-16 mengelola master offer untuk setiap learning unit yang layak dijual, versi harga dan masa efektif offer, entitlement pembelian satuan, serta tampilan My Library yang dibentuk dari histori entitlement dan statusnya. Offer hanya dapat dipublikasikan apabila unit Level 3 tersedia, berstatus published, dan dapat diakses melalui kontrak PB-11/PB-13. Pengelolaan offer menggunakan otorisasi dan audit PB-30.

Pembelian membutuhkan akun yang sudah login. Pengunjung dapat melihat preview sesuai PB-13, tetapi harus login sebelum membuat order. Setelah pengguna memilih **Beli satuan**, PB-16 melakukan preflight: memvalidasi unit dan offer aktif, mengecek apakah pengguna sudah memiliki entitlement pembelian, membaca benefit paket dari PB-15, serta meminta status subscription/kredit dari PB-20 bila diperlukan. Hak Level 3 mengikuti matriks paket PB-15: Free hanya memperoleh preview; Basic aktif dapat membeli satuan; Plus memperoleh tiga kredit Level 3 per periode melalui PB-20; Premium aktif memperoleh full access. Karena itu, purchase offer hanya dapat ditransaksikan oleh pengguna Basic aktif. Pengguna Plus harus secara eksplisit memilih redeem satu kredit melalui PB-20 dan tidak membuat order satuan melalui PB-16. Pengguna Premium tidak ditagih ulang selama entitlement Premium aktif.

PB-16 **tidak membuat order, checkout, invoice, metode pembayaran, instruksi pembayaran, atau pemrosesan pembayaran sendiri**. PB-17 memiliki order dan checkout; PB-18 mengelola metode pembayaran aktif; PB-19 memproses dan memverifikasi pembayaran. PB-16 hanya membuat purchase intent terstruktur dan meneruskan referensi unit/offer ke PB-17. Entitlement pembelian baru diaktifkan setelah PB-19 mengirimkan konfirmasi pembayaran berhasil yang valid dan PB-16 memvalidasi referensi order item, nominal, mata uang, identitas pengguna, offer version, serta idempotency key.

My Library merupakan tampilan/read model atas histori purchased entitlement pengguna. Entitlement berstatus `ACTIVE` ditampilkan sebagai materi yang dapat dibuka; entitlement `SUSPENDED` atau `REVOKED` tetap dapat ditampilkan pada histori dengan status yang jelas, tetapi tidak memberikan full access. Tidak dibuat tabel `my_library_items` terpisah karena hal tersebut akan menduplikasi ownership. Purchased entitlement melekat pada stable `learning_unit_id`, tidak kedaluwarsa hanya karena subscription berakhir, dan dapat membuka versi published terbaru dari unit yang sama sesuai kontrak PB-13. Progress terhadap versi baru tetap dikelola PB-14. Apabila konten ditarik karena alasan compliance, keamanan, atau ketersediaan media, record kepemilikan tidak dihapus; akses media dapat ditahan dan My Library menampilkan status ketersediaan beserta informasi tindak lanjut.

Pembelian satuan merupakan pembayaran layanan edukasi OrcaPedia dan harus dipisahkan dari pembayaran pembelian unit penyertaan reksa dana sesuai BR-28. OrcaPedia tidak menerima dana investasi, tidak membuka RDN, dan tidak menjalankan subscription/redemption reksa dana. Refund, dispute, chargeback, serta verifikasi reversal pembayaran tetap dimiliki PB-17/PB-19 sesuai kebijakan layanan; PB-16 hanya memperbarui status entitlement berdasarkan event reversal/refund yang telah diverifikasi.

## 4. Ruang Lingkup Fitur

### 4.1. Termasuk (In Scope)

1. Menyediakan penawaran pembelian satuan untuk canonical learning unit Level 3 yang published dan dinyatakan layak dijual.
2. Menggunakan satu `learning_unit_id` sebagai satu item penjualan, walaupun unit memiliki beberapa artikel/video.
3. Menyediakan harga awal Rp5.000 per learning unit sebagai baseline konfigurasi, dengan mata uang IDR.
4. Menyediakan versi harga, tanggal efektif, status, dan ketentuan offer agar perubahan harga dapat ditelusuri.
5. Menyediakan katalog/detail harga satuan yang dibaca oleh PB-13 dan ditampilkan kepada pengguna sebelum checkout.
6. Memvalidasi login sebelum pengguna membuat purchase intent.
7. Memeriksa status unit, versi published, offer, dan ownership pembelian sebelum memulai pembelian.
8. Memeriksa benefit Premium/Plus melalui PB-20 dan benefit paket melalui PB-15 agar pengguna tidak ditagih untuk akses yang sudah termasuk pada benefit aktif tanpa informasi yang jelas.
9. Memastikan pengguna Plus menggunakan kredit melalui PB-20, bukan membuat pembelian satuan; pengguna Free hanya memperoleh preview; pengguna Premium memperoleh akses paket selama aktif.
10. Membuat purchase intent dan menyerahkan order creation/checkout kepada PB-17.
11. Menerima event pembayaran berhasil yang telah diverifikasi PB-19 dan mengaktifkan entitlement satuan secara idempotent.
12. Menyimpan entitlement yang menghubungkan user, stable learning unit, offer version, dan referensi order/payment terverifikasi.
13. Mencegah entitlement ganda dan pembelian ulang untuk unit yang sudah dimiliki secara aktif.
14. Menyediakan My Library berdasarkan purchased entitlement dan statusnya, dengan detail unit, tanggal pembelian, harga/receipt reference, status ketersediaan, serta CTA membuka materi hanya untuk entitlement aktif.
15. Mempertahankan purchased entitlement setelah subscription pengguna berakhir.
16. Mempertahankan ownership pada stable `learning_unit_id` ketika versi kurikulum diperbarui, sementara progress versi terbaru tetap dikelola PB-14.
17. Menyediakan status penahanan/pencabutan entitlement apabila terdapat event refund/reversal yang sah atau tindakan compliance yang terotorisasi.
18. Menyediakan admin workflow untuk membuat, meninjau, memublikasikan, menjadwalkan, menjeda, dan menghentikan offer melalui RBAC PB-30.
19. Mencatat perubahan offer dan peristiwa entitlement penting melalui audit PB-30 tanpa menyimpan secret pembayaran.
20. Menyediakan kontrak data/API untuk PB-13 agar status purchased ownership dapat diperiksa server-side.

### 4.2. Tidak Termasuk (Out of Scope)

1. Membuat atau mengelola canonical learning unit, kurikulum, materi, artikel, video, media mapping, atau preview — PB-09/PB-10/PB-11/PB-13.
2. Menyimpan progress membaca, durasi video, completion, resume position, kuis, assessment, atau nilai — PB-14.
3. Mengelola subscription, Premium entitlement, Plus credit grant/balance/ledger, atau redeem kredit — PB-20.
4. Mengelola katalog dan benefit paket Free/Basic/Plus/Premium — PB-15.
5. Membuat order, order item, invoice, checkout session, order summary, atau status order — PB-17.
6. Menentukan dan mengelola metode pembayaran aktif — PB-18.
7. Mengintegrasikan payment gateway, menerima raw webhook provider, melakukan settlement, atau memverifikasi pembayaran — PB-19.
8. Mengelola proses refund/dispute/chargeback dan instruksi refund kepada payment provider — PB-17/PB-19 sesuai kontrak; PB-16 hanya menerima event reversal yang terverifikasi untuk memperbarui entitlement.
9. Membuat tabel terpisah `my_library_items` yang menduplikasi purchased ownership.
10. Menjual konten Level 1 atau Level 2.
11. Menjual per media (artikel dan video) jika keduanya merupakan satu canonical learning unit.
12. Bundle, voucher, promo code, gift purchase, transfer kepemilikan, atau family sharing pada baseline MVP.
13. Auto-renewal atau recurring billing untuk pembelian satuan.
14. Menyimpan informasi kartu, password bank, PIN, OTP pembayaran, wallet credential, API secret, atau raw payment payload.
15. Menjual produk reksa dana atau menerima/menahan dana investasi pengguna.

## 5. Acceptance Criteria

### AC-01 — Hanya Learning Unit Level 3 yang Dapat Ditawarkan
**Given** sebuah learning unit terdaftar pada PB-11, **When** PB-16 membuat offer, **Then** sistem hanya menerima unit dengan klasifikasi `LEVEL_3` dan tidak menawarkan Level 1 atau Level 2.

### AC-02 — Unit Harus Published dan Tersedia
**Given** sebuah learning unit Level 3 berstatus draft, unpublished, retired, atau ditahan, **When** offer akan dipublikasikan, **Then** sistem menolak publikasi sampai unit tersedia dan memenuhi ketentuan PB-13.

### AC-03 — Satu Unit Menjadi Satu Item Pembelian
**Given** learning unit memiliki artikel dan video, **When** pengguna membeli unit tersebut, **Then** sistem membuat satu purchase intent untuk satu `learning_unit_id` dan tidak membuat biaya terpisah per media.

### AC-04 — Harga Awal Sesuai Baseline PRD
**Given** offer awal dipublikasikan tanpa perubahan harga, **When** pengguna melihat harga, **Then** sistem menampilkan Rp5.000 per learning unit dalam IDR.

### AC-05 — Harga Berasal dari Offer Aktif
**Given** satu learning unit memiliki beberapa versi offer, **When** harga ditampilkan, **Then** sistem hanya menggunakan versi offer `PUBLISHED` yang berada dalam rentang effective date.

### AC-06 — Harga Tidak Dapat Diubah dari Client
**Given** pengguna melihat halaman pembelian, **When** client mengirim nominal berbeda dari offer server, **Then** server mengabaikan nominal client dan menggunakan harga versi offer yang valid.

### AC-07 — Offer Version Immutable
**Given** offer version telah dipublikasikan, **When** admin ingin mengubah harga/terms/tanggal efektif, **Then** sistem membuat versi baru dan tidak mengubah versi published secara in-place.

### AC-08 — Visitor Harus Login
**Given** visitor belum memiliki sesi terautentikasi, **When** ia memilih Beli satuan, **Then** sistem mengarahkan ke PB-03 Login/Register dan kembali ke learning unit yang dipilih setelah autentikasi berhasil.

### AC-09 — Pengguna Sudah Memiliki Unit
**Given** pengguna memiliki purchased entitlement aktif untuk `learning_unit_id` yang sama, **When** ia membuka detail pembelian, **Then** sistem tidak membuat order baru dan menyediakan CTA Buka dari My Library.

### AC-10 — Premium Aktif Mendapat Akses Paket
**Given** pengguna memiliki Premium entitlement aktif, **When** ia membuka learning unit Level 3, **Then** sistem menandai unit sebagai termasuk benefit Premium dan tidak menawarkan pembelian satuan yang menimbulkan tagihan ganda selama entitlement Premium aktif.

### AC-11 — Plus Menggunakan Kredit Level 3
**Given** pengguna Plus memiliki kredit Level 3 yang tersedia, **When** ia memilih membuka unit Level 3 yang belum dimiliki, **Then** sistem meminta konfirmasi penggunaan satu kredit dan meneruskan redeem atomik ke PB-20; sistem tidak membuat order pembelian satuan.

### AC-12 — Redeem Kredit Bukan Purchase Satuan
**Given** pengguna Plus memilih menggunakan kredit, **When** PB-20 mengonfirmasi redeem berhasil, **Then** sistem memberikan akses berdasarkan entitlement subscription tanpa membuat order pembelian satuan atau purchased ownership My Library.

### AC-13 — Plus Tanpa Kredit Tidak Dapat Membeli Satuan
**Given** pengguna Plus tidak memiliki kredit yang tersedia pada periode berjalan, **When** ia membuka unit Level 3 yang belum dimiliki, **Then** sistem tidak membuat purchase intent satuan dan menampilkan informasi menunggu reset periode atau opsi upgrade Premium sesuai benefit yang berlaku.

### AC-14 — Basic Dapat Membeli Satuan
**Given** pengguna Basic aktif tidak memiliki purchased entitlement pada unit tersebut, **When** ia memilih Beli satuan, **Then** sistem meneruskan purchase intent ke PB-17 dengan offer version aktif.

### AC-15 — Free Hanya Memperoleh Preview
**Given** pengguna Free telah login dan tidak memiliki purchased entitlement, **When** ia membuka unit Level 3, **Then** sistem hanya memberikan preview sesuai konfigurasi PB-13 dan menampilkan informasi upgrade ke Basic/Plus/Premium; purchase intent satuan tidak dibuat.

### AC-16 — Offer Tidak Aktif Tidak Dapat Dibeli
**Given** offer berstatus draft, in review, rejected, paused, retired, atau belum efektif, **When** pengguna meminta pembelian, **Then** sistem menolak purchase intent dan tidak membuat order.

### AC-17 — Unit Tidak Available Tidak Dapat Dibeli
**Given** learning unit ditarik atau ditahan oleh PB-11/PB-13 karena compliance/keamanan, **When** pengguna meminta pembelian, **Then** sistem tidak membuat order baru dan menampilkan alasan/status yang layak disampaikan.

### AC-18 — Purchase Intent Diteruskan ke PB-17
**Given** pengguna Basic aktif, unit dan offer valid serta belum dimiliki, **When** pengguna mengonfirmasi pembelian, **Then** PB-16 meneruskan `user_id`, `learning_unit_id`, `offer_version_id`, dan request idempotency ke PB-17 untuk membuat order.

### AC-19 — Order Snapshot Memakai Offer Version
**Given** purchase intent diterima PB-17, **When** order item dibuat, **Then** PB-17 menyimpan referensi offer version dan snapshot harga, nama unit, currency, serta terms transaksi pada saat order dibuat.

### AC-20 — Satu Purchase Intent MVP Satu Unit
**Given** pengguna memilih satu learning unit, **When** PB-16 membuat purchase intent pada baseline MVP, **Then** satu order item content purchase hanya mewakili satu canonical `learning_unit_id`; bundle multi-unit tidak termasuk scope.

### AC-21 — PB-17 Memiliki Checkout
**Given** PB-17 telah menerima purchase intent, **When** pengguna melanjutkan transaksi, **Then** checkout, order summary, order status, dan invoice dikelola PB-17, bukan PB-16.

### AC-22 — PB-18 Menentukan Metode Pembayaran
**Given** pengguna berada pada checkout, **When** memilih cara bayar, **Then** metode pembayaran yang ditampilkan berasal dari metode aktif PB-18 dan tidak dibuat oleh PB-16.

### AC-23 — PB-19 Memverifikasi Pembayaran
**Given** transaksi telah dibayar melalui provider, **When** callback/webhook diterima, **Then** hanya PB-19 yang melakukan verifikasi server-side terhadap transaksi dan mengirim event hasil terverifikasi.

### AC-24 — Pending Tidak Memberikan Ownership
**Given** order content purchase berstatus Pending, **When** pengguna meminta full access, **Then** PB-16 belum mengaktifkan entitlement dan PB-13 tetap mengunci full content.

### AC-25 — Failed/Expired/Canceled Tidak Memberikan Ownership
**Given** order berstatus Failed, Expired, atau Canceled, **When** PB-16 menerima status final tersebut dari PB-17/PB-19, **Then** tidak ada purchased entitlement aktif yang diterbitkan.

### AC-26 — Nominal dan Currency Harus Cocok
**Given** event payment success diterima, **When** PB-16 memvalidasi event terhadap order item, **Then** `order_item_id`, `user_id`, `learning_unit_id`, amount, currency, serta payment reference harus cocok sebelum entitlement dibuat.

### AC-27 — Entitlement Hanya Aktif Setelah Payment Terverifikasi
**Given** PB-19 mengirim event pembayaran Success yang valid, **When** PB-16 memproses event, **Then** PB-16 membuat entitlement aktif untuk user dan learning unit terkait.

### AC-28 — Idempotent Payment Event
**Given** PB-19 mengirim event success yang sama lebih dari satu kali, **When** PB-16 memproses pengulangan event, **Then** satu order item hanya menghasilkan satu purchased entitlement.

### AC-29 — Tidak Ada Aktivasi Berdasarkan Client Callback
**Given** client mengirim parameter `paymentSuccess`, `isPaid`, atau `hasPurchased`, **When** PB-16 menerima permintaan akses, **Then** sistem mengabaikan klaim client dan hanya menerima status server-side yang telah diverifikasi.

### AC-30 — Duplicate Purchase Dicegah
**Given** pengguna sudah memiliki entitlement aktif untuk learning unit tersebut, **When** ia mencoba membuat purchase intent baru atau dua request terjadi bersamaan, **Then** sistem menolak pembelian kedua dan tetap mempertahankan satu ownership aktif.

### AC-31 — My Library Menampilkan Purchased Ownership dan Statusnya
**Given** pengguna login membuka My Library, **When** data library dimuat, **Then** sistem menampilkan histori learning unit Level 3 yang pernah dibeli beserta status entitlement; hanya status `ACTIVE` yang menyediakan CTA full access, sedangkan `SUSPENDED`/`REVOKED` ditampilkan sebagai histori tanpa akses penuh. Akses dari Premium atau kredit Plus tidak ditampilkan sebagai pembelian permanen.

### AC-32 — My Library Persisten Setelah Subscription Berakhir
**Given** pengguna membeli unit secara satuan dan kemudian subscription-nya berakhir, **When** ia membuka My Library, **Then** purchased entitlement tetap aktif dan unit tetap dapat dibuka selama konten tersedia.

### AC-33 — My Library Lintas Perangkat
**Given** pengguna login dengan akun yang sama dari perangkat lain, **When** membuka My Library, **Then** purchased ownership yang sama ditampilkan karena data tersimpan pada akun, bukan hanya localStorage browser.

### AC-34 — Purchase Mengikuti Stable Learning Unit
**Given** learning unit yang telah dibeli memiliki versi kurikulum baru, **When** pengguna membuka unit melalui My Library, **Then** purchased entitlement tetap mengacu pada stable `learning_unit_id` dan dapat membuka versi published terbaru sesuai ketersediaan PB-13.

### AC-35 — Progress Versi Baru Tetap Milik PB-14
**Given** pengguna membuka versi baru unit yang telah dibeli, **When** membaca/menonton materi, **Then** event progress dikirim ke PB-14 dengan `learning_unit_version_id` terbaru dan tidak ditulis dalam tabel purchase PB-16.

### AC-36 — Konten Ditarik Tidak Menghapus Ownership
**Given** unit yang telah dibeli ditahan karena compliance/keamanan atau sumber media tidak tersedia, **When** My Library dimuat, **Then** record purchase tetap dipertahankan dan status konten ditampilkan sebagai tidak tersedia/akses ditahan; full content tidak dikirim.

### AC-37 — Refund/Reversal Terverifikasi Memengaruhi Entitlement
**Given** PB-19/PB-17 mengirim event refund/reversal yang sah dan dapat ditelusuri, **When** PB-16 memproses event tersebut, **Then** entitlement terkait dapat disuspend/revoke sesuai hasil verifikasi dan kebijakan refund, tanpa menghapus histori pembelian.

### AC-38 — Offer Dikelola dengan RBAC
**Given** petugas membuka modul pengelolaan offer, **When** melakukan create/update/approve/publish/pause/retire, **Then** PB-30 memeriksa permission petugas sebelum operasi dijalankan.

### AC-39 — Maker-Checker untuk Publikasi Offer
**Given** petugas membuat atau mengubah harga offer, **When** versi baru akan dipublikasikan, **Then** reviewer berwenang yang berbeda dari pembuat memberikan approval sesuai kebijakan PB-30.

### AC-40 — Audit Perubahan Offer
**Given** offer/harga/status berubah atau entitlement penting diaktifkan/dicabut, **When** perubahan tersimpan, **Then** event audit relevan dikirim ke PB-30 tanpa password, payment credential, raw webhook, atau secret.

### AC-41 — Detail Harga dan Ketentuan Jelas
**Given** pengguna akan membuat order, **When** purchase confirmation ditampilkan, **Then** harga total, mata uang, nama learning unit, sifat pembelian satuan, hak akses, dan ketentuan My Library dijelaskan sebelum diteruskan ke PB-17.

### AC-42 — Tidak Ada Biaya Tersembunyi
**Given** biaya tambahan berlaku pada order, **When** PB-17 menyusun order summary, **Then** seluruh biaya yang harus dibayar ditampilkan sebelum pengguna menyetujui transaksi; PB-16 tidak menambahkan biaya di luar offer snapshot.

### AC-43 — Pembayaran Layanan Terpisah dari Investasi
**Given** pengguna membeli materi Advanced, **When** sistem menampilkan metode/informasi pembayaran, **Then** transaksi dijelaskan sebagai pembayaran layanan edukasi OrcaPedia, bukan pembayaran pembelian unit penyertaan reksa dana.

### AC-44 — Fail-Closed Saat Owner Service Tidak Tersedia
**Given** PB-11/PB-13/PB-17/PB-19 tidak dapat diverifikasi, **When** purchase intent atau entitlement check diminta, **Then** PB-16 tidak mengarang status, tidak membuat akses penuh, dan menampilkan pesan gangguan yang dapat dicoba kembali.

### AC-45 — Histori Purchase Tidak Dihapus Fisik
**Given** entitlement pernah aktif atau dicabut, **When** histori transaksi/purchase ditelusuri, **Then** record ownership dan referensi order tetap tersedia sesuai retention policy; perubahan status dilakukan secara tercatat, bukan menghapus histori.

### AC-46 — Pembelian Satuan Khusus Basic Aktif
**Given** pengguna membuka learning unit Level 3, **When** sistem memeriksa paket dan entitlement, **Then** purchase intent satuan hanya dapat dibuat jika pengguna memiliki paket Basic dengan subscription aktif; Free hanya menerima preview, Plus diarahkan ke redeem kredit PB-20, dan Premium menerima full access melalui subscription tanpa order satuan.

## 6. Business Rules

| Kode | Aturan bisnis |
|---|---|
| PB16-BR-01 | Hanya canonical learning unit dengan klasifikasi `LEVEL_3` yang boleh dijual satuan. |
| PB16-BR-02 | Satu item pembelian adalah satu stable `learning_unit_id`, bukan satu artikel/video. |
| PB16-BR-03 | Harga awal adalah Rp5.000 per learning unit dalam IDR sesuai asumsi PRD; harga dapat berubah melalui offer version baru. |
| PB16-BR-04 | Offer hanya dapat dibeli jika published dan berada dalam rentang effective date. |
| PB16-BR-05 | Harga dan status offer berasal dari server; client tidak dapat menentukan harga atau status kepemilikan. |
| PB16-BR-06 | Pembelian memerlukan user terautentikasi. Visitor hanya dapat melihat preview sesuai PB-13. |
| PB16-BR-07 | Purchased entitlement hanya aktif setelah payment success diverifikasi PB-19 dan direkonsiliasi dengan order item PB-17. |
| PB16-BR-08 | Pembelian satuan yang berhasil tetap menjadi ownership pengguna dan tersedia di My Library setelah subscription berakhir. |
| PB16-BR-09 | Purchase entitlement mengikuti stable `learning_unit_id`; versi published baru pada unit yang sama ikut terbuka sesuai kebijakan PB-13. |
| PB16-BR-10 | Satu unit yang terdiri atas beberapa media hanya memerlukan satu purchase; tidak ada charge per media mapping. |
| PB16-BR-11 | My Library merupakan read model dari purchased entitlement PB-16 dan tidak dibuat sebagai ownership table terpisah. |
| PB16-BR-12 | Premium aktif sudah memiliki akses Level 3 melalui PB-20; pembelian satuan untuk akses yang sama tidak ditawarkan selama Premium aktif. |
| PB16-BR-13 | Pengguna Plus hanya memperoleh akses Level 3 melalui redeem kredit PB-20; jalur pembelian satuan PB-16 tidak tersedia untuk paket Plus. |
| PB16-BR-14 | Pembelian satuan hanya tersedia bagi pengguna Basic dengan subscription aktif. Free hanya mendapat preview; Plus menggunakan 3 kredit per periode melalui PB-20; Premium mendapat full access selama subscription aktif. |
| PB16-BR-15 | Order/checkout adalah milik PB-17, metode pembayaran milik PB-18, dan payment verification milik PB-19. |
| PB16-BR-16 | Status Pending/Failed/Expired/Canceled tidak memberikan purchased entitlement. |
| PB16-BR-17 | Payment event processing dan entitlement activation harus idempotent. |
| PB16-BR-18 | Entitlement aktif untuk user dan learning unit yang sama tidak boleh diduplikasi. |
| PB16-BR-19 | Refund/reversal hanya mengubah entitlement setelah event valid dari PB-17/PB-19; proses refund/payment tetap dimiliki modul tersebut. |
| PB16-BR-20 | Konten yang ditarik dapat menahan akses tanpa menghapus record ownership; penanganan pengguna mengikuti kebijakan support/compliance. |
| PB16-BR-21 | Offer version published bersifat immutable; perubahan harga/terms dibuat sebagai versi baru. |
| PB16-BR-22 | Seluruh pembelian konten adalah pembayaran layanan OrcaPedia, terpisah dari pembayaran investasi reksa dana. |

## 7. Dependensi dan Kontrak Antarmodul

| Modul | Data/kontrak yang digunakan PB-16 | Ownership yang tidak boleh diduplikasi |
|---|---|---|
| PB-02 | `users.id`, identitas akun | Data pengguna dan credential |
| PB-03 | Session/authentication result | Session, token, authentication lifecycle |
| PB-11 | `learning_units.id`, level, status, versi kurikulum | Canonical learning unit dan curriculum |
| PB-13 | Published availability, access gate, content availability | Konten Level 3, preview, delivery dan access orchestration |
| PB-15 | Benefit package, harga paket, Level 3 purchase separately | Master paket dan benefit subscription |
| PB-17 | Order ID, order item ID, immutable item price snapshot, checkout state | Order, invoice, order state, checkout |
| PB-18 | Active payment method reference | Payment method catalog/configuration |
| PB-19 | Verified payment event, provider payment reference, verified amount/currency | Raw gateway callback, payment verification, settlement |
| PB-20 | Premium active flag, Plus credit availability/period/redeem | Subscription lifecycle, Premium entitlement, Plus credit ledger |
| PB-14 | `learning_unit_id`, `learning_unit_version_id` for progress | Progress, resume, completion, quiz, assessment |
| PB-30 | RBAC permission and audit events | Admin roles, permissions, audit log |

### 7.1. Urutan Pemeriksaan Akses sebelum Purchase

1. PB-13 meminta status purchased ownership PB-16 untuk `user_id + learning_unit_id`.
2. Jika ownership aktif, full access diberikan dan pembelian baru ditolak.
3. Jika tidak ada ownership, PB-13/PB-20 memeriksa Premium aktif.
4. Jika Premium aktif, akses Level 3 termasuk benefit; purchase CTA satuan dinonaktifkan untuk unit tersebut selama masa Premium.
5. Jika pengguna Plus memiliki kredit tersedia, sistem menawarkan **Gunakan 1 Kredit Plus** melalui PB-20; opsi pembelian satuan tidak ditampilkan. Jika kredit habis, pengguna menunggu reset periode atau melihat opsi upgrade ke Premium.
6. Jika pengguna Free, sistem hanya memberikan preview sesuai PB-13 dan menampilkan paket upgrade; tidak ada purchase intent. Hanya pengguna Basic dengan subscription aktif yang dapat melanjutkan pembelian satuan melalui PB-16/PB-17.
7. PB-13 tetap mengunci full content sampai purchased entitlement aktif atau sumber akses lain yang sah dikonfirmasi.

### 7.2. Kontrak Purchase Intent PB-16 ke PB-17

PB-16 mengirim payload konseptual berikut melalui service-to-service contract; nama endpoint dan format final mengikuti API standard proyek.

```json
{
  "userId": "<authenticated-user-id>",
  "itemType": "LEVEL_3_LEARNING_UNIT",
  "learningUnitId": "<canonical-learning-unit-id>",
  "purchaseOfferVersionId": "<published-offer-version-id>",
  "idempotencyKey": "<unique-request-id>"
}
```

PB-17 mengambil harga server-side dari `purchaseOfferVersionId`, membuat order dan satu order item, serta menyimpan snapshot nama unit, harga, currency, dan versi offer. Client tidak mengirim harga sebagai nilai otoritatif. PB-16 tidak membuat `orders`, `order_items`, invoice, ataupun payment table.

### 7.3. Kontrak Verified Payment Event PB-19 ke PB-16

Event konseptual minimum:

```json
{
  "eventId": "<verified-payment-event-id>",
  "eventType": "CONTENT_PURCHASE_PAYMENT_SUCCEEDED",
  "orderId": "<pb17-order-id>",
  "orderItemId": "<pb17-order-item-id>",
  "userId": "<user-id>",
  "learningUnitId": "<canonical-learning-unit-id>",
  "purchaseOfferVersionId": "<offer-version-id>",
  "verifiedAmount": 5000,
  "currency": "IDR",
  "paymentReference": "<provider-reference>",
  "verifiedAt": "<server-timestamp>"
}
```

PB-16 hanya memproses event dari kanal service-to-service tepercaya. PB-19 adalah sumber kebenaran status pembayaran; PB-16 tetap merekonsiliasi seluruh referensi item sebelum mengaktifkan entitlement.

### 7.4. Kontrak My Library

My Library membaca histori `user_learning_unit_purchases` dengan status `ACTIVE`, `SUSPENDED`, atau `REVOKED`, lalu menggabungkan metadata canonical unit dari PB-11 dan availability/current published version dari PB-13. Hanya record `ACTIVE` yang memberi CTA full access; status lain tetap terlihat sebagai histori tanpa akses. Harga/receipt dan status order bila diperlukan dibaca melalui referensi PB-17, bukan disimpan ulang sebagai order snapshot pada PB-16. Data subscription access atau Plus credit access tidak dicatat sebagai permanent purchased item.

## 8. Asumsi dan Keputusan Baseline Implementasi

1. Harga awal single purchase Rp5.000 per canonical learning unit; konfigurasi dapat berubah melalui versioning offer.
2. Purchase unit membutuhkan login. Tidak ada pembelian anonim/guest checkout pada MVP.
3. Satu purchase intent MVP berisi satu learning unit. Cart/bundle multi-unit ditunda.
4. Satu offer aktif per learning unit pada satu waktu. Promo, voucher, dan dynamic pricing tidak termasuk baseline.
5. Pembelian satuan hanya dapat dilakukan oleh pengguna Basic dengan subscription aktif. Free hanya dapat melihat preview; Plus menggunakan kredit Level 3 melalui PB-20 (3 kredit per periode tanpa rollover); Premium mendapatkan full access selama subscription aktif.
6. Purchased ownership tidak memiliki expiry subscription. Akses media tetap bergantung pada konten yang published/available serta kebijakan compliance dan media provider.
7. Jika unit memiliki versi published baru, ownership tetap melekat pada `learning_unit_id` dan dapat membuka versi terbaru. Progress version-specific tetap milik PB-14.
8. Harga yang disimpan pada purchase offer version bersifat integer rupiah penuh; harga final dan snapshot yang ditagihkan disimpan PB-17.
9. Refund tidak diotomatisasi oleh PB-16. Event refund/reversal terverifikasi dari PB-17/PB-19 dapat memicu suspension/revocation entitlement sesuai kebijakan yang disetujui.
10. Nama tabel order/payment PB-17–PB-19 dapat berbeda dari kontrak konseptual; FK dan event schema final harus dipetakan ketika DT PB-17/PB-19 diselesaikan.

## 9. Non-Functional Requirements

### 9.1. Security

- Semua purchase intent memerlukan authentication dan authorization server-side.
- Offer price, `learning_unit_id`, offer status, ownership, dan entitlement tidak boleh dipercaya dari client state.
- Event pembayaran hanya diterima melalui kanal service-to-service yang terautentikasi dan ditandatangani/diotorisasi sesuai standar internal.
- Jangan simpan password, OTP, access token, card data, PIN, wallet secret, API key, raw webhook, atau payment credential.
- Admin offer management memakai RBAC PB-30; operasi perubahan harga menggunakan maker-checker.

### 9.2. Data Integrity & Reliability

- Unique constraint/idempotency menjamin order item hanya mengaktifkan satu entitlement.
- Pembuatan entitlement harus transaksional: validasi referensi + cek duplicate + insert entitlement + persist event processing state.
- Race condition dua purchase request untuk user/unit yang sama harus dicegah dengan lock/unique constraint.
- Event payment success yang datang ulang tidak boleh menghasilkan duplicate ownership.
- PB-16 fail-closed jika unit, offer, order, atau verified payment tidak dapat dikonfirmasi.
- My Library harus mencerminkan entitlement server-side dan konsisten lintas perangkat.

### 9.3. Privacy & Auditability

- My Library hanya mengembalikan data milik user yang terautentikasi.
- Audit log mencatat actor/service, entity, action, timestamp, correlation ID, dan alasan perubahan; tidak mencatat credential atau raw payment payload.
- Penghapusan atau pembatasan data mengikuti kebijakan retensi dan hak subjek data yang dikelola PB-30.
- Purchase history dan entitlement tidak dihapus fisik tanpa proses retention/legal basis; data personal diminimalkan.

### 9.4. Performance & Usability

- Harga, ketentuan, dan benefit harus terlihat sebelum redirect ke checkout.
- My Library perlu pagination dan urutan default newest purchase first.
- Respons My Library menggabungkan ownership dengan availability konten tanpa mengirim body artikel atau media asset.
- Purchase state menggunakan pesan Pending/Success/Failed yang sumber statusnya PB-17/PB-19; status Pending tidak menjanjikan akses.

## 10. Ringkasan Data yang Disimpan dan Tidak Disimpan

### 10.1. Disimpan PB-16

- Identitas offer per canonical learning unit.
- Riwayat versi harga dan terms offer.
- Purchased entitlement aktif atau riwayat entitlement yang disuspend/dicabut.
- Referensi order item/payment verification untuk audit dan idempotency.
- Status operasional offer dan waktu publikasi.

### 10.2. Tidak Disimpan PB-16

1. Isi artikel, video binary, subtitle, transcript, atau signed media URL — PB-09/PB-10.
2. Canonical learning unit/kurikulum — PB-11.
3. Progress, resume, completion, quiz, assessment — PB-14.
4. Subscription, Premium entitlement, Plus credit ledger — PB-20.
5. Order, order item, invoice, checkout, payment status ledger, payment method, provider webhook — PB-17/PB-18/PB-19.
6. Tabel `my_library_items` terpisah; My Library merupakan query/view atas purchased entitlement.
7. Informasi rahasia pembayaran dan investasi, saldo investasi, RDN, atau instruksi transaksi reksa dana.

## 11. Traceability dan Referensi

| Sumber | Penggunaan pada PB-16 |
|---|---|
| PRD §1.4 | One-time content purchase sebagai revenue stream dan konten yang dibeli ada di My Library. |
| PRD §5.4(C) | Semua Level 3 berbayar, preview, harga awal Rp5.000 per unit, Premium full access, Plus tiga kredit per periode. |
| PRD §5.5 | Basic pembelian satuan; kredit Plus; Premium; purchased content bertahan ketika subscription berakhir. |
| PRD §5.9 | Pembayaran layanan OrcaPedia dan verifikasi pembayaran dipisah dari investasi; payment flow. |
| PRD §6 PB-16 | Memproses pembelian satuan Level 3 dan hak akses My Library. |
| BR-15–BR-18 | Level 3 paid, one-time purchase/Premium, kredit Plus, full access Premium. |
| BR-27–BR-35 | Subscription expiry, pemisahan pembayaran, metode/status, server-side verification, idempotency, nominal/currency validation, riwayat. |
| PB-11 DT-11 | Canonical `learning_units` dan stable ID. |
| PB-13 DT-13 | Access gate, preview/full content delivery, stable unit entitlement, My Library contract. |
| PB-15 DT-15 | Benefit `PURCHASE_SEPARATELY` untuk Basic dan paket. |
| PB-17–PB-19 | Order, payment methods, payment verification (dependency/owner modules). |
| PB-20 | Premium entitlement dan Plus credit ledger (dependency/owner). |
| PB-30 DT-30 | RBAC, maker-checker, audit, compliance. |

---

**Akhir User Story US-16 — Premium Content Purchase**
