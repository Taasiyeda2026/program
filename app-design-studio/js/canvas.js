/* canvas.js — the work surface: phone frames, element rendering (incremental), zoom, selection overlay, guides.
   Pointer interaction (drag / resize / marquee) lives in drag-resize.js. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, S = () => ADS.store, R = ADS.registry, esc = U.esc;
  const SW = 390, SH = 844, BEZEL = 14, GAP = 72, TITLE_H = 34;

  const ui = (ADS.ui = { zoom: 0.8, multi: false, mode: 'edit', showHotspots: false, minZoom: 0.2, maxZoom: 2.5 });
  const C = (ADS.canvas = { SW, SH, BEZEL, frames: new Map() });
  let area, stage, board, inner, tpl;
  let autoFit = true, viewport, resizeFrame = 0;

  const frameW = () => SW + BEZEL * 2;
  const frameH = () => SH + BEZEL * 2;

  C.init = function (areaEl) {
    area = areaEl;
    stage = area.parentElement;
    board = document.createElement('div'); board.className = 'cv-board'; board.id = 'board';
    inner = document.createElement('div'); inner.className = 'board-inner'; inner.id = 'boardInner';
    board.appendChild(inner); area.appendChild(board);
    tpl = document.createElement('template');
    const st = S();
    st.on('project', () => {
      // The overview is for the current project. Open the new project's start screen at editing size.
      ui.multi = false;
      autoFit = true;
      C.rebuild();
    });
    st.on('change', (e) => {
      if (e.loaded) return; // The project event already rebuilt the canvas.
      if (e.scope === 'all' || e.scope === 'screens' || e.scope === 'meta') C.rebuild();
      else { C.refresh(); updateAllOverlays(); }
    });
    st.on('live', (e) => C.live(e));
    st.on('selection', updateAllOverlays); st.on('focus', updateAllOverlays);
    st.on('active', () => {
      if (!ui.multi && !C.frames.has(st.activeId)) C.rebuild();
      else { updateActive(); updateAllOverlays(); if (ui.multi) C.reveal(); }
    });
    // Measure the stage outside the scroll container so its size cannot feed back through its scrollbars.
    // Coalesce observations into one layout per frame and keep manual zoom within the current layout.
    const band = () => (innerWidth <= 900 ? 0 : innerWidth <= 1100 ? 1 : 2) + (innerHeight < innerWidth ? 'l' : 'p');
    let lastBand = band();
    new ResizeObserver(() => {
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        const next = measureStage();
        if (!S().project || !next.width || !next.height) return;
        const currentBand = band();
        const layoutChanged = currentBand !== lastBand;
        lastBand = currentBand;
        if (!layoutChanged && viewport && next.width === viewport.width && next.height === viewport.height && next.shift === viewport.shift) return;
        if (autoFit || layoutChanged) C.fit(next);
        else resizeAtCurrentZoom(next);
      });
    }).observe(stage, { box: 'border-box' });
    area.addEventListener('wheel', (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      C.setZoom(ui.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), { clientX: e.clientX, clientY: e.clientY });
    }, { passive: false });
    // pinch zoom (touch)
    const pts = new Map(); let pinch0 = null;
    area.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { pts.set(e.pointerId, e); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: ui.zoom }; ADS.interact && ADS.interact.cancel(); } } });
    area.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' && pts.has(e.pointerId)) { pts.set(e.pointerId, e); if (pts.size === 2 && pinch0) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); C.setZoom(pinch0.z * d / pinch0.d, { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }); } } });
    const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = null; };
    area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);
  };

  /* ---------- zoom / layout ---------- */
  C.setZoom = function (z, anchor) {
    autoFit = false;
    z = U.clamp(z, ui.minZoom, ui.maxZoom);
    if (Math.abs(z - ui.zoom) < 0.001) return;
    let ax, ay, before;
    if (anchor && area) { const r = area.getBoundingClientRect(); ax = anchor.clientX - r.left; ay = anchor.clientY - r.top; before = { x: (area.scrollLeft + ax) / ui.zoom, y: (area.scrollTop + ay) / ui.zoom }; }
    ui.zoom = z;
    updateBoardSize();
    if (before) { area.scrollLeft = before.x * z - ax; area.scrollTop = before.y * z - ay; }
    S().emit('ui', 'zoom');
  };
  C.zoomBy = (f) => { const r = area.getBoundingClientRect(); C.setZoom(ui.zoom * f, { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); };
  function measureStage() {
    return {
      width: stage.clientWidth, height: stage.clientHeight,
      shift: U.clamp((innerWidth - 1250) * 32 / 116, 0, 32)
    };
  }

  function boardSize() {
    const n = C.frames.size || 1;
    return { width: n * frameW() + (n - 1) * GAP + 24, height: frameH() + (ui.multi ? TITLE_H : 0) + 24 };
  }

  C.fit = function (next = measureStage()) {
    autoFit = true;
    if (!next.width || !next.height) return;
    const size = boardSize();
    const zoom = U.clamp(Math.min(next.width / size.width, next.height / size.height), ui.minZoom, 1.2);
    const changed = zoom !== ui.zoom;
    ui.zoom = zoom;
    updateBoardSize(next, size);
    C.reveal();
    if (changed) S().emit('ui', 'zoom');
  };
  C.setMulti = function (v) { ui.multi = !!v; autoFit = true; C.rebuild(); S().emit('ui', 'multi'); };

  function updateBoardSize(next = measureStage(), size = boardSize()) {
    const w = size.width * ui.zoom, h = size.height * ui.zoom;
    const ox = Math.max(0, (next.width - w) / 2), oy = Math.max(0, (next.height - h) / 2);
    const shift = ui.multi ? 0 : Math.min(next.shift, ox);
    viewport = next;
    inner.classList.toggle('is-multi', ui.multi);
    inner.style.width = size.width + 'px'; inner.style.height = size.height + 'px';
    inner.style.transform = 'scale(' + ui.zoom + ')';
    inner.style.setProperty('--iz', String(1 / ui.zoom));
    board.style.width = w + 'px';
    board.style.height = h + 'px';
    inner.style.left = (ox + shift) + 'px'; inner.style.top = oy + 'px';
  }

  function resizeAtCurrentZoom(next) {
    const left = parseFloat(inner.style.left), top = parseFloat(inner.style.top);
    const x = area.scrollLeft + (viewport.width - next.width) / 2 - left;
    const y = area.scrollTop + (viewport.height - next.height) / 2 - top;
    updateBoardSize(next);
    area.scrollLeft = x + parseFloat(inner.style.left);
    area.scrollTop = y + parseFloat(inner.style.top);
  }

  C.reveal = function () {
    const f = C.frames.get(S().activeId);
    if (!f || !area) return;
    const left = parseFloat(inner.style.left) || 0, top = parseFloat(inner.style.top) || 0;
    const x = left + (f.wrap.offsetLeft + frameW() / 2) * ui.zoom;
    const y = top + (f.wrap.offsetTop + (ui.multi ? TITLE_H : 0) + frameH() / 2) * ui.zoom;
    area.scrollLeft = x - area.clientWidth / 2; area.scrollTop = y - area.clientHeight / 2;
  };

  /* ---------- frames ---------- */
  function visibleScreens() {
    const p = S().project;
    return ui.multi ? p.screens : p.screens.filter((s) => s.id === S().activeId);
  }

  C.rebuild = function () {
    const st = S(), p = st.project;
    if (!p || !inner) return;
    const want = visibleScreens().map((s) => s.id);
    // remove frames not needed
    for (const [id, f] of C.frames) if (!want.includes(id)) { f.wrap.remove(); C.frames.delete(id); }
    let prev = null;
    for (const id of want) {
      let f = C.frames.get(id);
      if (!f) f = buildFrame(id);
      // keep DOM order = screen order
      if (prev ? prev.nextSibling !== f.wrap : inner.firstChild !== f.wrap) inner.insertBefore(f.wrap, prev ? prev.nextSibling : inner.firstChild);
      prev = f.wrap;
    }
    C.refresh(true);
    updateActive();
    if (autoFit) C.fit();
    else updateBoardSize();
    updateAllOverlays();
  };

  function buildFrame(id) {
    const wrap = document.createElement('div');
    wrap.className = 'frame'; wrap.dataset.sid = id;
    wrap.innerHTML = '<div class="frame-title"><span class="frame-name"></span><span class="frame-flag"></span></div>' +
      '<div class="device"><i class="dev-btn b1"></i><i class="dev-btn b2"></i><i class="dev-btn b3"></i><i class="dev-btn b4"></i>' +
      '<div class="screen-wrap"><div class="ads-screen mode-edit"></div><div class="grid-layer"></div></div>' +
      '<div class="island"></div><div class="overlay"></div></div>';
    const f = { id, wrap, screenEl: wrap.querySelector('.ads-screen'), overlay: wrap.querySelector('.overlay'), swrap: wrap.querySelector('.screen-wrap'), cache: new Map(), nodes: new Map(), sig: '' };
    C.frames.set(id, f);
    inner.appendChild(wrap);
    return f;
  }

  C.frame = (id) => C.frames.get(id || S().activeId);

  /* incremental refresh: only elements whose HTML changed are replaced */
  C.refresh = function (force) {
    const st = S(), p = st.project;
    for (const [id, f] of C.frames) {
      const scr = p.screens.find((s) => s.id === id);
      if (!scr) continue;
      const name = f.wrap.querySelector('.frame-name');
      if (name.textContent !== scr.name) name.textContent = scr.name;
      f.wrap.querySelector('.frame-flag').textContent = p.startScreenId === id ? '★ ' + ADS.i18n.t('screen.start') : '';
      const sty = R.screenStyle(scr, p);
      if (f.screenEl.getAttribute('style') !== sty) f.screenEl.setAttribute('style', sty);
      f.screenEl.dir = ADS.i18n.langs[p.lang] ? ADS.i18n.langs[p.lang].dir : 'rtl';
      f.swrap.classList.toggle('grid-on', !!p.settings.grid);
      f.swrap.style.setProperty('--grid', p.settings.gridSize + 'px');
      // status bar
      const sbHTML = R.statusBarHTML(p);
      if (f.sig !== sbHTML) { f.sig = sbHTML; let sb = f.screenEl.querySelector('.ads-sb'); if (!sb) { sb = document.createElement('div'); sb.className = 'ads-sb'; f.screenEl.appendChild(sb); } sb.innerHTML = sbHTML; }
      const ctx = { project: p, mode: 'edit', lang: p.lang };
      const seen = new Set();
      let after = null;
      for (const el of scr.elements) {
        seen.add(el.id);
        const html = R.elementHTML(el, ctx) + (el.locked ? '' : '');
        let node = f.nodes.get(el.id);
        if (!node || f.cache.get(el.id) !== html || force === 'hard') {
          tpl.innerHTML = html;
          const nn = tpl.content.firstElementChild;
          if (!nn) { if (node) { node.remove(); f.nodes.delete(el.id); } continue; }
          if (node) node.replaceWith(nn); else f.screenEl.insertBefore(nn, f.screenEl.querySelector('.ads-sb'));
          node = nn; f.nodes.set(el.id, nn); f.cache.set(el.id, html);
        }
        if (el.locked) node.setAttribute('data-locked', '1'); else node.removeAttribute('data-locked');
        // z-order
        const want = after ? after.nextElementSibling : f.screenEl.firstElementChild;
        if (want !== node) f.screenEl.insertBefore(node, after ? after.nextSibling : f.screenEl.firstChild);
        after = node;
      }
      for (const [eid, node] of f.nodes) if (!seen.has(eid)) { node.remove(); f.nodes.delete(eid); f.cache.delete(eid); }
    }
  };

  /* fast path while dragging: update geometry only (and re-render sizing-dependent components on resize) */
  let liveRaf = 0, livePending = null;
  C.live = function (info) {
    livePending = info || { scope: 'elements' };
    if (liveRaf) return;
    liveRaf = requestAnimationFrame(() => {
      liveRaf = 0;
      const st = S();
      const f = C.frame();
      const scr = st.screen();
      if (!f || !scr) return;
      const ids = livePending && livePending.ids ? livePending.ids : null;
      const resize = livePending && livePending.resize;
      for (const el of scr.elements) {
        if (ids && !ids.includes(el.id)) continue;
        const node = f.nodes.get(el.id);
        if (!node) continue;
        node.style.left = el.x + 'px'; node.style.top = el.y + 'px';
        node.style.transform = el.rot ? 'rotate(' + el.rot + 'deg)' : '';
        if (resize) {
          node.style.width = el.w + 'px'; node.style.height = el.h + 'px';
          // re-render inner for size dependent components (charts, grids)
          const html = R.elementHTML(el, { project: st.project, mode: 'edit', lang: st.project.lang });
          tpl.innerHTML = html; const nn = tpl.content.firstElementChild;
          if (nn) { node.replaceChildren(...nn.childNodes); }
          f.cache.delete(el.id);
        }
      }
      updateAllOverlays();
    });
  };

  function updateActive() {
    for (const [id, f] of C.frames) f.wrap.classList.toggle('active', id === S().activeId);
  }

  /* ---------- selection overlay ---------- */
  C.selectionBox = function () {
    const sel = S().selected().filter((e) => !e.hidden);
    if (!sel.length) return null;
    const b = ADS.actions.boundsOf(sel);
    // a single rotated element keeps its own (rotated) frame; several elements use their visual bounds
    const own = sel.length === 1 && sel[0].rot ? { x: sel[0].x, y: sel[0].y, w: sel[0].w, h: sel[0].h, rot: sel[0].rot } : null;
    return { x: b.x, y: b.y, w: b.w, h: b.h, n: sel.length, els: sel, own, rotated: sel.some((e) => e.rot) };
  };

  const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
  function updateAllOverlays() {
    const st = S();
    for (const [id, f] of C.frames) {
      const ov = f.overlay;
      if (id !== st.activeId || ui.mode !== 'edit') { ov.innerHTML = ''; continue; }
      const box = C.selectionBox();
      const keepGuides = ov.querySelector('.guides');
      let h = '';
      if (st.focus) {   // the entered group: dashed frame around all its members
        const scr = st.screen(), mem = scr ? st.members(scr, st.focus).filter((e) => !e.hidden) : [];
        if (mem.length) { const gb = ADS.actions.boundsOf(mem); h += '<div class="sel-focus" style="left:' + gb.x + 'px;top:' + gb.y + 'px;width:' + gb.w + 'px;height:' + gb.h + 'px"></div>'; }
      }
      if (box) {
        for (const e of box.els) h += '<div class="sel-box' + (e.locked ? ' locked' : '') + '" style="left:' + e.x + 'px;top:' + e.y + 'px;width:' + e.w + 'px;height:' + e.h + 'px' + (e.rot ? ';transform:rotate(' + e.rot + 'deg)' : '') + '"></div>';
        const anyLocked = box.els.some((e) => e.locked);
        const fr = box.own || box;   // frame the handles live in
        const resizable = !anyLocked && !(box.n > 1 && box.rotated);
        h += '<div class="sel-bbox' + (box.n > 1 ? ' multi' : '') + '" style="left:' + fr.x + 'px;top:' + fr.y + 'px;width:' + fr.w + 'px;height:' + fr.h + 'px' + (box.own ? ';transform:rotate(' + box.own.rot + 'deg)' : '') + '">';
        if (resizable) for (const hd of HANDLES) h += '<i class="hdl hdl-' + hd + '" data-h="' + hd + '"></i>';
        if (!anyLocked) h += '<i class="rot-stem"></i><i class="rot-h" data-rot="1" title="' + esc(ADS.i18n.t('prop.rotate')) + '"></i>';
        h += '<span class="dim">' + Math.round(fr.w) + ' × ' + Math.round(fr.h) + (box.own ? ' · ' + Math.round(box.own.rot) + '°' : '') + '</span></div>';
      }
      ov.innerHTML = h + '<div class="guides">' + (keepGuides ? keepGuides.innerHTML : '') + '</div><div class="marquee" hidden></div>';
    }
  }
  C.updateOverlay = updateAllOverlays;

  C.showGuides = function (guides) {
    const f = C.frame(); if (!f) return;
    const g = f.overlay.querySelector('.guides'); if (!g) return;
    g.innerHTML = guides.map((x) => {
      if (x.m === 'h') return '<i class="gm gm-h' + (x.eq ? ' eq' : '') + '" style="left:' + x.x1 + 'px;top:' + x.y + 'px;width:' + (x.x2 - x.x1) + 'px"><b>' + Math.round(x.x2 - x.x1) + '</b></i>';
      if (x.m === 'v') return '<i class="gm gm-v' + (x.eq ? ' eq' : '') + '" style="top:' + x.y1 + 'px;left:' + x.x + 'px;height:' + (x.y2 - x.y1) + 'px"><b>' + Math.round(x.y2 - x.y1) + '</b></i>';
      return x.v != null
        ? '<i class="gl gl-v" style="left:' + x.v + 'px;top:' + (x.a || 0) + 'px;height:' + ((x.b != null ? x.b : SH) - (x.a || 0)) + 'px"></i>'
        : '<i class="gl gl-h" style="top:' + x.h + 'px;left:' + (x.a || 0) + 'px;width:' + ((x.b != null ? x.b : SW) - (x.a || 0)) + 'px"></i>';
    }).join('');
  };
  C.clearGuides = () => C.showGuides([]);
  /* highlight the frame / thumbnail a dragged selection would be dropped on */
  C.setDropFrame = function (sid) {
    for (const [id, f] of C.frames) f.wrap.classList.toggle('drop', id === sid);
  };
  C.showMarquee = function (r) {
    const f = C.frame(); if (!f) return;
    const m = f.overlay.querySelector('.marquee'); if (!m) return;
    if (!r) { m.hidden = true; return; }
    m.hidden = false; m.style.cssText = 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px';
  };

  /* client point -> screen coordinates of a frame */
  C.toScreen = function (e, f) {
    const r = f.swrap.getBoundingClientRect();
    const k = r.width / SW;
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k, k };
  };

  /* ---------- inline text editing ---------- */
  C.editText = function (elId) {
    const st = S(), hit = st.findEl(elId);
    if (!hit) return;
    const def = R.get(hit.el.type);
    const key = def.ctl.includes('text') && (hit.el.props.text !== undefined || def.p.text !== undefined) ? 'text' : null;
    if (!key) { ADS.props && ADS.props.focusFirst && ADS.props.focusFirst(); return; }
    const f = C.frame(hit.screen.id);
    if (!f) return;
    const ta = document.createElement('textarea');
    ta.className = 'inline-edit';
    ta.value = hit.el.props.text !== undefined ? hit.el.props.text : ADS.i18n.pick(def.p.text);
    ta.setAttribute('aria-label', ADS.i18n.t('prop.text'));
    const el = hit.el;
    ta.style.cssText = 'left:' + el.x + 'px;top:' + el.y + 'px;width:' + Math.max(el.w, 60) + 'px;min-height:' + Math.max(el.h, 32) + 'px';
    f.overlay.appendChild(ta);
    ta.focus(); ta.select();
    let finished = false;
    const done = (ok) => {
      if (finished || !ta.isConnected) return;
      finished = true;                       // removing a focused textarea fires blur synchronously: never run twice
      const v = ta.value;
      ta.remove();
      if (ok && v !== hit.el.props.text) st.change('edit text', () => { hit.el.props.text = v.slice(0, 2000); }, { key: 'text:' + elId });
    };
    ta.addEventListener('blur', () => done(true));
    ta.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { done(false); } else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); done(true); } });
    ta.addEventListener('pointerdown', (e) => e.stopPropagation());
  };

  C.size = { SW, SH, BEZEL };
})();
