# UF-04: User Account Management

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-04 |
| ID Product Backlog | PB-04 |
| ID User Story | US-04 |
| Nama fitur | User Account Management |
| Aktor utama | Pengguna terdaftar (Registered User) |
| Sistem utama | OrcaPedia Web/Application Backend |
| Sistem pendukung | Authentication Service PB-03, Verification Service PB-02, Notification Provider (produksi), Audit Service PB-30 |
| Status database | **Perlu** |

## 2. Tujuan

Menggambarkan alur pengguna saat membuka dan mengelola halaman akun, mulai dari validasi sesi, melihat profil, memperbarui nama lengkap, mengajukan dan memverifikasi perubahan kontak utama, sampai mengatur preferensi komunikasi opsional. Alur memastikan perubahan kontak tidak berlaku sebelum kepemilikan kontak baru terbukti.

## 3. Aktor dan Sistem yang Terlibat

| Aktor/Sistem | Tanggung Jawab |
|---|---|
| Pengguna terdaftar | Melihat profil, mengubah nama, mengajukan perubahan kontak, menyelesaikan OTP, dan mengubah preferensi komunikasi. |
| Authentication Service PB-03 | Memastikan sesi pengguna valid dan menyediakan `user_id` dari sesi aktif. |
| Account Management Service | Mengambil dan memperbarui data akun milik pengguna aktif. |
| Verification Service PB-02 | Membuat, mengirim, memvalidasi, menginvalidasi, dan mencatat challenge OTP. |
| Notification Provider (produksi) | Mengirim OTP ke kontak baru dan, bila dikonfigurasi, pemberitahuan perubahan akun. |
| Database | Menyimpan data `users`, permintaan perubahan kontak, `verification_challenges`, dan `user_consents`. |
| Audit Service PB-30 | Mencatat event pembaruan akun tanpa menyalin data rahasia yang tidak diperlukan. |

## 4. Kondisi Awal (Preconditions)

1. Pengguna telah terdaftar melalui PB-02.
2. Pengguna telah login dan mempunyai sesi valid yang dikelola PB-03.
3. `user_id` diperoleh dari sesi yang telah divalidasi server; sistem tidak mempercayai `user_id` yang dikirim bebas oleh browser.
4. Record akun pengguna tersedia pada entitas `users`.
5. Untuk perubahan kontak, Verification Service PB-02 tersedia dan mendukung challenge dengan purpose `CONTACT_CHANGE`.
6. Untuk komunikasi produksi, kanal email/SMS dan Notification Provider harus dikonfigurasi; pada demo, layanan dapat disimulasikan dengan penanda demo yang jelas.
7. Consent komunikasi opsional telah dikonfigurasi dan disetujui sebelum ditampilkan sebagai pilihan yang dapat diaktifkan.

## 5. Pemicu (Trigger)

Pengguna memilih menu **Profil/Akun** atau **Pengaturan Akun** dari navigasi aplikasi ketika sudah login.

## 6. Main Flow — Melihat Profil dan Mengelola Data Akun

1. Pengguna yang telah login memilih menu Profil/Akun.
2. Sistem memvalidasi sesi melalui Authentication Service PB-03.
3. Jika sesi valid, sistem mengambil `user_id` dari konteks sesi yang tervalidasi.
4. Sistem membaca record `users` berdasarkan `id = user_id`.
5. Sistem mengambil status permintaan perubahan kontak terbaru yang masih relevan, bila tersedia.
6. Sistem mengambil status consent komunikasi opsional terbaru dari `user_consents` apabila tipe consent tersebut telah dikonfigurasi.
7. Sistem menampilkan halaman akun yang memuat nama lengkap, kontak utama, status verifikasi kontak, status akun read-only, dan preferensi komunikasi opsional.
8. Pengguna memilih tindakan yang tersedia: memperbarui nama, mengubah kontak utama, atau mengubah preferensi komunikasi.
9. Sistem memproses tindakan sesuai alur alternatif yang dipilih.
10. Setelah tindakan berhasil, sistem memperbarui tampilan dengan data terkini.
11. Sistem mencatat peristiwa yang relevan ke Audit Service PB-30.
12. Pengguna tetap berada pada area akun dan dapat melanjutkan tindakan lain atau keluar dari halaman.

## 7. Alternative Flow — Alur Alternatif

### AF-01 — Pengguna Memperbarui Nama Lengkap

1. Pengguna memilih Edit Profil.
2. Sistem menampilkan field nama lengkap dengan nilai saat ini.
3. Pengguna memasukkan nama baru.
4. Sistem melakukan validasi wajib isi, normalisasi whitespace, dan batas karakter sesuai aturan input aplikasi.
5. Jika valid, sistem memperbarui `users.full_name` dan `users.updated_at` untuk `user_id` dari sesi.
6. Sistem menyimpan perubahan dan mengirim event `ACCOUNT_PROFILE_UPDATED` ke audit PB-30.
7. Sistem menampilkan nama terbaru dan notifikasi berhasil.

### AF-02 — Pengguna Mengajukan Perubahan Kontak Utama

1. Pengguna memilih Ubah Kontak.
2. Sistem menampilkan kontak utama saat ini dan status verifikasinya.
3. Pengguna memilih tipe kontak baru (EMAIL atau PHONE) dan memasukkan nilai kontak baru.
4. Sistem menormalisasi nilai kontak sesuai aturan PB-02.
5. Sistem memvalidasi format serta memeriksa apakah kontak baru telah dipakai akun lain.
6. Jika format valid dan belum digunakan, sistem memastikan tidak ada permintaan perubahan kontak lain yang masih pending untuk pengguna tersebut. Permintaan lama yang telah dibatalkan/kedaluwarsa tidak menghalangi proses baru.
7. Sistem membuat record `user_contact_change_requests` berstatus `PENDING_VERIFICATION` tanpa mengubah kontak utama pada `users`.
8. Sistem membuat `verification_challenges` dengan purpose `CONTACT_CHANGE` dan relasi ke permintaan yang dibuat.
9. Sistem mengirim OTP ke `new_contact_value` pada permintaan perubahan kontak.
10. Sistem menampilkan status menunggu verifikasi dan batas waktu challenge sesuai konfigurasi PB-02.
11. Selama status pending, kontak lama tetap menjadi kontak utama serta identifier login.

### AF-03 — Pengguna Memverifikasi Kontak Baru

1. Pengguna membuka permintaan kontak yang masih pending.
2. Pengguna memasukkan OTP yang diterima pada kontak baru.
3. Sistem mengambil challenge berdasarkan request, user yang sedang login, purpose `CONTACT_CHANGE`, dan status challenge.
4. Sistem memeriksa kecocokan OTP, masa berlaku, jumlah percobaan, status consumed/invalidated, dan relasi ke permintaan kontak.
5. Sistem memeriksa kembali keunikan kontak baru untuk menghindari konflik yang terjadi setelah challenge diterbitkan.
6. Jika seluruh pemeriksaan valid, sistem menjalankan transaksi database: memperbarui `users.contact_type`, `users.contact_value`, `users.contact_verified_at`, dan `users.updated_at`; mengubah status request menjadi `VERIFIED`; serta menandai challenge berhasil digunakan.
7. Sistem menginvalidasi challenge lain yang masih aktif untuk request tersebut.
8. Sistem mengirim event `ACCOUNT_PRIMARY_CONTACT_CHANGED` ke audit PB-30.
9. Sistem menampilkan kontak baru sebagai kontak utama dan status terverifikasi.

### AF-04 — Pengguna Membatalkan Perubahan Kontak

1. Pengguna membuka detail permintaan perubahan kontak yang masih pending.
2. Pengguna memilih Batalkan Permintaan.
3. Sistem memastikan permintaan dimiliki oleh `user_id` pada sesi aktif dan statusnya masih pending.
4. Sistem mengubah status request menjadi `CANCELED` dan mengisi `canceled_at`.
5. Sistem menginvalidasi semua challenge yang terkait dengan request tersebut.
6. Kontak utama pada `users` tetap tidak berubah.
7. Sistem mengirim event pembatalan ke Audit Service PB-30 dan menampilkan konfirmasi.

### AF-05 — Pengguna Mengubah Preferensi Komunikasi Opsional

1. Pengguna membuka bagian Preferensi Komunikasi.
2. Sistem membaca record `user_consents` terbaru untuk `consent_type = MARKETING_COMMUNICATION` atau tipe lain yang secara eksplisit dikonfigurasi.
3. Sistem menampilkan status aktif/nonaktif berdasarkan record terakhir; jika belum ada record, status awal dianggap belum memberikan persetujuan/nonaktif.
4. Pengguna mengaktifkan atau menonaktifkan pilihan.
5. Sistem menampilkan teks consent yang sesuai dan meminta tindakan konfirmasi yang jelas untuk pilihan aktif.
6. Setelah pengguna mengonfirmasi, sistem menambahkan record `user_consents` baru dengan nilai `accepted` sesuai pilihan dan waktu tindakan.
7. Sistem tidak menghapus catatan consent sebelumnya.
8. Sistem memperbarui tampilan status preferensi dan mengirim event ke audit PB-30.

### AF-06 — Tidak Ada Perubahan Data

1. Pengguna membuka halaman Edit Profil atau Pengaturan.
2. Pengguna tidak mengubah nilai atau mengembalikan nilai ke kondisi semula.
3. Sistem mendeteksi tidak ada perubahan bermakna.
4. Sistem tidak membuat record perubahan yang tidak diperlukan dan menampilkan data yang sama.

## 8. Exception Flow — Kondisi Pengecualian

### EF-01 — Sesi Tidak Valid atau Kedaluwarsa

1. Pengguna membuka halaman akun tanpa sesi valid.
2. Authentication Service menolak sesi atau tidak menemukan sesi aktif.
3. Sistem tidak memuat data akun.
4. Sistem mengarahkan pengguna ke login PB-03 dan menampilkan pemberitahuan bahwa sesi perlu diperbarui.

### EF-02 — Data Profil Tidak Ditemukan

1. Sesi valid tetapi record `users` tidak ditemukan untuk `user_id` tersebut.
2. Sistem tidak membuat record akun baru secara otomatis.
3. Sistem menghentikan proses dan mencatat error teknis tanpa memaparkan detail internal.
4. Sistem menampilkan pesan bahwa data akun belum dapat dimuat dan menyediakan jalur bantuan.

### EF-03 — Nama Lengkap Tidak Valid

1. Pengguna mengirim nama kosong, terlalu panjang, atau mengandung format yang tidak diterima.
2. Sistem menolak penyimpanan.
3. Sistem menandai field yang bermasalah dan mempertahankan nama sebelumnya.

### EF-04 — Kontak Baru Tidak Valid atau Sudah Terdaftar

1. Pengguna mengirim kontak dengan format tidak valid atau kontak telah dimiliki akun lain.
2. Sistem menolak permintaan sebelum mengirim OTP.
3. Sistem tidak membuat challenge aktif dan tidak mengubah kontak pada `users`.
4. Sistem menampilkan pesan agar pengguna memperbaiki kontak.

### EF-05 — Permintaan Perubahan Kontak Lain Masih Pending

1. Pengguna mencoba mengajukan perubahan kontak baru ketika masih memiliki request berstatus pending.
2. Sistem tidak membuat request kedua secara bersamaan.
3. Sistem menampilkan request pending yang sudah ada dan menyediakan tindakan lanjut atau pembatalan.

### EF-06 — OTP Salah, Kedaluwarsa, atau Batas Percobaan Tercapai

1. Pengguna memasukkan OTP yang tidak cocok, sudah kedaluwarsa, sudah digunakan, atau challenge telah mencapai batas percobaan.
2. Verification Service menolak challenge dan memperbarui status/attempts sesuai kebijakan PB-02.
3. Sistem tidak memperbarui kontak pada `users`.
4. Sistem menampilkan pesan yang sesuai dan menawarkan pengiriman ulang jika cooldown serta status challenge mengizinkan.

### EF-07 — Pengiriman OTP Gagal

1. Sistem telah membuat request perubahan kontak tetapi Notification Provider gagal mengirim OTP.
2. Sistem tidak menampilkan status pengiriman berhasil.
3. Request tetap tidak mengubah kontak utama dan dapat ditandai gagal/kedaluwarsa atau disediakan mekanisme retry sesuai desain Verification Service.
4. Sistem menampilkan bahwa verifikasi belum dapat dikirim dan mencatat error operasional tanpa OTP plaintext.

### EF-08 — Kontak Menjadi Terpakai Sebelum Verifikasi Selesai

1. Kontak lolos pemeriksaan awal saat request dibuat.
2. Sebelum OTP diverifikasi, pengguna lain berhasil menggunakan kontak tersebut pada akun lain.
3. Saat commit, sistem mengulang pemeriksaan dan unique constraint database menolak konflik.
4. Sistem membatalkan transaksi perubahan; kontak lama tetap berlaku.
5. Request ditolak/ditandai `REJECTED` atau ditutup sesuai desain status yang disetujui, dan pengguna diminta memakai kontak lain.

### EF-09 — Permintaan atau Challenge Sudah Tidak Berlaku

1. Pengguna mengirim OTP untuk request yang sudah verified, canceled, expired, atau bukan miliknya.
2. Sistem menolak tindakan berdasarkan ownership dan state request/challenge.
3. Sistem tidak mengubah kontak akun.

### EF-10 — Persetujuan Preferensi Belum Dikonfigurasi

1. Pengguna membuka pengaturan komunikasi ketika tipe consent, teks, atau kanal belum dikonfigurasi.
2. Sistem tidak menampilkan toggle yang seolah-olah aktif dan tidak mengirim komunikasi promosi.
3. Sistem menampilkan keterangan bahwa preferensi belum tersedia atau tidak menyediakan kontrol tersebut.

### EF-11 — Kegagalan Simpan Profil/Preferensi

1. Pengguna mengirim perubahan profil atau consent.
2. Database atau layanan audit mengalami gangguan.
3. Sistem tidak menampilkan perubahan sebagai berhasil sebelum transaksi utama terkonfirmasi.
4. Sistem memastikan tidak terjadi kondisi parsial: data utama dan catatan consent konsisten.
5. Sistem menampilkan pesan kegagalan dan memungkinkan pengguna mencoba kembali setelah layanan pulih.

### EF-12 — Pengguna Memanipulasi Identitas Akun

1. Pengguna mengubah parameter request agar menunjuk `user_id` milik akun lain.
2. Backend mengabaikan identitas yang tidak berasal dari sesi tervalidasi dan mengecek ownership resource.
3. Sistem menolak tindakan serta tidak membaca/mengubah data akun lain.
4. Peristiwa keamanan dapat dicatat melalui audit PB-30 sesuai kebijakan.

## 9. Kondisi Akhir (Postconditions)

### Profil berhasil diperbarui

- `users.full_name` berisi nilai terbaru yang tervalidasi.
- `users.updated_at` diperbarui.
- Tidak ada record `users` baru.
- Peristiwa pembaruan dapat ditelusuri melalui audit terpusat.

### Perubahan kontak masih pending

- Record `user_contact_change_requests` berstatus `PENDING_VERIFICATION`.
- Challenge terhubung dengan request dan mempunyai purpose `CONTACT_CHANGE`.
- Kontak utama pada `users` tetap menggunakan nilai lama.
- Kontak baru belum menjadi identifier login.

### Perubahan kontak berhasil

- `users.contact_type` dan `users.contact_value` menggunakan kontak baru yang telah diverifikasi.
- `users.contact_verified_at` menunjukkan waktu verifikasi.
- Request berstatus `VERIFIED` dan challenge terkait tidak dapat digunakan ulang.
- Data kontak lama tidak ditampilkan sebagai kontak utama lagi; riwayat perubahan dibatasi sesuai kebijakan retensi.

### Perubahan kontak gagal/dibatalkan

- Kontak utama tidak berubah.
- Request dan challenge ditolak, kedaluwarsa, atau dibatalkan sesuai kondisi.
- Pengguna dapat memulai permintaan baru setelah tidak ada request pending.

### Preferensi komunikasi berhasil diperbarui

- Catatan consent baru tersimpan dengan `accepted = true` atau `false`.
- Riwayat sebelumnya tetap tersedia.
- Status preferensi aktif ditentukan dari record terbaru.
- Komunikasi layanan esensial tetap mengikuti kebijakan operasional dan tidak disamakan dengan promosi.

## 10. Business Rules Terkait

| ID | Aturan yang memengaruhi flow |
|---|---|
| BR-05 | Data personal hanya tersedia untuk akun yang terdaftar dan terautentikasi. |
| BR-53 | Pemrosesan data pengguna harus mempunyai dasar pemrosesan, tujuan, batas penggunaan, dan pemenuhan hak subjek data. |
| ACC-BR-01 | `user_id` diperoleh dari sesi yang tervalidasi, bukan input bebas pengguna. |
| ACC-BR-02 | Pengguna hanya dapat membaca/mengubah data akun miliknya. |
| ACC-BR-03 | Kontak baru harus valid, dinormalisasi, unik, dan diverifikasi sebelum menggantikan kontak utama. |
| ACC-BR-04 | Kontak lama tetap dipakai selama request kontak baru berstatus pending. |
| ACC-BR-05 | OTP perubahan kontak menggunakan challenge PB-02 dengan purpose `CONTACT_CHANGE`. |
| ACC-BR-06 | Challenge yang kedaluwarsa, dikonsumsi, dibatalkan, atau mencapai batas percobaan tidak dapat dipakai ulang. |
| ACC-BR-07 | Perubahan kontak dikomit secara atomik setelah verifikasi serta pemeriksaan keunikan terakhir berhasil. |
| ACC-BR-08 | Maksimal satu request perubahan kontak utama berstatus pending per pengguna. |
| ACC-BR-09 | Preferensi komunikasi promosi bersifat opsional dan tidak otomatis disetujui saat registrasi. |
| ACC-BR-10 | Perubahan consent disimpan sebagai riwayat; record lama tidak dihapus/ditimpa. |
| ACC-BR-11 | Opt-out promosi tidak mematikan notifikasi layanan esensial. |
| ACC-BR-12 | PB-04 menggunakan `users`, `verification_challenges`, dan `user_consents` yang sudah ada. |
| ACC-BR-13 | Audit aktivitas menggunakan mekanisme PB-30, bukan tabel audit baru per fitur. |
| ACC-BR-14 | Data kontak dan perubahan akun harus dilindungi oleh kontrol akses dan minimisasi data. |

## 11. Mermaid Flowchart

Diagram berikut merupakan sumber utama flowchart visual `fc4-user-account-management.png`.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka menu Profil/Akun]
    B --> C{Sesi PB-03 valid?}
    C -- Tidak --> D[Arahkan ke Login]
    D --> Z([Selesai])
    C -- Ya --> E[Ambil user_id dari sesi tervalidasi]
    E --> F[Muat profil, kontak, dan consent terkini]
    F --> G{Pilih tindakan akun}

    G -- Edit profil --> H[Ubah nama lengkap]
    H --> I{Nama valid?}
    I -- Tidak --> J[Tampilkan validasi]
    J --> H
    I -- Ya --> K[Simpan users.full_name dan updated_at]
    K --> R[Catat audit dan tampilkan konfirmasi]

    G -- Ubah kontak --> L[Masukkan tipe dan kontak baru]
    L --> M{Format valid dan kontak unik?}
    M -- Tidak --> N[Tampilkan error; kontak lama tetap]
    N --> L
    M -- Ya --> O[Buat contact change request pending]
    O --> P[Buat challenge OTP purpose CONTACT_CHANGE]
    P --> Q[Kirim OTP ke kontak baru]
    Q --> S[Pengguna memasukkan OTP]
    S --> T{OTP valid dan request aktif?}
    T -- Tidak --> U[Tampilkan error / retry sesuai limit]
    U --> S
    T -- Ya --> V{Kontak masih unik?}
    V -- Tidak --> W[Tolak perubahan; kontak lama tetap]
    V -- Ya --> X[Commit users contact dan tandai request verified]
    X --> R

    G -- Preferensi --> AA[Ubah consent komunikasi opsional]
    AA --> AB{Konfigurasi consent tersedia?}
    AB -- Tidak --> AC[Tampilkan bahwa preferensi belum tersedia]
    AB -- Ya --> AD[Simpan record user_consents baru]
    AD --> R

    R --> AE{Ada tindakan lain?}
    AC --> AE
    W --> AE
    AE -- Ya --> G
    AE -- Tidak --> Z([Selesai])
```

## 12. Referensi dan Traceability

- PRD: `product/_general/prd.md` — bagian 1.6, 4, 5.3, 6, 7.2, 8.1, 8.2, dan 8.4.
- Master Product Backlog: PB-04 — User Account Management.
- PB-02: `users`, `user_consents`, dan `verification_challenges`.
- PB-03: autentikasi dan sesi aktif (`user_sessions`).
- PB-30: audit log, konfigurasi consent, kebijakan privasi, dan konfigurasi komunikasi.

## 13. Catatan Implementasi untuk Role Terkait

- **System Analyst:** menjaga batas bahwa PB-04 mengelola profil akun, bukan profil risiko, akun investasi, atau KYC; pastikan ownership, OTP, consent, dan transisi status terdokumentasi.
- **UI/UX:** sediakan halaman profil, edit nama, pengaturan kontak, status verifikasi kontak, serta preferensi komunikasi yang tidak mencampur consent wajib dan opsional.
- **Vibe Coder:** gunakan user ID dari sesi server; gunakan schema Prisma terpusat; gunakan transaksi database saat commit kontak; gunakan kembali `verification_challenges` dan `user_consents`; hindari endpoint update berdasarkan `user_id` dari request body tanpa verifikasi ownership.
- **QA:** uji sesi invalid, IDOR/akses akun lain, nama tidak valid, kontak duplikat, OTP salah/kedaluwarsa/replay, pembatalan, konflik unique saat commit, consent default off, withdrawal, dan rollback ketika terjadi kegagalan.
- **Admin/Compliance:** mengelola teks dan versi consent, kategori komunikasi, dasar pemrosesan, retensi, dan audit sesuai kewenangan.

---
