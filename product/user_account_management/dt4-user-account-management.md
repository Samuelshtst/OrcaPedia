# DT-04: Database Requirement — User Account Management

## 1. Identitas Dokumentasi

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-04 |
| ID Product Backlog | PB-04 |
| ID User Story | US-04 |
| ID User Flow | UF-04 |
| Nama fitur | User Account Management |
| Status kebutuhan database | **Perlu** |
| Alasan utama | PB-04 memperbarui data profil pengguna yang harus persisten, mencatat permintaan perubahan kontak dan verifikasi kontak baru, serta menyimpan riwayat preferensi/consent komunikasi opsional. |

## 2. Tujuan Dokumentasi

Dokumen ini mendefinisikan kebutuhan data PB-04, entitas yang digunakan atau diperluas, atribut, tipe data, primary key, foreign key, relasi, constraint, sumber data, serta dampaknya terhadap database terpusat OrcaPedia.

DT-04 merupakan kebutuhan data per fitur, bukan instruksi untuk membuat database PB-04 yang terpisah. Seluruh entitas harus dinormalisasi ke satu `db/schema.prisma` sesuai pendekatan schema-first pada panduan Vibe Coding.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU database.**

PB-04 mengubah informasi akun yang harus tetap tersedia setelah pengguna berpindah halaman, logout, atau login dari perangkat lain. Sistem perlu mengingat:

1. Perubahan nama lengkap pada akun yang sudah ada.
2. Kontak utama yang sudah diverifikasi.
3. Permintaan perubahan kontak baru, status verifikasi, dan waktu kedaluwarsa.
4. Challenge OTP yang terkait dengan perubahan kontak.
5. Riwayat pilihan consent komunikasi opsional.
6. Waktu pembaruan data akun serta peristiwa audit yang relevan.

PB-04 **tidak** membuat tabel `users` baru, `user_consents` baru, atau `verification_challenges` baru. Entitas akun, consent, dan challenge dari PB-02 digunakan kembali. PB-04 menambahkan satu entitas `user_contact_change_requests` dan memperluas `verification_challenges` untuk membedakan tujuan challenge registrasi dan perubahan kontak.

Tidak diperlukan tabel `user_profiles` karena nama lengkap dan kontak utama merupakan atribut akun yang sudah berada pada `users`. Tidak diperlukan tabel `user_preferences` terpisah untuk cakupan awal karena preferensi komunikasi yang didefinisikan dapat ditelusuri sebagai riwayat consent melalui `user_consents`.

## 4. Data yang Dibutuhkan Fitur

### 4.1. Data yang Dibaca

| No. | Data | Tipe | Wajib? | Sumber | Tujuan |
|---:|---|---|---|---|---|
| 1 | User ID | uuid | Ya | Sesi tervalidasi PB-03 | Menentukan pemilik akun; bukan diambil dari input bebas browser. |
| 2 | Nama lengkap | string | Ya | `users.full_name` | Ditampilkan dan menjadi nilai awal edit profil. |
| 3 | Tipe kontak utama | enum/string | Ya | `users.contact_type` | Menampilkan apakah kontak utama EMAIL atau PHONE. |
| 4 | Nilai kontak utama | string | Ya | `users.contact_value` | Menampilkan kontak utama, dapat dimasking pada UI. |
| 5 | Waktu verifikasi kontak | DateTime | Tidak | `users.contact_verified_at` | Menampilkan status kontak terverifikasi/belum. |
| 6 | Status akun | enum/string | Ya | `users.account_status` | Ditampilkan read-only; PB-04 tidak mengubahnya. |
| 7 | Waktu pembuatan akun | DateTime | Ya | `users.created_at` | Informasi ringkas akun jika ditampilkan. |
| 8 | Request perubahan kontak aktif/terakhir | Relasi record | Tidak | `user_contact_change_requests` | Menampilkan status dan kontak baru yang sedang menunggu verifikasi. |
| 9 | Consent komunikasi terbaru | record `user_consents` | Tidak | `user_consents` | Menampilkan pilihan komunikasi terkini berdasarkan consent type yang dikonfigurasi. |

### 4.2. Data Input Pengguna

| No. | Data | Tipe | Wajib? | Validasi/Aturan | Penyimpanan |
|---:|---|---|---|---|---|
| 1 | Nama lengkap baru | string | Saat edit nama | Tidak boleh kosong; panjang/karakter mengikuti validasi form aplikasi. | `users.full_name` setelah validasi. |
| 2 | Tipe kontak baru | enum/string | Saat ubah kontak | EMAIL atau PHONE. | `user_contact_change_requests.new_contact_type`. |
| 3 | Nilai kontak baru | string | Saat ubah kontak | Format valid dan dinormalisasi mengikuti PB-02; harus unik. | `user_contact_change_requests.new_contact_value`. |
| 4 | OTP | string transien | Saat verifikasi | Dicocokkan dengan challenge hash yang aktif. | Tidak disimpan plaintext; challenge menyimpan `otp_hash`. |
| 5 | Pilihan consent komunikasi | boolean | Jika fitur dikonfigurasi | Pengguna melakukan tindakan aktif/nonaktif secara jelas; tidak ada default opt-in. | Record baru pada `user_consents.accepted`. |
| 6 | Konfirmasi teks consent | boolean/interaksi transien | Saat opt-in, sesuai desain | Harus mengacu pada teks dan versi yang benar-benar ditampilkan. | Waktu dan versi dicatat pada `user_consents`. |

### 4.3. Data yang Dihasilkan Sistem

- ID permintaan perubahan kontak.
- Status request: `PENDING_VERIFICATION`, `VERIFIED`, `EXPIRED`, `CANCELED`, atau `REJECTED`.
- Waktu request dibuat, kedaluwarsa, diverifikasi, atau dibatalkan.
- Challenge OTP dengan `purpose = CONTACT_CHANGE` dan referensi ke request.
- Waktu perubahan profil dan kontak melalui `updated_at` serta audit event.
- Riwayat consent komunikasi opsional dengan nilai accepted, versi teks/dokumen, dan waktu tindakan.

## 5. Struktur Entitas dan Tabel

### 5.1. Tabel `users` — Menggunakan Kembali PB-02

Tabel `users` tetap menjadi sumber identitas akun. PB-04 tidak membuat tabel akun/profil baru. PB-04 memperbarui field tertentu pada record yang sama.

| Kolom | Tipe data | Wajib? | Perlakuan PB-04 | Keterangan |
|---|---|---|---|---|
| id | uuid | Ya | Read-only | Primary Key akun. Diperoleh dari sesi tervalidasi. |
| full_name | string | Ya | **Update** | Nama lengkap yang dapat diperbarui pemilik akun. |
| contact_type | enum/string | Ya | **Update setelah verifikasi** | EMAIL atau PHONE untuk kontak utama. Tidak berubah selama request pending. |
| contact_value | string | Ya | **Update setelah verifikasi** | Kontak utama yang dinormalisasi dan unik. |
| password_hash | string | Ya | Tidak diubah | Dipakai PB-03; PB-04 tidak mengelola password. |
| account_status | enum/string | Ya | Read-only | PENDING_VERIFICATION, ACTIVE, SUSPENDED sesuai lifecycle. |
| contact_verified_at | DateTime | Tidak | **Update setelah verifikasi** | Diisi ketika kontak baru tervalidasi. |
| created_at | DateTime | Ya | Read-only | Timestamp pembuatan akun. |
| updated_at | DateTime | Ya | **Update** | Diubah ketika atribut akun diperbarui. |

**Primary Key:** `users.id`.

**Unique Constraint:** pasangan (`contact_type`, `contact_value`) harus tetap unik setelah normalisasi, mengikuti DT-02.

**Catatan:** update `contact_type`, `contact_value`, `contact_verified_at`, dan `updated_at` harus dilakukan sebagai satu transaksi database setelah OTP valid. Jangan memperbarui kontak utama saat request baru dibuat.

### 5.2. Tabel Baru `user_contact_change_requests`

**Alasan dibuat:** proses perubahan kontak memerlukan data sementara/persisten untuk mencatat kontak tujuan sebelum diverifikasi. Tanpa entitas permintaan terpisah, sistem berisiko menimpa kontak login yang masih sah sebelum kepemilikan kontak baru terbukti.

| Kolom | Tipe data | Wajib? | Keterangan/Aturan |
|---|---|---|---|
| id | uuid | Ya | Primary Key; ID unik permintaan perubahan kontak. |
| user_id | uuid | Ya | Foreign Key ke `users.id`; pemilik request. |
| new_contact_type | enum/string | Ya | EMAIL atau PHONE. Harus sesuai format `new_contact_value`. |
| new_contact_value | string | Ya | Kontak baru yang telah dinormalisasi; belum menjadi kontak utama sampai diverifikasi. |
| status | enum/string | Ya | `PENDING_VERIFICATION`, `VERIFIED`, `EXPIRED`, `CANCELED`, atau `REJECTED`. |
| expires_at | DateTime | Ya | Batas waktu request untuk diverifikasi; mengikuti konfigurasi challenge/kebijakan PB-02. |
| verified_at | DateTime | Tidak | Waktu request diverifikasi berhasil. Null sebelum sukses. |
| canceled_at | DateTime | Tidak | Waktu request dibatalkan pengguna/sistem. Null jika tidak dibatalkan. |
| created_at | DateTime | Ya | Waktu request dibuat. |
| updated_at | DateTime | Ya | Waktu record request diperbarui. |

**Primary Key:** `user_contact_change_requests.id`.

**Foreign Key:** `user_contact_change_requests.user_id` → `users.id`.

**Relasi:** `users` 1:N `user_contact_change_requests` untuk riwayat permintaan perubahan kontak.

**Constraint yang disarankan:**

- Setiap request wajib dimiliki satu pengguna yang valid.
- Satu pengguna hanya boleh mempunyai satu request berstatus `PENDING_VERIFICATION` pada satu waktu. Jika partial unique index tidak didukung DB yang dipilih, kontrol dilakukan dalam transaksi aplikasi dengan locking/constraint pendukung.
- `new_contact_type` hanya EMAIL atau PHONE.
- `new_contact_value` disimpan dalam bentuk normalized, bukan raw value yang belum dibersihkan.
- Request berstatus `VERIFIED`, `CANCELED`, `EXPIRED`, atau `REJECTED` tidak dapat kembali menjadi pending atau dipakai ulang.
- `verified_at` wajib terisi jika status `VERIFIED`; `canceled_at` wajib terisi jika status `CANCELED`.
- `expires_at` harus lebih besar daripada `created_at`.
- Kontak baru harus diperiksa terhadap unique constraint `users(contact_type, contact_value)` pada saat pengajuan dan diperiksa ulang pada saat commit.
- Data kontak pada request tunduk pada kontrol akses, minimisasi, dan retensi data pribadi.

### 5.3. Tabel `verification_challenges` — Perluasan PB-02

PB-04 menggunakan kembali tabel `verification_challenges` yang sudah dibuat PB-02. Untuk membedakan OTP registrasi dan OTP perubahan kontak, skema perlu diperluas.

| Kolom existing/baru | Tipe data | Wajib? | Perlakuan PB-04 | Keterangan |
|---|---|---|---|---|
| id | uuid | Ya | Read-only | Primary Key challenge. |
| user_id | uuid | Ya | Read-only | Foreign Key ke `users.id`. |
| channel | enum/string | Ya | Create | EMAIL atau SMS sesuai tipe kontak baru. |
| otp_hash | string | Ya | Create/verify | Hash OTP; tidak menyimpan plaintext. |
| expires_at | DateTime | Ya | Create/verify | Kedaluwarsa challenge. |
| attempts_used | number:int | Ya | Update saat verifikasi | Jumlah percobaan. |
| max_attempts | number:int | Ya | Configured | Batas percobaan dari konfigurasi. |
| resend_count | number:int | Ya | Update saat resend | Jumlah pengiriman ulang. |
| sent_at | DateTime | Tidak | Update | Waktu pengiriman. |
| consumed_at | DateTime | Tidak | Update | Waktu challenge digunakan sukses. |
| invalidated_at | DateTime | Tidak | Update | Waktu challenge dibatalkan/diinvalidasi. |
| purpose | enum/string | Ya setelah migrasi | **Field baru** | Minimal `REGISTRATION` dan `CONTACT_CHANGE`; diperlukan untuk memisahkan alur PB-02 dan PB-04. Nilai existing perlu di-backfill sebagai `REGISTRATION`. |
| contact_change_request_id | uuid | Tidak | **Field baru** | Foreign Key opsional ke `user_contact_change_requests.id`; terisi untuk challenge perubahan kontak, null untuk challenge registrasi. |
| created_at | DateTime | Ya | Existing | Waktu record dibuat. |

**Primary Key:** `verification_challenges.id`.

**Foreign Key:**
- `verification_challenges.user_id` → `users.id`.
- `verification_challenges.contact_change_request_id` → `user_contact_change_requests.id` (nullable).

**Relasi:** satu request perubahan kontak dapat mempunyai beberapa challenge sepanjang mekanisme resend, sedangkan hanya challenge terbaru/aktif yang boleh diverifikasi. `user_contact_change_requests` 1:N `verification_challenges`.

**Constraint yang disarankan:**

- `purpose = CONTACT_CHANGE` mengharuskan `contact_change_request_id` terisi.
- `purpose = REGISTRATION` tidak menggunakan `contact_change_request_id`.
- `verification_challenges.user_id` harus sama dengan `user_contact_change_requests.user_id` pada relasi yang sama.
- `channel` harus konsisten dengan `new_contact_type` pada request.
- Challenge yang expired, consumed, invalidated, atau melewati max attempts tidak dapat digunakan.
- OTP asli tidak boleh disimpan sebagai plaintext dalam database, log, analytics, atau error report.
- Ketika request dibatalkan/expired/verified, challenge lain yang masih aktif untuk request harus diinvalidasi.

**Dampak ke PB-02:** perubahan model `verification_challenges` harus direview bersama karena PB-02 juga menggunakan tabel yang sama. Nilai `purpose` pada record lama perlu diisi `REGISTRATION` saat migrasi.

### 5.4. Tabel `user_consents` — Menggunakan Kembali PB-02

PB-04 menggunakan tabel consent yang dibuat PB-02 untuk mencatat preferensi komunikasi opsional. Tidak dibuat tabel preferensi/consent duplikat.

| Kolom | Tipe data | Wajib? | Perlakuan PB-04 | Keterangan |
|---|---|---|---|---|
| id | uuid | Ya | Create | Primary Key record consent baru. |
| user_id | uuid | Ya | Create | Foreign Key ke `users.id`. |
| consent_type | enum/string | Ya | Create | Menggunakan tipe khusus, misalnya `MARKETING_COMMUNICATION`; jika diperlukan dapat ada kategori edukasi terpisah yang dikelola PB-30. |
| document_version | string | Ya | Create | Versi teks consent/pemberitahuan yang benar-benar ditampilkan. |
| accepted | boolean | Ya | Create | `true` saat opt-in, `false` saat withdrawal/opt-out. |
| accepted_at | DateTime | Ya | Create | Dicatat sebagai waktu tindakan consent atau withdrawal pada setiap record baru. Semantik field existing dipertahankan sebagai timestamp tindakan. |
| created_at | DateTime | Ya | Create | Waktu record dibuat. |

**Primary Key:** `user_consents.id`.

**Foreign Key:** `user_consents.user_id` → `users.id`.

**Relasi:** `users` 1:N `user_consents`.

**Aturan penggunaan:**

- Tindakan opt-in/opt-out menambahkan record baru; jangan menimpa atau menghapus riwayat lama.
- Status aktif terkini ditentukan dari record terbaru per `user_id` dan `consent_type`.
- Jika belum ada record `MARKETING_COMMUNICATION`, status awal adalah belum menyetujui/nonaktif.
- Consent promosi tidak boleh disimpulkan dari `TERMS_OF_SERVICE` atau `PRIVACY_NOTICE_ACKNOWLEDGEMENT`.
- Versi teks yang ditampilkan harus dicatat untuk membuktikan konteks pilihan pengguna.
- Jika definisi `accepted_at` existing hanya dimaknai sebagai waktu persetujuan positif, tim perlu menambahkan `action_at` atau `withdrawn_at` melalui migrasi yang direview; jangan mengubah semantik kolom secara diam-diam.

### 5.5. Audit Log — Menggunakan Mekanisme PB-30

PB-04 menghasilkan event pembaruan profil, perubahan kontak, pembatalan request, dan perubahan consent, tetapi tidak membuat tabel audit baru.

Event minimum yang perlu diteruskan:

- `ACCOUNT_PROFILE_UPDATED`
- `ACCOUNT_CONTACT_CHANGE_REQUESTED`
- `ACCOUNT_CONTACT_CHANGE_VERIFIED`
- `ACCOUNT_CONTACT_CHANGE_REJECTED`
- `ACCOUNT_CONTACT_CHANGE_CANCELED`
- `ACCOUNT_COMMUNICATION_CONSENT_UPDATED`
- `ACCOUNT_UPDATE_FAILED` jika kebijakan audit mengharuskannya.

Audit PB-30 harus meminimalkan data. Jangan memasukkan password, OTP plaintext, session token, cookie, atau detail kontak penuh jika cukup dengan user ID, tipe tindakan, status, timestamp, serta metadata non-rahasia.

## 6. Relasi Antarentitas

```text
users (PB-02)
  |--< user_sessions (PB-03)
  |--< user_consents (PB-02; digunakan PB-04)
  |--< verification_challenges (PB-02; diperluas PB-04)
  |--< user_contact_change_requests (PB-04)
          |--< verification_challenges (purpose CONTACT_CHANGE)

central_audit_logs (PB-30)
  <-- account/profile/contact/consent events from PB-04
```

| Relasi | Kardinalitas | Penjelasan |
|---|---|---|
| users → user_contact_change_requests | One-to-Many | Satu pengguna memiliki riwayat permintaan perubahan kontak. |
| user_contact_change_requests → verification_challenges | One-to-Many | Satu request dapat memiliki challenge awal dan challenge resend; hanya satu challenge yang aktif sesuai kebijakan. |
| users → user_consents | One-to-Many | Satu pengguna dapat memiliki beberapa jenis dan versi consent serta beberapa perubahan pilihan. |
| users → user_sessions | One-to-Many | Relasi existing PB-03; PB-04 hanya memerlukan sesi valid dan tidak membuat tabel sesi baru. |
| PB-04 → audit logs PB-30 | Event/reference | Event akun diteruskan ke sistem audit terpusat. |

## 7. Data yang Tidak Boleh Disimpan oleh PB-04

- Kata sandi asli/plaintext atau password baru; PB-04 tidak mengelola perubahan password.
- OTP asli/plaintext setelah proses generate/send.
- Access token, refresh token, session token, cookie autentikasi, atau secret signing.
- Kredensial bank/e-wallet, PIN, nomor kartu pembayaran, atau password layanan pihak ketiga.
- Dokumen KYC investasi, SID, nomor RDN, rekening investasi, dan data kepemilikan unit reksa dana.
- Jawaban kuesioner profil risiko atau informasi finansial yang seharusnya dikelola PB-05 sampai PB-07.
- Kontak milik pengguna lain atau data yang tidak diperlukan untuk perubahan kontak.
- Data preferensi promosi yang disimpulkan tanpa tindakan pengguna yang tercatat.
- IP address, device fingerprint, atau metadata sensitif lain kecuali ada dasar, kebutuhan keamanan, kontrol akses, dan kebijakan retensi yang disetujui.

## 8. Business Constraints dan Validasi Data

| ID | Entitas/Field | Constraint |
|---|---|---|
| DT-ACC-01 | users.id | Seluruh query dan perubahan PB-04 harus terikat pada user ID dari sesi server yang tervalidasi. |
| DT-ACC-02 | users.full_name | Tidak boleh kosong dan harus lolos validasi sebelum update. |
| DT-ACC-03 | users.contact_type | Hanya EMAIL atau PHONE sesuai PB-02. |
| DT-ACC-04 | users.contact_value | Tetap unik pada pasangan `contact_type` + `contact_value` setelah normalisasi. |
| DT-ACC-05 | users.contact_verified_at | Kontak baru hanya boleh menjadi kontak utama setelah verifikasi berhasil. |
| DT-ACC-06 | user_contact_change_requests.user_id | Wajib mengacu pada `users.id` yang valid. |
| DT-ACC-07 | user_contact_change_requests.new_contact_type | Hanya EMAIL atau PHONE. |
| DT-ACC-08 | user_contact_change_requests.new_contact_value | Wajib dinormalisasi; harus diperiksa keunikannya sebelum request dan saat commit. |
| DT-ACC-09 | user_contact_change_requests.status | Hanya nilai status yang ditetapkan; status terminal tidak dapat kembali ke pending. |
| DT-ACC-10 | user_contact_change_requests | Maksimal satu status `PENDING_VERIFICATION` per pengguna. |
| DT-ACC-11 | user_contact_change_requests.expires_at | Harus lebih besar dari `created_at`; request tidak dapat diverifikasi setelah expired. |
| DT-ACC-12 | verification_challenges.purpose | Nilai `REGISTRATION` atau `CONTACT_CHANGE` minimal; seluruh row existing di-backfill dengan purpose yang benar. |
| DT-ACC-13 | verification_challenges.contact_change_request_id | Wajib pada purpose CONTACT_CHANGE dan null pada REGISTRATION. |
| DT-ACC-14 | verification_challenges.user_id | Harus konsisten dengan user pemilik request yang direlasikan. |
| DT-ACC-15 | verification_challenges.otp_hash | Tidak boleh berisi OTP plaintext. |
| DT-ACC-16 | verification_challenges | Challenge expired, consumed, invalidated, atau mencapai max attempts tidak dapat digunakan. |
| DT-ACC-17 | user_consents.consent_type | Consent komunikasi opsional harus mempunyai tipe terpisah dari consent wajib registrasi. |
| DT-ACC-18 | user_consents.accepted | Setiap perubahan pilihan menjadi record baru; false merupakan tindakan withdrawal/opt-out, bukan penghapusan history. |
| DT-ACC-19 | user_consents.document_version | Harus menunjukkan versi teks consent yang benar-benar ditampilkan ketika tindakan dilakukan. |
| DT-ACC-20 | user_consents.accepted_at | Dicatat pada saat tindakan opt-in/withdrawal; apabila semantik kolom existing tidak cocok, lakukan migrasi eksplisit. |
| DT-ACC-21 | Audit events | Tidak menyimpan password, OTP plaintext, token autentikasi, atau rahasia lain. |
| DT-ACC-22 | Retensi data | Permintaan kontak dan catatan consent mengikuti kebijakan retensi yang disetujui; tidak disimpan tanpa tujuan. |

## 9. Sumber Data dan Kepemilikan Data

| Data | Sumber | Pengelola utama |
|---|---|---|
| User ID | Sesi yang divalidasi PB-03 | PB-03; PB-04 menggunakan sebagai pemilik resource. |
| Nama lengkap | `users.full_name` | PB-02 membuat nilai awal; PB-04 mengelola pembaruan. |
| Kontak utama | `users.contact_type`, `users.contact_value` | PB-02 membuat nilai awal; PB-04 mengubah setelah verifikasi. |
| Status verifikasi kontak | `users.contact_verified_at` | PB-02 saat registrasi; PB-04 setelah perubahan kontak. |
| Permintaan perubahan kontak | Input pengguna | PB-04. |
| OTP challenge | Verification Service PB-02 | PB-02 sebagai mekanisme verifikasi bersama; PB-04 sebagai pemicu untuk purpose CONTACT_CHANGE. |
| Preferensi komunikasi opsional | Tindakan eksplisit pengguna | PB-04 menyimpan; PB-30 mengelola definisi tipe, wording, versi, dan konfigurasi. |
| Status akun | `users.account_status` | Lifecycle akun/admin/layanan terkait; PB-04 hanya membaca. |
| Session record | `user_sessions` | PB-03; PB-04 hanya memerlukan sesi valid. |
| Audit event | Aktivitas PB-04 | PB-04 menghasilkan; PB-30 mengelola penyimpanan terpusat. |

## 10. Asumsi dan Batasan

1. Satu `users` record per akun tetap menjadi sumber data utama; tidak dibuat `user_profiles` atau `accounts` baru.
2. Kontak utama yang tersimpan pada PB-02 hanya berubah setelah OTP ke kontak baru berhasil diverifikasi.
3. Kontak sekunder belum masuk cakupan awal; usulan PB-02 DT bahwa kontak sekunder dapat ditambahkan di PB-04 masih bersifat opsional dan memerlukan keputusan Product Owner.
4. `user_contact_change_requests` menyimpan permintaan pending dan riwayat status sesuai kebijakan retensi. Kebijakan penghapusan/anonimisasi record terminal perlu ditetapkan PB-30/Compliance.
5. Satu request dapat mempunyai beberapa challenge akibat resend, tetapi challenge lama harus diinvalidasi sesuai aturan Verification Service PB-02.
6. Penambahan `purpose` pada `verification_challenges` memerlukan migrasi yang mengisi seluruh record lama sebagai `REGISTRATION`, setelah diverifikasi terhadap data existing.
7. Nama/tipe field final dapat menyesuaikan konvensi Prisma dan database, tetapi makna, PK/FK, status, dan constraint harus dipertahankan.
8. Preferensi akun yang ditangani pada cakupan awal adalah persetujuan komunikasi edukasi/pemasaran opsional. Bahasa, tema, notifikasi granular, dan preferensi lain belum didefinisikan.
9. `user_consents` dipakai untuk riwayat perubahan pilihan; status terkini diambil dari record terbaru berdasarkan `user_id` dan `consent_type`.
10. Jika kolom `accepted_at` yang dibuat PB-02 hanya diperuntukkan bagi tindakan accepted=true, tim harus memperluas model dengan field waktu tindakan/withdrawal yang jelas sebelum menggunakan accepted=false. Perubahan semantik tidak boleh dilakukan diam-diam.
11. Durasi OTP, cooldown resend, dan jumlah percobaan tidak ditentukan ulang oleh PB-04; gunakan konfigurasi PB-02 yang telah disetujui untuk lingkungan implementasi.
12. Keputusan apakah perubahan kontak mewajibkan re-authentication atau revokasi sesi lain perlu diselaraskan dengan PB-03 dan kebijakan keamanan.
13. Audit disimpan oleh PB-30, bukan sebagai tabel baru di PB-04.

## 11. Dampak terhadap Database Terpusat

- **Menggunakan kembali `users` PB-02:** PB-04 memperbarui `full_name`, dan hanya setelah verifikasi memperbarui `contact_type`, `contact_value`, `contact_verified_at`, serta `updated_at`.
- **Menambah `user_contact_change_requests`:** menyimpan tujuan dan lifecycle perubahan kontak sebelum kontak tersebut menjadi kontak utama.
- **Memperluas `verification_challenges` PB-02:** menambahkan `purpose` dan `contact_change_request_id` nullable agar OTP registrasi tidak tercampur dengan OTP perubahan kontak. Perlu review dan migrasi untuk data existing PB-02.
- **Menggunakan kembali `user_consents` PB-02:** menyimpan opt-in/opt-out komunikasi opsional sebagai riwayat; tidak membuat tabel consent baru.
- **Menggunakan `user_sessions` PB-03:** PB-04 memerlukan sesi valid, tetapi tidak mengubah struktur sesi kecuali ada keputusan keamanan terpisah.
- **Audit terpusat PB-30:** PB-04 mengirim peristiwa perubahan akun ke tabel/log audit yang akan ditetapkan PB-30.
- Seluruh entitas dinormalisasi ke satu `db/schema.prisma`; tidak boleh membuat skema Prisma terpisah untuk PB-04.
- Sebelum migrasi, Vibe Coder harus membaca DT-02 dan DT-03 bersama DT-04 untuk memastikan field `verification_challenges`, relasi FK, unique constraint, dan perubahan pada `users` tidak merusak registrasi/login.
- Migrasi harus diuji terhadap akun existing, challenge OTP registrasi yang belum selesai, consent yang sudah tercatat, dan request kontak yang sedang pending.

## 12. Referensi dan Traceability

- PRD: `product/_general/prd.md`.
- Master Product Backlog: PB-04 — User Account Management.
- PB-02: `dt2-userregistration.md` — entitas `users`, `user_consents`, dan `verification_challenges`.
- PB-03: `dt3-user-login-logout-session-management.md` — sesi autentikasi dan penggunaan kontak utama untuk login.
- PB-04: `us4-user-account-management.md` dan `uf4-user-account-management.md`.
- PB-30: audit log, pengelolaan versi dokumen consent, kebijakan privasi, serta konfigurasi komunikasi.

## 13. Catatan untuk Role Terkait

- **System Analyst:** memastikan tidak ada duplikasi tabel akun, consent, dan challenge; menandai perubahan skema PB-02 secara eksplisit; memastikan proses kontak pending tidak memutus login pengguna.
- **Vibe Coder:** normalisasi seluruh model pada `db/schema.prisma`; gunakan transaksi atomik saat commit kontak; terapkan unique constraint; lakukan ownership check; simpan OTP hanya sebagai hash; catat opt-out sebagai record historis.
- **QA:** menguji migrasi akun existing, status request, resend/replay OTP, race condition kontak duplikat, rollback transaksi, consent default off, withdrawal, serta akses silang akun.
- **Admin/Compliance:** menetapkan tipe dan versi consent, retensi request perubahan kontak, dasar pemrosesan, akses audit, dan ketentuan notifikasi.

---
