/**
 * Rupantara — payment.js
 * Halaman Pembayaran Tagihan: PLN, PDAM, Internet, Seminar/Event.
 * Juga mengekspor R.Billing (status tagihan gabungan data seed + LocalStorage).
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});
  const { utils, data, UI, Storage, Validation, Checkout, Receipt } = R;
  const esc = utils.escapeHtml;
  const rp = utils.formatRupiah;

  const CHECK_DELAY_MS = 1100;

  /* ======================= STATUS TAGIHAN ======================= */
  const Billing = {
    key: (billerId, customer) => `${billerId}:${customer.id}:${customer.periodKey}`,

    find(billerId, id) {
      const biller = data.billers[billerId];
      return biller ? biller.customers.find((c) => c.id === id) || null : null;
    },

    /** Lunas bila lunas di data awal ATAU sudah dibayar lewat aplikasi. */
    isPaid(billerId, customer) {
      return customer.paid || Boolean(Storage.getBillPayment(Billing.key(billerId, customer)));
    },

    /** Terlambat = BELUM lunas dan tanggal jatuh tempo sudah lewat (dihitung dari tanggal hari ini). */
    isOverdue(billerId, customer, today = new Date()) {
      return !Billing.isPaid(billerId, customer) && utils.isPastDue(customer.dueDate, today);
    },

    /** Status tampilan: 'paid' | 'overdue' | 'unpaid'. */
    status(billerId, customer, today = new Date()) {
      if (Billing.isPaid(billerId, customer)) return 'paid';
      return Billing.isOverdue(billerId, customer, today) ? 'overdue' : 'unpaid';
    },

    total: (customer) => customer.principal + customer.penalty,

    /** Semua tagihan yang belum lunas (dipakai dashboard). */
    pending() {
      return data.billerOrder.flatMap((billerId) => data.billers[billerId].customers
        .filter((c) => !Billing.isPaid(billerId, c))
        .map((c) => ({ billerId, customer: c })));
    },
  };
  R.Billing = Billing;

  /* ======================= RENDER ======================= */
  let renderToken = 0;

  const tabsHtml = (active) => `
    <nav class="tabs" role="tablist" aria-label="Jenis tagihan">
      ${data.billerOrder.map((id) => {
        const b = data.billers[id];
        const selected = id === active;
        return `<a href="#/tagihan/${id}" role="tab" class="tab ${selected ? 'is-active' : ''}" aria-selected="${selected}">
          ${R.icon(b.icon, { size: 18 })}<span>${esc(b.name)}</span></a>`;
      }).join('')}
    </nav>`;

  const sampleChips = (billerId) => {
    const biller = data.billers[billerId];
    return `
      <div class="samples">
        <p class="samples__label">${R.icon('sparkles', { size: 14 })} Data simulasi — klik untuk mengisi:<span class="samples__legend"><span class="sample-chip__dot"></span>belum lunas<span class="sample-chip__dot is-paid"></span>lunas</span></p>
        <div class="samples__list">
          ${biller.customers.map((c) => `
            <button type="button" class="sample-chip" data-sample="${esc(c.id)}">
              <span class="mono">${esc(c.id)}</span>
              <span class="sample-chip__dot ${Billing.isPaid(billerId, c) ? 'is-paid' : ''}" title="${Billing.isPaid(billerId, c) ? 'Lunas' : 'Belum lunas'}"></span>
            </button>`).join('')}
        </div>
      </div>`;
  };

  const idleState = (biller) => UI.stateBlock({
    type: 'empty',
    icon: biller.icon,
    title: `Cek tagihan ${biller.name}`,
    message: `Masukkan ${biller.idLabel.toLowerCase()} lalu tekan "Cek Tagihan" untuk melihat rincian.`,
  });

  const detailList = (biller, c) => `
    <dl class="detail-list">
      <div><dt>${esc(biller.nameLabel)}</dt><dd>${esc(c.name)}</dd></div>
      <div><dt>${esc(biller.idLabel)}</dt><dd class="mono">${esc(c.id)}</dd></div>
      <div class="detail-list__wide"><dt>${esc(biller.addressLabel)}</dt><dd>${esc(c.address)}</dd></div>
      <div><dt>${esc(biller.periodLabel)}</dt><dd>${esc(c.period)}</dd></div>
      <div><dt>Jatuh Tempo</dt><dd>${esc(utils.formatDate(c.dueDate))}</dd></div>
      ${c.extra.map(([l, v]) => `<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join('')}
    </dl>`;

  const amountTable = (c) => `
    <dl class="amounts">
      <div><dt>Tagihan Pokok</dt><dd>${rp(c.principal)}</dd></div>
      <div class="${c.penalty ? 'is-penalty' : ''}"><dt>Denda${c.penalty ? ' keterlambatan' : ''}</dt><dd>${rp(c.penalty)}</dd></div>
      <div class="amounts__total"><dt>Total Tagihan</dt><dd>${rp(Billing.total(c))}</dd></div>
    </dl>`;

  const billHeader = (biller, c, status) => `
    <div class="bill-head">
      <span class="bill-head__icon">${R.icon(biller.icon, { size: 22 })}</span>
      <div class="bill-head__text">
        <p class="bill-head__title">${esc(biller.fullName)}</p>
        <p class="bill-head__sub">${esc(c.name)} · <span class="mono">${esc(c.id)}</span></p>
      </div>
      ${UI.statusBadge(status)}
    </div>`;

  const paidView = (biller, c) => {
    const txId = Storage.getBillPayment(Billing.key(biller.id, c));
    const tx = txId ? Storage.getTransaction(txId) : null;
    return `
      <div class="bill">
        ${billHeader(biller, c, 'paid')}
        <div class="alert alert--success" role="status">
          ${R.icon('checkCircle', { size: 18 })}
          <div><strong>Tagihan periode ${esc(c.period)} sudah lunas.</strong>
          ${txId ? `Dibayar melalui Rupantara (<span class="mono">${esc(txId)}</span>).` : 'Tercatat lunas pada data biller.'}
          Pembayaran ulang tidak diperlukan.</div>
        </div>
        ${detailList(biller, c)}
        ${amountTable(c)}
        <div class="bill__actions">
          ${tx ? `<button type="button" class="btn btn--secondary" data-action="receipt">${R.icon('receipt', { size: 18 })}Lihat Bukti</button>` : ''}
          <button type="button" class="btn btn--ghost" data-action="again">${R.icon('search', { size: 18 })}Cek ID lain</button>
        </div>
      </div>`;
  };

  const overdueNote = (c) => (c.penalty
    ? `Tagihan melewati jatuh tempo ${esc(utils.formatDate(c.dueDate))}, denda ${rp(c.penalty)} ditambahkan.`
    : `Tagihan melewati jatuh tempo ${esc(utils.formatDate(c.dueDate))}. Segera lakukan pembayaran.`);

  const unpaidView = (biller, c) => {
    const status = Billing.status(biller.id, c);
    return `
    <div class="bill">
      ${billHeader(biller, c, status)}
      ${status === 'overdue' ? `<div class="alert alert--warning" role="status">${R.icon('alertTriangle', { size: 18 })}<div>${overdueNote(c)}</div></div>` : ''}
      ${detailList(biller, c)}
      ${amountTable(c)}
      <form class="bill__pay" data-pay-form novalidate>
        ${Checkout.renderMethodPicker('bill-method')}
        <div class="pay-bar">
          <div class="pay-bar__total">
            <span>Total bayar</span>
            <strong data-pay-total>${rp(Billing.total(c))}</strong>
            <small data-pay-fee>Belum termasuk biaya admin</small>
          </div>
          <button type="submit" class="btn btn--primary btn--lg" data-action="pay">${R.icon('shield', { size: 18 })}Bayar Sekarang</button>
        </div>
      </form>
    </div>`;
  };

  /* ======================= LOGIKA ======================= */
  const render = (container, params, query) => {
    const billerId = params[0] || 'pln';
    const biller = data.billers[billerId];
    if (!biller) return false; // router akan menampilkan 404
    const token = ++renderToken;

    container.innerHTML = `
      <section class="page">
        <header class="page-head">
          <div>
            <h1 class="page-head__title" tabindex="-1">Pembayaran Tagihan</h1>
            <p class="page-head__desc">Bayar listrik, air, internet, dan biaya seminar dalam satu alur yang sama.</p>
          </div>
        </header>
        ${tabsHtml(billerId)}
        <div class="split">
          <div class="card card--form">
            <form id="bill-form" novalidate>
              <div class="card__title">
                <span class="card__title-icon">${R.icon(biller.icon, { size: 20 })}</span>
                <div><h2>${esc(biller.fullName)}</h2><p>Cek tagihan sebelum membayar.</p></div>
              </div>
              <div class="field">
                <label class="field__label" for="bill-id">${esc(biller.idLabel)} <span class="req" aria-hidden="true">*</span></label>
                <input id="bill-id" name="bill-id" class="input input--lg mono" autocomplete="off"
                  inputmode="${biller.inputMode}" maxlength="${biller.maxLength + 4}" placeholder="${esc(biller.placeholder)}"
                  aria-describedby="bill-id-hint" required>
                <p class="field__hint" id="bill-id-hint">${esc(biller.hint)}</p>
                <p class="field__error" id="bill-id-error" hidden></p>
              </div>
              <button type="submit" class="btn btn--primary btn--block" id="bill-check">${R.icon('search', { size: 18 })}Cek Tagihan</button>
            </form>
            ${sampleChips(billerId)}
          </div>
          <div class="card card--result" id="bill-result" aria-live="polite">${idleState(biller)}</div>
        </div>
      </section>`;

    const form = utils.qs('#bill-form', container);
    const input = utils.qs('#bill-id', container);
    const checkBtn = utils.qs('#bill-check', container);
    const result = utils.qs('#bill-result', container);

    input.addEventListener('input', () => {
      if (billerId === 'event') input.value = input.value.toUpperCase();
      UI.clearFieldError(input);
    });

    const showBill = (customer) => {
      if (Billing.isPaid(billerId, customer)) {
        result.innerHTML = paidView(biller, customer);
        const receiptBtn = utils.qs('[data-action="receipt"]', result);
        if (receiptBtn) {
          receiptBtn.addEventListener('click', () => {
            const tx = Storage.getTransaction(Storage.getBillPayment(Billing.key(billerId, customer)));
            if (tx) Receipt.show(tx);
            else UI.toast('warning', 'Bukti tidak tersedia', 'Riwayat transaksi ini sudah dihapus.');
          });
        }
        utils.qs('[data-action="again"]', result).addEventListener('click', () => {
          input.value = '';
          result.innerHTML = idleState(biller);
          input.focus();
        });
        return;
      }

      result.innerHTML = unpaidView(biller, customer);
      const payForm = utils.qs('[data-pay-form]', result);
      const totalEl = utils.qs('[data-pay-total]', result);
      const feeEl = utils.qs('[data-pay-fee]', result);
      const payBtn = utils.qs('[data-action="pay"]', result);

      Checkout.bindMethodPicker(payForm, (method) => {
        if (!method) return;
        totalEl.textContent = rp(Billing.total(customer) + method.fee);
        feeEl.textContent = `Termasuk biaya admin ${rp(method.fee)}`;
      }, 'bill-method');

      payForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const sel = Checkout.readMethod(payForm, 'bill-method');
        const check = Validation.paymentMethod(sel.methodId, sel.bankId);
        if (!check.valid) { Checkout.showMethodError(payForm, check.message, 'bill-method'); UI.toast('error', 'Metode pembayaran belum dipilih', check.message); return; }

        payBtn.disabled = true;
        const started = Checkout.start({
          category: billerId,
          title: `Tagihan ${biller.name}`,
          subtitle: `${customer.name} · ${customer.id}`,
          details: [
            [biller.idLabel, customer.id],
            [biller.nameLabel, customer.name],
            [biller.addressLabel, customer.address],
            [biller.periodLabel, customer.period],
            ['Jatuh Tempo', utils.formatDate(customer.dueDate)],
            ...customer.extra,
          ],
          lines: [['Tagihan Pokok', customer.principal], ['Denda', customer.penalty]],
          amount: Billing.total(customer),
          billKeys: [Billing.key(billerId, customer)],
          preCheck: () => (Billing.isPaid(billerId, customer) ? 'Tagihan ini sudah lunas. Pembayaran ganda dicegah.' : null),
          onSuccess: () => {
            if (token !== renderToken) return;
            showBill(customer);
            const samples = utils.qs('.samples', container);
            if (samples) samples.outerHTML = sampleChips(billerId); // perbarui titik status lunas
          },
          onFinish: () => { if (document.contains(payBtn)) payBtn.disabled = false; },
        }, sel);
        if (started !== true) payBtn.disabled = false;
      });
    };

    const check = async () => {
      const v = Validation.customerId(billerId, input.value);
      if (!v.valid) {
        UI.setFieldError(input, v.message);
        result.innerHTML = idleState(biller);
        input.focus();
        return;
      }
      input.value = v.value;
      UI.setButtonLoading(checkBtn, true, 'Mengecek...');
      result.innerHTML = UI.loadingBlock(`Mengecek tagihan ${biller.name}...`);
      await utils.delay(CHECK_DELAY_MS);
      if (token !== renderToken) return; // pengguna sudah pindah halaman/tab
      UI.setButtonLoading(checkBtn, false);

      const customer = Billing.find(billerId, v.value);
      if (!customer) {
        result.innerHTML = UI.stateBlock({
          type: 'error',
          icon: 'search',
          title: `${biller.idLabel} tidak ditemukan`,
          message: `Tidak ada tagihan ${biller.name} untuk ${v.value}. Periksa kembali nomor Anda atau gunakan data simulasi di bawah formulir.`,
          actions: '<a class="btn btn--secondary btn--sm" href="#/panduan">Lihat Data Simulasi</a>',
        });
        UI.toast('error', 'Data tidak ditemukan', `${biller.idLabel} ${v.value} tidak terdaftar.`);
        return;
      }
      showBill(customer);
    };

    form.addEventListener('submit', (e) => { e.preventDefault(); check(); });
    // Delegasi: tetap berfungsi setelah daftar contoh dirender ulang
    utils.qs('.card--form', container).addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sample]');
      if (!btn) return;
      input.value = btn.dataset.sample;
      UI.clearFieldError(input);
      check();
    });

    if (query.id) {
      input.value = query.id;
      check();
    }
    return true;
  };

  R.Pages = R.Pages || {};
  R.Pages.bills = {
    title: 'Pembayaran Tagihan',
    render,
    destroy() { renderToken += 1; },
  };
})();
