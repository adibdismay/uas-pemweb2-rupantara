/**
 * Rupantara — storage.js
 * Satu-satunya modul yang membaca/menulis LocalStorage.
 *
 * Prinsip:
 *  - State persisten disimpan dalam SATU key berversi (rupantara.state.v1).
 *  - Setiap perubahan lewat commit() yang atomik: baca ulang storage -> ubah salinan ->
 *    validasi -> simpan sekali. Jika simpan gagal, state dikembalikan (rollback).
 *  - Data rusak (JSON korup / tipe salah) dibackup lalu diperbaiki, aplikasi tetap jalan.
 *  - Sinkron antar-tab lewat event 'storage' untuk mencegah pembayaran ganda dari dua tab.
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});
  const { data, utils } = R;

  const KEY = 'rupantara.state.v1';
  const VERSION = 1;
  const MAX_TRANSACTIONS = 500; // batas aman agar storage tidak penuh
  const VALID_STATUS = ['success', 'failed'];

  const defaultState = () => ({
    version: VERSION,
    balance: data.INITIAL_BALANCE,
    paidBills: {}, // { "pln:532110984421:2026-12": "RPT-..." }
    paidInstallments: {}, // { "SPP-2301010001-04": "RPT-..." }
    transactions: [], // terbaru di depan
    prefs: { theme: null, hideBalance: false },
    createdAt: new Date().toISOString(),
  });

  let state = defaultState();
  let notice = null; // 'corrupt' | 'repaired' | 'unavailable' | null
  const listeners = new Set();

  /* ---------------- Deteksi ketersediaan LocalStorage ---------------- */
  const storageAvailable = (() => {
    try {
      const probe = '__rupantara_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return true;
    } catch (_) {
      return false;
    }
  })();

  /* ---------------- Validasi & perbaikan bentuk data ---------------- */
  const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  const isValidTx = (tx) => isPlainObject(tx)
    && typeof tx.id === 'string'
    && typeof tx.category === 'string'
    && typeof tx.createdAt === 'string'
    && !Number.isNaN(new Date(tx.createdAt).getTime())
    && Number.isFinite(tx.total)
    && VALID_STATUS.includes(tx.status);

  const sanitizeIdMap = (obj) => {
    if (!isPlainObject(obj)) return {};
    return Object.fromEntries(Object.entries(obj).filter(([k, v]) => typeof k === 'string' && typeof v === 'string'));
  };

  /** Kembalikan { state, repaired } — tidak pernah melempar error. */
  const sanitize = (raw) => {
    const base = defaultState();
    if (!isPlainObject(raw)) return { state: base, repaired: true };
    let repaired = false;

    const balance = Number(raw.balance);
    if (Number.isFinite(balance) && balance >= 0) base.balance = Math.round(balance);
    else repaired = true;

    base.paidBills = sanitizeIdMap(raw.paidBills);
    base.paidInstallments = sanitizeIdMap(raw.paidInstallments);

    if (Array.isArray(raw.transactions)) {
      const valid = raw.transactions.filter(isValidTx);
      if (valid.length !== raw.transactions.length) repaired = true;
      // buang duplikat ID bila ada
      const seen = new Set();
      base.transactions = valid.filter((tx) => (seen.has(tx.id) ? false : seen.add(tx.id)));
    } else if (raw.transactions !== undefined) {
      repaired = true;
    }

    if (isPlainObject(raw.prefs)) {
      base.prefs.theme = ['light', 'dark'].includes(raw.prefs.theme) ? raw.prefs.theme : null;
      base.prefs.hideBalance = raw.prefs.hideBalance === true;
    }
    if (typeof raw.createdAt === 'string') base.createdAt = raw.createdAt;
    return { state: base, repaired };
  };

  /* ---------------- Baca / tulis mentah ---------------- */
  const readRaw = () => {
    if (!storageAvailable) return { state: state, status: 'unavailable' };
    const raw = window.localStorage.getItem(KEY);
    if (raw === null) return { state: defaultState(), status: 'empty' };
    try {
      const parsed = JSON.parse(raw);
      const { state: clean, repaired } = sanitize(parsed);
      return { state: clean, status: repaired ? 'repaired' : 'ok' };
    } catch (_) {
      // JSON korup: simpan cadangan untuk investigasi, lalu mulai dari default.
      try { window.localStorage.setItem(`${KEY}.corrupt-backup`, raw); } catch (__) { /* abaikan */ }
      return { state: defaultState(), status: 'corrupt' };
    }
  };

  const writeRaw = (next) => {
    if (!storageAvailable) return true; // mode memori saja
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
      return true;
    } catch (err) {
      console.error('[Rupantara] Gagal menyimpan ke LocalStorage:', err);
      return false;
    }
  };

  const emit = (reason) => listeners.forEach((fn) => {
    try { fn(reason); } catch (err) { console.error(err); }
  });

  /* ---------------- Commit atomik ---------------- */
  /**
   * mutator(draft) boleh mengembalikan { error: 'pesan' } untuk membatalkan.
   * Mengembalikan { ok: true, value } atau { ok: false, error }.
   */
  const commit = (mutator, reason = 'change') => {
    const fresh = readRaw();
    if (fresh.status !== 'unavailable') state = fresh.state; // ambil data terbaru (multi-tab)
    const draft = utils.clone(state);
    let result;
    try {
      result = mutator(draft) || {};
    } catch (err) {
      console.error('[Rupantara] Commit error:', err);
      return { ok: false, error: 'Terjadi kesalahan internal saat memproses data.' };
    }
    if (result.error) return { ok: false, error: result.error };

    if (draft.transactions.length > MAX_TRANSACTIONS) {
      draft.transactions = draft.transactions.slice(0, MAX_TRANSACTIONS);
    }
    if (!writeRaw(draft)) {
      return { ok: false, error: 'Penyimpanan browser penuh atau diblokir. Transaksi dibatalkan.' };
    }
    state = draft;
    emit(reason);
    return { ok: true, value: result.value };
  };

  /* ---------------- API publik ---------------- */
  const Storage = {
    KEY,

    init() {
      const loaded = readRaw();
      if (loaded.status === 'unavailable') {
        notice = 'unavailable';
        return;
      }
      state = loaded.state;
      if (loaded.status === 'corrupt' || loaded.status === 'repaired') notice = loaded.status;
      if (loaded.status !== 'ok') writeRaw(state);

      // Sinkronisasi antar-tab
      window.addEventListener('storage', (e) => {
        if (e.key !== KEY && e.key !== null) return;
        const next = readRaw();
        state = next.state;
        emit('external');
      });
    },

    /** Pesan untuk ditampilkan sekali saat start (data korup/diperbaiki/storage mati). */
    consumeNotice() {
      const n = notice;
      notice = null;
      return n;
    },

    isPersistent: () => storageAvailable,

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    getBalance: () => state.balance,

    getTransactions: () => state.transactions.map((tx) => ({ ...tx })),

    getTransaction: (id) => {
      const tx = state.transactions.find((t) => t.id === id);
      return tx ? utils.clone(tx) : null;
    },

    getBillPayment: (billKey) => state.paidBills[billKey] || null,
    getInstallmentPayment: (code) => state.paidInstallments[code] || null,

    getPref: (key) => state.prefs[key],
    setPref(key, value) {
      return commit((draft) => { draft.prefs[key] = value; }, 'prefs');
    },

    /**
     * Catat pembayaran BERHASIL secara atomik.
     * Menolak bila: checkoutId sudah dipakai (klik ganda), tagihan/cicilan sudah lunas,
     * atau saldo tidak cukup.
     */
    recordPayment({ tx, billKeys = [], installmentCodes = [] }) {
      return commit((draft) => {
        if (tx.checkoutId && draft.transactions.some((t) => t.checkoutId === tx.checkoutId && t.status === 'success')) {
          return { error: 'Transaksi ini sudah diproses sebelumnya.' };
        }
        const paidBill = billKeys.find((k) => draft.paidBills[k]);
        if (paidBill) return { error: 'Tagihan ini sudah lunas. Pembayaran ganda dicegah.' };
        const paidInst = installmentCodes.find((c) => draft.paidInstallments[c]);
        if (paidInst) return { error: `Cicilan ${paidInst} sudah lunas. Pembayaran ganda dicegah.` };
        if (draft.balance < tx.total) {
          return { error: 'Saldo simulasi tidak mencukupi.' };
        }

        draft.balance -= tx.total;
        const record = { ...tx, status: 'success', balanceAfter: draft.balance };
        billKeys.forEach((k) => { draft.paidBills[k] = tx.id; });
        installmentCodes.forEach((c) => { draft.paidInstallments[c] = tx.id; });
        draft.transactions.unshift(record);
        return { value: record };
      }, 'payment');
    },

    /** Catat transaksi GAGAL (mis. kode bayar kedaluwarsa). Saldo tidak berubah. */
    recordFailed(tx) {
      return commit((draft) => {
        const record = { ...tx, status: 'failed', balanceAfter: draft.balance };
        draft.transactions.unshift(record);
        return { value: record };
      }, 'payment-failed');
    },

    topUp(tx) {
      return commit((draft) => {
        if (draft.balance + tx.total > data.MAX_BALANCE) {
          return { error: `Saldo simulasi maksimal ${utils.formatRupiah(data.MAX_BALANCE)}.` };
        }
        draft.balance += tx.total;
        const record = { ...tx, status: 'success', balanceAfter: draft.balance };
        draft.transactions.unshift(record);
        return { value: record };
      }, 'topup');
    },

    /** Hapus satu riwayat. Status lunas TIDAK dikembalikan (riwayat hanya catatan). */
    deleteTransaction(id) {
      return commit((draft) => {
        const before = draft.transactions.length;
        draft.transactions = draft.transactions.filter((t) => t.id !== id);
        if (draft.transactions.length === before) return { error: 'Transaksi tidak ditemukan.' };
        return { value: id };
      }, 'delete');
    },

    clearTransactions() {
      return commit((draft) => {
        const count = draft.transactions.length;
        draft.transactions = [];
        return { value: count };
      }, 'clear');
    },

    /** Kembalikan seluruh data demo ke kondisi awal. */
    reset() {
      const prefs = { ...state.prefs };
      return commit((draft) => {
        const fresh = defaultState();
        fresh.prefs = prefs; // pertahankan preferensi tema
        Object.keys(draft).forEach((k) => delete draft[k]);
        Object.assign(draft, fresh);
      }, 'reset');
    },
  };

  R.Storage = Storage;
})();
