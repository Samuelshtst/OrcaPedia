# UF-16: Premium Content Purchase

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-16 |
| ID Product Backlog | PB-16 |
| Nama fitur | Premium Content Purchase |
| Urutan prioritas | 17 |
| Aktor utama | Pengguna OrcaPedia dengan paket Basic aktif yang membeli learning unit Level 3 |
| Aktor pendukung | Content/Offer Manager, reviewer, PB-03, PB-11, PB-13, PB-15, PB-17, PB-18, PB-19, PB-20, PB-30 |
| Trigger | Pengguna menekan CTA Beli satuan pada detail learning unit Level 3, atau petugas membuat/memperbarui offer harga |
| Output utama | Purchase entitlement aktif setelah verified payment, dan item tampil di My Library |
| Database | 3 entitas baru: `learning_unit_purchase_offers`, `learning_unit_purchase_offer_versions`, `user_learning_unit_purchases`; order/payment data tetap dimiliki PB-17–PB-19 |
| Dokumen terkait | US-16, DT-16, PRD §5.4(C), §5.5, §5.9, BR-15–BR-18, BR-27–BR-35; PB-11, PB-13, PB-15, PB-17–PB-20, PB-30 |

## 2. Tujuan User Flow

Menjelaskan alur pembelian satuan materi Level 3 berdasarkan canonical `learning_unit_id`, mulai dari validasi user dan unit, pemeriksaan hak akses, pengambilan harga offer aktif, purchase intent, handoff ke PB-17/PB-18/PB-19, verifikasi pembayaran, aktivasi purchased entitlement, hingga penyajian kembali di My Library. Flow juga mencakup pengelolaan offer harga oleh petugas berwenang.

PB-16 memiliki purchased ownership dan My Library. PB-17 mengelola order/checkout; PB-18 mengelola metode pembayaran; PB-19 melakukan payment verification. PB-20 mengelola subscription Premium dan Plus credit. PB-13 menjadi access gate konten Level 3; PB-11 menjadi pemilik canonical learning unit.

## 3. Aktor dan Tanggung Jawab

| Aktor/Sistem | Tanggung jawab |
|---|---|
| Pengguna | Memilih satu learning unit, melihat harga/terms, menyetujui pembelian, menyelesaikan checkout, dan membuka My Library. |
| PB-03 | Menyediakan sesi terautentikasi dan `user_id`. |
| PB-11 | Menyediakan canonical learning unit, level, status, versi, dan content mapping. |
| PB-13 | Menyajikan Level 3, preview, memeriksa ownership, dan membuka full content setelah entitlement sah. |
| PB-15 | Menyediakan benefit paket dan informasi purchase separately. |
| PB-16 | Mengelola offer/harga satuan, purchase preflight, purchase entitlement, dan My Library. |
| PB-17 | Membuat order/order item, snapshot nominal, checkout, invoice, dan status order. |
| PB-18 | Menampilkan metode pembayaran yang aktif. |
| PB-19 | Memproses dan memverifikasi pembayaran server-side; mengirim verified event ke PB-16. |
| PB-20 | Menyediakan Premium active status dan Plus credit balance/redeem. |
| PB-30 | Mengelola RBAC, maker-checker, audit, dan kontrol compliance. |

## 4. Preconditions

1. Pengguna memiliki akun dan sesi terautentikasi ketika akan membuat pembelian; visitor hanya dapat melihat preview sesuai kebijakan PB-13.
2. Pembelian satuan hanya dapat dilanjutkan oleh pengguna dengan paket Basic dan subscription berstatus aktif berdasarkan PB-20. Free hanya mendapat preview, Plus menggunakan kredit PB-20, dan Premium memiliki full access selama aktif.
3. Learning unit terdaftar pada PB-11, diklasifikasikan sebagai `LEVEL_3`, dan memiliki versi published yang tersedia.
4. PB-13 menyatakan unit dapat ditawarkan untuk pembelian satuan.
5. Tersedia offer version PB-16 berstatus `PUBLISHED` dan effective pada saat purchase intent dibuat.
6. Pengguna belum memiliki purchased entitlement aktif untuk `learning_unit_id` tersebut.
7. Sistem dapat memeriksa entitlement Premium/Plus melalui PB-20 dan benefit paket melalui PB-15.
8. PB-17, PB-18, dan PB-19 tersedia untuk menyelesaikan transaksi berbayar.
9. Pengguna telah membaca dan menyetujui harga, nama unit, sifat pembelian satuan, dan ketentuan My Library sebelum diteruskan ke checkout.

## 5. Trigger

- Pengguna membuka unit Level 3; PB-13 memeriksa entitlement dan menampilkan opsi sesuai paket.
- Pengguna Basic aktif menekan **Beli satuan** pada detail konten Level 3.
- Petugas berwenang memulai pembuatan/perubahan offer harga satu learning unit melalui admin console.
- PB-19 mengirim event payment success/reversal terverifikasi terkait order item content purchase.

## 6. Main Flow — Pemeriksaan Akses dan Pembelian Satuan hingga My Library

1. Pengguna membuka detail canonical learning unit Level 3 pada PB-13.
2. PB-13 memeriksa apakah pengguna memiliki sesi terautentikasi melalui PB-03. Visitor hanya memperoleh preview; jika meminta akses penuh atau transaksi, sistem meminta Login/Register melalui AF-01.
3. Untuk pengguna yang sudah login, PB-13 mengirim `user_id` dan `learning_unit_id` kepada service entitlement PB-16 untuk memeriksa purchased ownership.
4. PB-16 memeriksa ownership aktif untuk pasangan `user_id + learning_unit_id`.
5. Jika ownership `ACTIVE` ditemukan, PB-13 memberikan full access dan pengguna dapat membuka My Library (AF-02); alur pembelian tidak dilanjutkan.
6. Jika tidak ada purchased ownership, PB-13 meminta status subscription dan benefit melalui PB-20/PB-15.
7. Jika Premium aktif, PB-13 memberikan full access melalui entitlement Premium tanpa membuat order satuan (AF-03).
8. Jika paket Plus aktif, PB-13 meminta status kredit ke PB-20. Jika tersedia, pengguna dapat mengonfirmasi penggunaan satu kredit dan PB-20 melakukan redeem; jika tidak tersedia, sistem menampilkan reset periode/opsi upgrade Premium (AF-04). Tidak ada purchase intent PB-16 pada jalur Plus.
9. Jika paket Free, PB-13 hanya memberikan preview sesuai konfigurasi dan menampilkan paket upgrade. Tidak ada purchase intent PB-16 (AF-17).
10. Jika paket Basic aktif, PB-13 meminta purchase offer dari PB-16 untuk unit yang eligible.
11. PB-16 memvalidasi unit pada PB-11: canonical unit ada, `learning_level = LEVEL_3`, tersedia versi published, dan availability memperbolehkan pembelian.
12. PB-16 mengambil offer version `PUBLISHED` yang berada dalam rentang effective date dan mengembalikan nama unit, harga IDR, offer version, terms, serta status `purchaseAvailable`.
13. Pengguna Basic aktif menekan **Beli satuan** dan membaca ringkasan harga, ruang lingkup akses satu learning unit, ketentuan My Library, serta konfirmasi bahwa pembelian merupakan layanan edukasi OrcaPedia.
14. PB-16 melakukan ulang preflight ownership, status Basic aktif dari PB-20, package benefit PB-15, offer version, tanggal efektif, dan availability unit.
15. PB-16 membentuk purchase intent berisi `user_id`, `learning_unit_id`, `purchase_offer_version_id`, dan idempotency key.
16. PB-16 meneruskan purchase intent ke PB-17; PB-17 membuat order dan satu order item dengan snapshot nama unit, offer version, harga, currency, dan terms transaksi.
17. PB-17 menampilkan order summary dan menyediakan pilihan metode pembayaran melalui PB-18.
18. Pengguna memilih metode pembayaran aktif dari PB-18.
19. PB-17/PB-18 meneruskan transaksi kepada payment processing PB-19.
20. PB-19 memproses callback dan memverifikasi status, order reference, user reference, nominal, mata uang, serta signature/provider response secara server-side.
21. Jika pembayaran belum berhasil, PB-17 mempertahankan status Pending/Failed/Expired/Canceled dan PB-16 tidak memberikan entitlement (AF-05/EF-02).
22. Jika PB-19 memverifikasi pembayaran Success, PB-19 mengirim verified event kepada PB-16 (AF-06).
23. PB-16 memvalidasi event dan mencocokkan order item, user, learning unit, offer version, nominal, currency, dan payment reference.
24. PB-16 memeriksa idempotency dan memastikan tidak ada entitlement aktif ganda.
25. PB-16 membuat `user_learning_unit_purchases` dengan status `ACTIVE` melalui transaksi database atomik.
26. PB-16 mengirim konfirmasi entitlement aktif kepada PB-17 dan hasil fulfillment kepada PB-13.
27. PB-13 mengizinkan full content untuk `learning_unit_id` tersebut; konten artikel/video diambil dari PB-09/PB-10.
28. My Library menampilkan purchased ownership dari query histori PB-16; hanya status `ACTIVE` yang dapat dibuka, sementara `SUSPENDED`/`REVOKED` tetap tampak sebagai histori.
29. Pengguna membuka My Library dan memilih **Lanjutkan Belajar** untuk item aktif.
30. PB-13 menyajikan versi published yang tersedia; aktivitas belajar diteruskan ke PB-14. PB-16 tidak menyimpan progress.
31. Purchased entitlement tetap tersedia walaupun subscription berakhir, sesuai BR-16/BR-27.

## 7. Alternative Flow

### AF-01 — Visitor Belum Login

1. Visitor membuka konten Level 3 dan memilih opsi untuk memperoleh full access; tombol pembelian belum dapat dilanjutkan sebelum autentikasi dan pemeriksaan paket.
2. Sistem mendeteksi tidak ada sesi terautentikasi melalui PB-03.
3. Sistem menjelaskan bahwa pembelian memerlukan akun.
4. Visitor diarahkan ke Login/Register PB-03 dengan `return_to` ke learning unit yang dipilih.
5. Setelah autentikasi berhasil, sistem kembali ke detail unit.
6. Sistem mengulang pemeriksaan offer dan entitlement dari server; state client sebelum login tidak dipercaya.

### AF-02 — Unit Sudah Dimiliki

1. PB-16 menemukan purchased entitlement `ACTIVE` untuk user dan `learning_unit_id` yang sama.
2. Sistem tidak membuat purchase intent/order baru.
3. CTA berubah menjadi **Buka dari My Library**.
4. Pengguna diarahkan ke item pada My Library.
5. PB-13 memeriksa availability konten dan memberikan full access bila masih tersedia.

### AF-03 — Premium Aktif

1. Tidak ditemukan purchased ownership.
2. PB-20 menyatakan Premium subscription aktif.
3. PB-16 mengembalikan status `INCLUDED_IN_PREMIUM`.
4. Sistem tidak membuat order satuan atau menampilkan tagihan baru untuk unit tersebut selama Premium aktif.
5. PB-13 memberi full access berdasarkan Premium entitlement.
6. Jika Premium berakhir, PB-13 meminta pemeriksaan entitlement ulang; tanpa purchased ownership, akses kembali mengikuti status paket aktif/preview.

### AF-04 — Plus Menggunakan Kredit atau Kredit Tidak Tersedia

1. PB-20 menyatakan pengguna memiliki paket Plus aktif.
2. Jika kredit Level 3 tersedia, sistem menampilkan opsi **Gunakan 1 Kredit Plus** dengan penjelasan bahwa akses bersifat subscription-derived dan bukan purchased ownership permanen.
3. Jika pengguna menyetujui, PB-20 melakukan redeem satu kredit secara atomik dan mengembalikan entitlement akses. PB-16 tidak membuat purchase intent, order, atau My Library ownership.
4. Jika kredit tidak tersedia, sistem menampilkan bahwa jatah periode berjalan telah habis serta informasi reset periode berikutnya atau opsi upgrade ke Premium.
5. Pengguna Plus tidak dapat mengganti kekurangan kredit dengan pembelian satuan melalui PB-16.
6. Jika status redeem belum pasti atau service PB-20 gagal, akses ditahan sampai status dapat diverifikasi; kredit tidak boleh terpotong dua kali.

### AF-05 — Payment Pending

1. PB-19 belum mengonfirmasi pembayaran Success.
2. PB-17 menampilkan status Pending beserta instruksi/expiry yang berlaku.
3. PB-16 tidak membuat entitlement aktif.
4. My Library belum menampilkan item sebagai purchased.
5. Pengguna dapat kembali memeriksa status melalui PB-17; tidak perlu membuat order kedua selama order lama masih valid.

### AF-06 — Payment Success Webhook/Event

1. PB-19 mengirim event `CONTENT_PURCHASE_PAYMENT_SUCCEEDED` setelah verifikasi server-side.
2. PB-16 memvalidasi signature/authorization internal event dan seluruh referensi order item.
3. PB-16 mencocokkan amount serta currency terhadap order snapshot PB-17.
4. PB-16 mengaktifkan entitlement secara atomik dan idempotent.
5. PB-17 menerima hasil fulfillment agar order dapat ditandai fulfilled/completed sesuai lifecycle-nya.
6. PB-13 dapat memberikan full access; item muncul di My Library.

### AF-07 — Harga/Offer Berubah Setelah Halaman Dibuka

1. Pengguna membuka detail unit dan memperoleh harga dari offer version V1.
2. Sebelum purchase intent dikirim, offer V1 tidak lagi efektif atau digantikan V2.
3. PB-16 menolak purchase intent berbasis versi yang kedaluwarsa.
4. Sistem mengambil offer aktif terbaru dan menampilkan harga serta terms terbaru.
5. Pengguna harus mengonfirmasi ulang sebelum diteruskan ke PB-17.

### AF-08 — Unit Memiliki Artikel dan Video

1. Pengguna membeli learning unit yang terdiri atas artikel dan video.
2. PB-16 mencatat entitlement pada satu `learning_unit_id`.
3. PB-13 membuka seluruh media mapping wajib pada unit tersebut.
4. Tidak ada purchase atau charge kedua untuk media lain dalam unit yang sama.
5. Progress setiap media/unit tetap dicatat PB-14 sesuai struktur progress yang berlaku.

### AF-09 — Unit Diperbarui ke Versi Baru

1. PB-11 memublikasikan versi kurikulum baru untuk stable `learning_unit_id` yang sama.
2. Purchased entitlement tetap melekat ke `learning_unit_id`, bukan versi lama.
3. My Library menampilkan metadata versi published terbaru melalui PB-11/PB-13.
4. PB-13 membuka versi baru bagi pemilik purchased entitlement jika versi tersebut tersedia.
5. PB-14 memulai/mencatat progress untuk `learning_unit_version_id` baru tanpa menghapus histori progress versi lama.

### AF-10 — Subscription Berakhir

1. PB-20 mengubah subscription Premium/Plus menjadi tidak aktif/expired.
2. PB-13 meminta ulang status akses Level 3.
3. PB-16 tetap mengembalikan purchased entitlement `ACTIVE` bila pernah dibeli.
4. Pengguna tetap memiliki full access untuk item yang dibeli.
5. Item tetap berada di My Library.

### AF-11 — Refund/Reversal Terverifikasi

1. PB-17/PB-19 menyelesaikan refund/reversal sesuai proses dan kebijakan transaksi.
2. PB-19/owner transaction service mengirim event reversal terverifikasi dengan referensi order item dan alasan.
3. PB-16 memvalidasi event dan mengubah entitlement menjadi `SUSPENDED` atau `REVOKED` sesuai action yang dinyatakan dan policy.
4. Histori purchase tidak dihapus.
5. My Library menunjukkan status akses tidak aktif dan informasi bantuan yang sesuai.

### AF-12 — Konten Ditahan karena Compliance/Ketersediaan

1. PB-11/PB-13 mengubah availability unit/media menjadi withheld/unavailable.
2. Purchased entitlement tetap tersimpan dan tidak dihapus.
3. My Library menampilkan status **Konten sementara tidak tersedia**.
4. PB-13 tidak mengirim body artikel/media asset.
5. Support/compliance mengikuti kebijakan kompensasi atau penanganan pengguna; PB-16 tidak memutuskan pengembalian dana sendiri.

### AF-13 — My Library Kosong

1. Pengguna membuka My Library.
2. Query PB-16 tidak menemukan purchased entitlement aktif.
3. Sistem menampilkan empty state dan tautan ke katalog Advanced.
4. Akses Premium/Plus credit yang sedang berlaku tidak ditampilkan sebagai pembelian permanen.

### AF-14 — Duplicate Payment Event

1. PB-19 mengirim event success dengan event ID/order item yang pernah diproses.
2. PB-16 menemukan processed event/idempotency key atau entitlement aktif yang sama.
3. PB-16 mengembalikan hasil fulfillment sebelumnya tanpa membuat row ownership baru.
4. PB-17/PB-19 dapat melakukan retry tanpa menyebabkan akses atau purchase ganda.

### AF-15 — Pengguna Memulai Purchase Lagi pada Unit Sama

1. Pengguna membuka unit yang sedang memiliki order Pending.
2. PB-17 mengembalikan order aktif yang masih berlaku untuk user dan unit tersebut.
3. Sistem mengarahkan ke order existing untuk melanjutkan pembayaran/status check.
4. Sistem tidak membuat order baru kecuali order terdahulu final Failed/Expired/Canceled dan tidak ada entitlement aktif.

### AF-16 — Offer Dijeda/Ditarik

1. Petugas berwenang mengubah status offer menjadi PAUSED atau RETIRED melalui workflow PB-30.
2. Offer tidak lagi muncul sebagai pembelian baru.
3. Order yang sudah dibuat tetap mengikuti snapshot dan state order PB-17 sesuai aturan transaksi.
4. Purchased entitlement yang telah aktif tidak otomatis dihapus oleh perubahan status offer.

### AF-17 — Pengguna Free Hanya Mendapat Preview

1. PB-20/PB-15 menyatakan pengguna berada pada paket Free.
2. PB-13 hanya menyajikan preview sesuai batas konfigurasi Level 3.
3. Sistem menampilkan benefit Basic untuk pembelian satuan, benefit Plus untuk kredit, dan benefit Premium untuk full access sesuai matriks PB-15.
4. Tombol **Beli satuan** tidak tersedia dan PB-16 tidak membuat purchase intent/order.
5. Jika pengguna memilih upgrade paket, alur diteruskan ke PB-17/PB-20 sesuai proses subscription; bukan ke purchase satuan PB-16.

## 8. Exception Flow

### EF-01 — Learning Unit Tidak Valid / Bukan Level 3

PB-11 tidak menemukan unit, level bukan `LEVEL_3`, atau unit tidak memiliki versi published. PB-16 menolak purchase intent dengan kode error yang spesifik; tidak ada order dibuat.

### EF-02 — Payment Failed / Expired / Canceled

PB-17/PB-19 mengembalikan status final selain Success. PB-16 tidak menerbitkan entitlement. Pengguna menerima status dan instruksi sesuai PB-17. User dapat mencoba ulang setelah order lama final dan tidak ada pembayaran yang masih diproses.

### EF-03 — Payment Event Tidak Valid

Event tidak berasal dari kanal tepercaya, signature/authorization gagal, atau event ID tidak dikenal. PB-16 menolak event, mencatat security/operational signal pada kanal yang aman, dan tidak mengaktifkan akses.

### EF-04 — Amount/Currency/Order Item Mismatch

Nominal, currency, user, `learning_unit_id`, order item, atau offer version berbeda dari snapshot order. PB-16 tidak menerbitkan entitlement dan mengirim exception ke PB-17/PB-19 untuk rekonsiliasi.

### EF-05 — Offer Tidak Aktif atau Expired

Tidak ada versi offer published yang efektif. Purchase intent ditolak. Jika perubahan terjadi setelah order valid dibuat, harga order snapshot tetap menjadi rujukan PB-17 selama order masih valid.

### EF-06 — Duplicate Ownership / Race Condition

Unique constraint/lock menemukan entitlement aktif atau purchase lain yang sedang fulfill. PB-16 tidak membuat ownership kedua. Jika transaksi kedua sudah dibayar secara tidak semestinya, kasus diteruskan ke PB-17/PB-19 untuk rekonsiliasi/refund sesuai policy; PB-16 tidak memberikan akses ganda.

### EF-07 — PB-17 Tidak Tersedia

Purchase intent tidak dapat diteruskan. PB-16 tidak membuat order lokal atau payment fallback; pengguna menerima pesan coba kembali. Tidak ada entitlement.

### EF-08 — PB-19 Tidak Tersedia / Verifikasi Belum Selesai

Status payment tidak dapat dikonfirmasi. PB-16 mempertahankan entitlement tidak aktif (fail-closed) sampai event terverifikasi diterima.

### EF-09 — PB-11/PB-13 Availability Service Tidak Tersedia

PB-16 tidak dapat memeriksa unit dan publikasi. Pembelian baru ditolak sementara. My Library tetap dapat menampilkan metadata ownership yang tersimpan dengan status availability tidak dapat diperiksa, tanpa memberikan signed media access.

### EF-10 — PB-20 Status Subscription/Credit Tidak Tersedia

PB-16 tidak dapat membedakan apakah unit termasuk Premium atau kredit Plus tersedia. Sistem tidak mengasumsikan tidak ada entitlement subscription; akses dan pembelian ditahan sampai status owner service berhasil dikonfirmasi.

### EF-11 — My Library Query Gagal

Data entitlement tersimpan tetapi query/listing gagal. Sistem menampilkan error dan mekanisme retry. Tidak menghapus purchased record dan tidak membuat pembelian ulang otomatis.

### EF-12 — Refund/Reversal Event Tidak Konsisten

PB-16 tidak menemukan entitlement/order item yang cocok atau reversal event belum terverifikasi. Entitlement tidak diubah secara spekulatif; kasus dikirim ke rekonsiliasi PB-17/PB-19.

### EF-13 — Petugas Tidak Memiliki Permission

RBAC PB-30 menolak create/edit/approve/publish/pause/retire. Tidak ada perubahan offer yang tersimpan; percobaan ditangani sesuai audit policy.

### EF-14 — Konten Ditahan saat Pengguna Mengakses My Library

PB-13 menyatakan unit/asset withheld atau unavailable. Purchased entitlement tetap ada, namun full content tidak disajikan. My Library menampilkan status dan jalur bantuan.

## 9. Postconditions

### 9.1. Berhasil

1. PB-17 memiliki order/order item final yang merujuk ke satu `learning_unit_id` dan offer version.
2. PB-19 telah memverifikasi pembayaran berhasil.
3. PB-16 memiliki satu purchased entitlement `ACTIVE` yang terkait dengan user, stable learning unit, offer version, dan referensi order item.
4. My Library menampilkan unit sebagai pembelian pengguna.
5. PB-13 memberikan full access selama unit dan media available.
6. Status ownership bertahan setelah subscription berakhir dan lintas perangkat.
7. Aktivitas belajar berikutnya diteruskan ke PB-14.

### 9.2. Gagal / Tidak Selesai

1. Tidak ada purchased entitlement aktif.
2. Order dan payment state tetap menjadi tanggung jawab PB-17/PB-19.
3. Pengguna hanya mendapat preview atau akses dari entitlement lain yang valid.
4. Tidak ada charge yang diaktifkan berdasarkan client-side claim.

## 10. Business Rules

| Kode | Aturan |
|---|---|
| UF16-BR-01 | Pembelian memerlukan autentikasi. |
| UF16-BR-02 | Satu pembelian = satu canonical Level 3 learning unit. |
| UF16-BR-03 | Harga awal Rp5.000/unit; harga aktual berasal dari published offer version. |
| UF16-BR-04 | Premium aktif sudah mencakup akses Level 3 dan tidak ditagih ulang pada unit yang sama. |
| UF16-BR-05 | Plus hanya menggunakan kredit Level 3 melalui PB-20; tidak tersedia purchase satuan PB-16 untuk paket Plus. |
| UF16-BR-14 | Pembelian satuan hanya untuk Basic aktif; Free hanya preview; Plus menggunakan kredit PB-20; Premium full access selama aktif. |
| UF16-BR-06 | PB-16 tidak membuat order/payment; PB-17/PB-18/PB-19 menjadi owner masing-masing. |
| UF16-BR-07 | Entitlement hanya dibuat setelah verified payment success PB-19 cocok dengan order item PB-17. |
| UF16-BR-08 | Event fulfillment idempotent dan satu user/unit hanya memiliki satu ownership aktif. |
| UF16-BR-09 | Purchase entitlement mengikuti stable `learning_unit_id`, bukan versi content. |
| UF16-BR-10 | My Library merupakan read model dari purchase entitlement. |
| UF16-BR-11 | Purchased entitlement tidak expired hanya karena subscription berakhir. |
| UF16-BR-12 | Refund/reversal yang diverifikasi dapat menangguhkan/mencabut entitlement; history tidak dihapus. |
| UF16-BR-13 | Konten unavailable tidak menghapus ownership namun dapat menghentikan delivery. |

## 11. Mermaid Flowchart

```mermaid
flowchart TD
    A([Pengguna membuka Level 3]) --> B{Sesi login valid?}
    B -- Tidak --> C[Preview saja; login/register jika ingin akses penuh]
    C --> D[PB-03 autentikasi; ulang pemeriksaan]
    D --> B
    B -- Ya --> E{Purchased ownership ACTIVE?}
    E -- Ya --> M[My Library; full access]
    E -- Tidak --> F{Premium aktif?}
    F -- Ya --> P[Full access melalui PB-20]
    F -- Tidak --> G{Paket pengguna?}
    G -- Plus aktif --> H{Kredit Level 3 tersedia?}
    H -- Ya --> I{Konfirmasi redeem 1 kredit?}
    I -- Ya --> J[PB-20 redeem kredit secara atomik]
    J --> K{Redeem berhasil?}
    K -- Ya --> Y[PB-13 sajikan konten; progress ke PB-14]
    K -- Tidak --> X[Akses ditahan; coba lagi setelah status jelas]
    I -- Tidak --> C
    H -- Tidak --> L[Tampilkan reset kredit atau upgrade Premium]
    G -- Free --> C
    G -- Basic aktif --> N[PB-16 validasi offer dan ownership]
    N --> O{Offer aktif dan unit eligible?}
    O -- Tidak --> Q[Tampilkan tidak tersedia]
    O -- Ya --> R[Pengguna konfirmasi pembelian satuan]
    R --> S[PB-16 kirim purchase intent ke PB-17]
    S --> T[PB-17 membuat order dan snapshot harga]
    T --> U[PB-18 metode bayar; PB-19 verifikasi]
    U --> V{Payment Success terverifikasi?}
    V -- Tidak --> W[Pending/Failed/Expired/Canceled; entitlement tidak aktif]
    V -- Ya --> AA[PB-16 validasi event dan idempotency]
    AA --> AB{Order item cocok dan belum owned?}
    AB -- Tidak --> AC[Rekonsiliasi; jangan grant ganda]
    AB -- Ya --> AD[Aktifkan purchased entitlement]
    AD --> M
    J --> Y
    P --> Y
    M --> Y
    Y --> Z([Selesai])
    L --> Z
    Q --> Z
    X --> Z
    W --> Z
    AC --> Z
```

## 12. Checklist Validasi Flow

- [ ] Setiap purchase item memakai canonical `learning_unit_id` Level 3.
- [ ] Artikel + video dalam satu unit hanya satu purchase.
- [ ] Harga offer dibaca server-side dan offer version aktif.
- [ ] Premium/Plus credit diperiksa melalui PB-20; tidak ada access bypass.
- [ ] Hanya Basic aktif yang dapat membuat purchase intent satuan; Free preview, Plus kredit PB-20, Premium full access.
- [ ] Plus tidak dapat membeli satuan; redeem kredit ditangani PB-20 dan tidak membuat purchased ownership.
- [ ] PB-17 membuat order/order item; PB-18 menyediakan metode bayar; PB-19 memverifikasi payment.
- [ ] Payment pending/failed/expired/canceled tidak mengaktifkan purchased entitlement.
- [ ] Payment Success event mengaktifkan entitlement secara idempotent.
- [ ] My Library dibentuk dari purchased ownership PB-16, tidak dari subscription/credit access.
- [ ] Purchased ownership bertahan setelah subscription berakhir.
- [ ] Versi kurikulum baru tetap mengikuti stable learning unit; progress versi tetap PB-14.
- [ ] Refund/reversal dan content takedown tidak menghapus histori purchase.
- [ ] Flowchart PNG sesuai alur Mermaid pada dokumen ini.

---

**Akhir User Flow UF-16 — Premium Content Purchase**
