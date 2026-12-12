/* e2e-entry.js — stage B-4: the entry screen (new / template / example / continue / backup), its preference, focus handling,
   and that it stays out of the way when the studio is embedded in a host. Loaded by e2e.js. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
module.exports = function (T) {
  const { test, newPage, open, eq, ok, shot } = T;
  const proj = (p) => p.evaluate(() => JSON.parse(JSON.stringify(ADS.store.project)));
  const saved = (p) => p.evaluate(async () => { await ADS.storage.saveNow(); return ADS.storage.list(); });
  return async function run() {
    await test('B9 entry screen: six actions, templates/examples/projects/backup/guide, Esc + focus trap, preference, embedded host skips it', async (errs) => {
      const p = await newPage({ welcome: true }, errs); await open(p);
      const dlg = p.locator('.ui-welcome');
      await dlg.locator('.wl-grid').waitFor();
      ok(await dlg.count() === 1, 'entry screen shown on a first visit');
      eq(await dlg.getAttribute('role'), 'dialog'); eq(await dlg.getAttribute('aria-modal'), 'true');
      ok((await p.locator('#wlTitle').textContent()).length > 5, 'labelled by its title');
      for (const id of ['new', 'tpl', 'ex', 'cont', 'backup', 'guide']) eq(await p.locator('.wl-tile[data-tile="' + id + '"]').count(), 1, 'tile ' + id);
      ok(await p.locator('.wl-org-logo img').evaluate((img) => img.decode().then(() => img.naturalWidth > 0)), 'studio logo loads');
      await p.locator('[data-act="cont"]').click(); eq(await p.locator('.wl-plist li').count(), 0, 'no saved projects');
      await p.keyboard.press('Escape');
      ok(await p.evaluate(() => document.querySelector('.ui-welcome').contains(document.activeElement)), 'focus moves into the dialog');
      ok(await p.locator('#app').evaluate((app) => app.inert), 'workspace is inactive behind the welcome screen');
      await p.keyboard.press('p'); eq(await p.evaluate(() => ADS.ui.mode), 'edit', 'keyboard shortcuts do not send the workspace into preview');
      // every control has an accessible name; Tab stays inside
      const unnamed = await p.locator('.ui-welcome button').evaluateAll((a) => a.filter((b) => !(b.textContent || '').trim() && !b.getAttribute('aria-label')).length); eq(unnamed, 0, 'unnamed buttons');
      for (let i = 0; i < 14; i++) await p.keyboard.press('Tab');
      ok(await p.evaluate(() => document.querySelector('.ui-welcome').contains(document.activeElement)), 'Tab escapes the dialog');
      await shot(p, '18-entry-screen');
      // Esc closes; the file menu brings it back
      await p.keyboard.press('Escape'); eq(await dlg.count(), 0, 'Esc closes');
      eq(await p.locator('#app').evaluate((app) => app.inert), false, 'workspace is active again');
      await p.locator('#btnFile').click(); await p.locator('.ui-menu-i', { hasText: /מסך פתיחה/ }).click(); eq(await dlg.count(), 1, 'menu reopens it'); await p.keyboard.press('Escape');

      // new project
      await p.evaluate(() => ADS.welcome.show()); await p.locator('[data-act="new"]').click();
      await p.locator('#pmt').fill('הפרויקט שלי'); await p.locator('.ui-modal footer .primary').click();
      await p.waitForFunction(() => !document.querySelector('.ui-welcome')); eq((await proj(p)).name, 'הפרויקט שלי'); eq((await proj(p)).screens.length, 1);

      // template: one screen / starter kit
      await p.evaluate(() => ADS.welcome.show()); await p.locator('[data-act="tpl"]').click();
      eq(await p.locator('[data-tplid]').count(), 15, '14 templates + starter kit');
      await p.locator('[data-tplid="login"]').click(); await p.waitForFunction(() => !document.querySelector('.ui-welcome'));
      let pr = await proj(p); eq(pr.screens.length, 1); ok(pr.screens[0].elements.length >= 4, 'template content'); eq(pr.name.length > 0, true);
      await p.evaluate(() => ADS.welcome.show()); await p.locator('[data-act="tpl"]').click(); await p.locator('[data-tplid="__starter"]').click(); await p.waitForFunction(() => !document.querySelector('.ui-welcome'));
      eq((await proj(p)).screens.length, 3, 'starter kit = 3 screens');

      // example
      await p.evaluate(() => ADS.welcome.show()); await p.locator('[data-act="ex"]').click();
      eq(await p.locator('[data-exid]').count(), 5); ok(await p.locator('.wl-logo img').count() === 5, 'example logos shown');
      await p.locator('[data-exid="petcare"]').click(); await p.waitForFunction(() => !document.querySelector('.ui-welcome'));
      pr = await proj(p); eq(pr.meta.template, 'petcare'); eq(pr.screens.length, 5);
      const petId = pr.id;

      // continue after a reload: latest project is offered and opens with its content intact
      await p.evaluate(() => ADS.storage.saveNow());
      await p.evaluate(() => localStorage.setItem('taasiyeda.app-design-studio.current.v1', 'prj_does_not_exist'));
      await p.evaluate(() => localStorage.removeItem('taasiyeda.app-design-studio.welcome.v1')); // back to the default (show)
      await p.reload(); await p.waitForSelector('html[data-ads-ready="1"]'); await p.waitForSelector('.ui-welcome');
      ok(!(await p.locator('[data-act="cont"]').isDisabled()), 'continue is available');
      const listed = (await saved(p)).length; ok(listed >= 4, 'projects saved: ' + listed);
      await p.locator('[data-act="cont"]').click(); eq(await p.locator('.wl-plist li').count(), listed, 'all projects listed'); await p.keyboard.press('Escape');
      ok(await p.locator('.wl-grid').count() === 1, 'Esc inside a sub view goes back first');
      await p.locator('[data-act="cont"]').click(); await p.locator('[data-open="' + petId + '"]').click();
      await p.waitForFunction(() => !document.querySelector('.ui-welcome'));
      pr = await proj(p); eq(pr.id, petId, 'opens the selected project'); eq(pr.screens.length, 5);
      eq((await saved(p)).length, listed, 'no duplicate project was created');

      // backup file through the tile (file chooser)
      const json = await p.evaluate(() => ADS.storage.toJSON(ADS.store.project));
      const file = path.join(os.tmpdir(), 'entry-backup-' + Date.now() + '.ads.json'); fs.writeFileSync(file, json);
      await p.evaluate(() => ADS.welcome.show());
      const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-act="backup"]').click()]);
      await fc.setFiles(file); await p.waitForFunction(() => !document.querySelector('.ui-welcome'));
      pr = await proj(p); ok(pr.id !== petId, 'a loaded backup becomes a new project'); eq(pr.name, 'חיית המחמד שלי'); eq(pr.screens.length, 5);
      fs.unlinkSync(file);

      // preference: "show on every start" off → no entry screen; ?welcome=1 forces it
      await p.evaluate(() => ADS.welcome.show()); await p.locator('[data-act="settings"]').click();
      await p.locator('#wlAlways').uncheck(); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
      await p.reload(); await p.waitForSelector('html[data-ads-ready="1"]'); await p.waitForTimeout(250); eq(await dlg.count(), 0, 'preference respected');
      await open(p, '?welcome=1'); await p.locator('[data-act="settings"]').click(); eq(await p.locator('#wlAlways').isChecked(), false, 'checkbox reflects the stored preference');
      await p.keyboard.press('Escape'); await p.locator('[data-act="guide"]').click();
      eq(await dlg.count(), 0, 'guide enters the workspace');
      ok(await p.locator('.studio-guide').isVisible(), 'contextual guide opens');
      await p.context().close();

      // delete from the list, and language switch on a blank start
      const q = await newPage({ welcome: true }, errs); await open(q); await q.waitForSelector('.ui-welcome');
      await q.locator('[data-act="lang"]').click(); eq(await q.evaluate(() => ADS.store.project.lang), 'ar', 'a blank project follows the language chosen on the entry screen');
      ok((await q.locator('#wlTitle').textContent()).includes('استوديو'), 'entry screen switched to Arabic');
      eq(await q.evaluate(() => document.documentElement.dir), 'rtl'); eq((await saved(q)).length, 0, 'switching language does not create a saved project');
      await q.locator('[data-act="lang"]').click(); eq(await q.evaluate(() => ADS.store.project.lang), 'he');
      await q.context().close();

      // embedded in a host frame: the entry screen stays out of the way
      const h = await newPage({ welcome: true }, errs);
      await h.goto(T.base + '/tests/mock-host.html'); await h.waitForTimeout(100);
      await h.setContent('<iframe id="f" src="' + T.base + '/index.html" style="width:1200px;height:800px"></iframe>');
      const fr = h.frames().find((f) => f !== h.mainFrame()); await fr.waitForSelector('html[data-ads-ready="1"]', { timeout: 15000 }); await h.waitForTimeout(300);
      eq(await fr.locator('.ui-welcome').count(), 0, 'no entry screen inside a host frame');
      await h.context().close();
    });
  };
};
