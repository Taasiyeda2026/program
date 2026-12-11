/* registry.js — component registry + rendering pipeline shared by the editor canvas, thumbnails,
   the live prototype preview and the HTML/PNG exporters (one renderer = what you see is what you export).

   A component definition:
     reg(cat, id, [he, ar], w, h, opts, render)
       opts.p    default props ( [he, ar] pairs are resolved to the project language when the element is created )
       opts.ctl  comma list of property controls shown in the panel (only what is relevant for this component)
       opts.f    labels of the text fields: { text:'title', text2:'subtitle', items:'items', value:'progress' }
       opts.nav  true: the component has several tappable items (itemTargets)
       opts.min  [minW, minH]
     render(p, c) -> HTML string; p = props, c = { w, h, el, project, mode, lang }
*/
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util;
  const esc = U.esc;

  const FONT_STACKS = {
    sans: "Arial, 'Noto Sans Hebrew', 'Noto Sans Arabic', Tahoma, sans-serif",
    serif: "Georgia, 'Noto Serif Hebrew', 'Times New Roman', serif",
    rounded: "'Trebuchet MS', 'Segoe UI', Tahoma, Arial, sans-serif",
    mono: "'Courier New', Consolas, monospace",
  };

  const CATS = [
    { id: 'navigation', icon: 'menu' }, { id: 'menus', icon: 'dots' }, { id: 'buttons', icon: 'plus' }, { id: 'content', icon: 'list' },
    { id: 'inputs', icon: 'edit' }, { id: 'media', icon: 'image' }, { id: 'cards', icon: 'layers' },
    { id: 'data', icon: 'bar-chart' },
    { id: 'beauty', icon: 'lipstick', domain: true }, { id: 'shopping', icon: 'cart', domain: true },
    { id: 'school', icon: 'graduation', domain: true }, { id: 'pets', icon: 'paw', domain: true },
    { id: 'safety', icon: 'shield', domain: true }, { id: 'transport', icon: 'bus', domain: true },
    { id: 'work', icon: 'briefcase', domain: true }, { id: 'sport', icon: 'dumbbell', domain: true },
    { id: 'health', icon: 'pulse', domain: true }, { id: 'nature', icon: 'leaf', domain: true },
    { id: 'food', icon: 'utensils', domain: true }, { id: 'tech', icon: 'cpu', domain: true },
  ];

  const R = (ADS.registry = {
    cats: CATS, defs: {}, list: [],
    get: (id) => R.defs[id],
    byCat: (c) => R.list.filter((d) => d.cat === c),
    FONT_STACKS,
  });

  const DEFAULT_CTL = 'text,fill,color,stroke,radius,shadow,opacity,font,align,nav';
  R.add = function (cat, id, name, w, h, opts, render) {
    opts = opts || {};
    const def = {
      id, cat, name: { he: name[0], ar: name[1] }, w, h,
      p: opts.p || {}, ctl: (opts.ctl || DEFAULT_CTL).split(','), f: opts.f || {}, nav: !!opts.nav, min: opts.min || [24, 16],
      keys: opts.keys || '', acc: !!opts.acc, render,
    };
    if (R.defs[id]) throw new Error('duplicate component ' + id);
    R.defs[id] = def; R.list.push(def);
    return def;
  };
  /* short alias used by the component files */
  ADS.reg = R.add;

  /* ---------- helpers for component renderers ---------- */
  const H = (ADS.h = {});
  H.esc = esc;
  H.ic = (n, s) => ADS.icon(n, s || 18);
  H.lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
  H.t = (s) => esc(s);
  /* "label|value" style lines: returns [{a, b, n}] where n is a number when parseable */
  H.rows = function (s) {
    return H.lines(s).map((l) => {
      const m = l.split('|');
      const b = (m[1] || '').trim();
      const n = parseFloat(b.replace(/[^0-9.\-]/g, ''));
      return { a: m[0].trim(), b, n: isFinite(n) ? n : null };
    });
  };
  H.attr = (o) => Object.keys(o).map((k) => ' ' + k + '="' + esc(o[k]) + '"').join('');
  let artSequence = 0;
  H.placeholderImg = function () {
    const id = 'mountain' + (++artSequence);
    return '<svg class="phimg" viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + 'sky" x2="0" y2="1"><stop stop-color="#69bce3"/><stop offset=".66" stop-color="#c8f3ff"/><stop offset="1" stop-color="#3386ad"/></linearGradient>' +
      '<linearGradient id="' + id + 'mount" x2=".6" y2="1"><stop stop-color="#72bfdc"/><stop offset=".6" stop-color="#236a97"/><stop offset="1" stop-color="#105474"/></linearGradient>' +
      '<radialGradient id="' + id + 'light"><stop stop-color="#f8ffff"/><stop offset="1" stop-color="#eeffff" stop-opacity="0"/></radialGradient></defs>' +
      '<path d="M0 0h200v100H0z" fill="url(#' + id + 'sky)"/><ellipse cx="56" cy="26" rx="62" ry="34" fill="url(#' + id + 'light)"/>' +
      '<path d="M0 69C20 57 43 60 64 47l21-13 22 12 12-8 19 20c21 17 43 9 62-6v48H0Z" fill="#5398ba"/>' +
      '<path d="M0 49C23 56 36 72 65 48l20-14 14 25c21 23 52 25 101-5v46H0Z" fill="url(#' + id + 'mount)"/>' +
      '<path d="M0 78c37 3 49 14 82 4 44-14 62-7 118-16v34H0Z" fill="#b0e8f3" opacity=".65"/>' +
      '<path d="M0 83c42-10 61 14 111 2 52-13 62-4 89-7v22H0Z" fill="#2c759d" opacity=".74"/></svg>';
  };
  /* <img> for an uploaded asset (or the placeholder illustration) */
  H.img = function (p, c, cls) {
    const a = p.imageId && c.project && c.project.assets && c.project.assets[p.imageId];
    if (a) return '<img class="' + (cls || 'pic') + '" alt="" draggable="false" src="' + esc(a.data) + '">';
    return '<div class="' + (cls || 'pic') + ' pic-ph">' + H.placeholderImg() + '</div>';
  };
  H.stars = function (n, total, cls) {
    let s = '';
    for (let i = 1; i <= (total || 5); i++) s += '<i data-v="' + i + '" class="' + (i <= n ? 'on' : '') + '">' + ADS.icon('star', 16) + '</i>';
    return '<span class="stars ' + (cls || '') + '">' + s + '</span>';
  };
  H.tok = (t) => 'var(--' + t + ')';

  /* resolve a colour prop: "@primary" -> var(--primary), hex stays */
  R.color = function (c) { return typeof c === 'string' && c[0] === '@' ? 'var(--' + c.slice(1) + ')' : c; };
  /* automatic text colour for a fill */
  R.autoText = function (fill) {
    if (!fill) return 'var(--text)';
    if (fill[0] === '@') {
      const t = fill.slice(1);
      if (t === 'primary' || t === 'secondary' || t === 'button' || t === 'text' || t === 'accent') return 'var(--on-' + t + ')';
      return 'var(--text)';
    }
    return U.contrast(fill);
  };

  R.defaultProps = function (def, lang) {
    const out = {};
    for (const k of Object.keys(def.p)) { const v = def.p[k]; out[k] = Array.isArray(v) ? ADS.i18n.pick(v, lang) : v; }
    return out;
  };

  /* palette -> CSS custom properties, derived tokens included */
  R.paletteVars = function (pal) {
    pal = pal || ADS.store.DEFAULT_PALETTE;
    const bg = pal.bg, text = pal.text;
    const dark = U.luminance(bg) < 0.25;
    const surface = dark ? U.mix(bg, '#ffffff', 0.09) : (U.luminance(bg) > 0.9 ? '#ffffff' : U.mix(bg, '#ffffff', 0.55));
    const v = {
      primary: pal.primary, secondary: pal.secondary, text, bg, button: pal.button,
      'on-primary': U.contrast(pal.primary), 'on-secondary': U.contrast(pal.secondary), 'on-button': U.contrast(pal.button), 'on-text': bg,
      surface, tint: U.mix(pal.primary, bg, 0.88), muted: U.mix(text, bg, 0.45), line: U.mix(text, bg, 0.84),
      accent: U.mix(pal.primary, pal.secondary, 0.5), 'on-accent': U.contrast(U.mix(pal.primary, pal.secondary, 0.5)),
    };
    return Object.keys(v).map((k) => '--' + k + ':' + v[k]).join(';');
  };

  const SHADOWS = ['none', '0 1px 3px rgba(20,40,70,.18)', '0 6px 16px rgba(20,40,70,.18)', '0 14px 32px rgba(20,40,70,.26)'];
  R.shadow = (level) => SHADOWS[level] || SHADOWS[0];
  R.finish = function (finish, color) {
    const mix = (withColor, amount) => 'color-mix(in srgb,' + color + ',' + withColor + ' ' + amount + '%)';
    if (finish === 'pearl') return 'linear-gradient(145deg,' + mix('white', 26) + ',' + color + ' 58%,' + mix('#698aa9', 24) + ')';
    if (finish === 'glass') return 'linear-gradient(151deg,' + mix('white', 28) + ' 2%,' + color + ' 43%,' + mix('white', 18) + ' 45%,' + mix('#144261', 28) + ' 98%)';
    if (finish === 'metal') return 'linear-gradient(155deg,' + mix('#768ba7', 54) + ',' + color + ' 38%,' + mix('#15283c', 39) + ')';
    return color;
  };


  /* ---------- element rendering ---------- */
  /* ---- text auto-fit: the largest font size at which nothing of the component overflows or is truncated ---- */
  const fitCache = new Map();
  let fitHost = null;
  R.fitSize = function (el, def, ctx) {
    if (typeof document === 'undefined' || !document.body) return null;
    const props = Object.assign({}, el.props); delete props.fontSize; delete props.fit;
    const lang = (ctx && ctx.lang) || 'he';
    const key = [el.type, Math.round(el.w), Math.round(el.h), lang, JSON.stringify(props)].join('|');
    if (fitCache.has(key)) return fitCache.get(key);
    if (!fitHost || !fitHost.isConnected) {
      fitHost = document.createElement('div');
      fitHost.className = 'ads-screen'; fitHost.setAttribute('aria-hidden', 'true');
      fitHost.style.cssText = 'position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;overflow:visible;height:auto;contain:layout style';
      document.body.appendChild(fitHost);
    }
    const project = (ctx && ctx.project) || ADS.store.project;
    fitHost.style.cssText += ';' + R.paletteVars(project && project.brand ? project.brand.palette : null);
    const overflows = (root) => {
      const all = [root].concat(Array.from(root.querySelectorAll('*')));
      for (const n of all) {
        if (n instanceof SVGElement) continue;
        if (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1) return true;
      }
      return false;
    };
    const test = (fs) => {
      const probe = { id: el.id, type: el.type, x: 0, y: 0, w: el.w, h: el.h, rot: 0, hidden: false, locked: false, props: Object.assign({}, props, { fontSize: fs }), link: null, itemTargets: [] };
      fitHost.innerHTML = R.elementHTML(probe, { project, mode: 'static', lang });
      const c = fitHost.querySelector('.ads-c');
      return !c || !overflows(c);
    };
    let lo = 8, hi = Math.min(96, Math.max(14, Math.round(el.h * 1.6)));
    if (!test(lo)) { fitCache.set(key, lo); return lo; }
    while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (test(mid)) lo = mid; else hi = mid - 1; }
    fitHost.innerHTML = '';
    if (fitCache.size > 600) fitCache.clear();
    fitCache.set(key, lo);
    return lo;
  };

  /* colour tone of a single component: 'dark' / 'light' re-map the surface tokens so it reads well on a dark / light background */
  R.toneVars = function (tone, project) {
    const pal = (project && project.brand && project.brand.palette) || ADS.store.DEFAULT_PALETTE;
    if (tone === 'dark') {
      const bg = '#121a2b';
      return '--bg:' + bg + ';--surface:#1d2740;--text:#eef2fa;--muted:#9fb0cc;--line:#33415f;--tint:' + U.mix(pal.primary, bg, 0.78) + ';--on-text:' + bg + ';';
    }
    return '--bg:#ffffff;--surface:#ffffff;--text:#172b40;--muted:#5f7088;--line:#dfe6ef;--tint:' + U.mix(pal.primary, '#ffffff', 0.88) + ';--on-text:#ffffff;';
  };

  R.elementStyle = function (el, def, ctx) {
    const p = el.props, d = def.p;
    const fillRaw = p.fill !== undefined ? p.fill : d.fill;
    const fill = R.color(fillRaw);
    const tcRaw = p.color !== undefined ? p.color : d.color;
    const tc = tcRaw ? R.color(tcRaw) : R.autoText(fillRaw);
    const strokeRaw = p.stroke !== undefined ? p.stroke : d.stroke;
    const radius = p.radius !== undefined ? p.radius : d.radius;
    const sw = p.strokeW !== undefined ? p.strokeW : d.strokeW;
    const shadow = p.shadow !== undefined ? p.shadow : d.shadow || 0;
    let fs = p.fontSize !== undefined ? p.fontSize : d.fontSize || 14;
    if (p.fit === true) { const f = R.fitSize(el, def, ctx); if (f) fs = f; }
    const brand = ctx && ctx.project && ctx.project.brand;
    const font = p.font || (brand && brand.font !== 'sans' && brand.font) || d.font || 'sans';
    const align = p.align || d.align;
    const ft = R.autoText(fillRaw);
    let s = (p.tone === 'dark' || p.tone === 'light') ? R.toneVars(p.tone, ctx && ctx.project) : '';
    s += '--fill:' + (fill || 'transparent') + ';--ft:' + ft + ';--tc:' + tc + ';';
    if (def.acc) s += '--bgc:var(--surface);--ac:var(--fill);';
    if (p.finish && p.finish !== 'plain') s += '--finish:' + R.finish(p.finish, def.acc ? 'var(--surface)' : (fill || 'var(--surface)')) + ';';
    s += '--stroke:' + (strokeRaw ? R.color(strokeRaw) : 'transparent') + ';--sw:' + (strokeRaw ? (sw == null ? 1 : sw) : 0) + 'px;';
    let rad = radius == null ? 12 : radius;
    if ((p.radius === undefined || p.radius === d.radius) && brand && brand.corners && brand.corners !== 'soft' && rad < 100) rad = brand.corners === 'sharp' ? Math.round(rad * 0.3) : Math.min(28, Math.round(rad * 1.7 + 2));
    s += '--r:' + rad + 'px;--sh:' + SHADOWS[shadow] + ';font-size:' + fs + 'px;font-family:' + FONT_STACKS[font] + ';';
    if (p.bold === true || (p.bold === undefined && d.bold)) s += 'font-weight:700;';
    if (align) s += '--al:' + align + ';text-align:' + (align === 'start' ? 'start' : align === 'end' ? 'end' : 'center') + ';';
    return s;
  };

  R.inner = function (el, ctx) {
    const def = R.defs[el.type];
    if (!def) return '';
    const p = Object.assign({}, def.p, el.props);
    // resolve [he, ar] defaults that were never copied (older data)
    for (const k of ['text', 'text2', 'text3', 'items']) if (Array.isArray(p[k])) p[k] = ADS.i18n.pick(p[k], ctx.lang);
    try {
      return def.render(p, Object.assign({ w: el.w, h: el.h, el }, ctx));
    } catch (e) {
      console.error('[render]', el.type, e);
      return '<div class="c-err">!</div>';
    }
  };

  R.elementHTML = function (el, ctx) {
    const def = R.defs[el.type];
    if (!def) return '';
    const mode = ctx.mode;
    if (el.hidden && mode !== 'edit') return '';
    let st = 'left:' + el.x + 'px;top:' + el.y + 'px;width:' + el.w + 'px;height:' + el.h + 'px;';
    const op = el.props.opacity !== undefined ? el.props.opacity : (def.p.opacity !== undefined ? def.p.opacity : 1);
    if (op !== 1) st += 'opacity:' + op + ';';
    if (el.rot) st += 'transform:rotate(' + el.rot + 'deg);';
    let attrs = ' data-id="' + el.id + '" data-t="' + el.type + '" style="' + st + '"';
    if (el.hidden) attrs += ' data-hidden="1"';
    if (mode !== 'edit') {
      if (el.link) attrs += ' data-link="' + esc(el.link.type) + '"' + (el.link.target ? ' data-target="' + esc(el.link.target) + '"' : '');
      if (el.itemTargets && el.itemTargets.some(Boolean)) attrs += ' data-items="' + esc(JSON.stringify(el.itemTargets)) + '"';
    }
    return '<div class="ads-el' + (el.link ? ' has-link' : '') + '"' + attrs + '><div class="ads-c c-' + el.type + '" style="' + R.elementStyle(el, def, ctx) + '">' + R.inner(el, ctx) + '</div></div>';
  };

  R.screenStyle = function (screen, project) {
    return R.paletteVars(project.brand.palette) + ';background:' + R.finish(screen.finish, R.color(screen.bg || '@bg')) + ';color:var(--text)';
  };

  R.statusBarHTML = function (project) {
    if (!project.device.statusBar) return '';
    return '<div class="ads-status" aria-hidden="true"><span>9:41</span><span class="ads-status-r">' + '<i class="ads-reception"><b></b><b></b><b></b><b></b></i>' + ADS.icon('wifi', 14) + ADS.icon('battery', 16) + '</span></div><div class="ads-homebar" aria-hidden="true"></div>';
  };

  /* full screen content (inside the 390x844 surface) */
  R.screenHTML = function (screen, project, opts) {
    opts = opts || {};
    const ctx = { project, mode: opts.mode || 'edit', lang: project.lang };
    let h = '';
    for (const el of screen.elements) h += R.elementHTML(el, ctx);
    return h + R.statusBarHTML(project);
  };
})();
