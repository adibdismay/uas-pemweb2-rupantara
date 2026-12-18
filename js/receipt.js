/**
 * Rupantara — receipt.js
 * Render bukti transaksi (struk) dari objek transaksi, tampilkan di modal, dan cetak.
 * Struk dibangun murni dari data transaksi yang tersimpan, sehingga struk yang dicetak
 * ulang dari Riwayat identik dengan struk saat transaksi terjadi.
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});
  const { utils, data } = R;
  const esc = utils.escapeHtml;
  const rp = utils.formatRupiah;

  const row = (label, value, cls = '') => `
    <div class="receipt__row ${cls}"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;

  const render = (tx) => {
    const cat = data.categories[tx.category] || { label: tx.category, icon: 'receipt' };
    const isSuccess = tx.status === 'success';
    const details = Array.isArray(tx.details) ? tx.details : [];
    const lines = Array.isArray(tx.lines) ? tx.lines : [];

    return `
      <article class="receipt ${isSuccess ? '' : 'receipt--failed'}" aria-label="Bukti transaksi ${esc(tx.id)}">
        <header class="receipt__head">
          <div class="receipt__brand">
            ${R.logo({ size: 34 })}
            <div>
              <p class="receipt__brand-name">${esc(data.APP_NAME)}</p>
              <p class="receipt__brand-tag">${esc(data.TAGLINE)}</p>
            </div>
          </div>
          <span class="receipt__stamp ${isSuccess ? 'is-success' : 'is-failed'}">
            ${R.icon(isSuccess ? 'checkCircle' : 'alertCircle', { size: 16 })}
            ${isSuccess ? 'Pembayaran Berhasil' : 'Transaksi Gagal'}
          </span>
        </header>

        <div class="receipt__hero">
          <span class="receipt__cat">${R.icon(cat.icon, { size: 18 })}${esc(cat.label)}</span>
          <p class="receipt__title">${esc(tx.title)}</p>
          <p class="receipt__total">${rp(tx.total)}</p>
          <p class="receipt__date">${esc(utils.formatDateTime(tx.createdAt))}</p>
          ${!isSuccess && tx.statusReason ? `<p class="receipt__reason">${esc(tx.statusReason)}</p>` : ''}
        </div>

        <dl class="receipt__list">
          ${row('No. Transaksi', tx.id, 'is-mono')}
          ${details.map(([label, value]) => row(label, value)).join('')}
        </dl>

        ${lines.length ? `
          <div class="receipt__section-title">Rincian</div>
          <dl class="receipt__list">
            ${lines.map(([label, value]) => row(label, rp(value))).join('')}
          </dl>` : ''}

        <dl class="receipt__list receipt__list--totals">
          ${tx.method ? row('Metode Pembayaran', tx.method.bankName ? `${tx.method.name} ${tx.method.bankName}` : tx.method.name) : ''}
          ${tx.reference ? row(tx.referenceLabel || 'Kode Referensi', tx.reference, 'is-mono') : ''}
          ${row('Subtotal', rp(tx.amount))}
          ${row('Biaya Admin', rp(tx.fee || 0))}
          ${row('Total Bayar', rp(tx.total), 'is-total')}
          ${isSuccess && Number.isFinite(tx.balanceAfter) ? row('Sisa Saldo Simulasi', rp(tx.balanceAfter)) : ''}
        </dl>

        <footer class="receipt__foot">
          <p>${isSuccess ? 'Simpan struk ini sebagai bukti pembayaran.' : 'Tidak ada dana yang terpotong untuk transaksi ini.'}</p>
          <p class="receipt__sim">${R.icon('shield', { size: 14 })} SIMULASI — bukan transaksi dengan uang sungguhan.</p>
        </footer>
      </article>`;
  };

  /** Cetak struk: isi #print-area lalu panggil dialog cetak browser (bisa "Simpan sebagai PDF"). */
  const print = (tx) => {
    const area = document.getElementById('print-area');
    if (!area) return;
    area.innerHTML = render(tx);
    document.body.classList.add('is-printing');
    const cleanup = () => {
      document.body.classList.remove('is-printing');
      area.innerHTML = '';
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    try {
      window.print();
    } catch (err) {
      console.error(err);
      R.UI.toast('error', 'Gagal membuka dialog cetak', 'Coba gunakan Ctrl+P.');
      cleanup();
    }
  };

  /** Tampilkan struk di modal, dengan tombol cetak (dan hapus bila dari riwayat). */
  const show = (tx, { onDelete, title } = {}) => {
    const modal = R.UI.openModal({
      title: title || (tx.status === 'success' ? 'Bukti Transaksi' : 'Detail Transaksi'),
      size: 'md',
      className: 'modal--receipt',
      body: render(tx),
      footer: `
        ${onDelete ? `<button type="button" class="btn btn--ghost btn--danger-text" data-action="delete">${R.icon('trash', { size: 18 })}Hapus</button>` : ''}
        <button type="button" class="btn btn--secondary" data-action="close">Tutup</button>
        <button type="button" class="btn btn--primary" data-action="print" autofocus>${R.icon('printer', { size: 18 })}Cetak Struk</button>`,
    });
    modal.dialog.querySelector('[data-action="close"]').addEventListener('click', () => modal.close());
    modal.dialog.querySelector('[data-action="print"]').addEventListener('click', () => print(tx));
    const del = modal.dialog.querySelector('[data-action="delete"]');
    if (del) del.addEventListener('click', () => onDelete(tx, modal));
    return modal;
  };

  R.Receipt = { render, print, show };
})();
