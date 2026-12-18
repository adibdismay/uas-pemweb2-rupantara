# Status Fitur Rupantara

Status per 19 Desember 2026. "Diuji" berarti dicek oleh `tests/e2e.js` yang dijalankan di Chromium headless (suite 1–3: 169/169 lulus; suite demo: 13/13 lulus; 0 error konsol) atau lewat pemeriksaan tangkapan layar, sesuai keterangan.

## ✅ Selesai

### Dashboard
| Fitur | Diuji |
|---|---|
| Saldo simulasi + sembunyikan saldo (tersimpan) | Tes otomatis |
| Ringkasan: pengeluaran bulan ini, berhasil, gagal, tagihan menunggu | Tes otomatis (angka dicocokkan) |
| Akses cepat 8 layanan | Tes otomatis (navigasi) |
| Banner promo berputar (jeda saat hover/fokus, *reduced motion*) | Tangkapan layar |
| Grafik pengeluaran per kategori, aktivitas terbaru, tagihan menunggu | Tangkapan layar |
| Isi saldo (validasi min/maks) | Tes otomatis |
| Navigasi SPA berbasis hash + halaman 404 | Tes otomatis |

### Tagihan (PLN, PDAM, Internet, Seminar/Event)
| Fitur | Diuji |
|---|---|
| Validasi format ID per layanan | Tes otomatis |
| Simulasi cek tagihan dengan *loading* | Tes otomatis |
| Detail: nama, alamat, periode, pokok, denda, jatuh tempo | Tes otomatis |
| Status Terlambat dihitung dinamis dari jatuh tempo; tagihan lunas tetap Lunas | Tes otomatis (dengan tanggal tetap) |
| Pelanggan tidak ditemukan | Tes otomatis |
| Tagihan lunas tidak bisa dibayar ulang | Tes otomatis |
| Metode VA (4 bank) / QRIS / Teller, biaya admin & batas waktu | Tes otomatis |
| Konfirmasi → instruksi → verifikasi → struk → cetak | Tes otomatis + PDF cetak dicek |
| Kedaluwarsa → transaksi gagal, saldo tidak dipotong | Tes otomatis |

### SPP
| Fitur | Diuji |
|---|---|
| Validasi NIM & NIM tidak terdaftar | Tes otomatis |
| 4 mahasiswa, 6–8 cicilan, status lunas/belum/terlambat | Tes otomatis |
| Checkbox multi-pilih, pilih semua, total otomatis | Tes otomatis |
| Detail kode tagihan per cicilan | Tes otomatis |
| Bayar beberapa cicilan sekaligus; urutan cicilan dijaga | Tes otomatis |
| Cicilan lunas tidak bisa dibayar ulang | Tes otomatis |
| Mahasiswa yang sudah lunas semua → tampilan sukses | Tes otomatis |

### Pulsa & Paket Data
| Fitur | Diuji |
|---|---|
| Validasi 08 + 10–13 digit, normalisasi +62 | Tes otomatis |
| Deteksi 6 provider dari prefix | Tes otomatis |
| Nominal pulsa & paket data per provider | Tes otomatis |
| Preview transaksi, 3 metode bayar | Tes otomatis |

### Riwayat
| Fitur | Diuji |
|---|---|
| Daftar transaksi dari LocalStorage | Tes otomatis |
| Filter kategori & status, pencarian | Tes otomatis |
| Detail, cetak, hapus (konfirmasi), hapus semua (konfirmasi) | Tes otomatis |
| Data tetap ada setelah browser ditutup & dibuka | Tes otomatis (suite 2) |

### Kualitas & UI/UX
| Fitur | Diuji |
|---|---|
| Tidak ada transaksi ganda (idempoten, satu checkout aktif) | Tes otomatis |
| Total SPP & saldo akhir sesuai perhitungan manual | Tes otomatis |
| Pemulihan LocalStorage rusak + cadangan | Tes otomatis (suite 3) |
| Tidak ada error JavaScript di konsol | Tes otomatis (0 error) |
| Berjalan tanpa internet (fallback font & QR) | Tes otomatis (suite 1 dengan jaringan diblokir) |
| Responsif desktop / tablet (drawer) / mobile (bottom nav, tabel jadi kartu) | Tangkapan layar 1440, 820, 390 px |
| Mode gelap | Tangkapan layar |
| Toast, modal (focus trap, Esc), spinner, empty/error state | Tes otomatis + tangkapan layar |
| Halaman Data Simulasi + Reset Data Demo | Tes otomatis |
| Render di Firefox | Tangkapan layar Firefox headless (1 halaman) |

### Naskah video demo
| Fitur | Diuji |
|---|---|
| Alur naskah `PANDUAN_VIDEO_DEMO.md` (PLN QRIS → SPP cicilan 5 Teller → paket data QRIS), total & saldo tiap adegan | Tes otomatis (suite `demo`, 13/13) |

## ⚠️ Batasan / belum dikerjakan

| Item | Keterangan |
|---|---|
| Pembayaran sungguhan | Sengaja tidak ada — proyek ini simulasi. Tidak ada integrasi bank, *payment gateway*, PLN, PDAM, atau operator. |
| Login / multi-pengguna | Tidak ada; satu pengguna demo ("Pengguna Demo") per browser. |
| Chart.js / Bootstrap / Tailwind | Tidak dipakai (opsional di ketentuan). Grafik dibuat dengan CSS murni. |
| Unduh struk sebagai PDF (jsPDF) | Tidak dipakai; struk dicetak lewat dialog cetak browser, yang juga bisa *Save as PDF*. |
| Struk ukuran kertas thermal 80 mm | Struk dicetak selebar 80 mm di tengah kertas biasa (A4/Letter), bukan ukuran kertas thermal khusus. |
| Notifikasi push / jatuh tempo | Tidak ada; status terlambat hanya tampil di aplikasi. |
| Safari / iOS sungguhan | Belum diuji di perangkat Apple. Tampilan mobile diuji lewat emulasi ukuran layar di Chromium. |
| Tes otomatis di Firefox | Rangkaian tes otomatis dijalankan di Chromium; Firefox hanya dicek tampilannya. |
| Data simulasi statis | Tagihan & cicilan berperiode 2026/2027. Status **Terlambat** dihitung dinamis dari tanggal hari ini terhadap jatuh tempo, untuk tagihan maupun SPP. **Nominal denda tetap** mengikuti data tagihan (tidak bertambah otomatis), sehingga tagihan yang baru lewat jatuh tempo tampil Terlambat dengan denda Rp 0. |
