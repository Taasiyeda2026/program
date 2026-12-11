/* actions.js — editing commands on elements: add, delete, duplicate, copy/paste, layering, lock/hide,
   grouping, alignment, distribution and spacing. Every command is one undo step. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry, SW = 390, SH = 844;
  const S = () => ADS.store;
  const A = (ADS.actions = {});
  let clip = null, pasteN = 0;

  function sel() { return S().selected(); }

  /* axis-aligned bounds of an element, rotation included */
  A.bounds = function (e) {
    if (!e.rot) return { x: e.x, y: e.y, w: e.w, h: e.h };
    const r = e.rot * Math.PI / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
    const w = e.w * c + e.h * s, h = e.w * s + e.h * c, cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  };
  A.boundsOf = function (els) {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const e of els) { const b = A.bounds(e); x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h); }
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  };
  function toast(k, v) { ADS.toast && ADS.toast(ADS.i18n.t(k, v)); }

  /* ---------- add ---------- */
  A.defaultPosition = function (def, scr) {
    let x = Math.max(0, Math.round((SW - def.w) / 2)), y;
    if (/^nav-topbar/.test(def.id)) y = 0;
    else if (/^nav-bottombar|^nav-iconbar/.test(def.id)) y = def.id === 'nav-iconbar' ? SH - def.h - 28 : SH - def.h;
    else {
      const body = scr.elements.filter((e) => !/^nav-(topbar|bottombar)/.test(e.type) && !e.hidden);
      let bottom = scr.elements.some((e) => /^nav-topbar/.test(e.type)) ? 0 : 56;
      scr.elements.forEach((e) => { if (/^nav-topbar/.test(e.type)) bottom = Math.max(bottom, e.y + e.h); });
      const last = body[body.length - 1];
      y = last ? last.y + last.h + 12 : bottom + 16;
      if (y + def.h > SH - 90) y = Math.min(SH - def.h - 90, bottom + 16 + (body.length % 6) * 24);
    }
    return { x, y: Math.max(0, Math.round(y)) };
  };

  A.makeElement = function (typeId, o) {
    const def = R.get(typeId);
    if (!def) return null;
    o = o || {};
    const props = Object.assign(R.defaultProps(def, S().project.lang), o.props || {});
    return {
      id: U.uid('el_'), type: typeId, name: o.name || '', x: o.x || 0, y: o.y || 0,
      w: o.w || def.w, h: o.h || def.h, rot: 0, locked: false, hidden: false, group: null,
      props, link: o.link || null, itemTargets: o.itemTargets || [],
    };
  };

  A.add = function (typeId, o) {
    const st = S(), def = R.get(typeId);
    if (!def) return null;
    o = o || {};
    const scr = st.screen(o.screenId);
    if (scr.elements.length >= st.LIMITS.elements) { toast('toast.limit'); return null; }
    const pos = o.x != null ? { x: o.x, y: o.y } : A.defaultPosition(def, scr);
    const el = A.makeElement(typeId, Object.assign({}, o, { x: Math.round(pos.x), y: Math.round(pos.y) }));
    st.change('add', () => { scr.elements.push(el); }, { scope: 'elements', screenId: scr.id });
    st.select([el.id]);
    if (ADS.library && ADS.library.touch) ADS.library.touch(typeId);
    return el;
  };

  /* list: array of elements, or { els, groups } as produced by unpack() */
  A.addMany = function (list, o) {
    const st = S();
    const scr = st.screen(o && o.screenId);
    const els = Array.isArray(list) ? list : list.els, groups = Array.isArray(list) ? {} : list.groups;
    if (scr.elements.length + els.length > st.LIMITS.elements) { toast('toast.limit'); return; }
    st.change('add', () => { els.forEach((e) => scr.elements.push(e)); scr.groups = Object.assign(scr.groups || {}, groups); st.normGroups(scr); }, { scope: 'elements', screenId: scr.id });
    st.setFocus(null);
    st.select(els.map((e) => e.id));
  };

  /* ---------- delete / duplicate / clipboard ---------- */
  A.remove = function (ids) {
    const st = S(), scr = st.screen();
    ids = ids || sel().map((e) => e.id);
    if (!ids.length) return;
    st.change('delete', () => { scr.elements = scr.elements.filter((e) => !ids.includes(e.id)); st.normGroups(scr); }, { scope: 'elements', screenId: scr.id });
    st.select([]);
  };

  function pack(els) {
    const st = S(), p = st.project, scr = st.screen(), assets = {}, groups = {};
    els.forEach((e) => {
      if (e.props.imageId && p.assets[e.props.imageId]) assets[e.props.imageId] = p.assets[e.props.imageId];
      st.chain(scr, e).forEach((g) => { groups[g] = (scr.groups || {})[g] == null ? null : scr.groups[g]; });
    });
    return { els: U.clone(els), assets, groups };
  }
  /* returns { els, groups } with fresh ids; groups = new group parent map entries */
  function unpack(c, dx, dy) {
    const st = S(), p = st.project, gmap = {}, ng = {};
    const mapG = (g) => (g == null ? null : (gmap[g] = gmap[g] || U.uid('grp_')));
    const els = c.els.map((o) => {
      const e = U.clone(o);
      e.id = U.uid('el_'); e.x += dx; e.y += dy; e.locked = false;
      e.group = mapG(e.group);
      if (e.props.imageId && !p.assets[e.props.imageId] && c.assets[e.props.imageId]) p.assets[e.props.imageId] = c.assets[e.props.imageId];
      return e;
    });
    for (const g of Object.keys(c.groups || {})) { const par = c.groups[g]; ng[mapG(g)] = par != null && c.groups[par] !== undefined ? mapG(par) : null; }
    return { els, groups: ng };
  }
  A.copy = function () {
    const els = sel(); if (!els.length) return false;
    clip = pack(els); pasteN = 0;
    try { navigator.clipboard && navigator.clipboard.writeText && navigator.clipboard.writeText('ads:' + els.length).catch(() => {}); } catch (e) { /* ignore */ }
    toast('toast.copied', { n: els.length });
    return true;
  };
  A.cut = function () { if (A.copy()) A.remove(); };
  A.paste = function () {
    if (!clip) return;
    pasteN++;
    const off = 16 * pasteN;
    A.addMany(unpack(clip, off, off));
  };
  A.duplicate = function () {
    const els = sel(); if (!els.length) return;
    A.addMany(unpack(pack(els), 16, 16));
  };

  /* ---------- layering ---------- */
  A.order = function (mode) {
    const st = S(), scr = st.screen(), ids = new Set(st.sel);
    if (!ids.size) return;
    st.change('order', () => {
      const a = scr.elements, picked = a.filter((e) => ids.has(e.id)), rest = a.filter((e) => !ids.has(e.id));
      if (mode === 'front') scr.elements = rest.concat(picked);
      else if (mode === 'back') scr.elements = picked.concat(rest);
      else if (mode === 'forward') { for (let i = a.length - 2; i >= 0; i--) if (ids.has(a[i].id) && !ids.has(a[i + 1].id)) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } }
      else if (mode === 'backward') { for (let i = 1; i < a.length; i++) if (ids.has(a[i].id) && !ids.has(a[i - 1].id)) { const t = a[i]; a[i] = a[i - 1]; a[i - 1] = t; } }
    }, { scope: 'elements', screenId: scr.id });
  };
  /* move one element to an absolute index (layers panel drag & drop). index counts from the bottom. */
  A.moveTo = function (id, index) {
    const st = S(), scr = st.screen();
    const i = scr.elements.findIndex((e) => e.id === id);
    if (i < 0) return;
    st.change('order', () => { const [e] = scr.elements.splice(i, 1); scr.elements.splice(U.clamp(index, 0, scr.elements.length), 0, e); }, { scope: 'elements', screenId: scr.id });
  };

  /* ---------- lock / hide ---------- */
  A.toggle = function (key, ids) {
    const st = S(), scr = st.screen();
    ids = st.expand(ids || st.sel, scr, null);
    const els = scr.elements.filter((e) => ids.includes(e.id));
    if (!els.length) return;
    const val = !els.every((e) => e[key]);
    st.change(key, () => { els.forEach((e) => { e[key] = val; }); }, { scope: 'elements', screenId: scr.id });
  };

  /* ---------- groups (nested) ---------- */
  A.group = function () {
    const st = S(), scr = st.screen(), els = sel();
    const units = st.units(scr, st.sel, st.focus);
    if (units.length < 2) return;
    const g = U.uid('grp_'), parent = st.focus && scr.groups[st.focus] !== undefined ? st.focus : null;
    st.change('group', () => {
      scr.groups = scr.groups || {};
      scr.groups[g] = parent;
      units.forEach((u) => { if (u.group) scr.groups[u.group] = g; else scr.elements.forEach((e) => { if (e.id === u.ids[0]) e.group = g; }); });
      st.normGroups(scr);
    }, { scope: 'elements', screenId: scr.id });
    st.select(els.map((e) => e.id));
  };
  /* dissolve the selected group(s) one level */
  A.ungroup = function () {
    const st = S(), scr = st.screen();
    const gs = st.units(scr, st.sel, st.focus).map((u) => u.group).filter(Boolean);
    if (!gs.length) return;
    const keep = st.sel.slice();
    st.change('ungroup', () => {
      gs.forEach((G) => {
        const par = scr.groups[G] == null ? null : scr.groups[G];
        scr.elements.forEach((e) => { if (e.group === G) e.group = par; });
        Object.keys(scr.groups).forEach((k) => { if (scr.groups[k] === G) scr.groups[k] = par; });
        delete scr.groups[G];
      });
      st.normGroups(scr);
    }, { scope: 'elements', screenId: scr.id });
    st.select(keep);
  };
  /* "enter" the group that holds the element: the next click selects inside it */
  A.enterGroup = function (elId) {
    const st = S(), scr = st.screen(), hit = st.findEl(elId);
    if (!hit) return false;
    const u = st.unitOf(scr, hit.el, st.focus);
    if (!u) return false;
    st.setFocus(u);
    st.select([elId]);
    return true;
  };
  A.exitGroup = function () {
    const st = S(), scr = st.screen();
    if (!st.focus) return false;
    const f = st.focus, up = scr.groups[f] == null ? null : scr.groups[f], keep = st.sel.slice();
    st.setFocus(up);
    st.select(up ? keep : st.members(scr, f).map((e) => e.id));
    return true;
  };
  A.groupDepth = (scr, el) => S().chain(scr, el).length;

  /* ---------- rotation ---------- */
  function normDeg(d) { d = ((d % 360) + 360) % 360; return d > 180 ? d - 360 : d; }
  A.normDeg = normDeg;
  /* rotate the selection by delta degrees around the centre of its bounds (a single element turns around its own centre) */
  A.rotateBy = function (delta, ids, opts) {
    const st = S(), scr = st.screen();
    const els = scr.elements.filter((e) => (ids || st.sel).includes(e.id) && !e.locked);
    if (!els.length) return;
    st.change('rotate', () => { A.applyRotation(els, delta); }, Object.assign({ scope: 'elements', key: 'rotate' + els.map((e) => e.id).join(',') }, opts || {}));
  };
  A.applyRotation = function (els, delta, base, centre) {
    const rot = delta * Math.PI / 180, b = centre ? { x: centre.x, y: centre.y, w: 0, h: 0 } : A.boundsOf(els), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const cs = Math.cos(rot), sn = Math.sin(rot);
    els.forEach((e) => {
      const o = base ? base.get(e.id) : { x: e.x, y: e.y, rot: e.rot || 0 };
      if (els.length > 1) {
        const ex = o.x + e.w / 2 - cx, ey = o.y + e.h / 2 - cy;
        e.x = U.round(cx + ex * cs - ey * sn - e.w / 2, 1); e.y = U.round(cy + ex * sn + ey * cs - e.h / 2, 1);
      }
      e.rot = U.round(normDeg(o.rot + delta), 1);
    });
  };
  A.setRotation = function (ids, deg) {
    const st = S(), scr = st.screen();
    const els = scr.elements.filter((e) => ids.includes(e.id) && !e.locked);
    if (!els.length) return;
    st.change('rotate', () => { els.forEach((e) => { e.rot = U.round(normDeg(deg), 1); }); }, { scope: 'elements', key: 'rotset' + ids.join(',') });
  };

  /* ---------- move between screens ---------- */
  /* Moves the (expanded) ids from the active screen to another one. pos = optional {x,y}: new top-left of the selection bounds. */
  A.moveToScreen = function (ids, targetId, pos) {
    const st = S(), p = st.project, src = st.screen();
    const dst = p.screens.find((s) => s.id === targetId);
    if (!dst || dst.id === src.id) return false;
    ids = st.expand(ids || st.sel, src, null);
    const els = src.elements.filter((e) => ids.includes(e.id) && !e.locked);
    if (!els.length) return false;
    if (dst.elements.length + els.length > st.LIMITS.elements) { toast('toast.limit'); return false; }
    const b = A.boundsOf(els);
    const dx = pos ? Math.round(U.clamp(pos.x, 0, Math.max(0, SW - b.w)) - b.x) : 0, dy = pos ? Math.round(U.clamp(pos.y, 0, Math.max(0, SH - b.h)) - b.y) : 0;
    st.change('move to screen', () => {
      const gset = new Set();
      els.forEach((e) => { st.chain(src, e).forEach((g) => gset.add(g)); });
      src.elements = src.elements.filter((e) => !ids.includes(e.id));
      els.forEach((e) => { e.x = U.round(e.x + dx, 1); e.y = U.round(e.y + dy, 1); dst.elements.push(e); });
      dst.groups = dst.groups || {};
      gset.forEach((g) => { dst.groups[g] = (src.groups || {})[g] == null ? null : src.groups[g]; });
      st.normGroups(src); st.normGroups(dst);
    }, { scope: 'elements', screenId: src.id });
    return { ids: els.map((e) => e.id), screen: dst };
  };

  /* ---------- align / distribute / spacing (rotation-aware: they work on the visual bounds) ---------- */
  function shiftTo(e, nx, ny) { const b = A.bounds(e); if (nx != null) e.x = U.round(e.x + nx - b.x, 1); if (ny != null) e.y = U.round(e.y + ny - b.y, 1); }
  A.align = function (mode) {
    const st = S(), els = sel().filter((e) => !e.locked);
    if (!els.length) return;
    const b = els.length === 1 ? { x: 0, y: 0, w: SW, h: SH } : A.boundsOf(els);
    st.change('align', () => {
      els.forEach((e) => {
        const q = A.bounds(e);
        if (mode === 'left') shiftTo(e, b.x, null); else if (mode === 'right') shiftTo(e, b.x + b.w - q.w, null); else if (mode === 'center') shiftTo(e, b.x + (b.w - q.w) / 2, null);
        else if (mode === 'top') shiftTo(e, null, b.y); else if (mode === 'bottom') shiftTo(e, null, b.y + b.h - q.h); else if (mode === 'middle') shiftTo(e, null, b.y + (b.h - q.h) / 2);
      });
    }, { scope: 'elements' });
  };
  /* units (a group moves as one) sorted along the axis; used by distribute/spacing */
  function unitsAlong(axis) {
    const st = S(), scr = st.screen();
    const us = st.units(scr, st.sel, st.focus).map((u) => ({ els: scr.elements.filter((e) => u.ids.includes(e.id) && !e.locked) })).filter((u) => u.els.length);
    us.forEach((u) => { u.b = A.boundsOf(u.els); });
    const k = axis === 'h' ? 'x' : 'y';
    return us.sort((a, b) => a.b[k] - b.b[k]);
  }
  function moveUnit(u, k, to) { const d = to - u.b[k]; u.els.forEach((e) => { e[k] = U.round(e[k] + d, 1); }); }
  A.distribute = function (axis) {
    const st = S(), s = unitsAlong(axis);
    if (s.length < 3) return;
    const h = axis === 'h', k = h ? 'x' : 'y', d = h ? 'w' : 'h';
    const first = s[0].b[k], last = s[s.length - 1].b[k] + s[s.length - 1].b[d];
    const total = s.reduce((a, u) => a + u.b[d], 0), gap = (last - first - total) / (s.length - 1);
    st.change('distribute', () => { let pos = first; s.forEach((u) => { moveUnit(u, k, pos); pos += u.b[d] + gap; }); }, { scope: 'elements' });
  };
  A.spacing = function (axis, gap) {
    const st = S(), s = unitsAlong(axis);
    if (s.length < 2) return;
    const h = axis === 'h', k = h ? 'x' : 'y', d = h ? 'w' : 'h';
    st.change('spacing', () => { let pos = s[0].b[k]; s.forEach((u) => { moveUnit(u, k, pos); pos += u.b[d] + gap; }); }, { scope: 'elements', key: 'spacing' });
  };

  /* ---------- images ---------- */
  A.setImage = async function (elId, file) {
    const st = S();
    try {
      const info = await U.processImageFile(file);
      const id = st.addAsset(info);
      const hit = st.findEl(elId);
      if (!hit) return;
      st.change('image', () => { hit.el.props.imageId = id; }, { scope: 'elements' });
      toast('toast.imageok');
    } catch (e) {
      toast('err.image.' + (['toolarge', 'badtype', 'badsvg', 'badimage'].includes(e.message) ? e.message : 'badimage'));
    }
  };
  A.clearImage = function (elId) {
    const hit = S().findEl(elId); if (!hit) return;
    S().change('image', () => { delete hit.el.props.imageId; }, { scope: 'elements' });
  };

  /* ---------- property edits ---------- */
  A.setProp = function (ids, key, value, opts) {
    const st = S(), scr = st.screen();
    st.change('prop:' + key, () => {
      scr.elements.forEach((e) => { if (ids.includes(e.id)) { if (value === undefined) delete e.props[key]; else e.props[key] = value; } });
    }, Object.assign({ scope: 'elements', key: 'prop:' + key + ids.join(',') }, opts || {}));
  };
  A.setGeom = function (ids, key, value) {
    const st = S(), scr = st.screen();
    st.change('geom', () => { scr.elements.forEach((e) => { if (ids.includes(e.id)) { e[key] = key === 'w' || key === 'h' ? Math.max(8, value) : value; } }); }, { scope: 'elements', key: 'geom:' + key + ids.join(',') });
  };
  A.rename = function (id, name) {
    const hit = S().findEl(id); if (!hit) return;
    S().change('rename', () => { hit.el.name = String(name).slice(0, 80); }, { scope: 'elements', key: 'rename' + id });
  };
  A.hasClip = () => !!clip;
})();
