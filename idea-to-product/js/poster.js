/* poster.js — step 2, the research poster as a deliverable that grows during the whole activity.
   The poster reads every block from what the group already collected (problem, audience, research findings, solution,
   innovation, process, feedback, logo, palette, journey, the received image). A block follows the collected answers until
   the group edits it by hand; manual edits are always kept and can be turned back to automatic with one button.
   The poster CSS is appended to the page's first <style>, so the existing HTML export carries it too. */
(function () {
  'use strict';
  const L = window.L2P;

  const CSS = `
.poster{--pa:#146b79;--pb:#375a91;--pt:#1b3349}
.poster-head{background:linear-gradient(125deg,var(--pb),var(--pa))}
.poster-head .brand-logo{width:64px;height:64px;border-radius:14px;background:#fff;object-fit:contain;display:block;margin:0 auto 8px}
.lp-dom{display:inline-block;background:rgba(255,255,255,.18);border-radius:999px;padding:2px 12px;font-size:12px;margin-top:6px}
.poster-block{border-top:3px solid var(--pa)}.poster-block h4{color:var(--pa)}
.lp-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.lp-tags span{background:#e8f3f6;color:#14566a;border-radius:999px;padding:1px 8px;font-size:11px}
.lp-strip{grid-column:1/-1;border:1px solid #e0e8ec;background:#fff;border-radius:8px;padding:9px}.lp-strip h4{margin:0 0 8px;color:var(--pa)}
.lp-path{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}.lp-path li{display:flex;align-items:center;gap:6px;font-size:12px}
.lp-path li+li::before{content:"←";color:#8aa3b3}.lp-path .icon{width:18px;height:18px;color:var(--pa)}
.lp-brand{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px}.lp-sw{display:flex;gap:4px}.lp-sw i{width:20px;height:20px;border-radius:50%;border:1px solid rgba(0,0,0,.15);display:block}
.poster-image img{max-width:100%;max-height:340px;object-fit:contain;border-radius:8px}
.poster-image figcaption{font-size:11px;margin-top:4px;color:#60798b}
@media print{.poster-block,.lp-strip{break-inside:avoid}.poster-head{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;
  const st = document.querySelector('style'); if (st) st.appendChild(document.createTextNode(CSS));

  /* ---------- what each block follows (live, until the group edits it) ---------- */
  const R = () => L.learn().research, S = () => L.learn().spec || { actions: [], benefits: [], unique: [] };
  const DERIVED = {
    p_problem: () => val('r_problem') || '',
    p_audience: () => [val('audience') || val('r_audience'), R().persona.needs.length ? 'צרכים: ' + R().persona.needs.join(', ') : ''].filter(Boolean).join('\n'),
    p_market: () => [val('r_existing'), val('r_improve') && 'מה חסר: ' + val('r_improve')].filter(Boolean).join('\n'),
    p_solution: () => [val('name'), val('idea')].filter(Boolean).join(' — ') + (S().actions.length ? '\nפעולות מרכזיות: ' + S().actions.map((a) => a.text).join(', ') : ''),
    p_new: () => [S().benefits.length ? 'ערך מוסף: ' + S().benefits.map((a) => a.text).join(', ') : '', S().unique.length ? 'ייחודי: ' + S().unique.map((a) => a.text).join(', ') : ''].filter(Boolean).join('\n') || val('unique') || '',
    p_process: () => (L.processText ? L.processText() : ''),
    p_feedback: () => (L.feedbackText ? L.feedbackText() : ''),
  };
  const SOURCE = { p_problem: [1, 'חקר'], p_audience: [1, 'חקר'], p_market: [1, 'חקר'], p_solution: [4, 'אפיון'], p_new: [4, 'אפיון'], p_process: [5, 'הדמיה'], p_feedback: [5, 'הדמיה'] };
  window.posterDerived = function (k) { const f = DERIVED[k]; return f ? L.tr(f().trim()) : ''; };

  /* a block is "edited" only while its stored text differs from what the board last wrote */
  const kind = (k) => { const own = (state.fields[k] || '').trim(); if (own) return L.isAuto(k) ? 'auto' : 'edit'; return DERIVED[k]().trim() ? 'auto' : 'empty'; };
  const BADGE = { auto: '<span class="l-badge auto">מתעדכן אוטומטית</span>', edit: '<span class="l-badge edit">נערך ידנית</span>', empty: '<span class="l-badge">עדיין ריק</span>' };

  /* ---------- the poster itself ---------- */
  function strip() {
    const j = state.journey.filter((x) => (x.title || '').trim());
    return j.length ? `<div class="lp-strip"><h4>מסע המשתמש</h4><ol class="lp-path">${j.map((x) => `<li>${ic(x.icon || 'hand')}${esc(x.title)}</li>`).join('')}</ol></div>` : '';
  }
  let activeBlock='p_problem';
  window.posterMarkup = function (interactive=false) {
    const [a, , , , btn] = state.palette, F = posterFields, dom = L.domain(R().domain), tags = R().persona.ages || [];
    const block = (i, wide) => { const [k, l] = F[i]; const html=posterBlock(k,l,wide); return interactive?html.replace('class="poster-block ','tabindex="0" role="button" data-l="pst:select" data-k="'+k+'" class="poster-block '+(activeBlock===k?'l-selected ':'') ):html; };
    const image = state.image ? `<figure style="margin:0"><img src="${state.image}" alt="הדמיית המוצר של הקבוצה"><figcaption>הדמיית המוצר${state.imageName ? ' · ' + esc(state.imageName) : ''}</figcaption></figure>`
      : L.isDigital() && state.studio.screens.length ? studioPhone(state.studio.screens[0]) : `<div>${ic('image')} הדמיית המוצר תתווסף בשלב יצירת ההדמיה</div>`;
    return `<div class="poster ${L.isDigital() ? 'l-poster-digital' : 'l-poster-physical'}" style="--pa:${a};--pb:${state.palette[2]}"><div class="poster-head">${state.logo.enabled ? logoImg() : ''}<div class="smalltext">פוסטר חקר · מרעיון למוצר</div><h3>${esc(val('name') || val('team') || 'שם המיזם שלכן')}</h3><p>${esc(val('slogan') || 'הסיפור של המיזם שלנו')}</p>${has('members') ? `<p>${esc(val('members'))}</p>` : ''}${dom ? `<span class="lp-dom">${esc(dom[1])}</span>` : ''}</div>
      <div class="poster-grid">${block(0)}${block(1)}${block(2)}${block(3)}<div class="poster-image">${image}</div>${block(4)}${strip()}${L.isDigital() && L.studioStrip ? L.studioStrip() : ''}${block(5)}${block(6)}
      <div class="lp-strip"><h4>זהות עיצובית</h4><div class="lp-brand"><span class="lp-sw">${state.palette.slice(0, 5).map((c) => `<i style="background:${c}"></i>`).join('')}</span>${val('style') ? val('style').split(' · ').map((x) => `<span class="l-tag">${esc(x)}</span>`).join('') : ''}${tags.length ? '' : ''}</div></div></div></div>`;
  };

  /* ---------- the step page ---------- */
  L.posterComplete=()=>['p_problem','p_audience','p_market','p_solution','p_new'].every(has)&&has('name')&&!!state.image&&!!state.logo.enabled;
  const oldComplete=window.complete;
  window.complete=i=>i===2?L.posterComplete():oldComplete(i);
  function tasks(){return L.tasks([['הבעיה והקהל',has('p_problem')&&has('p_audience')],['חקר השוק',has('p_market')],['הפתרון והחדשנות',has('p_solution')&&has('p_new')],['שם ולוגו',has('name')&&!!state.logo.enabled],['הדמיה',!!state.image]]);}
  function editor(){
    const [k,l,h]=posterFields.find(([k])=>k===activeBlock)||posterFields[0],kd=kind(k),src=SOURCE[k];
    return '<div class="l-poster-nav">'+posterFields.map(([id,title])=>'<button type="button" class="btn small '+(id===k?'primary':'')+'" data-l="pst:select" data-k="'+id+'">'+ic(has(id)?'check':'pencil')+' '+esc(title)+'</button>').join('')+'</div><div class="l-pblock '+kd+'"><div class="l-pb-h"><b>'+esc(l)+'</b><span data-pbadge="'+k+'">'+BADGE[kd]+'</span></div><label class="sr-only" for="f-'+k+'">'+esc(l)+'</label><textarea id="f-'+k+'" data-field="'+k+'" rows="5" maxlength="6000" placeholder="'+esc(h)+'">'+esc(val(k))+'</textarea><div class="l-pb-f"><button class="btn small ghost" data-go="'+src[0]+'">'+ic('arrow')+' '+L.s('עריכת המקור','تحرير المصدر')+'</button><button class="btn small" data-l="pst:auto" data-k="'+k+'" data-pb="'+k+'" '+(kd==='edit'?'':'hidden')+'>'+ic('refresh')+' '+L.s('שחזור תוכן אוטומטי','استعادة المحتوى التلقائي')+'</button></div></div>';
  }
  function refreshPoster(){const el=document.getElementById('posterPreview');if(el)el.innerHTML=posterMarkup(true);}
  L.on('pst:select',b=>{if(!posterFields.some(([k])=>k===b.dataset.k))return;activeBlock=b.dataset.k;L.refresh('pst-edit');refreshPoster();});
  document.addEventListener('keydown',e=>{const b=e.target.closest&&e.target.closest('#posterPreview [data-l="pst:select"]');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();L.handlers['pst:select'](b);}});
  L.on('pst:full',()=>{const d=document.createElement('dialog');d.className='l-poster-full';d.innerHTML='<button type="button" class="btn small" data-l="pst:close">'+L.s('סגירה','إغلاق')+'</button>'+posterMarkup();d.addEventListener('close',()=>d.remove());document.body.appendChild(d);d.showModal();});
  L.on('pst:close',b=>b.closest('dialog').close());
  const oldLive=window.updateLive;
  window.updateLive=function(k){oldLive(k);if(document.getElementById('posterPreview'))refreshPoster();};

  L.zones['pst-tasks'] = tasks; L.zones['pst-edit'] = editor;
  L.on('pst:auto', (b) => {
    const k = b.dataset.k; if (!confirm('לחזור לטקסט האוטומטי? הניסוח שכתבתן ידנית יימחק.')) return;
    delete state.fields[k]; L.unlock(k);
    if (k === 'p_process' && L.syncProcess) L.syncProcess(); if (k === 'p_feedback' && L.syncFeedback) L.syncFeedback();
    save(); L.refresh('pst-edit', 'pst-tasks'); updateLive(k); L.say('הבלוק חזר להתעדכן אוטומטית.');
  });
  L.fieldHooks.push((k) => {
    if (!DERIVED[k]) return;
    const kd = kind(k); document.querySelectorAll('[data-pbadge="' + k + '"]').forEach((n) => { n.innerHTML = BADGE[kd]; });
    document.querySelectorAll('[data-pb="' + k + '"]').forEach((n) => { n.hidden = kd !== 'edit'; });
    L.refresh('pst-tasks');
  });

  L.pages = L.pages || {};
  L.pages.poster=()=>{if(L.syncProcess){L.syncProcess();L.syncFeedback();save();}return header(2)+L.zone('pst-tasks',tasks)+
    '<div class="l-poster-toolbar"><button class="btn small" data-l="pst:full">'+ic('screen')+' '+L.s('תצוגה מלאה','عرض كامل')+'</button><button class="btn primary" data-action="poster-export">'+ic('download')+' '+L.s('הפקת פוסטר','إنتاج الملصق')+'</button></div>'+
    '<div class="l-poster-workspace"><aside>'+L.panel(L.s('עריכת הפוסטר','تحرير الملصق'),'poster',L.zone('pst-edit',editor),L.s('בחרו אזור בפוסטר לעריכה','اختاروا قسمًا من الملصق للتحرير'))+'</aside><div class="l-poster-canvas"><div id="posterPreview">'+posterMarkup(true)+'</div></div></div>'+footer(2);};

})();
