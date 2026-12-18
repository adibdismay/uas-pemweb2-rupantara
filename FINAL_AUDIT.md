# FINAL AUDIT — Rupantara (UAS Pemrograman Web II)

| | |
|---|---|
| Tanggal audit | 19 Desember 2026 |
| Lokasi | `~/Documents/UAS_PEMWEB2_RUPANTARA/` |
| Mode | READ-ONLY: tidak ada source code yang diubah, tidak ada file dihapus, ZIP tidak dibuat ulang. Satu-satunya file baru adalah laporan ini. |
| Acuan | Teks asli instruksi "PROJECT UAS PEMROGRAMAN WEB II — RUPANTARA" yang ditempel di sesi sebelumnya (diambil dari transkrip). **Tidak ada file instruksi UAS di disk.** Juga `README.md`, `docs/STATUS_FITUR.md`, `docs/PANDUAN_VIDEO_DEMO.md`, seluruh `js/*.js`, `css/*.css`, `index.html`, `tests/e2e.js`. |

---

> **Pembaruan 19 Des 2026:** P1, P2, dan P3 (README) sudah diperbaiki. Status terkini ada di **§7 Tindak Lanjut**; §0–§6 adalah hasil audit sebelum perbaikan.

## 0. Ringkasan

**Kesimpulan: LAYAK DIKUMPULKAN.** Seluruh fitur wajib di bagian 5, 6, 8, 9, dan 10 instruksi sudah terimplementasi dan dapat ditunjukkan lokasinya di kode. Pengujian dijalankan ulang hari ini dan **162/162 lulus, 0 error konsol**. ZIP identik dengan isi folder.

Sebelum **merekam video**, ada **1 masalah prioritas tinggi (P1)** di naskah demo. Pada adegan SPP, saldo tidak cukup bila naskah diikuti persis. Masalah ini ada di dokumen, bukan di kode, dan tidak menghalangi pengumpulan source code. Sisanya prioritas sedang/rendah.

| Bukti yang dijalankan saat audit | Hasil |
|---|---|
| Suite 1 / 2 / 3 (Chromium headless, profil sementara di scratchpad) | **142/142, 13/13, 7/7 lulus**, 0 error konsol (19 Des 2026, 00:18 WIB) |
| ZIP vs folder kerja (SHA-256 per file) | **Identik**. 46 entri, tidak ada file yang lebih baru dari ZIP |
| Tautan gambar & dokumen di README | Semua file ada |
| Kontras warna token utama (WCAG) | Semua pasangan utama ≥ 4,5:1 (rinci di §3.8) |
| Gradient di CSS | 0 (sesuai "tidak terlalu banyak gradient") |

---

## 1. Checklist Ketentuan UAS

Keterangan status: ✅ terpenuhi · ⚠️ terpenuhi dengan catatan · ❌ belum terpenuhi.

### 1.1 Teknologi (§4)

| Ketentuan | Status | Bukti |
|---|---|---|
| HTML5 | ✅ | `index.html`: landmark `aside/header/main/nav/footer`, skip link |
| CSS3, Grid & Flexbox | ✅ | `css/style.css` (36 deklarasi grid, 112 flex), `css/responsive.css` |
| Vanilla JS ES6+ | ✅ | 15 modul IIFE di `js/`, tanpa framework |
| LocalStorage | ✅ | `js/storage.js` (satu-satunya modul yang mengakses storage) |
| CDN yang diizinkan saja | ✅ | Hanya qrcode.js (`index.html:114`) dan Google Fonts (`index.html:23-25`) |
| Tanpa React/Vue/backend/DB eksternal | ✅ | Tidak ada; aplikasi berjalan dari `file://` |
| Seluruh transaksi simulasi | ✅ | Banner/catatan simulasi di sidebar, struk, modal bayar, README |

### 1.2 Lima Section Utama (§5 A–E)

**A. Dashboard** (`js/dashboard.js`)

| Ketentuan | Status | Bukti |
|---|---|---|
| Saldo simulasi | ✅ | `balanceCard()` baris 43; chip saldo di topbar `index.html:77` |
| Ringkasan transaksi | ✅ | `kpis()` baris 60: pengeluaran bulan ini, berhasil, gagal, tagihan menunggu |
| Quick access kategori | ✅ | `SERVICES` baris 14, 8 layanan |
| Banner promo | ✅ | `promoCarousel()` baris 166 + `bindCarousel()` baris 189 |
| Navigasi SPA tanpa reload | ✅ | Router hash `js/app.js:61` `route()`; diuji "Navigasi tidak me-reload halaman" |
| Aktivitas terbaru | ✅ | `activityList()` baris 144 |

**B. Pembayaran Tagihan** (`js/payment.js`)

| Ketentuan | Status | Bukti |
|---|---|---|
| Kategori PLN, PDAM, Internet, Seminar/Event | ✅ | `js/data.js:15, 69, 109, 149`; tab di `tabsHtml()` baris 43 |
| Input ID / nomor referensi | ✅ | `#bill-id` baris 167 |
| Validasi input | ✅ | `Validation.customerId()` `js/validation.js:21` |
| Simulasi pengecekan tagihan | ✅ | `check()` baris 257, jeda 1,1 dtk + spinner |
| Detail nama, alamat, periode, pokok, denda, jatuh tempo | ✅ | `detailList()` baris 75, `amountTable()` baris 85 |
| VA, QRIS, Teller/Kasir | ✅ | `js/data.js:314`; `Checkout.renderMethodPicker()` `js/checkout.js:24` |
| Loading state | ✅ | `UI.loadingBlock`, `setButtonLoading` (`js/ui.js:171-190`) |
| Konfirmasi pembayaran | ✅ | `confirmView()` `js/checkout.js:149` |
| Bukti transaksi | ✅ | `Receipt.render()` `js/receipt.js:17` |
| Cetak struk | ✅ | `Receipt.print()` `js/receipt.js:75` + `@media print` `css/style.css:1034` |
| Simpan ke LocalStorage | ✅ | `Storage.recordPayment()` `js/storage.js:214` |

**C. Pembayaran SPP** (`js/spp.js`)

| Ketentuan | Status | Bukti |
|---|---|---|
| Input & validasi NIM | ✅ | `Validation.nim()` `js/validation.js:36`; NIM tidak terdaftar baris 338 |
| ≥ 3 mahasiswa dummy | ✅ | 4 mahasiswa, `js/data.js:235` |
| 6–8 cicilan per mahasiswa | ✅ | 8, 6, 8, 8 cicilan (`buildInstallments`) |
| Status lunas / belum lunas | ✅ | `Spp.isPaid` baris 22, badge Lunas/Belum Lunas/Terlambat |
| Checkbox multi-pilih | ✅ | `installmentRow()` baris 60 + pilih semua (indeterminate) baris 279 |
| Total otomatis | ✅ | `update()` baris 250 |
| Detail kode tagihan | ✅ | `showInstallmentDetail()` baris 145, termasuk komponen biaya |
| Bayar beberapa cicilan sekaligus | ✅ | `Checkout.start` dengan `installmentCodes` baris 302 |
| Cegah bayar ulang cicilan lunas | ✅ | Checkbox `disabled` (baris 67) + `preCheck` (baris 315) + validasi di `recordPayment` (`js/storage.js:221`) |

**D. Pulsa & Paket Data** (`js/pulsa.js`)

| Ketentuan | Status | Bukti |
|---|---|---|
| Telkomsel, XL, Indosat, Tri, Smartfren, Axis | ✅ | `js/data.js:265` |
| Input nomor HP | ✅ | `#phone` baris 39 |
| Validasi 10–13 digit, awalan 08 | ✅ | `Validation.phone()` `js/validation.js:48` |
| Deteksi provider dari prefix | ✅ | `prefixMap` `js/data.js:275`, `detectProvider()` `js/validation.js:62` |
| Nominal pulsa | ✅ | 9 nominal, `js/data.js:280` |
| Paket data | ✅ | 5 paket per provider, `js/data.js:302` |
| Preview transaksi | ✅ | `updatePreview()` baris 152 |
| 3 metode pembayaran yang sama | ✅ | `renderMethodPicker('pulsa-method')` baris 67 |

**E. Riwayat Transaksi** (`js/history.js`)

| Ketentuan | Status | Bukti |
|---|---|---|
| Daftar transaksi | ✅ | `renderList()` baris 123, paginasi 12 |
| Penyimpanan LocalStorage | ✅ | Dibaca dari `Storage.getTransactions()` |
| Filter kategori & status | ✅ | `#tx-category` baris 102, segmented status baris 107, plus pencarian |
| Detail transaksi | ✅ | `Receipt.show()` baris 181 |
| Cetak struk | ✅ | aksi `print` baris 179 |
| Hapus riwayat dengan konfirmasi | ✅ | `deleteOne()` baris 64, hapus semua baris 196 |

### 1.3 Data Simulasi (§6)

| Ketentuan | Minimal | Aktual | Status |
|---|---|---|---|
| Pelanggan PLN | 5 | 5 (1 lunas, 2 terlambat) | ✅ |
| Pelanggan PDAM | 3 | 3 | ✅ |
| Pelanggan Internet | 3 | 3 | ✅ |
| Seminar/Event | (tidak disebut) | 3 | ✅ bonus |
| NIM | 3 | 4 | ✅ |
| 6–8 cicilan per NIM | 6–8 | 8 / 6 / 8 / 8 | ✅ |
| Mapping prefix HP → provider | ada | 6 provider, 40 prefix | ✅ |
| Status diperbarui setelah transaksi berhasil | wajib | `paidBills` / `paidInstallments` di storage; diuji di suite 1 & 2 | ✅ |
| Data konsisten & realistis | wajib | Komponen biaya = nominal cicilan, kode unik, data dibekukan (diuji) | ⚠️ lihat K-2 (status "terlambat" tagihan statis) |

### 1.4 Desain UI/UX (§7)

| Ketentuan | Status | Bukti / catatan |
|---|---|---|
| Teal/hijau + warna pendukung harmonis | ✅ | Primer `#0F766E`, aksen amber; token di `css/style.css` |
| Logo & identitas konsisten | ✅ | `R.logo()` `js/icons.js` dipakai di sidebar, topbar, struk; `assets/icons/favicon.svg` |
| Dashboard desktop profesional, sidebar intuitif | ✅ | `.sidebar` `css/style.css:193`; tangkapan layar desktop |
| Card & tabel konsisten, tipografi, hierarki | ✅ | Plus Jakarta Sans + JetBrains Mono; komponen bersama |
| Animasi halus, tidak berlebihan | ✅ | Durasi pendek; `prefers-reduced-motion` `css/style.css:1026` |
| Toast notification | ✅ | `UI.toast` `js/ui.js:18`, `.toast` `css/style.css:731` |
| Modal konfirmasi | ✅ | `UI.confirm` `js/ui.js:144`, focus trap + Esc |
| Loading spinner | ✅ | `.spinner` `css/style.css:439` |
| Empty & error state | ✅ | `UI.stateBlock` `js/ui.js:194`; 404, ID tidak ditemukan, riwayat kosong |
| Dark/light mode (nilai tambah) | ✅ | `[data-theme='dark']` `css/style.css:101`, toggle `js/app.js:133` |
| Tidak ramai / tanpa gradient berlebihan | ✅ | 0 gradient |
| Kualitas visual sama di setiap halaman | ✅ | Dicek lewat 14 tangkapan layar |

### 1.5 Responsif dengan Prioritas Desktop (NIM ganjil)

| Ketentuan | Status | Bukti |
|---|---|---|
| Desktop dipoles | ✅ | Breakpoint ≥1440 / ≤1279 / ≤1100 khusus desktop (`css/responsive.css:9-23`) |
| Tablet | ✅ | ≤1023: sidebar menjadi drawer (`css/responsive.css:31-38`) |
| Mobile | ✅ | ≤767: bottom nav, tabel menjadi kartu, modal menjadi bottom sheet; ≤420 penyesuaian kecil |
| Bukti visual | ⚠️ | Dicek **manual** lewat tangkapan layar 1440 / 820 / 390 px. **Tidak ada tes otomatis tata letak.** |

### 1.6 Arsitektur Kode (§8)

| Ketentuan | Status | Bukti |
|---|---|---|
| Struktur modular yang disarankan | ✅ | Semua file yang disarankan ada; ditambah `utils, icons, ui, receipt, checkout, pulsa, dashboard, guide` |
| Pisah data / state / validasi / rendering | ✅ | `data.js` (beku), `storage.js` (state), `validation.js` (murni), halaman per modul |
| Tidak ada satu file JS besar | ✅ | File terbesar `checkout.js` (518 baris) |

### 1.7 Tahap Pengujian (§9 Tahap 4)

Lihat §2 untuk analisis cakupan.

| Skenario wajib | Status | Diuji di |
|---|---|---|
| NIM tidak terdaftar | ✅ | `tests/e2e.js:311` |
| Nomor pelanggan tidak ditemukan | ✅ | `:203` (PLN) |
| Tagihan sudah lunas | ✅ | `:209`, `:243` |
| Nomor HP tidak valid | ✅ | `:394` + unit `:162` |
| Metode belum dipilih | ✅ | `:215` (tagihan), `:254` (VA tanpa bank), unit `:179` |
| Pembayaran berhasil | ✅ | PLN, PDAM, Event, SPP, Pulsa, Paket |
| Beberapa cicilan SPP | ✅ | `:337`, `:365` |
| Refresh halaman | ✅ | Suite 2 menutup lalu membuka browser lagi (lebih ketat dari refresh) |
| Data tetap tersimpan | ✅ | Suite 2 `:524` |
| Penghapusan riwayat | ✅ | `:444`, `:531` |
| Navigasi seluruh halaman | ✅ | `:140` (lewat hash) |
| Tampilan desktop & mobile | ⚠️ | Hanya manual (tangkapan layar) |

### 1.8 Finalisasi (§9 Tahap 5)

| Ketentuan | Status | Bukti |
|---|---|---|
| README: nama & tagline | ✅ | `README.md` baris 1–3 |
| Deskripsi | ✅ | Paragraf pembuka |
| Teknologi | ✅ | Bagian "Teknologi" |
| Cara menjalankan | ✅ | Bagian "Cara Menjalankan" (dua cara) |
| Daftar fitur | ✅ | Bagian "Fitur" 1–8 |
| Struktur folder | ✅ | Bagian "Struktur Folder" |
| Screenshot desktop & mobile | ✅ | 14 gambar di `assets/screenshots/` |
| Keterangan simulasi | ✅ | Blok disclaimer di awal |
| Source code lengkap | ✅ | |
| ZIP project | ✅ | `~/Documents/UAS_PEMWEB2_RUPANTARA.zip`, identik dengan folder |
| Panduan video ≤ 5 menit | ⚠️ | `docs/PANDUAN_VIDEO_DEMO.md` ada, tetapi naskah adegan SPP keliru (K-1) |
| Daftar fitur selesai/belum | ⚠️ | `docs/STATUS_FITUR.md` ada; satu klaim tidak akurat (K-2) |

### 1.9 Edge Case & Kualitas (§10)

| Ketentuan | Status | Bukti |
|---|---|---|
| Tidak ada tombol dekoratif | ✅ | Semua `<button>` di `index.html` dan halaman punya handler. Avatar "PD" berupa `<span>`, bukan tombol. |
| Tidak ada pembayaran tanpa metode | ✅ | Validasi di halaman + ulang di `Checkout.start` (`js/checkout.js:231`) |
| Tidak ada transaksi ganda | ✅ | `activeCheckout` tunggal, `{ once: true }` pada tombol, `checkoutId` ditolak ganda (`js/storage.js:216`) |
| Tagihan lunas tak bisa dibayar ulang | ✅ | 3 lapis: UI, `preCheck`, `recordPayment` |
| Total SPP benar | ✅ | Diuji: 4.001.000 & 9.002.500 |
| LocalStorage tidak korup | ✅ | Commit atomik, `sanitize()`, cadangan JSON rusak; suite 3 |
| Modal & navigasi berfungsi | ✅ | Diuji (Esc, konfirmasi, rute, 404) |
| Tidak ada error JS tak tertangani | ✅ | 0 error konsol; handler `error`/`unhandledrejection` `js/app.js:187` |
| Struk menampilkan info benar | ✅ | Diuji isi struk (ID, nama, total, metode, label SIMULASI) |
| Data simulasi dijelaskan | ✅ | Halaman Data Simulasi (`js/guide.js`) + tabel di README |

---

## 2. Apakah 162/162 Benar-benar Mencakup Seluruh Fitur Wajib?

**Angka 162/162 benar.** Saya menjalankannya ulang saat audit dengan hasil yang sama. **Namun angka itu tidak berarti seluruh fitur diuji secara otomatis.** Rinciannya:

**Komposisi 162 asersi**
- **Suite 1 (142):** sekitar 32 asersi unit/data (validasi, prefix, data konsisten) dan sekitar 110 asersi end-to-end yang mengklik UI asli.
- **Suite 2 (13):** persistensi setelah browser dibuka ulang, hapus semua, reset.
- **Suite 3 (7):** pemulihan LocalStorage korup.

Semua tes berjalan di Chromium headless dengan *virtual time*, sehingga jeda dan timer dipercepat.

**Fitur wajib yang tercakup otomatis:** semua skenario Tahap 4 kecuali tata letak, dan semua aturan integritas di §10.

**Yang TIDAK dicakup tes otomatis** (diuji manual atau belum diuji sama sekali):

| Celah | Bobot | Keterangan |
|---|---|---|
| Tata letak desktop / tablet / mobile | Sedang | Hanya tangkapan layar manual. Tidak ada asersi posisi/ukuran. |
| Dialog cetak sungguhan (`window.print`) | Sedang | Tes hanya memastikan fungsi ada (`:490`). Tampilan cetak dicek manual sekali via PDF. |
| Pembayaran **Internet** yang berhasil | Rendah | Internet hanya diuji jalur gagal/kedaluwarsa. Kodenya sama dengan PLN/PDAM. |
| "Tidak ditemukan" untuk PDAM/Internet/Event | Rendah | Hanya PLN. Jalur kode sama. |
| Metode belum dipilih di halaman **SPP** & **Pulsa** via UI | Rendah | Hanya di halaman tagihan. Fungsi validasi sama. |
| Klik ganda nyata pada "Saya Sudah Bayar" | Rendah | Diuji di level storage (`checkoutId`), bukan lewat klik UI. |
| Membatalkan centang cicilan (cicilan sesudahnya ikut lepas) | Rendah | Hanya arah "centang". |
| Klik menu sidebar, drawer tablet, bottom nav | Rendah | Navigasi diuji lewat hash. |
| Carousel promo berputar / prev / next | Rendah | Hanya dicek jumlah tautan. |
| Tombol Salin, paginasi "Tampilkan lebih banyak", hapus dari modal struk, cetak dari baris riwayat | Rendah | Tidak diuji. |
| Sinkron antartab, mode LocalStorage tidak tersedia, data "sebagian rusak" | Rendah | Tidak diuji (yang diuji JSON rusak total). |
| Browser selain Chromium | Sedang | Firefox hanya dicek tampilan 1 halaman. Safari/iOS belum diuji. |

**Kesimpulan cakupan:** logika fungsional wajib tercakup dengan baik. Klaim di `docs/STATUS_FITUR.md` sudah membedakan "Tes otomatis" dan "Tangkapan layar" dengan jujur. Yang belum ada adalah bukti otomatis untuk tata letak dan cetak, serta beberapa variasi jalur yang kodenya sama.

---

## 3. Kekurangan yang Masih Ditemukan

### K-1 — Naskah video: adegan SPP gagal karena saldo kurang (P1, dokumen)
`docs/PANDUAN_VIDEO_DEMO.md:25` meminta mencentang cicilan 6 (otomatis 4, 5, 6) untuk NIM `2301010001` dan membayar via Teller.

| Langkah naskah | Saldo |
|---|---|
| Saldo awal | Rp 5.000.000 |
| PLN `532110984438` via QRIS (adegan 0:50) | − Rp 456.746 → Rp 4.543.254 |
| SPP 3 cicilan × Rp 1.800.000 + Teller Rp 3.500 | butuh **Rp 5.403.500** |

Saldo kurang Rp 860.246. Modal akan menampilkan "Saldo tidak mencukupi" dan tombol Isi Saldo, yang tidak ada di naskah. Akibatnya presenter kaget dan durasi bisa lewat 5 menit. Aplikasinya berperilaku benar; yang salah naskahnya.

### K-2 — Status "Terlambat" tagihan bersifat statis, tidak mengikuti tanggal (P2, kode + dokumen)
- **Tagihan** memakai flag tetap `overdue: true` di `js/data.js` (dipakai di `js/payment.js:125`, `js/dashboard.js:115`, `js/guide.js:32`).
- **SPP** menghitung dari tanggal hari ini (`js/spp.js:23`).
- Empat tagihan belum lunas jatuh tempo **2026-12-20**: PLN Budi Santoso, PLN CV Sinar Abadi, PDAM Hendra Wijaya, Internet Agus Salim.
- **Mulai 21 Desember 2026**, keempatnya tetap tampil "Belum Lunas" dengan denda Rp 0, padahal jatuh temponya sudah lewat. Sementara itu cicilan SPP yang lewat tempo tampil "Terlambat". Penguji yang teliti bisa melihat inkonsistensi ini.
- `docs/STATUS_FITUR.md` (baris terakhir tabel batasan) menyatakan status terlambat "dihitung terhadap tanggal jatuh tempo pada data". Ini hanya benar untuk SPP.

### K-3 — Ketidakakuratan kecil di README (P3, dokumen)
- `README.md:36` menyebut ikon "SVG inline buatan sendiri". Komentar di `js/icons.js:3` menyatakan "terinspirasi Lucide — lisensi ISC". Sebaiknya README menyebut sumber inspirasi ini.
- `README.md:123` menyebut "pesan error `aria-live`". Pesan error field (`.field__error`) tidak memakai `aria-live`; yang dipakai adalah `aria-invalid` + `aria-describedby`. Wadah hasil (`#bill-result`, `#spp-result`) dan toast memang memakai `aria-live`.

### K-4 — Navigasi saat verifikasi pembayaran menutup modal yang terkunci (P3, kode)
`UI.closeAllModals()` (`js/ui.js:138`) mengabaikan status `locked` dan dipanggil di setiap perpindahan rute (`js/app.js:65`).

Bila pengguna menekan Back di browser (atau terjadi perubahan data dari tab lain) selama jeda verifikasi 1,6 detik:
- modal tertutup, tetapi `verify()` tetap mencatat pembayaran;
- saldo terpotong dan transaksi tersimpan dengan benar, hanya saja struk tidak muncul, cukup toast "Pembayaran berhasil".

Tidak ada transaksi ganda maupun data rusak, jadi ini masalah UX, bukan integritas.

### K-5 — Halaman Data Simulasi dirender ulang penuh saat data apa pun berubah (P3, kode)
`js/guide.js:168` memakai `onStoreChange() { R.App.rerender(); }`, yaitu `route()` penuh. Akibatnya ganti tema atau isi saldo dari topbar saat berada di halaman ini membuat halaman melompat ke atas dan menutup modal yang terbuka.

### K-6 — Catatan kecil lainnya (P3)
- Fallback QR saat offline hanya pola visual dan tidak bisa dipindai (sudah dijelaskan sebagai simulasi). Dengan internet, QR dibuat qrcode.js dan bisa dipindai, berisi teks `RUPANTARA|SIMULASI|…`.
- `assets/images/` kosong (sesuai struktur yang disarankan; diberi keterangan "cadangan" di README).
- Penggunaan skill: dari catatan sesi, bukti penggunaan hanya tercatat untuk **UI UX Pro Max** (perintah design system). Penggunaan Developer Essentials / Matt Pocock tidak tercatat. Ini tidak memengaruhi aplikasi, tetapi jangan diklaim di presentasi tanpa bukti.

### 3.8 Hal yang diperiksa dan TIDAK bermasalah
- **Kontras:** mode terang — teks 15,7:1; muted 5,1–5,5:1; danger 5,6:1; warning 5,2:1; success 5,0:1. Mode gelap — teks 16,2:1; muted 6,7–7,2:1; primary 9,6:1; danger 6,4:1.
- **Escape HTML:** semua data dinamis melewati `escapeHtml`.
- **Tombol dekoratif:** semua tombol punya fungsi.
- **Struk cetak:** satu halaman, hanya struk.
- **Offline:** suite 1 lulus dengan jaringan diblokir (diuji 18 Des).

---

## 4. Risiko Saat Demonstrasi

| # | Risiko | Kemungkinan | Dampak | Mitigasi |
|---|---|---|---|---|
| R-1 | Mengikuti naskah persis → SPP "Saldo tidak mencukupi" (K-1) | **Tinggi** | Sedang | Perbaiki naskah sebelum merekam (lihat P1) |
| R-2 | Durasi lewat 5 menit (3 pembayaran penuh + jeda cek 1,1 dtk + verifikasi 1,6 dtk; R-1 menambah ±20 dtk) | Sedang | Sedang | Latihan sekali dengan stopwatch; adegan PDAM boleh dilewati |
| R-3 | Data lama tersisa di browser (tagihan sudah lunas, saldo berbeda dari naskah) | Sedang | Sedang | Jendela incognito atau **Reset Data Demo** sebelum merekam |
| R-4 | Rekam setelah 20 Des 2026 → tagihan lewat tempo tampil "Belum Lunas" (K-2) | Pasti setelah tanggal itu | Rendah | Pakai ID yang sudah "Terlambat" (`532110984438`) seperti di naskah; jangan sorot status tagihan lain |
| R-5 | Tanpa internet → font sistem & QR pola cadangan (tidak bisa dipindai) | Rendah | Rendah | Rekam dengan internet aktif |
| R-6 | Menekan Back saat verifikasi → struk tidak muncul (K-4) | Rendah | Rendah | Jangan navigasi selama spinner "Memverifikasi" |
| R-7 | Membuka `index.html?test=1` di browser yang dipakai untuk demo → data direset oleh tes | Rendah | Sedang | Jalankan tes hanya di profil terpisah (sudah diperingatkan di README) |
| R-8 | Dialog cetak berbeda antarbrowser | Rendah | Rendah | Demo di Chrome/Edge; cukup tunjukkan pratinjau lalu batal |
| R-9 | Countdown QRIS 5 menit habis bila terlalu lama bernarasi | Rendah | Rendah | Langsung tekan "Saya Sudah Bayar" setelah menjelaskan QR |

---

## 5. Rekomendasi Perbaikan (berdasarkan prioritas)

> Laporan ini READ-ONLY; tidak ada yang diubah. Bila perbaikan dilakukan, **jalankan ulang suite 1–3 dan buat ZIP ulang** setelahnya.

### P1 — Lakukan sebelum merekam video
1. **Perbaiki naskah SPP di `docs/PANDUAN_VIDEO_DEMO.md:25`.** Pilih salah satu:
   - (a) Centang **cicilan 5** saja (otomatis cicilan 4): total Rp 3.603.500 via Teller, saldo cukup. Narasi tetap bisa menunjukkan "memilih cicilan 5 otomatis memilih cicilan 4". **Paling sederhana.**
   - (b) Pertahankan cicilan 6, tetapi tambahkan langkah "Saldo tidak mencukupi → Isi Saldo Rp 1.000.000 → lanjut bayar". Ini sekaligus memamerkan fitur, tetapi menambah ±20 detik.

### P2 — Disarankan sebelum dikumpulkan (perubahan kecil)
2. **Samakan logika "Terlambat" tagihan dengan SPP (K-2):** status dihitung dari `dueDate < hari ini` dan bukan dari flag statis. Alternatif tanpa ubah kode: koreksi kalimat di `docs/STATUS_FITUR.md` menjadi "status terlambat tagihan ditetapkan di data simulasi; status SPP dihitung dari tanggal hari ini".
3. **Koreksi README (K-3):** tulis "terinspirasi Lucide (ISC)" untuk ikon, dan ganti "pesan error `aria-live`" menjadi "pesan error terhubung lewat `aria-describedby`/`aria-invalid`".

### P3 — Opsional (mutu kode, tidak memengaruhi nilai fungsional secara langsung)
4. `closeAllModals` tidak menutup modal yang `locked`, atau router menunda perpindahan selama pembayaran diproses (K-4).
5. Ganti `onStoreChange` di halaman Data Simulasi dengan render ulang parsial, tanpa `route()` penuh (K-5).
6. Tambah tes: pembayaran Internet berhasil, metode kosong di SPP/Pulsa, uncheck cicilan, klik menu sidebar/bottom nav, dan asersi sederhana tata letak (misalnya bottom nav terlihat di lebar 390 px, sidebar terlihat di 1440 px).

---

## 6. Kesimpulan

**Project LAYAK DIKUMPULKAN.**

- Seluruh ketentuan wajib UAS (lima section, tiga metode pembayaran, data dummy minimal, SPP multi-cicilan, validasi, LocalStorage & riwayat, loading/notifikasi/modal/cetak, responsif dengan prioritas desktop, README & dokumen pendukung) **terpenuhi dan dapat dibuktikan di kode**.
- Hasil uji **162/162** sah dan terverifikasi ulang hari ini. Cakupannya kuat untuk logika fungsional; tata letak dan dialog cetak hanya diverifikasi manual.
- **Satu-satunya perbaikan yang sangat disarankan sebelum merekam video adalah P1** (naskah SPP). P2 bersifat penyempurnaan kecil, dan P3 opsional.
- ZIP yang ada (`~/Documents/UAS_PEMWEB2_RUPANTARA.zip`) identik dengan source saat ini. **File `FINAL_AUDIT.md` ini tidak termasuk di dalam ZIP**; jika nanti ZIP dibuat ulang, tentukan apakah laporan ini ikut disertakan.

---

## 7. Tindak Lanjut Perbaikan (19 Desember 2026)

| Temuan | Prioritas | Status | Perubahan |
|---|---|---|---|
| K-1 Naskah SPP saldo kurang | P1 | ✅ Diperbaiki | `docs/PANDUAN_VIDEO_DEMO.md`: adegan SPP kini **cicilan 5 saja** (cicilan 4 ikut otomatis), total Rp 3.603.500 via Teller. Ditambah tabel saldo per adegan: Rp 5.000.000 → 4.543.254 → 939.754 → **927.754**. Adegan paket data kini menyebut paket pertama (Harian 2 GB Rp 11.000 + admin Rp 1.000). |
| K-2 Status Terlambat tagihan statis | P2 | ✅ Diperbaiki | `utils.isPastDue()` (helper bersama), `Billing.isOverdue()` & `Billing.status()` di `js/payment.js`. Dipakai di halaman tagihan, dashboard, dan Data Simulasi. Flag `overdue: true` dihapus dari `js/data.js`. SPP memakai helper yang sama. **Tagihan lunas selalu Lunas.** Nominal denda tidak diubah. |
| K-2 Dokumen tidak akurat | P2 | ✅ Diperbaiki | `docs/STATUS_FITUR.md`, README (fitur tagihan + tabel data dengan kolom jatuh tempo & denda), dan daftar aturan di halaman Data Simulasi. |
| K-3 Klaim ikon & `aria-live` | P3 | ✅ Diperbaiki | README: ikon "terinspirasi Lucide (ISC)"; aksesibilitas menyebut `aria-describedby`/`aria-invalid` untuk error field dan `aria-live` hanya pada area hasil, toast, dan ringkasan riwayat. |
| **Baru:** perintah tes di README tidak menghasilkan output | P3 | ✅ Diperbaiki | Pola `grep` lama mengharapkan JSON satu baris, padahal output berindentasi. Pola baru diuji dan berfungsi. |
| K-4 Modal terkunci tertutup saat navigasi | P3 | ⏸️ Tidak diubah | Sengaja tidak disentuh (instruksi: jangan ubah fitur yang sudah berjalan baik). Tidak ada risiko data/transaksi ganda. |
| K-5 Data Simulasi render ulang penuh | P3 | ⏸️ Tidak diubah | Sama seperti di atas. |

### Pengujian setelah perbaikan

| Suite | Sebelum | Sesudah | Perubahan |
|---|---|---|---|
| `?test=1` | 142 | **149/149** | +6 asersi status Terlambat dinamis (diuji dengan tanggal tetap: hari jatuh tempo, sehari sesudahnya, sebelum jatuh tempo, tagihan lunas, konsistensi dengan SPP, tampilan "Terlambat" + denda) +1 asersi "tagihan yang dibayar tetap Lunas meski lewat jatuh tempo" |
| `?test=2` | 13 | **13/13** | — |
| `?test=3` | 7 | **7/7** | — |
| **Total suite 1–3** | 162 | **169/169** | +7 |
| `?test=demo` (baru) | — | **13/13** | Menjalankan naskah video persis dan mencocokkan total & saldo di tiap adegan |

- Error konsol: **0** di semua suite.
- Suite 1 dengan jaringan diblokir: **149/149**.
- Pemeriksaan UI pada profil bersih (19 Des 2026): halaman Data Simulasi menampilkan tepat 5 tagihan Terlambat (jatuh tempo 20 Nov & 15 Des). EVT-2026-0127 (jatuh tempo 14 Des, sudah lunas) tetap **Lunas**.
- Tangkapan layar `desktop-tagihan.png` & `mobile-tagihan.png` diperbarui (teks peringatan kini menyebut tanggal jatuh tempo).

**Kesimpulan akhir:** semua temuan P1–P3 yang diminta sudah ditutup dan diverifikasi. Project **siap dikumpulkan**.
