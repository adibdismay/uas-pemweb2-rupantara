/**
 * Rupantara — validation.js
 * Validasi input murni. Setiap fungsi mengembalikan { valid, value, message }
 * sehingga mudah diuji dan dipakai ulang oleh semua halaman.
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});
  const { data } = R;

  const ok = (value) => ({ valid: true, value, message: '' });
  const fail = (message, value = '') => ({ valid: false, value, message });

  /** Hilangkan spasi & tanda hubung yang sering ikut tersalin. */
  const normalizeDigits = (raw) => String(raw ?? '').replace(/[\s-]/g, '');

  const Validation = {
    normalizeDigits,

    /** ID pelanggan per kategori tagihan, aturan diambil dari data biller. */
    customerId(billerId, raw) {
      const biller = data.billers[billerId];
      if (!biller) return fail('Kategori tagihan tidak dikenal.');
      const isEvent = billerId === 'event';
      const value = isEvent
        ? String(raw ?? '').trim().toUpperCase().replace(/\s+/g, '')
        : normalizeDigits(raw);

      if (!value) return fail(`${biller.idLabel} wajib diisi.`);
      if (!isEvent && /\D/.test(value)) return fail(`${biller.idLabel} hanya boleh berisi angka.`, value);
      if (!biller.pattern.test(value)) return fail(biller.patternMessage, value);
      return ok(value);
    },

    /** NIM: 10 digit angka. */
    nim(raw) {
      const value = normalizeDigits(raw);
      if (!value) return fail('NIM wajib diisi.');
      if (/\D/.test(value)) return fail('NIM hanya boleh berisi angka.', value);
      if (value.length !== 10) return fail('NIM harus 10 digit angka.', value);
      return ok(value);
    },

    /**
     * Nomor HP Indonesia: diawali 08, total 10–13 digit.
     * Format +62/62 otomatis dinormalisasi menjadi 08.
     */
    phone(raw) {
      let value = normalizeDigits(raw).replace(/[()]/g, '');
      if (value.startsWith('+62')) value = `0${value.slice(3)}`;
      else if (value.startsWith('62')) value = `0${value.slice(2)}`;

      if (!value) return fail('Nomor HP wajib diisi.');
      if (/\D/.test(value)) return fail('Nomor HP hanya boleh berisi angka.', value);
      if (!value.startsWith('08')) return fail('Nomor HP harus diawali 08.', value);
      if (value.length < 10) return fail(`Nomor HP terlalu pendek (${value.length} digit, minimal 10).`, value);
      if (value.length > 13) return fail(`Nomor HP terlalu panjang (${value.length} digit, maksimal 13).`, value);
      return ok(value);
    },

    /** Deteksi provider dari 4 digit prefix. Mengembalikan objek provider atau null. */
    detectProvider(phone) {
      const value = normalizeDigits(phone);
      if (value.length < 4) return null;
      const id = data.prefixMap[value.slice(0, 4)];
      return id ? data.providers.find((p) => p.id === id) : null;
    },

    /** Metode pembayaran wajib dipilih & harus dikenal. */
    paymentMethod(methodId, bankId) {
      const method = data.paymentMethods.find((m) => m.id === methodId);
      if (!method) return fail('Pilih metode pembayaran terlebih dahulu.');
      if (method.id === 'va' && !method.banks.some((b) => b.id === bankId)) {
        return fail('Pilih bank untuk Virtual Account.');
      }
      return ok(method);
    },

    /** Nominal isi saldo simulasi. */
    topupAmount(raw) {
      const value = Number(normalizeDigits(raw).replace(/\./g, ''));
      if (!raw && raw !== 0) return fail('Masukkan nominal isi saldo.');
      if (!Number.isFinite(value) || !Number.isInteger(value)) return fail('Nominal harus berupa angka bulat.');
      if (value < data.TOPUP_MIN) return fail(`Minimal isi saldo ${R.utils.formatRupiah(data.TOPUP_MIN)}.`, value);
      if (value > data.TOPUP_MAX) return fail(`Maksimal isi saldo ${R.utils.formatRupiah(data.TOPUP_MAX)} per transaksi.`, value);
      return ok(value);
    },
  };

  R.Validation = Validation;
})();
