/* library.js — right panel: visual component library (live previews), screen templates and example projects. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry, C = ADS.canvas;
  const S = () => ADS.store, t = (k, v) => ADS.i18n.t(k, v);
  const L = (ADS.library = { query: '', cat: 'all', tab: 'components', size: 'compact', tone: '', fav: [], recent: [] });
  let body, previewWidth = 0, resizeFrame = 0;
  const tabScroll = new Map();
  const PREF_KEY = 'taasiyeda.app-design-studio.lib.v1';

  /* favourites, recently used components and the view options survive reloads (own key, validated on load) */
  function loadPrefs() {
    try {
      const o = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
      const ok = (a) => (Array.isArray(a) ? a.filter((id) => typeof id === 'string' && R.get(id)) : []);
      L.fav = ok(o.fav).slice(0, 60); L.recent = ok(o.recent).slice(0, 12);
      if (o.size === 'compact' || o.size === 'large') L.size = o.size;
      if (o.tone === 'light' || o.tone === 'dark') L.tone = o.tone;
    } catch (e) { /* ignore */ }
  }
  function savePrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify({ fav: L.fav, recent: L.recent, size: L.size, tone: L.tone })); } catch (e) { /* ignore */ } }
  L.isFav = (id) => L.fav.includes(id);
  L.toggleFav = function (id) { L.fav = L.isFav(id) ? L.fav.filter((x) => x !== id) : [id].concat(L.fav).slice(0, 60); savePrefs(); };
  /* called by ADS.actions.add: a component was used */
  L.touch = function (id) { if (!R.get(id)) return; L.recent = [id].concat(L.recent.filter((x) => x !== id)).slice(0, 12); savePrefs(); if (body && L.tab === 'components' && L.cat === '__recent') renderResults(); };

  const name = (d) => d.name[ADS.i18n.lang] || d.name.he;
  const catName = (id) => t('cat.' + id);

  L.init = function (el) {
    body = el;
    loadPrefs();
    new ResizeObserver(entries => {
      const width = entries[0].contentRect.width;
      if (width === previewWidth) return;
      previewWidth = width;
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        if (L.tab === 'components') renderResults();
      });
    }).observe(body);
    S().on('project', () => L.render());
    S().on('change', (e) => { if (e.scope === 'brand' && L.tab === 'components') renderResults(); });
  };

  L.setTab = function (tab) {
    if (L.tab === tab) return;
    tabScroll.set(L.tab, body.scrollTop);
    L.tab = tab;
    L.render(tabScroll.get(tab) || 0);
  };

  /* preview of a component scaled into a w×h box */
  function previewHTML(def, project, w, h, tone, overrides) {
    const props = Object.assign(R.defaultProps(def, project.lang), overrides);
    if (tone) props.tone = tone;
    const el = { id: 'p', type: def.id, x: 0, y: 0, w: def.w, h: def.h, props, link: null, itemTargets: [] };
    const k = Math.max(.05, Math.min(1.35, (w - 4) / def.w, (h - 4) / def.h));
    const html = R.elementHTML(el, { project, mode: 'static', lang: project.lang });
    return '<div class="ui-prev-in" style="width:' + def.w + 'px;height:' + def.h + 'px;transform:translate(-50%,-50%) scale(' + k.toFixed(3) + ')"><div class="ads-screen ui-ps" style="position:relative;width:' + def.w + 'px;height:' + def.h + 'px;overflow:visible">' + html + '</div></div>';
  }

  L.render = function (scroll = body?.scrollTop || 0) {
    if (!body || !S().project) return;
    if (L.tab === 'components') renderComponents();
    else if (L.tab === 'templates') renderTemplates();
    else renderExamples();
    body.scrollTop = scroll;
  };

  /* ---------- components ---------- */
  const special = [
    { id: 'all', icon: 'layers', label: 'lib.all' },
    { id: '__fav', icon: 'star', label: 'lib.fav', empty: 'lib.fav.empty' },
    { id: '__recent', icon: 'clock', label: 'lib.recent', empty: 'lib.recent.empty' }
  ];
  const categoryIcons = {
    navigation: 'pin', menus: 'clipboard', buttons: 'play', content: 'book', inputs: 'edit',
    media: 'image', cards: 'layers', data: 'bar-chart', beauty: 'lipstick', shopping: 'bag',
    school: 'graduation', pets: 'paw', safety: 'shield', transport: 'bus', work: 'briefcase',
    sport: 'dumbbell', health: 'stethoscope', nature: 'leaf', food: 'utensils', tech: 'laptop'
  };
  const specimens = {
    'img-frame': 'study-hero', 'img-round': 'pet-cat', 'img-caption': 'pet-dog',
    'img-overlay': 'safe-hero', 'img-product': 'shop-headphones',
    'gallery-grid': 'study-notebook', 'gallery-masonry': 'beauty-hero', 'gallery-strip': 'pet-hero',
    carousel: 'shop-banner', 'video-card': 'study-hero', 'img-upload-zone': 'pet-cat', 'img-banner-wide': 'safe-hero',
    'card-product': 'shop-headphones', 'card-product-h': 'shop-charger',
    'card-article': 'study-notebook', 'card-media': 'study-hero',
    'beauty-product': 'beauty-jar', 'shop-cart-item': 'shop-charger',
    'pet-card': 'pet-dog', 'pet-adopt': 'pet-cat'
  };
  const illustratedSpecimens = {
    'food-recipe': ['utensils', '#fcdfb4'], 'food-menu-item': ['utensils', '#f9cbaa'],
    'nature-plant': ['leaf', '#d2eed8'], 'nature-animal': ['paw', '#c6e6e2']
  };
  const specimenAssets = new Map();
  function specimenAsset(type) {
    if (!specimens[type] && !illustratedSpecimens[type]) return null;
    if (!specimenAssets.has(type)) {
      const illustration = illustratedSpecimens[type];
      const svg = illustration
        ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="' + illustration[1] +
          '"/><circle cx="80" cy="58" r="46" fill="#ffffff78"/>' + ADS.icon(illustration[0], 72, ' x="44" y="23"') + '</svg>'
        : ADS.exampleArt.image(specimens[type]);
      specimenAssets.set(type, { data: U.svgToDataURL(svg) });
    }
    return specimenAssets.get(type);
  }

  function filterButton(id, icon, label, className, size) {
    return '<button type="button" class="' + className + '" data-cat="' + id + '" aria-pressed="' + (L.cat === id) +
      '" aria-controls="libList">' + ADS.icon(icon, size) + '<span>' + U.esc(label) + '</span></button>';
  }

  function renderComponents() {
    const esc = U.esc;
    body.innerHTML = '<div class="lib-controls"><div class="ui-search"><span>' + ADS.icon('search', 16) +
      '</span><input id="libSearch" type="search" value="' + esc(L.query) + '" placeholder="' + esc(t('lib.search')) +
      '" aria-label="' + esc(t('lib.search')) + '" aria-controls="libList"></div>' +
      '<div class="lib-collections" role="group" aria-label="' + esc(t('lib.filter')) + '">' +
      special.map(({ id, icon, label }) => filterButton(id, icon, t(label), 'lib-collection', 15)).join('') + '</div>' +
      '<div class="lib-categories" role="group" aria-label="' + esc(t('lib.catselect')) + '">' +
      R.cats.map(({ id }) => filterButton(id, categoryIcons[id], catName(id), 'lib-category', 27)).join('') + '</div>' +
      '<details class="lib-options"' + (L.optionsOpen ? ' open' : '') + '><summary>' + ADS.icon('sliders', 14) +
      '<span>' + esc(t('lib.previewOptions')) + '</span></summary><div class="lib-option-groups">' +
      options('size', ['compact', 'large']) + options('tone', ['', 'light', 'dark']) + '</div></details></div>' +
      '<div id="libList"></div>';
    bindControls();
    renderResults();
  }

  function options(setting, values) {
    return '<div class="ui-seg sm" role="group" aria-label="' + U.esc(t('lib.' + setting)) + '">' + values.map(value =>
      '<button type="button" data-' + setting + '="' + value + '" aria-pressed="' + (L[setting] === value) + '">' +
      U.esc(t('lib.' + setting + '.' + (value || 'auto'))) + '</button>').join('') + '</div>';
  }

  function searchMatches(definition, query) {
    return !query || [definition.name.he, definition.name.ar, definition.id].some(value => value.toLowerCase().includes(query));
  }

  function isCompact(definition) {
    return (definition.w <= 160 && definition.h <= 118) || (definition.h <= 66 && definition.w <= 300);
  }

  function renderResults() {
    const list = body.querySelector('#libList');
    if (!list) return;
    const query = L.query.trim().toLowerCase();
    let sections;
    const collection = special.find(entry => entry.id === L.cat);
    if (collection && collection.empty) {
      const ids = collection.id === '__fav' ? L.fav : L.recent;
      sections = [{ id: collection.id, name: t(collection.label), items: ids.map(R.get).filter(Boolean) }];
    } else {
      const categories = L.cat === 'all' ? R.cats : R.cats.filter(category => category.id === L.cat);
      sections = categories.map(({ id }) => ({ id, name: catName(id), items: R.byCat(id) }));
    }
    for (const section of sections) section.items = section.items.filter(definition => searchMatches(definition, query));
    if (!sections.some(section => section.items.length)) {
      list.innerHTML = '<p class="ui-empty">' + U.esc(t(query ? 'lib.empty' : collection?.empty || 'lib.empty')) + '</p>';
      return;
    }

    const project = S().project;
    const primary = '#087d9a';
    const palette = { ...project.brand.palette, primary, button: primary, secondary: '#d4edf3', accent: '#3698a8' };
    const preview = { ...project, brand: { ...project.brand, palette } };
    const available = list.clientWidth || 260;
    list.innerHTML = sections.filter(section => section.items.length).map(section => {
      const compact = section.items.filter(isCompact);
      const complex = section.items.filter(definition => !isCompact(definition));
      return '<section class="lib-section" data-c="' + section.id + '">' +
        '<h3>' + U.esc(section.name) + '<small>' + U.esc(t('lib.results', { n: section.items.length })) + '</small></h3>' +
        componentGrid(compact, 'compact', 3, available, preview) +
        componentGrid(complex, 'complex', 2, available, preview) + '</section>';
    }).join('');
    bindResults(list);
  }

  function componentGrid(items, kind, columns, available, project) {
    if (!items.length) return '';
    const width = (available - (columns - 1) * 5) / columns - 8;
    return '<div class="lib-items lib-items-' + kind + '" role="list">' + items.map(definition => {
      const compact = kind === 'compact';
      const roomy = L.size === 'large';
      const height = compact ? (roomy ? 57 : 47) : (roomy ? 92 : 74);
      const fav = L.isFav(definition.id);
      const label = U.esc(name(definition));
      const asset = specimenAsset(definition.id);
      const imageId = 'library-specimen';
      const preview = asset ? { ...project, assets: { [imageId]: asset } } : project;
      const overrides = asset ? { imageId } : undefined;
      return '<div class="ui-item-wrap" role="listitem"><button type="button" class="ui-item" data-type="' +
        definition.id + '" title="' + label + '"><span class="ui-prev tone-' + (L.tone || 'auto') + '" inert style="height:' +
        height + 'px;' + R.paletteVars(project.brand.palette) + '">' +
        previewHTML(definition, preview, width, height, L.tone, overrides) + '</span><span class="ui-item-name">' +
        label + '</span></button><button type="button" class="ui-fav' + (fav ? ' on' : '') + '" data-fav="' +
        definition.id + '" aria-pressed="' + fav + '" aria-label="' + U.esc(t(fav ? 'lib.fav.remove' : 'lib.fav.add', { name: name(definition) })) +
        '">' + ADS.icon('star', 13) + '</button></div>';
    }).join('') + '</div>';
  }

  function decorate(root) { root.querySelectorAll('[data-ico]').forEach((n) => { if (!n.firstChild) n.innerHTML = ADS.icon(n.getAttribute('data-ico'), 18); }); }
  ADS.decorate = decorate;

  function bindControls() {
    const search = body.querySelector('#libSearch');
    const filterSearch = () => {
      if (L.query === search.value) return;
      L.query = search.value;
      renderResults();
    };
    search.addEventListener('input', event => { if (!event.isComposing) filterSearch(); });
    search.addEventListener('compositionend', filterSearch);
    const filters = [...body.querySelectorAll('[data-cat]')];
    for (const button of filters) button.addEventListener('click', () => {
      if (L.cat === button.dataset.cat) return;
      L.cat = button.dataset.cat;
      for (const filter of filters) filter.setAttribute('aria-pressed', filter === button);
      renderResults();
    });
    body.querySelector('.lib-options').addEventListener('toggle', event => { L.optionsOpen = event.currentTarget.open; });
    for (const setting of ['size', 'tone']) {
      const buttons = [...body.querySelectorAll('[data-' + setting + ']')];
      for (const button of buttons) button.addEventListener('click', () => {
        L[setting] = button.dataset[setting];
        for (const option of buttons) option.setAttribute('aria-pressed', option === button);
        savePrefs();
        renderResults();
      });
    }
  }

  function bindResults(list) {
    for (const button of list.querySelectorAll('[data-fav]')) button.addEventListener('click', () => {
      const id = button.dataset.fav;
      L.toggleFav(id);
      if (L.cat === '__fav') {
        renderResults();
        (list.querySelector('[data-fav]') || body.querySelector('[data-cat="__fav"]')).focus({ preventScroll: true });
      } else {
        const fav = L.isFav(id);
        button.classList.toggle('on', fav);
        button.setAttribute('aria-pressed', fav);
        button.setAttribute('aria-label', t(fav ? 'lib.fav.remove' : 'lib.fav.add', { name: name(R.get(id)) }));
      }
    });
    const items = [...list.querySelectorAll('.ui-item')];
    items.forEach((button, i) => {
      button.tabIndex = i === 0 ? 0 : -1;
      button.addEventListener('pointerdown', event => startDrag(event, button));
      button.addEventListener('focus', () => { for (const item of items) item.tabIndex = item === button ? 0 : -1; });
      button.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); addFromLibrary(button.dataset.type); return; }
        const step = { ArrowDown: 1, ArrowRight: -1, ArrowUp: -1, ArrowLeft: 1, Home: -Infinity, End: Infinity }[event.key];
        if (step === undefined) return;
        event.preventDefault();
        items[U.clamp(i + step, 0, items.length - 1)].focus();
      });
    });
  }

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
    const type = btn.dataset.type, def = R.get(type);
    dragState = { type, def, props: L.tone ? { tone: L.tone } : {}, x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId, btn, held: false };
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
    document.removeEventListener('pointerup', endDrag);
    document.removeEventListener('pointercancel', cancelDrag);
    const d = dragState; dragState = null; return d;
  }

  /* ---------- templates ---------- */
  function renderTemplates() {
    const p = S().project, T = ADS.templates;
    let h = '<p class="ui-hint">' + t('tpl.hint') + '</p><div class="ui-tpl-grid">';
    for (const tp of T.screens) {
      const scr = T.build(tp.id, p);
      const title = tp.name[ADS.i18n.lang] || tp.name.he;
      const titleHTML = '<span class="ui-gallery-label">' + ADS.icon(tp.icon, 16) + '<b>' + U.esc(title) + '</b></span>';
      h += '<div class="ui-tpl"><button type="button" class="ui-tpl-prev" data-tpl="' + tp.id + '" aria-label="' + U.esc(t('tpl.add') + ': ' + title) + '">' + T.previewHTML(scr, p, .137) + titleHTML +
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
      const previews = ep.screens.slice(0, 3).map(screen => ADS.templates.previewHTML(screen, ep, .101)).join('');
      h += '<article class="ui-ex" style="--example-color:' + ex.color + '"><header class="ui-ex-top">' +
        (logo ? '<img alt="" src="' + U.esc(U.svgToDataURL(logo.svg)) + '">' : '') +
        '<div><h3><bdi>' + U.esc(ex.title) + '</bdi></h3><p class="ui-ex-sub">' + U.esc(ex.tag[lang] || ex.tag.he) + '</p></div></header>' +
        '<div class="lib-example-body"><div class="ui-ex-screens">' + previews + '</div><dl class="ui-ex-dl"><dt>' + t('ex.need') + '</dt><dd>' + U.esc(ep.meta.product.need) +
        '</dd><dt>' + t('ex.audience') + '</dt><dd>' + U.esc(ep.meta.product.audience) + '</dd></dl></div>' +
        '<div class="ui-ex-act"><button type="button" class="ui-btn primary" data-ex="' + ex.id + '">' + ADS.icon('phone2', 14) + t('ex.edit') + '</button></div></article>';
    }
    h += '</div>';
    body.innerHTML = h;
    body.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => ADS.app.openExample(b.dataset.ex)));
  }
})();
