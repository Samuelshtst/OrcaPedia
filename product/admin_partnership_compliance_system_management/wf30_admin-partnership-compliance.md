# WF-30: Admin, Partnership, Compliance & System Management
**PB-30 · Fondasi Phase 1, B2B Phase 3** · Acuan: US-30, UF-30, DT-30, `brand_guideline_orcapedia.md`
Mockup: `mo30_admin-partnership-compliance.html` · Logo: identik dengan PB-17/28/29 (horizontal full-color di header, reverse di footer, brandmark sebagai favicon)

> Catatan penomoran: permintaan menulis "PB-29", tetapi dokumen yang diunggah adalah **PB-30** (`us30/uf30/dt30`). Blueprint ini mengikuti dokumen yang diunggah.

---

## 1. User Goal
| Peran | Tujuan | Kebutuhan UX |
|---|---|---|
| **Super Admin** | Mengelola role & penugasan dengan aman | Matriks permission, alasan wajib, blokir eskalasi diri |
| **Admin** | Memantau operasional & konfigurasi non-rahasia | Status layanan jujur, versi konfigurasi, tampilan baca modul pemilik |
| **Content Manager** | Mengelola konten lewat modul pemilik | Antrean review, tautan ke modul Konten |
| **Compliance Officer** | Menerbitkan versi dokumen, meninjau gate komersial | Versi tak tertimpa, prasyarat gate terlihat, audit |
| **Partnership Manager** | Mengelola mitra B2B (setelah fase aktif) | Status belum aktif yang jelas, batas "bukan payroll" |
| **Support Operator** | Membantu cek status akun/order | Data dimasking, hanya baca |

**Goal utama:** Satu konsol terpusat untuk akses, kebijakan, audit, monitoring, kemitraan, dan gate kepatuhan — **tanpa menjadi pemilik data bisnis**; setiap aksi tulis diteruskan ke modul pemilik dan tercatat.

**Prinsip desain (dari AC/BR):**
- **Default deny & least privilege**; otorisasi di server — tombol tersembunyi bukan kontrol (AC-02/03).
- **Tidak ada pintasan berbahaya**: status pembayaran tidak bisa dipaksa Success (AC-12); Available tidak bisa diterbitkan tanpa bukti (AC-14); eskalasi hak sendiri ditolak (AC-06); secret ditolak (AC-23).
- **Audit append-only**, tanpa tombol ubah/hapus; data sensitif tidak dicatat (AC-20/21).
- **Status jujur**: layanan tidak terpantau ≠ sehat (AC-31).
- **Setiap hasil aksi** menampilkan *correlation ID* (AC-32).
- Warm Amber untuk penolakan/peringatan (bukan merah); Teal untuk aktif/berhasil; tabel `tabular-nums`.
- Label **LINGKUNGAN DEMO** permanen; nama dan data fiktif.

---

## 2. Informasi Arsitektur (IA)
```
Header (logo · chip Konsol Admin · toggle "Fase B2B aktif" (sim) · pemilih peran (sim) · menu mobile)
├─ Banner LINGKUNGAN DEMO
├─ Sidebar (ikon gembok bila tanpa permission)
│  ├─ Dasbor ............... KPI · antrean tinjauan · status layanan · aktivitas terbaru
│  ├─ Akses & Role ......... penugasan petugas · matriks permission · modal beri/cabut role
│  ├─ Operasional (baca) ... order & pembayaran · availability · kuota (lewat PB-20)
│  ├─ Kebijakan & Disclaimer  versi dokumen · riwayat consent (read-only)
│  ├─ Audit Log ............ filter · pencarian · drawer detail event
│  ├─ Monitoring & Konfigurasi  status layanan · versi konfigurasi
│  ├─ Kemitraan B2B ........ (belum aktif / aktif) institusi · perjanjian · program · disclosure
│  └─ Compliance Gate ...... prasyarat & aktivasi fitur komersial
├─ Area konten (berubah per menu) · State 403 per permission
├─ Modal Penolakan / Beri Role / Versi Konfigurasi · Drawer Detail Audit · Toast
└─ Footer (logo reverse + disclaimer kepatuhan)
```
**Peran → akses (simulasi RBAC rancangan awal):** Super Admin (semua + tulis RBAC) · Admin (baca RBAC, konfigurasi, monitoring, operasional) · Content Manager (dasbor + konten) · Compliance Officer (kebijakan tulis/setujui, audit, gate) · Partnership Manager (B2B tulis) · Support Operator (operasional baca, monitoring baca).

---

## 3. Layout ASCII

### 3.1 Desktop (≥1024px) — Dasbor
```
┌─────────────────────────────────────────────────────────────────────────────────┐
│ ⚗ LINGKUNGAN DEMO — semua nama, data, dan peristiwa fiktif                       │
├─────────────────────────────────────────────────────────────────────────────────┤
│ [🐋 OrcaPedia] (Konsol Admin)      ☐ Fase B2B aktif   [Super Admin ▾]          │
├───────────────┬─────────────────────────────────────────────────────────────────┤
│ ▣ Dasbor      │ Dasbor Operasional                                              │
│ ⚿ Akses&Role  │ Ringkasan untuk peran Super Admin.                              │
│ ▤ Operasional │ ┌────────┐┌────────┐┌────────┐┌────────┐                        │
│ ✓ Kebijakan   │ │Petugas ││Antrean ││Ditolak ││Layanan │                        │
│ ☰ Audit Log   │ │ 12     ││ 7      ││ 3      ││ 8 / 9  │                        │
│ ∿ Monitoring  │ └────────┘└────────┘└────────┘└────────┘                        │
│ 🤝 B2B        │ ┌ Antrean tinjauan ──────────┐┌ Status layanan  [Diperiksa 14:02]┐│
│ 🛡 Gate       │ │ Dokumen kebijakan  [Buka]  ││ Auth (PB-03)       ✔ Normal      ││
│               │ │ Verifikasi avail.  [Buka]  ││ Gateway (PB-19)    ✔ Normal      ││
│               │ │ Konten review  [Modul]     ││ Data availability  ⚠ Terganggu   ││
│               │ │ Gate komersial [Buka]      ││ Observabilitas     ? Tidak tersedia││
│               │ └────────────────────────────┘└──────────────────────────────────┘│
│               │ Aktivitas terbaru: aktor · aksi · hasil · jam                    │
└───────────────┴─────────────────────────────────────────────────────────────────┘
```

### 3.2 Desktop — Akses & Role
```
Akses & Role                                         [+ Beri / cabut role]  (hanya Super Admin)
┌ Petugas ─────────┬ Role ─────────────┬ Status ───┬ Berlaku s.d. ┬ Diberi oleh ┐
│ Rina Wulandari   │ Compliance Officer│ ✔ Aktif   │ Tanpa batas  │ Sari        │
│ Tomi Santoso     │ Admin             │ Dicabut   │ —            │ Sari        │
└──────────────────┴───────────────────┴───────────┴──────────────┴─────────────┘
Matriks permission — Compliance Officer
┌ Sumber daya ──────┬ Baca ┬ Tulis ┬ Publikasi/Setujui ┐
│ Kebijakan POLICY_*│  ✔   │  ✔    │  ✔                │
│ Pengguna  USER_*  │  –   │  –    │  –                │
└───────────────────┴──────┴───────┴───────────────────┘
```

### 3.3 Desktop — Audit Log
```
Audit Log                                           [🔒 Append-only]
[ Cari aksi, aktor, sumber daya, correlation ID ]  (Semua)(Berhasil)(Gagal)(Ditolak)
┌ Waktu ──────────┬ Aktor ────┬ Aksi ─────────────────┬ Sumber ─────────┬ Hasil ┬ Corr. ID ┐
│ 19 Des 09:12:40 │ Rina      │ POLICY_VERSION_APPROVE│ Privacy v2.1    │ ✔     │ REQ-7A21F0│
│ 18 Des 17:40:19 │ Dewi      │ PAYMENT_STATUS_OVERRIDE│ OP-…1002       │ Ditolak│ REQ-91D2AE│
└─────────────────┴───────────┴───────────────────────┴─────────────────┴───────┴──────────┘
Klik baris → drawer: waktu · aktor · sumber · correlation ID · before/after tersanitasi (token ••• disembunyikan)
```

### 3.4 Mobile (375px)
```
┌───────────────────────────┐
│ ⚗ LINGKUNGAN DEMO         │
│ [🐋 OrcaPedia] [Role ▾][☰]│
│ ┌ menu (tampil saat ☰) ──┐│
│ │ Dasbor / Akses / …  🔒 ││
│ └────────────────────────┘│
│ Dasbor Operasional        │
│ ┌──────┐┌──────┐          │  KPI 2 kolom
│ │ 12   ││ 7    │          │
│ └──────┘└──────┘          │
│ Antrean tinjauan          │
│  Dokumen kebijakan [Buka] │
│ Status layanan            │
│  PB-27  ⚠ Terganggu       │
│ Tabel lebar → scroll      │
│ horizontal di dalam kartu │
└───────────────────────────┘
Modal tampil sebagai bottom-sheet; drawer audit lebar penuh.
```

---

## 4. Daftar Komponen UI
| # | Komponen | Aturan |
|---|---|---|
| 1 | Header + Logo Horizontal | Logo PNG transparan hasil ekstraksi `LOGO_ORCA_OPT.jpg`, sama seperti PB-17/28/29 |
| 2 | Banner Lingkungan DEMO | Amber, permanen |
| 3 | Pemilih Peran (simulasi) | Mengganti permission untuk demonstrasi RBAC |
| 4 | Sidebar Navigasi | 8 menu; ikon gembok bila tanpa permission; drawer di mobile |
| 5 | Kartu KPI | Angka `tabular-nums` |
| 6 | Daftar Antrean Tinjauan | Tombol *Buka* hanya jika berwenang; selain itu chip "Di luar peran Anda" |
| 7 | Kartu Status Layanan | Normal (Teal) · Terganggu (Amber) · Data tidak tersedia (Slate) + waktu periksa + ref |
| 8 | Tabel Data | Header sticky-friendly, scroll horizontal di mobile |
| 9 | Chip Status | Aktif/Disetujui/Berhasil (Teal) · Dalam tinjauan/Gagal/Ditolak (Amber) · Draf (Slate) · Dicabut/Kedaluwarsa (Slate gelap) |
| 10 | Matriks Permission | Baca / Tulis / Publikasi per sumber daya |
| 11 | Modal Beri Role | Petugas, role, alasan wajib; validasi di tempat |
| 12 | Modal Penolakan | Judul, alasan, **kode alasan**, **correlation ID** |
| 13 | Filter & Pencarian Audit | Chip `aria-pressed` + kolom cari |
| 14 | Drawer Detail Audit | Metadata tersanitasi, catatan "tidak dapat diubah" |
| 15 | Editor Versi Konfigurasi | JSON non-rahasia; tolak secret; simpan sebagai draf; aktifkan → versi lama diarsipkan |
| 16 | Kartu Compliance Gate | Daftar prasyarat ✔/⚠; tombol aktif hanya bagi Compliance Officer |
| 17 | State Belum Aktif (B2B) | Ikon + penjelasan fase |
| 18 | State 403 | Ikon gembok + permission yang kurang; dicatat |
| 19 | Toast | Hasil aksi + Ref (correlation ID) |
| 20 | Skeleton | Saat memuat awal |
| 21 | Footer Kepatuhan | Logo reverse + disclaimer |

---

## 5. Interactive States
| State | Tampilan | Perilaku |
|---|---|---|
| **Loading** | Skeleton KPI + tabel | ±0,7 dtk |
| **Default (Logged-in)** | Dasbor sesuai peran | Menu tanpa izin bergembok |
| **Hanya baca** | Chip "Hanya baca" menggantikan tombol tulis | Mis. Admin di Akses & Role |
| **Akses ditolak (403)** | Kartu "Akses ditolak" + nama permission | Event `ACCESS_ATTEMPT` DENIED tercatat (AC-03) |
| **Beri role – sukses** | Toast + baris baru + audit | Alasan wajib (AC-05) |
| **Eskalasi diri** | Modal penolakan `SELF_ESCALATION_BLOCKED` | Tercatat sebagai peristiwa keamanan (AC-06) |
| **Override pembayaran** | Modal `PAYMENT_STATUS_NOT_OVERRIDABLE` | Hanya rekonsiliasi PB-19 (AC-12) |
| **Terbitkan Available tanpa bukti** | Modal `EVIDENCE_NOT_VERIFIED` | Status tetap Menunggu verifikasi (AC-14) |
| **Kuota via PB-20** | Toast "diteruskan ke layanan entitlement" | Tidak mengubah ledger langsung (AC-10) |
| **Versi dokumen baru** | Draf v+1; versi lama utuh | Ajukan tinjauan → Setujui (AC-15) |
| **Consent** | Tabel read-only + gembok | Tidak ada aksi ubah (AC-16) |
| **Audit – filter kosong** | "Tidak ada event yang cocok" | — |
| **Layanan terganggu / tidak terpantau** | Chip Amber / Slate | Tidak digantikan "Normal" (AC-31) |
| **Konfigurasi berisi secret** | Pesan "Ditolak: tampak seperti rahasia" | Event CONFIG_SECRET_REJECTED (AC-23) |
| **Konfigurasi aktif** | Versi sebelumnya → Diarsipkan | Satu versi ACTIVE per kunci (AC-22) |
| **B2B belum aktif** | State informatif | Tidak ada operasi program (AC-25) |
| **B2B aktif** | Tabel institusi + banner "bukan payroll" | AC-26/27 |
| **Gate – prasyarat belum lengkap** | Modal `COMPLIANCE_PREREQUISITE_MISSING` | Gate tetap nonaktif (AC-28) |
| **Alert/Disclaimer** | Banner DEMO, catatan pemilik data, footer | Selalu terlihat |

**Aksesibilitas:** keyboard (Tab/Enter/Esc), area sentuh ≥44px, status tidak hanya warna, `aria-label` pada kontrol ikon, `prefers-reduced-motion`.

---

## 6. Copywriting (Bahasa Indonesia)
| Elemen | Teks |
|---|---|
| Banner | LINGKUNGAN DEMO — konsol admin simulasi. Semua nama, data, dan peristiwa fiktif; tidak ada perubahan nyata. |
| Dasbor | Ringkasan untuk peran *(peran)*. Aksi tulis selalu diteruskan ke modul pemilik data. |
| Di luar peran | Di luar peran Anda |
| Akses & Role | Otorisasi dievaluasi di server untuk setiap aksi. Menyembunyikan tombol bukan kontrol keamanan. |
| Catatan RBAC | Default deny & least privilege. Akun pengguna, kata sandi, OTP, dan token tidak pernah ditampilkan. Eskalasi hak akses sendiri ditolak dan dicatat sebagai peristiwa keamanan. |
| Alasan wajib | Alasan wajib diisi. |
| Eskalasi | Anda tidak dapat memberi role atau permission yang meningkatkan kewenangan Anda sendiri. Percobaan dicatat sebagai peristiwa keamanan. |
| 403 | Akses ditolak (403). Peran *(peran)* tidak memiliki permission *(kode)*. Percobaan ini dicatat dalam audit log. |
| Operasional | Data berasal dari modul pemilik (PB-15–PB-20, PB-24–PB-28). PB-30 tidak menyimpan salinan dan tidak mengubah ledger langsung. |
| Override bayar | Status pembayaran tidak dapat diubah menjadi Success dari UI admin. Hanya verifikasi dan rekonsiliasi sah pada layanan pembayaran (PB-19) yang dapat melakukannya. |
| Availability | Bukti verifikasi belum tersedia. Status tetap Menunggu verifikasi sampai sumber dan bukti yang disyaratkan terpenuhi di modul pemilik (PB-27). |
| Kebijakan | Setiap perubahan membuat versi baru. Versi yang pernah dipakai tidak pernah ditimpa. |
| Consent | Catatan consent dimiliki PB-02/PB-04. Admin tidak dapat mengubah atau menghapusnya; koreksi dibuat sebagai catatan baru oleh pengguna. |
| Audit | Append-only. Tidak ada tombol ubah atau hapus; koreksi dicatat sebagai event baru. Data sensitif tidak pernah dicatat. |
| Monitoring | Status ditampilkan apa adanya — layanan yang tidak dapat diperiksa tidak ditampilkan sebagai sehat. |
| Status layanan | Normal · Terganggu — data mungkin tidak terkini · Data tidak tersedia |
| Konfigurasi | API key, token, dan kredensial integrasi tidak boleh disimpan di sini — kelola melalui secret management terpisah. Versi ACTIVE tidak diubah di tempat. |
| Secret ditolak | Ditolak: nilai tampak seperti rahasia/kredensial. Kelola lewat secret management terpisah. |
| B2B belum aktif | Modul B2B belum diaktifkan. Program kemitraan edukasi dijadwalkan untuk Phase 3. Tidak ada operasi program yang dapat dijalankan sebelum fase dan konfigurasinya disetujui. |
| B2B aktif | Program murni edukasi. Tidak ada payroll, potongan gaji, penitipan dana, atau rekening investasi karyawan. |
| Gate | Fitur komersial hanya aktif jika seluruh prasyarat terpenuhi. Mengubah konfigurasi admin bukan bukti izin. |
| Gate ditolak | Prasyarat belum seluruhnya terpenuhi. Perubahan konfigurasi admin tidak dianggap sebagai bukti izin atau persetujuan legal. |
| Sponsor | Sponsorship, komisi, dan insentif mitra wajib diungkapkan dan tidak boleh memengaruhi filter, ranking, atau hasil perbandingan. |
| Toast hasil | *(Hasil aksi)*. Ref *(correlation ID)*. |
| Footer | Konsol ini hanya untuk petugas berwenang; seluruh aksi tercatat. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. |

---

## 7. Rasional UX & Catatan Implementasi
1. **Konsol sebagai lapisan kontrol, bukan pemilik data**: setiap menu menegaskan modul pemilik, mencegah duplikasi dan manipulasi langsung.
2. **Penolakan yang informatif**: kode alasan + correlation ID membantu investigasi tanpa membuka data sensitif.
3. **Pemilih peran** hanya untuk demo; produksi wajib evaluasi permission di backend pada setiap aksi.
4. **Status jujur** pada monitoring mengikuti AC-31: komponen yang tidak terpantau tidak pernah digambar sebagai sehat.
5. **Gate kepatuhan**: tombol aktivasi hanya untuk Compliance Officer dan tetap terkunci selama prasyarat belum lengkap.
6. **Data demo**: institusi, petugas, nomor order, versi dokumen, dan correlation ID seluruhnya fiktif. Nama APERD/produk selaras dengan PB-28/29 (fiktif).
7. **Cakupan**: manajemen konten (PB-09–14), paket (PB-15–20), dan master data (PB-24–28) hanya ditautkan/dibaca, bukan didesain ulang di sini.
8. **Logo**: konsisten dengan PB-17/28/29; ganti dengan SVG resmi saat produksi.
