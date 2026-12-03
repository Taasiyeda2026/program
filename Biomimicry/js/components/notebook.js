/* "My research notebook" – personal notes, saved on this device only. */

import { esc, debounce } from '../core/dom.js';
import { pick, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { notes, saveNotes, clearNotes } from '../core/store.js';

const PROMPTS = ['notePrompt1', 'notePrompt2', 'notePrompt3'];

export function renderNotebook(panel, o) {
  const data = notes(o.id);
  panel.innerHTML = `
    <div class="notebook">
      ${PROMPTS.map((k, i) => `<label class="note">
        <span class="note-label">${esc(t(k))}</span>
        <textarea rows="3" data-k="n${i + 1}">${esc(data[`n${i + 1}`] || '')}</textarea>
      </label>`).join('')}
      <div class="notebook-foot">
        <span class="note-status" aria-live="polite"></span>
        <button type="button" class="btn btn-sm" data-act="download">${icon('download')}${esc(t('noteDownload'))}</button>
        <button type="button" class="btn btn-sm" data-act="clear">${icon('trash')}${esc(t('noteClear'))}</button>
      </div>
    </div>`;
  const status = panel.querySelector('.note-status');
  const collect = () => Object.fromEntries([...panel.querySelectorAll('textarea')].map(a => [a.dataset.k, a.value]));
  const save = debounce(() => { saveNotes(o.id, collect()); status.innerHTML = `${icon('check')}${esc(t('noteSaved'))}`; }, 400);
  panel.addEventListener('input', save);
  panel.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'clear' && confirm(t('noteClearConfirm'))) {
      clearNotes(o.id); panel.querySelectorAll('textarea').forEach(a => { a.value = ''; }); status.textContent = '';
    }
    if (act === 'download') {
      const v = collect();
      const body = [`${t('noteFileTitle')} – ${pick(o.names)}`, '', ...PROMPTS.flatMap((k, i) => [t(k), v[`n${i + 1}`] || '', ''])].join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }));
      a.download = `${o.id}-notebook.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  });
}
