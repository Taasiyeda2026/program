/* e2e-guide.js — bilingual content, correct spotlight targets and readable responsive layout. */
'use strict';
module.exports = function (T) {
  const { test, newPage, open, eq, ok } = T;
  async function waitForTyping(panel) {
    await panel.evaluate(el=>new Promise(resolve=>{
      if(el.dataset.typing!=='true')return resolve();
      const observer=new MutationObserver(()=>{
        if(el.dataset.typing!=='true'){observer.disconnect();resolve();}
      });
      observer.observe(el,{attributes:true,attributeFilter:['data-typing']});
    }));
  }
  async function checkLayout(page, panel, step, language) {
    const panelBox=await panel.boundingBox(),body=panel.locator('.guide-body'),nav=panel.locator('.guide-nav');
    const bodyBox=await body.boundingBox(),navBox=await nav.boundingBox();
    const viewportWidth=await page.evaluate(()=>innerWidth);
    ok(panelBox&&panelBox.width>250&&panelBox.height>180,language+' step '+step+': guide panel has usable size');
    ok(panelBox.x>=-1&&panelBox.x+panelBox.width<=viewportWidth+1,language+' step '+step+': panel fits viewport width');
    ok(navBox&&navBox.y>=panelBox.y&&navBox.y+navBox.height<=panelBox.y+panelBox.height+1,language+' step '+step+': navigation stays inside panel');
    ok(bodyBox&&navBox.y>=bodyBox.y+bodyBox.height-1,language+' step '+step+': navigation is outside the scrolling text area');
    const dimensions=await panel.evaluate(el=>{
      const b=el.querySelector('.guide-body'),n=el.querySelector('.guide-nav');
      return {panelScrollWidth:el.scrollWidth,panelClientWidth:el.clientWidth,bodyScrollWidth:b.scrollWidth,bodyClientWidth:b.clientWidth,bodyOverflow:getComputedStyle(b).overflowY,navTop:n.getBoundingClientRect().top};
    });
    ok(dimensions.panelScrollWidth<=dimensions.panelClientWidth+1,language+' step '+step+': no horizontal panel overflow');
    ok(dimensions.bodyScrollWidth<=dimensions.bodyClientWidth+1,language+' step '+step+': no horizontal text overflow');
    eq(dimensions.bodyOverflow,'auto',language+' step '+step+': text area is scrollable');
    await body.evaluate(el=>{el.scrollTop=el.scrollHeight;});
    const atBottom=await panel.evaluate(el=>{
      const b=el.querySelector('.guide-body').getBoundingClientRect(),p=el.querySelector('.guide-copy p:last-child').getBoundingClientRect(),n=el.querySelector('.guide-nav').getBoundingClientRect();
      return {lastParagraphInside:p.top>=b.top-1&&p.bottom<=b.bottom+1,navTop:n.top,practiceSections:el.querySelectorAll('.guide-practice').length};
    });
    ok(atBottom.lastParagraphInside,language+' step '+step+': the final explanation paragraph is reachable by scrolling');
    eq(atBottom.practiceSections,0,language+' step '+step+': the try-now section is removed');
    ok(Math.abs(atBottom.navTop-dimensions.navTop)<1,language+' step '+step+': navigation stays fixed while text scrolls');
    await body.evaluate(el=>{el.scrollTop=0;});
    eq(await panel.locator('.guide-copy p').count()>0,true,language+' step '+step+': explanation is separated into readable paragraphs');
    eq(await page.locator('.guide-outline').count(),1,language+' step '+step+': one highlighted area is visible');
    ok((await page.locator('.guide-outline').getAttribute('data-label')||'').length>2,language+' step '+step+': highlighted area has a meaningful label');
  }
  return async function run() {
    await test('studio guide: all 19 Hebrew steps have accurate focus and readable layout',async errs=>{
      const p=await newPage({},errs);await p.emulateMedia({reducedMotion:'reduce'});await open(p);await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide');
      eq(await panel.count(),1,'guide opens');
      eq(await panel.locator('.guide-progress').getAttribute('aria-valuemax'),'19','19 Hebrew steps are shown');
      eq(await panel.locator('.guide-legend').count(),0,'guide does not explain its own overlay');
      const expected=[
        'סרגל הסטודיו העליון','ספריית העבודה','מסך האפליקציה בתוך משטח העבודה',
        'חלונית המאפיינים והשכבות','רצועת המסכים התחתונה','שורת כלי העבודה',
        'ארבע לשוניות הספרייה','אזור הרכיבים בספרייה','אזור הגרפיקה בספרייה',
        'לשוניות התבניות והדוגמאות','אזור התוכן בספרייה','מסך העבודה המרכזי',
        'חלונית המאפיינים','רשימת השכבות','רצועת המסכים בתחתית',
        'כלי המיתוג','מפת הקישורים בין המסכים','כפתור התצוגה המקדימה','תפריט הפרסום והקבצים'
      ];
      for(let i=0;i<19;i++){
        const n=i+1;
        eq(await panel.locator('.guide-count').textContent(),'שלב '+n+' מתוך 19','Hebrew step counter '+n);
        eq(await p.locator('.guide-outline').getAttribute('data-label'),expected[i],'Hebrew step '+n+' highlights the area described');
        const title=await panel.locator('h2').textContent(),copy=await panel.locator('.guide-copy').innerText();
        ok(title.length>3&&copy.length>100,'Hebrew step '+n+' has complete instructional content');
        ok(!/[A-Za-z]/.test(title+' '+copy),'Hebrew step '+n+' contains no English wording');
        eq(await panel.locator('.guide-practice').count(),0,'Hebrew step '+n+' has no try-now section');
        await checkLayout(p,panel,n,'Hebrew');
        if(i<18)await panel.locator('[data-g="next"]').click();
      }
      await panel.locator('[data-g="prev"]').click();
      eq(await panel.locator('.guide-count').textContent(),'שלב 18 מתוך 19','previous step works');
      await panel.locator('[data-g="close"]').click();
      eq(await panel.count(),0,'guide closes');
      await p.context().close();
    });
    await test('studio guide: all 19 Arabic steps have accurate focus and readable layout',async errs=>{
      const p=await newPage({},errs);await p.emulateMedia({reducedMotion:'reduce'});await open(p);await p.locator('#btnLang').click();await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide');
      eq(await panel.getAttribute('lang'),'ar');
      eq(await panel.locator('.guide-progress').getAttribute('aria-valuemax'),'19');
      for(let i=0;i<19;i++){
        const n=i+1;
        eq(await panel.locator('.guide-count').textContent(),'الخطوة '+n+' من 19','Arabic step counter '+n);
        const title=await panel.locator('h2').textContent(),copy=await panel.locator('.guide-copy').innerText();
        ok(title.length>3&&copy.length>90,'Arabic step '+n+' has complete instructional content');
        ok(!/[A-Za-z]/.test(title+' '+copy),'Arabic step '+n+' contains no English wording');
        eq(await panel.locator('.guide-practice').count(),0,'Arabic step '+n+' has no try-now section');
        await checkLayout(p,panel,n,'Arabic');
        if(i<18)await panel.locator('[data-g="next"]').click();
      }
      await panel.locator('[data-g="close"]').click();await p.context().close();
    });
    await test('studio guide: mobile layout remains readable across all 19 steps',async errs=>{
      const p=await newPage({viewport:{width:390,height:844}},errs);await p.emulateMedia({reducedMotion:'reduce'});await open(p);await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide');
      for(let i=0;i<19;i++){
        const n=i+1;
        eq(await panel.locator('.guide-count').textContent(),'שלב '+n+' מתוך 19','mobile step counter '+n);
        const box=await panel.boundingBox(),nav=await panel.locator('.guide-nav').boundingBox();
        ok(box&&box.width<=374&&box.x>=0&&box.x+box.width<=390,'mobile step '+n+' guide fits the screen');
        ok(nav&&nav.y+nav.height<=box.y+box.height+1,'mobile step '+n+' navigation remains visible');
        const widths=await panel.evaluate(el=>({panel:el.scrollWidth-el.clientWidth,body:el.querySelector('.guide-body').scrollWidth-el.querySelector('.guide-body').clientWidth}));
        ok(widths.panel<=1&&widths.body<=1,'mobile step '+n+' has no horizontal overflow');
        ok(await p.locator('.guide-outline').getAttribute('data-label').then(x=>x.length>2),'mobile step '+n+' has a visible focus label');
        if(i<18)await panel.locator('[data-g="next"]').click();
      }
      await panel.locator('[data-g="close"]').click();await p.context().close();
    });
    await test('studio guide: Hebrew and Arabic text is typed progressively with a blinking cursor',async errs=>{
      const p=await newPage({},errs);await p.emulateMedia({reducedMotion:'no-preference'});await open(p);await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide'),heading=panel.locator('h2'),outline=p.locator('.guide-outline');
      eq(await panel.getAttribute('data-typing'),'true','typing starts when the guide opens');
      ok(await panel.locator('.guide-typing-active').count()>0,'the active text shows a typing cursor');
      ok(await heading.evaluate(el=>!!el.closest('.guide-step-heading')),'step title stays in a fixed heading area above the scrolling text');
      const pulse=await outline.evaluate(el=>({outline:getComputedStyle(el).animationName,label:getComputedStyle(el,'::before').animationName}));
      eq(pulse.outline,'guidePulse','the highlighted area has a visible repeating pulse');
      eq(pulse.label,'guideLabelPulse','the yellow focus title also pulses');
      const fullHebrew=await heading.getAttribute('aria-label');
      await p.waitForTimeout(180);
      ok((await heading.textContent()).length<fullHebrew.length,'the title types at a measured, readable pace');
      await waitForTyping(panel);
      eq(await heading.textContent(),fullHebrew,'the Hebrew heading finishes typing');
      eq(await panel.getAttribute('data-typing'),'false','typing finishes cleanly');
      const finalCursor=await panel.locator('.guide-copy p:last-child').evaluate(el=>({active:el.classList.contains('guide-typing-active'),animation:getComputedStyle(el,'::after').animationName}));
      ok(finalCursor.active,'the typing cursor remains at the end of the completed text');
      eq(finalCursor.animation,'guide-caret-blink','the end cursor keeps blinking after typing completes');
      await panel.locator('[data-g="next"]').click();
      eq(await panel.getAttribute('data-typing'),'true','typing restarts on the next step');
      await waitForTyping(panel);
      eq(await heading.textContent(),await heading.getAttribute('aria-label'),'the next Hebrew heading finishes typing');
      await panel.locator('[data-g="close"]').click();
      await p.locator('#btnLang').click();await p.locator('#btnGuide').click();
      const arabicPanel=p.locator('.studio-guide'),arabicHeading=arabicPanel.locator('h2');
      eq(await arabicPanel.getAttribute('lang'),'ar','Arabic guide is selected');
      eq(await arabicPanel.getAttribute('data-typing'),'true','Arabic typing starts');
      await waitForTyping(arabicPanel);
      eq(await arabicHeading.textContent(),await arabicHeading.getAttribute('aria-label'),'the Arabic heading finishes typing');
      eq(await arabicPanel.getAttribute('data-typing'),'false','Arabic typing finishes cleanly');
      await arabicPanel.locator('[data-g="close"]').click();await p.context().close();
    });
  };
};
