# WF5 — PB-05 Risk Profiling Assessment

## 1. User Goal
Pengguna login mengisi kuesioner profil risiko bertahap (6 aspek, pilihan tunggal), draf tersimpan otomatis dan bisa dilanjutkan, lalu mengirim jawaban final. **PB-05 hanya mengumpulkan jawaban.** Tidak ada skor, kategori Konservatif/Moderat/Agresif, status kesiapan, alokasi aset, atau rekomendasi produk (PB-06/PB-07) pada layar ini (AC-17, RPA-BR-06/07).

| Persona | Kebutuhan | Respons UI |
|---|---|---|
| Raka | Takut dinilai "salah" | Tidak ada jawaban benar/salah, tanpa skor berjalan, nada menenangkan |
| Nadia | Bisa berhenti lalu lanjut | Simpan otomatis + "Lanjutkan draf" |
| Dimas | Ingin tahu dasar data | Versi kuesioner + tujuan data ditampilkan |

## 2. Arsitektur Informasi
```
Dashboard > Asesmen Profil Risiko [/asesmen, wajib sesi valid]
  Intro (tujuan, privasi, 6 aspek, disclaimer) > Pertanyaan 1..6 (1 per layar, bisa kembali)
  > Tinjau Jawaban > Dialog Konfirmasi > Terkirim (SUBMITTED, terkunci)
Cabang: draf ada -> Lanjutkan | kuesioner belum tersedia | sesi berakhir -> Login (PB-03)
Aspek: Tujuan, Jangka waktu, Toleransi penurunan nilai, Kondisi finansial, Pengalaman, Pengetahuan
```

## 3. Logo (identik PB-01 s.d. PB-04, dari `LOGO_ORCA_OPT.jpeg`)
Header: Horizontal Main Logo (tinggi 32-36px, lebar >=120px). Favicon: logomark. Tanpa efek, tanpa ubah proporsi.

## 4. Layout ASCII
**Desktop: Pertanyaan**
```
+--------------------------------------------------------------------+
| [LOGO]  Belajar  Bandingkan  Langganan                       (R)   |
+--------------------------------------------------------------------+
|              Pertanyaan 2 dari 6 · Jangka waktu     [Tersimpan 14:05]|
|              [=========-----------]                                  |
|              Berapa lama dana ini tidak akan kamu pakai?             |
|              ( ) Kurang dari 1 tahun                                 |
|              (o) 1-3 tahun                                           |
|              ( ) 3-5 tahun   ( ) Lebih dari 5 tahun                  |
|              [Sebelumnya]                         [Berikutnya]       |
|              (1)(2)(3)(4)(5)(6)  navigator terjawab / belum          |
|              Bukan asesmen resmi APERD & bukan nasihat investasi     |
+--------------------------------------------------------------------+
```
**Mobile**
```
+----------------------+  +----------------------+
| [LOGO]          (R)  |  | Tinjau jawaban       |
| Pertanyaan 2/6       |  | 1 Tujuan      [Ubah] |
| [=======-----]       |  | 2 Jangka wkt  [Ubah] |
| Aspek: Jangka waktu  |  | 3 Toleransi   [Ubah] |
| Pertanyaan...        |  | 4 Finansial  Belum   |
| [ opsi 1          ]  |  | [Kirim jawaban]      |
| [ opsi 2  (pilih) ]  |  | Dialog: terkunci     |
| [Sebelumnya][Lanjut] |  +----------------------+
+----------------------+
```

## 5. Komponen UI
Header app; Kartu intro + kartu 6 aspek + kotak privasi; Progress bar (hanya kelengkapan, bukan skor); Chip aspek; Radio-card opsi (`role=radiogroup`); Indikator simpan (Menyimpan / Tersimpan / Gagal); Navigator pertanyaan; Halaman tinjau; Dialog konfirmasi; Layar sukses; Banner (Amber); Toast; Gate sesi; Panel Demo.

## 6. State Interaktif
| State | Perilaku |
|---|---|
| Default (logged-in) | Intro; tombol Mulai asesmen |
| Draf ada (AC-09) | Tombol "Lanjutkan draf (n dari 6)" + Mulai ulang tidak tersedia (kebijakan retake menunggu PO) |
| Pilih/ubah jawaban (AC-07/08) | Menyimpan... > Tersimpan HH:MM; bisa diubah selama IN_PROGRESS |
| Gagal simpan (AC-20) | Banner Amber, pilihan kembali ke jawaban tersimpan terakhir, tanpa klaim tersimpan |
| Belum lengkap (AC-11) | Daftar pertanyaan belum dijawab + tautan lompat; tetap IN_PROGRESS |
| Konfirmasi (AC-12) | Ringkasan kelengkapan, peringatan terkunci |
| Submit (AC-13/14) | Tombol nonaktif saat proses; klik ganda tidak menggandakan |
| Terkirim (AC-15/17) | Status SUBMITTED, jawaban read-only, tanpa skor/kategori |
| Belum tersedia (AC-03) | Pesan informatif, tanpa attempt kosong |
| Sesi berakhir (AC-19) | Gate "Masuk dulu", jawaban tersimpan tidak berubah |
| Alert/Disclaimer | "Bukan asesmen resmi APERD dan bukan nasihat investasi" |

## 7. Copywriting (ID)
- H1: **Asesmen Profil Risiko** · "Enam pertanyaan singkat untuk mengenali cara pandangmu terhadap risiko. Tidak ada jawaban benar atau salah."
- Privasi: "Jawabanmu dipakai hanya untuk personalisasi materi edukasi di OrcaPedia, tidak dikirim ke APERD atau pihak lain, dan tidak meminta nomor rekening atau saldo rinci."
- Disclaimer: "Alat ini membantu personalisasi edukasi. Bukan pengganti asesmen resmi APERD dan bukan nasihat investasi."
- Simpan: "Menyimpan..." / "Tersimpan 14:05" / "Jawaban belum tersimpan. Coba pilih lagi, ya."
- Belum lengkap: "Masih ada {n} pertanyaan yang belum dijawab."
- Konfirmasi: "Kirim jawaban? Setelah dikirim, jawaban terkunci dan tidak bisa diubah."
- Sukses: "Jawabanmu sudah terkirim dan terkunci. Hasil penilaian akan ditampilkan pada tahap berikutnya."
- Footer: "OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek."

## 8. Rasionale UX & Kepatuhan
1. Satu pertanyaan per layar mengurangi kecemasan; progres hanya menghitung kelengkapan agar tidak terbaca sebagai skor.
2. Pilihan tunggal dan rentang kategori (bukan nominal atau rekening) sesuai minimisasi data.
3. Draf di server (mockup: simulasi via `sessionStorage`); versi kuesioner terkunci per attempt (AC-16).
4. Redaksi 6 pertanyaan pada mockup adalah **contoh, belum final**; jumlah, wording, opsi, wajib/tidaknya, kebijakan retake, dan masa berlaku draf menunggu keputusan PO.
5. Amber untuk peringatan, tanpa merah menyala; target sentuh >=44px; navigasi keyboard (panah untuk radio, Enter); `tabular-nums` pada penghitung.
