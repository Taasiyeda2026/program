/* library.js — right panel: visual component library (live previews), screen templates and example projects. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry, C = ADS.canvas;
  const S = () => ADS.store, t = (k, v) => ADS.i18n.t(k, v);
  const L = (ADS.library = { query: '', cat: 'all', tab: 'components', open: {} });
  let body;

  const name = (d) => d.name[ADS.i18n.lang] || d.name.he;
  const catName = (id) => t('cat.' + id);

  L.init = function (el) {
    body = el;
    S().on('project', () => L.render());
    S().on('change', (e) => { if (e.scope === 'brand') L.refreshVars(); });
    ADS.i18n && 0;
  };

  L.setTab = function (tab) { L.tab = tab; L.render(); };

  L.refreshVars = function () {
    const vars = R.paletteVars(S().project.brand.palette);
    body.querySelectorAll('.ui-prev').forEach((n) => n.setAttribute('style', n.getAttribute('data-base') + ';' + vars));
  };

  function previewHTML(def, project, w, h) {
    const el = { id: 'p', type: def.id, x: 0, y: 0, w: def.w, h: def.h, props: R.defaultProps(def, project.lang), link: null, itemTargets: [] };
    const k = Math.min(1, (w - 8) / def.w, (h - 8) / def.h);
    const html = R.elementHTML(el, { project, mode: 'static', lang: project.lang });
    return '<div class="ui-prev-in" style="width:' + def.w + 'px;height:' + def.h + 'px;transform:scale(' + k.toFixed(3) + ');margin-left:' + ((w - def.w * k) / 2).toFixed(1) + 'px;margin-top:' + ((h - def.h * k) / 2).toFixed(1) + 'px"><div class="ads-screen ui-ps" style="position:relative;width:' + def.w + 'px;height:' + def.h + 'px;overflow:visible">' + html + '</div></div>';
  }

  L.render = function () {
    if (!body || !S().project) return;
    if (L.tab === 'components') renderComponents();
    else if (L.tab === 'templates') renderTemplates();
    else renderExamples();
  };

  /* ---------- components ---------- */
  function renderComponents() {
    const p = S().project, lang = ADS.i18n.lang;
    const q = L.query.trim().toLowerCase();
    const cats = R.cats.filter((c) => L.cat === 'all' || L.cat === c.id);
    let h = '<div class="ui-search"><span data-ico="search"></span><input id="libSearch" type="search" value="' + U.esc(L.query) + '" data-i18n-ph="lib.search" placeholder="' + U.esc(t('lib.search')) + '" aria-label="' + U.esc(t('lib.search')) + '"></div>';
    h += '<div class="ui-chips" role="group" aria-label="' + U.esc(t('lib.filter')) + '"><button type="button" class="ui-chip' + (L.cat === 'all' ? ' on' : '') + '" data-cat="all">' + t('cat.all') + ' <small>' + R.list.length + '</small></button>';
    for (const c of R.cats) h += '<button type="button" class="ui-chip' + (L.cat === c.id ? ' on' : '') + '" data-cat="' + c.id + '">' + ADS.icon(c.icon, 14) + t('cat.' + c.id) + '</button>';
    h += '</div><p class="ui-hint">' + t('lib.hint') + '</p><div id="libList">';
    let total = 0;
    for (const c of cats) {
      const items = R.byCat(c.id).filter((d) => !q || d.name.he.toLowerCase().includes(q) || d.name.ar.toLowerCase().includes(q) || d.id.includes(q));
      if (!items.length) continue;
      total += items.length;
      const open = q || L.cat !== 'all' || L.open[c.id] !== false;
      h += '<section class="ui-cat" data-c="' + c.id + '"><button type="button" class="ui-cat-h" aria-expanded="' + (open ? 'true' : 'false') + '" data-toggle="' + c.id + '">' + ADS.icon(c.icon, 16) + '<span>' + catName(c.id) + '</span><small>' + items.length + '</small>' + ADS.icon(open ? 'chevron-up' : 'chevron-down', 16) + '</button>';
      if (open) {
        h += '<div class="ui-grid">';
        for (const d of items) h += '<button type="button" class="ui-item" data-type="' + d.id + '" title="' + U.esc(name(d)) + '"><span class="ui-prev" data-base="" style="' + R.paletteVars(p.brand.palette) + '">' + previewHTML(d, p, 128, 84) + '</span><span class="ui-item-name">' + U.esc(name(d)) + '</span></button>';
        h += '</div>';
      }
      h += '</section>';
    }
    if (!total) h += '<p class="ui-empty">' + t('lib.empty') + '</p>';
    h += '</div>';
    body.innerHTML = h;
    body.querySelectorAll('.ui-prev').forEach((n) => n.setAttribute('data-base', ''));
    decorate(body);
    bindComponents();
  }

  function decorate(root) { root.querySelectorAll('[data-ico]').forEach((n) => { if (!n.firstChild) n.innerHTML = ADS.icon(n.getAttribute('data-ico'), 18); }); }
  ADS.decorate = decorate;

  function bindComponents() {
    const search = body.querySelector('#libSearch');
    search.addEventListener('input', () => { L.query = search.value; const pos = search.selectionStart; renderComponents(); const s2 = body.querySelector('#libSearch'); s2.focus(); s2.setSelectionRange(pos, pos); });
    body.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { L.cat = b.dataset.cat; renderComponents(); }));
    body.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.toggle; L.open[id] = L.open[id] === false; renderComponents(); }));
    body.querySelectorAll('.ui-item').forEach((b) => b.addEventListener('pointerdown', (e) => startDrag(e, b)));
    body.querySelectorAll('.ui-item').forEach((b) => b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); addFromLibrary(b.dataset.type); } }));
  }

  function addFromLibrary(type, at) {
    if (ADS.ui.mode !== 'edit') ADS.app.setMode('edit');
    const o = at ? { x: at.x, y: at.y } : undefined;
    const el = ADS.actions.add(type, o);
    if (el && ADS.util.isMobile()) ADS.app.closePanels();
    return el;
  }
  L.add = addFromLibrary;

  /* pointer-based drag from the library onto a screen (works for mouse, pen and touch) */
  let dragState = null;
  function startDrag(e, btn) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const type = btn.dataset.type, def = R.get(type);
    dragState = { type, def, x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId, btn, held: false };
    if (e.pointerType === 'touch') { dragState.timer = setTimeout(() => { if (dragState) dragState.held = true; }, 220); }
    document.addEventListener('pointermove', moveDrag);
    document.addEventListener('pointerup', endDrag, { once: true });
    document.addEventListener('pointercancel', cancelDrag, { once: true });
  }
  function moveDrag(e) {
    const d = dragState; if (!d || e.pointerId !== d.id) return;
    const dist = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    if (!d.ghost) {
      if (dist < 8) return;
      if (e.pointerType === 'touch' && !d.held && dist > 12) { cancelDrag(); return; } // let the list scroll
      const g = document.createElement('div');
      g.className = 'ui-ghost';
      const k = Math.min(1, 160 / d.def.w, 120 / d.def.h);
      g.innerHTML = '<div class="ads-screen" style="position:relative;overflow:visible;width:' + d.def.w + 'px;height:' + d.def.h + 'px;transform:scale(' + k + ');transform-origin:0 0;' + R.paletteVars(S().project.brand.palette) + '">' + R.elementHTML({ id: 'g', type: d.type, x: 0, y: 0, w: d.def.w, h: d.def.h, props: R.defaultProps(d.def, S().project.lang), link: null, itemTargets: [] }, { project: S().project, mode: 'static', lang: S().project.lang }) + '</div>';
      g.style.width = d.def.w * k + 'px'; g.style.height = d.def.h * k + 'px';
      document.body.appendChild(g); d.ghost = g;
    }
    d.ghost.style.left = e.clientX - parseFloat(d.ghost.style.width) / 2 + 'px';
    d.ghost.style.top = e.clientY - parseFloat(d.ghost.style.height) / 2 + 'px';
    e.preventDefault();
  }
  function endDrag(e) {
    const d = dragState; cleanupDrag();
    if (!d) return;
    if (!d.ghost) { addFromLibrary(d.type); return; }
    const under = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList && n.classList.contains('screen-wrap'));
    if (!under) return;
    const frame = under.closest('.frame'), sid = frame.dataset.sid;
    if (sid !== S().activeId) S().setActive(sid);
    const f = C.frame(sid), pt = C.toScreen(e, f);
    let x = pt.x - d.def.w / 2, y = pt.y - d.def.h / 2;
    const g = S().project.settings; if (g.snap) { x = Math.round(x / g.gridSize) * g.gridSize; y = Math.round(y / g.gridSize) * g.gridSize; }
    addFromLibrary(d.type, { x: Math.round(x), y: Math.round(y), screenId: sid });
  }
  function cancelDrag() { cleanupDrag(); }
  function cleanupDrag() {
    if (dragState && dragState.ghost) dragState.ghost.remove();
    if (dragState && dragState.timer) clearTimeout(dragState.timer);
    document.removeEventListener('pointermove', moveDrag);
    const d = dragState; dragState = null; return d;
  }

  /* ---------- templates ---------- */
  function renderTemplates() {
    const p = S().project, T = ADS.templates;
    let h = '<p class="ui-hint">' + t('tpl.hint') + '</p><div class="ui-tpl-grid">';
    for (const tp of T.screens) {
      const scr = T.build(tp.id, p);
      const k = 0.32;
      h += '<div class="ui-tpl"><button type="button" class="ui-tpl-prev" data-tpl="' + tp.id + '" aria-label="' + U.esc(t('tpl.add') + ': ' + (tp.name[ADS.i18n.lang] || tp.name.he)) + '"><span class="ui-tpl-box" style="width:' + (390 * k) + 'px;height:' + (844 * k) + 'px"><span class="ads-screen" style="' + R.screenStyle(scr, p) + ';transform:scale(' + k + ');transform-origin:0 0;direction:rtl">' + R.screenHTML(scr, p, { mode: 'static' }) + '</span></span></button><div class="ui-tpl-name">' + U.esc(tp.name[ADS.i18n.lang] || tp.name.he) + '</div><div class="ui-tpl-act"><button type="button" class="ui-btn sm" data-tpl-add="' + tp.id + '">' + t('tpl.add') + '</button><button type="button" class="ui-btn sm ghost" data-tpl-replace="' + tp.id + '">' + t('tpl.replace') + '</button></div></div>';
    }
    h += '</div>';
    body.innerHTML = h;
    body.querySelectorAll('[data-tpl],[data-tpl-add]').forEach((b) => b.addEventListener('click', () => ADS.screens.addTemplate(b.dataset.tpl || b.dataset.tplAdd)));
    body.querySelectorAll('[data-tpl-replace]').forEach((b) => b.addEventListener('click', () => ADS.screens.replaceWithTemplate(b.dataset.tplReplace)));
  }

  /* ---------- examples ---------- */
  function renderExamples() {
    const lang = ADS.i18n.lang;
    let h = '<p class="ui-hint">' + t('ex.hint') + '</p><div class="ui-ex-list">';
    for (const ex of ADS.examples.list) {
      h += '<article class="ui-ex"><div class="ui-ex-top"><span class="ui-ex-dot" style="background:' + ex.color + '"></span><h3>' + U.esc(ex.title) + '</h3></div><p class="ui-ex-sub">' + U.esc(ex.tag[lang] || ex.tag.he) + '</p>' +
        '<dl class="ui-ex-dl"><dt>' + t('ex.need') + '</dt><dd>' + U.esc(ex.product.need[lang] || ex.product.need.he) + '</dd><dt>' + t('ex.audience') + '</dt><dd>' + U.esc(ex.product.audience[lang] || ex.product.audience.he) + '</dd></dl>' +
        '<div class="ui-ex-act"><button type="button" class="ui-btn sm primary" data-ex="' + ex.id + '">' + t('ex.open') + '</button></div></article>';
    }
    h += '</div>';
    body.innerHTML = h;
    body.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => ADS.app.openExample(b.dataset.ex)));
  }
})();
