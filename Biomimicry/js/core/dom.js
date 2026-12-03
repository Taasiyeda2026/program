/* Small DOM helpers. */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function params() {
  return new URLSearchParams(location.search);
}

/* Normalize text for search: lower case, no Hebrew niqqud or Arabic diacritics. */
export function norm(s) {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[֑-ׇً-ٰٟـ̀-ͯ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

export function debounce(fn, ms = 160) {
  let id;
  return (...a) => { clearTimeout(id); id = setTimeout(() => fn(...a), ms); };
}

/* Scroll position memory, so returning from an organism page lands in the same place. */
const SCROLL_KEY = 'bio-scroll:';
export function rememberScroll() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const save = () => {
    try { sessionStorage.setItem(SCROLL_KEY + location.pathname + location.search, String(scrollY)); } catch { /* ignore */ }
  };
  addEventListener('pagehide', save);
  document.addEventListener('click', e => { if (e.target.closest('a[href]')) save(); }, true);
}
export function restoreScroll() {
  let y = 0;
  try { y = Number(sessionStorage.getItem(SCROLL_KEY + location.pathname + location.search)) || 0; } catch { /* ignore */ }
  if (y) requestAnimationFrame(() => scrollTo(0, y));
}
