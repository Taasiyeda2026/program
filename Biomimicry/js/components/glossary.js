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

/* Hebrew proclitics that may attach before a word (בבית, ללחץ, מהרקמה…). */
const HE_PROCLITICS = new Set('הובלמכש');

/* Avoid marking a glossary form that is only part of a longer word.
   Letters after the match always block; letters before block unless they are
   a short run of Hebrew proclitics. */
function isWordBoundary(text, start, end) {
  const after = end >= text.length ? '' : text[end];
  if (isLetter(after)) return false;
  let i = start - 1;
  while (i >= 0 && HE_PROCLITICS.has(text[i])) i--;
  if (i >= 0 && isLetter(text[i])) return false;
  return true;
}

/* Text → HTML with the first occurrence of each term turned into a button.
   Longer forms win over shorter overlapping ones (e.g. "הפרש לחצים" before "לחץ").
   `used` (Set of entry indexes) keeps each term marked once per text block. */
export function linkTerms(text, glossary, lang, used = new Set()) {
  const candidates = [];
  glossary.forEach((entry, i) => {
    if (used.has(i) || !pick(entry.def, lang)) return;
    for (const form of formsOf(entry, lang)) {
      let from = 0, at;
      while ((at = text.indexOf(form, from)) !== -1) {
        const end = at + form.length;
        if (isWordBoundary(text, at, end)) {
          candidates.push({ start: at, end, i, len: form.length });
          break; /* one candidate location per entry is enough; longest form preferred via sort */
        }
        from = end;
      }
    }
  });

  candidates.sort((a, b) => b.len - a.len || a.start - b.start);
  const ranges = [];
  const claimed = new Set();
  for (const c of candidates) {
    if (claimed.has(c.i) || used.has(c.i)) continue;
    if (ranges.some(r => c.start < r.end && c.end > r.start)) continue;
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
