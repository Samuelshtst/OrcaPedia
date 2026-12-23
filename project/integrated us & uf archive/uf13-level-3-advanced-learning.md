# UF-13: Level 3 — Advanced Learning

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-13 |
| ID Product Backlog | PB-13 |
| ID User Story | US-13 |
| Nama fitur | Level 3 — Advanced Learning |
| Urutan prioritas | 15 |
| Prioritas | Should |
| Fase rekomendasi | Phase 2 |
| Aktor utama | Pengguna OrcaPedia |
| Aktor pendukung | PB-03, PB-09, PB-10, PB-11, PB-14, PB-15, PB-16, PB-20, PB-30 |
| Trigger utama | Pengguna membuka katalog/detail Level 3 atau meminta preview/full access sebuah learning unit Level 3. |

## 2. Tujuan User Flow

Menjelaskan alur penemuan materi Advanced, preview, pemeriksaan hak akses berdasarkan paket/entitlement, redeem kredit Plus, akses melalui pembelian satuan atau Premium, dan handoff ke PB-09/PB-10/PB-14. PB-13 mengorkestrasi access gate, bukan memproses order/payment maupun menyimpan progress.

## 3. Aktor dan Sistem Terkait

- **Visitor:** dapat melihat katalog/detail publik dan preview jika tersedia.
- **Free:** dapat melihat preview; tidak memiliki full access Level 3.
- **Basic aktif:** dapat mengarahkan pembelian satuan ke PB-16; full access hanya setelah purchase entitlement sukses.
- **Plus aktif:** memiliki tiga kredit per periode subscription dari PB-20; kredit tidak rollover.
- **Premium aktif:** full access Level 3 selama entitlement Premium aktif.
- **PB-11 Curriculum Service:** menyediakan canonical unit, versi published, media mapping, dan konfigurasi preview.
- **PB-16 Purchase/My Library Service:** menyediakan status pembelian satuan dan ownership item.
- **PB-20 Subscription/Benefit Service:** menyediakan status subscription Premium/Plus, sisa kredit, periode kredit, dan operasi redeem atomik.
- **PB-09/PB-10:** menyajikan artikel/video lengkap setelah full access grant.
- **PB-14:** menerima event progress hanya setelah full access.
- **PB-30:** menyediakan RBAC, audit, dan compliance governance.

## 4. Preconditions

1. Catalog/API Level 3 tersedia.
2. Learning unit memiliki `level_code = LEVEL_3`.
3. Versi unit berstatus `PUBLISHED`, belum ditarik, dan memiliki minimal satu media mapping valid.
4. Konfigurasi preview tersedia pada mapping yang relevan; bila preview nonaktif, preview tidak boleh dilayani.
5. Jika tindakan memerlukan hak akses personal, sesi pengguna tervalidasi melalui PB-03.
6. PB-16 dan PB-20 memiliki kontrak pemeriksaan entitlement yang tersedia untuk produksi.
7. PB-09/PB-10 memiliki media versi published dan delivery asset yang siap.
8. Full content dan assessment tidak disediakan melalui preview response.

## 5. Trigger

- Pengguna membuka halaman katalog Level 3.
- Pengguna membuka detail salah satu learning unit.
- Pengguna menekan **Lihat Preview**.
- Pengguna menekan **Akses Materi Lengkap** atau **Lanjutkan Belajar**.
- Pengguna membuka item Level 3 dari My Library.

## 6. Main Flow — Pengguna Membuka Materi Level 3

1. Pengguna membuka halaman Akademi dan memilih tab/filter Level 3 — Advanced.
2. Frontend meminta katalog Level 3 kepada PB-13.
3. PB-13 meminta daftar `learning_units` dan versi `PUBLISHED` dari PB-11.
4. PB-13 memvalidasi `level_code = LEVEL_3`, status unit, status versi, media mapping, dan availability.
5. PB-13 mengembalikan metadata katalog tanpa mengirim body artikel lengkap atau asset video penuh.
6. Pengguna memilih salah satu learning unit.
7. PB-13 mengambil detail unit, daftar komponen artikel/video, tujuan pembelajaran, durasi, dan konfigurasi preview.
8. Sistem menampilkan label **Advanced — Berbayar**, detail konten, preview availability, dan CTA sesuai status pengguna.
9. Jika pengguna memilih preview, alur menuju Alternative Flow AF-01.
10. Jika pengguna meminta akses penuh, sistem memvalidasi sesi melalui PB-03. Visitor diarahkan login.
11. PB-13 meminta purchase entitlement berdasarkan `learning_unit_id` ke PB-16.
12. Jika purchase entitlement valid, PB-13 memberikan full access tanpa mengonsumsi kredit (AF-05).
13. Jika tidak ada purchase entitlement, PB-13 memeriksa Premium aktif melalui PB-20.
14. Jika Premium aktif, PB-13 memberikan full access tanpa mengonsumsi kredit (AF-06).
15. Jika tidak ada Premium, PB-13 memeriksa Plus aktif dan saldo kredit periode berjalan melalui PB-20.
16. Jika Plus aktif dan kredit tersedia, PB-13 meminta redeem atomik untuk satu `learning_unit_id` (AF-07).
17. Jika redeem sukses, PB-13 memberikan full access; jika gagal karena race/credit exhausted, sistem tidak membuka konten penuh.
18. Jika pengguna Basic tanpa purchase entitlement, sistem menampilkan CTA pembelian satuan dan mengarahkan ke PB-16 (AF-08).
19. Jika pengguna Free atau paket tidak memiliki hak akses, sistem menampilkan preview dan pilihan paket/upgrade yang relevan (AF-09).
20. Setelah full access berhasil dikonfirmasi, PB-13 meminta metadata/media lengkap ke PB-09/PB-10.
21. PB-13 mengirim konteks akses yang tervalidasi ke player/reader tanpa mengekspos credential entitlement.
22. Pengguna membaca artikel atau menonton video lengkap.
23. Event mulai/progress belajar diteruskan ke PB-14 dengan `learning_unit_id`, `learning_unit_version_id`, dan `learning_unit_version_content_id`.
24. PB-14 menjadi source of truth untuk resume, progress, completion, kuis, dan assessment.
25. Pengguna keluar dari materi; akses tetap berlaku sesuai sumber entitlement dan status periode.

## 7. Alternative Flow

### AF-01 — Visitor / Free Memilih Preview
1. Pengguna belum memiliki full access dan memilih **Lihat Preview**.
2. PB-13 membaca `preview_enabled` pada mapping media.
3. Jika artikel, server membatasi response pada 20% awal isi artikel atau limit yang lebih rendah pada konfigurasi.
4. Jika video, server membatasi playback pada 60 detik awal atau limit yang lebih rendah pada konfigurasi.
5. Sistem menampilkan penanda Preview dan CTA untuk hak akses penuh.
6. PB-13 tidak membuat purchase, redeem credit, atau event completion PB-14.
7. Alur selesai; pengguna dapat kembali ke detail atau memilih paket yang relevan.

### AF-02 — Preview Dinonaktifkan
1. Pengguna memilih preview.
2. PB-13 menemukan `preview_enabled = false`.
3. Sistem tidak memberikan body/asset media.
4. Sistem menampilkan pesan bahwa preview tidak tersedia dan CTA akses sesuai paket.

### AF-03 — Preview Override Lebih Rendah
1. PB-13 membaca nilai preview yang ditetapkan reviewer.
2. Sistem membandingkan nilai konfigurasi dengan baseline default.
3. Sistem menggunakan limit yang lebih rendah.
4. Response hanya mengandung bagian/stream sesuai limit tersebut.

### AF-04 — Visitor Meminta Full Access
1. Visitor menekan CTA full access.
2. PB-13 mendeteksi belum ada sesi tervalidasi.
3. Sistem mengarahkan ke PB-03 Login/Register.
4. Setelah autentikasi berhasil, pengguna kembali ke detail unit.
5. Pemeriksaan entitlement dijalankan ulang dari awal; state client sebelumnya tidak dipercaya.

### AF-05 — Pengguna Telah Membeli Unit Satuan
1. Pengguna login membuka unit Level 3.
2. PB-13 meminta ownership ke PB-16 menggunakan `learning_unit_id`.
3. PB-16 mengembalikan purchased entitlement valid.
4. PB-13 memberikan full access tanpa memeriksa/mengurangi kredit Plus.
5. Jika purchase muncul di My Library, item tetap dapat dibuka melalui jalur ini.

### AF-06 — Premium Aktif
1. Tidak ditemukan purchased entitlement (atau sistem memilih ownership purchase sebagai sumber prioritas terlebih dahulu).
2. PB-20 memvalidasi Premium aktif berdasarkan periode server.
3. PB-13 memberi full access untuk unit published tanpa konsumsi kredit.
4. Status entitlement tidak disimpan ulang sebagai subscription di PB-13.

### AF-07 — Plus Redeem Kredit
1. PB-20 mengembalikan Plus aktif, sisa kredit lebih dari nol, dan periode kredit yang valid.
2. PB-13 meminta operasi redeem atomik dengan kunci idempotensi yang terikat pada user, unit, dan periode subscription.
3. PB-20 mengunci/menjamin satu unit hanya menggunakan satu kredit dalam periode yang sama.
4. PB-20 mengembalikan redeem success dan reference ID.
5. PB-13 memberikan full access selama periode Plus terkait.
6. Re-access unit yang sama pada periode tersebut tidak mengurangi kredit lagi.

### AF-08 — Basic Memilih Pembelian Satuan
1. PB-20/entitlement service menyatakan paket Basic aktif.
2. Tidak ada purchase entitlement.
3. PB-13 menampilkan harga aktif dan informasi item dari PB-16.
4. Pengguna memilih **Beli Materi**.
5. PB-13 meneruskan `learning_unit_id` ke PB-16 untuk order/checkout.
6. Pengguna menyelesaikan proses di PB-16–PB-19.
7. PB-13 tetap mengunci full access sampai PB-16 mengonfirmasi payment success dan entitlement aktif.

### AF-09 — Free Tanpa Hak Pembelian
1. Pengguna Free membuka detail Level 3.
2. PB-13 memberi preview jika tersedia.
3. Sistem menampilkan benefit paket Basic/Plus/Premium sesuai konfigurasi PB-15.
4. Pengguna dapat memilih jalur upgrade; tidak ada payment di PB-13.

### AF-10 — Plus Tanpa Kredit Tersedia
1. Plus aktif, tetapi saldo kredit periode berjalan nol.
2. PB-13 tidak melakukan redeem.
3. Sistem menampilkan informasi bahwa tiga kredit periode ini sudah digunakan.
4. Sistem menampilkan alternatif yang diizinkan oleh PB-15/PB-16/PB-20; tidak menjanjikan akses tanpa benefit valid.

### AF-11 — Subscription Berakhir
1. Pengguna membuka unit yang sebelumnya diakses melalui Premium atau kredit Plus.
2. PB-20 menyatakan subscription tidak aktif/expired.
3. PB-13 mengunci kembali full access berbasis subscription.
4. PB-13 tetap memeriksa purchase entitlement PB-16; jika ada, pengguna masih mendapat full access.
5. Jika tidak ada purchase, hanya preview atau CTA yang relevan yang ditampilkan.

### AF-12 — Versi Kurikulum Diperbarui
1. PB-11 menerbitkan versi baru pada `learning_unit_id` yang sama.
2. Purchase entitlement tetap melekat ke stable `learning_unit_id`.
3. PB-13 menayangkan versi published terbaru jika pengguna memiliki full access.
4. PB-14 membuat progress version-specific untuk versi baru; histori versi lama tetap tersedia.

### AF-13 — Unit Berisi Artikel dan Video
1. Pengguna meminta akses pada unit yang memetakan satu artikel dan satu video.
2. PB-13 memeriksa entitlement pada satu `learning_unit_id`.
3. Setelah satu kali purchase atau credit redeem yang valid, PB-09 dan PB-10 memberikan seluruh komponen full dari unit tersebut.
4. Tidak ada charge atau credit consumption per media.

### AF-14 — Item Dibuka dari My Library
1. Pengguna memilih unit Level 3 dari My Library.
2. PB-16 memberikan referensi purchased entitlement.
3. PB-13 memvalidasi entitlement dan status unit/media.
4. Jika valid dan tidak ditarik, sistem memberi full access; jika sedang ditahan karena compliance, sistem menampilkan status unavailable tanpa menghapus ownership record.

### AF-15 — Premium Aktif pada Pengguna Plus
1. Pengguna memiliki histori Plus dan kemudian upgrade ke Premium.
2. PB-20 menyatakan Premium aktif.
3. PB-13 memberi full access tanpa mengurangi kredit yang tersisa.
4. Kredit Plus mengikuti periode dan aturan lifecycle PB-20; tidak digunakan untuk request selama Premium aktif.

### AF-16 — Purchase Success Setelah Pengguna Kembali
1. Pengguna meninggalkan detail saat order pending.
2. PB-16 kemudian mengonfirmasi payment success dan ownership aktif.
3. Saat pengguna membuka unit kembali, PB-13 memeriksa entitlement terbaru.
4. Full access diberikan tanpa perlu mengulang transaksi.

## 8. Exception Flow

### EF-01 — Katalog PB-11 Tidak Tersedia
Sistem menampilkan pesan layanan katalog sementara tidak tersedia; tidak mengarang item atau membuka full content dari cache yang tidak tervalidasi.

### EF-02 — Unit Bukan LEVEL_3
Request unit dengan level selain `LEVEL_3` ditolak atau diarahkan ke modul pemilik level yang sesuai; PB-13 tidak mengubah access policy Level 1/2.

### EF-03 — Versi Tidak Published
Jika versi draft/review/superseded tanpa kelanjutan yang diizinkan atau archived, sistem tidak memberikan full content sebagai versi aktif.

### EF-04 — Mapping Media Tidak Valid
Jika referensi article/video version tidak cocok, media belum READY, atau mapping unit tidak lengkap, unit tidak dibuka dan dicatat sebagai data integrity issue.

### EF-05 — Preview Limit Tidak Valid
Jika kedua limit terisi, limit negatif, atau limit melampaui kebijakan, preview gagal tertutup (fail-closed) dan konten menunggu perbaikan konfigurasi.

### EF-06 — Session Tidak Valid
Jika sesi tidak valid/expired, permintaan full access dihentikan; pengguna diminta autentikasi ulang. Preview publik tetap mengikuti kebijakan.

### EF-07 — PB-16 Tidak Dapat Memverifikasi Purchase
PB-13 tidak menyimpulkan bahwa pengguna telah membeli hanya dari client receipt/screenshot. Full access ditolak sementara dan dapat dicoba kembali.

### EF-08 — PB-20 Tidak Dapat Memverifikasi Subscription
Full access berdasarkan Premium/Plus ditolak sementara. Tidak ada fallback yang menganggap subscription aktif berdasarkan data client.

### EF-09 — Redeem Kredit Gagal / Race Condition
Jika saldo berubah atau redeem request conflict, sistem tidak memberi full access. Saldo diperbarui dari PB-20 dan pengguna dapat mencoba lagi tanpa pengurangan ganda.

### EF-10 — Kredit Habis Saat Redeem
Jika kredit terakhir dipakai request lain, redeem gagal; tampilkan saldo terkini dan opsi akses yang sah.

### EF-11 — Pembayaran Pending / Failed / Expired
PB-13 tetap mengunci full content; status order dan instruksi tindak lanjut diperoleh dari PB-16–PB-19.

### EF-12 — Content Provider Gagal
Jika PB-09/PB-10 tidak dapat menyajikan media penuh setelah entitlement valid, tampilkan error/retry; entitlement tidak diduplikasi dan kredit tidak dipakai ulang.

### EF-13 — Asset Penuh Diakses Langsung
Permintaan asset tanpa access token/signed delivery authorization yang masih valid ditolak oleh media delivery service; preview credential tidak dapat digunakan untuk mengambil asset penuh.

### EF-14 — Subscription Berakhir Saat Sesi Belajar Berjalan
PB-13 memeriksa entitlement pada saat grant dan saat renewal/revalidation yang ditentukan service. Setelah masa akses habis, sesi tidak dapat meminta segmen baru; progress yang sudah disimpan PB-14 tidak dihapus.

### EF-15 — Unit Ditarik karena Compliance/Keamanan
Akses media ditahan meskipun terdapat purchase/Plus/Premium; PB-13 menampilkan status dan mengarahkan ke support/PB-16 sesuai kebijakan kompensasi. Ownership record tidak dihapus.

### EF-16 — PB-14 Gagal Menerima Event
Konten yang sudah diakses tetap dapat disajikan jika entitlement valid; PB-13 melakukan retry event idempotent atau antrekan retry. PB-13 tidak menyimpan progress pengganti.

## 9. Postconditions

### 9.1. Jika Preview Berhasil
- Hanya bagian preview yang diizinkan telah dikirim.
- Tidak ada purchase entitlement atau kredit yang berubah.
- Tidak ada full-content progress/completion yang dicatat PB-14.

### 9.2. Jika Full Access Berhasil
- Akses diberikan berdasarkan salah satu sumber yang tervalidasi: purchase PB-16, Premium PB-20, atau Plus credit redeem PB-20.
- Satu `learning_unit_id` menjadi basis entitlement; media dalam satu unit tidak membuat konsumsi/purchase terpisah.
- Media lengkap hanya dikirim melalui PB-09/PB-10 setelah access gate lulus.
- Progress dan assessment diserahkan kepada PB-14.

### 9.3. Jika Full Access Ditolak
- Konten penuh/assessment tidak dibuka.
- Saldo kredit tidak berkurang kecuali redeem telah berhasil.
- Pengguna tetap dapat melihat preview yang sah dan/atau CTA akses.

## 10. Kontrak Integrasi Data

### 10.1. Access Request (konseptual)

```json
{
  "learningUnitId": "uuid",
  "learningUnitVersionId": "uuid",
  "requestedAccess": "FULL_CONTENT",
  "requestId": "opaque-id"
}
```

### 10.2. Access Decision (konseptual)

```json
{
  "decision": "GRANTED",
  "accessSource": "PURCHASED | PREMIUM_SUBSCRIPTION | PLUS_CREDIT",
  "learningUnitId": "uuid",
  "learningUnitVersionId": "uuid",
  "accessValidUntil": null,
  "entitlementReference": "opaque-reference"
}
```

`accessSource` hanya salah satu nilai aktual. `accessValidUntil = null` digunakan untuk purchase satuan; subscription/credit access memiliki batas masa berlaku dari PB-20.

### 10.3. Service Ownership

| Operasi | Pemilik |
|---|---|
| Query learning unit, version, media mapping, preview policy | PB-11 |
| Query article body / limited preview / full content | PB-09 |
| Query video stream / limited preview / full playback | PB-10 |
| Validate purchased ownership / My Library / purchase order | PB-16 |
| Validate Premium active / Plus active / credit balance / redeem credit | PB-20 |
| Package name, benefit, displayed price reference | PB-15/PB-16 |
| Save progress / resume / completion / assessment | PB-14 |
| RBAC, audit, compliance review | PB-30 |

## 11. Mermaid Flowchart Source

```mermaid
flowchart TD
    A([Pengguna buka Level 3]) --> B[Ambil katalog dan detail unit PB-11]
    B --> C{Unit LEVEL_3 dan PUBLISHED?}
    C -- Tidak --> X[Informasikan materi tidak tersedia]
    C -- Ya --> D[Tampilkan detail dan label berbayar]
    D --> E{Pilih preview atau full access?}
    E -- Preview --> F{Preview diaktifkan?}
    F -- Tidak --> G[Preview tidak tersedia]
    F -- Ya --> H[Batasi artikel 20% / video 60 detik]
    H --> I[Tampilkan preview tanpa progress resmi]
    E -- Full --> J{Sesi valid?}
    J -- Tidak --> K[Login melalui PB-03]
    K --> J
    J -- Ya --> L[Periksa purchased entitlement PB-16]
    L --> M{Sudah dibeli?}
    M -- Ya --> R[GRANT full access]
    M -- Tidak --> N[Periksa Premium aktif PB-20]
    N --> O{Premium aktif?}
    O -- Ya --> R
    O -- Tidak --> P[Periksa Plus aktif dan kredit tersedia]
    P --> Q{Kredit Plus tersedia?}
    Q -- Ya --> S[Redeem satu kredit secara atomik PB-20]
    S --> T{Redeem berhasil?}
    T -- Ya --> R
    T -- Tidak --> U[Tolak full access dan tampilkan saldo terkini]
    Q -- Tidak --> V{Paket Basic aktif?}
    V -- Ya --> W[Arahkan pembelian satuan ke PB-16]
    V -- Tidak --> Y[Tampilkan preview / opsi paket]
    R --> Z[Ambil media lengkap PB-09/PB-10]
    Z --> AA[Kirim event progress ke PB-14]
    AA --> AB([Pengguna belajar; progress dikelola PB-14])
    W --> AC[Payment dan purchase ditangani PB-16 sampai PB-19]
    AC --> AD{Payment sukses dan entitlement aktif?}
    AD -- Ya --> L
    AD -- Tidak --> AE[Konten tetap terkunci]
    X --> AF([Selesai])
    G --> AF
    I --> AF
    U --> AF
    Y --> AF
    AE --> AF
```

## 12. Definition of Done

- Main Flow, seluruh Alternative Flow dan Exception Flow dapat ditelusuri ke acceptance criteria US-13.
- Preview dan full access memiliki endpoint/delivery boundary terpisah.
- Access grant memeriksa entitlement server-side.
- Purchase satuan, Premium, dan Plus credit memakai sumber data pemilik masing-masing.
- Redeem kredit atomik dan idempotent.
- Preview tidak mengonsumsi kredit atau membuat progress completion.
- Full access mengirim event ke PB-14.
- Tidak ada payment processing di PB-13.
- Mermaid source tersedia dalam UF; PNG adalah visualisasi tambahan.
