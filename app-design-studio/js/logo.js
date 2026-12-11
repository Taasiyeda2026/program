/* logo.js — the logo studio.
   A logo is a small, editable *spec* (background shape + colours + up to 5 symbols from ADS.logoSymbols).
   The spec is stored in brand.logoSpec so it can be re-opened and edited; the SVG it renders to is stored as brand.logo
   (kind "svg") so every component, export and the host hand-over keep working exactly as before.
   Exports: SVG, transparent PNG, optionally with the product name beside / under the mark. No network, no external assets. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, esc = U.esc;
  const t = (k, v) => ADS.i18n.t(k, v);
  const S = () => ADS.store;
  const SYM = () => ADS.logoSymbols;

  const SHAPES = ['circle', 'rounded', 'squircle', 'square', 'shield', 'hex', 'diamond', 'badge', 'blob', 'leaf', 'none'];
  const MAX_LAYERS = 5;
  const FONT_STACKS = { sans: 'Arial, Tahoma, sans-serif', serif: "Georgia, 'Times New Roman', serif", rounded: "'Trebuchet MS', 'Segoe UI', Tahoma, sans-serif", mono: "'Courier New', Consolas, monospace" };
  const num = (v) => Math.round(v * 100) / 100;
  const isHex = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
  const clampN = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d);

  /* ---------- spec ---------- */
  function defaultSpec(bg, symId) {
    bg = isHex(bg) ? bg : '#2f5bd6';
    return { v: 1, shape: 'circle', bg, bg2: null, layers: [{ id: symId || 'star', fill: 'tone', x: 50, y: 50, size: 52, rot: 0, color: U.contrast(bg) }], text: { mode: 'none' } };
  }
  /* validate anything that claims to be a spec (loaded files, host payloads): unknown symbols / shapes / colours are dropped */
  function cleanSpec(s) {
    if (!s || typeof s !== 'object') return null;
    const sym = SYM(); if (!sym) return null;
    const out = { v: 1, shape: SHAPES.includes(s.shape) ? s.shape : 'circle', bg: isHex(s.bg) ? s.bg : '#2f5bd6', bg2: isHex(s.bg2) ? s.bg2 : null, layers: [], text: { mode: 'none' } };
    (Array.isArray(s.layers) ? s.layers : []).slice(0, MAX_LAYERS).forEach((l) => {
      if (!l || typeof l.id !== 'string' || !sym.has(l.id)) return;
      out.layers.push({ id: l.id, fill: ['tone', 'solid', 'line'].includes(l.fill) ? l.fill : 'tone', x: clampN(l.x, 0, 100, 50), y: clampN(l.y, 0, 100, 50), size: clampN(l.size, 10, 110, 52), rot: clampN(l.rot, -180, 180, 0), color: isHex(l.color) ? l.color : '#ffffff' });
    });
    if (s.text && ['none', 'below', 'side'].includes(s.text.mode)) out.text.mode = s.text.mode;
    return out;
  }

  /* ---------- rendering ---------- */
  function shapeMarkup(shape, fill) {
    const j = ' stroke="' + fill.stroke + '" stroke-width="5" stroke-linejoin="round"';
    const F = 'fill="' + fill.v + '"';
    switch (shape) {
      case 'circle': return '<circle cx="50" cy="50" r="47" ' + F + '/>';
      case 'rounded': return '<rect x="4" y="4" width="92" height="92" rx="24" ' + F + '/>';
      case 'squircle': return '<path d="M50 3 C88 3 97 12 97 50 C97 88 88 97 50 97 C12 97 3 88 3 50 C3 12 12 3 50 3 Z" ' + F + '/>';
      case 'square': return '<rect x="4" y="4" width="92" height="92" rx="5" ' + F + '/>';
      case 'shield': return '<path d="M50 7 L90 20 V50 C90 72 73 87 50 94 C27 87 10 72 10 50 V20 Z" ' + F + j + '/>';
      case 'hex': return '<path d="M50 7 L88 28 V72 L50 93 L12 72 V28 Z" ' + F + j + '/>';
      case 'diamond': return '<path d="M50 6 L94 50 L50 94 L6 50 Z" ' + F + j + '/>';
      case 'badge': {
        let d = ''; const n = 16;
        for (let i = 0; i < n * 2; i++) { const a = (Math.PI * i) / n - Math.PI / 2, rr = i % 2 ? 40 : 47; d += (i ? 'L' : 'M') + num(50 + rr * Math.cos(a)) + ' ' + num(50 + rr * Math.sin(a)); }
        return '<path d="' + d + 'Z" ' + F + ' stroke="' + fill.stroke + '" stroke-width="3" stroke-linejoin="round"/>';
      }
      case 'blob': return '<path d="M50 4 C75 2 96 22 95 48 C94 77 74 97 48 95 C21 93 4 74 5 49 C6 23 25 6 50 4 Z" ' + F + '/>';
      case 'leaf': return '<path d="M8 92 C3 40 28 6 94 6 C96 68 66 96 8 92 Z" ' + F + j + '/>';
      default: return '';
    }
  }
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

  function tint(svg, layer) {
    if (layer.fill !== 'tone') {
      return svg.replace(/@/g, layer.color).replace(/fill-opacity=".25"/g, layer.fill === 'solid' ? 'fill-opacity="1"' : 'fill-opacity="0"');
    }
    const id = 'tone' + hash(layer.id + layer.color);
    const light = U.mix(layer.color, '#ffffff', .34), dark = U.mix(layer.color, '#19354e', .32);
    const gradient = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="' + light +
      '"/><stop offset=".54" stop-color="' + layer.color + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient></defs>';
    const shaded = svg.replace(/fill="@"/g, 'fill="url(#' + id + ')"').replace(/stroke="@"/g, 'stroke="' + layer.color + '"').replace(/fill-opacity=".25"/g, 'fill-opacity=".7"');
    return gradient + shaded;
  }
  const tileColors = ['#af3e71','#996226','#327763','#2a668f','#427a9c','#5556a2','#54778f','#ba6b27','#087d9a','#ad4857','#487c47','#3a769c','#ac6743','#7961a0','#31728e'];
  function symbolTile(symbol, size) {
    const index = SYM().cats.findIndex((category) => category.id === symbol.cat);
    const color = tileColors[index] || tileColors[tileColors.length - 1];
    return '<svg viewBox="0 0 48 48" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      tint(symbol.svg, { id: symbol.id, fill: 'tone', color }) + '</svg>';
  }

  /* the square mark (viewBox 0 0 100 100) as markup; opts.edit adds data-i hooks used by the editor */
  function markInner(spec, opts) {
    opts = opts || {};
    let out = '';
    const gid = 'lg' + hash(spec.bg + (spec.bg2 || '') + spec.shape);
    if (spec.shape !== 'none') {
      let fill = spec.bg;
      if (spec.bg2) { out += '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + spec.bg + '"/><stop offset="1" stop-color="' + spec.bg2 + '"/></linearGradient></defs>'; fill = 'url(#' + gid + ')'; }
      out += shapeMarkup(spec.shape, { v: fill, stroke: fill });
    }
    const sym = SYM();
    spec.layers.forEach((l, i) => {
      const d = sym.byId[l.id]; if (!d) return;
      out += '<g' + (opts.edit ? ' data-i="' + i + '" style="cursor:grab"' : '') + ' transform="translate(' + num(l.x) + ' ' + num(l.y) + ') rotate(' + num(l.rot) + ') scale(' + num(l.size / 48) + ') translate(-24 -24)">' + tint(d.svg, l) + '</g>';
    });
    return out;
  }
  function render(spec, o) {
    o = o || {}; spec = cleanSpec(spec) || defaultSpec();
    const mode = o.lockup || 'none', name = String(o.name || '').trim().slice(0, 30);
    const head = '<svg xmlns="http://www.w3.org/2000/svg" ';
    if (mode === 'none' || !name) return head + 'viewBox="0 0 100 100">' + markInner(spec) + '</svg>';
    const fam = esc(o.font || FONT_STACKS.sans), col = isHex(o.textColor) ? o.textColor : '#14213a';
    if (mode === 'below') {
      const fs = 22, w = Math.max(100, Math.round(name.length * fs * 0.62 + 16)), ox = (w - 100) / 2;
      return head + 'viewBox="0 0 ' + w + ' 138"><g transform="translate(' + num(ox) + ' 0)">' + markInner(spec) + '</g><text x="' + w / 2 + '" y="127" text-anchor="middle" font-family="' + fam + '" font-size="' + fs + '" font-weight="700" fill="' + col + '">' + esc(name) + '</text></svg>';
    }
    const fs = 28, tw = Math.round(name.length * fs * 0.62), w = 100 + 14 + tw + 6;
    return head + 'viewBox="0 0 ' + w + ' 100" direction="rtl"><g transform="translate(' + (w - 100) + ' 0)">' + markInner(spec) + '</g><text x="' + (w - 114) + '" y="61" text-anchor="end" direction="rtl" font-family="' + fam + '" font-size="' + fs + '" font-weight="700" fill="' + col + '">' + esc(name) + '</text></svg>';
  }

  /* ---------- project-level helpers (exports) ---------- */
  function lockupOpts(p, lockup) {
    const b = p.brand || {};
    return { lockup: lockup || 'none', name: b.name || p.name, font: FONT_STACKS[b.font] || FONT_STACKS.sans, textColor: (b.palette && b.palette.text) || '#14213a' };
  }
  /* the logo of a project as an SVG string, or null (a raster logo has no SVG form) */
  function svgOf(p, lockup) {
    const b = p.brand || {}, spec = cleanSpec(b.logoSpec);
    if (spec) return render(spec, lockupOpts(p, lockup));
    if (b.logo && b.logo.kind === 'svg' && b.logo.svg) return b.logo.svg;
    return null;
  }
  const svgSize = (svg) => { const m = /viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+) ([\d.]+)"/.exec(svg); return m ? [parseFloat(m[1]) || 100, parseFloat(m[2]) || 100] : [100, 100]; };
  const loadImg = (src) => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(Object.assign(new Error('img'), { code: 'img' })); im.src = src;
  });
  /* transparent PNG (longest side = size px). SVG logos are drawn from their own vector data, raster logos from the stored picture. */
  async function pngOf(p, o) {
    o = o || {}; const size = Math.max(64, Math.min(4096, o.size || 1024));
    let src, w = 100, h = 100;
    const svg = svgOf(p, o.lockup);
    if (svg) {
      [w, h] = svgSize(svg);
      src = U.svgToDataURL(svg.replace('<svg ', '<svg width="' + w + '" height="' + h + '" '));
    } else if (p.brand.logo && p.brand.logo.kind === 'asset' && p.assets[p.brand.logo.assetId]) { src = p.assets[p.brand.logo.assetId].data; }
    else return null;
    const im = await loadImg(src); try { if (im.decode) await im.decode(); } catch (e) { /* the onload already fired */ }
    if (!svg) { w = im.naturalWidth || 100; h = im.naturalHeight || 100; }
    const k = size / Math.max(w, h), cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    return new Promise((res, rej) => { try { cv.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/png'); } catch (e) { rej(e); } });
  }

  const savedMode = (p) => { const c = cleanSpec(p.brand.logoSpec); return c ? c.text.mode : 'none'; };
  const L = (ADS.logo = {
    SHAPES, MAX_LAYERS, FONT_STACKS, defaultSpec, cleanSpec, render, svgOf, pngOf, isHex,
    /* save a spec as the product logo: one undoable step */
    apply(spec) {
      spec = cleanSpec(spec); if (!spec) return false;
      const svg = U.sanitizeSVG(render(spec)); if (!svg) return false;
      S().change('logo', (pr) => { pr.brand.logoSpec = spec; pr.brand.logo = { kind: 'svg', svg }; }, { scope: 'all' });
      return true;
    },
    async exportSVG(lockup) {
      const p = S().project, svg = svgOf(p, lockup || savedMode(p));
      if (!svg) { ADS.toast(t(p.brand.logo ? 'logo.exp.rasteronly' : 'logo.none'), 5000); return; }
      U.download(U.safeName(p.brand.name || p.name) + '-logo.svg', new Blob([svg], { type: 'image/svg+xml' })); ADS.toast(t('export.done'));
    },
    async exportPNG(lockup) {
      const p = S().project;
      try {
        const b = await pngOf(p, { size: 1024, lockup: lockup || savedMode(p) });
        if (!b) { ADS.toast(t('logo.none'), 5000); return; }
        U.download(U.safeName(p.brand.name || p.name) + '-logo.png', b); ADS.toast(t('export.done'));
      } catch (e) { console.error('[logo]', e); ADS.toast(t('export.fail'), 5000); }
    },
    open: openEditor,
  });

  /* ---------- the editor dialog ---------- */
  function swatchColors() {
    const b = S().project.brand, pal = b.palette || {};
    const list = [pal.primary, pal.secondary, pal.text, pal.bg, pal.button].concat(b.extra || [], ['#ffffff', '#14213a', '#000000']).filter(isHex).map((c) => c.toLowerCase());
    return Array.from(new Set(list));
  }
  const RANDOM_BG = ['#2f5bd6', '#c2185b', '#2e7d32', '#6a3fc8', '#f26a1b', '#00838f', '#d32f2f', '#14213a', '#0d9488', '#b8860b'];

  function openEditor(opts) {
    opts = opts || {};
    const st = S(), proj = st.project, br = proj.brand;
    let spec = cleanSpec(br.logoSpec) || defaultSpec((br.palette || {}).primary);
    let sel = Math.min(0, spec.layers.length - 1), tab = 'symbols', cat = 'all', query = '';
    const lang = () => ADS.i18n.lang;
    const symName = (s) => s[lang()] || s.he;

    const body = document.createElement('div'); body.className = 'lg-ed';
    const m = ADS.modal.open({
      title: t('logo.title'), size: 'xl', body,
      buttons: [{ label: t('common.cancel'), ghost: true }, { label: t('logo.save'), primary: true, run: () => {
        if (!L.apply(spec)) { ADS.toast(t('export.fail'), 5000); return false; }
        ADS.toast(t('logo.saved')); opts.onSave && opts.onSave();
      } }],
      onMount: draw,
    });

    function swatches(id, cur) {
      return '<div class="lg-sw" role="group" aria-label="' + esc(t('logo.color')) + '">' + swatchColors().map((c, index) => '<button type="button" class="lg-swb' + (c === (cur || '').toLowerCase() ? ' on' : '') + '" data-sw="' + id + '" data-c="' + c + '" style="background:' + c + '" aria-label="' + esc(t('prop.colorNumber', { n: index + 1 })) + '"></button>').join('') +
        '<label class="lg-swb lg-custom" title="' + esc(t('logo.custom')) + '"><input type="color" data-cc="' + id + '" value="' + (isHex(cur) ? cur : '#2f5bd6') + '" aria-label="' + esc(t('logo.custom')) + '"></label></div>';
    }
    const range = (id, label, v, a, b, step) => '<label class="lg-rg"><span>' + esc(label) + '</span><input type="range" data-rg="' + id + '" min="' + a + '" max="' + b + '" step="' + (step || 1) + '" value="' + v + '"><output>' + Math.round(v) + '</output></label>';

    function stageHTML() {
      const l = spec.layers[sel];
      let ov = '';
      if (l) ov = '<rect x="' + num(l.x - l.size / 2) + '" y="' + num(l.y - l.size / 2) + '" width="' + num(l.size) + '" height="' + num(l.size) + '" transform="rotate(' + num(l.rot) + ' ' + num(l.x) + ' ' + num(l.y) + ')" fill="none" stroke="#0a84ff" stroke-width="0.9" stroke-dasharray="2.5 2" pointer-events="none"/>';
      return '<svg id="lgSvg" viewBox="0 0 100 100" role="img" aria-label="' + esc(t('logo.preview')) + '">' + markInner(spec, { edit: true }) + ov + '</svg>';
    }
    function layersHTML() {
      const sym = SYM();
      return spec.layers.map((l, i) => '<button type="button" class="lg-chip' + (i === sel ? ' on' : '') + '" data-layer="' + i + '" aria-pressed="' + (i === sel) + '" aria-label="' + esc(symName(sym.byId[l.id])) + '">' + symbolTile(sym.byId[l.id], 26) + '</button>').join('') +
        (spec.layers.length < MAX_LAYERS ? '<button type="button" class="lg-chip add" data-a="add" aria-label="' + esc(t('logo.add')) + '">' + ADS.icon('plus', 18) + '</button>' : '');
    }
    function symbolsPanel() {
      const sym = SYM(), q = query.trim().toLowerCase();
      const list = sym.list.filter((s) => (cat === 'all' || s.cat === cat) && (!q || (s.he + ' ' + s.ar + ' ' + s.id).toLowerCase().includes(q)));
      const cur = spec.layers[sel] && spec.layers[sel].id;
      return '<div class="ui-search"><span data-ico="search"></span><input id="lgQ" type="search" value="' + esc(query) + '" placeholder="' + esc(t('logo.search')) + '" aria-label="' + esc(t('logo.search')) + '"></div>' +
        '<div class="lg-cats" role="group" aria-label="' + esc(t('logo.cats')) + '"><button type="button" class="lg-cat' + (cat === 'all' ? ' on' : '') + '" data-cat="all" aria-pressed="' + (cat === 'all') + '">' + esc(t('logo.cat.all')) + '</button>' +
        sym.cats.map((c) => '<button type="button" class="lg-cat' + (cat === c.id ? ' on' : '') + '" data-cat="' + c.id + '" aria-pressed="' + (cat === c.id) + '">' + esc(c[lang()] || c.he) + '</button>').join('') + '</div>' +
        '<div class="lg-grid" role="list">' + (list.length ? list.map((s) => '<button type="button" role="listitem" class="lg-sym' + (s.id === cur ? ' on' : '') + '" data-sym="' + s.id + '" title="' + esc(symName(s)) + '" aria-label="' + esc(symName(s)) + '" aria-pressed="' + (s.id === cur) + '">' + symbolTile(s, 39) + '</button>').join('') : '<p class="ui-hint">' + esc(t('logo.empty')) + '</p>') + '</div>';
    }
    function stylePanel() {
      const l = spec.layers[sel];
      let h = '';
      if (l) {
        h += '<h4 class="lg-h">' + esc(t('logo.selected')) + '</h4>' + swatches('sym', l.color) +
          '<div class="ui-seg" role="radiogroup" aria-label="' + esc(t('logo.fill')) + '">' + ['tone', 'solid', 'line'].map((k) => '<button type="button" role="radio" aria-checked="' + (l.fill === k) + '" class="' + (l.fill === k ? 'on' : '') + '" data-fill="' + k + '">' + esc(t('logo.fill.' + k)) + '</button>').join('') + '</div>' +
          range('size', t('logo.size'), l.size, 10, 110) + range('rot', t('logo.rot'), l.rot, -180, 180, 5) + range('x', t('logo.x'), l.x, 0, 100) + range('y', t('logo.y'), l.y, 0, 100) +
          '<div class="lg-row"><button type="button" class="ui-btn sm" data-a="dup"' + (spec.layers.length >= MAX_LAYERS ? ' disabled' : '') + '>' + ADS.icon('copy', 15) + ' ' + esc(t('logo.dup')) + '</button><button type="button" class="ui-btn sm" data-a="center">' + esc(t('logo.center')) + '</button><button type="button" class="ui-btn sm ghost danger" data-a="del">' + ADS.icon('trash', 15) + ' ' + esc(t('logo.del')) + '</button></div>';
      } else h += '<p class="ui-hint">' + esc(t('logo.nosel')) + '</p>';
      h += '<h4 class="lg-h">' + esc(t('logo.bg')) + '</h4><div class="lg-shapes" role="group" aria-label="' + esc(t('logo.shape')) + '">' + SHAPES.map((s) => '<button type="button" class="lg-shape' + (spec.shape === s ? ' on' : '') + '" data-shape="' + s + '" aria-pressed="' + (spec.shape === s) + '" title="' + esc(t('logo.shape.' + s)) + '" aria-label="' + esc(t('logo.shape.' + s)) + '">' +
        (s === 'none' ? '<span class="lg-none"></span>' : '<svg viewBox="0 0 100 100" width="30" height="30">' + shapeMarkup(s, { v: '#9db3ea', stroke: '#9db3ea' }) + '</svg>') + '</button>').join('') + '</div>';
      if (spec.shape !== 'none') {
        h += '<span class="ui-label">' + esc(t('logo.bg.color')) + '</span>' + swatches('bg', spec.bg) +
          '<label class="lg-chk"><input type="checkbox" id="lgGrad"' + (spec.bg2 ? ' checked' : '') + '> <span>' + esc(t('logo.grad')) + '</span></label>' + (spec.bg2 ? swatches('bg2', spec.bg2) : '');
      } else h += '<p class="ui-hint">' + esc(t('logo.transparent')) + '</p>';
      return h;
    }
    function exportPanel() {
      const mode = spec.text.mode;
      const p2 = Object.assign({}, proj, { brand: Object.assign({}, br, { logoSpec: spec }) });
      return '<h4 class="lg-h">' + esc(t('logo.lockup')) + '</h4><div class="ui-seg" role="radiogroup" aria-label="' + esc(t('logo.lockup')) + '">' + ['none', 'below', 'side'].map((k) => '<button type="button" role="radio" aria-checked="' + (mode === k) + '" class="' + (mode === k ? 'on' : '') + '" data-lock="' + k + '">' + esc(t('logo.lockup.' + k)) + '</button>').join('') + '</div>' +
        '<div class="lg-lockprev" aria-hidden="true"><img alt="" src="' + esc(U.svgToDataURL(render(spec, lockupOpts(p2, mode)))) + '"></div>' +
        '<div class="lg-row"><button type="button" class="ui-btn primary" data-a="svg">' + ADS.icon('download', 16) + ' ' + esc(t('logo.exp.svg')) + '</button><button type="button" class="ui-btn primary" data-a="png">' + ADS.icon('image', 16) + ' ' + esc(t('logo.exp.png')) + '</button></div><p class="ui-hint">' + esc(t('logo.exp.note')) + '</p>';
    }

    function draw() {
      const panels = { symbols: symbolsPanel, style: stylePanel, export: exportPanel };
      body.innerHTML = '<div class="lg-stage"><div class="lg-canvas" id="lgCanvas" tabindex="0" aria-label="' + esc(t('logo.canvas')) + '">' + stageHTML() + '</div><p class="lg-hint">' + esc(t('logo.hint')) + '</p>' +
        '<div class="lg-layers" role="group" aria-label="' + esc(t('logo.layers')) + '">' + layersHTML() + '</div>' +
        '<div class="lg-row"><button type="button" class="ui-btn sm" data-a="rand">' + ADS.icon('sparkles', 15) + ' ' + esc(t('logo.surprise')) + '</button></div></div>' +
        '<div class="lg-side"><div class="ui-seg lg-tabs" role="tablist">' + ['symbols', 'style', 'export'].map((k) => '<button type="button" role="tab" aria-selected="' + (tab === k) + '" class="' + (tab === k ? 'on' : '') + '" data-tab="' + k + '">' + ADS.icon({symbols:'sparkles',style:'sliders',export:'download'}[k],18) + esc(t('logo.tab.' + k)) + '</button>').join('') + '</div><div class="lg-panel" role="tabpanel">' + panels[tab]() + '</div></div>';
      ADS.decorate(body); wire();
    }
    function redrawStage() {
      const c = body.querySelector('#lgCanvas'); if (c) c.innerHTML = stageHTML();
      const ls = body.querySelector('.lg-layers'); if (ls) ls.innerHTML = layersHTML();
      wireLayers();
    }
    const upd = (fn) => { fn(); draw(); };

    function wireLayers() {
      body.querySelectorAll('[data-layer]').forEach((b) => b.addEventListener('click', () => { sel = +b.dataset.layer; draw(); }));
      const a = body.querySelector('.lg-layers [data-a="add"]'); if (a) a.addEventListener('click', () => addLayer());
    }
    function addLayer(id) {
      if (spec.layers.length >= MAX_LAYERS) { ADS.toast(t('logo.max')); return; }
      const base = spec.layers[sel], sym = SYM();
      const l = { id: id || (base ? base.id : 'star'), fill: base ? base.fill : 'tone', x: base ? Math.min(100, base.x + 10) : 50, y: base ? Math.min(100, base.y + 10) : 50, size: base ? Math.max(14, base.size * 0.7) : 52, rot: 0, color: base ? base.color : U.contrast(spec.bg) };
      if (!sym.has(l.id)) l.id = 'star';
      spec.layers.push(l); sel = spec.layers.length - 1; tab = 'symbols'; draw();
    }
    function setColor(which, c) {
      if (!isHex(c)) return;
      if (which === 'sym' && spec.layers[sel]) spec.layers[sel].color = c;
      else if (which === 'bg') spec.bg = c; else if (which === 'bg2') spec.bg2 = c;
    }

    function wire() {
      wireLayers();
      body.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; draw(); }));
      body.querySelectorAll('[data-sym]').forEach((b) => b.addEventListener('click', () => {
        if (!spec.layers.length) { spec.layers.push({ id: b.dataset.sym, fill: 'tone', x: 50, y: 50, size: 52, rot: 0, color: U.contrast(spec.bg) }); sel = 0; }
        else spec.layers[sel < 0 ? 0 : sel].id = b.dataset.sym;
        if (sel < 0) sel = 0;
        draw();
      }));
      body.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { cat = b.dataset.cat; draw(); }));
      const q = body.querySelector('#lgQ');
      if (q) q.addEventListener('input', () => { query = q.value; const pos = q.selectionStart; draw(); const q2 = body.querySelector('#lgQ'); q2.focus(); q2.setSelectionRange(pos, pos); });
      body.querySelectorAll('[data-sw]').forEach((b) => b.addEventListener('click', () => upd(() => setColor(b.dataset.sw, b.dataset.c))));
      body.querySelectorAll('[data-cc]').forEach((i) => { i.addEventListener('input', () => { setColor(i.dataset.cc, i.value); redrawStage(); }); i.addEventListener('change', () => draw()); });
      body.querySelectorAll('[data-rg]').forEach((r) => r.addEventListener('input', () => {
        const l = spec.layers[sel]; if (!l) return; l[r.dataset.rg] = +r.value; r.nextElementSibling.textContent = Math.round(+r.value); redrawStage();
      }));
      body.querySelectorAll('[data-fill]').forEach((b) => b.addEventListener('click', () => upd(() => { if (spec.layers[sel]) spec.layers[sel].fill = b.dataset.fill; })));
      body.querySelectorAll('[data-shape]').forEach((b) => b.addEventListener('click', () => upd(() => { spec.shape = b.dataset.shape; })));
      const gr = body.querySelector('#lgGrad');
      if (gr) gr.addEventListener('change', () => upd(() => { spec.bg2 = gr.checked ? (spec.bg2 || shift(spec.bg)) : null; }));
      body.querySelectorAll('[data-lock]').forEach((b) => b.addEventListener('click', () => upd(() => { spec.text.mode = b.dataset.lock; })));
      body.querySelectorAll('[data-a]').forEach((b) => {
        const a = b.dataset.a; if (a === 'add' && b.closest('.lg-layers')) return;
        b.addEventListener('click', () => {
          if (a === 'rand') return upd(randomize);
          if (a === 'dup') return addLayer(spec.layers[sel] && spec.layers[sel].id);
          if (a === 'center') return upd(() => { const l = spec.layers[sel]; if (l) { l.x = 50; l.y = 50; } });
          if (a === 'del') return upd(() => { spec.layers.splice(sel, 1); sel = Math.min(sel, spec.layers.length - 1); });
          if (a === 'svg') { const p2 = tmpProject(); L.exportFor(p2, 'svg', spec.text.mode); }
          if (a === 'png') { const p2 = tmpProject(); L.exportFor(p2, 'png', spec.text.mode); }
        });
      });
      wireDrag();
    }
    const tmpProject = () => Object.assign({}, S().project, { brand: Object.assign({}, S().project.brand, { logoSpec: spec }) });
    function shift(hex) { return U.mix ? U.mix(hex, '#ffffff', 0.45) : '#8fb0ff'; }
    function randomize() {
      const sym = SYM(), pick = (a) => a[Math.floor(Math.random() * a.length)];
      const pal = swatchColors().filter((c) => c !== '#ffffff'), bg = pick(pal.concat(RANDOM_BG));
      spec = { v: 1, shape: pick(SHAPES.filter((s) => s !== 'none')), bg, bg2: Math.random() < 0.35 ? shift(bg) : null, layers: [{ id: pick(sym.list).id, fill: 'tone', x: 50, y: 50, size: 50 + Math.floor(Math.random() * 14), rot: 0, color: U.contrast(bg) }], text: spec.text };
      sel = 0;
    }

    /* drag a symbol on the stage (mouse, pen, finger); arrow keys nudge it */
    function wireDrag() {
      const cv = body.querySelector('#lgCanvas'); if (!cv) return;
      let drag = null;
      cv.style.touchAction = 'none';
      cv.addEventListener('pointerdown', (e) => {
        const g = e.target.closest && e.target.closest('[data-i]'); if (!g) return;
        const i = +g.dataset.i, l = spec.layers[i]; if (!l) return;
        const svg = cv.querySelector('svg'), r = svg.getBoundingClientRect();
        drag = { i, dx: ((e.clientX - r.left) / r.width) * 100 - l.x, dy: ((e.clientY - r.top) / r.height) * 100 - l.y, moved: false };
        if (sel !== i) { sel = i; }
        try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
        e.preventDefault();
      });
      cv.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const svg = cv.querySelector('svg'), r = svg.getBoundingClientRect(), l = spec.layers[drag.i];
        l.x = Math.min(100, Math.max(0, num(((e.clientX - r.left) / r.width) * 100 - drag.dx)));
        l.y = Math.min(100, Math.max(0, num(((e.clientY - r.top) / r.height) * 100 - drag.dy)));
        drag.moved = true; redrawStage();
      });
      const end = () => { if (!drag) return; const moved = drag.moved; drag = null; if (moved || true) draw(); };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      cv.addEventListener('keydown', (e) => {
        const l = spec.layers[sel]; if (!l || !/^Arrow/.test(e.key)) return;
        const k = e.shiftKey ? 5 : 1;
        if (e.key === 'ArrowLeft') l.x -= k; else if (e.key === 'ArrowRight') l.x += k; else if (e.key === 'ArrowUp') l.y -= k; else l.y += k;
        l.x = Math.min(100, Math.max(0, l.x)); l.y = Math.min(100, Math.max(0, l.y));
        e.preventDefault(); e.stopPropagation(); redrawStage();
      });
    }
    return m;
  }

  /* export a (possibly not yet saved) project's logo */
  L.exportFor = async function (p, kind, lockup) {
    const name = U.safeName(p.brand.name || p.name) + '-logo';
    if (kind === 'svg') { const svg = svgOf(p, lockup); if (!svg) { ADS.toast(t('logo.none'), 5000); return; } U.download(name + '.svg', new Blob([svg], { type: 'image/svg+xml' })); ADS.toast(t('export.done')); return; }
    try { const b = await pngOf(p, { size: 1024, lockup }); if (!b) { ADS.toast(t('logo.none'), 5000); return; } U.download(name + '.png', b); ADS.toast(t('export.done')); }
    catch (e) { console.error('[logo]', e); ADS.toast(t('export.fail'), 5000); }
  };
})();
