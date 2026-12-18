/**
 * Rupantara — data.js
 * SELURUH DATA DI SINI ADALAH DATA SIMULASI (fiktif) untuk keperluan UAS.
 * Data ini bersifat read-only (seed). Status pembayaran yang berubah setelah transaksi
 * disimpan terpisah di LocalStorage (lihat storage.js), sehingga data seed tidak pernah dimutasi.
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});

  /* ------------------------------------------------------------------ *
   * 1. TAGIHAN (PLN, PDAM, Internet, Seminar/Event)
   * ------------------------------------------------------------------ */
  const billers = {
    pln: {
      id: 'pln',
      name: 'PLN',
      fullName: 'Listrik PLN Pascabayar',
      icon: 'zap',
      idLabel: 'ID Pelanggan',
      placeholder: 'Contoh: 532110984421',
      hint: '12 digit angka, tertera pada rekening listrik.',
      pattern: /^\d{12}$/,
      patternMessage: 'ID Pelanggan PLN harus 12 digit angka.',
      inputMode: 'numeric',
      maxLength: 12,
      nameLabel: 'Nama Pelanggan',
      addressLabel: 'Alamat',
      periodLabel: 'Periode Tagihan',
      customers: [
        {
          id: '532110984421', name: 'Budi Santoso',
          address: 'Jl. Merdeka No. 12, Sumur Bandung, Kota Bandung',
          period: 'Desember 2026', periodKey: '2026-12',
          principal: 268714, penalty: 0, dueDate: '2026-12-20', paid: false,
          extra: [['Tarif/Daya', 'R1 / 1.300 VA'], ['Stand Meter', '04.512 – 04.698'], ['Pemakaian', '186 kWh']],
        },
        {
          id: '532110984438', name: 'Siti Rahmawati',
          address: 'Perum Griya Asri Blok C-7, Cimahi Utara, Kota Cimahi',
          period: 'November 2026', periodKey: '2026-11',
          principal: 450746, penalty: 5000, dueDate: '2026-11-20', paid: false,
          extra: [['Tarif/Daya', 'R1 / 2.200 VA'], ['Stand Meter', '11.020 – 11.332'], ['Pemakaian', '312 kWh']],
        },
        {
          id: '141200556712', name: 'CV Sinar Abadi',
          address: 'Jl. Soekarno-Hatta No. 221, Kota Bandung',
          period: 'Desember 2026', periodKey: '2026-12',
          principal: 1450479, penalty: 0, dueDate: '2026-12-20', paid: false,
          extra: [['Tarif/Daya', 'B1 / 5.500 VA'], ['Stand Meter', '38.410 – 39.414'], ['Pemakaian', '1.004 kWh']],
        },
        {
          id: '141200556729', name: 'Ahmad Fauzi',
          address: 'Jl. Cendana No. 5, Depok, Kabupaten Sleman',
          period: 'Desember 2026', periodKey: '2026-12',
          principal: 202800, penalty: 0, dueDate: '2026-12-20', paid: true,
          extra: [['Tarif/Daya', 'R1 / 900 VA'], ['Stand Meter', '07.301 – 07.451'], ['Pemakaian', '150 kWh']],
        },
        {
          id: '320905117731', name: 'Dewi Lestari',
          address: 'Jl. Kenanga No. 18, Medan Baru, Kota Medan',
          period: 'November 2026', periodKey: '2026-11',
          principal: 98696, penalty: 3000, dueDate: '2026-11-20', paid: false,
          extra: [['Tarif/Daya', 'R1 / 900 VA'], ['Stand Meter', '02.115 – 02.188'], ['Pemakaian', '73 kWh']],
        },
      ],
    },

    pdam: {
      id: 'pdam',
      name: 'PDAM',
      fullName: 'Air PDAM',
      icon: 'droplet',
      idLabel: 'Nomor Sambungan',
      placeholder: 'Contoh: 01023456',
      hint: '8 digit angka, tertera pada rekening air.',
      pattern: /^\d{8}$/,
      patternMessage: 'Nomor sambungan PDAM harus 8 digit angka.',
      inputMode: 'numeric',
      maxLength: 8,
      nameLabel: 'Nama Pelanggan',
      addressLabel: 'Alamat',
      periodLabel: 'Periode Tagihan',
      customers: [
        {
          id: '01023456', name: 'Hendra Wijaya',
          address: 'Jl. Pahlawan No. 3, Semarang Tengah, Kota Semarang',
          period: 'Desember 2026', periodKey: '2026-12',
          principal: 132000, penalty: 0, dueDate: '2026-12-20', paid: false,
          extra: [['Golongan', 'Rumah Tangga R2'], ['Stand Meter', '1.204 – 1.228'], ['Pemakaian', '24 m³']],
        },
        {
          id: '01023471', name: 'Rina Marlina',
          address: 'Jl. Anggrek No. 9, Bogor Tengah, Kota Bogor',
          period: 'November 2026', periodKey: '2026-11',
          principal: 99000, penalty: 10000, dueDate: '2026-11-20', paid: false,
          extra: [['Golongan', 'Rumah Tangga R2'], ['Stand Meter', '0.876 – 0.894'], ['Pemakaian', '18 m³']],
        },
        {
          id: '02087713', name: 'Yusuf Pratama',
          address: 'Jl. Diponegoro No. 40, Tegalsari, Kota Surabaya',
          period: 'Desember 2026', periodKey: '2026-12',
          principal: 186000, penalty: 0, dueDate: '2026-12-20', paid: true,
          extra: [['Golongan', 'Rumah Tangga R3'], ['Stand Meter', '2.310 – 2.341'], ['Pemakaian', '31 m³']],
        },
      ],
    },

    internet: {
      id: 'internet',
      name: 'Internet',
      fullName: 'Internet & TV Kabel',
      icon: 'wifi',
      idLabel: 'Nomor Pelanggan',
      placeholder: 'Contoh: 1220034567',
      hint: '10 digit angka, tertera pada invoice penyedia internet.',
      pattern: /^\d{10}$/,
      patternMessage: 'Nomor pelanggan internet harus 10 digit angka.',
      inputMode: 'numeric',
      maxLength: 10,
      nameLabel: 'Nama Pelanggan',
      addressLabel: 'Alamat Pemasangan',
      periodLabel: 'Periode Layanan',
      customers: [
        {
          id: '1220034567', name: 'Agus Salim',
          address: 'Jl. Gatot Subroto No. 88, Setiabudi, Jakarta Selatan',
          period: 'Desember 2026', periodKey: '2026-12',
          principal: 375000, penalty: 0, dueDate: '2026-12-20', paid: false,
          extra: [['Penyedia (fiktif)', 'NusaNet Fiber'], ['Paket', 'Home 50 Mbps']],
        },
        {
          id: '1220034581', name: 'Maya Putri',
          address: 'Apartemen Kalibata Tower B Lt. 12, Pancoran, Jakarta Selatan',
          period: 'November 2026', periodKey: '2026-11',
          principal: 450000, penalty: 25000, dueDate: '2026-11-20', paid: false,
          extra: [['Penyedia (fiktif)', 'Lintas Home'], ['Paket', 'Home 100 Mbps + TV']],
        },
        {
          id: '1330098712', name: 'Fajar Nugroho',
          address: 'Jl. Veteran No. 21, Lowokwaru, Kota Malang',
          period: 'Desember 2026', periodKey: '2026-12',
          principal: 299000, penalty: 0, dueDate: '2026-12-20', paid: true,
          extra: [['Penyedia (fiktif)', 'Biru Fiber'], ['Paket', 'Home 30 Mbps']],
        },
      ],
    },

    event: {
      id: 'event',
      name: 'Seminar/Event',
      fullName: 'Seminar & Event',
      icon: 'ticket',
      idLabel: 'Kode Registrasi',
      placeholder: 'Contoh: EVT-2026-0101',
      hint: 'Format EVT-TAHUN-NOMOR, dikirim lewat email registrasi.',
      pattern: /^EVT-\d{4}-\d{4}$/,
      patternMessage: 'Kode registrasi harus berformat EVT-2026-0101.',
      inputMode: 'text',
      maxLength: 13,
      nameLabel: 'Nama Peserta',
      addressLabel: 'Instansi',
      periodLabel: 'Tanggal Acara',
      customers: [
        {
          id: 'EVT-2026-0101', name: 'Rizky Ananda Putra',
          address: 'Universitas Nusantara Raya',
          period: 'Sabtu, 10 Januari 2027', periodKey: '2027-01-10',
          principal: 150000, penalty: 0, dueDate: '2027-01-05', paid: false,
          extra: [['Acara', 'Seminar Nasional Teknologi Informasi 2026'], ['Kategori Tiket', 'Mahasiswa'], ['Lokasi', 'Aula Utama Kampus Nusantara']],
        },
        {
          id: 'EVT-2026-0114', name: 'Nadia Kusuma',
          address: 'Studio Kreatif Lentera',
          period: 'Minggu, 20 Desember 2026', periodKey: '2026-12-20',
          principal: 350000, penalty: 25000, dueDate: '2026-12-15', paid: false,
          extra: [['Acara', 'Workshop UI/UX Design Sprint'], ['Kategori Tiket', 'Umum'], ['Lokasi', 'Co-working Space Hub, Yogyakarta'], ['Catatan Denda', 'Biaya registrasi terlambat']],
        },
        {
          id: 'EVT-2026-0127', name: 'Bayu Saputra',
          address: 'UMKM Kopi Seduh Pagi',
          period: 'Kamis, 17 Desember 2026', periodKey: '2026-12-17',
          principal: 75000, penalty: 0, dueDate: '2026-12-14', paid: true,
          extra: [['Acara', 'Webinar Keamanan Siber untuk UMKM'], ['Kategori Tiket', 'Umum'], ['Lokasi', 'Online (Zoom)']],
        },
      ],
    },
  };

  /* ------------------------------------------------------------------ *
   * 2. SPP / UKT MAHASISWA
   * Cicilan dibangkitkan dari spesifikasi ringkas agar nominal & kode konsisten.
   * ------------------------------------------------------------------ */
  const ACADEMIC_YEAR = '2026/2027';
  const DUE_GANJIL = ['2026-08-31', '2026-09-30', '2026-10-31', '2026-11-30'];
  const DUE_GENAP = ['2027-02-28', '2027-03-31', '2027-04-30', '2027-05-31'];

  /** Rincian komponen biaya per cicilan (80/10/10, sisa pembulatan masuk komponen utama). */
  const splitComponents = (amount) => {
    const praktikum = Math.round(amount * 0.1);
    const kemahasiswaan = Math.round(amount * 0.1);
    return [
      ['Biaya Pendidikan (UKT)', amount - praktikum - kemahasiswaan],
      ['Biaya Praktikum & Laboratorium', praktikum],
      ['Biaya Kegiatan Kemahasiswaan', kemahasiswaan],
    ];
  };

  const buildInstallments = (nim, perSemester, amount, paidCount) => {
    const list = [];
    const semesters = [
      { name: 'Ganjil', dues: DUE_GANJIL },
      { name: 'Genap', dues: DUE_GENAP },
    ];
    let seq = 0;
    semesters.forEach((sem) => {
      for (let i = 0; i < perSemester; i += 1) {
        seq += 1;
        const nn = String(seq).padStart(2, '0');
        list.push({
          code: `SPP-${nim}-${nn}`,
          seq,
          label: `Cicilan ${seq}`,
          semester: `Semester ${sem.name} ${ACADEMIC_YEAR}`,
          dueDate: sem.dues[i],
          amount,
          components: splitComponents(amount),
          paid: seq <= paidCount,
        });
      }
    });
    return list;
  };

  const students = [
    {
      nim: '2301010001', name: 'Rizky Ananda Putra',
      program: 'S1 Teknik Informatika', faculty: 'Fakultas Ilmu Komputer',
      cohort: 2023, currentSemester: 7,
      installments: buildInstallments('2301010001', 4, 1800000, 3), // 8 cicilan, 3 lunas
    },
    {
      nim: '2302020015', name: 'Salsabila Azzahra',
      program: 'S1 Sistem Informasi', faculty: 'Fakultas Ilmu Komputer',
      cohort: 2023, currentSemester: 7,
      installments: buildInstallments('2302020015', 3, 2000000, 2), // 6 cicilan, 2 lunas
    },
    {
      nim: '2203030027', name: 'Dimas Prakoso',
      program: 'S1 Manajemen', faculty: 'Fakultas Ekonomi dan Bisnis',
      cohort: 2022, currentSemester: 9,
      installments: buildInstallments('2203030027', 4, 1500000, 4), // 8 cicilan, 4 lunas
    },
    {
      nim: '2101040042', name: 'Aulia Rahman',
      program: 'S1 Akuntansi', faculty: 'Fakultas Ekonomi dan Bisnis',
      cohort: 2021, currentSemester: 11,
      installments: buildInstallments('2101040042', 4, 1250000, 8), // 8 cicilan, semua lunas
    },
  ];

  /* ------------------------------------------------------------------ *
   * 3. PROVIDER SELULER & PREFIX
   * ------------------------------------------------------------------ */
  const providers = [
    { id: 'telkomsel', name: 'Telkomsel', color: '#D7192B', prefixes: ['0811', '0812', '0813', '0821', '0822', '0823', '0851', '0852', '0853'] },
    { id: 'indosat', name: 'Indosat', color: '#C99A00', prefixes: ['0814', '0815', '0816', '0855', '0856', '0857', '0858'] },
    { id: 'xl', name: 'XL', color: '#1160B8', prefixes: ['0817', '0818', '0819', '0859', '0877', '0878'] },
    { id: 'axis', name: 'Axis', color: '#6B2FA0', prefixes: ['0831', '0832', '0833', '0838'] },
    { id: 'tri', name: 'Tri', color: '#B0237A', prefixes: ['0895', '0896', '0897', '0898', '0899'] },
    { id: 'smartfren', name: 'Smartfren', color: '#E0115F', prefixes: ['0881', '0882', '0883', '0884', '0885', '0886', '0887', '0888', '0889'] },
  ];

  /** Peta prefix -> id provider, dibangun sekali. */
  const prefixMap = providers.reduce((map, p) => {
    p.prefixes.forEach((prefix) => { map[prefix] = p.id; });
    return map;
  }, {});

  const pulsaNominals = [
    { nominal: 5000, price: 6500 },
    { nominal: 10000, price: 11500 },
    { nominal: 15000, price: 16000 },
    { nominal: 20000, price: 21000 },
    { nominal: 25000, price: 26000 },
    { nominal: 50000, price: 50500 },
    { nominal: 100000, price: 99500 },
    { nominal: 150000, price: 148500 },
    { nominal: 200000, price: 197000 },
  ];

  /** Paket dasar; harga disesuaikan per provider dengan faktor agar terlihat realistis. */
  const BASE_PACKAGES = [
    { code: 'D1', name: 'Harian 2 GB', quota: '2 GB', validity: '1 hari', price: 10000, note: 'Kuota utama 24 jam' },
    { code: 'W7', name: 'Mingguan 7 GB', quota: '7 GB', validity: '7 hari', price: 28000, note: 'Termasuk 1 GB aplikasi chat' },
    { code: 'M15', name: 'Bulanan 15 GB', quota: '15 GB', validity: '30 hari', price: 65000, note: 'Kuota utama + 2 GB lokal' },
    { code: 'M35', name: 'Bulanan 35 GB', quota: '35 GB', validity: '30 hari', price: 110000, note: 'Termasuk 5 GB malam' },
    { code: 'M75', name: 'Jumbo 75 GB', quota: '75 GB', validity: '30 hari', price: 175000, note: 'Kuota besar untuk kerja & kuliah' },
  ];
  const PRICE_FACTOR = { telkomsel: 1.12, indosat: 1.0, xl: 1.02, axis: 0.92, tri: 0.9, smartfren: 0.95 };

  const dataPackages = providers.reduce((acc, p) => {
    acc[p.id] = BASE_PACKAGES.map((pkg) => ({
      ...pkg,
      id: `${p.id}-${pkg.code}`,
      price: Math.round((pkg.price * PRICE_FACTOR[p.id]) / 500) * 500,
    }));
    return acc;
  }, {});

  /* ------------------------------------------------------------------ *
   * 4. METODE PEMBAYARAN, PROMO, ISI SALDO
   * ------------------------------------------------------------------ */
  const paymentMethods = [
    {
      id: 'va', name: 'Virtual Account', icon: 'bank', fee: 2500, expiresInSec: 10 * 60,
      desc: 'Transfer via ATM, m-banking, atau internet banking.',
      banks: [
        { id: 'bca', name: 'BCA', prefix: '39358' },
        { id: 'bni', name: 'BNI', prefix: '8277' },
        { id: 'bri', name: 'BRI', prefix: '26215' },
        { id: 'mandiri', name: 'Mandiri', prefix: '89608' },
      ],
    },
    {
      id: 'qris', name: 'QRIS', icon: 'qr', fee: 1000, expiresInSec: 5 * 60,
      desc: 'Pindai kode QR dengan e-wallet atau m-banking apa pun.',
    },
    {
      id: 'teller', name: 'Teller / Kasir', icon: 'store', fee: 3500, expiresInSec: 30 * 60,
      desc: 'Tunjukkan kode bayar di teller bank atau kasir gerai mitra.',
    },
  ];

  /** Promo menyorot fitur yang benar-benar ada — tidak menjanjikan diskon fiktif. */
  const promos = [
    {
      id: 'qris', tag: 'Hemat biaya', title: 'Bayar pakai QRIS, biaya admin cuma Rp 1.000',
      desc: 'Biaya termurah dibanding Virtual Account dan Teller. Berlaku untuk semua layanan.',
      cta: 'Bayar tagihan PLN', route: '#/tagihan/pln', icon: 'qr', tone: 'teal',
    },
    {
      id: 'spp', tag: 'Fitur baru', title: 'Lunasi beberapa cicilan SPP sekaligus',
      desc: 'Centang cicilan yang ingin dibayar, total dihitung otomatis dalam satu transaksi.',
      cta: 'Bayar SPP', route: '#/spp', icon: 'graduation', tone: 'ink',
    },
    {
      id: 'pulsa', tag: 'Otomatis', title: 'Provider terdeteksi dari nomor HP',
      desc: 'Ketik nomor, Rupantara langsung mengenali Telkomsel, XL, Indosat, Tri, Smartfren, atau Axis.',
      cta: 'Isi pulsa', route: '#/pulsa', icon: 'smartphone', tone: 'amber',
    },
  ];

  const topupPresets = [50000, 100000, 250000, 500000, 1000000];

  /** Bekukan seluruh data seed agar tidak termutasi tanpa sengaja. */
  const deepFreeze = (obj) => {
    Object.values(obj).forEach((v) => {
      if (v && typeof v === 'object' && !(v instanceof RegExp) && !Object.isFrozen(v)) deepFreeze(v);
    });
    return Object.freeze(obj);
  };

  R.data = deepFreeze({
    APP_NAME: 'Rupantara',
    TAGLINE: 'Satu Platform, Semua Pembayaran.',
    INITIAL_BALANCE: 5000000,
    MAX_BALANCE: 50000000,
    TOPUP_MIN: 10000,
    TOPUP_MAX: 10000000,
    billers,
    billerOrder: ['pln', 'pdam', 'internet', 'event'],
    students,
    providers,
    prefixMap,
    pulsaNominals,
    dataPackages,
    paymentMethods,
    promos,
    topupPresets,
    /** Label & ikon kategori transaksi (dipakai riwayat, struk, dashboard). */
    categories: {
      pln: { label: 'PLN', icon: 'zap' },
      pdam: { label: 'PDAM', icon: 'droplet' },
      internet: { label: 'Internet', icon: 'wifi' },
      event: { label: 'Seminar/Event', icon: 'ticket' },
      spp: { label: 'SPP', icon: 'graduation' },
      pulsa: { label: 'Pulsa', icon: 'smartphone' },
      paket: { label: 'Paket Data', icon: 'signal' },
      topup: { label: 'Isi Saldo', icon: 'wallet' },
    },
  });
})();
