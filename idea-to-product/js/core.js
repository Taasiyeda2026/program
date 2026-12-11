/* core.js — shared plumbing for the interactive learning boards (loaded after the main script of idea-to-prd.html).
   It does not replace the page: the boards are extra views over the same saved fields (state.fields), plus a small
   `state.learn` object for the structured items (cards, rankings, journey icons...). Saved work from before this version
   loads unchanged (state.learn is simply created empty) and the storage key / backup format stay `taasiyeda.idea-to-product.v1`. */
(function () {
  'use strict';
  const L = (window.L2P = { mods: {}, handlers: {}, inputs: {}, changes: {}, zones: {}, VERSION: 1 });

  /* ---------- tiny helpers ---------- */
  L.str = (v, n) => (typeof v === 'string' ? v.slice(0, n || 500) : '');
  L.int = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d);
  L.uid = () => 'x' + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 7);
  L.list = (v, max, f) => (Array.isArray(v) ? v.slice(0, max).map(f).filter(Boolean) : []);
  L.pick = (v, allowed, d) => (allowed.includes(v) ? v : d);
  L.hex = (v) => /^#[0-9a-f]{6}$/i.test(v || '');
  L.t = (s) => String(s || '').trim();
  L.plural = (n, one, many) => (n === 1 ? one : many);

  /* extra icons for the boards (the page keeps its own `paths` table) */
  Object.assign(paths, {
    x: '<path d="M6 6l12 12M18 6 6 18"/>', star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    heart: '<path d="M12 21C5 15 3 11 3 8a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 3-2 7-9 13z"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>', cart: '<path d="M3 4h3l2 12h10l2-9H7"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
    cap: '<path d="m2 9 10-5 10 5-10 5zM6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5"/>', paw: '<circle cx="6.5" cy="10" r="2"/><circle cx="10" cy="6" r="2"/><circle cx="14" cy="6" r="2"/><circle cx="17.5" cy="10" r="2"/><path d="M12 12c-3 0-5 3-5 5.5 0 1.6 1.3 2.5 3 2.5 1 0 1.3-.4 2-.4s1 .4 2 .4c1.7 0 3-.9 3-2.5C17 15 15 12 12 12z"/>',
    leaf: '<path d="M5 19C3 10 9 4 20 4c0 11-6 17-15 15zM5 19l9-9"/>', car: '<path d="M4 16v-4l2-5h12l2 5v4zM4 16v2m16-2v2M7 13h.1M17 13h.1"/>', lipstick: '<rect x="9" y="12" width="6" height="9" rx="1"/><path d="M10 12V6l2-3 2 3v6M8 21h8"/>',
    bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>', bag: '<path d="M5 8h14l1 13H4zM8 8V6a4 4 0 0 1 8 0v2"/>', ball: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.5 5.5c4 3 9 3 13 0M5.5 18.5c4-3 9-3 13 0"/>',
    cloud: '<path d="M7 18a4 4 0 0 1-.7-7.9A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/>', pin: '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>', play: '<path d="M7 4l13 8-13 8z"/>', pause: '<path d="M7 4v16M17 4v16"/>',
    screen: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', gift: '<rect x="3" y="8" width="18" height="4"/><path d="M5 12v9h14v-9M12 8v13M12 8c-3-5-7-3-5 0 1 1 3 0 5 0zm0 0c3-5 7-3 5 0-1 1-3 0-5 0z"/>',
    pencil: '<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>', bar: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M8.5 16.5a5 5 0 0 1 7 0M12 20h.01"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', camera: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7l2-3h4l2 3"/><circle cx="12" cy="13" r="3.5"/>', map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>',
    flag2: '<path d="M5 21V4M5 5h13l-2 4 2 4H5"/>', bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>', time: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>', hand: '<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6m0-7a1.5 1.5 0 0 1 3 0v7m0-5a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-3-5a1.5 1.5 0 0 1 2.5-1.5L8 13"/>',
    walk: '<circle cx="13" cy="4" r="2"/><path d="m9 21 2-6-2-3 1-4 3 2 3 1M9 12l-3 2"/>', moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  });

  /* ---------- registering a module: { name, blank(), clean(raw) } ---------- */
  L.register = (name, def) => { L.mods[name] = def; };
  L.blankAll = () => { const o = { v: 1, auto: {} }; for (const [k, m] of Object.entries(L.mods)) o[k] = m.blank(); return o; };
  L.cleanAll = (raw) => {
    const o = L.blankAll(); if (!raw || typeof raw !== 'object') return o;
    for (const [k, m] of Object.entries(L.mods)) { try { o[k] = m.clean(raw[k]); } catch (e) { o[k] = m.blank(); } }
    if (raw.auto && typeof raw.auto === 'object') for (const k of Object.keys(raw.auto)) if (typeof raw.auto[k] === 'string' && /^[a-z_0-9]{1,40}$/.test(k)) o.auto[k] = raw.auto[k].slice(0, 30000);
    return o;
  };
  L.learn = () => state.learn || (state.learn = L.blankAll());

  /* ---------- keep the page's own storage / backup / reset in step ---------- */
  L.install = () => {
    const _fresh = window.fresh, _clean = window.clean;
    window.fresh = function () { const v = _fresh(); v.learn = L.blankAll(); return v; };
    window.clean = function (raw) {
      const v = _clean(raw); v.learn = L.cleanAll(raw && raw.learn);
      if (Array.isArray(raw.journey) && raw.journey.length >= 1 && raw.journey.length <= 20 && raw.journey.length === v.journey.length) raw.journey.forEach((j, i) => { v.journey[i].icon = L.pick(j && j.icon, L.ICONS || [], 'hand'); });
      return v;
    };
    // the state loaded at start-up ran before the boards registered their field keys / `learn`: clean the stored copy again
    try { const raw = JSON.parse(localStorage.getItem(key)); if (raw && typeof raw === 'object') { const c = window.clean(raw); state.learn = c.learn; state.fields = c.fields; state.journey = c.journey; } else state.learn = L.blankAll(); }
    catch (e) { state.learn = L.blankAll(); }
  };

  /* ---------- auto-filled fields: a board may fill a field until the learner edits it by hand ---------- */
  L.sync = (k, v) => {
    const f = state.fields, a = L.learn().auto, cur = f[k] || '';
    v = (L.tr ? L.tr(L.t(v)) : L.t(v)).slice(0, 30000);
    if (cur.trim() && cur !== a[k]) return false;                  // edited by hand: never overwrite
    if (v) { f[k] = v; a[k] = v; } else { delete f[k]; delete a[k]; }
    return true;
  };
  L.isEdited = (k) => !!(state.fields[k] || '').trim() && state.fields[k] !== L.learn().auto[k];
  L.isAuto = (k) => !!(state.fields[k] || '').trim() && state.fields[k] === L.learn().auto[k];
  L.unlock = (k) => { delete state.fields[k]; delete L.learn().auto[k]; };
  L.badge = (k) => (L.isEdited(k) ? '<span class="l-badge edit">נערך ידנית</span>' : L.isAuto(k) ? '<span class="l-badge auto">מולא אוטומטית</span>' : '');

  /* ---------- zones: re-render one part of the page without losing focus or scroll ---------- */
  L.zone = (id, fn) => { L.zones[id] = fn; return `<div class="l-zone" data-zone="${id}">${fn()}</div>`; };
  L.refresh = (...ids) => {
    for (const id of ids) {
      const el = document.querySelector(`[data-zone="${id}"]`), fn = L.zones[id]; if (!el || !fn) continue;
      const a = document.activeElement, fid = a && el.contains(a) ? a.id : '', pos = fid && a.selectionStart != null ? [a.selectionStart, a.selectionEnd] : null;
      el.innerHTML = fn();
      if (fid) { const n = document.getElementById(fid); if (n) { n.focus({ preventScroll: true }); if (pos && n.setSelectionRange) try { n.setSelectionRange(pos[0], pos[1]); } catch (e) { /* not a text field */ } } }
    }
  };
  L.changed = (...zones) => { save(); if (zones.length) L.refresh(...zones); updateProgress(); L.afterChange && L.afterChange(); };

  /* ---------- delegated events:  data-l="mod:action" (click)  data-li="mod:name" (input)  data-lc="mod:name" (change) ---------- */
  L.fieldHooks = [(k) => document.querySelectorAll('[data-badge="' + k + '"]').forEach((n) => { n.innerHTML = L.badge(k); })];
  L.on = (name, fn) => { L.handlers[name] = fn; };
  L.onInput = (name, fn) => { L.inputs[name] = fn; };
  L.onChange = (name, fn) => { L.changes[name] = fn; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-l]'); if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    const h = L.handlers[b.dataset.l]; if (h) { e.preventDefault(); h(b, e); }
  });
  document.addEventListener('input', (e) => { const b = e.target.closest('[data-li]'); const h = b && L.inputs[b.dataset.li]; if (h) h(b, e); });
  document.addEventListener('change', (e) => { const b = e.target.closest('[data-lc]'); const h = b && L.changes[b.dataset.lc]; if (h) h(b, e); });
  document.addEventListener('keydown', (e) => {
    const b = e.target.closest('[data-lk]'); if (!b) return;
    if (e.key === 'Enter' && !e.shiftKey && b.tagName !== 'TEXTAREA') { const h = L.handlers[b.dataset.lk]; if (h) { e.preventDefault(); h(b, e); } }
  });

  /* ---------- small UI pieces ---------- */
  L.chip = (label, on, attrs) => `<button type="button" class="l-chip${on ? ' on' : ''}" aria-pressed="${!!on}" ${attrs || ''}>${on ? ic('check') : ''}${esc(label)}</button>`;
  L.tasks = (list) => {
    const done = list.filter((x) => x[1]).length;
    return `<div class="l-tasks" role="list" aria-label="משימות קצרות בשלב"><span class="l-tasks-count">${done}/${list.length}</span>${list.map(([label, ok]) => `<span class="l-task${ok ? ' done' : ''}" role="listitem">${ok ? ic('check') : '<i></i>'}${esc(label)}</span>`).join('')}</div>`;
  };
  L.empty = (icon, text) => `<div class="l-empty">${ic(icon)}<span>${esc(text)}</span></div>`;
  L.panel = (title, icon, body, sub, cls) => `<section class="card l-panel ${cls || ''}"><div class="card-header">${tile(icon)}<div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div></div>${body}</section>`;
  L.say = (msg) => notify(msg);
  /* a short visual confirmation once a task is completed (no scores, no confetti) */
  L.done = (msg) => { notify('✓ ' + msg); };
  L.safeColor = (c, d) => (L.hex(c) ? c : d);

  /* ---------- the domains learners can choose (used by research, gallery, prompt) ---------- */
  L.DOMAINS = [
    ['makeup', 'איפור וקוסמטיקה', 'lipstick', '#b8437a'], ['school', 'בית ספר ולמידה', 'cap', '#376cc8'], ['shop', 'קניות', 'bag', '#0d8f7a'],
    ['safety', 'בטיחות ותחבורה', 'shield', '#d9652b'], ['pets', 'בעלי חיים', 'paw', '#4a8f2c'], ['nature', 'טבע וסביבה', 'leaf', '#198754'],
    ['health', 'בריאות ופנאי', 'heart', '#c0364b'], ['sport', 'ספורט', 'ball', '#7356c8'], ['tech', 'טכנולוגיה', 'screen', '#176b9d'], ['community', 'קהילה וחברה', 'team', '#8a5a14'],
  ];
  L.domain = (id) => L.DOMAINS.find((d) => d[0] === id);
  L.ICONS = ['home', 'search', 'user', 'phone', 'screen', 'cart', 'bag', 'gift', 'heart', 'star', 'bell', 'camera', 'chat', 'map', 'pin', 'clock', 'check', 'book', 'bulb', 'spark', 'pencil', 'image', 'bar', 'lock', 'wifi', 'bolt', 'flag2', 'hand', 'walk', 'globe', 'team', 'mic'];
  L.ICON_LABELS = { home: 'בית', search: 'חיפוש', user: 'משתמש', phone: 'טלפון', screen: 'מסך', cart: 'עגלה', bag: 'קנייה', gift: 'מתנה', heart: 'אהבתי', star: 'מועדפים', bell: 'התראה', camera: 'צילום', chat: 'שיחה', map: 'מפה', pin: 'מיקום', clock: 'זמן', check: 'אישור', book: 'למידה', bulb: 'רעיון', spark: 'המלצה', pencil: 'כתיבה', image: 'תמונה', bar: 'נתונים', lock: 'פרטיות', wifi: 'חיבור', bolt: 'מהיר', flag2: 'יעד', hand: 'פעולה', walk: 'בדרך', globe: 'עולם', team: 'קהילה', mic: 'קול' };

  // Each workspace has one active activity; saved project data remains in the existing state model.
  const workspaceTabs = Object.create(null);
  L.workspace = (key, tabs) => {
    const index = Math.min(tabs.length-1, Math.max(0, workspaceTabs[key] || 0));
    return '<section class="l-workspace"><nav class="l-workspace-tabs" aria-label="'+esc(L.s('פעילויות בשלב','أنشطة المرحلة'))+'">'+
      tabs.map((t,i)=>'<button type="button" class="l-workspace-tab '+(index===i?'on':'')+'" data-l="ws:tab" data-k="'+esc(key)+'" data-i="'+i+'" aria-pressed="'+(index===i)+'">'+ic(t[1])+'<span>'+esc(t[0])+'</span></button>').join('')+
      '</nav><div class="l-workspace-body">'+tabs[index][2]()+'</div><div class="l-workspace-controls">'+
      (index>0?'<button type="button" class="btn small" data-l="ws:tab" data-k="'+esc(key)+'" data-i="'+(index-1)+'">'+L.s('הפעילות הקודמת','النشاط السابق')+'</button>':'')+
      '<span>'+L.s('פעילות','نشاط')+' '+(index+1)+' / '+tabs.length+'</span>'+
      (index<tabs.length-1?'<button type="button" class="btn primary small" data-l="ws:tab" data-k="'+esc(key)+'" data-i="'+(index+1)+'">'+L.s('הפעילות הבאה','النشاط التالي')+' '+ic('left')+'</button>':'')+
      '</div></section>';
  };
  L.on('ws:tab', b=>{workspaceTabs[b.dataset.k]=Number(b.dataset.i)||0; render(true);});
  L.productKinds = [['אפליקציה','phone'],['אתר או מערכת דיגיטלית','screen'],['מוצר פיזי','bag'],['מוצר אחר','bulb']];
  L.isDigital = () => ['אפליקציה','אתר או מערכת דיגיטלית'].includes(val('kind'));
})();
