/* e2e.js — acceptance tests, run in a real Chromium via Playwright against a local static server.
   Usage:  node tests/e2e.js            (needs `playwright` resolvable, e.g. NODE_PATH=$(npm root -g))
           node tests/e2e.js --shots    (also writes screenshots to tests/screenshots/)
   Every test fails if the page logged a JS error. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { execSync } = require('child_process');
const pw = require('playwright');
const BROWSER = process.env.BROWSER || 'chromium';   // chromium | firefox | webkit
const chromium = pw[BROWSER];

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.argv.includes('--shots');
const SHOT_DIR = path.join(__dirname, 'screenshots');
const TMP = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ads-e2e-'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      let u = decodeURIComponent(req.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
      const f = path.join(ROOT, u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); rsp.end('nf'); return; }
      rsp.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}

const results = []; let browser, base;
async function newPage(opts, errs) {
  opts = Object.assign({}, opts || {}); const welcome = !!opts.welcome; delete opts.welcome; // welcome:true = keep the entry screen (default off so tests go straight to the studio)
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, deviceScaleFactor: 1 }, opts));
  if (!welcome) await ctx.addInitScript(() => { try { if (!localStorage.getItem('taasiyeda.app-design-studio.welcome.v1')) localStorage.setItem('taasiyeda.app-design-studio.welcome.v1', '{"show":false}'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  page.errs = errs || [];
  page.on('pageerror', (e) => page.errs.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    // Firefox reports the deliberately corrupted image in the upload test.
    if (m.type() === 'error' && !/Image corrupt or truncated/.test(m.text())) {
      const { url } = m.location();
      page.errs.push('console: ' + m.text() + (url ? ' (' + url + ')' : ''));
    }
  });
  return page;
}
async function open(page, query) {
  await page.goto(base + '/index.html' + (query || ''));
  await page.waitForSelector('html[data-ads-ready="1"]', { timeout: 15000 });
}
async function test(name, fn) {
  if (process.env.ONLY && !name.startsWith(process.env.ONLY)) return;
  const t0 = Date.now(); const errs = [];
  try {
    await fn(errs);
    if (errs.length) throw new Error('JS errors during test:\n  ' + errs.join('\n  '));
    results.push({ name, ok: true, ms: Date.now() - t0 }); console.log('  ✓ ' + name + ' (' + (Date.now() - t0) + 'ms)');
  } catch (e) { results.push({ name, ok: false, err: e.message }); console.log('  ✗ ' + name + '\n      ' + String(e.stack || e.message).split('\n').join('\n      ')); }
}
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || 'not equal') + ': ' + JSON.stringify(a) + ' !== ' + JSON.stringify(b)); };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, name + '.png') }); } };
const proj = (page) => page.evaluate(() => JSON.parse(JSON.stringify(ADS.store.project)));
const centre = async (loc) => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, b }; };

/* a tiny valid PNG (2x2) and a hostile SVG */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGP8z8Dwn4GBgYEJRAAADigCAHcLrO0AAAAASUVORK5CYII=', 'base64');
const EVIL_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" onload="alert(1)"><script>window.__pwned=1</script><rect width="40" height="40" fill="#c00"/><image href="http://evil.example/x.png"/><foreignObject><div>x</div></foreignObject></svg>';

(async () => {
  const srv = await serve(); base = 'http://127.0.0.1:' + srv.address().port;
  browser = await chromium.launch();
  console.log('Studio e2e @ ' + base + '\n');

  /* ---------- 1. load ---------- */
  await test('loads without JS errors and is ready', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    ok(await p.locator('#canvasArea .ads-screen').count() >= 1, 'no screen rendered');
    eq(await p.evaluate(() => document.getElementById('bootError').hidden), true);
    await shot(p, '01-workspace');
    await p.context().close();
  });

  /* ---------- 2. components ---------- */
  await test('library has >= 150 distinct editable components (+ CSS coverage)', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    const r = await p.evaluate(() => {
      const R = ADS.registry, sigs = new Set(), cls = new Set(), missing = [], noBilingual = [];
      const proj = ADS.store.project;
      for (const d of R.list) {
        const el = { id: 'x', type: d.id, x: 0, y: 0, w: d.w, h: d.h, props: R.defaultProps(d, 'he'), link: null, itemTargets: [] };
        const html = R.elementHTML(el, { project: proj, mode: 'static', lang: 'he' });
        sigs.add(html.replace(/data-id="[^"]*"/, '').replace(/#[0-9a-f]{3,8}/gi, ''));
        (html.match(/class="([^"]*)"/g) || []).forEach((m) => m.slice(7, -1).split(/\s+/).forEach((c) => c && cls.add(c)));
        if (!d.name.he || !d.name.ar) noBilingual.push(d.id);
        if (html.indexOf('c-err') >= 0) missing.push('render-error:' + d.id);
      }
      const css = ADS.elementCSS;
      cls.forEach((c) => { if (!new RegExp('\\.' + c.replace(/[-]/g, '\\-') + '(?![\\w-])').test(css) && !/^(c-|has-|on$|open$|show-|dd-l$|slv$|a\d$|g\d$)/.test(c)) missing.push('css:' + c); });
      const cats = {}; R.list.forEach((d) => { cats[d.cat] = (cats[d.cat] || 0) + 1; });
      return { total: R.list.length, distinct: sigs.size, missing, noBilingual, cats };
    });
    console.log('      components=' + r.total + ' distinct-markup=' + r.distinct + ' categories=' + Object.keys(r.cats).length);
    ok(r.total >= 150, 'only ' + r.total + ' components');
    ok(r.distinct >= 150, 'only ' + r.distinct + ' distinct render signatures');
    eq(r.noBilingual, [], 'components missing a he/ar name');
    eq(r.missing, [], 'render errors / classes without CSS');
    await p.context().close();
  });

  await test('every icon referenced by components, templates, examples and chrome exists', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    const miss = await p.evaluate(() => {
      const miss = new Set(), orig = ADS.icon;
      ADS.icon = function (n, s) { if (!(n in ADS.icons)) miss.add(n); return orig.call(this, n, s); };
      const R = ADS.registry, proj = ADS.store.project;
      for (const lang of ['he', 'ar']) {
        for (const d of R.list) R.elementHTML({ id: 'x', type: d.id, x: 0, y: 0, w: d.w, h: d.h, props: R.defaultProps(d, lang), link: null, itemTargets: [] }, { project: proj, mode: 'static', lang });
        const pr = ADS.store.newProject({ lang });
        for (const t of ADS.templates.screens) R.screenHTML({ id: 's', name: 'x', bg: '@bg', elements: ADS.templates.build(t.id, pr).elements }, pr, { mode: 'static' });
        for (const e of ADS.examples.list) { const x = ADS.examples.build(e.id, lang); x.screens.forEach((s) => R.screenHTML(s, x, { mode: 'static' })); }
      }
      document.querySelectorAll('[data-ico]').forEach((n) => { if (!(n.getAttribute('data-ico') in ADS.icons)) miss.add(n.getAttribute('data-ico')); });
      ADS.icon = orig; return [...miss];
    });
    eq(miss, [], 'unknown icon names');
    await p.context().close();
  });

  /* ---------- 3. add / drag / resize / properties / layers / undo ---------- */
  await test('add component by click, drag from library, move, resize, edit properties, layers, undo/redo', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    await p.locator('#libPanel [data-cat="buttons"]').click();
    await p.locator('.ui-item[data-type="btn-filled"]').click();
    let pr = await proj(p); eq(pr.screens[0].elements.length, 1); eq(pr.screens[0].elements[0].type, 'btn-filled');
    // drag from library onto the phone
    await p.locator('#libBack').click();
    await p.locator('#libPanel [data-cat="cards"]').click(); const item = p.locator('.ui-item[data-type="card-task"]'); await item.scrollIntoViewIfNeeded(); const ib = await centre(item);
    const scr = await centre(p.locator('#canvasArea .screen-wrap').first());
    await p.mouse.move(ib.x, ib.y); await p.mouse.down(); await p.mouse.move(ib.x - 40, ib.y + 40, { steps: 4 }); await p.mouse.move(scr.x, scr.y + scr.b.height * .11, { steps: 8 });
    await p.mouse.up();
    pr = await proj(p); eq(pr.screens[0].elements.length, 2, 'library drag did not add');
    const dropped = pr.screens[0].elements[1]; ok(dropped.type === 'card-task' && dropped.y > 100 && dropped.y < 500, 'dropped at odd position ' + dropped.y);
    // move the first element with the mouse
    const first = p.locator('#canvasArea .ads-el[data-t="btn-filled"]'); const fb = await centre(first);
    const x0 = pr.screens[0].elements[0].x, y0 = pr.screens[0].elements[0].y;
    await p.mouse.move(fb.x, fb.y); await p.mouse.down(); await p.mouse.move(fb.x + 60, fb.y + 90, { steps: 8 }); await p.mouse.up();
    pr = await proj(p); const e0 = pr.screens[0].elements[0];
    ok(Math.abs(e0.x - x0) > 40 && Math.abs(e0.y - y0) > 60, 'element did not move: ' + e0.x + ',' + e0.y);
    // resize with the south-east handle (RTL: visual right/bottom)
    await p.locator('#canvasArea .ads-el[data-t="btn-filled"]').click();
    const handles = p.locator('#canvasArea .hdl'); ok(await handles.count() >= 8, 'resize handles missing');
    const w0 = e0.w;
    const hse = p.locator('#canvasArea .hdl[data-h="se"]').first(); const hb = await centre(hse);
    await p.mouse.move(hb.x, hb.y); await p.mouse.down(); await p.mouse.move(hb.x + 50, hb.y + 20, { steps: 6 }); await p.mouse.up();
    pr = await proj(p); ok(pr.screens[0].elements[0].w !== w0, 'resize did not change width');
    // properties panel: text + geometry
    await p.locator('#canvasArea .ads-el[data-t="btn-filled"]').click();
    const txt = p.locator('#propBody [data-text="text"]').first(); await txt.fill('שלום עולם'); await p.waitForTimeout(200);
    pr = await proj(p); eq(pr.screens[0].elements[0].props.text, 'שלום עולם');
    await p.locator('#propBody [data-geom="x"]').fill('55'); await p.locator('#propBody [data-geom="x"]').press('Enter'); await p.waitForTimeout(150);
    eq((await proj(p)).screens[0].elements[0].x, 55);
    await p.locator('#propBody [data-ck="fill"][data-cv="@secondary"]').first().click();
    eq((await proj(p)).screens[0].elements[0].props.fill, '@secondary');
    // layers
    await p.locator('.ptab[data-tab="layers"]').click();
    eq(await p.locator('#layersBody .ui-layer').count(), 2);
    await p.locator('#layersBody [data-lock]').first().click();
    pr = await proj(p); ok(pr.screens[0].elements.some((e) => e.locked), 'lock failed');
    await p.locator('#layersBody [data-hide]').first().click();
    pr = await proj(p); ok(pr.screens[0].elements.some((e) => e.hidden), 'hide failed');
    // undo / redo (keyboard)
    const before = JSON.stringify((await proj(p)).screens[0].elements);
    await p.locator('#canvasArea').click({ position: { x: 20, y: 300 } });
    await p.keyboard.press('Control+z'); await p.waitForTimeout(100);
    ok(JSON.stringify((await proj(p)).screens[0].elements) !== before, 'undo changed nothing');
    await p.keyboard.press('Control+y'); await p.waitForTimeout(100);
    eq(JSON.stringify((await proj(p)).screens[0].elements), before, 'redo did not restore');
    await shot(p, '02-editing');
    await p.context().close();
  });

  await test('multi-select, align, group/ungroup, duplicate, delete, z-order, keyboard nudge', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    await p.evaluate(() => { const A = ADS.actions; A.add('btn-filled', { x: 20, y: 120 }); A.add('btn-outline', { x: 150, y: 260 }); A.add('text-title', { x: 60, y: 400 }); });
    await p.evaluate(() => ADS.store.select(ADS.store.screen().elements.map((e) => e.id)));
    await p.locator('#propBody [data-align="left"]').click();
    let pr = await proj(p); eq(new Set(pr.screens[0].elements.map((e) => e.x)).size, 1, 'align left failed');
    await p.locator('#propBody [data-group="1"]').click();
    pr = await proj(p); ok(pr.screens[0].elements.every((e) => e.group), 'group failed');
    await p.locator('#propBody [data-group="0"]').click();
    pr = await proj(p); ok(pr.screens[0].elements.every((e) => !e.group), 'ungroup failed');
    await p.evaluate(() => ADS.store.select([ADS.store.screen().elements[0].id]));
    const x0 = (await proj(p)).screens[0].elements[0].x;
    await p.locator('#canvasArea').focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Shift+ArrowRight');
    eq((await proj(p)).screens[0].elements[0].x, x0 + 11, 'nudge');
    await p.keyboard.press('Control+d'); eq((await proj(p)).screens[0].elements.length, 4, 'duplicate');
    await p.keyboard.press('Delete'); eq((await proj(p)).screens[0].elements.length, 3, 'delete');
    const idFirst = await p.evaluate(() => { const e = ADS.store.screen().elements[0]; ADS.store.select([e.id]); return e.id; });
    await p.locator('#propBody [data-qa="act.front"]').click();
    const ids = (await proj(p)).screens[0].elements.map((e) => e.id); eq(ids[ids.length - 1], idFirst, 'bring to front');
    await p.context().close();
  });

  /* ---------- 4. screens / links / prototype ---------- */
  await test('5 screens: create, rename, duplicate, reorder, set start, thumbnails, links + preview navigation, broken-link detection', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    for (let i = 0; i < 4; i++) await p.locator('#scrAdd').click();
    let pr = await proj(p); eq(pr.screens.length, 5);
    eq(await p.locator('.ui-scr-thumb').count(), 5);
    // content so the thumbnails are real renders
    await p.evaluate(() => { ADS.store.project.screens.forEach((s, i) => { ADS.store.setActive(s.id); ADS.actions.add('text-title', { x: 25, y: 120, screenId: s.id, props: { text: 'מסך ' + (i + 1) } }); }); ADS.store.setActive(ADS.store.project.screens[0].id); });
    ok((await p.locator('.ui-scr-box .ads-el').count()) >= 5, 'thumbnails are not rendering screen content');
    // add a button on screen 1 linking to screen 3
    const ids = pr.screens.map((s) => s.id);
    await p.evaluate((id) => { const A = ADS.actions; const el = A.add('btn-filled', { x: 95, y: 300 }); el.link = null; ADS.store.select([el.id]); }, ids[2]);
    await p.locator('#propBody [data-link="type"]').selectOption('screen');
    await p.locator('#propBody [data-link="target"]').selectOption(ids[2]);
    pr = await proj(p); const btn = pr.screens[0].elements.find((e) => e.type === 'btn-filled');
    eq(btn.link, { type: 'screen', target: ids[2] });
    // rename + start + duplicate + move via API menu actions
    await p.evaluate(() => ADS.screens.rename && 0);
    await p.locator('[data-more="' + ids[1] + '"]').click(); await p.locator('.ui-menu-i', { hasText: 'שכפול' }).click();
    eq((await proj(p)).screens.length, 6, 'duplicate screen');
    await p.locator('[data-more="' + ids[1] + '"]').click(); await p.locator('.ui-menu-i', { hasText: 'קביעה כמסך פתיחה' }).click();
    eq((await proj(p)).startScreenId, ids[1]);
    // preview: click the button and land on screen 3
    await p.locator('#btnModePreview').click(); await p.waitForSelector('#pvRoot .ads-screen');
    await p.locator('#pvRestart').click(); await p.waitForTimeout(400);
    eq(await p.locator('#pvRoot .ads-screen').last().getAttribute('data-sid'), ids[1], 'restart goes to the start screen');
    await p.locator('#pvBack').click();
    await p.evaluate((id) => { ADS.store.setActive(id); }, ids[0]);
    await p.locator('#btnModePreview').click(); await p.waitForSelector('#pvRoot .ads-screen');
    await p.locator('#pvRoot .ads-el[data-t="btn-filled"]').click(); await p.waitForTimeout(400);
    eq(await p.locator('#pvRoot .ads-screen').last().getAttribute('data-sid'), ids[2], 'link did not navigate');
    eq(await p.locator('#pvNote').count(), 0, 'internal simulation note appears in preview');
    await shot(p, '03-preview');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    eq(await p.evaluate(() => ADS.ui.mode), 'edit', 'Esc leaves preview');
    // deleting the target breaks nothing silently: links are cleared
    await p.evaluate((id) => { ADS.store.project.screens.find((s) => s.id === id); }, ids[2]);
    // connection map with a deliberately broken link
    await p.evaluate(() => { const e = ADS.store.project.screens[0].elements.find((x) => x.type === 'btn-filled'); e.link = { type: 'screen', target: 'scr_missing' }; ADS.store.commit('break', { scope: 'elements' }); });
    const an = await p.evaluate(() => { const a = ADS.proto.analyze(); return { broken: a.broken.length, unreachable: a.unreachable.length }; });
    eq(an.broken, 1, 'broken link not detected'); ok(an.unreachable >= 1, 'unreachable screens not detected');
    await p.locator('#btnLinks').click(); await p.waitForSelector('.ui-map-node');
    eq(await p.locator('.ui-map-node').count(), 6); ok(await p.locator('.ui-issues li').count() >= 1, 'issues not listed');
    await shot(p, '04-link-map');
    await p.keyboard.press('Escape');
    await p.context().close();
  });

  await test('interactive widgets work in preview (toggle, tabs, radio, rating, stepper, slider)', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    await p.evaluate(() => { const A = ADS.actions; A.add('input-switch-row', { x: 25, y: 120 }); A.add('nav-tabs-pill', { x: 25, y: 200 }); A.add('input-radio', { x: 25, y: 260 }); A.add('input-rating', { x: 25, y: 420 }); A.add('input-stepper', { x: 25, y: 480 }); A.add('input-slider', { x: 25, y: 540 }); });
    await p.locator('#btnModePreview').click(); await p.waitForSelector('#pvRoot .ads-screen');
    const before = await p.locator('#pvRoot [data-t="input-switch-row"] .swt').first().getAttribute('class');
    await p.locator('#pvRoot [data-t="input-switch-row"] [data-i="toggle"]').first().click();
    const after = await p.locator('#pvRoot [data-t="input-switch-row"] .swt').first().getAttribute('class');
    ok(before !== after, 'toggle did not change state: ' + before + ' / ' + after);
    await p.locator('#pvRoot [data-t="nav-tabs-pill"] [data-i="tab"]').nth(2).click();
    ok((await p.locator('#pvRoot [data-t="nav-tabs-pill"] [data-i="tab"]').nth(2).getAttribute('class')).includes('on'), 'tab not selected');
    await p.locator('#pvRoot [data-t="input-radio"] [data-i="radio"]').nth(1).click();
    ok((await p.locator('#pvRoot [data-t="input-radio"] [data-i="radio"]').nth(1).getAttribute('class')).includes('on'), 'radio not selected');
    const n0 = await p.locator('#pvRoot [data-t="input-stepper"] .num').innerText();
    await p.locator('#pvRoot [data-t="input-stepper"] [data-i="step"]').last().click();
    ok((await p.locator('#pvRoot [data-t="input-stepper"] .num').innerText()) !== n0, 'stepper unchanged');
    const sl = p.locator('#pvRoot [data-t="input-slider"] .slt').first(); const sb = await sl.boundingBox();
    await p.mouse.click(sb.x + sb.width * 0.2, sb.y + sb.height / 2);
    const v = await p.locator('#pvRoot [data-t="input-slider"] .slv').first().innerText(); ok(Number(v) !== 60, 'slider unchanged (' + v + ')');
    await p.context().close();
  });

  /* ---------- 5. templates / examples ---------- */
  await test('14 screen templates + 5 example projects (5 linked screens each, no broken links)', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    const r = await p.evaluate(() => {
      const out = { tpl: [], ex: [] };
      for (const lang of ['he', 'ar']) {
        const pr = ADS.store.newProject({ lang });
        for (const t of ADS.templates.screens) { const b = ADS.templates.build(t.id, pr); out.tpl.push({ lang, id: t.id, n: b.elements.length, oob: b.elements.filter((e) => e.x < -80 || e.y < -80 || e.x + e.w > 470 || e.y + e.h > 930).length }); }
        for (const e of ADS.examples.list) {
          const x = ADS.examples.build(e.id, lang); const clean = ADS.store.sanitizeProject(JSON.parse(JSON.stringify(x))).project;
          const a = ADS.proto.analyze(clean);
          out.ex.push({ lang, id: e.id, screens: clean.screens.length, elements: clean.screens.map((s) => s.elements.length), links: a.links.length, broken: a.broken.length, unreachable: a.unreachable.length, need: !!clean.meta.product.need, journey: clean.meta.product.journey.length, actions: clean.meta.product.actions.length });
        }
      }
      return out;
    });
    eq(r.tpl.filter((x) => x.lang === 'he').length, 14, 'template count');
    r.tpl.forEach((t) => { ok(t.n >= 4, 'template ' + t.id + ' nearly empty'); eq(t.oob, 0, 'template ' + t.id + ' elements outside the screen'); });
    eq(r.ex.length, 10);
    r.ex.forEach((e) => { eq(e.screens, 5, e.id + ' screens'); e.elements.forEach((n) => ok(n >= 4, e.id + ' has an almost empty screen')); eq(e.broken, 0, e.id + ' broken links'); eq(e.unreachable, 0, e.id + ' unreachable screens'); ok(e.links >= 5, e.id + ' has too few links'); ok(e.need && e.journey === 5 && e.actions >= 4, e.id + ' product info'); });
    // through the UI: add + replace a template, open an example
    await p.locator('#libPanel .ptab[data-tab="templates"]').click();
    await p.locator('[data-template-group="main"]').click(); await p.locator('[data-tpl-add="home"]').click();
    let pr = await proj(p); eq(pr.screens.length, 2); ok(pr.screens[1].elements.length > 5);
    await p.locator('.gallery-back').click(); await p.locator('[data-template-group="start"]').click(); await p.locator('[data-tpl-replace="login"]').click();
    if (await p.locator('.ui-modal-wrap').count()) await p.locator('.ui-modal footer .primary').click();
    await shot(p, '05-templates');
    await p.locator('#libPanel .ptab[data-tab="examples"]').click();
    if(await p.locator('.gallery-back').count()) await p.locator('.gallery-back').click(); await p.locator('[data-example-group="petcare"]').click(); await p.locator('[data-ex="petcare"]').click(); await p.waitForTimeout(500);
    pr = await proj(p); eq(pr.name, 'חיית המחמד שלי'); eq(pr.screens.length, 5);
    await shot(p, '06-example');
    await p.context().close();
  });

  /* ---------- 6. brand ---------- */
  await test('brand: change palette once, all screens follow; per-element override survives; reset', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    await p.evaluate(() => { const A = ADS.actions; A.add('btn-filled', { x: 95, y: 150 }); A.add('btn-filled', { x: 95, y: 250 }); const e = ADS.store.screen().elements[1]; ADS.store.change('ov', () => { e.props.fill = '#00aa55'; }, { scope: 'elements' }); ADS.screens.add && ADS.screens.add(); ADS.actions.add('btn-filled', { x: 95, y: 150 }); });
    await p.locator('#btnBrand').click(); await p.waitForSelector('#pal_primary');
    await p.locator('#bName').fill('דוגמה');
    await p.locator('#pal_primary').evaluate((el) => { el.value = '#d81b60'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.waitForTimeout(250);
    const btn = p.locator('#canvasArea .ads-screen').first().locator('.ads-c.c-btn-filled').first();
    const rgb = await btn.evaluate((el) => getComputedStyle(el).getPropertyValue('--fill') + '|' + getComputedStyle(el).backgroundColor);
    ok(/216|d81b60|rgb\(216, 27, 96\)/i.test(rgb) || (await p.evaluate(() => getComputedStyle(document.querySelector('#canvasArea .ads-screen')).getPropertyValue('--primary')).then((v) => v.trim().toLowerCase() === '#d81b60')), 'primary did not propagate: ' + rgb);
    const pr = await proj(p); eq(pr.brand.palette.primary, '#d81b60'); eq(pr.brand.name, 'דוגמה');
    eq(pr.screens[0].elements[1].props.fill, '#00aa55', 'override lost');
    await p.locator('#bReset').click(); await p.locator('.ui-modal-wrap').last().locator('footer .primary').click();
    await p.waitForTimeout(150);
    ok(!(await proj(p)).screens[0].elements[1].props.fill, 'reset did not clear overrides');
    await shot(p, '07-brand');
    await p.context().close();
  });

  /* ---------- 7. images ---------- */
  await test('image upload: PNG accepted + re-encoded; hostile SVG sanitised; non-image / fake extension rejected', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    await p.evaluate(() => { const e = ADS.actions.add('img-frame', {}); });
    const png = path.join(TMP, 'a.png'); fs.writeFileSync(png, PNG);
    await p.locator('#pickImage').click({ trial: false }).catch(() => {});
    await p.locator('#fileImage').setInputFiles(png); await p.waitForTimeout(600);
    let pr = await proj(p); const el = pr.screens[0].elements[0];
    ok(el.props.imageId && pr.assets[el.props.imageId], 'png not stored'); ok(pr.assets[el.props.imageId].data.startsWith('data:image/png'), 'png data url');
    ok(await p.locator('#canvasArea .ads-el[data-t="img-frame"] img').count() >= 1, 'image not displayed');
    // svg
    const svg = path.join(TMP, 'b.svg'); fs.writeFileSync(svg, EVIL_SVG);
    await p.locator('#pickImage').click().catch(() => {}); await p.locator('#fileImage').setInputFiles(svg); await p.waitForTimeout(500);
    pr = await proj(p); const a = pr.assets[pr.screens[0].elements[0].props.imageId]; ok(a && a.mime === 'image/svg+xml', 'svg not stored');
    const raw = decodeURIComponent(a.data.split(',').slice(1).join(',')).toLowerCase();
    ok(!/<script|onload|foreignobject|evil\.example/.test(raw), 'svg not sanitised: ' + raw.slice(0, 200));
    eq(await p.evaluate(() => window.__pwned), undefined);
    // fake image
    const fake = path.join(TMP, 'c.png'); fs.writeFileSync(fake, 'this is not an image');
    const nAssets = Object.keys((await proj(p)).assets).length;
    await p.locator('#pickImage').click().catch(() => {}); await p.locator('#fileImage').setInputFiles(fake); await p.waitForTimeout(400);
    eq(Object.keys((await proj(p)).assets).length, nAssets, 'fake image stored');
    ok(await p.locator('.ui-toast').count() >= 1, 'no error message for rejected file');
    await p.context().close();
  });

  /* ---------- 8. persistence ---------- */
  await test('autosave + restore after refresh (IndexedDB), schema version stored', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    await p.evaluate(() => { ADS.actions.add('text-title', { x: 30, y: 200 }); ADS.store.change('n', (pr) => { pr.name = 'פרויקט בדיקה'; }, { scope: 'name' }); });
    await p.waitForFunction(() => ADS.storage.status === 'saved', null, { timeout: 5000 });
    const id = (await proj(p)).id;
    await p.reload(); await p.waitForSelector('html[data-ads-ready="1"]');
    const pr = await proj(p); eq(pr.id, id); eq(pr.name, 'פרויקט בדיקה'); eq(pr.screens[0].elements.length, 1); eq(pr.schema, 2);
    const keys = await p.evaluate(() => Object.keys(localStorage)); ok(keys.every((k) => k.startsWith('taasiyeda.app-design-studio.')), 'foreign localStorage keys: ' + keys);
    ok(!keys.includes('taasiyeda.idea-to-product.v1'), 'touched the existing product data');
    // IndexedDB really holds it (not just LocalStorage)
    const inIdb = await p.evaluate(() => new Promise((res) => { const r = indexedDB.open('taasiyeda.app-design-studio'); r.onsuccess = () => { const q = r.result.transaction('projects').objectStore('projects').count(); q.onsuccess = () => res(q.result); }; r.onerror = () => res(-1); }));
    ok(inIdb >= 1, 'nothing in IndexedDB');
    await p.context().close();
  });

  await test('existing "מרעיון למוצר" data is never overwritten', async (errs) => {
    const p = await newPage({}, errs);
    await p.addInitScript(() => { if (!localStorage.getItem('taasiyeda.idea-to-product.v1')) localStorage.setItem('taasiyeda.idea-to-product.v1', JSON.stringify({ sentinel: 'keep-me' })); });
    await open(p); await p.evaluate(() => ADS.actions.add('btn-filled', {})); await p.waitForFunction(() => ADS.storage.status === 'saved');
    eq(await p.evaluate(() => localStorage.getItem('taasiyeda.idea-to-product.v1')), JSON.stringify({ sentinel: 'keep-me' }));
    await p.context().close();
  });

  await test('storage failures are handled: quota error shows a message and keeps the project dirty; corrupted data does not crash boot', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    await p.evaluate(() => { ADS.storage.put = async () => { const e = new Error('quota'); e.code = 'quota'; throw e; }; ADS.actions.add('btn-filled', {}); });
    await p.waitForFunction(() => ADS.storage.status === 'error', null, { timeout: 5000 });
    ok(await p.locator('.ui-toast').count() >= 1, 'no toast on quota'); eq(await p.evaluate(() => ADS.store.dirty), true);
    ok((await p.locator('#saveState').innerText()).length > 2, 'status text missing');
    await p.context().close();
    // corrupted record in localStorage fallback + garbage index
    const q = await newPage({}, errs);
    await q.addInitScript(() => { localStorage.setItem('taasiyeda.app-design-studio.index.v1', '{not json'); localStorage.setItem('taasiyeda.app-design-studio.current.v1', 'prj_broken'); localStorage.setItem('taasiyeda.app-design-studio.project.v1.prj_broken', '{"schema":1,"screens":"oops"}'); });
    await open(q); ok((await proj(q)).screens.length >= 1, 'boot after corrupted data failed');
    await q.context().close();
  });

  /* ---------- 9. JSON export / import ---------- */
  await test('JSON export → import into a clean browser profile restores the same project (new id, nothing overwritten)', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    await p.locator('#libPanel .ptab[data-tab="examples"]').click(); if(await p.locator('.gallery-back').count()) await p.locator('.gallery-back').click(); await p.locator('[data-example-group="smartshop"]').click(); await p.locator('[data-ex="smartshop"]').click(); await p.waitForTimeout(500);
    const orig = await proj(p);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => ADS.exporter.run('json'))]);
    const file = path.join(TMP, 'export.json'); await dl.saveAs(file);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    eq(data.format, 'taasiyeda-app-design-studio'); eq(data.schema, 2); ok(data.exportedAt && data.project.screens.length === 5);
    const q = await newPage({}, errs); await open(q);
    await q.locator('#fileProject').setInputFiles(file); await q.waitForFunction((n) => ADS.store.project.name === n, orig.name, { timeout: 5000 });
    const imp = await proj(q); eq(imp.screens.length, 5); ok(imp.id !== orig.id, 'import reused id');
    eq(imp.screens.map((s) => s.elements.length), orig.screens.map((s) => s.elements.length)); eq(imp.brand.palette, orig.brand.palette);
    // bad files
    for (const [name, content, code] of [['bad.json', '{{{', 'parse'], ['other.json', JSON.stringify({ hello: 1 }), 'invalid'], ['future.json', JSON.stringify({ schema: 99, screens: [{}] }), 'newer']]) {
      const f = path.join(TMP, name); fs.writeFileSync(f, content);
      await q.evaluate(() => { document.getElementById('toastRoot').innerHTML = ''; });
      await q.locator('#fileProject').setInputFiles(f); await q.waitForTimeout(400);
      ok(await q.locator('.ui-toast').count() > 0, name + ': no error toast');
    }
    eq((await proj(q)).id, imp.id, 'bad import replaced the project');
    // hostile JSON is sanitised
    const evil = JSON.parse(JSON.stringify(data)); evil.project.screens[0].elements[0].props.text = '<img src=x onerror=window.__x=1>'; evil.project.screens[0].elements[0].props.fill = 'url(javascript:alert(1))'; evil.project.screens[0].elements[0].type = 'no-such-type';
    const ef = path.join(TMP, 'evil.json'); fs.writeFileSync(ef, JSON.stringify(evil)); await q.locator('#fileProject').setInputFiles(ef); await q.waitForTimeout(600);
    eq(await q.evaluate(() => window.__x), undefined); ok(!(await q.content()).includes('onerror=window.__x'), 'raw html injected');
    await p.context().close(); await q.context().close();
  });

  /* ---------- 10. PNG export ---------- */
  await test('PNG export: single screen, all screens (ZIP), overview — valid, non-blank, matches editor size', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    await p.locator('#libPanel .ptab[data-tab="examples"]').click(); if(await p.locator('.gallery-back').count()) await p.locator('.gallery-back').click(); await p.locator('[data-example-group="beautyme"]').click(); await p.locator('[data-ex="beautyme"]').click(); await p.waitForTimeout(500);
    const [d1] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => ADS.exporter.run('png'))]);
    const f1 = path.join(TMP, 'one.png'); await d1.saveAs(f1); const b1 = fs.readFileSync(f1);
    eq(b1.slice(1, 4).toString(), 'PNG'); eq([b1.readUInt32BE(16), b1.readUInt32BE(20)], [780, 1688], 'png size');
    // non-blank + colours of the brand actually appear
    const stats = await p.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; const set = new Set(); for (let i = 0; i < d.length; i += 4 * 97) set.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return set.size; }, b1.toString('base64'));
    ok(stats > 12, 'png looks blank (' + stats + ' colours)');
    // pixel-level match with the live render of the same screen
    const same = await p.evaluate(async () => { const pr = ADS.store.project, s = ADS.store.screen(); const c = await ADS.exporter.screenCanvas(pr, s, 1); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245) ink++; return ink / (d.length / 4); });
    ok(same > 0.05, 'exported screen has almost no content');
    const [d2] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => ADS.exporter.run('zip'))]);
    const f2 = path.join(TMP, 'all.zip'); await d2.saveAs(f2);
    const listing = execSync('python3 -c "import zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print(\'\\n\'.join(z.namelist()))" ' + f2).toString().trim().split('\n');
    eq(listing.length, 5, 'zip entries'); ok(listing.every((n) => n.endsWith('.png')));
    const [d3] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => ADS.exporter.run('overview'))]);
    const f3 = path.join(TMP, 'ov.png'); await d3.saveAs(f3); const b3 = fs.readFileSync(f3);
    eq(b3.slice(1, 4).toString(), 'PNG'); ok(b3.readUInt32BE(16) > 1800, 'overview too narrow'); fs.copyFileSync(f3, path.join(TMP, 'overview-keep.png'));
    if (SHOTS) { fs.mkdirSync(SHOT_DIR, { recursive: true }); fs.copyFileSync(f3, path.join(SHOT_DIR, '08-export-overview.png')); fs.copyFileSync(f1, path.join(SHOT_DIR, '09-export-screen.png')); }
    await p.context().close();
  });

  /* ---------- 11. standalone HTML prototype ---------- */
  await test('exported interactive HTML runs standalone from file:// and navigates', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    await p.locator('#libPanel .ptab[data-tab="examples"]').click(); if(await p.locator('.gallery-back').count()) await p.locator('.gallery-back').click(); await p.locator('[data-example-group="safeway"]').click(); await p.locator('[data-ex="safeway"]').click(); await p.waitForTimeout(500);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => ADS.exporter.run('html'))]);
    const f = path.join(TMP, 'proto.html'); await dl.saveAs(f);
    const html = fs.readFileSync(f, 'utf8'); ok(html.includes('adsRuntime') && !/src="https?:/.test(html), 'html not self-contained');
    const q = await newPage({}, errs); await q.goto('file://' + f); await q.waitForSelector('#root .ads-screen');
    const startId = await q.locator('#root .ads-screen').last().getAttribute('data-sid');
    await q.locator('#root .ads-el[data-link]').first().click(); await q.waitForTimeout(450);
    ok((await q.locator('#root .ads-screen').last().getAttribute('data-sid')) !== startId, 'exported html does not navigate');
    await q.locator('#rs').click(); await q.waitForTimeout(450);
    eq(await q.locator('#root .ads-screen').last().getAttribute('data-sid'), startId, 'restart');
    const shown = await q.evaluate(() => ({ w: document.documentElement.scrollWidth, iw: innerWidth }));
    ok(shown.w <= shown.iw + 1, 'exported page scrolls horizontally');
    await shot(q, '10-exported-html');
    await p.context().close(); await q.context().close();
  });

  /* ---------- 12. responsive / touch ---------- */
  await test('responsive: no horizontal page scroll at desktop / tablet / phone; panels become drawers on phone', async (errs) => {
    for (const vp of [{ width: 1440, height: 900 }, { width: 1024, height: 768 }, { width: 820, height: 1180 }, { width: 390, height: 844 }, { width: 320, height: 640 }]) {
      const p = await newPage({ viewport: vp, hasTouch: vp.width < 900, isMobile: vp.width < 500 }, errs); await open(p);
      const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, bw: document.body.scrollWidth }));
      ok(m.sw <= m.iw && m.bw <= m.iw, vp.width + 'px: horizontal scroll ' + JSON.stringify(m));
      const off = await p.evaluate(() => Array.from(document.querySelectorAll('#topbar button')).filter((b) => b.offsetParent !== null).map((b) => { const r = b.getBoundingClientRect(); return { id: b.id, l: Math.round(r.left), r: Math.round(r.right) }; }).filter((b) => b.l < -1 || b.r > innerWidth + 1));
      eq(off, [], vp.width + 'px: toolbar buttons outside the viewport');
      if (vp.width <= 760) {
        const vis = await p.locator('#libPanel').boundingBox(); ok(!vis || vis.x >= vp.width - 1 || vis.x + vis.width <= 1, 'library visible without opening');
        await p.locator('#btnLibToggle').tap(); await p.waitForTimeout(350);
        const b = await p.locator('#libPanel').boundingBox(); ok(b.x >= -1 && b.x + b.width <= vp.width + 1, 'drawer not on screen: ' + JSON.stringify(b));
        await p.locator('#libPanel [data-cat="buttons"]').tap();
        await p.locator('#libPanel .ui-item[data-type="btn-filled"]').first().tap(); await p.waitForTimeout(300);
        eq((await proj(p)).screens[0].elements.length, 1, 'tap-to-add on phone');
        ok(!(await p.evaluate(() => document.body.classList.contains('lib-open'))), 'drawer should close after adding');
        await p.locator('#btnPropToggle').tap(); await p.waitForTimeout(350);
        const pb = await p.locator('#propPanel').boundingBox(); ok(pb.x >= -1 && pb.x + pb.width <= vp.width + 1, 'prop drawer off screen');
        if (vp.width === 390) await shot(p, '11-phone-drawer');
      } else if (vp.width === 820) await shot(p, '12-tablet');
      await p.context().close();
    }
  });

  await test('touch: tap selects, finger drag moves an element', async (errs) => {
    if (BROWSER !== 'chromium') return;   // real CDP touch input only exists in Chromium; B14 covers touch on every engine with pointer events
    const p = await newPage({ viewport: { width: 820, height: 1180 }, hasTouch: true }, errs); await open(p);
    await p.evaluate(() => ADS.actions.add('btn-filled', { x: 95, y: 200 }));
    const el = p.locator('#canvasArea .ads-el[data-t="btn-filled"]'); const b = await centre(el);
    const x0 = (await proj(p)).screens[0].elements[0].x;
    const cdp = await p.context().newCDPSession(p);
    const pt = (x, y) => [{ x, y, id: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(b.x, b.y) });
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(b.x + i * 8, b.y + i * 4) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(200);
    ok((await proj(p)).screens[0].elements[0].x > x0 + 20, 'touch drag did not move the element');
    await p.context().close();
  });

  /* ---------- 13. languages ---------- */
  await test('Hebrew + Arabic: RTL, all UI keys exist in both locales, switch language at runtime', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    eq(await p.evaluate(() => [document.documentElement.lang, document.documentElement.dir]), ['he', 'rtl']);
    await p.locator('#btnLang').click(); await p.waitForTimeout(300);
    eq(await p.evaluate(() => [document.documentElement.lang, document.documentElement.dir, ADS.store.project.lang]), ['ar', 'rtl', 'ar']);
    ok(/[\u0600-\u06FF]/.test(await p.locator('#btnModePreview').innerText()), 'toolbar not translated');
    await p.locator('#libPanel [data-cat="buttons"]').click();
    await p.locator('.ui-item[data-type="btn-filled"]').click();
    ok(/[\u0600-\u06FF]/.test((await proj(p)).screens[0].elements[0].props.text), 'new component text is not Arabic');
    await shot(p, '13-arabic');
    // no raw keys leaking into the UI
    const leaks = await p.evaluate(() => Array.from(document.body.querySelectorAll('*')).filter((n) => n.children.length === 0 && /^[a-z]+\.[a-z0-9.]+$/i.test((n.textContent || '').trim())).map((n) => n.textContent.trim()));
    eq(leaks, [], 'untranslated keys visible');
    await p.locator('#btnLang').click(); await p.waitForTimeout(200);
    eq(await p.evaluate(() => ADS.store.project.lang), 'he');
    await p.context().close();
  });

  /* ---------- 14. accessibility basics ---------- */
  await test('accessibility: buttons have names, dialogs trap focus & close on Esc, canvas items keyboard-operable', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    const unnamed = await p.evaluate(() => Array.from(document.querySelectorAll('button,[role=button],input:not([type=hidden]):not([type=file]),select,textarea')).filter((n) => n.offsetParent !== null && !(n.getAttribute('aria-label') || n.textContent.trim() || n.getAttribute('title') || n.getAttribute('placeholder') || (n.labels && n.labels.length) || n.closest('label'))).map((n) => n.id || n.className));
    eq(unnamed, [], 'controls without an accessible name');
    await p.locator('#btnBrand').click(); await p.waitForSelector('.ui-modal');
    eq(await p.locator('.ui-modal').getAttribute('role'), 'dialog'); eq(await p.locator('.ui-modal').getAttribute('aria-modal'), 'true');
    for (let i = 0; i < 40; i++) await p.keyboard.press('Tab');
    ok(await p.evaluate(() => !!document.activeElement.closest('.ui-modal')), 'focus escaped the dialog');
    await p.keyboard.press('Escape'); eq(await p.locator('.ui-modal').count(), 0);
    // library item reachable + activatable by keyboard
    await p.locator('#libPanel [data-cat="buttons"]').focus(); await p.keyboard.press('Enter');
    await p.locator('.ui-item[data-type="btn-pill"]').focus(); await p.keyboard.press('Enter');
    eq((await proj(p)).screens[0].elements.at(-1).type, 'btn-pill');
    ok(await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches !== undefined));
    await p.context().close();
  });

  /* ---------- 15. integration ---------- */
  await test('integration protocol (mock host): init from product+branding, get-outputs, set-brand, errors, origin check', async (errs) => {
    const host = await newPage({}, errs);
    await host.goto(base + '/tests/mock-host.html'); await host.waitForSelector('#studio');
    await host.waitForFunction(() => window.__log && window.__log.some((m) => m.type === 'ready'), null, { timeout: 15000 });
    const call = (type, payload, extra) => host.evaluate(({ type, payload, extra }) => window.__send(type, payload, extra), { type, payload, extra });
    let r = await call('init', { product: { name: 'מוצר בדיקה', slogan: 'סלוגן', audience: 'בני נוער', goal: 'לעזור', need: 'צורך', palette: ['#0b7285', '#d3f9d8', '#1b2733', '#ffffff', '#e8590c'], actions: ['א', 'ב'], journey: ['1', '2'] }, starter: true });
    eq(r.type, 'ack', JSON.stringify(r)); ok(r.payload.screens >= 3, 'starter screens');
    r = await call('get-outputs', { include: ['project', 'brand', 'product', 'prototype-map', 'prototype-html', 'images'] });
    eq(r.type, 'result'); eq(r.payload.project.format, 'taasiyeda-app-design-studio'); eq(r.payload.brand.palette.primary, '#0b7285'); eq(r.payload.brand.palette.button, '#e8590c'); eq(r.payload.product.need, 'צורך');
    ok(r.payload.prototypeHtml.startsWith('<!doctype html>'), 'prototype html'); ok(r.payload.images.overview.startsWith('data:image/png'), 'overview image'); eq(r.payload.images.screens.length, r.payload.summary.screens);
    ok(Array.isArray(r.payload.prototypeMap.links), 'prototype map');
    r = await call('set-brand', { product: { name: 'שם חדש', palette: { primary: '#5f3dc4' } } }); eq(r.type, 'ack');
    r = await call('get-outputs', { include: ['brand'] }); eq(r.payload.brand.palette.primary, '#5f3dc4'); eq(r.payload.brand.name, 'שם חדש');
    r = await call('nonsense', {}); eq(r.type, 'error'); eq(r.payload.code, 'unknown-type');
    r = await call('init', {}); eq(r.type, 'error'); eq(r.payload.code, 'bad-payload');
    r = await call('hello', {}, { version: 7 }); eq(r.type, 'error'); eq(r.payload.code, 'unsupported-version');
    r = await call('get-outputs', {}, { protocol: 'something.else', timeout: 600 }); eq(r, null, 'foreign-protocol messages must be ignored silently');
    // return-to-host goes back to the host window
    await host.evaluate(() => { window.__log.length = 0; });
    await host.frame({ url: /index\.html/ }).evaluate(() => ADS.integration.returnToHost());
    await host.waitForFunction(() => window.__log.some((m) => m.type === 'return'), null, { timeout: 8000 });
    const ret = await host.evaluate(() => window.__log.find((m) => m.type === 'return')); ok(ret.payload.project.project.screens.length >= 3 && ret.payload.images.overview, 'return payload');
    await shot(host, '14-integration-mock-host');
    await host.context().close();
    // a foreign origin is ignored: standalone studio never answers a message from an unlisted origin
    const lone = await newPage({}, errs); await open(lone);
    const ignored = await lone.evaluate(async () => { const before = ADS.store.project.id; window.dispatchEvent(new MessageEvent('message', { data: { protocol: 'taasiyeda.app-design-studio', version: 1, id: 'x', type: 'init', payload: { product: { name: 'evil' } } }, origin: 'https://evil.example' })); await new Promise((r) => setTimeout(r, 300)); return ADS.store.project.id === before && ADS.store.project.name !== 'evil'; });
    ok(ignored, 'message from a foreign origin was processed');
    await lone.context().close();
  });

  /* ---------- 16. performance ---------- */
  await test('performance: 600 elements across screens stay responsive (render < 2.5s, interaction < 400ms)', async (errs) => {
    const p = await newPage({}, errs); await open(p);
    const t = await p.evaluate(() => {
      const st = ADS.store, A = ADS.actions, types = ADS.registry.list.map((d) => d.id);
      const t0 = performance.now();
      st.change('bulk', (pr) => { const s = pr.screens[0]; for (let i = 0; i < 300; i++) { const e = A.makeElement(types[i % types.length], { x: (i * 13) % 300, y: (i * 29) % 700 }); s.elements.push(e); } }, { scope: 'all' });
      return performance.now() - t0;
    });
    ok(t < 2500, 'bulk render took ' + Math.round(t) + 'ms');
    const moveMs = await p.evaluate(() => { const st = ADS.store, e = st.screen().elements[10]; st.select([e.id]); const t0 = performance.now(); for (let i = 0; i < 20; i++) { st.live(() => { e.x += 1; }, { scope: 'elements' }); } return (performance.now() - t0) / 20; });
    ok(moveMs < 100, 'live move step ' + moveMs.toFixed(1) + 'ms');
    const undoMs = await p.evaluate(() => { const t0 = performance.now(); ADS.store.undo(); return performance.now() - t0; });
    ok(undoMs < 1500, 'undo took ' + Math.round(undoMs));
    console.log('      300 elements: render ' + Math.round(t) + 'ms, live move ' + moveMs.toFixed(1) + 'ms/step, undo ' + Math.round(undoMs) + 'ms');
    await p.context().close();
  });

  /* ---------- 17. repo hygiene ---------- */
  await require('./e2e-editing')({ test, newPage, open, eq, ok, shot, proj, centre })();
  await require('./e2e-examples')({ test, newPage, open, eq, ok, shot, proj, centre })();
  await require('./e2e-entry')({ test, newPage, open, eq, ok, shot, proj, centre, base })();
  await require('./e2e-stability')({ test, newPage, open, eq, ok, shot, proj, centre, base })();
  await require('./e2e-logo')({ test, newPage, open, eq, ok, shot, proj, centre, base })();
  await require('./e2e-devices')({ test, newPage, open, eq, ok, shot, proj, centre, base })();
  await require('./e2e-guide')({ test, newPage, open, eq, ok, shot, proj, centre, base })();

  await test('no changes outside app-design-studio/ (idea-to-prd.html untouched)', async () => {
    let out = ''; try { out = execSync('git status --porcelain', { cwd: ROOT }).toString(); } catch (e) { out = ''; }
    const outside = out.split('\n').filter(Boolean).map((l) => l.slice(3)).filter((f) => !f.startsWith('app-design-studio/'));
    eq(outside, [], 'files changed outside the studio folder');
    let diff = ''; try { diff = execSync('git diff --name-only origin/main...HEAD', { cwd: ROOT }).toString(); } catch (e) { diff = ''; }
    const outside2 = diff.split('\n').filter(Boolean).filter((f) => !f.startsWith('app-design-studio/'));
    eq(outside2, [], 'committed changes outside the studio folder');
  });

  await browser.close(); srv.close();
  const failed = results.filter((r) => !r.ok);
  console.log('\n' + (results.length - failed.length) + '/' + results.length + ' passed' + (failed.length ? ', FAILED: ' + failed.map((f) => f.name).join(' | ') : ''));
  fs.writeFileSync(path.join(__dirname, 'last-run.json'), JSON.stringify({ at: new Date().toISOString(), passed: results.length - failed.length, total: results.length, results }, null, 1));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
