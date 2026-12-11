/* prototype.js — clickable prototype: link editing, link analysis (broken links, unreachable screens),
   the screen-connection map, the interactive preview mode and the self-contained runtime used by the HTML export.
   The prototype only simulates the experience: nothing here talks to a server. */

/* ===== runtime: self-contained on purpose (it is serialised into the exported HTML file) ===== */
function adsRuntime(root, cfg) {
  var order = cfg.order, screens = cfg.screens, stack = [], cur = null, destroyed = false;
  function make(id) {
    var s = screens[id], d = document.createElement('div');
    d.className = 'ads-screen'; d.setAttribute('style', s.style); d.dir = cfg.dir || 'rtl'; d.setAttribute('data-sid', id);
    d.innerHTML = s.html;
    d.querySelectorAll('.ads-el[data-link],.ads-el[data-items]').forEach(function (n) { n.tabIndex = 0; n.setAttribute('role', 'button'); });
    d.querySelectorAll('.ads-el[data-items] [data-li]').forEach(function (n) { n.tabIndex = 0; n.setAttribute('role', 'button'); });
    return d;
  }
  function show(id) {
    if (!screens[id]) { if (cfg.onBroken) cfg.onBroken(id); return false; }
    var next = make(id), old = root.querySelector('.ads-screen');
    next.classList.add('enter'); root.appendChild(next);
    requestAnimationFrame(function () { requestAnimationFrame(function () { next.classList.remove('enter'); }); });
    if (old) { old.classList.add('leave'); old.style.pointerEvents = 'none'; setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, cfg.reduce ? 0 : 240); }
    cur = id; if (cfg.onChange) cfg.onChange(id);
    return true;
  }
  function go(id) { var prev = cur; if (show(id) && prev) stack.push(prev); }
  function back() { if (stack.length) { var id = stack.pop(); show(id); } }
  function resolve(type, target) {
    var i = order.indexOf(cur);
    if (type === 'screen') return target;
    if (type === 'next') return order[i + 1];
    if (type === 'prev') return order[i - 1];
    if (type === 'start') return cfg.start;
    return null;
  }
  function closeMenus(except) { root.querySelectorAll('.ddl.open').forEach(function (n) { if (n !== except) n.classList.remove('open'); }); }
  function behave(ctl, e) {
    var kind = ctl.getAttribute('data-i'), par = ctl.parentElement;
    if (kind === 'toggle') { var t = ctl.querySelector('.cbx') || ctl; t.classList.toggle('on'); }
    else if (kind === 'radio' || kind === 'tab') {
      Array.prototype.forEach.call(par.children, function (c) { if (c.getAttribute('data-i') === kind) c.classList.remove('on'); });
      ctl.classList.add('on');
    } else if (kind === 'rate') {
      var star = e.target.closest('[data-v]'); if (!star) return;
      var v = +star.getAttribute('data-v');
      ctl.querySelectorAll('[data-v]').forEach(function (s) { s.classList.toggle('on', +s.getAttribute('data-v') <= v); });
    } else if (kind === 'step') {
      var box = ctl.parentElement, num = box.querySelector('.num'); if (!num) return;
      var n = parseInt(num.textContent, 10) || 0; n = Math.max(0, n + (+ctl.getAttribute('data-d'))); num.textContent = n;
    } else if (kind === 'open') { closeMenus(ctl); ctl.classList.toggle('open'); }
    else if (kind === 'pick') { var dd = ctl.closest('.ddl'); if (dd) { var l = dd.querySelector('.dd-l'); if (l) l.textContent = ctl.textContent; dd.classList.remove('open'); } }
    else if (kind === 'peek') { var inp = ctl.parentElement.querySelector('input'); if (inp) inp.type = inp.type === 'password' ? 'text' : 'password'; }
  }
  function onClick(e) {
    if (destroyed) return;
    var t = e.target;
    if (!t.closest('.ddl')) closeMenus(null);
    var ctl = t.closest('[data-i]');
    if (ctl && root.contains(ctl) && ctl.getAttribute('data-i') !== 'slider') behave(ctl, e);
    var node = t.closest('.ads-el'); if (!node) return;
    var type = null, target = null, li = t.closest('[data-li]');
    if (li && node.contains(li) && node.getAttribute('data-items')) {
      try { var arr = JSON.parse(node.getAttribute('data-items')); var k = +li.getAttribute('data-li'); if (arr[k]) { type = 'screen'; target = arr[k]; } } catch (x) { /* ignore */ }
    }
    if (!type && node.getAttribute('data-link')) { type = node.getAttribute('data-link'); target = node.getAttribute('data-target'); }
    if (!type) return;
    e.preventDefault();
    if (type === 'back') back();
    else { var id = resolve(type, target); if (id) go(id); else if (cfg.onBroken) cfg.onBroken(target || type); }
  }
  function onKey(e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.ads-el[data-link],.ads-el[data-items],.ads-el [data-li]') && e.target.tagName !== 'INPUT') { e.preventDefault(); e.target.click(); }
  }
  /* slider drag */
  var sl = null;
  function setSlider(e) {
    var track = sl.querySelector('.slt'); if (!track) return;
    var r = track.getBoundingClientRect(), k = r.width / track.offsetWidth || 1;
    var rtl = getComputedStyle(track).direction === 'rtl';
    var f = rtl ? (r.right - e.clientX) / r.width : (e.clientX - r.left) / r.width;
    f = Math.max(0, Math.min(1, f));
    sl.style.setProperty('--v', Math.round(f * 100) + '%');
    var o = sl.querySelector('.slv'); if (o) o.textContent = Math.round(f * 100);
  }
  function down(e) { var s = e.target.closest('[data-i="slider"]'); if (!s) return; sl = s; try { s.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } setSlider(e); }
  function move(e) { if (sl) setSlider(e); }
  function up() { sl = null; }
  root.addEventListener('click', onClick); root.addEventListener('keydown', onKey);
  root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  root.innerHTML = '';
  show(cfg.from || cfg.start);
  return {
    go: function (id) { stack.length = 0; show(id); },
    restart: function () { stack.length = 0; show(cfg.start); },
    back: back,
    current: function () { return cur; },
    destroy: function () { destroyed = true; root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); root.innerHTML = ''; },
  };
}

(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry;
  const S = () => ADS.store, t = (k, v) => ADS.i18n.t(k, v), esc = U.esc;
  const P = (ADS.proto = { runtime: adsRuntime, runtimeSource: adsRuntime.toString() });

  /* ---------- link editing ---------- */
  P.setLink = function (elId, key, value) {
    const hit = S().findEl(elId); if (!hit) return;
    S().change('link', () => {
      const e = hit.el;
      if (key === 'type') {
        if (value === 'none') e.link = null;
        else if (value === 'screen') { const keep = e.link && e.link.target; e.link = { type: 'screen', target: keep || '' }; }
        else e.link = { type: value };
      } else if (key === 'target') { e.link = { type: 'screen', target: value }; }
    }, { scope: 'elements' });
  };
  P.setItemTarget = function (elId, i, sid) {
    const hit = S().findEl(elId); if (!hit) return;
    S().change('item link', () => { const a = hit.el.itemTargets = hit.el.itemTargets || []; while (a.length <= i) a.push(''); a[i] = sid || ''; }, { scope: 'elements' });
  };

  /* ---------- analysis ---------- */
  P.analyze = function (project) {
    project = project || S().project;
    const ids = project.screens.map((s) => s.id), idSet = new Set(ids);
    const links = [], hotspots = [];
    project.screens.forEach((s, si) => {
      s.elements.forEach((e) => {
        if (e.hidden) return;
        const def = R.get(e.type), nm = e.name || (def ? def.name[ADS.i18n.lang] : e.type);
        const add = (kind, target, item) => {
          let to = null, broken = false;
          if (kind === 'screen') { to = target; broken = !target || !idSet.has(target); }
          else if (kind === 'next') { to = ids[si + 1]; broken = !to; }
          else if (kind === 'prev') { to = ids[si - 1]; broken = !to; }
          else if (kind === 'start') { to = project.startScreenId; broken = !idSet.has(to); }
          links.push({ from: s.id, el: e.id, name: nm, kind, to: to || null, broken, item });
        };
        if (e.link && e.link.type !== 'none') add(e.link.type, e.link.target);
        (e.itemTargets || []).forEach((tg, i) => { if (tg) add('screen', tg, i); });
        if (e.type === 'nav-hotspot' && !e.link && !(e.itemTargets || []).some(Boolean)) hotspots.push({ from: s.id, el: e.id, name: nm });
      });
    });
    // reachability from the start screen
    const reach = new Set([project.startScreenId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const l of links) if (!l.broken && l.to && reach.has(l.from) && !reach.has(l.to)) { reach.add(l.to); changed = true; }
    }
    return { links, broken: links.filter((l) => l.broken), hotspots, unreachable: ids.filter((id) => !reach.has(id)), reach };
  };
  P.brokenCount = (screen) => { const a = P.analyze(); return a.broken.filter((l) => l.from === screen.id).length; };

  /* ---------- connection map ---------- */
  P.openMap = function () {
    const st = S(), p = st.project, a = P.analyze(p);
    const scrName = (id) => (p.screens.find((s) => s.id === id) || {}).name || '?';
    let h = '<div class="ui-map-wrap"><div class="ui-map" id="linkMap"><svg class="ui-map-svg" id="mapSvg" aria-hidden="true"></svg><div class="ui-map-row">';
    p.screens.forEach((s, i) => {
      h += '<button type="button" class="ui-map-node' + (s.id === p.startScreenId ? ' start' : '') + (a.reach.has(s.id) ? '' : ' unreach') + '" data-node="' + s.id + '"><span class="ui-map-thumb" data-thumb="' + s.id + '"></span><span class="ui-map-name">' + (i + 1) + '. ' + esc(s.name) + '</span>' + (s.id === p.startScreenId ? '<span class="ui-map-flag">★ ' + t('screen.start') + '</span>' : '') + '</button>';
    });
    h += '</div></div></div>';
    h += '<div class="ui-map-sum"><span class="ui-pill ok">' + t('links.total', { n: a.links.length }) + '</span><span class="ui-pill ' + (a.broken.length ? 'err' : 'ok') + '">' + t('links.brokencount', { n: a.broken.length }) + '</span><span class="ui-pill ' + (a.unreachable.length ? 'warn' : 'ok') + '">' + t('links.unreachable', { n: a.unreachable.length }) + '</span></div>';
    if (a.broken.length) h += '<h4 class="ui-h4">' + t('links.broken') + '</h4><ul class="ui-issues">' + a.broken.map((l) => '<li><span>' + esc(scrName(l.from)) + ' › <b>' + esc(l.name) + '</b> — ' + esc(t('link.' + l.kind)) + (l.kind === 'screen' ? ' (' + t('link.missing') + ')' : '') + '</span><button type="button" class="ui-btn sm" data-goto="' + l.el + '" data-scr="' + l.from + '">' + t('links.goto') + '</button></li>').join('') + '</ul>';
    if (a.hotspots.length) h += '<h4 class="ui-h4">' + t('links.emptyhs') + '</h4><ul class="ui-issues">' + a.hotspots.map((l) => '<li><span>' + esc(scrName(l.from)) + ' › <b>' + esc(l.name) + '</b></span><button type="button" class="ui-btn sm" data-goto="' + l.el + '" data-scr="' + l.from + '">' + t('links.goto') + '</button></li>').join('') + '</ul>';
    if (a.unreachable.length) h += '<h4 class="ui-h4">' + t('links.unreach') + '</h4><ul class="ui-issues">' + a.unreachable.map((id) => '<li><span>' + esc(scrName(id)) + '</span></li>').join('') + '</ul>';
    if (!a.broken.length && !a.unreachable.length && !a.hotspots.length) h += '<p class="ui-ok-note">' + ADS.icon('check-circle', 18) + t('links.allok') + '</p>';
    const m = ADS.modal.open({
      title: t('links.title'), size: 'xl', body: h,
      onMount(root) {
        root.querySelectorAll('[data-thumb]').forEach((box) => {
          const s = p.screens.find((x) => x.id === box.dataset.thumb); const k = 64 / 390;
          box.style.width = '64px'; box.style.height = Math.round(844 * k) + 'px';
          box.innerHTML = '<span class="ads-screen" style="' + R.screenStyle(s, p) + ';transform:scale(' + k + ');transform-origin:0 0;direction:rtl">' + R.screenHTML(s, p, { mode: 'static' }) + '</span>';
        });
        drawEdges(root, a);
        root.querySelectorAll('[data-node]').forEach((b) => b.addEventListener('click', () => { st.setActive(b.dataset.node); m.close(); }));
        root.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => { st.setActive(b.dataset.scr); st.select([b.dataset.goto]); m.close(); ADS.app.setMode('edit'); }));
      },
    });
  };

  function drawEdges(root, a) {
    const map = root.querySelector('#linkMap'), svg = root.querySelector('#mapSvg');
    const mr = map.getBoundingClientRect();
    const pos = {};
    root.querySelectorAll('[data-node]').forEach((n) => { const r = n.getBoundingClientRect(); pos[n.dataset.node] = { x: r.left - mr.left + r.width / 2, top: r.top - mr.top, bottom: r.bottom - mr.top }; });
    svg.setAttribute('width', mr.width); svg.setAttribute('height', mr.height);
    const groups = {};
    a.links.filter((l) => !l.broken && l.to && l.to !== l.from).forEach((l) => { const k = l.from + '>' + l.to; (groups[k] = groups[k] || []).push(l); });
    let out = '<defs><marker id="mk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2f5bd6"/></marker></defs>';
    const idxOf = {}; Object.keys(pos).forEach((id, i) => { idxOf[id] = i; });
    Object.keys(groups).forEach((k, n) => {
      const [f, to] = k.split('>'), A = pos[f], B = pos[to]; if (!A || !B) return;
      const forward = idxOf[f] < idxOf[to]; // in RTL layout "forward" goes leftwards; we only need above/below separation
      const up = n % 2 === 0;
      const y0 = up ? A.top : A.bottom, y1 = up ? B.top : B.bottom, dy = (up ? -1 : 1) * (28 + Math.abs(A.x - B.x) / 5);
      const d = 'M' + A.x + ' ' + y0 + ' C' + A.x + ' ' + (y0 + dy) + ' ' + B.x + ' ' + (y1 + dy) + ' ' + B.x + ' ' + y1;
      out += '<path d="' + d + '" fill="none" stroke="#2f5bd6" stroke-width="2" marker-end="url(#mk)" opacity=".85"/>';
      const mx = (A.x + B.x) / 2, my = (y0 + y1) / 2 + dy * 0.75;
      if (groups[k].length > 1) out += '<g><circle cx="' + mx + '" cy="' + my + '" r="10" fill="#fff" stroke="#2f5bd6"/><text x="' + mx + '" y="' + (my + 4) + '" text-anchor="middle" font-size="11" fill="#2f5bd6" font-weight="700">' + groups[k].length + '</text></g>';
    });
    svg.innerHTML = out;
  }

  /* ---------- exported pieces: screens payload for runtime ---------- */
  P.runtimeConfig = function (project, opts) {
    opts = opts || {};
    const cfg = { order: project.screens.map((s) => s.id), start: project.startScreenId, from: opts.from || null, dir: ADS.i18n.langs[project.lang].dir, screens: {} };
    project.screens.forEach((s) => { cfg.screens[s.id] = { style: R.screenStyle(s, project), html: R.screenHTML(s, project, { mode: 'preview' }), name: s.name }; });
    return cfg;
  };

  P.playerCSS = `
.player-theme.player-theme { background: #d9e6f3; color: #112b43; }
.player-theme .player-bar {
  display: flex; align-items: center; gap: 9px; flex-wrap: wrap; flex: none; min-width: 0;
  min-height: 56px; height: auto; padding: 8px clamp(9px, 2vw, 25px); box-sizing: border-box;
  background: linear-gradient(164deg,#304c62,#142a3e 55%,#0d1d2d);
  border-bottom: 1px solid #a9c7df; box-shadow: 0 3px 9px #142d5570;
  color: #f2f8ff;
}
.player-theme .player-bar button {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 36px;
  border-radius: 11px; padding: 6px 10px; color: #fff; border: 1px solid #99b6cc75;
  background: linear-gradient(155deg,#567087,#243e54 47%,#13263a);
  box-shadow: inset 0 1px 1px #c9ebff73,0 3px 5px #0a152468;
  cursor: pointer;
}
.player-theme .player-bar button:hover { filter: brightness(1.17); }
.player-theme .player-bar button[aria-pressed=true] {
  background: linear-gradient(155deg,#86dce9,#2585a2 53%,#145675);
  border-color: #95eaff;
}
.player-theme .player-bar button:focus-visible { outline: 2px solid #a4f3ff; outline-offset: 2px; }
.player-theme .player-title { color: #fff; font-size: 17px; overflow-wrap: anywhere; }
.player-theme .player-current { margin-inline-start: auto; color: #d2e8f8; }
.player-theme .player-stage {
  background: radial-gradient(ellipse 84% 74% at 44% 21%,#f8fdffd9,transparent 74%),
    linear-gradient(138deg,#abc5da 10%,#f8fcff 37%,#bbd6ea 52%,#e6f4fa 71%,#9bbbd4 98%);
}
.player-theme .player-device {
  background: linear-gradient(165deg,#ffffffe1,transparent 16%,transparent 84%,#fff8),
    linear-gradient(110deg,#172230,#c6d1e0 3%,#243246 5%,#0b1522 90%,#b9ccdf 95%,#536578 98%,#172230);
  box-shadow: inset 0 0 0 2px #c8d9ea,inset 0 0 0 4px #586b81,inset 0 0 0 7px #a3b6c8,
    inset 0 0 0 10px #172635,0 21px 45px #19446d6e,0 5px 11px #12345173;
}
.player-theme .player-island {
  background: radial-gradient(circle at 85% 50%, #1a698b 0 2%, #0c2c43 3% 6%, transparent 8%),#040609;
  box-shadow: inset 0 -1px 1px #fff3;
}
@media(max-width:500px) {
  .player-theme .player-bar { gap: 5px; }
  .player-theme .player-title { font-size: 14px; }
  .player-theme .player-current { margin-inline-start: 0; flex-basis: 100%; font-size: 12px; }
  .player-theme .player-bar button { padding: 4px 6px; font-size: 12px; }
}
`;
  const playerStyle = document.createElement('style');
  playerStyle.textContent = P.playerCSS;
  document.head.appendChild(playerStyle);

  /* ---------- live preview mode ---------- */
  let pv = null;
  P.openPreview = function (opts) {
    opts = opts || {};
    P.closePreview();
    const st = S(), p = st.project, layer = document.getElementById('previewLayer');
    const a = P.analyze(p);
    const editor = document.getElementById('app');
    const previousFocus = document.activeElement;
    const editorInert = editor.inert;
    editor.inert = true;
    layer.hidden = false;
    layer.classList.add('player-theme');
    layer.setAttribute('aria-labelledby', 'pvTitle');
    layer.innerHTML = '<div class="pv-bar player-bar"><strong class="player-title" id="pvTitle">' + esc(p.brand.name || p.name) + '</strong>' +
      '<button type="button" class="tb-btn text" id="pvBack">' + ADS.icon('arrow-right', 18) + t('pv.back') + '</button>' +
      '<button type="button" class="tb-btn" id="pvRestart" title="' + esc(t('pv.restart')) + '" aria-label="' + esc(t('pv.restart')) + '">' + ADS.icon('refresh', 18) + '</button>' +
      '<button type="button" class="tb-btn toggle" id="pvHs" aria-pressed="false">' + ADS.icon('target', 18) + t('pv.hotspots') + '</button>' +
      '<span class="pv-where player-current" id="pvWhere" aria-live="polite"></span></div>' +
      '<div class="pv-stage player-stage" id="pvStage"><div class="pv-fit" id="pvFit"><div class="pv-device player-device" id="pvDevice"><div class="pv-screen">' +
      '<div class="pv-root" id="pvRoot" style="position:absolute;inset:0"></div><div class="island player-island"></div></div></div></div></div>';
    const root = layer.querySelector('#pvRoot'), where = layer.querySelector('#pvWhere');
    const cfg = P.runtimeConfig(p, { from: opts.from });
    cfg.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cfg.onChange = (id) => { where.textContent = (cfg.screens[id] || {}).name || ''; };
    cfg.onBroken = () => ADS.toast(t('pv.broken'));
    const rt = adsRuntime(root, cfg);
    const key = (event) => {
      if (document.querySelector('#modalRoot .ui-modal-wrap')) return;
      if (event.key === 'Escape') {
        event.stopPropagation();
        ADS.app.setMode('edit');
      } else if (event.key === 'Tab') {
        const controls = Array.from(layer.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')).filter((node) => node.offsetParent);
        const boundary = event.shiftKey ? controls[0] : controls.at(-1);
        if (document.activeElement === boundary) {
          event.preventDefault();
          (event.shiftKey ? controls.at(-1) : controls[0])?.focus();
        }
      }
    };
    pv = { rt, layer, key, editor, editorInert, previousFocus };
    document.addEventListener('keydown', pv.key, true);
    layer.querySelector('#pvBack').addEventListener('click', () => ADS.app.setMode('edit'));
    layer.querySelector('#pvRestart').addEventListener('click', () => rt.restart());
    const hs = layer.querySelector('#pvHs');
    hs.addEventListener('click', () => { const on = hs.getAttribute('aria-pressed') !== 'true'; hs.setAttribute('aria-pressed', on); root.classList.toggle('show-hs', on); });
    const fit = () => {
      const stg = layer.querySelector('#pvStage'), box = layer.querySelector('#pvFit'), dev = layer.querySelector('#pvDevice');
      const k = Math.min((stg.clientWidth - 24) / 418, (stg.clientHeight - 24) / 872, 1.3);
      dev.style.transform = 'scale(' + k + ')'; box.style.width = 418 * k + 'px'; box.style.height = 872 * k + 'px';
    };
    fit(); window.addEventListener('resize', fit); pv.fit = fit;
    if (a.broken.length) ADS.toast(t('pv.brokenwarn', { n: a.broken.length }), 4500);
    layer.querySelector('#pvBack').focus();
  };
  P.closePreview = function () {
    if (!pv) return;
    document.removeEventListener('keydown', pv.key, true); window.removeEventListener('resize', pv.fit);
    pv.rt.destroy(); pv.layer.hidden = true; pv.layer.innerHTML = '';
    pv.editor.inert = pv.editorInert;
    if (pv.previousFocus?.isConnected) pv.previousFocus.focus({ preventScroll: true });
    pv = null;
  };
  P.isPreviewing = () => !!pv;
})();
