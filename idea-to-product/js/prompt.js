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
    blank: () => ({ style: '', type: '', attrs: [], gen: false, seen: {}, imageKey: '', approved: false, approvalKey: '' }),
    clean(r) { const o = L.mods.prompt.blank(); if (!r || typeof r !== 'object') return o;
      o.style = STYLES.some((x) => x[0] === r.style) ? r.style : ''; o.type = TYPES.some((x) => x[0] === r.type) ? r.type : '';
      o.attrs = L.list(r.attrs, 8, (a) => (ATTRS.includes(a) ? a : null)); o.gen = r.gen === true; o.imageKey = L.str(r.imageKey, 80); o.approvalKey = L.str(r.approvalKey,80); o.approved = r.approved === true && !!o.imageKey && !!o.approvalKey;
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
      pq_how: [val('features') && 'פעולות: ' + SP().actions.map((a) => a.text).join(', '), val('appearance'), val('style') && 'סגנון ' + val('style'), state.palette.slice(0, 5).map((c,i) => ['צבע מרכזי','צבע משני','צבע טקסט','רקע','צבע פעולה'][i] + ': ' + c).join(', ')].filter(Boolean).join(' · '),
    };
  }
  function syncBlocks() { const b = blocks(); for (const k of Object.keys(b)) L.sync(k, b[k]); }
  const QUAD = [['pq_what', 'מה?', 'bulb', 'מהו המוצר שאנחנו רוצות ליצור?'], ['pq_who', 'למי?', 'user', 'מי קהל היעד?'], ['pq_why', 'למה?', 'target', 'איזו בעיה המוצר פותר ומה המטרה?'], ['pq_how', 'איך?', 'palette', 'צבעים, צורה, מבנה, סגנון ומאפיינים חזותיים.']];
  function quad() {
    const b = blocks();
    return '<div class="l-quad">' + QUAD.map(([k,t,i,q]) => '<article class="l-q"><div class="l-q-h">' + ic(i) + '<b>' + esc(t) + '</b><small>' + esc(q) + '</small></div><p class="l-prompt-source">' + esc(b[k] || L.s('חסר מידע מהשלבים הקודמים', 'تنقص معلومات من المراحل السابقة')) + '</p></article>').join('') + '</div>';
  }
  function choices() {
    const p = P();
    return `<h3 class="l-h3">סגנון ההדמיה</h3><div class="l-opts">${STYLES.map(([n, c]) => `<button type="button" class="l-opt ${c}${p.style === n ? ' on' : ''}" data-l="prm:style" data-v="${n}" aria-pressed="${p.style === n}"><i></i><span>${n}</span></button>`).join('')}</div>
      <h3 class="l-h3">מה ליצור?</h3><div class="l-opts types">${TYPES.map(([n, i]) => `<button type="button" class="l-opt type${p.type === n ? ' on' : ''}" data-l="prm:type" data-v="${n}" aria-pressed="${p.type === n}">${ic(i)}<span>${n}</span></button>`).join('')}</div>
      <h3 class="l-h3">מאפייני עיצוב <small>(עד 8)</small></h3><div class="l-chips">${ATTRS.map((a) => L.chip(a, p.attrs.includes(a), `data-l="prm:attr" data-v="${a}"`)).join('')}</div>`;
  }

  /* ---------- building the prompt (the page's own text plus the learner's visual choices) ---------- */
  function buildPrompt() {
    const b = blocks(), p = P(), text = (v) => String(v || '').trim(), rows = [
      L.s('צור הדמיה חזותית מקצועית של המוצר המתוכנן. אין להוסיף יכולות שלא הוגדרו.', 'أنشئ تصورًا بصريًا احترافيًا للمنتج المخطط له دون إضافة قدرات لم تُحدَّد.'),
      [L.s('מהו המוצר','ما المنتج'), b.pq_what],
      [L.s('למי המוצר מיועד','لمن المنتج'), b.pq_who],
      [L.s('הבעיה והמטרה','المشكلة والهدف'), b.pq_why],
      [L.s('כיצד נראה המוצר','كيف يبدو المنتج'), b.pq_how],
      [L.s('פעולות ומסע המשתמש','الوظائف ورحلة المستخدم'), journeyText()],
      [L.s('חדשנות וערך','الابتكار والقيمة'), val('unique')],
      [L.s('סלוגן','الشعار اللفظي'), val('slogan')],
      [L.s('סגנון ההדמיה','أسلوب التصور'), L.tr(p.style)],
      [L.s('סוג ההדמיה','نوع التصور'), L.tr(p.type)],
      [L.s('מאפייני המחשה נוספים','خصائص توضيحية إضافية'), p.attrs.map(a => L.tr(a)).join(', ')],
      state.logo.enabled ? L.s('שלב את שם המוצר והלוגו בהתאם לזהות המותג.','أدرج اسم المنتج وشعاره وفق هوية العلامة.') : '',
      L.s('שמור על מאפייני המוצר; ההדמיה אינה מוצר פעיל.','حافظ على خصائص المنتج؛ التصور ليس منتجًا يعمل بالفعل.')
    ];
    return rows.map(x => Array.isArray(x) ? (text(x[1]) ? x[0] + ': ' + text(x[1]) : '') : x).filter(Boolean).join('\n\n');
  }
  function missing() {
    const need = [['שם המוצר', has('name')], ['קהל יעד', has('audience') || has('r_audience')], ['בעיה ומטרה', has('r_problem') || has('goal')], ['פעולות מרכזיות', has('features')], ['מראה', has('appearance')], ['סגנון הדמיה', !!P().style], ['סוג הדמיה', !!P().type]];
    return need.filter((x) => !x[1]).map((x) => x[0]);
  }
  function regen() {
    if (missing().length) return;
    // Preserve existing manually edited text in legacy backups; copy always uses current derived data.
    L.sync('prompt', buildPrompt().slice(0, 30000));
    P().gen = true;
  }
  function promptZone() {
    const m = missing(), ready = !m.length;
    return '<div class="l-prompt-top"><button type="button" class="btn primary l-prompt-copy" data-l="prm:copy" ' + (ready ? '' : 'disabled') + '>' + ic(ready ? 'copy' : 'lock') + ' ' + L.s('העתקת הפרומפט','نسخ التعليمة') + '</button><p class="l-miss ' + (ready ? 'ok' : '') + '" role="status" aria-live="polite" id="lPromptStatus">' + ic(ready ? 'check' : 'info') + ' ' + (ready ? L.s('הפרומפט מוכן ליצירת ההדמיה','التعليمة جاهزة لإنشاء التصور') : L.s('להשלמה לפני העתקה: ','أكمل قبل النسخ: ') + esc(m.map(x => L.tr(x)).join(' · '))) + '</p></div><p class="hint">' + L.s('הדביקו את ההנחיה בכלי AI המאושר לשיעור, שמרו את התמונה והעלו אותה כאן.','ألصقوا التعليمة في أداة الذكاء الاصطناعي المعتمدة للدرس، ثم احفظوا الصورة وارفعوها هنا.') + '</p>';
  }
  async function copyHidden(text, statusId) {
    if (!text.trim()) return;
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); ok = true; }
    } catch (e) {}
    if (!ok) {
      const el = document.createElement('textarea'), focus = document.activeElement;
      el.value = text; el.style.cssText = 'position:fixed;opacity:0;pointer-events:none;'; el.setAttribute('aria-hidden','true');
      document.body.appendChild(el);
      try { el.select(); ok = document.execCommand('copy') === true; } catch (e) {} finally { el.remove(); if (focus && focus.focus) focus.focus(); }
    }
    const msg = ok ? L.s('הפרומפט הועתק בהצלחה!','تم نسخ التعليمة بنجاح!') : L.s('ההעתקה לא הצליחה. נסו שוב.','تعذر النسخ. حاولوا مرة أخرى.');
    const el = document.getElementById(statusId); if (el) { el.textContent = msg; el.classList.toggle('ok',ok); }
    L.say(msg);
  }


  /* ---------- comparing the plan with the received image ---------- */
  function planItems() {
    const a = SP().actions;
    return [['name', 'שם' + (state.logo.enabled ? ' ולוגו' : '') + ' המוצר'], ...a.map((x) => [x.id, x.text]), ['colors', 'צבעי המותג'], ['style', 'הסגנון העיצבי' + (val('style') ? ': ' + val('style') : '')]];
  }
  function boxHTML() { inZone = true; try { return imageBox(); } finally { inZone = false; } }
  function imageKey() {
    return fingerprint(state.image || '');
  }
  function fingerprint(v) { if (!v) return ''; let h = 2166136261; for (let i=0;i<v.length;i++) { h ^= v.charCodeAt(i); h = Math.imul(h, 16777619); } return v.length + ':' + (h >>> 0).toString(16); }
  function ensureImageReview() {
    const k = imageKey(), p = P();
    if (p.imageKey === k) return;
    p.imageKey = k; p.approved = false; p.approvalKey = ''; p.seen = {};
    for (const [field] of CHECKS) L.unlock(field);
    // Existing manual comments are retained; automatic comments are recomputed.
    if (!L.isEdited('ai_improve')) L.unlock('ai_improve');
    if (!L.isEdited('p_feedback')) L.unlock('p_feedback');
  }
  function compare() {
    ensureImageReview();
    const seen = P().seen, items = planItems(), hit = items.filter(([k]) => seen[k]).length;
    return `<div class="l-cmp"><div class="l-cmp-img"><div class="upload-box" id="uploadBox">${boxHTML()}</div></div>
      <div class="l-cmp-plan"><h3 class="l-h3">מה תכננו — ומה רואים בהדמיה?</h3>
        <p class="hint">${state.image ? 'סמנו מה מופיע בפועל בתמונה.' : 'אחרי העלאת התמונה אפשר לסמן מה מופיע בה.'}</p>
        <ul class="l-plan">${items.map(([k, t]) => `<li><label><input type="checkbox" data-lc="prm:seen" data-k="${k}" ${seen[k] ? 'checked' : ''} ${state.image ? '' : 'disabled'}><span>${esc(t)}</span></label>${k === 'colors' ? `<span class="l-sw">${state.palette.slice(0, 5).map((c) => `<i style="background:${c}"></i>`).join('')}</span>` : ''}</li>`).join('')}</ul>
        ${state.image ? `<p class="l-hit"><b>${hit}</b> מתוך ${items.length} פריטים מהתכנון מופיעים בהדמיה</p>` : ''}</div></div>
      <div class="l-checks">${CHECKS.map(([k, q]) => `<div class="l-check"><b>${q}</b><div class="l-seg" role="group" aria-label="${q}">${['כן', 'חלקית', 'לא'].map((o) => `<button type="button" class="${val(k) === o ? 'on' : ''}" data-l="prm:ans" data-k="${k}" data-v="${o}" aria-pressed="${val(k) === o}" ${state.image ? '' : 'disabled'}>${o}</button>`).join('')}</div></div>`).join('')}</div><div class="actions"><button type="button" class="btn primary" data-l="prm:approve" ${state.image && L.promptReady() && CHECKS.every(([k]) => has(k)) ? '' : 'disabled'}>${ic('check')} ${L.promptComplete() ? L.s('ההדמיה אושרה','تم اعتماد التصور') : L.s('אישור ההדמיה','اعتماد التصور')}</button></div>`;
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
  function syncFeedback() { ensureImageReview(); L.sync('ai_improve', state.image ? improve() : ''); L.sync('p_feedback', feedbackText()); }
  function processText() {
    const r = L.learn().research, lead = (r.ideas || []).find((d) => d.id === r.lead), n = (SP().actions || []).length;
    const steps = [val('r_problem') && 'זיהינו בעיה: ' + val('r_problem'), lead && 'בחרנו רעיון מוביל: ' + lead.title, has('name') && 'נתנו למוצר זהות: ' + val('name'), n && 'הגדרנו ' + n + ' פעולות מרכזיות ומסע משתמש של ' + state.journey.length + ' שלבים', P().gen && state.image && 'ניסחנו פרומפט ויצרנו הדמיה'].filter(Boolean);
    return steps.length ? steps.join('. ') + '.' : '';
  }
  function syncProcess() { L.sync('p_process', processText()); }
  L.syncPrompt = () => { syncBlocks(); regen(); syncProcess(); syncFeedback(); };
  L.processText = processText; L.feedbackText = feedbackText; L.syncProcess = syncProcess; L.syncFeedback = syncFeedback;

  L.promptReady = () => !missing().length;
  L.promptComplete = () => !!state.image && P().approved && P().approvalKey === fingerprint(buildPrompt()) && P().imageKey === imageKey() && CHECKS.every(([k]) => has(k)) && L.promptReady();
  function tasks() {
    return L.tasks([['ארבעת המרכיבים', ['pq_what','pq_who','pq_why','pq_how'].every(has)], ['סגנון וסוג הדמיה', !!P().style && !!P().type], ['פרומפט מוכן', L.promptReady()], ['העלאת הדמיה', !!state.image], ['בדיקה ואישור', L.promptComplete()]]);
  }
  L.zones['pr-tasks'] = tasks; L.zones['pr-quad'] = quad; L.zones['pr-choices'] = choices; L.zones['pr-prompt'] = promptZone; L.zones['pr-compare'] = compare;
  const all = () => L.refresh('pr-tasks', 'pr-prompt', 'pr-choices', 'pr-compare', 'pr-improve');
  const update = () => { regen(); syncProcess(); syncFeedback(); save(); all(); updateProgress(); };

  L.on('prm:style', (b) => { P().style = P().style === b.dataset.v ? '' : b.dataset.v; update(); });
  L.on('prm:type', (b) => { P().type = P().type === b.dataset.v ? '' : b.dataset.v; update(); });
  L.on('prm:attr', (b) => { const a = P().attrs, v = b.dataset.v, i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else if (a.length < 8) a.push(v); update(); });
  L.on('prm:copy', () => { if (!L.promptReady()) return; regen(); save(); return copyHidden(buildPrompt(), 'lPromptStatus'); });
  L.onChange('prm:seen', (b) => { if (!state.image) return; ensureImageReview(); P().approved = false; P().seen[b.dataset.k] = b.checked; syncFeedback(); save(); L.refresh('pr-compare','pr-tasks','pr-improve'); });
  L.on('prm:ans', (b) => { if (!state.image) return; ensureImageReview(); P().approved = false; set(b.dataset.k,b.dataset.v); syncFeedback(); save(); L.refresh('pr-compare','pr-tasks','pr-improve'); });
  L.on('prm:approve', () => { ensureImageReview(); if (!state.image || !L.promptReady() || !CHECKS.every(([k])=>has(k))) return; P().approved = true; P().approvalKey = fingerprint(buildPrompt()); syncFeedback(); save(); L.refresh('pr-compare','pr-tasks'); L.say(L.s('ההדמיה אושרה','تم اعتماد التصور')); });
  function revision() {
    const fb = CHECKS.filter(([k]) => has(k)).map(([k,q]) => L.tr(q) + ' ' + L.tr(val(k))).join('\n');
    return buildPrompt() + '\n\n' + L.s('שפר את ההדמיה בהתאם למשוב הבא:','حسّن التصور وفق الملاحظات التالية:') + '\n' + [fb,val('ai_improve')].filter(Boolean).join('\n') + '\n' + L.s('שמור על יתר מאפייני המוצר.','حافظ على بقية خصائص المنتج.');
  }
  L.on('prm:copyrev', () => { if (!state.image || !L.promptReady() || !val('ai_improve').trim()) return; const t=revision(); L.sync('ai_revision',t); save(); return copyHidden(t,'lRevisionStatus'); });
  L.zones['pr-improve'] = () => field('ai_improve', 'מה נרצה לשנות או לשפר?', 'אופציונלי — אין צורך בשיפור אם ההדמיה מתאימה.', { short: true }) + '<div class="actions"><button type="button" class="btn small primary" data-l="prm:copyrev" ' + (state.image && L.promptReady() && val('ai_improve').trim() ? '' : 'disabled') + '>' + ic('copy') + ' ' + L.s('העתקת הפרומפט המשופר','نسخ التعليمة المحسنة') + '</button><span role="status" aria-live="polite" id="lRevisionStatus"></span></div>';


  // refresh the comparison area whenever the image changes (the page's own upload code replaces the upload box)
  const _ib = window.imageBox;
  let inZone = false;
  window.imageBox = function () { const r = _ib(); if (inZone) return r; setTimeout(() => { if (document.querySelector('[data-zone="pr-compare"]')) { syncFeedback(); save(); L.refresh('pr-compare', 'pr-tasks', 'pr-improve'); } }, 0); return r; };

  L.pages = L.pages || {};
  L.pages.prompt = () => { syncBlocks(); syncFeedback(); regen(); syncProcess(); save(); return header(5) + L.zone('pr-tasks', tasks) +
    L.panel('מאפיון להדמיה', 'image', `<div class="mini-flow" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[['design', 'אפיון המוצר', 'התכנון שלכן'], ['spark', 'כלי AI', 'הנחיה מדויקת'], ['image', 'הדמיה', 'המחשה חזותית']].map(([i, t, d]) => `<div class="flow-node">${ic(i)}<b>${t}</b><small>${d}</small></div>`).join('')}</div><p class="smalltext muted">הדמיה אינה מוצר פעיל. ככל שהאפיון מפורט יותר, גדל הסיכוי לתוצאה שתתאים לרעיון.</p>`, 'מהאפיון, דרך הנחיה מדויקת, אל תמונה של המוצר.') +
    example(11, 'כך המצגת ממחישה את המעבר מתשובות האפיון דרך כלי AI לתמונה של מוצר. אפשר ליישם את התהליך בכל תחום.') +
    L.panel('ארבעת המרכיבים של פרומפט', 'code', `<p class="hint">פרומפט הוא הנחיה ברורה ומפורטת שנותנות לבינה המלאכותית. ארבעת הכרטיסים מתמלאים אוטומטית מהאפיון. כדי לעדכן מידע, חזרו לשלב שבו הוגדר.</p>${L.zone('pr-quad', quad)}`) +
    example(12, 'פרומפט כללי כמו „צרי תמונה של אפליקציית איפור” נותן תוצאה כללית. פירוט המטרה, הקהל, המסכים, הצבעים והפעולות מאפשר תוצאה מדויקת יותר.') +
    L.panel('איך תיראה ההדמיה?', 'palette', L.zone('pr-choices', choices)) +
    L.panel('הפרומפט', 'spark', L.zone('pr-prompt', promptZone), 'נוצר אוטומטית מהאפיון והבחירות. אין צורך בכתיבה נוספת.') +
    L.panel('העלאת ההדמיה והשוואה לתכנון', 'image', `<input class="file-hidden" type="file" id="imageInput" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" aria-label="העלאת הדמיה">${L.zone('pr-compare', compare)}<p class="smalltext muted" style="margin:13px 0">אל תאשרו תמונה רק משום שהיא יפה. היא צריכה לייצג את המוצר שתכננתן.</p>${L.zone('pr-improve', L.zones['pr-improve'])}`) +
    '' + footer(5); };

  // changes in the four blocks / prompt keep the prompt and the task bar in step
  L.fieldHooks.push((k) => {
    if (/^pq_/.test(k)) { regen(); L.refresh('pr-prompt', 'pr-tasks'); }
    else if (k === 'prompt') { L.refresh('pr-tasks'); const n = document.querySelector('.l-lab small'); if (n) n.textContent = val('prompt').length + ' תווים'; }
    else if (['ai_improve', 'p_process', 'p_feedback', 'ai_revision'].includes(k)) { L.refresh('pr-tasks'); if(k==='ai_improve') { const b=document.querySelector('[data-l="prm:copyrev"]'); if(b) b.disabled=!(state.image && L.promptReady() && val('ai_improve').trim()); } }
  });
  const _complete = window.complete;
  window.complete = function(i) { return i === 5 ? L.promptComplete() : _complete(i); };
  // the page's journey text must ignore the icon we keep on each step
  window.journeyText = function () { return state.journey.filter((j) => ['title', 'see', 'do', 'next'].some((k) => (j[k] || '').trim())).map((j, i) => `${i + 1}. ${j.title || 'שלב שימוש'} — רואה: ${j.see || '—'}; עושה: ${j.do || '—'}; לאחר מכן: ${j.next || '—'}`).join('\n'); };
})();
