/* e2e-guide.js — clear spotlight and full bilingual guide coverage. */
'use strict';
module.exports = function (T) {
  const { test, newPage, open, eq, ok } = T;
  return async function run() {
    await test('studio guide: 19 complete Hebrew steps, explicit spotlight label, next/previous and close', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide');
      eq(await panel.count(),1,'guide opens');
      eq(await panel.locator('.guide-progress').getAttribute('aria-valuemax'),'19','19 steps are shown');
      eq(await panel.locator('.guide-legend').count(),0,'guide contains no explanation of its own overlay');
      const openingText=await panel.locator('.guide-body').textContent();
      ok(!openingText.includes('המסגרת הצהובה־תכלת')&&!openingText.includes('שאר המסך מוחשך'),'guide explains the studio, not the visual effect');
      const first=p.locator('.guide-outline');
      eq(await first.getAttribute('data-label'),'סרגל הסטודיו העליון','first step highlights top toolbar, not the whole canvas');
      const firstBox=await first.boundingBox();ok(firstBox.height<180,'first spotlight is limited to top toolbar');
      await panel.locator('[data-g="next"]').click();
      eq(await p.locator('.guide-outline').getAttribute('data-label'),'ספריית העבודה','second step highlights library');
      await panel.locator('[data-g="next"]').click();
      eq(await p.locator('.guide-outline').getAttribute('data-label'),'מסך האפליקציה בתוך משטח העבודה','third step highlights phone screen');
      const phoneBox=await p.locator('.guide-outline').boundingBox();ok(phoneBox.width<500&&phoneBox.height<900,'phone spotlight is bounded to device');
      await panel.locator('[data-g="next"]').click();
      eq(await p.locator('.guide-outline').getAttribute('data-label'),'חלונית המאפיינים והשכבות','fourth step highlights properties');
      await panel.locator('[data-g="next"]').click();
      eq(await p.locator('.guide-outline').getAttribute('data-label'),'רצועת המסכים התחתונה','fifth step highlights screen strip');
      await panel.locator('[data-g="next"]').click();
      for(let i=6;i<=19;i++){

        eq(await panel.locator('.guide-count').textContent(),'שלב '+i+' מתוך 19','step count '+i);
        const focus=await p.locator('.guide-outline').getAttribute('data-label');
        ok(focus&&focus.length>2,'visible spotlight label for step '+i);
        ok((await panel.locator('h2').textContent()).length>3,'step '+i+' has a title');
        ok((await panel.locator('.guide-body p').textContent()).length>80,'step '+i+' has a complete explanation');
        if(i<19) await panel.locator('[data-g="next"]').click();
      }
      await panel.locator('[data-g="prev"]').click();
      eq(await panel.locator('.guide-count').textContent(),'שלב 18 מתוך 19','previous step works');
      await panel.locator('[data-g="close"]').click();
      eq(await p.locator('.studio-guide').count(),0,'guide closes');
      await p.context().close();
    });
    await test('studio guide: all 19 steps are localized in Arabic', async (errs) => {
      const p=await newPage({},errs);await open(p);await p.locator('#btnLang').click();await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide');eq(await panel.getAttribute('lang'),'ar');eq(await panel.locator('.guide-progress').getAttribute('aria-valuemax'),'19');
      for(let i=0;i<19;i++){
        if(i===0){const intro=await panel.locator('.guide-body').textContent();ok(!intro.includes('الإطار الأصفر والسماوي')&&!intro.includes('بقية الشاشة معتمة'),'Arabic guide does not describe its own visual overlay');}
        ok((await panel.locator('h2').textContent()).length>3,'Arabic title '+(i+1));
        ok((await panel.locator('.guide-body p').textContent()).length>70,'Arabic explanation '+(i+1));
        ok((await p.locator('.guide-outline').getAttribute('data-label')).length>2,'Arabic spotlight label '+(i+1));
        if(i<18)await panel.locator('[data-g="next"]').click();
      }
      await panel.locator('[data-g="close"]').click();await p.context().close();
    });
    await test('studio guide: mobile drawer fallback is explicitly identified', async (errs) => {
      const p=await newPage({viewport:{width:390,height:844}},errs);await open(p);await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide');await panel.locator('[data-g="next"]').click();
      eq(await p.locator('.guide-outline').getAttribute('data-label'),'פתיחת ספריית העבודה','mobile library fallback is labelled');
      await panel.locator('[data-g="close"]').click();await p.context().close();
    });
  };
};
