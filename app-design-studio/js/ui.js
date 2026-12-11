/* ui.js — small UI toolkit: modal dialogs (focus trapped, Esc to close), confirm/prompt, toasts, popup menus, icon placeholders. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, esc = U.esc;
  const t = (k, v) => ADS.i18n.t(k, v);

  ADS.decorate = function (root) {
    (root || document).querySelectorAll('[data-ico]').forEach((n) => { if (!n.firstChild) n.innerHTML = ADS.icon(n.getAttribute('data-ico'), 18); });
  };

  /* ---------- toast ---------- */
  ADS.toast = function (msg, ms) {
    const root = document.getElementById('toastRoot');
    // identical messages replace each other; at most 3 stacked
    Array.from(root.children).forEach((c) => { if (c.textContent === msg) c.remove(); });
    while (root.children.length >= 3) root.firstChild.remove();
    const n = document.createElement('div');
    n.className = 'ui-toast'; n.textContent = msg;
    root.appendChild(n);
    setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 300); }, ms || 3200);
  };

  /* ---------- modal ---------- */
  const stack = [];
  const blocked = new Map();
  function syncModals() {
    if (stack.length) {
      document.querySelectorAll('#app, #previewLayer, .ui-welcome').forEach((node) => {
        if (!blocked.has(node)) blocked.set(node, node.inert);
        node.inert = true;
      });
      stack.forEach((item, index) => { item.el.inert = index !== stack.length - 1; });
    } else {
      blocked.forEach((inert, node) => { node.inert = inert; });
      blocked.clear();
    }
  }
  const focusable = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const modal = (ADS.modal = {
    open(o) {
      const root = document.getElementById('modalRoot');
      const wrap = document.createElement('div');
      wrap.className = 'ui-modal-wrap';
      const id = 'dlg' + Math.random().toString(36).slice(2, 7);
      wrap.innerHTML = '<div class="ui-modal ' + (o.size || '') + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '"><header><h3 id="' + id + '">' + esc(o.title || '') + '</h3><button type="button" class="ui-x" aria-label="' + esc(t('common.close')) + '">' + ADS.icon('close', 18) + '</button></header><div class="ui-modal-body"></div>' + (o.buttons ? '<footer></footer>' : '') + '</div>';
      const box = wrap.querySelector('.ui-modal'), bodyEl = wrap.querySelector('.ui-modal-body');
      if (typeof o.body === 'string') bodyEl.innerHTML = o.body; else if (o.body) bodyEl.appendChild(o.body);
      const prevFocus = document.activeElement;
      const api = {
        el: wrap, body: bodyEl,
        close(result) {
          if (!wrap.isConnected) return;
          wrap.remove();
          const i = stack.indexOf(api); if (i >= 0) stack.splice(i, 1);
          syncModals();
          document.removeEventListener('keydown', onKey, true);
          if (prevFocus?.isConnected) try { prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
          o.onClose && o.onClose(result);
        },
      };
      const onKey = (e) => {
        if (stack[stack.length - 1] !== api) return;
        if (e.key === 'Escape') { e.stopPropagation(); api.close(); }
        else if (e.key === 'Tab') {
          const f = Array.from(box.querySelectorAll(focusable)).filter((n) => n.offsetParent !== null);
          if (!f.length) return;
          const first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      };
      wrap.querySelector('.ui-x').addEventListener('click', () => api.close());
      wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) api.close(); });
      if (o.buttons) {
        const f = wrap.querySelector('footer');
        o.buttons.forEach((b) => {
          const btn = document.createElement('button');
          btn.type = 'button'; btn.className = 'ui-btn' + (b.primary ? ' primary' : '') + (b.danger ? ' danger' : '') + (b.ghost ? ' ghost' : '');
          btn.textContent = b.label;
          btn.addEventListener('click', () => { const r = b.run ? b.run(api) : undefined; if (b.close !== false && r !== false) api.close(b.value); });
          f.appendChild(btn);
        });
      }
      root.appendChild(wrap); stack.push(api); syncModals();
      document.addEventListener('keydown', onKey, true);
      ADS.decorate(wrap);
      o.onMount && o.onMount(bodyEl, api);
      if (!bodyEl.contains(document.activeElement)) { const first = box.querySelector('input,textarea,select,button.primary,button:not(.ui-x)') || box.querySelector('.ui-x'); first && first.focus(); }
      return api;
    },
    confirm(o) {
      return new Promise((res) => {
        modal.open({ title: o.title, size: 'sm', body: '<p>' + esc(o.text || '') + '</p>', onClose: (r) => res(r === true),
          buttons: [{ label: o.cancel || t('common.cancel'), ghost: true, value: false }, { label: o.ok || t('common.ok'), primary: !o.danger, danger: !!o.danger, value: true }] });
      });
    },
    prompt(o) {
      return new Promise((res) => {
        let input;
        modal.open({ title: o.title, size: 'sm', body: '<label class="ui-label" for="pmt">' + esc(o.label || '') + '</label><input class="ui-input" id="pmt" maxlength="' + (o.max || 80) + '" value="' + esc(o.value || '') + '">',
          onMount(b) { input = b.querySelector('#pmt'); input.select(); input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { res(input.value); b.closest('.ui-modal-wrap').querySelector('footer .primary').click(); } }); },
          onClose: () => res(null),
          buttons: [{ label: t('common.cancel'), ghost: true }, { label: t('common.ok'), primary: true, run: () => { res(input.value); } }] });
      });
    },
  });

  /* ---------- popup menu ---------- */
  let openMenu = null, menuAnchor = null;
  ADS.menu = {
    close(restoreFocus) {
      if (!openMenu) return;
      const anchor = menuAnchor;
      openMenu.remove();
      openMenu = menuAnchor = null;
      if (anchor?.hasAttribute('aria-expanded')) anchor.setAttribute('aria-expanded', 'false');
      if (restoreFocus && anchor?.isConnected) anchor.focus({ preventScroll: true });
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', keys, true);
    },
    open(anchor, items, opts = {}) {
      ADS.menu.close();
      const m = document.createElement('div');
      m.className = 'ui-menu'; m.setAttribute('role', 'menu');
      m.innerHTML = items.map((it, i) => it.sep ? '<hr>' : '<button type="button" role="menuitem" class="ui-menu-i' + (it.danger ? ' danger' : '') + '" data-i="' + i + '"' + (it.disabled ? ' disabled' : '') + '>' + (it.icon ? ADS.icon(it.icon, 16) : '') + '<span>' + esc(it.label) + '</span></button>').join('');
      document.body.appendChild(m);
      const r = anchor.getBoundingClientRect(), mw = m.offsetWidth;
      const spaceAbove = r.top - 14, spaceBelow = innerHeight - r.bottom - 14;
      const below = opts.below || m.offsetHeight > spaceAbove && spaceBelow >= spaceAbove;
      const available = Math.max(46, below ? spaceBelow : spaceAbove);
      m.style.maxHeight = available + 'px';
      const y = below ? r.bottom + 6 : r.top - m.offsetHeight - 6;
      m.style.left = U.clamp(r.left + (r.width - mw) / 2, 8, innerWidth - mw - 8) + 'px';
      m.style.top = U.clamp(y, 8, innerHeight - m.offsetHeight - 8) + 'px';
      m.addEventListener('click', (e) => {
        const button = e.target.closest('[data-i]');
        if (!button) return;
        const item = items[Number(button.dataset.i)];
        ADS.menu.close(true);
        item.run?.();
      });
      openMenu = m;
      menuAnchor = anchor;
      if (anchor.hasAttribute('aria-expanded')) anchor.setAttribute('aria-expanded', 'true');
      document.addEventListener('pointerdown', outside, true);
      document.addEventListener('keydown', keys, true);
      m.querySelector('button:not([disabled])')?.focus({ preventScroll: true });
    },
  };
  function outside(e) { if (openMenu && !openMenu.contains(e.target)) ADS.menu.close(); }
  function keys(e) {
    if (!openMenu) return;
    if (e.key === 'Escape') { e.stopPropagation(); ADS.menu.close(true); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const buttons = Array.from(openMenu.querySelectorAll('button:not([disabled])'));
      if (!buttons.length) return;
      const i = buttons.indexOf(document.activeElement);
      buttons[(i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length].focus();
    }
  }
})();
