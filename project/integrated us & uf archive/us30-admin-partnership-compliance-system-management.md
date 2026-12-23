# US-30: Admin, Partnership, Compliance & System Management

## 1. Identitas User Story

| Atribut | Keterangan |
|---|---|
| ID User Story | US-30 |
| ID Product Backlog | PB-30 |
| Nama fitur | Admin, Partnership, Compliance & System Management |
| Prioritas | Must |
| Urutan prioritas master | 9 |
| Fase rekomendasi | Fondasi Phase 1; pengelolaan B2B lanjutan Phase 3 |
| Aktor utama | Administrator atau petugas internal yang diberi kewenangan |
| Aktor pendukung | Content Manager, Compliance Officer, Partnership Manager (saat modul B2B diaktifkan), layanan domain PB-02–PB-29, dan sistem monitoring |
| Kebutuhan database | Perlu |
| Sumber utama | PRD OrcaPedia v1.0, Master Product Backlog OrcaPedia 30 PB, PB-02, PB-03, PB-04, PB-08 |

## 2. User Story

**Sebagai administrator atau petugas yang berwenang, saya ingin mengelola pengguna, konten dan kurikulum edukasi, data reksa dana, Manajer Investasi, APERD, paket subscription, konfigurasi sistem, serta aktivitas kemitraan edukasi B2B, sekaligus memantau aspek persetujuan pengguna, disclaimer, keamanan, dan audit aktivitas, agar operasional OrcaPedia dapat dikelola secara terpusat, tertib, terkontrol, dan mendukung pemenuhan ketentuan yang berlaku.**

## 3. Tujuan dan Batas Fitur

PB-30 menyediakan lapisan administrasi dan kontrol terpusat untuk mengakses kapabilitas operasional OrcaPedia sesuai kewenangan. PB-30 bukan pemilik ulang seluruh data bisnis. Perubahan konten, subscription, pembayaran, data reksa dana, APERD, dan availability harus dijalankan melalui modul/service pemilik data masing-masing.

Cakupan fitur:

1. Admin dashboard dan ringkasan operasional.
2. Pengelolaan akun, role, permission, serta status akses petugas internal.
3. Akses administrasi ke modul pengguna, konten, kurikulum, kuota, subscription, order, pembayaran, master data reksa dana/MI/Bank Kustodian/APERD, dan pemetaan availability melalui layanan pemilik.
4. Pengelolaan versi dokumen kebijakan, terms, privacy notice, disclaimer, dan referensi consent.
5. Audit log terpusat untuk aktivitas penting dan perubahan konfigurasi.
6. Monitoring status layanan, integrasi, anomali, dan kegagalan proses dengan data observabilitas yang sesuai.
7. Pengelolaan institusi/mitra, perjanjian, program edukasi, materi, sponsorship, dan disclosure B2B sesuai kesiapan fase.
8. Kontrol kepatuhan dan feature gate agar fitur komersial yang memerlukan izin/perjanjian tidak aktif sebelum persyaratannya dipenuhi.

## 4. Aktor dan Kewenangan

| Aktor/role konseptual | Kewenangan yang disarankan | Batasan |
|---|---|---|
| SUPER_ADMIN | Mengelola konfigurasi akses dan penugasan role tingkat tinggi; akses penuh hanya sesuai kebijakan internal. | Tidak boleh mengabaikan audit; aktivitas sensitif tetap tercatat. |
| ADMIN | Operasional akun, status data, konfigurasi operasional, dan pemantauan sesuai permission. | Tidak otomatis berhak mengubah konfigurasi legal, konten compliance, atau perizinan. |
| CONTENT_MANAGER | Mengelola artikel, video, kategori, level, kurikulum, kuis, serta learning unit melalui PB-09–PB-14. | Hak publish/approve dapat dipisahkan dari hak edit. |
| COMPLIANCE_OFFICER | Meninjau dokumen kebijakan, disclaimer, label sponsorship, materi berisiko, dan status compliance gate. | Tidak mengubah catatan persetujuan historis pengguna. |
| PARTNERSHIP_MANAGER | Mengelola data institusi/mitra dan program B2B setelah modul/fase diaktifkan. | Tidak mengelola payroll, potongan gaji, dana, atau akun investasi karyawan. |
| SUPPORT_OPERATOR (opsional) | Akses baca terbatas untuk membantu pemeriksaan status akun/order/tiket. | Tidak dapat melihat password/hash, OTP, token, jawaban finansial mentah, atau melakukan perubahan keuangan. |

Daftar role di atas adalah rancangan awal RBAC yang perlu disetujui Product Owner dan pemilik kontrol keamanan. Role tidak boleh ditentukan hanya berdasarkan nama jabatan di frontend. Backend harus mengevaluasi permission spesifik pada setiap aksi.

## 5. Acceptance Criteria

### AC-01 — Akses Admin Memerlukan Sesi Valid

**Given** petugas membuka admin dashboard, **When** sistem memproses permintaan, **Then** PB-30 memvalidasi sesi aktif melalui PB-03 dan menolak akses jika sesi tidak valid, kedaluwarsa, atau dicabut.

### AC-02 — Otorisasi Dilakukan di Server

**Given** petugas memiliki sesi valid, **When** petugas membuka menu atau menjalankan aksi, **Then** backend memeriksa role dan permission petugas pada resource serta action yang diminta; menyembunyikan tombol di frontend tidak dianggap sebagai kontrol otorisasi.

### AC-03 — Prinsip Default Deny dan Least Privilege

**Given** sebuah role tidak memiliki permission yang relevan, **When** petugas mencoba membaca atau mengubah resource, **Then** sistem menolak aksi tersebut dan tidak mengungkap data yang tidak diizinkan.

### AC-04 — Role dan Permission Dapat Dikelola oleh Pihak Berwenang

**Given** super administrator yang memiliki permission pengelolaan akses membuka modul RBAC, **When** ia membuat atau memperbarui role/permission, **Then** perubahan divalidasi, disimpan sebagai konfigurasi akses, dan menghasilkan audit event.

### AC-05 — Penugasan Role Memiliki Jejak

**Given** petugas berwenang memberikan atau mencabut role pengguna internal, **When** penugasan disimpan, **Then** sistem mencatat penerima role, role, pemberi, waktu mulai/akhir, status, dan alasan perubahan.

### AC-06 — Pencegahan Eskalasi Hak Akses Sendiri

**Given** petugas mencoba memberikan role atau permission yang meningkatkan kewenangannya sendiri, **When** backend memvalidasi permintaan, **Then** sistem menolak aksi tersebut kecuali terdapat prosedur kontrol terpisah yang secara eksplisit disetujui; setiap percobaan dicatat sebagai security event.

### AC-07 — Pengelolaan Akun Menggunakan Sumber Data Pengguna

**Given** administrator membuka daftar pengguna, **When** sistem menampilkan atau memperbarui status akun yang diizinkan, **Then** PB-30 menggunakan `users` dan layanan akun pemiliknya; PB-30 tidak membuat tabel akun pengguna duplikat atau menampilkan password hash, OTP, maupun token sesi.

### AC-08 — Pengelolaan Konten Menggunakan Modul Pemilik

**Given** Content Manager mengelola artikel, video, kategori, level, kuis, atau kurikulum, **When** petugas menyimpan perubahan, **Then** perubahan diteruskan melalui modul pemilik PB-09–PB-14 dan mengikuti workflow publikasi serta metadata konten yang ditetapkan modul tersebut.

### AC-09 — Metadata Konten Wajib Terjaga

**Given** konten akan dipublikasikan atau diperbarui, **When** status publikasi diproses, **Then** sistem memastikan metadata owner/reviewer, status publikasi, tanggal pembaruan, dan referensi sumber eksternal tersedia sesuai BR-49.

### AC-10 — Pengelolaan Kuota dan Entitlement Tidak Mengubah Ledger Langsung

**Given** petugas yang berwenang memeriksa atau mengelola kuota Level 2, kredit Level 3, dan akses FFS Lab, **When** aksi administratif dilakukan, **Then** PB-30 memanggil layanan entitlement pemilik dan tidak mengubah ledger/kuota melalui query langsung atau nilai frontend.

### AC-11 — Paket, Order, dan Pembayaran Menggunakan Modul Pemilik

**Given** petugas memiliki permission atas paket atau operasional transaksi layanan Orca, **When** petugas membuka atau melakukan aksi, **Then** PB-30 menggunakan PB-15–PB-20; PB-30 tidak membuat duplikasi paket, order, pembayaran, subscription, atau entitlement.

### AC-12 — Status Pembayaran Tidak Dapat Dipaksakan dari Admin UI

**Given** petugas melihat transaksi dengan status Pending/Failed/Expired/Canceled, **When** petugas mencoba mengubahnya menjadi Success hanya melalui UI administrasi, **Then** sistem menolak perubahan tanpa verifikasi dan mekanisme rekonsiliasi yang sah pada layanan pembayaran; audit event mencatat upaya tersebut.

### AC-13 — Master Data Reksa Dana dan APERD Mengikuti Data Owner

**Given** petugas mengelola katalog produk, Manajer Investasi, Bank Kustodian, APERD, sumber data, atau availability, **When** perubahan disimpan, **Then** PB-30 menggunakan modul pemilik PB-24–PB-28 dan mempertahankan sumber, waktu pembaruan, serta pemetaan availability per APERD.

### AC-14 — Availability Tidak Boleh Diubah Menjadi Available Tanpa Verifikasi

**Given** data ketersediaan produk belum terverifikasi atau telah usang, **When** petugas mencoba mempublikasikan status Available, **Then** sistem menolak atau mempertahankan status non-Available sampai bukti/sumber verifikasi yang disyaratkan tersedia.

### AC-15 — Dokumen Kebijakan Memiliki Versi

**Given** Compliance Officer mengelola terms, privacy notice, consent text, atau disclaimer, **When** dokumen baru diterbitkan, **Then** sistem menyimpan kode dokumen, versi, status, tanggal efektif, reviewer/approver, dan referensi konten dokumen; versi yang pernah digunakan tidak ditimpa.

### AC-16 — Riwayat Consent Pengguna Tidak Diedit oleh Admin

**Given** petugas meninjau persetujuan pengguna, **When** catatan `user_consents` ditampilkan, **Then** catatan historis bersifat read-only; koreksi atau pencabutan harus mengikuti mekanisme perubahan yang menghasilkan catatan baru dan mempertahankan histori.

### AC-17 — Consent Tertaut pada Versi Dokumen yang Ditampilkan

**Given** pengguna menerima atau menarik persetujuan, **When** sistem merekam tindakan, **Then** PB-02/PB-04 tetap menjadi pemilik catatan `user_consents` dan PB-30 menyediakan referensi dokumen/versi yang dapat ditelusuri; PB-30 tidak membuat tabel consent duplikat.

### AC-18 — Disclaimer dan Disclosure Sponsor Jelas

**Given** dokumen disclaimer atau materi sponsorship ditampilkan kepada pengguna, **When** konten dipublikasikan, **Then** versi disclaimer serta label sponsor tersedia dan terlihat pada konteks yang relevan; materi sponsor dipisahkan dari ranking/perbandingan organik.

### AC-19 — Audit Log untuk Perubahan Penting

**Given** terjadi perubahan role, status akun, konfigurasi, publikasi konten, dokumen kebijakan, data produk, status program B2B, atau aksi administratif sensitif, **When** aksi diproses, **Then** sistem mencatat actor, action, resource, timestamp, outcome, correlation/request ID, dan metadata perubahan yang telah disanitasi.

### AC-20 — Audit Log Bersifat Append-Only

**Given** audit event sudah tersimpan, **When** administrator mencoba mengubah atau menghapus event melalui aplikasi, **Then** sistem menolak perubahan; koreksi dilakukan melalui event koreksi baru dan akses audit dibatasi.

### AC-21 — Data Sensitif Tidak Masuk Audit Log

**Given** sistem membentuk audit event, **When** metadata disimpan, **Then** password, password hash, OTP plaintext, session token, payment secret, kredensial bank/e-wallet, jawaban finansial mentah, dan payload pribadi yang tidak diperlukan tidak dicatat.

### AC-22 — Konfigurasi Sistem Memiliki Versi dan Status

**Given** petugas berwenang memperbarui konfigurasi operasional non-secret, **When** konfigurasi disimpan, **Then** sistem mempertahankan versi sebelumnya, status draft/aktif/arsip, waktu efektif, pembuat, reviewer bila diwajibkan, dan audit event.

### AC-23 — Secret Tidak Dikelola sebagai Konfigurasi Biasa

**Given** petugas mencoba menyimpan API key, credential, token payment gateway, atau secret integrasi ke konfigurasi PB-30, **When** sistem memvalidasi data, **Then** sistem menolak penyimpanan secret dan mengarahkan pengelolaan secret ke mekanisme secret management di luar database bisnis/repository.

### AC-24 — Monitoring Tidak Membocorkan Detail Rahasia

**Given** administrator membuka monitoring sistem, **When** status service, integrasi, job, atau error ditampilkan, **Then** sistem menyajikan status, waktu kejadian, severity, dan correlation ID tanpa membuka secret, token, password, atau payload pribadi yang tidak perlu.

### AC-25 — B2B Partnership Mengikuti Tahap Aktivasi

**Given** fungsi B2B belum diaktifkan pada fase/konfigurasi yang disetujui, **When** petugas membuka menu B2B, **Then** sistem menampilkan status belum tersedia atau akses ditolak dan tidak mengaktifkan operasi program B2B secara prematur.

### AC-26 — Data Mitra dan Program B2B Dapat Ditelusuri

**Given** modul B2B telah diaktifkan dan petugas memiliki permission, **When** petugas mengelola institusi/mitra, perjanjian, periode program, materi, atau sponsorship, **Then** sistem menyimpan referensi mitra, status perjanjian, periode program, materi yang digunakan, penanggung jawab, dan metadata disclosure.

### AC-27 — B2B Tidak Menjadi Payroll atau Pengelolaan Dana

**Given** petugas mengonfigurasi program edukasi B2B, **When** program disimpan, **Then** sistem tidak menyediakan fitur pemotongan gaji, payroll orchestration, penitipan dana, pengelolaan rekening investasi, atau transaksi investasi karyawan.

### AC-28 — Referral dan Agregasi Memiliki Compliance Gate

**Given** operasi referral/agregasi komersial belum memperoleh persetujuan legal/compliance dan pemenuhan prasyarat izin/perjanjian yang berlaku, **When** administrator mencoba mengaktifkan fitur komersial, **Then** sistem mempertahankan feature gate nonaktif dan tidak menganggap perubahan konfigurasi admin sebagai bukti izin.

### AC-29 — Aktivitas Komersial dan Konflik Kepentingan Transparan

**Given** terdapat sponsorship, komisi, atau insentif mitra, **When** materi/fitur terkait ditampilkan, **Then** disclosure ditampilkan dengan jelas dan faktor komersial tidak diam-diam mengubah metodologi filter, ranking, atau hasil perbandingan.

### AC-30 — Pemrosesan Data Mitra Mengikuti Dasar yang Sah

**Given** data pengguna akan diteruskan ke mitra/APERD, **When** petugas atau sistem meminta pertukaran data, **Then** sistem memeriksa dasar pemrosesan, informasi kepada pengguna, dan consent bila consent menjadi dasar yang digunakan; data hanya dibagikan sesuai kontrak dan tujuan yang disetujui.

### AC-31 — Monitoring Kegagalan Parsial

**Given** salah satu layanan domain, provider data, atau integrasi tidak tersedia, **When** dashboard admin dimuat, **Then** komponen terkait menampilkan status unavailable/degraded dengan waktu pemeriksaan terakhir dan tidak menggantinya dengan nilai seolah-olah sukses.

### AC-32 — Perubahan Administratif Memiliki Hasil yang Dapat Ditelusuri

**Given** operasi tulis berhasil atau gagal, **When** backend mengembalikan respons, **Then** pengguna admin menerima outcome yang jelas dan correlation ID yang dapat dipakai untuk pemeriksaan audit/monitoring tanpa menampilkan informasi sensitif.

## 6. Business Rules Terkait

- **BR-02 sampai BR-04:** OrcaPedia bukan MI/APERD, tidak menerima/menahan dana investasi, dan KYC/transaksi reksa dana berlangsung pada APERD.
- **BR-05:** Aksi personal memerlukan akun dan autentikasi yang sesuai.
- **BR-28 sampai BR-35:** Administrasi metode bayar, order, status pembayaran, aktivasi subscription, bukti transaksi, dan idempotency harus mengikuti modul pemilik; pembayaran layanan Orca terpisah dari investasi.
- **BR-36 sampai BR-39:** Data produk harus memiliki sumber dan timestamp; demo dilabeli; availability diverifikasi per APERD.
- **BR-40 sampai BR-43:** Kinerja historis/disclaimer, metodologi transparan, netralitas ranking, dan peringatan edukatif.
- **BR-44 sampai BR-48:** Referral, pengungkapan alur ke APERD, dasar pemrosesan data, dan conversion tracking hanya sesuai perjanjian/integrasi yang tersedia.
- **BR-49 sampai BR-54:** Kepemilikan/review konten, sponsorship disclosure, larangan klaim return pasti, batas edukasi vs nasihat, privasi, serta compliance gate aktivitas PAJK.

## 7. Batas Tanggung Jawab Antar-PB

| Domain | Modul pemilik/source of truth | Peran PB-30 |
|---|---|---|
| Akun pengguna dan verifikasi | PB-02, PB-03, PB-04 | Admin lookup/status terbatas dan role petugas; tidak menggandakan akun/OTP/session. |
| Artikel, video, kurikulum, kuis, learning unit | PB-09–PB-14 | Menyediakan akses admin berdasarkan role; metadata dan lifecycle berada di modul konten. |
| Kuota, paket, pembelian konten, order, pembayaran, subscription | PB-12, PB-13, PB-15–PB-20 | Memanggil service pemilik; tidak menulis ledger/order/payment langsung. |
| FFS Lab dan entitlement | PB-21–PB-23 | Kontrol akses admin dan monitoring; data analisis tetap dimiliki modul FFS. |
| Reksa dana, MI, kustodian, APERD, availability | PB-24–PB-28 | Menyediakan administrasi melalui service pemilik dan menjaga sumber/timestamp. |
| Referral dan handoff | PB-29 | Mengaktifkan hanya setelah prasyarat legal, kontrak, dan mekanisme tersedia. |
| Consent akun | PB-02/PB-04 (`user_consents`) | Kelola versi dokumen; baca histori consent; tidak mengubah histori secara langsung. |
| Audit dan RBAC terpusat | PB-30 | Source of truth untuk role/permission admin dan audit platform. |
| Program edukasi B2B | PB-30 | Kelola data mitra/program/materi/sponsorship sesuai fase aktivasi. |

## 8. Asumsi dan Keputusan Tertunda

1. Role konseptual pada dokumen ini merupakan usulan awal dan harus disahkan Product Owner serta security/compliance owner.
2. Matriks permission per resource/action harus ditetapkan sebelum implementasi backend; akses UI saja tidak cukup.
3. Definisi aksi yang membutuhkan approval kedua (four-eyes control), retensi audit, prosedur break-glass, dan frekuensi access review belum ditetapkan PRD.
4. Penanganan monitoring memakai observability/logging platform yang dipilih dalam `tech-stack.md`; PB-30 tidak harus menyimpan seluruh telemetry mentah ke database transaksi.
5. B2B administration lebih luas disiapkan untuk Phase 3; pada Phase 1 hanya fondasi RBAC, audit, compliance controls, dan admin dasar yang diprioritaskan.
6. Portal mandiri institusi, HRIS, payroll, pemotongan gaji, wallet korporasi, dan pengelolaan uang karyawan berada di luar scope.
7. Legal/compliance review menentukan status izin, kewajiban, dan kapan aktivitas referral/agregasi dapat diaktifkan. PB-30 hanya menegakkan status gate yang telah diputuskan pihak berwenang.
8. Jenis dokumen, redaksi, pemilik, approval workflow, serta jadwal review terms/privacy/disclaimer harus dikonfirmasi.
9. Daftar informasi yang boleh tampil pada layar support/admin dan masking data sensitif ditetapkan bersama pemilik privasi/security.

## 9. Definition of Done Dokumentasi

- Sesi petugas divalidasi oleh PB-03.
- RBAC dievaluasi di server dengan default deny.
- Tidak ada tabel duplikat untuk akun, content, subscription, payment, atau mutual fund master data.
- Perubahan sensitif menghasilkan audit event yang tersanitasi.
- Policy document versioning terhubung dengan histori consent tanpa mengubah catatan lama.
- B2B, referral, dan data sharing mematuhi feature gate serta tahap aktivasi.
- Mermaid flow pada UF-30 menggambarkan alur utama dan memiliki PNG pendamping.
