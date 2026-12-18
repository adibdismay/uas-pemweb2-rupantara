/**
 * Rupantara — history.js
 * Halaman Riwayat Transaksi: daftar dari LocalStorage, filter kategori & status,
 * pencarian, detail (struk), cetak, hapus satu, dan hapus semua dengan konfirmasi.
 *
 * Catatan: menghapus riwayat TIDAK membatalkan status lunas tagihan — riwayat hanyalah catatan,
 * sama seperti menghapus notifikasi di aplikasi bank tidak membatalkan transfer.
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});
  const { utils, data, UI, Storage, Receipt } = R;
  const esc = utils.escapeHtml;
  const rp = utils.formatRupiah;

  const PAGE_SIZE = 12;
  // Filter bertahan selama sesi (kembali ke halaman ini tidak mereset filter).
  const filters = { category: 'all', status: 'all', q: '' };
  let limit = PAGE_SIZE;
  let renderList = null;

  const applyFilters = (list) => {
    const q = filters.q.trim().toLowerCase();
    return list.filter((tx) => {
      if (filters.category !== 'all' && tx.category !== filters.category) return false;
      if (filters.status !== 'all' && tx.status !== filters.status) return false;
      if (q) {
        const hay = [tx.id, tx.title, tx.subtitle, tx.reference, ...(tx.details || []).map((d) => d[1])].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  };

  const rowHtml = (tx) => {
    const cat = data.categories[tx.category] || { label: tx.category, icon: 'receipt' };
    const isIn = tx.category === 'topup';
    return `
      <tr data-id="${esc(tx.id)}">
        <td data-label="Tanggal"><span class="nowrap">${esc(utils.formatDateTime(tx.createdAt))}</span></td>
        <td data-label="Layanan">
          <div class="tx-cell">
            <span class="tx-cell__icon tx-cell__icon--${esc(tx.category)}">${R.icon(cat.icon, { size: 18 })}</span>
            <div>
              <p class="tx-cell__title">${esc(tx.title)}</p>
              <p class="tx-cell__sub">${esc(tx.subtitle || cat.label)}</p>
            </div>
          </div>
        </td>
        <td data-label="ID Transaksi"><span class="mono small">${esc(tx.id)}</span></td>
        <td data-label="Metode">${esc(tx.method ? `${tx.method.name}${tx.method.bankName ? ` ${tx.method.bankName}` : ''}` : '-')}</td>
        <td data-label="Total" class="num"><strong class="${isIn ? 'text-success' : ''}">${isIn ? '+' : ''}${rp(tx.total)}</strong></td>
        <td data-label="Status">${UI.statusBadge(tx.status)}</td>
        <td data-label="Aksi" class="col-actions">
          <div class="row-actions">
            <button type="button" class="icon-btn" data-act="detail" aria-label="Detail ${esc(tx.id)}" title="Detail">${R.icon('eye', { size: 18 })}</button>
            <button type="button" class="icon-btn" data-act="print" aria-label="Cetak struk ${esc(tx.id)}" title="Cetak struk">${R.icon('printer', { size: 18 })}</button>
            <button type="button" class="icon-btn icon-btn--danger" data-act="delete" aria-label="Hapus ${esc(tx.id)}" title="Hapus">${R.icon('trash', { size: 18 })}</button>
          </div>
        </td>
      </tr>`;
  };

  const deleteOne = async (tx, openModal) => {
    const yes = await UI.confirm({
      title: 'Hapus transaksi ini?',
      message: `Riwayat ${tx.id} akan dihapus permanen dari perangkat ini.`,
      details: '<p class="muted small">Status lunas tagihan tidak berubah — hanya catatan riwayat yang dihapus.</p>',
      confirmText: 'Hapus', tone: 'danger',
    });
    if (!yes) return;
    const res = Storage.deleteTransaction(tx.id);
    if (!res.ok) { UI.toast('error', 'Gagal menghapus', res.error); return; }
    if (openModal) openModal.close('deleted');
    UI.toast('success', 'Riwayat dihapus', tx.id);
    if (renderList) renderList();
  };

  const render = (container, params, query) => {
    if (query.cat && (query.cat === 'all' || data.categories[query.cat])) filters.category = query.cat;
    if (query.status && ['all', 'success', 'failed'].includes(query.status)) filters.status = query.status;
    limit = PAGE_SIZE;

    container.innerHTML = `
      <section class="page">
        <header class="page-head">
          <div>
            <h1 class="page-head__title" tabindex="-1">Riwayat Transaksi</h1>
            <p class="page-head__desc">Semua transaksi tersimpan di LocalStorage perangkat ini dan tetap ada setelah halaman dimuat ulang.</p>
          </div>
          <button type="button" class="btn btn--ghost btn--danger-text" id="clear-all">${R.icon('trash', { size: 18 })}Hapus Semua</button>
        </header>

        <div class="card card--flush">
          <div class="toolbar">
            <div class="toolbar__search">
              <span class="toolbar__search-icon">${R.icon('search', { size: 18 })}</span>
              <input type="search" class="input" id="tx-search" placeholder="Cari ID transaksi, nama, nomor..." aria-label="Cari transaksi" value="${esc(filters.q)}">
            </div>
            <div class="field field--inline">
              <label class="sr-only" for="tx-category">Kategori</label>
              <select id="tx-category" class="input select">
                <option value="all">Semua kategori</option>
                ${Object.entries(data.categories).map(([id, c]) => `<option value="${id}" ${filters.category === id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
              </select>
            </div>
            <div class="segmented" role="group" aria-label="Filter status">
              ${[['all', 'Semua'], ['success', 'Berhasil'], ['failed', 'Gagal']].map(([v, l]) => `
                <button type="button" class="segmented__btn ${filters.status === v ? 'is-active' : ''}" data-status="${v}" aria-pressed="${filters.status === v}">${l}</button>`).join('')}
            </div>
          </div>
          <div class="toolbar-summary" id="tx-summary" aria-live="polite"></div>
          <div id="tx-list"></div>
        </div>
      </section>`;

    const listEl = utils.qs('#tx-list', container);
    const summaryEl = utils.qs('#tx-summary', container);
    const clearBtn = utils.qs('#clear-all', container);
    const search = utils.qs('#tx-search', container);
    const category = utils.qs('#tx-category', container);

    renderList = () => {
      const all = Storage.getTransactions();
      const list = applyFilters(all);
      clearBtn.disabled = all.length === 0;
      const isFiltered = filters.category !== 'all' || filters.status !== 'all' || filters.q.trim();

      const spent = list.filter((t) => t.status === 'success' && t.category !== 'topup').reduce((s, t) => s + t.total, 0);
      summaryEl.innerHTML = all.length
        ? `<span>Menampilkan <strong>${Math.min(list.length, limit)}</strong> dari <strong>${list.length}</strong> transaksi${isFiltered ? ' (difilter)' : ''}</span>
           <span>Total pembayaran berhasil: <strong>${rp(spent)}</strong></span>
           ${isFiltered ? '<button type="button" class="link" data-reset-filter>Reset filter</button>' : ''}`
        : '';

      if (!all.length) {
        listEl.innerHTML = UI.stateBlock({
          type: 'empty', icon: 'inbox',
          title: 'Belum ada transaksi',
          message: 'Transaksi pembayaran tagihan, SPP, pulsa, dan paket data akan muncul di sini.',
          actions: '<a href="#/tagihan/pln" class="btn btn--primary btn--sm">Bayar tagihan pertama</a>',
        });
      } else if (!list.length) {
        listEl.innerHTML = UI.stateBlock({
          type: 'empty', icon: 'filter',
          title: 'Tidak ada transaksi yang cocok',
          message: 'Ubah kata kunci atau filter kategori/status.',
          actions: '<button type="button" class="btn btn--secondary btn--sm" data-reset-filter>Reset filter</button>',
        });
      } else {
        const shown = list.slice(0, limit);
        listEl.innerHTML = `
          <div class="table-wrap">
            <table class="table table--responsive table--tx">
              <thead><tr><th>Tanggal</th><th>Layanan</th><th>ID Transaksi</th><th>Metode</th><th class="num">Total</th><th>Status</th><th class="col-actions"><span class="sr-only">Aksi</span></th></tr></thead>
              <tbody>${shown.map(rowHtml).join('')}</tbody>
            </table>
          </div>
          ${list.length > limit ? `<div class="load-more"><button type="button" class="btn btn--secondary" data-more>Tampilkan lebih banyak (${list.length - limit} lagi)</button></div>` : ''}`;
      }

      utils.qsa('[data-reset-filter]', container).forEach((b) => b.addEventListener('click', () => {
        filters.category = 'all'; filters.status = 'all'; filters.q = '';
        search.value = ''; category.value = 'all';
        utils.qsa('[data-status]', container).forEach((s) => { s.classList.toggle('is-active', s.dataset.status === 'all'); s.setAttribute('aria-pressed', s.dataset.status === 'all'); });
        renderList();
      }));
      const more = utils.qs('[data-more]', listEl);
      if (more) more.addEventListener('click', () => { limit += PAGE_SIZE; renderList(); });
    };

    // Delegasi event untuk aksi per baris (detail / cetak / hapus / klik baris)
    listEl.addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-id]');
      if (!tr) return;
      const tx = Storage.getTransaction(tr.dataset.id);
      if (!tx) { UI.toast('warning', 'Transaksi tidak ditemukan'); renderList(); return; }
      const act = e.target.closest('[data-act]')?.dataset.act || 'detail';
      if (act === 'print') Receipt.print(tx);
      else if (act === 'delete') deleteOne(tx);
      else Receipt.show(tx, { onDelete: deleteOne });
    });

    search.addEventListener('input', utils.debounce(() => { filters.q = search.value; limit = PAGE_SIZE; renderList(); }, 180));
    category.addEventListener('change', () => { filters.category = category.value; limit = PAGE_SIZE; renderList(); });
    utils.qsa('[data-status]', container).forEach((btn) => btn.addEventListener('click', () => {
      filters.status = btn.dataset.status;
      utils.qsa('[data-status]', container).forEach((b) => {
        b.classList.toggle('is-active', b === btn);
        b.setAttribute('aria-pressed', b === btn);
      });
      limit = PAGE_SIZE;
      renderList();
    }));

    clearBtn.addEventListener('click', async () => {
      const count = Storage.getTransactions().length;
      if (!count) return;
      const yes = await UI.confirm({
        title: 'Hapus semua riwayat?',
        message: `${count} transaksi akan dihapus permanen dari perangkat ini. Tindakan ini tidak dapat dibatalkan.`,
        details: '<p class="muted small">Saldo dan status lunas tagihan tidak berubah.</p>',
        confirmText: `Hapus ${count} transaksi`, tone: 'danger',
      });
      if (!yes) return;
      const res = Storage.clearTransactions();
      if (res.ok) UI.toast('success', 'Riwayat dikosongkan', `${res.value} transaksi dihapus.`);
      else UI.toast('error', 'Gagal menghapus', res.error);
      renderList();
    });

    renderList();
    return true;
  };

  R.Pages = R.Pages || {};
  R.Pages.history = {
    title: 'Riwayat Transaksi',
    render,
    onStoreChange() { if (renderList) renderList(); },
    destroy() { renderList = null; },
  };
})();
