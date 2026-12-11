/* spec.js — step 3 "identity and design" as a visual board: identity card, style inspiration cards, colour palettes shown on real
   interface components, a live brand card (name + slogan + logo + palette), and the existing logo studio (unchanged).
   All choices are written to the same fields and palette the page always used. */
(function () {
  'use strict';
  const L = window.L2P;

  /* ---------- the product card (used by step 3 and step 4): name, slogan, logo, problem, audience, actions, value ---------- */
  const clamp = (s, n) => { s = L.t(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  L.productCard = function (opts) {
    opts = opts || {};
    const [a, b, t, bg, btn] = state.palette, sp = (L.learn().spec || { actions: [], benefits: [], unique: [] });
    const name = val('name') || 'שם המוצר', slogan = val('slogan') || 'הסלוגן שלכן יופיע כאן';
    const logo = state.logo.enabled ? logoImg() : `<span class="l-prod-mono" style="background:${a};color:${contrast(a)}">${esc(name.trim().charAt(0))}</span>`;
    const row = (icon, label, text) => `<div class="l-prod-row">${ic(icon)}<div><small>${label}</small><p>${text ? esc(clamp(text, 150)) : '<span class="muted">טרם הוגדר</span>'}</p></div></div>`;
    const list = (arr) => arr.length ? `<ul>${arr.slice(0, 4).map((x) => `<li>${esc(clamp(x.text, 60))}</li>`).join('')}</ul>` : '<span class="muted">טרם הוגדרו</span>';
    return `<article class="l-prod" style="--p:${a};--pi:${contrast(a)};--s:${b};--t:${t};--bg:${bg};--b:${btn};--bi:${contrast(btn)}" aria-label="כרטיס המוצר">
      <header>${logo}<div><h3>${esc(name)}</h3><p>${esc(slogan)}</p></div></header>
      <div class="l-prod-body">${row('search', 'הבעיה שהמוצר פותר', val('r_problem'))}${row('user', 'קהל יעד', val('audience') || val('r_audience'))}${row('target', 'מטרת המוצר', val('goal'))}
        ${opts.full ? `<div class="l-prod-cols"><div><small>פעולות מרכזיות</small>${list(sp.actions)}</div><div><small>יתרונות וערך מוסף</small>${list(sp.benefits)}</div><div><small>מאפיינים ייחודיים</small>${list(sp.unique)}</div></div>` : ''}</div>
      <footer><span class="l-prod-btn">${esc(sp.actions[0] ? clamp(sp.actions[0].text, 24) : 'כפתור פעולה')}</span><span class="l-prod-sw">${state.palette.slice(0, 5).map((c) => `<i style="background:${c}"></i>`).join('')}</span></footer></article>`;
  };

  /* ---------- identity preview = brand card (replaces the page's simple board; the page calls this on every change) ---------- */
  window.identityPreview = function () {
    const styles = val('style').split(' · ').filter(Boolean);
    return L.productCard() + `<div class="l-brand-meta"><b>סגנון:</b> ${styles.length ? styles.map((s) => `<span class="l-tag">${esc(s)}</span>`).join('') : '<span class="muted">טרם נבחר</span>'}</div>`;
  };

  /* ---------- palette shown on real interface components ---------- */
  window.brandSample = function () {
    const [a, b, t, bg, btn] = state.palette, ia = contrast(a), ib = contrast(b), ibtn = contrast(btn);
    return `<div class="l-ui" style="background:${bg};color:${t}" aria-label="תצוגת הצבעים על רכיבי ממשק">
      <div class="l-ui-bar" style="background:${a};color:${ia}"><b>${esc(val('name') || 'המוצר שלכן')}</b><span>${ic('user')}</span></div>
      <div class="l-ui-search" style="border-color:${b}">${ic('search')}<span style="color:${t}99">חיפוש…</span></div>
      <div class="l-ui-card" style="background:${b};color:${ib}"><b>כרטיס מידע</b><p>כך ייראו כותרות וטקסט במוצר.</p><div class="l-ui-prog"><i style="background:${a};width:62%"></i></div></div>
      <div class="l-ui-row"><span class="l-ui-btn" style="background:${btn};color:${ibtn}">כפתור פעולה</span><span class="l-ui-chip" style="border-color:${a};color:${a}">תגית</span><span class="l-ui-tg" style="background:${a}"><i></i></span></div>
      <div class="l-ui-tabs" style="border-color:${b}"><span style="color:${a}">${ic('home')}</span><span>${ic('search')}</span><span>${ic('user')}</span></div></div>`;
  };

  /* ---------- style inspiration cards ---------- */
  const STYLES = [
    ['חדשני', 'קווים נקיים, פינות מעוגלות וצבע חד', 'אפליקציות ופתרונות טכנולוגיים', 14, 700, 'sans'], ['מקצועי', 'מסודר, רציני ואמין', 'כסף, בריאות, למידה', 6, 600, 'serif'],
    ['רגוע', 'רכות, מרווחים ושקט ויזואלי', 'בריאות, מדיטציה, בית', 22, 400, 'sans'], ['יצירתי', 'צבעוני, חופשי ומפתיע', 'אמנות, מוזיקה, נוער', 18, 800, 'rounded'],
    ['פשוט', 'מינימום אלמנטים, מקסימום בהירות', 'כלים יומיומיים', 8, 500, 'sans'], ['משחקי', 'כפתורים גדולים, עגולים ושמחים', 'ילדים ולמידה', 28, 800, 'rounded'],
    ['טבעי', 'גוונים ארציים, תחושה אורגנית', 'טבע, מזון, קיימות', 16, 500, 'serif'], ['יוקרתי', 'ניגודיות חזקה ואלגנטיות', 'אופנה, יופי, מותגי פרימיום', 2, 600, 'serif'],
  ];
  const FF = { sans: 'Arial,sans-serif', serif: 'Georgia,serif', rounded: '"Trebuchet MS",Verdana,sans-serif' };
  function styleCards() {
    const sel = val('style').split(' · ').filter(Boolean), [a, , t, bg, btn] = state.palette;
    return `<div class="l-styles" role="group" aria-label="סגנון עיצובי">${STYLES.map(([n, d, fit, r, w, f]) => {
      const on = sel.includes(n);
      return `<button type="button" class="l-style-card${on ? ' selected' : ''}" data-style="${n}" aria-pressed="${on}"><span class="l-style-mock" style="background:${bg};font-family:${FF[f]};font-weight:${w};color:${t}"><i style="background:${a};border-radius:${Math.min(r, 14)}px"></i><em style="border-radius:${r}px;background:${btn};color:${contrast(btn)}">${esc(n)}</em><s style="border-radius:${Math.min(r, 8)}px"></s></span><b>${n}</b><small>${d}</small><small class="fit">מתאים ל: ${fit}</small></button>`;
    }).join('')}</div>`;
  }
  /* the palette presets are the page's own; here we add what they feel like */
  const MOOD = { 'חדשנות וטכנולוגיה': 'חדשני', 'טבע וקיימות': 'טבעי', 'יצירתיות': 'יצירתי', 'מקצועי ויוקרתי': 'יוקרתי', 'רגוע ומינימליסטי': 'רגוע' };
  L.moodOf = (i) => MOOD[brandPresets[i] && brandPresets[i][0]] || '';

  function tasks() {
    const r = (k) => has(k), picked = val('style').split(' · ').filter(Boolean).length > 0;
    const paletteSet = JSON.stringify(state.palette) !== JSON.stringify(['#146b79', '#dceef0', '#375a91', '#ffffff', '#146b79']);
    return L.tasks([['שם וסלוגן', r('name') && r('slogan')], ['קהל ומטרה', r('audience') && r('goal')], ['סגנון עיצובי', picked], ['פלטת צבעים', paletteSet && r('color_reason')], ['לוגו', !!state.logo.enabled], ['תחושה ואלמנטים חזותיים', r('feeling') && r('visuals')]]);
  }
  function identityPanel() {
    const f = (k, l, h, o) => `<div class="l-field"><label for="f-${k}">${l} ${L.badge(k)}</label>${h ? `<small class="hint">${h}</small>` : ''}${o && o.single ? `<input id="f-${k}" data-field="${k}" value="${esc(val(k))}" maxlength="500">` : `<textarea id="f-${k}" data-field="${k}" class="short" rows="2" maxlength="2000">${esc(val(k))}</textarea>`}</div>`;
    return `<div class="actions" style="margin-bottom:10px"><button class="btn small" data-l="spec:fill">${ic('copy')} מילוי מהחקר</button><span class="muted smalltext">הקהל, הבעיה והמטרה מגיעים אוטומטית מלוח החקר, וכל עריכה שלכן נשמרת.</span></div>
      <div class="grid2">${f('name', 'שם המוצר', 'שם קצר, קליט ובעל קשר לרעיון.', { single: true })}${f('slogan', 'סלוגן', 'משפט קצר וקליט.', { single: true })}${f('audience', 'קהל היעד', '', {})}${f('goal', 'מטרת המוצר', 'איזה צורך הוא פותר?', {})}</div>`;
  }
  function fillFromResearch() {
    const lead = (L.learn().research.ideas || []).find((d) => d.id === L.learn().research.lead);
    const prob = val('r_problem');
    L.sync('audience', val('r_audience'));
    L.sync('goal', prob ? 'לתת מענה לבעיה: ' + prob : '');
    if (lead && !has('name')) { state.fields.name = lead.title.slice(0, 40); }
  }
  L.fillIdentity = fillFromResearch;

  L.zones['spec-tasks'] = tasks; L.zones['spec-styles'] = styleCards;
  L.pages = L.pages || {};
  L.pages.spec = () => { fillFromResearch(); return header(3) + L.zone('spec-tasks', tasks) +
    `<div class="split"><div>${L.panel('זהות המוצר', 'target', identityPanel(), 'לכל מוצר יש זהות שמסייעת להבין מהו, למי הוא מיועד ומה הערך שהוא מעניק.')}${example(7, 'בדוגמה של אפליקציית התאמת איפור, השם והסלוגן נועדו לשדר התאמה אישית, נוחות וביטחון בבחירה.')}
      ${L.panel('סגנון עיצובי', 'design', `<p class="hint">בחרו עד שלושה כרטיסי השראה. הצבעים בכרטיסים הם הצבעים שבחרתן.</p>${L.zone('spec-styles', styleCards)}<input type="hidden" id="f-style" value="${esc(val('style'))}">${field('feeling', 'איזו תחושה תרצו שהמוצר יעורר?', 'חשבו על החוויה של המשתמשים.', { short: true })}`, 'איך המוצר ירגיש?')}
      ${L.panel('פלטת צבעים', 'palette', `<p class="hint">בחרו פלטה — התצוגה מימין מראה אותה על כרטיס, כפתור, חיפוש ותפריט.</p>${brandPicker()}${field('color_reason', 'למה בחרתן בצבעים האלה?', 'אילו צבעים מתאימים למוצר ולקהל היעד, ולמה?', { short: true })}`, '20 פלטות מוכנות והתאמה אישית.')}
      ${example(8, 'הדוגמה מראה כיצד צבעים, לוגו, תמונות ומסכים יוצרים שפה עיצובית אחידה. מוצר לילדים עשוי להיות צבעוני ומשחקי יותר ממוצר לאנשי מקצוע.')}
      ${L.panel('תמונות ואלמנטים חזותיים', 'image', field('visuals', 'לוגו ותמונות', 'אילו אלמנטים חזותיים יעזרו לזהות ולהסביר את המוצר?', { short: true }), '')}</div>
      <div class="preview-sticky"><div class="preview-label">${ic('palette')} כרטיס המותג שלכן</div><div class="identity-preview" id="identityPreview">${identityPreview()}</div><p class="hint" style="margin:9px 0">השם, הסלוגן, הלוגו והצבעים מתעדכנים בזמן אמת.</p></div></div>` +
    L.panel('סטודיו למיתוג ועיצוב לוגו', 'palette', logoEditor(), 'הלוגו משולב אוטומטית בכרטיס המותג, במסכים ובפוסטר.') + footer(3); };


  /* =====================================================================================================
     Step 4 — product specification as cards (key actions, benefits / added value, unique features).
     The cards are written into the page's own answers `features` and `unique`, so the poster, prompt and report keep working.
     ===================================================================================================== */
  const SPEC_SETS = {
    actions: { title: 'פעולות מרכזיות', icon: 'hand', ph: 'למשל: חיפוש מוצר', max: 8, sug: ['חיפוש והשוואה', 'שמירה למועדפים', 'קבלת התראה בזמן', 'שיתוף עם חברים', 'מעקב אחר התקדמות', 'קבלת המלצה אישית', 'סריקה בעזרת המצלמה', 'הזמנה או רכישה'] },
    benefits: { title: 'יתרונות וערך מוסף', icon: 'star', ph: 'למשל: חוסך זמן', max: 6, sug: ['חוסך זמן', 'פשוט לשימוש', 'מתאים אישית', 'מעלה את הביטחון', 'חוסך כסף', 'מעודד הרגל טוב'] },
    unique: { title: 'מאפיינים ייחודיים', icon: 'spark', ph: 'למשל: עובד גם בלי אינטרנט', max: 6, sug: ['עובד גם בלי אינטרנט', 'התאמה לגיל המשתמש', 'מסך אחד לכל המידע', 'שילוב משחק ואתגר', 'שפה פשוטה ובהירה', 'עיצוב נגיש לכולם'] },
  };
  L.register('spec', {
    blank: () => ({ actions: [], benefits: [], unique: [] }),
    clean(r) { const o = L.mods.spec.blank(); if (!r || typeof r !== 'object') return o;
      for (const k of Object.keys(o)) o[k] = L.list(r[k], SPEC_SETS[k].max, (x) => x && typeof x.text === 'string' && x.text.trim() ? { id: L.str(x.id, 20) || L.uid(), text: L.str(x.text, 160) } : null);
      return o; },
  });
  const SP = () => L.learn().spec;
  const bullets = (a) => a.map((x) => '• ' + x.text).join('\n');
  L.syncSpec = () => syncSpec();
  function syncSpec() {
    const s = SP();
    L.sync('features', bullets(s.actions));
    L.sync('unique', [s.benefits.length ? 'יתרונות וערך מוסף:\n' + bullets(s.benefits) : '', s.unique.length ? 'מאפיינים ייחודיים:\n' + bullets(s.unique) : ''].filter(Boolean).join('\n'));
  }
  const KINDS = [['אפליקציה', 'phone'], ['אתר או מערכת דיגיטלית', 'screen'], ['מוצר פיזי', 'bag'], ['מוצר אחר', 'bulb']];
  function kindZone() {
    return `<div class="l-kinds" role="group" aria-label="סוג המוצר">${KINDS.map(([k, i]) => `<button type="button" class="l-kind${val('kind') === k ? ' on' : ''}" data-l="spc:kind" data-v="${k}" aria-pressed="${val('kind') === k}">${ic(i)}<span>${k}</span></button>`).join('')}</div>`;
  }
  function specBoard() {
    const s = SP();
    return Object.entries(SPEC_SETS).map(([k, d]) => {
      const arr = s[k], free = d.sug.filter((t) => !arr.some((x) => x.text === t));
      return `<div class="l-spec-col" data-k="${k}"><h3>${ic(d.icon)} ${d.title} <span class="l-count">${arr.length}/${d.max}</span></h3>
        <ul class="l-spec-list">${arr.map((x) => `<li><input aria-label="${d.title}" data-li="spc:edit" data-k="${k}" data-id="${x.id}" value="${esc(x.text)}" maxlength="160"><button type="button" class="l-xb" data-l="spc:del" data-k="${k}" data-id="${x.id}" aria-label="מחיקה">${ic('trash')}</button></li>`).join('') || `<li class="l-spec-empty">${'אפשר לבחור הצעה או לכתוב משלכן'}</li>`}</ul>
        ${arr.length < d.max ? `<div class="l-addrow"><input id="spc-add-${k}" data-lk="spc:add" data-k="${k}" placeholder="${d.ph}" maxlength="160" aria-label="הוספה"><button type="button" class="btn small" data-l="spc:add" data-k="${k}">${ic('plus')} הוספה</button></div><div class="l-sugs">${free.slice(0, 5).map((t) => `<button type="button" class="l-sug" data-l="spc:sug" data-k="${k}" data-text="${esc(t)}">+ ${esc(t)}</button>`).join('')}</div>` : ''}</div>`;
    }).join('');
  }
  L.zones['spc-kind'] = kindZone; L.zones['spc-board'] = specBoard; L.zones['spc-card'] = () => L.productCard({ full: true });
  L.specBoard = () => `<div class="l-spec-top"><div><p class="hint">מהו סוג המוצר?</p>${L.zone('spc-kind', kindZone)}</div></div><div class="l-spec-cols">${L.zone('spc-board', specBoard)}</div>`;
  L.specPreview = () => `<div class="preview-label">${ic('design')} כרטיס המוצר — מתעדכן בזמן אמת</div>${L.zone('spc-card', () => L.productCard({ full: true }))}`;
  const addSpec = (k, text) => { const s = SP()[k], d = SPEC_SETS[k]; text = L.tr(L.t(text)).slice(0, 160); if (!text || s.length >= d.max || s.some((x) => x.text === text)) return false; s.push({ id: L.uid(), text }); syncSpec(); L.changed('spc-board', 'spc-card', 'jr-tasks'); return true; };
  L.on('spc:kind', (b) => { set('kind', b.dataset.v); if (typeof studioRefresh === 'function') studioRefresh(); L.changed('spc-kind', 'spc-card', 'jr-tasks'); });
  L.on('spc:add', (b) => { const k = b.dataset.k, i = document.getElementById('spc-add-' + k); if (i && addSpec(k, i.value)) { const n = document.getElementById('spc-add-' + k); if (n) n.focus(); } });
  L.on('spc:sug', (b) => addSpec(b.dataset.k, b.dataset.text));
  L.on('spc:del', (b) => { const s = SP(), k = b.dataset.k; s[k] = s[k].filter((x) => x.id !== b.dataset.id); syncSpec(); L.changed('spc-board', 'spc-card', 'jr-tasks'); });
  L.onInput('spc:edit', (b) => { const x = SP()[b.dataset.k].find((y) => y.id === b.dataset.id); if (!x) return; x.text = L.str(b.value, 160); syncSpec(); L.changed('spc-card', 'jr-tasks'); });

  L.on('spec:fill', () => { fillFromResearch(); save(); render(); notify('הפרטים מהחקר הועברו לשדות הריקים'); });
  const _ul = window.updateLive;
  window.updateLive = function (k) { _ul(k); if (state.step === 3 && (k === 'style' || k === 'name' || k === 'slogan' || k === 'logo' || k === 'color')) { L.refresh('spec-tasks', 'spec-styles'); } if (k !== 'style') L.refresh('spec-tasks'); };
  // original palette handlers call render() or updateLive; keep style cards in step with the palette
  L.afterRender = () => {};
})();
