/* journey.js — step 4: product type + specification cards, a visual user-journey builder (step cards, arrows, an icon per
   action, a path illustration, reorder / add / delete), the page's earlier composer and a prepared area for the future
   standalone design studio. The journey keeps the page's own shape {title, see, do, next} (+ icon). */
(function () {
  'use strict';
  const L = window.L2P;
  const TEMPLATE = [['מסך פתיחה', 'home', 'לוגו, שם המוצר וכפתור התחלה', 'לוחץ על "התחלה"', 'עובר להיכרות קצרה'], ['היכרות והתאמה', 'user', 'שאלות קצרות על המשתמש', 'בוחר העדפות', 'מקבל מסך ראשי מותאם'], ['מסך ראשי', 'search', 'האפשרויות המרכזיות של המוצר', 'מחפש או בוחר פעולה', 'פותח את התוצאה'], ['תוצאה', 'check', 'המענה לבעיה שהמשתמש חיפש', 'שומר, משתף או מתקן', 'מקבל המלצה להמשך'], ['המשך שימוש', 'bell', 'תזכורת, התקדמות או הישג', 'חוזר בזמן שנוח לו', 'המוצר זוכר את ההעדפות שלו']];
  let openIcon = -1;
  const J = () => state.journey;

  /* every step keeps an icon, so the page's own check "all journey parts are filled" keeps working */
  const _save = window.save;
  window.save = function () { J().forEach((j) => { if (!j.icon || !L.ICONS.includes(j.icon)) j.icon = 'hand'; }); return _save.apply(this, arguments); };

  L.journeyComplete = () => has('kind') && has('appearance') && L.learn().spec.actions.length>0 && (L.learn().spec.benefits.length+L.learn().spec.unique.length)>0 && J().some(x=>x.title.trim()&&x.do.trim()) && J().filter(x=>x.title.trim()||x.do.trim()).every(x=>x.title.trim()&&x.do.trim());
  const oldComplete=window.complete;
  window.complete=i=>i===4?L.journeyComplete():oldComplete(i);
  function tasks() { return L.tasks([['סוג מוצר',has('kind')],['פעולות מרכזיות',L.learn().spec.actions.length>0],['יתרונות וערך מוסף',L.learn().spec.benefits.length+L.learn().spec.unique.length>0],['מבנה ועיצוב המוצר',has('appearance')],[L.s('מסע משתמש','رحلة المستخدم'),J().some(x=>x.title.trim()&&x.do.trim())]]); }
  function path() {
    const j = J();
    return `<ol class="l-path" aria-label="מסלול המשתמש">${j.map((x, i) => `<li><span class="l-path-dot">${ic(x.icon || 'hand')}</span><b>${esc(x.title || 'שלב ' + (i + 1))}</b></li>`).join('')}</ol>`;
  }
  function iconPicker(i) {
    return `<div class="l-icons" role="group" aria-label="בחירת אייקון לשלב ${i + 1}">${L.ICONS.map((n) => `<button type="button" class="l-icon-opt${J()[i].icon === n ? ' on' : ''}" data-l="jr:icon" data-i="${i}" data-n="${n}" title="${L.ICON_LABELS[n] || n}" aria-label="${L.ICON_LABELS[n] || n}">${ic(n)}</button>`).join('')}</div>`;
  }
  function board() {
    const j = J(), physical = !L.isDigital();
    return `<div class="l-steps">${j.map((x, i) => `<div class="l-step-wrap"><article class="l-jstep" aria-label="שלב ${i + 1}">
        <div class="l-step-top"><button type="button" class="l-step-ic" data-l="jr:pick" data-i="${i}" aria-expanded="${openIcon === i}" aria-label="החלפת אייקון">${ic(x.icon || 'hand')}</button><span class="l-qn">${i + 1}</span>
          <input class="l-step-title" id="j-${i}-title" data-journey="${i}" data-part="title" value="${esc(x.title)}" placeholder="${physical ? 'למשל: הפעלה ראשונית' : 'למשל: מסך פתיחה'}" maxlength="500" aria-label="שם השלב ${i + 1}">
          <span class="l-step-tools"><button type="button" class="l-xb" data-l="jr:move" data-i="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="הקדמת שלב ${i + 1}">${ic('up')}</button><button type="button" class="l-xb" data-l="jr:move" data-i="${i}" data-d="1" ${i === j.length - 1 ? 'disabled' : ''} aria-label="דחיית שלב ${i + 1}">${ic('down')}</button><button type="button" class="l-xb danger" data-l="jr:del" data-i="${i}" ${j.length === 1 ? 'disabled' : ''} aria-label="מחיקת שלב ${i + 1}">${ic('trash')}</button></span></div>
        ${openIcon === i ? iconPicker(i) : ''}${x.see||x.next?`<details><summary>${L.s('מידע נוסף שנשמר','معلومات إضافية محفوظة')}</summary><p>${esc([x.see,x.next].filter(Boolean).join(' · '))}</p></details>`:''}
        ${[['do', 'hand', L.s('מה קורה בשלב הזה?','ماذا يحدث في هذه المرحلة؟')]].map(([k, , l]) => `<label class="l-step-f" for="j-${i}-${k}"><span>${l}</span><textarea id="j-${i}-${k}" data-journey="${i}" data-part="${k}" rows="2" maxlength="4000" placeholder="כתבו כאן…">${esc(x[k])}</textarea></label>`).join('')}
      </article>${i < j.length - 1 ? `<div class="l-step-arrow" aria-hidden="true">${ic('arrow')}</div>` : ''}</div>`).join('')}</div>
      <div class="actions l-jr-actions"><button type="button" class="btn small" data-l="jr:add" ${j.length >= 20 ? 'disabled' : ''}>${ic('plus')} הוספת שלב</button><button type="button" class="btn small" data-l="jr:tpl">${ic('route')} מסלול לדוגמה</button></div>`;
  }
  L.zones['jr-tasks'] = tasks; L.zones['jr-path'] = path; L.zones['jr-board'] = board;

  const changed = () => { save(); L.refresh('jr-board', 'jr-path', 'jr-tasks', 'spc-card'); updateProgress(); };
  L.on('jr:pick', (b) => { const i = +b.dataset.i; openIcon = openIcon === i ? -1 : i; L.refresh('jr-board'); });
  L.on('jr:icon', (b) => { J()[+b.dataset.i].icon = b.dataset.n; openIcon = -1; changed(); });
  L.on('jr:add', () => { if (J().length < 20) { J().push({ title: '', see: '', do: '', next: '', icon: 'hand' }); changed(); const n = document.getElementById('j-' + (J().length - 1) + '-title'); if (n) n.focus(); } });
  L.on('jr:del', (b) => { const i = +b.dataset.i, x = J()[i]; if (J().length > 1 && (!['title', 'see', 'do', 'next'].some((k) => (x[k] || '').trim()) || confirm('למחוק את שלב השימוש ואת התוכן שלו?'))) { J().splice(i, 1); openIcon = -1; changed(); } });
  L.on('jr:move', (b) => { const i = +b.dataset.i, k = i + (+b.dataset.d); if (k >= 0 && k < J().length) { [J()[i], J()[k]] = [J()[k], J()[i]]; openIcon = -1; changed(); const n = document.getElementById('j-' + k + '-title'); if (n) n.focus(); } });
  L.on('jr:tpl', () => {
    const used = J().some((x) => ['title', 'see', 'do', 'next'].some((k) => (x[k] || '').trim()));
    if (used && !confirm('להחליף את המסע הנוכחי במסלול לדוגמה? התוכן הקיים יימחק.')) return;
    const template=L.isDigital()?TEMPLATE:[['הכנת המוצר','hand','','מכינים את המוצר לשימוש',''],['הפעלה','bolt','','מפעילים את המוצר',''],['שימוש','hand','','מבצעים את הפעולה המרכזית',''],['תוצאה','check','','בוחנים את התוצאה','']];
    state.journey.splice(0,state.journey.length,...template.map(([title,icon,see,d,next])=>({title:L.tr(title),see:L.tr(see),do:L.tr(d),next:L.tr(next),icon})));
    openIcon = -1; changed(); L.say('נוסף מסלול לדוגמה — התאימו אותו למוצר שלכן.');
  });
  // typing inside a step updates the path illustration and the task bar without re-rendering the cards
  document.addEventListener('input', (e) => { if (e.target.dataset && e.target.dataset.journey !== undefined) L.refresh('jr-path', 'jr-tasks'); });

  /* the older, simple screen composer: stays as it is, but folds away when the full studio is available */
  function composer() {
    const body = L.panel('הרכבת מסכים', 'screen', `<div id="studioMount">${studioMarkup()}</div>`, 'כלי פשוט לסידור מסכים. הסטודיו שלמעלה מאפשר עיצוב מלא יותר.');
    return L.studio && L.studio.avail ? `<details class="l-old-tool"><summary>${ic('screen')} הכלי הפשוט להרכבת מסכים</summary>${body}</details>` : body;
  }

  L.pages = L.pages || {};
  function appearancePanel(){
    const k=val('kind'), h=k==='מוצר פיזי'?L.s('צורה, מבנה, חומרים ורכיבים','الشكل والبنية والمواد والمكونات'):L.isDigital()?L.s('מבנה המסכים, רכיבים ופעולות','بنية الشاشات والمكونات والوظائف'):L.s('מבנה המוצר ואופן השימוש','بنية المنتج وطريقة الاستخدام');
    return L.panel(L.s('מבנה ועיצוב','البنية والتصميم'),'design',field('appearance','כיצד המוצר ייראה?',h,{short:true}));
  }
  L.pages.journey=()=>{openIcon=-1;return header(4)+L.zone('jr-tasks',tasks)+'<div class="split"><div>'+
    L.workspace('journey',[
      [L.s('יכולות המוצר','قدرات المنتج'),'design',()=>L.panel('אפיון המוצר','design',L.specBoard(),L.s('סוג המוצר: ','نوع المنتج: ')+esc(val('kind')||'—'))],
      [L.s('מבנה ועיצוב','البنية والتصميم'),'palette',appearancePanel],
      [L.s('מסע המשתמש','رحلة المستخدم'),'route',()=>L.panel('מסע המשתמש','route',L.zone('jr-path',path)+L.zone('jr-board',board))+(L.isDigital()?L.studioPanel()+L.zone('jr-composer',composer):'')]
    ])+'</div><div class="preview-sticky">'+L.specPreview()+'</div></div>'+footer(4);};

})();
