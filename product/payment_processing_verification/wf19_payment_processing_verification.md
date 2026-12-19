# WF-19 — PB-19: Payment Processing & Verification

**Referensi:** `us19`, `uf19`, `dt19`, `brand_guideline_orcapedia.md` · **Mockup:** `mo19_payment_processing_verification.html`
**Persona utama:** Nadia (Free → Basic, checkout Rp5.000) dan Raka (pemula, cemas "salah pencet"). **Fase:** Phase 1 simulasi (label DEMO), Phase 2 live.

---

## 1. User Goal

| | |
|---|---|
| **Goal pengguna** | Membayar paket/konten OrcaPedia dengan yakin, tahu persis statusnya, dan mendapat bukti yang bisa ditelusuri. |
| **Goal sistem** | Status `SUCCESS` hanya dari verifikasi server-side; tanpa attempt/akses ganda; payment status terpisah dari order status (PB-17) dan entitlement (PB-16/20). |
| **Ketakutan yang dijawab UI** | "Saldo terpotong tapi akses tidak aktif", "auto-debit", "diminta PIN/OTP", "klik dua kali bayar dua kali". |
| **Di luar layar ini** | Pembuatan order (PB-17), katalog metode (PB-18), aktivasi akses (PB-16/20), refund/chargeback. |

---

## 2. Arsitektur Informasi (IA)

```
Checkout PB-17 ──► [PB-19 Pembayaran]
                    ├─ Tab "Pembayaran"
                    │   ├─ S1 Pilih Metode (QRIS, VA BCA/Mandiri/BRI/BNI/Jago, GoPay, ShopeePay)
                    │   ├─ S2 Menyiapkan (skeleton + checklist validasi)
                    │   ├─ S3 Instruksi & Menunggu (QR / VA / redirect + countdown + Perbarui Status)
                    │   └─ S4 Hasil: Berhasil · Belum berhasil · Kedaluwarsa · Dibatalkan · Sedang diperiksa
                    ├─ Tab "Riwayat" (semua attempt, termasuk yang gagal)
                    ├─ Sidebar Ringkasan Pesanan (read-only dari PB-17) + kartu kepercayaan
                    └─ [DEMO] Simulator Provider (drawer): webhook valid, edge case, log verifikasi
```

**Status ditampilkan ke pengguna:** `PENDING`→Menunggu pembayaran · `SUCCESS`→Berhasil · `FAILED`→Belum berhasil · `EXPIRED`→Kedaluwarsa · `CANCELED`→Dibatalkan · `REVIEW`→"Sedang diperiksa" (late payment / mismatch).

---

## 3. Sketsa Layout

### 3.1 Desktop (≥1024px) — S1 Pilih Metode
```
┌──────────────────────────────────────────────────────────────────────────┐
│ ▓ MODE DEMO / SIMULASI — tidak ada dana nyata berpindah (navy+amber)     │
├──────────────────────────────────────────────────────────────────────────┤
│ [Logo OrcaPedia]      ✓Pesanan ─ ②Pembayaran ─ ③Selesai      (RP) Raka   │
├────────────────────────────────────────────┬─────────────────────────────┤
│ Pembayaran (H1)                            │ Ringkasan Pesanan           │
│ Bayar layanan edukasi … tanpa PIN/OTP      │ No. ORD-20261218-0042       │
│ [Pembayaran*] [Riwayat 0]                  │ Paket Basic · 1 bulan       │
│ ┌────────────────────────────────────────┐ │ Perpanjangan: Manual        │
│ │ Pilih metode pembayaran                │ │ Status pesanan: ⏳ Menunggu │
│ │ (●) QRIS            ( ) VA BCA         │ │ ─────────────────────────── │
│ │ ( ) VA Mandiri      ( ) VA BRI         │ │ Total            Rp5.000    │
│ │ ( ) VA BNI          ( ) VA Bank Jago   │ ├─────────────────────────────┤
│ │ ( ) GoPay           (x) ShopeePay      │ │ 🛡 Hanya layanan OrcaPedia  │
│ │                     ↳ pemeliharaan     │ │ 🔁 Tanpa auto-debit         │
│ │ [🔒 Buat Instruksi Pembayaran·Rp5.000] │ │ 🔑 Jangan bagikan PIN/OTP   │
│ └────────────────────────────────────────┘ └─────────────────────────────┘
│                                                         (◉ Simulator Provider)
└──────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Desktop — S3 Instruksi & Menunggu
```
┌────────────────────────────────────────────┐
│ ①Instruksi ─── ②Menunggu & verifikasi ─ ③Selesai
│ [⏳ Menunggu pembayaran][DEMO]   Bayar dalam
│ Ref. PAY-261218-0001 · QRIS         29:41  ← tabular-nums
│ ┌ (opsional) ⚠ Menunggu konfirmasi kedaluwarsa dari penyedia ┐
│ ┌────────────────────────────────────────┐
│ │ ┌────────┐  Pindai dengan aplikasi bank│
│ │ │  QR    │  1. Buka aplikasi           │
│ │ │ (sonar │  2. Pilih Scan QR           │
│ │ │ ripple)│  3. Cek nominal Rp5.000     │
│ │ └────────┘                             │
│ └────────────────────────────────────────┘
│ [⟳ Perbarui Status]   Status diperbarui otomatis. Menutup halaman tidak
│                        membatalkan pembayaran.
│ ┌ ⚠ Kami belum menerima konfirmasi (setelah kembali dari redirect) ┐
└────────────────────────────────────────────┘
```
*Varian instruksi:* **VA** = nomor besar `3901 2…` + tombol Salin + langkah transfer · **GoPay** = tombol "Buka GoPay" + catatan tidak ada PIN/OTP di OrcaPedia.

### 3.3 Mobile (<640px)
```
┌────────────────────────┐
│▓ MODE DEMO / SIMULASI  │
│[Logo]            (RP)  │
│ Pembayaran             │
│ [Pembayaran*][Riwayat] │
│ ┌────────────────────┐ │
│ │(●) QRIS            │ │  ← target sentuh ≥44px,
│ │( ) VA BCA          │ │    1 kolom
│ │ …                  │ │
│ │(x) ShopeePay       │ │
│ └────────────────────┘ │
│ Ringkasan Pesanan      │  ← sidebar turun ke bawah konten
│ Total          Rp5.000 │
│ 🛡 🔁 🔑 kartu trust    │
│ Footer + disclaimer    │
├────────────────────────┤
│[Bayar dengan QRIS·Rp5.000]  ← sticky CTA (S1)
└────────────────────────┘
        (◉ Simulator)  ← FAB kiri-atas CTA
```

---

## 4. Daftar Komponen UI

| # | Komponen | Fungsi & aturan |
|---|---|---|
| C1 | **Demo Banner** | Navy + teks amber; wajib di semua layar selama environment SIMULATED (AC-36). |
| C2 | **Header + Logo horizontal** | Logo resmi (clear space ≥1X), stepper 3 langkah, chip pengguna (Logged-in). |
| C3 | **Method Radio Card** | `role=radio`; ikon, nama, sub-label. State: default, selected (teal), disabled (opacity + label amber "pemeliharaan"). |
| C4 | **CTA Utama** | "Buat Instruksi Pembayaran · Rp5.000"; desktop inline, mobile sticky. Mencegah double-click saat inisiasi (idempotency key). |
| C5 | **Init Checklist + Skeleton** | 3 langkah: validasi pesanan/nominal → cek ulang metode → buat instruksi. Skeleton, bukan spinner kosong. |
| C6 | **Stage Bar** | Instruksi dibuat → Menunggu & verifikasi → Selesai. |
| C7 | **Status Badge** | Tabel status §2; amber/slate, **tanpa merah**. Selalu bersama label teks (bukan warna saja). |
| C8 | **Countdown** | `mm:ss`, `tabular-nums`. Di 00:00 tidak otomatis "Kedaluwarsa": tampil catatan menunggu penyedia (BR-21). |
| C9 | **Instruction Panel** | QR (sonar ripple halus) / VA + Salin / tombol redirect. Hanya pemilik, per-attempt, berakhir saat expired. |
| C10 | **Perbarui Status** | Memicu inquiry server-side; cooldown 8 dtk (rate limit) dengan hitung mundur di label. |
| C11 | **Verifying Strip** | "Memverifikasi pembayaran…" saat webhook sedang divalidasi. |
| C12 | **Alert Banner** | Amber (waspada) / teal (info): gangguan provider, pesanan kedaluwarsa, redirect belum bukti, review. |
| C13 | **Receipt Card** | Ref. percobaan, ref. penyedia, metode, waktu bayar, nominal, badge Berhasil + DEMO. Item/invoice tetap dari PB-17. |
| C14 | **Result Panel** | Ikon besar + judul + penjelasan + CTA; varian berhasil / belum berhasil / kedaluwarsa / dibatalkan / diperiksa. |
| C15 | **Riwayat List** | Semua attempt (terbaru di atas), termasuk gagal. Empty state dengan dot-grid + CTA. |
| C16 | **Order Summary** | Read-only; status pesanan dipisah dari status pembayaran. |
| C17 | **Trust Cards** | Bukan pembelian reksa dana · tanpa auto-debit · jangan bagikan PIN/OTP. |
| C18 | **Simulator Drawer (DEMO)** | Tombol webhook valid & edge case + log verifikasi 6 cek. Alat uji, tidak ada di produksi. |
| C19 | **Toast** | Konfirmasi ringan (salin, status belum berubah). `aria-live`. |
| C20 | **Footer + Logo reverse** | Disclaimer kepatuhan brand. |

---

## 5. Interactive States

| State | Kondisi | Tampilan |
|---|---|---|
| **Default (S1)** | Order valid, belum ada attempt | Pilih metode; QRIS terpilih; ShopeePay disabled. |
| **Logged-in** | PB-03 aktif | Chip "Raka Pratama · Free Tier · Masuk"; request milik pemilik order saja (AC-44). |
| **Initiating** | Klik CTA | Checklist 3 langkah + skeleton; CTA tidak bisa ditekan ulang. |
| **Pending** | Attempt dibuat | Instruksi + countdown + Perbarui Status; akses belum aktif. |
| **Verifying** | Webhook diterima | Strip "Memverifikasi…"; stage bar ke langkah 2. |
| **Success** | Semua cek lolos | Receipt; status pesanan "Diproses → Aktif (simulasi)". |
| **Failed / Expired / Canceled** | Event valid | Panel amber/slate + CTA "Coba Lagi dengan Metode Lain" → attempt baru, lama tersimpan. |
| **Alert: Redirect ≠ bukti** | `?status=success` / kembali dari provider | Banner "Belum menerima konfirmasi"; status tetap Pending (AC-24). |
| **Alert: Provider gangguan** | Timeout/outage | Banner amber di atas; status terakhir dipertahankan; tidak otomatis Gagal (AC-10, 35). |
| **Alert: Mismatch** | Nominal/ref tidak cocok | Tetap Pending + banner "perlu pemeriksaan"; tidak Success (AC-21). |
| **Alert: Late payment** | Success setelah order expired | Layar "Sedang diperiksa"; tidak auto-fulfillment (AC-30). |
| **Rejected event** | Signature salah | Tidak ada perubahan UI untuk pengguna; dicatat di log operasi (AC-16). |
| **Duplicate / out-of-order** | Event ulang / lama | Tidak ada perubahan status; dicatat di log (AC-17, 28). |
| **Empty (Riwayat)** | Belum ada attempt | Dot-grid + ajakan mulai pembayaran. |

---

## 6. Copywriting (Bahasa Indonesia)

| Konteks | Teks |
|---|---|
| Banner demo | "MODE DEMO / SIMULASI — Tidak ada dana nyata yang berpindah dan transaksi ini tidak memberi akses produksi." |
| Subjudul | "Bayar layanan edukasi OrcaPedia dengan aman. Kamu tidak perlu memasukkan PIN atau OTP di sini." |
| ShopeePay disabled | "Sedang pemeliharaan" · toast: "ShopeePay sedang pemeliharaan. Pilih metode lain." |
| CTA | "Buat Instruksi Pembayaran · Rp5.000" |
| Pending | "Status diperbarui otomatis setelah penyedia mengonfirmasi. Menutup halaman tidak membatalkan pembayaran." |
| Countdown 00:00 | "Menunggu konfirmasi kedaluwarsa dari penyedia. Kami tidak menandai kedaluwarsa sebelum penyedia memastikan belum ada pembayaran masuk." |
| Redirect | "Kembali dari halaman penyedia belum berarti pembayaran berhasil. Akses baru aktif setelah verifikasi server selesai." |
| Inquiry belum final | "Belum ada konfirmasi dari penyedia." |
| Outage | "Penyedia pembayaran sedang mengalami gangguan. Status terakhirmu dipertahankan. Jangan bayar dua kali." |
| Success | "Pembayaran terverifikasi. Pesananmu sedang diproses oleh sistem." |
| Failed | "Pembayaran belum berhasil. Belum ada akses yang diaktifkan. Jika saldomu sempat terpotong, hubungi bantuan dengan nomor referensi ini." |
| Expired | "Waktu pembayaran habis. Instruksi ini tidak boleh dipakai lagi." |
| Canceled | "Pembayaran dibatalkan. Tidak ada pembayaran yang dicatat." |
| Late / mismatch | "Pembayaranmu sedang diperiksa. Dana tidak hilang — tim kami menindaklanjuti. Simpan nomor referensi." |
| Retry | "Percobaan sebelumnya tetap tersimpan." |
| Trust | "Hanya untuk layanan OrcaPedia. Bukan pembelian reksa dana." · "Tanpa auto-debit. Perpanjangan manual." · "Jangan bagikan PIN, OTP, atau CVV." |
| Footer | "OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. Kinerja masa lalu tidak menjamin kinerja masa depan." |

---

## 7. Rasional UX & Kepatuhan

1. **Jujur soal waktu & kepastian.** Tidak ada status "berhasil" atau "gagal" spekulatif; menunggu = menunggu (BR-07, BR-21).
2. **Amber, bukan merah.** Semua kegagalan memakai Warm Amber/Slate agar tidak memicu kecemasan finansial (brand §1.1).
3. **Satu keputusan per layar** untuk Raka; detail teknis (6 cek verifikasi) hanya di simulator/operasi.
4. **Riwayat tidak menghapus attempt** → traceability (BR-14, BR-22).
5. **Payment ≠ Order.** Dua status ditampilkan terpisah; halaman tidak pernah menyatakan "akses aktif" dari PB-19 sendiri.
6. **Data sensitif:** tidak ada input PIN/OTP/CVV; VA/QR hanya tampil ke pemilik selama berlaku; log tidak memuat raw payload.
7. **Aksesibilitas:** navigasi keyboard, fokus terlihat, target sentuh ≥44px, `aria-live` untuk status, `prefers-reduced-motion` dihormati, status tidak bergantung warna saja.
8. **Tipografi:** Plus Jakarta Sans (heading) + Inter (data); `tabular-nums` untuk nominal, countdown, nomor referensi.

**Catatan:** Cara memakai mockup — buka file HTML, pilih metode, buat instruksi, lalu pakai tombol **Simulator Provider** untuk mengirim webhook dan melihat tiap state. Logo diambil dari berkas brand yang Anda unggah (horizontal di header, versi reverse di footer, app icon sebagai favicon). Mockup memuat Tailwind, Lucide, dan Google Fonts dari CDN sehingga perlu koneksi internet.
