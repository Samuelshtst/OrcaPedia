# WF-17: Subscription Checkout & Order Management
**PB-17 · Must · Phase 2 (simulasi checkout aktif di Phase 1)** · Acuan: US-17, UF-17, DT-17, `brand_guideline_orcapedia.md`
Mockup: `mo17_subscription-checkout.html`

---

## 1. User Goal
| Persona | Tujuan | Kebutuhan UX |
|---|---|---|
| Nadia (Free→Basic/Plus) | Membayar paket dengan jelas, aman, tanpa takut auto-debit | Badge *Perpanjangan Manual*, total transparan, status jujur |
| Dimas (Plus/Premium) | Upgrade / beli konten Level 3 satuan | Disclosure tanpa prorata, snapshot harga, receipt |
| Siti / semua user | Menelusuri order, invoice, receipt | Riwayat order, status order ≠ status pembayaran |

**Goal utama:** Pengguna memahami *apa yang dibeli, berapa total, kapan aktif*, lalu membayar tanpa ragu. Order hanya **Selesai** setelah aktivasi dikonfirmasi server.

**Prinsip:** Warm Amber untuk peringatan/gagal (bukan merah) · tanpa dark pattern · 1 order = 1 item (qty 1) · harga dihitung server · label DEMO/SIMULASI di semua layar · `tabular-nums` pada semua nominal & countdown.

---

## 2. Informasi Arsitektur (IA)
```
Header (logo horizontal · tab Checkout | Riwayat Order · chip paket · avatar)
├─ Banner DEMO/SIMULASI (amber, selalu tampak)
├─ TAB CHECKOUT
│  ├─ Stepper: 1 Ringkasan → 2 Pembayaran → 3 Selesai
│  ├─ Panel Simulasi (khusus mockup)
│  ├─ Konten utama (berubah per langkah)
│  └─ Sidebar Ringkasan Order (sticky desktop / di atas konten di mobile)
├─ TAB RIWAYAT ORDER
│  ├─ Daftar order (No · Item · Total · Status Order · Status Bayar)
│  └─ Drawer Detail → snapshot · timeline status · Invoice · Receipt
├─ Modal: Batalkan Order · Sesi Berakhir · Invoice/Receipt
└─ Footer (logo reverse + disclaimer kepatuhan)
```

**Skenario masuk (dari PB-15/PB-16/PB-20):** Langganan Baru · Perpanjang Manual · Upgrade Segera · Beli Konten Level 3 (khusus Basic aktif). Downgrade **tidak** masuk checkout (dijadwalkan PB-20).

---

## 3. Layout ASCII

### 3.1 Desktop (≥1024px) — Langkah 1: Ringkasan Order
```
┌──────────────────────────────────────────────────────────────────────────┐
│ ⚗ MODE DEMO / SIMULASI — tidak ada dana nyata yang diproses              │
├──────────────────────────────────────────────────────────────────────────┤
│ [🐋 OrcaPedia]  [Checkout][Riwayat Order]            (Basic)  (NK) Nadia │
├──────────────────────────────────────────────────────────────────────────┤
│ (1)Ringkasan ━━━━━ (2)Pembayaran ━━━━━ (3)Selesai                        │
│ ▸ Panel Simulasi (khusus mockup)                                         │
│ ┌─────────────────────────────────────────┐ ┌──────────────────────────┐ │
│ │ UPGRADE SEGERA                          │ │ Ringkasan Order          │ │
│ │ Paket Plus              Rp15.000        │ │ [ic] Paket Plus          │ │
│ │ Untuk pembelajar…       / 30 hari       │ │      Langganan · 30 hari │ │
│ │ ✓ 3 sesi FFS Lab  ✓ Kredit Level 3      │ │ Subtotal      Rp15.000   │ │
│ │ ✓ DCA Simulator   ✓ Sonar Guard         │ │ Diskon            Rp0    │ │
│ └─────────────────────────────────────────┘ │ Biaya layanan     Rp0    │ │
│ ┌─────────────────────────────────────────┐ │ Pajak             Rp0    │ │
│ │ ⓘ Baca sebelum upgrade (amber)          │ │ ─────────────────────── │ │
│ │ • Aktif setelah bayar terverifikasi     │ │ Total        Rp15.000    │ │
│ │ • Masa Basic berakhir saat Plus aktif   │ │ 🛡 Tidak menyimpan data  │ │
│ │ • Tidak ada prorata otomatis            │ │   kartu/PIN/sandi bank   │ │
│ └─────────────────────────────────────────┘ └──────────────────────────┘ │
│ ┌─────────────────────────────────────────┐                              │
│ │ ☐ Saya menyetujui S&K v1.3 …            │                              │
│ │              [Batal] [🔒 Konfirmasi & Buat Order]                      │
│ └─────────────────────────────────────────┘                              │
└──────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Desktop — Langkah 2: Pembayaran (instruksi)
```
┌───────────────────────────────────────────┐ ┌─────────────────────────┐
│ OP-20261218-xxxx · INV-…  Order[Menunggu] │ │ Ringkasan (terkunci)    │
│                          Bayar[Pending]   │ │ No. Order · Invoice     │
│ Selesaikan pembayaran      ⏱ Sisa 29:41   │ │ Snapshot versi harga    │
│ ┌──────────┐  Metode: QRIS                │ └─────────────────────────┘
│ │  [QR]    │  Nominal tepat: Rp15.000     │
│ └──────────┘  Status otomatis berubah     │
│ ┌ - - SIMULASIKAN HASIL - - - - - - - - ┐ │
│ │ [Sukses][Sukses, aktivasi tertunda]   │ │
│ │ [Gagal][Kedaluwarsa]                  │ │
│ └ - - - - - - - - - - - - - - - - - - - ┘ │
│ [Ganti metode]            [Batalkan Order]│
│ ▸ Riwayat status order (2)                │
└───────────────────────────────────────────┘
```

### 3.3 Mobile (375px)
```
┌─────────────────────────┐
│ ⚗ DEMO / SIMULASI       │
│ [🐋 OrcaPedia]   (Basic)│
│ [Checkout][Riwayat]     │
│ (1)Ringkasan ━ 2 ━ 3    │
│ ┌─────────────────────┐ │
│ │ Ringkasan Order     │ │  ← di atas konten
│ │ Paket Plus Rp15.000 │ │
│ │ Total     Rp15.000  │ │
│ └─────────────────────┘ │
│ ┌─────────────────────┐ │
│ │ Paket Plus          │ │
│ │ ✓ benefit (1 kolom) │ │
│ └─────────────────────┘ │
│ ⓘ Notice (amber/teal)   │
│ ☐ Setuju S&K            │
│ [  Konfirmasi & Buat  ] │  ← tombol penuh lebar ≥44px
│ [        Batal        ] │
└─────────────────────────┘
Riwayat mobile: tiap order = kartu bertumpuk (No+tgl, item, total, 2 chip status).
Detail order = drawer lebar penuh.
```

---

## 4. Daftar Komponen UI
| # | Komponen | Fungsi & Aturan |
|---|---|---|
| 1 | Header + Logo Horizontal | Logo transparan dari `LOGO_ORCA_OPT.jpg`, tinggi 32px (≥120px lebar); ruang bebas ≥1X |
| 2 | Banner DEMO/SIMULASI | Amber, permanen (AC-43, BR-28) |
| 3 | Stepper 3 langkah | Navy aktif, Teal selesai; `aria-current="step"` |
| 4 | Kartu Item | Nama, jenis akses, periode, harga, benefit (snapshot) |
| 5 | Notice Kontekstual | Teal: *Perpanjangan Manual — Tidak Ada Auto-Debit*; Amber: disclosure upgrade tanpa prorata |
| 6 | Persetujuan S&K | Checkbox 44px; CTA nonaktif sebelum dicentang; menyimpan versi terms |
| 7 | Ringkasan Order (sidebar) | Subtotal, Diskon, Biaya, Pajak (Rp0 tetap tampil), Total; no. order & invoice setelah dibuat |
| 8 | Pemilih Metode Bayar | Radio card; hanya metode aktif PB-18; yang nonaktif redup + alasan |
| 9 | Panel Instruksi | QR/VA, nominal tepat, countdown `tabular-nums` |
| 10 | Chip Status Ganda | **Status Order** (PB-17) terpisah dari **Status Pembayaran** (PB-19) |
| 11 | Timeline Status | Append-only (`order_status_history`) |
| 12 | Daftar Riwayat + Drawer Detail | Snapshot historis, invoice, receipt |
| 13 | Modal Invoice/Receipt | Cetak via `window.print()`; teks "bukan faktur pajak" |
| 14 | Modal Batalkan / Sesi Berakhir | Fokus terkunci, `Esc` menutup (kecuali sesi) |
| 15 | Skeleton Loader | Saat memuat ringkasan (bukan spinner kosong) |
| 16 | Footer Kepatuhan | Logo reverse + disclaimer OJK |

**Pemetaan status order → label & warna**
| Status | Label UI | Warna |
|---|---|---|
| CREATED | Dibuat | Slate |
| AWAITING_PAYMENT | Menunggu Pembayaran | Amber |
| PAYMENT_CONFIRMED | Pembayaran Terkonfirmasi | Teal muda |
| FULFILLMENT_PENDING | Aktivasi Diproses | Amber |
| COMPLETED | Selesai | Teal solid |
| CANCELLED / EXPIRED | Dibatalkan / Kedaluwarsa | Slate |
| REVIEW_REQUIRED | Perlu Ditinjau | Amber |

---

## 5. Interactive States
| State | Tampilan | Perilaku |
|---|---|---|
| **Default (Logged-in)** | Chip paket (Free/Basic), nama user; Langkah 1 | CTA nonaktif sampai S&K dicentang |
| **Skeleton** | Blok abu bergerak ±0,8 dtk | Diganti konten |
| **Sesi berakhir** (AC-03) | Modal "Sesi Anda berakhir" | Order **belum** dibuat; pilihan tersimpan; tombol *Masuk kembali* |
| **Harga berubah** (AF-02) | Banner amber "Harga telah diperbarui" | Kembali ke Langkah 1, S&K perlu dicentang ulang |
| **Order dibuat** | Langkah 2, status `Dibuat` | Invoice terbit; klik ulang tidak menggandakan order (idempotency) |
| **Pending** | Instruksi + countdown 30 mnt | Tidak ada akses diberikan (AC-20) |
| **Gagal** (AC-21) | Banner amber, order tetap berlaku | Coba metode lain pada order yang sama |
| **Kedaluwarsa** (AC-22) | Pesan + "Buat Order Baru" | Peringatan: jika sudah bayar, jangan bayar ulang |
| **Sukses → Aktivasi diproses** | Spinner "mengaktifkan akses…" | `COMPLETED` hanya setelah konfirmasi aktivasi (AC-28/29) |
| **Sukses, aktivasi tertunda** (AC-30) | "Dana aman, aktivasi diproses" + *Cek status* | Order tetap `Aktivasi Diproses` |
| **Selesai** | Ikon sukses, CTA Mulai Belajar/My Library, Receipt | Label simulasi tetap ada |
| **Dibatalkan** | Konfirmasi modal → pesan "tidak ada tagihan" | Hanya sebelum pembayaran sukses (AC-33) |
| **Review Required** (riwayat) | Catatan amber di drawer | Late payment tidak auto-aktif (AC-31/32) |
| **Alert/Disclaimer** | Banner demo, notice manual-renewal, footer OJK | Selalu terlihat |

**Aksesibilitas:** navigasi keyboard (Tab/Enter/Esc), area sentuh ≥44px, `aria-live` pada area utama, radio card `role="radio"`, kontras tinggi, `prefers-reduced-motion` dihormati.

---

## 6. Copywriting (Bahasa Indonesia)
| Elemen | Teks |
|---|---|
| Banner demo | MODE DEMO / SIMULASI — tidak ada dana nyata yang diproses dan tidak ada akses yang benar-benar diaktifkan. |
| Judul langkah 1 | *(nama paket)* · "Ringkasan Order" |
| Badge perpanjangan | **Perpanjangan Manual — Tidak Ada Auto-Debit Otomatis** |
| Disclosure upgrade | Plus aktif setelah pembayaran terverifikasi · Masa Basic berakhir saat Plus aktif · Tidak ada prorata otomatis |
| Persetujuan | Saya telah meninjau ringkasan order dan menyetujui Syarat & Ketentuan v1.3. Pembayaran ini untuk layanan edukasi OrcaPedia, bukan pembelian reksa dana. |
| CTA utama | Konfirmasi & Buat Order |
| Helper CTA | Order baru dibuat setelah Anda menekan konfirmasi. Mengirim ulang tidak membuat order ganda. |
| Keamanan | OrcaPedia tidak menyimpan data kartu, PIN, atau kata sandi bank Anda. |
| Pilih metode | Hanya metode yang sedang aktif yang ditampilkan. |
| Pending | Status berubah otomatis setelah pembayaran diverifikasi server. Menutup halaman ini tidak membatalkan order. |
| Gagal | Pembayaran belum berhasil. Order Anda masih berlaku — coba metode yang sama atau pilih metode lain. |
| Kedaluwarsa | Batas pembayaran terlewati. Jika Anda sudah membayar, jangan bayar ulang — pembayaran akan kami tinjau. |
| Aktivasi tertunda | Pembayaran berhasil, aktivasi sedang diproses. Dana Anda aman; Anda tidak perlu membayar lagi. |
| Sukses | *(Paket)* sudah aktif. Terima kasih. (Simulasi — akses tidak benar-benar diaktifkan.) |
| Batalkan | Order dibatalkan dan tidak ada tagihan yang berlaku. Jika sudah membayar, jangan batalkan — hubungi bantuan. |
| Sesi berakhir | Demi keamanan, silakan masuk kembali. Order belum dibuat dan pilihan Anda tersimpan. |
| Riwayat | Harga & syarat mengikuti snapshot saat order dibuat. |
| Status ganda | Status pembayaran bersumber dari penyedia pembayaran dan ditampilkan terpisah dari status order. |
| Invoice | Dokumen ini bukan faktur pajak. |
| Footer | OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. Kinerja masa lalu tidak menjamin kinerja masa depan. |

---

## 7. Rasional UX & Catatan Implementasi
1. **Tiga langkah, satu keputusan per layar** → mengurangi kecemasan pemula; total selalu terlihat di sidebar.
2. **Status ganda** mencegah salah paham "sudah bayar = sudah aktif" (BR-12, BR-19).
3. **Amber, bukan merah**, untuk gagal/kedaluwarsa/perlu ditinjau → menenangkan, selaras brand.
4. **Snapshot terkunci** setelah order dibuat; perubahan harga hanya berlaku di order baru (AC-07, AC-45).
5. **Rp0 tetap ditampilkan** untuk diskon/biaya/pajak → tidak ada biaya tersembunyi (AC-15).
6. **Data simulasi:** nomor VA, QR, nomor order, dan nama konten Level 3 adalah contoh; tidak ada produk reksa dana yang diperjualbelikan (AC-42).
7. **Untuk implementasi nyata:** harga/total dihitung ulang server; status sukses hanya dari event server-to-server PB-19; klien tidak pernah menentukan hak akses.
8. **Logo:** diekstrak dari `LOGO_ORCA_OPT.jpg` menjadi PNG transparan (horizontal full-color di header, versi reverse di footer navy, brandmark untuk favicon). Untuk produksi, ganti dengan SVG vektor resmi.
