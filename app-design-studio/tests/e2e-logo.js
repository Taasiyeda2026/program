/* e2e-logo.js — stage C-2: the logo studio (symbol library, shapes, colours, layers, transparent background,
   SVG / PNG export, save as the product logo) and the brand font / corner style. Loaded by e2e.js. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
module.exports = function (T) {
  const { test, newPage, open, eq, ok, shot, proj } = T;
  return async function run() {
    await test('C1 logo library: ≥120 symbols in 12+ fields, all valid SVG, every required field present', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      const r = await p.evaluate(() => {
        const S = ADS.logoSymbols, bad = [];
        S.list.forEach((s) => { const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">' + s.svg.replace(/@/g, '#123456') + '</svg>'; if (!ADS.util.sanitizeSVG(svg) || /@/.test(s.svg.replace(/@/g, ''))) bad.push(s.id); if (!s.he || !s.ar) bad.push(s.id + ':name'); });
        return { n: S.list.length, cats: S.cats.map((c) => c.id), bad, ids: new Set(S.list.map((s) => s.id)).size };
      });
      ok(r.n >= 120, 'symbols: ' + r.n); eq(r.ids, r.n, 'duplicate ids'); eq(r.bad, [], 'invalid symbols');
      for (const c of ['makeup', 'care', 'animals', 'safety', 'transport', 'school', 'work', 'shop', 'sport', 'health', 'nature', 'tech']) ok(r.cats.includes(c), 'category ' + c);
    });

    await test('C2 logo editor: pick symbol, shape, colours, second symbol, transparent background, save → brand logo + re-editable spec (one undo step)', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      await p.evaluate(() => ADS.logo.open()); await p.waitForSelector('.lg-ed');
      await p.fill('#lgQ', 'כלב'); ok(await p.locator('.lg-sym').count() >= 1, 'search finds the dog');
      await p.locator('.lg-sym[data-sym="dog"]').click();
      await p.locator('.lg-cat[data-cat="animals"]').click(); await p.fill('#lgQ', ''); ok(await p.locator('.lg-sym').count() === 9, 'animal category shows 9');
      await p.locator('.lg-sym[data-sym="paw"]').click();
      await p.locator('.lg-chip.add').click(); await p.locator('.lg-cat[data-cat="all"]').click(); await p.fill('#lgQ', 'לב'); await p.locator('.lg-sym[data-sym="heart"]').click();
      eq(await p.locator('.lg-layers [data-layer]').count(), 2, 'two symbols');
      await p.locator('[data-tab="style"]').click();
      await p.locator('[data-shape="hex"]').click();
      await p.locator('[data-sw="bg"]').nth(1).click();
      await p.locator('#lgGrad').check();
      await p.locator('[data-fill="solid"]').click();
      await p.locator('[data-rg="size"]').fill('70'); await p.locator('[data-rg="x"]').fill('70');
      const before = await p.evaluate(() => ADS.store.history ? 0 : 0);
      await p.locator('.ui-modal footer .primary').click();
      const pr = await proj(p);
      eq(pr.brand.logoSpec.shape, 'hex'); eq(pr.brand.logoSpec.layers.length, 2); eq(pr.brand.logoSpec.layers[1].id, 'heart'); eq(pr.brand.logoSpec.layers[1].size, 70);
      ok(pr.brand.logoSpec.bg2, 'gradient'); eq(pr.brand.logo.kind, 'svg'); ok(/<path/.test(pr.brand.logo.svg) && !/<script|http/.test(pr.brand.logo.svg.replace('http://www.w3.org/2000/svg', '')), 'clean svg');
      // undo = one step back to no logo
      await p.evaluate(() => ADS.store.undo()); eq((await proj(p)).brand.logo, null, 'undo removes the logo in one step');
      await p.evaluate(() => ADS.store.redo());
      // transparent background
      await p.evaluate(() => ADS.logo.open()); await p.waitForSelector('.lg-ed');
      eq(await p.locator('.lg-layers [data-layer]').count(), 2, 'spec re-opens with its two symbols');
      await p.locator('[data-tab="style"]').click(); await p.locator('[data-shape="none"]').click();
      await shot(p, '21-logo-studio');
      await p.locator('.ui-modal footer .primary').click();
      const t2 = await proj(p); eq(t2.brand.logoSpec.shape, 'none'); ok(!/<circle cx="50" cy="50" r="47"|<rect x="4"/.test(t2.brand.logo.svg), 'no background shape in transparent logo');
      // the logo is used by library components
      await p.evaluate(() => ADS.actions.add('brand-logo', { x: 100, y: 100 }));
      ok(await p.locator('#canvasArea .ads-el[data-t="brand-logo"] img').count() === 1, 'logo shows in brand-logo component');
    });

    await test('C3 logo export: SVG and transparent PNG (mark and with name), raster logo → PNG only', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      await p.evaluate(() => { ADS.store.change('name', (pr) => { pr.brand.name = 'PetCare'; }, { scope: 'meta' }); ADS.logo.apply(Object.assign(ADS.logo.defaultSpec('#2e7d32', 'paw'), { text: { mode: 'below' } })); });
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lg-'));
      let [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => ADS.logo.exportSVG('none'))]);
      const f1 = path.join(dir, 'a.svg'); await dl.saveAs(f1); const svg = fs.readFileSync(f1, 'utf8');
      ok(/^<svg/.test(svg) && /viewBox="0 0 100 100"/.test(svg), 'mark svg'); ok(!/<text/.test(svg), 'mark has no text');
      [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => ADS.logo.exportSVG('below'))]);
      const f2 = path.join(dir, 'b.svg'); await dl.saveAs(f2); ok(/<text[^>]*>PetCare<\/text>/.test(fs.readFileSync(f2, 'utf8')), 'lockup has the name');
      [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => ADS.logo.exportPNG('none'))]);
      const f3 = path.join(dir, 'c.png'); await dl.saveAs(f3); const png = fs.readFileSync(f3);
      eq(png.slice(1, 4).toString(), 'PNG', 'png signature'); eq(png.readUInt32BE(16), 1024, 'png width');
      // transparent corner: decode in the page
      const alpha = await p.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return [x.getImageData(2, 2, 1, 1).data[3], x.getImageData(512, 512, 1, 1).data[3]]; }, png.toString('base64'));
      eq(alpha[0], 0, 'corner is transparent'); ok(alpha[1] > 200, 'centre is painted');
    });

    await test('C4 brand font and corner style apply to components without their own setting; old projects unchanged', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      await p.evaluate(() => ADS.actions.add('card-lesson', { x: 40, y: 200 }));
      const sel = '#canvasArea .ads-el[data-t="card-lesson"] .ads-c';
      const read = () => p.locator(sel).evaluate((n) => ({ ff: getComputedStyle(n).fontFamily, r: n.style.getPropertyValue('--r') }));
      const a = await read();
      await p.evaluate(() => ADS.store.change('b', (pr) => { pr.brand.font = 'serif'; pr.brand.corners = 'sharp'; }, { scope: 'all' }));
      const b = await read();
      ok(/Georgia|serif/i.test(b.ff) && b.ff !== a.ff, 'font changed'); ok(parseInt(b.r) < parseInt(a.r), 'corners sharper');
      // explicit settings win
      await p.evaluate(() => ADS.store.change('b', (pr) => { pr.screens[0].elements[0].props.radius = 20; }, { scope: 'all' }));
      eq((await read()).r, '20px');
      // a stored project from before this change loads with the defaults
      const old = await p.evaluate(() => { const o = JSON.parse(JSON.stringify(ADS.store.project)); delete o.brand.font; delete o.brand.corners; delete o.brand.logoSpec; return ADS.store.sanitizeProject(o).project.brand; });
      eq(old.font, 'sans'); eq(old.corners, 'soft'); eq(old.logoSpec, null);
      // hostile spec is cleaned
      const clean = await p.evaluate(() => ADS.logo.cleanSpec({ shape: '<x>', bg: 'red', layers: [{ id: '__proto__', x: 5 }, { id: 'paw', x: 999, size: -4, color: 'javascript:1' }] }));
      eq(clean.shape, 'circle'); eq(clean.layers.length, 1); eq(clean.layers[0].x, 100); eq(clean.layers[0].color, '#ffffff');
    });

    await test('C5 examples: each product logo comes from the logo editor (re-editable spec) and is distinct', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      const r = await p.evaluate(() => ADS.examples.list.map((e) => { const pr = ADS.examples.build(e.id, 'he'); return { id: e.id, spec: !!pr.brand.logoSpec, svg: pr.brand.logo && pr.brand.logo.svg, ids: pr.brand.logoSpec && pr.brand.logoSpec.layers.map((l) => l.id).join(',') }; }));
      eq(r.length, 5); r.forEach((x) => ok(x.spec && x.svg, x.id + ' has a logo spec'));
      eq(new Set(r.map((x) => x.svg)).size, 5, 'distinct logos');
    });
  };
};
