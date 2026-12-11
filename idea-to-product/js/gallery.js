/* gallery.js — inspiration gallery: six worked product cases from different fields. Each case shows the product thinking
   (problem → audience → gap → idea → key actions → user journey → what to learn), not just a nice picture.
   Beauty is one field among many. The cases are examples only; nothing is copied into the learners' work without a click. */
(function () {
  'use strict';
  const L = window.L2P;
  const CASES = [
    { id: 'glow', domain: 'makeup', name: 'GlowMatch', tag: 'להתאים גוון איפור בלי לנחש', color: '#b8437a', icon: 'lipstick',
      problem: 'קשה לדעת איזה גוון של מוצר איפור מתאים לעור שלי, ובדיקה בחנות אפשרית רק לפני הקנייה.', audience: 'בנות נוער וצעירות שקונות איפור בפעם הראשונה או באינטרנט.',
      gap: 'חנויות מציעות מבחר גדול אך מעט הכוונה; אפליקציות כלליות לא מתחשבות בגוון העור האישי.', idea: 'צילום קצר באור יום, והאפליקציה מציעה שלושה גוונים מתאימים להשוואה.',
      actions: ['צילום עור בתאורה טבעית', 'קבלת שלוש המלצות', 'שמירת גוונים מועדפים'], benefits: ['פחות קניות שגויות', 'ביטחון בבחירה'], journey: [['home', 'פתיחה'], ['camera', 'צילום'], ['spark', 'המלצות'], ['star', 'שמירה']],
      lesson: 'התחום הוא איפור, אבל השיטה כללית: בעיה אמיתית ← משתמשת מוגדרת ← פתרון אחד ממוקד שאפשר להמחיש במסך.' },
    { id: 'study', domain: 'school', name: 'StudyFlow', tag: 'סדר במטלות ובמבחנים', color: '#376cc8', icon: 'cap',
      problem: 'מטלות, מבחנים ומועדי הגשה מפוזרים בכמה מקומות, ולכן מגלים אותם מאוחר.', audience: 'תלמידות ותלמידי חטיבת ביניים ותיכון.',
      gap: 'יומנים כלליים לא יודעים כמה זמן דרוש ללמוד לכל מבחן.', idea: 'לוח אחד שמרכז מטלות ומציע תכנית למידה קצרה לפי תאריך המבחן.',
      actions: ['הוספת מטלה או מבחן', 'קבלת תכנית שבועית', 'תזכורת לפני המועד'], benefits: ['פחות לחץ', 'שליטה בזמן'], journey: [['home', 'פתיחה'], ['pencil', 'הוספת מטלה'], ['clock', 'תכנית'], ['bell', 'תזכורת']],
      lesson: 'מוצר טוב מתחיל מצורך שחוזר כל שבוע. כדאי לבדוק כמה משתמשים חווים אותו לפני שמעצבים.' },
    { id: 'shop', domain: 'shop', name: 'SmartShop', tag: 'לקנות חכם ולא מיותר', color: '#0d8f7a', icon: 'bag',
      problem: 'קשה להשוות מחירים ולזכור מה כבר יש בבית, ולכן קונים כפול או יקר.', audience: 'משפחות ובני נוער שעושים קניות לבד.',
      gap: 'אתרי השוואה מציגים מחירים אך לא מתחברים לרשימת הקניות האישית.', idea: 'רשימת קניות משותפת שמראה היכן הסל הזול ביותר.',
      actions: ['יצירת רשימה משותפת', 'השוואת מחיר לכל פריט', 'סימון מה נקנה'], benefits: ['חיסכון בכסף', 'פחות בזבוז'], journey: [['home', 'פתיחה'], ['cart', 'רשימה'], ['bar', 'השוואה'], ['check', 'סימון']],
      lesson: 'פתרון קיים שלא מחובר לצורך האמיתי הוא הזדמנות. מה עוד חסר אצל המתחרים?' },
    { id: 'safe', domain: 'safety', name: 'SafeWay', tag: 'דרך בטוחה לבית הספר', color: '#d9652b', icon: 'shield',
      problem: 'בדרך לבית הספר יש מעברים מסוכנים ושעות חשוכות, וההורים לא יודעים שהגעתי.', audience: 'תלמידים שהולכים ברגל או באופניים, והוריהם.',
      gap: 'אפליקציות ניווט מחפשות דרך מהירה, לא בטוחה.', idea: 'מסלול מומלץ עם מעברי חצייה ותאורה, והודעה אוטומטית להורים בהגעה.',
      actions: ['בחירת מסלול בטוח', 'התראה על מקום מסוכן', 'הודעת הגעה'], benefits: ['ביטחון להורים', 'עצמאות לילדים'], journey: [['home', 'פתיחה'], ['map', 'מסלול'], ['walk', 'בדרך'], ['bell', 'הגעה']],
      lesson: 'לפעמים יש שני משתמשים: מי שהולך ומי שדואג. מוצר טוב נותן ערך לשניהם.' },
    { id: 'pet', domain: 'pets', name: 'PetCare', tag: 'לא שוכחים את החיה', color: '#4a8f2c', icon: 'paw',
      problem: 'קשה לזכור חיסונים, האכלה וביקורי וטרינר, במיוחד כשכמה אנשים מטפלים בחיה.', audience: 'ילדים ומשפחות עם כלב, חתול או חיית מחמד אחרת.',
      gap: 'מחברות וטרינר ויומנים אינם משותפים ואינם מזכירים.', idea: 'כרטיס חיה דיגיטלי עם תזכורות, יומן האכלה וחיפוש וטרינר קרוב.',
      actions: ['פתיחת כרטיס לחיה', 'קבלת תזכורות', 'חיפוש וטרינר'], benefits: ['בריאות החיה', 'שיתוף בין בני הבית'], journey: [['home', 'פתיחה'], ['paw', 'כרטיס חיה'], ['bell', 'תזכורת'], ['pin', 'וטרינר']],
      lesson: 'מוצר משותף צריך לחשוב מי עוד משתמש בו — ומה כל אחד צריך לראות.' },
    { id: 'eco', domain: 'nature', name: 'EcoSort', tag: 'ממחזרים נכון בקלות', color: '#198754', icon: 'leaf',
      problem: 'אנשים לא בטוחים לאיזה פח לזרוק כל פריט, ולכן מיחזור נעשה לא נכון.', audience: 'תלמידים ובני משפחותיהם בבית ובבית הספר.',
      gap: 'מדריכי מיחזור הם מסמכים ארוכים שלא נוח לקרוא באמצע הפעולה.', idea: 'צילום פריט ← תשובה מיידית לאיזה פח + אתגר מיחזור כיתתי.',
      actions: ['צילום או חיפוש פריט', 'קבלת פח מתאים', 'מעקב אתגר כיתתי'], benefits: ['מיחזור נכון', 'מוטיבציה קבוצתית'], journey: [['home', 'פתיחה'], ['camera', 'צילום'], ['check', 'תשובה'], ['team', 'אתגר']],
      lesson: 'פשטות מנצחת: תשובה אחת מהירה במקום מידע רב. מה הפעולה הכי קטנה שהמשתמש צריך?' },
  ];
  L.CASES = CASES;
  let open = null;

  const card = (c) => `<article class="l-case" style="--c:${c.color}"><header>${ic(c.icon)}<div><b>${esc(c.name)}</b><small>${esc(c.tag)}</small></div></header><p>${esc(c.problem)}</p><button type="button" class="btn small" data-l="gal:open" data-v="${c.id}">לפתיחת התהליך המלא ${ic('left')}</button></article>`;
  function detail(c) {
    const row = (icon, t, body) => `<div class="l-case-row">${ic(icon)}<div><h4>${t}</h4><p>${body}</p></div></div>`;
    return `<button type="button" class="btn small" data-l="gal:back">${ic('arrow')} חזרה לגלריה</button>
      <div class="l-case-hero" style="--c:${c.color}">${ic(c.icon)}<div><small>מקרה לדוגמה · ${esc(L.domain(c.domain)[1])}</small><h3>${esc(c.name)}</h3><p>${esc(c.tag)}</p></div></div>
      <div class="l-case-grid">${row('search', 'הבעיה', esc(c.problem))}${row('user', 'קהל היעד', esc(c.audience))}${row('bar', 'מה חסר בפתרונות הקיימים', esc(c.gap))}${row('bulb', 'הרעיון', esc(c.idea))}</div>
      <div class="l-case-cols"><div><h4>פעולות מרכזיות</h4><ul>${c.actions.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div><div><h4>ערך מוסף</h4><ul>${c.benefits.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div></div>
      <h4 class="l-h3">מסע המשתמש</h4><ol class="l-flow mini" aria-label="מסע המשתמש">${c.journey.map(([i, t], k) => `<li><span>${ic(i)}</span><b>${esc(t)}</b>${k < c.journey.length - 1 ? `<i class="l-arrow">${ic('left')}</i>` : ''}</li>`).join('')}</ol>
      <div class="l-lesson">${ic('bulb')}<p><b>מה לומדים מהמקרה?</b> ${esc(c.lesson)}</p></div>
      <div class="actions"><button type="button" class="btn primary small" data-l="gal:use" data-v="${c.id}">${ic('plus')} להתחיל מכרטיס הבעיה הזה</button><span class="muted smalltext">הכרטיס יתווסף ללוח החקר שלכן וניתן לשנות אותו. אל תעתיקו — התאימו לרעיון שלכן.</span></div>`;
  }
  function body() {
    if (open) return detail(CASES.find((c) => c.id === open));
    return `<p class="hint">שישה מקרים מתחומים שונים. הם מדגימים חשיבה מוצרית — לא רק עיצוב. אפשר להיעזר בהם, ולא להעתיק.</p><div class="l-cases">${CASES.map(card).join('')}</div>`;
  }
  function dlg() {
    let d = document.getElementById('lGallery');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'lGallery'; d.className = 'dialog l-dialog'; d.setAttribute('aria-labelledby', 'lGalleryTitle');
      document.body.appendChild(d);
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    }
    d.innerHTML = `<div class="l-dlg-head"><h2 id="lGalleryTitle">${ic('spark')} גלריית השראה</h2><button type="button" class="btn small" data-l="gal:close" aria-label="סגירה">${ic('x')}</button></div><div class="l-dlg-body" id="lGalleryBody">${body()}</div>`;
    return d;
  }
  L.openGallery = (id) => { open = id || null; const d = dlg(); if (!d.open) d.showModal(); d.querySelector('button').focus(); };
  L.on('gal:open', (b) => { open = b.dataset.v; dlg().querySelector('#lGalleryBody').scrollTop = 0; document.querySelector('#lGalleryBody').innerHTML = body(); document.querySelector('#lGalleryBody [data-l="gal:back"]').focus(); });
  L.on('gal:back', () => { open = null; document.querySelector('#lGalleryBody').innerHTML = body(); });
  L.on('gal:close', () => document.getElementById('lGallery').close());
  L.on('gal:show', (b) => L.openGallery(b.dataset.v || ''));
  L.on('gal:use', (b) => {
    const c = CASES.find((x) => x.id === b.dataset.v), r = L.learn().research; if (!c) return;
    if (!r.domain) r.domain = c.domain;
    if (r.problems.length < 8 && !r.problems.some((p) => p.text === L.tr(c.problem))) { const p = { id: L.uid(), text: L.tr(c.problem), when: '' }; r.problems.push(p); if (!r.main) r.main = p.id; }
    L.syncResearch && L.syncResearch(); save(); document.getElementById('lGallery').close();
    if (state.step === 1) { L.refresh('res-domain', 'res-summary', 'res-tasks'); } else go(1);
    L.say('כרטיס הבעיה נוסף ללוח החקר');
  });
})();
