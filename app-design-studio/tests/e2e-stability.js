/* e2e-stability.js — stage B-5: saving and project management. Edits during a write, switching without loss,
   no duplicates when a host reloads, trash/restore/rename/duplicate, restore points, persisted undo history,
   recovery after an interrupted save. Loaded by e2e.js. */
'use strict';
module.exports = function (T) {
  const { test, newPage, open, eq, ok, shot } = T;
  const proj = (p) => p.evaluate(() => JSON.parse(JSON.stringify(ADS.store.project)));
  const list = (p) => p.evaluate(async () => { await ADS.storage.saveNow(); return ADS.storage.list(); });
  const stored = (p, id) => p.evaluate((id) => ADS.storage.get(id), id);
  const hostMsg = (p, type, payload) => p.evaluate(async ([type, payload]) => {
    ADS.integration.lastSent = null;
    await ADS.integration.handle({ protocol: 'taasiyeda.app-design-studio', version: 1, type, id: 'm' + Math.random(), payload }, window, location.origin);
    return JSON.parse(JSON.stringify(ADS.integration.lastSent));
  }, [type, payload]);
  const addBtn = (p, x) => p.evaluate((x) => { const el = ADS.actions.add('btn-filled', {}); ADS.store.change('x', () => { el.x = x; }); return el.id; }, x);

  return async function run() {
    await test('B10 saving: edits during a write are not lost, status stays honest, switching projects never loses work', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      await addBtn(p, 40); await p.evaluate(() => ADS.storage.saveNow());
      // slow every write by 400 ms, edit while one is in flight
      await p.evaluate(() => {
        window.__st = []; ADS.store.on('save', (e) => window.__st.push(e.status));
        const orig = window.__origPut = ADS.storage.put.bind(ADS.storage); ADS.storage.put = async (pr) => { await new Promise((r) => setTimeout(r, 400)); return orig(pr); };
      });
      const id = await p.evaluate(() => ADS.store.screen().elements[0].id);
      await p.evaluate((id) => ADS.store.change('a', () => { ADS.store.screen().elements.find((e) => e.id === id).x = 111; }), id);
      const first = p.evaluate(() => ADS.storage.saveNow());
      await p.waitForTimeout(100);
      await p.evaluate((id) => ADS.store.change('b', () => { ADS.store.screen().elements.find((e) => e.id === id).x = 222; }), id);
      await first;
      eq(await p.evaluate(() => ADS.storage.status), 'dirty', 'a save that finished while newer edits are pending must not say "saved"');
      await p.evaluate(() => ADS.storage.saveNow());
      eq(await p.evaluate(() => ADS.storage.status), 'saved');
      const rec = await stored(p, (await proj(p)).id); eq(rec.screens[0].elements[0].x, 222, 'newest edit is on disk');
      ok(await p.evaluate(() => window.__st.includes('saving') && window.__st.includes('dirty')), 'statuses: ' + await p.evaluate(() => window.__st.join(',')));
      await p.evaluate(() => { ADS.storage.put = window.__origPut; });

      // switching: edit, switch at once (no waiting for the debounce) — the first project must have the edit
      const A = (await proj(p)).id;
      await p.evaluate((id) => ADS.store.change('c', () => { ADS.store.screen().elements.find((e) => e.id === id).x = 333; }), id);
      await p.evaluate(() => ADS.app.openExample('beautyme'));
      eq((await stored(p, A)).screens[0].elements[0].x, 333, 'edit survived the switch');
      const B = (await proj(p)).id; ok(B !== A);
      await p.evaluate(() => ADS.store.change('d', () => { ADS.store.project.name = 'ב'; }));
      // five quick switches back and forth, with edits in between
      for (let i = 0; i < 5; i++) {
        await p.evaluate(async ([a, b, i]) => { ADS.store.change('e' + i, () => { ADS.store.project.name = 'n' + i; }); await ADS.app.openSaved(i % 2 ? b : a); }, [A, B, i]);
      }
      await p.evaluate(() => ADS.storage.saveNow());
      const names = {}; for (const x of await list(p)) names[x.id] = x.name;
      ok(Object.keys(names).length === 2, 'no extra projects: ' + JSON.stringify(names));
      await p.context().close();
    });

    await test('B11 host reload: the same hand-over reopens the stored project (no duplicates, edits kept); mode "new" and a new key still create one', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      const product = { name: 'ProductX', slogan: 's', palette: ['#aa1122', '#ffd0d6', '#222222', '#ffffff', '#aa1122'], lang: 'he' };
      let a = await hostMsg(p, 'init', { product }); eq(a.type, 'ack'); ok(!a.payload.reused);
      const id1 = a.payload.projectId;
      await addBtn(p, 77); await p.evaluate(() => ADS.storage.saveNow());
      for (let i = 0; i < 3; i++) { await p.reload(); await p.waitForSelector('html[data-ads-ready="1"]'); a = await hostMsg(p, 'init', { product }); eq(a.payload.projectId, id1, 'same project after reload ' + i); eq(a.payload.reused, true); }
      eq((await list(p)).filter((x) => x.name === 'ProductX').length, 1, 'one project');
      eq((await proj(p)).screens[0].elements.length, 1, 'the edit is still there');
      // explicit external id wins over content; changed product with the same id is the same project
      let b = await hostMsg(p, 'init', { product: Object.assign({}, product, { name: 'ProductY' }), externalId: 'course-42' }); ok(!b.payload.reused);
      let c = await hostMsg(p, 'init', { product: Object.assign({}, product, { name: 'ProductZ' }), externalId: 'course-42' }); eq(c.payload.projectId, b.payload.projectId); eq(c.payload.reused, true);
      let d = await hostMsg(p, 'init', { product: Object.assign({}, product, { name: 'ProductY' }), externalId: 'course-43' }); ok(!d.payload.reused, 'other id = other project');
      let e = await hostMsg(p, 'init', { product, mode: 'new' }); ok(!e.payload.reused); ok(e.payload.projectId !== id1, 'mode new forces a project');
      // load-project: same content twice = one project
      const base = await proj(p); const payload = { project: Object.assign({}, base, { name: 'Loaded' }) };
      const l1 = await hostMsg(p, 'load-project', payload); const l2 = await hostMsg(p, 'load-project', payload);
      eq(l2.payload.projectId, l1.payload.projectId); eq(l2.payload.reused, true);
      eq((await list(p)).filter((x) => x.name === 'Loaded').length, 1);
      await p.context().close();
    });

    await test('B12 project management: rename, duplicate, trash + restore, delete for good, export one project', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      await p.evaluate(() => ADS.app.openExample('smartshop')); await p.evaluate(() => ADS.app.openExample('safeway'));
      await p.evaluate(() => ADS.app.openList());
      eq(await p.locator('.pj-list li').count(), 2, 'two projects listed');
      ok(await p.locator('.pj-cur').count() === 1, 'current project marked');
      // rename the other one
      const other = p.locator('.pj-list li', { hasText: 'קניות חכמות' });
      await other.locator('[data-a="rename"]').click(); await p.locator('#pmt').fill('החנות שלי'); await p.locator('.ui-modal footer .primary').last().click();
      await p.waitForFunction(() => document.body.textContent.includes('החנות שלי'));
      // duplicate
      await p.locator('.pj-list li', { hasText: 'החנות שלי' }).locator('[data-a="dup"]').click(); await p.waitForFunction(() => document.querySelectorAll('.pj-list li').length === 3);
      ok((await p.locator('.pj-list').textContent()).includes('עותק'), 'copy named');
      // export one project (download)
      const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('.pj-list li', { hasText: 'דרך בטוחה' }).locator('[data-a="export"]').click()]);
      ok(/דרך בטוחה\.ads\.json$/.test(dl.suggestedFilename()), 'file name ' + dl.suggestedFilename());
      // move to trash, see it there, restore it
      await p.locator('.pj-list li', { hasText: 'החנות שלי' }).first().locator('[data-a="del"]').click(); await p.locator('.ui-modal-wrap').last().locator('footer .danger').click();
      await p.waitForFunction(() => document.querySelectorAll('.pj-list li').length === 2);
      await p.locator('[data-tab="trash"]').click(); await p.waitForSelector('[data-a="untrash"]'); eq(await p.locator('.pj-list li').count(), 1, 'one item in the trash');
      await p.locator('[data-a="untrash"]').click(); await p.waitForFunction(() => document.querySelector('[data-tab="trash"]').textContent.includes('(0)'));
      await p.locator('[data-tab="live"]').click(); await p.waitForSelector('[data-a="open"]'); eq(await p.locator('.pj-list li').count(), 3, 'restored from the trash');
      // trash again and delete for good
      await p.locator('.pj-list li', { hasText: 'עותק' }).locator('[data-a="del"]').click(); await p.locator('.ui-modal-wrap').last().locator('footer .danger').click();
      await p.locator('[data-tab="trash"]').click(); await p.locator('[data-a="purge"]').click({ timeout: 5000 }); await p.locator('.ui-modal-wrap').last().locator('footer .danger').click();
      await p.waitForFunction(() => document.querySelector('[data-tab="trash"]').textContent.includes('(0)'));
      eq((await list(p)).length, 2, 'two live after purge'); eq(await p.evaluate(async () => (await ADS.storage.listTrash()).length), 0, 'trash empty after purge');
      // deleting the OPEN project leaves a usable blank one and keeps the file in the trash
      await p.locator('[data-tab="live"]').click(); await p.waitForSelector('[data-a="open"]');
      await p.locator('.pj-list li', { has: p.locator('.pj-cur') }).locator('[data-a="del"]').click(); await p.locator('.ui-modal-wrap').last().locator('footer .danger').click();
      await p.waitForFunction(() => document.querySelectorAll('.pj-list li').length === 1);
      eq(await p.evaluate(async () => (await ADS.storage.listTrash()).length), 1, 'open project is in the trash');
      ok((await proj(p)).screens.length >= 1, 'studio still has a project');
      await shot(p, '19-projects');
      await p.context().close();
    });

    await test('B13 restore points + persisted undo history + recovery after an interrupted save', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      await p.evaluate(() => ADS.app.openExample('petcare')); const pid = (await proj(p)).id;
      await p.evaluate(() => ADS.storage.saveNow());
      // a restore point is made at the start of the session's first save; make one by hand, then change things
      await p.evaluate(() => ADS.storage.snapshot(ADS.store.project, 'manual'));
      const n0 = await p.evaluate(() => ADS.store.project.screens[0].elements.length);
      for (let i = 0; i < 3; i++) await addBtn(p, 10 + i * 10);
      await p.evaluate(() => ADS.storage.saveNow());
      eq(await p.evaluate(() => ADS.store.project.screens[0].elements.length), n0 + 3);
      await p.evaluate(() => ADS.app.openList()); await p.locator('.pj-list li').first().locator('[data-a="ver"]').click();
      await p.locator('.ui-modal-wrap').last().locator('li').first().waitFor({ timeout: 5000 });
      await p.locator('.ui-modal-wrap').last().locator('[data-a="here"]').last().click();
      await p.waitForFunction((n) => ADS.store.project.screens[0].elements.length === n, n0);
      await p.evaluate(() => ADS.store.undo()); eq(await p.evaluate(() => ADS.store.project.screens[0].elements.length), n0 + 3, 'restoring a version is one undoable step');
      await p.evaluate(() => ADS.store.redo());
      // open as copy leaves the original alone
      const before = (await list(p)).length;
      await p.evaluate(() => ADS.app.openList()); await p.locator('.pj-list li').first().locator('[data-a="ver"]').click(); await p.locator('.ui-modal-wrap').last().locator('[data-a="copy"]').first().click({ timeout: 5000 });
      await p.waitForFunction((pid) => ADS.store.project.id !== pid, pid); eq((await list(p)).length, before + 1);
      await p.evaluate((pid) => ADS.app.openSaved(pid), pid);

      // persisted undo history: make edits, let the history be written, reload, undo them
      const n1 = await p.evaluate(() => ADS.store.project.screens[0].elements.length); const h0 = await p.evaluate(() => ADS.store.history.size());
      for (let i = 0; i < 3; i++) await addBtn(p, 50 + i);
      await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); }); await p.waitForTimeout(600);
      await p.reload(); await p.waitForSelector('html[data-ads-ready="1"]');
      await p.waitForFunction(() => ADS.store.history.canUndo(), null, { timeout: 5000 });
      eq(await p.evaluate(() => ADS.store.project.screens[0].elements.length), n1 + 3);
      const steps = (await p.evaluate(() => ADS.store.history.size())) - h0; ok(steps >= 3, 'persisted steps ' + steps);
      for (let i = 0; i < steps; i++) await p.evaluate(() => ADS.store.undo());
      eq(await p.evaluate(() => ADS.store.project.screens[0].elements.length), n1, 'undo works after a reload');
      for (let i = 0; i < steps; i++) await p.evaluate(() => ADS.store.redo());
      eq(await p.evaluate(() => ADS.store.project.screens[0].elements.length), n1 + 3, 'redo too');

      // interrupted save: the database write never completes, the page closes -> emergency copy is used on the next start
      await p.evaluate(() => ADS.storage.saveNow());
      await p.evaluate(() => { ADS.storage.put = () => new Promise(() => {}); });
      await p.evaluate(() => { ADS.store.change('lost?', () => { ADS.store.project.name = 'Recovered-Name'; }); window.dispatchEvent(new Event('pagehide')); });
      await p.reload(); await p.waitForSelector('html[data-ads-ready="1"]'); await p.waitForTimeout(300);
      eq((await proj(p)).name, 'Recovered-Name', 'rebuilt from the emergency copy');
      await p.evaluate(() => ADS.storage.saveNow());
      eq((await stored(p, pid)).name, 'Recovered-Name', 'and written to the database again');
      eq(await p.evaluate(() => ADS.storage.recovered), null);
      await p.context().close();
    });
  };
};
