/* Studio bridge acceptance (Hebrew and Arabic): step 4 opens the stand-alone app design studio through its postMessage contract,
   hands over the product, and keeps a compact copy of the result under state.learn.studio without touching any existing field.
   The studio files are NOT part of this branch (they live on main): the test mounts a read-only copy of origin/main's app-design-studio
   (git archive) under /app-design-studio/ of the test server. Without it the test only checks the "not available" behaviour.
   Run:  NODE_PATH=$(npm root -g) node idea-to-product/tests/e2e-studio.js     Options: BROWSER=chromium|firefox|webkit  STUDIO_DIR=<folder holding app-design-studio/> */
const { chromium, firefox, webkit } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');

const ROOT = path.resolve(__dirname, '../..'), PORT = +(process.env.PORT_ST || 8795), BASE = `http://127.0.0.1:${PORT}/idea-to-prd.html`;
let MOUNT = process.env.STUDIO_DIR || '';
if (!MOUNT) {
  try { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ads-')); cp.execSync(`git -C "${ROOT}" archive origin/main app-design-studio | tar -x -C "${d}"`, { stdio: 'pipe' }); if (fs.existsSync(path.join(d, 'app-design-studio/index.html'))) MOUNT = d; } catch (e) { /* studio not on main in this checkout */ }
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); const base = u.startsWith('/app-design-studio/') && MOUNT ? MOUNT : ROOT, f = path.join(base, u);
  if (!f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const results = []; let browser, ctx, page, errors = [];
const ok = (v, m) => { if (!v) throw new Error(m || 'expected truthy'); };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || 'not equal') + ': ' + JSON.stringify(a) + ' !== ' + JSON.stringify(b)); };
async function test(name, fn) { try { await fn(); if (errors.length) throw new Error('console errors: ' + errors.slice(0, 3).join(' | ')); results.push([name, true]); console.log('  ok   ' + name); } catch (e) { results.push([name, false, e.message]); console.log('  FAIL ' + name + '\n       ' + e.message.split('\n')[0]); } }
async function open(lang) {
  if (ctx) await ctx.close(); ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); page = await ctx.newPage(); errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => d.accept());
  await ctx.addInitScript((l) => { if (!localStorage.getItem('taasiyeda.idea-to-product.lang')) localStorage.setItem('taasiyeda.idea-to-product.lang', l); }, lang);
  await page.goto(BASE); await page.click('[data-start-work]');
}
const seed = (lang) => page.evaluate((l) => {
  const ar = l === 'ar'; state.fields.kind = 'אפליקציה'; state.logo.enabled = true; state.fields.name = ar ? 'بيتكير' : 'פטקר'; state.fields.slogan = ar ? 'كل حيوان بأمان' : 'כל חיה מטופלת'; state.fields.audience = ar ? 'أطفال' : 'ילדים'; state.fields.goal = ar ? 'تذكير بالتطعيمات' : 'תזכורת לחיסונים';
  state.journey = [1, 2, 3].map((i) => ({ title: (ar ? 'شاشة ' : 'מסך ') + i, see: 'x', do: 'y', next: 'z', icon: 'home' })); save(); go(4); document.querySelector('[data-l="ws:tab"][data-k="journey"][data-i="2"]').click();
}, lang);

(async () => {
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  browser = await { chromium, firefox, webkit }[process.env.BROWSER || 'chromium'].launch();
  console.log('Browser: ' + (process.env.BROWSER || 'chromium') + ' — studio ' + (MOUNT ? 'mounted from origin/main' : 'NOT available (only the fallback is checked)'));

  await test('S1 without the studio the button is disabled, there is no broken link and the old composer stays open', async () => {
    const saved = MOUNT; MOUNT = '__none__'; try { await open('he'); await seed('he'); await page.waitForTimeout(500);
    eq(await page.locator('.l-stu button[data-l="stu:open"]').count(), 0); ok(await page.locator('.l-stu button[disabled]').count(), 'disabled button');
    eq(await page.locator('.l-stu a[href]').count(), 0); eq(await page.locator('details.l-old-tool').count(), 0, 'composer not folded');
    ok(!/JSON|HTML|iframe|postMessage/.test(await page.locator('.l-stu').innerText()), 'no technical wording'); } finally { MOUNT = saved; }
  });
  if (MOUNT) for (const lang of ['he', 'ar']) {
    await test(`S2 [${lang}] studio opens from step 4, receives the product and returns a compact result`, async () => {
      await open(lang); await seed(lang);
      await page.waitForSelector('.l-stu button[data-l="stu:open"]', { timeout: 8000 });
      ok(await page.locator('details.l-old-tool').count(), 'old composer folded away');
      const before = await page.evaluate(() => JSON.stringify(state.fields));
      await page.click('.l-stu button[data-l="stu:open"]');
      await page.waitForFunction(() => L2P.studio.acked, null, { timeout: 15000 });
      const pid = await page.evaluate(() => L2P.learn().studio.pid); ok(pid, 'project id kept');
      await page.waitForTimeout(600);
      await page.click('[data-l="stu:back"]');
      await page.waitForFunction(() => L2P.learn().studio.at > 0 && !document.querySelector('dialog.l-studio-dlg'), null, { timeout: 15000 });
      const st = await page.evaluate(() => L2P.learn().studio);
      ok(st.screens >= 1 && st.list.length >= 1, 'screens stored: ' + JSON.stringify(st).slice(0, 200)); ok(/^data:image\//.test(st.overview), 'overview image stored');
      eq(await page.evaluate(() => JSON.stringify(state.fields)), before, 'no existing field was changed');
      ok(await page.locator('.l-stu-res img.l-stu-img').count(), 'result shown on step 4');
      await page.evaluate(() => go(2)); ok(await page.locator('#posterPreview .lp-screens img').count(), 'overview on the poster');
    });
    await test(`S3 [${lang}] reopening reuses the same project; reload keeps the result`, async () => {
      await page.evaluate(() => go(4)); await page.click('.l-stu button[data-l="stu:open"]');
      await page.waitForFunction(() => L2P.studio.acked, null, { timeout: 15000 });
      eq(await page.evaluate(() => L2P.learn().studio.pid !== ''), true); await page.click('[data-l="stu:back"]');
      await page.waitForFunction(() => !document.querySelector('dialog.l-studio-dlg'), null, { timeout: 15000 });
      const a = await page.evaluate(() => JSON.stringify(L2P.learn().studio)); await page.reload(); await page.click('[data-start-work]');
      eq(await page.evaluate(() => JSON.stringify(L2P.learn().studio)), a, 'saved result survives reload');
    });
  }
  await browser.close(); server.close();
  const failed = results.filter((r) => !r[1]);
  console.log(`\n${results.length - failed.length}/${results.length} passed`); if (failed.length) { for (const f of failed) console.log(' - ' + f[0] + ': ' + f[2]); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(2); });
