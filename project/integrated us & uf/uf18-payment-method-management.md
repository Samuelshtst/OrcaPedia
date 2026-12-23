# UF-18: Payment Method Management

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-18 |
| ID Product Backlog | PB-18 |
| Nama fitur | Payment Method Management |
| Urutan prioritas | 19 dari 30 |
| Aktor utama | Pengguna OrcaPedia pada checkout |
| Aktor pendukung | PB-17, PB-19, Payment Operations Admin, PB-30, payment provider |
| Trigger | PB-17 meminta metode pembayaran eligible untuk order yang akan dibayar |
| Output utama | Daftar metode yang eligible dan reference metode yang dipilih; konfigurasi admin tercatat bila ada perubahan |
| Database | 3 entitas baru: `payment_methods`, `payment_method_provider_mappings`, `payment_method_status_history` |
| Dokumen terkait | US-18, DT-18, PRD §5.9 dan §7.5; BR-28–BR-35; PB-17, PB-19, PB-30 |

## 2. Tujuan User Flow

Menjelaskan dua jalur yang terkait: (A) pengguna meminta dan memilih metode pembayaran dari katalog yang eligible; (B) admin mengelola metode dan mengaktifkan kanal hanya setelah prasyarat provider, environment, dan approval terpenuhi. PB-18 tidak membuat payment intent atau memverifikasi pembayaran. PB-19 melakukan revalidation saat payment initiation dan mengelola transaksi.

## 3. Aktor dan Tanggung Jawab

| Aktor/Sistem | Tanggung jawab |
|---|---|
| Pengguna | Melihat metode yang tersedia dan memilih satu metode. |
| PB-17 | Mengirim order context dan menampilkan daftar metode/hasil pilihan. |
| PB-18 | Menghitung eligibility dan menyajikan katalog metode. |
| PB-19 | Memvalidasi ulang metode, membuat payment attempt/instruction, dan mengelola status pembayaran. |
| Payment Operations Admin | Membuat/mengubah konfigurasi metode sesuai permission. |
| PB-30 | RBAC, approval policy, audit trail. |
| Provider | Menyediakan dukungan kanal dan status operasional yang dikonfirmasi melalui integrasi PB-19/admin. |

## 4. Preconditions

1. Untuk jalur pengguna: pengguna memiliki sesi valid; PB-17 memiliki order yang valid dengan order type, amount, currency, dan checkout mode.
2. PB-18 service tersedia atau memiliki mekanisme graceful failure.
3. Katalog metode dan provider mapping memiliki status/versi konfigurasi.
4. Untuk metode LIVE: provider/channel sudah diaktifkan, didukung untuk environment/currency/order type, perjanjian berlaku, dan approval tercatat.
5. Untuk metode SIMULATED: checkout mode adalah DEMO/SIMULATED dan metode memiliki label simulasi.
6. Untuk jalur admin: admin login, role/permission diverifikasi PB-30.

## 5. Trigger

- PB-17 meminta daftar metode eligible.
- Pengguna memilih salah satu metode yang tersedia.
- Admin membuat atau mengubah konfigurasi metode.
- Admin mengajukan aktivasi/deaktivasi/maintenance.
- Provider/channel mengalami gangguan atau status availability berubah.

## 6. Main Flow A — Menampilkan dan Memilih Metode

1. Pengguna melanjutkan ke tahap pembayaran pada checkout PB-17.
2. PB-17 mengirim request ke PB-18 berisi `order_id`, `order_type`, `amount`, `currency_code`, `checkout_mode`, dan waktu permintaan.
3. PB-18 memvalidasi struktur request dan memastikan caller PB-17 terotorisasi.
4. PB-18 mengambil katalog metode yang berstatus efektif dan versi konfigurasi terbaru.
5. PB-18 memfilter metode berdasarkan status active, provider mapping, provider/channel capability, environment, currency, order type, nominal minimum/maksimum, serta freshness availability.
6. PB-18 mengecualikan metode planned, inactive, pending approval, maintenance, stale, atau tidak didukung.
7. PB-18 mengembalikan daftar metode eligible berisi ID/reference aman, display name, tipe kanal, icon/logo reference, disclosure biaya (jika ada), expiry guidance (jika disediakan), display order, dan label DEMO untuk simulasi.
8. PB-17 menampilkan metode tersebut bersama ringkasan order, total, dan disclosure pembayaran layanan OrcaPedia.
9. Pengguna memilih satu metode.
10. PB-17 mengirim pilihan `payment_method_id` ke PB-19 untuk payment initiation.
11. PB-19 melakukan revalidation status dan eligibility metode (time-of-check/time-of-use protection).
12. Jika valid, PB-19 membuat payment attempt dan mengambil payment instruction/redirect dari provider.
13. PB-17 menampilkan instruksi dari PB-19. PB-18 tidak menerima atau memproses instruksi rahasia pembayaran.
14. Flow berakhir; status pembayaran selanjutnya ditangani PB-19.

## 7. Main Flow B — Admin Mengelola Metode

1. Admin membuka menu Payment Method Management.
2. Backend memvalidasi sesi dan permission admin melalui PB-30.
3. Sistem menampilkan katalog metode, status, provider mapping, environment, effective date, serta histori perubahan.
4. Admin memilih metode atau membuat konfigurasi baru.
5. Admin mengisi display name, channel type, provider mapping reference, supported order types, currency, amount limits, environment, display order, availability/freshness policy, dan disclosure.
6. Sistem memvalidasi field, keunikan mapping, environment isolation, dan kelengkapan bukti aktivasi.
7. Jika metode ditujukan untuk LIVE, sistem memastikan provider/channel telah terikat, perjanjian dan aktivasi berlaku, capability telah diuji, serta approval yang diwajibkan tercatat.
8. Jika prasyarat belum terpenuhi, status tetap `PLANNED` atau `PENDING_APPROVAL`; metode tidak muncul di checkout live.
9. Jika prasyarat terpenuhi, admin yang berwenang mengajukan perubahan status `ACTIVE` atau `MAINTENANCE`.
10. Sistem menyimpan versi konfigurasi baru dan append status history dengan actor, timestamp, reason, dan correlation ID.
11. Audit event dikirim ke PB-30.
12. Katalog efektif diperbarui untuk request berikutnya; attempt yang sudah ada tetap dimiliki PB-19.
13. Flow berakhir.

## 8. Alternative Flow

### AF-01 — Mode Demo Phase 1
1. PB-17 mengirim `checkout_mode=SIMULATED`.
2. PB-18 hanya mengembalikan metode demo yang dikonfigurasi untuk environment tersebut.
3. UI menampilkan label DEMO/SIMULASI dengan penjelasan tidak ada dana yang ditransfer.
4. Metode live tidak ditampilkan dan metode demo tidak dapat digunakan untuk live.

### AF-02 — Tidak Ada Metode Eligible
1. Filter tidak menemukan metode yang memenuhi seluruh kriteria.
2. PB-18 mengembalikan daftar kosong dengan reason code yang aman.
3. PB-17 mempertahankan order selama masih valid dan menampilkan pesan metode sementara tidak tersedia.
4. Tidak ada payment attempt dibuat.

### AF-03 — Satu Kanal Maintenance
1. Satu metode berstatus maintenance.
2. Metode tersebut dikecualikan.
3. Metode lain yang eligible tetap ditampilkan.

### AF-04 — Provider Memiliki Beberapa Channel
1. Provider mendukung lebih dari satu channel.
2. PB-18 mengembalikan mapping spesifik per channel.
3. PB-19 menentukan routing teknis berdasarkan mapping dan konfigurasi provider.

### AF-05 — Biaya Kanal Berbeda
1. Metode memiliki biaya tambahan yang sah dan dibebankan ke pengguna.
2. PB-18 mengembalikan disclosure biaya yang telah disetujui.
3. PB-17 memperbarui order summary sebelum pengguna mengonfirmasi.

### AF-06 — Batas Nominal
1. Amount order di bawah minimum atau di atas maximum kanal.
2. Metode tidak dimasukkan ke daftar eligible.
3. PB-17 dapat menampilkan alasan umum tanpa membocorkan aturan internal provider.

### AF-07 — Metode Dinonaktifkan Setelah Ditampilkan
1. Pengguna telah melihat metode.
2. Admin/provider menonaktifkan kanal sebelum initiation.
3. PB-19 melakukan revalidation dan menolak initiation.
4. PB-17 refresh daftar metode dan meminta pengguna memilih ulang.

### AF-08 — Pengguna Kembali ke Checkout
1. Pengguna kembali dari halaman instruksi pembayaran sebelum order terminal.
2. PB-17 meminta daftar metode terbaru.
3. PB-18 hanya mengembalikan metode yang masih eligible.

### AF-09 — Provider Outage Parsial
1. Health status satu provider gagal.
2. Mapping provider/channel terkait ditandai unavailable.
3. Metode dari provider lain tetap dapat ditampilkan.

### AF-10 — Jadwal Aktivasi
1. Admin membuat metode dengan effective date di masa depan.
2. Metode tidak muncul sebelum waktu efektif.
3. Scheduler/configuration service menerapkan versi baru pada effective time.

### AF-11 — Admin Menonaktifkan Metode
1. Admin memilih deactivate dan memberikan alasan.
2. Sistem mencatat effective time.
3. Metode dikeluarkan dari daftar initiation baru setelah waktu efektif.
4. Attempt existing tetap ditangani PB-19.

### AF-12 — Dua Orang Approval
1. Admin mengajukan aktivasi live.
2. Reviewer dengan permission berbeda memeriksa bukti dan menyetujui/menolak.
3. Status aktif hanya diterapkan setelah approval sesuai policy PB-30.

### AF-13 — Reorder Display
1. Admin mengubah urutan tampilan metode.
2. Sistem memvalidasi urutan unik/terdefinisi.
3. Versi konfigurasi baru diterbitkan; urutan tidak mengubah eligibility.

### AF-14 — Cache Publik Fresh
1. Cache eligibility masih dalam TTL dan health data belum stale.
2. PB-18 dapat menggunakan cache untuk daftar publik.
3. PB-19 tetap melakukan revalidation sebelum initiation.

### AF-15 — Provider Memperbarui Capability
1. Provider/channel capability berubah.
2. PB-19/operations memperbarui mapping atau health status.
3. PB-18 menerapkan versi capability baru dan mengeluarkan kanal yang tidak lagi didukung.

### AF-16 — Currency/Order Type Terbatas
1. Metode hanya mendukung jenis order/currency tertentu.
2. PB-18 memasukkan metode hanya pada request yang cocok.
3. Metode tidak ditampilkan untuk transaksi yang tidak didukung.

### AF-17 — Audit Review
1. Compliance/Admin membuka histori metode.
2. Sistem menampilkan perubahan status, versi, alasan, actor, waktu, dan approval reference.
3. Secret dan credential tidak pernah ditampilkan.

## 9. Exception Flow

### EF-01 — Session PB-17 Tidak Valid
PB-17 tidak memiliki service authorization yang valid. PB-18 menolak request dan mengembalikan unauthorized; pengguna diminta login ulang.

### EF-02 — Request Context Tidak Lengkap
`order_type`, `amount`, `currency_code`, atau `checkout_mode` hilang/tidak valid. PB-18 mengembalikan validation error; tidak ada metode yang ditawarkan.

### EF-03 — Order Tidak Valid/Terminal
PB-17 mengirim order expired/canceled/completed. PB-18 menolak permintaan daftar/payment selection untuk order tersebut; PB-17 menangani status order.

### EF-04 — Katalog Tidak Tersedia
Database/configuration service gagal. PB-18 tidak menganggap metode cache stale sebagai aktif; PB-17 menampilkan gangguan sementara.

### EF-05 — Provider Mapping Invalid
Mapping tidak lengkap, duplicate active, atau channel code tidak dikenal. Metode diblokir dan admin menerima error untuk koreksi.

### EF-06 — Availability Stale
Pemeriksaan provider melewati freshness threshold. Metode dikeluarkan sampai status diperbarui.

### EF-07 — Provider Outage Total
Semua provider terkait tidak tersedia. Daftar kosong dikembalikan dan tidak ada payment attempt dibuat.

### EF-08 — Unauthorized Admin
Admin tidak memiliki permission. Perubahan ditolak dan dicatat sebagai security event.

### EF-09 — Approval Belum Ada
Admin mencoba mengaktifkan metode live tanpa approval/bukti aktivasi. Status tetap pending; tidak muncul pada checkout live.

### EF-10 — Duplicate Mapping
Kombinasi provider/channel/environment/currency memiliki mapping aktif ganda. Penyimpanan ditolak oleh unique constraint.

### EF-11 — Demo/Live Mismatch
Metode demo diminta pada live checkout atau sebaliknya. Request ditolak dan dicatat.

### EF-12 — Amount di Luar Batas
Order amount tidak memenuhi minimum/maximum provider. Metode tidak eligible; PB-17 meminta pilihan lain.

### EF-13 — Method Disabled Between Selection and Initiation
PB-19 revalidasi menemukan metode nonaktif. Payment initiation ditolak; PB-17 refresh katalog.

### EF-14 — Configuration Concurrency Conflict
Dua admin mengubah versi konfigurasi bersamaan. Optimistic locking menolak perubahan stale; admin diminta refresh.

### EF-15 — Audit Service Unavailable
Perubahan konfigurasi kritis tidak boleh dipublikasikan bila audit wajib gagal. Sistem rollback atau menahan status pending dan mencoba ulang.

### EF-16 — Secret Reference Missing
Provider mapping menunjuk secret reference yang tidak tersedia di secret manager. Metode tidak dapat diaktifkan; tidak ada fallback plaintext.

### EF-17 — Invalid Fee Disclosure
Konfigurasi biaya tidak lengkap atau tidak sesuai persetujuan. Metode tidak eligible sampai disclosure diperbaiki.

### EF-18 — Provider Capability Revoked
Provider mencabut dukungan channel. PB-18 menonaktifkan initiation baru; payment attempt yang sudah ada tetap dipantau PB-19 sesuai aturan provider.

### EF-19 — Unauthorized Direct API Call
Client mencoba mengubah `is_active`, provider mapping, atau environment secara langsung. Backend menolak; semua perubahan harus melalui admin endpoint terotorisasi.

## 10. Postconditions

### Sukses — Jalur pengguna
- PB-17 memperoleh daftar metode eligible dan pengguna memilih reference yang valid.
- PB-19 menerima pilihan dan melakukan revalidation sebelum payment initiation.
- PB-18 tidak menyimpan payment attempt/status atau mengaktifkan entitlement.

### Sukses — Jalur admin
- Versi konfigurasi dan status history tersimpan.
- Audit event tercatat melalui PB-30.
- Metode live hanya muncul jika prasyarat dan approval terpenuhi.

### Gagal
- Tidak ada metode yang tidak eligible ditawarkan.
- Tidak ada payment attempt atau entitlement yang dibuat oleh PB-18.
- Kegagalan dan alasan aman dapat ditelusuri.

## 11. Business Rules

1. Pembayaran hanya untuk layanan OrcaPedia; investasi reksa dana dilakukan di APERD.
2. Metode target mengikuti BR-29, tetapi ketersediaan aktual mengikuti BR-30.
3. Status pembayaran milik PB-19.
4. Aktivasi akses hanya setelah payment verified (BR-32–BR-34).
5. Riwayat pembayaran tersedia melalui PB-17/PB-19 (BR-35).
6. Metode demo dan live harus terisolasi.
7. Revalidation wajib dilakukan sebelum payment initiation.
8. Tidak menyimpan credential sensitif.

## 12. Mermaid Flowchart

```mermaid
flowchart TD
    A([Pengguna di Checkout PB-17]) --> B[PB-17 mengirim order context]
    B --> C[PB-18 validasi request dan caller]
    C --> D{Request valid?}
    D -- Tidak --> E[Return validation error]
    D -- Ya --> F[Ambil katalog dan provider mapping]
    F --> G[Filter status, provider, currency, order type, environment, amount, freshness]
    G --> H{Ada metode eligible?}
    H -- Tidak --> I[Tampilkan metode tidak tersedia]
    H -- Ya --> J[Tampilkan metode aktif dan disclosure]
    J --> K[Pengguna memilih metode]
    K --> L[PB-17 meneruskan method reference ke PB-19]
    L --> M[PB-19 revalidasi metode]
    M --> N{Metode masih eligible?}
    N -- Tidak --> O[Refresh pilihan metode]
    O --> F
    N -- Ya --> P[PB-19 membuat payment attempt/instruction]
    P --> Q[PB-17 menampilkan instruksi]
    Q --> R([Payment status dikelola PB-19])

    S([Admin mengelola metode]) --> T[Validasi sesi dan RBAC PB-30]
    T --> U{Permission valid?}
    U -- Tidak --> V[Tolak dan audit]
    U -- Ya --> W[Ubah katalog/provider mapping]
    W --> X{Bukti aktivasi dan approval lengkap?}
    X -- Tidak --> Y[PLANNED / PENDING_APPROVAL]
    X -- Ya --> Z[Publish konfigurasi versi baru]
    Z --> AA[Catat status history dan audit]
    AA --> AB([Metode efektif untuk request berikutnya])
```
