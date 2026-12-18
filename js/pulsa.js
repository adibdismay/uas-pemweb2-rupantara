/**
 * Rupantara — pulsa.js
 * Halaman Pulsa & Paket Data: validasi nomor HP (08, 10–13 digit), deteksi provider
 * berdasarkan prefix secara langsung, pilihan nominal/paket, preview, dan checkout.
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});
  const { utils, data, UI, Validation, Checkout } = R;
  const esc = utils.escapeHtml;
  const rp = utils.formatRupiah;

  let renderToken = 0;

  const formatNominal = (n) => n.toLocaleString('id-ID');

  const render = (container, params, query) => {
    const token = ++renderToken;
    const mode = params[0] === 'data' ? 'paket' : 'pulsa';
    if (params[0] && params[0] !== 'data') return false;

    // State lokal halaman
    const state = { phone: '', provider: null, product: null, method: null };

    container.innerHTML = `
      <section class="page">
        <header class="page-head">
          <div>
            <h1 class="page-head__title" tabindex="-1">Pulsa & Paket Data</h1>
            <p class="page-head__desc">Provider terdeteksi otomatis dari nomor HP. Mendukung Telkomsel, XL, Indosat, Tri, Smartfren, dan Axis.</p>
          </div>
        </header>
        <div class="split split--wide">
          <div class="card">
            <div class="field">
              <label class="field__label" for="phone">Nomor HP <span class="req" aria-hidden="true">*</span></label>
              <div class="phone-input">
                <span class="phone-input__icon">${R.icon('smartphone', { size: 20 })}</span>
                <input id="phone" class="input input--lg mono" type="tel" inputmode="numeric" autocomplete="tel"
                  maxlength="16" placeholder="08xx xxxx xxxx" aria-describedby="phone-hint phone-provider">
                <span class="provider-badge" id="phone-provider" aria-live="polite" hidden></span>
              </div>
              <p class="field__hint" id="phone-hint">Diawali 08, panjang 10–13 digit. Format +62 otomatis diubah.</p>
              <p class="field__error" id="phone-error" hidden></p>
            </div>

            <nav class="tabs tabs--compact" role="tablist" aria-label="Jenis produk">
              <a href="#/pulsa" role="tab" class="tab ${mode === 'pulsa' ? 'is-active' : ''}" aria-selected="${mode === 'pulsa'}" data-mode="pulsa">${R.icon('smartphone', { size: 18 })}<span>Pulsa</span></a>
              <a href="#/pulsa/data" role="tab" class="tab ${mode === 'paket' ? 'is-active' : ''}" aria-selected="${mode === 'paket'}" data-mode="paket">${R.icon('signal', { size: 18 })}<span>Paket Data</span></a>
            </nav>

            <div id="product-area" aria-live="polite"></div>
            <p class="field__error" id="product-error" hidden></p>

            <div class="samples">
              <p class="samples__label">${R.icon('sparkles', { size: 14 })} Contoh nomor per provider:</p>
              <div class="samples__list">
                ${data.providers.map((p) => `<button type="button" class="sample-chip" data-sample="${p.prefixes[0]}12345678"><span class="provider-dot" style="--p:${p.color}"></span>${esc(p.name)}</button>`).join('')}
              </div>
            </div>
          </div>

          <aside class="card summary-card" aria-label="Preview transaksi">
            <h2 class="card__heading">Preview Transaksi</h2>
            <div id="preview"></div>
            <form id="pulsa-pay" novalidate>
              ${Checkout.renderMethodPicker('pulsa-method')}
              <div class="pay-bar pay-bar--stack">
                <div class="pay-bar__total">
                  <span>Total bayar</span>
                  <strong id="pulsa-total">${rp(0)}</strong>
                  <small id="pulsa-fee">Lengkapi nomor, produk, dan metode</small>
                </div>
                <button type="submit" class="btn btn--primary btn--lg btn--block" id="pulsa-submit">${R.icon('shield', { size: 18 })}Beli Sekarang</button>
              </div>
            </form>
          </aside>
        </div>
      </section>`;

    const input = utils.qs('#phone', container);
    const badge = utils.qs('#phone-provider', container);
    const productArea = utils.qs('#product-area', container);
    const productError = utils.qs('#product-error', container);
    const preview = utils.qs('#preview', container);
    const payForm = utils.qs('#pulsa-pay', container);
    const totalEl = utils.qs('#pulsa-total', container);
    const feeEl = utils.qs('#pulsa-fee', container);
    const submitBtn = utils.qs('#pulsa-submit', container);

    // Pertahankan nomor saat berpindah tab Pulsa <-> Paket Data
    utils.qsa('[data-mode]', container).forEach((a) => a.addEventListener('click', (e) => {
      if (!state.phone) return;
      e.preventDefault();
      window.location.hash = `${a.getAttribute('href')}?phone=${encodeURIComponent(state.phone)}`;
    }));

    const setProductError = (msg) => {
      productError.textContent = msg;
      productError.hidden = !msg;
    };

    /* ---------- produk ---------- */
    const renderProducts = () => {
      if (mode === 'pulsa') {
        productArea.innerHTML = `
          <div class="product-grid" role="radiogroup" aria-label="Nominal pulsa">
            ${data.pulsaNominals.map((n) => `
              <label class="product-card">
                <input type="radio" name="product" value="${n.nominal}">
                <span class="product-card__box">
                  <span class="product-card__label">Pulsa</span>
                  <span class="product-card__value">${formatNominal(n.nominal)}</span>
                  <span class="product-card__price">Harga ${rp(n.price)}</span>
                </span>
              </label>`).join('')}
          </div>`;
      } else if (!state.provider) {
        productArea.innerHTML = UI.stateBlock({
          type: 'empty', icon: 'signal',
          title: 'Masukkan nomor HP dulu',
          message: 'Paket data berbeda untuk tiap provider. Daftar paket muncul setelah provider terdeteksi.',
        });
      } else {
        const list = data.dataPackages[state.provider.id];
        productArea.innerHTML = `
          <div class="package-list" role="radiogroup" aria-label="Paket data ${esc(state.provider.name)}">
            ${list.map((p) => `
              <label class="package-card">
                <input type="radio" name="product" value="${esc(p.id)}">
                <span class="package-card__box">
                  <span class="package-card__quota">${esc(p.quota)}</span>
                  <span class="package-card__info">
                    <span class="package-card__name">${esc(p.name)}</span>
                    <span class="package-card__meta">${R.icon('clock', { size: 14 })}${esc(p.validity)} · ${esc(p.note)}</span>
                  </span>
                  <span class="package-card__price">${rp(p.price)}</span>
                </span>
              </label>`).join('')}
          </div>`;
      }
      utils.qsa('input[name="product"]', productArea).forEach((r) => r.addEventListener('change', () => {
        state.product = mode === 'pulsa'
          ? { type: 'pulsa', ...data.pulsaNominals.find((n) => String(n.nominal) === r.value) }
          : { type: 'paket', ...data.dataPackages[state.provider.id].find((p) => p.id === r.value) };
        setProductError('');
        updatePreview();
      }));
    };

    /* ---------- preview ---------- */
    const updatePreview = () => {
      const p = state.product;
      const rows = [
        ['Nomor HP', state.phone ? utils.formatPhone(state.phone) : '—'],
        ['Provider', state.provider ? state.provider.name : '—'],
        ['Produk', p ? (p.type === 'pulsa' ? `Pulsa ${formatNominal(p.nominal)}` : `${p.name}`) : '—'],
      ];
      if (p && p.type === 'paket') rows.push(['Masa Aktif', p.validity]);
      const price = p ? p.price : 0;
      const fee = p && state.method ? state.method.fee : 0;
      preview.innerHTML = `
        <div class="preview ${p && state.provider ? 'is-ready' : ''}">
          ${state.provider ? `<span class="provider-pill" style="--p:${state.provider.color}">${esc(state.provider.name)}</span>` : ''}
          <dl class="summary">
            ${rows.map(([l, v]) => `<div class="summary__row"><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join('')}
            <div class="summary__row summary__row--sep"><dt>Harga</dt><dd>${rp(price)}</dd></div>
            <div class="summary__row"><dt>Biaya Admin</dt><dd>${state.method ? rp(state.method.fee) : '—'}</dd></div>
          </dl>
        </div>`;
      totalEl.textContent = rp(price + fee);
      feeEl.textContent = !p ? 'Lengkapi nomor, produk, dan metode'
        : (state.method ? `Termasuk biaya admin ${rp(state.method.fee)}` : 'Belum termasuk biaya admin');
    };

    /* ---------- nomor HP & deteksi provider ---------- */
    const onPhoneChange = () => {
      let v = input.value.replace(/[^\d+]/g, '');
      if (v.startsWith('+62')) v = `0${v.slice(3)}`;
      else if (v.startsWith('62')) v = `0${v.slice(2)}`;
      v = v.replace(/\D/g, '').slice(0, 13);
      if (input.value !== v) input.value = v;
      UI.clearFieldError(input);

      const previous = state.provider;
      state.phone = v;
      state.provider = Validation.detectProvider(v);

      if (state.provider) {
        badge.hidden = false;
        badge.className = 'provider-badge';
        badge.style.setProperty('--p', state.provider.color);
        badge.textContent = state.provider.name;
      } else if (v.length >= 4) {
        badge.hidden = false;
        badge.className = 'provider-badge is-unknown';
        badge.style.removeProperty('--p');
        badge.textContent = v.startsWith('08') ? 'Prefix tidak dikenal' : 'Harus diawali 08';
      } else {
        badge.hidden = true;
      }

      // Paket bergantung provider: muat ulang & reset pilihan saat provider berubah.
      if (mode === 'paket' && previous?.id !== state.provider?.id) {
        state.product = null;
        renderProducts();
      }
      updatePreview();
    };
    input.addEventListener('input', onPhoneChange);
    input.addEventListener('blur', () => {
      if (!input.value) return;
      const v = Validation.phone(input.value);
      if (!v.valid) UI.setFieldError(input, v.message);
      else if (!Validation.detectProvider(v.value)) UI.setFieldError(input, 'Prefix nomor tidak dikenali sebagai provider yang didukung.');
    });

    utils.qsa('[data-sample]', container).forEach((btn) => btn.addEventListener('click', () => {
      input.value = btn.dataset.sample;
      onPhoneChange();
      input.focus();
    }));

    Checkout.bindMethodPicker(payForm, (m) => { state.method = m; updatePreview(); }, 'pulsa-method');

    /* ---------- submit ---------- */
    payForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const phoneCheck = Validation.phone(input.value);
      if (!phoneCheck.valid) {
        UI.setFieldError(input, phoneCheck.message);
        UI.toast('error', 'Nomor HP tidak valid', phoneCheck.message);
        input.focus();
        return;
      }
      const provider = Validation.detectProvider(phoneCheck.value);
      if (!provider) {
        const msg = 'Prefix nomor tidak dikenali sebagai provider yang didukung.';
        UI.setFieldError(input, msg);
        UI.toast('error', 'Provider tidak dikenali', msg);
        input.focus();
        return;
      }
      if (!state.product) {
        const msg = mode === 'pulsa' ? 'Pilih nominal pulsa.' : 'Pilih paket data.';
        setProductError(msg);
        UI.toast('error', 'Produk belum dipilih', msg);
        productArea.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const sel = Checkout.readMethod(payForm, 'pulsa-method');
      const methodCheck = Validation.paymentMethod(sel.methodId, sel.bankId);
      if (!methodCheck.valid) {
        Checkout.showMethodError(payForm, methodCheck.message, 'pulsa-method');
        UI.toast('error', 'Metode pembayaran belum dipilih', methodCheck.message);
        return;
      }

      const p = state.product;
      const isPulsa = p.type === 'pulsa';
      submitBtn.disabled = true;
      const started = Checkout.start({
        category: isPulsa ? 'pulsa' : 'paket',
        title: isPulsa ? `Pulsa ${provider.name} ${formatNominal(p.nominal)}` : `Paket Data ${provider.name}`,
        subtitle: `${utils.formatPhone(phoneCheck.value)} · ${isPulsa ? `Rp ${formatNominal(p.nominal)}` : p.name}`,
        details: [
          ['Nomor HP', utils.formatPhone(phoneCheck.value)],
          ['Provider', provider.name],
          ['Produk', isPulsa ? `Pulsa ${formatNominal(p.nominal)}` : `${p.name} (${p.quota})`],
          ...(isPulsa ? [] : [['Masa Aktif', p.validity]]),
        ],
        lines: [[isPulsa ? 'Harga Pulsa' : 'Harga Paket', p.price]],
        amount: p.price,
        onSuccess: () => {
          if (token !== renderToken) return;
          state.product = null;
          utils.qsa('input[name="product"]', productArea).forEach((r) => { r.checked = false; });
          updatePreview();
        },
        onFinish: () => { if (document.contains(submitBtn)) submitBtn.disabled = false; },
      }, sel);
      if (started !== true) submitBtn.disabled = false;
    });

    renderProducts();
    if (query.phone) {
      input.value = query.phone;
      onPhoneChange();
    }
    updatePreview();
    return true;
  };

  R.Pages = R.Pages || {};
  R.Pages.pulsa = {
    title: 'Pulsa & Paket Data',
    render,
    destroy() { renderToken += 1; },
  };
})();
