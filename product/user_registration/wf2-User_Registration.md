# WF2 — PB-02 User Registration

## 1. User Goal
Pengunjung membuat akun OrcaPedia (nama, 1 kontak, kata sandi, persetujuan), memverifikasi kontak via OTP, lalu diarahkan ke Login (PB-03). Registrasi **bukan** KYC/SID/RDN dan **tidak** membuat sesi login (REG-BR-12, REG-BR-13).

| Persona | Kebutuhan | Respons UI |
|---|---|---|
| Raka (cemas) | Tidak takut salah klik/diminta KTP | Banner "Tanpa KTP, tanpa data rekening", pesan error ramah |
| Nadia | Tahu data dipakai untuk apa | Tujuan data + versi dokumen di checkbox |
| Siti | Kejelasan keamanan | Aturan sandi live, OTP aman |

## 2. Arsitektur Informasi
```
Landing (PB-01) > [Daftar] > /daftar
  Langkah 1 Data Akun > Langkah 2 Verifikasi Kontak (OTP) > Langkah 3 Selesai > Login (PB-03)
  Cabang: kontak aktif -> Login | kontak pending -> lanjut verifikasi | "Sudah punya akun? Masuk"
```

## 3. Logo (identik dengan PB-01, dari `LOGO_ORCA_OPT.jpeg`)
Desktop: Reverse Logo di panel navy. Mobile: Horizontal Main Logo di header terang (tinggi 32px, lebar >=120px). Favicon: logomark. Tanpa efek, tanpa ubah proporsi.

## 4. Layout ASCII
**Desktop (>=1024px), split 5:7**
```
+---------------------+---------------------------------------------+
| (navy) sonar ripple |  [MODE DEMO: OTP simulasi 123456]            |
| [LOGO REVERSE]      |  (1)Data Akun --(2)Verifikasi --(3)Selesai   |
|                     |  H2 Buat akun OrcaPedia                      |
| Paham Reksa Dana    |  Nama lengkap        [______________]        |
| Sebelum Melangkah.  |  Email / No. HP      [______________] (chip) |
| - Tanpa KTP         |  Kata sandi          [__________] (mata)     |
| - Tidak potong saldo|   [v]8 karakter [v]huruf [ ]angka            |
| - Data dibatasi     |  Konfirmasi sandi    [__________]            |
| [kartu SIMULASI]    |  [ ] Setuju Syarat Penggunaan v1.0           |
| disclaimer          |  [ ] Telah membaca Pemberitahuan Privasi v1.0|
|                     |  [        Daftar        ]  Sudah punya? Masuk|
|                     |  > Panel Demo (skenario uji)                 |
+---------------------+---------------------------------------------+
```
**Mobile (<768px)**
```
+----------------------+   +----------------------+
| [LOGO]               |   | <- Ubah data         |
| (1)--(2)--(3)        |   | Verifikasi kontak    |
| Buat akun            |   | Kode dikirim ke r***@|
| Nama / Kontak        |   | [1][2][3][4][5][6]   |
| Sandi / Konfirmasi   |   | Berlaku 04:59        |
| [ ] Syarat [ ] Privasi|  | Sisa percobaan 5/5   |
| [ Daftar ]           |   | [Verifikasi]         |
| Sudah punya? Masuk   |   | Kirim ulang (60 dtk) |
+----------------------+   +----------------------+
```

## 5. Komponen UI
Stepper 3 langkah; Badge Mode Demo; Input teks + pesan error `aria-live`; Input kontak dengan chip deteksi tipe (Email/Nomor HP); Input sandi + toggle tampil + checklist aturan; Checkbox persetujuan terpisah (tidak dicentang default, tanpa pemasaran); Banner info non-KYC; Banner hasil (Amber untuk peringatan, bukan merah); OTP 6 kotak (auto-advance, paste); Timer masa berlaku; Tombol Kirim Ulang + cooldown; Toast notifikasi OTP demo; Layar sukses; Panel Demo skenario.

## 6. State Interaktif
| State | Perilaku |
|---|---|
| Default | Form kosong, tombol Daftar aktif, tidak ada error |
| Validasi gagal (AC-03/04/06/07) | Pesan per field, fokus ke field pertama bermasalah, tidak ada akun dibuat |
| Kontak sudah aktif (AF-03) | Banner Amber + tautan Masuk; tanpa membocorkan detail akun |
| Kontak pending (AF-04) | Banner + [Lanjutkan verifikasi] |
| OTP aktif | Toast kode demo, timer 05:00, cooldown 60 dtk, maks 5 percobaan |
| OTP salah / habis percobaan / kedaluwarsa (EF-04/05) | Pesan + sisa percobaan; Kirim Ulang menerbitkan challenge baru |
| Gagal sistem (EF-06/07) | Banner "Registrasi belum selesai", tombol Coba lagi, akun tidak aktif |
| Sukses (AC-15) | "Akun aktif", tombol ke Login PB-03; belum ada sesi |
| Logged-in | Pengguna sudah masuk membuka /daftar -> pesan "Kamu sudah masuk" + ke Dashboard |
| Alert/Disclaimer | Banner non-KYC, catatan mode demo, footer kepatuhan |

## 7. Copywriting (ID)
- H2: **Buat akun OrcaPedia** · Sub: "Cukup 1 menit. Tidak perlu KTP atau data rekening."
- Banner: "Akun OrcaPedia bukan pembukaan rekening investasi. KYC, SID, dan RDN dilakukan di APERD pilihanmu."
- Kontak: label "Email atau nomor HP" · bantuan "Gunakan salah satu. Kode verifikasi dikirim ke sini."
- Error: "Nama lengkap wajib diisi." / "Format email atau nomor HP belum sesuai. Contoh: nama@email.com atau 0812xxxxxxxx." / "Kata sandi belum memenuhi aturan di bawah." / "Konfirmasi kata sandi belum sama." / "Centang persetujuan ini untuk melanjutkan."
- Aktif: "Kontak ini sudah terdaftar. Silakan masuk." · Pending: "Pendaftaran kontak ini belum selesai. Lanjutkan verifikasi."
- OTP: "Masukkan 6 digit kode yang dikirim ke {kontak}." / "Kode salah. Sisa percobaan: {n}." / "Kode kedaluwarsa. Minta kode baru."
- Sukses: "Akun aktif. Silakan masuk untuk mulai belajar."
- Footer: "OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek."

## 8. Rasionale UX & Kepatuhan
1. Satu kolom, satu keputusan per layar; stepper menurunkan kecemasan Raka.
2. Pesan error menjelaskan perbaikan, nada empatik, Amber bukan merah.
3. Dua checkbox terpisah (syarat vs privasi) karena tidak semua pemrosesan boleh bergantung pada satu persetujuan; versi dokumen dan waktu direkam.
4. OTP `123456` hanya mode demo (badge jelas); produksi: kode aman, tidak tampil di layar.
5. Nilai awal OTP (5 menit, 60 dtk, 5 percobaan) bersifat konfigurasi, menunggu persetujuan Product Owner.
6. Target sentuh >=44px, navigasi keyboard, `tabular-nums` pada timer, label terkait input.
