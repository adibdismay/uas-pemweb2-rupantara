/**
 * Rupantara — tests/e2e.js
 * Uji end-to-end yang MENGENDALIKAN UI asli (isi input, klik tombol, konfirmasi modal).
 * Dimuat otomatis hanya saat index.html dibuka dengan ?test=1|2|3|demo (lihat app.js).
 *
 *   Suite 1: navigasi, validasi, semua alur pembayaran, SPP multi-cicilan, saldo kurang,
 *            isi saldo, kedaluwarsa (gagal), pulsa/paket, riwayat (filter/cari/hapus), tema.
 *   Suite 2: dijalankan SETELAH browser ditutup & dibuka lagi -> data tetap tersimpan,
 *            hapus semua riwayat, reset demo, lalu sengaja merusak LocalStorage.
 *   Suite 3: aplikasi pulih dari LocalStorage yang korup.
 *   Suite demo: mengikuti persis naskah docs/PANDUAN_VIDEO_DEMO.md dan memeriksa saldo tiap adegan
 *            (jalankan dengan profil browser terpisah).
 *
 * Hasil ditulis ke <pre id="test-output"> (JSON) dan document.title = "TEST-DONE".
 */
(async () => {
  'use strict';
  const R = window.Rupantara;
  const suite = new URLSearchParams(window.location.search).get('test');
  const results = [];
  const errors = [];
  const origError = console.error;
  console.error = (...args) => { errors.push(args.map(String).join(' ')); origError(...args); };
  window.addEventListener('error', (e) => errors.push(`onerror: ${e.message}`));

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const ok = (name, cond, detail = '') => results.push({ name, pass: Boolean(cond), detail: String(detail) });
  const eq = (name, actual, expected) => ok(name, actual === expected, `actual=${actual} expected=${expected}`);
  const waitFor = async (fn, label = '', timeout = 9000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      try { const v = fn(); if (v) return v; } catch (_) { /* tunggu */ }
      await sleep(50);
    }
    throw new Error(`Timeout menunggu: ${label}`);
  };
  const go = async (hash) => {
    if (window.location.hash === hash) R.App.route(); else window.location.hash = hash;
    await sleep(200);
  };
  const type = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
  const topModal = () => { const m = $$('#modal-root .modal-overlay:not(.is-leaving) .modal'); return m[m.length - 1] || null; };
  const modalTitle = () => topModal()?.querySelector('.modal__title')?.textContent.trim() || '';
  const clickModal = (sel) => { const b = topModal()?.querySelector(sel); if (!b) throw new Error(`Tombol modal tidak ada: ${sel}`); b.click(); };
  const balance = () => R.Storage.getBalance();
  const test = async (name, fn) => {
    try { await fn(); } catch (e) { results.push({ name, pass: false, detail: `EXCEPTION: ${e.message}` }); }
    R.UI.closeAllModals();
    await sleep(300);
  };

  /** Jalankan alur checkout lengkap pada modal yang sudah terbuka (konfirmasi -> instruksi -> bayar). */
  const completeCheckout = async () => {
    await waitFor(() => modalTitle() === 'Konfirmasi Pembayaran', 'modal konfirmasi');
    clickModal('[data-action="confirm"]');
    await waitFor(() => modalTitle().startsWith('Bayar dengan'), 'modal instruksi');
    const ref = topModal().querySelector('[data-ref]')?.textContent.replace(/\s/g, '') || null;
    const hasQr = Boolean(topModal().querySelector('[data-qr] img, [data-qr] canvas'));
    clickModal('[data-action="paid"]');
    await waitFor(() => modalTitle() === 'Pembayaran Berhasil', 'modal berhasil', 12000);
    const receiptId = topModal().querySelector('.receipt__row.is-mono dd')?.textContent.trim();
    return { ref, hasQr, receiptId };
  };

  const checkBill = async (billerId, id) => {
    await go(`#/tagihan/${billerId}`);
    type($('#bill-id'), id);
    $('#bill-form').requestSubmit();
    return waitFor(() => $('[data-pay-form]') || $('#bill-result .state--error') || $('#bill-result .alert--success') || $('.field.has-error'), `hasil cek ${id}`);
  };

  const finish = () => {
    const passed = results.filter((r) => r.pass).length;
    const out = document.createElement('pre');
    out.id = 'test-output';
    out.textContent = JSON.stringify({ suite, passed, failed: results.length - passed, total: results.length, results, consoleErrors: errors }, null, 1);
    document.body.appendChild(out);
    document.title = 'TEST-DONE';
  };

  await waitFor(() => R && R.App && $('.view-page'), 'aplikasi siap');
  await sleep(300);

  /* ---------- Mode tangkapan layar (untuk README), tanpa output tes ---------- */
  if (suite && suite.startsWith('shot-')) {
    const dark = suite.endsWith('-dark');
    // Pastikan tema sesuai mode (tombol toggle membalik tema yang tersimpan)
    if ((document.documentElement.dataset.theme === 'dark') !== dark) $('#theme-toggle').click();
    const name = suite.replace(/^shot-/, '').replace(/-dark$/, '');
    if (name === 'bill' || name === 'checkout' || name === 'qris') {
      await go('#/tagihan/pln?id=532110984438');
      await waitFor(() => $('[data-pay-form]'), 'bill');
      $('input[name="bill-method"][value="qris"]').click();
      if (name !== 'bill') {
        $('[data-pay-form]').requestSubmit();
        await waitFor(() => modalTitle() === 'Konfirmasi Pembayaran', 'konfirmasi');
        if (name === 'qris') clickModal('[data-action="confirm"]');
      }
    } else if (name === 'spp') {
      await go('#/spp?nim=2203030027');
      await waitFor(() => $('input[data-inst]'), 'spp');
      $('input[data-inst="SPP-2203030027-06"]').click();
      $('input[name="spp-method"][value="va"]').click();
      $('input[name="spp-method-bank"][value="bni"]').click();
    } else if (name === 'pulsa') {
      await go('#/pulsa/data?phone=081234567890');
      await waitFor(() => $$('.package-card').length, 'paket');
      $$('input[name="product"]')[2].click();
      $('input[name="pulsa-method"][value="qris"]').click();
    } else if (name === 'print') {
      // Simulasikan tampilan cetak: isi #print-area tanpa membuka dialog print
      window.print = () => {};
      R.Receipt.print(R.Storage.getTransactions()[0]);
    } else if (name === 'receipt') {
      await go('#/riwayat');
      const tx = R.Storage.getTransactions().find((t) => t.category === 'spp') || R.Storage.getTransactions()[0];
      if (tx) R.Receipt.show(tx);
    } else if (name === 'history') {
      await go('#/riwayat');
    } else if (name === 'guide') {
      await go('#/panduan');
    } else if (name === 'notfound') {
      await go('#/pln?id=999999999999');
    } else if (name === 'billnotfound') {
      await go('#/tagihan/pln?id=999999999999');
    } else if (name === 'drawer') {
      $('#menu-toggle').click();
    }
    window.scrollTo(0, 0);
    return;
  }

  /* ================================================================ */
  if (suite === '1') {
    // Mulai dari kondisi bersih
    R.Storage.reset();
    await sleep(300);
    eq('Saldo awal simulasi', balance(), 5000000);

    await test('Navigasi SPA seluruh halaman tanpa reload', async () => {
      const marker = Math.random();
      window.__noReload = marker;
      const pages = [
        ['#/beranda', 'Beranda'], ['#/tagihan/pln', 'Pembayaran Tagihan'], ['#/tagihan/pdam', 'Pembayaran Tagihan'],
        ['#/tagihan/internet', 'Pembayaran Tagihan'], ['#/tagihan/event', 'Pembayaran Tagihan'], ['#/spp', 'Pembayaran SPP'],
        ['#/pulsa', 'Pulsa & Data'], ['#/pulsa/data', 'Pulsa & Data'], ['#/riwayat', 'Riwayat Transaksi'], ['#/panduan', 'Data Simulasi'],
      ];
      for (const [hash, expected] of pages) {
        await go(hash);
        const title = $('.page-head__title')?.textContent || '';
        ok(`Rute ${hash} tampil`, title.length > 0 && document.title.includes(expected === 'Pulsa & Data' ? 'Pulsa & Paket Data' : expected), `title="${document.title}"`);
      }
      await go('#/tidak-ada');
      ok('Rute tidak dikenal menampilkan 404', $('.view-page .state--error') && /tidak ditemukan/i.test($('.view-page').textContent));
      await go('#/tagihan/xyz');
      ok('Jenis tagihan tidak dikenal menampilkan 404', /tidak ditemukan/i.test($('.view-page').textContent));
      await go('#/beranda');
      ok('Navigasi tidak me-reload halaman', window.__noReload === marker);
      ok('Menu aktif ditandai aria-current', $('.sidebar [data-nav="beranda"]').getAttribute('aria-current') === 'page');
    });

    await test('Validasi (unit)', async () => {
      const V = R.Validation;
      ok('HP valid 081234567890', V.phone('081234567890').valid);
      ok('HP +6281234567890 dinormalisasi', V.phone('+6281234567890').value === '081234567890');
      ok('HP tidak diawali 08 ditolak', !V.phone('0712345678').valid && /08/.test(V.phone('0712345678').message));
      ok('HP 9 digit ditolak', !V.phone('081234567').valid);
      ok('HP 14 digit ditolak', !V.phone('08123456789012').valid);
      ok('HP huruf ditolak', !V.phone('0812abc45678').valid);
      ok('HP kosong ditolak', !V.phone('').valid);
      const prov = { '0812': 'telkomsel', '0817': 'xl', '0856': 'indosat', '0896': 'tri', '0881': 'smartfren', '0838': 'axis' };
      Object.entries(prov).forEach(([p, id]) => eq(`Deteksi prefix ${p}`, V.detectProvider(`${p}12345678`)?.id, id));
      ok('Prefix tak dikenal -> null', V.detectProvider('080012345678') === null);
      ok('ID PLN 11 digit ditolak', !V.customerId('pln', '53211098442').valid);
      ok('ID PLN huruf ditolak', !V.customerId('pln', '53211098442a').valid);
      ok('ID PLN dengan spasi dinormalisasi', V.customerId('pln', '5321 1098 4421').value === '532110984421');
      ok('Kode event huruf kecil dinormalisasi', V.customerId('event', 'evt-2026-0101').value === 'EVT-2026-0101');
      ok('NIM 9 digit ditolak', !V.nim('230101000').valid);
      ok('Metode kosong ditolak', !V.paymentMethod('', '').valid);
      ok('VA tanpa bank ditolak', !V.paymentMethod('va', '').valid);
      ok('Top up < minimum ditolak', !V.topupAmount('5000').valid);
      ok('Top up > maksimum ditolak', !V.topupAmount('20000000').valid);
    });

    await test('Data simulasi konsisten', async () => {
      const d = R.data;
      ok('PLN >= 5 pelanggan', d.billers.pln.customers.length >= 5);
      ok('PDAM >= 3 pelanggan', d.billers.pdam.customers.length >= 3);
      ok('Internet >= 3 pelanggan', d.billers.internet.customers.length >= 3);
      ok('>= 3 mahasiswa', d.students.length >= 3);
      ok('Tiap NIM 6-8 cicilan', d.students.every((s) => s.installments.length >= 6 && s.installments.length <= 8));
      ok('Komponen biaya = nominal cicilan', d.students.every((s) => s.installments.every((i) => i.components.reduce((a, [, v]) => a + v, 0) === i.amount)));
      ok('Kode cicilan unik', new Set(d.students.flatMap((s) => s.installments.map((i) => i.code))).size === d.students.reduce((a, s) => a + s.installments.length, 0));
      ok('6 provider', d.providers.length === 6);
      ok('Data seed dibekukan (immutable)', Object.isFrozen(d.billers.pln.customers[0]));
    });

    await test('Status terlambat tagihan dihitung dari tanggal jatuh tempo', async () => {
      const B = R.Billing;
      const budi = B.find('pln', '532110984421'); // jatuh tempo 2026-12-20, belum lunas
      const siti = B.find('pln', '532110984438'); // jatuh tempo 2026-11-20, belum lunas
      const fauzi = B.find('pln', '141200556729'); // lunas di data awal
      eq('Hari jatuh tempo belum terlambat', B.status('pln', budi, new Date('2026-12-20T12:00:00')), 'unpaid');
      eq('Sehari setelah jatuh tempo -> terlambat', B.status('pln', budi, new Date('2026-12-21T00:00:01')), 'overdue');
      eq('Sebelum jatuh tempo tidak terlambat', B.status('pln', siti, new Date('2026-11-01T08:00:00')), 'unpaid');
      eq('Tagihan lunas tidak pernah terlambat', B.status('pln', fauzi, new Date('2027-06-01T08:00:00')), 'paid');
      ok('Konsisten dengan aturan SPP (helper sama)', R.utils.isPastDue('2026-11-20', new Date('2026-11-21T00:00:01')) && !R.utils.isPastDue('2026-11-20', new Date('2026-11-20T23:00:00')));
      await checkBill('pln', '532110984438');
      ok('Tagihan lewat tempo tampil "Terlambat" + denda', /Terlambat/.test($('#bill-result .bill-head').textContent) && /denda Rp 5\.000/.test($('#bill-result').textContent));
    });

    await test('Tagihan: format ID salah', async () => {
      await checkBill('pln', '123');
      ok('Pesan error format tampil', /12 digit/.test($('#bill-id-error').textContent) && !$('#bill-id-error').hidden);
    });

    await test('Tagihan: nomor pelanggan tidak ditemukan', async () => {
      await checkBill('pln', '999999999999');
      ok('State "tidak ditemukan" tampil', /tidak ditemukan/i.test($('#bill-result').textContent));
      ok('Tidak ada form bayar', !$('[data-pay-form]'));
    });

    await test('Tagihan: sudah lunas tidak bisa dibayar', async () => {
      await checkBill('pln', '141200556729');
      ok('Status lunas tampil', /sudah lunas/i.test($('#bill-result').textContent));
      ok('Form bayar tidak tersedia', !$('[data-pay-form]'));
    });

    await test('Tagihan: bayar tanpa metode ditolak', async () => {
      await checkBill('pln', '532110984421');
      $('[data-pay-form]').requestSubmit();
      await sleep(200);
      ok('Pesan metode belum dipilih', /metode pembayaran/i.test($('#bill-method-error').textContent) && !$('#bill-method-error').hidden);
      ok('Modal pembayaran tidak terbuka', !topModal());
    });

    let txA = null;
    await test('Tagihan PLN: bayar QRIS berhasil', async () => {
      const before = balance();
      await checkBill('pln', '532110984421');
      ok('Detail tagihan: nama, alamat, periode, pokok, denda, jatuh tempo', ['Budi Santoso', 'Jl. Merdeka', 'Desember 2026', 'Rp 268.714', 'Denda', 'Jatuh Tempo'].every((s) => $('#bill-result').textContent.includes(s)));
      $('input[name="bill-method"][value="qris"]').click();
      eq('Total diperbarui dengan biaya admin QRIS', $('[data-pay-total]').textContent, 'Rp 269.714');
      $('[data-pay-form]').requestSubmit();
      const { hasQr, receiptId } = await completeCheckout();
      ok('Kode QR tampil', hasQr);
      txA = receiptId;
      eq('Saldo terpotong 269.714', before - balance(), 269714);
      const tx = R.Storage.getTransaction(receiptId);
      ok('Transaksi tersimpan berstatus success', tx && tx.status === 'success' && tx.total === 269714);
      ok('Struk menampilkan pelanggan & total', /Budi Santoso/.test(topModal().textContent) && /Rp 269\.714/.test(topModal().textContent));
      clickModal('[data-action="close"]');
      await sleep(300);
      ok('Halaman berubah ke status lunas setelah bayar', /sudah lunas/i.test($('#bill-result').textContent));
    });

    await test('Tagihan: pembayaran ganda dicegah', async () => {
      const c = R.Billing.find('pln', '532110984421');
      const res = R.Storage.recordPayment({ tx: { id: 'X-DUP', checkoutId: 'CO-DUP', category: 'pln', createdAt: new Date().toISOString(), total: 1000, amount: 1000, fee: 0 }, billKeys: [R.Billing.key('pln', c)] });
      ok('Storage menolak bayar ulang tagihan lunas', !res.ok && /lunas/i.test(res.error), res.error);
      const txs = R.Storage.getTransactions();
      const dupCheckout = R.Storage.recordPayment({ tx: { ...txs[0], id: 'X-2' } });
      ok('checkoutId sama ditolak (anti klik ganda)', !dupCheckout.ok, dupCheckout.error);
      await checkBill('pln', '532110984421');
      ok('Cek ulang ID menampilkan lunas', /sudah lunas/i.test($('#bill-result').textContent) && !$('[data-pay-form]'));
      eq('Tagihan yang sudah dibayar tetap lunas meski lewat jatuh tempo', R.Billing.status('pln', c, new Date('2027-06-01T08:00:00')), 'paid');
    });

    await test('Tagihan PDAM: VA wajib pilih bank, lalu berhasil', async () => {
      const before = balance();
      await checkBill('pdam', '01023471');
      ok('Denda tampil', /Rp 10\.000/.test($('#bill-result').textContent));
      $('input[name="bill-method"][value="va"]').click();
      $('[data-pay-form]').requestSubmit();
      await sleep(200);
      ok('Error bank VA belum dipilih', /bank/i.test($('#bill-method-bank-error').textContent) && !topModal());
      $('input[name="bill-method-bank"][value="bni"]').click();
      $('[data-pay-form]').requestSubmit();
      const { ref } = await completeCheckout();
      ok('Nomor VA BNI 16 digit berawalan 8277', /^8277\d{12}$/.test(ref), ref);
      eq('Saldo terpotong 111.500 (pokok+denda+admin VA)', before - balance(), 111500);
    });

    await test('Tagihan Internet: Teller kedaluwarsa -> transaksi gagal', async () => {
      const before = balance();
      await checkBill('internet', '1220034567');
      $('input[name="bill-method"][value="teller"]').click();
      $('[data-pay-form]').requestSubmit();
      await waitFor(() => modalTitle() === 'Konfirmasi Pembayaran', 'konfirmasi');
      clickModal('[data-action="confirm"]');
      await waitFor(() => modalTitle().startsWith('Bayar dengan'), 'instruksi');
      ok('Kode bayar teller 14 digit', /^\d{14}$/.test(topModal().querySelector('[data-ref]').textContent.replace(/\s/g, '')));
      R.Checkout.active.forceExpire();
      await waitFor(() => modalTitle() === 'Pembayaran Gagal', 'gagal');
      eq('Saldo tidak terpotong', balance(), before);
      ok('Transaksi gagal tercatat', R.Storage.getTransactions()[0].status === 'failed');
      ok('Tagihan tetap belum lunas', !R.Billing.isPaid('internet', R.Billing.find('internet', '1220034567')));
    });

    await test('Tagihan Event: kode huruf kecil, bayar Teller berhasil', async () => {
      const before = balance();
      await checkBill('event', 'evt-2026-0101');
      ok('Input dinormalisasi ke huruf besar', $('#bill-id').value === 'EVT-2026-0101');
      $('input[name="bill-method"][value="teller"]').click();
      $('[data-pay-form]').requestSubmit();
      await completeCheckout();
      eq('Saldo terpotong 153.500', before - balance(), 153500);
    });

    await test('Batal pembayaran tidak mencatat transaksi', async () => {
      const count = R.Storage.getTransactions().length;
      await checkBill('pln', '320905117731');
      $('input[name="bill-method"][value="qris"]').click();
      $('[data-pay-form]').requestSubmit();
      await waitFor(() => modalTitle() === 'Konfirmasi Pembayaran', 'konfirmasi');
      clickModal('[data-action="confirm"]');
      await waitFor(() => modalTitle().startsWith('Bayar dengan'), 'instruksi');
      clickModal('[data-action="cancel"]');
      await waitFor(() => modalTitle() === 'Batalkan pembayaran?', 'konfirmasi batal');
      clickModal('[data-action="ok"]');
      await sleep(500);
      ok('Modal tertutup', !topModal());
      eq('Jumlah transaksi tidak berubah', R.Storage.getTransactions().length, count);
    });

    await test('SPP: NIM salah format & tidak terdaftar', async () => {
      await go('#/spp');
      type($('#spp-nim'), '123');
      $('#spp-form').requestSubmit();
      await sleep(150);
      ok('Error format NIM', /10 digit/.test($('#spp-nim-error').textContent));
      type($('#spp-nim'), '1234567890');
      $('#spp-form').requestSubmit();
      await waitFor(() => /tidak terdaftar/i.test($('#spp-result').textContent), 'NIM tidak terdaftar');
      ok('State NIM tidak terdaftar', true);
    });

    await test('SPP: mahasiswa lunas semua & detail cicilan & Esc menutup modal', async () => {
      await go('#/spp?nim=2101040042');
      await waitFor(() => /Semua cicilan sudah lunas/.test($('#spp-result').textContent), 'state lunas semua');
      ok('State sukses untuk NIM lunas semua', true);
      ok('Tidak ada checkbox aktif', $$('#spp-result input[data-inst]:not(:disabled)').length === 0);
      ok('Tidak ada form pembayaran', !$('#spp-result [data-pay-form], #spp-result .method-list'));
      $('#spp-result [data-detail]').click();
      await waitFor(() => modalTitle() === 'Detail Kode Tagihan', 'modal detail cicilan');
      ok('Modal detail berisi kode tagihan', /SPP-2101040042-01/.test(topModal().textContent), topModal().textContent.slice(0, 120));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await sleep(400);
      eq('Esc menutup modal', R.UI.modalCount, 0);
    });

    await test('SPP: bayar beberapa cicilan sekaligus', async () => {
      const before = balance();
      await go('#/spp?nim=2302020015');
      await waitFor(() => $('input[data-inst]'), 'tabel cicilan');
      const boxes = $$('input[data-inst]');
      eq('Jumlah cicilan mahasiswa', boxes.length, 6);
      ok('Cicilan lunas terkunci (disabled)', boxes.slice(0, 2).every((b) => b.disabled));
      $('[data-pay-form]').requestSubmit();
      await sleep(150);
      ok('Tanpa cicilan dipilih -> ditolak', !topModal());
      $('input[data-inst="SPP-2302020015-04"]').click();
      ok('Pilih cicilan 4 otomatis memilih cicilan 3', $('input[data-inst="SPP-2302020015-03"]').checked);
      eq('Subtotal 2 cicilan', $('[data-subtotal]').textContent, 'Rp 4.000.000');
      $('input[name="spp-method"][value="qris"]').click();
      eq('Total + admin', $('[data-pay-total]').textContent, 'Rp 4.001.000');
      $('[data-pay-form]').requestSubmit();
      await completeCheckout();
      eq('Saldo terpotong 4.001.000', before - balance(), 4001000);
      clickModal('[data-action="close"]');
      await sleep(300);
      ok('Cicilan 3 & 4 kini terkunci', $('input[data-inst="SPP-2302020015-03"]').disabled && $('input[data-inst="SPP-2302020015-04"]').disabled);
      const re = R.Storage.recordPayment({ tx: { id: 'X', category: 'spp', createdAt: new Date().toISOString(), total: 1, amount: 1, fee: 0 }, installmentCodes: ['SPP-2302020015-03'] });
      ok('Storage menolak bayar ulang cicilan lunas', !re.ok);
      $('[data-detail="SPP-2302020015-03"]').click();
      await waitFor(() => modalTitle() === 'Detail Kode Tagihan', 'detail kode');
      ok('Detail kode tagihan memuat komponen biaya', /Biaya Pendidikan/.test(topModal().textContent) && /Rp 2\.000\.000/.test(topModal().textContent));
    });

    await test('SPP: saldo kurang -> isi saldo -> bayar 5 cicilan', async () => {
      await go('#/spp?nim=2301010001');
      await waitFor(() => $('[data-check-all]'), 'tabel');
      $('[data-check-all]').click();
      eq('Pilih semua = 5 cicilan belum lunas', $$('input[data-inst]:checked').length, 5);
      eq('Subtotal 5 cicilan', $('[data-subtotal]').textContent, 'Rp 9.000.000');
      $('input[name="spp-method"][value="va"]').click();
      $('input[name="spp-method-bank"][value="mandiri"]').click();
      $('[data-pay-form]').requestSubmit();
      await waitFor(() => modalTitle() === 'Konfirmasi Pembayaran', 'konfirmasi');
      ok('Peringatan saldo tidak mencukupi', /Saldo tidak mencukupi/.test(topModal().textContent));
      ok('Tombol konfirmasi diganti Isi Saldo', !topModal().querySelector('[data-action="confirm"]') && topModal().querySelector('[data-action="topup"]'));
      clickModal('[data-action="topup"]');
      await waitFor(() => modalTitle() === 'Isi Saldo Simulasi', 'modal topup');
      type($('#topup-amount'), '5000');
      clickModal('[data-action="submit"]');
      await sleep(150);
      ok('Top up di bawah minimum ditolak', /Minimal/.test(topModal().textContent));
      type($('#topup-amount'), '10000000');
      const beforeTop = balance();
      clickModal('[data-action="submit"]');
      await waitFor(() => modalTitle() === 'Konfirmasi Pembayaran' && topModal().querySelector('[data-action="confirm"]'), 'kembali ke konfirmasi');
      eq('Saldo bertambah 10.000.000', balance() - beforeTop, 10000000);
      const before = balance();
      await completeCheckout();
      eq('Saldo terpotong 9.002.500', before - balance(), 9002500);
      ok('Semua cicilan mahasiswa lunas', R.Spp.unpaid(R.Spp.findStudent('2301010001')).length === 0);
    });

    await test('Pulsa: validasi nomor & deteksi provider', async () => {
      await go('#/pulsa');
      const phone = $('#phone');
      const cases = [['081234567890', 'Telkomsel'], ['081712345678', 'XL'], ['085612345678', 'Indosat'], ['089612345678', 'Tri'], ['088112345678', 'Smartfren'], ['083812345678', 'Axis']];
      cases.forEach(([n, name]) => { type(phone, n); eq(`Badge provider ${n}`, $('#phone-provider').textContent, name); });
      type(phone, '0712345678');
      $('input[name="product"][value="50000"]').click();
      $('input[name="pulsa-method"][value="qris"]').click();
      $('#pulsa-pay').requestSubmit();
      await sleep(150);
      ok('Nomor tidak diawali 08 ditolak', /08/.test($('#phone-error').textContent) && !topModal());
      type(phone, '0812345');
      $('#pulsa-pay').requestSubmit();
      await sleep(150);
      ok('Nomor terlalu pendek ditolak', /pendek/.test($('#phone-error').textContent) && !topModal());
      type(phone, '+62 812-3456-7890');
      eq('Format +62 diubah ke 08', phone.value, '081234567890');
    });

    await test('Pulsa: tanpa produk ditolak, lalu beli berhasil', async () => {
      await go('#/pulsa?phone=081234567890');
      $('input[name="pulsa-method"][value="qris"]').click();
      $('#pulsa-pay').requestSubmit();
      await sleep(150);
      ok('Produk belum dipilih ditolak', /nominal/i.test($('#product-error').textContent) && !topModal());
      $('input[name="product"][value="50000"]').click();
      ok('Preview menampilkan produk', /Pulsa 50\.000/.test($('#preview').textContent) && /Telkomsel/.test($('#preview').textContent));
      const before = balance();
      $('#pulsa-pay').requestSubmit();
      await completeCheckout();
      eq('Saldo terpotong 51.500', before - balance(), 51500);
      eq('Kategori transaksi pulsa', R.Storage.getTransactions()[0].category, 'pulsa');
    });

    await test('Paket data: paket sesuai provider, beli VA BCA', async () => {
      await go('#/pulsa/data?phone=081712345678');
      await waitFor(() => $$('.package-card').length, 'daftar paket');
      eq('5 paket XL tampil', $$('.package-card').length, 5);
      ok('Paket milik XL', $('input[name="product"]').value.startsWith('xl-'));
      $('input[name="product"]').click();
      $('input[name="pulsa-method"][value="va"]').click();
      $('input[name="pulsa-method-bank"][value="bca"]').click();
      const before = balance();
      $('#pulsa-pay').requestSubmit();
      const { ref } = await completeCheckout();
      ok('VA BCA berawalan 39358', /^39358/.test(ref), ref);
      eq('Saldo terpotong 12.500', before - balance(), 12500);
      eq('Kategori transaksi paket', R.Storage.getTransactions()[0].category, 'paket');
    });

    await test('Riwayat: daftar, filter, cari, detail, hapus', async () => {
      await go('#/riwayat');
      await waitFor(() => $$('#tx-list tbody tr').length, 'baris riwayat');
      const total = R.Storage.getTransactions().length;
      eq('Total transaksi (7 pembayaran berhasil + 1 gagal + 1 top up)', total, 9);
      eq('Semua baris tampil', $$('#tx-list tbody tr').length, total);
      const cat = $('#tx-category');
      cat.value = 'pln'; cat.dispatchEvent(new Event('change'));
      eq('Filter kategori PLN', $$('#tx-list tbody tr').length, 1);
      cat.value = 'all'; cat.dispatchEvent(new Event('change'));
      $('[data-status="failed"]').click();
      eq('Filter status gagal', $$('#tx-list tbody tr').length, 1);
      $('[data-status="all"]').click();
      const search = $('#tx-search');
      type(search, txA);
      await sleep(400);
      eq('Pencarian ID transaksi', $$('#tx-list tbody tr').length, 1);
      type(search, 'tidak-ada-yang-cocok');
      await sleep(400);
      ok('Empty state hasil filter', /Tidak ada transaksi yang cocok/.test($('#tx-list').textContent));
      $('#tx-list [data-reset-filter]').click();
      await sleep(200);
      eq('Reset filter', $$('#tx-list tbody tr').length, total);
      $(`#tx-list tr[data-id="${txA}"] [data-act="detail"]`).click();
      await waitFor(() => modalTitle() === 'Bukti Transaksi', 'detail');
      ok('Detail menampilkan struk transaksi', topModal().textContent.includes(txA));
      R.UI.closeAllModals();
      await sleep(300);
      const failed = R.Storage.getTransactions().find((t) => t.status === 'failed');
      $(`#tx-list tr[data-id="${failed.id}"] [data-act="delete"]`).click();
      await waitFor(() => modalTitle() === 'Hapus transaksi ini?', 'konfirmasi hapus');
      clickModal('[data-action="cancel"]');
      await sleep(300);
      eq('Batal hapus: data tetap', R.Storage.getTransactions().length, total);
      $(`#tx-list tr[data-id="${failed.id}"] [data-act="delete"]`).click();
      await waitFor(() => modalTitle() === 'Hapus transaksi ini?', 'konfirmasi hapus');
      clickModal('[data-action="ok"]');
      await sleep(400);
      eq('Hapus satu transaksi', R.Storage.getTransactions().length, total - 1);
      eq('Baris tabel ikut berkurang', $$('#tx-list tbody tr').length, total - 1);
    });

    await test('Struk: render & cetak tersedia', async () => {
      const tx = R.Storage.getTransaction(txA);
      const html = R.Receipt.render(tx);
      ok('Struk berisi ID, metode, total, label simulasi', html.includes(txA) && html.includes('QRIS') && html.includes('Rp 269.714') && html.includes('SIMULASI'));
      ok('Fungsi cetak tersedia', typeof R.Receipt.print === 'function' && $('#print-area'));
    });

    await test('Dashboard: ringkasan sesuai data', async () => {
      await go('#/beranda');
      const kpi = $$('.kpi__value').map((n) => n.textContent);
      eq('KPI transaksi berhasil (tanpa top up)', kpi[1], '7');
      ok('Aktivitas terbaru tampil 5 item', $$('[data-slot="activity"] .list-item').length === 5);
      ok('Grafik pengeluaran tampil', $$('.bars__item').length > 0);
      ok('Saldo dashboard = saldo storage', $('[data-balance]').textContent === R.utils.formatRupiah(balance()));
      $('[data-toggle-balance]').click();
      await sleep(200);
      ok('Sembunyikan saldo berfungsi', /•/.test($('[data-balance]').textContent));
      $('[data-toggle-balance]').click();
      await sleep(200);
      ok('Banner promo punya tombol yang menavigasi', $$('.promo__slide a[href^="#/"]').length === 3);
    });

    await test('Tema gelap/terang tersimpan', async () => {
      const start = document.documentElement.dataset.theme;
      $('#theme-toggle').click();
      await sleep(150);
      ok('Tema berubah', document.documentElement.dataset.theme !== start);
      eq('Preferensi tema disimpan', R.Storage.getPref('theme'), document.documentElement.dataset.theme);
      $('#theme-toggle').click();
      await sleep(150);
    });

    // Simpan ekspektasi untuk Suite 2 (setelah browser ditutup & dibuka lagi)
    localStorage.setItem('rupantara.test.expected', JSON.stringify({ balance: balance(), count: R.Storage.getTransactions().length }));
    eq('Saldo akhir sesuai perhitungan manual', balance(), 5000000 - 269714 - 111500 - 153500 - 4001000 + 10000000 - 9002500 - 51500 - 12500);
  }

  /* ================================================================ */
  if (suite === '2') {
    const expected = JSON.parse(localStorage.getItem('rupantara.test.expected') || '{}');
    eq('Setelah browser dibuka ulang: saldo tetap', balance(), expected.balance);
    eq('Setelah browser dibuka ulang: jumlah transaksi tetap', R.Storage.getTransactions().length, expected.count);
    ok('Status lunas PLN tetap tersimpan', R.Billing.isPaid('pln', R.Billing.find('pln', '532110984421')));
    ok('Status lunas cicilan SPP tetap tersimpan', Boolean(R.Storage.getInstallmentPayment('SPP-2302020015-04')));

    await test('Hapus semua riwayat dengan konfirmasi', async () => {
      await go('#/riwayat');
      await waitFor(() => $$('#tx-list tbody tr').length, 'baris');
      eq('Riwayat tampil setelah reload', $$('#tx-list tbody tr').length, expected.count);
      $('#clear-all').click();
      await waitFor(() => modalTitle() === 'Hapus semua riwayat?', 'konfirmasi');
      clickModal('[data-action="ok"]');
      await sleep(400);
      eq('Riwayat kosong', R.Storage.getTransactions().length, 0);
      ok('Empty state riwayat', /Belum ada transaksi/.test($('#tx-list').textContent));
      ok('Tombol hapus semua dinonaktifkan', $('#clear-all').disabled);
      ok('Status lunas tidak berubah setelah hapus riwayat', R.Billing.isPaid('pln', R.Billing.find('pln', '532110984421')));
    });

    await test('Reset data demo', async () => {
      R.App.confirmReset();
      await waitFor(() => modalTitle() === 'Reset data demo?', 'konfirmasi reset');
      clickModal('[data-action="ok"]');
      await sleep(400);
      eq('Saldo kembali awal', balance(), 5000000);
      ok('Tagihan kembali belum lunas', !R.Billing.isPaid('pln', R.Billing.find('pln', '532110984421')));
      ok('Tagihan seed lunas tetap lunas', R.Billing.isPaid('pln', R.Billing.find('pln', '141200556729')));
    });

    // Rusak data dengan sengaja untuk Suite 3
    localStorage.setItem(R.Storage.KEY, '{"balance": 123, "transactions": [ RUSAK');
  }

  /* ================================================================ */
  if (suite === '3') {
    ok('Aplikasi tetap berjalan dengan data korup', Boolean($('.view-page .page')));
    ok('Notifikasi pemulihan tampil', /rusak/i.test($('#toast-root').textContent));
    ok('Cadangan data korup disimpan', localStorage.getItem(`${R.Storage.KEY}.corrupt-backup`)?.includes('RUSAK'));
    eq('State kembali ke default', balance(), 5000000);
    let parsed = null;
    try { parsed = JSON.parse(localStorage.getItem(R.Storage.KEY)); } catch (_) { parsed = null; }
    ok('LocalStorage kembali berisi JSON valid', parsed && parsed.balance === 5000000);
    const res = R.Storage.recordFailed({ id: 'T', category: 'pln', createdAt: new Date().toISOString(), total: 1, amount: 1, fee: 0 });
    ok('Penyimpanan berfungsi normal setelah pemulihan', res.ok);
    R.Storage.reset();
    localStorage.removeItem('rupantara.test.expected');
    localStorage.removeItem(`${R.Storage.KEY}.corrupt-backup`);
  }

  /* ================================================================ */
  /* Suite demo: mengikuti PERSIS naskah docs/PANDUAN_VIDEO_DEMO.md dan memeriksa saldo tiap adegan. */
  if (suite === 'demo') {
    R.Storage.reset();
    await sleep(300);
    eq('Demo: saldo awal', balance(), 5000000);

    await test('Demo adegan Tagihan PLN (QRIS)', async () => {
      await checkBill('pln', '532110984438');
      $('[data-pay-form]').requestSubmit();
      await sleep(200);
      ok('Bayar tanpa metode -> error', !$('#bill-method-error').hidden && !topModal());
      $('input[name="bill-method"][value="qris"]').click();
      eq('Total PLN + denda + admin QRIS', $('[data-pay-total]').textContent, 'Rp 456.746');
      $('[data-pay-form]').requestSubmit();
      await completeCheckout();
      eq('Saldo setelah PLN', balance(), 4543254);
    });

    await test('Demo adegan SPP (cicilan 5, Teller)', async () => {
      await go('#/spp?nim=2301010001');
      await waitFor(() => $('input[data-inst]'), 'tabel cicilan');
      $('input[data-inst="SPP-2301010001-05"]').click();
      ok('Cicilan 4 ikut tercentang, cicilan 6 tidak', $('input[data-inst="SPP-2301010001-04"]').checked && !$('input[data-inst="SPP-2301010001-06"]').checked);
      eq('Subtotal 2 cicilan', $('[data-subtotal]').textContent, 'Rp 3.600.000');
      $('input[name="spp-method"][value="teller"]').click();
      eq('Total + admin Teller', $('[data-pay-total]').textContent, 'Rp 3.603.500');
      $('[data-pay-form]').requestSubmit();
      await waitFor(() => modalTitle() === 'Konfirmasi Pembayaran', 'konfirmasi');
      ok('Saldo cukup: tombol konfirmasi tersedia, tanpa peringatan', topModal().querySelector('[data-action="confirm"]') && !/Saldo tidak mencukupi/.test(topModal().textContent));
      await completeCheckout();
      eq('Saldo setelah SPP', balance(), 939754);
      const s = R.Spp.findStudent('2301010001');
      ok('Cicilan 4 & 5 lunas, cicilan 6 belum', R.Spp.isPaid(s.installments[3]) && R.Spp.isPaid(s.installments[4]) && !R.Spp.isPaid(s.installments[5]));
    });

    await test('Demo adegan Paket Data (QRIS)', async () => {
      await go('#/pulsa/data?phone=081234567890');
      await waitFor(() => $$('.package-card').length, 'paket');
      $('input[name="product"]').click();
      $('input[name="pulsa-method"][value="qris"]').click();
      eq('Total paket Harian 2 GB + admin QRIS', $('#pulsa-total').textContent, 'Rp 12.000');
      $('#pulsa-pay').requestSubmit();
      await completeCheckout();
      eq('Saldo akhir sesuai naskah', balance(), 927754);
    });

    R.Storage.reset(); // tinggalkan data bersih
  }

  ok('Tidak ada error JavaScript di console', errors.length === 0, errors.join(' | '));
  finish();
})();
