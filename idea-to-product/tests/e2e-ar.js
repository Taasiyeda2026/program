/* Arabic acceptance flow for the "من فكرة إلى منتج" environment: the whole learning journey in Arabic, with Arabic text typed
   by the learners. After every step the page must contain no Hebrew UI text (the only allowed Hebrew is the language switch itself).
   Run:  NODE_PATH=$(npm root -g) node idea-to-product/tests/e2e-ar.js      Options: BROWSER=chromium|firefox|webkit  SHOTS=<dir>  LEFT=1 (list leftovers) */
const { chromium, firefox, webkit } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.resolve(__dirname, '../..'), PORT = +(process.env.PORT_AR || 8792), BASE = `http://127.0.0.1:${PORT}/idea-to-prd.html`;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64');
const SHOTS = process.env.SHOTS; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const results = []; let page, ctx, errors = [], browser;
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || 'not equal') + ': ' + JSON.stringify(a) + ' !== ' + JSON.stringify(b)); };
const ok = (v, m) => { if (!v) throw new Error(m || 'expected truthy'); };
const state = (fn, arg) => page.evaluate(fn, arg);
const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: true }); };
const goStep = async (i) => { await page.evaluate((n) => go(n), i); await page.waitForTimeout(150); };
const hscroll = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

/* every piece of Hebrew that is still visible (text, attributes, field values) — the language switch is the one allowed exception */
async function hebrewLeft() {
  return page.evaluate(() => {
    const out = new Set(), H = /[֐-׿]/;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) { const p = n.parentElement; if (!p || ['SCRIPT', 'STYLE', 'TEXTAREA'].includes(p.tagName) || p.closest('[data-notr]')) continue; if (H.test(n.nodeValue)) out.add('text: ' + n.nodeValue.trim().slice(0, 120)); }
      else if (!n.closest('[data-notr]')) { for (const a of ['placeholder', 'aria-label', 'title', 'alt']) { const v = n.getAttribute(a); if (v && H.test(v)) out.add(a + ': ' + v.slice(0, 120)); } if ((n.tagName === 'TEXTAREA' || (n.tagName === 'INPUT' && n.type !== 'hidden')) && H.test(n.value || '')) out.add('value ' + (n.id || n.name || n.tagName) + ': ' + n.value.slice(0, 100)); }
    }
    return [...out];
  });
}
const noHebrew = async (label) => { const l = await hebrewLeft(); if (process.env.LEFT && l.length) console.log('   [' + label + '] ' + l.join('\n      ')); if (l.length) throw new Error(label + ': ' + l.length + ' Hebrew leftovers, e.g. ' + l.slice(0, 3).join(' | ')); };

async function open(opts = {}) {
  if (ctx) await ctx.close();
  ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 900 }, acceptDownloads: true });
  page = await ctx.newPage(); errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => d.accept());
  await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['taasiyeda.idea-to-product.lang', opts.lang || 'ar']);
  if (opts.seed) await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['taasiyeda.idea-to-product.v1', JSON.stringify(opts.seed)]);
  await page.goto(BASE); if (opts.start !== false) await page.click('[data-start-work]');
}
const activity = async (k,i) => { await page.locator(`[data-l="ws:tab"][data-k="${k}"][data-i="${i}"]`).first().click(); await page.waitForTimeout(80); };
async function test(name, fn) {
  if (process.env.ONLY && !name.startsWith(process.env.ONLY)) return;
  try { await fn(); if (errors.length) throw new Error('console errors: ' + errors.slice(0, 3).join(' | ')); results.push([name, true]); console.log('  ok   ' + name); }
  catch (e) { results.push([name, false, e.message]); console.log('  FAIL ' + name + '\n       ' + e.message.split('\n')[0]); try { await shot('FAIL-' + name.replace(/\W+/g, '_')); } catch (_) { /* ignore */ } }
}
const A = { team: 'فريق الأمل', members: 'نور، دانة، مها', opening: 'الفكرة هي تصوّر، والمنتج هو شيء يمكن استخدامه', problem: 'ننسى مواعيد تطعيم الحيوانات الأليفة', cmp: 'تطبيق الطبيب البيطري', missing: 'لا توجد تذكيرات', idea1: 'سجل تطعيمات ذكي', idea2: 'خريطة حدائق الكلاب', reason: 'لأنه يحل المشكلة المركزية', name: 'بيتكير', slogan: 'كل حيوان بأمان' };

(async () => {
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  browser = await { chromium, firefox, webkit }[process.env.BROWSER || 'chromium'].launch();
  console.log('Browser: ' + (process.env.BROWSER || 'chromium') + ' — Arabic');

  await test('A1 opening screen in Arabic: dir/lang, no Hebrew, language switch visible', async () => {
    await open({ start: false });
    eq(await state(() => [document.documentElement.lang, document.documentElement.dir]), ['ar', 'rtl']);
    ok(await page.locator('#lLangBtn').count(), 'language switch');
    await noHebrew('welcome'); await shot('ar-01-welcome');
    await page.click('[data-start-work]'); ok(await page.locator('body.work-mode').count(), 'work mode');
  });

  await test('A2 research step in Arabic', async () => {
    await page.fill('#f-team', A.team); await page.fill('#f-members', A.members);
    await noHebrew('step1 empty');
    await page.click('[data-l="res:domain"][data-v="pets"]'); await noHebrew('step1 domain');
    await page.click('[data-l="res:addSug"] >> nth=0'); await page.fill('#pbNew', A.problem); await page.click('[data-l="res:addProblem"]');
    await page.click('[data-l="res:main"] >> nth=0');
    await activity('research',1); await page.fill('[data-li="res:plabel"]','أصحاب الحيوانات الأليفة'); for (const k of ['ages','needs']) await page.click(`[data-l="res:tag"][data-k="${k}"] >> nth=0`);
    await activity('research',2); await page.locator('[data-li="res:cmp"][data-k="name"]').first().fill(A.cmp); await page.locator('[data-li="res:cmp"][data-k="missing"]').first().fill(A.missing);
    await activity('research',3); await page.fill('#ideaNew', A.idea1); await page.click('[data-l="res:addIdea"]'); await page.fill('#ideaNew', A.idea2); await page.click('[data-l="res:addIdea"]');
    await activity('research',4);
    await page.click('[data-l="res:lead"] >> nth=0'); await page.fill('#f-idea_reason', A.reason); await page.click('[data-l="res:kind"][data-v="אפליקציה"]');
    await state(() => document.querySelectorAll('.l-sum-i').forEach((d) => { d.open = true; }));
    await noHebrew('step1 filled'); await shot('ar-02-research');
    const f = await state(() => state.fields); ok(f.r_problem && f.r_audience && f.r_existing && f.idea, 'answers written');
  });

  await test('A3 identity in Arabic', async () => {
    await goStep(3); await page.fill('#f-name', A.name); await page.fill('#f-slogan', A.slogan);
    await activity('identity',1); await page.click('.l-style-card >> nth=1'); await page.click('.l-style-card >> nth=2');
    await noHebrew('step3 styles'); await activity('identity',2);
    await page.click('.brand-preset >> nth=3');
    await noHebrew('step3'); await shot('ar-03-identity');
  });

  await test('A4 spec and journey in Arabic', async () => {
    await goStep(4); await activity('journey',0);
    await page.click('.l-sug[data-k="actions"] >> nth=0'); await page.click('.l-sug[data-k="actions"] >> nth=0');
    await page.fill('#spc-add-benefits', 'يوفّر الوقت'); await page.press('#spc-add-benefits', 'Enter');
    await page.click('.l-sug[data-k="unique"] >> nth=0'); await activity('journey',1); await page.fill('#f-appearance', 'واجهة نظيفة'); await activity('journey',2);
    await page.click('[data-l="jr:tpl"]'); await page.click('.l-step-ic >> nth=1');
    await noHebrew('step4 icon picker'); await page.click('.l-icon-opt[data-n="cart"]');
    await noHebrew('step4'); await shot('ar-04-journey');
  });

  await test('A5 prompt and visualisation in Arabic', async () => {
    await goStep(5);
    await activity('prompt',0);await noHebrew('step5 before');await page.click('.l-opt.mock-3d');await page.click('.l-opt.type >> nth=1');
    ok(await page.locator('[data-l="prm:copy"]').isEnabled(),'copy ready');
    await activity('prompt',1);await page.setInputFiles('#imageInput',{name:'v.png',mimeType:'image/png',buffer:PNG});await page.waitForFunction(()=>!!state.image);
    await activity('prompt',2);for(const k of ['ai_match','ai_features','ai_design','ai_usage'])await page.click('[data-l="prm:ans"][data-k="'+k+'"][data-v="כן"]');
    await page.click('[data-l="prm:approve"]');
    await noHebrew('step5 after'); await shot('ar-05-prompt');
  });

  await test('A6 poster in Arabic (preview and export)', async () => {
    await goStep(2); await noHebrew('step2'); await shot('ar-06-poster');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="poster-export"]')]);
    const html = fs.readFileSync(await dl.path(), 'utf8');
    ok(/<html lang="ar" dir="rtl">/.test(html), 'exported poster is Arabic'); ok(!/[֐-׿]/.test(html.replace(/<style[\s\S]*?<\/style>/g, '')), 'no Hebrew in the exported poster');
  });

  await test('A7 pitch, presentation mode and rehearsal in Arabic', async () => {
    await goStep(6); await noHebrew('step6');
    await activity('pitch',1); const keys = ['pitch_open', 'pitch_problem', 'pitch_audience', 'pitch_solution', 'pitch_demo', 'pitch_innovation', 'pitch_end'], spk = ['نور', 'دانة', 'مها'];
    for (let i = 0; i < 7; i++) await page.selectOption('#f-speaker_' + keys[i], spk[i % 3]);
    await noHebrew('step6 speakers');
    await activity('pitch',2); await page.click('[data-l="pt:present"]'); await page.waitForTimeout(150); await noHebrew('presentation'); await page.keyboard.press('Escape');
    await goStep(7); await noHebrew('step7');
    await activity('rehearse',0);for(let i=0;i<6;i++)await page.click(`[data-l="pt:self"][data-i="${i}"][data-v="good"]`);await activity('rehearse',1);
    for (const k of ['all_present', 'transitions', 'practice']) await page.check(`[data-check="${k}"]`);
    await activity('rehearse',2);await page.click('[data-l="pt:fb"][data-f="rehearse_good"] >> nth=0');
    await noHebrew('step7 filled'); await shot('ar-07-rehearsal');
  });

  await test('A8 summary, report export and gallery in Arabic', async () => {
    await goStep(8); await noHebrew('step8'); await shot('ar-08-summary');
    await page.click('#lGalleryBtn'); await page.waitForTimeout(150); await noHebrew('gallery');
    await page.click('#lGallery [data-l="gal:open"] >> nth=0'); await noHebrew('gallery case'); await page.keyboard.press('Escape');
  });

  await browser.close(); server.close();
  const failed = results.filter((r) => !r[1]);
  console.log(`\n${results.length - failed.length}/${results.length} passed`); if (failed.length) { for (const f of failed) console.log(' - ' + f[0] + ': ' + f[2]); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(2); });
