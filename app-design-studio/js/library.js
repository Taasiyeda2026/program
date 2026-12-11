/* library.js — right panel: visual component library (live previews), screen templates and example projects. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry, C = ADS.canvas;
  const S = () => ADS.store, t = (k, v) => ADS.i18n.t(k, v);
  const L = (ADS.library = { query: '', cat: 'all', tab: 'components', open: {}, size: 'compact', basic: true, tone: '', fav: [], recent: [] });
  let body;
  const PREF_KEY = 'taasiyeda.app-design-studio.lib.v1';

  /* favourites, recently used components and the view options survive reloads (own key, validated on load) */
  function loadPrefs() {
    try {
      const o = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
      const ok = (a) => (Array.isArray(a) ? a.filter((id) => typeof id === 'string' && R.get(id)) : []);
      L.basic = o.basic !== false; L.fav = ok(o.fav).slice(0, 60); L.recent = ok(o.recent).slice(0, 12);
      if (o.size === 'compact' || o.size === 'large') L.size = o.size;
      if (o.tone === 'light' || o.tone === 'dark') L.tone = o.tone;
    } catch (e) { /* ignore */ }
  }
  function savePrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify({ fav: L.fav, recent: L.recent, size: L.size, tone: L.tone, basic: L.basic })); } catch (e) { /* ignore */ } }
  L.isFav = (id) => L.fav.includes(id);
  L.toggleFav = function (id) { L.fav = L.isFav(id) ? L.fav.filter((x) => x !== id) : [id].concat(L.fav).slice(0, 60); savePrefs(); };
  /* called by ADS.actions.add: a component was used */
  L.touch = function (id) { if (!R.get(id)) return; L.recent = [id].concat(L.recent.filter((x) => x !== id)).slice(0, 12); savePrefs(); if (body && L.tab === 'components' && L.cat === '__recent') renderComponents(); };

  const name = (d) => d.name[ADS.i18n.lang] || d.name.he;
  const catName = (id) => t('cat.' + id);

  L.init = function (el) {
    body = el;
    loadPrefs();
    let rw = 0;
    window.addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(() => { if (L.tab === 'components' && body.clientWidth && Math.abs(body.clientWidth - (L._w || 0)) > 24) L.render(); }, 250); });
    S().on('project', () => L.render());
    S().on('change', (e) => { if (e.scope === 'brand') L.refreshVars(); });
    ADS.i18n && 0;
  };

  L.setTab = function (tab) { L.tab = tab; L.render(); };

  L.refreshVars = function () {
    const vars = R.paletteVars(S().project.brand.palette);
    if (L.tab === 'components') L.render();
  };

  /* preview of a component scaled into a w×h box */
  function previewHTML(def, project, w, h, tone) {
    const props = R.defaultProps(def, project.lang); if (tone) props.tone = tone;
    const el = { id: 'p', type: def.id, x: 0, y: 0, w: def.w, h: def.h, props, link: null, itemTargets: [] };
    const k = Math.min(1, (w - 12) / def.w, (h - 12) / def.h);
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
  const OPEN_DEFAULT = ['buttons', 'content'];   // sections open on first view; the rest are one click away
  const SPECIAL = { __fav: { icon: 'star' }, __recent: { icon: 'clock' } };
  function sectionTitle(id) { return id === '__fav' ? t('lib.fav') : id === '__recent' ? t('lib.recent') : catName(id); }
  function matches(d, q) { return !q || d.name.he.toLowerCase().includes(q) || d.name.ar.toLowerCase().includes(q) || d.id.includes(q); }

  function renderComponents() {
    const p = S().project, esc = U.esc, large = L.size === 'large';
    const q = L.query.trim().toLowerCase();
    L._w = body.clientWidth;
    const inner = Math.max(200, (body.clientWidth || 300) - 26);
    const cols = large ? 1 : 2, boxW = Math.floor((inner - (cols - 1) * 8) / cols) - 14;
    const tone = L.tone;
    const previewProject = d => { const colors = ['#7350BE','#168477','#B95D73','#A66B36','#426B9E','#526B57']; const primary=colors[R.list.indexOf(d)%colors.length]; return Object.assign({},p,{brand:Object.assign({},p.brand,{palette:Object.assign({},p.brand.palette,{primary,button:primary,secondary:U.mix(primary,'#ffffff',.81)})})}); };

    // ---- sections to show ----
    const sections = [];
    const basic = L.basic && !q && L.cat === 'all';
    const favItems = L.fav.map((id) => R.get(id)).filter((d) => d && matches(d, q));
    const recItems = L.recent.map((id) => R.get(id)).filter((d) => d && matches(d, q));
    if (L.cat === 'all') {
      if (!q && !basic) { sections.push({ id: '__recent', items: recItems, empty: t('lib.recent.empty') }); sections.push({ id: '__fav', items: favItems, empty: t('lib.fav.empty') }); }
      else if (!basic) { if (recItems.length) sections.push({ id: '__recent', items: recItems }); if (favItems.length) sections.push({ id: '__fav', items: favItems }); }
      R.cats.filter(c => !basic || !c.domain).forEach((c) => sections.push({ id: c.id, items: R.byCat(c.id).filter((d) => matches(d, q)) }));
    } else if (L.cat === '__fav') sections.push({ id: '__fav', items: favItems, empty: t('lib.fav.empty') });
    else if (L.cat === '__recent') sections.push({ id: '__recent', items: recItems, empty: t('lib.recent.empty') });
    else sections.push({ id: L.cat, items: R.byCat(L.cat).filter((d) => matches(d, q)) });

    // ---- header: search, quick filters, category select, view options ----
    const ar = ADS.i18n.lang === 'ar';
    let h = '<div class="ui-seg lib-level" role="group" aria-label="'+(ar?'مستوى المكتبة':'רמת הספרייה')+'"><button type="button" data-level="basic" aria-pressed="'+L.basic+'" class="'+(L.basic?'on':'')+'">'+(ar?'العناصر الأساسية':'רכיבים בסיסיים')+'</button><button type="button" data-level="all" aria-pressed="'+!L.basic+'" class="'+(!L.basic?'on':'')+'">'+(ar?'جميع العناصر':'כל הרכיבים')+'</button></div><div class="ui-search"><span data-ico="search"></span><input id="libSearch" type="search" value="' + esc(L.query) + '" placeholder="' + esc(t('lib.search')) + '" aria-label="' + esc(t('lib.search')) + '"></div>';
    h += '<div class="ui-chips" role="group" aria-label="' + esc(t('lib.filter')) + '">' +
      chip('all', t('lib.all') + ' <small>' + R.list.length + '</small>', L.cat === 'all') +
      chip('__fav', ADS.icon('star', 14) + t('lib.fav') + ' <small>' + L.fav.length + '</small>', L.cat === '__fav') +
      chip('__recent', ADS.icon('clock', 14) + t('lib.recent') + ' <small>' + L.recent.length + '</small>', L.cat === '__recent') + '</div>';
    const opt = (c) => '<option value="' + c.id + '"' + (L.cat === c.id ? ' selected' : '') + '>' + esc(catName(c.id)) + ' (' + R.byCat(c.id).length + ')</option>';
    h += '<div class="ui-catrow"><label class="ui-catsel"><span class="sr-only">' + t('lib.catselect') + '</span><select id="libCat" class="ui-input" aria-label="' + esc(t('lib.catselect')) + '"><option value="all"' + (L.cat === 'all' || L.cat[0] === '_' ? ' selected' : '') + '>' + esc(t('lib.cats.all')) + '</option>' +
      '<optgroup label="' + esc(t('lib.cats.general')) + '">' + R.cats.filter((c) => !c.domain).map(opt).join('') + '</optgroup><optgroup label="' + esc(t('lib.cats.domain')) + '">' + R.cats.filter((c) => c.domain).map(opt).join('') + '</optgroup></select></label>' + '<button type="button" class="ui-ib sm" id="libToggleAll" title="' + esc(t(L.allOpen ? 'lib.collapse' : 'lib.expand')) + '" aria-label="' + esc(t(L.allOpen ? 'lib.collapse' : 'lib.expand')) + '">' + ADS.icon(L.allOpen ? 'chevron-up' : 'chevron-down', 16) + '</button>' + '</div>';
    h += '<div class="ui-cat-visual">' + R.cats.filter(c=>!basic||!c.domain).map(c=>'<button type="button" data-cat="'+c.id+'" aria-pressed="'+(L.cat===c.id)+'" class="'+(L.cat===c.id?'on':'')+'">'+ADS.icon(c.icon,25)+'<span>'+esc(catName(c.id))+'</span></button>').join('')+'</div>';
    h += '<div class="ui-libopts"'+(basic?' hidden':'')+'>' +
      '<div class="ui-seg sm" role="group" aria-label="' + esc(t('lib.size')) + '">' + ['large', 'compact'].map((k) => '<button type="button" class="' + (L.size === k ? 'on' : '') + '" data-size="' + k + '" aria-pressed="' + (L.size === k) + '" title="' + esc(t('lib.size') + ': ' + t('lib.size.' + k)) + '">' + ADS.icon(k === 'large' ? 'image' : 'grid', 14) + t('lib.size.' + k) + '</button>').join('') + '</div>' +
      '<div class="ui-seg sm" role="group" aria-label="' + esc(t('lib.tone')) + '" title="' + esc(t('lib.tone.note')) + '">' + [['', 'auto'], ['light', 'light'], ['dark', 'dark']].map((x) => '<button type="button" class="' + (tone === x[0] ? 'on' : '') + '" data-tone="' + x[0] + '" aria-pressed="' + (tone === x[0]) + '">' + t('lib.tone.' + x[1]) + '</button>').join('') + '</div>' +
'</div>';
    h += '<p class="ui-hint">' + t('lib.hint') + '</p><div id="libList">';

    let total = 0;
    for (const sec of sections) {
      const items = sec.items;
      if (!items.length && !sec.empty) continue;
      total += items.length;
      const single = sections.length === 1;
      const def = L.open[sec.id];
      const open = single || !!q || (def === undefined ? (OPEN_DEFAULT.includes(sec.id) || (!!SPECIAL[sec.id] && items.length > 0)) : def);
      const icon = SPECIAL[sec.id] ? SPECIAL[sec.id].icon : (R.cats.find((c) => c.id === sec.id) || {}).icon;
      h += '<section class="ui-cat" data-c="' + sec.id + '"><button type="button" class="ui-cat-h" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="libsec-' + sec.id + '" data-toggle="' + sec.id + '"' + (single ? ' disabled' : '') + '>' + ADS.icon(icon || 'star', 16) + '<span>' + esc(sectionTitle(sec.id)) + '</span><small>' + items.length + '</small>' + (single ? '' : ADS.icon(open ? 'chevron-up' : 'chevron-down', 16)) + '</button>';
      if (open) {
        if (!items.length) h += '<p class="ui-empty sm">' + esc(sec.empty) + '</p>';
        h += '<div class="ui-grid ' + (large ? 'large' : 'compact') + '" id="libsec-' + sec.id + '" role="list">';
        for (const d of items) {
          const boxH = large ? Math.round(Math.max(64, Math.min(168, d.h * Math.min(1, (boxW - 12) / d.w) + 14))) : 84;
          const fav = L.isFav(d.id), pp = previewProject(d);
          h += '<div class="ui-item-wrap" role="listitem"><button type="button" class="ui-item" data-type="' + d.id + '" title="' + esc(name(d)) + '"><span class="ui-prev tone-' + (tone || 'auto') + '" style="height:' + boxH + 'px;' + R.paletteVars(p.brand.palette) + '">' + previewHTML(d, p, boxW, boxH, tone) + '</span><span class="ui-item-name">' + esc(name(d)) + '</span></button>' +
            '<button type="button" class="ui-fav' + (fav ? ' on' : '') + '" data-fav="' + d.id + '" aria-pressed="' + fav + '" aria-label="' + esc(t(fav ? 'lib.fav.remove' : 'lib.fav.add', { name: name(d) })) + '" title="' + esc(t(fav ? 'lib.fav.remove' : 'lib.fav.add', { name: name(d) })) + '">' + ADS.icon('star', 16) + '</button></div>';
        }
        h += '</div>';
      }
      h += '</section>';
    }
    if (!total && !sections.some((x) => x.empty)) h += '<p class="ui-empty">' + t('lib.empty') + '</p>';
    h += '</div>';
    body.innerHTML = h;
    decorate(body);
    bindComponents();
  }
  function chip(id, html, on) { return '<button type="button" class="ui-chip' + (on ? ' on' : '') + '" data-cat="' + id + '" aria-pressed="' + on + '">' + html + '</button>'; }

  function decorate(root) { root.querySelectorAll('[data-ico]').forEach((n) => { if (!n.firstChild) n.innerHTML = ADS.icon(n.getAttribute('data-ico'), 18); }); }
  ADS.decorate = decorate;

  function bindComponents() {
    const keepFocus = (sel) => { const n = body.querySelector(sel); if (n) n.focus(); };
    body.querySelectorAll('[data-level]').forEach(b => b.addEventListener('click',()=>{L.basic=b.dataset.level==='basic';L.cat='all';L.query='';savePrefs();renderComponents();keepFocus('[data-level="'+b.dataset.level+'"]')}));
    const search = body.querySelector('#libSearch');
    search.addEventListener('input', () => { L.query = search.value; const pos = search.selectionStart; renderComponents(); const s2 = body.querySelector('#libSearch'); s2.focus(); s2.setSelectionRange(pos, pos); });
    body.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.cat; L.cat = L.cat === id && id !== 'all' ? 'all' : id; renderComponents(); keepFocus('[data-cat="' + id + '"]'); }));
    const sel = body.querySelector('#libCat'); sel.addEventListener('change', () => { L.cat = sel.value; renderComponents(); keepFocus('#libCat'); });
    body.querySelectorAll('[data-size]').forEach((b) => b.addEventListener('click', () => { L.size = b.dataset.size; savePrefs(); renderComponents(); keepFocus('[data-size="' + L.size + '"]'); }));
    body.querySelectorAll('[data-tone]').forEach((b) => b.addEventListener('click', () => { L.tone = b.dataset.tone; savePrefs(); renderComponents(); keepFocus('[data-tone="' + L.tone + '"]'); }));
    body.querySelector('#libToggleAll').addEventListener('click', () => { L.allOpen = !L.allOpen; R.cats.forEach((c) => { L.open[c.id] = L.allOpen; }); L.open.__fav = L.open.__recent = L.allOpen; renderComponents(); keepFocus('#libToggleAll'); });
    body.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.toggle, cur = b.getAttribute('aria-expanded') === 'true'; L.open[id] = !cur; renderComponents(); keepFocus('[data-toggle="' + id + '"]'); }));
    body.querySelectorAll('[data-fav]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const id = b.dataset.fav; L.toggleFav(id); renderComponents(); keepFocus('[data-fav="' + id + '"]'); }));
    const items = Array.from(body.querySelectorAll('.ui-item'));
    items.forEach((b, i) => {
      b.tabIndex = i === 0 ? 0 : -1;       // roving tab stop: one stop for the whole list, arrows move inside it
      b.addEventListener('pointerdown', (e) => startDrag(e, b));
      b.addEventListener('focus', () => { items.forEach((x) => { x.tabIndex = x === b ? 0 : -1; }); });
      b.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); addFromLibrary(b.dataset.type); return; }
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: -Infinity, End: Infinity }[e.key];
        if (step === undefined) return;
        e.preventDefault();
        const j = step === Infinity ? items.length - 1 : step === -Infinity ? 0 : Math.max(0, Math.min(items.length - 1, i + step));
        items[j].focus(); items[j].scrollIntoView({ block: 'nearest' });
      });
    });
  }

  function addFromLibrary(type, at) {
    if (ADS.ui.mode !== 'edit') ADS.app.setMode('edit');
    const o = at ? { x: at.x, y: at.y, screenId: at.screenId } : {};
    if (L.tone) o.props = { tone: L.tone };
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
      const tpProject = T.previewProject ? T.previewProject(tp.id,p) : p;
      const scr = T.build(tp.id, tpProject);
      const k = 0.32;
      h += '<div class="ui-tpl"><button type="button" class="ui-tpl-prev" data-tpl="' + tp.id + '" aria-label="' + U.esc(t('tpl.add') + ': ' + (tp.name[ADS.i18n.lang] || tp.name.he)) + '"><span class="ui-tpl-box" style="width:' + (390 * k) + 'px;height:' + (844 * k) + 'px"><span class="ads-screen" style="' + R.screenStyle(scr, tpProject) + ';transform:scale(' + k + ');transform-origin:0 0;direction:rtl">' + R.screenHTML(scr, tpProject, { mode: 'static' }) + '</span></span></button><div class="ui-tpl-name">' + U.esc(tp.name[ADS.i18n.lang] || tp.name.he) + '</div><div class="ui-tpl-act"><button type="button" class="ui-btn sm" data-tpl-add="' + tp.id + '">' + t('tpl.add') + '</button><button type="button" class="ui-btn sm ghost" data-tpl-replace="' + tp.id + '">' + t('tpl.replace') + '</button></div></div>';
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
      const ep=ADS.examples.build(ex.id,lang), k=.18;
      const previews=ep.screens.slice(0,3).map(scr=>'<span class="ui-ex-screen" style="width:'+390*k+'px;height:'+844*k+'px"><span class="ads-screen" style="'+R.screenStyle(scr,ep)+';transform:scale('+k+');transform-origin:0 0">'+R.screenHTML(scr,ep,{mode:'static'})+'</span></span>').join('');
      h += '<article class="ui-ex"><div class="ui-ex-top"><span class="ui-ex-dot" style="background:' + ex.color + '"></span><h3>' + U.esc(ex.title) + '</h3></div><p class="ui-ex-sub">' + U.esc(ex.tag[lang] || ex.tag.he) + '</p>' +
        '<div class="ui-ex-screens">'+previews+'</div><dl class="ui-ex-dl"><dt>' + t('ex.need') + '</dt><dd>' + U.esc(ex.product.need[lang] || ex.product.need.he) + '</dd><dt>' + t('ex.audience') + '</dt><dd>' + U.esc(ex.product.audience[lang] || ex.product.audience.he) + '</dd></dl>' +
        '<div class="ui-ex-act"><button type="button" class="ui-btn sm primary" data-ex="' + ex.id + '">' + t('ex.open') + '</button></div></article>';
    }
    h += '</div>';
    body.innerHTML = h;
    body.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => ADS.app.openExample(b.dataset.ex)));
  }
})();
