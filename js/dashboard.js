/**
 * Rupantara — dashboard.js
 * Beranda: saldo simulasi, ringkasan transaksi, akses cepat layanan, banner promo,
 * pengeluaran per kategori, tagihan yang menunggu, dan aktivitas terbaru.
 * Bagian dinamis dirender ulang secara parsial saat data berubah (tanpa mereset carousel).
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});
  const { utils, data, UI, Storage, Receipt, Checkout } = R;
  const esc = utils.escapeHtml;
  const rp = utils.formatRupiah;

  const SERVICES = [
    { id: 'pln', label: 'PLN', desc: 'Listrik pascabayar', route: '#/tagihan/pln', icon: 'zap' },
    { id: 'pdam', label: 'PDAM', desc: 'Tagihan air', route: '#/tagihan/pdam', icon: 'droplet' },
    { id: 'internet', label: 'Internet', desc: 'Internet & TV', route: '#/tagihan/internet', icon: 'wifi' },
    { id: 'event', label: 'Seminar/Event', desc: 'Tiket & registrasi', route: '#/tagihan/event', icon: 'ticket' },
    { id: 'spp', label: 'SPP', desc: 'UKT & cicilan', route: '#/spp', icon: 'graduation' },
    { id: 'pulsa', label: 'Pulsa', desc: 'Semua provider', route: '#/pulsa', icon: 'smartphone' },
    { id: 'paket', label: 'Paket Data', desc: 'Kuota internet', route: '#/pulsa/data', icon: 'signal' },
    { id: 'riwayat', label: 'Riwayat', desc: 'Struk & transaksi', route: '#/riwayat', icon: 'history' },
  ];

  let carouselTimer = null;
  let containerRef = null;

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 11) return 'Selamat pagi';
    if (h < 15) return 'Selamat siang';
    if (h < 19) return 'Selamat sore';
    return 'Selamat malam';
  };

  const isThisMonth = (iso) => {
    const d = new Date(iso);
    const n = new Date();
    return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
  };

  /* ---------------- bagian dinamis ---------------- */
  const balanceCard = () => {
    const hidden = Storage.getPref('hideBalance');
    return `
      <div class="balance-card">
        <div class="balance-card__top">
          <span class="balance-card__label">${R.icon('wallet', { size: 18 })} Saldo Simulasi</span>
          <button type="button" class="icon-btn icon-btn--on-dark" data-toggle-balance aria-pressed="${hidden}" aria-label="${hidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'}">${R.icon(hidden ? 'eyeOff' : 'eye', { size: 18 })}</button>
        </div>
        <p class="balance-card__amount" data-balance>${hidden ? 'Rp ••••••••' : rp(Storage.getBalance())}</p>
        <p class="balance-card__note">Dana demo untuk mensimulasikan pembayaran — bukan uang sungguhan.</p>
        <div class="balance-card__actions">
          <button type="button" class="btn btn--on-dark" data-topup>${R.icon('plus', { size: 18 })}Isi Saldo</button>
          <a href="#/riwayat" class="btn btn--on-dark-ghost">${R.icon('history', { size: 18 })}Riwayat</a>
        </div>
      </div>`;
  };

  const kpis = () => {
    const txs = Storage.getTransactions();
    const payments = txs.filter((t) => t.category !== 'topup');
    const monthSuccess = payments.filter((t) => t.status === 'success' && isThisMonth(t.createdAt));
    const success = payments.filter((t) => t.status === 'success').length;
    const failed = payments.filter((t) => t.status === 'failed').length;
    const pendingCount = R.Billing.pending().length + R.Spp.pending().length;
    const items = [
      { icon: 'trendUp', label: 'Pengeluaran bulan ini', value: rp(monthSuccess.reduce((s, t) => s + t.total, 0)), hint: `${monthSuccess.length} pembayaran`, tone: 'teal' },
      { icon: 'checkCircle', label: 'Transaksi berhasil', value: success, hint: 'Sepanjang waktu', tone: 'green', link: '#/riwayat?status=success' },
      { icon: 'alertCircle', label: 'Transaksi gagal', value: failed, hint: 'Kedaluwarsa / dibatalkan sistem', tone: 'red', link: '#/riwayat?status=failed' },
      { icon: 'clock', label: 'Tagihan menunggu', value: pendingCount, hint: 'Tagihan & cicilan SPP', tone: 'amber' },
    ];
    return items.map((k) => `
      <${k.link ? `a href="${k.link}"` : 'div'} class="kpi kpi--${k.tone}">
        <span class="kpi__icon">${R.icon(k.icon, { size: 20 })}</span>
        <span class="kpi__label">${esc(k.label)}</span>
        <span class="kpi__value">${esc(String(k.value))}</span>
        <span class="kpi__hint">${esc(k.hint)}</span>
      </${k.link ? 'a' : 'div'}>`).join('');
  };

  const spendingChart = () => {
    const txs = Storage.getTransactions().filter((t) => t.status === 'success' && t.category !== 'topup');
    if (!txs.length) {
      return UI.stateBlock({ type: 'empty', icon: 'layers', title: 'Belum ada pengeluaran', message: 'Grafik muncul setelah pembayaran pertama.' });
    }
    const totals = {};
    txs.forEach((t) => { totals[t.category] = (totals[t.category] || 0) + t.total; });
    const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    const max = entries[0][1];
    const sum = entries.reduce((s, [, v]) => s + v, 0);
    return `
      <ul class="bars" aria-label="Pengeluaran per kategori">
        ${entries.map(([cat, v]) => {
          const c = data.categories[cat];
          const pct = Math.round((v / sum) * 100);
          return `
          <li>
            <a class="bars__item" href="#/riwayat?cat=${cat}" aria-label="${esc(c.label)}: ${rp(v)} (${pct}%)">
              <span class="bars__label">${R.icon(c.icon, { size: 16 })}${esc(c.label)}</span>
              <span class="bars__track"><span class="bars__fill bars__fill--${cat}" style="width:${Math.max(4, (v / max) * 100)}%"></span></span>
              <span class="bars__value">${rp(v)} <small>${pct}%</small></span>
            </a>
          </li>`;
        }).join('')}
      </ul>`;
  };

  const pendingList = () => {
    const bills = R.Billing.pending().map(({ billerId, customer }) => ({
      icon: data.billers[billerId].icon,
      title: `${data.billers[billerId].name} · ${customer.name}`,
      sub: `${customer.period} · jatuh tempo ${utils.formatDate(customer.dueDate, { short: true })}`,
      amount: customer.principal + customer.penalty,
      overdue: R.Billing.isOverdue(billerId, customer),
      due: customer.dueDate,
      route: `#/tagihan/${billerId}?id=${encodeURIComponent(customer.id)}`,
    }));
    // Untuk SPP tampilkan cicilan belum lunas paling awal per mahasiswa
    const spp = data.students.map((s) => {
      const next = R.Spp.unpaid(s)[0];
      return next ? {
        icon: 'graduation',
        title: `SPP · ${s.name}`,
        sub: `${next.label} · jatuh tempo ${utils.formatDate(next.dueDate, { short: true })}`,
        amount: next.amount,
        overdue: R.Spp.isOverdue(next),
        due: next.dueDate,
        route: `#/spp?nim=${s.nim}`,
      } : null;
    }).filter(Boolean);
    const all = [...bills, ...spp].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
    if (!all.length) {
      return UI.stateBlock({ type: 'success', icon: 'checkCircle', title: 'Semua tagihan lunas', message: 'Tidak ada tagihan simulasi yang menunggu.' });
    }
    return `<ul class="list">${all.map((i) => `
      <li><a class="list-item" href="${i.route}">
        <span class="list-item__icon">${R.icon(i.icon, { size: 18 })}</span>
        <span class="list-item__body"><span class="list-item__title">${esc(i.title)}</span><span class="list-item__sub">${esc(i.sub)}</span></span>
        <span class="list-item__end"><strong>${rp(i.amount)}</strong>${i.overdue ? '<span class="badge badge--danger badge--xs">Terlambat</span>' : '<span class="list-item__cta">Bayar</span>'}</span>
      </a></li>`).join('')}</ul>`;
  };

  const activityList = () => {
    const txs = Storage.getTransactions().slice(0, 5);
    if (!txs.length) {
      return UI.stateBlock({
        type: 'empty', icon: 'inbox', title: 'Belum ada aktivitas',
        message: 'Mulai dengan membayar tagihan atau membeli pulsa.',
        actions: '<a href="#/tagihan/pln" class="btn btn--primary btn--sm">Bayar tagihan</a>',
      });
    }
    return `<ul class="list">${txs.map((t) => {
      const c = data.categories[t.category] || { icon: 'receipt', label: t.category };
      const isIn = t.category === 'topup';
      return `
      <li><button type="button" class="list-item" data-tx="${esc(t.id)}">
        <span class="list-item__icon tx-cell__icon--${esc(t.category)}">${R.icon(c.icon, { size: 18 })}</span>
        <span class="list-item__body"><span class="list-item__title">${esc(t.title)}</span><span class="list-item__sub">${esc(utils.formatDateTime(t.createdAt))}</span></span>
        <span class="list-item__end"><strong class="${isIn ? 'text-success' : ''}">${isIn ? '+' : '−'}${rp(t.total)}</strong>${UI.statusBadge(t.status)}</span>
      </button></li>`;
    }).join('')}</ul>`;
  };

  /* ---------------- carousel promo ---------------- */
  const promoCarousel = () => `
    <div class="promo" data-carousel aria-roledescription="carousel" aria-label="Promo dan info fitur">
      <div class="promo__track">
        ${data.promos.map((p, i) => `
          <article class="promo__slide promo__slide--${p.tone} ${i === 0 ? 'is-active' : ''}" aria-roledescription="slide" aria-label="${i + 1} dari ${data.promos.length}" ${i === 0 ? '' : 'hidden'}>
            <div class="promo__content">
              <span class="promo__tag">${esc(p.tag)}</span>
              <h3 class="promo__title">${esc(p.title)}</h3>
              <p class="promo__desc">${esc(p.desc)}</p>
              <a class="btn btn--promo" href="${p.route}">${esc(p.cta)}${R.icon('arrowRight', { size: 18 })}</a>
            </div>
            <span class="promo__art" aria-hidden="true">${R.icon(p.icon, { size: 96 })}</span>
          </article>`).join('')}
      </div>
      <div class="promo__controls">
        <button type="button" class="icon-btn icon-btn--on-dark" data-prev aria-label="Promo sebelumnya">${R.icon('chevronLeft', { size: 18 })}</button>
        <div class="promo__dots">
          ${data.promos.map((p, i) => `<button type="button" class="promo__dot ${i === 0 ? 'is-active' : ''}" data-dot="${i}" aria-label="Tampilkan promo ${i + 1}" aria-current="${i === 0}"></button>`).join('')}
        </div>
        <button type="button" class="icon-btn icon-btn--on-dark" data-next aria-label="Promo berikutnya">${R.icon('chevronRight', { size: 18 })}</button>
      </div>
    </div>`;

  const bindCarousel = (root) => {
    const el = utils.qs('[data-carousel]', root);
    if (!el) return;
    const slides = utils.qsa('.promo__slide', el);
    const dots = utils.qsa('.promo__dot', el);
    let index = 0;
    const go = (i) => {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, n) => { s.hidden = n !== index; s.classList.toggle('is-active', n === index); });
      dots.forEach((d, n) => { d.classList.toggle('is-active', n === index); d.setAttribute('aria-current', n === index); });
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stop = () => { clearInterval(carouselTimer); carouselTimer = null; };
    const play = () => { stop(); if (!reduced) carouselTimer = setInterval(() => go(index + 1), 6500); };
    utils.qs('[data-prev]', el).addEventListener('click', () => { go(index - 1); play(); });
    utils.qs('[data-next]', el).addEventListener('click', () => { go(index + 1); play(); });
    dots.forEach((d) => d.addEventListener('click', () => { go(Number(d.dataset.dot)); play(); }));
    el.addEventListener('mouseenter', stop);
    el.addEventListener('mouseleave', play);
    el.addEventListener('focusin', stop);
    el.addEventListener('focusout', play);
    play();
  };

  /* ---------------- render ---------------- */
  const refresh = () => {
    if (!containerRef) return;
    const set = (sel, html) => { const n = utils.qs(sel, containerRef); if (n) n.innerHTML = html; };
    set('[data-slot="balance"]', balanceCard());
    set('[data-slot="kpis"]', kpis());
    set('[data-slot="spending"]', spendingChart());
    set('[data-slot="pending"]', pendingList());
    set('[data-slot="activity"]', activityList());
  };

  const render = (container) => {
    containerRef = container;
    const today = utils.formatDate(new Date());
    container.innerHTML = `
      <section class="page page--dashboard">
        <header class="page-head">
          <div>
            <p class="page-head__eyebrow">${esc(today)}</p>
            <h1 class="page-head__title" tabindex="-1">${greeting()}, Pengguna Demo</h1>
            <p class="page-head__desc">${esc(data.TAGLINE)} Kelola tagihan rutin, SPP, pulsa, dan paket data dari satu tempat.</p>
          </div>
          <span class="sim-pill">${R.icon('shield', { size: 16 })}Mode simulasi</span>
        </header>

        <div class="dash-top">
          <div data-slot="balance"></div>
          <div class="kpi-grid" data-slot="kpis"></div>
        </div>

        <section class="card" aria-labelledby="qa-title">
          <div class="card__bar"><h2 class="card__heading" id="qa-title">Layanan</h2></div>
          <nav class="quick-grid" aria-label="Akses cepat layanan">
            ${SERVICES.map((s) => `
              <a class="quick" href="${s.route}">
                <span class="quick__icon quick__icon--${s.id}">${R.icon(s.icon, { size: 22 })}</span>
                <span class="quick__label">${esc(s.label)}</span>
                <span class="quick__desc">${esc(s.desc)}</span>
              </a>`).join('')}
          </nav>
        </section>

        <div class="dash-mid">
          ${promoCarousel()}
          <section class="card" aria-labelledby="spend-title">
            <div class="card__bar"><h2 class="card__heading" id="spend-title">Pengeluaran per Kategori</h2></div>
            <div data-slot="spending"></div>
          </section>
        </div>

        <div class="dash-bottom">
          <section class="card" aria-labelledby="act-title">
            <div class="card__bar">
              <h2 class="card__heading" id="act-title">Aktivitas Terbaru</h2>
              <a href="#/riwayat" class="link">Lihat semua${R.icon('chevronRight', { size: 16 })}</a>
            </div>
            <div data-slot="activity"></div>
          </section>
          <section class="card" aria-labelledby="pend-title">
            <div class="card__bar">
              <h2 class="card__heading" id="pend-title">Tagihan Menunggu</h2>
              <a href="#/panduan" class="link">Data simulasi${R.icon('chevronRight', { size: 16 })}</a>
            </div>
            <div data-slot="pending"></div>
          </section>
        </div>
      </section>`;

    refresh();
    bindCarousel(container);

    // Delegasi event untuk elemen yang dirender ulang
    container.addEventListener('click', (e) => {
      if (e.target.closest('[data-topup]')) { Checkout.openTopup(); return; }
      if (e.target.closest('[data-toggle-balance]')) {
        Storage.setPref('hideBalance', !Storage.getPref('hideBalance'));
        return;
      }
      const txBtn = e.target.closest('[data-tx]');
      if (txBtn) {
        const tx = Storage.getTransaction(txBtn.dataset.tx);
        if (tx) Receipt.show(tx);
      }
    });
    return true;
  };

  R.Pages = R.Pages || {};
  R.Pages.dashboard = {
    title: 'Beranda',
    render,
    onStoreChange: refresh,
    destroy() {
      clearInterval(carouselTimer);
      carouselTimer = null;
      containerRef = null;
    },
  };
})();
