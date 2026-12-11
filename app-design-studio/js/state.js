/* state.js — the single source of truth: project model, validation/migration, selection and change events.
   Schema is documented in docs/DATA-MODEL.md. Bump SCHEMA and extend migrate() when the model changes. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util;
  const SCHEMA = 2;
  const FORMAT = 'taasiyeda-app-design-studio';
  const LIMITS = { screens: 30, elements: 800, text: 2000, items: 4000, name: 80 };
  const FONTS = ['sans', 'serif', 'rounded', 'mono'];
  const TOKENS = ['primary', 'secondary', 'text', 'bg', 'button', 'surface', 'tint', 'muted', 'line', 'accent'];
  const FINISHES = ['plain', 'pearl', 'glass', 'metal'];
  const LINK_TYPES = ['none', 'screen', 'back', 'next', 'prev', 'start'];

  const DEFAULT_PALETTE = { primary: '#6947B5', secondary: '#E1D7F5', text: '#23243D', bg: '#F9F8FC', button: '#6947B5' };

  const isColor = (c) => typeof c === 'string' && (U.isHex(c) || (/^@[a-z]+$/.test(c) && TOKENS.includes(c.slice(1))));
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const idOk = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{3,40}$/.test(v);

  /* ---- property validators: anything not listed here is dropped on load ---- */
  const PROPS = {
    text: (v) => str(v, LIMITS.text), text2: (v) => str(v, LIMITS.text), text3: (v) => str(v, LIMITS.text), items: (v) => str(v, LIMITS.items),
    fill: (v) => (v === 'transparent' || isColor(v) ? v : undefined), color: (v) => (isColor(v) ? v : undefined), stroke: (v) => (isColor(v) ? v : undefined),
    strokeW: (v) => (typeof v === 'number' && isFinite(v) ? U.clamp(v, 0, 24) : undefined),
    radius: (v) => (typeof v === 'number' && isFinite(v) ? U.clamp(v, 0, 400) : undefined),
    opacity: (v) => (typeof v === 'number' && isFinite(v) ? U.clamp(v, 0, 1) : undefined),
    shadow: (v) => (Number.isInteger(v) ? U.clamp(v, 0, 3) : undefined),
    font: (v) => (FONTS.includes(v) ? v : undefined),
    fontSize: (v) => (typeof v === 'number' && isFinite(v) ? U.clamp(v, 8, 120) : undefined),
    bold: (v) => (typeof v === 'boolean' ? v : undefined),
    align: (v) => (['start', 'center', 'end'].includes(v) ? v : undefined),
    icon: (v) => (typeof v === 'string' && /^[a-z0-9-]{1,30}$/.test(v) ? v : undefined),
    imageId: (v) => (idOk(v) ? v : undefined),
    value: (v) => (typeof v === 'number' && isFinite(v) ? U.clamp(v, -100000, 100000) : undefined),
    sel: (v) => (Number.isInteger(v) ? U.clamp(v, 0, 50) : undefined),
    fit: (v) => (typeof v === 'boolean' ? v : undefined),
    finish: (v) => (FINISHES.includes(v) ? v : undefined),
    tone: (v) => (v === 'light' || v === 'dark' ? v : undefined),
  };
  ADS.PROP_KEYS = Object.keys(PROPS);

  /* ---------- creation ---------- */
  function newScreen(name, lang) {
    return { id: U.uid('scr_'), name: name || ADS.i18n.t('screen.default'), bg: '@bg', elements: [], groups: {} };
  }
  function newProject(opts) {
    opts = opts || {};
    const lang = opts.lang || 'he';
    const now = new Date().toISOString();
    const s = newScreen(ADS.i18n.t('screen.n', { n: 1 }), lang);
    return {
      schema: SCHEMA, app: FORMAT, id: U.uid('prj_'), name: opts.name || ADS.i18n.t('project.default'), lang,
      createdAt: now, updatedAt: now,
      brand: { name: '', slogan: '', audience: '', purpose: '', logo: null, logoSpec: null, font: 'sans', corners: 'soft', palette: Object.assign({}, DEFAULT_PALETTE), extra: [] },
      device: { w: 390, h: 844, statusBar: true },
      settings: { grid: false, gridSize: 8, snap: true, guides: true },
      startScreenId: s.id,
      screens: [s],
      assets: {},
      meta: { template: '', product: null, sourceKey: '' },
    };
  }

  /* ---------- migration + validation (used for storage, import, integration, examples) ---------- */
  function migrate(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('invalid');
    const v = raw.schema == null ? 1 : raw.schema;
    if (!Number.isInteger(v) || v < 1) throw new Error('invalid');
    if (v > SCHEMA) throw new Error('newer');
    // v1 -> v2: screens gained `groups` (parent map for nested groups). v1 data has none; sanitizeProject() derives it.
    return raw;
  }

  /* Nested groups: element.group = innermost group id; screen.groups = { groupId: parentGroupId | null }.
     normGroups() repairs the map (unknown ids, cycles, empty groups) and is run after every structural change. */
  function normGroups(s) {
    const g = s.groups && typeof s.groups === 'object' ? s.groups : (s.groups = {});
    s.elements.forEach((e) => { if (e.group && !(e.group in g)) g[e.group] = null; });
    for (const k of Object.keys(g)) { if (g[k] != null && (!(g[k] in g) || g[k] === k)) g[k] = null; }
    for (const k of Object.keys(g)) {            // break cycles
      const seen = new Set([k]); let c = g[k];
      while (c != null) { if (seen.has(c)) { g[k] = null; break; } seen.add(c); c = g[c]; }
    }
    // drop groups that contain nothing, and groups with a single child (nothing to group) are kept deliberately
    const used = new Set();
    s.elements.forEach((e) => { let c = e.group; while (c != null && !used.has(c)) { used.add(c); c = g[c]; } });
    for (const k of Object.keys(g)) if (!used.has(k)) delete g[k];
    return s;
  }

  function sanitizeLink(l, screenIds) {
    if (!l || typeof l !== 'object' || !LINK_TYPES.includes(l.type) || l.type === 'none') return null;
    const o = { type: l.type };
    if (l.type === 'screen') { if (typeof l.target !== 'string') return null; o.target = l.target.slice(0, 40); }
    return o;
  }

  function sanitizeProject(raw) {
    raw = raw && raw.format === FORMAT && raw.project ? raw.project : raw;
    raw = migrate(raw);
    if (!Array.isArray(raw.screens) || !raw.screens.length) throw new Error('invalid');
    const warnings = [];
    const p = newProject({ lang: raw.lang === 'ar' ? 'ar' : 'he', name: str(raw.name, LIMITS.name) || undefined });
    p.id = idOk(raw.id) ? raw.id : U.uid('prj_');
    p.createdAt = typeof raw.createdAt === 'string' ? raw.createdAt.slice(0, 40) : p.createdAt;
    p.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt.slice(0, 40) : p.updatedAt;
    // brand
    const b = raw.brand || {};
    p.brand.name = str(b.name, 80); p.brand.slogan = str(b.slogan, 160); p.brand.audience = str(b.audience, 400); p.brand.purpose = str(b.purpose, 600);
    if (b.palette && typeof b.palette === 'object') for (const k of Object.keys(DEFAULT_PALETTE)) if (U.isHex(b.palette[k])) p.brand.palette[k] = b.palette[k];
    if (Array.isArray(b.extra)) p.brand.extra = b.extra.filter(U.isHex).slice(0, 8);
    if (b.logo && typeof b.logo === 'object') {
      if (b.logo.kind === 'svg' && typeof b.logo.svg === 'string') { const c = U.sanitizeSVG(b.logo.svg); if (c) p.brand.logo = { kind: 'svg', svg: c }; }
      else if (b.logo.kind === 'asset' && idOk(b.logo.assetId)) p.brand.logo = { kind: 'asset', assetId: b.logo.assetId };
    }
    if (b.logoSpec && ADS.logo) p.brand.logoSpec = ADS.logo.cleanSpec(b.logoSpec);
    if (p.brand.logoSpec && !p.brand.logo) p.brand.logoSpec = null;            // the editable spec only makes sense next to its picture
    p.brand.font = FONTS.includes(b.font) ? b.font : 'sans';
    p.brand.corners = ['sharp', 'soft', 'round'].includes(b.corners) ? b.corners : 'soft';
    if (raw.device && typeof raw.device === 'object') {
      p.device.statusBar = raw.device.statusBar !== false;
    }
    if (raw.settings && typeof raw.settings === 'object') {
      p.settings.grid = raw.settings.grid === true; p.settings.snap = raw.settings.snap !== false; p.settings.guides = raw.settings.guides !== false;
      p.settings.gridSize = [4, 8, 16].includes(raw.settings.gridSize) ? raw.settings.gridSize : 8;
    }
    // assets
    if (raw.assets && typeof raw.assets === 'object') {
      for (const k of Object.keys(raw.assets).slice(0, 200)) {
        const a = raw.assets[k];
        if (!idOk(k) || !a || !U.isDataImage(a.data)) { warnings.push('asset:' + k); continue; }
        p.assets[k] = { id: k, name: str(a.name, 120), mime: a.data.slice(5, a.data.indexOf(';')), w: U.num(a.w, 0), h: U.num(a.h, 0), data: a.data };
      }
    }
    if (p.brand.logo && p.brand.logo.kind === 'asset' && !p.assets[p.brand.logo.assetId]) p.brand.logo = null;
    // screens
    p.screens = [];
    const seen = new Set(), elSeen = new Set();
    for (const rs of raw.screens.slice(0, LIMITS.screens)) {
      if (!rs || typeof rs !== 'object') continue;
      let id = idOk(rs.id) && !seen.has(rs.id) ? rs.id : U.uid('scr_');
      seen.add(id);
      const s = { id, name: str(rs.name, LIMITS.name) || ADS.i18n.t('screen.default'), bg: isColor(rs.bg) ? rs.bg : '@bg', ...(FINISHES.includes(rs.finish) ? { finish: rs.finish } : {}), elements: [], groups: {} };
      for (const re of (Array.isArray(rs.elements) ? rs.elements : []).slice(0, LIMITS.elements)) {
        if (!re || typeof re !== 'object') continue;
        if (!ADS.registry || !ADS.registry.get(re.type)) { warnings.push('type:' + re.type); continue; }
        let eid = idOk(re.id) && !elSeen.has(re.id) ? re.id : U.uid('el_');
        elSeen.add(eid);
        const el = {
          id: eid, type: re.type, name: str(re.name, LIMITS.name),
          x: U.clamp(U.num(re.x, 0), -2000, 4000), y: U.clamp(U.num(re.y, 0), -2000, 6000),
          w: U.clamp(U.num(re.w, 100), 8, 3000), h: U.clamp(U.num(re.h, 40), 8, 4000),
          rot: U.clamp(U.num(re.rot, 0), -360, 360),
          locked: re.locked === true, hidden: re.hidden === true,
          group: idOk(re.group) ? re.group : null,
          props: {}, link: sanitizeLink(re.link), itemTargets: [],
        };
        if (re.props && typeof re.props === 'object') for (const k of Object.keys(PROPS)) { if (Object.prototype.hasOwnProperty.call(re.props, k)) { const v = PROPS[k](re.props[k]); if (v !== undefined) el.props[k] = v; } }
        if (el.props.imageId && !p.assets[el.props.imageId]) delete el.props.imageId;
        if (Array.isArray(re.itemTargets)) el.itemTargets = re.itemTargets.slice(0, 12).map((t) => (typeof t === 'string' ? t.slice(0, 40) : ''));
        s.elements.push(el);
      }
      if (rs.groups && typeof rs.groups === 'object') for (const k of Object.keys(rs.groups).slice(0, 400)) if (idOk(k)) s.groups[k] = idOk(rs.groups[k]) ? rs.groups[k] : null;
      normGroups(s);
      p.screens.push(s);
    }
    if (!p.screens.length) throw new Error('invalid');
    p.startScreenId = seen.has(raw.startScreenId) || p.screens.some((s) => s.id === raw.startScreenId) ? raw.startScreenId : p.screens[0].id;
    // meta (example descriptions)
    if (raw.meta && typeof raw.meta === 'object') {
      p.meta.template = str(raw.meta.template, 60);
      p.meta.sourceKey = str(raw.meta.sourceKey, 120);   // which host hand-over created this project (see integration.js)
      const pr = raw.meta.product;
      if (pr && typeof pr === 'object') {
        p.meta.product = {
          need: str(pr.need, 600), audience: str(pr.audience, 400), goal: str(pr.goal, 400),
          actions: Array.isArray(pr.actions) ? pr.actions.slice(0, 10).map((x) => str(x, 200)) : [],
          journey: Array.isArray(pr.journey) ? pr.journey.slice(0, 10).map((x) => str(x, 300)) : [],
        };
      }
    }
    return { project: p, warnings };
  }

  /* ---------- store ---------- */
  const listeners = {};
  const S = (ADS.store = {
    SCHEMA, FORMAT, DEFAULT_PALETTE, LIMITS, FONTS, TOKENS, FINISHES,
    project: null, sel: [], activeId: null, dirty: false,
    newProject, newScreen, sanitizeProject, normGroups,
    focus: null,   // group the user has "entered" (null = top level)

    on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); return () => { listeners[evt] = listeners[evt].filter((f) => f !== fn); }; },
    emit(evt, data) { (listeners[evt] || []).slice().forEach((f) => { try { f(data); } catch (e) { console.error('[store]', evt, e); } }); },

    snapshot(proj) {
      const p = proj || S.project;
      return JSON.stringify({ name: p.name, lang: p.lang, brand: p.brand, device: p.device, settings: p.settings, startScreenId: p.startScreenId, screens: p.screens, meta: p.meta });
    },
    restore(json) {
      const o = JSON.parse(json), p = S.project;
      Object.assign(p, o);
      const ids = new Set();
      p.screens.forEach((s) => s.elements.forEach((e) => ids.add(e.id)));
      S.sel = S.sel.filter((id) => ids.has(id)); S.focus = null;
      if (!p.screens.some((s) => s.id === S.activeId)) S.activeId = p.screens[0].id;
      S.dirty = true;
      S.emit('change', { scope: 'all', fromHistory: true });
      S.emit('selection', S.sel);
      S.emit('active', S.activeId);
      S.emit('history');
    },

    setProject(p, opts) {
      S.project = p;
      S.sel = []; S.focus = null;
      S.activeId = p.screens.some((s) => s.id === p.startScreenId) ? p.startScreenId : p.screens[0].id;
      S.history = ADS.History(S.snapshot, S.restore);
      S.history.reset(S.snapshot());
      S.dirty = !!(opts && opts.dirty);
      S.emit('project', p);
      S.emit('change', { scope: 'all', loaded: true });
      S.emit('selection', S.sel);
      S.emit('active', S.activeId);
      S.emit('history');
    },

    screen(id) { return S.project.screens.find((s) => s.id === (id || S.activeId)); },
    findEl(id) {
      for (const s of S.project.screens) { const i = s.elements.findIndex((e) => e.id === id); if (i >= 0) return { el: s.elements[i], screen: s, index: i }; }
      return null;
    },
    selected() { const s = S.screen(); return s ? s.elements.filter((e) => S.sel.includes(e.id)) : []; },

    /* ---- nested groups ---- */
    /* group ids of an element, innermost first */
    chain(scr, el) { const out = [], g = scr.groups || {}; let c = el.group; while (c != null && !out.includes(c)) { out.push(c); c = g[c]; } return out; },
    /* the "unit" an element belongs to at the current focus level: a group id, or null when the element itself is the unit */
    unitOf(scr, el, focus) {
      const ch = S.chain(scr, el);
      if (focus == null || !ch.includes(focus)) return ch.length ? ch[ch.length - 1] : null;
      const i = ch.indexOf(focus);
      return i === 0 ? null : ch[i - 1];
    },
    members(scr, gid) { return scr.elements.filter((e) => S.chain(scr, e).includes(gid)); },
    /* expand ids so that whole units (groups at the current level) are selected */
    expand(ids, scr, focus) {
      scr = scr || S.screen();
      const out = new Set(ids), byId = new Map(scr.elements.map((e) => [e.id, e]));
      for (const id of ids) {
        const e = byId.get(id); if (!e) continue;
        const u = S.unitOf(scr, e, focus);
        if (u) S.members(scr, u).forEach((m) => out.add(m.id));
      }
      return scr.elements.filter((e) => out.has(e.id)).map((e) => e.id);
    },
    /* the units of the current selection: [{group:id|null, ids:[…]}] */
    units(scr, ids, focus) {
      scr = scr || S.screen(); ids = ids || S.sel;
      const seen = new Map();
      for (const e of scr.elements) {
        if (!ids.includes(e.id)) continue;
        const u = S.unitOf(scr, e, focus);
        const key = u || e.id;
        if (!seen.has(key)) seen.set(key, { group: u, ids: [] });
        seen.get(key).ids.push(e.id);
      }
      return [...seen.values()];
    },
    setFocus(gid) { if ((gid || null) === S.focus) return; S.focus = gid || null; S.emit('focus', S.focus); },

    select(ids, mode) {
      let next;
      ids = ids || [];
      const sc = S.screen();
      if (mode === 'add') next = Array.from(new Set([...S.sel, ...ids]));
      else if (mode === 'toggle') {
        next = S.sel.slice();
        const exp = sc ? S.expand(ids, sc, S.focus) : ids;
        const allIn = exp.every((id) => next.includes(id));
        for (const id of exp) { const i = next.indexOf(id); if (allIn) { if (i >= 0) next.splice(i, 1); } else if (i < 0) next.push(id); }
      } else next = ids.slice();
      // leaving the entered group (selection outside it) returns to the top level
      if (S.focus && sc) {
        const inside = next.every((id) => { const e = sc.elements.find((x) => x.id === id); return e && S.chain(sc, e).includes(S.focus); });
        if (!inside || !next.length) S.focus = null;
      }
      // grouped elements always select together (at the current focus level)
      if (sc) next = S.expand(next, sc, S.focus);
      if (next.length === S.sel.length && next.every((x, i) => x === S.sel[i])) return;
      S.sel = next;
      S.emit('selection', S.sel);
    },
    setActive(id) {
      if (id === S.activeId || !S.project.screens.some((s) => s.id === id)) return;
      S.activeId = id; S.sel = []; S.focus = null;
      S.emit('active', id); S.emit('selection', S.sel);
    },

    /* lightweight update while dragging: re-render but don't record history */
    live(fn, info) { fn(S.project); S.emit('live', info || { scope: 'elements' }); },
    /* record the current state into history and mark dirty */
    commit(label, opts) {
      opts = opts || {};
      S.project.updatedAt = new Date().toISOString();
      const rec = S.history.push(label, opts.key);
      S.dirty = true;
      S.emit('change', { scope: opts.scope || 'elements', screenId: opts.screenId, label });
      S.emit('history');
      return rec;
    },
    change(label, fn, opts) { fn(S.project); return S.commit(label, opts); },
    undo() { if (S.history.undo()) { S.project.updatedAt = new Date().toISOString(); return true; } return false; },
    redo() { if (S.history.redo()) { S.project.updatedAt = new Date().toISOString(); return true; } return false; },

    addAsset(info) {
      const id = U.uid('img_');
      S.project.assets[id] = { id, name: (info.name || '').slice(0, 120), mime: info.mime, w: info.w || 0, h: info.h || 0, data: info.data };
      return id;
    },
    /* drop assets nobody references (only called on load/clean-up, never during editing so undo stays safe) */
    gcAssets() {
      const used = new Set();
      const p = S.project;
      p.screens.forEach((s) => s.elements.forEach((e) => { if (e.props.imageId) used.add(e.props.imageId); }));
      if (p.brand.logo && p.brand.logo.kind === 'asset') used.add(p.brand.logo.assetId);
      let n = 0;
      for (const k of Object.keys(p.assets)) if (!used.has(k)) { delete p.assets[k]; n++; }
      return n;
    },
  });
})();
