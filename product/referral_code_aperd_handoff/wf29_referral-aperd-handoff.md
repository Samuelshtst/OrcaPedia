# WF-29: Referral Code & APERD Handoff
**PB-29 · Phase 3 (mode DEMO/sandbox untuk demonstrasi)** · Acuan: US-29, UF-29, DT-29, `brand_guideline_orcapedia.md`
Mockup: `mo29_referral-aperd-handoff.html` · Logo: identik dengan PB-17 dan PB-28 (horizontal full-color di header, reverse di footer, brandmark sebagai favicon)

---

## 1. User Goal
| Persona | Tujuan | Kebutuhan UX |
|---|---|---|
| **Siti (Multi-Platform Comparer)** | Sudah memilih APERD di PB-28; ingin pindah ke aplikasinya **tanpa tersesat** | Ringkasan jelas, kode referral mudah disalin, tanpa langkah berlebihan |
| Nadia (Cautious Optimizer) | Memastikan data pribadinya tidak dikirim sembarangan | Disclosure data, pilihan setuju/tolak yang setara, bisa dicabut |
| Raka (Beginner) | Paham bahwa KYC dan transaksi **bukan** di OrcaPedia | Bahasa awam, 3 poin "yang terjadi setelah ini" |
| Visitor | Lanjut tanpa login bila tidak ada data pribadi | Jalur anonim tanpa consent yang tidak relevan |

**Goal utama:** Memindahkan pengguna ke APERD yang **benar-benar menyediakan produk**, dengan transparansi penuh tentang perpindahan platform, data, dan referral — melalui satu tindakan eksplisit pengguna.

**Prinsip desain (dari BR/AC):**
- **Tidak ada auto-redirect** — hanya setelah tombol "Buka …" ditekan (AC-13).
- **Validasi ulang** produk, APERD, ketersediaan, dan konfigurasi referral sebelum tombol aktif (AC-03–09).
- **Data minimum sebagai default**; tidak pernah mengirim jawaban profil risiko, kesiapan finansial, KYC/SID, rekening, portofolio, kredensial (AC-15).
- **Consent hanya bila diwajibkan**; tidak ada kotak tercentang otomatis; menolak tidak memblokir jalur tanpa data pribadi (AC-17, AC-19).
- **Tidak mengarang kode/tautan referral**; kode hanya dari mitra (AC-10).
- **Redirect ≠ konversi**; status tracking jujur: *Tidak didukung / Menunggu laporan* (AC-30–38).
- Tujuan redirect dari konfigurasi server (host allowlist, HTTPS); tidak ada parameter bebas dari browser (AC-26–28).
- Warm Amber untuk blokir/peringatan, Teal untuk lolos/aman; label DEMO/SANDBOX permanen.

---

## 2. Informasi Arsitektur (IA)
```
Header (logo · nav · chip Visitor / Terdaftar)
├─ Banner MODE DEMO / SANDBOX
├─ Breadcrumb: Detail Produk › Bandingkan APERD › Lanjut ke APERD
├─ Panel Simulasi (khusus mockup)
├─ Stepper: 1 Pemeriksaan → 2 Tinjau & Setujui → 3 Lanjut ke APERD
├─ Konten utama (berubah per fase)
│  ├─ Fase 1  Pemeriksaan kelayakan (4 cek berurutan)
│  │     └─ cabang: Diblokir · Gagal teknis
│  ├─ Fase 2  Tinjau & Setujui
│  │     ├─ Yang terjadi setelah ini (3 poin)
│  │     ├─ Cara perpindahan (kode / tautan / deep link / tanpa referral)
│  │     ├─ Data Anda (tanpa data · dasar pemrosesan · consent)
│  │     └─ Catatan: klik ≠ pendaftaran
│  ├─ Fase 3  Siap → tombol eksplisit "Buka …"
│  ├─ Hasil   Tautan diterbitkan (status jujur) · Dibatalkan · Kedaluwarsa
├─ Sidebar Ringkasan Perpindahan (produk, APERD, status, min. awal, cara, data, sesi, countdown, ref. korelasi)
└─ Footer (logo reverse + disclaimer kepatuhan)
```
**Pintu masuk:** PB-28 (baris APERD terpilih) atau PB-25 (detail produk). Konteks yang diterima: `product_id`, `aperd_id`, `availability_mapping_id`, `terms_version_id` — tidak pernah URL tujuan.

---

## 3. Layout ASCII

### 3.1 Desktop (≥1024px) — Fase 2: Tinjau & Setujui
```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ⚗ MODE DEMO / SANDBOX — tidak ada data nyata dikirim, tidak ada perpindahan  │
├──────────────────────────────────────────────────────────────────────────────┤
│ [🐋 OrcaPedia]  Belajar [Katalog Produk] Sonar           (Terdaftar)(SR) Siti│
├──────────────────────────────────────────────────────────────────────────────┤
│ Detail Produk › Bandingkan APERD › Lanjut ke APERD                           │
│ ▸ Panel Simulasi                                                             │
│ (✓)Pemeriksaan ━━━━━ (2)Tinjau & Setujui ━━━━━ (3)Lanjut ke APERD            │
│ ┌──────────────────────────────────────────────┐ ┌────────────────────────┐ │
│ │ Tinjau sebelum pindah ke Arunika Invest      │ │ Ringkasan Perpindahan  │ │
│ │ Anda akan meninggalkan OrcaPedia. Tidak ada  │ │ Produk                 │ │
│ │ pengalihan otomatis.                         │ │ RD Pendapatan Tetap    │ │
│ │                                              │ │ Samudra Stabil         │ │
│ │ Yang terjadi setelah ini                     │ │ APERD tujuan           │ │
│ │ ①  Situs/aplikasi APERD terbuka di tab baru  │ │ [A] Arunika Invest     │ │
│ │ ②  Registrasi, KYC, transaksi di APERD       │ │ ✔ Tersedia·Terverifikasi│ │
│ │ ③  OrcaPedia tidak menerima dana Anda        │ │ Min. awal  Rp10.000    │ │
│ │                                              │ │ Cara: Kode referral    │ │
│ │ 🎫 Kode referral mitra                       │ │ Data: Tidak ada pribadi│ │
│ │ [ORCA-DEMO-7Q2K] [Salin]                     │ │ ───────────────────── │ │
│ │                                              │ │ Status sesi [Menunggu] │ │
│ │ Data Anda                                    │ │ Berlaku        14:52   │ │
│ │ 🛡 Tidak ada data pribadi yang dikirim       │ │ Ref. HND-2026…-0042    │ │
│ │ ⓘ Klik keluar bukan bukti pendaftaran        │ └────────────────────────┘ │
│ │ [Batalkan]        [Lanjut ke tahap akhir →]  │                            │
│ └──────────────────────────────────────────────┘                            │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Desktop — Fase 2 dengan Persetujuan Data (Registered)
```
┌ Bagikan data ke Arunika Invest? (Pilihan Anda) ─────────────────┐  (border navy = perlu keputusan)
│ Penerima   Arunika Invest                                       │
│ Tujuan     Mempermudah pendaftaran Anda                         │
│ Data       Nama dan alamat email                                │
│ Versi      DS-2026.3                                            │
│ [Izinkan kirim nama & email] [Tidak, lanjut tanpa data pribadi] │  ← keduanya setara, tidak ada default
│ Tidak ada pilihan tercentang otomatis. Menolak tidak menghalangi.│
└──────────────────────────────────────────────────────────────────┘
Setelah memilih →  ✔ Izin dicatat untuk Arunika Invest saja.  [Cabut izin]
CTA "Lanjut ke tahap akhir" nonaktif sampai ada keputusan.
```

### 3.3 Mobile (375px)
```
┌───────────────────────────┐
│ ⚗ MODE DEMO / SANDBOX     │
│ [🐋 OrcaPedia]  (Visitor) │
│ Detail › Bandingkan › Lanjut│
│ (✓)━━(2)━━(3)             │  ← label hanya langkah aktif
│ ┌───────────────────────┐ │
│ │ Ringkasan Perpindahan │ │  ← sidebar menjadi kartu di bawah konten
│ └───────────────────────┘ │      (urutan: konten dulu, ringkasan kemudian)
│ Tinjau sebelum pindah…    │
│ ① ② ③ (poin)              │
│ 🎫 Kode referral          │
│ [ORCA-DEMO-7Q2K][Salin]   │
│ 🛡 Tidak ada data pribadi │
│ ⓘ Klik ≠ pendaftaran      │
│ [ Lanjut ke tahap akhir ] │  ← penuh lebar ≥44px
│ [       Batalkan        ] │
└───────────────────────────┘
```

---

## 4. Daftar Komponen UI
| # | Komponen | Aturan |
|---|---|---|
| 1 | Header + Logo Horizontal | Logo PNG transparan hasil ekstraksi `LOGO_ORCA_OPT.jpg`, sama seperti PB-17/28 |
| 2 | Banner DEMO/SANDBOX | Amber, permanen (AC-16 demo) |
| 3 | Breadcrumb | Menjaga konteks dari PB-28/PB-25 |
| 4 | Stepper 3 langkah | Navy aktif, Teal selesai, `aria-current` |
| 5 | Checklist Pemeriksaan | 4 baris: spinner → centang Teal; gagal → ikon Amber |
| 6 | Kartu Diblokir / Gagal | Alasan + kode alasan aman; tanpa tombol lanjut |
| 7 | Daftar "Yang terjadi setelah ini" | 3 poin bernomor, bahasa awam |
| 8 | Blok Mekanisme Referral | 4 varian: Kode · Tautan resmi · Deep link + fallback HTTPS · Tanpa referral |
| 9 | Input Kode + Tombol Salin | Kode read-only dari mitra, berlabel contoh |
| 10 | Blok Data Pribadi | 3 varian: tanpa data · dasar pemrosesan disetujui · consent (Setuju/Tolak setara) |
| 11 | Kartu Catatan Amber | "Klik keluar bukan bukti pendaftaran" |
| 12 | Tombol Aksi Eksplisit | "Buka Arunika Invest" + ikon eksternal; satu-satunya pemicu redirect |
| 13 | Sidebar Ringkasan | Produk, APERD + status, min. awal + tanggal data, cara, data dikirim, status sesi, countdown, ref. korelasi |
| 14 | Panel Hasil | Tautan diterbitkan (3 baris status jujur), Dibatalkan, Kedaluwarsa |
| 15 | Chip Status Sesi | Memeriksa · Menunggu tinjauan · Siap · Tautan diterbitkan · Diblokir · Kedaluwarsa · Gagal · Dibatalkan |
| 16 | Toast | Salin kode, cabut izin, sesi hampir habis |
| 17 | Skeleton | Saat memuat awal |
| 18 | Footer Kepatuhan | Logo reverse + disclaimer OJK |

**Status sesi (DT-29) → label UI:** INITIATED/ELIGIBILITY_PENDING → *Memeriksa kelayakan* · AWAITING_AUTHORIZATION → *Menunggu tinjauan Anda* · READY → *Siap* · REDIRECT_ISSUED → *Tautan diterbitkan* · BLOCKED → *Diblokir* · EXPIRED → *Kedaluwarsa* · FAILED → *Gagal* · CANCELED → *Dibatalkan*.

---

## 5. Interactive States
| State | Tampilan | Perilaku |
|---|---|---|
| **Loading** | Skeleton | ±0,8 dtk |
| **Visitor / Anonim** | Chip Visitor + tombol Masuk | Jalur tanpa data pribadi tidak meminta login atau consent (AC-23) |
| **Logged-in (Registered)** | Chip Terdaftar + avatar | Dapat melihat blok data/consent bila mitra memerlukannya |
| **Pemeriksaan** | 4 cek berurutan dengan spinner | Otomatis lanjut ke tinjauan bila lolos |
| **Diblokir – belum terverifikasi** | Cek ke-3 amber + alasan | Tidak ada tautan; opsi kembali / APERD lain (AC-06) |
| **Diblokir – kemitraan** | Cek ke-2 amber + alasan | Mengikuti keputusan PB-30 (AC-08) |
| **Gagal teknis** | Cek ke-4 amber + *Coba lagi* | Tidak ada data dikirim; idempotent saat ulang (AC-25) |
| **Tinjau – tanpa data** | Kartu Teal "Tidak ada data pribadi" | CTA aktif |
| **Tinjau – dasar pemrosesan** | Tabel penerima/tujuan/data/versi, tanpa checkbox | Informasi saja (AC-18) |
| **Tinjau – consent** | Dua tombol setara; border navy | CTA nonaktif sampai memilih; bisa **cabut izin** (AC-22) |
| **Tinjau – tolak consent** | "Data pribadi tidak akan dikirim" | Tetap bisa lanjut tanpa data (AC-19) |
| **Mitra tanpa referral** | "Tanpa referral (situs resmi)" | Tombol "Buka situs resmi"; tidak ada klaim referral (AC-10) |
| **Deep link** | Penjelasan app + fallback HTTPS | AC-27 |
| **Siap** | Ikon Teal + tombol besar | Tidak ada redirect otomatis |
| **Diterbitkan** | 3 baris status; chip tracking jujur | Tautan sekali pakai; "Mulai sesi baru" |
| **Kedaluwarsa** | Pesan + *Mulai sesi baru* | Countdown 15 mnt; terminal, tidak kembali ke Siap |
| **Dibatalkan** | Pesan "tidak ada data dikirim" | — |
| **Alert/Disclaimer** | Banner DEMO, kartu amber, footer OJK | Selalu terlihat |

**Aksesibilitas:** keyboard (Tab/Enter), target sentuh ≥44px, status tidak hanya warna (ikon + teks), `prefers-reduced-motion`, urutan fokus mengikuti alur.

---

## 6. Copywriting (Bahasa Indonesia)
| Elemen | Teks |
|---|---|
| Banner | MODE DEMO / SANDBOX — tidak ada data nyata dikirim dan tidak ada perpindahan ke APERD yang sebenarnya. |
| Pemeriksaan | Memeriksa apakah Anda bisa lanjut · Kami memeriksa ulang data terbaru sebelum mengalihkan Anda. |
| Cek 1–4 | Produk masih terbit di katalog · APERD aktif dan berstatus mitra · Ketersediaan produk terverifikasi dan masih berlaku · Konfigurasi referral disetujui mitra |
| Diblokir (verifikasi) | Belum bisa dilanjutkan ke *(APERD)*. Ketersediaan produk belum terverifikasi. Kami tidak dapat mengalihkan Anda sampai datanya diverifikasi. |
| Diblokir (kemitraan) | Kemitraan dengan APERD ini sedang tidak aktif, sehingga penerusan dinonaktifkan sementara. |
| Gagal | Tautan belum dapat disiapkan. Terjadi gangguan teknis. Tidak ada data yang dikirim dan Anda belum dialihkan. |
| Judul tinjau | Tinjau sebelum pindah ke *(APERD)* · Anda akan meninggalkan OrcaPedia. Tidak ada pengalihan otomatis. |
| 3 poin | Situs atau aplikasi APERD terbuka di tab baru. · Registrasi, KYC/SID, pembukaan rekening, pembayaran, dan transaksi dilakukan di APERD, bukan di OrcaPedia. · OrcaPedia tidak menerima dana investasi Anda dan tidak mengeksekusi transaksi apa pun. |
| Kode | Mitra memberikan kode referral untuk dipakai saat mendaftar. · Contoh simulasi. Kode asli hanya berasal dari mitra, tidak dibuat oleh OrcaPedia. |
| Tanpa referral | APERD ini tidak menyediakan kode atau tautan referral. Anda dapat membuka situs resminya langsung, tanpa pelacakan referral. |
| Tanpa data | Tidak ada data pribadi yang dikirim. Hanya referensi produk dan APERD. |
| Tidak pernah dikirim | Jawaban profil risiko, kesiapan finansial, KYC/SID, nomor rekening, portofolio, atau kata sandi. |
| Consent | Bagikan data ke *(APERD)*? · [Izinkan kirim nama & email] · [Tidak, lanjut tanpa data pribadi] · Tidak ada pilihan yang tercentang otomatis. Menolak tidak menghalangi Anda melanjutkan. |
| Catatan | Klik keluar dari OrcaPedia bukan bukti Anda sudah mendaftar atau bertransaksi. Hubungan referral tidak memengaruhi urutan atau data pada halaman perbandingan. |
| Siap | Semua pemeriksaan lolos · Tekan tombol di bawah untuk membuka *(APERD)*. Tautan bersifat sekali pakai dan berlaku singkat. |
| CTA | Buka *(APERD)* / Buka situs resmi *(APERD)* |
| Diterbitkan | Tautan ke *(APERD)* telah diterbitkan. (Simulasi — tidak ada perpindahan nyata.) |
| Status hasil | Tautan diterbitkan · Registrasi, KYC, dan transaksi terjadi di APERD; tidak terlihat oleh OrcaPedia · Pelacakan konversi: Tidak didukung mitra ini / Menunggu laporan mitra (belum berarti Anda sudah mendaftar) |
| Kedaluwarsa | Sesi telah kedaluwarsa. Demi keamanan, tautan hanya berlaku singkat. Tidak ada data yang dikirim. |
| Footer | OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. Registrasi, KYC, dan transaksi dilakukan di APERD. |

---

## 7. Rasional UX & Catatan Implementasi
1. **Pemeriksaan terlihat** (bukan loading kosong) membangun kepercayaan bahwa data dicek ulang, bukan sekadar mengandalkan halaman perbandingan.
2. **Satu tindakan eksplisit** sebelum redirect + tautan sekali pakai: mencegah klik tak sengaja dan replay.
3. **Pilihan consent setara** (tidak ada dark pattern) dan dapat dicabut; penolakan tidak menghukum pengguna.
4. **Status jujur setelah redirect**: tidak menyiratkan pendaftaran/komisi; tracking ditulis apa adanya.
5. **Batas peran:** PB-29 tidak menjual produk, tidak melakukan KYC, tidak menerima dana. Seluruh konten ini diberi label DEMO.
6. **Data demo:** APERD "Arunika Invest", produk "RD Pendapatan Tetap Samudra Stabil", kode `ORCA-DEMO-7Q2K`, nomor versi notice, dan ref. korelasi seluruhnya fiktif. Domain tujuan tidak ditampilkan agar tidak menyiratkan URL nyata.
7. **Implementasi nyata:** redirect disusun server dari konfigurasi approved (host allowlist, HTTPS), abaikan `next`/`redirect_uri` dari browser, session & event dicatat tanpa PII berlebihan, callback konversi hanya server-to-server.
8. **Logo:** konsisten dengan PB-17 dan PB-28; gunakan SVG resmi saat produksi.
