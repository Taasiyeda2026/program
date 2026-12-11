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

  L.register('pitch', { blank: () => ({ self: {}, card: 0 }), clean(r) { const o = { self: {}, card: 0 }; if (!r || typeof r !== 'object') return o;
    if (r.self && typeof r.self === 'object') for (let i = 0; i < 6; i++) { const v = r.self[i]; if (v === 'good' || v === 'improve') o.self[i] = v; }
    o.card = L.int(r.card, 0, 7, 0); return o; } });
  const PT = () => L.learn().pitch;
  const S = () => L.learn().spec || { actions: [], benefits: [], unique: [] };

  /* ---------- the first script, assembled from everything collected so far ---------- */
  const name = () => val('name') || 'המוצר שלנו';
  const BUILD = {
    pitch_open: () => (val('r_problem') ? `האם קרה לכן פעם משהו כזה: ${val('r_problem')}? אנחנו נתקלנו בזה — ופיתחנו פתרון.` : ''),
    pitch_problem: () => [val('p_problem') || val('r_problem'), val('r_difficulty')].filter(Boolean).join(' '),
    pitch_audience: () => [val('audience') || val('r_audience'), val('goal') && 'המוצר נועד: ' + val('goal')].filter(Boolean).join('. '),
    pitch_solution: () => [name() && has('name') ? `${name()}${has('slogan') ? ' — ' + val('slogan') : ''}` : '', val('p_solution') || val('idea'), S().actions.length ? 'הוא מאפשר: ' + S().actions.map((a) => a.text).join(', ') : ''].filter(Boolean).join('. '),
    pitch_demo: () => { const t = state.journey.filter((j) => (j.title || '').trim()).map((j) => j.title); return [val('appearance'), t.length ? 'המשתמש עובר: ' + t.join(' ← ') : ''].filter(Boolean).join('. '); },
    pitch_innovation: () => [S().benefits.length ? 'הערך שלו: ' + S().benefits.map((a) => a.text).join(', ') : '', S().unique.length ? 'מה שמייחד אותו: ' + S().unique.map((a) => a.text).join(', ') : ''].filter(Boolean).join('. ') || val('unique') || val('p_new'),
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
    return L.tasks([['שבעה כרטיסי סיפור (' + f + '/7)', f === 7], ['חלוקת תפקידים (' + sp + '/7)', sp === 7], ['אורך 2–3 דקות', s >= 100 && s <= 210], ['הפוסטר וההדמיה מוכנים', !!state.image && has('p_solution')]]);
  }
  function cards() {
    return `<div class="l-pcards">${pitchFields.map(([k, l, h], i) => {
      const [ico, cap] = SCENE[i], w = words(val(k));
      return `<article class="l-pcard" style="--tone:${TONE[i]}"><div class="l-pc-art" aria-hidden="true"><span class="l-pc-n">${i + 1}</span>${ic(ico)}<small>${cap}</small></div>
        <div class="l-pc-b"><h3>${l} <span data-badge="${k}">${L.badge(k)}</span></h3><p class="l-pc-g">${GUIDE[i]}</p>
        <label class="sr-only" for="f-${k}">${l}</label><textarea id="f-${k}" data-field="${k}" rows="4" maxlength="4000" placeholder="${esc(h)}">${esc(val(k))}</textarea>
        <div class="l-pc-f"><span class="l-pc-w" data-pw="${k}">${w} מילים · ${secs(w)} שנ׳</span><div class="speaker-field">${speakerOptions('speaker_' + k)}</div></div></div></article>`;
    }).join('')}</div>`;
  }
  function budget() {
    const w = pitchFields.reduce((n, [k]) => n + words(val(k)), 0), s = secs(w), pct = Math.min(100, Math.round(s / 210 * 100)), cls = s < 100 ? 'short' : s > 210 ? 'long' : 'ok';
    return `<div class="l-budget ${cls}"><div class="l-bar" role="img" aria-label="אורך הפיץ׳ ${mmss(s)} דקות"><i style="width:${pct}%"></i><b style="inset-inline-start:${Math.round(100 / 210 * 100)}%"></b></div>
      <p><b>${mmss(s)}</b> דקות בהערכה (${w} מילים). ${s < 100 ? 'קצר מהמומלץ — אפשר להרחיב.' : s > 210 ? 'ארוך מהמומלץ — כדאי לקצר.' : 'באורך המומלץ (2–3.5 דקות).'}</p></div>`;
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
  L.pages.pitch = () => { syncPitch(); save(); return header(6) + L.zone('pt-tasks', tasks) +
    call('פיץ׳ (Pitch)', 'דרך קצרה, ממוקדת ומשכנעת להציג רעיון. כל כרטיס כבר מתמלא ממה שאספתן — תקנו, קצרו והתאימו לדיבור. אין להקריא את הפוסטר: מספרים את הסיפור של המוצר.', 'mic') +
    L.panel('שבעה כרטיסי סיפור', 'flag', `<div class="actions" style="margin-bottom:12px">${presentBtn(`<button type="button" class="btn small" data-action="copy-pitch">${ic('copy')} העתקת הפיץ׳</button><button type="button" class="btn small" data-l="pt:refill">${ic('refresh')} עדכון כרטיסים שלא נערכו</button>`)}</div>${L.zone('pt-cards', cards)}`, 'חלקו את ההצגה בין כל חברות הקבוצה. כולן צריכות להכיר את המיזם.') +
    `<div class="split2"><div>${L.panel('חלוקת תפקידים', 'team', L.zone('pt-roles', roles), 'כמה כל אחת מדברת — כדאי שיהיה מאוזן.')}${L.panel('אורך הפיץ׳', 'clock', L.zone('pt-budget', budget), 'אורך מומלץ: 2–3 דקות.')}</div>
      <div>${L.panel('התסריט שלכן', 'book', script(), 'מורכב מהכרטיסים לפי הסדר, ומתעדכן בזמן הכתיבה.')}</div></div>` + footer(6); };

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
        <label class="l-mchk"><input type="checkbox" data-check="model${i}" ${done ? 'checked' : ''}> תרגלנו את המרכיב</label>
        <div class="l-seg" role="group" aria-label="משוב עצמי: ${l}"><button type="button" class="${self === 'good' ? 'on' : ''}" data-l="pt:self" data-i="${i}" data-v="good" aria-pressed="${self === 'good'}">${ic('check')} חזק</button><button type="button" class="${self === 'improve' ? 'on warn' : ''}" data-l="pt:self" data-i="${i}" data-v="improve" aria-pressed="${self === 'improve'}">${ic('up')} לשיפור</button></div></article>`;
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
    return L.tasks([['ששת המרכיבים (' + done + '/6)', done === 6], ['תרגול הקבוצה', ['all_present', 'transitions', 'practice'].every((k) => state.checks[k])], ['משוב על ההדגמה', ['demo_compare', 'demo_difference', 'demo_model'].every(has)], ['משוב עצמי', has('rehearse_good') && has('rehearse_improve')]]);
  };
  const timerZone = () => { const e = elapsed(), pct = Math.min(100, Math.round(e / 180 * 100)); return `<div class="timer"><div class="timer-number" id="timerNumber">${timerView()}</div><div class="l-bar t" aria-hidden="true"><i id="timerBar" style="width:${pct}%"></i><b style="inset-inline-start:${Math.round(120 / 180 * 100)}%"></b></div><p>יעד מומלץ: 2–3 דקות</p><div class="actions"><button type="button" class="btn primary small" data-action="timer-toggle" id="timerToggle">${timerHandle ? 'השהיה' : elapsed() ? 'המשך' : 'התחלה'}</button><button type="button" class="btn small" data-action="timer-reset">איפוס</button></div><p id="timerHint" style="margin:9px 0 0">${timerMessage()}</p></div>`; };
  L.zones['rh-tasks'] = rehTasks; L.zones['rh-models'] = modelCards; L.zones['rh-deck'] = deck; L.zones['rh-fb'] = () => `<p class="hint">מה היה מוצלח?</p>${chips('rehearse_good', GOOD)}${field('rehearse_good', 'מה היה מוצלח בתרגול?', '', { short: true })}<p class="hint">מה אפשר לשפר?</p>${chips('rehearse_improve', BETTER)}${field('rehearse_improve', 'מה אפשר לשפר?', '', { short: true })}`;
  const _ut = window.updateTimer;
  window.updateTimer = function () { _ut(); const b = document.getElementById('timerBar'); if (b) b.style.width = Math.min(100, Math.round(elapsed() / 180 * 100)) + '%'; };

  L.on('pt:self', (b) => { const m = PT().self, i = b.dataset.i; m[i] = m[i] === b.dataset.v ? '' : b.dataset.v; if (!m[i]) delete m[i]; save(); L.refresh('rh-models'); });
  L.on('pt:deck', (b) => { const n = PRACTICE.length; PT().card = (PT().card + (+b.dataset.d) + n) % n; save(); L.refresh('rh-deck'); });
  L.on('pt:fb', (b) => { const f = b.dataset.f, t = L.tr(b.dataset.t), cur = val(f); const line = '• ' + t; set(f, cur.includes(t) ? cur.split('\n').filter((x) => !x.includes(t)).join('\n') : (cur ? cur + '\n' : '') + line); L.refresh('rh-fb', 'rh-tasks'); updateProgress(); });
  document.addEventListener('change', (e) => { const el = e.target; if (el.dataset && el.dataset.check !== undefined && /^(model\d|all_present|transitions|practice)/.test(el.dataset.check)) { setTimeout(() => { L.refresh('rh-models', 'rh-tasks'); }, 0); } });
  L.fieldHooks.push((k) => { if (/^(rehearse_|demo_)/.test(k)) L.refresh('rh-tasks'); });

  L.pages.rehearse = () => header(7) + L.zone('rh-tasks', rehTasks) +
    L.panel('מודל ק.ת.י.מ.ב.ה', 'mic', `<p class="hint">גם מוצר מצוין צריך הצגה טובה. לכל מרכיב יש משימת תרגול קצרה: בצעו, סמנו שתרגלתן, ושימו לב מה חזק ומה לשפר.</p>${L.zone('rh-models', modelCards)}`) +
    L.panel('כרטיסי תרגול', 'bulb', L.zone('rh-deck', deck), 'שלפו כרטיס אחרי כרטיס ותרגלו בקבוצה.') +
    L.panel('מתבוננות בהדגמת המדריכה', 'team', `<p>המדריכה תציג אותו משפט פעמיים: תחילה בקול חלש, ללא קשר עין וללא התלהבות; ואז בקול ברור, בעמידה יציבה, בקשר עין, עם תנועות ידיים והתלהבות.</p>${field('demo_compare', 'איזו הצגה הייתה מעניינת ומשכנעת יותר?', 'הסבירו מדוע.', { short: true })}${field('demo_difference', 'מה היה שונה בין שתי ההצגות?', '', { short: true })}${field('demo_model', 'אילו מרכיבים ממודל ק.ת.י.מ.ב.ה זיהיתן בהצגה השנייה?', '', { short: true })}`) +
    `<div class="split2"><div>${L.panel('עבודת צוות · תרגול הפיץ׳', 'team', `<p>תרגלו כמה פעמים, בדקו את המעברים בין המציגות ושלבו את הפוסטר וההדמיה. תנו משוב זו לזו.</p><div class="check-list">${check('all_present', 'כל חברות הקבוצה מכירות את המיזם ומשתתפות בהצגה')}${check('transitions', 'תרגלנו את המעברים בין המציגות')}${check('practice', 'תרגלנו עם הפוסטר וההדמיה מספר פעמים')}</div>${L.zone('rh-fb', L.zones['rh-fb'])}<div class="actions"><button type="button" class="btn small" data-go="6">${ic('mic')} עדכון הפיץ׳</button></div>`, 'התוצר: פיץ׳ קבוצתי באורך מומלץ של 2–3 דקות.')}</div>
      <div>${L.panel('מד זמן לתרגול', 'clock', timerZone() + `<div class="actions" style="margin-top:12px">${presentBtn()}</div>`)}${L.panel('חלוקת תפקידים', 'team', roles())}</div></div>` +
    call('אתן מכירות את המוצר טוב יותר מכל אחד אחר', 'האמינו ברעיון, התכוננו, תרגלו והעבירו לקהל את ההתלהבות מהדרך ומהמוצר שיצרתן.', 'spark') + footer(7);
})();
