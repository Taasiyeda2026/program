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
    if(!L.isDigital()) return '<div class="l-physical-sample" style="--pa:'+a+';--pb:'+b+';--pt:'+t+';--pbg:'+bg+';--pbtn:'+btn+'"><div class="l-sample-shape"><span>'+esc(val('name')||L.s('שם המוצר','اسم المنتج'))+'</span><i></i></div><p>'+L.s('המחשת צבעים בלבד, לא הדמיית המוצר','توضيح الألوان فقط، وليس تصور المنتج')+'</p></div>';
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
  const STYLE_ART=[
    ['#142d49','#4cc5e7','#b5d9e6','<path d="M28 70L66 22 112 45 154 12 183 39 143 81 91 65 49 98Z" fill="url(#g)"/><circle cx="110" cy="48" r="17" fill="#fff" opacity=".55"/><path d="M36 108h148M60 94v14m88-30v30" stroke="#42a9c6" stroke-width="2"/>'],
    ['#263d52','#bacbd4','#e1e8ee','<rect x="27" y="24" width="146" height="82" rx="5" fill="url(#g)"/><rect x="39" y="35" width="122" height="13" fill="#304c64"/><path d="M43 88h28V65H43zm44 0h28V57H87zm44 0h25V52h-25z" fill="#7ca5ba"/><path d="M39 96h122" stroke="#718ca1"/>'],
    ['#e1e9e4','#9bbfb8','#f7f5eb','<circle cx="103" cy="65" r="45" fill="url(#g)"/><path d="M25 94Q65 46 105 84T185 75v34H25z" fill="#e5ece6"/><circle cx="145" cy="36" r="12" fill="#f6edd0"/>'],
    ['#eead64','#3d9bc0','#ee7888','<path d="M20 85L68 17l30 61 47-50 40 65-64 19z" fill="url(#g)"/><circle cx="55" cy="72" r="20" fill="#f4d178"/><rect x="111" y="51" width="48" height="48" rx="11" fill="#2e8da6" transform="rotate(18 135 75)"/>'],
    ['#f5f5ef','#cdd7dc','#6c8896','<rect x="48" y="22" width="104" height="88" rx="6" fill="url(#g)" stroke="#d0d8da"/><circle cx="100" cy="58" r="18" fill="#6c8896"/><path d="M78 88h44" stroke="#142d49" stroke-width="3" stroke-linecap="round"/>'],
    ['#69c6bc','#e9b85e','#59a8dc','<circle cx="60" cy="70" r="36" fill="url(#g)"/><rect x="100" y="23" width="68" height="68" rx="21" fill="#64b0d9"/><circle cx="135" cy="57" r="16" fill="#fff"/><path d="M90 106l26-21 29 21" fill="#e8c46e"/>'],
    ['#476d5a','#a9c6a1','#e9e4d4','<path d="M35 97Q12 34 84 20Q128 53 35 97M94 108Q75 47 165 20Q193 80 94 108" fill="url(#g)"/><path d="M35 97L81 34m13 74l59-72" stroke="#f7f4e8" stroke-width="2" fill="none"/>'],
    ['#132a40','#b7c1c9','#d4b67c','<path d="M100 18l58 32-22 55H64L42 50z" fill="url(#g)"/><path d="M42 50h116M100 18L64 105m36-87 36 87" fill="none" stroke="#e5d3a7" stroke-width="1.5"/><ellipse cx="100" cy="116" rx="50" ry="4" fill="#22374a" opacity=".18"/>']
  ];
  function illustration(i){
    const [a,b,c,art]=STYLE_ART[i], id='l-style-gradient-'+i;
    return '<svg class="l-style-art" viewBox="0 0 210 130" role="img" aria-label="'+esc(L.s('המחשת סגנון','توضيح الأسلوب'))+'"><defs><linearGradient id="'+id+'" x2="1" y2="1"><stop stop-color="'+a+'"/><stop offset=".58" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient></defs><rect width="210" height="130" rx="12" fill="'+c+'" opacity=".35"/>'+art.replaceAll('url(#g)','url(#'+id+')')+'</svg>';
  }
  function styleCards() {
    const sel = val('style').split(' · ').filter(Boolean), [a, , t, bg, btn] = state.palette;
    return `<div class="l-styles" role="group" aria-label="סגנון עיצובי">${STYLES.map(([n, d, fit, r, w, f], i) => {
      const on = sel.includes(n);
      return `<button type="button" class="l-style-card${on ? ' selected' : ''}" data-l="spec:style" data-v="${n}" aria-pressed="${on}">${illustration(i)}<b>${n}</b><small>${d}</small>${on?`<small>${sel.indexOf(n)===0?L.s("סגנון מוביל","الأسلوب الرئيسي"):L.s("סגנון משלים","أسلوب مكمل")}</small>`:""}</button>`;
    }).join('')}</div>`;
  }
  /* the palette presets are the page's own; here we add what they feel like */
  const MOOD = { 'חדשנות וטכנולוגיה': 'חדשני', 'טבע וקיימות': 'טבעי', 'יצירתיות': 'יצירתי', 'מקצועי ויוקרתי': 'יוקרתי', 'רגוע ומינימליסטי': 'רגוע' };
  L.moodOf = (i) => MOOD[brandPresets[i] && brandPresets[i][0]] || '';

  L.identityComplete = () => has('name') && has('slogan') && has('style') && !!state.logo.enabled;
  function tasks() { return L.tasks([['שם וסלוגן',has('name')&&has('slogan')],['סגנון עיצובי',has('style')],['פלטת צבעים',state.palette.length>=5],['לוגו',!!state.logo.enabled]]); }
  function identityPanel() {
    return '<div class="grid2">'+field('name','שם המוצר','שם קצר, קליט ובעל קשר לרעיון.',{single:true})+field('slogan','סלוגן','משפט קצר וקליט.',{single:true})+'</div><div class="l-project-summary">'+[
      [L.s('קהל היעד','الجمهور المستهدف'),val('r_audience')||val('audience')],[L.s('הבעיה והצורך','المشكلة والحاجة'),val('r_problem')],[L.s('סוג המוצר','نوع المنتج'),val('kind')]
    ].map(([k,v])=>'<div class="l-summary-cell"><b>'+k+'</b><p>'+esc(v||'—')+'</p></div>').join('')+'</div>';
  }
  function compactPalette() {
    const t=document.createElement('template');t.innerHTML=brandPicker();
    const grid=t.content.querySelector('.brand-preset-grid');
    if(grid&&grid.children.length>6){
      const d=document.createElement('details'), sum=document.createElement('summary'), more=document.createElement('div');
      sum.textContent=L.s('פלטות נוספות','لوحات ألوان إضافية');more.className='brand-preset-grid';
      while(grid.children.length>6)more.appendChild(grid.children[6]);
      d.append(sum,more);grid.after(d);
    }
    const custom=t.content.querySelector('.brand-custom'), h=custom&&custom.previousElementSibling;
    if(custom&&h){const d=document.createElement('details'),sum=document.createElement('summary');sum.textContent=L.s('התאמה אישית מתקדמת','تخصيص متقدم');h.replaceWith(d);d.append(sum,custom);const actions=t.content.querySelector('[data-brand-add]')?.closest('.actions');if(actions)d.append(actions);}
    const div=document.createElement('div');div.appendChild(t.content);return div.innerHTML;
  }
  function compactLogo() {
    const t=document.createElement('template');t.innerHTML=logoEditor();
    const controls=t.content.querySelector('.logo-controls');
    if(controls){const d=document.createElement('details'),sum=document.createElement('summary');sum.textContent=L.s('הגדרות מתקדמות','إعدادات متقدمة');d.append(sum);
      for(const key of ['symbol2Size','symbol2X','symbol2Y','x','y','textX','textY']){const el=controls.querySelector('[data-logo="'+key+'"]')?.closest('label');if(el)d.append(el);}
      controls.append(d);
    }
    const div=document.createElement('div');div.appendChild(t.content);return div.innerHTML;
  }

  function fillFromResearch() {
    const lead = (L.learn().research.ideas || []).find((d) => d.id === L.learn().research.lead);
    const prob = val('r_problem');
    L.sync('audience', val('r_audience'));
    L.sync('goal', prob ? 'לתת מענה לבעיה: ' + prob : '');
    if (lead && !has('name')) { state.fields.name = lead.title.slice(0, 40); }
  }
  L.fillIdentity = fillFromResearch;

  L.on('spec:style',b=>{const n=b.dataset.v;if(!STYLES.some(x=>x[0]===n))return;const a=val('style').split(' · ').filter(Boolean);const i=a.indexOf(n);if(i>=0)a.splice(i,1);else if(a.length<3)a.push(n);else return L.say(L.s('אפשר לבחור עד שלושה סגנונות','يمكن اختيار ثلاثة أساليب كحد أقصى'));set('style',a.join(' · '));updateLive('style');L.refresh('spec-styles','spec-tasks');});
  L.zones['spec-tasks'] = tasks; L.zones['spec-styles'] = styleCards;
  L.pages = L.pages || {};
  L.pages.spec = () => { fillFromResearch(); return header(3)+L.zone('spec-tasks',tasks)+'<div class="split"><div>'+
    L.workspace('identity',[
      [L.s('זהות המוצר','هوية المنتج'),'target',()=>L.panel('זהות המוצר','target',identityPanel())],
      [L.s('סגנון','الأسلوب'),'design',()=>L.panel('סגנון עיצובי','design',L.zone('spec-styles',styleCards)+'<input type="hidden" id="f-style" value="'+esc(val('style'))+'">',L.s('בחרו סגנון מוביל ועד שניים משלימים','اختاروا أسلوبًا رئيسيًا وحتى أسلوبين مكملين'))],
      [L.s('צבעים','الألوان'),'palette',()=>L.panel('פלטת צבעים','palette',compactPalette())],
      [L.s('לוגו','الشعار'),'design',()=>L.panel('סטודיו למיתוג ועיצוב לוגו','palette',compactLogo())]
    ])+'</div><div class="preview-sticky"><div class="preview-label">'+ic('palette')+' '+L.s('כרטיס המותג','بطاقة العلامة')+'</div><div class="identity-preview" id="identityPreview">'+identityPreview()+'</div></div></div>'+footer(3); };
  const oldComplete=window.complete;
  window.complete=i=>i===3?L.identityComplete():oldComplete(i);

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
  const PRODUCT_SUGGESTIONS={
    'מוצר פיזי':{actions:[['פתיחה וסגירה','الفتح والإغلاق'],['מדידה וחיווי','القياس والإشارة'],['אחסון ונשיאה','التخزين والحمل'],['התאמת גודל','تعديل الحجم'],['הגנה על המשתמש','حماية المستخدم']],unique:[['חומר קל ועמיד','مادة خفيفة ومتينة'],['הרכבה פשוטה','تركيب بسيط'],['שימוש חוזר','إعادة الاستخدام'],['מבנה מתקפל','بنية قابلة للطي']]},
    'אתר או מערכת דיגיטלית':{actions:[['חיפוש מידע','البحث عن المعلومات'],['ניהול נתונים','إدارة البيانات'],['סינון תוצאות','تصفية النتائج'],['הצגת לוח בקרה','عرض لوحة تحكم'],['שיתוף תוצרים','مشاركة النواتج']],unique:[['ניווט פשוט','تنقل بسيط'],['התאמה למסכים שונים','التكيف مع شاشات مختلفة'],['גישה נגישה למידע','وصول ميسّر للمعلومات']]},
    'מוצר אחר':{actions:[['בחירה והתאמה','الاختيار والتخصيص'],['הדרכה בשלבים','إرشاد على مراحل'],['ביצוע הפעולה המרכזית','تنفيذ الوظيفة الرئيسية']],unique:[['גישה חדשה לפתרון','نهج جديد للحل'],['פשטות שימוש','سهولة الاستخدام'],['התאמה לצורך','ملاءمة الحاجة']]}
  };
  function specBoard() {
    const s=SP(), suggestions=PRODUCT_SUGGESTIONS[val('kind')];
    const renderSet=(k,d)=>{
      const arr=s[k], sug=suggestions&&suggestions[k]?suggestions[k].map(([he,ar])=>L.s(he,ar)):d.sug.map(x=>L.tr(x)), free=sug.filter(t=>!arr.some(x=>x.text===t));
      return '<div class="l-spec-col" data-k="'+k+'"><h3>'+ic(d.icon)+' '+esc(L.tr(d.title))+'</h3><ul class="l-spec-list">'+arr.map(x=>'<li><input aria-label="'+esc(L.tr(d.title))+'" data-li="spc:edit" data-k="'+k+'" data-id="'+esc(x.id)+'" value="'+esc(x.text)+'" maxlength="160"><button type="button" class="l-xb" data-l="spc:del" data-k="'+k+'" data-id="'+esc(x.id)+'" aria-label="'+L.s('מחיקה','حذف')+'">'+ic('trash')+'</button></li>').join('')+'</ul>'+
        (arr.length<d.max?'<div class="l-addrow"><input id="spc-add-'+k+'" data-lk="spc:add" data-k="'+k+'" placeholder="'+L.s('הוסיפו מאפיין משלכם','أضيفوا خاصية من عندكم')+'" maxlength="160" aria-label="'+L.s('הוספה','إضافة')+'"><button type="button" class="btn small" data-l="spc:add" data-k="'+k+'">'+ic('plus')+' '+L.s('הוספה','إضافة')+'</button></div><div class="l-sugs">'+free.slice(0,5).map(t=>'<button type="button" class="l-sug" data-l="spc:sug" data-k="'+k+'" data-text="'+esc(t)+'">+ '+esc(t)+'</button>').join('')+'</div>':'')+'</div>';
    };
    return renderSet('actions',SPEC_SETS.actions)+'<section class="l-value-group"><h3>'+L.s('ערך וחדשנות','القيمة والابتكار')+'</h3>'+renderSet('benefits',SPEC_SETS.benefits)+renderSet('unique',SPEC_SETS.unique)+'</section>';
  }
  L.zones['spc-kind'] = kindZone; L.zones['spc-board'] = specBoard; L.zones['spc-card'] = () => L.productCard({ full: true });
  L.specBoard = () => `<div class="l-spec-cols">${L.zone('spc-board', specBoard)}</div>`;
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
})();
