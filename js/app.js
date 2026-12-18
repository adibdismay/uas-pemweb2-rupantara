/**
 * Rupantara — app.js
 * Titik masuk aplikasi: router SPA berbasis hash (tanpa reload), shell (sidebar, topbar,
 * bottom-nav), tema terang/gelap, sinkronisasi saldo, dan penanganan error global.
 *
 * Rute:
 *   #/beranda               Dashboard
 *   #/tagihan/:jenis?id=    Tagihan (pln | pdam | internet | event)
 *   #/spp?nim=              Pembayaran SPP
 *   #/pulsa[/data]?phone=   Pulsa / Paket Data
 *   #/riwayat?cat=&status=  Riwayat transaksi
 *   #/panduan               Data simulasi
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});
  const { utils, data, UI, Storage, Checkout } = R;
  const rp = utils.formatRupiah;

  const ROUTES = {
    beranda: { page: 'dashboard', nav: 'beranda', crumb: 'Beranda' },
    tagihan: { page: 'bills', nav: 'tagihan', crumb: 'Tagihan' },
    spp: { page: 'spp', nav: 'spp', crumb: 'SPP' },
    pulsa: { page: 'pulsa', nav: 'pulsa', crumb: 'Pulsa & Data' },
    riwayat: { page: 'history', nav: 'riwayat', crumb: 'Riwayat' },
    panduan: { page: 'guide', nav: 'panduan', crumb: 'Data Simulasi' },
  };

  let currentPage = null;
  let currentRoute = null;

  /* ======================= ROUTER ======================= */
  const parseHash = () => {
    const raw = window.location.hash.replace(/^#\/?/, '');
    const [path, qs] = raw.split('?');
    const segments = (path || '').split('/').filter(Boolean).map(decodeURIComponent);
    return { name: segments[0] || 'beranda', params: segments.slice(1), query: utils.parseQuery(qs) };
  };

  const setActiveNav = (navKey) => {
    utils.qsa('[data-nav]').forEach((a) => {
      const active = a.dataset.nav === navKey;
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  };

  const renderNotFound = (el) => {
    el.innerHTML = `
      <section class="page">
        <div class="card">${UI.stateBlock({
          type: 'error', icon: 'alertTriangle',
          title: 'Halaman tidak ditemukan',
          message: 'Alamat yang Anda buka tidak tersedia di Rupantara.',
          actions: '<a href="#/beranda" class="btn btn--primary btn--sm">Kembali ke Beranda</a>',
        })}</div>
      </section>`;
  };

  const route = () => {
    const { name, params, query } = parseHash();
    const def = ROUTES[name];

    UI.closeAllModals();
    closeDrawer();
    if (currentPage && typeof currentPage.destroy === 'function') {
      try { currentPage.destroy(); } catch (err) { console.error(err); }
    }

    // Wadah baru per halaman => event listener halaman lama ikut terbuang (tidak bocor).
    const view = document.getElementById('view');
    view.innerHTML = '';
    const pageEl = document.createElement('div');
    pageEl.className = 'view-page';
    view.appendChild(pageEl);

    const page = def ? R.Pages[def.page] : null;
    let rendered = false;
    try {
      rendered = page ? page.render(pageEl, params, query) !== false : false;
    } catch (err) {
      console.error('[Rupantara] Gagal merender halaman:', err);
      pageEl.innerHTML = `<section class="page"><div class="card">${UI.stateBlock({
        type: 'error', icon: 'alertCircle',
        title: 'Terjadi kesalahan saat memuat halaman',
        message: 'Silakan muat ulang. Data Anda tetap aman di perangkat ini.',
        actions: '<button type="button" class="btn btn--primary btn--sm" onclick="location.reload()">Muat Ulang</button>',
      })}</div></section>`;
      rendered = true;
    }
    if (!rendered) renderNotFound(pageEl);

    currentPage = rendered && page ? page : null;
    currentRoute = rendered && def ? def : null;
    const title = currentPage ? currentPage.title : 'Tidak ditemukan';
    document.title = `${title} · ${data.APP_NAME}`;
    utils.qs('#topbar-title').textContent = title;
    utils.qs('#topbar-crumb').textContent = currentRoute ? currentRoute.crumb : '—';
    setActiveNav(currentRoute ? currentRoute.nav : null);

    window.scrollTo({ top: 0 });
    // Fokus ke judul halaman agar pembaca layar mengumumkan perpindahan halaman.
    const heading = pageEl.querySelector('.page-head__title');
    if (heading) heading.focus({ preventScroll: true });
  };

  const rerender = () => route();

  /* ======================= SHELL ======================= */
  const updateBalance = () => {
    const hidden = Storage.getPref('hideBalance');
    const text = hidden ? 'Rp ••••••' : rp(Storage.getBalance());
    utils.qsa('[data-shell-balance]').forEach((el) => { el.textContent = text; });
  };

  const applyTheme = (theme) => {
    // Matikan transisi sesaat agar seluruh warna berganti serempak (tanpa efek berkedip bertahap)
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.dataset.theme = theme;
    void root.offsetWidth; // paksa reflow dengan transisi nonaktif
    setTimeout(() => root.classList.remove('theme-switching'), 50);
    const btn = utils.qs('#theme-toggle');
    if (btn) {
      const dark = theme === 'dark';
      btn.innerHTML = R.icon(dark ? 'sun' : 'moon', { size: 20 });
      btn.setAttribute('aria-label', dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
      btn.setAttribute('aria-pressed', String(dark));
    }
  };

  const initTheme = () => {
    const saved = Storage.getPref('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));
    utils.qs('#theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      Storage.setPref('theme', next);
    });
  };

  const openDrawer = () => {
    document.body.classList.add('drawer-open');
    utils.qs('#sidebar-backdrop').hidden = false;
    utils.qs('#menu-toggle').setAttribute('aria-expanded', 'true');
    const first = utils.qs('#sidebar a');
    if (first) first.focus();
  };
  function closeDrawer() {
    if (!document.body.classList.contains('drawer-open')) return;
    document.body.classList.remove('drawer-open');
    utils.qs('#sidebar-backdrop').hidden = true;
    utils.qs('#menu-toggle').setAttribute('aria-expanded', 'false');
  }

  const confirmReset = async () => {
    const yes = await UI.confirm({
      title: 'Reset data demo?',
      message: 'Saldo kembali ke awal, semua riwayat dihapus, dan status tagihan/cicilan kembali seperti data simulasi awal.',
      confirmText: 'Reset data', tone: 'danger', icon: 'refresh',
    });
    if (!yes) return;
    const res = Storage.reset();
    if (res.ok) UI.toast('success', 'Data demo direset', `Saldo kembali ${rp(data.INITIAL_BALANCE)}.`);
    else UI.toast('error', 'Reset gagal', res.error);
  };

  const injectBrand = () => {
    utils.qsa('[data-logo]').forEach((el) => { el.innerHTML = R.logo({ size: Number(el.dataset.logo) || 36 }); });
    utils.qsa('[data-icon]').forEach((el) => { el.insertAdjacentHTML('afterbegin', R.icon(el.dataset.icon, { size: Number(el.dataset.iconSize) || 20 })); });
  };

  /* ======================= ERROR GLOBAL ======================= */
  let lastErrorToast = 0;
  const reportError = (err) => {
    console.error('[Rupantara] Error tidak tertangani:', err);
    const now = Date.now();
    if (now - lastErrorToast < 3000) return; // cegah spam notifikasi
    lastErrorToast = now;
    UI.toast('error', 'Terjadi kesalahan', 'Aksi tidak selesai. Data tersimpan Anda tetap aman.');
  };

  /* ======================= INIT ======================= */
  const init = () => {
    window.addEventListener('error', (e) => reportError(e.error || e.message));
    window.addEventListener('unhandledrejection', (e) => reportError(e.reason));

    Storage.init();
    injectBrand();
    initTheme();
    updateBalance();

    utils.qs('#menu-toggle').addEventListener('click', () => (
      document.body.classList.contains('drawer-open') ? closeDrawer() : openDrawer()));
    utils.qs('#sidebar-backdrop').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !UI.modalCount) closeDrawer(); });
    utils.qsa('[data-reset-demo]').forEach((b) => b.addEventListener('click', confirmReset));
    utils.qsa('[data-open-topup]').forEach((b) => b.addEventListener('click', () => Checkout.openTopup()));

    Storage.subscribe((reason) => {
      updateBalance();
      if (reason === 'external' || reason === 'reset') { rerender(); return; }
      if (currentPage && typeof currentPage.onStoreChange === 'function') {
        try { currentPage.onStoreChange(reason); } catch (err) { console.error(err); }
      }
    });

    window.addEventListener('hashchange', route);
    if (!window.location.hash) window.history.replaceState(null, '', '#/beranda');
    route();

    const notice = Storage.consumeNotice();
    if (notice === 'corrupt') UI.toast('warning', 'Data lokal rusak dan telah dipulihkan', 'Cadangan data lama disimpan. Aplikasi memakai data awal.', 8000);
    if (notice === 'repaired') UI.toast('warning', 'Sebagian data lokal tidak valid', 'Entri yang rusak dibuang otomatis.', 8000);
    if (notice === 'unavailable') UI.toast('warning', 'LocalStorage tidak tersedia', 'Data hanya tersimpan sementara selama tab ini terbuka.', 8000);

    // Mode uji otomatis: index.html?test=<suite>
    const testSuite = new URLSearchParams(window.location.search).get('test');
    if (testSuite) {
      const s = document.createElement('script');
      s.src = 'tests/e2e.js';
      document.body.appendChild(s);
    }
  };

  R.App = { init, rerender, confirmReset, route };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
