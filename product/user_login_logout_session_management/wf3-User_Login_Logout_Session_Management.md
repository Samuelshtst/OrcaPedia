# WF3 — PB-03 User Login, Logout & Session Management

## 1. User Goal
Pengguna terdaftar masuk dengan email/nomor HP + kata sandi, tetap dikenali selama sesi valid, dan keluar dengan aman. Hanya akun **ACTIVE** yang mendapat sesi; PENDING_VERIFICATION diarahkan ke PB-02; SUSPENDED ditolak (AUTH-BR-03/04/05).

| Persona | Kebutuhan | Respons UI |
|---|---|---|
| Raka | Tidak panik saat salah sandi | Pesan netral, tanpa menyalahkan |
| Nadia | Tidak terlempar saat belajar | Sesi bertahan saat refresh, peringatan sesi berakhir |
| Siti | Kepercayaan keamanan | Logout jelas, pesan tidak membocorkan akun |

## 2. Arsitektur Informasi
```
Landing (PB-01) > [Masuk] > /masuk
  Berhasil (ACTIVE)      > Dashboard (halaman setelah login)
  PENDING_VERIFICATION   > Lanjutkan verifikasi (PB-02)
  SUSPENDED              > Pesan + bantuan
  Halaman terlindungi tanpa sesi > /masuk + info
Dashboard > Menu akun > [Keluar] > Dialog konfirmasi > Halaman publik/Login
Tautan: Belum punya akun? Daftar (PB-02)
```

## 3. Logo (identik PB-01/PB-02, dari `LOGO_ORCA_OPT.jpeg`)
Panel navy desktop: Reverse Logo. Header mobile & Dashboard: Horizontal Main Logo (tinggi 32px, lebar >=120px). Favicon: logomark.

## 4. Layout ASCII
**Desktop: Login (split 5:7)**
```
+---------------------+---------------------------------------------+
| (navy) sonar ripple | [banner konteks: sesi berakhir / perlu login]|
| [LOGO REVERSE]      | H2 Masuk ke OrcaPedia                        |
| Paham Reksa Dana    | Email atau nomor HP  [______________]        |
| Sebelum Melangkah.  | Kata sandi           [__________] (mata)     |
| - Progres tersimpan | [        Masuk        ]                      |
| - Tanpa potong saldo| Belum punya akun? Daftar                     |
| disclaimer          | > Panel Demo (skenario uji)                  |
+---------------------+---------------------------------------------+
```
**Desktop: Dashboard (logged-in)**
```
+--------------------------------------------------------------------+
| [LOGO]  Belajar  Bandingkan  Langganan            (R) Raka v       |
+--------------------------------------------------------------------+
| Halo, Raka     [Sesi aktif] berakhir dalam 29:58                   |
| [Lanjutkan Level 1 3/8] [Produk SIMULASI] [Keamanan akun: Keluar]  |
+--------------------------------------------------------------------+
```
**Mobile**
```
+----------------------+  +----------------------+
| [LOGO]               |  | [LOGO]          (R)  |
| banner               |  | Halo, Raka           |
| Masuk ke OrcaPedia   |  | Sesi aktif - 29:58   |
| Email / HP           |  | [Lanjutkan Level 1]  |
| Kata sandi    (mata) |  | [Kartu produk SIM.]  |
| [ Masuk ]            |  | [Keluar]             |
| Belum punya? Daftar  |  +----------------------+
+----------------------+
```

## 5. Komponen UI
Form login (identifier + sandi + toggle tampil); Banner kontekstual (info teal / peringatan Amber); Tombol Masuk dengan loading; Hitung mundur rate limit; Dashboard header + menu akun; Chip status sesi + countdown; Dialog konfirmasi logout (`<dialog>`, Esc menutup); Toast; Panel Demo.

## 6. State Interaktif
| State | Perilaku |
|---|---|
| Default | Form kosong, tidak ada banner |
| Validasi (AC-03/04) | Pesan per field: wajib diisi / format tidak sesuai |
| Kredensial salah (AC-07) | Satu pesan netral: tidak membedakan identifier atau sandi |
| Rate limit (AC-10) | Setelah 5 gagal: tombol nonaktif + countdown (nilai demo, final menunggu PO) |
| Pending (AC-08) | Tanpa sesi; banner + [Lanjutkan verifikasi] ke PB-02 |
| Suspended (AC-09) | Tanpa sesi; pesan akun tidak dapat digunakan + arahan bantuan |
| Gagal sistem (AC-18) | "Proses belum selesai", tombol Coba lagi, tanpa status berhasil |
| Logged-in (AC-05/06/12) | Dashboard; sesi bertahan saat refresh |
| Perlu login (AC-14) | Redirect ke Masuk + "Masuk dulu untuk membuka materi ini" |
| Sesi berakhir (AC-16) | Kembali ke Masuk + banner Amber |
| Logout (AC-15/17) | Dialog > cabut sesi > toast; sesi lama ditolak |
| Alert/Disclaimer | Footer kepatuhan; login bukan akses rekening investasi |

## 7. Copywriting (ID)
- H2: **Masuk ke OrcaPedia** · Sub: "Lanjutkan belajar dan buka progresmu."
- Kredensial salah: "Email/nomor HP atau kata sandi tidak sesuai. Periksa lagi, ya."
- Rate limit: "Terlalu banyak percobaan. Coba lagi dalam {mm:dd}."
- Pending: "Akunmu belum terverifikasi. Selesaikan verifikasi kontak untuk masuk."
- Suspended: "Akun ini sedang tidak dapat digunakan. Hubungi bantuan OrcaPedia untuk informasi lebih lanjut."
- Gagal sistem: "Proses masuk belum dapat diselesaikan. Periksa koneksi lalu coba lagi."
- Perlu login: "Masuk dulu untuk membuka materi Level 2."
- Sesi berakhir: "Sesimu berakhir demi keamanan. Masuk lagi untuk melanjutkan."
- Logout: "Keluar dari OrcaPedia?" / "Sesi di perangkat ini akan diakhiri." / [Batal] [Keluar] / toast "Kamu sudah keluar."
- Footer: "OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek."

## 8. Rasionale UX & Keamanan
1. Pesan gagal tunggal mencegah enumerasi akun (AUTH-BR-07).
2. Amber untuk peringatan; tidak ada merah menyala.
3. Tidak ada klaim berhasil sebelum konfirmasi server; loading eksplisit.
4. Produksi: token di cookie `httpOnly`, sesi dicabut di server; mockup memakai `sessionStorage` hanya untuk demo.
5. Durasi sesi dan ambang rate limit pada mockup adalah nilai simulasi; final mengikuti `tech-stack.md` dan persetujuan PO.
6. "Lupa kata sandi", MFA, dan daftar perangkat aktif di luar cakupan PB-03 (keputusan PO), jadi tidak ditampilkan.
7. Target sentuh >=44px, navigasi keyboard, `tabular-nums` pada countdown.
