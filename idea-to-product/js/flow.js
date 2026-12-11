/* Approved learning sequence. Persistent v1 IDs stay stable for existing saved work and studio links. */
(function () {
  'use strict';
  const L = window.L2P, S = L.s;
  const order = Object.freeze([0,1,3,4,5,2,6,7,8]);
  const index = i => order.indexOf(Number(i));
  const prev = i => order[Math.max(0,index(i)-1)];
  const next = i => order[(index(i)+1)%order.length];
  L.stageOrder = order; L.stageNumber = index; L.previousStage = prev; L.nextStage = next;
  const labels = {
    1: ['מעבדת הרעיונות','مختبر الأفكار','מזהים צורך, מכירים את המשתמשים ובוחרים רעיון.','نحدد الحاجة ونتعرف على المستخدمين ونختار فكرة.'],
    3: ['סטודיו למיתוג ועיצוב','استوديو الهوية والتصميم','מעניקים למוצר שם, סגנון, צבעים ולוגו.','نمنح المنتج اسمًا وأسلوبًا وألوانًا وشعارًا.'],
    4: ['מעבדת פיתוח מוצרים','مختبر تطوير المنتجات','מגדירים יכולות, מבנה ומסע משתמש.','نحدد القدرات والبنية ورحلة المستخدم.'],
    5: ['מעבדת יצירה ב-AI','مختبر الإبداع بالذكاء الاصطناعي','יוצרים הדמיה ובודקים התאמה לתכנון.','ننشئ تصورًا ونفحص مطابقته للتخطيط.'],
    2: ['סטודיו להפקת פוסטר חקר','استوديو إنتاج ملصق البحث','מארגנים את התוצרים בפוסטר אחד.','ننظم النواتج في ملصق واحد.'],
    6: ['סטודיו לפיתוח הפיץ׳','استوديو إعداد العرض المقنع','בונים סיפור קצר ומשכנע ומחלקים תפקידים.','نبني قصة قصيرة ومقنعة ونوزع الأدوار.'],
    7: ['סטודיו לפרזנטציה','استوديو العرض','מתרגלים עמידה מול קהל ומשפרים את ההצגה.','نتدرب على الوقوف أمام الجمهور ونحسّن العرض.'],
    8: ['גלריית החדשנות','معرض الابتكار','כל התוצרים במקום אחד.','جميع النواتج في مكان واحد.']
  };
  phases[0].steps=[1]; phases[0].start=1;
  phases[1].steps=[3,4]; phases[1].start=3;
  phases[2].steps=[5,2]; phases[2].start=5;
  phases[2].name='הדמיה ופוסטר חקר'; phases[2].desc='יוצרים הדמיה ומפיקים פוסטר';
  steps[2].phase=2; steps[2].desc='מפיקים פוסטר לאחר האפיון וההדמיה.';
  const colors=['#176B85','#365A78','#168D91','#234B6D'];
  phases.forEach((p,i)=>{p.color=colors[i];p.bg='#F5F3EF';});
  L.addAr([['הדמיה ופוסטר חקר','التصور وملصق البحث'],['יוצרים הדמיה ומפיקים פוסטר','ننشئ تصورًا وننتج ملصقًا'],['מפיקים פוסטר לאחר האפיון וההדמיה.','ننتج ملصقًا بعد التوصيف والتصور.']]);
  window.header = function(i) {
    const x=labels[i], s=steps[i], p=phases[s.phase];
    return '<header class="stephead"><div class="eyebrow">'+ic(p.icon)+' '+esc(s.name)+'<span class="count">'+S('שלב','مرحلة')+' '+String(index(i)).padStart(2,'0')+' / 08</span></div><h1>'+S(x[0],x[1])+'</h1><p>'+S(x[2],x[3])+'</p></header>';
  };
  window.footer = function(i) {
    return '<div class="task-footer"><button class="btn" data-go="'+prev(i)+'">'+ic('arrow')+' '+S('חזרה','رجوع')+'</button><span class="completion" id="completion"></span><button class="btn primary" data-go="'+next(i)+'">'+(i===7?S('לסיכום ולתוצרים','إلى الملخص والنواتج'):S('לשלב הבא','إلى المرحلة التالية'))+' '+ic('left')+'</button></div>';
  };
  window.firstIncomplete=()=>order.slice(1,8).find(i=>!complete(i))||8;
  const oldSidebar = window.sidebar;
  window.sidebar = function() {
    oldSidebar();
    const sel=document.getElementById('mobileNav');
    if(sel) {
      sel.innerHTML=order.map(i=>'<option value="'+i+'" '+(state.step===i?'selected':'')+'>'+(i>0?String(index(i)).padStart(2,'0')+' · ':'')+esc(steps[i].name)+'</option>').join('');
    }
  };
  const oldProgress=window.updateProgress;
  window.updateProgress=function() {
    oldProgress.apply(this,arguments);
    for (const i of order.slice(1,8)) {
      const b=document.getElementById('nav'+i), num=b&&b.querySelector('.num');
      if(num&&!complete(i))num.textContent=String(index(i)).padStart(2,'0');
    }
  };
  const oldRender=window.render;
  window.render=function() {
    oldRender.apply(this,arguments);
    const nav=document.querySelector('.quick-nav');
    if(nav) {
      const buttons=nav.querySelectorAll('[data-go]');
      if(buttons.length===2){buttons[0].dataset.go=String(prev(state.step));buttons[1].dataset.go=String(next(state.step));}
    }
  };
  const oldReport=window.reportSections;
  window.reportSections=function(){const sections=oldReport();return sections.slice().sort((a,b)=>index(a.go)-index(b.go));};
})();
