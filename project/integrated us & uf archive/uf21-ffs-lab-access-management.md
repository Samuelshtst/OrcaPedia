# UF-21: User Flow — FFS Lab Access Management

## 1. Identitas User Flow

| Atribut | Keterangan |
|---|---|
| ID User Flow | UF-21 |
| ID Product Backlog | PB-21 |
| Nama fitur | FFS Lab Access Management |
| Aktor utama | Registered User |
| Aktor pendukung | OrcaPedia System, PB-15 Package/Benefit Service, PB-20 Subscription Service, PB-22/PB-23 Workspace/Feature Service, PB-30 Admin/Audit |
| Trigger utama | Pengguna membuka FFS Lab atau meminta session/workspace |
| Output utama | Access decision, session context, usage ledger (Plus), session state |
| Dokumen terkait | US-21, DT-21, PRD BR-05, BR-22–BR-25, DT-15, DT-20 |

## 2. Tujuan dan Batas Proses

User Flow ini menjelaskan proses verifikasi entitlement FFS Lab, inisiasi workspace, konsumsi kuota Plus setelah workspace READY, pengelolaan sesi, serta penutupan/timeout. PB-21 menjadi gerbang akses dan pemilik session lifecycle. FFS Explorer dan alat analisis tetap dieksekusi oleh PB-22/PB-23.

## 3. Aktor dan Tanggung Jawab

| Aktor/Komponen | Tanggung jawab |
|---|---|
| Registered User | Membuka FFS Lab, memilih produk, menggunakan/menutup workspace. |
| Authentication/User Service | Memastikan user login dan account status valid. |
| PB-15 Package/Benefit Service | Menyediakan package version serta konfigurasi benefit `FFS_LAB`. |
| PB-20 Subscription Service | Menyediakan assignment, status, dan periode subscription aktif. |
| PB-21 Access & Session Service | Memutuskan akses, membuat session, menghitung quota Plus, merekam usage dan session lifecycle. |
| PB-22 FFS Explorer | Menyiapkan FFS data/workspace component serta mengembalikan readiness signal. |
| PB-23 Analysis Tools | Memakai session context untuk tool yang termasuk ruang lingkup PB-23 dan mengevaluasi benefit spesifiknya. |
| PB-30 Admin/Audit | Menyediakan RBAC, approval, audit sink, dan konfigurasi sistem bersama. |

## 4. Preconditions

1. Pengguna memiliki akun terdaftar dan sesi login yang valid.
2. Status akun memenuhi syarat akses.
3. Package version beserta benefit `FFS_LAB` tersedia, disetujui, dan dipublikasikan pada PB-15.
4. PB-20 dapat memberikan subscription assignment dan periode yang berlaku pada waktu server.
5. PB-22/FFS runtime dapat memuat data FFS dan memberi sinyal workspace readiness.
6. Environment (DEMO/SANDBOX/LIVE) telah ditetapkan dan terisolasi.
7. Feature availability dan kapasitas layanan memungkinkan pembukaan sesi.

## 5. Trigger

- Pengguna memilih menu FFS Lab atau tombol “Buka FFS Lab” dari detail produk.
- Pengguna meminta workspace baru untuk produk FFS.
- Pengguna reconnect ke session yang masih aktif.
- Pengguna mengirim aktivitas/heartbeat atau menutup workspace.
- Scheduler/worker mendeteksi sesi tidak aktif selama 30 menit.
- Admin berwenang memproses koreksi ledger yang telah diotorisasi.

## 6. Main Flow

### MF-01 — User Meminta Akses dan Sistem Mengevaluasi Entitlement

1. User membuka halaman FFS Lab atau memilih tindakan untuk membuka workspace.
2. Client mengirim request kepada PB-21 dengan session token, product reference, environment, dan idempotency key untuk request inisiasi.
3. PB-21 memvalidasi authentication dan account status melalui layanan identitas.
4. PB-21 mengambil package code, package version, benefit `FFS_LAB`, subscription status, serta periode aktif dari PB-15 dan PB-20.
5. PB-21 memvalidasi periode berbayar dengan waktu server: `starts_at <= now < ends_at`; status `ACTIVE` saja tidak cukup.
6. PB-21 memeriksa feature availability, environment, validitas product reference, dan konfigurasi benefit.
7. PB-21 menentukan hasil entitlement:
   - `NO_ACCESS`: Free/Basic ditolak.
   - `LIMITED`: Plus dilanjutkan ke evaluasi kuota pada period aktif.
   - `FULL`: Premium dapat dilanjutkan tanpa limit tiga sesi Plus.
8. Jika akses tidak diberikan, sistem mengembalikan deny response yang aman beserta reason code dan informasi upgrade/ketentuan yang relevan.
9. Jika akses diberikan, PB-21 memeriksa apakah idempotency key mengacu pada session request yang sudah ada.
10. Jika merupakan request baru, PB-21 membuat session berstatus `INITIALIZING`, mengikatnya pada user, product, subscription, subscription period, package version, dan environment.
11. PB-21 meminta PB-22/runtime menyiapkan workspace FFS dengan session context yang terverifikasi.
12. Sistem mengembalikan response inisialisasi; kuota Plus belum dipotong.

### MF-02 — Workspace Siap, Sesi Diaktifkan, dan Kuota Plus Dicatat

1. PB-22/runtime memuat FFS data dan menyiapkan workspace.
2. Setelah seluruh prasyarat workspace terpenuhi, PB-22/runtime mengirim readiness callback/internal event ke PB-21.
3. PB-21 memvalidasi signature/service identity, session ownership, session state, environment, dan correlation reference.
4. PB-21 memeriksa ulang entitlement subscription untuk mencegah akses dari periode yang sudah berakhir/suspended.
5. Untuk paket Plus, PB-21 memulai transaksi dengan concurrency control pada subscription period yang sedang aktif.
6. PB-21 menghitung net usage dari `ffs_lab_usage_ledger` untuk `subscription_period_id` terkait.
7. Jika masih ada kuota, PB-21 membuat satu ledger debit dan mengubah session menjadi `ACTIVE` dalam transaksi yang sama.
8. Jika tidak ada kuota tersisa, PB-21 menolak aktivasi workspace; tidak membuat debit dan mengubah sesi menjadi `REVOKED`/`FAILED` dengan reason `QUOTA_EXHAUSTED` sesuai state transition.
9. Untuk Premium, PB-21 mengubah session menjadi `ACTIVE` tanpa debit kuota Plus.
10. PB-21 mencatat `workspace_ready_at` dan `last_activity_at` menggunakan waktu server.
11. PB-21 mengembalikan session context yang aktif kepada client dan/atau PB-22.
12. User menggunakan workspace sesuai akses yang diizinkan.

### MF-03 — Session Lifecycle, Reconnect, dan Penutupan

1. Selama workspace digunakan, client mengirim aktivitas/heartbeat yang sah.
2. PB-21 memverifikasi session ID, user ownership, session status, subscription entitlement, serta environment.
3. Jika valid, PB-21 memperbarui `last_activity_at` berdasarkan waktu server.
4. Jika user melakukan reconnect dan session masih `ACTIVE` serta belum idle 30 menit, PB-21 mengembalikan session yang sama.
5. Jika user menekan close, client mengirim permintaan penutupan.
6. PB-21 memvalidasi kepemilikan dan mengubah status menjadi `COMPLETED`, mengisi `closed_at` dan reason code.
7. Jika tidak ada aktivitas valid selama 30 menit, worker menandai session `EXPIRED`.
8. Operasi berikutnya terhadap session yang sudah berakhir ditolak; user perlu memulai sesi baru jika entitlement masih tersedia.
9. Untuk Plus, debit yang sudah tercatat tidak otomatis dikembalikan ketika sesi ditutup, timeout, atau terjadi gangguan setelah workspace READY.

## 7. Alternative Flow

| ID | Kondisi | Alur alternatif | Hasil |
|---|---|---|---|
| AF-01 | User belum login | Arahkan ke login dan simpan return path yang aman. | Tidak ada session dibuat. |
| AF-02 | Akun belum aktif/suspended | Tampilkan status akun dan jalur pemulihan sesuai PB-02/PB-30. | Access denied. |
| AF-03 | Paket Free | Tampilkan akses FFS Lab tidak termasuk Free dan ringkasan paket yang tersedia. | Tidak ada session. |
| AF-04 | Paket Basic | Tampilkan akses FFS Lab tidak termasuk Basic. | Tidak ada session. |
| AF-05 | Paket Plus dengan kuota tersisa | Buat session `INITIALIZING`; tunggu sinyal READY sebelum debit. | Workspace disiapkan. |
| AF-06 | Paket Plus dengan kuota habis | Tampilkan 0 sesi tersedia dan tanggal/periode reset dari PB-20. | Tidak ada session baru yang dapat aktif. |
| AF-07 | Paket Premium | Lewati perhitungan limit Plus, tetap lakukan validasi entitlement dan kapasitas. | Session dapat dibuat. |
| AF-08 | Request inisiasi dikirim ulang | Cari berdasarkan idempotency key dan kembalikan session yang sama. | Tidak ada duplicate session. |
| AF-09 | Reconnect session aktif | Validasi owner dan inactivity window, lalu kembalikan session context yang ada. | Tidak ada debit baru. |
| AF-10 | Produk FFS berubah | User meminta workspace baru; validasi product reference dan buat session baru. | Session baru memakai entitlement saat ini. |
| AF-11 | Session ditutup manual | Set status `COMPLETED` dan catat waktu penutupan. | Usage debit Plus tetap berlaku. |
| AF-12 | Session idle 30 menit | Worker mengubah status ke `EXPIRED`. | Workspace tidak dapat digunakan lagi. |
| AF-13 | Admin melakukan koreksi usage | Admin berpermission mengirim adjustment command dengan reason dan approval. | Ledger kompensasi baru tercatat. |
| AF-14 | Package/benefit version berubah | Session baru membaca versi benefit yang terikat pada subscription/period aktif menurut PB-20. | Tidak mengubah session historis. |
| AF-15 | Upgrade/downgrade subscription | PB-21 meminta evaluasi entitlement baru dari PB-20; proses perubahan paket tetap milik PB-20. | Hak akses mengikuti versi/period yang dinyatakan PB-20. |
| AF-16 | Dependency service pulih setelah gangguan | User mengulangi permintaan dengan idempotency key baru hanya setelah hasil request sebelumnya diketahui; sistem memeriksa kembali state. | Tidak ada debit ganda. |

## 8. Exception Flow

| ID | Kondisi exception | Penanganan sistem | Dampak |
|---|---|---|---|
| EF-01 | Authentication token tidak valid/expired | Tolak request dan minta login ulang. | Tidak ada session. |
| EF-02 | PB-15 tidak dapat diakses | Fail-closed untuk session baru. | Tidak mengasumsikan entitlement `FULL`. |
| EF-03 | PB-20 tidak dapat memverifikasi subscription/period | Fail-closed untuk session baru dan operasi yang butuh revalidasi. | Tidak ada hak akses baru yang diberikan. |
| EF-04 | Benefit `FFS_LAB` tidak ditemukan/konfigurasi malformed | Catat error operasional, kirim deny response. | Tidak ada default grant. |
| EF-05 | Subscription belum mulai/expired/suspended/cancelled | Tolak session atau operasi workspace. | Tidak ada masa tenggang PB-21. |
| EF-06 | FFS data gagal dimuat sebelum READY | Tandai session `FAILED`; jangan membuat debit Plus. | Kuota tetap. |
| EF-07 | READY callback tidak autentik/invalid | Tolak callback dan catat security event. | Session tidak menjadi ACTIVE. |
| EF-08 | READY callback terlambat setelah subscription expired | Revalidasi entitlement; jangan aktifkan session. | Tidak ada akses melewati masa aktif. |
| EF-09 | Kuota habis antara initialization dan READY | Tolak aktivasi saat transaksi usage; jangan debit. | Client harus menampilkan quota exhausted. |
| EF-10 | Dua request READY bersamaan pada sisa satu kuota | Lock period/ledger scope dan commit hanya satu debit. | Limit tidak terlampaui. |
| EF-11 | Duplicate READY callback | Unique reference/idempotency check lalu kembalikan hasil sebelumnya. | Satu debit maksimum. |
| EF-12 | Gagal commit database saat membuat debit dan activate session | Rollback seluruh transaksi; retry aman dengan idempotency key. | Tidak ada session aktif tanpa debit atau debit tanpa status aktif. |
| EF-13 | Client mencoba mengubah package/period/quota | Abaikan input entitlement dari client; baca ulang sumber server. | Tidak ada privilege escalation. |
| EF-14 | User berbeda mencoba memakai session | Tolak dengan respons generik dan audit. | Tidak membocorkan data session. |
| EF-15 | Heartbeat diterima setelah session expired/completed | Tolak dan minta session baru. | Session tidak hidup kembali. |
| EF-16 | Inactivity worker terlambat | Setiap operasi tetap mengevaluasi `last_activity_at` dan inactivity threshold. | Worker delay tidak memperpanjang session. |
| EF-17 | Gangguan setelah session Plus sudah READY/debit | Tandai session sesuai kondisi gangguan; tidak auto-refund kuota. Koreksi hanya melalui adjustment resmi. | Ledger tetap konsisten. |
| EF-18 | Audit/event sink PB-30 tidak tersedia | Simpan transactional outbox bila event penting; retry pengiriman tanpa menduplikasi business action. | Operasi tidak menggandakan session/usage. |
| EF-19 | Environment mismatch | Tolak request atau callback yang berasal dari environment berbeda. | Tidak ada silang penggunaan data DEMO/LIVE. |
| EF-20 | Kapasitas runtime tidak tersedia | Tolak/queue inisialisasi sebelum READY tanpa memotong kuota. | Kuota tidak terpakai. |

## 9. Business Rules dan Decision Table

### 9.1 Access Decision Table

| Kondisi | Hasil akses | Usage debit Plus |
|---|---|---|
| Not authenticated | DENY | Tidak |
| Account not ACTIVE | DENY | Tidak |
| FREE + `NO_ACCESS` | DENY | Tidak |
| BASIC + `NO_ACCESS` | DENY | Tidak |
| PLUS + active period + quota available | ALLOW initialization | Setelah READY |
| PLUS + active period + quota exhausted | DENY | Tidak |
| PREMIUM + active period + `FULL` | ALLOW initialization | Tidak |
| Paid period not active/expired | DENY | Tidak |
| Benefit missing/invalid | DENY (fail-closed) | Tidak |
| Dependency unavailable | DENY for new session | Tidak |

### 9.2 Session State Transition

| Current state | Event/condition | Next state | Kuota Plus |
|---|---|---|---|
| `INITIALIZING` | Workspace READY dan entitlement valid | `ACTIVE` | Debit satu kali untuk Plus |
| `INITIALIZING` | Load/runtime failure sebelum READY | `FAILED` | Tidak didebit |
| `INITIALIZING` | Quota exhausted atau entitlement revoke saat READY | `REVOKED` | Tidak didebit |
| `ACTIVE` | User close | `COMPLETED` | Debit tetap dihitung |
| `ACTIVE` | 30 menit tanpa aktivitas | `EXPIRED` | Debit tetap dihitung |
| `ACTIVE` | Subscription tidak lagi berhak/akses dicabut | `REVOKED` | Debit tetap dihitung |
| Terminal state | Retry/heartbeat | Tetap terminal; reject | Tidak ada debit baru |

Status terminal: `COMPLETED`, `EXPIRED`, `FAILED`, `REVOKED`. Terminal state tidak dapat dibuka kembali; reconnect hanya untuk session `ACTIVE` yang masih valid.

### 9.3 Flowchart (Mermaid)

```mermaid
flowchart TD
    A([User membuka FFS Lab]) --> B{Login valid dan akun aktif?}
    B -- Tidak --> B1[Login ulang / tampilkan status akun]
    B -- Ya --> C[PB-21 ambil package benefit PB-15 dan subscription PB-20]
    C --> D{Benefit FFS_LAB valid dan period aktif?}
    D -- Tidak --> X[DENY - fail closed]
    D -- Ya --> E{Access mode?}
    E -- NO_ACCESS --> X
    E -- LIMITED / Plus --> F[Hitung usage pada subscription_period_id]
    E -- FULL / Premium --> H[Buat session INITIALIZING]
    F --> G{Kuota masih tersedia?}
    G -- Tidak --> X
    G -- Ya --> H
    H --> I[PB-22/runtime menyiapkan FFS workspace]
    I --> J{Workspace READY?}
    J -- Tidak --> K[Session FAILED - tanpa debit]
    J -- Ya --> L[Revalidasi entitlement dan environment]
    L --> M{Masih eligible?}
    M -- Tidak --> N[REVOKED - tanpa debit]
    M -- Ya --> O{Paket Plus?}
    O -- Ya --> P[Lock period dan validasi limit secara atomik]
    P --> Q{Sisa kuota?}
    Q -- Tidak --> R[REVOKED - quota exhausted]
    Q -- Ya --> S[Debit ledger satu kali + session ACTIVE]
    O -- Tidak / Premium --> T[Session ACTIVE tanpa debit Plus]
    S --> U[User menggunakan workspace]
    T --> U
    U --> V{Close / inactivity 30 menit / entitlement revoked?}
    V -- Aktivitas valid --> W[Update last_activity_at]
    W --> U
    V -- User close --> Y[COMPLETED]
    V -- Idle 30 menit --> Z[EXPIRED]
    V -- Entitlement revoked --> AA[REVOKED]
```

## 10. Postconditions

### Jika sukses
- Access decision `ALLOW` tersedia untuk session request.
- Session tersimpan dan terikat pada user, product, subscription, period, package version, dan environment.
- Plus: debit usage dibuat satu kali saat workspace READY.
- Premium: session dicatat tanpa debit kuota Plus.
- Session state, last activity, end time, dan reason dapat ditelusuri.

### Jika ditolak/gagal
- Tidak ada session aktif baru.
- Tidak ada usage debit untuk load failure sebelum READY, quota rejection, invalid entitlement, atau environment mismatch.
- Reason code aman tersedia bagi UI dan audit.

## 11. Integrasi Lintas Product Backlog

| PB | Contract / dependency | Batas tanggung jawab |
|---|---|---|
| PB-15 | Read package version dan `FFS_LAB` benefit | PB-15 mendefinisikan hak/limit; PB-21 menegakkan sesi. |
| PB-20 | Read current subscription assignment dan active period | PB-20 mengelola lifecycle/period; PB-21 tidak mengubah subscription. |
| PB-22 | Workspace initialization, FFS readiness, FFS Explorer | PB-22 memiliki konten/komponen FFS, PB-21 memiliki akses/session. |
| PB-23 | Session context untuk analysis/simulation tools | PB-23 tetap mengevaluasi benefit spesifik Advanced Simulation dan usage-nya. |
| PB-30 | RBAC, audit, feature flags, admin approval, outbox | PB-30 menyediakan kontrol bersama; PB-21 menyimpan session & usage domain data. |

## 12. Catatan Keputusan dan Hal yang Perlu Dikunci

1. **Timeout:** baseline PB-15 adalah 30 menit tanpa aktivitas. Jenis aktivitas yang dianggap valid (heartbeat, interaksi workspace, atau request data) harus konsisten di API contract.
2. **Workspace READY:** PB-22/runtime harus mendefinisikan readiness signal yang dapat dipercaya dan idempotent; browser tidak boleh menyatakan READY sendiri.
3. **Gangguan pasca-READY:** baseline tidak otomatis mengembalikan kuota setelah sesi aktif. Kebijakan goodwill/adjustment dapat diproses admin melalui ledger kompensasi yang diaudit.
4. **Premium fair-use:** tidak ada batas tiga sesi paket, namun kapasitas teknis, security, anti-abuse, dan kebijakan fair-use PB-15 berlaku. Limit teknis harus dikomunikasikan dan bukan disamarkan sebagai kuota subscription.
5. **Perubahan paket di tengah periode:** PB-20 menentukan package version dan effective time. PB-21 tidak mengasumsikan prorata atau reset kuota; entitlement mengikuti contract PB-20.
6. **Session expiry karena subscription:** tidak ada grace period. Detail graceful shutdown pada UI/runtime dapat diputuskan saat system design, tetapi tidak boleh memberi operasi baru setelah entitlement berakhir.

## 13. Definition of Done

- Main Flow, Alternative Flow, Exception Flow, dan state transition diimplementasikan.
- Semua AC US-21 lulus.
- Quota debit Plus tepat satu kali pada workspace READY dan maksimal sesuai benefit period.
- Free/Basic denied, Plus limited, Premium full sesuai package version/active period.
- Timeout 30 menit, close, reconnect, owner validation, idempotency, concurrency, dan environment isolation lulus.
- PB-22 readiness contract dan PB-23 session context telah disepakati.
- Audit serta admin adjustment memakai permission dan immutable ledger.
