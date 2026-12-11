/* drag-resize.js — pointer interaction on the canvas (mouse, pen and touch via Pointer Events):
   select, multi-select, move, resize with 8 handles, marquee, smart guides, grid snapping, keyboard nudging. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, C = ADS.canvas, ui = ADS.ui, R = ADS.registry;
  const S = () => ADS.store;
  const SW = C.SW, SH = C.SH;
  let area, drag = null;

  const I = (ADS.interact = {
    init(el) {
      area = el;
      area.addEventListener('pointerdown', onDown);
      area.addEventListener('pointermove', onMove);
      area.addEventListener('pointerup', onUp);
      area.addEventListener('pointercancel', () => I.cancel());
      area.addEventListener('dblclick', onDbl);
      area.addEventListener('lostpointercapture', () => { /* handled in pointerup */ });
    },
    cancel() {
      if (!drag) return;
      if (drag.type === 'move' || drag.type === 'resize') drag.orig.forEach((o, id) => { const h = S().findEl(id); if (h) Object.assign(h.el, o); });
      C.clearGuides(); C.showMarquee(null);
      S().emit('live', { scope: 'elements', resize: true }); drag = null;
    },
    nudge(dx, dy) {
      const sel = S().selected().filter((e) => !e.locked);
      if (!sel.length) return;
      S().change('move', () => { sel.forEach((e) => { e.x = U.round(e.x + dx, 1); e.y = U.round(e.y + dy, 1); }); }, { key: 'nudge', scope: 'elements' });
    },
  });

  /* ---------- snapping ---------- */
  function targets(excl) {
    const scr = S().screen(), xs = [], ys = [];
    const add = (arr, v, a, b) => arr.push({ v, a, b });
    [0, SW / 2, SW].forEach((v) => add(xs, v, 0, SH));
    [0, SH / 2, SH].forEach((v) => add(ys, v, 0, SW));
    add(xs, 16, 0, SH); add(xs, SW - 16, 0, SH); add(ys, 56, 0, SW);
    for (const e of scr.elements) {
      if (excl.has(e.id) || e.hidden) continue;
      [e.x, e.x + e.w / 2, e.x + e.w].forEach((v) => add(xs, v, e.y, e.y + e.h));
      [e.y, e.y + e.h / 2, e.y + e.h].forEach((v) => add(ys, v, e.x, e.x + e.w));
    }
    return { xs, ys };
  }
  function bestSnap(cands, tg, th) {
    let best = null;
    for (const c of cands) for (const t of tg) { const d = t.v - c; if (Math.abs(d) <= th && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, t }; }
    return best;
  }

  function snapMove(box, tg, on, grid) {
    const th = 6 / ui.zoom, out = { dx: 0, dy: 0, guides: [] };
    const bx = on ? bestSnap([box.x, box.x + box.w / 2, box.x + box.w], tg.xs, th) : null;
    const by = on ? bestSnap([box.y, box.y + box.h / 2, box.y + box.h], tg.ys, th) : null;
    if (bx) out.dx = bx.d; else if (grid) out.dx = Math.round(box.x / grid) * grid - box.x;
    if (by) out.dy = by.d; else if (grid) out.dy = Math.round(box.y / grid) * grid - box.y;
    const nx = box.x + out.dx, ny = box.y + out.dy;
    if (bx) out.guides.push({ v: bx.t.v, a: Math.min(bx.t.a, ny), b: Math.max(bx.t.b, ny + box.h) });
    if (by) out.guides.push({ h: by.t.v, a: Math.min(by.t.a, nx), b: Math.max(by.t.b, nx + box.w) });
    return out;
  }

  /* ---------- pointer handlers ---------- */
  function onDown(e) {
    if (ui.mode !== 'edit') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('.inline-edit')) return;
    const frameEl = e.target.closest('.frame');
    if (!frameEl) { if (e.target === area || e.target.closest('.board')) { if (!e.shiftKey) S().select([]); } return; }
    if (drag) I.cancel();
    const st = S(), sid = frameEl.dataset.sid;
    if (sid !== st.activeId) st.setActive(sid);
    const f = C.frame(sid); if (!f) return;
    const pt = C.toScreen(e, f);
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;

    const hdl = e.target.closest('[data-h]');
    if (hdl && st.sel.length) { startResize(e, f, pt, hdl.dataset.h); return; }

    const node = e.target.closest('.ads-el');
    if (node && f.screenEl.contains(node)) {
      const id = node.dataset.id;
      const wasSel = st.sel.includes(id);
      if (additive) st.select([id], 'toggle'); else if (!wasSel) st.select([id]);
      if (!st.sel.includes(id)) return;
      startMove(e, f, pt, id);
      return;
    }
    if (e.target.closest('.screen-wrap')) startMarquee(e, f, pt, additive);
  }

  function capture(e) { try { area.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } }

  function startMove(e, f, pt, id) {
    const st = S();
    const els = st.selected().filter((x) => !x.locked && !x.hidden);
    if (!els.length) return;
    const orig = new Map(els.map((x) => [x.id, { x: x.x, y: x.y, w: x.w, h: x.h }]));
    const box = C.selectionBox();
    drag = { type: 'move', pid: e.pointerId, f, start: pt, orig, box: { x: box.x, y: box.y, w: box.w, h: box.h }, moved: false, tg: targets(new Set(orig.keys())), startClient: { x: e.clientX, y: e.clientY } };
    capture(e);
  }

  function startResize(e, f, pt, h) {
    const st = S();
    const els = st.selected().filter((x) => !x.locked && !x.hidden);
    if (!els.length) return;
    const orig = new Map(els.map((x) => [x.id, { x: x.x, y: x.y, w: x.w, h: x.h }]));
    const b = C.selectionBox();
    const min = els.length === 1 ? (R.get(els[0].type).min || [24, 16]) : [16, 16];
    drag = { type: 'resize', pid: e.pointerId, f, start: pt, h, orig, box: { x: b.x, y: b.y, w: b.w, h: b.h }, min, tg: targets(new Set(orig.keys())), moved: true };
    capture(e); e.preventDefault();
  }

  function startMarquee(e, f, pt, additive) {
    const base = additive ? S().sel.slice() : [];
    if (!additive) S().select([]);
    drag = { type: 'marquee', pid: e.pointerId, f, start: pt, base, moved: false, startClient: { x: e.clientX, y: e.clientY } };
    capture(e);
  }

  function onMove(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const p = S().project, st = S();
    const pt = C.toScreen(e, drag.f);
    const noSnap = e.altKey;
    const snapOn = p.settings.guides && !noSnap;
    const grid = p.settings.snap && !noSnap ? p.settings.gridSize : 0;

    if (drag.type === 'move') {
      if (!drag.moved) { if (Math.hypot(e.clientX - drag.startClient.x, e.clientY - drag.startClient.y) < 4) return; drag.moved = true; }
      let dx = pt.x - drag.start.x, dy = pt.y - drag.start.y;
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      const nb = { x: drag.box.x + dx, y: drag.box.y + dy, w: drag.box.w, h: drag.box.h };
      const sn = snapMove(nb, drag.tg, snapOn, grid);
      if (e.shiftKey) { if (dy === 0) sn.dy = 0; if (dx === 0) sn.dx = 0; }
      dx += sn.dx; dy += sn.dy;
      st.live(() => { drag.orig.forEach((o, id) => { const h = st.findEl(id); if (h) { h.el.x = U.round(o.x + dx, 1); h.el.y = U.round(o.y + dy, 1); } }); }, { scope: 'elements', ids: [...drag.orig.keys()] });
      C.showGuides(sn.guides);
    } else if (drag.type === 'resize') {
      const o = drag.box, h = drag.h;
      let x1 = o.x, y1 = o.y, x2 = o.x + o.w, y2 = o.y + o.h;
      const dx = pt.x - drag.start.x, dy = pt.y - drag.start.y;
      if (h.includes('e')) x2 += dx; if (h.includes('w')) x1 += dx;
      if (h.includes('s')) y2 += dy; if (h.includes('n')) y1 += dy;
      // snap the moving edges
      const th = 6 / ui.zoom, guides = [];
      const trySnap = (val, arr, vertical) => {
        if (!snapOn) { if (grid) return Math.round(val / grid) * grid; return val; }
        const b = bestSnap([val], arr, th);
        if (b) { guides.push(vertical ? { v: b.t.v, a: b.t.a, b: b.t.b } : { h: b.t.v, a: b.t.a, b: b.t.b }); return b.t.v; }
        return grid ? Math.round(val / grid) * grid : val;
      };
      if (h.includes('e')) x2 = trySnap(x2, drag.tg.xs, true);
      if (h.includes('w')) x1 = trySnap(x1, drag.tg.xs, true);
      if (h.includes('s')) y2 = trySnap(y2, drag.tg.ys, false);
      if (h.includes('n')) y1 = trySnap(y1, drag.tg.ys, false);
      let w = Math.max(drag.min[0], x2 - x1), hh = Math.max(drag.min[1], y2 - y1);
      if (e.shiftKey && h.length === 2) { // keep aspect ratio on corners
        const ratio = o.w / o.h;
        if (w / hh > ratio) w = hh * ratio; else hh = w / ratio;
      }
      let nx = h.includes('w') ? x2 - w : x1, ny = h.includes('n') ? y2 - hh : y1;
      if (!h.includes('w') && !h.includes('e')) nx = o.x;
      if (!h.includes('n') && !h.includes('s')) ny = o.y;
      if (!h.includes('e') && !h.includes('w')) w = o.w;
      if (!h.includes('n') && !h.includes('s')) hh = o.h;
      const sx = w / o.w, sy = hh / o.h;
      st.live(() => {
        drag.orig.forEach((q, id) => {
          const t = st.findEl(id); if (!t) return;
          t.el.x = U.round(nx + (q.x - o.x) * sx, 1); t.el.y = U.round(ny + (q.y - o.y) * sy, 1);
          t.el.w = Math.max(8, U.round(q.w * sx, 1)); t.el.h = Math.max(8, U.round(q.h * sy, 1));
        });
      }, { scope: 'elements', resize: true, ids: [...drag.orig.keys()] });
      C.showGuides(guides);
    } else if (drag.type === 'marquee') {
      if (!drag.moved) { if (Math.hypot(e.clientX - drag.startClient.x, e.clientY - drag.startClient.y) < 4) return; drag.moved = true; }
      const r = { x: Math.min(pt.x, drag.start.x), y: Math.min(pt.y, drag.start.y), w: Math.abs(pt.x - drag.start.x), h: Math.abs(pt.y - drag.start.y) };
      C.showMarquee(r);
      const hit = st.screen().elements.filter((el) => !el.hidden && !el.locked && el.x < r.x + r.w && el.x + el.w > r.x && el.y < r.y + r.h && el.y + el.h > r.y).map((el) => el.id);
      st.select(Array.from(new Set([...drag.base, ...hit])));
    }
  }

  function onUp(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag; drag = null;
    try { area.releasePointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    C.clearGuides(); C.showMarquee(null);
    const st = S();
    if (d.type === 'move' && d.moved) st.commit('move', { scope: 'elements' });
    else if (d.type === 'resize') st.commit('resize', { scope: 'elements' });
    if (d.type === 'marquee' && !d.moved) st.select(d.base);
    C.refresh();
    C.updateOverlay();
  }

  function onDbl(e) {
    if (ui.mode !== 'edit') return;
    const node = e.target.closest('.ads-el');
    if (!node) return;
    S().select([node.dataset.id]);
    C.editText(node.dataset.id);
  }
})();
