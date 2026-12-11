/* summary.js — milestones in the progress meter, a short confirmation when a step is completed for the first time, and a
   visual display of the outputs the group collected, shown above the page's own summary and report. */
(function () {
  'use strict';
  const L = window.L2P;

  // One progress meter from the main page; no duplicate phase/task meters.
  const Ls = L.s || ((he)=>he);
  const S=(he,ar)=>L.s(he,ar), label=(he,ar)=>esc(S(he,ar));
  const button=(icon,t,attrs)=>'<button class="btn small" '+attrs+'>'+ic(icon)+' '+esc(t)+'</button>';
  function tile(title,step,ok,body,actions=''){
    return '<article class="l-out '+(ok?'ok':'')+'"><header><b>'+ic(ok?'check':'info')+' '+esc(title)+'</b><span class="l-out-status">'+(ok?S('מוכן','جاهز'):S('להשלמה','للإكمال'))+'</span></header><div class="l-out-b">'+body+'</div><footer class="actions">'+actions+button('pencil',ok?S('עריכה','تحرير'):S('להשלמה','للإكمال'),'data-go="'+step+'"')+'</footer></article>';
  }
  function outputs(){
    const p=progress(), j=state.journey.filter(x=>(x.title||'').trim()), pt=L.learn().pitch;
    const image=state.image?'<img class="l-out-img" src="'+state.image+'" alt="'+label('הדמיית המוצר','تصور المنتج')+'">':L.empty('image',S('טרם הועלתה הדמיה','لم يُرفع تصور بعد'));
    const title=val('name')||S('המיזם שלנו','مشروعنا'), completeAll=p.n===7;
    const hero='<section class="l-gallery-hero"><div class="l-gallery-info"><span class="l-gallery-kicker">'+S('08 · גלריית החדשנות','08 · معرض الابتكار')+'</span><div class="l-gallery-brand">'+(state.logo.enabled?logoImg():'')+'<div><h1>'+esc(title)+'</h1><p>'+esc(val('slogan'))+'</p></div></div><p>'+esc(val('idea'))+'</p><p>'+esc(val('team'))+' '+esc(val('members'))+'</p><div class="l-gallery-ready">'+ic(completeAll?'check':'info')+' '+(completeAll?S('המיזם הושלם','اكتمل المشروع'):S('מיזם בתהליך','المشروع قيد العمل'))+' · '+p.n+'/7</div></div><div class="l-gallery-main-image">'+image+'</div></section>';
    const cards=[
      tile(S('זהות המותג','هوية العلامة'),3,complete(3),L.productCard?L.productCard():''),
      tile(S('פוסטר חקר','ملصق البحث'),2,complete(2),'<div class="l-poster-thumb">'+posterMarkup()+'</div>',button('screen',S('צפייה מלאה','عرض كامل'),'data-l="pst:full"')+button('download',S('הורדה','تنزيل'),'data-action="poster-export"')),
      tile(S('הדמיית המוצר','تصور المنتج'),5,complete(5),image,state.image?button('download',S('הורדת תמונה','تنزيل الصورة'),'data-l="out:image"'):''),
      tile(S('מסע המשתמש','رحلة المستخدم'),4,complete(4),j.length?'<ol class="l-path">'+j.map(x=>'<li><span class="l-path-dot">'+ic(x.icon||'hand')+'</span><b>'+esc(x.title)+'</b></li>').join('')+'</ol>':L.empty('route',S('עדיין לא תוכנן מסע','لم تُخطط رحلة بعد'))),
      tile(S('הפיץ׳ שלנו','عرضنا المقنع'),6,complete(6),'<p>'+esc(val('pitch_open')||'')+'</p><p>'+esc(estimate())+'</p>',button('screen',S('מצב הצגה','وضع العرض'),'data-l="pt:present"')+button('copy',S('העתקה','نسخ'),'data-action="copy-pitch"')),
      tile(S('סיכום התרגול','ملخص التدريب'),7,complete(7),'<p>'+model.filter((_,i)=>state.checks['model'+i]).length+'/6 '+S('מרכיבים תורגלו','عناصر تم التدرب عليها')+'</p>'+(pt.lastTime?'<p>'+Math.floor(pt.lastTime/60)+':'+String(pt.lastTime%60).padStart(2,'0')+' '+S('משך תרגול','مدة التدريب')+'</p>':'')+'<p>'+esc(val('rehearse_good'))+'</p><p>'+esc(val('rehearse_improve'))+'</p>')
    ];
    const studio=L.learn().studio;
    if(L.isDigital()&&studio&&studio.overview) cards.push(tile(S('עיצוב מסכים','تصميم الشاشات'),4,true,'<img class="l-out-img" src="'+studio.overview+'" alt="'+label('עיצוב מסכים','تصميم الشاشات')+'">'));
    const actions='<section class="card l-gallery-actions"><h2>'+S('הצגת התוצרים והפקתם','عرض النواتج وإنتاجها')+'</h2><div class="actions">'+button('download',S('תיק המיזם','ملف المشروع'),'data-action="report-export"')+button('poster',S('פוסטר חקר','ملصق البحث'),'data-action="poster-export"')+(state.image?button('image',S('הדמיית המוצר','تصور المنتج'),'data-l="out:image"'):'')+button('screen',S('מצב הצגה','وضع العرض'),'data-l="pt:present"')+button('print',S('הדפסה / PDF','طباعة / PDF'),'data-action="print"')+button('folder',S('גיבוי העבודה','نسخة احتياطية'),'data-action="backup"')+'</div></section>';
    return hero+'<div class="l-out-grid">'+cards.join('')+'</div>'+actions+(completeAll?'<section class="l-gallery-celebrate"><h2>'+S('מרעיון למוצר!','من فكرة إلى منتج!')+'</h2><p>'+S('כל רעיון קטן יכול להפוך לחדשנות גדולה.','كل فكرة صغيرة يمكن أن تتحول إلى ابتكار كبير.')+'</p><p>'+S('סקרנות, יצירתיות ותעוזה הן המפתח להפיכת אתגרים להזדמנויות, רעיונות לפתרונות ודמיון למציאות.','الفضول والإبداع والجرأة هي مفاتيح تحويل التحديات إلى فرص، والأفكار إلى حلول، والخيال إلى واقع.')+'</p></section>':'')+'<div class="task-footer"><button class="btn" data-go="7">'+S('חזרה לתרגול','العودة إلى التدريب')+'</button><button class="btn primary" data-go="0">'+S('לדף הפתיחה','إلى صفحة البداية')+'</button></div>';
  }
  L.on('out:image',()=>{if(!state.image)return;const a=document.createElement('a');a.href=state.image;a.download=fileName()+'-image.'+(state.image.startsWith('data:image/jpeg')?'jpg':state.image.startsWith('data:image/webp')?'webp':'png');a.click();});
  // The public report and printed/exported documents must not expose the hidden AI instructions.
  const section=(title,go,body)=>({title,go,body});
  const line=(title,value)=>value?'<div class="l-report-value"><b>'+esc(title)+'</b><p>'+esc(value)+'</p></div>':'';
  window.reportSections=function(){
    const R=(he,ar)=>S(he,ar), pt=L.learn().pitch;
    return [
      section(R('החקר והרעיון','البحث والفكرة'),1,line(R('הבעיה','المشكلة'),val('r_problem'))+line(R('קהל היעד','الجمهور المستهدف'),val('r_audience'))+line(R('חקר השוק','بحث السوق'),val('r_existing'))+line(R('הרעיון','الفكرة'),val('idea'))+line(R('סוג המוצר','نوع المنتج'),val('kind'))),
      section(R('זהות המותג','هوية العلامة'),3,identityPreview()),
      section(R('אפיון ומסע המשתמש','التوصيف ورحلة المستخدم'),4,line(R('פעולות מרכזיות','الوظائف الرئيسية'),val('features'))+line(R('ערך וחדשנות','القيمة والابتكار'),val('unique'))+line(R('מבנה המוצר','بنية المنتج'),val('appearance'))+line(R('מסע המשתמש','رحلة المستخدم'),journeyText())+(L.isDigital()?studioGallery():'')),
      section(R('הדמיה ומשוב','التصور والملاحظات'),5,(state.image?'<img class="uploaded-image" src="'+state.image+'" alt="'+label('הדמיית המוצר','تصور المنتج')+'">':'')+line(R('בדיקת התאמה','فحص المطابقة'),val('p_feedback'))),
      section(R('פוסטר החקר','ملصق البحث'),2,posterMarkup()),
      section(R('הפיץ׳ הקבוצתי','العرض الجماعي المقنع'),6,'<div class="script">'+pitchScript()+'</div>'),
      section(R('סיכום התרגול','ملخص التدريب'),7,line(R('נקודות חוזקה','نقاط القوة'),val('rehearse_good'))+line(R('נושאים לשיפור','مواضيع للتحسين'),val('rehearse_improve'))+line(R('הערה','ملاحظة'),val('reh_note'))+(pt.lastTime?line(R('משך תרגול','مدة التدريب'),Math.floor(pt.lastTime/60)+':'+String(pt.lastTime%60).padStart(2,'0')):''))
    ];
  };
  L.pages = L.pages || {};
  L.pages.summary = outputs;
})();
