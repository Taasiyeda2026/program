/* utils.js — generic helpers (ids, colors, escaping, files, SVG sanitising). No DOM state here. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = (ADS.util = {});

  U.uid = function (prefix) {
    const a = new Uint8Array(8);
    (window.crypto || window.msCrypto).getRandomValues(a);
    let s = '';
    for (const b of a) s += (b % 36).toString(36);
    return (prefix || '') + s;
  };

  U.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  };
  U.clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  U.num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  U.round = (n, p) => { const m = Math.pow(10, p || 0); return Math.round(n * m) / m; };
  U.clone = (o) => JSON.parse(JSON.stringify(o));

  U.debounce = function (fn, ms) {
    let t;
    const f = function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); };
    f.flush = function (...a) { clearTimeout(t); fn.apply(this, a); };
    f.cancel = () => clearTimeout(t);
    return f;
  };

  /* ---------- colors ---------- */
  const HEX = /^#[0-9a-f]{6}$/i;
  U.isHex = (c) => typeof c === 'string' && HEX.test(c);
  U.hexToRgb = function (h) {
    if (!U.isHex(h)) return [0, 0, 0];
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  };
  U.rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => U.clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  U.mix = function (a, b, t) {
    const x = U.hexToRgb(a), y = U.hexToRgb(b);
    return U.rgbToHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
  };
  U.luminance = function (h) {
    const c = U.hexToRgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  U.contrast = (h) => (U.luminance(h) > 0.42 ? '#14213a' : '#ffffff');

  /* ---------- files ---------- */
  U.download = function (name, data, mime) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  U.readAsDataURL = (file) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result); r.onerror = () => rej(r.error || new Error('read'));
    r.readAsDataURL(file);
  });
  U.readAsText = (file) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error || new Error('read'));
    r.readAsText(file);
  });
  U.safeName = (s) => String(s || 'project').replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'project';
  U.blobToDataURL = (blob) => U.readAsDataURL(blob);

  /* ---------- images: validate + normalise ---------- */
  const DATA_IMG = /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/;
  U.isDataImage = (s) => typeof s === 'string' && s.length < 12000000 && DATA_IMG.test(s);

  // magic-byte sniffing; we never trust the declared MIME type or file extension
  U.sniffImage = function (bytes) {
    const b = bytes;
    if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
    if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
    if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
    const head = new TextDecoder('utf-8').decode(b.slice(0, 600)).toLowerCase();
    if (head.includes('<svg')) return 'image/svg+xml';
    return null;
  };

  /* SVG sanitiser: allow-list of elements and attributes; rejects scripts, foreignObject,
     event handlers, external references and javascript: URLs. Returns clean markup or null. */
  const SVG_TAGS = new Set('svg g path rect circle ellipse line polyline polygon text tspan defs lineargradient radialgradient stop clippath mask pattern use title desc symbol image'.split(' '));
  const SVG_ATTR_OK = /^(id|class|d|x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|width|height|viewbox|preserveaspectratio|fill|fill-opacity|fill-rule|clip-rule|stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-dasharray|stroke-dashoffset|stroke-opacity|stroke-miterlimit|opacity|transform|points|offset|stop-color|stop-opacity|gradientunits|gradienttransform|patternunits|patterntransform|fx|fy|font-family|font-size|font-weight|text-anchor|dominant-baseline|letter-spacing|style|clip-path|mask|xmlns|version|direction|href|xlink:href|role|aria-label|aria-hidden)$/;
  U.sanitizeSVG = function (text) {
    if (typeof text !== 'string' || text.length > 4000000) return null;
    let doc;
    try { doc = new DOMParser().parseFromString(text, 'image/svg+xml'); } catch (e) { return null; }
    if (!doc || !doc.documentElement || doc.documentElement.localName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) return null;
    let bad = false;
    const walk = function (node) {
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === 8 || child.nodeType === 4) { node.removeChild(child); continue; } // comments, CDATA
        if (child.nodeType !== 1) continue;
        const name = child.localName.toLowerCase();
        if (!SVG_TAGS.has(name)) { node.removeChild(child); continue; }
        for (const at of Array.from(child.attributes)) {
          const an = at.name.toLowerCase(), av = at.value;
          let drop = !SVG_ATTR_OK.test(an) || /^on/.test(an);
          if (!drop && (an === 'href' || an === 'xlink:href')) drop = !/^#[\w-]+$/.test(av.trim()); // internal refs only (blocks external images/scripts)
          if (!drop && /(javascript:|data:|vbscript:|expression\(|@import|url\(\s*['"]?\s*(https?:|\/\/|data:))/i.test(av)) drop = true;
          if (drop) child.removeAttribute(at.name);
        }
        if (name === 'image') { node.removeChild(child); continue; } // nested bitmaps are not needed
        walk(child);
      }
    };
    const root = doc.documentElement;
    walk(root);
    if (bad) return null;
    root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    root.removeAttribute('width'); root.removeAttribute('height'); // sizing handled by the host element
    if (!root.getAttribute('viewBox')) root.setAttribute('viewBox', '0 0 100 100');
    return new XMLSerializer().serializeToString(root);
  };
  U.svgToDataURL = (svg) => 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));

  /* Normalise a user file into a safe data URL. PNG/JPEG/WebP are re-encoded through a canvas
     (drops metadata and any payload hidden in the file); SVG goes through the sanitiser. */
  U.processImageFile = async function (file, opts) {
    opts = opts || {};
    const max = opts.maxSide || 1600;
    if (!file) throw new Error('nofile');
    if (file.size > 10 * 1024 * 1024) throw new Error('toolarge');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = U.sniffImage(bytes);
    if (!mime) throw new Error('badtype');
    if (mime === 'image/svg+xml') {
      const clean = U.sanitizeSVG(new TextDecoder('utf-8').decode(bytes));
      if (!clean) throw new Error('badsvg');
      return { mime, data: U.svgToDataURL(clean), w: 0, h: 0, name: file.name };
    }
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('badimage')); i.src = url; });
      let w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) throw new Error('badimage');
      const k = Math.min(1, max / Math.max(w, h));
      const cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      c.getContext('2d').drawImage(img, 0, 0, cw, ch);
      const out = mime === 'image/png' ? 'image/png' : mime === 'image/webp' ? 'image/webp' : 'image/jpeg';
      const data = c.toDataURL(out, 0.88);
      return { mime: out, data, w: cw, h: ch, name: file.name };
    } finally { URL.revokeObjectURL(url); }
  };

  U.isMobile = () => window.matchMedia('(max-width: 900px)').matches;
})();
