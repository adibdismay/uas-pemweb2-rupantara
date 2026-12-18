# Panduan Video Demo Rupantara (maks. 5 menit)

Target durasi: **4 menit 40 detik** (ada cadangan 20 detik). Rekam layar desktop 1920×1080 atau 1440×900, browser Chrome dalam mode layar penuh (F11).

## Persiapan sebelum merekam

1. Buka `index.html` di jendela **baru/incognito** agar data bersih (saldo awal Rp 5.000.000, riwayat kosong).
   - Bila memakai jendela biasa: buka **Data Simulasi → Reset Data Demo**.
2. Pastikan tema **terang** aktif dan zoom browser 100%.
3. Siapkan data uji di catatan agar tidak salah ketik:
   - PLN terlambat: `532110984438` · PLN lunas: `141200556729` · PLN tidak ada: `999999999999`
   - NIM: `2301010001` · NIM salah: `1234567890`
   - HP: `081234567890` (Telkomsel) · HP salah: `0712345678`
4. Tutup notifikasi/aplikasi lain. Aktifkan mikrofon bila memakai narasi suara.

## Alur & naskah

| Waktu | Adegan | Yang dilakukan | Narasi singkat |
|---|---|---|---|
| 0:00–0:20 | **Pembuka** | Tampilkan Beranda. | "Ini Rupantara — *Satu Platform, Semua Pembayaran*. Aplikasi simulasi pembayaran dengan HTML, CSS, dan JavaScript murni, data disimpan di LocalStorage." |
| 0:20–0:50 | **Beranda** | Tunjuk kartu saldo, ringkasan transaksi, akses cepat, banner promo (klik panah), tombol sembunyikan saldo. | "Dashboard menampilkan saldo simulasi, ringkasan, akses cepat, promo, dan aktivitas terbaru." |
| 0:50–1:50 | **Tagihan PLN (alur lengkap)** | Klik **Tagihan**. Ketik `999999999999` → Cek (tampil *tidak ditemukan*). Ketik `532110984438` → Cek → tunjuk denda & jatuh tempo. Klik **Bayar** tanpa memilih metode → muncul error. Pilih **QRIS** → Bayar → modal konfirmasi (saldo & sisa saldo) → Konfirmasi → tampil QR + hitung mundur → **Saya Sudah Bayar** → struk. | "Validasi ID, simulasi cek tagihan dengan denda, dan pembayaran tidak bisa dilakukan tanpa metode. Setelah konfirmasi muncul QRIS dengan batas waktu, lalu struk." |
| 1:50–2:05 | **Tidak bisa bayar ulang** | Dari struk klik **Cetak Struk** (tunjukkan pratinjau cetak sebentar, lalu batal). Klik Cek lagi untuk ID yang sama → status **Lunas**. | "Struk bisa dicetak. Tagihan yang sudah lunas tidak bisa dibayar lagi." |
| 2:05–2:25 | **PDAM / Internet / Event (singkat)** | Klik tab **PDAM**, klik chip contoh, pilih **Virtual Account → BNI**, tunjukkan biaya admin berubah. (Tidak perlu bayar sampai selesai.) | "Alur yang sama berlaku untuk PDAM, Internet, dan Seminar. Virtual Account mewajibkan pilihan bank." |
| 2:25–3:20 | **SPP multi-cicilan** | Klik **Pembayaran SPP**. Ketik `1234567890` → *tidak terdaftar*. Ketik `2301010001` → Cek. Tunjuk cicilan lunas (checkbox nonaktif). Centang **cicilan 5** saja → cicilan 4 otomatis ikut tercentang; ringkasan menunjukkan **2 cicilan, Rp 3.600.000**. Klik **kode tagihan** salah satu cicilan untuk membuka detailnya, lalu tutup. Pilih **Teller / Kasir** → total menjadi **Rp 3.603.500** → Bayar → konfirmasi (sisa saldo **Rp 939.754**) → kode bayar → Saya Sudah Bayar → struk. Cicilan 4 & 5 berubah Lunas. | "NIM divalidasi. Cicilan dibayar berurutan; memilih cicilan 5 otomatis memilih cicilan 4. Total dihitung otomatis dan cicilan lunas tidak bisa dipilih lagi." |
| 3:20–3:55 | **Pulsa & Paket Data** | Klik **Pulsa**. Ketik `0712345678` → error. Ganti `081234567890` → badge **Telkomsel** muncul. Pilih nominal 50.000 → tunjuk preview. Pindah tab **Paket Data** (nomor tetap). Pilih paket pertama (**Harian 2 GB**, Rp 11.000) → **QRIS** → total Rp 12.000 → bayar sampai struk. | "Nomor harus diawali 08 dan 10–13 digit. Provider terdeteksi otomatis dari prefix." |
| 3:55–4:25 | **Riwayat** | Klik **Riwayat**. Filter kategori **SPP**, lalu status **Berhasil**, ketik pencarian. Klik **detail** satu transaksi, lalu **hapus** satu transaksi → konfirmasi. | "Semua transaksi tersimpan di LocalStorage, bisa difilter, dilihat detailnya, dicetak, dan dihapus dengan konfirmasi." |
| 4:25–4:35 | **Persistensi** | Tekan **F5** (refresh) → saldo & riwayat tetap sama. | "Data tetap ada setelah halaman dimuat ulang." |
| 4:35–4:50 | **Responsif & mode gelap** | Klik ikon bulan (mode gelap). Buka DevTools → *device toolbar* (Ctrl+Shift+M) → iPhone 12/13 → tunjuk bottom navigation & menu. | "Mendukung mode gelap dan tampilan tablet serta mobile." |
| 4:50–5:00 | **Penutup** | Kembali ke Beranda. | "Seluruh transaksi di Rupantara adalah simulasi. Terima kasih." |

## Perhitungan saldo sepanjang naskah

Mulai dari data bersih (saldo awal Rp 5.000.000). Angka ini dicek ulang oleh skenario `?test=demo` (lihat README → Pengujian).

| Adegan | Transaksi | Total | Saldo setelahnya |
|---|---|---|---|
| Tagihan PLN | `532110984438`: pokok Rp 450.746 + denda Rp 5.000 + admin QRIS Rp 1.000 | Rp 456.746 | Rp 4.543.254 |
| SPP | `2301010001` cicilan 4 & 5: 2 × Rp 1.800.000 + admin Teller Rp 3.500 | Rp 3.603.500 | Rp 939.754 |
| Paket data | `081234567890` Telkomsel, paket pertama (Harian 2 GB Rp 11.000) + admin QRIS Rp 1.000 | Rp 12.000 | Rp 927.754 |

Saldo selalu cukup, sehingga tidak muncul peringatan "Saldo tidak mencukupi". Jika memilih paket lain, harga maksimal paket Telkomsel Rp 196.000 tetap tertutup saldo.

> Jangan mencentang cicilan 6 atau lebih pada adegan SPP: 3 cicilan (Rp 5.403.500) melebihi saldo setelah pembayaran PLN, sehingga muncul tombol Isi Saldo yang tidak ada di naskah.

## Tips

- Jika waktu mepet, adegan PDAM (2:05–2:25) dan bagian cetak struk boleh dilewati.
- Jangan menunggu hitung mundur habis di video; skenario kedaluwarsa cukup disebut lisan ("bila waktu habis, transaksi tercatat gagal dan saldo tidak dipotong").
- Pakai kursor yang terlihat jelas dan gerakan pelan. Zoom 110% bisa membantu keterbacaan di video.
- Setelah merekam, kembalikan data dengan **Reset Data Demo**.
