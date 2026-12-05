/* Language handling: Hebrew and Arabic, both right-to-left.
   Text is never borrowed from the other language: a missing value returns ''. */

const KEY = 'bio-lang';
const SUPPORTED = ['he', 'ar'];
let ui = {};
const listeners = new Set();

export function getLang() {
  try {
    const l = localStorage.getItem(KEY);
    if (SUPPORTED.includes(l)) return l;
  } catch { /* storage unavailable */ }
  return 'he';
}

export function applyLang(lang = getLang()) {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = 'rtl';
}

export function setLang(lang) {
  if (!SUPPORTED.includes(lang)) return;
  try { localStorage.setItem(KEY, lang); } catch { /* ignore */ }
  applyLang(lang);
  listeners.forEach(fn => fn(lang));
}

export const otherLang = () => (getLang() === 'he' ? 'ar' : 'he');
export const onLangChange = fn => listeners.add(fn);
export const setStrings = strings => { ui = strings || {}; };

export function t(key, vars = {}) {
  const s = (ui[getLang()] || {})[key] ?? '';
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

/* Pick a localized value from {he, ar}; plain strings are language-neutral. */
export function pick(value, lang = getLang()) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  const localized = value[lang];
  return Array.isArray(localized) ? localized.join('\n').trim() : String(localized ?? '').trim();
}

export const hasText = (value, lang = getLang()) => pick(value, lang) !== '';
