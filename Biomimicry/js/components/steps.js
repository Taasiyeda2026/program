/* "How does it work?" – the mechanism as a sequence of stages, step by step or playing. */

import { esc } from '../core/dom.js';
import { pick, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { organismStep, probe } from '../core/media.js';
import { linkTerms } from './glossary.js';

export function renderSteps(panel, o, lang) {
  const steps = o.steps.filter(s => pick(s.title, lang) && pick(s.text, lang));
  let cur = 0, timer = null;
  panel.innerHTML = `
    <div class="steps">
      <ol class="steps-track" style="--n:${steps.length}">
        ${steps.map((s, i) => `<li><button type="button" class="steps-node" data-i="${i}">
          <span class="steps-num">${i + 1}</span><span class="steps-label">${esc(pick(s.title, lang))}</span></button></li>`).join('')}
      </ol>
      <div class="steps-stage" aria-live="polite"></div>
      <div class="steps-ctrl">
        <button type="button" class="btn btn-icon btn-sm" data-move="-1" aria-label="${esc(t('prev'))}">${icon('back')}</button>
        <button type="button" class="btn btn-sm btn-accent steps-play">${icon('play')}<span>${esc(t('play'))}</span></button>
        <button type="button" class="btn btn-icon btn-sm" data-move="1" aria-label="${esc(t('next'))}">${icon('next')}</button>
      </div>
    </div>`;
  const stage = panel.querySelector('.steps-stage');
  const nodes = [...panel.querySelectorAll('.steps-node')];
  const playBtn = panel.querySelector('.steps-play');

  const go = i => {
    cur = (i + steps.length) % steps.length;
    nodes.forEach((n, j) => { n.classList.toggle('is-active', j === cur); n.classList.toggle('is-past', j < cur); n.setAttribute('aria-current', j === cur ? 'step' : 'false'); });
    panel.querySelector('.steps-track').style.setProperty('--p', steps.length > 1 ? cur / (steps.length - 1) : 1);
    const s = steps[cur], img = organismStep(o, cur + 1);
    const used = new Set();
    stage.innerHTML = `<div class="steps-card">
        <div class="steps-visual" data-img="${esc(img)}"><span class="steps-big">${cur + 1}</span></div>
        <div class="steps-copy"><span class="steps-kicker">${esc(t('stepN', { n: cur + 1 }))}</span>
          <h4>${linkTerms(pick(s.title, lang), o.glossary, lang, used)}</h4><p>${linkTerms(pick(s.text, lang), o.glossary, lang, used)}</p></div>
      </div>`;
    probe(img).then(ok => {
      const v = stage.querySelector(`.steps-visual[data-img="${CSS.escape(img)}"]`);
      if (ok && v) { v.classList.add('has-img'); v.innerHTML = `<img src="${esc(img)}" alt="${esc(pick(s.title, lang))}">`; }
    });
  };
  const stop = () => { clearInterval(timer); timer = null; playBtn.innerHTML = `${icon('play')}<span>${esc(t('play'))}</span>`; };
  playBtn.addEventListener('click', () => {
    if (timer) return stop();
    playBtn.innerHTML = `${icon('pause')}<span>${esc(t('pause'))}</span>`;
    if (cur === steps.length - 1) go(0);
    timer = setInterval(() => { if (cur === steps.length - 1) stop(); else go(cur + 1); }, 4200);
  });
  panel.addEventListener('click', e => {
    const n = e.target.closest('.steps-node'); if (n) { stop(); go(Number(n.dataset.i)); }
    const m = e.target.closest('[data-move]'); if (m) { stop(); go(cur + Number(m.dataset.move)); }
  });
  go(0);
  return stop;
}
