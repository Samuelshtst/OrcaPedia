# UF-08: Dashboard & Personalized Learning Path

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-08 |
| ID Product Backlog | PB-08 |
| Nama fitur | Dashboard & Personalized Learning Path |
| Aktor utama | Pengguna terdaftar yang telah login |
| Aktor pendukung | PB-03, PB-06, PB-07, PB-09–PB-14, PB-12, PB-15/PB-20, PB-21, PB-30, database dan layanan internal |
| Tujuan flow | Mengagregasi ringkasan akun dan pembelajaran, memilih learning path yang sesuai, lalu menampilkan dashboard yang dapat digunakan untuk melanjutkan aktivitas edukasi. |
| Trigger | Pengguna membuka dashboard setelah login, melakukan refresh dashboard, atau sistem menerima perubahan relevan dari modul sumber. |
| Output | Profile summary, progress summary, quota/subscription summary, personalized learning path, status data, dan CTA menuju fitur terkait. |

## 2. Tujuan

User flow ini menjelaskan proses dari validasi sesi, pengambilan data dari modul pemilik, pencocokan template learning path, sampai dashboard ditampilkan. PB-08 bertindak sebagai aggregator dan presentation layer. Setiap data domain tetap dimiliki modul sumbernya.

Flow harus tetap berjalan ketika pengguna belum memiliki hasil profil. Pengguna dengan status Belum Siap Berinvestasi diarahkan ke materi edukasi kesiapan finansial. Pengguna lain memperoleh jalur sesuai kategori risiko dan sinyal tahap pembelajaran yang tersedia. Jika sinyal tidak lengkap, template umum yang telah disetujui digunakan.

## 3. Aktor dan Sistem yang Terlibat

| Aktor/Sistem | Peran |
|---|---|
| Pengguna terdaftar | Membuka dashboard, melihat ringkasan, memilih materi untuk dipelajari. |
| Authentication & Session Service PB-03 | Memvalidasi sesi dan mengidentifikasi user. |
| Dashboard Aggregator PB-08 | Meminta data lintas layanan, menyusun response, dan mengelola state tampilan agregat. |
| Profile Result PB-06/PB-07 | Menyediakan kategori risiko dan status readiness. |
| Learning Progress PB-14 | Menyediakan progres, materi terakhir, status assessment, dan learning stage jika tersedia. |
| Learning Access PB-12 dan entitlement terkait | Menyediakan kuota Level 2, hak Level 3, subscription, dan akses FFS Lab dari modul sumber. |
| Subscription PB-15/PB-20 | Menyediakan paket, status, dan masa berlaku. |
| Learning Curriculum PB-09–PB-13 | Menyediakan daftar learning unit aktif dan metadata kurikulum. |
| Learning Path Configuration PB-08 | Menyediakan template, urutan item, aturan pencocokan, dan assignment pengguna. |
| PB-30 Admin/Compliance | Mengatur kewenangan publikasi dan audit konfigurasi sesuai cakupan admin. |
| Database/API internal | Menyimpan data yang dimiliki masing-masing modul dan menyajikan kontrak lintas layanan. |

## 4. Kondisi Awal (Preconditions)

1. Pengguna memiliki akun terdaftar dan sesi PB-03 yang valid.
2. API dashboard PB-08 tersedia.
3. Modul sumber data dapat diakses sesuai kontrak; apabila satu modul belum tersedia, PB-08 harus menangani status data parsial.
4. Konfigurasi template learning path yang akan dipilih berada pada status published/approved dan berlaku.
5. Learning unit yang dipetakan pada template memiliki referensi ke entitas kurikulum kanonis dan status yang dapat ditampilkan.
6. `user_id` diperoleh dari konteks autentikasi server, bukan dari nilai bebas yang dikirim browser.
7. Pengguna hanya dapat meminta dashboard untuk dirinya sendiri.

**Catatan:** hasil risk profiling tidak wajib ada untuk membuka dashboard. Ketidakhadiran hasil profil menghasilkan fallback path, bukan akses ditolak.

## 5. Pemicu (Trigger)

- Pengguna membuka menu Dashboard setelah login.
- Pengguna melakukan refresh atau kembali ke dashboard setelah menyelesaikan materi.
- Dashboard menerima event internal/invalidasi dari pembaruan hasil profil, progres, kuota, subscription, atau publikasi template.
- Pengguna meminta refresh jalur belajar secara eksplisit jika fitur tersebut diaktifkan oleh keputusan Product Owner.

## 6. Main Flow — Membuka Dashboard dan Memuat Personalized Learning Path

1. Pengguna login melalui PB-03 dan memilih menu **Dashboard**.
2. Frontend mengirim request dashboard ke backend PB-08 tanpa menjadikan `user_id` dari browser sebagai dasar otorisasi.
3. Backend memvalidasi session/token melalui PB-03 dan mengambil `user_id` dari konteks server.
4. Dashboard Aggregator membuat correlation/request ID untuk menghubungkan pemanggilan service dan log.
5. PB-08 memanggil layanan PB-06/PB-07 untuk mendapatkan hasil profil terbaru yang boleh digunakan pada dashboard.
6. PB-08 memvalidasi bahwa result profile terkait dengan user yang sedang login. Kategori risiko dan readiness status dipertahankan sebagai atribut terpisah.
7. PB-08 memanggil PB-14 untuk memperoleh progress summary, materi terakhir/berikutnya, dan learning stage jika tersedia.
8. PB-08 memanggil PB-12 untuk mendapatkan kuota Level 2 dan `reset_at`/countdown sesuai perhitungan source service.
9. PB-08 memanggil PB-15/PB-20 untuk mendapatkan package code, subscription status, periode aktif, dan entitlement yang berlaku.
10. Jika layanan entitlement menyediakan kredit Level 3 atau sesi FFS Lab, PB-08 mengambil ringkasannya dari layanan terkait (misalnya PB-21 untuk FFS Lab). PB-08 tidak menghitung angka tersebut sendiri.
11. PB-08 mengambil data kurikulum dan status learning unit yang menjadi kandidat jalur dari modul kurikulum PB-09–PB-13.
12. PB-08 membentuk context personalisasi dari atribut yang valid: readiness status, risk category, learning stage bila tersedia, dan status progres yang relevan.
13. Jika readiness menunjukkan Belum Siap Berinvestasi, sistem mencari template yang secara eksplisit ditujukan untuk status tersebut; template memprioritaskan materi kesiapan finansial, dana darurat, pengelolaan kewajiban, dan pemahaman risiko.
14. Jika status Belum Siap tidak berlaku, sistem mencari template yang cocok dengan kategori risiko dan learning stage yang tersedia sesuai aturan matching/priority.
15. Jika template khusus tidak cocok atau data personalisasi tidak cukup, PB-08 memilih template umum/fallback yang telah dipublikasikan.
16. Sistem memvalidasi status template, versi, periode efektif, approval, dan keberadaan item kurikulum yang aktif.
17. PB-08 mencari assignment aktif yang cocok dengan user dan versi/template serta source profile yang sama.
18. Jika assignment yang cocok tersedia, sistem menggunakan assignment tersebut. Jika belum ada, sistem membuat assignment baru secara idempotent dan menyimpan referensi template/version serta sumber profil yang digunakan.
19. PB-08 menggabungkan urutan learning unit dengan progres PB-14, sehingga setiap item dapat ditampilkan dengan status misalnya belum dimulai, sedang berlangsung, selesai, atau status lain yang secara resmi disediakan PB-14.
20. PB-08 membangun dashboard response: profile summary, learning progress summary, current/next learning unit, quota summary, subscription summary, personalized path, dan metadata freshness.
21. Setiap item yang memiliki akses terbatas diberi label akses sesuai sumber entitlement; sistem tidak memberikan hak akses hanya karena item tampil pada dashboard.
22. PB-08 mengembalikan response ke frontend. Data sensitif seperti token, hash password, OTP, dan jawaban asesmen mentah tidak disertakan.
23. Frontend menampilkan komponen dashboard yang tersedia. Bila satu sumber gagal, komponen tersebut menampilkan status unavailable/stale/error tanpa mengganti data yang hilang dengan nol atau nilai asumsi.
24. Pengguna dapat memilih salah satu learning unit. Frontend mengarahkan pengguna ke halaman materi resmi, dan modul tujuan menjalankan validasi entitlement serta pencatatan progress masing-masing.
25. Flow selesai ketika dashboard berhasil ditampilkan dan pengguna dapat melanjutkan aktivitas edukasi.

## 7. Alternative Flow — Alur Alternatif

### AF-01 — Pengguna Belum Menyelesaikan Risk Profiling

1. PB-06/PB-07 tidak menemukan hasil profil valid untuk user.
2. PB-08 tidak menganggapnya sebagai error fatal.
3. Profile card menampilkan status asesmen belum tersedia/belum selesai.
4. Sistem memilih fallback learning path umum yang dipublikasikan.
5. Dashboard dapat menampilkan CTA untuk memulai atau melanjutkan asesmen PB-05 sesuai status pengguna.
6. Pengguna tetap dapat mengakses materi edukasi yang tidak dibatasi oleh hasil profil.

### AF-02 — Pengguna Berstatus Belum Siap Berinvestasi

1. PB-07 mengembalikan readiness status yang ditandai sebagai Belum Siap Berinvestasi.
2. PB-08 mempertahankan kategori risiko sebagai atribut terpisah, jika kategori tersedia.
3. Sistem memberi prioritas pada template readiness khusus yang telah disetujui.
4. Jalur menampilkan materi kesiapan finansial, dana darurat, pengelolaan kewajiban, dan pemahaman risiko sesuai kurikulum.
5. Dashboard tidak menampilkan CTA otomatis untuk pembelian produk atau mendorong transaksi.
6. Pengguna dapat membuka materi edukasi dari jalur tersebut.

### AF-03 — Hasil Risiko Ada, tetapi Readiness Result Belum Tersedia

1. PB-06 mengembalikan kategori risiko valid, sedangkan PB-07 belum mengembalikan readiness result.
2. PB-08 tidak mengasumsikan pengguna berstatus siap.
3. Sistem menggunakan template yang hanya memerlukan kategori risiko apabila konfigurasi mengizinkannya, atau menggunakan fallback umum.
4. Profile card menandai readiness sebagai belum tersedia.
5. Dashboard tetap dapat ditampilkan.

### AF-04 — Progress Service Belum Tersedia

1. PB-14 timeout atau belum tersedia.
2. PB-08 menandai komponen progres sebagai unavailable.
3. Sistem tidak menampilkan `0%`, tidak menciptakan progress record, dan tidak mengubah assignment.
4. Bagian profil, subscription, dan jalur belajar yang datanya tersedia tetap dapat ditampilkan.
5. Frontend menampilkan pesan pemuatan ulang pada komponen progres.

### AF-05 — Kuota Level 2 Habis

1. PB-12 mengembalikan kuota Level 2 tersisa nol dan waktu reset berikutnya.
2. PB-08 menampilkan status kuota habis dan `reset_at` dari PB-12.
3. Sistem tidak menghitung sendiri kapan periode lima jam dimulai.
4. Learning path tetap menunjukkan materi berikutnya, tetapi label akses mengikuti keputusan PB-12/entitlement.
5. Pengguna dapat menunggu reset atau melihat informasi paket sesuai kebijakan UI; tidak ada upgrade paksa.

### AF-06 — Pengguna Subscriber dengan Level 2 Unlimited

1. PB-20 mengembalikan subscription Basic, Plus, atau Premium aktif.
2. PB-12/entitlement mengembalikan akses Level 2 unlimited.
3. PB-08 menampilkan status unlimited dan tidak menampilkan countdown reset Free.
4. Jika subscription expired atau suspended, PB-08 mengikuti status aktual dari sumber entitlement.

### AF-07 — Kredit Level 3 atau FFS Lab Tidak Tersedia

1. Layanan terkait tidak menyediakan ringkasan kredit atau sesi FFS Lab.
2. PB-08 menandai benefit sebagai unavailable/not integrated.
3. Sistem tidak menganggap kuota nol dan tidak mengarang angka sisa.
4. Kartu lain tetap ditampilkan.

### AF-08 — Assignment Jalur yang Sama Sudah Ada

1. Sistem menemukan assignment aktif milik user untuk template/version dan source profile yang sama.
2. PB-08 memvalidasi bahwa assignment tidak superseded/expired sesuai kebijakan.
3. Sistem menggunakan assignment existing.
4. Tidak dibuat assignment aktif duplikat.
5. Progress item tetap diambil dari PB-14, bukan disimpan di assignment.

### AF-09 — Profil/Readiness Baru Tersedia

1. PB-08 menerima sinyal bahwa pengguna memiliki profile result yang lebih baru.
2. Sistem membandingkan referensi sumber assignment aktif dengan referensi hasil terbaru.
3. Sistem mengikuti kebijakan refresh yang telah disetujui untuk membuat assignment baru atau mempertahankan assignment aktif.
4. Assignment lama tidak diubah/hapus diam-diam; statusnya diperbarui secara terkontrol menjadi superseded bila assignment baru dibuat.
5. Dashboard menampilkan jalur yang dianggap aktif menurut kebijakan.

### AF-10 — Template Versi Baru Dipublikasikan

1. Admin menerbitkan template versi baru.
2. Assignment yang sudah dibuat tetap merujuk versi lama.
3. PB-08 menerapkan kebijakan migrasi/refresh yang disepakati: tidak memindahkan assignment aktif secara otomatis kecuali versi lama dinonaktifkan sesuai prosedur.
4. Assignment baru menggunakan template versi yang efektif.

### AF-11 — Learning Unit Sudah Selesai

1. PB-14 mengembalikan status item sebagai completed.
2. PB-08 menandai item selesai pada tampilan jalur.
3. Sistem memilih item berikutnya berdasarkan urutan template dan progres yang tersedia.
4. PB-08 tidak menulis status completed ke tabel assignment.

### AF-12 — Semua Item Jalur Selesai

1. PB-14 mengembalikan bahwa seluruh item wajib pada assignment telah selesai sesuai definisi kurikulum.
2. PB-08 menampilkan status path completed.
3. Sistem menawarkan jalur berikutnya hanya jika template berikutnya tersedia dan aturan kelanjutan telah disetujui.
4. Jika belum tersedia, sistem menampilkan konfirmasi penyelesaian dan pilihan kembali ke katalog edukasi.

### AF-13 — Pengguna Membuka Kembali Dashboard

1. Pengguna kembali ke dashboard setelah membuka beberapa materi.
2. PB-08 meminta ringkasan terbaru sesuai strategi freshness/invalidation.
3. Sistem memperbarui kartu yang datanya berubah tanpa mengubah source data.
4. Assignment existing tetap digunakan selama masih valid sesuai kebijakan.

### AF-14 — Salah Satu Sumber Mengirim Data Demo

1. Modul sumber mengembalikan data yang ditandai `is_demo`/demo environment.
2. PB-08 meneruskan penanda demo pada komponen yang terkait.
3. Frontend menampilkan label demo yang jelas.
4. Data demo tidak disajikan sebagai data real user atau transaksi sebenarnya.

## 8. Exception Flow — Kondisi Pengecualian

### EF-01 — Sesi Login Tidak Valid

1. PB-03 menolak sesi.
2. PB-08 menghentikan request personal.
3. Frontend meminta pengguna login kembali.
4. Tidak ada data dashboard yang dikirim.

### EF-02 — User ID pada Request Tidak Sesuai

1. Browser mengirim user ID milik pihak lain.
2. Backend mengabaikan user ID tersebut sebagai dasar otorisasi atau menolak request jika kontrak melarang parameternya.
3. Backend hanya menggunakan identitas dari session server.
4. Event dicatat sesuai security logging.

### EF-03 — Data Profil Tidak Konsisten

1. PB-06/PB-07 mengembalikan result dengan user/attempt yang tidak konsisten.
2. PB-08 menolak data profil tersebut untuk personalisasi.
3. Sistem menampilkan profile card unavailable dan memakai fallback path umum bila template tersedia.
4. Anomali dicatat untuk pemeriksaan.

### EF-04 — Tidak Ada Template Published yang Cocok dan Tidak Ada Fallback

1. Matching tidak menemukan template valid.
2. PB-08 tidak membuat assignment kosong atau mengarang learning path.
3. Dashboard menampilkan pesan bahwa jalur belajar belum tersedia.
4. Pengguna tetap dapat menuju Education Center/katalog edukasi bila tersedia.
5. Error konfigurasi dicatat untuk admin/content owner.

### EF-05 — Template Tidak Aktif atau Tidak Disetujui

1. Template ditemukan tetapi belum published, belum approved, archived, atau tidak efektif.
2. PB-08 tidak menggunakannya.
3. Sistem mencoba fallback valid; jika tidak ada, gunakan EF-04.

### EF-06 — Learning Unit pada Template Tidak Ditemukan

1. Satu atau lebih item template merujuk ID learning unit yang tidak ada.
2. PB-08 mencatat referensi invalid.
3. Sistem melewati item invalid hanya jika policy template mengizinkan; jika item wajib/critical, template dinyatakan tidak valid.
4. Item yang invalid tidak menghasilkan CTA ke halaman yang tidak ada.

### EF-07 — Learning Unit Tidak Published/Archived

1. Learning unit ada tetapi tidak aktif/dipublikasikan.
2. PB-08 tidak menampilkan CTA aktif ke unit tersebut.
3. Sistem menerapkan aturan skip/fallback yang disetujui atau menandai template perlu diperbaiki.

### EF-08 — Service PB-14 Gagal

1. Request progress gagal atau timeout.
2. PB-08 menandai komponen progres sebagai error/unavailable.
3. Tidak ada nilai progres default buatan.
4. Dashboard parsial tetap ditampilkan jika komponen lainnya valid.

### EF-09 — Service PB-12/Entitlement Gagal

1. Layanan kuota/entitlement tidak dapat diakses.
2. PB-08 tidak menebak status kuota atau benefit.
3. Kartu akses ditandai unavailable dan konten tujuan tetap memeriksa entitlement di server.
4. Dashboard lainnya tetap dapat ditampilkan.

### EF-10 — Service PB-15/PB-20 Gagal

1. Status subscription tidak dapat diperoleh.
2. PB-08 tidak mengasumsikan subscription aktif.
3. Kartu paket ditandai unavailable/stale sesuai metadata terakhir yang sah dan tidak digunakan sebagai dasar pemberian akses.
4. Akses tetap diverifikasi oleh modul tujuan.

### EF-11 — Database PB-08 Gagal

1. Query template/assignment gagal.
2. PB-08 tidak membuat assignment parsial.
3. Transaction di-rollback.
4. Sistem menampilkan jalur tidak tersedia dan mencatat error.

### EF-12 — Assignment Duplikat atau Race Condition

1. Dua request bersamaan mencoba membuat assignment untuk user dan input yang sama.
2. Unique constraint/idempotency key mencegah assignment aktif ganda.
3. Salah satu request menggunakan record yang berhasil dibuat.
4. Tidak ada item progress yang diduplikasi.

### EF-13 — Assignment Tidak Memiliki Sumber yang Valid

1. Assignment menunjuk ke profile result atau template version yang tidak konsisten/terhapus secara logis.
2. PB-08 tidak menggunakannya untuk dashboard.
3. Sistem menandai assignment invalid dan mencari assignment/fallback valid sesuai policy.
4. Integritas data dicatat untuk perbaikan.

### EF-14 — Event Update Terlambat atau Duplikat

1. PB-08 menerima event profil, progress, quota, atau subscription di luar urutan atau lebih dari sekali.
2. Sistem memeriksa event ID, version/timestamp, dan status sumber.
3. Event yang lebih lama tidak menimpa data yang lebih baru.
4. Pemrosesan idempotent dan sumber domain tetap menjadi source of truth.

### EF-15 — Output Mengandung Data Sensitif yang Tidak Diizinkan

1. Adapter mendeteksi field sensitif yang tidak termasuk kontrak dashboard.
2. PB-08 menghapus/menolak field tersebut sebelum response.
3. Anomali dicatat sesuai mekanisme keamanan.

### EF-16 — Kegagalan Total Aggregator

1. Kegagalan terjadi sebelum response dashboard dapat dibentuk.
2. PB-08 mengembalikan error terkontrol dengan correlation ID.
3. Frontend menampilkan state gagal memuat dan opsi mencoba lagi.
4. Tidak ada assignment yang tersimpan sebagian.

## 9. Kondisi Akhir (Postconditions)

### 9.1. Dashboard Berhasil Ditampilkan

1. Sesi dan user ownership tervalidasi.
2. Data ringkasan berasal dari modul pemilik.
3. Profil dan readiness dipisahkan.
4. Personalized path menggunakan template/version yang valid atau fallback umum.
5. Assignment baru tersimpan secara atomik jika memang diperlukan.
6. Progress, kuota, dan subscription tidak diubah oleh PB-08.
7. Komponen yang gagal ditandai unavailable/error tanpa nilai asumsi.
8. Pengguna dapat menuju learning unit dan modul tujuan melakukan pemeriksaan akses.

### 9.2. Dashboard Parsial

1. Sumber yang berhasil ditampilkan.
2. Sumber yang gagal diberi state dan metadata yang sesuai.
3. Tidak ada data hilang yang diubah menjadi nol atau akses unlimited secara asumsi.
4. Pengguna tetap dapat memakai komponen yang tidak terdampak.

### 9.3. Dashboard Gagal

1. Tidak ada data personal yang bocor.
2. Tidak ada assignment atau ringkasan parsial yang tersimpan sebagai hasil final.
3. Error/correlation ID tersedia untuk diagnosis.

## 10. Business Rules Terkait

- **BR-05:** Dashboard personal memerlukan pengguna terdaftar dan autentikasi valid.
- **BR-06 sampai BR-10:** Risk category dan readiness digunakan untuk personalisasi edukasi; status readiness berbeda dari risk category; tidak ada nasihat personal.
- **BR-11 sampai BR-20:** Level learning dan progress mengikuti aturan akses/kuota yang telah ditetapkan pada PRD dan modul sumber.
- **BR-21 sampai BR-27:** Subscription dan benefit mengikuti status aktual dari modul subscription.
- **BR-37:** Data demo diberi penanda.
- **BR-49:** Materi yang ditampilkan berasal dari konten yang memiliki metadata owner/reviewer/status/update date/source.
- **BR-51 sampai BR-53:** Tidak ada jaminan hasil; personalisasi tidak berubah menjadi saran transaksi; data personal digunakan secara terbatas.

## 11. Mermaid Flowchart

```mermaid
flowchart TD
    A([Mulai: Pengguna membuka Dashboard]) --> B[Validasi sesi PB-03 dan ambil user_id dari server]
    B --> C{Sesi valid?}
    C -- Tidak --> X1[Hentikan request dan minta login ulang]
    C -- Ya --> D[Ambil profil PB-06/PB-07, progres PB-14, quota dan subscription]
    D --> E[Validasi ownership dan status setiap sumber]
    E --> F{Data profil tersedia?}
    F -- Tidak --> G[Pilih jalur umum fallback]
    F -- Ya --> H{Readiness Belum Siap Berinvestasi?}
    H -- Ya --> I[Pilih template edukasi kesiapan finansial]
    H -- Tidak --> J[Pilih template berdasar risk category dan learning stage]
    I --> K[Validasi template dan learning unit aktif]
    J --> K
    G --> K
    K --> L{Template valid?}
    L -- Tidak --> X2[Tampilkan jalur belum tersedia dan catat konfigurasi]
    L -- Ya --> M{Assignment aktif yang sesuai sudah ada?}
    M -- Ya --> N[Gunakan assignment existing]
    M -- Tidak --> O[Buat assignment baru secara idempotent]
    N --> P[Gabungkan urutan jalur dengan progres dan entitlement dari sumber]
    O --> P
    P --> Q{Semua service berhasil?}
    Q -- Ya --> R[Tampilkan dashboard lengkap]
    Q -- Parsial --> S[Tampilkan kartu valid dan state unavailable pada sumber gagal]
    R --> T[Pengguna memilih learning unit]
    S --> T
    T --> U[Modul tujuan memvalidasi entitlement dan progress]
    U --> V([Selesai])
    X1 --> V
    X2 --> V
```

## 12. Referensi dan Traceability

| Referensi | Pemakaian |
|---|---|
| PRD §3.1–§3.2 | Persona Beginner/Developing/Advanced dan segmen Belum Siap Berinvestasi. |
| PRD §5.3 | Customer Journey tahap Personalized Education. |
| PRD §5.4–§5.5 | Learning levels, kuota, subscription, dan entitlement. |
| PRD §6.1 | Definisi dan User Story PB-08. |
| PRD BR-05–BR-27 | Autentikasi, profil, edukasi, progress, dan entitlement. |
| PB-05–PB-07 | Kontrak hasil asesmen, scoring, dan readiness. |
| PB-12/PB-14/PB-15/PB-20/PB-21 | Kontrak kuota, progres, subscription, dan FFS Lab. |

## 13. Catatan Implementasi untuk Role Terkait

### Frontend Developer

- Implementasikan komponen kartu secara independen agar partial failure dapat ditampilkan.
- Tampilkan kategori risiko dan readiness pada komponen terpisah.
- Gunakan state loading/empty/unavailable/stale/error; jangan mengartikan data kosong sebagai nol.
- Saat pengguna menekan learning unit, navigasikan ke halaman sumber dan biarkan service tujuan memeriksa entitlement.

### Backend Developer

- Auth middleware menjadi satu-satunya sumber `user_id`.
- Aggregator harus memakai timeout dan error handling per service, correlation ID, dan response metadata.
- Template matching hanya mengakses template published/approved/effective.
- Assignment creation harus atomik dan idempotent dengan unique constraint.
- Jangan melakukan write pada tabel PB-06/PB-07/PB-12/PB-14/PB-15/PB-20/PB-21.

### Database Developer

- Implementasikan tabel `learning_path_templates`, `learning_path_template_items`, dan `user_learning_path_assignments`.
- Gunakan FK ke `users` dan master learning unit kanonis.
- Jangan menyimpan ulang progress, quota ledger, subscription, atau payment.
- Published template bersifat versioned/immutable; buat versi baru untuk perubahan material.

### QA / Tester

- Uji kondisi belum asesmen, profil lengkap, Belum Siap, hasil profil tidak konsisten, dan fallback.
- Uji kuota Free habis, subscriber unlimited, subscription expired, dan sumber entitlement unavailable.
- Uji progres belum ada vs progress service gagal.
- Uji duplikasi assignment, race condition, template invalid, learning unit archived, dan event terlambat.
- Uji responsivitas dan akses data antar-user.

### Product Owner / Domain Reviewer / Compliance

- Menetapkan template, aturan matching, prioritas, dan kebijakan refresh.
- Menetapkan definisi progres yang akan ditampilkan berdasarkan PB-14.
- Menyetujui jalur khusus Belum Siap Berinvestasi.
- Meninjau wording alasan rekomendasi agar tetap edukatif.
