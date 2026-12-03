/* "Test yourselves" – short comprehension questions with immediate feedback. */

import { esc } from '../core/dom.js';
import { pick, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';

export function renderQuiz(panel, o, lang) {
  const qs = o.quiz.filter(q => pick(q.q, lang) && q.options.every(op => pick(op, lang)));
  const draw = () => {
    panel.innerHTML = `<ol class="quiz">${qs.map((q, i) => `
      <li class="quiz-q" data-q="${i}">
        <p class="quiz-text">${esc(pick(q.q, lang))}</p>
        <div class="quiz-options">${q.options.map((op, j) => `<button type="button" class="quiz-opt" data-o="${j}">
          <span class="quiz-letter">${(lang === 'ar' ? 'أبجده' : 'אבגדה')[j]}</span><span>${esc(pick(op, lang))}</span></button>`).join('')}</div>
        <p class="quiz-feedback" hidden></p>
      </li>`).join('')}</ol>
      <div class="quiz-score" hidden></div>`;
  };
  let answered = 0, correct = 0;
  panel.addEventListener('click', e => {
    const opt = e.target.closest('.quiz-opt');
    if (opt) {
      const li = opt.closest('.quiz-q');
      if (li.classList.contains('is-answered')) return;
      const q = qs[Number(li.dataset.q)], pickd = Number(opt.dataset.o), ok = pickd === q.answer;
      li.classList.add('is-answered', ok ? 'is-right' : 'is-wrong');
      li.querySelectorAll('.quiz-opt').forEach(b => {
        const j = Number(b.dataset.o);
        b.disabled = true;
        if (j === q.answer) b.classList.add('is-correct');
        if (j === pickd && !ok) b.classList.add('is-chosen-wrong');
      });
      const fb = li.querySelector('.quiz-feedback');
      fb.innerHTML = `${icon(ok ? 'check' : 'bulb')}<span><b>${esc(t(ok ? 'quizCorrect' : 'quizWrong'))}</b> ${esc(pick(q.explain, lang))}</span>`;
      fb.hidden = false;
      answered++; if (ok) correct++;
      if (answered === qs.length) {
        const s = panel.querySelector('.quiz-score');
        s.innerHTML = `<span>${esc(t('quizScore', { n: correct, total: qs.length }))}</span>
          <button type="button" class="btn btn-sm quiz-retry">${esc(t('quizRetry'))}</button>`;
        s.hidden = false;
      }
    }
    if (e.target.closest('.quiz-retry')) { answered = 0; correct = 0; draw(); }
  });
  draw();
}
