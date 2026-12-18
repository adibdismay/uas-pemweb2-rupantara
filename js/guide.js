/**
 * Rupantara — guide.js
 * Halaman "Data Simulasi": menjelaskan SEMUA data dummy (ID pelanggan, NIM, prefix HP),
 * status terkininya, aturan validasi, biaya admin, serta tombol pakai cepat untuk demo.
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});
  const { utils, data, UI } = R;
  const esc = utils.escapeHtml;
  const rp = utils.formatRupiah;

  const billerTable = (billerId) => {
    const b = data.billers[billerId];
    return `
      <section class="card card--flush guide-block">
        <div class="card__bar">
          <h2 class="card__heading">${R.icon(b.icon, { size: 18 })} ${esc(b.fullName)}</h2>
          <span class="muted small">${esc(b.idLabel)}: ${esc(b.hint)}</span>
        </div>
        <div class="table-wrap">
          <table class="table table--responsive">
            <thead><tr><th>${esc(b.idLabel)}</th><th>${esc(b.nameLabel)}</th><th>${esc(b.periodLabel)}</th><th class="num">Total Tagihan</th><th>Status</th><th><span class="sr-only">Aksi</span></th></tr></thead>
            <tbody>
              ${b.customers.map((c) => {
                const paid = R.Billing.isPaid(billerId, c);
                return `<tr>
                  <td data-label="${esc(b.idLabel)}"><span class="mono">${esc(c.id)}</span></td>
                  <td data-label="${esc(b.nameLabel)}">${esc(c.name)}</td>
                  <td data-label="${esc(b.periodLabel)}">${esc(c.period)}</td>
                  <td data-label="Total" class="num"><span class="cell-stack">${rp(c.principal + c.penalty)}${c.penalty ? `<br><small class="text-danger">termasuk denda ${rp(c.penalty)}</small>` : ''}</span></td>
                  <td data-label="Status">${UI.statusBadge(R.Billing.status(billerId, c))}</td>
                  <td class="col-actions"><a class="btn btn--secondary btn--sm" href="#/tagihan/${billerId}?id=${encodeURIComponent(c.id)}">Gunakan</a></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>`;
  };

  // Skenario "berhasil bayar" memilih data yang masih belum lunas, agar tetap relevan setelah demo
  const liveScenarios = () => {
    const unpaidPln = data.billers.pln.customers.find((c) => !R.Billing.isPaid('pln', c));
    const sppStudent = data.students.find((s) => s.installments.some((i) => !R.Spp.isPaid(i)));
    const sppUnpaid = sppStudent ? sppStudent.installments.filter((i) => !R.Spp.isPaid(i)).length : 0;
    return {
      bill: unpaidPln
        ? ['Tagihan berhasil dibayar', `PLN ${unpaidPln.id} (belum lunas)`, `#/tagihan/pln?id=${unpaidPln.id}`]
        : ['Tagihan berhasil dibayar', 'Semua tagihan PLN sudah lunas — reset data demo', '#/panduan'],
      spp: sppStudent
        ? ['SPP beberapa cicilan', `NIM ${sppStudent.nim} — ${sppUnpaid} cicilan belum lunas`, `#/spp?nim=${sppStudent.nim}`]
        : ['SPP beberapa cicilan', 'Semua cicilan sudah lunas — reset data demo', '#/panduan'],
    };
  };

  const render = (container) => {
    const live = liveScenarios();
    container.innerHTML = `
      <section class="page">
        <header class="page-head">
          <div>
            <h1 class="page-head__title" tabindex="-1">Data Simulasi</h1>
            <p class="page-head__desc">Seluruh data di Rupantara adalah data fiktif untuk keperluan demonstrasi. Gunakan data di bawah untuk menguji setiap skenario.</p>
          </div>
          <button type="button" class="btn btn--ghost btn--danger-text" data-reset>${R.icon('refresh', { size: 18 })}Reset Data Demo</button>
        </header>

        <div class="alert alert--info">
          ${R.icon('shield', { size: 18 })}
          <div><strong>Semua transaksi adalah simulasi.</strong> Tidak ada uang sungguhan, tidak ada koneksi ke bank, PLN, PDAM, kampus, atau operator seluler. Data tersimpan hanya di LocalStorage browser ini.</div>
        </div>

        <section class="card">
          <h2 class="card__heading">Skenario uji cepat</h2>
          <div class="scenario-grid">
            ${[
              live.bill,
              ['Tagihan sudah lunas', 'PLN 141200556729 — tidak bisa dibayar ulang', '#/tagihan/pln?id=141200556729'],
              ['Tagihan dengan denda', 'PDAM 01023471 — terlambat, denda Rp 10.000', '#/tagihan/pdam?id=01023471'],
              ['ID tidak ditemukan', 'PLN 999999999999', '#/tagihan/pln?id=999999999999'],
              live.spp,
              ['SPP semua lunas', 'NIM 2101040042', '#/spp?nim=2101040042'],
              ['NIM tidak terdaftar', 'NIM 1234567890', '#/spp?nim=1234567890'],
              ['Nomor HP tidak valid', '0712345678 (tidak diawali 08)', '#/pulsa?phone=0712345678'],
            ].map(([t, d, href]) => `
              <a class="scenario" href="${href}">
                <span class="scenario__title">${esc(t)}</span>
                <span class="scenario__desc">${esc(d)}</span>
                ${R.icon('arrowRight', { size: 16 })}
              </a>`).join('')}
          </div>
        </section>

        ${data.billerOrder.map(billerTable).join('')}

        <section class="card card--flush guide-block">
          <div class="card__bar">
            <h2 class="card__heading">${R.icon('graduation', { size: 18 })} Mahasiswa (SPP)</h2>
            <span class="muted small">NIM: 10 digit angka</span>
          </div>
          <div class="table-wrap">
            <table class="table table--responsive">
              <thead><tr><th>NIM</th><th>Nama</th><th>Program Studi</th><th>Cicilan</th><th class="num">Per Cicilan</th><th><span class="sr-only">Aksi</span></th></tr></thead>
              <tbody>
                ${data.students.map((s) => {
                  const paid = s.installments.filter(R.Spp.isPaid).length;
                  return `<tr>
                    <td data-label="NIM"><span class="mono">${s.nim}</span></td>
                    <td data-label="Nama">${esc(s.name)}</td>
                    <td data-label="Program Studi">${esc(s.program)}</td>
                    <td data-label="Cicilan">${paid}/${s.installments.length} lunas</td>
                    <td data-label="Per Cicilan" class="num">${rp(s.installments[0].amount)}</td>
                    <td class="col-actions"><a class="btn btn--secondary btn--sm" href="#/spp?nim=${s.nim}">Gunakan</a></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card card--flush guide-block">
          <div class="card__bar">
            <h2 class="card__heading">${R.icon('smartphone', { size: 18 })} Prefix Nomor HP</h2>
            <span class="muted small">Diawali 08, 10–13 digit</span>
          </div>
          <div class="table-wrap">
            <table class="table table--responsive">
              <thead><tr><th>Provider</th><th>Prefix</th><th>Contoh Nomor</th><th><span class="sr-only">Aksi</span></th></tr></thead>
              <tbody>
                ${data.providers.map((p) => `<tr>
                  <td data-label="Provider"><span class="provider-pill" style="--p:${p.color}">${esc(p.name)}</span></td>
                  <td data-label="Prefix"><span class="mono small">${p.prefixes.join(', ')}</span></td>
                  <td data-label="Contoh"><span class="mono">${p.prefixes[0]}12345678</span></td>
                  <td class="col-actions"><a class="btn btn--secondary btn--sm" href="#/pulsa?phone=${p.prefixes[0]}12345678">Gunakan</a></td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <h2 class="card__heading">Metode Pembayaran & Aturan</h2>
          <div class="rules-grid">
            ${data.paymentMethods.map((m) => `
              <div class="rule">
                <span class="rule__icon">${R.icon(m.icon, { size: 20 })}</span>
                <div>
                  <p class="rule__title">${esc(m.name)} — admin ${rp(m.fee)}</p>
                  <p class="muted small">${esc(m.desc)} Batas waktu bayar ${Math.round(m.expiresInSec / 60)} menit; bila habis, transaksi tercatat <strong>Gagal</strong> dan saldo tidak terpotong.</p>
                </div>
              </div>`).join('')}
          </div>
          <ul class="bullet-list">
            <li>Saldo awal simulasi ${rp(data.INITIAL_BALANCE)}. Isi saldo ${rp(data.TOPUP_MIN)}–${rp(data.TOPUP_MAX)} per transaksi, saldo maksimal ${rp(data.MAX_BALANCE)}.</li>
            <li>Tagihan & cicilan yang sudah lunas dikunci sehingga tidak dapat dibayar dua kali (juga dicek ulang tepat sebelum menyimpan dan antar-tab browser).</li>
            <li>Status <strong>Terlambat</strong> dihitung otomatis dari tanggal hari ini: tagihan atau cicilan yang belum lunas dan sudah lewat jatuh tempo ditandai Terlambat. Yang sudah lunas tetap Lunas. Nominal denda mengikuti data tagihan.</li>
            <li>Cicilan SPP dibayar berurutan; memilih cicilan berikutnya otomatis memilih cicilan sebelumnya yang belum lunas.</li>
            <li>Menghapus riwayat tidak membatalkan status lunas. Gunakan "Reset Data Demo" untuk mengembalikan semua data ke kondisi awal.</li>
          </ul>
        </section>
      </section>`;

    utils.qs('[data-reset]', container).addEventListener('click', () => R.App.confirmReset());
    return true;
  };

  R.Pages = R.Pages || {};
  R.Pages.guide = { title: 'Data Simulasi', render, onStoreChange() { R.App.rerender(); } };
})();
