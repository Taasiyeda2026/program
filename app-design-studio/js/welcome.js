/* welcome.js — the studio's entry screen. Five ways in: new project, start from a template, open an example,
   continue existing work, load a backup. Shown when the studio starts on its own (not when a host application embeds it
   in a frame, and not when the user switched it off). Closing it (Esc / "enter the studio") leaves the current project as it is. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, esc = U.esc;
  const t = (k, v) => ADS.i18n.t(k, v);
  const PREF_KEY = 'taasiyeda.app-design-studio.welcome.v1';
  const focusable = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

  let root = null, view = 'home', prevFocus = null, busy = false, cache = { list: [] };

  const readPref = () => { try { const o = JSON.parse(localStorage.getItem(PREF_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  const writePref = (o) => { try { localStorage.setItem(PREF_KEY, JSON.stringify(o)); } catch (e) { /* optional */ } };
  const embedded = () => { try { return window.self !== window.top; } catch (e) { return true; } };
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleString(ADS.i18n.lang === 'ar' ? 'ar' : 'he-IL', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return ''; } };
  const pick = (o) => (o && (o[ADS.i18n.lang] || o.he)) || '';

  const W = (ADS.welcome = {
    pref: { get: () => readPref().show !== false, set: (show) => writePref({ show: !!show }) },
    /* should the studio open on the entry screen? */
    shouldShow() {
      const q = new URLSearchParams(location.search);
      if (q.get('welcome') === '1') return true;
      if (q.get('welcome') === '0' || q.has('nowelcome')) return false;
      if (embedded()) return false;
      return readPref().show !== false;
    },
    get isOpen() { return !!root; },

    async show(startView) {
      if (root) { W.go(startView || 'home'); return; }
      prevFocus = document.activeElement;
      root = document.createElement('div');
      root.className = 'ui-welcome'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'wlTitle');
      document.body.appendChild(root);
      document.body.classList.add('welcome-open');
      document.addEventListener('keydown', onKey, true);
      root.addEventListener('dragover', (e) => { if (hasFile(e)) { e.preventDefault(); root.classList.add('drag'); } });
      root.addEventListener('dragleave', (e) => { if (e.target === root) root.classList.remove('drag'); });
      root.addEventListener('drop', (e) => { root.classList.remove('drag'); if (hasFile(e)) { e.preventDefault(); ADS.app.importBlob(e.dataTransfer.files[0]); } });
      await refreshList();
      view = startView || 'home';
      render();
    },
    hide(opts) {
      if (!root) return;
      document.removeEventListener('keydown', onKey, true);
      root.remove(); root = null; document.body.classList.remove('welcome-open');
      if (!(opts && opts.noFocus) && prevFocus && prevFocus.isConnected && prevFocus.focus) try { prevFocus.focus(); } catch (e) { /* ignore */ }
      else { const c = document.getElementById('canvasArea'); c && c.focus && c.focus({ preventScroll: true }); }
    },
    go(v) { view = v; render(); },
  });

  const hasFile = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0;
  async function refreshList() { try { cache.list = await ADS.storage.list(); } catch (e) { cache.list = []; } }

  function onKey(e) {
    if (!root) return;
    // dialogs opened from the entry screen (name prompt, confirmations) sit above it and handle their own keys
    if (document.querySelector('#modalRoot .ui-modal-wrap')) return;
    if (e.key === 'Escape') { e.stopPropagation(); if (view !== 'home') W.go('home'); else W.hide(); return; }
    if (e.key !== 'Tab') return;
    const f = Array.from(root.querySelectorAll(focusable)).filter((n) => n.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
  }

  function tile(id, icon, title, desc, extra) {
    return '<div class="wl-tile" data-tile="' + id + '"><button type="button" class="wl-main" data-act="' + id + '"' + (extra && extra.disabled ? ' disabled' : '') + '><span class="wl-ic" data-ico="' + icon + '"></span><span class="wl-tx"><b>' + esc(title) + '</b><small>' + esc(desc) + '</small></span></button>' + ((extra && extra.more) || '') + '</div>';
  }

  function render() {
    if (!root) return;
    const lang = ADS.i18n.lang, list = cache.list;
    let body = '';
    if (view === 'home') {
      const last = list[0];
      body = '<div class="wl-grid">' +
        tile('new', 'plus', t('welcome.new'), t('welcome.new.d')) +
        tile('tpl', 'grid', t('welcome.tpl'), t('welcome.tpl.d')) +
        tile('ex', 'sparkles', t('welcome.ex'), t('welcome.ex.d')) +
        tile('cont', 'clock', t('welcome.cont'), last ? t('welcome.cont.d', { name: last.name, date: fmtDate(last.updatedAt) }) : t('welcome.cont.none'),
          { disabled: !last, more: list.length > 1 ? '<button type="button" class="wl-more" data-act="projects">' + esc(t('welcome.all', { n: list.length })) + '</button>' : '' }) +
        tile('backup', 'upload', t('welcome.backup'), t('welcome.backup.d')) +
        '</div><p class="wl-drop">' + esc(t('welcome.drop')) + '</p>';
    } else if (view === 'tpl') {
      const p = ADS.store.newProject({ lang }); const T = ADS.templates, R = ADS.registry, k = 0.3;
      body = sub(t('welcome.tpl'), t('welcome.tpl.hint')) + '<div class="wl-tpls">' +
        '<div class="wl-tpl"><button type="button" data-tplid="__starter"><span class="wl-tbox wl-starter"><b>' + esc(t('welcome.starter')) + '</b><small>' + esc(t('welcome.starter.d')) + '</small></span><span class="wl-tname">' + esc(t('welcome.starter')) + '</span></button></div>' +
        T.screens.map((tp) => {
          const scr = T.build(tp.id, p);
          return '<div class="wl-tpl"><button type="button" data-tplid="' + tp.id + '" aria-label="' + esc(pick(tp.name)) + '"><span class="wl-tbox" style="width:' + (390 * k) + 'px;height:' + (844 * k) + 'px"><span class="ads-screen" style="' + R.screenStyle(scr, p) + ';transform:scale(' + k + ');transform-origin:0 0;direction:rtl">' + R.screenHTML(scr, p, { mode: 'static' }) + '</span></span><span class="wl-tname">' + esc(pick(tp.name)) + '</span></button></div>';
        }).join('') + '</div>';
    } else if (view === 'ex') {
      body = sub(t('welcome.ex'), t('ex.hint')) + '<div class="wl-exs">' + ADS.examples.list.map((ex) => {
        const svg = ADS.exampleArt && ADS.exampleArt.logo(ex.id);
        return '<div class="wl-ex" style="--c:' + esc(ex.color) + '"><button type="button" data-exid="' + ex.id + '"><span class="wl-logo">' + (svg ? '<img alt="" src="' + esc(U.svgToDataURL(svg)) + '">' : '') + '</span><span class="wl-tx"><b>' + esc(ex.title) + '</b><small>' + esc(pick(ex.tag)) + '</small><em>' + esc(pick(ex.product.need)) + '</em></span></button></div>';
      }).join('') + '</div>';
    } else if (view === 'projects') {
      body = sub(t('file.projects'), '') + (list.length ? '<ul class="ui-plist wl-plist">' + list.map((x) => '<li><div><b>' + esc(x.name) + '</b><small>' + esc(fmtDate(x.updatedAt)) + ' · ' + esc(t('file.nscreens', { n: x.screens })) + '</small></div><button type="button" class="ui-btn sm primary" data-open="' + esc(x.id) + '">' + esc(t('welcome.open')) + '</button><button type="button" class="ui-btn sm ghost danger" data-del="' + esc(x.id) + '" aria-label="' + esc(t('proj.delete') + ': ' + x.name) + '">' + ADS.icon('trash', 16) + '</button></li>').join('') + '</ul>' : '<p class="ui-hint">' + esc(t('welcome.cont.none')) + '</p>');
    }
    const cur = ADS.store.project;
    root.innerHTML = '<div class="wl-box"><header class="wl-head"><div class="wl-brand"><span class="wl-mark" data-ico="phone2"></span><div><h1 id="wlTitle">' + esc(t('welcome.title')) + '</h1><p>' + esc(t('welcome.sub')) + '</p></div></div>' +
      '<div class="wl-tools"><button type="button" class="ui-btn sm" data-act="lang" aria-label="' + esc(t('tb.language')) + '">' + (lang === 'ar' ? 'עב' : 'ع') + '</button></div></header>' +
      '<main class="wl-body" id="wlBody">' + body + '</main>' +
      '<footer class="wl-foot"><label class="wl-chk"><input type="checkbox" id="wlAlways"' + (W.pref.get() ? ' checked' : '') + '> <span>' + esc(t('welcome.always')) + '</span></label>' +
      '<button type="button" class="ui-btn primary" data-act="enter">' + esc(cur && !isPristine() ? t('welcome.enter.cont', { name: cur.name }) : t('welcome.enter')) + '</button></footer></div>';
    ADS.decorate(root);
    root.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => act(b.dataset.act)));
    root.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => W.go('home')));
    root.querySelectorAll('[data-tplid]').forEach((b) => b.addEventListener('click', () => guard(() => ADS.app.newFromTemplate(b.dataset.tplid))));
    root.querySelectorAll('[data-exid]').forEach((b) => b.addEventListener('click', () => guard(() => ADS.app.openExample(b.dataset.exid))));
    root.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => guard(() => ADS.app.openSaved(b.dataset.open))));
    root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await ADS.modal.confirm({ title: t('proj.delete'), text: t('proj.trashed'), ok: t('proj.delete'), danger: true }))) return;
      await ADS.app.deleteSaved(b.dataset.del); await refreshList(); if (root) { if (!cache.list.length) view = 'home'; render(); }
    }));
    root.querySelector('#wlAlways').addEventListener('change', (e) => W.pref.set(e.target.checked));
    // focus: first actionable control of the current view
    const f = root.querySelector('.wl-body button:not([disabled])') || root.querySelector('footer .primary'); f && f.focus();
  }
  const sub = (title, hint) => '<div class="wl-sub"><button type="button" class="ui-btn sm" data-back="1">' + ADS.icon('arrow-right', 16) + ' ' + esc(t('welcome.back')) + '</button><h2>' + esc(title) + '</h2></div>' + (hint ? '<p class="ui-hint">' + esc(hint) + '</p>' : '');
  /* a project that was never edited or saved: the blank one the studio creates when nothing is stored */
  const isPristine = () => !!(ADS.app && ADS.app.pristine);

  async function guard(fn) { if (busy) return; busy = true; try { await fn(); } finally { busy = false; } }

  async function act(a) {
    if (a === 'new') return guard(() => ADS.app.newProject());
    if (a === 'tpl') return W.go('tpl');
    if (a === 'ex') return W.go('ex');
    if (a === 'projects') return W.go('projects');
    if (a === 'cont') { const last = cache.list[0]; if (!last) return; return guard(() => ADS.app.openSaved(last.id)); }
    if (a === 'backup') return ADS.app.importFile();
    if (a === 'enter') return W.hide();
    if (a === 'lang') { ADS.app.switchUiLang(ADS.i18n.lang === 'ar' ? 'he' : 'ar'); await refreshList(); render(); }
  }

  /* any project that gets opened/created while the entry screen is up closes it */
  W.init = function () {
    ADS.store.on('project', () => { if (root && !ADS.app.switching) W.hide({ noFocus: true }); });
    // keep the entry screen's language in step with the studio
    document.addEventListener('ads:lang', () => { if (root) render(); });
  };
})();
