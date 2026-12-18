/**
 * Rupantara — spp.js
 * Halaman Pembayaran SPP/UKT: cek NIM, daftar cicilan, pilih beberapa cicilan,
 * total otomatis, detail kode tagihan, dan pencegahan bayar ulang cicilan lunas.
 *
 * Aturan bisnis: cicilan dibayar BERURUTAN. Memilih cicilan ke-N otomatis memilih
 * cicilan belum lunas sebelumnya; membatalkan pilihan otomatis membatalkan cicilan sesudahnya.
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});
  const { utils, data, UI, Storage, Validation, Checkout, Receipt } = R;
  const esc = utils.escapeHtml;
  const rp = utils.formatRupiah;

  const CHECK_DELAY_MS = 1000;
  let renderToken = 0;

  /* ======================= STATUS CICILAN ======================= */
  const Spp = {
    findStudent: (nim) => data.students.find((s) => s.nim === nim) || null,
    isPaid: (inst) => inst.paid || Boolean(Storage.getInstallmentPayment(inst.code)),
    isOverdue: (inst, today = new Date()) => !Spp.isPaid(inst) && utils.isPastDue(inst.dueDate, today),
    unpaid: (student) => student.installments.filter((i) => !Spp.isPaid(i)),
    /** Semua cicilan belum lunas (untuk dashboard). */
    pending: () => data.students.flatMap((s) => Spp.unpaid(s).map((inst) => ({ student: s, inst }))),
  };
  R.Spp = Spp;

  /* ======================= TAMPILAN ======================= */
  const initials = (name) => name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  const profileCard = (student) => {
    const total = student.installments.length;
    const paid = student.installments.filter(Spp.isPaid);
    const paidAmount = paid.reduce((s, i) => s + i.amount, 0);
    const remaining = student.installments.reduce((s, i) => s + i.amount, 0) - paidAmount;
    const pct = Math.round((paid.length / total) * 100);
    return `
      <div class="card profile">
        <div class="profile__id">
          <span class="avatar avatar--lg" aria-hidden="true">${esc(initials(student.name))}</span>
          <div>
            <h2 class="profile__name">${esc(student.name)}</h2>
            <p class="profile__meta"><span class="mono">${esc(student.nim)}</span> · ${esc(student.program)}</p>
            <p class="profile__meta">${esc(student.faculty)} · Angkatan ${student.cohort} · Semester ${student.currentSemester}</p>
          </div>
        </div>
        <div class="profile__stats">
          <div><span>Cicilan lunas</span><strong>${paid.length} / ${total}</strong></div>
          <div><span>Sudah dibayar</span><strong>${rp(paidAmount)}</strong></div>
          <div><span>Sisa tagihan</span><strong class="${remaining ? 'text-warning' : 'text-success'}">${rp(remaining)}</strong></div>
        </div>
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Progres pelunasan ${pct}%">
          <span style="width:${pct}%"></span>
        </div>
      </div>`;
  };

  const installmentRow = (inst) => {
    const paid = Spp.isPaid(inst);
    const status = paid ? 'paid' : (Spp.isOverdue(inst) ? 'overdue' : 'unpaid');
    return `
      <tr class="${paid ? 'is-paid' : ''}" data-code="${esc(inst.code)}">
        <td class="col-check" data-label="Pilih">
          <input type="checkbox" class="checkbox" data-inst="${esc(inst.code)}" data-seq="${inst.seq}"
            ${paid ? 'disabled' : ''} aria-label="Pilih ${esc(inst.label)}${paid ? ' (sudah lunas)' : ''}">
        </td>
        <td data-label="Kode Tagihan"><button type="button" class="link mono" data-detail="${esc(inst.code)}">${esc(inst.code)}</button></td>
        <td data-label="Keterangan"><span class="cell-stack"><strong>${esc(inst.label)}</strong><br><small class="muted">${esc(inst.semester.replace('Semester ', ''))}</small></span></td>
        <td data-label="Jatuh Tempo">${esc(utils.formatDate(inst.dueDate, { short: true }))}</td>
        <td data-label="Nominal" class="num">${rp(inst.amount)}</td>
        <td data-label="Status">${UI.statusBadge(status)}</td>
      </tr>`;
  };

  const studentView = (student) => {
    const unpaid = Spp.unpaid(student);
    if (!unpaid.length) {
      return `
        ${profileCard(student)}
        <div class="card">
          ${UI.stateBlock({
            type: 'success', icon: 'checkCircle',
            title: 'Semua cicilan sudah lunas',
            message: `${student.name} tidak memiliki tagihan SPP tersisa untuk tahun akademik ini. Pembayaran ulang tidak diperlukan.`,
          })}
          ${installmentTable(student)}
        </div>`;
    }
    return `
      ${profileCard(student)}
      <div class="split split--wide">
        <div class="card card--flush">
          <div class="card__bar">
            <h2 class="card__heading">Daftar Cicilan</h2>
            <p class="muted small">${R.icon('info', { size: 14 })} Cicilan dibayar berurutan; cicilan sebelumnya ikut terpilih.</p>
          </div>
          ${installmentTable(student)}
        </div>
        <aside class="card summary-card" aria-label="Ringkasan pembayaran SPP">
          <h2 class="card__heading">Ringkasan Pembayaran</h2>
          <div data-selection>${selectionSummary([])}</div>
          <form data-pay-form novalidate>
            ${Checkout.renderMethodPicker('spp-method')}
            <div class="pay-bar pay-bar--stack">
              <div class="pay-bar__total">
                <span>Total bayar</span>
                <strong data-pay-total>${rp(0)}</strong>
                <small data-pay-fee>Pilih cicilan & metode pembayaran</small>
              </div>
              <button type="submit" class="btn btn--primary btn--lg btn--block" data-action="pay">${R.icon('shield', { size: 18 })}Bayar Cicilan Terpilih</button>
            </div>
          </form>
        </aside>
      </div>`;
  };

  const installmentTable = (student) => `
    <div class="table-wrap">
      <table class="table table--responsive">
        <thead>
          <tr>
            <th class="col-check"><input type="checkbox" class="checkbox" data-check-all aria-label="Pilih semua cicilan belum lunas" ${Spp.unpaid(student).length ? '' : 'disabled'}></th>
            <th>Kode Tagihan</th><th>Keterangan</th><th>Jatuh Tempo</th><th class="num">Nominal</th><th>Status</th>
          </tr>
        </thead>
        <tbody>${student.installments.map(installmentRow).join('')}</tbody>
      </table>
    </div>`;

  const selectionSummary = (selected) => {
    if (!selected.length) {
      return '<p class="selection-empty">Belum ada cicilan dipilih. Centang cicilan pada tabel.</p>';
    }
    const total = selected.reduce((s, i) => s + i.amount, 0);
    return `
      <ul class="selection-list">
        ${selected.map((i) => `<li><span>${esc(i.label)} <small class="mono muted">${esc(i.code)}</small></span><strong>${rp(i.amount)}</strong></li>`).join('')}
      </ul>
      <div class="selection-total"><span>${selected.length} cicilan dipilih</span><strong data-subtotal>${rp(total)}</strong></div>`;
  };

  /* ======================= DETAIL KODE TAGIHAN ======================= */
  const showInstallmentDetail = (student, inst) => {
    const paid = Spp.isPaid(inst);
    const txId = Storage.getInstallmentPayment(inst.code);
    const tx = txId ? Storage.getTransaction(txId) : null;
    const status = paid ? 'paid' : (Spp.isOverdue(inst) ? 'overdue' : 'unpaid');
    const modal = UI.openModal({
      title: 'Detail Kode Tagihan',
      size: 'md',
      body: `
        <div class="inst-detail">
          <div class="inst-detail__head">
            <div>
              <p class="mono inst-detail__code">${esc(inst.code)}</p>
              <p class="muted">${esc(inst.label)} · ${esc(inst.semester)}</p>
            </div>
            ${UI.statusBadge(status)}
          </div>
          <dl class="detail-list">
            <div><dt>Nama Mahasiswa</dt><dd>${esc(student.name)}</dd></div>
            <div><dt>NIM</dt><dd class="mono">${esc(student.nim)}</dd></div>
            <div class="detail-list__wide"><dt>Program Studi</dt><dd>${esc(student.program)} — ${esc(student.faculty)}</dd></div>
            <div><dt>Jatuh Tempo</dt><dd>${esc(utils.formatDate(inst.dueDate))}</dd></div>
            <div><dt>Status</dt><dd>${paid ? 'Lunas' : 'Belum lunas'}</dd></div>
          </dl>
          <h3 class="sub-heading">Komponen Biaya</h3>
          <dl class="amounts">
            ${inst.components.map(([l, v]) => `<div><dt>${esc(l)}</dt><dd>${rp(v)}</dd></div>`).join('')}
            <div class="amounts__total"><dt>Total Cicilan</dt><dd>${rp(inst.amount)}</dd></div>
          </dl>
          ${paid ? `<p class="muted small">${txId ? `Dibayar melalui transaksi <span class="mono">${esc(txId)}</span>.` : 'Tercatat lunas pada data akademik (sebelum memakai Rupantara).'}</p>` : ''}
        </div>`,
      footer: `
        ${tx ? `<button type="button" class="btn btn--secondary" data-action="receipt">${R.icon('receipt', { size: 18 })}Lihat Bukti</button>` : ''}
        <button type="button" class="btn btn--primary" data-action="close">Tutup</button>`,
    });
    modal.dialog.querySelector('[data-action="close"]').addEventListener('click', () => modal.close());
    const rb = modal.dialog.querySelector('[data-action="receipt"]');
    if (rb) rb.addEventListener('click', () => Receipt.show(tx));
  };

  /* ======================= LOGIKA HALAMAN ======================= */
  const render = (container, params, query) => {
    const token = ++renderToken;
    container.innerHTML = `
      <section class="page">
        <header class="page-head">
          <div>
            <h1 class="page-head__title" tabindex="-1">Pembayaran SPP</h1>
            <p class="page-head__desc">Cek tagihan UKT/SPP berdasarkan NIM dan bayar beberapa cicilan sekaligus.</p>
          </div>
        </header>
        <div class="card card--inline-form">
          <form id="spp-form" class="inline-form" novalidate>
            <div class="field inline-form__field">
              <label class="field__label" for="spp-nim">NIM <span class="req" aria-hidden="true">*</span></label>
              <input id="spp-nim" class="input input--lg mono" inputmode="numeric" maxlength="14" autocomplete="off"
                placeholder="Contoh: 2301010001" aria-describedby="spp-nim-hint" required>
              <p class="field__hint" id="spp-nim-hint">10 digit Nomor Induk Mahasiswa.</p>
              <p class="field__error" id="spp-nim-error" hidden></p>
            </div>
            <button type="submit" class="btn btn--primary btn--lg" id="spp-check">${R.icon('search', { size: 18 })}Cek Tagihan</button>
          </form>
          <div class="samples">
            <p class="samples__label">${R.icon('sparkles', { size: 14 })} NIM simulasi:</p>
            <div class="samples__list">
              ${data.students.map((s) => `<button type="button" class="sample-chip" data-sample="${s.nim}"><span class="mono">${s.nim}</span><span>${esc(s.name.split(' ')[0])}</span></button>`).join('')}
            </div>
          </div>
        </div>
        <div id="spp-result" aria-live="polite">
          <div class="card">${UI.stateBlock({ type: 'empty', icon: 'graduation', title: 'Masukkan NIM untuk melihat tagihan', message: 'Daftar cicilan, status lunas, dan total pembayaran akan tampil di sini.' })}</div>
        </div>
      </section>`;

    const form = utils.qs('#spp-form', container);
    const input = utils.qs('#spp-nim', container);
    const checkBtn = utils.qs('#spp-check', container);
    const result = utils.qs('#spp-result', container);

    input.addEventListener('input', () => {
      input.value = input.value.replace(/[^\d\s-]/g, '');
      UI.clearFieldError(input);
    });

    const showStudent = (student) => {
      result.innerHTML = studentView(student);
      utils.qsa('[data-detail]', result).forEach((btn) => btn.addEventListener('click', () => {
        const inst = student.installments.find((i) => i.code === btn.dataset.detail);
        if (inst) showInstallmentDetail(student, inst);
      }));

      const payForm = utils.qs('[data-pay-form]', result);
      if (!payForm) return; // semua lunas

      const boxes = utils.qsa('input[data-inst]', result);
      const checkAll = utils.qs('[data-check-all]', result);
      const selectionEl = utils.qs('[data-selection]', result);
      const totalEl = utils.qs('[data-pay-total]', result);
      const feeEl = utils.qs('[data-pay-fee]', result);
      const payBtn = utils.qs('[data-action="pay"]', result);
      let method = null;

      const selected = () => boxes.filter((b) => b.checked && !b.disabled)
        .map((b) => student.installments.find((i) => i.code === b.dataset.inst));

      const update = () => {
        const list = selected();
        const subtotal = list.reduce((s, i) => s + i.amount, 0);
        selectionEl.innerHTML = selectionSummary(list);
        const fee = list.length && method ? method.fee : 0;
        totalEl.textContent = rp(subtotal + fee);
        feeEl.textContent = !list.length ? 'Pilih cicilan & metode pembayaran'
          : (method ? `Termasuk biaya admin ${rp(method.fee)}` : 'Belum termasuk biaya admin');
        const enabled = boxes.filter((b) => !b.disabled);
        const count = enabled.filter((b) => b.checked).length;
        checkAll.checked = count > 0 && count === enabled.length;
        checkAll.indeterminate = count > 0 && count < enabled.length;
        utils.qsa('tbody tr', result).forEach((tr) => {
          const box = tr.querySelector('input[data-inst]');
          tr.classList.toggle('is-selected', Boolean(box && box.checked && !box.disabled));
        });
      };

      // Pilihan berurutan
      boxes.forEach((box) => box.addEventListener('change', () => {
        const seq = Number(box.dataset.seq);
        boxes.forEach((b) => {
          if (b.disabled) return;
          const s = Number(b.dataset.seq);
          if (box.checked && s < seq) b.checked = true;
          if (!box.checked && s > seq) b.checked = false;
        });
        update();
      }));
      checkAll.addEventListener('change', () => {
        boxes.forEach((b) => { if (!b.disabled) b.checked = checkAll.checked; });
        update();
      });

      Checkout.bindMethodPicker(payForm, (m) => { method = m; update(); }, 'spp-method');

      payForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const list = selected();
        if (!list.length) {
          UI.toast('error', 'Belum ada cicilan dipilih', 'Centang minimal satu cicilan yang belum lunas.');
          selectionEl.classList.add('shake');
          setTimeout(() => selectionEl.classList.remove('shake'), 500);
          return;
        }
        const sel = Checkout.readMethod(payForm, 'spp-method');
        const check = Validation.paymentMethod(sel.methodId, sel.bankId);
        if (!check.valid) { Checkout.showMethodError(payForm, check.message, 'spp-method'); UI.toast('error', 'Metode pembayaran belum dipilih', check.message); return; }

        const codes = list.map((i) => i.code);
        const subtotal = list.reduce((s, i) => s + i.amount, 0);
        payBtn.disabled = true;
        const started = Checkout.start({
          category: 'spp',
          title: `SPP ${list.length} Cicilan`,
          subtitle: `${student.name} · ${student.nim}`,
          details: [
            ['NIM', student.nim],
            ['Nama Mahasiswa', student.name],
            ['Program Studi', student.program],
            ['Kode Tagihan', codes.length > 2 ? `${codes[0]} s.d. ${codes[codes.length - 1]} (${codes.length} kode)` : codes.join(', ')],
          ],
          lines: list.map((i) => [`${i.label} (${i.semester.replace('Semester ', '')})`, i.amount]),
          amount: subtotal,
          installmentCodes: codes,
          preCheck: () => {
            const already = list.find(Spp.isPaid);
            return already ? `${already.label} (${already.code}) sudah lunas. Pembayaran ganda dicegah.` : null;
          },
          onSuccess: () => { if (token === renderToken) showStudent(student); },
          onFinish: () => { if (document.contains(payBtn)) payBtn.disabled = false; },
        }, sel);
        if (started !== true) payBtn.disabled = false;
      });
      update();
    };

    const check = async () => {
      const v = Validation.nim(input.value);
      if (!v.valid) { UI.setFieldError(input, v.message); input.focus(); return; }
      input.value = v.value;
      UI.setButtonLoading(checkBtn, true, 'Mengecek...');
      result.innerHTML = `<div class="card">${UI.loadingBlock('Mengambil data akademik...')}</div>`;
      await utils.delay(CHECK_DELAY_MS);
      if (token !== renderToken) return;
      UI.setButtonLoading(checkBtn, false);

      const student = Spp.findStudent(v.value);
      if (!student) {
        result.innerHTML = `<div class="card">${UI.stateBlock({
          type: 'error', icon: 'user',
          title: 'NIM tidak terdaftar',
          message: `NIM ${v.value} tidak ditemukan di sistem akademik. Periksa kembali atau gunakan NIM simulasi.`,
          actions: '<a class="btn btn--secondary btn--sm" href="#/panduan">Lihat Data Simulasi</a>',
        })}</div>`;
        UI.toast('error', 'NIM tidak terdaftar', `NIM ${v.value} tidak ditemukan.`);
        return;
      }
      showStudent(student);
    };

    form.addEventListener('submit', (e) => { e.preventDefault(); check(); });
    utils.qsa('[data-sample]', container).forEach((btn) => btn.addEventListener('click', () => {
      input.value = btn.dataset.sample;
      UI.clearFieldError(input);
      check();
    }));
    if (query.nim) { input.value = query.nim; check(); }
    return true;
  };

  R.Pages = R.Pages || {};
  R.Pages.spp = {
    title: 'Pembayaran SPP',
    render,
    destroy() { renderToken += 1; },
  };
})();
