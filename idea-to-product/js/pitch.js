/* pitch.js — step 6 (building the pitch) and step 7 (rehearsal with the ק.ת.י.מ.ב.ה model).
   Step 6: seven story cards with an illustration, a short guide and an editable text that is assembled automatically from
   what the group already collected (never overwriting the group's own words), a role split, a time estimate and a clean
   presentation mode.  Step 7: model cards with a practice task and self-feedback, practice cards, a timer with a target
   bar, a role/time split and quick feedback chips. Everything is stored in the page's own fields and checks. */
(function () {
  'use strict';
  const L = window.L2P;

  /* illustration colours per card */
  const TONE = ['#7356c8', '#d9652b', '#376cc8', '#146b79', '#c0364b', '#b8860b', '#198754'];
  const SCENE = [
    ['bulb', 'פותחים בשאלה, סיפור או עובדה שמפתיעה'], ['search', 'מראים את הקושי האמיתי'], ['team', 'מציגים מי הקהל ומה הוא צריך'], ['bulb', 'מציגים את המוצר שלנו'],
    ['image', 'מראים איך זה נראה ואיך משתמשים'], ['spark', 'מסבירים למה אנחנו שונות'], ['flag', 'מסיימות במסר אחד שנשאר']];
  const GUIDE = ['שאלה, עובדה או סיפור קצר שמעוררים סקרנות — משפט או שניים.', 'מה הבעיה, ולמה חשוב לפתור אותה? כדאי לתת דוגמה אחת מוחשית.', 'מי מתמודד עם הבעיה? תארו אדם אחד שאפשר לדמיין.', 'מה פיתחתן, ואיך הוא נותן מענה? שם, סלוגן ופעולה מרכזית.', 'הראו את המוצר: איך הוא נראה, ומה עושה המשתמש צעד אחר צעד.', 'מה מייחד אותו מפתרונות אחרים, ומה הערך שלו?', 'מסר אחד קצר שהקהל יזכור, ותודה.'];
  const PRACTICE = [
    ['ק', 'אמרו את משפט הפתיחה פעמיים: בלחש, ואז בקול ברור ובקצב איטי. מה השתנה?'], ['ת', 'עמדו ברגליים יציבות, אמרו את הבעיה, ועשו צעד אחד קדימה רק כשעוברים לפתרון.'],
    ['י', 'הציגו את הפתרון כשהידיים מראות "גדול" ו"קטן" במקום המתאים. בלי תנועות מיותרות.'], ['מ', 'קראו משפט אחד מהכרטיס, הרימו מבט וסיימו אותו מול חברה אחת.'],
    ['ב', 'אמרו את הסיום בעל פה, בלי להסתכל בדף. חזרו עד שזה זורם.'], ['ה', 'הציגו את שם המוצר כאילו הוא הדבר הכי מרגש ששמעתן השבוע.'],
    ['ק', 'הדגישו מילה אחת חשובה בכל משפט של הפתרון.'], ['מ', 'הציגו את ההדגמה מול קהל של שלוש חברות ובדקו שכולן מבינות.']];
  const GOOD = ['דיברנו ברור', 'שמרנו על קשר עין', 'המעברים היו חלקים', 'עמדנו בזמן', 'הקהל הבין את הבעיה', 'ההדגמה הייתה ברורה'];
  const BETTER = ['לדבר לאט יותר', 'להרים מבט מהדף', 'לקצר את הפתיחה', 'לתרגל את המעברים', 'להוסיף דוגמה אחת', 'להתאים את הזמן'];

  L.register('pitch', { blank: () => ({ self: {}, card: 0, lastTime: 0 }), clean(r) { const o = { self: {}, card: 0 }; if (!r || typeof r !== 'object') return o;
    if (r.self && typeof r.self === 'object') for (let i = 0; i < 6; i++) { const v = r.self[i]; if (v === 'good' || v === 'improve') o.self[i] = v; }
    o.card = L.int(r.card, 0, 7, 0); o.lastTime=L.int(r.lastTime,0,86400,0); return o; } });
  const PT = () => L.learn().pitch;
  const S = () => L.learn().spec || { actions: [], benefits: [], unique: [] };

  /* ---------- the first script, assembled from everything collected so far ---------- */
  allFields.push(['reh_note','הערה לתרגול']);
  const name = () => val('name') || 'המוצר שלנו';
  const BUILD = {
    pitch_open: () => (val('r_problem') ? L.s('דמיינו את המצב הבא: ','تخيلوا الموقف التالي: ')+val('r_problem')+L.s('. חיפשנו דרך להתמודד עם הקושי.','. بحثنا عن طريقة للتعامل مع هذه الصعوبة.') : ''),
    pitch_problem: () => val('p_problem') || val('r_problem'),
    pitch_audience: () => val('p_audience') || val('r_audience') || val('audience'),
    pitch_solution: () => val('p_solution') || [name(),val('idea')].filter(Boolean).join(' — '),
    pitch_demo: () => { const t = state.journey.filter((j) => (j.title || '').trim()).map((j) => j.title); return [val('appearance'), t.length ? 'המשתמש עובר: ' + t.join(' ← ') : ''].filter(Boolean).join('. '); },
    pitch_innovation: () => val('p_new') || [S().benefits.length ? 'הערך שלו: ' + S().benefits.map((a) => a.text).join(', ') : '', S().unique.length ? 'מה שמייחד אותו: ' + S().unique.map((a) => a.text).join(', ') : ''].filter(Boolean).join('. ') || val('unique') || val('p_new'),
    pitch_end: () => (has('name') ? `${name()}${has('slogan') ? ' — ' + val('slogan') : ''}. תודה רבה!` : ''),
  };
  const syncPitch = () => { for (const [k] of pitchFields) L.sync(k, BUILD[k] ? BUILD[k]() : ''); };
  L.syncPitch = syncPitch;
  const words = (t) => (t || '').trim().split(/\s+/).filter(Boolean).length;
  const secs = (n) => Math.round(n / 115 * 60);
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const members = () => val('members').split(/[,،\n;]+/).map((s) => s.trim()).filter(Boolean);

  /* ---------- step 6 ---------- */
  function tasks() {
    const f = pitchFields.filter(([k]) => has(k)).length, sp = pitchFields.filter(([k]) => has('speaker_' + k)).length, w = pitchFields.reduce((n, [k]) => n + words(val(k)), 0), s = secs(w);
    return L.tasks([['שבעה כרטיסי סיפור (' + f + '/7)', f === 7], ['חלוקת תפקידים (' + sp + '/7)', sp === 7], ['אורך 2–3 דקות', s >= 120 && s <= 180], ['הפוסטר וההדמיה מוכנים', !!state.image && has('p_solution')]]);
  }
  let activePitch=0;
  function cards() {
    const [k,l,h]=pitchFields[activePitch], [ico,cap]=SCENE[activePitch];
    const options=activePitch===0?'<div class="l-opening-choices">'+[
      ['question',L.s('שאלה מסקרנת','سؤال مثير للاهتمام')],['scene',L.s('מצב מהחיים','موقف من الحياة')],['message',L.s('מסר מעורר עניין','رسالة جذابة')]
    ].map(([id,t])=>'<button class="btn small" data-l="pt:opening" data-v="'+id+'">'+t+'</button>').join('')+'</div>':'';
    return '<div class="l-story-board">'+pitchFields.map(([id,title],i)=>'<button type="button" class="l-workspace-tab '+(activePitch===i?'on':'')+'" data-l="pt:card" data-i="'+i+'" aria-pressed="'+(activePitch===i)+'">'+ic(SCENE[i][0])+'<span>'+String(i+1).padStart(2,'0')+' · '+esc(title)+'</span></button>').join('')+'</div><article class="l-pcard"><div class="l-pc-b"><h3>'+ic(ico)+' '+esc(l)+'</h3><p>'+esc(GUIDE[activePitch])+'</p>'+options+'<label class="sr-only" for="f-'+k+'">'+esc(l)+'</label><textarea id="f-'+k+'" data-field="'+k+'" rows="5" maxlength="4000" placeholder="'+esc(h)+'">'+esc(val(k))+'</textarea><button type="button" class="btn small" data-l="pt:resetText" data-k="'+k+'">'+ic('refresh')+' '+L.s('שחזור הניסוח המוצע','استعادة النص المقترح')+'</button></div></article>';
  }
  L.on('pt:card',b=>{activePitch=L.int(Number(b.dataset.i),0,6,0);L.refresh('pt-cards');});
  L.on('pt:resetText',b=>{const k=b.dataset.k;if(!BUILD[k]||!confirm(L.s('לחזור לניסוח האוטומטי?','العودة إلى النص التلقائي؟')))return;L.unlock(k);syncPitch();save();L.refresh('pt-cards','pt-tasks','pt-budget','pt-roles');});
  L.on('pt:opening',b=>{
    if(!has('r_problem'))return;
    if(L.isEdited('pitch_open')&&!confirm(L.s('להחליף את הפתיחה הקיימת?','استبدال المقدمة الحالية؟')))return;
    const v=b.dataset.v, t=v==='question'?L.s('איך אפשר להתמודד עם הקושי הבא: ','كيف يمكن التعامل مع الصعوبة التالية: ')+val('r_problem')+'?':v==='scene'?BUILD.pitch_open():L.s('לכל אתגר יש הזדמנות לפתרון. ','لكل تحدٍ فرصة لإيجاد حل. ')+val('r_problem');
    set('pitch_open',t);L.refresh('pt-cards','pt-tasks','pt-budget','pt-roles');
  });
  function assignment(){return '<div class="l-speaker-board">'+pitchFields.map(([k,l])=>'<div class="l-speaker-row"><b>'+esc(l)+'</b>'+speakerOptions('speaker_'+k)+'</div>').join('')+'</div>'+L.zone('pt-roles',roles);}

  function budget() {
    const w = pitchFields.reduce((n, [k]) => n + words(val(k)), 0), s = secs(w), pct = Math.min(100, Math.round(s / 180 * 100)), cls = s < 120 ? 'short' : s > 180 ? 'long' : 'ok';
    return `<div class="l-budget ${cls}"><div class="l-bar" role="img" aria-label="אורך הפיץ׳ ${mmss(s)} דקות"><i style="width:${pct}%"></i><b style="inset-inline-start:${Math.round(120 / 180 * 100)}%"></b></div>
      <p><b>${mmss(s)}</b> דקות בהערכה (${w} מילים). ${s < 120 ? 'קצר מהמומלץ — אפשר להרחיב.' : s > 180 ? 'ארוך מהמומלץ — כדאי לקצר.' : 'באורך המומלץ (2–3 דקות).'}</p></div>`;
  }
  function roles() {
    const mem = members(), map = {};
    for (const [k] of pitchFields) { const sp = val('speaker_' + k).trim(); if (sp) { (map[sp] = map[sp] || { n: 0, w: 0 }).n++; map[sp].w += words(val(k)); } }
    const names = [...new Set([...mem, ...Object.keys(map)])];
    if (!names.length) return `<p class="hint">כתבו חברות קבוצה בשלב הפתיחה, או שם בכל כרטיס, כדי לראות את חלוקת התפקידים.</p>`;
    const max = Math.max(1, ...Object.values(map).map((x) => x.w));
    return `<ul class="l-roles">${names.map((n) => { const m = map[n] || { n: 0, w: 0 }; return `<li><b>${esc(n)}</b><span class="l-role-bar"><i style="width:${Math.round(m.w / max * 100)}%"></i></span><small>${m.n} כרטיסים · ${mmss(secs(m.w))}</small></li>`; }).join('')}</ul>`;
  }
  function script() { return `<div class="script" id="pitchScript">${pitchScript()}</div><p class="hint" id="pitchEstimate" style="margin:9px 0 0">${estimate()}</p>`; }
  L.zones['pt-tasks'] = tasks; L.zones['pt-budget'] = budget; L.zones['pt-roles'] = roles; L.zones['pt-cards'] = cards;

  const presentBtn = (extra) => `<button type="button" class="btn small primary" data-l="pt:present">${ic('screen')} מצב הצגה נקי</button>${extra || ''}`;
  L.pages = L.pages || {};
  L.pages.pitch=()=>{syncPitch();save();return header(6)+L.zone('pt-tasks',tasks)+L.workspace('pitch',[
    [L.s('בניית הסיפור','بناء القصة'),'book',()=>L.panel(L.s('שבעה כרטיסי סיפור','سبع بطاقات قصة'),'flag',L.zone('pt-cards',cards))],
    [L.s('חלוקת ההצגה','توزيع العرض'),'team',()=>L.panel('חלוקת תפקידים','team',assignment())],
    [L.s('הפיץ׳ שלנו','عرضنا المقنع'),'mic',()=>L.panel('אורך הפיץ׳','clock',L.zone('pt-budget',budget))+L.panel(L.s('התסריט שלנו','نصنا'),'book',script()+'<div class="actions">'+presentBtn('<button class="btn small" data-action="copy-pitch">'+ic('copy')+' העתקת הפיץ׳</button>')+'</div>')]
  ])+footer(6);};

  L.on('pt:refill', () => { syncPitch(); save(); L.refresh('pt-cards', 'pt-tasks', 'pt-budget', 'pt-roles'); const sc = document.getElementById('pitchScript'); if (sc) sc.innerHTML = pitchScript(); L.say('הכרטיסים שלא נערכו ידנית עודכנו. ניסוחים שכתבתן נשארו.'); });
  L.fieldHooks.push((k) => {
    if (/^pitch_/.test(k)) { const w = words(val(k)), n = document.querySelector('[data-pw="' + k + '"]'); if (n) n.textContent = `${w} מילים · ${secs(w)} שנ׳`; L.refresh('pt-budget', 'pt-tasks', 'pt-roles'); }
    else if (/^speaker_/.test(k) || k === 'members') L.refresh('pt-roles', 'pt-tasks');
  });

  /* ---------- the clean presentation mode ---------- */
  let slide = 0, pTimer = 0;
  const slides = () => [{ t: 'title' }, ...pitchFields.map(([k, l], i) => ({ t: 'card', k, l, i }))];
  function dlg() {
    let d = document.getElementById('lPresent');
    if (!d) { d = document.createElement('dialog'); d.id = 'lPresent'; d.className = 'l-present'; d.setAttribute('aria-label', 'מצב הצגה'); document.body.appendChild(d);
      d.addEventListener('close', () => { clearInterval(pTimer); pTimer = 0; });
      d.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); go(1); } else if (e.key === 'ArrowRight') { e.preventDefault(); go(-1); } }); }
    return d;
  }
  function slideHTML() {
    const all = slides(), s = all[slide], tone = s.t === 'title' ? '#376cc8' : TONE[s.i];
    const [a] = state.palette;
    let body;
    if (s.t === 'title') body = `${state.logo.enabled ? logoImg() : ''}<h1>${esc(val('name') || val('team') || 'המיזם שלנו')}</h1><p class="l-pr-sub">${esc(val('slogan'))}</p><p class="l-pr-mem">${esc(val('members') || '')}</p>`;
    else {
      const sp = val('speaker_' + s.k), img = s.k === 'pitch_demo' && state.image ? `<img class="l-pr-img" src="${state.image}" alt="הדמיית המוצר">` : '';
      body = `<div class="l-pr-ic">${ic(SCENE[s.i][0])}</div><h2>${esc(s.l)}</h2>${sp ? `<p class="l-pr-sp">${esc(sp)}</p>` : ''}<p class="l-pr-t">${esc(val(s.k) || 'טרם נכתב')}</p>${img}`;
    }
    return `<div class="l-pr" style="--tone:${tone};--brand:${a}"><div class="l-pr-top"><span class="l-pr-timer" id="lPrTimer">${timerView()}</span><button type="button" class="btn small" data-l="pt:ptimer">${ic('clock')} התחלה / השהיה</button><button type="button" class="btn small ghost" data-l="pt:pclose" aria-label="סגירה">✕ יציאה</button></div>
      <div class="l-pr-body">${body}</div>
      <div class="l-pr-nav"><button type="button" class="btn" data-l="pt:pnav" data-d="-1" ${slide === 0 ? 'disabled' : ''}>${ic('arrow')} הקודם</button><span class="l-pr-dots">${all.map((_, i) => `<i class="${i === slide ? 'on' : ''}"></i>`).join('')}</span><button type="button" class="btn primary" data-l="pt:pnav" data-d="1" ${slide === all.length - 1 ? 'disabled' : ''}>הבא ${ic('left')}</button></div></div>`;
  }
  function go(d) { const n = slides().length; slide = Math.max(0, Math.min(n - 1, slide + d)); dlg().innerHTML = slideHTML(); const b = dlg().querySelector('.l-pr-nav .primary:not(:disabled)'); if (b) b.focus(); }
  L.present = (from) => { slide = from || 0; const d = dlg(); d.innerHTML = slideHTML(); if (!d.open) d.showModal(); clearInterval(pTimer); pTimer = setInterval(() => { const t = document.getElementById('lPrTimer'); if (t) t.textContent = timerView(); }, 500); };
  L.on('pt:present', () => L.present(0));
  L.on('pt:pnav', (b) => go(+b.dataset.d));
  L.on('pt:pclose', () => dlg().close());
  L.on('pt:ptimer', () => { runAction('timer-toggle'); });

  /* ---------- step 7: rehearsal ---------- */
  /* the six letters of the model: in Arabic the mnemonic has its own letters (ص.و.ي.ن.ث.ح) */
  const LET = (c) => (L.isAr() ? ({ 'ק': 'ص', 'ת': 'و', 'י': 'ي', 'מ': 'ن', 'ב': 'ث', 'ה': 'ح' })[c] || c : c);
  function modelCards() {
    return `<div class="l-mcards">${model.map(([a, l, d], i) => {
      const done = !!state.checks['model' + i], self = PT().self[i] || '', pr = PRACTICE.filter((x) => x[0] === a)[0] || PRACTICE[i];
      return `<article class="l-mcard${done ? ' done' : ''}"><header><span class="letter" data-notr>${LET(a)}</span><h3>${l}</h3></header><p>${d}</p>
        <div class="l-mtask">${ic('target')}<span>${pr[1]}</span></div>
        
        <div class="l-seg" role="group" aria-label="משוב עצמי: ${l}"><button type="button" class="${self === 'good' ? 'on' : ''}" data-l="pt:self" data-i="${i}" data-v="good" aria-pressed="${self === 'good'}">${ic('check')} ${L.s('תרגלנו בהצלחה','تدربنا بنجاح')}</button><button type="button" class="${self === 'improve' ? 'on warn' : ''}" data-l="pt:self" data-i="${i}" data-v="improve" aria-pressed="${self === 'improve'}">${ic('up')} ${L.s('נדרש תרגול נוסף','نحتاج إلى تدريب إضافي')}</button></div></article>`;
    }).join('')}</div>`;
  }
  function deck() {
    const i = PT().card % PRACTICE.length, c = PRACTICE[i];
    return `<div class="l-deck"><div class="l-deck-card"><span class="letter" data-notr>${LET(c[0])}</span><p>${c[1]}</p><small>כרטיס ${i + 1} מתוך ${PRACTICE.length}</small></div><div class="actions"><button type="button" class="btn small" data-l="pt:deck" data-d="-1">${ic('arrow')} קודם</button><button type="button" class="btn small primary" data-l="pt:deck" data-d="1">כרטיס הבא ${ic('left')}</button></div></div>`;
  }
  function chips(field, list) {
    const cur = val(field);
    return `<div class="l-chips">${list.map((t) => L.chip(t, cur.includes(L.tr(t)), `data-l="pt:fb" data-f="${field}" data-t="${esc(t)}"`)).join('')}</div>`;
  }
  const rehTasks = () => {
    const done = model.filter((_, i) => state.checks['model' + i]).length;
    return L.tasks([['ששת המרכיבים (' + done + '/6)', done === 6], ['תרגול הקבוצה', ['all_present', 'transitions', 'practice'].every((k) => state.checks[k])]]);
  };
  const timerZone = () => { const e = elapsed(), pct = Math.min(100, Math.round(e / 180 * 100)); return `<div class="timer"><div class="timer-number" id="timerNumber">${timerView()}</div><div class="l-bar t" aria-hidden="true"><i id="timerBar" style="width:${pct}%"></i><b style="inset-inline-start:${Math.round(120 / 180 * 100)}%"></b></div><p>יעד מומלץ: 2–3 דקות</p><div class="actions"><button type="button" class="btn primary small" data-action="timer-toggle" id="timerToggle">${timerHandle ? 'השהיה' : elapsed() ? 'המשך' : 'התחלה'}</button><button type="button" class="btn small" data-action="timer-reset">איפוס</button></div><p id="timerHint" style="margin:9px 0 0">${timerMessage()}</p></div>`; };
  L.zones['rh-tasks'] = rehTasks; L.zones['rh-models'] = modelCards; L.zones['rh-deck'] = deck; L.zones['rh-fb'] = () => `<p class="hint">מה היה מוצלח?</p>${chips('rehearse_good', GOOD)}<p class="hint">מה אפשר לשפר?</p>${chips('rehearse_improve', BETTER)}${field('reh_note', L.s('הערה אופציונלית','ملاحظة اختيارية'), '', { short: true })}`;
  const _ut = window.updateTimer;
  window.updateTimer = function () { _ut(); const b = document.getElementById('timerBar'); if (b) b.style.width = Math.min(100, Math.round(elapsed() / 180 * 100)) + '%'; };

  L.on('pt:self', (b) => { const m = PT().self, i = b.dataset.i; m[i] = m[i] === b.dataset.v ? '' : b.dataset.v; if (!m[i]) delete m[i]; state.checks['model'+i]=!!m[i];save(); L.refresh('rh-models','rh-tasks'); });
  L.on('pt:deck', (b) => { const n = PRACTICE.length; PT().card = (PT().card + (+b.dataset.d) + n) % n; save(); L.refresh('rh-deck'); });
  L.on('pt:fb', (b) => { const f = b.dataset.f, t = L.tr(b.dataset.t), cur = val(f); const line = '• ' + t; set(f, cur.includes(t) ? cur.split('\n').filter((x) => !x.includes(t)).join('\n') : (cur ? cur + '\n' : '') + line); L.refresh('rh-fb', 'rh-tasks'); updateProgress(); });
  document.addEventListener('change', (e) => { const el = e.target; if (el.dataset && el.dataset.check !== undefined && /^(model\d|all_present|transitions|practice)/.test(el.dataset.check)) { setTimeout(() => { L.refresh('rh-models', 'rh-tasks'); }, 0); } });
  L.fieldHooks.push((k) => { if (/^(rehearse_|demo_)/.test(k)) L.refresh('rh-tasks'); });

  L.rehearsalComplete=()=>model.every((_,i)=>state.checks['model'+i])&&['all_present','transitions','practice'].every(k=>state.checks[k]);
  const oldComplete=window.complete;
  window.complete=i=>i===7?L.rehearsalComplete():oldComplete(i);
  const oldAction=window.runAction;
  window.runAction=function(a,el){const before=elapsed(),running=!!timerHandle;const out=oldAction(a,el);if(a==='timer-toggle'&&running&&before>0){PT().lastTime=before;save();}if(a==='timer-reset'&&before>0){PT().lastTime=before;save();}return out;};
  L.pages.rehearse=()=>header(7)+L.zone('rh-tasks',rehTasks)+L.workspace('rehearse',[
    ['ק.ת.י.מ.ב.ה','mic',()=>L.panel('מודל ק.ת.י.מ.ב.ה','mic',L.zone('rh-models',modelCards),L.s('תרגלו כל מרכיב בפועל. השוו בעל פה בין שתי הדגמות של המדריך.','تدربوا عمليًا على كل عنصر. قارنوا شفهيًا بين عرضين للمرشد.'))],
    [L.s('חזרה גנרלית','بروفة كاملة'),'screen',()=>'<div class="split2"><div>'+L.panel(L.s('תוצרי המיזם','نواتج المشروع'),'poster',(state.image?'<img class="l-out-img" src="'+state.image+'" alt="'+L.s('הדמיית המוצר','تصور المنتج')+'">':'')+'<div class="actions"><button class="btn small" data-l="pst:full">'+ic('poster')+' '+L.s('פוסטר חקר','ملصق البحث')+'</button></div>')+L.panel(L.s('הפיץ׳ שלנו','عرضنا المقنع'),'book',script())+'</div><div>'+L.panel('מד זמן לתרגול','clock',timerZone()+presentBtn())+L.panel('חלוקת תפקידים','team',roles())+L.panel(L.s('מוכנות הצוות','جاهزية الفريق'),'check','<div class="check-list">'+check('all_present','כל חברי הצוות משתתפים בהצגה')+check('transitions','תרגלנו את המעברים בין המציגים')+check('practice','תרגלנו עם הפוסטר וההדמיה')+'</div>')+'</div></div>'],
    [L.s('משוב ושיפור','الملاحظات والتحسين'),'target',()=>L.panel(L.s('סיכום התרגול','ملخص التدريب'),'team',L.zone('rh-fb',L.zones['rh-fb']))]
  ])+footer(7);

})();
