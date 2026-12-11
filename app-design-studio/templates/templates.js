/* templates.js — 14 editable screen templates, built from the same components the library offers.
   Every element is a normal, fully editable element (no special template objects). Colours use brand tokens, so templates follow the brand palette.
   ADS.build is the small builder shared with examples/examples.js. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry;

  /* builder: a text value may be a [he, ar] pair; positions are in the 390x844 screen space */
  ADS.build = function (project) {
    const lang = project.lang, els = [];
    const val = (v) => (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && typeof v[1] === 'string' ? (lang === 'ar' ? v[1] : v[0]) : v);
    const b = {
      els, lang, val,
      add(type, x, y, w, h, props, extra) {
        const def = R.get(type); if (!def) { console.warn('[templates] unknown component', type); return null; }
        const p = Object.assign({}, R.defaultProps(def, lang));
        for (const k of Object.keys(props || {})) p[k] = val(props[k]);
        extra = extra || {};
        const el = {
          id: U.uid('el_'), type, name: extra.name || '', x: Math.round(x), y: Math.round(y), w: Math.round(w || def.w), h: Math.round(h || def.h),
          rot: 0, locked: false, hidden: false, group: null, props: p, link: extra.link || null, itemTargets: extra.itemTargets || [],
        };
        els.push(el); return el;
      },
    };
    return b;
  };
  const L = (type) => ({ link: { type } });

  /* shared fragments */
  function bottom(b, sel, items) {
    b.add('nav-bottombar', 0, 766, 390, 78, { items: items || ['home|בית\nsearch|חיפוש\nheart|מועדפים\nuser|פרופיל', 'home|الرئيسية\nsearch|بحث\nheart|المفضلة\nuser|حسابي'], sel: sel });
  }

  const defs = [
    { id: 'splash', name: { he: 'מסך פתיחה', ar: 'شاشة البداية' }, build(b) {
      b.add('shape-blob', 130, -60, 340, 320, { fill: '@secondary', opacity: 0.7 });
      b.add('shape-circle', -50, 600, 190, 190, { fill: '@secondary', opacity: 0.6 });
      b.add('brand-logo', 125, 230, 140, 140, { fill: '@primary', radius: 36 });
      b.add('text-title', 25, 398, 340, 52, { text: [project(b).brand.name || 'שם האפליקציה', project(b).brand.name || 'اسم التطبيق'], align: 'center', fontSize: 34 });
      b.add('text-paragraph', 45, 456, 300, 70, { text: [project(b).brand.slogan || 'משפט קצר שמסביר את הרעיון', project(b).brand.slogan || 'جملة قصيرة تشرح الفكرة'], align: 'center', fontSize: 17 });
      b.add('btn-cta-big', 25, 640, 340, 64, { text: ['בואו נתחיל', 'هيا نبدأ'], text2: ['', ''] }, L('next'));
      b.add('nav-dots', 135, 730, 120, 24, {});
    } },
    { id: 'home', name: { he: 'מסך בית', ar: 'الشاشة الرئيسية' }, build(b) {
      b.add('nav-topbar-center', 0, 44, 390, 56, { text: [project(b).brand.name || 'שם האפליקציה', project(b).brand.name || 'اسم التطبيق'] });
      b.add('input-search', 25, 112, 340, 48, {});
      b.add('banner-hero', 20, 176, 350, 170, {});
      b.add('text-subtitle', 25, 364, 340, 30, { text: ['מומלץ עבורכם', 'مقترح لكم'] });
      b.add('card-product', 25, 404, 165, 235, {});
      b.add('card-product', 200, 404, 165, 235, { text: ['מוצר נוסף', 'منتج آخر'], text3: ['₪79', '₪79'] });
      b.add('nav-categories', 0, 652, 390, 92, {});
      bottom(b, 0);
    } },
    { id: 'login', name: { he: 'התחברות', ar: 'تسجيل الدخول' }, build(b) {
      b.add('shape-wave', 0, 0, 390, 120, { fill: '@secondary' });
      b.add('brand-logo', 147, 96, 96, 96, { fill: '@primary', radius: 28 });
      b.add('text-title', 25, 214, 340, 48, { text: ['ברוכים הבאים', 'أهلاً بك'], align: 'center' });
      b.add('text-caption', 25, 262, 340, 24, { text: ['התחברו כדי להמשיך', 'سجّل الدخول للمتابعة'], align: 'center' });
      b.add('input-labeled', 25, 312, 340, 86, { text: ['אימייל', 'البريد الإلكتروني'], text2: ['name@email.com', 'name@email.com'] });
      b.add('input-password', 25, 414, 340, 50, {});
      b.add('btn-text', 215, 470, 150, 30, { text: ['שכחתי סיסמה', 'نسيت كلمة المرور'] });
      b.add('btn-filled', 25, 520, 340, 54, { text: ['התחברות', 'تسجيل الدخول'] }, L('next'));
      b.add('divider-text', 25, 600, 340, 28, { text: ['או', 'أو'] });
      b.add('btn-outline', 25, 644, 340, 54, { text: ['המשך כאורח', 'المتابعة كزائر'] }, L('next'));
      b.add('text-caption', 25, 740, 340, 24, { text: ['אין לכם חשבון? הרשמה', 'ليس لديك حساب؟ سجّل الآن'], align: 'center' });
    } },
    { id: 'profile', name: { he: 'פרופיל', ar: 'الملف الشخصي' }, build(b) {
      b.add('nav-topbar', 0, 44, 390, 56, { text: ['הפרופיל שלי', 'ملفي الشخصي'] });
      b.add('img-avatar', 151, 116, 88, 88, {});
      b.add('text-title', 25, 214, 340, 40, { text: ['נועה לוי', 'نوى ليفي'], align: 'center', fontSize: 26 });
      b.add('text-caption', 25, 254, 340, 24, { text: ['חובבת טבע ומדע', 'محبة للطبيعة والعلوم'], align: 'center' });
      b.add('data-stat-row', 25, 292, 340, 84, {});
      b.add('list-icon', 25, 392, 340, 190, {});
      b.add('input-switch-row', 25, 598, 340, 64, {});
      b.add('btn-outline', 25, 684, 340, 50, { text: ['עריכת פרופיל', 'تعديل الملف'] });
      bottom(b, 3);
    } },
    { id: 'search', name: { he: 'חיפוש', ar: 'البحث' }, build(b) {
      b.add('nav-topbar-search', 0, 44, 390, 116, { text: ['חיפוש', 'بحث'] });
      b.add('tag-chips', 25, 172, 340, 36, {});
      b.add('text-subtitle', 25, 224, 340, 30, { text: ['חיפושים אחרונים', 'عمليات البحث الأخيرة'] });
      b.add('list-simple', 25, 262, 340, 176, {});
      b.add('text-subtitle', 25, 456, 340, 30, { text: ['תוצאות מובילות', 'أفضل النتائج'] });
      b.add('card-product-h', 25, 496, 340, 112, {});
      b.add('card-product-h', 25, 620, 340, 112, { text: ['מוצר פופולרי', 'منتج شائع'], text3: ['₪59', '₪59'] });
      bottom(b, 1);
    } },
    { id: 'categories', name: { he: 'קטגוריות', ar: 'الفئات' }, build(b) {
      b.add('nav-topbar', 0, 44, 390, 56, { text: ['קטגוריות', 'الفئات'] });
      b.add('nav-tabs-pill', 25, 112, 340, 44, { items: ['הכול|\nפופולרי|\nחדש|', 'الكل|\nشائع|\nجديد|'] });
      const items = [['apple', 'פירות', 'فواكه'], ['carrot', 'ירקות', 'خضار'], ['coffee', 'שתייה', 'مشروبات'], ['pizza', 'מוכנים', 'جاهز'], ['gift', 'מבצעים', 'عروض'], ['heart', 'מועדפים', 'المفضلة']];
      items.forEach((it, i) => {
        const col = i % 3, row = Math.floor(i / 3);
        b.add('btn-tile', 25 + col * 120, 180 + row * 128, 100, 112, { text: [it[1], it[2]], icon: it[0] });
      });
      b.add('banner-promo', 20, 450, 350, 120, {});
      b.add('card-service', 25, 590, 340, 100, {});
      bottom(b, 1);
    } },
    { id: 'product', name: { he: 'פרטי מוצר', ar: 'تفاصيل المنتج' }, build(b) {
      b.add('img-banner-wide', 0, 0, 390, 330, { radius: 0 });
      b.add('btn-icon-circle', 20, 54, 46, 46, { icon: 'arrow-right' }, L('back'));
      b.add('btn-fav', 324, 54, 46, 46, {});
      b.add('text-title', 25, 348, 340, 44, { text: ['שם המוצר', 'اسم المنتج'], fontSize: 28 });
      b.add('input-rating', 25, 396, 200, 36, { value: 4 });
      b.add('shop-price-tag', 215, 346, 150, 56, {});
      b.add('text-paragraph', 25, 440, 340, 80, { text: ['תיאור המוצר: מה מיוחד בו ולמה כדאי לבחור בו. אפשר לערוך את הטקסט הזה.', 'وصف المنتج: ما الذي يميزه ولماذا نختاره. يمكنك تعديل هذا النص.'] });
      b.add('shop-size-picker', 25, 532, 340, 78, {});
      b.add('shop-color-picker', 25, 620, 340, 78, {});
      b.add('btn-filled', 25, 740, 340, 56, { text: ['הוספה לעגלה', 'أضف إلى السلة'], icon: 'cart' }, L('next'));
    } },
    { id: 'cart', name: { he: 'עגלת קניות', ar: 'سلة التسوق' }, build(b) {
      b.add('nav-topbar', 0, 44, 390, 56, { text: ['העגלה שלי', 'سلتي'] });
      b.add('nav-steps', 25, 108, 340, 74, { value: 1 });
      b.add('shop-cart-item', 25, 196, 340, 104, {});
      b.add('shop-cart-item', 25, 312, 340, 104, { text: ['מוצר נוסף', 'منتج آخر'], text3: ['₪49', '₪49'] });
      b.add('shop-coupon', 25, 432, 340, 52, {});
      b.add('shop-cart-summary', 25, 496, 340, 220, {});
      b.add('btn-filled', 25, 740, 340, 56, { text: ['לתשלום', 'إتمام الدفع'] }, L('next'));
    } },
    { id: 'tasks', name: { he: 'משימות', ar: 'المهام' }, build(b) {
      b.add('nav-topbar-large', 0, 44, 390, 124, { text: ['המשימות שלי', 'مهامي'] });
      b.add('data-progress-bar', 25, 180, 340, 52, {});
      b.add('nav-tabs-pill', 25, 244, 340, 44, {});
      b.add('card-task', 25, 304, 340, 84, {});
      b.add('card-task', 25, 400, 340, 84, { text: ['להכין מצגת', 'تحضير عرض تقديمي'], text2: ['מחרתיים', 'بعد غد'], text3: ['רגיל', 'عادي'] });
      b.add('card-task', 25, 496, 340, 84, { text: ['לקרוא פרק בספר', 'قراءة فصل من الكتاب'], text2: ['השבוע', 'هذا الأسبوع'], text3: ['קל', 'سهل'], value: 1 });
      b.add('btn-fab', 304, 680, 64, 64, { icon: 'plus' });
      bottom(b, 0, ['home|בית\ncheck|משימות\nbar-chart|סטטיסטיקה\nuser|פרופיל', 'home|الرئيسية\ncheck|المهام\nbar-chart|إحصاءات\nuser|حسابي']);
    } },
    { id: 'results', name: { he: 'תוצאות', ar: 'النتائج' }, build(b) {
      b.add('nav-topbar', 0, 44, 390, 56, { text: ['התוצאות שלכם', 'نتائجك'] });
      b.add('data-progress-circle', 125, 118, 140, 140, {});
      b.add('text-title', 25, 270, 340, 44, { text: ['כל הכבוד!', 'أحسنت!'], align: 'center' });
      b.add('text-caption', 25, 314, 340, 24, { text: ['השלמתם את רוב המשימות השבוע', 'أنجزت معظم المهام هذا الأسبوع'], align: 'center' });
      b.add('data-bar-chart', 25, 354, 340, 220, {});
      b.add('data-metric', 25, 590, 165, 110, {});
      b.add('data-metric', 200, 590, 165, 110, { text: ['משימות הושלמו', 'مهام مكتملة'], text2: ['24', '24'], text3: ['+5', '+5'], icon: 'check' });
      b.add('btn-filled', 25, 724, 340, 54, { text: ['לשיתוף התוצאות', 'شارك النتائج'] });
    } },
    { id: 'recommend', name: { he: 'המלצות', ar: 'التوصيات' }, build(b) {
      b.add('nav-topbar', 0, 44, 390, 56, { text: ['מומלץ עבורך', 'مقترح لك'] });
      b.add('text-subtitle', 25, 116, 340, 30, { text: ['לפי מה שאהבתם', 'بحسب ما أعجبك'] });
      b.add('carousel', 25, 156, 340, 200, {});
      b.add('text-subtitle', 25, 376, 340, 30, { text: ['עוד רעיונות', 'المزيد من الأفكار'] });
      b.add('card-article', 25, 416, 340, 250, {});
      b.add('card-notification', 25, 680, 340, 70, {});
      bottom(b, 0);
    } },
    { id: 'favorites', name: { he: 'מועדפים', ar: 'المفضلة' }, build(b) {
      b.add('nav-topbar', 0, 44, 390, 56, { text: ['המועדפים שלי', 'مفضلتي'] });
      b.add('tag-chips', 25, 112, 340, 36, {});
      b.add('card-product', 25, 164, 165, 235, {});
      b.add('card-product', 200, 164, 165, 235, { text: ['מוצר אהוב', 'منتج محبوب'], text3: ['₪79', '₪79'] });
      b.add('card-product-h', 25, 418, 340, 112, {});
      b.add('card-product-h', 25, 542, 340, 112, { text: ['עוד מוצר שמור', 'منتج محفوظ آخر'], text3: ['₪129', '₪129'] });
      bottom(b, 2);
    } },
    { id: 'settings', name: { he: 'הגדרות', ar: 'الإعدادات' }, build(b) {
      b.add('nav-topbar', 0, 44, 390, 56, { text: ['הגדרות', 'الإعدادات'] });
      b.add('card-user', 25, 116, 340, 92, {});
      b.add('text-caption', 25, 226, 340, 24, { text: ['העדפות', 'التفضيلات'] });
      b.add('input-switch-row', 25, 254, 340, 64, {});
      b.add('input-switch-row', 25, 330, 340, 64, { text: ['מצב כהה', 'الوضع الداكن'], text2: ['עיצוב נוח לעיניים', 'تصميم مريح للعينين'], value: 0 });
      b.add('input-dropdown', 25, 406, 340, 50, { text: ['שפה', 'اللغة'] });
      b.add('list-icon', 25, 476, 340, 190, {});
      b.add('btn-outline', 25, 690, 340, 50, { text: ['התנתקות', 'تسجيل الخروج'], icon: 'logout' });
    } },
    { id: 'progress', name: { he: 'התקדמות', ar: 'التقدم' }, build(b) {
      b.add('nav-topbar', 0, 44, 390, 56, { text: ['ההתקדמות שלי', 'تقدمي'] });
      b.add('data-goal', 25, 116, 340, 120, {});
      b.add('data-line-chart', 25, 252, 340, 220, {});
      b.add('data-metric', 25, 488, 165, 110, {});
      b.add('data-metric', 200, 488, 165, 110, { text: ['ימים ברצף', 'أيام متتالية'], text2: ['12', '12'], text3: ['+3', '+3'], icon: 'flame' });
      b.add('card-achievement', 25, 614, 340, 110, {});
      bottom(b, 0, ['home|בית\ncheck|משימות\nbar-chart|התקדמות\nuser|פרופיל', 'home|الرئيسية\ncheck|المهام\nbar-chart|التقدم\nuser|حسابي']);
    } },
  ];

  function project(b) { return b.project; }

  const hues = {"splash":"#7453B8","home":"#168477","login":"#B45B78","profile":"#476B92","search":"#78613F","categories":"#2C825B","product":"#A35175","cart":"#B66B37","tasks":"#4F659E","results":"#20897F","recommend":"#8F5698","favorites":"#996044","settings":"#566B80","progress":"#3B807B"};
  ADS.templates = {
    previewProject(id,p){const primary=hues[id]||p.brand.palette.primary;return {...p,brand:{...p.brand,palette:{...p.brand.palette,primary,button:primary,secondary:U.mix(primary,'#ffffff',.82),bg:U.mix(primary,'#ffffff',.97)}}};},
    screens: defs.map((d) => ({ id: d.id, name: d.name })),
    count: defs.length,
    /* build(id, project) → { name, bg, elements } ; the project supplies language + brand texts */
    build(id, proj) {
      const d = defs.find((x) => x.id === id);
      if (!d) throw new Error('unknown template ' + id);
      const b = ADS.build(proj); b.project = proj;
      d.build(b);
      // Template styling is editable and follows the user's established brand; only unbranded projects receive a distinct initial palette.
      const fresh = !proj.brand.name && proj.brand.palette.primary === ADS.store.DEFAULT_PALETTE.primary;
      if(fresh){const pal=ADS.templates.previewProject(id,proj).brand.palette;for(const e of b.els){for(const k of ['fill','stroke','color']){const v=e.props[k];if(v==='@primary'||v==='@button'||v==='@secondary'||v==='@tint')e.props[k]=v==='@tint'?U.mix(pal.primary,'#ffffff',.9):pal[v.slice(1)];}}}
      return { name: d.name[proj.lang] || d.name.he, bg: fresh?ADS.templates.previewProject(id,proj).brand.palette.bg:'@bg', elements: b.els };
    },
  };
})();
