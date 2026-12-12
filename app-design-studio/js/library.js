/* library.js — right panel: visual component library (live previews), screen templates and example projects. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry, C = ADS.canvas;
  const S = () => ADS.store, t = (k, v) => ADS.i18n.t(k, v);
  const L = (ADS.library = { query: '', cat: '', tab: 'components', size: 'compact', tone: '' });
  let body, previewWidth = 0, resizeFrame = 0;
  const tabScroll = new Map();
  const PREF_KEY = 'taasiyeda.app-design-studio.lib.v1';

  /* View options survive reloads. */
  function loadPrefs() {
    try {
      const o = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
      if (o.tone === 'light' || o.tone === 'dark') L.tone = o.tone;
    } catch (e) { /* ignore */ }
  }
  function savePrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify({ size: L.size, tone: L.tone })); } catch (e) { /* ignore */ } }
  const name = (d) => d.name[ADS.i18n.lang] || d.name.he;
  const catName = (id) => t('cat.' + id);

  L.init = function (el) {
    body = el;
    loadPrefs();
    manifest().then(()=>{if(S().project){ADS.layers.render();ADS.props.render();}}).catch(()=>{});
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
    const k = Math.max(.05, Math.min(1.35, (w - 2) / def.w, (h - 2) / def.h));
    const html = R.elementHTML(el, { project, mode: 'static', lang: project.lang });
    return '<div class="ui-prev-in" style="width:' + def.w + 'px;height:' + def.h + 'px;transform:translate(-50%,-50%) scale(' + k.toFixed(3) + ')"><div class="ads-screen ui-ps" style="position:relative;width:' + def.w + 'px;height:' + def.h + 'px;overflow:visible">' + html + '</div></div>';
  }

  L.render = function (scroll = body?.scrollTop || 0) {
    if (!body || !S().project) return;
    if (L.tab === 'components') renderComponents();
    else if (L.tab === 'assets') renderAssets();
    else if (L.tab === 'templates') renderTemplates();
    else renderExamples();
    body.scrollTop = scroll;
  };

  /* ---------- components ---------- */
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

  function renderComponents() {
    const esc = U.esc;
    body.innerHTML = '<div class="lib-controls"><header class="lib-category-header" hidden>' +
      '<button type="button" id="libBack">' + ADS.icon('arrow-right', 16) + esc(t('lib.backToCategories')) +
      '</button><h3 id="libHeading"></h3></header><div class="ui-search"><span>' + ADS.icon('search', 16) +
      '</span><input id="libSearch" type="search" value="' + esc(L.query) + '" placeholder="' + esc(t('lib.search')) +
      '" aria-label="' + esc(t('lib.search')) + '" aria-controls="libList"></div>' +
      '<details class="lib-options"' + (L.optionsOpen ? ' open' : '') + '><summary>' + ADS.icon('sliders', 14) +
      '<span>' + esc(t('lib.previewOptions')) + '</span></summary><div class="lib-option-groups">' +
      options('tone', ['', 'light', 'dark']) + '</div></details></div>' +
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
    const header = body.querySelector('.lib-category-header');
    header.hidden = !L.cat && !query;
    if (header.hidden) {
      if (!list.querySelector('.lib-categories')) {
        list.innerHTML = '<div class="lib-categories" role="group" aria-label="' + U.esc(t('lib.catselect')) + '">' +
          R.cats.map(({ id }) => '<button type="button" class="lib-category" data-cat="' + id + '">' +
            ADS.icon(categoryIcons[id], 27) + '<span>' + U.esc(catName(id)) + '</span></button>').join('') + '</div>';
      }
      return;
    }
    const heading = header.querySelector('#libHeading');
    const headingKey = L.cat || 'search';
    if (heading.dataset.key !== headingKey) {
      heading.dataset.key = headingKey;
      heading.innerHTML = ADS.icon(categoryIcons[L.cat] || 'search', 23) +
        '<span>' + U.esc(L.cat ? catName(L.cat) : t('lib.searchResults')) + '</span>';
    }
    const categories = L.cat ? R.cats.filter(category => category.id === L.cat) : R.cats;
    const sections = categories.map(({ id }) => ({
      id, items: R.byCat(id).filter(definition => searchMatches(definition, query))
    })).filter(section => section.items.length);
    if (!sections.length) {
      list.innerHTML = '<p class="ui-empty">' + U.esc(t('lib.empty')) + '</p>';
      return;
    }

    const project = S().project;
    const primary = '#087d9a';
    const palette = { ...project.brand.palette, primary, button: primary, secondary: '#d4edf3', accent: '#3698a8' };
    const preview = { ...project, brand: { ...project.brand, palette } };
    const available = list.clientWidth || 260;
    list.innerHTML = sections.map(section => {
      const compact = section.items.filter(isCompact);
      const complex = section.items.filter(definition => !isCompact(definition));
      return '<section class="lib-section" data-c="' + section.id + '">' +
        (L.cat ? '' : '<h4>' + U.esc(catName(section.id)) + '</h4>') +
        componentGrid(compact, 'compact', 3, available, preview) +
        componentGrid(complex, 'complex', 2, available, preview) + '</section>';
    }).join('');
    bindResults(list);
  }

  function componentGrid(items, kind, columns, available, project) {
    if (!items.length) return '';
    const width = (available - (columns - 1) * 4) / columns - 6;
    return '<div class="lib-items lib-items-' + kind + '" role="list">' + items.map(definition => {
      const compact = kind === 'compact';
      const roomy = false;
      const maxHeight = compact ? (roomy ? 49 : 40) : (roomy ? 78 : 64);
      const proportionalHeight = Math.ceil(width * definition.h / definition.w) + 2;
      const height = U.clamp(proportionalHeight, compact ? 22 : 27, maxHeight);
      const label = U.esc(name(definition));
      const asset = specimenAsset(definition.id);
      const imageId = 'library-specimen';
      const preview = asset ? { ...project, assets: { [imageId]: asset } } : project;
      const overrides = asset ? { imageId } : undefined;
      return '<div class="ui-item-wrap" role="listitem"><button type="button" class="ui-item" data-type="' +
        definition.id + '" title="' + label + '"><span class="ui-prev tone-' + (L.tone || 'auto') + '" inert style="height:' +
        height + 'px;' + R.paletteVars(project.brand.palette) + '">' +
        previewHTML(definition, preview, width, height, L.tone, overrides) + '</span><span class="ui-item-name">' +
        label + '</span></button></div>';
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
    const list = body.querySelector('#libList');
    const back = body.querySelector('#libBack');
    list.addEventListener('click', event => {
      const category = event.target.closest('.lib-category');
      if (!category) return;
      L.cat = category.dataset.cat;
      renderResults();
      body.scrollTop = 0;
      back.focus({ preventScroll: true });
    });
    back.addEventListener('click', () => {
      const previous = L.cat;
      L.cat = '';
      L.query = search.value = '';
      renderResults();
      body.scrollTop = 0;
      (list.querySelector('[data-cat="' + previous + '"]') || search).focus({ preventScroll: true });
    });
    body.querySelector('.lib-options').addEventListener('toggle', event => { L.optionsOpen = event.currentTarget.open; });
    for (const setting of ['tone']) {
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


  /* Local graphic assets: embed selected WebP in project for portable saves/exports. */
  let manifestPromise, assetType = '', assetCategory = '', assetQuery = '';
  const assetTypes = ['graphic-icons','category-icons','backgrounds','banners','virtual-assistants'];
  const assetURL = a => new URL('assets/' + a.path, document.baseURI).href;
  const assetName = a => a.name[ADS.i18n.lang] || t('assets.item');
  const assetLabel = c => { const k = 'assets.' + c; const v = t(k); return v === k ? t('assets.choose') : v; };
  const graphicLabels = new Map();
  ADS.graphicLayerName = function(e) { const a=graphicLabels.get(e.name); return a ? assetName(a) : e.name; };
  function manifest() {
    if (!manifestPromise) manifestPromise = fetch(new URL('assets/assets-manifest.json', document.baseURI), {cache:'no-cache'})
      .then(r => { if (!r.ok) throw Error('manifest'); return r.json(); })
      .then(m => { for(const a of m.assets) for(const n of Object.values(a.name)) graphicLabels.set(n,a); return m; })
      .then(m => m.assets.filter(a => assetTypes.includes(a.type) && /^[a-z0-9-]+(?:\/[a-z0-9-]+)*\.webp$/.test(a.path)))
      .catch(e => { manifestPromise = null; throw e; });
    return manifestPromise;
  }
  async function insertAsset(a, at) {
    const st = S(), project = st.project, sid = at?.screenId || st.activeId;
    try {
      const res = await fetch(assetURL(a)); if (!res.ok) throw Error('asset');
      const blob = await res.blob();
      const info = await U.processImageFile(new File([blob], a.filename, {type:blob.type}));
      if (st.project !== project) return;
      const scr = st.screen(sid); if (!scr || scr.id !== sid) return;
      if (scr.elements.length >= st.LIMITS.elements) { ADS.toast(t('toast.limit')); return; }
      if (ADS.ui.mode !== 'edit') ADS.app.setMode('edit');
      if (sid !== st.activeId) st.setActive(sid);
      const bg = a.type === 'backgrounds';
      const w = bg ? 390 : a.type === 'banners' ? 340 : 110;
      const h = bg ? 844 : Math.max(16, Math.round(w * a.height / a.width));
      const pos = bg ? {x:0,y:0} : at ? {x:Math.round(at.x-w/2),y:Math.round(at.y-h/2)} : ADS.actions.defaultPosition({id:'img-frame',w,h},scr);
      let el;
      st.change('add', () => {
        const existing = Object.values(project.assets).find(x => x.data === info.data);
        const imageId = existing ? existing.id : st.addAsset(info);
        el = ADS.actions.makeElement('img-frame',{...pos,w,h,name:assetName(a),props:{imageId,fill:'transparent',radius:0,shadow:0,strokeW:0}});
        if (bg) scr.elements.unshift(el); else scr.elements.push(el);
      },{scope:'elements',screenId:sid});
      st.select([el.id]);
      if (U.isMobile()) ADS.app.closePanels();
    } catch(e) { ADS.toast(t('assets.error')); }
  }
  const graphicGroups = ['graphic-icons','decor','category-icons','backgrounds','banners','virtual-assistants'];
  const decorCats = ['basic-symbols','decorations','celebrations','achievements'];
  function graphicGroup(a) { return a.type === 'graphic-icons' && decorCats.includes(a.category) ? 'decor' : a.type; }
  function renderAssets() {
    const esc = U.esc;
    body.innerHTML = '<div class="asset-library"><div class="asset-header"><div class="asset-path"><button type="button" class="asset-back">'+ADS.icon('arrow-right',16)+' '+esc(t('assets.back'))+'</button><h3></h3></div><input class="asset-search" type="search" aria-label="'+esc(t('assets.search'))+'" placeholder="'+esc(t('assets.search'))+'" value="'+esc(assetQuery)+'"></div><div class="asset-grid" aria-live="polite">'+esc(t('assets.loading'))+'</div></div>';
    const root=body.querySelector('.asset-library'), grid=root.querySelector('.asset-grid'), search=root.querySelector('input'), back=root.querySelector('.asset-back'), heading=root.querySelector('h3');
    manifest().then(items=>{
      if(!root.isConnected)return;
      function groupCard(key, list, attr) {
        const a=list[0]; if(!a)return '';
        return '<button type="button" class="asset-tile asset-group" '+attr+'="'+esc(key)+'"><img loading="lazy" src="'+esc(assetURL(a))+'" alt=""><span>'+esc(assetLabel(key))+'</span><small>'+list.length+'</small></button>';
      }
      function draw(){
        const q=assetQuery.trim().toLowerCase();
        back.hidden=!assetType&&!q;
        heading.textContent=[t('assets.assets'),assetType?assetLabel(assetType):'',assetCategory?assetLabel(assetCategory):''].filter(Boolean).join(' / ');
        const pool=items.filter(a=>!assetType||graphicGroup(a)===assetType);
        const selected=pool.filter(a=>!assetCategory||a.category===assetCategory);
        grid.classList.toggle('asset-groups',!q&&(!assetType||(!assetCategory&&['graphic-icons','decor'].includes(assetType))));
        if(!q&&!assetType){grid.innerHTML=graphicGroups.map(k=>groupCard(k,items.filter(a=>graphicGroup(a)===k),'data-asset-group')).join('');return;}
        if(!q&&!assetCategory&&['graphic-icons','decor'].includes(assetType)){
          const cats=[...new Set(pool.map(a=>a.category))].sort((a,b)=>assetLabel(a).localeCompare(assetLabel(b),ADS.i18n.lang));
          grid.innerHTML=cats.map(c=>groupCard(c,pool.filter(a=>a.category===c),'data-asset-cat')).join('');return;
        }
        const filtered=selected.filter(a=>!q||[a.name.he,a.name.ar,assetLabel(a.category)].join(' ').toLowerCase().includes(q)).sort((a,b)=>assetName(a).localeCompare(assetName(b),ADS.i18n.lang));
        grid.innerHTML=filtered.length?filtered.map(a=>'<button type="button" draggable="true" class="asset-tile" data-asset-id="'+esc(a.id)+'" title="'+esc(assetName(a))+'"><img loading="lazy" draggable="false" src="'+esc(assetURL(a))+'" alt=""><span>'+esc(assetName(a))+'</span></button>').join(''):'<p>'+esc(t('assets.empty'))+'</p>';
      }
      function clearSearch(){assetQuery=search.value='';}
      back.addEventListener('click',()=>{if(assetQuery)clearSearch();else if(assetCategory)assetCategory='';else assetType='';draw();body.scrollTop=0;});
      search.addEventListener('input',e=>{if(!e.isComposing){assetQuery=search.value;draw();}});
      search.addEventListener('compositionend',()=>{assetQuery=search.value;draw();});
      grid.addEventListener('click',e=>{
        const group=e.target.closest('[data-asset-group]'), cat=e.target.closest('[data-asset-cat]'), tile=e.target.closest('[data-asset-id]');
        if(group){assetType=group.dataset.assetGroup;assetCategory='';clearSearch();draw();body.scrollTop=0;}
        else if(cat){assetCategory=cat.dataset.assetCat;clearSearch();draw();body.scrollTop=0;}
        else if(tile){const a=items.find(x=>x.id===tile.dataset.assetId);if(a)insertAsset(a);}
      });
      grid.addEventListener('dragstart',e=>{const tile=e.target.closest('[data-asset-id]');if(tile){e.dataTransfer.setData('application/x-ads-asset',tile.dataset.assetId);e.dataTransfer.effectAllowed='copy';}});
      draw();
    }).catch(()=>{if(root.isConnected){grid.textContent=t('assets.error');const retry=document.createElement('button');retry.type='button';retry.textContent=t('assets.retry');retry.addEventListener('click',renderAssets);grid.appendChild(retry);}});
  }
  document.addEventListener('dragover', e => {
    if (e.dataTransfer?.types.includes('application/x-ads-asset') && e.target.closest('.screen-wrap')) {e.preventDefault();e.dataTransfer.dropEffect='copy';}
  });
  document.addEventListener('drop', e => {
    const id=e.dataTransfer?.getData('application/x-ads-asset'), wrap=e.target.closest('.screen-wrap');
    if(!id||!wrap)return;
    e.preventDefault();
    const sid=wrap.closest('.frame')?.dataset.sid, frame=C.frame(sid);
    if(!sid||!frame)return;
    const point=C.toScreen(e,frame);
    manifest().then(items=>{const a=items.find(x=>x.id===id);if(a)insertAsset(a,{...point,screenId:sid});}).catch(()=>ADS.toast(t('assets.error')));
  });

  /* ---------- templates ---------- */
  let templateGroup = '', exampleGroup = '';
  const templateGroups = {start:['splash','login'],main:['home','profile','settings'],content:['search','categories','product','recommend','favorites'],service:['cart','tasks'],summary:['results','progress']};
  function galleryHeader(title, back) { return '<div class="asset-header"><div class="asset-path">'+(back?'<button type="button" class="gallery-back asset-back">'+U.esc(t('assets.back'))+'</button>':'')+'<h3>'+U.esc(title)+'</h3></div></div>'; }
  function renderTemplates() {
    const p = S().project, T = ADS.templates;
    if (!templateGroup) {
      body.innerHTML=galleryHeader(t('lib.templates'),false)+'<div class="asset-grid asset-groups">'+Object.entries(templateGroups).map(([key,ids])=>'<button type="button" class="asset-tile asset-group" data-template-group="'+key+'">'+ADS.icon(T.screens.find(x=>x.id===ids[0]).icon,28)+'<span>'+U.esc(t('gallery.'+key))+'</span><small>'+ids.length+'</small></button>').join('')+'</div>';
      body.querySelectorAll('[data-template-group]').forEach(b=>b.addEventListener('click',()=>{templateGroup=b.dataset.templateGroup;renderTemplates();body.scrollTop=0;}));return;
    }
    let h=galleryHeader(t('lib.templates')+' / '+t('gallery.'+templateGroup),true)+'<div class="ui-tpl-grid">';
    for (const tp of T.screens.filter(x=>templateGroups[templateGroup].includes(x.id))) {
      const scr = T.build(tp.id, p);
      const title = tp.name[ADS.i18n.lang] || tp.name.he;
      const titleHTML = '<span class="ui-gallery-label">' + ADS.icon(tp.icon, 16) + '<b>' + U.esc(title) + '</b></span>';
      h += '<div class="ui-tpl"><button type="button" class="ui-tpl-prev" data-tpl="' + tp.id + '" aria-label="' + U.esc(t('tpl.add') + ': ' + title) + '">' + T.previewHTML(scr, p, .137) + titleHTML +
        '</button><div class="ui-tpl-act"><button type="button" class="ui-btn sm" data-tpl-add="' + tp.id + '">' + t('tpl.add') + '</button><button type="button" class="ui-btn sm ghost" data-tpl-replace="' + tp.id + '">' + t('tpl.replace') + '</button></div></div>';
    }
    h += '</div>';
    body.innerHTML = h;
    body.querySelector('.gallery-back').addEventListener('click',()=>{templateGroup='';renderTemplates();body.scrollTop=0;});
    body.querySelectorAll('[data-tpl],[data-tpl-add]').forEach((b) => b.addEventListener('click', () => ADS.screens.addTemplate(b.dataset.tpl || b.dataset.tplAdd)));
    body.querySelectorAll('[data-tpl-replace]').forEach((b) => b.addEventListener('click', () => ADS.screens.replaceWithTemplate(b.dataset.tplReplace)));
  }

  /* ---------- examples ---------- */
  function renderExamples() {
    const lang = ADS.i18n.lang;
    if (!exampleGroup) {
      body.innerHTML=galleryHeader(t('lib.examples'),false)+'<div class="asset-grid asset-groups">'+ADS.examples.list.map(ex=>'<button type="button" class="asset-tile asset-group" data-example-group="'+ex.id+'">'+ADS.icon('phone2',28)+'<span>'+U.esc(ex.tag[lang]||ex.tag.he)+'</span></button>').join('')+'</div>';
      body.querySelectorAll('[data-example-group]').forEach(b=>b.addEventListener('click',()=>{exampleGroup=b.dataset.exampleGroup;renderExamples();body.scrollTop=0;}));return;
    }
    const chosen=ADS.examples.list.find(x=>x.id===exampleGroup);
    let h=galleryHeader(t('lib.examples')+' / '+U.esc(chosen.tag[lang]||chosen.tag.he),true)+'<div class="ui-ex-list">';
    for (const ex of ADS.examples.list.filter(x=>x.id===exampleGroup)) {
      const ep = ADS.examples.build(ex.id, lang);
      const logo = ep.brand.logo;
      const previews = ep.screens.slice(0, 3).map(screen => ADS.templates.previewHTML(screen, ep, .101)).join('');
      h += '<article class="ui-ex" style="--example-color:' + ex.color + '"><header class="ui-ex-top">' +
        (logo ? '<img alt="" src="' + U.esc(U.svgToDataURL(logo.svg)) + '">' : '') +
        '<div><h3><bdi>' + U.esc(ADS.i18n.pick(ex.localizedTitle)) + '</bdi></h3><p class="ui-ex-sub">' + U.esc(ex.tag[lang] || ex.tag.he) + '</p></div></header>' +
        '<div class="lib-example-body"><div class="ui-ex-screens">' + previews + '</div><dl class="ui-ex-dl"><dt>' + t('ex.need') + '</dt><dd>' + U.esc(ep.meta.product.need) +
        '</dd><dt>' + t('ex.audience') + '</dt><dd>' + U.esc(ep.meta.product.audience) + '</dd></dl></div>' +
        '<div class="ui-ex-act"><button type="button" class="ui-btn primary" data-ex="' + ex.id + '">' + ADS.icon('phone2', 14) + t('ex.edit') + '</button></div></article>';
    }
    h += '</div>';
    body.innerHTML = h;
    body.querySelector('.gallery-back').addEventListener('click',()=>{exampleGroup='';renderExamples();body.scrollTop=0;});
    body.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => ADS.app.openExample(b.dataset.ex)));
  }
})();
