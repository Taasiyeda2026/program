/* summary.js — milestones in the progress meter, a short confirmation when a step is completed for the first time, and a
   visual display of the outputs the group collected, shown above the page's own summary and report. */
(function () {
  'use strict';
  const L = window.L2P;

  /* ---------- milestones: one per activity part (A-D), shown under the progress bar ---------- */
  const _up = window.updateProgress, seen = new Set(); let ready = false;
  window.updateProgress = function () {
    _up.apply(this, arguments);
    const done = []; for (let i = 1; i <= 7; i++) if (complete(i)) done.push(i);
    const ms = phases.map((p, i) => ({ name: p.name, ok: p.steps.every((s) => done.includes(s)), color: p.color, i }));
    const html = `<ol class="l-miles" aria-label="אבני דרך">${ms.map((m) => `<li class="${m.ok ? 'ok' : ''}" style="--g:${m.color}" title="${esc(m.name)}${m.ok ? ' — הושלם' : ''}"><span>${m.ok ? ic('check') : 'אבגד'[m.i]}</span><small>${esc(m.name)}</small></li>`).join('')}</ol>`;
    for (const id of ['meter', 'mobileMeter']) { const el = document.getElementById(id); if (el && !el.querySelector('.l-miles')) el.insertAdjacentHTML('beforeend', html); }
    // short visual feedback after a task: only for a step completed now, not for work that was already saved
    for (const i of done) { if (!seen.has(i)) { seen.add(i); if (ready) L.done('שלב ' + i + ' הושלם: ' + steps[i].name); } }
    for (const i of [...seen]) if (!done.includes(i)) seen.delete(i);
    ready = true;
  };

  /* ---------- the outputs gallery on the summary page ---------- */
  
  function tile(title, step, ok, inner, cls) {
    return `<article class="l-out ${ok ? 'ok' : ''} ${cls || ''}"><header><b>${ok ? ic('check') : ''}${title}</b><button type="button" class="btn small ghost" data-go="${step}">${ok ? 'עריכה' : 'להשלמה'} ${ic('left')}</button></header><div class="l-out-b">${inner}</div></article>`;
  }
  function outputs() {
    const j = state.journey.filter((x) => (x.title || '').trim()), words = pitchFields.reduce((n, [k]) => n + (val(k).trim().split(/\s+/).filter(Boolean).length), 0), sp = pitchFields.filter(([k]) => has('speaker_' + k)).length;
    return `<section class="card l-outs"><div class="card-header"><span class="tile-icon">${ic('flag')}</span><div><h2>התוצרים שאספתן</h2><p>כל מה שנבנה במהלך העבודה, במקום אחד.</p></div></div>
      <div class="l-out-grid">
        ${tile('כרטיס המותג', 3, has('name') && has('slogan'), L.productCard ? L.productCard({ full: true }) : '')}
        ${tile('פוסטר חקר', 2, has('p_problem') && has('p_solution'), `<div class="l-thumb">${posterMarkup()}</div>`, 'wide')}
        ${tile('הדמיית המוצר', 5, !!state.image, state.image ? `<img class="l-out-img" src="${state.image}" alt="הדמיית המוצר">` : L.empty('image', 'עדיין לא הועלתה הדמיה'))}
        ${tile('מסע המשתמש', 4, journeyReady(), j.length ? `<ol class="l-path">${j.map((x) => `<li><span class="l-path-dot">${ic(x.icon || 'hand')}</span><b>${esc(x.title)}</b></li>`).join('')}</ol>` : L.empty('route', 'עדיין לא תוכנן מסע'))}
        ${tile('הפיץ׳', 6, complete(6), `<p class="l-out-t">${words} מילים · כ-${Math.round(words / 115 * 60)} שניות · ${sp}/7 תפקידים חולקו</p><div class="actions"><button type="button" class="btn small primary" data-l="pt:present">${ic('screen')} מצב הצגה</button></div>`)}
      </div></section>`;
  }
  // The public report and printed/exported documents must not expose the hidden AI instructions.
  const oldReportSections = window.reportSections;
  window.reportSections = function () {
    return oldReportSections().map(section => {
      if (section.go !== 5) return section;
      const body = '<p>' + esc(L.s('הדמיית המוצר ותוצאות הבדיקה','تصور المنتج ونتائج المراجعة')) + '</p>' +
        (state.image ? '<img class="uploaded-image" src="' + state.image + '" alt="' + esc(L.s('הדמיית המוצר','تصور المنتج')) + '">' : '<p class="empty">' + esc(L.s('טרם הועלתה הדמיה','لم يُرفع تصور بعد')) + '</p>') +
        (val('p_feedback') ? '<p>' + esc(val('p_feedback')) + '</p>' : '');
      return {...section, title:L.s('הדמיה ומשוב','التصور والملاحظات'),body};
    });
  };
    L.pages = L.pages || {};
  L.pages.summary = () => { const h = summary(), k = h.indexOf('</section>') + 10; return h.slice(0, k) + outputs() + h.slice(k); };
})();
