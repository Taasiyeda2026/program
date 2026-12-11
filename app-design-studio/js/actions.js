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
    return el;
  };

  A.addMany = function (list, o) {
    const st = S();
    const scr = st.screen(o && o.screenId);
    st.change('add', () => { list.forEach((e) => scr.elements.push(e)); }, { scope: 'elements', screenId: scr.id });
    st.select(list.map((e) => e.id));
  };

  /* ---------- delete / duplicate / clipboard ---------- */
  A.remove = function (ids) {
    const st = S(), scr = st.screen();
    ids = ids || sel().map((e) => e.id);
    if (!ids.length) return;
    st.change('delete', () => { scr.elements = scr.elements.filter((e) => !ids.includes(e.id)); }, { scope: 'elements', screenId: scr.id });
    st.select([]);
  };

  function pack(els) {
    const p = S().project, assets = {};
    els.forEach((e) => { if (e.props.imageId && p.assets[e.props.imageId]) assets[e.props.imageId] = p.assets[e.props.imageId]; });
    return { els: U.clone(els), assets };
  }
  function unpack(c, dx, dy) {
    const st = S(), p = st.project, gmap = {};
    return c.els.map((o) => {
      const e = U.clone(o);
      e.id = U.uid('el_'); e.x += dx; e.y += dy; e.locked = false;
      if (e.group) { gmap[e.group] = gmap[e.group] || U.uid('grp_'); e.group = gmap[e.group]; }
      if (e.props.imageId && !p.assets[e.props.imageId] && c.assets[e.props.imageId]) p.assets[e.props.imageId] = c.assets[e.props.imageId];
      return e;
    });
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
    const off = 16 * pasteN, els = unpack(clip, off, off);
    A.addMany(els);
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
    ids = ids || st.sel;
    const els = scr.elements.filter((e) => ids.includes(e.id));
    if (!els.length) return;
    const val = !els.every((e) => e[key]);
    const gids = new Set(els.map((e) => e.group).filter(Boolean));
    st.change(key, () => { scr.elements.forEach((e) => { if (ids.includes(e.id) || (e.group && gids.has(e.group))) e[key] = val; }); }, { scope: 'elements', screenId: scr.id });
    if (key === 'hidden' || key === 'locked') { if (val) st.select(st.sel.filter((id) => !els.some((e) => e.id === id && false))); }
  };

  /* ---------- groups ---------- */
  A.group = function () {
    const st = S(), els = sel();
    if (els.length < 2) return;
    const g = U.uid('grp_');
    st.change('group', () => { els.forEach((e) => { e.group = g; }); }, { scope: 'elements' });
  };
  A.ungroup = function () {
    const st = S(), els = sel();
    const gs = new Set(els.map((e) => e.group).filter(Boolean));
    if (!gs.size) return;
    st.change('ungroup', () => { st.screen().elements.forEach((e) => { if (e.group && gs.has(e.group)) e.group = null; }); }, { scope: 'elements' });
  };

  /* ---------- align / distribute / spacing ---------- */
  A.align = function (mode) {
    const st = S(), els = sel().filter((e) => !e.locked);
    if (!els.length) return;
    let b;
    if (els.length === 1) b = { x: 0, y: 0, w: SW, h: SH };
    else { const x1 = Math.min(...els.map((e) => e.x)), y1 = Math.min(...els.map((e) => e.y)), x2 = Math.max(...els.map((e) => e.x + e.w)), y2 = Math.max(...els.map((e) => e.y + e.h)); b = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }; }
    st.change('align', () => {
      els.forEach((e) => {
        if (mode === 'left') e.x = b.x; else if (mode === 'right') e.x = b.x + b.w - e.w; else if (mode === 'center') e.x = b.x + (b.w - e.w) / 2;
        else if (mode === 'top') e.y = b.y; else if (mode === 'bottom') e.y = b.y + b.h - e.h; else if (mode === 'middle') e.y = b.y + (b.h - e.h) / 2;
        e.x = U.round(e.x, 1); e.y = U.round(e.y, 1);
      });
    }, { scope: 'elements' });
  };
  A.distribute = function (axis) {
    const st = S(), els = sel().filter((e) => !e.locked);
    if (els.length < 3) return;
    const h = axis === 'h', k = h ? 'x' : 'y', d = h ? 'w' : 'h';
    const s = els.slice().sort((a, b) => a[k] - b[k]);
    const first = s[0][k], last = s[s.length - 1][k] + s[s.length - 1][d];
    const total = s.reduce((a, e) => a + e[d], 0), gap = (last - first - total) / (s.length - 1);
    st.change('distribute', () => { let pos = first; s.forEach((e) => { e[k] = U.round(pos, 1); pos += e[d] + gap; }); }, { scope: 'elements' });
  };
  A.spacing = function (axis, gap) {
    const st = S(), els = sel().filter((e) => !e.locked);
    if (els.length < 2) return;
    const h = axis === 'h', k = h ? 'x' : 'y', d = h ? 'w' : 'h';
    const s = els.slice().sort((a, b) => a[k] - b[k]);
    st.change('spacing', () => { let pos = s[0][k]; s.forEach((e) => { e[k] = U.round(pos, 1); pos += e[d] + gap; }); }, { scope: 'elements', key: 'spacing' });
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
