/* examples.js — five complete example projects (5 linked screens each) that students can open, click through and edit.
   Each carries the product thinking behind it (need, audience, goal, actions, journey) in project.meta.product. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util;

  function bottom(b, targets, sel, he, ar) {
    if (Array.isArray(he)) { ar = he[1]; he = he[0]; }
    b.add('nav-bottombar', 0, 766, 390, 78, { items: [he, ar], sel }, { itemTargets: targets });
  }
  function top(b, title, back) { b.add('nav-topbar', 0, 44, 390, 56, { text: title }, back ? { itemTargets: [back] } : null); }
  const next = { link: { type: 'next' } };

  /* each example: meta + screens; a screen = { name:[he,ar], draw(b, ids, i) } */
  const defs = [
    {
      id: 'beautyme', title: ["היופי שלי","جمالي"], color: '#c2185b', tag: { he: 'יופי וטיפוח', ar: 'جمال وعناية' },
      logo: { shape: 'circle', bg: '#c2185b', bg2: '#f06292', layers: [{ id: 'lipstick', fill: 'tone', x: 50, y: 50, size: 56, rot: 20, color: '#ffffff' }, { id: 'sparkle', fill: 'solid', x: 74, y: 27, size: 24, rot: 0, color: '#fff3a0' }] },
      palette: { primary: '#c2185b', secondary: '#fde4ef', text: '#3a1b2b', bg: '#fffafc', button: '#c2185b' },
      brand: { name: ["היופי שלי","جمالي"], slogan: ['שגרת טיפוח שמתאימה בדיוק לעור שלך', 'روتين عناية يناسب بشرتك تماماً'], audience: ['בני נוער ומבוגרים צעירים שמתלבטים איזה מוצרי טיפוח מתאימים להם', 'مراهقون وشباب يحتارون في اختيار منتجات العناية المناسبة'] },
      product: {
        need: ['קשה לדעת אילו מוצרים מתאימים לסוג העור שלי ובאיזה סדר להשתמש בהם', 'من الصعب معرفة المنتجات المناسبة لنوع بشرتي وبأي ترتيب أستخدمها'],
        goal: ['להמליץ על שגרת טיפוח אישית לפי סוג העור ולאפשר לנסות גוונים בבטחה', 'اقتراح روتين عناية شخصي حسب نوع البشرة وتجربة الدرجات بأمان'],
        actions: [['לענות על שאלון קצר', 'الإجابة عن استبيان قصير'], ['לקבל שגרה יומית', 'الحصول على روتين يومي'], ['לצפות במרכיבים', 'عرض المكونات'], ['לנסות גוון', 'تجربة درجة اللون']],
        journey: [['פתיחה', 'البداية'], ['שאלון עור', 'استبيان البشرة'], ['השגרה שלי', 'روتيني'], ['פרטי מוצר', 'تفاصيل المنتج'], ['ניסוי גוון', 'تجربة الدرجة']],
      },
      screens: [
        { name: ['ברוכים הבאים', 'أهلاً بك'], draw(b, ids) {
          b.add('img-banner-wide', 0, 0, 390, 376, { radius: 0, imageId: 'art:beauty-hero' });
          b.add('shape-rect', 20, 283, 350, 455, { fill: '@surface', radius: 38, finish: 'pearl', shadow: 2 });
          b.add('brand-logo', 147, 235, 96, 96, { fill: '@surface', radius: 48, stroke: '@bg', strokeW: 3, shadow: 2 });
          b.add('text-title', 39, 360, 312, 60, { text: ["היופי שלי","جمالي"], align: 'center', font: 'serif', fontSize: 42 });
          b.add('text-paragraph', 45, 429, 300, 73, { text: ['שגרת טיפוח שמתאימה בדיוק לעור שלך', 'روتين عناية يناسب بشرتك تماماً'], align: 'center', fontSize: 17 });
          b.add('tag-chips', 48, 526, 294, 42, { items: ['שגרת בוקר\nטיפוח עדין\nגוונים', 'روتين صباحي\nعناية لطيفة\nدرجات'] });
          b.add('btn-cta-big', 39, 622, 312, 72, { text: ['בואו נכיר את העור שלכם', 'لنتعرف على بشرتك'], text2: ['לוקח פחות מדקה', 'يستغرق أقل من دقيقة'], icon: 'sparkles', radius: 34, finish: 'glass' }, next);
        } },
        { name: ['שאלון עור', 'استبيان البشرة'], draw(b, ids) {
          top(b, ['איזה עור יש לכם?', 'ما نوع بشرتك؟'], ids[0]);
          b.add('nav-steps', 25, 108, 340, 74, { items: ['סוג עור\nרגישות\nמטרות\nסיכום', 'نوع البشرة\nالحساسية\nالأهداف\nالملخص'], value: 1 });
          b.add('beauty-skin-type', 25, 200, 340, 178, {});
          b.add('input-chips', 25, 396, 340, 90, {});
          b.add('input-switch-row', 25, 500, 340, 64, { text: ['עור רגיש', 'بشرة حساسة'], text2: ['נתאים מוצרים עדינים', 'سنقترح منتجات لطيفة'], value: 0 });
          b.add('btn-continue', 75, 700, 240, 54, { text: ['לשגרה שלי', 'إلى روتيني'] }, next);
        } },
        { name: ['השגרה שלי', 'روتيني'], draw(b, ids) {
          top(b, ['השגרה היומית שלי', 'روتيني اليومي'], ids[1]);
          b.add('beauty-routine', 25, 116, 340, 220, {});
          b.add('text-subtitle', 25, 352, 340, 30, { text: ['מוצרים מומלצים', 'منتجات مقترحة'] });
          b.add('card-product-h', 25, 390, 340, 112, { imageId: 'art:beauty-jar', text: ['קרם לחות עדין', 'كريم ترطيب لطيف'], text2: ['לעור רגיל עד יבש', 'للبشرة العادية إلى الجافة'], text3: ['₪79', '₪79'] }, next);
          b.add('card-product-h', 25, 514, 340, 112, { imageId: 'art:beauty-serum', text: ['סרום ויטמין C', 'سيروم فيتامين C'], text2: ['להאיר ולחדש', 'للإشراق والتجديد'], text3: ['₪119', '₪119'] }, next);
          bottom(b, [ids[0], ids[1], ids[2], ids[4]], 1, ['home|בית\nclipboard|שאלון\nheart|שגרה\nsparkles|ניסוי', 'home|الرئيسية\nclipboard|استبيان\nheart|روتين\nsparkles|تجربة']);
        } },
        { name: ['פרטי מוצר', 'تفاصيل المنتج'], draw(b, ids) {
          top(b, ['קרם לחות עדין', 'كريم ترطيب لطيف'], ids[2]);
          b.add('beauty-product', 105, 112, 180, 270, { imageId: 'art:beauty-jar' });
          b.add('input-rating', 95, 394, 200, 36, { value: 5 });
          b.add('beauty-ingredients', 25, 440, 340, 130, {});
          b.add('shop-price-tag', 25, 590, 150, 64, {});
          b.add('btn-filled', 185, 596, 180, 52, { text: ['לנסות גוון', 'جرّب الدرجة'], icon: 'sparkles' }, next);
        } },
        { name: ['ניסוי גוון', 'تجربة الدرجة'], draw(b, ids) {
          top(b, ['ניסוי גוונים', 'تجربة الدرجات'], ids[3]);
          b.add('beauty-tryon', 65, 112, 260, 320, {});
          b.add('beauty-shade-picker', 25, 446, 340, 150, {});
          b.add('beauty-lipstick', 25, 604, 340, 110, { });
          b.add('btn-outline', 25, 724, 340, 50, { text: ['חזרה להתחלה', 'العودة إلى البداية'] }, { link: { type: 'start' } });
        } },
      ],
    },
    {
      id: 'studyflow', title: ["לומדים בקלות","تعلم بسهولة"], color: '#147f9f', tag: { he: 'לימודים', ar: 'دراسة' },
      logo: { shape: 'none', bg: '#126486', bg2: null, layers: [{ id: 'grad-cap', fill: 'tone', x: 50, y: 52, size: 91, rot: 0, color: '#285783' }] },
      palette: { primary: '#087a9d', secondary: '#b8edf6', text: '#10283e', bg: '#e1eff9', button: '#087a9d' },
      brand: { name: ["לומדים בקלות","تعلم بسهولة"], slogan: ['לומדים בקצב שלכם, צעד אחרי צעד', 'نتعلم بإيقاعك خطوة بخطوة'], audience: ['תלמידי חטיבה ותיכון שרוצים לארגן שיעורי בית ומבחנים', 'طلاب المرحلة الإعدادية والثانوية الذين يريدون تنظيم الواجبات والامتحانات'] },
      product: {
        need: ['תלמידים מאבדים עקבות אחרי שיעורי בית, מבחנים ומערכת השעות', 'يفقد الطلاب تتبع الواجبات والامتحانات والجدول'],
        goal: ['לרכז לוח זמנים, משימות ותרגול במקום אחד ולהראות התקדמות', 'جمع الجدول والمهام والتدريب في مكان واحد وإظهار التقدم'],
        actions: [['לראות את מערכת השעות', 'عرض الجدول'], ['לסמן שיעורי בית', 'تحديد الواجبات'], ['לתרגל חידון', 'التدرب على اختبار'], ['לעקוב אחרי התקדמות', 'متابعة التقدم']],
        journey: [['מסך בית', 'الرئيسية'], ['מערכת שעות', 'الجدول'], ['שיעורי בית', 'الواجبات'], ['חידון', 'اختبار'], ['התקדמות', 'التقدم']],
      },
      screens: [
        { name: ['בית', 'الرئيسية'], draw(b, ids) {
          b.add('img-banner-wide', 0, 44, 390, 295, { radius: 0, imageId: 'art:study-hero' });
          b.add('btn-icon-circle', 19, 64, 48, 48, { icon: 'bell', fill: '@surface', finish: 'pearl' }, { link: { type: 'screen', target: ids[2] } });
          b.add('btn-icon-circle', 323, 64, 48, 48, { icon: 'user', fill: '@surface', finish: 'pearl' }, { link: { type: 'screen', target: ids[4] } });
          b.add('brand-logo', 134, 83, 122, 92, { fill: 'transparent', radius: 0, strokeW: 0, shadow: 0 });
          b.add('text-title', 24, 169, 342, 50, { text: ['יומן תלמיד', 'دفتر الطالب'], align: 'center', fontSize: 37 });
          b.add('text-caption', 51, 220, 288, 36, { text: ['כל הלימודים במקום אחד', 'جميع دروسك في مكان واحد'], align: 'center', fontSize: 17, bold: true });
          const tiles = [
            ['clipboard','משימות','المهام',2], ['book','שיעורי\nבית','الواجبات',2], ['calendar','מערכת\nשעות','الجدول',1],
            ['users','קבוצה\nכיתתית','المجموعة',3], ['bar-chart','מעקב\nהתקדמות','التقدم',4], ['trophy','הישגים','الإنجازات',4]
          ];
          tiles.forEach(([icon, he, ar, target], i) => b.add('btn-tile', 16 + (2 - i % 3) * 120, 298 + Math.floor(i / 3) * 142, 114, 117,
            { icon, text: [he, ar], fill: '@surface', finish: 'pearl', radius: 21, shadow: 2, fontSize: 16 }, { link: { type: 'screen', target: ids[target] } }));
          b.add('btn-cta-big', 16, 588, 358, 83, { text: ['מטרת השבוע', 'هدف الأسبوع'], text2: ['להשלים את כל המשימות', 'إكمال جميع المهام'], icon: 'target', fill: '@secondary', radius: 24, finish: 'pearl' }, { link: { type: 'screen', target: ids[4] } });
          b.add('nav-bottombar-fab', 0, 709, 390, 113, {
            fill: '@surface', finish: 'pearl', radius: 26, fontSize: 13,
            items: ['home|בית\nclipboard|משימות\nplus|הוספה\nbell|הודעות\nuser|פרופיל','home|الرئيسية\nclipboard|المهام\nplus|إضافة\nbell|الإشعارات\nuser|الملف']
          }, { itemTargets: [ids[0], ids[2], ids[3], ids[1], ids[4]] });
        } },
        { name: ['מערכת שעות', 'الجدول'], draw(b, ids) {
          top(b, ['מערכת השעות', 'جدول الحصص'], ids[0]);
          b.add('school-timetable', 15, 112, 360, 300, {});
          b.add('card-event', 25, 430, 340, 108, {});
          b.add('btn-outline', 25, 560, 340, 50, { text: ['להוספת שיעור', 'إضافة حصة'], icon: 'plus' });
          b.add('img-frame', 25, 628, 340, 122, { imageId: 'art:study-hero' });
          bottom(b, [ids[0], ids[1], ids[2], ids[4]], 1, ['home|בית\ncalendar|מערכת\ncheck|משימות\nbar-chart|התקדמות', 'home|الرئيسية\ncalendar|الجدول\ncheck|المهام\nbar-chart|التقدم']);
        } },
        { name: ['שיעורי בית', 'الواجبات'], draw(b, ids) {
          top(b, ['שיעורי בית', 'الواجبات'], ids[1]);
          b.add('school-homework', 25, 116, 340, 230, {});
          b.add('card-task', 25, 362, 340, 84, { text: ['לסכם פרק בהיסטוריה', 'تلخيص فصل في التاريخ'], text2: ['יום חמישי', 'يوم الخميس'], text3: ['רגיל', 'عادي'] });
          b.add('data-progress-bar', 25, 462, 340, 52, {});
          b.add('btn-filled', 25, 560, 340, 52, { text: ['לחידון תרגול', 'إلى اختبار تدريبي'] }, next);
          b.add('img-frame', 25, 630, 340, 120, { imageId: 'art:study-notebook' });
          bottom(b, [ids[0], ids[1], ids[2], ids[4]], 2, ['home|בית\ncalendar|מערכת\ncheck|משימות\nbar-chart|התקדמות', 'home|الرئيسية\ncalendar|الجدول\ncheck|المهام\nbar-chart|التقدم']);
        } },
        { name: ['חידון', 'اختبار'], draw(b, ids) {
          top(b, ['חידון תרגול', 'اختبار تدريبي'], ids[2]);
          b.add('nav-steps', 25, 108, 340, 74, { items: ['שאלה 1\nשאלה 2\nשאלה 3\nסיום', 'سؤال 1\nسؤال 2\nسؤال 3\nالنهاية'], value: 2 });
          b.add('school-quiz', 25, 196, 340, 290, {});
          b.add('school-flashcard', 45, 504, 300, 190, {});
          b.add('btn-continue', 75, 716, 240, 54, { text: ['לתוצאות', 'إلى النتائج'] }, next);
        } },
        { name: ['התקדמות', 'التقدم'], draw(b, ids) {
          top(b, ['ההתקדמות שלי', 'تقدمي'], ids[3]);
          b.add('school-grade', 25, 116, 340, 100, {});
          b.add('data-bar-chart', 25, 228, 340, 196, {});
          b.add('data-hbars', 25, 436, 340, 168, {});
          b.add('img-frame', 25, 616, 340, 88, { imageId: 'art:study-hero' });
          b.add('btn-outline', 25, 716, 340, 48, { text: ['חזרה לבית', 'العودة إلى الرئيسية'] }, { link: { type: 'start' } });
        } },
      ],
    },
    {
      id: 'smartshop', title: ["קניות חכמות","تسوق ذكي"], color: '#00897b', tag: { he: 'קניות', ar: 'تسوق' },
      logo: { shape: 'rounded', bg: '#00897b', bg2: '#4db6ac', layers: [{ id: 'shopping-bag', fill: 'tone', x: 50, y: 52, size: 56, rot: 0, color: '#ffffff' }, { id: 'sale', fill: 'line', x: 50, y: 56, size: 24, rot: 0, color: '#ef6c00' }] },
      palette: { primary: '#00897b', secondary: '#d9f3ef', text: '#12332f', bg: '#ffffff', button: '#ef6c00' },
      brand: { name: ["קניות חכמות","تسوق ذكي"], slogan: ['קונים חכם, משלמים פחות', 'تسوّق بذكاء وادفع أقل'], audience: ['משפחות וצעירים שרוצים להשוות מחירים ולקנות בקלות', 'عائلات وشباب يريدون مقارنة الأسعار والشراء بسهولة'] },
      product: {
        need: ['קשה להשוות מחירים ולעקוב אחרי הזמנה בין כמה חנויות', 'من الصعب مقارنة الأسعار وتتبع الطلب بين عدة متاجر'],
        goal: ['לאפשר קנייה פשוטה: חיפוש, בחירה, תשלום ומעקב משלוח', 'تمكين شراء بسيط: بحث واختيار ودفع وتتبع الشحن'],
        actions: [['לחפש מוצר', 'البحث عن منتج'], ['לבחור מידה וצבע', 'اختيار المقاس واللون'], ['להוסיף לעגלה', 'الإضافة إلى السلة'], ['לשלם', 'الدفع'], ['לעקוב אחרי משלוח', 'تتبع الشحنة']],
        journey: [['בית', 'الرئيسية'], ['מוצר', 'المنتج'], ['עגלה', 'السلة'], ['תשלום', 'الدفع'], ['מעקב הזמנה', 'تتبع الطلب']],
      },
      screens: [
        { name: ['בית', 'الرئيسية'], draw(b, ids) {
          b.add('brand-lockup', 24, 57, 303, 49, { fontSize: 24 });
          b.add('btn-icon-square', 321, 57, 48, 48, { icon: 'cart', fill: '@surface', finish: 'pearl' }, { link: { type: 'screen', target: ids[2] } });
          b.add('input-search', 20, 122, 350, 50, { fill: '@secondary', radius: 27 });
          b.add('carousel', 20, 191, 350, 181, { text: ['מציאות השבוע', 'عروض الأسبوع'], imageId: 'art:shop-banner', radius: 25, shadow: 2 }, { link: { type: 'screen', target: ids[1] } });
          b.add('nav-categories', 0, 386, 390, 90, {});
          b.add('text-subtitle', 25, 491, 340, 34, { text: ['קונים חכם', 'تسوّق بذكاء'], fontSize: 24 });
          b.add('card-product', 25, 536, 164, 206, { imageId: 'art:shop-headphones', text: ['אוזניות אלחוטיות', 'سماعات لاسلكية'], text2: ['ביטול רעשים', 'عزل الضوضاء'], text3: ['₪89', '₪89'], finish: 'pearl' }, { link: { type: 'screen', target: ids[1] } });
          b.add('card-product', 201, 536, 164, 206, { imageId: 'art:shop-charger', text: ['מטען מהיר', 'شاحن سريع'], text2: ['טעינה ב-30 דקות', 'شحن خلال 30 دقيقة'], text3: ['₪49', '₪49'], finish: 'pearl' }, { link: { type: 'screen', target: ids[1] } });
          bottom(b, [ids[0], ids[1], ids[2], ids[4]], 0, ['home|בית\nsearch|חיפוש\ncart|עגלה\npackage|הזמנות', 'home|الرئيسية\nsearch|بحث\ncart|السلة\npackage|طلباتي']);
        } },
        { name: ['מוצר', 'المنتج'], draw(b, ids) {
          b.add('img-banner-wide', 0, 0, 390, 300, { radius: 0, imageId: 'art:shop-banner' });
          b.add('btn-icon-circle', 20, 54, 46, 46, { icon: 'arrow-right' }, { link: { type: 'screen', target: ids[0] } });
          b.add('text-title', 165, 316, 200, 44, { text: ['אוזניות אלחוטיות', 'سماعات لاسلكية'], fontSize: 22 });
          b.add('shop-price-tag', 25, 312, 130, 56, { text: ['₪89', '₪89'], text2: ['₪119', '₪119'], fontSize: 20 });
          b.add('input-rating', 25, 364, 200, 36, { value: 4 });
          b.add('shop-color-picker', 25, 410, 340, 78, {});
          b.add('shop-size-picker', 25, 500, 340, 78, {});
          b.add('shop-deal-timer', 25, 592, 340, 92, {});
          b.add('btn-filled', 25, 720, 340, 56, { text: ['הוספה לעגלה', 'أضف إلى السلة'], icon: 'cart' }, next);
        } },
        { name: ['עגלה', 'السلة'], draw(b, ids) {
          top(b, ['העגלה שלי', 'سلتي'], ids[1]);
          b.add('nav-steps', 25, 108, 340, 74, { value: 1 });
          b.add('shop-cart-item', 25, 196, 340, 104, { imageId: 'art:shop-headphones', text: ['אוזניות אלחוטיות', 'سماعات لاسلكية'], text2: ['שחור', 'أسود'], text3: ['₪89', '₪89'] });
          b.add('shop-cart-item', 25, 312, 340, 104, { imageId: 'art:shop-charger', text: ['מטען מהיר', 'شاحن سريع'], text3: ['₪49', '₪49'] });
          b.add('shop-coupon', 25, 428, 340, 52, {});
          b.add('shop-cart-summary', 25, 492, 340, 220, { items: ['סכום ביניים|₪138\nמשלוח|₪15\nהנחה|-₪20', 'المجموع الفرعي|₪138\nالتوصيل|₪15\nالخصم|-₪20'], text2: ['₪133', '₪133'] });
          b.add('btn-filled', 25, 730, 340, 54, { text: ['לתשלום', 'إلى الدفع'] }, next);
        } },
        { name: ['תשלום', 'الدفع'], draw(b, ids) {
          top(b, ['תשלום', 'الدفع'], ids[2]);
          b.add('nav-steps', 25, 108, 340, 74, { value: 3 });
          b.add('card-payment', 30, 196, 330, 190, {});
          b.add('input-labeled', 25, 402, 340, 86, { text: ['שם בעל הכרטיס', 'اسم صاحب البطاقة'], text2: ['שם מלא', 'الاسم الكامل'] });
          b.add('input-switch-row', 25, 500, 340, 64, { text: ['שמירת כרטיס', 'حفظ البطاقة'], text2: ['לקניות הבאות', 'للمشتريات القادمة'], value: 1 });
          b.add('btn-filled', 25, 700, 340, 56, { text: ['אישור ותשלום ₪133', 'تأكيد ودفع ₪133'], icon: 'lock' }, next);
        } },
        { name: ['מעקב הזמנה', 'تتبع الطلب'], draw(b, ids) {
          top(b, ['ההזמנה שלי', 'طلبي'], null);
          b.add('icon-badge', 163, 124, 64, 64, { icon: 'check' });
          b.add('text-title', 25, 200, 340, 44, { text: ['ההזמנה התקבלה!', 'تم استلام الطلب!'], align: 'center' });
          b.add('shop-order-status', 25, 262, 340, 110, {});
          b.add('transit-route', 25, 392, 340, 120, {});
          b.add('card-service', 25, 530, 340, 100, {});
          b.add('btn-outline', 25, 670, 340, 50, { text: ['חזרה לחנות', 'العودة إلى المتجر'] }, { link: { type: 'start' } });
        } },
      ],
    },
    {
      id: 'safeway', title: ["דרך בטוחה","طريق آمن"], color: '#1565c0', tag: { he: 'בטיחות', ar: 'أمان' },
      logo: { shape: 'shield', bg: '#1565c0', bg2: '#42a5f5', layers: [{ id: 'map-pin', fill: 'tone', x: 50, y: 50, size: 50, rot: 0, color: '#ffffff' }] },
      palette: { primary: '#1565c0', secondary: '#e3f0ff', text: '#10243b', bg: '#fbfdff', button: '#d32f2f' },
      brand: { name: ["דרך בטוחה","طريق آمن"], slogan: ['בדרך הביתה, תמיד בטוחים', 'في طريق العودة، آمنون دائماً'], audience: ['בני נוער שחוזרים לבד מבית הספר או מחוגים, והוריהם', 'مراهقون يعودون وحدهم من المدرسة أو النشاطات وأهاليهم'] },
      product: {
        need: ['נערים חוזרים לבד בשעות שונות ורוצים להרגיש בטוחים ולדעת למי לפנות', 'مراهقون يعودون وحدهم في أوقات مختلفة ويريدون الشعور بالأمان ومعرفة من يتصلون به'],
        goal: ['לתת כלים מהירים: כפתור מצוקה, דיווח על מפגע, אנשי קשר וחישוב מסלול בטוח', 'توفير أدوات سريعة: زر استغاثة، إبلاغ عن خطر، جهات اتصال ومسار آمن'],
        actions: [['ללחוץ על כפתור מצוקה', 'الضغط على زر الاستغاثة'], ['לדווח על מפגע', 'الإبلاغ عن خطر'], ['לעבור על רשימת בדיקה', 'مراجعة قائمة تحقق'], ['לעדכן אנשי קשר', 'تحديث جهات الاتصال'], ['לתכנן מסלול', 'تخطيط مسار']],
        journey: [['מסך בית', 'الرئيسية'], ['דיווח', 'إبلاغ'], ['רשימת בדיקה', 'قائمة تحقق'], ['אנשי קשר', 'جهات الاتصال'], ['מסלול בטוח', 'مسار آمن']],
      },
      screens: [
        { name: ['בית', 'الرئيسية'], draw(b, ids) {
          b.add('brand-lockup', 23, 55, 344, 57, { fontSize: 27 });
          b.add('safety-alert', 24, 135, 342, 109, {}, { link: { type: 'screen', target: ids[1] } });
          b.add('img-frame', 24, 261, 342, 207, { imageId: 'art:safe-hero', radius: 27, shadow: 2 }, { link: { type: 'screen', target: ids[4] } });
          b.add('safety-sos', 255, 416, 102, 102, {}, { link: { type: 'screen', target: ids[3] } });
          b.add('text-subtitle', 24, 486, 219, 37, { text: ['להגיע בבטחה', 'الوصول بأمان'], fontSize: 22 });
          b.add('safety-risk', 25, 539, 340, 85, { finish: 'pearl' });
          b.add('btn-outline', 25, 650, 166, 60, { text: ['דיווח על מפגע', 'الإبلاغ عن خطر'], icon: 'flag', radius: 17, finish: 'pearl' }, { link: { type: 'screen', target: ids[1] } });
          b.add('btn-filled', 200, 650, 165, 60, { text: ['מסלול בטוח', 'مسار آمن'], icon: 'map', radius: 17, finish: 'glass' }, { link: { type: 'screen', target: ids[4] } });
          bottom(b, [ids[0], ids[1], ids[2], ids[3]], 0, ['home|בית\nflag|דיווח\ncheck|בדיקה\nusers|קשר', 'home|الرئيسية\nflag|إبلاغ\ncheck|تحقق\nusers|اتصال']);
        } },
        { name: ['דיווח', 'إبلاغ'], draw(b, ids) {
          top(b, ['דיווח על מפגע', 'إبلاغ عن خطر'], ids[0]);
          b.add('safety-report', 25, 116, 340, 230, {});
          b.add('input-textarea', 25, 362, 340, 120, { text: ['תארו מה קרה', 'صف ما حدث'] });
          b.add('btn-upload', 25, 498, 340, 96, {});
          b.add('img-frame', 25, 606, 340, 96, { imageId: 'art:safe-badge' });
          b.add('btn-filled', 25, 716, 340, 54, { text: ['שליחת דיווח', 'إرسال البلاغ'], icon: 'send' }, next);
        } },
        { name: ['רשימת בדיקה', 'قائمة تحقق'], draw(b, ids) {
          top(b, ['לפני שיוצאים', 'قبل الخروج'], ids[1]);
          b.add('safety-checklist', 25, 116, 340, 190, {});
          b.add('data-progress-bar', 25, 322, 340, 52, { text: ['מוכנים ליציאה', 'جاهز للخروج'], value: 50 });
          b.add('msg-info', 25, 392, 340, 64, { text: ['שתפו את המיקום שלכם עם איש קשר', 'شارك موقعك مع جهة اتصال'] });
          b.add('btn-filled', 25, 480, 340, 54, { text: ['לאנשי הקשר שלי', 'إلى جهات اتصالي'] }, next);
          b.add('img-frame', 25, 556, 340, 190, { imageId: 'art:safe-hero' });
          bottom(b, [ids[0], ids[1], ids[2], ids[3]], 2, ['home|בית\nflag|דיווח\ncheck|בדיקה\nusers|קשר', 'home|الرئيسية\nflag|إبلاغ\ncheck|تحقق\nusers|اتصال']);
        } },
        { name: ['אנשי קשר', 'جهات الاتصال'], draw(b, ids) {
          top(b, ['אנשי הקשר שלי', 'جهات اتصالي'], ids[2]);
          b.add('safety-contact', 25, 116, 340, 84, {});
          b.add('safety-contact', 25, 212, 340, 84, { text: ['אבא', 'أبي'] });
          b.add('safety-contact', 25, 308, 340, 84, { text: ['חברה קרובה', 'صديقة مقرّبة'] });
          b.add('btn-outline', 25, 412, 340, 50, { text: ['הוספת איש קשר', 'إضافة جهة اتصال'], icon: 'plus' });
          b.add('img-round', 135, 490, 120, 120, { imageId: 'art:safe-badge' });
          b.add('btn-filled', 25, 660, 340, 54, { text: ['למסלול בטוח', 'إلى المسار الآمن'] }, next);
        } },
        { name: ['מסלול בטוח', 'مسار آمن'], draw(b, ids) {
          top(b, ['מסלול בטוח הביתה', 'مسار آمن إلى البيت'], ids[3]);
          b.add('transit-map', 25, 116, 340, 260, {});
          b.add('transit-route', 25, 392, 340, 120, {});
          b.add('safety-risk', 35, 528, 320, 92, {});
          b.add('btn-filled', 25, 650, 340, 54, { text: ['התחלת הליכה', 'ابدأ المشي'], icon: 'steps' });
          b.add('btn-text', 25, 716, 340, 40, { text: ['חזרה למסך הבית', 'العودة إلى الرئيسية'] }, { link: { type: 'start' } });
        } },
      ],
    },
    {
      id: 'petcare', title: ["חיית המחמד שלי","حيواني الأليف"], color: '#2e7d32', tag: { he: 'חיות מחמד', ar: 'حيوانات أليفة' },
      logo: { shape: 'blob', bg: '#2e7d32', bg2: '#66bb6a', layers: [{ id: 'paw', fill: 'solid', x: 50, y: 52, size: 48, rot: 0, color: '#ffffff' }, { id: 'heart', fill: 'solid', x: 74, y: 26, size: 22, rot: 14, color: '#ffcdd2' }] },
      palette: { primary: '#2e7d32', secondary: '#e6f4d7', text: '#1f3320', bg: '#fcfff8', button: '#2e7d32' },
      brand: { name: ["חיית המחמד שלי","حيواني الأليف"], slogan: ['הכול על חיית המחמד שלכם במקום אחד', 'كل شيء عن حيوانك الأليف في مكان واحد'], audience: ['ילדים ומשפחות עם חיית מחמד', 'أطفال وعائلات لديهم حيوان أليف'] },
      product: {
        need: ['קל לשכוח מועדי האכלה, חיסונים וביקורים אצל הווטרינר', 'من السهل نسيان مواعيد الإطعام والتطعيمات وزيارات الطبيب البيطري'],
        goal: ['לעזור לטפל בחיית המחמד: תזכורות, מעקב בריאות ואימוץ', 'مساعدة في رعاية الحيوان: تذكيرات ومتابعة الصحة والتبنّي'],
        actions: [['לראות פרופיל חיה', 'عرض ملف الحيوان'], ['לתזמן האכלה', 'جدولة الإطعام'], ['לעקוב אחרי חיסונים', 'متابعة التطعيمات'], ['לקבוע תור לווטרינר', 'حجز موعد عند الطبيب البيطري'], ['לאמץ חיה', 'تبنّي حيوان']],
        journey: [['פרופיל', 'الملف'], ['האכלה', 'الإطعام'], ['חיסונים', 'التطعيمات'], ['תור לווטרינר', 'موعد الطبيب'], ['אימוץ', 'التبنّي']],
      },
      screens: [
        { name: ['הפרופיל של לולו', 'ملف لولو'], draw(b, ids) {
          b.add('brand-lockup', 23, 56, 342, 55, { fontSize: 24 });
          b.add('shape-rect', 18, 133, 354, 285, { fill: '@secondary', radius: 32, finish: 'pearl' });
          b.add('pet-card', 33, 149, 165, 244, { imageId: 'art:pet-dog', finish: 'pearl' });
          b.add('icon-plain', 259, 158, 64, 64, { icon: 'paw' });
          b.add('text-title', 207, 234, 145, 47, { text: ['היי לולו!', 'أهلاً لولو!'], fontSize: 27, align: 'center' });
          b.add('text-paragraph', 212, 292, 140, 63, { text: ['כל הטיפול במקום אחד', 'كل العناية في مكان واحد'], fontSize: 17, align: 'center' });
          b.add('pet-type', 25, 438, 340, 105, {});
          b.add('pet-health', 25, 558, 340, 111, { finish: 'pearl' });
          b.add('btn-filled', 25, 696, 340, 51, { text: ['לתזמון האכלה', 'إلى جدولة الإطعام'], icon: 'utensils', radius: 22, finish: 'glass' }, next);
          bottom(b, [ids[0], ids[1], ids[2], ids[3]], 0, ['paw|פרופיל\nutensils|האכלה\nshield|חיסונים\ncalendar|תור', 'paw|الملف\nutensils|الإطعام\nshield|التطعيمات\ncalendar|موعد']);
        } },
        { name: ['האכלה', 'الإطعام'], draw(b, ids) {
          top(b, ['לוח האכלה', 'جدول الإطعام'], ids[0]);
          b.add('pet-feeding', 25, 116, 340, 190, {});
          b.add('input-stepper', 25, 322, 130, 44, {});
          b.add('input-switch-row', 25, 382, 340, 64, { text: ['תזכורת האכלה', 'تذكير بالإطعام'], text2: ['התראה לפני כל ארוחה', 'تنبيه قبل كل وجبة'], value: 1 });
          b.add('card-info', 25, 462, 340, 96, { text: ['טיפ', 'نصيحة'], text2: ['מים טריים צריכים להיות זמינים כל היום', 'يجب توفر الماء العذب طوال اليوم'] });
          b.add('btn-filled', 25, 600, 340, 52, { text: ['לחיסונים', 'إلى التطعيمات'] }, next);
          bottom(b, [ids[0], ids[1], ids[2], ids[3]], 1, ['paw|פרופיל\nutensils|האכלה\nshield|חיסונים\ncalendar|תור', 'paw|الملف\nutensils|الإطعام\nshield|التطعيمات\ncalendar|موعد']);
        } },
        { name: ['חיסונים', 'التطعيمات'], draw(b, ids) {
          top(b, ['פנקס חיסונים', 'سجل التطعيمات'], ids[1]);
          b.add('pet-vaccine', 25, 116, 340, 96, {});
          b.add('pet-vaccine', 25, 224, 340, 96, { text: ['כלבת', 'داء الكلب'], text2: ['הבא: אפריל', 'التالي: نيسان'] });
          b.add('data-timeline', 25, 336, 340, 210, {});
          b.add('btn-filled', 25, 580, 340, 52, { text: ['לקבוע תור לווטרינר', 'حجز موعد عند الطبيب'], icon: 'calendar' }, next);
          bottom(b, [ids[0], ids[1], ids[2], ids[3]], 2, ['paw|פרופיל\nutensils|האכלה\nshield|חיסונים\ncalendar|תור', 'paw|الملف\nutensils|الإطعام\nshield|التطعيمات\ncalendar|موعد']);
        } },
        { name: ['תור לווטרינר', 'موعد الطبيب'], draw(b, ids) {
          top(b, ['קביעת תור', 'حجز موعد'], ids[2]);
          b.add('input-calendar', 35, 116, 320, 300, {});
          b.add('input-dropdown', 25, 432, 340, 50, { text: ['בחרו שעה', 'اختر الساعة'] });
          b.add('card-contact', 25, 498, 340, 120, {});
          b.add('btn-filled', 25, 650, 340, 54, { text: ['אישור התור', 'تأكيد الموعد'] }, next);
          bottom(b, [ids[0], ids[1], ids[2], ids[3]], 3, ['paw|פרופיל\nutensils|האכלה\nshield|חיסונים\ncalendar|תור', 'paw|الملف\nutensils|الإطعام\nshield|التطعيمات\ncalendar|موعد']);
        } },
        { name: ['אימוץ', 'التبنّي'], draw(b, ids) {
          top(b, ['מחפשים חבר חדש?', 'تبحث عن صديق جديد؟'], ids[3]);
          b.add('pet-adopt', 25, 116, 340, 140, { imageId: 'art:pet-dog' });
          b.add('pet-adopt', 25, 268, 340, 140, { imageId: 'art:pet-cat', text: ['מיצי, חתולה בת שנה', 'ميتسي، قطة بعمر سنة'] });
          b.add('img-avatars', 105, 424, 180, 48, {});
          b.add('text-caption', 25, 478, 340, 24, { text: ['עוד 120 משפחות אימצו החודש', 'تبنّت 120 عائلة هذا الشهر'], align: 'center' });
          b.add('btn-outline', 25, 540, 340, 50, { text: ['חזרה לפרופיל', 'العودة إلى الملف'] }, { link: { type: 'start' } });
          b.add('img-frame', 25, 610, 340, 150, { imageId: 'art:pet-hero' });
        } },
      ],
    },
  ];

  /* original artwork (examples/art.js): a logo per product + illustrations. Elements reference an illustration as
     imageId "art:<key>"; each one becomes a normal project asset (sanitised SVG), so students can swap or reuse it. */
  function applyArt(p, id) {
    const A = ADS.exampleArt || { image: () => null };
    const d = defs.find((x) => x.id === id);
    if (d && d.logo && ADS.logo) {                 // built with the logo editor: the same spec can be reopened and edited by students
      const spec = ADS.logo.cleanSpec(d.logo), clean = spec && U.sanitizeSVG(ADS.logo.render(spec));
      if (clean) { p.brand.logo = { kind: 'svg', svg: clean }; p.brand.logoSpec = spec; }
    }
    const made = {};
    p.screens.forEach((s) => s.elements.forEach((el) => {
      const ref = el.props.imageId; if (typeof ref !== 'string' || ref.indexOf('art:') !== 0) return;
      const key = ref.slice(4);
      if (!made[key]) {
        const svg = U.sanitizeSVG(A.image(key) || '');
        if (!svg) { delete el.props.imageId; return; }
        const aid = U.uid('img_');
        p.assets[aid] = { id: aid, name: key + '.svg', mime: 'image/svg+xml', w: 0, h: 0, data: U.svgToDataURL(svg) };
        made[key] = aid;
      }
      el.props.imageId = made[key];
    }));
  }

  const pick = (v, lang) => (Array.isArray(v) ? (lang === 'ar' ? v[1] : v[0]) : v);

  ADS.examples = {
    logoSVG: (id) => { const d = defs.find((x) => x.id === id); const sp = d && d.logo && ADS.logo && ADS.logo.cleanSpec(d.logo); return sp ? ADS.logo.render(sp) : null; },
    list: defs.map((d) => ({ id: d.id, title: pick(d.title, 'he'), localizedTitle: {he:d.title[0],ar:d.title[1]}, color: d.color, tag: d.tag, product: { need: { he: d.product.need[0], ar: d.product.need[1] }, audience: { he: d.brand.audience[0], ar: d.brand.audience[1] } } })),
    /* build(id, lang) → a complete, validated project */
    build(id, lang) {
      lang = lang === 'ar' ? 'ar' : 'he';
      const d = defs.find((x) => x.id === id);
      if (!d) throw new Error('unknown example ' + id);
      const p = ADS.store.newProject({ lang, name: L(d.title) });
      const L = (v) => pick(v, lang);
      Object.assign(p.brand, { name: L(d.brand.name), slogan: L(d.brand.slogan), audience: L(d.brand.audience), purpose: L(d.product.goal) });
      Object.assign(p.brand.palette, d.palette);
      p.meta.template = d.id;
      p.meta.product = { need: L(d.product.need), audience: L(d.brand.audience), goal: L(d.product.goal), actions: d.product.actions.map(L), journey: d.product.journey.map(L) };
      p.screens = d.screens.map((s) => ({ id: U.uid('scr_'), name: L(s.name), bg: '@bg', finish: 'pearl', elements: [], groups: {} }));
      p.startScreenId = p.screens[0].id;
      const ids = p.screens.map((s) => s.id);
      d.screens.forEach((s, i) => { const b = ADS.build(p); b.project = p; s.draw(b, ids, i); p.screens[i].elements = b.els; });
      applyArt(p, d.id);
      return p;
    },
  };
})();
