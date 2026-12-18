/**
 * Rupantara — utils.js
 * Fungsi bantu murni (tanpa state): format angka/tanggal, ID, escape HTML, DOM helper.
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});

  const rupiahFormatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
    'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const pad = (n, len = 2) => String(n).padStart(len, '0');

  const utils = {
    /** 125000 -> "Rp 125.000" (spasi non-breaking dinormalkan). */
    formatRupiah(value) {
      const n = Number(value);
      if (!Number.isFinite(n)) return 'Rp 0';
      return rupiahFormatter.format(Math.round(n)).replace(/\u00a0/g, ' ');
    },

    /** "2026-12-20" -> "20 Desember 2026" */
    formatDate(input, { short = false } = {}) {
      const d = input instanceof Date ? input : new Date(input);
      if (Number.isNaN(d.getTime())) return '-';
      const months = short ? MONTHS_SHORT : MONTHS;
      return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    },

    /** ISO -> "18 Des 2026, 14:05" */
    formatDateTime(input) {
      const d = new Date(input);
      if (Number.isNaN(d.getTime())) return '-';
      return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    },

    /** Nomor HP dikelompokkan: 081234567890 -> "0812-3456-7890" */
    formatPhone(phone) {
      const s = String(phone || '');
      return s.replace(/(\d{4})(\d{4})(\d{0,5})/, (_, a, b, c) => [a, b, c].filter(Boolean).join('-'));
    },

    /** Kelompok 4 digit untuk nomor VA / kode bayar. */
    groupDigits(value, size = 4) {
      return String(value).replace(new RegExp(`(.{${size}})(?=.)`, 'g'), '$1 ');
    },

    randomDigits(length) {
      let out = '';
      for (let i = 0; i < length; i += 1) out += Math.floor(Math.random() * 10);
      return out;
    },

    randomAlnum(length) {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let out = '';
      for (let i = 0; i < length; i += 1) out += chars[Math.floor(Math.random() * chars.length)];
      return out;
    },

    /** ID transaksi unik: RPT-20261218-7KQ2MZ */
    generateTxId(date = new Date()) {
      const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
      return `RPT-${stamp}-${utils.randomAlnum(6)}`;
    },

    /**
     * True bila tanggal jatuh tempo (YYYY-MM-DD) sudah lewat. Batasnya akhir hari jatuh tempo
     * (23:59:59 waktu lokal), jadi pada hari jatuh tempo tagihan belum dianggap terlambat.
     */
    isPastDue(dueDate, today = new Date()) {
      const end = new Date(`${dueDate}T23:59:59`);
      return !Number.isNaN(end.getTime()) && end < today;
    },

    escapeHtml(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    qs: (selector, root = document) => root.querySelector(selector),
    qsa: (selector, root = document) => Array.from(root.querySelectorAll(selector)),

    delay: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),

    clone: (obj) => JSON.parse(JSON.stringify(obj)),

    /** Hash string sederhana (deterministik) — dipakai untuk pola QR cadangan. */
    hashString(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i += 1) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    },

    /** Debounce untuk input pencarian. */
    debounce(fn, wait = 200) {
      let t;
      return (...args) => {
        clearTimeout(t);
        t = setTimeout(() => fn(...args), wait);
      };
    },

    /** Salin teks ke clipboard dengan fallback untuk file:// */
    async copyText(text) {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch (_) { /* jatuh ke fallback */ }
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      ta.remove();
      return ok;
    },

    /** "?id=123&x=y" -> { id: '123', x: 'y' } */
    parseQuery(queryString) {
      const out = {};
      if (!queryString) return out;
      new URLSearchParams(queryString).forEach((v, k) => { out[k] = v; });
      return out;
    },
  };

  R.utils = utils;
})();
