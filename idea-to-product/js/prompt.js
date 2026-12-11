/* prompt.js — step 5, the prompt studio: four visual building blocks (מה? למי? למה? איך?) filled from the specification,
   visual style / type / design attributes, an auto-generated and editable prompt, copying to an outside AI tool,
   uploading the received image, comparing the plan with the result, and an improved prompt.
   No AI service is called and no keys are used: the page only prepares text and shows the learner's own image. */
(function () {
  'use strict';
  const L = window.L2P;
  allFields.push(['pq_what', 'מה — המוצר'], ['pq_who', 'למי — קהל היעד'], ['pq_why', 'למה — הבעיה והמטרה'], ['pq_how', 'איך — עיצוב ומאפיינים']);

  const STYLES = [['ממשק נקי ומודרני', 'mock-ui'], ['איור שטוח וצבעוני', 'mock-flat'], ['תלת־ממד רך', 'mock-3d'], ['צילום מוצר מקצועי', 'mock-photo'], ['סקיצה בעיפרון', 'mock-sketch'], ['מינימליסטי', 'mock-min']];
  const TYPES = [['מסך אפליקציה אחד', 'phone'], ['כמה מסכים זה לצד זה', 'screen'], ['מוצר בשימוש אמיתי', 'hand'], ['מוקאפ בטלפון על שולחן', 'image'], ['שער / פוסטר פרסומי', 'poster'], ['לוגו ומיתוג', 'palette']];
  const ATTRS = ['רקע בהיר', 'רקע כהה', 'פינות מעוגלות', 'אייקונים גדולים', 'הרבה מרווחים', 'טקסט בעברית', 'ללא טקסט בתמונה', 'צבעים חיים', 'צבעים רגועים', 'מותאם לילדים', 'מותאם למבוגרים'];
  const CHECKS = [['ai_match', 'האם ההדמיה משקפת את הרעיון שלנו?'], ['ai_features', 'האם כל המאפיינים החשובים מופיעים בה?'], ['ai_design', 'האם העיצוב מתאים לקהל היעד?'], ['ai_usage', 'האם אפשר להבין כיצד משתמשים במוצר?']];

  L.register('prompt', {
    blank: () => ({ style: '', type: '', attrs: [], gen: false, seen: {} }),
    clean(r) { const o = L.mods.prompt.blank(); if (!r || typeof r !== 'object') return o;
      o.style = STYLES.some((x) => x[0] === r.style) ? r.style : ''; o.type = TYPES.some((x) => x[0] === r.type) ? r.type : '';
      o.attrs = L.list(r.attrs, 8, (a) => (ATTRS.includes(a) ? a : null)); o.gen = r.gen === true;
      if (r.seen && typeof r.seen === 'object') for (const k of Object.keys(r.seen).slice(0, 30)) if (/^[a-z0-9_]{1,24}$/.test(k)) o.seen[k] = r.seen[k] === true;
      return o; },
  });
  const P = () => L.learn().prompt;
  const SP = () => L.learn().spec || { actions: [] };

  /* ---------- the four building blocks, filled from earlier steps ---------- */
  function blocks() {
    const lead = (L.learn().research.ideas || []).find((d) => d.id === L.learn().research.lead);
    return {
      pq_what: [val('name'), val('kind'), (lead && lead.title) || val('idea')].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(' — '),
      pq_who: val('audience') || val('r_audience'),
      pq_why: [val('r_problem'), val('goal')].filter(Boolean).join('\n'),
      pq_how: [val('features') && 'פעולות: ' + SP().actions.map((a) => a.text).join(', '), val('appearance'), val('style') && 'סגנון ' + val('style'), state.palette.slice(0, 5).join(', ')].filter(Boolean).join(' · '),
    };
  }
  function syncBlocks() { const b = blocks(); for (const k of Object.keys(b)) L.sync(k, b[k]); }
  const QUAD = [['pq_what', 'מה?', 'bulb', 'מהו המוצר שאנחנו רוצות ליצור?'], ['pq_who', 'למי?', 'user', 'מי קהל היעד?'], ['pq_why', 'למה?', 'target', 'איזו בעיה המוצר פותר ומה המטרה?'], ['pq_how', 'איך?', 'palette', 'צבעים, צורה, מבנה, סגנון ומאפיינים חזותיים.']];
  function quad() {
    return `<div class="l-quad">${QUAD.map(([k, t, i, q]) => `<div class="l-q"><div class="l-q-h">${ic(i)}<b>${t}</b><small>${q}</small></div><label class="sr-only" for="f-${k}">${t}</label><textarea id="f-${k}" data-field="${k}" rows="3" maxlength="3000" placeholder="מושלם כשמלאים אוטומטית מהאפיון — אפשר גם לכתוב">${esc(val(k))}</textarea><span class="l-q-b" data-badge="${k}">${L.badge(k)}</span></div>`).join('')}</div>`;
  }
  function choices() {
    const p = P();
    return `<h3 class="l-h3">סגנון ההדמיה</h3><div class="l-opts">${STYLES.map(([n, c]) => `<button type="button" class="l-opt ${c}${p.style === n ? ' on' : ''}" data-l="prm:style" data-v="${n}" aria-pressed="${p.style === n}"><i></i><span>${n}</span></button>`).join('')}</div>
      <h3 class="l-h3">מה ליצור?</h3><div class="l-opts types">${TYPES.map(([n, i]) => `<button type="button" class="l-opt type${p.type === n ? ' on' : ''}" data-l="prm:type" data-v="${n}" aria-pressed="${p.type === n}">${ic(i)}<span>${n}</span></button>`).join('')}</div>
      <h3 class="l-h3">מאפייני עיצוב <small>(עד 8)</small></h3><div class="l-chips">${ATTRS.map((a) => L.chip(a, p.attrs.includes(a), `data-l="prm:attr" data-v="${a}"`)).join('')}</div>`;
  }

  /* ---------- building the prompt (the page's own text plus the learner's visual choices) ---------- */
  function buildPrompt() {
    const parts = promptText().split('\n\n'), last = parts.pop(), p = P();
    const b = blocks(), q = (k) => (val(k) || b[k] || '').trim();
    // the four blocks replace the generic lines when the learner edited them
    const rep = { 'מהו המוצר': ['מהו המוצר', q('pq_what')], 'למי המוצר מיועד': ['למי המוצר מיועד', q('pq_who')], 'למה — הבעיה ומטרת המוצר': ['למה — הבעיה ומטרת המוצר', q('pq_why')] };
    const out = parts.map((x) => { for (const k of Object.keys(rep)) if (x.startsWith(k + ':') && rep[k][1]) return rep[k][0] + ': ' + rep[k][1]; return x; });
    const extra = [p.style && 'סגנון ההדמיה: ' + p.style, p.type && 'סוג ההדמיה: ' + p.type, p.attrs.length && 'מאפייני עיצוב: ' + p.attrs.join(', '), state.logo.enabled && 'הצג את הלוגו של המוצר בצורה בולטת ואת שם המוצר: ' + (val('name') || '')].filter(Boolean);
    return [...out, ...extra, last].join('\n\n');
  }
  function missing() {
    const need = [['שם המוצר', has('name')], ['קהל יעד', has('audience') || has('r_audience')], ['בעיה ומטרה', has('r_problem') || has('goal')], ['פעולות מרכזיות', has('features')], ['מראה', has('appearance')], ['סגנון הדמיה', !!P().style], ['סוג הדמיה', !!P().type]];
    return need.filter((x) => !x[1]).map((x) => x[0]);
  }
  function regen(force) {
    if (!P().gen && !force) return;
    const t = buildPrompt().slice(0, 30000);
    if (force && has('prompt') && L.isEdited('prompt')) { L.unlock('prompt'); }
    L.sync('prompt', t);
  }
  function promptZone() {
    const m = missing(), n = val('prompt').length;
    return `<div class="l-prompt-top"><div class="actions"><button type="button" class="btn primary small" data-l="prm:gen">${ic('spark')} ${P().gen ? 'יצירה מחדש מהבחירות' : 'יצירת פרומפט'}</button><button type="button" class="btn small" data-l="prm:copy" ${has('prompt') ? '' : 'disabled'}>${ic('copy')} העתקה לכלי AI</button><button type="button" class="btn small" data-l="prm:dl" ${has('prompt') ? '' : 'disabled'}>${ic('download')} הורדת טקסט</button></div>
      ${m.length ? `<p class="l-miss">${ic('info')} כדאי להשלים לפני שיוצרים תמונה: ${m.map((x) => `<span>${x}</span>`).join('')}</p>` : `<p class="l-miss ok">${ic('check')} כל מרכיבי הפרומפט קיימים.</p>`}</div>
      <label for="f-prompt" class="l-lab">הפרומפט שלכן <span data-badge="prompt">${L.badge('prompt')}</span> <small>${n ? n + ' תווים' : ''}</small></label>
      <textarea id="f-prompt" data-field="prompt" class="prompt-editor" maxlength="30000" placeholder="לחצו על 'יצירת פרומפט' — או כתבו בעצמכן. אפשר לערוך בחופשיות.">${esc(val('prompt'))}</textarea>
      <div class="callout" style="margin:10px 0 0">${ic('info')}<div><strong>יצירת התמונה בפועל</strong><p>העתיקו את הפרומפט לכלי AI ליצירת תמונות שמותר להשתמש בו בשיעור, שמרו את התמונה והעלו אותה כאן. הממשק אינו מחובר לשום שירות AI ואינו שומר מפתחות.</p></div></div>`;
  }

  /* ---------- comparing the plan with the received image ---------- */
  function planItems() {
    const a = SP().actions;
    return [['name', 'שם' + (state.logo.enabled ? ' ולוגו' : '') + ' המוצר'], ...a.map((x) => [x.id, x.text]), ['colors', 'צבעי המותג'], ['style', 'הסגנון העיצבי' + (val('style') ? ': ' + val('style') : '')]];
  }
  function boxHTML() { inZone = true; try { return imageBox(); } finally { inZone = false; } }
  function compare() {
    const seen = P().seen, items = planItems(), hit = items.filter(([k]) => seen[k]).length;
    return `<div class="l-cmp"><div class="l-cmp-img"><div class="upload-box" id="uploadBox">${boxHTML()}</div></div>
      <div class="l-cmp-plan"><h3 class="l-h3">מה תכננו — ומה רואים בהדמיה?</h3>
        <p class="hint">${state.image ? 'סמנו מה מופיע בפועל בתמונה.' : 'אחרי העלאת התמונה אפשר לסמן מה מופיע בה.'}</p>
        <ul class="l-plan">${items.map(([k, t]) => `<li><label><input type="checkbox" data-lc="prm:seen" data-k="${k}" ${seen[k] ? 'checked' : ''} ${state.image ? '' : 'disabled'}><span>${esc(t)}</span></label>${k === 'colors' ? `<span class="l-sw">${state.palette.slice(0, 5).map((c) => `<i style="background:${c}"></i>`).join('')}</span>` : ''}</li>`).join('')}</ul>
        ${state.image ? `<p class="l-hit"><b>${hit}</b> מתוך ${items.length} פריטים מהתכנון מופיעים בהדמיה</p>` : ''}</div></div>
      <div class="l-checks">${CHECKS.map(([k, q]) => `<div class="l-check"><b>${q}</b><div class="l-seg" role="group" aria-label="${q}">${['כן', 'חלקית', 'לא'].map((o) => `<button type="button" class="${val(k) === o ? 'on' : ''}" data-l="prm:ans" data-k="${k}" data-v="${o}" aria-pressed="${val(k) === o}">${o}</button>`).join('')}</div></div>`).join('')}</div>`;
  }
  function improve() {
    const items = planItems(), seen = P().seen, miss = state.image ? items.filter(([k]) => !seen[k]).map((x) => x[1]) : [];
    const bad = CHECKS.filter(([k]) => val(k) === 'לא' || val(k) === 'חלקית').map(([, q]) => q.replace(/^האם /, '').replace(/\?$/, ''));
    return [miss.length ? 'חסרים בהדמיה: ' + miss.join(', ') + '.' : '', bad.length ? 'לא מספיק ברור: ' + bad.join('; ') + '.' : ''].filter(Boolean).join('\n');
  }
  function feedbackText() {
    const ans = CHECKS.filter(([k]) => has(k)).map(([k, q]) => `${q.replace(/^האם /, '').replace(/\?$/, '')} — ${val(k)}`);
    return ans.length ? 'בדקנו את ההדמיה מול התכנון: ' + ans.join('; ') + (val('ai_improve') ? '. מה נשפר: ' + val('ai_improve').replace(/\n/g, ' ') : '') : '';
  }
  function syncFeedback() { L.sync('ai_improve', state.image ? improve() : ''); L.sync('p_feedback', feedbackText()); }
  function processText() {
    const r = L.learn().research, lead = (r.ideas || []).find((d) => d.id === r.lead), n = (SP().actions || []).length;
    const steps = [val('r_problem') && 'זיהינו בעיה: ' + val('r_problem'), lead && 'בחרנו רעיון מוביל: ' + lead.title, has('name') && 'נתנו למוצר זהות: ' + val('name'), n && 'הגדרנו ' + n + ' פעולות מרכזיות ומסע משתמש של ' + state.journey.length + ' שלבים', has('prompt') && 'ניסחנו פרומפט ויצרנו הדמיה'].filter(Boolean);
    return steps.length ? steps.join('. ') + '.' : '';
  }
  function syncProcess() { L.sync('p_process', processText()); }
  L.syncPrompt = () => { syncBlocks(); regen(); syncProcess(); syncFeedback(); };
  L.processText = processText; L.feedbackText = feedbackText; L.syncProcess = syncProcess; L.syncFeedback = syncFeedback;

  function tasks() {
    const b = ['pq_what', 'pq_who', 'pq_why', 'pq_how'].every(has), a = CHECKS.every(([k]) => has(k));
    return L.tasks([['ארבעת המרכיבים', b], ['סגנון וסוג הדמיה', !!P().style && !!P().type], ['פרומפט', has('prompt')], ['העלאת הדמיה', !!state.image], ['בדיקה מול התכנון', a], ['שיפור ותהליך', has('ai_improve') && has('p_process') && has('p_feedback')]]);
  }
  L.zones['pr-tasks'] = tasks; L.zones['pr-quad'] = quad; L.zones['pr-choices'] = choices; L.zones['pr-prompt'] = promptZone; L.zones['pr-compare'] = compare;
  const all = () => L.refresh('pr-tasks', 'pr-prompt', 'pr-choices');
  const update = () => { regen(); syncProcess(); syncFeedback(); save(); all(); updateProgress(); };

  L.on('prm:style', (b) => { P().style = P().style === b.dataset.v ? '' : b.dataset.v; update(); });
  L.on('prm:type', (b) => { P().type = P().type === b.dataset.v ? '' : b.dataset.v; update(); });
  L.on('prm:attr', (b) => { const a = P().attrs, v = b.dataset.v, i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else if (a.length < 8) a.push(v); update(); });
  L.on('prm:gen', () => {
    if (has('prompt') && L.isEdited('prompt') && !confirm('להחליף את הפרומפט שערכתן בנוסח חדש מהבחירות?')) return;
    P().gen = true; L.unlock('prompt'); regen(true); syncProcess(); save(); all(); L.say('הפרומפט נוצר מהתשובות שלכן. בדקו שהפרטים נכונים.');
  });
  L.on('prm:copy', () => copyText(val('prompt')));
  L.on('prm:dl', () => { if (has('prompt')) download(fileName() + ' - פרומפט.txt', val('prompt'), 'text/plain;charset=utf-8'); });
  L.onChange('prm:seen', (b) => { P().seen[b.dataset.k] = b.checked; syncFeedback(); save(); L.refresh('pr-compare', 'pr-tasks', 'pr-improve'); const ta = document.getElementById('f-ai_improve'); if (ta) ta.value = val('ai_improve'); });
  L.on('prm:ans', (b) => { set(b.dataset.k, b.dataset.v); syncFeedback(); save(); L.refresh('pr-compare', 'pr-tasks'); const ta = document.getElementById('f-ai_improve'); if (ta) ta.value = val('ai_improve'); const fb = document.getElementById('f-p_feedback'); if (fb) fb.value = val('p_feedback'); });
  L.on('prm:revise', () => {
    if (!has('prompt')) { L.say('צרו תחילה פרומפט.'); return; }
    if (has('ai_revision') && L.isEdited('ai_revision') && !confirm('להחליף את נוסח השיפור הקיים?')) return;
    const fb = CHECKS.filter(([k]) => has(k)).map(([k, q]) => q + ' ' + val(k)).join('\n');
    L.unlock('ai_revision'); L.sync('ai_revision', val('prompt') + '\n\nשפרי את ההדמיה בהתאם למשוב הבא:\n' + [fb, val('ai_improve')].filter(Boolean).join('\n') + '\nשמרי על שאר מאפייני המוצר ללא שינוי.');
    save(); L.refresh('pr-improve', 'pr-tasks'); L.say('הפרומפט המשופר מוכן לעריכה ולהעתקה.');
  });
  L.on('prm:copyrev', () => copyText(val('ai_revision')));
  L.zones['pr-improve'] = () => `${field('ai_improve', 'מה נרצה לשנות או לשפר?', 'מתמלא אוטומטית ממה שלא הופיע בהדמיה. אפשר לערוך.', { short: true })}<div class="actions" style="margin:9px 0 12px"><button type="button" class="btn small primary" data-l="prm:revise">${ic('refresh')} יצירת פרומפט משופר</button><button type="button" class="btn small" data-l="prm:copyrev" ${has('ai_revision') ? '' : 'disabled'}>${ic('copy')} העתקת הפרומפט המשופר</button></div>${field('ai_revision', 'הפרומפט המשופר', 'העתיקו לכלי ה-AI וצרו הדמיה חדשה. אפשר להעלות אותה במקום הקודמת.', { short: true, max: 30000 })}`;

  // refresh the comparison area whenever the image changes (the page's own upload code replaces the upload box)
  const _ib = window.imageBox;
  let inZone = false;
  window.imageBox = function () { const r = _ib(); if (inZone) return r; setTimeout(() => { if (document.querySelector('[data-zone="pr-compare"]')) { syncFeedback(); L.refresh('pr-compare', 'pr-tasks', 'pr-improve'); } }, 0); return r; };

  L.pages = L.pages || {};
  L.pages.prompt = () => { syncBlocks(); syncProcess(); regen(); save(); return header(5) + L.zone('pr-tasks', tasks) +
    L.panel('מאפיון להדמיה', 'image', `<div class="mini-flow" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[['design', 'אפיון המוצר', 'התכנון שלכן'], ['spark', 'כלי AI', 'הנחיה מדויקת'], ['image', 'הדמיה', 'המחשה חזותית']].map(([i, t, d]) => `<div class="flow-node">${ic(i)}<b>${t}</b><small>${d}</small></div>`).join('')}</div><p class="smalltext muted">הדמיה אינה מוצר פעיל. ככל שהאפיון מפורט יותר, גדל הסיכוי לתוצאה שתתאים לרעיון.</p>`, 'מהאפיון, דרך הנחיה מדויקת, אל תמונה של המוצר.') +
    example(11, 'כך המצגת ממחישה את המעבר מתשובות האפיון דרך כלי AI לתמונה של מוצר. אפשר ליישם את התהליך בכל תחום.') +
    L.panel('ארבעת המרכיבים של פרומפט', 'code', `<p class="hint">פרומפט הוא הנחיה ברורה ומפורטת שנותנות לבינה המלאכותית. ארבעת הכרטיסים מתמלאים מהאפיון שלכן, ואפשר לתקן כל אחד.</p>${L.zone('pr-quad', quad)}`) +
    example(12, 'פרומפט כללי כמו „צרי תמונה של אפליקציית איפור” נותן תוצאה כללית. פירוט המטרה, הקהל, המסכים, הצבעים והפעולות מאפשר תוצאה מדויקת יותר.') +
    L.panel('איך תיראה ההדמיה?', 'palette', L.zone('pr-choices', choices)) +
    L.panel('הפרומפט', 'spark', L.zone('pr-prompt', promptZone), 'נוצר אוטומטית מהאפיון והבחירות, ומשתנה איתן עד שתערכו אותו בעצמכן.') +
    L.panel('העלאת ההדמיה והשוואה לתכנון', 'image', `<input class="file-hidden" type="file" id="imageInput" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" aria-label="העלאת הדמיה">${L.zone('pr-compare', compare)}<p class="smalltext muted" style="margin:13px 0">אל תאשרו תמונה רק משום שהיא יפה. היא צריכה לייצג את המוצר שתכננתן.</p>${L.zone('pr-improve', L.zones['pr-improve'])}`) +
    L.panel('משלימות את פוסטר החקר', 'poster', `<p>התוצר: פרומפט מפורט, הדמיה סופית ושילובה בפוסטר החקר. התמונה משולבת בפוסטר אוטומטית לאחר ההעלאה.</p>${field('p_process', 'תהליך הפיתוח', 'מתמלא ממה שעשיתן עד עכשיו. אפשר לערוך.', { short: true })}${field('p_feedback', 'משוב ושיפור', 'מתמלא מהבדיקה מול התכנון. אפשר לערוך.', { short: true })}<button class="btn small" data-go="2">${ic('poster')} חזרה לפוסטר ולעדכון התוכן</button>`) + footer(5); };

  // changes in the four blocks / prompt keep the prompt and the task bar in step
  L.fieldHooks.push((k) => {
    if (/^pq_/.test(k)) { regen(); L.refresh('pr-prompt', 'pr-tasks'); }
    else if (k === 'prompt') { L.refresh('pr-tasks'); const n = document.querySelector('.l-lab small'); if (n) n.textContent = val('prompt').length + ' תווים'; }
    else if (['ai_improve', 'p_process', 'p_feedback', 'ai_revision'].includes(k)) L.refresh('pr-tasks');
  });
  // the page's journey text must ignore the icon we keep on each step
  window.journeyText = function () { return state.journey.filter((j) => ['title', 'see', 'do', 'next'].some((k) => (j[k] || '').trim())).map((j, i) => `${i + 1}. ${j.title || 'שלב שימוש'} — רואה: ${j.see || '—'}; עושה: ${j.do || '—'}; לאחר מכן: ${j.next || '—'}`).join('\n'); };
})();
