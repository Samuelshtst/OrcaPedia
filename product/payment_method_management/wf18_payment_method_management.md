# WF-18: Payment Method Management
**Ref:** US-18 · UF-18 · DT-18 · Brand Guideline v1.0 · BR-28–BR-35 · Prioritas 19/30 · Phase 2 (simulasi Phase 1)

---

## 1. User Goal

| Persona | Goal | Kebutuhan UX |
|---|---|---|
| **Nadia** (Free→Basic) | Membayar Basic Rp5.000/bln tanpa takut auto-debit | Hanya kanal yang benar-benar aktif, biaya jelas, badge *Perpanjangan Manual* |
| **Dimas** (Plus/Premium) | Membeli konten Level 3 dengan cepat | Daftar ringkas, fee & masa berlaku instruksi terlihat sebelum konfirmasi |
| **Raka** (Beginner) | Yakin tidak ada uang investasi yang tersentuh | Penegasan "hanya untuk layanan OrcaPedia, bukan beli reksa dana" |
| **Payment Ops Admin** | Mengelola status kanal tanpa salah aktivasi | Checklist prasyarat, alasan wajib, riwayat append-only |
| **Compliance Reviewer** | Menyetujui aktivasi live berdasarkan bukti | Referensi bukti, approval dua pihak, audit trail |

**Prinsip:** *fail-closed* (stale/tidak yakin = tidak ditampilkan), jujur soal ketersediaan, tidak pernah meminta PIN/OTP/CVV, Warm Amber (bukan merah) untuk peringatan.

---

## 2. Arsitektur Informasi

```
PB-18
├── A. Jalur Pengguna (embedded di Checkout PB-17, langkah "Pembayaran")
│   ├── Ringkasan order (read-only dari PB-17)
│   ├── Daftar metode eligible  (radio card, 1 pilihan)
│   ├── Kanal sementara tidak tersedia (collapsible, alasan umum)
│   ├── Info "Rencana kanal pembayaran" (modal; status Belum tersedia)
│   ├── Disclosure biaya + masa berlaku instruksi
│   ├── Terms (milik PB-17) + CTA "Lanjut Bayar"
│   └── Hasil revalidasi PB-19 → instruksi (milik PB-19) / refresh pilihan
└── B. Jalur Admin (PB-30 RBAC)
    ├── Katalog metode (tabel + filter env/status)
    ├── Detail metode: Prasyarat · Konfigurasi · Mapping · Riwayat
    ├── Aksi: Ajukan Aktivasi · Setujui · Maintenance · Nonaktifkan · Urutan tampil
    └── Audit log (append-only, tanpa secret)
```

**Aturan tampil (eligibility):** `ACTIVE` ∧ mapping `READY` & health fresh ∧ approval valid ∧ environment/`checkout_mode` cocok ∧ order type ∧ IDR ∧ nominal dalam min–max ∧ effective window.
- *Planned / Pending / Inactive / mismatch demo-live / order type tak didukung* → **disembunyikan**.
- *Maintenance / stale / di luar batas nominal* → **tidak bisa dipilih**, muncul di "Kanal sementara tidak tersedia" dengan alasan umum.

---

## 3. Sketsa Layout ASCII

### 3.1 Desktop — Checkout (≥1024px)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Logo OrcaPedia]                      Belajar · Katalog · Harga     (Nadia ▾)│
├──────────────────────────────────────────────────────────────────────────────┤
│ ① Paket  ──  ② Pembayaran  ──  ③ Instruksi                                   │
├───────────────────────────────────────────────┬──────────────────────────────┤
│ Pilih Metode Pembayaran                       │ RINGKASAN ORDER              │
│ [DEMO] Mode simulasi — tidak ada dana pindah  │ Paket Basic · 1 bulan        │
│                                               │ Subtotal          Rp5.000    │
│ ┌───────────────────────────────────────────┐ │ Biaya metode      Rp0        │
│ │ (●) [▣] QRIS            QRIS      Rp0 fee │ │ ──────────────────────────── │
│ │      Berlaku 30 menit                     │ │ TOTAL             Rp5.000    │
│ ├───────────────────────────────────────────┤ │                              │
│ │ ( ) [🏛] VA Mandiri  Virtual Account      │ │ [✓] Perpanjangan Manual —    │
│ │      + Rp2.500 biaya layanan (ditanggung  │ │     Tanpa Auto-Debit         │
│ │      Anda) · Berlaku 24 jam               │ │                              │
│ ├───────────────────────────────────────────┤ │ [☐] Saya setuju Syarat       │
│ │ ( ) [👛] GoPay          E-Wallet          │ │ [  Lanjut Bayar  ] (disabled │
│ └───────────────────────────────────────────┘ │   sampai metode+terms)       │
│ ▸ Kanal sementara tidak tersedia (2)          │                              │
│ ⓘ Lihat rencana kanal pembayaran              │ 🔒 Kami tidak meminta PIN,   │
│ ⚠ Pembayaran hanya untuk layanan OrcaPedia,   │    OTP, atau CVV.            │
│   bukan pembelian unit reksa dana.            │                              │
└───────────────────────────────────────────────┴──────────────────────────────┘
```

### 3.2 Mobile — Checkout (<640px)

```
┌─────────────────────────┐
│ [Logo]            ☰     │
├─────────────────────────┤
│ ①──②──③                 │
│ Pilih Metode Pembayaran │
│ [DEMO] Tidak ada dana   │
│        yang ditransfer  │
│ ┌─────────────────────┐ │
│ │(●)▣ QRIS      Rp0   │ │
│ │   Berlaku 30 menit  │ │
│ └─────────────────────┘ │
│ ┌─────────────────────┐ │
│ │( )🏛 VA Mandiri     │ │
│ │   +Rp2.500 biaya    │ │
│ └─────────────────────┘ │
│ ▸ Tidak tersedia (2)    │
│ ⚠ Hanya untuk layanan   │
│   OrcaPedia            │
├─────────────────────────┤  ← sticky bottom bar
│ Total Rp5.000  [Bayar ▸]│  (tinggi ≥ 44px)
└─────────────────────────┘
```

### 3.3 Desktop — Admin Console

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Logo] Admin · Payment Method Management      Peran: [Payment Ops ▾]         │
├──────────────────────────────────────────────────────────────────────────────┤
│ Env: [DEMO|PRODUCTION]   Status: [Semua ▾]   ⓘ Seed rencana ≠ bukti integrasi │
├────┬────────────────┬──────────┬────────┬────────┬─────────┬────────┬────────┤
│ #  │ Metode         │ Tipe     │ Mode   │ Status │ Health  │ Versi  │ Aksi   │
│ 1  │ QRIS           │ QRIS     │ LIVE   │ ACTIVE │ Fresh   │ v3     │ ⋯      │
│ 2  │ VA BNI         │ VA       │ LIVE   │ PENDING│ —       │ v1     │ ⋯      │
├────┴────────────────┴──────────┴────────┴────────┴─────────┴────────┴────────┤
│ DETAIL: VA BNI                                                               │
│ Prasyarat: [✓] Mapping  [✓] Perjanjian  [✓] Capability READY  [✓] Secret ref │
│            [✓] Bukti aktivasi   [ ] Approval reviewer                        │
│ [Ajukan Aktivasi] [Setujui (Reviewer)] [Maintenance] [Nonaktifkan] [↑][↓]   │
│ RIWAYAT (append-only): waktu · actor · from→to · alasan · v · correlation    │
└──────────────────────────────────────────────────────────────────────────────┘
```
Mobile admin: tabel → kartu bertumpuk; aksi di bottom sheet.

---

## 4. Daftar Komponen UI

| Komponen | Deskripsi | Aturan |
|---|---|---|
| `PaymentMethodCard` | Radio card: ikon kanal, nama, tipe, fee, masa berlaku, badge | Area sentuh ≥44px; seluruh kartu clickable; `role=radio` + panah keyboard |
| `DemoBadge` | Pill amber "DEMO / SIMULASI" | Wajib pada tiap metode simulasi |
| `FeeDisclosure` | "Tanpa biaya tambahan" / "+Rp2.500 dibebankan ke Anda" | Tabular-nums; muncul sebelum konfirmasi (AC-19) |
| `OrderSummary` | Subtotal, biaya metode, total | Update langsung saat pilihan berubah |
| `ManualRenewalBadge` | "Perpanjangan Manual — Tanpa Auto-Debit" | Teal, ikon shield |
| `ScopeDisclaimer` | Pembayaran hanya untuk layanan OrcaPedia | Selalu terlihat (AC-18) |
| `UnavailableAccordion` | Daftar kanal sementara tidak tersedia + alasan umum | Tidak membocorkan detail provider |
| `PlannedChannelsModal` | Kanal rencana berlabel "Belum tersedia" | Informasi saja, tidak bisa dipilih |
| `SkeletonList` | Placeholder saat memuat | Bukan spinner kosong |
| `RevalidationDialog` | "Memeriksa ulang metode…" (PB-19) | Hasil: lanjut / refresh pilihan |
| `StatusBadge` | PLANNED · PENDING · ACTIVE · MAINTENANCE · INACTIVE | Warna semantik, bukan merah |
| `PrerequisiteChecklist` | 6 prasyarat aktivasi live | Aksi aktif hanya jika lolos |
| `ReasonModal` | Alasan wajib + effective time | Tombol disabled bila kosong |
| `HistoryTimeline` | Append-only | Tanpa edit/hapus; tanpa secret |
| `RoleSwitcher (prototipe)` | Ops · Reviewer · Tanpa izin | Hanya alat demo |
| `Toast` | Konfirmasi / error code | `aria-live=polite` |

---

## 5. Interactive States

### 5.1 Jalur Pengguna
| State | Tampilan | Perilaku |
|---|---|---|
| **Loading** | Skeleton 3 kartu | Maks. beberapa detik, lalu daftar/empty |
| **Default (Logged-in, Demo)** | Banner DEMO + 3 metode simulasi | Belum ada pilihan; CTA disabled |
| **Default (Live)** | Hanya metode lolos semua filter | Tanpa metode DEMO |
| **Terpilih** | Border teal 2px, ringkasan + fee diperbarui | CTA aktif setelah terms dicentang |
| **Revalidasi** | Dialog progres | PB-19 cek ulang (TOCTOU) |
| **Sukses** | Kartu instruksi dari PB-19 (simulasi) | PB-18 tidak membuat instruksi |
| **Alert: metode nonaktif** | Banner amber `PAYMENT_METHOD_INACTIVE` | Daftar di-refresh, pilihan dikosongkan (AF-07) |
| **Alert: sebagian maintenance** | Accordion berisi kanal + alasan | Kanal lain tetap bisa dipilih (AF-03) |
| **Empty** | "Metode pembayaran sementara belum tersedia" | Order dipertahankan, tidak ada attempt (AF-02) |
| **Error layanan** | "Daftar metode gagal dimuat" + Coba lagi | Tidak memakai cache stale (AC-25) |
| **Disclaimer** | Lingkup layanan + tanpa PIN/OTP/CVV | Selalu tampil |

### 5.2 Jalur Admin
| State | Perilaku |
|---|---|
| **Default** | Tabel semua metode; seed rencana berstatus PLANNED |
| **Aktivasi diblokir** | Prasyarat belum lengkap → `PAYMENT_METHOD_MAPPING_INVALID` / `APPROVAL_REQUIRED`, status tetap |
| **Pending approval** | Ops mengajukan; hanya Reviewer yang bisa menyetujui (dua pihak) |
| **Tanpa izin** | `PAYMENT_METHOD_PERMISSION_DENIED`, dicatat sebagai security event |
| **Konflik versi** | "Konfigurasi sudah diubah admin lain — muat ulang" (EF-14) |
| **Maintenance / Nonaktif** | Alasan wajib; hanya berlaku untuk initiation baru (AC-15, AC-30) |

---

## 6. Copywriting (Bahasa Indonesia)

| Elemen | Teks |
|---|---|
| Judul | **Pilih Cara Bayar** |
| Sub | Bayar layanan OrcaPedia dengan kanal yang tersedia saat ini. |
| Banner demo | **DEMO / SIMULASI** — Tidak ada dana yang ditransfer dan tidak ada instruksi pembayaran sungguhan. |
| Scope | Pembayaran ini hanya untuk layanan OrcaPedia, bukan pembelian unit reksa dana. Investasi dilakukan di APERD pilihan Anda. |
| Manual renewal | Perpanjangan Manual — Tanpa Auto-Debit |
| Fee nol | Tanpa biaya tambahan |
| Fee user | +Rp2.500 biaya layanan, dibebankan kepada Anda |
| Keamanan | OrcaPedia tidak pernah meminta PIN, password, OTP, atau CVV. |
| CTA | Lanjut Bayar · Total Rp5.000 |
| Maintenance | Sedang dalam pemeliharaan. Coba kanal lain. |
| Nominal | Tidak tersedia untuk nominal transaksi ini. |
| Stale | Status kanal sedang diperbarui. |
| Dinonaktifkan | Metode ini baru saja tidak tersedia. Silakan pilih metode lain — pesanan Anda tetap aman. |
| Empty | **Metode pembayaran belum tersedia sementara.** Pesanan Anda tetap tersimpan; coba lagi beberapa saat. |
| Error | Daftar metode belum dapat dimuat. Coba lagi. |
| Rencana kanal | Kanal berikut masih dalam rencana dan **belum tersedia**. |
| Admin: reason | Alasan perubahan (wajib, tercatat di audit) |
| Admin: blokir | Aktivasi live belum dapat diproses: lengkapi bukti provider dan approval. |

---

## 7. Rasional UX
1. **Kejujuran ketersediaan** → hanya kanal lolos filter yang bisa dipilih; kanal rencana tidak dipajang sebagai pilihan (BR-30, AC-02).
2. **Mengurangi kecemasan** → amber, bahasa menenangkan, badge manual-renewal, pesanan "tetap aman".
3. **Fee transparan** → ditampilkan di kartu *dan* ringkasan, urutan tampil bukan rekomendasi (BR urutan).
4. **Pemisahan tanggung jawab** → PB-18 hanya katalog; instruksi/status milik PB-19 dinyatakan di UI.
5. **Admin aman** → prasyarat eksplisit, alasan wajib, dua pihak, riwayat tak dapat diubah.
6. **Aksesibilitas** → keyboard (Tab/Enter/Esc/panah), kontras tinggi, `tabular-nums` pada nominal, sentuh ≥44px.
