/* app.js — boot, toolbar wiring, keyboard shortcuts, project management, brand dialog, mobile drawers. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, esc = U.esc;
  const S = () => ADS.store, t = (k, v) => ADS.i18n.t(k, v), $ = (id) => document.getElementById(id);
  const LANG_KEY = 'taasiyeda.app-design-studio.lang.v1';
  let booted = false;
  const drawerMedia = matchMedia('(max-width: 900px)');

  /* a project that was rebuilt from the emergency copy written while the page was closing: save it again right away */
  const wasRecovered = (p) => !!p && ADS.storage.recovered === p.id;

  const App = (ADS.app = {
    /* ---------- boot ---------- */
    async boot() {
      try {
        const saved = (function () { try { return localStorage.getItem(LANG_KEY); } catch (e) { return null; } })();
        await ADS.i18n.load();
                ADS.i18n.set(saved === 'ar' ? 'ar' : 'he');
        let proj = null;
        try { proj = await ADS.storage.loadCurrent(); } catch (e) { console.error('[boot] load', e); }
        if (proj) ADS.i18n.set(proj.lang);
        else { proj = S().newProject({ lang: ADS.i18n.lang }); App.pristine = true; }
        const app = $('app'); app.hidden = false;
        ADS.decorate(document);
        ADS.i18n.apply(document);
        ADS.canvas.init($('canvasArea'));
        ADS.interact.init($('canvasArea'));
        ADS.library.init($('libBody'));
        ADS.props.init($('propBody'));
        ADS.layers.init($('layersBody'));
        ADS.screens.init($('screensBar'));
        wireToolbar(); wireShortcuts(); wirePanels(); wireStore();
        ADS.integration.init();
        ADS.welcome.init();
        ADS.storage.startAutosave();
        S().setProject(proj, { dirty: wasRecovered(proj) });
        if (wasRecovered(proj)) ADS.toast(t('save.recovered'), 7000);
        ADS.storage.restoreHistory();
        $('btnLang').textContent = ADS.i18n.lang === 'ar' ? 'ع' : 'עב';
        updateHint(); updateHistoryButtons(); updateToggles();
        booted = true;
        App.ready = true;
        document.documentElement.setAttribute('data-ads-ready', '1');
        if (ADS.welcome.shouldShow()) ADS.welcome.show();
      } catch (e) {
        console.error('[boot]', e);
        const be = $('bootError');
        be.hidden = false;
        be.innerHTML = '<div><h2>הסטודיו לא נטען / تعذّر تحميل الاستوديو</h2><p>' + esc('נסו לרענן את העמוד או לפתוח מחדש את הסטודיו. / حاولوا تحديث الصفحة أو فتح الاستوديو من جديد.') + '</p></div>';
      }
    },

    /* ---------- projects ---------- */
    async openProject(proj, opts) {
      App.pristine = false;
      ADS.proto.closePreview(); App.setMode('edit', true);
      if (proj.lang !== ADS.i18n.lang) App.setLang(proj.lang, true);
      // whatever is open right now is on disk before anything else replaces it (also covers callers that forgot to flush)
      await ADS.storage.saveNow();
      if (wasRecovered(proj)) { opts = Object.assign({}, opts, { dirty: true }); ADS.toast(t('save.recovered'), 7000); }
      S().setProject(proj, opts);
      if (opts && opts.dirty) await ADS.storage.saveNow();
      else { try { localStorage.setItem(ADS.storage.keys.current, proj.id); } catch (e) { /* ignore */ } ADS.storage.restoreHistory(); }
    },
    async newProject() {
      const name = await ADS.modal.prompt({ title: t('file.new'), label: t('tb.projectname'), value: t('project.default'), max: 80 });
      if (name === null) return;
      await ADS.storage.saveNow();
      const p = S().newProject({ lang: ADS.i18n.lang, name: name.trim() || undefined });
      await App.openProject(p, { dirty: true });
    },
    async openExample(id) {
      await ADS.storage.saveNow();
      const p = ADS.examples.build(id, ADS.i18n.lang);
      await App.openProject(p, { dirty: true });
      ADS.toast(t('ex.opened'), 4200);
      if (ADS.util.isMobile()) App.closePanels();
    },
    /* fill a (new, single-screen) project with the starter kit: splash, home, login */
    fillStarter(p) {
      ['splash', 'home', 'login'].forEach((id, i) => {
        const tp = ADS.templates.build(id, p);
        if (i === 0) Object.assign(p.screens[0], tp);
        else p.screens.push(Object.assign(S().newScreen(tp.name), tp));
      });
    },
    applyStarter() { App.fillStarter(S().project); S().commit('starter', { scope: 'all' }); },
    /* new project whose first screen is a template ('__starter' = the three-screen starter kit) */
    async newFromTemplate(id) {
      await ADS.storage.saveNow();
      const p = S().newProject({ lang: ADS.i18n.lang });
      if (id === '__starter') App.fillStarter(p);
      else Object.assign(p.screens[0], ADS.templates.build(id, p));
      await App.openProject(p, { dirty: true });
    },
    async openSaved(id) {
      await ADS.storage.saveNow();
      if (S().project && S().project.id === id) { if (ADS.welcome.isOpen) ADS.welcome.hide(); return; }
      const p = await ADS.storage.loadProject(id);
      if (!p) { ADS.toast(t('import.invalid'), 5000); return; }
      await App.openProject(p, { dirty: false });
    },
    async deleteSaved(id) {
      if (S().project && S().project.id === id) {
        // deleting the open project: continue with a fresh blank one so nothing is left dangling
        await ADS.storage.trash(id);
        App.switching = true; try { await App.openProject(S().newProject({ lang: ADS.i18n.lang }), { dirty: false }); } finally { App.switching = false; }
        App.pristine = true;
      } else await ADS.storage.trash(id);
    },
    /* UI language from the entry screen: a blank project follows it, existing work keeps its own language */
    switchUiLang(lang) {
      App.switching = true;
      try {
        if (App.pristine) { App.setLang(lang, true); S().setProject(S().newProject({ lang }), { dirty: false }); App.pristine = true; }
        else App.setLang(lang, true);
        $('btnLang').textContent = lang === 'ar' ? 'ع' : 'עב';
      } finally { App.switching = false; }
    },
    openList(tab) { return ADS.projects.open(tab); },
    importFile() { const f = $('fileProject'); f.value = ''; f.click(); },
    /* load a backup file (picked or dropped); an import never overwrites an existing project */
    async importBlob(f) {
      try {
        if (f.size > 40 * 1024 * 1024) throw Object.assign(new Error('too-large'), { code: 'invalid' });
        const p = ADS.storage.parseImport(await U.readAsText(f));
        p.id = U.uid('prj_');
        await ADS.storage.saveNow();
        await App.openProject(p, { dirty: true });
        ADS.toast(t('import.ok'));
      } catch (err) { ADS.toast(t('import.' + (['parse', 'invalid', 'newer', 'empty'].includes(err.code) ? err.code : 'invalid')), 6000); }
    },

    /* ---------- language / mode / panels ---------- */
    setLang(lang, silent) {
      ADS.i18n.set(lang);
      try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
      if (!booted && silent) return;
      $('btnLang').textContent = lang === 'ar' ? 'ع' : 'עב';
      ADS.decorate(document);
      if (S().project && S().project.lang !== lang && !silent) S().change('lang', (p) => { p.lang = lang; }, { scope: 'all' });
      if (S().project) { ADS.library.render(); ADS.props.render(); ADS.layers.render(); ADS.screens.render(); updateHint(); S().emit('save', { status: ADS.storage.status, error: ADS.storage.lastError }); }
      document.dispatchEvent(new CustomEvent('ads:lang', { detail: lang }));
    },
    setMode(mode, quiet) {
      const ui = ADS.ui;
      if (ui.mode === mode) return;
      ui.mode = mode;
      const edit = mode === 'edit';
      document.body.classList.toggle('mode-preview', !edit);
      $('btnModeEdit').classList.toggle('on', edit); $('btnModeEdit').setAttribute('aria-pressed', edit);
      $('btnModePreview').classList.toggle('on', !edit); $('btnModePreview').setAttribute('aria-pressed', !edit);
      if (edit) { ADS.proto.closePreview(); }
      else { S().select([]); ADS.proto.openPreview({ from: S().activeId }); }
      ADS.canvas.refresh(); S().emit('selection', S().sel);
      if (!quiet) S().emit('ui', 'mode');
    },
    closePanels() {
      const focused = document.activeElement;
      const returnTo = $('libPanel').contains(focused) ? $('btnLibToggle') : $('propPanel').contains(focused) ? $('btnPropToggle') : null;
      showPanel(null);
      if (drawerMedia.matches) returnTo?.focus({ preventScroll: true });
    },
    openPanel(which) {
      if (!drawerMedia.matches) return;
      showPanel(which);
      document.querySelector('#' + which + 'Panel .panel-close')?.focus({ preventScroll: true });
    },
    pickImage(cb) {
      const f = $('fileImage'); f.value = '';
      f.onchange = () => { const file = f.files && f.files[0]; f.onchange = null; if (file) cb(file); };
      f.click();
    },
    brandDialog() { openBrand(); },

    /* ---------- keyboard / screen-reader support ---------- */
    say(msg) {
      const el = $('a11yLive'); if (!el) return;
      clearTimeout(App._sayT);
      el.textContent = '';
      App._sayT = setTimeout(() => { el.textContent = msg; }, 40);
    },
    describeSelection() {
      const st = S(), els = st.selected();
      if (!els.length) return t('a11y.none');
      if (els.length > 1) return t('a11y.selected.many', { n: els.length });
      const e = els[0], def = ADS.registry.get(e.type);
      return t('a11y.selected', { name: (ADS.graphicLayerName?.(e) || e.name) || def.name[ADS.i18n.lang], x: Math.round(e.x), y: Math.round(e.y), w: Math.round(e.w), h: Math.round(e.h), r: Math.round(e.rot || 0) });
    },
    /* Tab / Shift+Tab on the canvas walks through the selectable units in reading order; returns false at the ends so focus can leave */
    cycleSelection(dir) {
      const st = S(), scr = st.screen();
      const pool = scr.elements.filter((e) => !e.hidden && (!st.focus || st.chain(scr, e).includes(st.focus)));
      const units = st.units(scr, pool.map((e) => e.id), st.focus).map((u) => {
        const els = scr.elements.filter((e) => u.ids.includes(e.id)), b = ADS.actions.boundsOf(els);
        return { u, b };
      }).sort((a, b) => (a.b.y - b.b.y) || (b.b.x - a.b.x));
      if (!units.length) return false;
      const cur = units.findIndex((x) => x.u.ids.includes(st.sel[0]));
      const next = cur < 0 ? (dir > 0 ? 0 : units.length - 1) : cur + dir;
      if (next < 0 || next >= units.length) return false;
      st.select(units[next].u.ids.slice(0, 1));
      return true;
    },
    stepScreen(dir) {
      const st = S(), a = st.project.screens, i = a.findIndex((s) => s.id === st.activeId), j = U.clamp(i + dir, 0, a.length - 1);
      if (j !== i) { st.setActive(a[j].id); App.say(t('a11y.screen', { name: a[j].name })); }
    },
    keysHelp() {
      const keys = ['select', 'move', 'resize', 'rotate', 'text', 'group', 'edit', 'undo', 'layer', 'screens', 'zoom'];
      ADS.modal.open({ title: t('keys.title'), size: 'md', body: '<ul class="ui-keys">' + keys.map((k) => '<li>' + esc(t('keys.' + k)) + '</li>').join('') + '</ul>', buttons: [{ label: t('common.close'), primary: true }] });
    },
  });

  /* ---------- store → UI ---------- */
  function wireStore() {
    const st = S();
    st.on('project', () => { $('projectName').value = st.project.name; updateToggles(); updateHint(); });
    st.on('change', (info) => { if (!(info && info.loaded)) App.pristine = false; if (document.activeElement !== $('projectName')) $('projectName').value = st.project.name; updateHint(); updateToggles(); });
    st.on('active', updateHint);
    st.on('history', updateHistoryButtons);
    st.on('ui', () => { $('btnZoomVal').textContent = Math.round(ADS.ui.zoom * 100) + '%'; updateToggles(); });
    st.on('selection', U.debounce(() => { if (document.activeElement === $('canvasArea')) App.say(App.describeSelection()); }, 120));
    st.on('selection', () => { const sel = st.sel.length > 0; ['btnCopy', 'btnDup', 'btnDelete'].forEach((id) => { $(id).disabled = !sel; }); });
    st.on('save', (e) => {
      const el = $('saveState'); el.dataset.state = e.status;
      el.textContent = e.status === 'saved' ? t('save.saved') : e.status === 'saving' ? t('save.saving') : e.status === 'dirty' ? t('save.dirty') : e.status === 'error' ? t(e.error === 'quota' ? 'save.quota' : 'save.error') : '';
      if (e.status === 'error') ADS.toast(t(e.error === 'quota' ? 'save.quota.long' : 'save.error.long'), 7000);
    });
    ADS.i18n.apply(document);
  }
  function updateHistoryButtons() {
    const h = S().history; $('btnUndo').disabled = !(h && h.canUndo()); $('btnRedo').disabled = !(h && h.canRedo());
  }
  function updateToggles() {
    const p = S().project; if (!p) return;
    const set = (id, on) => { const b = $(id); b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', !!on); };
    set('btnMulti', ADS.ui.multi); set('btnGrid', p.settings.grid); set('btnSnap', p.settings.snap);
    $('btnZoomVal').textContent = Math.round(ADS.ui.zoom * 100) + '%';
  }
  function updateHint() {
    const p = S().project, h = $('stageHint'); if (!p || !h) return;
    const scr = S().screen();
    const empty = scr && scr.elements.length === 0 && ADS.ui.mode === 'edit';
    h.hidden = !empty; h.textContent = empty ? t('hint.empty') : '';
  }

  /* ---------- toolbar ---------- */
  function wireToolbar() {
    const A = ADS.actions, C = ADS.canvas, st = S();
    const on = (id, fn) => $(id).addEventListener('click', fn);
    $('projectName').addEventListener('input', (e) => { st.change('rename', (p) => { p.name = e.target.value.slice(0, 80); }, { key: 'pname', scope: 'name' }); });
    on('btnUndo', () => st.undo()); on('btnRedo', () => st.redo());
    on('btnCopy', () => A.copy()); on('btnPaste', () => A.paste()); on('btnDup', () => A.duplicate()); on('btnDelete', () => A.remove());
    on('btnZoomIn', () => C.zoomBy(1.2)); on('btnZoomOut', () => C.zoomBy(1 / 1.2)); on('btnZoomVal', () => C.setZoom(1)); on('btnFit', () => C.fit());
    on('btnMulti', () => C.setMulti(!ADS.ui.multi));
    on('btnGrid', () => st.change('grid', (p) => { p.settings.grid = !p.settings.grid; }, { scope: 'screens' }));
    on('btnSnap', () => st.change('snap', (p) => { p.settings.snap = !p.settings.snap; }, { scope: 'name' }));
    on('btnModeEdit', () => App.setMode('edit')); on('btnModePreview', () => App.setMode('preview'));
    on('btnLinks', () => ADS.proto.openMap());
    on('btnLogic', () => ADS.proto.openMap());
    on('btnProjects', () => App.openList());
    on('btnDesign', () => { App.setMode('edit'); $('canvasArea').focus(); });
    $('studioHome').addEventListener('click', (e) => { e.preventDefault(); ADS.welcome.show(); });
    on('btnBrand', () => openBrand());
    on('btnLang', () => App.setLang(ADS.i18n.lang === 'he' ? 'ar' : 'he'));
    on('btnFile', () => fileMenu($('btnFile')));
    if (!document.documentElement.requestFullscreen) $('btnFull').hidden = true;
    on('btnFull', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); });
    on('btnLibToggle', () => (document.body.classList.contains('lib-open') ? App.closePanels() : App.openPanel('lib')));
    on('btnPropToggle', () => (document.body.classList.contains('prop-open') ? App.closePanels() : App.openPanel('prop')));
    on('scrim', App.closePanels);
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', App.closePanels));
    $('fileProject').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) App.importBlob(f); });
    // panel tabs
    document.querySelectorAll('#libPanel .ptab').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('#libPanel .ptab').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      ADS.library.setTab(b.dataset.tab);
    }));
    document.querySelectorAll('#propPanel .ptab').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('#propPanel .ptab').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      $('propBody').hidden = b.dataset.tab !== 'props'; $('layersBody').hidden = b.dataset.tab !== 'layers';
      if (b.dataset.tab === 'layers') ADS.layers.render();
    }));
  }
  function showPanel(which) {
    for (const [name, toggle] of [['lib', 'btnLibToggle'], ['prop', 'btnPropToggle']]) {
      document.body.classList.toggle(name + '-open', which === name);
      $(name + 'Panel').inert = drawerMedia.matches && which !== name;
      $(toggle).setAttribute('aria-expanded', which === name);
    }
    $('scrim').hidden = which === null;
  }
  function wirePanels() {
    showPanel(null);
    drawerMedia.addEventListener('change', () => showPanel(null));
  }

  function fileMenu(anchor) {
    const X = ADS.exporter;
    const items = [
      { label: t('export.title'), icon: 'studio-cloud', run: () => X.open() },
      { sep: true },
      { label: t('file.rename'), icon: 'pencil', run: async () => { const n = await ADS.modal.prompt({ title: t('file.rename'), label: t('tb.projectname'), value: S().project.name, max: 80 }); if (n !== null && n.trim()) S().change('rename', (p) => { p.name = n.trim().slice(0, 80); }, { scope: 'name' }); } },
      { label: t('file.new'), icon: 'plus', run: () => App.newProject() },
      { label: t('file.projects'), icon: 'folder', run: () => App.openList() },
      { label: t('welcome.open.menu'), icon: 'home', run: () => ADS.welcome.show() },
      { label: t('file.import'), icon: 'upload', run: () => App.importFile() },
      { sep: true },
      { label: t('file.exportjson'), icon: 'download', run: () => X.run('json') },
      { label: t('file.exportpng'), icon: 'image', run: () => X.run('png') },
      { label: t('file.exportzip'), icon: 'images', run: () => X.run('zip') },
      { label: t('file.exportoverview'), icon: 'layers', run: () => X.run('overview') },
      { label: t('file.exporthtml'), icon: 'play', run: () => X.run('html') },
      { label: t('logo.exp.svg'), icon: 'palette', run: () => ADS.logo.exportSVG() },
      { label: t('logo.exp.png'), icon: 'palette', run: () => ADS.logo.exportPNG() },
    ];
    // toolbar buttons that are hidden on narrow screens stay reachable here
    const pj = S().project;
    items.push({ sep: true },
      { label: t('tb.multi'), icon: 'layers', run: () => ADS.canvas.setMulti(!ADS.ui.multi) },
      { label: t('tb.grid') + (pj.settings.grid ? ' ✓' : ''), icon: 'grid', run: () => S().change('grid', (p) => { p.settings.grid = !p.settings.grid; }, { scope: 'screens' }) },
      { label: t('tb.snap') + (pj.settings.snap ? ' ✓' : ''), icon: 'check', run: () => S().change('snap', (p) => { p.settings.snap = !p.settings.snap; }, { scope: 'name' }) },
      { label: t('screen.duplicate'), icon: 'copy', disabled: !S().sel.length, run: () => ADS.actions.duplicate() });
    items.push({ sep: true }, { label: t('keys.open'), icon: 'help', run: () => App.keysHelp() }, { label: t('tb.links'), icon: 'network', run: () => ADS.proto.openMap() }, { label: t('tb.language'), icon: 'language', run: () => App.setLang(ADS.i18n.lang === 'he' ? 'ar' : 'he') });
    if (ADS.integration.embedded) { items.push({ label: t('file.return'), icon: 'arrow-right', run: () => ADS.integration.returnToHost() }); }
    ADS.menu.open(anchor, items, { below: true });
  }

  /* ---------- shortcuts ---------- */
  function wireShortcuts() {
    const A = ADS.actions, st = S();
    document.addEventListener('keydown', (e) => {
      if (!booted || ADS.welcome.isOpen) return;
      const tg = e.target, typing = tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable);
      if (document.querySelector('.ui-modal-wrap')) return;
      const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      const inCanvas = tg === document.body || tg === $('stage') || tg === $('canvasArea') || $('canvasArea').contains(tg);
      const geom = () => { const f = st.selected()[0] || {}; return { x: Math.round(f.x || 0), y: Math.round(f.y || 0), w: Math.round(f.w || 0), h: Math.round(f.h || 0) }; };
      if (e.key === 'Escape') {
        if (ADS.ui.mode === 'preview') { App.setMode('edit'); return; }
        if (document.body.classList.contains('lib-open') || document.body.classList.contains('prop-open')) { App.closePanels(); return; }
        if (!typing) { if (!ADS.actions.exitGroup()) st.select([]); } return;
      }
      if (typing) return;
      if (ADS.ui.mode !== 'edit') { if (k === 'p') App.setMode('edit'); return; }
      const done = () => { e.preventDefault(); };
      if (mod && k === 'z') { done(); e.shiftKey ? st.redo() : st.undo(); }
      else if (mod && k === 'y') { done(); st.redo(); }
      else if (mod && k === 'c') { done(); A.copy(); }
      else if (mod && k === 'x') { done(); A.cut(); }
      else if (mod && k === 'v') { done(); A.paste(); }
      else if (mod && k === 'd') { done(); A.duplicate(); }
      else if (mod && k === 'a') { done(); st.select(st.screen().elements.filter((x) => !x.hidden).map((x) => x.id)); }
      else if (mod && k === 'g') { done(); e.shiftKey ? A.ungroup() : A.group(); }
      else if (mod && k === 's') { done(); ADS.storage.saveNow().then(() => ADS.toast(t('save.saved'))); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && inCanvas) { done(); A.remove(); }
      else if (e.key.startsWith('Arrow')) {
        if (!inCanvas) return;
        if (mod && e.altKey) { done(); App.stepScreen(e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0); return; }
        const d = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0, dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0;
        if (st.sel.length) {
          done();
          if (e.altKey) { ADS.interact.resizeBy(dx, dy); App.say(t('a11y.resized', geom())); }
          else { ADS.interact.nudge(dx, dy); App.say(t('a11y.moved', geom())); }
        }
      }
      else if (inCanvas && (e.code === 'Comma' || e.code === 'Period') && st.sel.length) { done(); A.rotateBy((e.code === 'Comma' ? -1 : 1) * (e.shiftKey ? 15 : 1), null, { key: 'krot' }); const f = st.selected()[0]; App.say(t('a11y.rotated', { r: Math.round((f && f.rot) || 0) })); }
      else if (e.key === 'Tab' && tg === $('canvasArea')) { if (App.cycleSelection(e.shiftKey ? -1 : 1)) done(); }
      else if (e.key === 'Enter' && inCanvas && tg === $('canvasArea') && st.sel.length) {
        done();
        const first = st.sel[0];
        if (!A.enterGroup(first)) ADS.canvas.editText(first); else App.say(t('a11y.entered'));
      }
      else if (e.key === '?' || e.key === 'F1') { done(); App.keysHelp(); }
      else if (e.key === ']') { done(); A.order(mod ? 'front' : 'forward'); }
      else if (e.key === '[') { done(); A.order(mod ? 'back' : 'backward'); }
      else if (!mod && (e.key === '+' || e.key === '=')) { done(); ADS.canvas.zoomBy(1.2); }
      else if (!mod && e.key === '-') { done(); ADS.canvas.zoomBy(1 / 1.2); }
      else if (!mod && e.key === '0') { done(); ADS.canvas.fit(); }
      else if (!mod && k === 'p') { done(); App.setMode('preview'); }
    });
  }

  /* ---------- brand dialog ---------- */
  function openBrand() {
    const st = S(), p = st.project, b = p.brand;
    const keys = ['primary', 'secondary', 'text', 'bg', 'button'];
    const field = (id, label, val, max, area) => '<div class="ui-field"><label class="ui-label" for="' + id + '">' + label + '</label>' + (area ? '<textarea class="ui-input" id="' + id + '" rows="2" maxlength="' + max + '">' + esc(val) + '</textarea>' : '<input class="ui-input" id="' + id + '" maxlength="' + max + '" value="' + esc(val) + '">') + '</div>';
    const body = '<div class="ui-brand">' +
      '<div class="ui-brand-col">' + field('bName', t('brand.name'), b.name, 80) + field('bSlogan', t('brand.slogan'), b.slogan, 160) + field('bAud', t('brand.audience'), b.audience, 400, true) + field('bPurpose', t('brand.purpose'), b.purpose, 600, true) +
      '<div class="ui-field"><span class="ui-label">' + t('brand.logo') + '</span><div class="ui-imgctl"><span class="ui-logo-prev" id="bLogoPrev"></span><button type="button" class="ui-btn sm primary" id="bLogoEdit">' + ADS.icon('palette', 15) + ' ' + t('logo.open') + '</button><button type="button" class="ui-btn sm" id="bLogoUp">' + t('brand.logo.upload') + '</button><button type="button" class="ui-btn sm ghost" id="bLogoClear">' + t('brand.logo.clear') + '</button></div>' +
      '<div class="ui-imgctl" style="margin-top:6px"><button type="button" class="ui-btn sm" id="bLogoSvg">' + ADS.icon('download', 14) + ' ' + t('logo.exp.svg') + '</button><button type="button" class="ui-btn sm" id="bLogoPng">' + ADS.icon('download', 14) + ' ' + t('logo.exp.png') + '</button></div></div>' +
      '<div class="ui-field"><label class="ui-label" for="bFont">' + t('brand.font') + '</label><select class="ui-input" id="bFont">' + ['sans', 'serif', 'rounded', 'mono'].map((f) => '<option value="' + f + '"' + (b.font === f ? ' selected' : '') + '>' + esc(t('font.' + f)) + '</option>').join('') + '</select></div>' +
      '<div class="ui-field"><span class="ui-label">' + t('brand.corners') + '</span><div class="ui-seg" role="radiogroup" aria-label="' + esc(t('brand.corners')) + '">' + ['sharp', 'soft', 'round'].map((k) => '<button type="button" role="radio" aria-checked="' + (b.corners === k) + '" class="' + (b.corners === k ? 'on' : '') + '" data-corners="' + k + '">' + esc(t('brand.corners.' + k)) + '</button>').join('') + '</div><p class="ui-hint">' + esc(t('brand.style.note')) + '</p></div></div>' +
      '<div class="ui-brand-col"><span class="ui-label">' + t('brand.palette') + '</span><div class="ui-palette">' + keys.map((k) => '<label class="ui-pal"><input type="color" id="pal_' + k + '" value="' + b.palette[k] + '" aria-label="' + esc(t('brand.' + k)) + '"><span>' + t('brand.' + k) + '</span></label>').join('') + '</div>' +
      '<div class="ui-field"><span class="ui-label">' + t('brand.extra') + '</span><div class="ui-extra" id="bExtra"></div></div>' +
      '<p class="ui-note">' + t('brand.note') + '</p><button type="button" class="ui-btn sm" id="bReset">' + t('brand.reset') + '</button></div></div>';
    const m = ADS.modal.open({
      title: t('brand.title'), size: 'lg', body,
      buttons: [{ label: t('common.close'), primary: true }],
      onMount(root) {
        const $$ = (s) => root.querySelector(s); $$.all = (s) => root.querySelectorAll(s);
        const setText = (id, key) => $$(id).addEventListener('input', (e) => st.change('brand', (pr) => { pr.brand[key] = e.target.value; }, { key: 'brand-' + key, scope: 'brand' }));
        setText('#bName', 'name'); setText('#bSlogan', 'slogan'); setText('#bAud', 'audience'); setText('#bPurpose', 'purpose');
        $$('#bFont').addEventListener('change', (e) => st.change('brand font', (pr) => { pr.brand.font = e.target.value; }, { scope: 'all' }));
        $$.all('.ui-brand [data-corners]').forEach((b2) => b2.addEventListener('click', () => {
          st.change('brand corners', (pr) => { pr.brand.corners = b2.dataset.corners; }, { scope: 'all' });
          $$.all('.ui-brand [data-corners]').forEach((x) => { const on = x === b2; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
        }));
        keys.forEach((k) => $$('#pal_' + k).addEventListener('input', (e) => {
          st.change('palette', (pr) => { pr.brand.palette[k] = e.target.value; }, { key: 'pal-' + k, scope: 'brand' });
        }));
        const extra = () => {
          const ex = st.project.brand.extra || [];
          $$('#bExtra').innerHTML = ex.map((c, i) => '<span class="ui-ex-sw" style="background:' + c + '"><button type="button" data-rm="' + i + '" aria-label="' + esc(t('common.close')) + '">×</button></span>').join('') + (ex.length < 8 ? '<label class="ui-ex-add" title="' + esc(t('brand.extra.add')) + '">+<input type="color" id="exAdd" value="#7c4dff"></label>' : '');
          $$('#bExtra').querySelectorAll('[data-rm]').forEach((x) => x.addEventListener('click', () => { st.change('brand', (pr) => { pr.brand.extra.splice(+x.dataset.rm, 1); }, { scope: 'brand' }); extra(); }));
          const add = $$('#exAdd'); if (add) add.addEventListener('change', (e) => { st.change('brand', (pr) => { if (!pr.brand.extra.includes(e.target.value)) pr.brand.extra.push(e.target.value); }, { scope: 'brand' }); extra(); });
        };
        extra();
        const logo = () => {
          const lg = st.project.brand.logo, box = $$('#bLogoPrev');
          box.innerHTML = lg ? (lg.kind === 'svg' ? '<img alt="" src="' + esc(U.svgToDataURL(lg.svg)) + '">' : (st.project.assets[lg.assetId] ? '<img alt="" src="' + esc(st.project.assets[lg.assetId].data) + '">' : '')) : '<span>' + esc((st.project.brand.name || st.project.name).charAt(0).toUpperCase()) + '</span>';
          $$('#bLogoClear').disabled = !lg; $$('#bLogoSvg').disabled = !lg || lg.kind === 'asset'; $$('#bLogoPng').disabled = !lg;
        };
        logo();
        $$('#bLogoUp').addEventListener('click', () => { const f = $('fileLogo'); f.value = ''; f.onchange = async () => {
          const file = f.files && f.files[0]; f.onchange = null; if (!file) return;
          try {
            const r = await U.processImageFile(file, { maxSide: 512 });
            st.change('logo', (pr) => {
              pr.brand.logoSpec = null;
              if (r.mime === 'image/svg+xml') { const raw = decodeURIComponent(r.data.split(',').slice(1).join(',')); pr.brand.logo = { kind: 'svg', svg: (U.sanitizeSVG(raw) || '') }; if (!pr.brand.logo.svg) pr.brand.logo = null; }
              else { const id = st.addAsset({ name: r.name, mime: r.mime, w: r.w, h: r.h, data: r.data }); pr.brand.logo = { kind: 'asset', assetId: id }; }
            }, { scope: 'all' });
            logo();
          } catch (err) { ADS.toast(t('err.image.' + (['toolarge', 'badtype', 'badsvg', 'badimage'].includes(err.message) ? err.message : 'badimage')), 5000); }
        }; f.click(); });
        $$('#bLogoClear').addEventListener('click', () => { st.change('logo', (pr) => { pr.brand.logo = null; pr.brand.logoSpec = null; }, { scope: 'all' }); logo(); });
        $$('#bLogoEdit').addEventListener('click', () => ADS.logo.open({ onSave: logo }));
        $$('#bLogoSvg').addEventListener('click', () => ADS.logo.exportSVG());
        $$('#bLogoPng').addEventListener('click', () => ADS.logo.exportPNG());
        $$('#bReset').addEventListener('click', async () => {
          if (!(await ADS.modal.confirm({ title: t('brand.reset'), text: t('brand.reset.confirm') }))) return;
          st.change('reset colours', (pr) => { pr.screens.forEach((s) => s.elements.forEach((el) => { ['fill', 'color', 'stroke'].forEach((k) => { if (U.isHex(el.props[k])) delete el.props[k]; }); })); }, { scope: 'all' });
          ADS.toast(t('brand.reset.done'));
        });
      },
    });
    return m;
  }

  document.addEventListener('DOMContentLoaded', () => App.boot());
})();
