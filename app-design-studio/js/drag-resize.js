/* drag-resize.js — pointer interaction on the canvas (mouse, pen and touch via Pointer Events):
   select, multi-select, move, resize with 8 handles (also on rotated elements), rotate, marquee,
   smart guides (edges, centres, equal spacing with distance labels), grid snapping, drop onto another screen,
   keyboard nudging / resizing / rotating. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, C = ADS.canvas, ui = ADS.ui, R = ADS.registry, A = () => ADS.actions;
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
    },
    cancel() {
      if (!drag) return;
      if (['move', 'resize', 'rotate'].includes(drag.type)) drag.orig.forEach((o, id) => { const h = S().findEl(id); if (h) Object.assign(h.el, o); });
      C.clearGuides(); C.showMarquee(null); C.setDropFrame(null); setThumbDrop(null);
      S().emit('live', { scope: 'elements', resize: true }); drag = null;
    },
    get dragging() { return !!drag; },
    nudge(dx, dy) {
      const sel = S().selected().filter((e) => !e.locked);
      if (!sel.length) return;
      S().change('move', () => { sel.forEach((e) => { e.x = U.round(e.x + dx, 1); e.y = U.round(e.y + dy, 1); }); }, { key: 'nudge', scope: 'elements' });
    },
    /* keyboard resize: grows/shrinks the visual size of every selected element (Alt+Arrow) */
    resizeBy(dw, dh) {
      const sel = S().selected().filter((e) => !e.locked);
      if (!sel.length) return;
      S().change('resize', () => { sel.forEach((e) => { e.w = Math.max(8, U.round(e.w + dw, 1)); e.h = Math.max(8, U.round(e.h + dh, 1)); }); }, { key: 'kresize', scope: 'elements' });
    },
  });

  /* ---------- snapping ---------- */
  function targets(excl) {
    const scr = S().screen(), xs = [], ys = [], boxes = [];
    const add = (arr, v, a, b) => arr.push({ v, a, b });
    [0, SW / 2, SW].forEach((v) => add(xs, v, 0, SH));
    [0, SH / 2, SH].forEach((v) => add(ys, v, 0, SW));
    add(xs, 16, 0, SH); add(xs, SW - 16, 0, SH); add(ys, 56, 0, SW);
    for (const e of scr.elements) {
      if (excl.has(e.id) || e.hidden) continue;
      const b = A().bounds(e);
      boxes.push(b);
      [b.x, b.x + b.w / 2, b.x + b.w].forEach((v) => add(xs, v, b.y, b.y + b.h));
      [b.y, b.y + b.h / 2, b.y + b.h].forEach((v) => add(ys, v, b.x, b.x + b.w));
    }
    // gaps that already exist between neighbours: dragging can reproduce them ("same spacing")
    const gaps = { x: [], y: [] };
    const few = boxes.slice(0, 60);
    for (const a of few) for (const b of few) {
      if (a === b) continue;
      if (a.y < b.y + b.h && a.y + a.h > b.y && b.x >= a.x + a.w) { const g = Math.round(b.x - a.x - a.w); if (g >= 4 && g <= 240) gaps.x.push(g); }
      if (a.x < b.x + b.w && a.x + a.w > b.x && b.y >= a.y + a.h) { const g = Math.round(b.y - a.y - a.h); if (g >= 4 && g <= 240) gaps.y.push(g); }
    }
    gaps.x = Array.from(new Set(gaps.x)); gaps.y = Array.from(new Set(gaps.y));
    return { xs, ys, boxes, gaps };
  }
  function bestSnap(cands, tg, th) {
    let best = null;
    for (const c of cands) for (const t of tg) { const d = t.v - c; if (Math.abs(d) <= th && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, t }; }
    return best;
  }

  /* nearest neighbours of a box along one axis, and the position that gives equal / repeated spacing */
  function neighbours(box, boxes, axis) {
    const k = axis === 'x' ? 'x' : 'y', d = axis === 'x' ? 'w' : 'h', ok = axis === 'x' ? 'y' : 'x', od = axis === 'x' ? 'h' : 'w';
    let before = null, after = null;
    for (const e of boxes) {
      if (!(e[ok] < box[ok] + box[od] && e[ok] + e[od] > box[ok])) continue;
      const end = e[k] + e[d];
      if (end <= box[k] + 0.5 && (!before || end > before[k] + before[d])) before = e;
      if (e[k] >= box[k] + box[d] - 0.5 && (!after || e[k] < after[k])) after = e;
    }
    return { before, after, k, d, ok, od };
  }
  function spacingSnap(box, tg, th, axis) {
    const n = neighbours(box, tg.boxes, axis), { before, after, k, d } = n;
    let best = null;
    const consider = (pos) => { const dd = pos - box[k]; if (Math.abs(dd) <= th && (!best || Math.abs(dd) < Math.abs(best.d))) best = { d: dd }; };
    if (before && after) consider((before[k] + before[d] + after[k] - box[d]) / 2);
    const gs = tg.gaps[axis];
    if (before) gs.forEach((g) => consider(before[k] + before[d] + g));
    if (after) gs.forEach((g) => consider(after[k] - g - box[d]));
    return best;
  }
  function gapMarkers(box, tg) {
    const out = [];
    for (const axis of ['x', 'y']) {
      const n = neighbours(box, tg.boxes, axis);
      const cross = (e) => { const lo = Math.max(e[n.ok], box[n.ok]), hi = Math.min(e[n.ok] + e[n.od], box[n.ok] + box[n.od]); return (lo + hi) / 2; };
      const gb = n.before ? box[n.k] - (n.before[n.k] + n.before[n.d]) : null, ga = n.after ? n.after[n.k] - (box[n.k] + box[n.d]) : null;
      const eq = gb != null && ga != null && Math.abs(gb - ga) < 0.6;
      if (n.before && gb > 0.5 && gb < 400) out.push(axis === 'x' ? { m: 'h', x1: n.before.x + n.before.w, x2: box.x, y: cross(n.before), eq } : { m: 'v', y1: n.before.y + n.before.h, y2: box.y, x: cross(n.before), eq });
      if (n.after && ga > 0.5 && ga < 400) out.push(axis === 'x' ? { m: 'h', x1: box.x + box.w, x2: n.after.x, y: cross(n.after), eq } : { m: 'v', y1: box.y + box.h, y2: n.after.y, x: cross(n.after), eq });
    }
    return out;
  }

  function snapMove(box, tg, on, grid) {
    const th = 6 / ui.zoom, out = { dx: 0, dy: 0, guides: [] };
    const bx = on ? bestSnap([box.x, box.x + box.w / 2, box.x + box.w], tg.xs, th) : null;
    const by = on ? bestSnap([box.y, box.y + box.h / 2, box.y + box.h], tg.ys, th) : null;
    if (bx) out.dx = bx.d; else if (grid) out.dx = Math.round(box.x / grid) * grid - box.x;
    if (by) out.dy = by.d; else if (grid) out.dy = Math.round(box.y / grid) * grid - box.y;
    let sx = null, sy = null;
    if (on) {
      if (!bx) { sx = spacingSnap(Object.assign({}, box, { y: box.y + out.dy }), tg, th, 'x'); if (sx) out.dx = sx.d; }
      if (!by) { sy = spacingSnap(Object.assign({}, box, { x: box.x + out.dx }), tg, th, 'y'); if (sy) out.dy = sy.d; }
    }
    const nx = box.x + out.dx, ny = box.y + out.dy;
    if (bx) out.guides.push({ v: bx.t.v, a: Math.min(bx.t.a, ny), b: Math.max(bx.t.b, ny + box.h) });
    if (by) out.guides.push({ h: by.t.v, a: Math.min(by.t.a, nx), b: Math.max(by.t.b, nx + box.w) });
    if (on) gapMarkers({ x: nx, y: ny, w: box.w, h: box.h }, tg).forEach((m) => out.guides.push(m));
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

    if (e.target.closest('[data-rot]') && st.sel.length) { startRotate(e, f, pt); return; }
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
  const origOf = (els) => new Map(els.map((x) => [x.id, { x: x.x, y: x.y, w: x.w, h: x.h, rot: x.rot || 0 }]));

  function startMove(e, f, pt, id) {
    const st = S();
    const els = st.selected().filter((x) => !x.locked && !x.hidden);
    if (!els.length) return;
    const box = C.selectionBox();
    drag = { type: 'move', pid: e.pointerId, f, start: pt, orig: origOf(els), box: { x: box.x, y: box.y, w: box.w, h: box.h }, moved: false, tg: targets(new Set(els.map((x) => x.id))), startClient: { x: e.clientX, y: e.clientY }, drop: null };
  capture(e);
  }

  function startResize(e, f, pt, h) {
    const st = S();
    const els = st.selected().filter((x) => !x.locked && !x.hidden);
    if (!els.length) return;
    const b = C.selectionBox();
    const min = els.length === 1 ? (R.get(els[0].type).min || [24, 16]) : [16, 16];
    const single = els.length === 1 && els[0].rot ? els[0] : null;
    drag = { type: 'resize', pid: e.pointerId, f, start: pt, h, orig: origOf(els), box: { x: b.x, y: b.y, w: b.w, h: b.h }, min, tg: targets(new Set(els.map((x) => x.id))), moved: true, rotated: single ? { rot: single.rot, cx: single.x + single.w / 2, cy: single.y + single.h / 2, w: single.w, h: single.h, id: single.id } : null };
    capture(e); e.preventDefault();
  }

  function startRotate(e, f, pt) {
    const els = S().selected().filter((x) => !x.locked && !x.hidden);
    if (!els.length) return;
    const b = A().boundsOf(els), c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    drag = { type: 'rotate', pid: e.pointerId, f, els, c, a0: Math.atan2(pt.y - c.y, pt.x - c.x), orig: origOf(els), moved: true };
    capture(e); e.preventDefault();
  }

  function startMarquee(e, f, pt, additive) {
    const base = additive ? S().sel.slice() : [];
    if (!additive) S().select([]);
    drag = { type: 'marquee', pid: e.pointerId, f, start: pt, base, moved: false, startClient: { x: e.clientX, y: e.clientY } };
    capture(e);
  }

  function setThumbDrop(sid) {
    ADS.screens && ADS.screens.setDrop && ADS.screens.setDrop(sid);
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
      // dropping on another screen (a thumbnail in the strip, or another frame in the all-screens view)?
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const th = under && under.closest('.ui-scr'), fr = under && under.closest('.frame');
      let drop = null;
      if (th && th.dataset.sid !== st.activeId) drop = { sid: th.dataset.sid, kind: 'thumb' };
      else if (fr && fr.dataset.sid !== st.activeId) drop = { sid: fr.dataset.sid, kind: 'frame' };
      if (!drag.drop || !drop || drag.drop.sid !== drop.sid) { drag.drop = drop; C.setDropFrame(drop && drop.kind === 'frame' ? drop.sid : null); setThumbDrop(drop && drop.kind === 'thumb' ? drop.sid : null); }
      if (drop) C.clearGuides();
    } else if (drag.type === 'rotate') {
      let delta = (Math.atan2(pt.y - drag.c.y, pt.x - drag.c.x) - drag.a0) * 180 / Math.PI;
      const single = drag.els.length === 1, base0 = single ? (drag.orig.get(drag.els[0].id).rot) : 0;
      let total = single ? base0 + delta : delta;
      if (e.shiftKey) total = Math.round(total / 15) * 15;
      else if (snapOn) { const q = Math.round(total / 45) * 45; if (Math.abs(total - q) <= 3) total = q; }
      delta = single ? total - base0 : total;
      st.live(() => A().applyRotation(drag.els, delta, drag.orig, drag.c), { scope: 'elements', ids: drag.els.map((x) => x.id) });
      drag.last = single ? A().normDeg(total) : delta;
    } else if (drag.type === 'resize') {
      if (drag.rotated) { resizeRotated(e, pt); return; }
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
      const hit = st.screen().elements.filter((el) => { if (el.hidden || el.locked) return false; const b = A().bounds(el); return b.x < r.x + r.w && b.x + b.w > r.x && b.y < r.y + r.h && b.y + b.h > r.y; }).map((el) => el.id);
      st.select(Array.from(new Set([...drag.base, ...hit])));
    }
  }

  /* resizing a single rotated element: work in its own (rotated) coordinate system, keep the opposite edge fixed */
  function resizeRotated(e, pt) {
    const st = S(), r = drag.rotated, h = drag.h;
    const a = r.rot * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
    const wx = pt.x - drag.start.x, wy = pt.y - drag.start.y;
    const dx = wx * cs + wy * sn, dy = -wx * sn + wy * cs;           // pointer delta in the element's frame
    let x1 = -r.w / 2, x2 = r.w / 2, y1 = -r.h / 2, y2 = r.h / 2;
    if (h.includes('e')) x2 += dx; if (h.includes('w')) x1 += dx;
    if (h.includes('s')) y2 += dy; if (h.includes('n')) y1 += dy;
    let w = Math.max(drag.min[0], x2 - x1), hh = Math.max(drag.min[1], y2 - y1);
    if (e.shiftKey && h.length === 2) { const ratio = r.w / r.h; if (w / hh > ratio) w = hh * ratio; else hh = w / ratio; }
    if (h.includes('w')) x1 = x2 - w; else x2 = x1 + w;
    if (h.includes('n')) y1 = y2 - hh; else y2 = y1 + hh;
    if (!h.includes('e') && !h.includes('w')) { x1 = -r.w / 2; x2 = r.w / 2; w = r.w; }
    if (!h.includes('n') && !h.includes('s')) { y1 = -r.h / 2; y2 = r.h / 2; hh = r.h; }
    const ox = (x1 + x2) / 2, oy = (y1 + y2) / 2;                    // new centre offset in the element's frame
    const cx = r.cx + ox * cs - oy * sn, cy = r.cy + ox * sn + oy * cs;
    st.live(() => { const t = st.findEl(r.id); if (t) { t.el.w = U.round(w, 1); t.el.h = U.round(hh, 1); t.el.x = U.round(cx - w / 2, 1); t.el.y = U.round(cy - hh / 2, 1); } }, { scope: 'elements', resize: true, ids: [r.id] });
  }

  function onUp(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag; drag = null;
    try { area.releasePointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    C.clearGuides(); C.showMarquee(null); C.setDropFrame(null); setThumbDrop(null);
    const st = S();
    if (d.type === 'move' && d.moved && d.drop) {
      // restore, then move to the other screen as one undoable step
      d.orig.forEach((o, id) => { const h = st.findEl(id); if (h) Object.assign(h.el, o); });
      let pos = null;
      if (d.drop.kind === 'frame') { const tf = C.frame(d.drop.sid); const q = C.toScreen(e, tf); pos = { x: q.x - (d.start.x - d.box.x), y: q.y - (d.start.y - d.box.y) }; }
      const res = A().moveToScreen([...d.orig.keys()], d.drop.sid, pos);
      if (res) {
        if (d.drop.kind === 'frame') { st.setActive(d.drop.sid); st.select(res.ids); }
        else { st.select([]); ADS.toast && ADS.toast(ADS.i18n.t('toast.movedto', { name: res.screen.name })); }
      } else st.emit('live', { scope: 'elements' });
      C.refresh(); C.updateOverlay();
      return;
    }
    if (d.type === 'move' && d.moved) st.commit('move', { scope: 'elements' });
    else if (d.type === 'resize') st.commit('resize', { scope: 'elements' });
    else if (d.type === 'rotate') st.commit('rotate', { scope: 'elements' });
    if (d.type === 'marquee' && !d.moved) st.select(d.base);
    C.refresh();
    C.updateOverlay();
  }

  function onDbl(e) {
    if (ui.mode !== 'edit') return;
    // pointer capture redirects click/dblclick to the canvas area, so find the element under the pointer
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const node = (under && under.closest('.ads-el')) || e.target.closest('.ads-el');
    if (!node) return;
    const id = node.dataset.id, st = S();
    // a double-click first "enters" a group; inside (or without a group) it edits the text
    if (ADS.actions.enterGroup(id)) return;
    st.select([id]);
    C.editText(id);
  }
})();
