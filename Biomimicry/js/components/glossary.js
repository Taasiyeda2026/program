/* Researcher's glossary: marks glossary terms inside text and opens a short explanation. */

import { esc } from '../core/dom.js';
import { pick, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';

function formsOf(entry, lang) {
  const extra = (entry.forms && entry.forms[lang]) || [];
  return [...new Set([...extra, pick(entry.term, lang)].filter(Boolean))].sort((a, b) => b.length - a.length);
}

function isLetter(ch) {
  return Boolean(ch) && /\p{L}/u.test(ch);
}

/* Hebrew proclitics (בבית, ללחץ…) and common Arabic proclitic letters before a word. */
const HE_PROCLITICS = new Set('הובלמכש');
const AR_PROCLITICS = new Set('وبفككل');

function isProclitic(ch) {
  return HE_PROCLITICS.has(ch) || AR_PROCLITICS.has(ch);
}

/* Strip niqqud / Arabic harakat so pointed and unpointed forms still match. */
function stripMarks(s) {
  return String(s || '').normalize('NFD').replace(/\p{M}+/gu, '');
}

/* Map from stripped-string index → original-string index. */
function stripWithMap(text) {
  const orig = String(text || '');
  let stripped = '';
  const map = [];
  for (let i = 0; i < orig.length; i++) {
    const ch = orig[i];
    const base = ch.normalize('NFD');
    const letter = base[0];
    const hasMark = base.length > 1 || /\p{M}/u.test(ch);
    if (/\p{M}/u.test(ch)) continue;
    stripped += letter;
    map.push(i);
    if (hasMark && base.length > 1) {
      /* combining marks already skipped as separate code points when NFD splits;
         when the source char itself is a precomposed letter, one map entry is enough. */
    }
  }
  return { stripped, map, orig };
}

/* Avoid marking a glossary form that is only part of a longer word.
   Letters after the match always block; letters before block unless they are
   a short run of Hebrew/Arabic proclitics. Also allow Arabic ال- before a match. */
function isWordBoundary(text, start, end) {
  const after = end >= text.length ? '' : text[end];
  if (isLetter(after)) return false;

  let i = start - 1;
  /* Arabic definite article ال immediately before the form */
  if (i >= 1 && text[i] === 'ل' && text[i - 1] === 'ا' && (i === 1 || !isLetter(text[i - 2]) || isProclitic(text[i - 2]))) {
    i -= 2;
    while (i >= 0 && isProclitic(text[i])) i--;
    if (i >= 0 && isLetter(text[i])) return false;
    return true;
  }

  while (i >= 0 && isProclitic(text[i])) i--;
  if (i >= 0 && isLetter(text[i])) return false;
  return true;
}

function findFormMatches(text, form) {
  const matches = [];
  if (!form) return matches;
  const { stripped, map, orig } = stripWithMap(text);
  const needle = stripMarks(form);
  if (!needle) return matches;
  let from = 0, at;
  while ((at = stripped.indexOf(needle, from)) !== -1) {
    const start = map[at];
    const endIdx = at + needle.length - 1;
    let realEnd = map[endIdx] + 1;
    while (realEnd < orig.length && /\p{M}/u.test(orig[realEnd])) realEnd++;
    if (isWordBoundary(orig, start, realEnd)) matches.push({ start, end: realEnd, len: form.length });
    from = at + Math.max(1, needle.length);
  }
  return matches;
}

/* Text → HTML with the first occurrence of each term turned into a button.
   Longer forms win over shorter overlapping ones (e.g. "הפרש לחצים" before "לחץ").
   If the first hit of a term overlaps another mark, a later non-overlapping hit is used.
   `used` (Set of entry indexes) keeps each term marked once per text block. */
export function linkTerms(text, glossary, lang, used = new Set()) {
  const byEntry = new Map();
  glossary.forEach((entry, i) => {
    if (used.has(i) || !pick(entry.def, lang)) return;
    const hits = [];
    for (const form of formsOf(entry, lang)) {
      for (const m of findFormMatches(text, form)) {
        hits.push({ ...m, i });
      }
    }
    if (!hits.length) return;
    hits.sort((a, b) => b.len - a.len || a.start - b.start);
    byEntry.set(i, hits);
  });

  const candidates = [...byEntry.values()].flat();
  candidates.sort((a, b) => b.len - a.len || a.start - b.start);

  const ranges = [];
  const claimed = new Set();
  for (const c of candidates) {
    if (claimed.has(c.i) || used.has(c.i)) continue;
    if (ranges.some(r => c.start < r.end && c.end > r.start)) continue;
    /* Prefer this hit; entry may still have later hits if this one was skipped above —
       the loop continues over remaining candidates for the same entry. */
    ranges.push(c);
    claimed.add(c.i);
    used.add(c.i);
  }
  ranges.sort((a, b) => a.start - b.start);

  let html = '', pos = 0;
  for (const r of ranges) {
    html += esc(text.slice(pos, r.start));
    html += `<button type="button" class="term" data-term="${r.i}">${esc(text.slice(r.start, r.end))}</button>`;
    pos = r.end;
  }
  return html + esc(text.slice(pos));
}

export function glossaryPanel(glossary, lang) {
  const items = glossary.filter(g => pick(g.term, lang) && pick(g.def, lang))
    .sort((a, b) => pick(a.term, lang).localeCompare(pick(b.term, lang), lang));
  return `<p class="tool-hint">${esc(t('termHint'))}</p>
    <dl class="glossary">${items.map(g => `<div class="glossary-item"><dt>${esc(pick(g.term, lang))}</dt><dd>${esc(pick(g.def, lang))}</dd></div>`).join('')}</dl>`;
}

/* One floating explanation bubble for the whole page. */
export function wireTermPopover(root, glossary, lang) {
  let pop = document.querySelector('.term-pop');
  if (!pop) {
    pop = document.createElement('div');
    pop.className = 'term-pop';
    pop.setAttribute('role', 'dialog');
    pop.hidden = true;
    document.body.append(pop);
    document.addEventListener('click', e => {
      if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('.term')) pop.hidden = true;
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') pop.hidden = true; });
  }
  root.addEventListener('click', e => {
    const btn = e.target.closest('.term');
    if (!btn) return;
    const g = glossary[Number(btn.dataset.term)];
    if (!g) return;
    pop.innerHTML = `<div class="term-pop-head"><strong>${esc(pick(g.term, lang))}</strong>
      <button type="button" class="term-pop-x" aria-label="${esc(t('glossaryClose'))}">${icon('close')}</button></div>
      <p>${esc(pick(g.def, lang))}</p>`;
    pop.querySelector('.term-pop-x').onclick = () => { pop.hidden = true; btn.focus(); };
    pop.hidden = false;
    const r = btn.getBoundingClientRect();
    const w = Math.min(320, innerWidth - 24);
    pop.style.width = `${w}px`;
    let left = r.left + r.width / 2 - w / 2 + scrollX;
    left = Math.max(12 + scrollX, Math.min(left, scrollX + innerWidth - w - 12));
    pop.style.left = `${left}px`;
    pop.style.top = `${r.bottom + scrollY + 8}px`;
  });
}
