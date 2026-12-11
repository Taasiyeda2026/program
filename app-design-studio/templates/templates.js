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
      b.add('shape-blob', 130, -70, 338, 274, { fill: '@secondary', opacity: .62 });
      b.add('shape-circle', -64, 550, 245, 245, { fill: '@tint' });
      b.add('shape-rect', 23, 148, 344, 476, { fill: '@surface', radius: 34, stroke: '@line', strokeW: 1, shadow: 2, finish: 'pearl' });
      b.add('brand-logo', 125, 191, 140, 140, { fill: '@primary', radius: 38, shadow: 2, finish: 'glass' });
      b.add('text-title', 44, 363, 302, 64, { text: [project(b).brand.name || 'שם האפליקציה', project(b).brand.name || 'اسم التطبيق'], align: 'center', fontSize: 32 });
      b.add('text-paragraph', 48, 448, 294, 72, { text: [project(b).brand.slogan || 'משפט קצר שמסביר את הרעיון', project(b).brand.slogan || 'جملة قصيرة تشرح الفكرة'], align: 'center', fontSize: 17 });
      b.add('nav-dots', 135, 558, 120, 24, {});
      b.add('btn-continue', 25, 659, 340, 62, { text: ['בואו נתחיל', 'هيا نبدأ'], finish: 'glass' }, L('next'));
    } },
    { id: 'home', name: { he: 'מסך בית', ar: 'الشاشة الرئيسية' }, build(b) {
      b.add('brand-lockup', 22, 62, 300, 48, { fontSize: 23 });
      b.add('btn-icon-square', 322, 62, 46, 46, { icon: 'bell', fill: '@surface', finish: 'pearl' });
      b.add('banner-hero', 20, 129, 350, 174, { finish: 'glass', icon: 'sparkles' });
      b.add('input-search', 25, 322, 340, 46, { fill: '@surface', radius: 24 });
      b.add('nav-categories', 5, 384, 380, 98, {});
      b.add('text-subtitle', 25, 493, 340, 32, { text: ['מומלץ עבורכם', 'مقترح لكم'], fontSize: 23 });
      b.add('card-product-h', 25, 541, 340, 94, { finish: 'pearl' });
      b.add('card-product-h', 25, 650, 340, 94, { text: ['מוצר נוסף', 'منتج آخر'], text3: ['₪79', '₪79'], finish: 'pearl' });
      bottom(b, 0);
    } },
    { id: 'login', name: { he: 'התחברות', ar: 'تسجيل الدخول' }, build(b) {
      b.add('shape-rect', 16, 52, 358, 210, { fill: '@secondary', radius: 32, finish: 'glass' });
      b.add('brand-logo', 157, 74, 76, 76, { fill: '@primary', radius: 24, shadow: 1 });
      b.add('text-title', 32, 160, 326, 50, { text: ['ברוכים הבאים', 'أهلاً بك'], align: 'center', fontSize: 28 });
      b.add('text-caption', 45, 216, 300, 24, { text: ['התחברו כדי להמשיך', 'سجّل الدخول للمتابعة'], align: 'center' });
      b.add('shape-rect', 20, 284, 350, 331, { fill: '@surface', radius: 26, shadow: 2, finish: 'pearl' });
      b.add('input-labeled', 38, 307, 314, 73, { text: ['אימייל', 'البريد الإلكتروني'], text2: ['name@email.com', 'name@email.com'] });
      b.add('input-password', 38, 400, 314, 52, {});
      b.add('btn-text', 184, 462, 164, 39, { text: ['שכחתי סיסמה', 'نسيت كلمة المرور'] });
      b.add('btn-filled', 38, 527, 314, 61, { text: ['התחברות', 'تسجيل الدخول'], icon: 'lock', radius: 22, finish: 'glass' }, L('next'));
      b.add('divider-text', 47, 636, 296, 24, { text: ['או', 'أو'] });
      b.add('btn-outline', 34, 676, 322, 53, { text: ['המשך כאורח', 'المتابعة كزائر'], radius: 22, icon: 'user', finish: 'pearl' }, L('next'));
      b.add('text-caption', 25, 751, 340, 26, { text: ['אין לכם חשבון? הרשמה', 'ليس لديك حساب؟ سجّل الآن'], align: 'center' });
    } },
    { id: 'profile', name: { he: 'פרופיל', ar: 'الملف الشخصي' }, build(b) {
      b.add('nav-topbar-center', 12, 46, 366, 52, { text: ['הפרופיל שלי', 'ملفي الشخصي'], finish: 'pearl' });
      b.add('shape-rect', 18, 116, 354, 179, { fill: '@secondary', radius: 29, finish: 'glass' });
      b.add('img-avatar', 151, 132, 88, 88, { shadow: 2 });
      b.add('text-title', 25, 229, 340, 37, { text: ['נועה לוי', 'نوى ليفي'], align: 'center', fontSize: 26 });
      b.add('text-caption', 25, 267, 340, 23, { text: ['חובבת טבע ומדע', 'محبة للطبيعة والعلوم'], align: 'center' });
      b.add('data-stat-row', 25, 317, 340, 91, { finish: 'pearl' });
      b.add('list-icon', 25, 429, 340, 171, { finish: 'pearl' });
      b.add('input-switch-row', 25, 617, 340, 58, { finish: 'pearl' });
      b.add('btn-outline', 40, 695, 310, 46, { text: ['עריכת פרופיל', 'تعديل الملف'], icon: 'edit', radius: 22 });
      bottom(b, 3);
    } },
    { id: 'search', name: { he: 'חיפוש', ar: 'البحث' }, build(b) {
      b.add('text-title', 24, 58, 342, 52, { text: ['מה מחפשים?', 'عمّ تبحث؟'], fontSize: 30 });
      b.add('input-search-filter', 22, 126, 346, 54, { fill: '@surface', finish: 'pearl' });
      b.add('tag-chips', 25, 197, 340, 40, {});
      b.add('text-subtitle', 25, 253, 340, 29, { text: ['חיפושים אחרונים', 'عمليات البحث الأخيرة'] });
      b.add('list-simple', 25, 290, 340, 122, { finish: 'pearl' });
      b.add('text-subtitle', 25, 435, 340, 30, { text: ['תוצאות מובילות', 'أفضل النتائج'] });
      b.add('card-product-h', 25, 477, 340, 102, { finish: 'pearl' });
      b.add('card-product-h', 25, 592, 340, 102, { text: ['מוצר פופולרי', 'منتج شائع'], text3: ['₪59', '₪59'], finish: 'pearl' });
      b.add('btn-text', 104, 704, 182, 38, { text: ['הצגת כל התוצאות', 'عرض جميع النتائج'] });
      bottom(b, 1);
    } },
    { id: 'categories', name: { he: 'קטגוריות', ar: 'الفئات' }, build(b) {
      b.add('nav-topbar-center', 12, 46, 366, 52, { text: ['קטגוריות', 'الفئات'] });
      b.add('banner-promo', 20, 113, 350, 134, { finish: 'glass', icon: 'gift' });
      b.add('nav-tabs-pill', 25, 267, 340, 46, { items: ['הכול|\nפופולרי|\nחדש|', 'الكل|\nشائع|\nجديد|'] });
      const items = [['apple', 'פירות', 'فواكه'], ['carrot', 'ירקות', 'خضار'], ['coffee', 'שתייה', 'مشروبات'], ['pizza', 'מוכנים', 'جاهز'], ['gift', 'מבצעים', 'عروض'], ['heart', 'מועדפים', 'المفضلة']];
      items.forEach((it, i) => {
        const col = 2 - (i % 3), row = Math.floor(i / 3);
        b.add('btn-tile', 20 + col * 118, 332 + row * 123, 112, 107, { text: [it[1], it[2]], icon: it[0], fill: '@surface', finish: 'pearl', shadow: 1 });
      });
      b.add('card-service', 22, 587, 346, 105, { finish: 'pearl' });
      b.add('btn-text', 96, 705, 198, 37, { text: ['כל הקטגוריות', 'جميع الفئات'] });
      bottom(b, 1);
    } },
    { id: 'product', name: { he: 'פרטי מוצר', ar: 'تفاصيل المنتج' }, build(b) {
      b.add('img-banner-wide', 12, 43, 366, 291, { radius: 30, shadow: 2 });
      b.add('btn-icon-circle', 25, 54, 46, 46, { icon: 'arrow-right', finish: 'glass' }, L('back'));
      b.add('btn-fav', 319, 54, 46, 46, { finish: 'pearl' });
      b.add('shape-rect', 17, 347, 356, 370, { fill: '@surface', radius: 27, shadow: 1, finish: 'pearl' });
      b.add('text-title', 32, 365, 326, 45, { text: ['שם המוצר', 'اسم المنتج'], fontSize: 28 });
      b.add('input-rating', 32, 419, 162, 36, { value: 4 });
      b.add('shop-price-tag', 206, 410, 145, 48, {});
      b.add('text-paragraph', 36, 471, 318, 65, { text: ['תיאור המוצר: מה מיוחד בו ולמה כדאי לבחור בו. אפשר לערוך את הטקסט הזה.', 'وصف المنتج: ما الذي يميزه ولماذا نختاره. يمكنك تعديل هذا النص.'] });
      b.add('shop-size-picker', 36, 544, 318, 70, {});
      b.add('shop-color-picker', 36, 630, 318, 68, {});
      b.add('btn-filled', 25, 746, 340, 58, { text: ['הוספה לעגלה', 'أضف إلى السلة'], icon: 'cart', radius: 20, finish: 'glass' }, L('next'));
    } },
    { id: 'cart', name: { he: 'עגלת קניות', ar: 'سلة التسوق' }, build(b) {
      b.add('nav-topbar-center', 12, 46, 366, 55, { text: ['העגלה שלי', 'سلتي'] });
      b.add('nav-steps', 25, 113, 340, 61, { value: 1 });
      b.add('text-subtitle', 25, 191, 340, 28, { text: ['הפריטים שלכם', 'منتجاتك'] });
      b.add('shop-cart-item', 25, 232, 340, 97, { finish: 'pearl' });
      b.add('shop-cart-item', 25, 345, 340, 97, { text: ['מוצר נוסף', 'منتج آخر'], text3: ['₪49', '₪49'], finish: 'pearl' });
      b.add('shop-coupon', 25, 460, 340, 52, { finish: 'glass' });
      b.add('shop-cart-summary', 25, 529, 340, 181, { finish: 'pearl' });
      b.add('btn-filled', 25, 735, 340, 61, { text: ['לתשלום', 'إتمام الدفع'], icon: 'credit-card', radius: 24, finish: 'glass' }, L('next'));
    } },
    { id: 'tasks', name: { he: 'משימות', ar: 'المهام' }, build(b) {
      b.add('text-title', 25, 59, 340, 53, { text: ['המשימות שלי', 'مهامي'], fontSize: 30 });
      b.add('data-goal', 24, 127, 342, 103, { text: ['היעד לשבוע', 'هدف الأسبوع'], text2: ['משימות שהושלמו', 'مهام مكتملة'], finish: 'pearl' });
      b.add('nav-tabs-pill', 25, 248, 340, 44, {});
      b.add('card-task', 25, 311, 340, 87, { finish: 'pearl' });
      b.add('card-task', 25, 413, 340, 87, { text: ['להכין מצגת', 'تحضير عرض تقديمي'], text2: ['מחרתיים', 'بعد غد'], text3: ['רגיל', 'عادي'], finish: 'pearl' });
      b.add('card-task', 25, 515, 340, 87, { text: ['לקרוא פרק בספר', 'قراءة فصل من الكتاب'], text2: ['השבוע', 'هذا الأسبوع'], text3: ['קל', 'سهل'], value: 1, finish: 'pearl' });
      b.add('btn-fab-extended', 204, 657, 158, 60, { icon: 'plus', text: ['משימה חדשה', 'مهمة جديدة'], finish: 'glass' });
      bottom(b, 0, ['home|בית\ncheck|משימות\nbar-chart|סטטיסטיקה\nuser|פרופיל', 'home|الرئيسية\ncheck|المهام\nbar-chart|إحصاءات\nuser|حسابي']);
    } },
    { id: 'results', name: { he: 'תוצאות', ar: 'النتائج' }, build(b) {
      b.add('nav-topbar-center', 14, 46, 362, 51, { text: ['התוצאות שלכם', 'نتائجك'] });
      b.add('shape-rect', 22, 115, 346, 199, { fill: '@secondary', radius: 29, finish: 'glass' });
      b.add('data-progress-circle', 225, 139, 116, 116, {});
      b.add('icon-plain', 42, 136, 55, 55, { icon: 'trophy' });
      b.add('text-title', 41, 203, 162, 38, { text: ['כל הכבוד!', 'أحسنت!'], fontSize: 26 });
      b.add('text-paragraph', 41, 247, 300, 45, { text: ['השלמתם את רוב המשימות השבוע', 'أنجزت معظم المهام هذا الأسبوع'], fontSize: 14 });
      b.add('data-bar-chart', 24, 335, 342, 202, { finish: 'pearl' });
      b.add('data-metric', 25, 557, 165, 111, { finish: 'pearl' });
      b.add('data-metric', 200, 557, 165, 111, { text: ['משימות הושלמו', 'مهام مكتملة'], text2: ['24', '24'], text3: ['+5', '+5'], icon: 'check', finish: 'pearl' });
      b.add('btn-filled', 25, 724, 340, 58, { text: ['לשיתוף התוצאות', 'شارك النتائج'], icon: 'share', radius: 22, finish: 'glass' });
    } },
    { id: 'recommend', name: { he: 'המלצות', ar: 'التوصيات' }, build(b) {
      b.add('text-title', 24, 58, 342, 44, { text: ['מומלץ עבורך', 'مقترح لك'], fontSize: 30 });
      b.add('text-caption', 25, 110, 340, 25, { text: ['לפי מה שאהבתם', 'بحسب ما أعجبك'] });
      b.add('carousel', 20, 151, 350, 212, { shadow: 2, radius: 24 });
      b.add('text-subtitle', 25, 385, 340, 33, { text: ['עוד רעיונות', 'المزيد من الأفكار'] });
      b.add('card-article', 25, 433, 340, 211, { finish: 'pearl' });
      b.add('card-notification', 25, 662, 340, 78, { text: ['נוספו המלצות חדשות', 'توصيات جديدة'], text2: ['גלו מה חדש היום', 'اكتشفوا جديد اليوم'], icon: 'sparkles', finish: 'pearl' });
      bottom(b, 0);
    } },
    { id: 'favorites', name: { he: 'מועדפים', ar: 'المفضلة' }, build(b) {
      b.add('nav-topbar-center', 10, 46, 370, 52, { text: ['המועדפים שלי', 'مفضلتي'] });
      b.add('banner-promo', 20, 115, 350, 121, { text: ['אוסף אישי', 'مجموعة شخصية'], text2: ['כל הדברים ששמרתם במקום אחד', 'كل ما حفظتموه في مكان واحد'], icon: 'heart', finish: 'glass' });
      b.add('tag-chips', 25, 252, 340, 38, {});
      b.add('card-product', 25, 307, 164, 206, { finish: 'pearl' });
      b.add('card-product', 200, 307, 165, 206, { text: ['מוצר אהוב', 'منتج محبوب'], text3: ['₪79', '₪79'], finish: 'pearl' });
      b.add('card-product-h', 25, 531, 340, 91, { finish: 'pearl' });
      b.add('card-product-h', 25, 639, 340, 91, { text: ['עוד מוצר שמור', 'منتج محفوظ آخر'], text3: ['₪129', '₪129'], finish: 'pearl' });
      bottom(b, 2);
    } },
    { id: 'settings', name: { he: 'הגדרות', ar: 'الإعدادات' }, build(b) {
      b.add('text-title', 25, 58, 340, 52, { text: ['הגדרות', 'الإعدادات'], fontSize: 30 });
      b.add('card-user', 23, 127, 344, 105, { fill: '@secondary', finish: 'glass' });
      b.add('text-subtitle', 26, 251, 338, 31, { text: ['העדפות', 'التفضيلات'] });
      b.add('input-toggle-list', 24, 294, 342, 158, { finish: 'pearl' });
      b.add('input-dropdown', 25, 470, 340, 50, { text: ['שפה', 'اللغة'], finish: 'pearl' });
      b.add('list-icon', 25, 539, 340, 151, { finish: 'pearl' });
      b.add('btn-outline', 42, 727, 306, 53, { text: ['התנתקות', 'تسجيل الخروج'], icon: 'logout', radius: 22 });
    } },
    { id: 'progress', name: { he: 'התקדמות', ar: 'التقدم' }, build(b) {
      b.add('text-title', 24, 58, 342, 49, { text: ['ההתקדמות שלי', 'تقدمي'], fontSize: 29 });
      b.add('data-goal', 22, 124, 346, 125, { fill: '@primary', finish: 'pearl' });
      b.add('data-metric', 25, 271, 165, 102, { finish: 'pearl' });
      b.add('data-metric', 200, 271, 165, 102, { text: ['ימים ברצף', 'أيام متتالية'], text2: ['12', '12'], text3: ['+3', '+3'], icon: 'flame', finish: 'pearl' });
      b.add('data-line-chart', 25, 396, 340, 196, { finish: 'pearl' });
      b.add('card-achievement', 25, 614, 340, 103, { icon: 'trophy', finish: 'pearl' });
      bottom(b, 0, ['home|בית\ncheck|משימות\nbar-chart|התקדמות\nuser|פרופיל', 'home|الرئيسية\ncheck|المهام\nbar-chart|التقدم\nuser|حسابي']);
    } },
  ];

  function project(b) { return b.project; }

  const templateIcons = {
    splash:'sparkles', home:'home', login:'lock', profile:'user', search:'search', categories:'grid',
    product:'bag', cart:'cart', tasks:'clipboard', results:'trophy', recommend:'star',
    favorites:'heart', settings:'settings', progress:'bar-chart'
  };
  const hues = {"splash":"#7453B8","home":"#168477","login":"#B45B78","profile":"#476B92","search":"#78613F","categories":"#2C825B","product":"#A35175","cart":"#B66B37","tasks":"#4F659E","results":"#20897F","recommend":"#8F5698","favorites":"#996044","settings":"#566B80","progress":"#3B807B"};
  ADS.templates = {
    previewProject(id,p){const primary=hues[id]||p.brand.palette.primary;return {...p,brand:{...p.brand,palette:{...p.brand.palette,primary,button:primary,secondary:U.mix(primary,'#ffffff',.82),bg:U.mix(primary,'#ffffff',.97)}}};},
    screens: defs.map((d) => ({ id: d.id, name: d.name, icon: templateIcons[d.id] })),
    count: defs.length,
    previewHTML(screen, project, scale) {
      return '<span class="ui-gallery-device" aria-hidden="true" inert style="--gallery-w:' + (390 * scale) + 'px;--gallery-h:' + (844 * scale) +
        'px"><span class="ads-screen" style="' + U.esc(R.screenStyle(screen, project)) + ';transform:scale(' + scale +
        ');transform-origin:0 0;direction:rtl">' + R.screenHTML(screen, project, { mode: 'static' }) + '</span></span>';
    },
    /* build(id, project) → { name, bg, elements } ; the project supplies language + brand texts */
    build(id, proj) {
      const d = defs.find((x) => x.id === id);
      if (!d) throw new Error('unknown template ' + id);
      const b = ADS.build(proj); b.project = proj;
      d.build(b);
      // Template styling is editable and follows the user's established brand; only unbranded projects receive a distinct initial palette.
      const fresh = !proj.brand.name && proj.brand.palette.primary === ADS.store.DEFAULT_PALETTE.primary;
      const palette = ADS.templates.previewProject(id, proj).brand.palette;
      if (fresh) {
        const sampleColors = { primary: palette.primary, button: palette.button, secondary: palette.secondary, tint: U.mix(palette.primary, '#ffffff', .9) };
        for (const element of b.els) {
          for (const key of ['fill', 'stroke', 'color']) {
            const value = element.props[key];
            if (typeof value === 'string' && value[0] === '@' && sampleColors[value.slice(1)]) element.props[key] = sampleColors[value.slice(1)];
          }
        }
      }
      return { name: d.name[proj.lang] || d.name.he, bg: fresh ? palette.bg : '@bg', finish: 'pearl', elements: b.els };
    },
  };
})();
