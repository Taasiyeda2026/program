/* export.js — PNG (one screen / all screens as ZIP / overview sheet), standalone HTML prototype, project JSON, poster pack.
   PNG rendering draws the very same screen markup + CSS the editor uses (SVG foreignObject → canvas), so the export matches the editor.
   Limitation: Safari/WebKit may refuse to rasterise foreignObject content; use the HTML prototype or JSON there. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry;
  const t = (k, v) => ADS.i18n.t(k, v);
  const W = 390, H = 844;

  /* ---------- screen → well-formed XHTML (foreignObject needs XML) ---------- */
  function screenXHTML(project, screen) {
    const d = document.createElement('div');
    d.innerHTML = '<div class="ads-screen" style="' + R.screenStyle(screen, project).replace(/"/g, '&quot;') + ';direction:' + ADS.i18n.langs[project.lang].dir + '">' + R.screenHTML(screen, project, { mode: 'static' }) + '</div>';
    d.firstChild.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    return new XMLSerializer().serializeToString(d.firstChild);
  }
  function screenSVG(project, screen, w, h) {
    const css = ADS.elementCSS.replace(/\]\]>/g, ']]]]><![CDATA[>');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + (w || W) + '" height="' + (h || H) + '" viewBox="0 0 ' + W + ' ' + H + '"><style><![CDATA[' + css + ']]></style><foreignObject x="0" y="0" width="' + W + '" height="' + H + '">' + screenXHTML(project, screen) + '</foreignObject></svg>';
  }
  function loadImage(src) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('render')); i.src = src; });
  }
  async function screenCanvas(project, screen, scale) {
    const svg = screenSVG(project, screen, W, H);
    const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
    const c = document.createElement('canvas'); c.width = Math.round(W * scale); c.height = Math.round(H * scale);
    const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  const toBlob = (c) => new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/png'));

  /* ---------- minimal ZIP writer (store, no compression) ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function zip(files) { // files: [{name, data:Uint8Array}]
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    files.forEach((f) => {
      const nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, time, true); lh.setUint16(12, date, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
      parts.push(lh.buffer, nm, f.data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, time, true); ch.setUint16(14, date, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
      central.push(ch.buffer, nm);
      off += 30 + nm.length + sz;
    });
    let csz = 0; central.forEach((p) => { csz += p.byteLength !== undefined ? p.byteLength : p.length; });
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csz, true); end.setUint32(16, off, true);
    return new Blob([].concat(parts, central, [end.buffer]), { type: 'application/zip' });
  }

  /* ---------- overview sheet: all screens on one image ---------- */
  async function overviewCanvas(project, scale) {
    const n = project.screens.length, gap = 36, label = 44, pad = 40, head = 84;
    const maxW = 8000, sc = Math.min(scale, (maxW - pad * 2 - gap * (n - 1)) / (n * W));
    const w = Math.round((pad * 2 + n * W + (n - 1) * gap) * sc), h = Math.round((head + pad + H + label + pad) * sc);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#f6f8fc'); grd.addColorStop(1, '#e9eef7');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const rtl = ADS.i18n.langs[project.lang].dir === 'rtl';
    g.textBaseline = 'middle';
    g.font = '700 ' + 28 * sc + 'px Arial, "Noto Sans Hebrew", sans-serif'; g.fillStyle = '#14325c';
    g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = rtl ? 'right' : 'left';
    const title = project.brand.name || project.name;
    g.fillText(title, (rtl ? w - pad * sc : pad * sc), 42 * sc);
    if (project.brand.slogan) { g.font = '400 ' + 16 * sc + 'px Arial, "Noto Sans Hebrew", sans-serif'; g.fillStyle = '#5b6b82'; g.fillText(project.brand.slogan, rtl ? w - pad * sc : pad * sc, 70 * sc); }
    const imgs = await Promise.all(project.screens.map((s) => screenCanvas(project, s, sc)));
    imgs.forEach((im, i) => {
      const idx = rtl ? n - 1 - i : i, x = (pad + idx * (W + gap)) * sc, y = (head + pad) * sc, r = 30 * sc;
      g.save(); g.shadowColor = 'rgba(20,50,92,.22)'; g.shadowBlur = 26 * sc; g.shadowOffsetY = 10 * sc;
      g.beginPath(); g.roundRect ? g.roundRect(x, y, W * sc, H * sc, r) : g.rect(x, y, W * sc, H * sc); g.fillStyle = '#fff'; g.fill(); g.restore();
      g.save(); g.beginPath(); g.roundRect ? g.roundRect(x, y, W * sc, H * sc, r) : g.rect(x, y, W * sc, H * sc); g.clip(); g.drawImage(im, x, y); g.restore();
      g.font = '600 ' + 16 * sc + 'px Arial, "Noto Sans Hebrew", sans-serif'; g.fillStyle = '#14325c'; g.textAlign = 'center'; g.direction = rtl ? 'rtl' : 'ltr';
      const s = project.screens[i];
      g.fillText((i + 1) + '. ' + s.name + (s.id === project.startScreenId ? '  ★' : ''), x + (W * sc) / 2, y + H * sc + 26 * sc);
    });
    return c;
  }

  /* ---------- standalone interactive HTML prototype ---------- */
  const PLAYER_CSS = 'html,body{margin:0;height:100%}body{background:radial-gradient(circle at 50% 0,#1d3f6e,#0c1a2e 70%);color:#fff;font-family:Arial,"Noto Sans Hebrew","Noto Sans Arabic",sans-serif;display:flex;flex-direction:column;overflow:hidden}' +
    '.bar{flex:none;display:flex;align-items:center;gap:10px;padding:8px 14px;background:rgba(0,0,0,.28);min-height:48px}.bar b{font-size:15px}.bar .note{flex:1;font-size:12px;opacity:.85;text-align:center}' +
    '.bar button{font:inherit;color:#fff;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.3);border-radius:10px;padding:6px 12px;cursor:pointer}.bar button:hover,.bar button[aria-pressed=true]{background:rgba(255,255,255,.25)}' +
    '.stage{flex:1;min-height:0;display:grid;place-items:center;overflow:hidden;padding:10px}.fit{position:relative}' +
    '.dev{position:absolute;left:0;top:0;transform-origin:0 0;width:418px;height:872px;padding:14px;border-radius:60px;background:linear-gradient(145deg,#323a45,#11151b);box-shadow:0 30px 70px rgba(0,0,0,.5);box-sizing:border-box}' +
    '.scr{position:relative;width:390px;height:844px;border-radius:46px;overflow:hidden;background:#fff}.scr .ads-screen{transition:transform .22s ease,opacity .22s ease}.scr .ads-screen.leave{transform:translateX(-30px);opacity:0}.scr .ads-screen.enter{transform:translateX(30px);opacity:0}' +
    '.island{position:absolute;top:26px;left:50%;width:114px;height:32px;margin-left:-57px;border-radius:20px;background:#04060a;z-index:5;pointer-events:none}' +
    '.root{position:absolute;inset:0}.root .ads-el[data-link],.root .ads-el[data-items]{cursor:pointer}.root.show-hs .ads-el[data-link],.root.show-hs .ads-el[data-items]{outline:2px dashed rgba(0,184,217,.9);outline-offset:-2px;background-image:linear-gradient(rgba(0,184,217,.16),rgba(0,184,217,.16))}' +
    '@media (prefers-reduced-motion:reduce){.scr .ads-screen{transition:none}}';

  function htmlPrototype(project) {
    const cfg = ADS.proto.runtimeConfig(project);
    const lang = project.lang, dir = ADS.i18n.langs[lang].dir;
    const tt = (k) => ADS.i18n.t(k, null, lang);
    const json = JSON.stringify(cfg).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    const title = U.esc(project.brand.name || project.name);
    return '<!doctype html>\n<html lang="' + lang + '" dir="' + dir + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title>' +
      '<style>' + ADS.elementCSS + '\n' + PLAYER_CSS + '</style></head><body>' +
      '<div class="bar"><b>' + title + '</b><button id="rs" type="button">' + U.esc(tt('pv.restart')) + '</button><button id="hs" type="button" aria-pressed="false">' + U.esc(tt('pv.hotspots')) + '</button><span class="note">' + U.esc(tt('pv.note')) + '</span></div>' +
      '<div class="stage" id="stg"><div class="fit" id="fit"><div class="dev" id="dev"><div class="scr"><div class="root" id="root"></div><div class="island"></div></div></div></div></div>' +
      '<script>\n' + ADS.proto.runtimeSource + '\n' +
      '(function(){var cfg=' + json + ';cfg.reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;' +
      'var rt=adsRuntime(document.getElementById("root"),cfg);' +
      'document.getElementById("rs").onclick=function(){rt.restart()};' +
      'var hs=document.getElementById("hs");hs.onclick=function(){var on=hs.getAttribute("aria-pressed")!=="true";hs.setAttribute("aria-pressed",on);document.getElementById("root").classList.toggle("show-hs",on)};' +
      'function fit(){var s=document.getElementById("stg"),k=Math.min((s.clientWidth-20)/418,(s.clientHeight-20)/872,1.3);var d=document.getElementById("dev"),f=document.getElementById("fit");d.style.transform="scale("+k+")";f.style.width=418*k+"px";f.style.height=872*k+"px"}' +
      'addEventListener("resize",fit);fit();window.__adsPrototype={go:rt.go,restart:rt.restart,current:rt.current};})();\n</scr' + 'ipt></body></html>';
  }

  /* ---------- public API ---------- */
  const X = (ADS.exporter = {
    screenSVG, screenCanvas, overviewCanvas, htmlPrototype, zip,
    async screenPNG(project, screen, scale) { return toBlob(await screenCanvas(project, screen, scale || 2)); },
    async overviewPNG(project, scale) { return toBlob(await overviewCanvas(project, scale || 1.5)); },
    async allPNGZip(project, scale) {
      const files = [];
      for (let i = 0; i < project.screens.length; i++) {
        const b = await X.screenPNG(project, project.screens[i], scale || 2);
        files.push({ name: String(i + 1).padStart(2, '0') + '-' + U.safeName(project.screens[i].name) + '.png', data: new Uint8Array(await b.arrayBuffer()) });
      }
      return zip(files);
    },
    /* for the research poster: images + the prototype structure as plain JSON-able data */
    async posterPack(project, opts) {
      opts = opts || {}; const scale = opts.scale || 1;
      const dataUrl = (b) => U.readAsDataURL(b);
      const screens = [];
      for (const s of project.screens) screens.push({ id: s.id, name: s.name, png: await dataUrl(await X.screenPNG(project, s, scale)) });
      return { overview: await dataUrl(await X.overviewPNG(project, scale)), screens };
    },
    fail(e) {
      ADS.toast(t('export.fail'), 5000); console.error('[export]', e);
    },
    async run(kind) {
      const st = ADS.store, p = st.project, base = U.safeName(p.name);
      try {
        if (kind === 'png') { const s = st.screen(); U.download(base + '-' + U.safeName(s.name) + '.png', await X.screenPNG(p, s, 2)); }
        else if (kind === 'zip') { ADS.toast(t('export.working')); U.download(base + '-screens.zip', await X.allPNGZip(p, 2)); }
        else if (kind === 'overview') { ADS.toast(t('export.working')); U.download(base + '-overview.png', await X.overviewPNG(p, 1.5)); }
        else if (kind === 'html') U.download(base + '-prototype.html', htmlPrototype(p), 'text/html');
        else if (kind === 'json') ADS.storage.exportCurrent();
        ADS.toast(t('export.done'));
      } catch (e) { X.fail(e); }
    },
  });
})();
