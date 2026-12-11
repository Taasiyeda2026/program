/* navigation.js — bars, menus, tabs, steps */
(function () {
  'use strict';
  const ADS = window.ADS, reg = ADS.reg, H = ADS.h, ic = H.ic, t = H.t;
  const CT = { nav: 'items,fill,color,stroke,radius,shadow,opacity,font,size,itemlinks', bar: 'text,icon,fill,color,stroke,radius,shadow,opacity,font,size,bold,align,link,itemlinks' };
  ADS.CTL = ADS.CTL || {};
  Object.assign(ADS.CTL, CT);

  /* parse "icon|label" lines */
  const items = (p) => H.rows(p.items).map((r, i) => ({ i, icon: r.a, label: r.b }));
  const NAV4 = ['home|בית\nsearch|חיפוש\nheart|מועדפים\nuser|פרופיל', 'home|الرئيسية\nsearch|بحث\nheart|المفضلة\nuser|حسابي'];

  reg('navigation', 'nav-topbar', ['סרגל עליון', 'شريط علوي'], 390, 64, {
    p: { text: ['כותרת המסך', 'عنوان الشاشة'], icon: 'bell', fill: '@primary', shadow: 1, radius: 0, fontSize: 16 }, ctl: CT.bar, nav: true,
    f: { text: 'title' },
  }, (p) => `<div class="surf bar row"><span class="ib" data-li="0">${ic('arrow-right', 22)}</span><b class="grow ell t-md">${t(p.text)}</b><span class="ib" data-li="1">${ic(p.icon || 'bell', 22)}</span></div>`);

  reg('navigation', 'nav-topbar-center', ['סרגל עליון ממורכז', 'شريط علوي متمركز'], 390, 64, {
    p: { text: ['שם האפליקציה', 'اسم التطبيق'], fill: '@bg', color: '@text', stroke: '@line', strokeW: 1, radius: 0, fontSize: 16 }, ctl: CT.bar, nav: true, f: { text: 'title' },
  }, (p) => `<div class="surf bar row"><span class="ib" data-li="0">${ic('menu', 22)}</span><b class="grow ell t-md" style="text-align:center">${t(p.text)}</b><span class="ib" data-li="1">${ic('search', 22)}</span></div>`);

  reg('navigation', 'nav-topbar-search', ['סרגל עליון עם חיפוש', 'شريط علوي مع بحث'], 390, 116, {
    p: { text: ['שלום, ברוכה הבאה', 'مرحباً بك'], text2: ['מה מחפשים היום?', 'ماذا تبحثين اليوم؟'], fill: '@primary', radius: 0, fontSize: 15 }, ctl: CT.bar, f: { text: 'title', text2: 'hint' },
  }, (p) => `<div class="surf col" style="padding:14px 16px 12px;gap:10px;justify-content:flex-end"><div class="row"><b class="grow ell t-lg">${t(p.text)}</b><span class="ib">${ic('bell', 22)}</span></div><div class="row sbox">${ic('search', 18)}<span class="ell mut">${t(p.text2)}</span></div></div>`);

  reg('navigation', 'nav-topbar-large', ['כותרת גדולה עם תיאור', 'عنوان كبير مع وصف'], 390, 124, {
    p: { text: ['המשימות שלי', 'مهامي'], text2: ['3 משימות להיום', '3 مهام لليوم'], fill: '@bg', color: '@text', radius: 0, fontSize: 15 }, ctl: CT.bar, f: { text: 'title', text2: 'subtitle' },
  }, (p) => `<div class="surf col" style="padding:46px 20px 8px;justify-content:flex-end;gap:2px"><b style="font-size:1.9em;line-height:1.15" class="ell">${t(p.text)}</b><span class="mut ell">${t(p.text2)}</span></div>`);

  reg('navigation', 'nav-bottombar', ['סרגל תחתון', 'شريط سفلي'], 390, 78, {
    p: { items: NAV4, sel: 0, fill: '@surface', color: '@muted', stroke: '@line', strokeW: 1, radius: 0, fontSize: 12 }, ctl: CT.nav, nav: true, f: { items: 'navitems' },
  }, (p) => `<div class="surf row nb" role="tablist">${items(p).map((r) => `<div class="nbi ${r.i === (p.sel || 0) ? 'on' : ''}" data-li="${r.i}" data-i="tab">${ic(r.icon, 24)}<span>${t(r.label)}</span></div>`).join('')}</div>`);

  reg('navigation', 'nav-bottombar-fab', ['סרגל תחתון עם כפתור מרכזי', 'شريط سفلي بزر مركزي'], 390, 86, {
    p: { items: ['home|בית\nsearch|חיפוש\nplus|הוספה\nheart|מועדפים\nuser|פרופיל', 'home|الرئيسية\nsearch|بحث\nplus|إضافة\nheart|المفضلة\nuser|حسابي'], sel: 0, fill: '@surface', color: '@muted', stroke: '@line', strokeW: 1, radius: 0, fontSize: 12 }, ctl: CT.nav, nav: true, f: { items: 'navitems' },
  }, (p) => `<div class="surf row nb nb-fab">${items(p).map((r, k, a) => { const mid = k === Math.floor(a.length / 2); return mid ? `<div class="nbi fabc" data-li="${r.i}"><span class="fabdot">${ic(r.icon, 26)}</span></div>` : `<div class="nbi ${r.i === (p.sel || 0) ? 'on' : ''}" data-li="${r.i}" data-i="tab">${ic(r.icon, 22)}<span>${t(r.label)}</span></div>`; }).join('')}</div>`);

  reg('navigation', 'nav-iconbar', ['סרגל אייקונים צף', 'شريط أيقونات عائم'], 300, 64, {
    p: { items: ['home|\nsearch|\nheart|\nuser|', 'home|\nsearch|\nheart|\nuser|'], sel: 0, fill: '@text', color: '@bg', radius: 32, shadow: 3 }, ctl: CT.nav, nav: true, f: { items: 'navitems' },
  }, (p) => `<div class="surf row nb nb-float">${items(p).map((r) => `<div class="nbi ${r.i === (p.sel || 0) ? 'on' : ''}" data-li="${r.i}" data-i="tab"><span class="nbc">${ic(r.icon, 22)}</span></div>`).join('')}</div>`);

  reg('navigation', 'nav-bottombar-pill', ['סרגל תחתון עם סימון', 'شريط سفلي بتحديد'], 390, 78, {
    p: { items: NAV4, sel: 0, fill: '@surface', color: '@muted', stroke: '@line', strokeW: 1, radius: 0, fontSize: 13 }, ctl: CT.nav, nav: true, f: { items: 'navitems' },
  }, (p) => `<div class="surf row nb nb-pill">${items(p).map((r) => `<div class="nbi ${r.i === (p.sel || 0) ? 'on' : ''}" data-li="${r.i}" data-i="tab"><span class="nbp">${ic(r.icon, 22)}<span>${t(r.label)}</span></span></div>`).join('')}</div>`);

  reg('navigation', 'nav-home-btn', ['כפתור בית', 'زر الرئيسية'], 52, 52, {
    p: { icon: 'home', fill: '@primary', radius: 26, shadow: 2 }, ctl: 'icon,fill,color,stroke,radius,shadow,opacity,link',
  }, (p) => `<div class="surf cc">${ic(p.icon || 'home', 24)}</div>`);

  reg('navigation', 'nav-back-btn', ['כפתור חזרה', 'زر الرجوع'], 44, 44, {
    p: { icon: 'arrow-right', fill: '@surface', color: '@text', stroke: '@line', strokeW: 1, radius: 22, shadow: 1, text: '' }, ctl: 'icon,fill,color,stroke,radius,shadow,opacity,link',
  }, (p) => `<div class="surf cc">${ic(p.icon || 'arrow-right', 22)}</div>`);

  reg('navigation', 'nav-hamburger', ['תפריט המבורגר', 'قائمة همبرغر'], 44, 44, {
    p: { icon: 'menu', fill: '@bg', color: '@text', radius: 12 }, ctl: 'icon,fill,color,stroke,radius,shadow,opacity,link',
  }, (p) => `<div class="surf cc">${ic(p.icon || 'menu', 24)}</div>`);

  reg('navigation', 'nav-sidemenu', ['תפריט צד', 'قائمة جانبية'], 280, 520, {
    p: { text: ['שם משתמשת', 'اسم المستخدمة'], text2: ['הפרופיל שלי', 'ملفي الشخصي'], items: ['home|בית\nheart|מועדפים\ncalendar|היסטוריה\nsettings|הגדרות\nhelp|עזרה', 'home|الرئيسية\nheart|المفضلة\ncalendar|السجل\nsettings|الإعدادات\nhelp|مساعدة'], sel: 0, fill: '@surface', color: '@text', radius: 20, shadow: 3, fontSize: 15 }, ctl: 'text,text2,items,fill,color,stroke,radius,shadow,opacity,font,size,itemlinks', nav: true, f: { text: 'name', text2: 'subtitle', items: 'navitems' },
  }, (p) => `<div class="surf col side"><div class="sidehead"><span class="avatar">${ic('user', 26)}</span><div class="col"><b>${t(p.text)}</b><span class="t-sm" style="opacity:.8">${t(p.text2)}</span></div></div><div class="col sidelist">${items(p).map((r) => `<div class="row sidei ${r.i === (p.sel || 0) ? 'on' : ''}" data-li="${r.i}" data-i="tab">${ic(r.icon, 20)}<span class="grow ell">${t(r.label)}</span>${ic('chevron-left', 16)}</div>`).join('')}</div></div>`);

  reg('navigation', 'nav-tabs', ['לשוניות עם קו תחתון', 'تبويبات بخط سفلي'], 390, 48, {
    p: { items: ['הכל|\nחדשים|\nפופולרי|\nמבצעים|', 'الكل|\nجديد|\nالأكثر رواجاً|\nعروض|'], sel: 0, fill: '@bg', color: '@muted', stroke: '@line', strokeW: 1, radius: 0, fontSize: 14 }, ctl: CT.nav, nav: true, f: { items: 'tabitems' },
  }, (p) => `<div class="surf row tabs">${H.lines(p.items).map((l, i) => `<div class="tab ${i === (p.sel || 0) ? 'on' : ''}" data-li="${i}" data-i="tab">${t(l.split('|')[0])}</div>`).join('')}</div>`);

  reg('navigation', 'nav-tabs-pill', ['לשוניות מקטעים', 'تبويبات مقسمة'], 340, 44, {
    p: { items: ['יומי|\nשבועי|\nחודשי|', 'يومي|\nأسبوعي|\nشهري|'], sel: 0, fill: '@tint', color: '@text', radius: 22, fontSize: 14 }, ctl: CT.nav, nav: true, f: { items: 'tabitems' },
  }, (p) => `<div class="surf row seg">${H.lines(p.items).map((l, i) => `<div class="segi ${i === (p.sel || 0) ? 'on' : ''}" data-li="${i}" data-i="tab">${t(l.split('|')[0])}</div>`).join('')}</div>`);

  reg('navigation', 'nav-steps', ['שלבי התקדמות', 'خطوات التقدم'], 340, 74, {
    p: { items: ['פרטים\nבחירה\nתשלום\nסיום', 'التفاصيل\nالاختيار\nالدفع\nالإنهاء'], value: 2, fill: '@primary', color: '@text', fontSize: 12 }, ctl: 'items,value,fill,color,opacity,font,size',
    f: { items: 'stepnames', value: 'currentstep' },
  }, (p) => { const ls = H.lines(p.items), cur = Math.round(p.value || 1); return `<div class="steps">${ls.map((l, i) => `<div class="stp ${i + 1 < cur ? 'done' : ''} ${i + 1 === cur ? 'cur' : ''}"><span class="stpn">${i + 1 < cur ? ic('check', 14) : i + 1}</span><span class="stpl ell">${t(l)}</span></div>`).join('')}</div>`; });

  reg('navigation', 'nav-dots', ['מחוון נקודות', 'مؤشر نقاط'], 120, 24, {
    p: { items: ['1\n2\n3\n4', '1\n2\n3\n4'], value: 1, fill: '@primary', color: '@line' }, ctl: 'items,value,fill,color,opacity', f: { items: 'dots', value: 'currentstep' },
  }, (p) => `<div class="dots">${H.lines(p.items).map((l, i) => `<i class="${i + 1 === Math.round(p.value || 1) ? 'on' : ''}"></i>`).join('')}</div>`);

  reg('navigation', 'nav-categories', ['סרגל קטגוריות', 'شريط الفئات'], 390, 92, {
    p: { items: ['apple|פירות\ncarrot|ירקות\ncoffee|שתייה\npizza|מוכנים\ngift|מבצעים', 'apple|فواكه\ncarrot|خضار\ncoffee|مشروبات\npizza|جاهز\ngift|عروض'], sel: 0, fill: '@tint', color: '@text', radius: 18, fontSize: 12 }, ctl: CT.nav, nav: true, f: { items: 'navitems' },
  }, (p) => `<div class="row cats">${items(p).map((r) => `<div class="cat ${r.i === (p.sel || 0) ? 'on' : ''}" data-li="${r.i}" data-i="tab"><span class="catc">${ic(r.icon, 24)}</span><span class="ell">${t(r.label)}</span></div>`).join('')}</div>`);

  reg('navigation', 'nav-hotspot', ['אזור לחיץ (Hotspot)', 'منطقة قابلة للنقر'], 160, 60, {
    p: { text: ['אזור לחיץ', 'منطقة نقر'] }, ctl: 'text,link', f: { text: 'label' },
  }, (p, c) => `<div class="hotspot${c.mode === 'edit' ? ' hs-edit' : ''}"><span>${c.mode === 'edit' ? t(p.text) : ''}</span></div>`);
})();
