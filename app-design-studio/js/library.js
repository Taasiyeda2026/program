/* library.js — right panel: visual component library (live previews), screen templates and example projects. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry, C = ADS.canvas;
  const S = () => ADS.store, t = (k, v) => ADS.i18n.t(k, v);
  const L = (ADS.library = { query: '', cat: 'all', tab: 'components', open: {}, size: 'large', basic: true, tone: '', fav: [], recent: [] });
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

  L.setTab = function (tab) { if (L.tab !== tab) body.scrollTop = 0; L.tab = tab; L.render(); };

  L.refreshVars = function () {
    
    if (L.tab === 'components') L.render();
  };

  /* preview of a component scaled into a w×h box */
  function previewHTML(def, project, w, h, tone, overrides) {
    const props = Object.assign(R.defaultProps(def, project.lang), overrides);
    if (tone) props.tone = tone;
    const el = { id: 'p', type: def.id, x: 0, y: 0, w: def.w, h: def.h, props, link: null, itemTargets: [] };
    const k = Math.max(.05, Math.min(1, (w - 8) / def.w, (h - 8) / def.h));
    const html = R.elementHTML(el, { project, mode: 'static', lang: project.lang });
    return '<div class="ui-prev-in" style="width:' + def.w + 'px;height:' + def.h + 'px;transform:translate(-50%,-50%) scale(' + k.toFixed(3) + ')"><div class="ads-screen ui-ps" style="position:relative;width:' + def.w + 'px;height:' + def.h + 'px;overflow:visible">' + html + '</div></div>';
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
    const inner = Math.max(200, (body.clientWidth || 320) - 16);
    const tone = L.tone;
    const colors = ['#087d9a', '#187d72', '#a64577', '#a66429', '#355f9b', '#5a4b91'];
    const previews = new Map();
    const previewProject = (definition) => {
      const primary = colors[R.list.indexOf(definition) % colors.length];
      if (!previews.has(primary)) {
        const palette = Object.assign({}, p.brand.palette, { primary, button: primary, secondary: U.mix(primary, '#ffffff', .81) });
        previews.set(primary, Object.assign({}, p, { brand: Object.assign({}, p.brand, { palette }) }));
      }
      return previews.get(primary);
    };

    // ---- sections to show ----
    const sections = [];
    const basic = L.basic && !q && L.cat === 'all';
    const columns = large && !basic ? 1 : 2;
    const boxW = Math.floor((inner - (columns - 1) * 6) / columns) - 10;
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
    const quick = ['navigation', 'buttons', 'cards', 'inputs'];
    const categories = quick.map(id => R.cats.find(category => category.id === id)).filter(Boolean);
    const category = (c, size) => ADS.icon(c.icon, size) + '<span>' + esc(catName(c.id)) + '</span>';
    let h = '<div class="ui-lib-top' + (basic && !L.toolsOpen ? ' has-tools-shortcut' : '') + '"><div class="ui-chips" role="group" aria-label="' + esc(t('lib.filter')) + '">' +
      chip('all', ADS.icon('grid', 15) + t('lib.all'), L.cat === 'all') +
      categories.map(c => chip(c.id, category(c, 15), L.cat === c.id)).join('') + '</div></div>';
    const opt = (c) => '<option value="' + c.id + '"' + (L.cat === c.id ? ' selected' : '') + '>' + esc(catName(c.id)) + ' (' + R.byCat(c.id).length + ')</option>';
    h += '<details class="ui-library-tools"' + (L.toolsOpen || !basic ? ' open' : '') + '><summary title="' + esc(t('lib.catselect')) + '">' + ADS.icon('search', 18) + '<span>' + esc(t('lib.search')) + ' · ' + esc(t('lib.catselect')) + '</span></summary>';
    h += '<div class="ui-search"><span data-ico="search"></span><input id="libSearch" type="search" value="' + esc(L.query) + '" placeholder="' + esc(t('lib.search')) + '" aria-label="' + esc(t('lib.search')) + '"></div>' +
      '<div class="ui-chips">' + chip('__fav', ADS.icon('star', 14) + t('lib.fav'), L.cat === '__fav') +
      chip('__recent', ADS.icon('clock', 14) + t('lib.recent'), L.cat === '__recent') + '</div>';
    h += '<div class="ui-catrow"><label class="ui-catsel"><span class="sr-only">' + t('lib.catselect') + '</span><select id="libCat" class="ui-input" aria-label="' + esc(t('lib.catselect')) + '"><option value="all"' + (L.cat === 'all' || L.cat[0] === '_' ? ' selected' : '') + '>' + esc(t('lib.cats.all')) + '</option>' +
      '<optgroup label="' + esc(t('lib.cats.general')) + '">' + R.cats.filter((c) => !c.domain).map(opt).join('') + '</optgroup><optgroup label="' + esc(t('lib.cats.domain')) + '">' + R.cats.filter((c) => c.domain).map(opt).join('') + '</optgroup></select></label>' + '<button type="button" class="ui-ib sm" id="libToggleAll" title="' + esc(t(L.allOpen ? 'lib.collapse' : 'lib.expand')) + '" aria-label="' + esc(t(L.allOpen ? 'lib.collapse' : 'lib.expand')) + '">' + ADS.icon(L.allOpen ? 'chevron-up' : 'chevron-down', 16) + '</button></div>';
    h += '<div class="ui-cat-visual">' + R.cats.map(c => {
      const specimen = R.byCat(c.id)[0];
      return '<button type="button" data-category-tile="' + c.id + '" aria-pressed="' + (L.cat === c.id) + '">' +
        category(c, 20) + '<span class="ui-cat-example">' + previewHTML(specimen, previewProject(specimen), 55, 26, tone) + '</span></button>';
    }).join('') + '</div>';
    h += '<div class="ui-seg lib-level" role="group"><button type="button" data-level="basic" aria-pressed="' + L.basic + '">' + t('lib.basic') + '</button><button type="button" data-level="all" aria-pressed="' + !L.basic + '">' + t('lib.all') + '</button></div>';
    h += '<div class="ui-libopts">' +
      '<div class="ui-seg sm" role="group" aria-label="' + esc(t('lib.size')) + '">' + ['large', 'compact'].map((k) => '<button type="button" class="' + (L.size === k ? 'on' : '') + '" data-size="' + k + '" aria-pressed="' + (L.size === k) + '" title="' + esc(t('lib.size') + ': ' + t('lib.size.' + k)) + '">' + ADS.icon(k === 'large' ? 'image' : 'grid', 14) + t('lib.size.' + k) + '</button>').join('') + '</div>' +
      '<div class="ui-seg sm" role="group" aria-label="' + esc(t('lib.tone')) + '" title="' + esc(t('lib.tone.note')) + '">' + [['', 'auto'], ['light', 'light'], ['dark', 'dark']].map((x) => '<button type="button" class="' + (tone === x[0] ? 'on' : '') + '" data-tone="' + x[0] + '" aria-pressed="' + (tone === x[0]) + '">' + t('lib.tone.' + x[1]) + '</button>').join('') + '</div>' +
'</div></details>';
    if (basic) h += featured(p, inner, tone);
    h += '<div id="libList">';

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
        h += '<div class="ui-grid ' + (columns === 1 ? 'large' : 'compact') + '" id="libsec-' + sec.id + '" role="list">';
        for (const d of items) {
          const boxH = columns === 1 ? Math.round(U.clamp(d.h * Math.min(1, (boxW - 12) / d.w) * .72 + 10, 46, 120)) : 56;
          const fav = L.isFav(d.id), pp = previewProject(d);
          h += '<div class="ui-item-wrap" role="listitem"><button type="button" class="ui-item" data-type="' + d.id + '" title="' + esc(name(d)) + '"><span class="ui-prev tone-' + (tone || 'auto') + '" style="height:' + boxH + 'px;' + R.paletteVars(pp.brand.palette) + '">' + previewHTML(d, pp, boxW, boxH, tone) + '</span><span class="ui-item-name">' + esc(name(d)) + '</span></button>' +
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
  const featuredIcons = ['graduation', 'calendar', 'bag', 'book', 'trophy', 'star', 'heart', 'bar-chart', 'play', 'image', 'rocket', 'bulb', 'headphones', 'laptop', 'books'];
  const featuredNames = {
    he: ['לימודים', 'לוח שנה', 'קניות', 'ספרים', 'הישג', 'כוכב', 'אהבתי', 'תרשים', 'ניגון', 'תמונה', 'טיל', 'רעיון', 'אוזניות', 'מחשב', 'ספרייה'],
    ar: ['دراسة', 'تقويم', 'تسوّق', 'كتب', 'إنجاز', 'نجمة', 'إعجاب', 'مخطّط', 'تشغيل', 'صورة', 'صاروخ', 'فكرة', 'سماعات', 'حاسوب', 'مكتبة']
  };
  function featured(project, width, tone) {
    const badge = R.get('icon-plain');
    const preview = (definition, props, label, size, height, className) => '<button type="button" class="ui-item ui-feature ' + className + '" data-featured="' + definition.id + '"'
      + (props.icon ? ' data-featured-icon="' + props.icon + '"' : '') + (Object.keys(props).length ? ' data-featured-props="' + U.esc(JSON.stringify(props)) + '"' : '') + ' title="' + U.esc(label) + '" aria-label="' + U.esc(label) + '"><span class="ui-prev" style="height:' + height + 'px;'
      + R.paletteVars(project.brand.palette) + '">' + previewHTML(definition, project, size, height, tone, props) + '</span></button>';
    const badges = featuredIcons.map((icon, i) => preview(badge, { icon }, featuredNames[ADS.i18n.lang][i], (width - 40) / 5, 52, 'ui-feature-icon'));
    const sample = (id, props, size, height) => {
      const definition = R.get(id);
      return preview(definition, props, name(definition), size, height, 'ui-feature-wide');
    };
    const half = (width - 12) / 2;
    const quickIcons = [
      ['home','בית','الرئيسية'], ['grid','תפריט','القائمة'], ['user','פרופיל','الملف'],
      ['bell','הודעות','الإشعارات'], ['settings','הגדרות','الإعدادات'], ['search','חיפוש','بحث']
    ];
    const quick = quickIcons.map(([icon, he, ar]) =>
      preview(R.get('btn-icon-square'), { icon, finish: 'pearl', fill: '@surface' }, ADS.i18n.pick([he,ar]), (width - 40) / 6, 27, 'ui-feature-icon')).join('');
    return '<div class="ui-featured">' + badges.slice(0, 10).join('') + '</div><div class="ui-featured-wide">' +
      sample('carousel', {}, half, 64) + sample('data-goal', {}, half, 64) + '</div><div class="ui-featured-actions">' +
      sample('btn-continue', { fill: '@text', finish: 'metal' }, width * .46, 30) +
      sample('btn-outline', { finish: 'pearl' }, width * .38, 30) + sample('btn-icon-square', { icon: 'plus', fill: '@surface', finish: 'pearl' }, 38, 30) +
      '</div><div class="ui-featured-quick">' + quick + '</div><div class="ui-featured">' + badges.slice(10).join('') + '</div>';
  }
  function chip(id, html, on) { return '<button type="button" class="ui-chip' + (on ? ' on' : '') + '" data-cat="' + id + '" aria-pressed="' + on + '">' + html + '</button>'; }

  function decorate(root) { root.querySelectorAll('[data-ico]').forEach((n) => { if (!n.firstChild) n.innerHTML = ADS.icon(n.getAttribute('data-ico'), 18); }); }
  ADS.decorate = decorate;

  function bindComponents() {
    const keepFocus = (sel) => { const n = body.querySelector(sel); if (n) n.focus(); };
    body.querySelectorAll('[data-level]').forEach((button) => button.addEventListener('click', () => {
      L.basic = button.dataset.level === 'basic';
      L.cat = 'all';
      savePrefs();
      renderComponents();
      keepFocus('[data-level="' + button.dataset.level + '"]');
    }));
    const tools = body.querySelector('.ui-library-tools');
    tools.addEventListener('toggle', () => {
      if (!tools.isConnected) return;
      L.toolsOpen = tools.open;
      body.querySelector('.ui-lib-top').classList.toggle('has-tools-shortcut', !tools.open);
    });
    const search = body.querySelector('#libSearch');
    search.addEventListener('input', () => { L.query = search.value; const pos = search.selectionStart; renderComponents(); const s2 = body.querySelector('#libSearch'); s2.focus(); s2.setSelectionRange(pos, pos); });
    body.querySelectorAll('[data-cat],[data-category-tile]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.cat || b.dataset.categoryTile; L.cat = L.cat === id && id !== 'all' ? 'all' : id; renderComponents(); keepFocus('[' + (b.dataset.cat ? 'data-cat' : 'data-category-tile') + '="' + id + '"]'); }));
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
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); addFromLibrary(b.dataset.type || b.dataset.featured, null, featuredProps(b)); return; }
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: -Infinity, End: Infinity }[e.key];
        if (step === undefined) return;
        e.preventDefault();
        const j = step === Infinity ? items.length - 1 : step === -Infinity ? 0 : Math.max(0, Math.min(items.length - 1, i + step));
        items[j].focus(); items[j].scrollIntoView({ block: 'nearest' });
      });
    });
  }

  const featuredProps = (button) => button.dataset.featuredProps ? JSON.parse(button.dataset.featuredProps) : {};
  function addFromLibrary(type, at, props) {
    if (ADS.ui.mode !== 'edit') ADS.app.setMode('edit');
    const o = at ? { x: at.x, y: at.y, screenId: at.screenId } : {};
    o.props = Object.assign({}, props, L.tone ? { tone: L.tone } : {});
    const el = ADS.actions.add(type, o);
    if (el && ADS.util.isMobile()) ADS.app.closePanels();
    return el;
  }
  L.add = addFromLibrary;

  /* pointer-based drag from the library onto a screen (works for mouse, pen and touch) */
  let dragState = null;
  function startDrag(e, btn) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const type = btn.dataset.type || btn.dataset.featured, def = R.get(type);
    dragState = { type, def, props: featuredProps(btn), x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId, btn, held: false };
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
      g.innerHTML = '<div class="ads-screen" style="position:relative;overflow:visible;width:' + d.def.w + 'px;height:' + d.def.h + 'px;transform:scale(' + k + ');transform-origin:0 0;' + R.paletteVars(S().project.brand.palette) + '">' + R.elementHTML({ id: 'g', type: d.type, x: 0, y: 0, w: d.def.w, h: d.def.h, props: Object.assign(R.defaultProps(d.def, S().project.lang), d.props), link: null, itemTargets: [] }, { project: S().project, mode: 'static', lang: S().project.lang }) + '</div>';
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
    if (!d.ghost) { addFromLibrary(d.type, null, d.props); return; }
    const under = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList && n.classList.contains('screen-wrap'));
    if (!under) return;
    const frame = under.closest('.frame'), sid = frame.dataset.sid;
    if (sid !== S().activeId) S().setActive(sid);
    const f = C.frame(sid), pt = C.toScreen(e, f);
    let x = pt.x - d.def.w / 2, y = pt.y - d.def.h / 2;
    const g = S().project.settings; if (g.snap) { x = Math.round(x / g.gridSize) * g.gridSize; y = Math.round(y / g.gridSize) * g.gridSize; }
    addFromLibrary(d.type, { x: Math.round(x), y: Math.round(y), screenId: sid }, d.props);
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
      const title = tp.name[ADS.i18n.lang] || tp.name.he;
      const titleHTML = '<span class="ui-gallery-label">' + ADS.icon(tp.icon, 22) + '<b>' + U.esc(title) + '</b></span>';
      h += '<div class="ui-tpl"><button type="button" class="ui-tpl-prev" data-tpl="' + tp.id + '" aria-label="' + U.esc(t('tpl.add') + ': ' + title) + '">' + T.previewHTML(scr, p, .205) + titleHTML +
        '</button><div class="ui-tpl-act"><button type="button" class="ui-btn sm" data-tpl-add="' + tp.id + '">' + t('tpl.add') + '</button><button type="button" class="ui-btn sm ghost" data-tpl-replace="' + tp.id + '">' + t('tpl.replace') + '</button></div></div>';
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
      const ep = ADS.examples.build(ex.id, lang);
      const logo = ep.brand.logo;
      const previews = ep.screens.slice(0, 3).map(screen => ADS.templates.previewHTML(screen, ep, .165)).join('');
      h += '<article class="ui-ex" style="--example-color:' + ex.color + '"><header class="ui-ex-top">' +
        (logo ? '<img alt="" src="' + U.esc(U.svgToDataURL(logo.svg)) + '">' : '') +
        '<div><h3><bdi>' + U.esc(ex.title) + '</bdi></h3><p class="ui-ex-sub">' + U.esc(ex.tag[lang] || ex.tag.he) + '</p></div></header>' +
        '<div class="ui-ex-screens">' + previews + '</div><dl class="ui-ex-dl"><dt>' + t('ex.need') + '</dt><dd>' + U.esc(ep.meta.product.need) +
        '</dd><dt>' + t('ex.audience') + '</dt><dd>' + U.esc(ep.meta.product.audience) + '</dd></dl>' +
        '<div class="ui-ex-act"><button type="button" class="ui-btn primary" data-ex="' + ex.id + '">' + ADS.icon('phone2', 18) + t('ex.edit') + '</button></div></article>';
    }
    h += '</div>';
    body.innerHTML = h;
    body.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => ADS.app.openExample(b.dataset.ex)));
  }
})();
