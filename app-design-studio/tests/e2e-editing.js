/* e2e-editing.js — stage B acceptance tests of the editing engine: rotation, nested groups, moving between screens,
   text auto-fit, smart guides / equal spacing, keyboard model. Loaded by e2e.js. */
'use strict';
module.exports = function (T) {
  const { test, newPage, open, eq, ok, shot, proj } = T;

  /* screen coordinates -> page coordinates of the active frame */
  const toPage = (p, x, y) => p.evaluate(([x, y]) => { const f = document.querySelector('.frame.active .screen-wrap').getBoundingClientRect(); const k = f.width / 390; return { x: f.left + x * k, y: f.top + y * k, k }; }, [x, y]);
  const elOf = (p, i) => p.evaluate((i) => JSON.parse(JSON.stringify(ADS.store.screen().elements[i])), i);
  const add = (p, type, o) => p.evaluate(([type, o]) => { const el = ADS.actions.add(type, o); if (o && o.w) ADS.store.change('size', () => { el.w = o.w; el.h = o.h || el.h; }); return el.id; }, [type, o]);

  return async function run() {
    /* ---------- rotation ---------- */
    await test('B1 rotation: handle drag (Shift = 15° steps), numeric field, 90° buttons, keyboard, rotated resize keeps the opposite edge', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      const id = await add(p, 'btn-filled', { x: 120, y: 300, w: 140, h: 48 });
      await p.evaluate((id) => ADS.store.select([id]), id);
      const h = p.locator('.frame.active .rot-h'); ok(await h.count() === 1, 'no rotation handle');
      const hb = await h.boundingBox(); const c = await toPage(p, 190, 324);
      // drag the handle (above the centre) to the right of the centre = +90°
      await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await p.mouse.down();
      await p.keyboard.down('Shift');
      await p.mouse.move(c.x + 120 * c.k, c.y, { steps: 6 }); await p.mouse.up(); await p.keyboard.up('Shift');
      let e = await elOf(p, 0); ok(Math.abs(e.rot - 90) < 0.6, 'rotate by handle: ' + e.rot);
      eq(e.x, 120); eq(e.y, 300, 'single element keeps its position while rotating');
      ok((await p.locator('.frame.active .ads-el').first().evaluate((n) => n.style.transform)).includes('rotate(90deg)'), 'DOM transform');
      await p.evaluate(() => ADS.store.undo()); eq((await elOf(p, 0)).rot, 0, 'undo rotation');
      await p.evaluate(() => ADS.store.redo());
      // numeric field
      await p.locator('#propBody [data-rotset]').fill('30'); eq((await elOf(p, 0)).rot, 30);
      await p.locator('#propBody [data-rotreset]').click(); eq((await elOf(p, 0)).rot, 0);
      await p.locator('#propBody [data-rotby="90"]').click(); eq((await elOf(p, 0)).rot, 90);
      // keyboard
      await p.locator('#canvasArea').focus(); await p.keyboard.press('Period'); await p.keyboard.press('Shift+Period'); eq((await elOf(p, 0)).rot, 106);
      await p.locator('#propBody [data-rotset]').fill('90');
      // rotated resize: the "west" edge (local) must stay where it is in the world
      const before = await elOf(p, 0), a = before.rot * Math.PI / 180;
      const west = (e) => { const cx = e.x + e.w / 2, cy = e.y + e.h / 2; return { x: cx - Math.cos(a) * e.w / 2, y: cy - Math.sin(a) * e.w / 2 }; };
      const w0 = west(before);
      const eh = await p.locator('.frame.active .hdl-e').boundingBox(); const k = (await toPage(p, 0, 0)).k;
      await p.mouse.move(eh.x + eh.width / 2, eh.y + eh.height / 2); await p.mouse.down();
      await p.mouse.move(eh.x + eh.width / 2, eh.y + eh.height / 2 + 40 * k, { steps: 5 }); await p.mouse.up();
      const after = await elOf(p, 0), w1 = west(after);
      ok(after.w > before.w + 30 && after.w < before.w + 50, 'width grew along the rotated axis: ' + after.w);
      ok(Math.hypot(w0.x - w1.x, w0.y - w1.y) < 1.5, 'opposite edge moved: ' + JSON.stringify([w0, w1]));
      eq(after.h, before.h);
      // several elements: rotate around the common centre, rotation-aware align
      const id2 = await add(p, 'btn-outline', { x: 40, y: 500, w: 100, h: 40 }), id3 = await add(p, 'btn-outline', { x: 250, y: 500, w: 100, h: 40 });
      await p.evaluate(([a, b]) => ADS.store.select([a, b]), [id2, id3]);
      const mid0 = await p.evaluate(() => { const b = ADS.actions.boundsOf(ADS.store.selected()); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; });
      await p.locator('#propBody [data-rotby="90"]').click();
      const els = await p.evaluate(() => ADS.store.selected().map((e) => ({ x: e.x, y: e.y, rot: e.rot, w: e.w, h: e.h })));
      ok(els.every((e) => e.rot === 90), 'both rotated'); ok(Math.abs((els[0].y + els[0].h / 2) - (els[1].y + els[1].h / 2)) > 150, 'positions orbit the centre: the pair is now vertical');
      const mid1 = await p.evaluate(() => { const b = ADS.actions.boundsOf(ADS.store.selected()); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; });
      ok(Math.hypot(mid0.x - mid1.x, mid0.y - mid1.y) < 1.5, 'common centre preserved');
      await p.locator('#propBody [data-align="left"]').click();
      const lefts = await p.evaluate(() => ADS.store.selected().map((e) => ADS.actions.bounds(e).x)); ok(Math.abs(lefts[0] - lefts[1]) < 0.2, 'align uses visual bounds: ' + lefts);
      // survives export / import
      const rt = await p.evaluate(() => ADS.store.sanitizeProject(JSON.parse(JSON.stringify(ADS.store.project))).project.screens[0].elements.map((e) => e.rot));
      ok(rt.filter((r) => r === 90).length >= 3, 'rotation survives sanitize');
      await shot(p, '15-rotation');
      await p.context().close();
    });

    /* ---------- nested groups ---------- */
    await test('B2 nested groups: group of groups, enter/exit, selection levels, ungroup one level, copy/paste, undo, sanitize', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      const ids = [];
      for (let i = 0; i < 4; i++) ids.push(await add(p, 'btn-filled', { x: 30, y: 120 + i * 70, w: 120, h: 44 }));
      const st = (f, a) => p.evaluate(f, a);
      await st((ids) => { ADS.store.select([ids[0], ids[1]]); ADS.actions.group(); }, ids);
      await st((ids) => { ADS.store.select([ids[0], ids[2]]); ADS.actions.group(); }, ids);   // selecting ids[0] selects its whole inner group → outer group of {inner, el3}
      let sc = (await proj(p)).screens[0];
      const g1 = sc.elements[0].group, g2 = sc.groups[g1];
      ok(g1 && g2 && sc.groups[g2] === null, 'nested structure ' + JSON.stringify(sc.groups));
      eq(sc.elements[2].group, g2, 'el3 sits directly in the outer group'); eq(sc.elements[1].group, g1); ok(!sc.elements[3].group, 'el4 ungrouped');
      eq(await st(() => ADS.store.sel.length), 3, 'whole outer group selected');
      // click on el1 selects all three; double-click enters outer group; again enters inner group
      const pt = await toPage(p, 90, 142);
      await p.mouse.click(pt.x, pt.y); eq(await st(() => ADS.store.sel.length), 3, 'click selects top-level unit');
      await p.mouse.dblclick(pt.x, pt.y); eq(await st(() => ADS.store.sel.length), 2, 'entered outer group → inner group unit');
      eq(await st(() => ADS.store.focus !== null), true); ok(await p.locator('.frame.active .sel-focus').count() === 1, 'focus frame');
      await p.mouse.dblclick(pt.x, pt.y);
      // third double click on a plain element edits its text (the inner group was entered by the second one)
      eq(await st(() => ADS.store.sel.length), 1, 'inside inner group a single element is selected');
      await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
      eq(await st(() => ADS.store.focus), null, 'Esc leaves the groups');
      // ungroup removes one level only
      await st((ids) => { ADS.store.select([ids[0]]); ADS.actions.ungroup(); }, ids);
      sc = (await proj(p)).screens[0];
      eq(sc.elements[2].group, null, 'el3 free'); eq(sc.elements[0].group, g1, 'inner group intact'); ok(!(g2 in sc.groups), 'outer group removed');
      await p.evaluate(() => ADS.store.undo());
      sc = (await proj(p)).screens[0]; eq(sc.groups[g1], g2, 'undo restores nesting');
      await p.evaluate(() => ADS.store.redo());
      // copy / paste keeps structure with fresh ids
      await st((ids) => { ADS.store.select([ids[0]]); ADS.actions.copy(); ADS.actions.paste(); }, ids);
      sc = (await proj(p)).screens[0];
      eq(sc.elements.length, 6); const pasted = sc.elements.slice(4);
      ok(pasted[0].group && pasted[0].group === pasted[1].group && pasted[0].group !== g1, 'pasted group has a new id');
      // lock / hide act on the whole top-level group
      await st((ids) => ADS.actions.toggle('locked', [ids[0]]), ids);
      sc = (await proj(p)).screens[0]; ok(sc.elements[0].locked && sc.elements[1].locked, 'lock applies to group');
      // bad data is repaired
      const fixed = await p.evaluate(() => { const raw = JSON.parse(JSON.stringify(ADS.store.project)); raw.screens[0].groups = { grp_aaa: 'grp_bbb', grp_bbb: 'grp_aaa', grp_orphan: null }; raw.screens[0].elements[0].group = 'grp_aaa'; raw.screens[0].elements[1].group = 'grp_bbb'; return ADS.store.sanitizeProject(raw).project.screens[0].groups; });
      ok(!('grp_orphan' in fixed) && (fixed.grp_aaa === null || fixed.grp_bbb === null), 'cycle / orphan repaired ' + JSON.stringify(fixed));
      // v1 projects (no groups map) still load
      const v1 = await p.evaluate(() => { const raw = JSON.parse(JSON.stringify(ADS.store.project)); raw.schema = 1; raw.screens.forEach((s) => delete s.groups); return ADS.store.sanitizeProject(raw).project.screens[0].groups; });
      ok(v1 && Object.keys(v1).length >= 1, 'schema 1 data migrates');
      await p.context().close();
    });

    /* ---------- between screens ---------- */
    await test('B3 move elements between screens: properties menu, drop on a thumbnail, drag to another frame (all-screens view); groups keep together; undo', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      await p.locator('#scrAdd').click();                       // screen 2 (active)
      const s1 = await p.evaluate(() => ADS.store.project.screens[0].id), s2 = await p.evaluate(() => ADS.store.project.screens[1].id);
      await p.evaluate((s) => ADS.store.setActive(s), s1);
      const a = await add(p, 'btn-filled', { x: 100, y: 200, w: 160, h: 48 }), b = await add(p, 'btn-outline', { x: 100, y: 300, w: 160, h: 48 });
      // 1. properties dropdown
      await p.evaluate((a) => ADS.store.select([a]), a);
      await p.locator('#propBody [data-moveto]').selectOption(s2);
      let pr = await proj(p); eq(pr.screens[0].elements.length, 1); eq(pr.screens[1].elements.length, 1); eq(pr.screens[1].elements[0].id, a);
      await p.evaluate(() => ADS.store.undo()); pr = await proj(p); eq(pr.screens[0].elements.length, 2, 'undo moves it back'); eq(pr.screens[1].elements.length, 0);
      // 2. drag onto the thumbnail of screen 2
      const pt = await toPage(p, 180, 224);
      const thumb = p.locator('.ui-scr[data-sid="' + s2 + '"] .ui-scr-thumb');
      await thumb.waitFor(); const th = await thumb.boundingBox();
      await p.mouse.move(pt.x, pt.y); await p.mouse.down(); await p.mouse.move(pt.x + 20, pt.y + 60, { steps: 4 });
      await p.mouse.move(th.x + th.width / 2, th.y + th.height / 2, { steps: 8 });
      ok(await p.locator('.ui-scr[data-sid="' + s2 + '"].drop').count() === 1, 'thumbnail highlights as drop target');
      await p.mouse.up();
      pr = await proj(p); eq(pr.screens[1].elements.length, 1, 'dropped on thumbnail'); eq(pr.screens[0].elements.length, 1); eq(pr.screens[1].elements[0].x, 100, 'position kept');
      // 3. all-screens view, drag across frames, with a group
      await p.evaluate(() => ADS.store.undo());
      await p.evaluate(([a, b]) => { ADS.store.select([a, b]); ADS.actions.group(); }, [a, b]);
      await p.locator('#btnMulti').click(); await p.waitForTimeout(150);
      const f2 = await p.locator('.frame[data-sid="' + s2 + '"] .screen-wrap').boundingBox();
      const src = await p.locator('.frame[data-sid="' + s1 + '"] .ads-el').first().boundingBox();
      await p.mouse.move(src.x + src.width / 2, src.y + src.height / 2); await p.mouse.down(); await p.mouse.move(src.x + src.width / 2 + 30, src.y + 30, { steps: 4 });
      await p.mouse.move(f2.x + f2.width / 2, f2.y + f2.height / 2, { steps: 10 });
      ok(await p.locator('.frame.drop').count() === 1, 'target frame highlighted');
      await p.mouse.up();
      pr = await proj(p); eq(pr.screens[0].elements.length, 0); eq(pr.screens[1].elements.length, 2, 'both group members moved');
      ok(pr.screens[1].elements[0].group && pr.screens[1].elements[0].group === pr.screens[1].elements[1].group, 'group kept');
      ok(Object.keys(pr.screens[1].groups).length === 1 && Object.keys(pr.screens[0].groups).length === 0, 'group registry moved with the elements');
      eq(await p.evaluate(() => ADS.store.activeId), s2, 'target screen became active');
      const xs = pr.screens[1].elements.map((e) => e.x); ok(xs.every((x) => x >= 0 && x <= 230), 'landed inside the screen ' + xs);
      await p.evaluate(() => ADS.store.undo()); pr = await proj(p); eq(pr.screens[0].elements.length, 2, 'undo');
      await p.context().close();
    });

    /* ---------- text auto-fit ---------- */
    await test('B4 text auto-fit: font size follows the component size, nothing overflows, survives export markup', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      const id = await add(p, 'btn-filled', { x: 40, y: 300, w: 300, h: 60 });
      await p.evaluate((id) => { ADS.store.select([id]); ADS.actions.setProp([id], 'text', 'כפתור ארוך מאוד'); }, id);
      await p.locator('#propBody [data-fit]').check();
      const fs = () => p.evaluate((id) => parseFloat(document.querySelector('.frame.active [data-id="' + id + '"] .ads-c').style.fontSize), id);
      const wide = await fs();
      await p.evaluate((id) => ADS.store.change('size', () => { const e = ADS.store.findEl(id).el; e.w = 120; }), id);
      const narrow = await fs();
      ok(wide > narrow && narrow >= 8, 'font shrinks with the box: ' + wide + ' vs ' + narrow);
      const overflow = await p.evaluate((id) => { const c = document.querySelector('.frame.active [data-id="' + id + '"] .ads-c'); return [c, ...c.querySelectorAll('*')].some((n) => !(n instanceof SVGElement) && (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1)); }, id);
      eq(overflow, false, 'no overflow after fitting');
      await p.evaluate((id) => ADS.store.change('size', () => { const e = ADS.store.findEl(id).el; e.w = 360; e.h = 120; }), id);
      ok(await fs() >= wide, 'bigger box → text is not smaller');
      const html = await p.evaluate((id) => ADS.registry.elementHTML(ADS.store.findEl(id).el, { project: ADS.store.project, mode: 'static', lang: 'he' }), id);
      ok(/font-size:\d+px/.test(html), 'export markup carries the computed size');
      await p.locator('#propBody [data-fit]').uncheck();
      ok((await p.evaluate((id) => ADS.store.findEl(id).el.props.fit, id)) === undefined, 'switching off removes the flag');
      await p.context().close();
    });

    /* ---------- smart guides ---------- */
    await test('B5 smart guides: equal spacing snaps with distance labels, existing gaps are reproduced', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      await p.evaluate(() => ADS.store.change('guides', (pr) => { pr.settings.snap = false; }));
      await add(p, 'btn-filled', { x: 20, y: 200, w: 80, h: 40 }); await add(p, 'btn-filled', { x: 240, y: 200, w: 80, h: 40 });
      const mid = await add(p, 'btn-filled', { x: 140, y: 200, w: 80, h: 40 });
      await p.evaluate((id) => ADS.store.select([id]), mid);
      const pt = await toPage(p, 180, 220);
      await p.mouse.move(pt.x, pt.y); await p.mouse.down();
      await p.mouse.move(pt.x - 14 * pt.k, pt.y, { steps: 4 });
      await p.mouse.move(pt.x - 7 * pt.k, pt.y, { steps: 3 });
      ok(await p.locator('.frame.active .gm.eq').count() === 2, 'two equal-gap labels while dragging');
      const labels = await p.locator('.frame.active .gm b').allTextContents(); eq(labels, ['30', '30']);
      await p.mouse.up();
      eq((await elOf(p, 2)).x, 130, 'snapped to the middle (gap 30 on both sides)');
      // reproducing an existing gap: a fourth element dragged next to the last one
      const e4 = await add(p, 'btn-filled', { x: 20, y: 400, w: 80, h: 40 }); await add(p, 'btn-filled', { x: 160, y: 400, w: 80, h: 40 });  // gap 60 between them
      const e6 = await add(p, 'btn-filled', { x: 20, y: 600, w: 80, h: 40 }); const e7 = await add(p, 'btn-filled', { x: 150, y: 600, w: 80, h: 40 });
      await p.evaluate((id) => ADS.store.select([id]), e7);
      const q = await toPage(p, 190, 620);
      await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.mouse.move(q.x + 6 * q.k, q.y, { steps: 3 }); await p.mouse.move(q.x + 11 * q.k, q.y, { steps: 3 }); await p.mouse.up();
      eq((await p.evaluate((id) => ADS.store.findEl(id).el.x, e7)), 160, 'same gap as the pair above (60)');
      await p.context().close();
    });

    /* ---------- keyboard ---------- */
    await test('B6 keyboard: Tab walks the elements, arrows move, Alt+arrows resize, Enter edits, live region, help dialog, no trap', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      const a = await add(p, 'btn-filled', { x: 40, y: 150, w: 140, h: 44 }), b = await add(p, 'btn-outline', { x: 40, y: 300, w: 140, h: 44 }), c = await add(p, 'text-title', { x: 40, y: 450, w: 200, h: 40 });
      await p.evaluate(() => ADS.store.select([]));
      await p.locator('#canvasArea').focus();
      ok(await p.locator('#canvasArea').getAttribute('aria-label'), 'canvas has an accessible name');
      await p.keyboard.press('Tab'); eq(await p.evaluate(() => ADS.store.sel), [a], 'first element in reading order');
      await p.keyboard.press('Tab'); eq(await p.evaluate(() => ADS.store.sel), [b]);
      await p.keyboard.press('Shift+Tab'); eq(await p.evaluate(() => ADS.store.sel), [a]);
      await p.waitForTimeout(350); ok((await p.locator('#a11yLive').textContent()).length > 3, 'selection is announced');
      await p.keyboard.press('ArrowRight'); await p.keyboard.press('Shift+ArrowDown'); let e = await elOf(p, 0); eq([e.x, e.y], [41, 160]);
      await p.keyboard.press('Alt+ArrowRight'); await p.keyboard.press('Alt+Shift+ArrowDown'); e = await elOf(p, 0); eq([e.w, e.h], [141, 54]);
      await p.keyboard.press('Comma'); eq((await elOf(p, 0)).rot, -1);
      await p.keyboard.press('Control+z'); eq((await elOf(p, 0)).rot, 0);
      await p.keyboard.press('Enter'); ok(await p.locator('.inline-edit').count() === 1, 'Enter edits the text'); await p.keyboard.press('Escape');
      ok(await p.locator('.inline-edit').count() === 0);
      await p.keyboard.press('Shift+Slash'); ok(await p.locator('.ui-keys li').count() >= 8, 'keyboard help opens with ?'); await p.keyboard.press('Escape');
      // not a trap: Tab through the rest and out
      await p.evaluate((c) => ADS.store.select([c]), c); await p.locator('#canvasArea').focus();
      await p.keyboard.press('Tab'); ok(await p.evaluate(() => document.activeElement.id !== 'canvasArea'), 'focus leaves the canvas after the last element');
      // layers list: arrow keys move focus, Enter selects, Alt+arrow reorders
      await p.locator('#propPanel .ptab[data-tab="layers"]').click();
      await p.locator('#layersBody .ui-layer').first().focus(); await p.keyboard.press('ArrowDown');
      ok(await p.evaluate(() => document.activeElement.classList.contains('ui-layer') && document.activeElement.dataset.id), 'layer focus moved');
      await p.keyboard.press('Enter'); eq((await p.evaluate(() => ADS.store.sel)).length, 1);
      const before = await p.evaluate(() => ADS.store.screen().elements.map((e) => e.id));
      await p.keyboard.press('Alt+ArrowUp'); const after = await p.evaluate(() => ADS.store.screen().elements.map((e) => e.id)); ok(JSON.stringify(before) !== JSON.stringify(after), 'Alt+Up reorders');
      await p.context().close();
    });

    /* ---------- library ---------- */
    await test('B7 library: category navigation, search, compact previews, editable components and tab scroll', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      const total = await p.evaluate(() => ADS.registry.list.length); ok(total >= 260, 'component count ' + total);
      eq(await p.locator('.lib-category').count(), 20, 'all categories have tiles');
      eq(await p.locator('#libList [data-type]').count(), 0, 'the starting view shows categories');
      const category = id => p.locator('#libPanel [data-cat="' + id + '"]').click();
      const back = p.locator('#libBack');
      const search = p.locator('#libSearch');
      await category('menus');
      const heading = p.locator('#libHeading');
      eq((await heading.textContent()).trim(), 'תפריטים');
      eq(await heading.locator('.ico').count(), 1);
      eq(await p.locator('.lib-category').count(), 0, 'the grid is replaced');
      eq(await p.locator('#libBody').evaluate(el => el.scrollTop), 0, 'category starts at the top');
      ok(await search.isVisible(), 'search stays available');
      eq(await p.locator('#libList [data-type]').count(), await p.evaluate(() => ADS.registry.byCat('menus').length), 'only menu components');
      await search.fill('btn-filled');
      eq(await p.locator('#libList [data-type]').count(), 0, 'search within the selected category');
      await back.click();
      await search.fill('btn-filled');
      eq(await p.locator('#libList [data-type]').count(), 1, 'search all categories from the landing view');
      await back.click();
      const categoryIds = await p.locator('.lib-category').evaluateAll(cards => cards.map(card => card.dataset.cat));
      const registered = [];
      for (const id of categoryIds) {
        await category(id);
        registered.push(...await p.locator('#libList [data-type]').evaluateAll(cards => cards.map(card => card.dataset.type)));
        await back.click();
      }
      eq(new Set(registered).size, total, 'all registered components are available');
      eq(await p.locator('#libPanel [data-fav],#libPanel [data-cat="__recent"],#libPanel [data-cat="__fav"]').count(), 0);
      await category('menus');
      await p.locator('.lib-options summary').click();
      const menu = p.locator('.ui-item[data-type="menu-dropdown"] .ui-prev');
      eq(await p.locator('[data-size]').count(),0,'size selection removed');
      ok((await menu.boundingBox()).height <= 64,'compact menu preview');
      await back.click();
      // light / dark version: previews and inserted elements carry the tone
      await category('buttons');
      await p.locator('#libPanel [data-tone="dark"]').click();
      ok(await p.locator('.ui-prev.tone-dark').count() > 0, 'dark preview background');
      await p.locator('.ui-item[data-type="btn-outline"]').click();
      eq((await elOf(p, (await proj(p)).screens[0].elements.length - 1)).props.tone, 'dark', 'inserted element is dark');
      const styleAttr = await p.locator('.frame.active .ads-el').last().locator('.ads-c').getAttribute('style'); ok(styleAttr.includes('--surface:#1d2740'), 'tone variables applied');
      await p.locator('#propBody [data-tone="light"]').click(); eq((await elOf(p, (await proj(p)).screens[0].elements.length - 1)).props.tone, 'light');
      await p.locator('#propBody [data-tone=""]').click(); ok((await elOf(p, (await proj(p)).screens[0].elements.length - 1)).props.tone === undefined, 'auto removes tone');
      // every new component renders in all three tones, with its own markup and without console errors
      const bad = await p.evaluate(() => { const out = []; const proj = ADS.store.project; for (const d of ADS.registry.list) for (const tone of [undefined, 'light', 'dark']) { for (const lang of ['he', 'ar']) { const props = ADS.registry.defaultProps(d, lang); if (tone) props.tone = tone; const html = ADS.registry.elementHTML({ id: 'z', type: d.id, x: 0, y: 0, w: d.w, h: d.h, props, link: null, itemTargets: [] }, { project: proj, mode: 'static', lang }); if (!html || html.includes('c-err')) out.push(d.id + ':' + lang + ':' + tone); } } return out; });
      eq(bad, [], 'components failing to render');
      await shot(p, '16-library');

      await back.click();
      await search.fill('a');
      const panel = p.locator('#libBody');
      const readLayout = () => panel.evaluate(el => ({ width: el.clientWidth, overflow: el.scrollWidth - el.clientWidth }));
      const layout = await readLayout();
      const scroll = amount => panel.evaluate((el, y) => {
        if (y !== undefined) el.scrollTop = y;
        return el.scrollTop;
      }, amount);
      const tab = id => p.locator('#libPanel [data-tab="' + id + '"]').click();
      const positions = [['components', await scroll(155)]];
      for (const id of ['templates', 'examples']) {
        await tab(id);
        eq(await scroll(), 0, id + ' starts at the top');
        eq(await readLayout(), layout, id + ' should use the same width as the library');
        const group = panel.locator(id === 'templates' ? '[data-template-group]' : '[data-example-group]');
        eq(await group.count(), 5, id + ' has five compact categories');
        await group.first().click();
        ok(await panel.locator('.gallery-back').isVisible(), id + ' has back navigation');
        ok(await panel.locator(id === 'templates' ? '[data-tpl-add]' : '[data-ex]').count() > 0, id + ' shows category contents');
        await panel.locator('.gallery-back').click();
        eq(await group.count(), 5, id + ' returns to categories');
        positions.push([id, await scroll(130)]);
      }
      ok(positions[0][1] > 0, 'component search has scrollable content');
      for (const [id, position] of positions) {
        await tab(id);
        eq(await scroll(), position, id + ' restores its independent scroll position');
      }
      await p.context().close();
    });
  };
};
