# WF4 — PB-04 User Account Management

## 1. User Goal
Pengguna yang sudah login melihat dan memperbarui data akunnya: nama lengkap, kontak utama (via verifikasi OTP), dan preferensi komunikasi opsional. Bukan pengelolaan rekening investasi, profil risiko, kata sandi, atau penghapusan akun (di luar cakupan).

| Persona | Kebutuhan | Respons UI |
|---|---|---|
| Raka | Takut salah ubah data | Tombol Simpan aktif hanya saat ada perubahan, konfirmasi jelas |
| Nadia | Ganti email/HP tanpa terkunci | Kontak lama tetap aktif sampai verifikasi selesai |
| Siti | Kontrol data pribadi | Consent promosi default mati, ada riwayat perubahan |

## 2. Arsitektur Informasi
```
Header (login) > Avatar > Akun Saya  [/akun, wajib sesi valid]
  Tab 1 Profil: nama (edit), status akun, tanggal dibuat, verifikasi (read-only), ringkasan profil risiko (read-only, PB-05)
  Tab 2 Kontak Utama: kontak saat ini (masking) > Ubah kontak > OTP > Berhasil / Kedaluwarsa / Dibatalkan
  Tab 3 Preferensi Komunikasi: toggle promosi (opsional) + layanan esensial (tetap aktif) + riwayat
Tanpa sesi valid > halaman Masuk (PB-03)
```

## 3. Logo (identik PB-01 s.d. PB-03, dari `LOGO_ORCA_OPT.jpeg`)
Header: Horizontal Main Logo (tinggi 32-36px, lebar >=120px). Favicon: logomark. Tanpa efek dan tanpa ubah proporsi.

## 4. Layout ASCII
**Desktop**
```
+--------------------------------------------------------------------+
| [LOGO]  Belajar  Bandingkan  Langganan                    (R) v    |
+--------------------------------------------------------------------+
| Akun Saya                                                           |
| +-------------+  +-----------------------------------------------+ |
| | > Profil    |  | Profil                                        | |
| |   Kontak    |  | Nama lengkap [Raka Pratama     ] [Simpan][Batal]| |
| |   Preferensi|  | Status akun [ACTIVE]  Dibuat 14 Nov 2026      | |
| |             |  | Verifikasi kontak [Terverifikasi]             | |
| |             |  | [Profil risiko (simulasi): Moderat - read-only]| |
| +-------------+  +-----------------------------------------------+ |
+--------------------------------------------------------------------+
```
**Mobile**
```
+----------------------+  +----------------------+
| [LOGO]          (R)  |  | Kontak Utama         |
| Akun Saya            |  | r***@contoh.id [OK]  |
| [Profil|Kontak|Pref] |  | Status: Menunggu     |
| Nama lengkap         |  | Kode ke b***@..      |
| [______________]     |  | [1][2][3][4][5][6]   |
| [Simpan]  [Batal]    |  | 04:59 | Sisa 5/5     |
| Status | Dibuat      |  | [Verifikasi]         |
| Kartu profil risiko  |  | [Kirim ulang][Batalkan]|
+----------------------+  +----------------------+
```

## 5. Komponen UI
App header + menu avatar; Tab/side-nav (`aria-current`); Input nama + validasi; Kartu read-only (status, tanggal, verifikasi); Chip status; Segmented control tipe kontak (Email/Nomor HP); Panel permintaan kontak pending; OTP 6 kotak + timer + sisa percobaan + kirim ulang; Toggle consent (switch, default mati); Daftar riwayat consent (append-only); Toast; Banner; Gate "perlu login"; Panel Demo.

## 6. State Interaktif
| State | Perilaku |
|---|---|
| Default (Logged-in) | Data milik pengguna sendiri; Simpan nonaktif sampai ada perubahan |
| Tanpa sesi (AC-02) | Layar "Masuk dulu" + tombol ke Login |
| Validasi nama (AC-05) | Pesan di field, data lama dipertahankan |
| Simpan sukses (AC-04/20) | Toast + "Terakhir diperbarui" |
| Gagal sistem (AC-18) | Banner Amber, tanpa status berhasil, data lama tetap |
| Kontak baru valid (AC-07) | Permintaan PENDING; kontak lama tetap dipakai (AC-08); satu permintaan pending sekaligus |
| Kontak sudah dipakai (AC-11) | Penolakan netral, kontak lama tetap |
| OTP salah/habis (AC-10) | Pesan + sisa percobaan; kontak tidak berubah |
| OTP benar (AC-09) | Kontak diganti, status Berhasil |
| Dibatalkan/Kedaluwarsa (AC-12) | Status tercatat, form kembali tersedia |
| Consent (AC-13/14/15) | Default mati; setiap perubahan menambah riwayat |
| Alert/Disclaimer | Info: KYC/SID/RDN di APERD; layanan esensial tidak bisa dimatikan |

## 7. Copywriting (ID)
- H1: **Akun Saya** · Sub: "Kelola data akun dan preferensimu."
- Nama: "Nama lengkap wajib diisi (2-60 huruf)." / sukses "Nama berhasil diperbarui."
- Kontak: "Kontak lama tetap dipakai untuk masuk sampai kontak baru terverifikasi."
- Konflik: "Kontak ini tidak dapat digunakan. Coba kontak lain."
- OTP: "Masukkan 6 digit kode yang dikirim ke {kontak baru}." / "Kode salah. Sisa percobaan: {n}."
- Sukses: "Kontak utama berhasil diganti. Gunakan kontak baru untuk masuk."
- Consent: "Terima info edukasi dan promo OrcaPedia (opsional). Tidak aktif kecuali kamu mengaktifkannya."
- Layanan esensial: "Pemberitahuan keamanan dan layanan tetap dikirim dan tidak termasuk pengaturan ini."
- Info: "Profil risiko dikelola di modul Profil Risiko. KYC, SID, dan RDN dilakukan di APERD."
- Footer: "OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek."

## 8. Rasionale UX & Keamanan
1. Kontak dimasking sebagian (format final mengikuti pedoman keamanan).
2. Perubahan berisiko (kontak) dipisah di alur sendiri dengan status eksplisit dan opsi batal.
3. Consent tidak pernah dicentang otomatis dan dipisah dari Syarat/Privasi.
4. Amber untuk peringatan, tanpa merah menyala.
5. Keputusan PO yang menunggu: re-autentikasi dan pencabutan sesi lain setelah ganti kontak, kategori dan teks consent, durasi OTP. Mockup memakai nilai simulasi (OTP `123456`).
6. Kata sandi, MFA, kontak sekunder, dan penghapusan akun tidak ditampilkan (di luar cakupan).
7. Target sentuh >=44px, navigasi keyboard, `tabular-nums` pada timer.
