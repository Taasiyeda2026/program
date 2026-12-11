/* i18n.js — Hebrew / Arabic for the whole learning environment.
   Hebrew is the source language of every text in the page and in the boards. Arabic is produced by `L.tr()`:
   a dictionary of Hebrew fragments (js/i18n-ar.js, longest fragment first) plus a few patterns for sentences with numbers.
   The same translator runs on the screen (a MutationObserver keeps zones, dialogs and toasts translated), on text the boards
   generate for the learners' fields (L.sync), and on exported files. Text typed by the learners is never touched:
   inputs, textareas and anything marked [data-notr] are skipped. The chosen language is stored in its own key, so the
   saved work (storage key taasiyeda.idea-to-product.v1) is unchanged. */
(function () {
  'use strict';
  const L = window.L2P;
  const KEY = 'taasiyeda.idea-to-product.lang';
  const HEB = /[֐-׿]/, isHeb = (c) => !!c && /[֐-׿]/.test(c);

  let lang = 'he';
  try { if (localStorage.getItem(KEY) === 'ar') lang = 'ar'; } catch (e) { /* storage unavailable: stay Hebrew */ }
  const q = /[?&]lang=(ar|he)\b/.exec(location.search); if (q) lang = q[1];
  L.lang = lang;
  L.isAr = () => L.lang === 'ar';
  /* pick the text for the current language (used by the boards when they build text from pieces) */
  L.s = (he, ar) => (L.lang === 'ar' && ar != null ? ar : he);

  /* ---------- dictionary ---------- */
  const exact = new Map(), buckets = Object.create(null), cache = new Map();
  let built = false;
  const addPair = (he, ar) => { if (!he || exact.has(he)) return; exact.set(he, ar); (buckets[he[0]] || (buckets[he[0]] = [])).push([he, ar]); };
  const build = () => {
    if (built) return; built = true;
    for (const [he, ar] of L.AR || []) addPair(he, ar);
    for (const k of Object.keys(buckets)) buckets[k].sort((a, b) => b[0].length - a[0].length);
  };
  for (const [h, a] of [['א', 'أ'], ['ב', 'ب'], ['ג', 'ج'], ['ד', 'د']]) exact.set(h, a);
  L.addAr = (pairs) => { for (const [he, ar] of pairs) addPair(he, ar); for (const k of Object.keys(buckets)) buckets[k].sort((a, b) => b[0].length - a[0].length); cache.clear(); };

  const PART = { 'א': 'الأول', 'ב': 'الثاني', 'ג': 'الثالث', 'ד': 'الرابع' };
  /* sentences with numbers: [pattern, replacement] */
  const PATTERNS = [
    [/חלק ([אבגד])׳/g, (m, p) => 'الجزء ' + PART[p]],
    [/(\d+)\/(\d+) משימות/g, (m, a, b) => a + '/' + b + ' مهام'],
    [/(^|\n)([קתימבה]) — /g, (m, p, c) => p + ({ 'ק': 'ص', 'ת': 'و', 'י': 'ي', 'מ': 'ن', 'ב': 'ث', 'ה': 'ح' })[c] + ' — '],
  ];
  L.addPatterns = (list) => { for (const p of list) PATTERNS.push(p); cache.clear(); };

  const scan = (s) => {
    let out = '', i = 0;
    while (i < s.length) {
      const b = buckets[s[i]]; let hit = false;
      if (b) {
        for (const [he, ar] of b) {
          if (!s.startsWith(he, i)) continue;
          if (he.length < 8) { const p = s[i - 1], n = s[i + he.length]; if (isHeb(p) || (isHeb(n) && isHeb(he[he.length - 1]))) continue; }
          out += ar; i += he.length; hit = true; break;
        }
      }
      if (!hit) { out += s[i]; i++; }
    }
    return out;
  };

  /* Hebrew → Arabic (identity in Hebrew mode or when there is no Hebrew in the text) */
  L.tr = (s) => {
    if (L.lang !== 'ar' || typeof s !== 'string' || !HEB.test(s)) return s;
    if (cache.has(s)) return cache.get(s);
    build();
    let r;
    const lead = /^\s*/.exec(s)[0], tail = /\s*$/.exec(s)[0], core = s.slice(lead.length, s.length - tail.length);
    if (exact.has(core)) r = lead + exact.get(core) + tail;
    else { let t = s; for (const [re, fn] of PATTERNS) t = t.replace(re, fn); r = scan(t); }
    if (cache.size > 20000) cache.clear();
    cache.set(s, r);
    return r;
  };
  /* text between the tags of an HTML string (exports) */
  L.trHtml = (html) => String(html).split(/(<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]+>)/i).map((part, i) => {
    if (i % 2) { return /^<(?!style|script)/i.test(part) ? part.replace(/(\s(?:title|alt|aria-label|placeholder)=")([^"]*)"/g, (m, a, v) => a + L.tr(v) + '"') : part; }
    return L.tr(part);
  }).join('');

  /* ---------- the screen ---------- */
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'NOSCRIPT', 'CODE']);
  const textRec = new WeakMap(), attrRec = new WeakMap();
  const skipEl = (el) => !el || SKIP.has(el.tagName) || (el.closest && el.closest('[data-notr],[contenteditable="true"]'));
  const skipAttr = (el) => !el || (el.closest && el.closest('[data-notr]'));

  const doText = (n) => {
    const v = n.nodeValue, rec = textRec.get(n);
    if (rec && v === rec.ar) return;
    if (!HEB.test(v) || skipEl(n.parentElement)) return;
    const ar = L.tr(v); if (ar === v) return;
    textRec.set(n, { he: v, ar }); n.nodeValue = ar;
  };
  const doAttrs = (el) => {
    if (el.nodeType !== 1 || skipAttr(el)) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a); if (v == null || !HEB.test(v)) continue;
      const rec = attrRec.get(el) || {}; if (rec[a] && rec[a].ar === v) continue;
      const ar = L.tr(v); if (ar === v) continue;
      rec[a] = { he: v, ar }; attrRec.set(el, rec); el.setAttribute(a, ar);
    }
  };
  const tree = (root) => {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (skipAttr(root)) return; doAttrs(root); }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => (n.nodeType === 1 && (n.tagName === 'SCRIPT' || n.tagName === 'STYLE') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  };
  const restore = () => {
    const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) { const r = textRec.get(n); if (r && n.nodeValue === r.ar) n.nodeValue = r.he; textRec.delete(n); }
      else { const r = attrRec.get(n); if (r) for (const a of Object.keys(r)) if (n.getAttribute(a) === r[a].ar) n.setAttribute(a, r[a].he); attrRec.delete(n); }
    }
  };

  let obs = null;
  const observe = () => {
    if (obs || typeof MutationObserver === 'undefined') return;
    obs = new MutationObserver((list) => {
      if (L.lang !== 'ar') return;
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach((n) => tree(n));
        else if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
      }
    });
    obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  };

  /* ---------- confirm / alert / downloads / copy ---------- */
  const _confirm = window.confirm.bind(window), _alert = window.alert.bind(window);
  window.confirm = (m) => _confirm(L.tr(m));
  window.alert = (m) => _alert(L.tr(m));
  if (typeof window.download === 'function') {
    const _dl = window.download;
    window.download = function (name, content, mime) {
      if (L.lang === 'ar') {
        name = L.tr(name);
        if (/^text\/html/.test(mime || '')) content = L.trHtml(content).replace('<html lang="he" dir="rtl">', '<html lang="ar" dir="rtl">');
        else if (/^text\/plain/.test(mime || '')) content = L.tr(content);
      }
      return _dl(name, content, mime);
    };
  }
  /* screens of the older composer start with Hebrew sample texts: create them in the learner's language */
  if (typeof window.studioNew === 'function') {
    const _sn = window.studioNew;
    window.studioNew = function (t) { const s = _sn(t); if (L.lang === 'ar') { s.name = L.tr(s.name); (s.items || []).forEach((it) => { it.text = L.tr(it.text); }); } return s; };
  }
  if (typeof window.copyText === 'function') { const _cp = window.copyText; window.copyText = (t) => _cp(L.tr(t)); }

  /* ---------- the language switch ---------- */
  const apply = () => {
    const ar = L.lang === 'ar';
    document.documentElement.lang = ar ? 'ar' : 'he'; document.documentElement.dir = 'rtl';
    document.documentElement.classList.toggle('lang-ar', ar);
    const t = document.querySelector('title'); if (t) { if (!t.dataset.he) t.dataset.he = t.textContent; t.textContent = ar ? L.tr(t.dataset.he) : t.dataset.he; }
    const b = document.getElementById('lLangBtn');
    if (b) {
      b.dataset.notr = '1';
      b.innerHTML = '<span aria-hidden="true">' + (ar ? 'עב' : 'ع') + '</span>';
      b.setAttribute('aria-label', ar ? 'החלפת שפה לעברית' : 'تبديل اللغة إلى العربية'); b.title = ar ? 'עברית' : 'العربية'; b.lang = ar ? 'he' : 'ar';
    }
  };
  /* the composer's own starter screens are created before the language is known: translate the untouched sample texts */
  const fixStudio = () => {
    if (L.lang !== 'ar' || typeof state === 'undefined' || !state.studio || !Array.isArray(state.studio.screens)) return;
    build();
    const t = (x) => (typeof x === 'string' && exact.has(x.trim()) ? exact.get(x.trim()) : x);
    for (const s of state.studio.screens) { s.name = t(s.name); for (const it of s.items || []) it.text = t(it.text); }
  };
  L.resyncAll = () => {
    fixStudio();
    for (const f of ['syncResearch', 'syncSpec', 'syncPrompt', 'syncPitch']) if (typeof L[f] === 'function') { try { L[f](); } catch (e) { /* a board that is not ready yet */ } }
  };
  L.setLang = (code) => {
    code = code === 'ar' ? 'ar' : 'he';
    if (code === L.lang && document.documentElement.lang === code) return;
    if (L.lang === 'ar') restore();
    L.lang = code;
    try { localStorage.setItem(KEY, code); } catch (e) { /* ignore */ }
    apply();
    L.resyncAll();
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
    if (code === 'ar') { tree(document.documentElement); observe(); }
    document.dispatchEvent(new CustomEvent('l2p:lang', { detail: code }));
  };

  L.initLang = () => {
    /* Arabic is dormant for now: the switch appears only when the page is opened with ?lang=ar (or Arabic was chosen before) */
    const top = document.querySelector('.top-actions');
    if (top && !document.getElementById('lLangBtn') && (q || L.lang === 'ar')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'lLangBtn'; b.className = 'btn small l-top-lang'; b.dataset.l = 'lang:toggle';
      top.insertBefore(b, top.firstChild);
    }
    L.on('lang:toggle', () => L.setLang(L.lang === 'ar' ? 'he' : 'ar'));
    apply();
    fixStudio();
    if (L.lang === 'ar') { tree(document.documentElement); observe(); }
  };
})();
