/**
 * Rupantara — ui.js
 * Komponen UI yang dipakai ulang: toast, modal (bertumpuk), konfirmasi,
 * loading tombol, empty/error state, dan error pada field form.
 */
(() => {
  'use strict';
  const R = (window.Rupantara = window.Rupantara || {});
  const { utils } = R;
  const esc = utils.escapeHtml;

  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const modalStack = [];

  /* ======================== TOAST ======================== */
  const TOAST_ICON = { success: 'checkCircle', error: 'alertCircle', warning: 'alertTriangle', info: 'info' };

  const toast = (type, title, message = '', duration = 4200) => {
    const root = document.getElementById('toast-root');
    if (!root) return;
    while (root.children.length >= 4) root.firstElementChild.remove();

    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = `
      <span class="toast__icon">${R.icon(TOAST_ICON[type] || 'info')}</span>
      <div class="toast__body">
        <p class="toast__title">${esc(title)}</p>
        ${message ? `<p class="toast__msg">${esc(message)}</p>` : ''}
      </div>
      <button type="button" class="toast__close" aria-label="Tutup notifikasi">${R.icon('x', { size: 16 })}</button>`;

    const remove = () => {
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 200);
    };
    el.querySelector('.toast__close').addEventListener('click', remove);
    root.appendChild(el);
    if (duration > 0) setTimeout(remove, duration);
  };

  /* ======================== MODAL ======================== */
  const onKeydown = (e) => {
    const top = modalStack[modalStack.length - 1];
    if (!top) return;
    if (e.key === 'Escape' && top.dismissible && !top.locked) {
      e.preventDefault();
      top.close();
    }
    if (e.key === 'Tab') {
      const items = utils.qsa(FOCUSABLE, top.dialog).filter((n) => n.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  document.addEventListener('keydown', onKeydown);

  /**
   * Buka modal. `body` berupa string HTML (sudah di-escape oleh pemanggil).
   * Mengembalikan handle { dialog, close, setBody, setFooter, lock }.
   */
  const openModal = ({ title = '', body = '', footer = '', size = 'md', dismissible = true, onClose, className = '' } = {}) => {
    const root = document.getElementById('modal-root');
    const previouslyFocused = document.activeElement;
    const titleId = `modal-title-${Date.now()}-${modalStack.length}`;

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal modal--${size} ${className}" role="dialog" aria-modal="true" aria-labelledby="${titleId}">
        <header class="modal__header">
          <h2 class="modal__title" id="${titleId}">${esc(title)}</h2>
          <button type="button" class="icon-btn modal__close" aria-label="Tutup">${R.icon('x')}</button>
        </header>
        <div class="modal__body"></div>
        <footer class="modal__footer"></footer>
      </div>`;

    const dialog = overlay.querySelector('.modal');
    const bodyEl = overlay.querySelector('.modal__body');
    const footerEl = overlay.querySelector('.modal__footer');
    const closeBtn = overlay.querySelector('.modal__close');

    let closed = false;
    const handle = {
      dialog,
      dismissible,
      locked: false,
      close(reason = 'dismiss') {
        if (closed) return;
        closed = true;
        const idx = modalStack.indexOf(handle);
        if (idx >= 0) modalStack.splice(idx, 1);
        overlay.classList.add('is-leaving');
        setTimeout(() => overlay.remove(), 180);
        if (!modalStack.length) document.body.classList.remove('has-modal');
        if (previouslyFocused && typeof previouslyFocused.focus === 'function' && document.contains(previouslyFocused)) {
          previouslyFocused.focus({ preventScroll: true });
        }
        if (typeof onClose === 'function') onClose(reason);
      },
      setBody(html) { bodyEl.innerHTML = html; },
      setFooter(html) {
        footerEl.innerHTML = html;
        footerEl.hidden = !html;
      },
      setTitle(text) { dialog.querySelector('.modal__title').textContent = text; },
      /** Saat proses berjalan, modal tidak bisa ditutup (cegah pembatalan setengah jalan). */
      lock(isLocked) {
        handle.locked = isLocked;
        closeBtn.disabled = isLocked;
      },
      get isOpen() { return !closed; },
    };

    handle.setBody(body);
    handle.setFooter(footer);
    closeBtn.hidden = !dismissible;
    closeBtn.addEventListener('click', () => { if (!handle.locked) handle.close(); });
    overlay.addEventListener('mousedown', (e) => {
      if (e.target === overlay && dismissible && !handle.locked) handle.close();
    });

    root.appendChild(overlay);
    modalStack.push(handle);
    document.body.classList.add('has-modal');
    requestAnimationFrame(() => {
      const target = dialog.querySelector('[autofocus]') || utils.qsa(FOCUSABLE, bodyEl)[0] || closeBtn;
      if (target) target.focus({ preventScroll: true });
    });
    return handle;
  };

  const closeAllModals = () => [...modalStack].reverse().forEach((m) => m.close('route'));

  /**
   * Dialog konfirmasi berbasis Promise.
   * const ok = await UI.confirm({ title, message, confirmText, tone: 'danger' })
   */
  const confirm = ({ title, message, details = '', confirmText = 'Ya, lanjutkan', cancelText = 'Batal', tone = 'primary', icon = null } = {}) =>
    new Promise((resolve) => {
      let answered = false;
      const iconName = icon || (tone === 'danger' ? 'alertTriangle' : 'info');
      const modal = openModal({
        title,
        size: 'sm',
        body: `
          <div class="confirm">
            <span class="confirm__icon confirm__icon--${tone}">${R.icon(iconName, { size: 24 })}</span>
            <p class="confirm__msg">${esc(message)}</p>
            ${details}
          </div>`,
        footer: `
          <button type="button" class="btn btn--ghost" data-action="cancel">${esc(cancelText)}</button>
          <button type="button" class="btn ${tone === 'danger' ? 'btn--danger' : 'btn--primary'}" data-action="ok" autofocus>${esc(confirmText)}</button>`,
        onClose: () => { if (!answered) resolve(false); },
      });
      modal.dialog.querySelector('[data-action="cancel"]').addEventListener('click', () => modal.close());
      modal.dialog.querySelector('[data-action="ok"]').addEventListener('click', () => {
        answered = true;
        resolve(true);
        modal.close('confirm');
      });
    });

  /* ======================== LOADING ======================== */
  const setButtonLoading = (btn, isLoading, loadingText = 'Memproses...') => {
    if (!btn) return;
    if (isLoading) {
      if (!btn.dataset.label) btn.dataset.label = btn.innerHTML;
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      btn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${esc(loadingText)}</span>`;
    } else {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      if (btn.dataset.label) btn.innerHTML = btn.dataset.label;
      delete btn.dataset.label;
    }
  };

  const loadingBlock = (text = 'Memuat...') => `
    <div class="state state--loading" role="status" aria-live="polite">
      <span class="spinner spinner--lg" aria-hidden="true"></span>
      <p class="state__title">${esc(text)}</p>
    </div>`;

  /* ======================== STATE BLOCK ======================== */
  /** Empty / error / not-found / success state yang konsisten di semua halaman. */
  const stateBlock = ({ type = 'empty', icon = 'inbox', title, message = '', actions = '' }) => `
    <div class="state state--${type}" ${type === 'error' ? 'role="alert"' : ''}>
      <span class="state__icon">${R.icon(icon, { size: 28 })}</span>
      <p class="state__title">${esc(title)}</p>
      ${message ? `<p class="state__msg">${esc(message)}</p>` : ''}
      ${actions ? `<div class="state__actions">${actions}</div>` : ''}
    </div>`;

  /* ======================== FIELD ERROR ======================== */
  const setFieldError = (input, message) => {
    if (!input) return;
    const field = input.closest('.field');
    const errEl = field && field.querySelector('.field__error');
    input.setAttribute('aria-invalid', 'true');
    if (errEl) {
      errEl.textContent = message;
      errEl.hidden = false;
      if (!input.getAttribute('aria-describedby')?.includes(errEl.id)) {
        input.setAttribute('aria-describedby', `${input.getAttribute('aria-describedby') || ''} ${errEl.id}`.trim());
      }
    }
    if (field) field.classList.add('has-error');
  };

  const clearFieldError = (input) => {
    if (!input) return;
    const field = input.closest('.field');
    const errEl = field && field.querySelector('.field__error');
    input.removeAttribute('aria-invalid');
    if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
    if (field) field.classList.remove('has-error');
  };

  /** Badge status transaksi/tagihan. */
  const statusBadge = (status) => {
    const map = {
      success: ['badge--success', 'Berhasil', 'checkCircle'],
      failed: ['badge--danger', 'Gagal', 'alertCircle'],
      paid: ['badge--success', 'Lunas', 'checkCircle'],
      unpaid: ['badge--warning', 'Belum Lunas', 'clock'],
      overdue: ['badge--danger', 'Terlambat', 'alertTriangle'],
    };
    const [cls, label, icon] = map[status] || ['badge--neutral', status, 'info'];
    return `<span class="badge ${cls}">${R.icon(icon, { size: 14 })}${label}</span>`;
  };

  R.UI = {
    toast,
    openModal,
    closeAllModals,
    confirm,
    setButtonLoading,
    loadingBlock,
    stateBlock,
    setFieldError,
    clearFieldError,
    statusBadge,
    get modalCount() { return modalStack.length; },
  };
})();
