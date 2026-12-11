/* research.js — step 1 as an interactive board: domain cards, problem cards, an audience card, a comparison of existing
   solutions, idea cards, ranking and the choice of the leading idea. Everything the board collects is written into the
   same answers the page always had (r_problem, r_audience … idea) so the poster, prompt, report and progress keep working. */
(function () {
  'use strict';
  const L = window.L2P;
  const SUGGEST = {
    makeup: ['קשה לדעת איזה מוצר איפור מתאים לגוון העור שלי', 'קשה לנסות מוצרים לפני שקונים אותם', 'לא ברור באיזה סדר להשתמש במוצרי טיפוח', 'קשה לדעת אילו מרכיבים מתאימים לעור רגיש', 'מוצרים נגמרים או פגי תוקף בלי שמרגישים'],
    school: ['קשה לזכור מתי יש מבחנים והגשות', 'קשה להתרכז כשלומדים לבד בבית', 'חומרי הלימוד מפוזרים בכמה מקומות', 'קשה לקבל עזרה מהירה כשלא מבינים שיעורי בית', 'אין דרך נוחה ללמוד יחד בקבוצה'],
    shop: ['קשה להשוות מחירים בין חנויות', 'קונים דברים ואז כמעט לא משתמשים בהם', 'קשה למצוא מתנה שמתאימה לאדם מסוים', 'אין מספיק מידע אמין על איכות המוצר', 'הרשימה לסופר נשכחת בבית'],
    safety: ['קשה להגיע בבטחה לבית הספר ברגל או באופניים', 'נהגים לא תמיד רואים הולכי רגל בחושך', 'אין דרך פשוטה לעדכן הורים שהגעתי', 'קשה לדעת מתי האוטובוס מגיע', 'לא תמיד ברור איפה בטוח לחצות'],
    pets: ['קשה לזכור מועדי חיסונים והאכלה', 'קשה למצוא וטרינר או פנסיון מהימן', 'לא ברור איזה אוכל מתאים לחיה שלי', 'חיות מחמד הולכות לאיבוד', 'קשה להבין למה החיה מתנהגת כך'],
    nature: ['נזרקת הרבה פסולת שאפשר היה למחזר', 'קשה לדעת לאיזה פח לזרוק כל דבר', 'מבזבזים מים וחשמל בלי להרגיש', 'אנשים לא מכירים צמחים וחיות בסביבתם', 'קשה לטפל בעציצים ובגינה'],
    health: ['קשה לשמור על שגרת שינה', 'שוכחים לשתות מים במהלך היום', 'קשה להתמיד בפעילות גופנית', 'אין דרך קלה לעקוב אחרי מצב הרוח', 'קשה להבין מה בריא לאכול'],
    sport: ['קשה למצוא חברים לפעילות ספורט', 'קשה להתמיד באימונים', 'אין מקום מסודר לעקוב אחרי הישגים', 'קשה לדעת איזה תרגיל מתאים לרמה שלי'],
    tech: ['קשה לזכור הרבה סיסמאות', 'קשה ללמוד טכנולוגיה חדשה בקצב אישי', 'מבוגרים מתקשים להשתמש במכשירים חכמים', 'לא ברור מה האפליקציות עושות עם המידע שלי'],
    community: ['קשה להכיר שכנים ולעזור זה לזה', 'אנשים לא יודעים על אירועים בשכונה', 'קשה לארגן פעילות משותפת', 'קשה למצוא התנדבות שמתאימה לי'],
  };
  const AGES = ['ילדים (6–10)', 'נוער (11–17)', 'צעירים (18–30)', 'הורים', 'מבוגרים (60+)', 'כל הגילאים'];
  const PLACES = ['בבית', 'בבית הספר', 'בדרכים', 'בחנות', 'בטבע', 'בזמן הפנוי', 'בעבודה'];
  const NEEDS = ['חיסכון בזמן', 'פשטות', 'ביטחון', 'מידע אמין', 'הנאה', 'התאמה אישית', 'עזרה מהירה'];
  const CHALLENGES = ['חוסר זמן', 'חוסר ידע', 'עומס מידע', 'חשש מטעויות', 'עלות', 'קושי טכנולוגי', 'חוסר מוטיבציה'];
  const SPARKS = ['מה אם אפשר לעשות את זה בלחיצה אחת?', 'מה אם המוצר היה עוזר מעצמו, בלי שנבקש?', 'מה אם היינו מוסיפות אתגר או חברים לחוויה?', 'מה אם זה היה מותאם אישית לכל משתמש?', 'מה אם זה היה עובד בלי חיבור לאינטרנט?', 'מה אם המוצר היה מלמד תוך כדי שימוש?', 'מה אם הוא היה פשוט כל כך שגם סבתא תשתמש?'];
  const CRIT = [['p', 'עונה על הבעיה'], ['u', 'ייחודי'], ['f', 'אפשר לבנות'], ['w', 'מלהיב']];
  const LEVELS = ['', 'נמוך', 'בינוני', 'גבוה'];
  const tags = (a) => (Array.isArray(a) ? a : []);

  L.register('research', {
    blank: () => ({ domain: '', problems: [], main: '', persona: { label: '', ages: [], places: [], needs: [], challenges: [] }, noExisting: false, compare: [], ideas: [], lead: '', spark: 0 }),
    clean(r) {
      const o = L.mods.research.blank(); if (!r || typeof r !== 'object') return o;
      o.domain = L.domain(r.domain) ? r.domain : '';
      o.problems = L.list(r.problems, 8, (p) => p && typeof p.text === 'string' && p.text.trim() ? { id: L.str(p.id, 20) || L.uid(), text: L.str(p.text, 300), when: L.str(p.when, 300) } : null);
      o.main = o.problems.some((p) => p.id === r.main) ? r.main : '';
      const ps = r.persona || {}; o.persona.label = L.str(ps.label, 120);
      for (const [k, max] of [['ages', 6], ['places', 7], ['needs', 9], ['challenges', 9]]) o.persona[k] = L.list(ps[k], max, (x) => (typeof x === 'string' && x.trim() ? x.slice(0, 60) : null));
      o.noExisting = r.noExisting === true;
      o.compare = L.list(r.compare, 4, (c) => c && typeof c === 'object' ? { id: L.str(c.id, 20) || L.uid(), name: L.str(c.name, 100), good: L.str(c.good, 300), missing: L.str(c.missing, 300) } : null);
      o.ideas = L.list(r.ideas, 9, (d) => d && typeof d.title === 'string' && d.title.trim() ? { id: L.str(d.id, 20) || L.uid(), title: L.str(d.title, 120), desc: L.str(d.desc, 300), s: { p: L.int(d.s && d.s.p, 0, 3, 0), u: L.int(d.s && d.s.u, 0, 3, 0), f: L.int(d.s && d.s.f, 0, 3, 0), w: L.int(d.s && d.s.w, 0, 3, 0) } } : null);
      o.lead = o.ideas.some((d) => d.id === r.lead) ? r.lead : '';
      o.spark = L.int(r.spark, 0, 99, 0);
      return o;
    },
  });
  allFields.push(['idea_reason', 'למה בחרנו ברעיון המוביל']);
  const R = () => L.learn().research;
  const score = (d) => d.s.p + d.s.u + d.s.f + d.s.w;
  const rated = (d) => CRIT.every(([k]) => d.s[k] > 0);

  /* ---------- sync the board → the page's answers ---------- */
  function syncAll() {
    const r = R(), p = r.persona, main = r.problems.find((x) => x.id === r.main);
    L.sync('r_problem', main ? main.text : '');
    L.sync('r_audience', [p.label, tags(p.ages).join(', ')].filter(Boolean).join(' — '));
    L.sync('r_situation', [main && main.when, p.places.length ? 'בעיקר ' + p.places.join(', ') : ''].filter(Boolean).join('. '));
    L.sync('r_difficulty', [p.challenges.length ? 'מתקשים בגלל: ' + p.challenges.join(', ') : '', p.needs.length ? 'ומחפשים: ' + p.needs.join(', ') : ''].filter(Boolean).join(' · '));
    const rows = r.compare.filter((c) => c.name.trim());
    L.sync('r_existing', r.noExisting ? 'לא מצאנו פתרונות קיימים לבעיה.' : rows.map((c) => `• ${c.name}${c.good ? ' — מה עובד: ' + c.good : ''}${c.missing ? ' | מה חסר: ' + c.missing : ''}`).join('\n'));
    L.sync('r_improve', rows.filter((c) => c.missing.trim()).map((c) => `${c.name}: ${c.missing}`).join('\n'));
    const lead = r.ideas.find((d) => d.id === r.lead);
    L.sync('idea', lead ? lead.title + (lead.desc ? ' — ' + lead.desc : '') : '');
  }
  L.syncResearch = syncAll;
  const touch = (...z) => { syncAll(); L.changed('res-summary', 'res-tasks', ...z); };

  /* ---------- pieces ---------- */
  function tasks() {
    const r = R(), lead = r.ideas.find((d) => d.id === r.lead);
    return L.tasks([['נבחר תחום', !!r.domain], ['נבחרה בעיה', !!r.main], ['נבנה כרטיס קהל יעד', !!(r.persona.label.trim() || r.persona.ages.length) && r.persona.needs.length > 0], ['הושוו פתרונות קיימים', r.noExisting || r.compare.some((c) => c.name.trim())], ['נאספו לפחות 3 רעיונות', r.ideas.length >= 3], ['הרעיונות דורגו', r.ideas.length > 0 && r.ideas.every(rated)], ['נבחר רעיון מוביל', !!lead && L.has('idea_reason')]]);
  }
  L.has = (k) => !!(state.fields[k] || '').trim();

  function domainPanel() {
    const r = R();
    const dom = L.DOMAINS.map(([id, name, icon, color]) => `<button type="button" class="l-domain${r.domain === id ? ' on' : ''}" style="--c:${color}" aria-pressed="${r.domain === id}" data-l="res:domain" data-v="${id}">${ic(icon)}<b>${name}</b></button>`).join('');
    const sug = (SUGGEST[r.domain] || []);
    const cards = r.problems.map((p) => `<article class="l-note ${r.main === p.id ? 'main' : ''}"><div class="l-note-top"><button type="button" class="l-pin${r.main === p.id ? ' on' : ''}" data-l="res:main" data-v="${p.id}" aria-pressed="${r.main === p.id}" title="סימון כבעיה המרכזית">${ic('star')}<span>${r.main === p.id ? 'הבעיה המרכזית' : 'לבחור כמרכזית'}</span></button><button type="button" class="l-x" data-l="res:delProblem" data-v="${p.id}" aria-label="מחיקת כרטיס">${ic('x')}</button></div>
      <label class="sr-only" for="pb-${p.id}">הבעיה</label><textarea id="pb-${p.id}" rows="2" data-li="res:pbText" data-v="${p.id}" maxlength="300">${esc(p.text)}</textarea>
      <label class="l-mini" for="pw-${p.id}">מתי ואיפה זה קורה?</label><input id="pw-${p.id}" data-li="res:pbWhen" data-v="${p.id}" value="${esc(p.when)}" maxlength="300" placeholder="למשל: בדרך לבית הספר, בערב…"></article>`).join('');
    return `<div class="l-step"><span>1</span> בחרו תחום <small>(אפשר להחליף בכל שלב)</small></div><div class="l-domains" role="group" aria-label="תחום המוצר">${dom}</div>
      <div class="l-step"><span>2</span> אספו כרטיסי בעיות <small>— מצב מהחיים שמפריע למישהו</small></div>
      ${r.domain ? `<div class="l-sugg" aria-label="רעיונות לבעיות בתחום"><b>השראה:</b>${sug.map((s, i) => `<button type="button" class="l-sg" data-l="res:addSug" data-i="${i}">＋ ${esc(s)}</button>`).join('')}</div>` : '<p class="hint">בחרו תחום כדי לקבל כרטיסי השראה, או כתבו בעיה משלכן.</p>'}
      <div class="l-add"><label class="sr-only" for="pbNew">בעיה חדשה</label><input id="pbNew" data-lk="res:addProblem" placeholder="כתבו בעיה משלכן ולחצו Enter" maxlength="300"><button type="button" class="btn small primary" data-l="res:addProblem">${ic('plus')} הוספת כרטיס</button></div>
      <div class="l-notes">${cards || L.empty('search', 'עוד אין כרטיסי בעיות. הוסיפו כרטיס וסמנו את הבעיה המרכזית.')}</div>`;
  }
  function personaPanel() {
    const r = R(), p = r.persona, group = (title, key, opts, icon) => `<div class="l-group"><b>${ic(icon)} ${title}</b><div class="l-chips">${opts.map((o) => L.chip(o, p[key].includes(o), `data-l="res:tag" data-k="${key}" data-v="${esc(o)}"`)).join('')}${p[key].filter((x) => !opts.includes(x)).map((o) => L.chip(o, true, `data-l="res:tag" data-k="${key}" data-v="${esc(o)}"`)).join('')}<span class="l-own"><label class="sr-only" for="own-${key}">הוספה אישית</label><input id="own-${key}" data-lk="res:ownTag" data-k="${key}" placeholder="＋ משלכן" maxlength="40"></span></div></div>`;
    return `<div class="l-persona-grid"><div>
      <div class="l-field"><label for="plabel">איך נקרא לקהל היעד?</label><input id="plabel" data-li="res:plabel" value="${esc(p.label)}" maxlength="120" placeholder="למשל: תלמידות שמתקשות לארגן את הלימודים"></div>
      ${group('גילאים', 'ages', AGES, 'user')}${group('איפה הם נמצאים כשהבעיה קורית?', 'places', PLACES, 'pin')}${group('מה הם צריכים?', 'needs', NEEDS, 'check')}${group('מה מקשה עליהם?', 'challenges', CHALLENGES, 'info')}</div>
      <aside class="l-persona" aria-label="כרטיס קהל היעד"><div class="l-persona-top">${ic('user')}<div><small>כרטיס קהל יעד</small><b>${esc(p.label || 'מי המשתמשים שלנו?')}</b></div></div>
        ${p.ages.length ? `<p><b>גילאים:</b> ${esc(p.ages.join(', '))}</p>` : ''}${p.places.length ? `<p><b>איפה:</b> ${esc(p.places.join(', '))}</p>` : ''}
        <div class="l-persona-cols"><div><h4>צרכים</h4>${p.needs.length ? `<ul>${p.needs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<span class="muted">—</span>'}</div><div><h4>אתגרים</h4>${p.challenges.length ? `<ul>${p.challenges.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<span class="muted">—</span>'}</div></div></aside></div>`;
  }
  function comparePanel() {
    const r = R();
    const rows = r.compare.map((c, i) => `<div class="l-cmp-row"><div class="l-cmp-n">${i + 1}</div><div><label class="l-mini" for="cn-${c.id}">פתרון קיים</label><input id="cn-${c.id}" data-li="res:cmp" data-k="name" data-v="${c.id}" value="${esc(c.name)}" maxlength="100" placeholder="שם אפליקציה, מוצר או שיטה"></div>
      <div><label class="l-mini good" for="cg-${c.id}">${ic('check')} מה עובד טוב</label><input id="cg-${c.id}" data-li="res:cmp" data-k="good" data-v="${c.id}" value="${esc(c.good)}" maxlength="300"></div>
      <div><label class="l-mini bad" for="cm-${c.id}">${ic('x')} מה חסר</label><input id="cm-${c.id}" data-li="res:cmp" data-k="missing" data-v="${c.id}" value="${esc(c.missing)}" maxlength="300"></div>
      <button type="button" class="l-x" data-l="res:delCmp" data-v="${c.id}" aria-label="מחיקת שורה">${ic('x')}</button></div>`).join('');
    return `<label class="l-switch"><input type="checkbox" data-lc="res:noExisting" ${r.noExisting ? 'checked' : ''}> <span>לא מצאנו פתרונות קיימים לבעיה</span></label>${r.noExisting ? '' : `<div class="l-cmp">${rows || L.empty('search', 'חפשו באינטרנט או בחנות האפליקציות ורשמו עד ארבעה פתרונות קיימים.')}</div><button type="button" class="btn small" data-l="res:addCmp" ${r.compare.length >= 4 ? 'disabled' : ''}>${ic('plus')} הוספת פתרון להשוואה</button>`}`;
  }
  function ideasPanel() {
    const r = R(), spark = SPARKS[r.spark % SPARKS.length];
    const board = r.ideas.map((d, i) => `<article class="l-idea c${i % 5}${r.lead === d.id ? ' lead' : ''}"><div class="l-note-top"><b>${r.lead === d.id ? ic('star') + ' הרעיון המוביל' : 'רעיון ' + (i + 1)}</b><button type="button" class="l-x" data-l="res:delIdea" data-v="${d.id}" aria-label="מחיקת רעיון">${ic('x')}</button></div>
      <label class="sr-only" for="it-${d.id}">שם הרעיון</label><input id="it-${d.id}" class="l-idea-title" data-li="res:idea" data-k="title" data-v="${d.id}" value="${esc(d.title)}" maxlength="120">
      <label class="sr-only" for="id-${d.id}">תיאור קצר</label><textarea id="id-${d.id}" rows="2" data-li="res:idea" data-k="desc" data-v="${d.id}" maxlength="300" placeholder="במשפט אחד: מה זה עושה?">${esc(d.desc)}</textarea></article>`).join('');
    const rank = r.ideas.length ? `<div class="l-rank"><div class="l-rank-head"><span></span>${CRIT.map(([, n]) => `<b>${n}</b>`).join('')}<b>סה״כ</b></div>${r.ideas.map((d) => `<div class="l-rank-row"><span class="l-rank-name">${esc(d.title)}</span>${CRIT.map(([k, n]) => `<div class="l-seg" role="radiogroup" aria-label="${esc(d.title)} — ${n}">${[1, 2, 3].map((v) => `<button type="button" role="radio" aria-checked="${d.s[k] === v}" class="${d.s[k] === v ? 'on' : ''}" data-l="res:rate" data-v="${d.id}" data-k="${k}" data-n="${v}" title="${LEVELS[v]}">${v}</button>`).join('')}</div>`).join('')}<div class="l-total"><i style="width:${Math.round(score(d) / 12 * 100)}%"></i><b>${score(d)}/12</b></div></div>`).join('')}</div>` : '';
    return `<div class="l-spark">${ic('bulb')}<span id="sparkText">${esc(spark)}</span><button type="button" class="btn small" data-l="res:spark">עוד השראה</button></div>
      <div class="l-add"><label class="sr-only" for="ideaNew">רעיון חדש</label><input id="ideaNew" data-lk="res:addIdea" placeholder="שם לרעיון (למשל: אפליקציית …) ו-Enter" maxlength="120"><button type="button" class="btn small primary" data-l="res:addIdea" ${r.ideas.length >= 9 ? 'disabled' : ''}>${ic('plus')} הוספת רעיון</button></div>
      <div class="l-ideas">${board || L.empty('bulb', 'סיעור מוחות: כתבו כמה שיותר רעיונות — כל רעיון בכרטיס משלו.')}</div>${r.ideas.length ? `<h3 class="l-h3">דרגו והשוו <small>1 = נמוך · 3 = גבוה</small></h3>${rank}` : ''}`;
  }
  function leadPanel() {
    const r = R(); if (!r.ideas.length) return L.empty('star', 'אחרי שיהיו רעיונות אפשר לבחור את המוביל מביניהם.');
    const sorted = r.ideas.slice().sort((a, b) => score(b) - score(a));
    return `<div class="l-lead-pick" role="radiogroup" aria-label="הרעיון המוביל">${sorted.map((d) => `<button type="button" role="radio" aria-checked="${r.lead === d.id}" class="l-lead-opt${r.lead === d.id ? ' on' : ''}" data-l="res:lead" data-v="${d.id}"><span>${ic(r.lead === d.id ? 'check' : 'star')}</span><b>${esc(d.title)}</b><em>${score(d)}/12</em></button>`).join('')}</div>
      ${r.lead ? `<div class="l-field"><label for="f-idea_reason">למה בחרתן דווקא ברעיון הזה? ${L.badge('idea_reason')}</label><textarea id="f-idea_reason" class="short" data-field="idea_reason" rows="3" maxlength="800" placeholder="הסבירו: איזו בעיה הוא פותר, מה מייחד אותו, למה הוא ישים">${esc(state.fields.idea_reason || '')}</textarea><button type="button" class="btn small" data-l="res:reason">${ic('copy')} הצעה לניסוח לפי הדירוג</button></div>` : ''}`;
  }
  function summary() {
    const rows = [['r_problem', 'מהי הבעיה שזיהינו?'], ['r_audience', 'מי מתמודד עם הבעיה?'], ['r_situation', 'באילו מצבים היא מתרחשת?'], ['r_difficulty', 'מה מקשה על האנשים?'], ['r_existing', 'האם קיימים כיום פתרונות?'], ['r_improve', 'מה אפשר לשפר בפתרונות הקיימים?'], ['idea', 'הרעיון הראשוני']];
    return `<p class="hint">התשובות נבנות מהלוח שלמעלה. אפשר לערוך כל תשובה ידנית — ערכתן? הלוח לא ידרוס אותה.</p><div class="l-sum">${rows.map(([k, l], i) => `<details class="l-sum-i" ${i === 0 && !L.has(k) ? 'open' : ''}><summary><span class="${L.has(k) ? 'ok' : ''}">${ic(L.has(k) ? 'check' : 'info')}</span><b>${l}</b>${L.badge(k)}</summary><label class="sr-only" for="f-${k}">${l}</label><textarea id="f-${k}" class="short" data-field="${k}" rows="3" maxlength="4000">${esc(state.fields[k] || '')}</textarea>${L.isEdited(k) ? `<button type="button" class="btn small" data-l="res:unlock" data-v="${k}">חזרה למילוי אוטומטי</button>` : ''}</details>`).join('')}</div>`;
  }

  L.zones['res-tasks'] = tasks; L.zones['res-summary'] = summary;
  L.pages = L.pages || {};
  L.pages.research = () => header(1) + L.zone('res-tasks', tasks) +
    L.panel('הכירו את צוות הפיתוח', 'team', `<div class="grid2">${field('team', 'שם הקבוצה', '', { single: true, placeholder: 'למשל: צוות החדשנות' })}${field('members', 'חברות הקבוצה', 'כתבו את שמות המשתתפות, מופרדים בפסיקים.', { single: true, placeholder: 'שם, שם, שם' })}</div>
      ${field('opening', 'מה לדעתכן ההבדל בין רעיון טוב למוצר טוב?', 'שוחחו יחד ונסחו מחשבה ראשונית.', { short: true })}
      <div class="mini-flow">${[['bulb', 'רעיון', 'מה נפתח?'], ['design', 'אפיון', 'מה המוצר יעשה?'], ['route', 'תכנון מסכים', 'מה המשתמש יראה?'], ['image', 'הדמיה', 'איך נמחיש?'], ['poster', 'פוסטר חקר', 'איך נציג?']].map(([i, t, d]) => `<div class="flow-node">${ic(i)}<b>${t}</b><small>${d}</small></div>`).join('')}</div>
      <div class="actions"><button class="btn small" data-action="restore">${ic('folder')} פתיחת עבודה מגיבוי</button><button class="btn small danger" data-action="reset">${ic('refresh')} התחלה מחדש</button></div>`, 'עובדות יחד על רעיון אחד. הבינה המלאכותית היא כלי — אתן המתכננות והמפתחות.') +
    call('עבודת צוות · חקר', 'כל אחת משתתפת בדיון. אל תמהרו לפתרון: ככל שתבינו את הבעיה והאנשים טוב יותר, המוצר יהיה משמעותי יותר.', 'team') +
    L.panel('1 · זיהוי בעיות וצרכים', 'search', L.zone('res-domain', domainPanel), 'בחרו תחום, אספו כרטיסי בעיות וסמנו אחת מהן כבעיה המרכזית.') +
    L.panel('2 · כרטיס קהל היעד', 'user', L.zone('res-persona', personaPanel), 'מי מתמודד עם הבעיה? הכרטיס מתעדכן תוך כדי הבחירה.') +
    L.panel('3 · פתרונות קיימים', 'bar', L.zone('res-compare', comparePanel), 'מה כבר קיים, מה עובד בו ומה עדיין חסר? מה שחסר הוא ההזדמנות שלכן.') +
    L.panel('4 · סיעור מוחות ודירוג', 'bulb', L.zone('res-ideas', ideasPanel), 'כרטיס לכל רעיון, ואז דירוג לפי ארבעה קריטריונים.') +
    L.panel('5 · הרעיון המוביל', 'star', L.zone('res-lead', leadPanel), 'בחרו ונמקו — הבחירה לא חייבת להיות הציון הגבוה ביותר, אבל חשוב להסביר אותה.') +
    L.panel('התשובות שנאספו', 'poster', L.zone('res-summary', summary), 'שש שאלות החקר והרעיון הראשוני — מתמלאות מהלוח וניתנות לעריכה.') + footer(1);

  /* ---------- actions ---------- */
  const find = (arr, id) => arr.find((x) => x.id === id);
  L.on('res:domain', (b) => { R().domain = R().domain === b.dataset.v ? '' : b.dataset.v; touch('res-domain'); });
  L.on('res:addSug', (b) => { const r = R(), t = L.tr((SUGGEST[r.domain] || [])[+b.dataset.i]); if (!t || r.problems.length >= 8) return; if (r.problems.some((p) => p.text === t)) return L.say('הכרטיס כבר קיים'); const p = { id: L.uid(), text: t, when: '' }; r.problems.push(p); if (!r.main) r.main = p.id; touch('res-domain'); });
  L.on('res:addProblem', () => { const i = document.getElementById('pbNew'), t = L.t(i.value); if (!t) return i.focus(); const r = R(); if (r.problems.length >= 8) return L.say('אפשר לשמור עד 8 כרטיסים'); const p = { id: L.uid(), text: t, when: '' }; r.problems.push(p); if (!r.main) r.main = p.id; touch('res-domain'); document.getElementById('pbNew').focus(); });
  L.on('res:main', (b) => { R().main = b.dataset.v; touch('res-domain'); });
  L.on('res:delProblem', (b) => { const r = R(); r.problems = r.problems.filter((p) => p.id !== b.dataset.v); if (r.main === b.dataset.v) r.main = r.problems[0] ? r.problems[0].id : ''; touch('res-domain'); });
  L.onInput('res:pbText', (b) => { const p = find(R().problems, b.dataset.v); if (p) { p.text = b.value; syncAll(); save(); L.refresh('res-summary', 'res-tasks'); } });
  L.onInput('res:pbWhen', (b) => { const p = find(R().problems, b.dataset.v); if (p) { p.when = b.value; syncAll(); save(); L.refresh('res-summary'); } });
  L.on('res:tag', (b) => { const a = R().persona[b.dataset.k], v = b.dataset.v, i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); touch('res-persona'); });
  L.on('res:ownTag', (b) => { const v = L.t(b.value); if (!v) return; const a = R().persona[b.dataset.k]; if (!a.includes(v) && a.length < 9) a.push(v); touch('res-persona'); });
  L.onInput('res:plabel', (b) => { R().persona.label = b.value; syncAll(); save(); L.refresh('res-summary', 'res-tasks'); const n = document.querySelector('.l-persona-top b'); if (n) n.textContent = b.value || 'מי המשתמשים שלנו?'; });
  L.onChange('res:noExisting', (b) => { R().noExisting = b.checked; touch('res-compare'); });
  L.on('res:addCmp', () => { const r = R(); if (r.compare.length < 4) { r.compare.push({ id: L.uid(), name: '', good: '', missing: '' }); touch('res-compare'); } });
  L.on('res:delCmp', (b) => { const r = R(); r.compare = r.compare.filter((c) => c.id !== b.dataset.v); touch('res-compare'); });
  L.onInput('res:cmp', (b) => { const c = find(R().compare, b.dataset.v); if (c) { c[b.dataset.k] = b.value; syncAll(); save(); L.refresh('res-summary', 'res-tasks'); } });
  L.on('res:spark', () => { const r = R(); r.spark = (r.spark + 1) % SPARKS.length; document.getElementById('sparkText').textContent = SPARKS[r.spark]; save(); });
  L.on('res:addIdea', () => { const i = document.getElementById('ideaNew'), t = L.t(i.value); if (!t) return i.focus(); const r = R(); if (r.ideas.length >= 9) return; r.ideas.push({ id: L.uid(), title: t, desc: '', s: { p: 0, u: 0, f: 0, w: 0 } }); touch('res-ideas', 'res-lead'); document.getElementById('ideaNew').focus(); });
  L.on('res:delIdea', (b) => { const r = R(); r.ideas = r.ideas.filter((d) => d.id !== b.dataset.v); if (r.lead === b.dataset.v) r.lead = ''; touch('res-ideas', 'res-lead'); });
  L.onInput('res:idea', (b) => { const d = find(R().ideas, b.dataset.v); if (d) { d[b.dataset.k] = b.value; syncAll(); save(); L.refresh('res-summary'); if (b.dataset.k === 'title') document.querySelectorAll(`[data-v="${d.id}"]`).length; } });
  L.on('res:rate', (b) => { const d = find(R().ideas, b.dataset.v); if (d) { const n = +b.dataset.n; d.s[b.dataset.k] = d.s[b.dataset.k] === n ? 0 : n; touch('res-ideas', 'res-lead'); } });
  L.on('res:lead', (b) => { const r = R(); r.lead = b.dataset.v; touch('res-ideas', 'res-lead'); if (r.ideas.every(rated)) L.done('הרעיון המוביל נבחר'); });
  L.on('res:unlock', (b) => { L.unlock(b.dataset.v); syncAll(); L.changed('res-summary', 'res-tasks'); });
  L.on('res:reason', () => {
    const r = R(), d = find(r.ideas, r.lead); if (!d) return;
    const best = CRIT.slice().sort((a, b) => d.s[b[0]] - d.s[a[0]]).filter((c) => d.s[c[0]] >= 2).map((c) => c[1]);
    const main = find(r.problems, r.main);
    const t = `בחרנו ב"${d.title}" כי ${main ? 'הוא עונה על הבעיה: ' + main.text + '. ' : ''}${best.length ? 'הוא קיבל ציון גבוה ב: ' + best.join(', ') + '. ' : ''}קיבל ${score(d)} מתוך 12 בדירוג הקבוצתי.`;
    state.fields.idea_reason = t; L.learn().auto.idea_reason = t; L.changed('res-lead', 'res-tasks');
  });
  // the reason is also a normal field (data-field) → keep the task list and badge fresh while typing
  L.fieldHooks.push((k) => { if (k === 'idea_reason') L.refresh('res-tasks'); });
})();
