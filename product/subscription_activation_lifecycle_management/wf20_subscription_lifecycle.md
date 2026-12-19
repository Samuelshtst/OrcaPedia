# WF-20 — Subscription Activation & Lifecycle Management
**Halaman:** `/akun/langganan` · **Aktor:** pengguna login · **Sumber:** US-20, UF-20, DT-20, Brand Guideline v1.0
**Prinsip:** status langganan hanya *dibaca* dari server (PB-20). Klien tidak pernah mengaktifkan, memperpanjang, atau mengubah saldo.

## 1. User Goal
| Persona | Tujuan di halaman ini |
|---|---|
| Nadia (Free→Basic/Plus) | Tahu paket aktif, kapan berakhir, dan bahwa perpanjangan **manual** (tanpa auto-debit). |
| Dimas (Plus/Premium) | Lihat benefit per paket, saldo kredit Level 3, riwayat status yang bisa diaudit. |
| Raka (Free) | Paham paket Free tidak berbayar & tidak kedaluwarsa; tidak ditekan untuk upgrade. |

## 2. Informasi Arsitektur
```
Akun
└─ Langganan Saya
   ├─ A. Banner lingkungan (DEMO/SIMULASI) + Alert status (reminder / expired / suspend / review)
   ├─ B. Kartu Status Paket   → paket, status, periode, sisa waktu, mode perpanjangan, CTA
   ├─ C. Stepper Aktivasi     → hanya saat order dibayar tapi fulfillment belum selesai
   ├─ D. Benefit Paket        → Level 1/2/3, FFS Lab, Advanced Simulation (sumber: PB-15)
   ├─ E. Kredit Level 3 (Plus)→ saldo, ledger, tanpa rollover
   ├─ F. Riwayat Status       → append-only, urut terbaru
   └─ G. Konten yang Dibeli   → tautan My Library (PB-16), tidak terdampak expiry
Footer: disclaimer kepatuhan OJK
```

## 3. Layout ASCII
**Desktop (≥1024px, grid 12 kolom, kolom kiri 8 / kanan 4)**
```
┌──────────────────────────────────────────────────────────────────────┐
│ [Logo OrcaPedia]  Belajar  Katalog  Bandingkan        [Plus ▾] Nadia │
├──────────────────────────────────────────────────────────────────────┤
│ ◔ DEMO / SIMULASI — bukan langganan live       [Skenario: Plus aktif ▾]│
├──────────────────────────────────────────────────────────────────────┤
│ ⚠ Alert (kondisional)                                                │
├───────────────────────────────────────────────┬──────────────────────┤
│ KARTU STATUS: Plus · Aktif                    │ KREDIT LEVEL 3       │
│ ●━━━━━━━━━━━━━━━━━━━━━━○  sisa 12 hari        │  2 / 3 kredit        │
│ mulai 18 Des (termasuk)  berakhir 18 Jan      │  [Tukar kredit]      │
│ (tidak termasuk) · Perpanjangan manual        │  Kedaluwarsa 18 Jan  │
│ [Perpanjang sekarang]  [Lihat benefit]        │  Tidak rollover      │
├───────────────────────────────────────────────┼──────────────────────┤
│ BENEFIT PAKET (tabel 3 paket, kolom aktif ✓)  │ KONTEN DIBELI        │
├───────────────────────────────────────────────┤ 2 materi · My Library│
│ RIWAYAT STATUS (timeline)                     │                      │
└───────────────────────────────────────────────┴──────────────────────┘
│ Disclaimer kepatuhan                                                 │
```
**Mobile (<640px, satu kolom, area sentuh ≥44px)**
```
┌────────────────────────┐
│ [Logo]            ☰    │
│ ◔ DEMO / SIMULASI      │
│ [Skenario ▾]           │
│ ⚠ Alert                │
│ ┌────────────────────┐ │
│ │ Plus · Aktif       │ │
│ │ ●━━━━━━━━○ 12 hari │ │
│ │ [Perpanjang]       │ │
│ └────────────────────┘ │
│ Kredit Level 3  2/3    │
│ Benefit (accordion)    │
│ Riwayat (accordion)    │
│ Konten dibeli          │
│ Disclaimer             │
└────────────────────────┘
```

## 4. Komponen UI
| Komponen | Isi / perilaku |
|---|---|
| `EnvBanner` | Label DEMO/SIMULASI permanen (AC-11). Pemilih skenario hanya ada di demo. |
| `StatusBadge` | Aktif (teal) · Kedaluwarsa (slate) · Ditangguhkan (amber) · Perlu tinjauan (amber) · Memproses (navy outline). Tanpa merah. |
| `PeriodBar` | Penanda awal ● *termasuk* dan akhir ○ *tidak termasuk* (`starts_at ≤ now < ends_at`). Waktu tampil WIB, disimpan UTC. |
| `RenewalModeBadge` | "Perpanjangan manual — tidak ada auto-debit". Tidak ada toggle auto-renew. |
| `RenewModal` | Ringkas paket, harga snapshot, periode baru (kalender bulan, bukan 30 hari), catatan "sisa masa aktif tidak hilang". CTA ke checkout PB-17. |
| `ActivationStepper` | Pembayaran terverifikasi → Order siap → Aktivasi paket → Selesai. Parameter `success=true` di URL tidak mengaktifkan apa pun. |
| `BenefitMatrix` | Basic/Plus/Premium × Level 1–3, FFS Lab, kredit. Penggunaan sesi FFS Lab dicatat PB-21, bukan di sini. |
| `CreditLedger` | Grant +3, Redeem −1, Expire −n. Tombol tukar disabled bila saldo 0 (AC-30). |
| `HistoryTimeline` | Event append-only: Free ditetapkan, Diaktifkan, Diperpanjang, Kedaluwarsa, Ditangguhkan. |
| `Toast` / `Skeleton` | Konfirmasi aksi; skeleton saat memuat status. |
| `ComplianceFooter` | Disclaimer edukasi OJK. |

## 5. Interactive States
| State | Tampilan utama | Alert / CTA |
|---|---|---|
| **Free** (default) | Paket Free · tanpa kedaluwarsa · tanpa periode berbayar | Info teal: kuota Level 2 diatur di modul belajar. CTA: "Lihat paket berbayar". |
| **Memproses aktivasi** | Stepper berjalan, benefit belum aktif | Info: "Pembayaran diterima, menunggu konfirmasi sistem." |
| **Plus aktif** (logged-in) | Periode, kredit 3/3, FFS Lab maks 3 sesi | CTA: Perpanjang sekarang. |
| **Hampir berakhir** | Sama + sisa ≤ 7 hari | Amber: "Berakhir dalam N hari. Perpanjang manual agar tidak terputus." |
| **Premium aktif** | Akses penuh Level 1–3 + FFS Lab; tanpa kredit | — |
| **Kedaluwarsa** | Benefit berbayar nonaktif; Level 1 & konten dibeli tetap ada | Amber: "Langganan berakhir. Tidak ada tagihan otomatis." CTA: Perpanjang. |
| **Ditangguhkan** | Akses berbayar berhenti; periode tidak bertambah | Amber: "Langganan ditangguhkan. Hubungi dukungan." Tanpa CTA bayar. |
| **Perlu tinjauan** | Aktivasi ditahan (mis. versi paket ≠ snapshot order) | Amber: kode referensi untuk dukungan. Tidak menebak prorata. |
| **Alert/Disclaimer** | Selalu tampil di footer | Lihat copywriting. |
| **Error muat** | Gagal tertutup: benefit berbayar tidak ditampilkan aktif | "Status belum bisa dimuat. Coba lagi." |

## 6. Copywriting (Bahasa Indonesia)
- Judul: **Langganan saya** · Sub: "Kelola paket, masa aktif, dan riwayatnya di satu tempat."
- Mode perpanjangan: "Perpanjangan manual — tidak ada auto-debit."
- Periode: "Mulai 18 Des 2026 (termasuk) · Berakhir 18 Jan 2027 00.00 WIB (tidak termasuk)."
- Perpanjang awal: "Perpanjang sebelum berakhir: periode baru dimulai setelah periode ini selesai, sisa hari Anda tidak hilang."
- Kredit: "3 kredit per periode. Kredit yang tidak dipakai kedaluwarsa saat periode berakhir."
- Kredit habis: "Kredit periode ini sudah terpakai. Kredit baru tersedia di periode berikutnya."
- Konten dibeli: "Materi yang Anda beli satuan tetap milik Anda, meski langganan berakhir."
- Free: "Paket Free tidak berbayar dan tidak kedaluwarsa."
- Stepper menunggu: "Aktivasi hanya berjalan setelah pembayaran terverifikasi oleh sistem, bukan dari halaman ini."
- Disclaimer: "OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. Kinerja masa lalu tidak menjamin kinerja masa depan. Data pada halaman ini adalah simulasi."

## 7. Rasional UX
1. Warm Amber menggantikan merah untuk expired/suspend agar tidak memicu kecemasan finansial.
2. Penanda inklusif/eksklusif pada PeriodBar membuat aturan `ends_at` terbaca tanpa istilah teknis.
3. Satu CTA utama per state; upgrade tidak ditawarkan saat kebijakan prorata belum disahkan (AC-18), downgrade tidak pernah ditampilkan (AC-19).
4. Keyboard: Tab/Enter/Esc pada modal; fokus terlihat; `tabular-nums` pada angka, tanggal, dan hitung mundur.
