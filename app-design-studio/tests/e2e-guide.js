/* e2e-guide.js — verify bilingual guide copy, exact spotlight targets and responsive layout. */
'use strict';
module.exports = function (T) {
  const { test, newPage, open, eq, ok } = T;
  const selectors = [
    ['#topbar'],
    ['#libPanel'],
    ['#canvasArea .frame.active .screen-wrap'],
    ['#propPanel .ptab[data-tab="props"]','#propPanel .ptab[data-tab="layers"]'],
    ['#screensBar #scrList'],
    ['.studio-tools'],
    ['#libPanel .panel-tabs'],
    ['#libBody'],
    ['#libBody'],
    ['#libPanel .ptab[data-tab="templates"]','#libPanel .ptab[data-tab="examples"]'],
    ['#libBody'],
    ['#canvasArea .frame.active .screen-wrap'],
    ['#propBody'],
    ['#layersBody'],
    ['#screensBar .ui-scr.on .ui-scr-more'],
    ['#btnBrand'],
    ['#btnLogic'],
    ['#btnModePreview'],
    ['#btnFile']
  ];
  const heLabels = [
    ['שורות הניווט והכלים'],['ספריית העבודה'],['מסך האפליקציה'],['מאפיינים','שכבות'],
    ['רצועת המסכים'],['סרגל כלי העריכה'],['ארבע לשוניות הספרייה'],['אזור הרכיבים בספרייה'],
    ['אזור הגרפיקה בספרייה'],['תבניות','דוגמאות'],['בחירת רכיב בספרייה'],['מסך האפליקציה'],
    ['אזור המאפיינים'],['רשימת השכבות'],['תפריט המסך הפעיל'],['כלי המיתוג'],
    ['לוגיקה – מפת הקישורים'],['תצוגה מקדימה'],['תפריט הפרסום']
  ];
  const arLabels = [
    ['صفّا التنقل والأدوات'],['مكتبة العمل'],['شاشة التطبيق'],['الخصائص','الطبقات'],
    ['شريط الشاشات'],['شريط أدوات التحرير'],['علامات تبويب المكتبة الأربع'],['منطقة العناصر في المكتبة'],
    ['منطقة الرسومات في المكتبة'],['القوالب','الأمثلة'],['اختيار مكوّن من المكتبة'],['شاشة التطبيق'],
    ['منطقة الخصائص'],['قائمة الطبقات'],['قائمة الشاشة النشطة'],['أدوات الهوية'],
    ['المنطق – خريطة الروابط'],['المعاينة'],['قائمة النشر']
  ];
  const mobilePanels = {1:'lib',3:'prop',6:'lib',7:'lib',8:'lib',9:'lib',10:'lib',12:'prop',13:'prop'};
  async function waitForTyping(panel) {
    await panel.evaluate(el=>new Promise(resolve=>{
      if(el.dataset.typing!=='true')return resolve();
      const observer=new MutationObserver(()=>{
        if(el.dataset.typing!=='true'){observer.disconnect();resolve();}
      });
      observer.observe(el,{attributes:true,attributeFilter:['data-typing']});
    }));
  }
  async function checkLayout(page,panel,step,language) {
    const panelBox=await panel.boundingBox(),body=panel.locator('.guide-body'),nav=panel.locator('.guide-nav');
    const bodyBox=await body.boundingBox(),navBox=await nav.boundingBox();
    const viewportWidth=await page.evaluate(()=>innerWidth);
    ok(panelBox&&panelBox.width>250&&panelBox.height>180,language+' step '+step+': guide panel has usable size');
    ok(panelBox.x>=-1&&panelBox.x+panelBox.width<=viewportWidth+1,language+' step '+step+': panel fits viewport width');
    ok(navBox&&navBox.y>=panelBox.y&&navBox.y+navBox.height<=panelBox.y+panelBox.height+1,language+' step '+step+': navigation stays inside panel');
    ok(bodyBox&&navBox.y>=bodyBox.y+bodyBox.height-1,language+' step '+step+': navigation is outside the scrolling text area');
    const dimensions=await panel.evaluate(el=>{
      const b=el.querySelector('.guide-body'),n=el.querySelector('.guide-nav');
      return {panelScrollWidth:el.scrollWidth,panelClientWidth:el.clientWidth,bodyScrollWidth:b.scrollWidth,bodyClientWidth:b.clientWidth,bodyOverflow:getComputedStyle(b).overflowY,navTop:n.top};
    });
    ok(dimensions.panelScrollWidth<=dimensions.panelClientWidth+1,language+' step '+step+': no horizontal panel overflow');
    ok(dimensions.bodyScrollWidth<=dimensions.bodyClientWidth+1,language+' step '+step+': no horizontal text overflow');
    eq(dimensions.bodyOverflow,'auto',language+' step '+step+': text area is scrollable');
    await body.evaluate(el=>{el.scrollTop=el.scrollHeight;});
    const atBottom=await panel.evaluate(el=>{
      const b=el.querySelector('.guide-body').getBoundingClientRect(),p=el.querySelector('.guide-copy p:last-child').getBoundingClientRect(),n=el.querySelector('.guide-nav').getBoundingClientRect(),panelBox=el.getBoundingClientRect();
      return {lastParagraphInside:p.top>=b.top-1&&p.bottom<=b.bottom+1,navInsidePanel:n.top>=panelBox.top-1&&n.bottom<=panelBox.bottom+1};
    });
    ok(atBottom.lastParagraphInside,language+' step '+step+': final explanation paragraph is reachable');
    ok(atBottom.navInsidePanel,language+' step '+step+': navigation remains visible outside the scrolling text area');
    await body.evaluate(el=>{el.scrollTop=0;});
    ok(await panel.locator('.guide-copy p').count()>0,language+' step '+step+': explanation is readable text');
  }
  async function checkTargets(page,expectedSelectors,expectedLabels,step,language) {
    const outlines=page.locator('.guide-outline');
    await outlines.first().waitFor({state:'visible',timeout:4000});
    await page.waitForTimeout(320);
    eq(await outlines.count(),expectedSelectors.length,language+' step '+step+': exact number of focus markers');
    const actual=await outlines.evaluateAll(nodes=>nodes.map(n=>({target:n.dataset.target,label:n.dataset.label,fallback:n.dataset.fallback||''})));
    eq(JSON.stringify(actual.map(x=>x.target)),JSON.stringify(expectedSelectors),language+' step '+step+': focus marker points to the intended interface element');
    eq(JSON.stringify(actual.map(x=>x.label)),JSON.stringify(expectedLabels),language+' step '+step+': focus label matches the highlighted element');
    ok(actual.every(x=>!x.fallback),language+' step '+step+': no unrelated fallback target is used');
    const geometry=await outlines.evaluateAll(nodes=>nodes.map(n=>{
      const t=document.querySelector(n.dataset.target);if(!t)return {target:n.dataset.target,missing:true};
      const a=t.getBoundingClientRect(),b=n.getBoundingClientRect();
      const delta={left:Math.round(b.left-a.left),top:Math.round(b.top-a.top),right:Math.round(b.right-a.right),bottom:Math.round(b.bottom-a.bottom)};
      return {target:n.dataset.target,delta,aligned:Object.values(delta).every(v=>Math.abs(v)<=8)};
    }));
    ok(geometry.every(x=>x.aligned),language+' step '+step+': marker geometry matches the actual target '+JSON.stringify(geometry));
    eq(await page.locator('.guide-dimmer').count(),1,language+' step '+step+': one background dimmer is present');
  }
  return async function run() {
    await test('studio guide: all 19 Hebrew steps have accurate copy, focus and readable layout',async errs=>{
      const p=await newPage({},errs);await p.emulateMedia({reducedMotion:'reduce'});await open(p);await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide');
      eq(await panel.count(),1,'guide opens');
      eq(await panel.locator('.guide-progress').getAttribute('aria-valuemax'),'19','19 Hebrew steps are shown');
      for(let i=0;i<19;i++){
        const n=i+1;
        eq(await panel.locator('.guide-count').textContent(),'שלב '+n+' מתוך 19','Hebrew step counter '+n);
        ok((await panel.locator('h2').textContent()).length>3,'Hebrew step '+n+' has a clear title');
        const copy=await panel.locator('.guide-copy').innerText();
        ok(copy.length>80,'Hebrew step '+n+' has a substantive explanation');
        ok(!/[A-Za-z]/.test((await panel.locator('h2').textContent())+' '+copy),'Hebrew step '+n+' contains no English wording');
        ok(!copy.includes('מה כדאי לנסות עכשיו'),'Hebrew step '+n+' has no removed try-now wording');
        eq(await panel.locator('.guide-practice').count(),0,'Hebrew step '+n+' has no try-now block');
        await checkTargets(p,selectors[i],heLabels[i],n,'Hebrew');
        await checkLayout(p,panel,n,'Hebrew');
        if(i<18)await panel.locator('[data-g="next"]').click();
      }
      await panel.locator('[data-g="prev"]').click();
      eq(await panel.locator('.guide-count').textContent(),'שלב 18 מתוך 19','previous step works');
      await panel.locator('[data-g="close"]').click();
      eq(await panel.count(),0,'guide closes');
      await p.context().close();
    });
    await test('studio guide: all 19 Arabic steps have accurate copy and focus',async errs=>{
      const p=await newPage({},errs);await p.emulateMedia({reducedMotion:'reduce'});await open(p);await p.locator('#btnLang').click();await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide');
      eq(await panel.getAttribute('lang'),'ar');
      eq(await panel.locator('.guide-progress').getAttribute('aria-valuemax'),'19');
      for(let i=0;i<19;i++){
        const n=i+1;
        eq(await panel.locator('.guide-count').textContent(),'الخطوة '+n+' من 19','Arabic step counter '+n);
        ok((await panel.locator('h2').textContent()).length>3,'Arabic step '+n+' has a clear title');
        const copy=await panel.locator('.guide-copy').innerText();
        ok(copy.length>70,'Arabic step '+n+' has a substantive explanation');
        ok(!/[A-Za-z]/.test((await panel.locator('h2').textContent())+' '+copy),'Arabic step '+n+' contains no English wording');
        ok(!copy.includes('جرّبوا الآن'),'Arabic step '+n+' has no removed try-now wording');
        eq(await panel.locator('.guide-practice').count(),0,'Arabic step '+n+' has no try-now block');
        await checkTargets(p,selectors[i],arLabels[i],n,'Arabic');
        if(i<18)await panel.locator('[data-g="next"]').click();
      }
      await panel.locator('[data-g="close"]').click();await p.context().close();
    });
    await test('studio guide: mobile steps point to the correct panel controls and remain readable',async errs=>{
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
        const mobilePanel=mobilePanels[i];
        const expected=mobilePanel?(mobilePanel==='lib'?'#btnLibToggle':'#btnPropToggle'):selectors[i][0];
        const expectedLabel=mobilePanel?(mobilePanel==='lib'?'פתיחת הספרייה':'פתיחת חלונית המאפיינים'):heLabels[i][0];
        await checkTargets(p,[expected],[expectedLabel],n,'mobile');
        if(mobilePanel)ok((await panel.locator('.guide-copy').innerText()).includes(mobilePanel==='lib'?'במסכים קטנים פותחים את הספרייה':'במסכים קטנים פותחים את חלונית המאפיינים'),'mobile step '+n+': explanation matches the drawer control');
        if(i<18)await panel.locator('[data-g="next"]').click();
      }
      await panel.locator('[data-g="close"]').click();await p.context().close();
    });
    await test('studio guide: typing and the focus treatment remain accessible',async errs=>{
      const p=await newPage({},errs);await p.emulateMedia({reducedMotion:'no-preference'});await open(p);await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide'),heading=panel.locator('h2'),outline=p.locator('.guide-outline');
      await outline.waitFor({state:'visible',timeout:4000});await p.waitForTimeout(320);
      eq(await panel.getAttribute('data-typing'),'true','typing starts when the guide opens');
      ok(await panel.locator('.guide-typing-active').count()>0,'the active text shows a typing cursor');
      ok(await heading.evaluate(el=>!!el.closest('.guide-step-heading')),'step title stays above the scrolling text');
      const focus=await outline.evaluate(el=>({position:getComputedStyle(el).position,box:el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0,dim:getComputedStyle(document.querySelector('.guide-dimmer')).backgroundColor,after:getComputedStyle(el,'::after').content,animation:getComputedStyle(el).animationName,labelContent:getComputedStyle(el,'::before').content}));
      eq(focus.position,'fixed','focus marker stays aligned to the viewport');
      eq(focus.box,true,'focus marker has a visible outline area');
      ok(focus.dim.includes('0.46'),'background is dimmed moderately');
      ok(focus.after!=='"✓"','focus marker does not use a completion checkmark');
      eq(focus.animation,'guidePulse','focus marker visibly pulses');
      ok(focus.labelContent==='none'||focus.labelContent==='normal','yellow focus label is not rendered');
      const fullHebrew=await heading.getAttribute('aria-label');
      const typedBefore=await panel.evaluate(el=>el.querySelector('h2').textContent.length+[...el.querySelectorAll('.guide-copy p')].reduce((sum,p)=>sum+p.textContent.length,0));
      await p.waitForTimeout(250);
      const typedAfter=await panel.evaluate(el=>el.querySelector('h2').textContent.length+[...el.querySelectorAll('.guide-copy p')].reduce((sum,p)=>sum+p.textContent.length,0));
      const typedInWindow=typedAfter-typedBefore;
      ok(typedInWindow>0&&typedInWindow<=3,'typing advances slowly enough to follow ('+typedInWindow+' characters in 250ms)');
      await waitForTyping(panel);
      eq(await heading.textContent(),fullHebrew,'the Hebrew heading finishes typing');
      eq(await panel.getAttribute('data-typing'),'false','typing finishes cleanly');
      const finalCursor=await panel.locator('.guide-copy p:last-child').evaluate(el=>({active:el.classList.contains('guide-typing-active'),animation:getComputedStyle(el,'::after').animationName}));
      ok(finalCursor.active,'the cursor remains at the end of the completed text');
      eq(finalCursor.animation,'guide-caret-blink','the end cursor keeps blinking after typing completes');
      await panel.locator('[data-g="next"]').click();
      eq(await panel.getAttribute('data-typing'),'true','typing restarts on the next step');
      await p.waitForFunction(()=>{const h=document.querySelector('.studio-guide .guide-step-heading h2');return h&&h.textContent===h.getAttribute('aria-label')&&document.querySelector('.studio-guide .guide-copy p')?.textContent.length>0;});
      const bodyCharsBefore=await panel.locator('.guide-copy p').first().evaluate(el=>el.textContent.length);
      await p.waitForTimeout(500);
      const bodyCharsAfter=await panel.locator('.guide-copy p').first().evaluate(el=>el.textContent.length);
      ok(bodyCharsAfter-bodyCharsBefore>0&&bodyCharsAfter-bodyCharsBefore<=5,'body text uses the slower typewriter pace ('+(bodyCharsAfter-bodyCharsBefore)+' characters in 500ms)');
      await waitForTyping(panel);
      eq(await heading.textContent(),await heading.getAttribute('aria-label'),'the next Hebrew heading finishes typing');
      await panel.locator('[data-g="next"]').click();
      await panel.locator('[data-g="next"]').click();
      await p.waitForTimeout(360);
      const tabFocus=await p.locator('.guide-outline').evaluateAll(nodes=>nodes.map(n=>({target:n.dataset.target,animation:getComputedStyle(n).animationName,labelContent:getComputedStyle(n,'::before').content})));
      eq(JSON.stringify(tabFocus.map(x=>x.target)),JSON.stringify(['#propPanel .ptab[data-tab="props"]','#propPanel .ptab[data-tab="layers"]']),'step 4 highlights each tab, not the enclosing tab bar');
      ok(tabFocus.every(x=>x.animation==='guidePulse'&&(x.labelContent==='none'||x.labelContent==='normal')),'both step 4 tab markers pulse without yellow labels');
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
