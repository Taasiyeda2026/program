/* e2e-guide.js — clear spotlight and full bilingual guide coverage. */
'use strict';
module.exports = function (T) {
  const { test, newPage, open, eq, ok } = T;
  return async function run() {
    await test('studio guide: 15 complete Hebrew steps, explicit spotlight label, next/previous and close', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide');
      eq(await panel.count(),1,'guide opens');
      eq(await panel.locator('.guide-progress').getAttribute('aria-valuemax'),'15','15 steps are shown');
      ok((await panel.locator('.guide-legend').textContent()).includes('המסגרת'),'legend explains the highlight');
      for(let i=1;i<=15;i++){
        eq(await panel.locator('.guide-count').textContent(),'שלב '+i+' מתוך 15','step count '+i);
        const focus=await p.locator('.guide-outline').getAttribute('data-label');
        ok(focus&&focus.length>2,'visible spotlight label for step '+i);
        ok((await panel.locator('.guide-focus-name').textContent()).includes(focus),'guide and spotlight labels match at step '+i);
        ok((await panel.locator('h2').textContent()).length>3,'step '+i+' has a title');
        ok((await panel.locator('.guide-body p').textContent()).length>80,'step '+i+' has a complete explanation');
        if(i<15) await panel.locator('[data-g="next"]').click();
      }
      await panel.locator('[data-g="prev"]').click();
      eq(await panel.locator('.guide-count').textContent(),'שלב 14 מתוך 15','previous step works');
      await panel.locator('[data-g="close"]').click();
      eq(await p.locator('.studio-guide').count(),0,'guide closes');
      await p.context().close();
    });
    await test('studio guide: all 15 steps are localized in Arabic', async (errs) => {
      const p=await newPage({},errs);await open(p);await p.locator('#btnLang').click();await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide');eq(await panel.getAttribute('lang'),'ar');eq(await panel.locator('.guide-progress').getAttribute('aria-valuemax'),'15');
      for(let i=0;i<15;i++){
        ok((await panel.locator('h2').textContent()).length>3,'Arabic title '+(i+1));
        ok((await panel.locator('.guide-body p').textContent()).length>70,'Arabic explanation '+(i+1));
        ok((await p.locator('.guide-outline').getAttribute('data-label')).length>2,'Arabic spotlight label '+(i+1));
        if(i<14)await panel.locator('[data-g="next"]').click();
      }
      await panel.locator('[data-g="close"]').click();await p.context().close();
    });
    await test('studio guide: mobile drawer fallback is explicitly identified', async (errs) => {
      const p=await newPage({viewport:{width:390,height:844}},errs);await open(p);await p.locator('#btnGuide').click();
      const panel=p.locator('.studio-guide');await panel.locator('[data-g="next"]').click();await panel.locator('[data-g="next"]').click();
      eq(await p.locator('.guide-outline').getAttribute('data-label'),'פתיחת ספריית העבודה','mobile library fallback is labelled');
      await panel.locator('[data-g="close"]').click();await p.context().close();
    });
  };
};
