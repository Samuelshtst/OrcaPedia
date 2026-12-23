# UF-30: User Flow — Admin, Partnership, Compliance & System Management

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-30 |
| ID Product Backlog | PB-30 |
| ID User Story | US-30 |
| Nama fitur | Admin, Partnership, Compliance & System Management |
| Aktor utama | Administrator/petugas internal yang berwenang |
| Aktor pendukung | SUPER_ADMIN, ADMIN, CONTENT_MANAGER, COMPLIANCE_OFFICER, PARTNERSHIP_MANAGER, SUPPORT_OPERATOR (usulan role); service domain PB-02–PB-29; observability platform |
| Trigger | Petugas membuka admin dashboard atau menjalankan aksi administratif |
| Kondisi awal | Akun petugas aktif, sesi valid, role/permission telah diberikan, serta modul/fase target diaktifkan |
| Hasil akhir | Dashboard/aksi admin berhasil ditampilkan/diproses atau ditolak dengan alasan yang tercatat sesuai kebijakan audit |

## 2. Tujuan User Flow

Menjelaskan proses autentikasi, otorisasi, pengambilan dashboard, pemilihan domain operasional, validasi permission dan business rule, pelaksanaan perubahan melalui service pemilik data, pencatatan audit, serta pengendalian modul B2B dan aktivitas komersial.

## 3. Aktor dan Sistem

- **Administrator/petugas:** menggunakan admin dashboard sesuai role yang dimiliki.
- **PB-03 Authentication & Session Management:** memvalidasi sesi petugas.
- **PB-30 Admin/RBAC Service:** memeriksa role/permission dan menjadi sumber role admin serta audit log.
- **Domain services:** menjadi sumber data dan pemilik perubahan akun, konten, entitlement, order, pembayaran, produk, APERD, dan referral.
- **Policy/Compliance Service:** menyediakan versi dokumen, disclaimer, consent reference, dan status feature gate yang telah disahkan.
- **Observability platform:** menyediakan status service, job, integrasi, dan error metadata.

## 4. Preconditions (Kondisi Awal)

1. Petugas memiliki akun internal yang aktif pada `users`.
2. Petugas sudah login dan memiliki sesi yang belum kedaluwarsa/tidak dicabut.
3. Satu atau lebih role/permission telah ditetapkan melalui mekanisme yang disetujui.
4. Admin dashboard tersedia pada environment yang dituju.
5. Service pemilik domain telah menyediakan API/kontrak admin yang diperlukan.
6. Modul B2B atau fungsi komersial hanya dapat dibuka jika fase dan compliance gate terkait telah diaktifkan.

## 5. Trigger

Petugas membuka halaman admin dashboard, membuka menu administrasi tertentu, atau mengirim permintaan baca/tulis atas resource yang berada dalam kewenangannya.

## 6. Main Flow — Alur Utama

1. Petugas membuka route admin dashboard.
2. Frontend mengirim request ke backend dengan sesi autentikasi yang dikelola PB-03.
3. Backend memvalidasi sesi, status akun, dan identitas petugas. User ID berasal dari session context, bukan dipercaya dari parameter browser.
4. PB-30 mengambil role dan permission aktif petugas dari RBAC service.
5. Backend menolak akses jika sesi tidak valid, akun tidak aktif, atau petugas tidak mempunyai permission dasar untuk membuka dashboard.
6. Jika valid, sistem menyusun dashboard berdasarkan permission, status modul, dan data ringkasan operasional yang diizinkan.
7. Petugas memilih domain/menu, misalnya pengguna, konten, subscription, transaksi, data produk, dokumen kebijakan, audit, monitoring, atau B2B.
8. Backend mengidentifikasi resource dan action yang diminta (misalnya READ, CREATE, UPDATE, PUBLISH, APPROVE, REVOKE, CONFIGURE).
9. RBAC service memeriksa permission spesifik untuk resource/action. Pemeriksaan dilakukan kembali pada setiap API, bukan hanya saat menu ditampilkan.
10. Sistem memeriksa feature gate dan tahap aktivasi modul. Menu B2B lanjutan atau referral/agregasi komersial tidak dapat dijalankan ketika belum diaktifkan secara sah.
11. Untuk permintaan baca, backend mengambil informasi melalui service pemilik data. Data sensitif dimasking/minimasi sesuai permission dan tujuan akses.
12. Untuk permintaan tulis, backend memvalidasi input, status objek, aturan domain, sumber data, versi, serta prasyarat compliance/approval bila berlaku.
13. Jika perubahan milik domain lain, PB-30 meneruskan perintah melalui API/service pemilik. PB-30 tidak melakukan direct database write pada tabel domain tersebut.
14. Service pemilik memproses perubahan dalam transaksi yang sesuai dan mengembalikan outcome serta identifier objek/correlation ID.
15. PB-30 membentuk audit event dengan actor, action, resource, waktu, outcome, correlation ID, dan metadata yang telah disanitasi.
16. Audit event disimpan melalui mekanisme audit terpusat. Untuk perubahan penting, perubahan bisnis tidak dianggap selesai sebelum pencatatan audit yang diwajibkan berhasil/dapat dipastikan durable.
17. Backend mengembalikan respons sukses/gagal beserta ringkasan hasil yang tidak membocorkan data rahasia.
18. Frontend memperbarui tampilan dan menampilkan notifikasi outcome serta correlation ID bila relevan.
19. Flow selesai. Petugas dapat melanjutkan aktivitas lain sesuai permission yang dimiliki.

## 7. Alternative Flow — Alur Alternatif

### AF-01 — Petugas Hanya Memiliki Hak Baca

1. Petugas memilih modul dan meminta data.
2. RBAC menemukan permission READ, tetapi tidak menemukan permission CREATE/UPDATE/PUBLISH/APPROVE.
3. Sistem menampilkan data sesuai batas baca dan masking.
4. Tombol aksi tulis tidak ditampilkan, dan API tetap menolak bila dipanggil langsung.

### AF-02 — Petugas Mengelola Penugasan Role

1. SUPER_ADMIN/petugas khusus membuka RBAC management.
2. Sistem memvalidasi permission pengelolaan role.
3. Petugas memilih user internal, role, masa berlaku, dan alasan.
4. Sistem memvalidasi larangan self-escalation dan aturan penugasan.
5. Role assignment dibuat/diperbarui dan audit event dicatat.
6. Permission efektif diperbarui sesuai waktu/status assignment.

### AF-03 — Petugas Menonaktifkan Role

1. Petugas memilih role assignment aktif.
2. Sistem memvalidasi kewenangan dan memastikan tidak menghilangkan kontrol minimum secara tidak sengaja.
3. Assignment diubah menjadi revoked/expired, bukan dihapus fisik.
4. Sistem mencatat actor, alasan, waktu, dan dampak pencabutan.

### AF-04 — Pengelolaan Konten dan Kurikulum

1. Content Manager membuka modul konten.
2. PB-30 memeriksa permission terkait.
3. Request diteruskan ke PB-09–PB-14.
4. Modul pemilik memvalidasi owner/reviewer, sumber, level, status kurikulum, dan workflow publikasi.
5. Perubahan disimpan oleh modul pemilik; PB-30 menerima outcome dan memastikan audit event tersedia.

### AF-05 — Pengelolaan Paket, Kuota, dan Subscription

1. Petugas membuka paket atau benefit.
2. Sistem memeriksa permission.
3. PB-30 mengambil data dari PB-12/PB-13/PB-15/PB-20/PB-21.
4. Perubahan konfigurasi yang diizinkan dikirim ke service pemilik dan divalidasi terhadap order/subscription yang sedang berjalan.
5. Sistem menampilkan hasil serta versi konfigurasi yang aktif.

### AF-06 — Pemeriksaan Order dan Pembayaran

1. Petugas membuka transaksi layanan Orca.
2. Sistem menampilkan data status yang dimasking dari PB-17–PB-19.
3. Jika status memerlukan rekonsiliasi, petugas membuat permintaan/menjalankan prosedur yang disetujui pada modul pembayaran.
4. Admin UI tidak boleh langsung mengubah Pending menjadi Success tanpa verifikasi provider/server-side.
5. Hasil pemeriksaan dicatat di audit log.

### AF-07 — Pengelolaan Data Produk, MI, Kustodian, dan APERD

1. Petugas membuka master data produk/distribusi.
2. PB-30 memeriksa permission dan meneruskan operasi ke PB-24–PB-28.
3. Service pemilik memvalidasi sumber, tanggal pembaruan, relasi produk–APERD, dan bukti verifikasi availability.
4. Data yang belum terverifikasi tidak ditandai Available.
5. Perubahan disimpan melalui modul pemilik dan dicatat pada audit log.

### AF-08 — Menerbitkan Versi Dokumen Kebijakan/Disclaimer

1. Compliance Officer membuat draft dokumen atau versi baru.
2. Sistem menyimpan metadata dokumen, versi, content reference, tanggal efektif, owner, dan status review.
3. Dokumen melalui review/approval sesuai workflow yang dikonfigurasi.
4. Versi yang disetujui dipublikasikan sebagai versi baru; versi lama tetap tersedia untuk histori.
5. PB-02/PB-04 tetap menyimpan catatan consent pengguna yang merujuk versi yang dilihat saat tindakan dilakukan.

### AF-09 — Membaca Histori Consent

1. Compliance Officer membuka histori consent pengguna dengan alasan akses yang sah.
2. Sistem memeriksa permission dan meminimalkan data yang ditampilkan.
3. Data dibaca dari `user_consents`.
4. Histori bersifat read-only pada PB-30; koreksi/pencabutan dilakukan melalui mekanisme yang menambahkan record baru.
5. Akses sensitif dicatat sesuai kebijakan audit.

### AF-10 — Meninjau Audit Log

1. Petugas berwenang membuka audit explorer.
2. Sistem memvalidasi permission `AUDIT_READ`.
3. Petugas menyaring berdasarkan waktu, actor, action, resource, outcome, atau correlation ID.
4. Sistem hanya menampilkan metadata yang boleh diakses dan menghapus/masking data sensitif.
5. Audit event tidak dapat diedit atau dihapus dari UI.

### AF-11 — Melihat Status Sistem/Integrasi

1. Administrator membuka monitoring.
2. Sistem mengambil health/status dari observability platform.
3. Tiap komponen ditampilkan dengan status, waktu pemeriksaan, severity, dan correlation ID terakhir yang relevan.
4. Komponen yang tidak memiliki data ditandai unavailable/unknown, bukan healthy secara asumsi.

### AF-12 — Pengelolaan B2B Setelah Fase Diaktifkan

1. Partnership Manager membuka B2B management.
2. Backend memeriksa permission dan feature gate fase B2B.
3. Petugas membuat/memperbarui institusi/mitra, perjanjian, program, periode, materi, dan disclosure sponsorship.
4. Sistem memeriksa status/masa berlaku perjanjian dan status program.
5. Materi sponsor diberi disclosure yang jelas serta dipisahkan dari ranking/perbandingan produk.
6. Perubahan disimpan dan diaudit.

### AF-13 — Program B2B Belum Aktif

1. Petugas membuka menu B2B sebelum modul diaktifkan.
2. Backend mengembalikan status NOT_ENABLED/NOT_AVAILABLE.
3. Tidak ada record program atau pengiriman data mitra yang dibuat.
4. Dashboard menampilkan status fase/akses yang sesuai.

### AF-14 — Compliance Gate Referral/Agregasi Belum Terpenuhi

1. Administrator membuka konfigurasi referral/agregasi komersial.
2. Sistem meminta status prasyarat dari compliance/legal control yang berwenang.
3. Jika prasyarat izin, kontrak, data source, dan mekanisme belum dikonfirmasi, feature gate tetap nonaktif.
4. Tidak ada tautan komersial/komisi yang diaktifkan.
5. Perubahan gate dan alasan dicatat.

### AF-15 — Data Sumber Bertanda Demo

1. Service pemilik mengirim data dengan penanda demo/mock.
2. PB-30 meneruskan penanda dan status sumber ke dashboard.
3. Frontend menampilkan label demo/simulasi.
4. Data tidak dianggap sebagai data produksi atau transaksi nyata.

### AF-16 — Petugas Mengakses Data yang Sudah Dimasking

1. Petugas meminta detail pengguna/transaksi.
2. Sistem memeriksa permission detail dan tujuan akses.
3. Sistem mengembalikan hanya atribut yang diperlukan dengan masking pada field yang dibatasi.
4. Petugas dapat meminta akses tambahan melalui role/approval yang berlaku, bukan mengubah parameter frontend.

## 8. Exception Flow — Kondisi Pengecualian

### EF-01 — Sesi Tidak Valid/Kedaluwarsa

1. PB-03 menolak sesi.
2. PB-30 menghentikan request dan tidak mengirim data admin.
3. Frontend meminta petugas login kembali.

### EF-02 — Akun Petugas Suspended/Nonaktif

1. Backend menemukan status akun tidak mengizinkan akses.
2. Semua request admin ditolak meskipun token sesi masih ada.
3. Security event dicatat tanpa menyimpan token.

### EF-03 — Permission Tidak Memadai

1. RBAC tidak menemukan permission yang sesuai.
2. Backend mengembalikan forbidden.
3. Tidak ada perubahan data.
4. Upaya akses sensitif dicatat sesuai kebijakan.

### EF-04 — Percobaan Self-Escalation

1. Petugas mencoba memberikan role/permission yang dapat meningkatkan hak akses dirinya sendiri.
2. Backend mendeteksi self-escalation.
3. Permintaan ditolak dan security event dicatat.

### EF-05 — Service Pemilik Domain Tidak Tersedia

1. PB-30 meneruskan request tetapi service domain timeout/unavailable.
2. Tidak ada fallback write langsung ke database.
3. Dashboard menandai modul unavailable/degraded.
4. Sistem mengembalikan correlation ID untuk investigasi.

### EF-06 — Input Administratif Tidak Valid

1. Service memvalidasi field/relasi/status.
2. Satu atau lebih validasi gagal.
3. Tidak ada perubahan parsial yang melanggar konsistensi.
4. Sistem mengembalikan pesan validasi yang tidak membocorkan detail internal.

### EF-07 — Konflik Pembaruan Bersamaan

1. Dua petugas mengubah resource yang sama.
2. Versi/updated_at tidak sesuai dengan versi yang diharapkan.
3. Sistem menolak stale update atau meminta petugas memuat ulang.
4. Tidak ada perubahan yang menimpa data baru secara diam-diam.

### EF-08 — Audit Service Tidak Tersedia

1. Aksi penting selesai divalidasi tetapi audit event tidak dapat dipastikan tersimpan.
2. Untuk aksi high-risk, sistem tidak menyatakan perubahan selesai sampai pencatatan durable dipastikan.
3. Mekanisme transactional outbox/retry dapat digunakan sesuai arsitektur final.
4. Insiden dicatat/diangkat melalui jalur monitoring.

### EF-09 — Secret Dikirim pada Field Konfigurasi

1. Payload mengandung indikasi API key, token, password, private key, atau credential.
2. Backend menolak field atau mengarahkan ke secret manager yang disetujui.
3. Payload sensitif tidak disimpan pada audit log atau error log.

### EF-10 — Dokumen Kebijakan Tidak Lengkap

1. Versi dokumen tidak memiliki owner/reviewer, nomor versi, content reference, atau masa berlaku yang diwajibkan.
2. Sistem menolak publikasi.
3. Draft tetap dapat diperbaiki oleh petugas yang berwenang.

### EF-11 — Dokumen/Consent Historis Tidak Ditemukan

1. Petugas meminta versi dokumen yang dirujuk oleh catatan consent tetapi referensinya tidak ditemukan.
2. Sistem tidak mengganti dengan versi terkini.
3. Status ditandai missing/inconsistent dan dibuatkan temuan audit/operasional.

### EF-12 — Bukti Availability Produk Tidak Memadai

1. Petugas mengajukan status Available tanpa sumber atau verifikasi yang valid.
2. Service master data menolak publikasi status Available.
3. Status sebelumnya tetap berlaku atau diubah ke status non-available sesuai aturan modul pemilik.

### EF-13 — Payment Status Dimanipulasi dari UI

1. Request mencoba menandai pembayaran Success tanpa verifikasi provider/server-side.
2. Service pembayaran menolak aksi.
3. Tidak ada entitlement yang diaktifkan.
4. Upaya dicatat.

### EF-14 — B2B Belum Aktif atau Perjanjian Tidak Berlaku

1. Petugas mengakses modul B2B yang belum diaktifkan atau program tanpa perjanjian efektif.
2. Backend menolak pembuatan/publikasi program sesuai status gate.
3. Tidak ada pertukaran data pribadi atau konten sponsor yang ditayangkan.

### EF-15 — Referral/Agregasi Belum Memenuhi Legal Gate

1. Petugas mencoba mengaktifkan referral/komisi ketika status prasyarat belum cleared.
2. Sistem mempertahankan feature gate nonaktif.
3. Sistem menjelaskan bahwa persetujuan teknis admin bukan pengganti izin/kontrak.
4. Event dicatat.

### EF-16 — Observability Data Tidak Tersedia

1. Monitoring provider tidak merespons.
2. Sistem menampilkan status monitoring unavailable/last known timestamp.
3. Sistem tidak menganggap seluruh layanan healthy.
4. Aktivitas administratif lain tetap dapat berjalan jika layanan bisnis terkait tersedia.

## 9. Postconditions (Kondisi Akhir)

1. Setiap operasi baca/tulis hanya berjalan bagi petugas dengan sesi dan permission yang sesuai.
2. Perubahan data domain disimpan oleh service pemilik, bukan melalui duplikasi tabel atau direct database write dari PB-30.
3. Perubahan sensitif memiliki audit trail yang durable dan disanitasi.
4. Role assignment, dokumen kebijakan, konfigurasi, dan data B2B memiliki versi/status/waktu yang dapat ditelusuri.
5. Consent historis tidak diubah/dihapus oleh admin.
6. Data B2B dan fitur komersial hanya aktif jika fase, kontrak, dan compliance gate yang relevan telah terpenuhi.
7. Monitoring menampilkan status yang diketahui, termasuk unavailable/degraded/unknown bila data tidak tersedia.

## 10. Business Rules dan Security Controls

- **BR-02–BR-04:** Batas peran OrcaPedia; tidak ada custody dana investasi atau transaksi reksa dana.
- **BR-36–BR-39:** Sumber/timestamp data produk, label demo, availability per APERD, dan verifikasi.
- **BR-40–BR-43:** Kinerja historis, metodologi transparan, netralitas ranking, dan disclaimer/warning edukatif.
- **BR-44–BR-48:** Referral/handoff, disclosure, dasar pemrosesan, dan conversion tracking mengikuti kontrak/integrasi.
- **BR-49–BR-54:** Metadata dan review konten, sponsor disclosure, larangan jaminan return, batas nasihat, data privacy, dan legal gate PAJK.
- NFR Security: password/session aman, RBAC, secrets di luar repository/database bisnis, audit perubahan penting.
- NFR Privacy: minimisasi data, purpose limitation, consent traceability, dan akses data finansial terbatas.
- NFR Auditability: perubahan konfigurasi penting harus dapat ditelusuri.

## 11. Data yang Tidak Boleh Ditampilkan atau Dicatat

1. Password, password hash, OTP plaintext, session token, API secret, private key, atau credential payment gateway.
2. Password/PIN bank, kredensial e-wallet, data kartu pembayaran, atau akses rekening.
3. Jawaban asesmen/financial data mentah kepada role yang tidak memerlukan akses tersebut.
4. Data pengguna/mitra di luar tujuan akses dan kewenangan petugas.
5. Payload pribadi lengkap pada audit log, error message, atau monitoring.
6. Informasi yang memberi kesan bahwa OrcaPedia melakukan KYC, menyimpan dana investasi, atau mengeksekusi transaksi reksa dana.

## 12. Catatan Implementasi

- RBAC harus diperiksa pada backend/service boundary untuk setiap request.
- Gunakan satu sumber kebenaran untuk user, role assignment, content, product, subscription, payment, dan audit.
- Gunakan soft archive/status lifecycle untuk data bisnis yang perlu dipertahankan; jangan menghapus histori secara fisik tanpa kebijakan retensi yang disetujui.
- Untuk audit lintas-service, tentukan mekanisme durable delivery (misalnya transactional outbox + retry) pada `tech-stack.md`.
- Monitoring teknis dapat berada di platform observability; tidak perlu menyalin seluruh telemetry ke tabel bisnis.
- B2B partnership lanjutan merupakan aktivasi Phase 3 sesuai PRD; portal institusi mandiri/HRIS tidak termasuk.

## 13. Mermaid Flowchart

```mermaid
flowchart TD
    A([Mulai: Petugas membuka Admin Dashboard]) --> B[Validasi sesi dan status akun melalui PB-03]
    B --> C{Sesi valid dan akun aktif?}
    C -- Tidak --> X[Tolak akses dan minta login kembali]
    C -- Ya --> D[Ambil role dan permission aktif]
    D --> E{Memiliki permission dashboard?}
    E -- Tidak --> Y[Tolak akses dan catat security event]
    E -- Ya --> F[Tampilkan dashboard sesuai kewenangan]
    F --> G[Petugas memilih modul dan action]
    G --> H[Periksa RBAC untuk resource/action]
    H --> I{Permission tersedia?}
    I -- Tidak --> Y
    I -- Ya --> J[Periksa feature gate dan fase aktivasi]
    J --> K{Modul/operasi diaktifkan?}
    K -- Tidak --> Z[Tampilkan belum tersedia / gate belum terpenuhi]
    K -- Ya --> L{Jenis operasi?}
    L -- Baca --> M[Ambil data dari service pemilik]
    L -- Tulis --> N[Validasi input, aturan domain, dan compliance]
    N --> O{Validasi lolos?}
    O -- Tidak --> P[Kembalikan error validasi]
    O -- Ya --> Q[Kirim perubahan ke service pemilik]
    Q --> R{Perubahan berhasil?}
    R -- Tidak --> S[Tampilkan gagal dan correlation ID]
    R -- Ya --> T[Catat audit event tersanitasi]
    M --> U[Masking dan minimisasi data]
    U --> V[Kembalikan hasil baca]
    T --> W{Audit durable?}
    W -- Tidak --> AA[Tahan penyelesaian aksi penting dan lakukan retry/monitoring]
    W -- Ya --> AB[Kembalikan hasil dan correlation ID]
    V --> AC([Selesai])
    AB --> AC
    X --> AC
    Y --> AC
    Z --> AC
    P --> AC
    S --> AC
    AA --> AC
```

## 14. Traceability

| Referensi | Keterkaitan dengan UF-30 |
|---|---|
| PRD 5.10 | Admin dashboard, akun/role, konten, kurikulum, kuota, paket, order, data produk, disclaimer, consent, audit, dan B2B program. |
| PRD PB-30 | Admin, master data, B2B Education Partnership, compliance, security, audit, dan monitoring. |
| BR-36–BR-54 | Data produk, availability, ranking, referral, disclosure, content review, privacy, dan compliance gate. |
| NFR 8.1–8.2 | Security, RBAC, secrets, audit, privacy, data minimization. |
| NFR 8.6 | Auditability dan traceability. |
| NFR 8.7 | Integrasi service dan sumber data eksternal. |
| PB-02/PB-04 | `users` dan `user_consents` tetap dimiliki domain akun. |
| PB-03 | Validasi sesi petugas. |
| PB-09–PB-29 | Domain services pemilik data operasional. |
