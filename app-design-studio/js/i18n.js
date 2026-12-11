/* i18n.js — UI strings live in locales/*.json (never in code). Hebrew is the default, Arabic is supported.
   Component names and sample content are bilingual data kept beside each component definition ({he, ar}). */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const dicts = {};
  const I = (ADS.i18n = {
    lang: 'he',
    langs: { he: { dir: 'rtl', name: 'עברית' }, ar: { dir: 'rtl', name: 'العربية' } },
    dicts,
    async load() {
      const base = new URL('locales/', document.baseURI).href;
      for (const l of Object.keys(I.langs)) {
        const r = await fetch(base + l + '.json', { cache: 'no-cache' });
        if (!r.ok) throw new Error('locale ' + l + ' ' + r.status);
        dicts[l] = await r.json();
      }
    },
    set(lang) {
      if (!I.langs[lang]) lang = 'he';
      I.lang = lang;
      document.documentElement.lang = lang;
      document.documentElement.dir = I.langs[lang].dir;
      I.apply(document);
    },
    /* t('key', {n: 3}) */
    t(key, vars, lang) {
      let s = (dicts[lang || I.lang] && dicts[lang || I.lang][key]);
      if (s == null) s = dicts.he && dicts.he[key];
      if (s == null) s = key;
      if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
      return s;
    },
    /* pick a language variant out of a {he, ar} pair, a [he, ar] array, or a plain string */
    pick(v, lang) {
      lang = lang || I.lang;
      if (v == null) return '';
      if (typeof v === 'string') return v;
      if (Array.isArray(v)) return (lang === 'ar' ? v[1] : v[0]) || v[0] || '';
      return v[lang] || v.he || '';
    },
    /* translate declarative attributes inside a root: data-i18n, data-i18n-title, data-i18n-aria, data-i18n-ph */
    apply(root) {
      root.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = I.t(n.getAttribute('data-i18n')); });
      root.querySelectorAll('[data-i18n-title]').forEach((n) => { n.title = I.t(n.getAttribute('data-i18n-title')); });
      root.querySelectorAll('[data-i18n-aria]').forEach((n) => { n.setAttribute('aria-label', I.t(n.getAttribute('data-i18n-aria'))); });
      root.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.setAttribute('placeholder', I.t(n.getAttribute('data-i18n-ph'))); });
    },
  });
  ADS.t = (k, v) => I.t(k, v);
})();
