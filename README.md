# Rupantara

**Satu Platform, Semua Pembayaran.**

Rupantara adalah aplikasi web **simulasi** pembayaran digital: tagihan listrik (PLN), air (PDAM), internet, biaya seminar/event, SPP/UKT kuliah, serta pulsa dan paket data — semuanya dari satu dasbor. Dibuat sebagai Proyek UAS Pemrograman Web II.

> ⚠️ **Disclaimer simulasi** — Seluruh data (pelanggan, NIM, tagihan, saldo, nomor Virtual Account, kode QRIS, kode Teller) adalah **fiktif**. Tidak ada uang sungguhan, tidak ada koneksi ke bank, PLN, PDAM, kampus, penyedia internet, maupun operator seluler. Nama penyedia internet (NusaNet Fiber, Lintas Home, Biru Fiber) juga rekaan. Data hanya tersimpan di LocalStorage browser Anda.

![Beranda — desktop](assets/screenshots/desktop-beranda.png)

---

## Daftar Isi

1. [Teknologi](#teknologi)
2. [Cara Menjalankan](#cara-menjalankan)
3. [Fitur](#fitur)
4. [Data Simulasi untuk Demo](#data-simulasi-untuk-demo)
5. [Struktur Folder](#struktur-folder)
6. [Arsitektur Singkat](#arsitektur-singkat)
7. [Pengujian](#pengujian)
8. [Tangkapan Layar](#tangkapan-layar)
9. [Dokumen Pendukung](#dokumen-pendukung)

---

## Teknologi

| Aspek | Yang dipakai |
|---|---|
| Struktur | HTML5 semantik (landmark, `aria-*`, skip link) |
| Tampilan | CSS3 murni — CSS Custom Properties (design token), **Grid** & **Flexbox**, media query, mode gelap, `prefers-reduced-motion`, CSS print |
| Logika | **JavaScript ES6+ vanilla** (arrow function, destructuring, template literal, `Promise`/`async-await`, modul pola IIFE di bawah namespace `window.Rupantara`) |
| Penyimpanan | **LocalStorage** (satu kunci `rupantara.state.v1`, penulisan atomik, pemulihan data rusak) |
| CDN | [qrcode.js 1.0.0](https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js) (gambar QRIS) · Google Fonts (Plus Jakarta Sans, JetBrains Mono) |
| Ikon & logo | Ikon SVG inline gaya garis yang **terinspirasi [Lucide](https://lucide.dev) (lisensi ISC)**, ditulis langsung di `js/icons.js` tanpa memuat pustaka ikon. Logo "R" Rupantara dibuat sendiri. |

Tidak memakai framework (React/Vue), backend, maupun database eksternal. Tanpa proses build dan tanpa `npm install`.

**Offline:** bila CDN tidak terjangkau, aplikasi tetap berjalan penuh — font beralih ke font sistem dan gambar QRIS digambar oleh fallback kanvas internal (sudah diuji dengan jaringan diblokir, lihat [Pengujian](#pengujian)).

---

## Cara Menjalankan

**Cara 1 — langsung buka (paling mudah)**

1. Ekstrak `UAS_PEMWEB2_RUPANTARA.zip`.
2. Klik dua kali `index.html` (atau seret ke jendela browser).

Aplikasi sengaja dibuat tanpa ES module sehingga bisa berjalan dari `file://`.

**Cara 2 — lewat server lokal (opsional)**

```bash
cd UAS_PEMWEB2_RUPANTARA
python3 -m http.server 8080
# buka http://localhost:8080
```

Atau gunakan ekstensi *Live Server* di VS Code.

Browser yang didukung: Chrome/Chromium, Edge, Firefox versi terbaru. Untuk mengembalikan data ke kondisi awal, buka **Data Simulasi → Reset Data Demo** (atau tombol *Reset data demo* di sidebar).

---

## Fitur

### 1. Beranda (Dashboard)
- Kartu **saldo simulasi** (bisa disembunyikan, preferensi tersimpan) + tombol **Isi Saldo**.
- **Ringkasan transaksi**: pengeluaran bulan ini, jumlah transaksi berhasil, gagal, dan tagihan menunggu.
- **Akses cepat** 8 layanan.
- **Banner promo** berputar otomatis (jeda saat kursor/fokus, menghormati *reduced motion*), dengan tombol navigasi & indikator.
- Grafik batang **pengeluaran per kategori**.
- **Aktivitas terbaru** dan daftar **tagihan menunggu** (termasuk yang terlambat).
- Navigasi **SPA** berbasis hash (`#/beranda`, `#/tagihan/pln`, `#/spp`, …) — tombol *Back/Forward* browser berfungsi, ada halaman 404.

### 2. Pembayaran Tagihan — PLN, PDAM, Internet, Seminar/Event
- Input ID pelanggan dengan **validasi** format per layanan (PLN 12 digit, PDAM 8 digit, Internet 10 digit, Event `EVT-YYYY-NNNN`).
- **Cek tagihan** dengan *loading state* simulasi.
- Detail: nama, alamat, periode, tagihan pokok, **denda** keterlambatan, jatuh tempo, serta info khusus layanan (daya & pemakaian kWh, golongan & m³, paket internet, nama acara).
- State lengkap: ID tidak ditemukan, format salah, **tagihan sudah lunas** (tidak bisa dibayar ulang; tampil tombol lihat struk).
- Status **Belum Lunas / Terlambat / Lunas** dihitung otomatis: tagihan yang belum lunas menjadi **Terlambat** setelah tanggal jatuh tempo lewat (dihitung dari tanggal hari ini, sama seperti cicilan SPP). Tagihan yang sudah lunas tetap **Lunas**. Nominal denda mengikuti data tagihan dari biller.

### 3. Pembayaran SPP / UKT
- Validasi **NIM** (10 digit) dan pesan untuk NIM tidak terdaftar.
- Profil mahasiswa + progres pelunasan.
- Tabel cicilan (6–8 cicilan per mahasiswa) dengan status **Lunas / Belum Lunas / Terlambat**.
- **Checkbox multi-pilih** + *pilih semua*, **total otomatis**, dan **detail kode tagihan** per cicilan (rincian komponen biaya).
- Cicilan dibayar **berurutan**: memilih cicilan ke-N otomatis memilih cicilan sebelumnya yang belum lunas; cicilan lunas tidak bisa dipilih.

### 4. Pulsa & Paket Data
- Validasi nomor HP: diawali **08**, panjang **10–13 digit**; format `+62`/`62` otomatis diubah ke `08`.
- **Deteksi provider otomatis dari prefix**: Telkomsel, XL, Indosat, Tri, Smartfren, Axis.
- Pilihan **nominal pulsa** (9 nominal) dan **paket data** (5 paket per provider, harga berbeda per provider).
- **Preview transaksi** real-time sebelum membeli.

### 5. Alur Pembayaran (sama untuk semua layanan)
1. Pilih **metode pembayaran** — wajib dipilih:
   - **Virtual Account** (BCA, BNI, BRI, Mandiri) — admin Rp 2.500, batas 10 menit
   - **QRIS** — admin Rp 1.000, batas 5 menit
   - **Teller / Kasir** — admin Rp 3.500, batas 30 menit
2. Modal **konfirmasi** berisi rincian, saldo, dan sisa saldo. Bila saldo kurang → tombol Isi Saldo.
3. **Instruksi pembayaran**: nomor VA 16 digit (prefix bank) / **kode QR** / kode bayar Teller, tombol salin, dan **hitung mundur**.
4. *Saya Sudah Bayar* → verifikasi (spinner) → **struk** dengan tombol **Cetak Struk** (CSS print khusus, hanya struk yang tercetak).
5. Bila waktu habis, transaksi tercatat **Gagal** dan saldo tidak dipotong. Batal meminta konfirmasi.

### 6. Riwayat Transaksi
- Daftar transaksi dari LocalStorage (terbaru di atas, *muat lebih banyak* per 12 item).
- **Filter kategori** dan **filter status** (Semua / Berhasil / Gagal) + **pencarian** (ID, nama, nomor).
- **Detail** (struk), **cetak**, **hapus** satu transaksi dengan konfirmasi, dan **hapus semua** dengan konfirmasi.
- Menghapus riwayat **tidak** membuat tagihan kembali belum lunas (status lunas disimpan terpisah).

### 7. Data Simulasi (halaman panduan)
- Tabel seluruh data dummy beserta **status terkini** dan tombol *Gunakan*.
- Skenario uji cepat (berhasil, sudah lunas, denda, tidak ditemukan, NIM tidak terdaftar, nomor tidak valid).
- Tabel prefix provider, aturan biaya admin, dan tombol **Reset Data Demo**.

### 8. UI/UX & Kualitas
- Warna utama **teal** (`#0F766E`) dengan aksen amber, logo "R" konsisten (sidebar, topbar, struk, favicon).
- **Sidebar** di desktop, **drawer** di tablet, **bottom navigation** di mobile; tabel berubah menjadi kartu dan modal menjadi *bottom sheet* di layar kecil.
- **Toast**, **modal** (focus trap, tombol Esc), **spinner**, *empty state*, *error state*.
- **Mode gelap** (mengikuti preferensi sistem pada kunjungan pertama, pilihan tersimpan).
- Aksesibilitas: setiap input punya `<label>`; pesan error field dihubungkan ke input lewat `aria-describedby` dan input ditandai `aria-invalid`; area hasil cek tagihan/SPP, toast, dan ringkasan riwayat memakai `aria-live`; state error memakai `role="alert"`; `aria-current` pada navigasi; fokus berpindah ke judul halaman; kontras token warna utama memenuhi WCAG AA (≥ 4,5:1) di mode terang dan gelap.

### Aturan Integritas Data
- Tidak bisa membayar **tanpa metode pembayaran**.
- **Tagihan / cicilan yang sudah lunas tidak bisa dibayar lagi** — dicek ulang tepat saat transaksi disimpan (aman dari dua tab sekaligus).
- **Tidak ada transaksi ganda**: setiap checkout punya `checkoutId` (aman dari klik ganda); hanya satu checkout aktif dalam satu waktu.
- Penyimpanan **atomik**: state dibaca ulang → diubah pada salinan → divalidasi → ditulis sekali; gagal tulis = rollback.
- **LocalStorage rusak** (JSON tidak valid) dicadangkan ke `rupantara.state.v1.corrupt-backup`, lalu state di-reset dan pengguna diberi notifikasi. Data sebagian rusak diperbaiki (*sanitize*).
- Sinkron antartab lewat event `storage`.
- Saldo: awal Rp 5.000.000; isi saldo min Rp 10.000, maks Rp 10.000.000 per transaksi, saldo maksimum Rp 50.000.000.

---

## Data Simulasi untuk Demo

Semua data ini juga tampil di menu **Data Simulasi** di dalam aplikasi.

| Layanan | ID / NIM | Nama | Jatuh tempo | Denda | Status bayar awal |
|---|---|---|---|---|---|
| PLN | `532110984421` | Budi Santoso | 20 Des 2026 | — | Belum lunas |
| PLN | `532110984438` | Siti Rahmawati | 20 Nov 2026 | Rp 5.000 | Belum lunas |
| PLN | `141200556712` | CV Sinar Abadi | 20 Des 2026 | — | Belum lunas |
| PLN | `141200556729` | Ahmad Fauzi | 20 Des 2026 | — | **Lunas** |
| PLN | `320905117731` | Dewi Lestari | 20 Nov 2026 | Rp 3.000 | Belum lunas |
| PDAM | `01023456` | Hendra Wijaya | 20 Des 2026 | — | Belum lunas |
| PDAM | `01023471` | Rina Marlina | 20 Nov 2026 | Rp 10.000 | Belum lunas |
| PDAM | `02087713` | Yusuf Pratama | 20 Des 2026 | — | **Lunas** |
| Internet | `1220034567` | Agus Salim | 20 Des 2026 | — | Belum lunas |
| Internet | `1220034581` | Maya Putri | 20 Nov 2026 | Rp 25.000 | Belum lunas |
| Internet | `1330098712` | Fajar Nugroho | 20 Des 2026 | — | **Lunas** |
| Seminar/Event | `EVT-2026-0101` | Rizky Ananda Putra | 5 Jan 2027 | — | Belum lunas |
| Seminar/Event | `EVT-2026-0114` | Nadia Kusuma | 15 Des 2026 | Rp 25.000 | Belum lunas |
| Seminar/Event | `EVT-2026-0127` | Bayu Saputra | 14 Des 2026 | — | **Lunas** |
| SPP | `2301010001` | Rizky Ananda Putra | per cicilan (lihat menu SPP) | — | 3 dari 8 cicilan lunas |
| SPP | `2302020015` | Salsabila Azzahra | per cicilan (lihat menu SPP) | — | 2 dari 6 cicilan lunas |
| SPP | `2203030027` | Dimas Prakoso | per cicilan (lihat menu SPP) | — | 4 dari 8 cicilan lunas |
| SPP | `2101040042` | Aulia Rahman | per cicilan (lihat menu SPP) | — | **8 dari 8 lunas** |

Status **Terlambat** tidak disimpan di data, tetapi dihitung saat aplikasi dibuka: tagihan yang belum lunas dan jatuh temponya sudah lewat ditandai Terlambat. Contoh: pada 19 Des 2026, tagihan berjatuh tempo 20 Nov dan 15 Des 2026 tampil Terlambat; mulai 21 Des 2026, tagihan berjatuh tempo 20 Des 2026 juga tampil Terlambat (dengan denda Rp 0 karena data biller tidak mencantumkan denda).

**Contoh ID tidak valid:** PLN `999999999999` (tidak ditemukan), NIM `1234567890` (tidak terdaftar), HP `0712345678` (tidak diawali 08).

**Prefix provider:**

| Provider | Prefix |
|---|---|
| Telkomsel | 0811, 0812, 0813, 0821, 0822, 0823, 0851, 0852, 0853 |
| Indosat | 0814, 0815, 0816, 0855, 0856, 0857, 0858 |
| XL | 0817, 0818, 0819, 0859, 0877, 0878 |
| Axis | 0831, 0832, 0833, 0838 |
| Tri | 0895, 0896, 0897, 0898, 0899 |
| Smartfren | 0881 – 0889 |

---

## Struktur Folder

```
UAS_PEMWEB2_RUPANTARA/
├── index.html              # Shell aplikasi (sidebar, topbar, bottom nav, root modal/toast/print)
├── README.md
├── FINAL_AUDIT.md          # Audit akhir terhadap ketentuan UAS + tindak lanjutnya
├── assets/
│   ├── icons/favicon.svg   # Logo Rupantara
│   ├── images/             # (cadangan aset gambar)
│   └── screenshots/        # Tangkapan layar untuk dokumentasi
├── css/
│   ├── style.css           # Design token, tema terang/gelap, komponen, print
│   └── responsive.css      # Breakpoint tablet & mobile
├── js/
│   ├── utils.js            # Format Rupiah/tanggal, ID transaksi, escape HTML, helper DOM
│   ├── icons.js            # Ikon SVG inline & logo
│   ├── data.js             # Data dummy (dibekukan / read-only)
│   ├── storage.js          # Lapisan LocalStorage: state, transaksi atomik, pemulihan
│   ├── validation.js       # Validasi ID pelanggan, NIM, nomor HP, metode, nominal
│   ├── ui.js               # Toast, modal, konfirmasi, state kosong/error, badge
│   ├── receipt.js          # Render & cetak struk
│   ├── checkout.js         # Alur pembayaran bersama (metode → konfirmasi → instruksi → struk)
│   ├── payment.js          # Halaman tagihan PLN/PDAM/Internet/Event
│   ├── spp.js              # Halaman SPP multi-cicilan
│   ├── pulsa.js            # Halaman pulsa & paket data
│   ├── history.js          # Halaman riwayat transaksi
│   ├── dashboard.js        # Halaman beranda
│   ├── guide.js            # Halaman data simulasi
│   └── app.js              # Router SPA, tema, drawer, error global (dimuat terakhir)
├── tests/
│   └── e2e.js              # Uji end-to-end (dimuat hanya bila URL berisi ?test=1|2|3|demo)
└── docs/
    ├── PANDUAN_VIDEO_DEMO.md
    └── STATUS_FITUR.md
```

---

## Arsitektur Singkat

- **Data seed vs state.** `data.js` berisi data awal yang dibekukan (`Object.freeze` rekursif) dan tidak pernah diubah. Semua perubahan (saldo, tagihan lunas, cicilan lunas, transaksi, preferensi) disimpan di LocalStorage. Status lunas = `lunas di seed` **ATAU** `tercatat di storage`.
- **Router.** `app.js` membaca `location.hash`, memilih halaman dari tabel rute, dan merender ke kontainer `.view-page` baru setiap pindah halaman (mencegah *event listener* bocor).
- **Checkout bersama.** Setiap layanan cukup menyusun objek *order* (judul, rincian, nominal, kunci tagihan) lalu memanggil `R.Checkout.start(order, metode)`. Validasi akhir, pemotongan saldo, dan pencatatan transaksi dilakukan sekali di `Storage.recordPayment`.

---

## Pengujian

Pengujian end-to-end ditulis sendiri (`tests/e2e.js`), menjalankan **UI asli** (mengetik, klik, memilih metode, menunggu modal) lalu memeriksa hasil di DOM dan LocalStorage. File tes hanya dimuat bila URL berisi `?test=`.

| Suite | Isi | Hasil terakhir |
|---|---|---|
| `?test=1` | Navigasi semua rute & 404, validasi (ID tidak ditemukan, format salah, NIM tidak terdaftar, nomor HP salah, tanpa metode bayar), bayar PLN via QRIS, PDAM via VA, Teller kedaluwarsa (gagal, saldo utuh), event, tagihan lunas tidak bisa dibayar ulang, SPP multi-cicilan & urutan, saldo kurang → isi saldo, pulsa & paket data, mahasiswa lunas semua, detail kode cicilan, Esc menutup modal, status Terlambat tagihan dinamis (diuji dengan tanggal tetap sehingga hasilnya tidak bergantung hari pengujian), riwayat (filter, cari, detail, hapus), angka KPI & saldo akhir | **149/149 lulus** |
| `?test=2` | Dijalankan pada profil browser yang sama **setelah browser ditutup & dibuka lagi**: saldo, riwayat, dan status lunas tetap ada; hapus semua riwayat; reset demo | **13/13 lulus** |
| `?test=3` | LocalStorage diisi JSON rusak → aplikasi pulih, cadangan dibuat, notifikasi tampil, penyimpanan normal lagi | **7/7 lulus** |
| `?test=demo` | Mengikuti **persis** naskah `docs/PANDUAN_VIDEO_DEMO.md` (PLN QRIS → SPP cicilan 5 via Teller → paket data QRIS) dan memeriksa total serta saldo di setiap adegan. Jalankan pada profil terpisah. | **13/13 lulus** |

Suite 1–3: **169/169 lulus**; ditambah suite demo **13/13**; seluruhnya **182/182 lulus, 0 error konsol** (Chromium headless, 19 Des 2026). Suite 1 juga lulus **149/149 dengan seluruh jaringan diblokir** (mode offline). Tampilan desktop (1440 px), tablet (820 px), dan mobile (390 px) diperiksa lewat tangkapan layar; render Firefox juga dicek.

**Cara menjalankan tes**

- Manual: buka `index.html?test=1#/beranda` di browser (gunakan profil/jendela *incognito* agar data Anda tidak tercampur), tunggu ±1 menit, hasil tampil sebagai JSON di bagian bawah halaman dan judul tab berubah menjadi `TEST-DONE`.
- Otomatis (Linux, Chromium):

```bash
cd UAS_PEMWEB2_RUPANTARA
# Suite 1 -> 2 -> 3 harus memakai profil yang SAMA (suite 2 memeriksa data dari suite 1)
for n in 1 2 3; do
  chromium --headless=new --disable-gpu --user-data-dir=/tmp/rpt-test \
    --virtual-time-budget=300000 --dump-dom \
    "file://$PWD/index.html?test=$n#/beranda" | grep -o '"\(passed\|failed\|total\)": [0-9]*'
done
# Suite demo memakai profil sendiri
chromium --headless=new --disable-gpu --user-data-dir=/tmp/rpt-demo \
  --virtual-time-budget=300000 --dump-dom \
  "file://$PWD/index.html?test=demo#/beranda" | grep -o '"\(passed\|failed\|total\)": [0-9]*'
```

> Suite 1 mengubah data (melakukan pembayaran). Jalankan pada profil browser terpisah, atau tekan **Reset Data Demo** sesudahnya.

---

## Tangkapan Layar

### Desktop (1440 px)

| Beranda | Tagihan PLN |
|---|---|
| ![Beranda](assets/screenshots/desktop-beranda.png) | ![Tagihan](assets/screenshots/desktop-tagihan.png) |
| **Pembayaran QRIS** | **SPP multi-cicilan** |
| ![QRIS](assets/screenshots/desktop-qris.png) | ![SPP](assets/screenshots/desktop-spp.png) |
| **Pulsa & Paket Data** | **Riwayat Transaksi** |
| ![Pulsa](assets/screenshots/desktop-pulsa.png) | ![Riwayat](assets/screenshots/desktop-riwayat.png) |
| **Struk** | **Mode Gelap** |
| ![Struk](assets/screenshots/desktop-struk.png) | ![Dark](assets/screenshots/desktop-dark-mode.png) |

### Tablet (820 px) & Mobile (390 px)

| Tablet | Mobile — Beranda | Mobile — Menu |
|---|---|---|
| ![Tablet](assets/screenshots/tablet-beranda.png) | ![Mobile beranda](assets/screenshots/mobile-beranda.png) | ![Mobile menu](assets/screenshots/mobile-menu.png) |
| **Mobile — Tagihan** | **Mobile — Riwayat** | **Mobile — QRIS** |
| ![Mobile tagihan](assets/screenshots/mobile-tagihan.png) | ![Mobile riwayat](assets/screenshots/mobile-riwayat.png) | ![Mobile QRIS](assets/screenshots/mobile-qris.png) |

---

## Dokumen Pendukung

- [`docs/PANDUAN_VIDEO_DEMO.md`](docs/PANDUAN_VIDEO_DEMO.md) — naskah & urutan demo video (≤ 5 menit).
- [`docs/STATUS_FITUR.md`](docs/STATUS_FITUR.md) — daftar fitur yang selesai dan yang belum.
- [`FINAL_AUDIT.md`](FINAL_AUDIT.md) — audit akhir terhadap setiap ketentuan UAS, beserta tindak lanjut perbaikannya.

---

*Rupantara — proyek akademik UAS Pemrograman Web II. Seluruh transaksi adalah simulasi.*
