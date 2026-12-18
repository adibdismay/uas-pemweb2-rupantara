/**
 * Rupantara — checkout.js
 * Alur pembayaran bersama untuk SEMUA layanan (tagihan, SPP, pulsa, paket data):
 *
 *   pilih metode -> [validasi] -> modal konfirmasi (cek saldo)
 *   -> instruksi bayar sesuai metode (VA / QRIS / Teller) + batas waktu
 *   -> verifikasi (loading) -> simpan atomik -> bukti transaksi + cetak struk
 *
 * Satu checkout aktif dalam satu waktu + checkoutId unik => tidak ada transaksi ganda.
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});
  const { utils, data, UI, Storage, Validation, Receipt } = R;
  const esc = utils.escapeHtml;
  const rp = utils.formatRupiah;

  const VERIFY_DELAY_MS = 1600;
  let activeCheckout = null;

  const getMethod = (id) => data.paymentMethods.find((m) => m.id === id) || null;

  /* ================= PEMILIH METODE (komponen form) ================= */
  const renderMethodPicker = (name = 'method') => `
    <fieldset class="method-picker" data-method-picker>
      <legend class="field__label">Metode Pembayaran <span class="req" aria-hidden="true">*</span></legend>
      <div class="method-picker__grid">
        ${data.paymentMethods.map((m) => `
          <label class="method-card">
            <input type="radio" name="${name}" value="${m.id}" class="method-card__input">
            <span class="method-card__box">
              <span class="method-card__icon">${R.icon(m.icon, { size: 22 })}</span>
              <span class="method-card__text">
                <span class="method-card__name">${esc(m.name)}</span>
                <span class="method-card__desc">${esc(m.desc)}</span>
              </span>
              <span class="method-card__fee">Admin ${rp(m.fee)}</span>
              <span class="method-card__check">${R.icon('check', { size: 14 })}</span>
            </span>
          </label>`).join('')}
      </div>
      <div class="field method-picker__bank" data-bank-field hidden>
        <label class="field__label" for="${name}-bank">Bank Virtual Account</label>
        <div class="bank-chips" role="radiogroup" aria-label="Pilih bank">
          ${getMethod('va').banks.map((b) => `
            <label class="chip">
              <input type="radio" name="${name}-bank" value="${b.id}" id="${name}-bank-${b.id}">
              <span>${esc(b.name)}</span>
            </label>`).join('')}
        </div>
        <p class="field__error" id="${name}-bank-error" hidden></p>
      </div>
      <p class="field__error" id="${name}-error" hidden></p>
    </fieldset>`;

  const readMethod = (root, name = 'method') => {
    const methodId = root.querySelector(`input[name="${name}"]:checked`)?.value || '';
    const bankId = root.querySelector(`input[name="${name}-bank"]:checked`)?.value || '';
    return { methodId, bankId };
  };

  /** Pasang perilaku: tampilkan pilihan bank saat VA, panggil onChange untuk hitung ulang biaya. */
  const bindMethodPicker = (root, onChange = () => {}, name = 'method') => {
    const picker = root.querySelector('[data-method-picker]');
    if (!picker) return;
    const bankField = picker.querySelector('[data-bank-field]');
    picker.addEventListener('change', () => {
      const { methodId } = readMethod(root, name);
      bankField.hidden = methodId !== 'va';
      picker.classList.remove('has-error');
      const err = picker.querySelector(`#${name}-error`);
      if (err) { err.hidden = true; err.textContent = ''; }
      const bankErr = picker.querySelector(`#${name}-bank-error`);
      if (bankErr) { bankErr.hidden = true; bankErr.textContent = ''; }
      onChange(getMethod(methodId));
    });
  };

  const showMethodError = (root, message, name = 'method') => {
    const picker = root.querySelector('[data-method-picker]');
    if (!picker) return;
    const isBank = message.toLowerCase().includes('bank');
    const err = picker.querySelector(isBank ? `#${name}-bank-error` : `#${name}-error`);
    picker.classList.add('has-error');
    if (err) { err.textContent = message; err.hidden = false; }
    picker.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  /* ================= REFERENSI PEMBAYARAN ================= */
  const createReference = (method, bank) => {
    if (method.id === 'va') {
      return { label: `Nomor Virtual Account ${bank.name}`, value: bank.prefix + utils.randomDigits(16 - bank.prefix.length) };
    }
    if (method.id === 'qris') {
      return { label: 'Ref. QRIS', value: `QR${utils.randomAlnum(12)}` };
    }
    return { label: 'Kode Bayar Teller', value: utils.randomDigits(14) };
  };

  /* ================= QR (qrcode.js bila tersedia, cadangan offline bila tidak) ================= */
  const drawQr = (container, text) => {
    container.innerHTML = '';
    if (typeof window.QRCode === 'function') {
      try {
        // eslint-disable-next-line no-new
        new window.QRCode(container, { text, width: 184, height: 184, colorDark: '#0B2420', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M });
        return;
      } catch (err) { console.warn('QRCode gagal, memakai pola cadangan', err); }
    }
    // Cadangan: pola deterministik bergaya QR (hanya visual simulasi).
    const size = 25;
    const cell = 7;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size * cell;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Kode QR simulasi');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    let seed = utils.hashString(text);
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const inFinder = (x, y) => [[0, 0], [size - 7, 0], [0, size - 7]].some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
    ctx.fillStyle = '#0B2420';
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (!inFinder(x, y) && rand() > 0.52) ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
    [[0, 0], [size - 7, 0], [0, size - 7]].forEach(([fx, fy]) => {
      ctx.fillRect(fx * cell, fy * cell, 7 * cell, 7 * cell);
      ctx.fillStyle = '#fff';
      ctx.fillRect((fx + 1) * cell, (fy + 1) * cell, 5 * cell, 5 * cell);
      ctx.fillStyle = '#0B2420';
      ctx.fillRect((fx + 2) * cell, (fy + 2) * cell, 3 * cell, 3 * cell);
    });
    container.appendChild(canvas);
  };

  /* ================= TAMPILAN TIAP TAHAP ================= */
  const summaryRows = (order, method, bank) => `
    <dl class="summary">
      ${order.details.map(([l, v]) => `<div class="summary__row"><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join('')}
      ${(order.lines || []).map(([l, v]) => `<div class="summary__row"><dt>${esc(l)}</dt><dd>${rp(v)}</dd></div>`).join('')}
      <div class="summary__row summary__row--sep"><dt>Subtotal</dt><dd>${rp(order.amount)}</dd></div>
      <div class="summary__row"><dt>Biaya Admin (${esc(method.name)}${bank ? ` ${esc(bank.name)}` : ''})</dt><dd>${rp(method.fee)}</dd></div>
      <div class="summary__row summary__row--total"><dt>Total Bayar</dt><dd>${rp(order.amount + method.fee)}</dd></div>
    </dl>`;

  const confirmView = (order, method, bank, balance) => {
    const total = order.amount + method.fee;
    const enough = balance >= total;
    return `
      <div class="checkout">
        <div class="checkout__head">
          <span class="checkout__cat">${R.icon(data.categories[order.category].icon, { size: 20 })}</span>
          <div>
            <p class="checkout__title">${esc(order.title)}</p>
            ${order.subtitle ? `<p class="checkout__sub">${esc(order.subtitle)}</p>` : ''}
          </div>
        </div>
        ${summaryRows(order, method, bank)}
        <div class="balance-check ${enough ? 'is-ok' : 'is-short'}">
          <div><span>Saldo simulasi</span><strong>${rp(balance)}</strong></div>
          <div><span>Sisa setelah bayar</span><strong>${enough ? rp(balance - total) : '—'}</strong></div>
        </div>
        ${enough ? '' : `
          <div class="alert alert--danger" role="alert">
            ${R.icon('alertCircle', { size: 18 })}
            <div><strong>Saldo tidak mencukupi.</strong> Kurang ${rp(total - balance)}. Isi saldo simulasi terlebih dahulu.</div>
          </div>`}
      </div>`;
  };

  const instructionView = (method, bank, ref, total, expiresInSec) => {
    const timer = `<p class="pay-timer">${R.icon('clock', { size: 16 })} Selesaikan dalam <strong data-countdown>${formatCountdown(expiresInSec)}</strong></p>`;
    const steps = {
      va: [`Buka aplikasi m-banking/ATM ${bank?.name || ''}.`, 'Pilih menu Transfer → Virtual Account.', 'Masukkan nomor VA di atas, periksa nama & nominal.', 'Konfirmasi transfer, lalu tekan "Saya Sudah Bayar".'],
      qris: ['Buka e-wallet atau m-banking yang mendukung QRIS.', 'Pindai kode QR di atas.', 'Pastikan nominal sesuai, lalu konfirmasi.', 'Tekan "Saya Sudah Bayar" setelah selesai.'],
      teller: ['Kunjungi teller bank atau kasir gerai mitra.', 'Tunjukkan kode bayar di atas kepada petugas.', 'Bayar tunai sesuai total tagihan.', 'Tekan "Saya Sudah Bayar" setelah menerima bukti.'],
    }[method.id];

    let hero = '';
    if (method.id === 'qris') {
      hero = `
        <div class="pay-qr">
          <div class="pay-qr__code" data-qr></div>
          <p class="pay-qr__label">QRIS · NMID ID20260000${esc(ref.value.slice(-6))}</p>
        </div>`;
    } else {
      hero = `
        <div class="pay-code">
          <span class="pay-code__label">${esc(ref.label)}</span>
          <span class="pay-code__value" data-ref>${esc(utils.groupDigits(ref.value))}</span>
          <button type="button" class="btn btn--secondary btn--sm" data-action="copy">${R.icon('copy', { size: 16 })}Salin</button>
        </div>`;
    }

    return `
      <div class="pay-instruction">
        <div class="pay-instruction__total">
          <span>Total yang harus dibayar</span>
          <strong>${rp(total)}</strong>
        </div>
        ${hero}
        ${timer}
        <ol class="pay-steps">${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
        <p class="pay-note">${R.icon('info', { size: 16 })} Ini simulasi: tidak ada transfer sungguhan. Tekan "Saya Sudah Bayar" untuk mensimulasikan pembayaran diterima.</p>
      </div>`;
  };

  const formatCountdown = (sec) => {
    const s = Math.max(0, sec);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  /* ================= ALUR UTAMA ================= */
  /**
   * order: {
   *   category, title, subtitle, details: [[label, value]], lines: [[label, amount]],
   *   amount, billKeys, installmentCodes,
   *   preCheck(): string|null  — validasi ulang tepat sebelum bayar (mis. sudah lunas),
   *   onSuccess(tx), onFinish()
   * }
   * methodSel: { methodId, bankId }
   */
  const start = (order, methodSel) => {
    if (activeCheckout) {
      UI.toast('warning', 'Pembayaran sedang berlangsung', 'Selesaikan atau batalkan pembayaran yang sedang dibuka.');
      return false;
    }
    const check = Validation.paymentMethod(methodSel.methodId, methodSel.bankId);
    if (!check.valid) {
      UI.toast('error', 'Metode pembayaran belum lengkap', check.message);
      return { error: check.message };
    }
    const preError = typeof order.preCheck === 'function' ? order.preCheck() : null;
    if (preError) {
      UI.toast('error', 'Pembayaran tidak dapat diproses', preError);
      return { error: preError };
    }

    const method = check.value;
    const bank = method.id === 'va' ? method.banks.find((b) => b.id === methodSel.bankId) : null;
    const total = order.amount + method.fee;
    const checkoutId = `CO-${Date.now()}-${utils.randomAlnum(4)}`;

    let stage = 'confirm';
    let timerId = null;
    let ref = null;
    let remaining = method.expiresInSec;

    const ctx = { stage: () => stage };
    activeCheckout = ctx;

    const stopTimer = () => { if (timerId) { clearInterval(timerId); timerId = null; } };

    const modal = UI.openModal({
      title: 'Konfirmasi Pembayaran',
      size: 'md',
      className: 'modal--checkout',
      body: '',
      onClose: () => {
        stopTimer();
        activeCheckout = null;
        if (stage === 'instruction') {
          UI.toast('info', 'Pembayaran dibatalkan', 'Tidak ada transaksi yang dicatat.');
        }
        if (typeof order.onFinish === 'function') order.onFinish(stage);
      },
    });

    const buildTx = () => ({
      id: utils.generateTxId(),
      checkoutId,
      createdAt: new Date().toISOString(),
      category: order.category,
      title: order.title,
      subtitle: order.subtitle || '',
      details: order.details,
      lines: order.lines || [],
      amount: order.amount,
      fee: method.fee,
      total,
      method: { id: method.id, name: method.name, bankId: bank?.id || null, bankName: bank?.name || null },
      reference: ref ? ref.value : null,
      referenceLabel: ref ? ref.label : null,
      billKeys: order.billKeys || [],
      installmentCodes: order.installmentCodes || [],
    });

    /* ---- Tahap 1: konfirmasi ---- */
    const renderConfirm = () => {
      stage = 'confirm';
      const balance = Storage.getBalance();
      const enough = balance >= total;
      modal.setTitle('Konfirmasi Pembayaran');
      modal.setBody(confirmView(order, method, bank, balance));
      modal.setFooter(`
        <button type="button" class="btn btn--ghost" data-action="cancel">Batal</button>
        ${enough
          ? `<button type="button" class="btn btn--primary" data-action="confirm" autofocus>${R.icon('shield', { size: 18 })}Konfirmasi & Bayar ${rp(total)}</button>`
          : `<button type="button" class="btn btn--primary" data-action="topup">${R.icon('plus', { size: 18 })}Isi Saldo Simulasi</button>`}`);
      modal.dialog.querySelector('[data-action="cancel"]').addEventListener('click', () => modal.close());
      const confirmBtn = modal.dialog.querySelector('[data-action="confirm"]');
      if (confirmBtn) confirmBtn.addEventListener('click', renderInstruction, { once: true });
      const topupBtn = modal.dialog.querySelector('[data-action="topup"]');
      if (topupBtn) topupBtn.addEventListener('click', () => openTopup({ onDone: () => { if (modal.isOpen && stage === 'confirm') renderConfirm(); } }));
    };

    /* ---- Tahap 2: instruksi pembayaran ---- */
    const renderInstruction = () => {
      // Validasi ulang sebelum menerbitkan kode bayar (mungkin sudah dibayar di tab lain).
      const again = typeof order.preCheck === 'function' ? order.preCheck() : null;
      if (again) { renderResult({ ok: false, error: again }); return; }

      stage = 'instruction';
      ref = createReference(method, bank);
      remaining = method.expiresInSec;
      modal.setTitle(`Bayar dengan ${method.name}${bank ? ` ${bank.name}` : ''}`);
      modal.setBody(instructionView(method, bank, ref, total, remaining));
      modal.setFooter(`
        <button type="button" class="btn btn--ghost" data-action="cancel">Batalkan</button>
        <button type="button" class="btn btn--primary" data-action="paid" autofocus>${R.icon('checkCircle', { size: 18 })}Saya Sudah Bayar</button>`);

      if (method.id === 'qris') {
        drawQr(modal.dialog.querySelector('[data-qr]'), `RUPANTARA|SIMULASI|${ref.value}|${total}`);
      }
      const copyBtn = modal.dialog.querySelector('[data-action="copy"]');
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const ok = await utils.copyText(ref.value);
          UI.toast(ok ? 'success' : 'warning', ok ? 'Disalin' : 'Gagal menyalin', ok ? `${ref.label} disalin ke clipboard.` : 'Salin kode secara manual.');
        });
      }
      modal.dialog.querySelector('[data-action="cancel"]').addEventListener('click', async () => {
        const yes = await UI.confirm({
          title: 'Batalkan pembayaran?',
          message: 'Kode pembayaran ini akan dibatalkan dan tidak ada transaksi yang dicatat.',
          confirmText: 'Ya, batalkan', cancelText: 'Lanjutkan bayar', tone: 'danger',
        });
        if (yes && modal.isOpen && stage === 'instruction') modal.close('cancel');
      });
      modal.dialog.querySelector('[data-action="paid"]').addEventListener('click', verify, { once: true });

      const countdownEl = modal.dialog.querySelector('[data-countdown]');
      timerId = setInterval(() => {
        remaining -= 1;
        if (countdownEl) countdownEl.textContent = formatCountdown(remaining);
        if (remaining <= 0) expire();
      }, 1000);
    };

    /* ---- Tahap 3: verifikasi & simpan ---- */
    const verify = async () => {
      if (stage !== 'instruction') return;
      stopTimer();
      stage = 'processing';
      modal.lock(true);
      modal.setTitle('Memverifikasi Pembayaran');
      modal.setBody(UI.loadingBlock('Memverifikasi pembayaran Anda...'));
      modal.setFooter('');
      await utils.delay(VERIFY_DELAY_MS);

      const again = typeof order.preCheck === 'function' ? order.preCheck() : null;
      const result = again
        ? { ok: false, error: again }
        : Storage.recordPayment({ tx: buildTx(), billKeys: order.billKeys || [], installmentCodes: order.installmentCodes || [] });
      modal.lock(false);
      renderResult(result);
    };

    const expire = () => {
      if (stage !== 'instruction') return;
      stopTimer();
      const tx = { ...buildTx(), statusReason: 'Batas waktu pembayaran habis sebelum dana diterima.' };
      const result = Storage.recordFailed(tx);
      stage = 'done';
      renderFailed(result.ok ? result.value : tx, 'Batas waktu pembayaran habis');
    };

    /* ---- Tahap 4: hasil ---- */
    const renderResult = (result) => {
      stage = 'done';
      if (result.ok) {
        const tx = result.value;
        modal.setTitle('Pembayaran Berhasil');
        modal.setBody(`
          <div class="success-burst" aria-hidden="true">${R.icon('checkCircle', { size: 40 })}</div>
          ${Receipt.render(tx)}`);
        modal.setFooter(`
          <button type="button" class="btn btn--ghost" data-action="history">Lihat Riwayat</button>
          <button type="button" class="btn btn--secondary" data-action="close">Selesai</button>
          <button type="button" class="btn btn--primary" data-action="print">${R.icon('printer', { size: 18 })}Cetak Struk</button>`);
        modal.dialog.querySelector('[data-action="print"]').addEventListener('click', () => Receipt.print(tx));
        modal.dialog.querySelector('[data-action="close"]').addEventListener('click', () => modal.close('done'));
        modal.dialog.querySelector('[data-action="history"]').addEventListener('click', () => {
          modal.close('done');
          window.location.hash = '#/riwayat';
        });
        UI.toast('success', 'Pembayaran berhasil', `${order.title} · ${rp(tx.total)}`);
        if (typeof order.onSuccess === 'function') order.onSuccess(tx);
      } else {
        modal.setTitle('Pembayaran Tidak Diproses');
        modal.setBody(UI.stateBlock({ type: 'error', icon: 'alertCircle', title: 'Pembayaran tidak dapat diproses', message: result.error }));
        modal.setFooter('<button type="button" class="btn btn--primary" data-action="close">Mengerti</button>');
        modal.dialog.querySelector('[data-action="close"]').addEventListener('click', () => modal.close('done'));
        UI.toast('error', 'Pembayaran gagal', result.error);
        if (typeof order.onError === 'function') order.onError(result.error);
      }
    };

    const renderFailed = (tx, title) => {
      modal.setTitle('Pembayaran Gagal');
      modal.setBody(`
        ${UI.stateBlock({ type: 'error', icon: 'clock', title, message: 'Transaksi dicatat sebagai GAGAL di riwayat. Saldo Anda tidak terpotong.' })}
        ${Receipt.render(tx)}`);
      modal.setFooter('<button type="button" class="btn btn--primary" data-action="close">Tutup</button>');
      modal.dialog.querySelector('[data-action="close"]').addEventListener('click', () => modal.close('done'));
      UI.toast('error', 'Pembayaran kedaluwarsa', 'Silakan buat pembayaran baru.');
    };

    renderConfirm();
    // Ekspos untuk pengujian otomatis (mensimulasikan habis waktu tanpa menunggu).
    ctx.forceExpire = expire;
    return true;
  };

  /* ================= ISI SALDO SIMULASI ================= */
  const openTopup = ({ onDone } = {}) => {
    const modal = UI.openModal({
      title: 'Isi Saldo Simulasi',
      size: 'sm',
      body: `
        <form class="topup" novalidate>
          <p class="muted">Saldo ini hanya untuk simulasi, tidak ada uang sungguhan.</p>
          <div class="preset-grid" role="group" aria-label="Pilih nominal cepat">
            ${data.topupPresets.map((v) => `<button type="button" class="preset" data-value="${v}">${rp(v)}</button>`).join('')}
          </div>
          <div class="field">
            <label class="field__label" for="topup-amount">Nominal lain</label>
            <div class="input-affix">
              <span class="input-affix__prefix">Rp</span>
              <input id="topup-amount" class="input" inputmode="numeric" autocomplete="off" placeholder="Min ${rp(data.TOPUP_MIN).replace('Rp ', '')}">
            </div>
            <p class="field__hint">Minimal ${rp(data.TOPUP_MIN)}, maksimal ${rp(data.TOPUP_MAX)}.</p>
            <p class="field__error" id="topup-amount-error" hidden></p>
          </div>
        </form>`,
      footer: `
        <button type="button" class="btn btn--ghost" data-action="cancel">Batal</button>
        <button type="button" class="btn btn--primary" data-action="submit">${R.icon('plus', { size: 18 })}Isi Saldo</button>`,
    });

    const input = modal.dialog.querySelector('#topup-amount');
    const form = modal.dialog.querySelector('form');
    const submitBtn = modal.dialog.querySelector('[data-action="submit"]');
    const formatInput = () => {
      const digits = input.value.replace(/\D/g, '').replace(/^0+/, '');
      input.value = digits ? Number(digits).toLocaleString('id-ID') : '';
    };
    input.addEventListener('input', () => {
      formatInput();
      UI.clearFieldError(input);
      utils.qsa('.preset', modal.dialog).forEach((b) => b.classList.toggle('is-active', Number(b.dataset.value) === Number(input.value.replace(/\D/g, ''))));
    });
    utils.qsa('.preset', modal.dialog).forEach((btn) => btn.addEventListener('click', () => {
      input.value = Number(btn.dataset.value).toLocaleString('id-ID');
      utils.qsa('.preset', modal.dialog).forEach((b) => b.classList.toggle('is-active', b === btn));
      UI.clearFieldError(input);
    }));
    modal.dialog.querySelector('[data-action="cancel"]').addEventListener('click', () => modal.close());

    const submit = async () => {
      const result = Validation.topupAmount(input.value.replace(/\D/g, ''));
      if (!result.valid) { UI.setFieldError(input, result.message); input.focus(); return; }
      UI.setButtonLoading(submitBtn, true, 'Memproses...');
      modal.lock(true);
      await utils.delay(700);
      const tx = {
        id: utils.generateTxId(),
        createdAt: new Date().toISOString(),
        category: 'topup',
        title: 'Isi Saldo Simulasi',
        subtitle: 'Penambahan saldo demo',
        details: [['Keterangan', 'Isi saldo simulasi']],
        lines: [],
        amount: result.value,
        fee: 0,
        total: result.value,
        method: { id: 'sim', name: 'Saldo Simulasi' },
        reference: `TOP${utils.randomDigits(10)}`,
        referenceLabel: 'Kode Referensi',
      };
      const saved = Storage.topUp(tx);
      modal.lock(false);
      UI.setButtonLoading(submitBtn, false);
      if (!saved.ok) { UI.setFieldError(input, saved.error); return; }
      modal.close('done');
      UI.toast('success', 'Saldo berhasil ditambahkan', `+${rp(tx.total)} · Saldo kini ${rp(Storage.getBalance())}`);
      if (typeof onDone === 'function') onDone(saved.value);
    };
    submitBtn.addEventListener('click', submit);
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    return modal;
  };

  R.Checkout = {
    renderMethodPicker,
    bindMethodPicker,
    readMethod,
    showMethodError,
    getMethod,
    start,
    openTopup,
    /** Untuk pengujian: akses checkout aktif. */
    get active() { return activeCheckout; },
  };
})();
