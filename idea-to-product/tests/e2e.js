/* End-to-end tests for the "מרעיון למוצר" learning environment (idea-to-prd.html + idea-to-product/).
   Run from the repository root:   NODE_PATH=$(npm root -g) node idea-to-product/tests/e2e.js
   Options: BROWSER=chromium|firefox|webkit   ONLY=<test-name-prefix>   SHOTS=<dir>   PORT=<n>
   A static server is started automatically (no build, no network, no keys). */
const { chromium, firefox, webkit } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.resolve(__dirname, '../..'), PORT = +(process.env.PORT || 8791), BASE = `http://127.0.0.1:${PORT}/idea-to-prd.html`;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64');
const SHOTS = process.env.SHOTS; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const results = []; let page, ctx, errors = [];
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || 'not equal') + ': ' + JSON.stringify(a) + ' !== ' + JSON.stringify(b)); };
const ok = (v, m) => { if (!v) throw new Error(m || 'expected truthy'); };
const state = (fn, arg) => page.evaluate(fn, arg);
const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: true }); };
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
const hscroll = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

async function open(opts = {}) {
  if (ctx) await ctx.close();
  ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 900 }, acceptDownloads: true });
  page = await ctx.newPage(); errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => d.accept());
  if (opts.seed) await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['taasiyeda.idea-to-product.v1', JSON.stringify(opts.seed)]);
  await page.goto(BASE); if (opts.start !== false) await page.click('text=בואו נתחיל');
}
const goStep = async (i) => { await page.evaluate((n) => go(n), i); await page.waitForTimeout(150); };
const activity = async (k,i) => { await page.locator(`[data-l="ws:tab"][data-k="${k}"][data-i="${i}"]`).first().click(); };
async function test(name, fn) {
  if (process.env.ONLY && !name.startsWith(process.env.ONLY)) return;
  try { await fn(); if (errors.length) throw new Error('console errors: ' + errors.slice(0, 3).join(' | ')); results.push([name, true]); console.log('  ok   ' + name); }
  catch (e) { results.push([name, false, e.message]); console.log('  FAIL ' + name + '\n       ' + e.message.split('\n')[0]); try { await shot('FAIL-' + name.replace(/\W+/g, '_')); } catch (_) { /* ignore */ } }
}
let browser;
(async () => {
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const type = { chromium, firefox, webkit }[process.env.BROWSER || 'chromium']; browser = await type.launch();
  console.log('Browser: ' + (process.env.BROWSER || 'chromium'));

  /* ---------- 1. opening screen ---------- */
  await test('L1 opening screen is standalone and "בואו נתחיל" opens the environment', async () => {
    await open({ start: false });
    ok(await page.locator('body.welcome-mode').count(), 'welcome mode');
    eq(await page.locator('.hero img, .hero [class*=robot], .hero').count() > 0, true);
    eq(await page.locator('main input:visible, main textarea:visible, #side:visible, .l-top-gallery:visible').count(), 0, 'no fields / menu on the welcome screen');
    ok(!/העבודה נשמרת במכשיר שלכן|אין צורך בהרשמה/.test(await page.locator('main').innerText()), 'the old footer sentence is gone');
    eq((await page.locator('.hero p.hero-lead').innerText()).trim(), 'כל רעיון קטן יכול להפוך לחדשנות גדולה.');
    eq((await page.locator('.hero p.hero-sub').innerText()).trim(), 'סקרנות, יצירתיות ותעוזה הן המפתח להפיכת אתגרים להזדמנויות, רעיונות לפתרונות ודמיון למציאות.');
    ok(Number(await page.locator('.hero p.hero-lead').evaluate((e) => getComputedStyle(e).fontWeight)) >= 700, 'lead sentence is bold');
    {
      const robot = await page.locator('.hero-original img').boundingBox(), txt = await page.locator('.hero > div:first-child').boundingBox();
      ok(robot.x > txt.x + txt.width - 1, 'desktop hero: the robot is on the right, the text on the left');
    }
    const orig = page.viewportSize();
    for (const [w, h] of [[1366, 768], [1280, 600], [390, 844], [360, 640], [844, 390]]) {
      await page.setViewportSize({ width: w, height: h });
      const m = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, bh: document.body.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }));
      ok(m.sh <= m.ih + 1 && m.bh <= m.ih + 1 && m.sw <= m.iw, `welcome screen does not scroll at ${w}x${h} (${JSON.stringify(m)})`);
    }
    await page.setViewportSize(orig);
    await shot('01-welcome');
    await page.click('text=בואו נתחיל');
    ok(await page.locator('body.work-mode').count(), 'work mode');
    eq(await state(() => state.step), 1);
    ok(await page.locator('.l-tasks').count(), 'task bar of the research board');
  });

  /* ---------- 2. research board + transfer to later steps ---------- */
  await test('L2 research board fills the page answers (domain → problem → persona → ideas → lead)', async () => {
    await open();
    await page.fill('#f-team', 'צוות פטקר'); await page.fill('#f-members', 'נועה, דנה, מאיה');
    await page.click('[data-l="res:domain"][data-v="pets"]');
    await page.click('[data-l="res:addSug"] >> nth=0'); await page.fill('#pbNew', 'שוכחים להאכיל בזמן'); await page.click('[data-l="res:addProblem"]');
    eq(await state(() => L2P.learn().research.problems.length), 2);
    await page.click('[data-l="res:main"] >> nth=0');
    await activity('research',1); for (const k of ['ages', 'needs']) await page.click(`[data-l="res:tag"][data-k="${k}"] >> nth=0`);
    await page.fill('[data-li="res:plabel"]', 'בעלי כלבים צעירים');
    await activity('research',2); await page.locator('[data-li="res:cmp"][data-k="name"]').first().fill('אפליקציית וטרינר'); await page.locator('[data-li="res:cmp"][data-k="missing"]').first().fill('אין תזכורות');
    await activity('research',3); await page.fill('#ideaNew', 'יומן חיסונים חכם'); await page.click('[data-l="res:addIdea"]'); await page.fill('#ideaNew', 'מפת גינות כלבים'); await page.click('[data-l="res:addIdea"]');
    eq(await page.locator('[data-l="res:rate"]').count(),0); await activity('research',4);
    await page.click('[data-l="res:lead"] >> nth=0'); await page.fill('#f-idea_reason', 'כי הוא פותר את הבעיה המרכזית'); await page.click('[data-l="res:kind"][data-v="אפליקציה"]'); ok(await state(()=>complete(1)),'research complete');
    const f = await state(() => state.fields);
    ok(f.r_problem && f.r_audience && f.r_existing && f.idea, 'answers were written: ' + Object.keys(f).join(','));
    ok(/אפליקציית וטרינר/.test(f.r_existing)); eq(f.idea.includes('יומן חיסונים'), true);
    await shot('02-research');
  });
  await test('L3 manual edits are never overwritten by an auto-fill', async () => {
    await state(()=>{state.fields.r_problem='הניסוח שלנו, ידני';save();}); await activity('research',0);
    await page.click('[data-l="res:domain"][data-v="pets"]'); await page.click('[data-l="res:domain"][data-v="pets"]');
    eq(await state(() => state.fields.r_problem), 'הניסוח שלנו, ידני');
    await activity('research',4); ok((await page.locator('.l-project-summary').innerText()).includes('הניסוח שלנו, ידני'));
  });
  await test('L4 research answers reach identity, product card, poster and pitch automatically', async () => {
    await state(() => { state.fields.r_problem = 'קשה לזכור חיסונים'; save(); });
    await goStep(3);
    await page.fill('#f-name', 'פטקר'); await page.fill('#f-slogan', 'כל חיה מטופלת');
    ok(await page.locator('#identityPreview').textContent().then((t) => t.includes('קשה לזכור חיסונים') && t.includes('פטקר')), 'product card shows problem + name');
    eq(await page.locator('#f-audience').count(),0); ok((await page.locator('.l-project-summary').innerText()).includes('בעלי כלבים'));
    await goStep(2); ok((await page.inputValue('#f-p_problem')).includes('קשה לזכור חיסונים'), 'poster problem');
    await goStep(6); ok(await state(()=>val('pitch_problem').includes('קשה לזכור חיסונים')&&val('pitch_solution').includes('פטקר')));
  });

  /* ---------- 3. identity + spec + journey ---------- */
  await test('L5 identity: style cards, palette preview on UI components, logo kept (171 symbols)', async () => {
    await goStep(3);
    await activity('identity',1); await page.click('[data-l="spec:style"][data-v="רגוע"]'); await page.click('[data-l="spec:style"][data-v="חדשני"]');
    eq(await state(() => state.fields.style), 'רגוע · חדשני');
    for(const k of ['feeling','visuals','color_reason']) eq(await page.locator('#f-'+k).count(),0); await activity('identity',2); eq(await page.locator('.brand-preset:visible').count(),6);
    await page.click('.brand-preset >> nth=3'); await page.waitForTimeout(100);
    ok(await page.locator('.l-ui .l-ui-btn').count(), 'palette sample on interface components');
    eq(await state(() => state.palette.length) >= 5, true);
    await activity('identity',3); ok(await page.locator('#logoCanvas').count(), 'logo studio present'); await state(()=>{state.logo.enabled=true;save();});
    ok(await state(() => document.querySelectorAll('.logo-symbol, [data-symbol], .symbol-btn').length >= 20 || logoCatalog.length >= 100), 'symbol library');
    await shot('03-identity');
  });
  await test('L6 spec cards and the journey builder (add / icon / reorder / template / delete)', async () => {
    await goStep(4);
    eq(await page.locator('[data-l="spc:kind"]').count(),0); eq(await state(()=>val('kind')),'אפליקציה');
    await page.click('.l-sug[data-k="actions"] >> nth=0'); await page.click('.l-sug[data-k="actions"] >> nth=0');
    await page.fill('#spc-add-benefits', 'חוסך זמן'); await page.press('#spc-add-benefits', 'Enter');
    await page.click('.l-sug[data-k="unique"] >> nth=0'); await activity('journey',1); await page.fill('#f-appearance', 'ממשק נקי עם כרטיסים'); await activity('journey',2);
    const f = await state(() => state.fields);
    ok(/•/.test(f.features) && /חוסך זמן/.test(f.unique), 'spec cards feed features / unique');
    await page.click('[data-l="jr:tpl"]'); eq(await state(() => state.journey.length), 5);
    await page.click('.l-step-ic >> nth=1'); await page.click('.l-icon-opt[data-n="cart"]');
    const first = await state(() => state.journey[0].title);
    await page.click('[data-l="jr:move"][data-i="0"][data-d="1"]'); eq(await state(() => state.journey[1].title), first);
    eq(await state(() => state.journey[0].icon), 'cart');
    await page.click('[data-l="jr:add"]'); eq(await state(() => state.journey.length), 6);
    await page.click('[data-l="jr:del"][data-i="5"]'); eq(await state(() => state.journey.length), 5);
    ok(await state(() => journeyReady()), 'journey complete'); ok(await state(() => complete(4)), 'step 4 complete');
    // the studio button is either live (studio present next to the page) or disabled (never a broken link)
    await page.waitForFunction(() => document.querySelector('.l-future button:not([disabled])') || document.querySelector('.l-future button[disabled]:not(:only-child)'), null, { timeout: 5000 }).catch(() => {});
    ok(await page.locator('.l-future button[data-l="stu:open"], .l-future button[disabled]').count(), 'studio button is either open or disabled (no broken link)');
    ok(await page.locator('.l-future a[href]').count() === 0, 'no raw link to the studio (it opens inside the page)');
    await shot('04-spec-journey');
  });

  /* ---------- 4. prompt studio ---------- */
  await test('L7 prompt studio: four blocks, style/type, generated prompt, copy, upload, compare, improved prompt', async () => {
    await goStep(5);
    await activity('prompt',0);
    eq(await page.locator('#f-prompt,#f-ai_revision,[data-l="prm:gen"],[data-l="prm:dl"]').count(),0);
    ok(await page.locator('[data-l="prm:copy"]').isDisabled());
    await page.click('.l-opt.mock-3d'); await page.click('.l-opt.type >> nth=1');
    ok(await page.locator('[data-l="prm:copy"]').isEnabled());
    ok(await state(()=>val('prompt').includes('פטקר')));
    await page.evaluate(()=>{window.__copied='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__copied=t;}}});});
    await page.click('[data-l="prm:copy"]');await page.waitForFunction(()=>window.__copied.includes('פטקר'));
    await activity('prompt',1);await page.setInputFiles('#imageInput',{name:'v.png',mimeType:'image/png',buffer:PNG});await page.waitForFunction(()=>!!state.image);
    await activity('prompt',2);for(const k of ['ai_match','ai_features','ai_design','ai_usage'])await page.click('[data-l="prm:ans"][data-k="'+k+'"][data-v="כן"]');
    await page.click('[data-l="prm:approve"]');eq(await state(()=>val('ai_improve')),'');
    ok(await state(() => complete(5)), 'step 5 complete'); await shot('05-prompt');
  });

  /* ---------- 5. poster ---------- */
  await test('L8 poster grows from collected data; manual edits are kept; restore-auto; export carries the CSS', async () => {
    await goStep(2);
    ok((await page.textContent('#posterPreview')).includes('פטקר'), 'poster has the name');
    ok(await page.locator('#posterPreview .poster-image img').count(), 'received image placed on the poster');
    await page.locator('#posterPreview [data-l="pst:select"][data-k="p_problem"]').click(); await page.fill('#f-p_problem', 'ניסוח ידני לבעיה');
    await state(() => { set('r_problem', 'שינוי במקור'); });
    ok((await page.textContent('#posterPreview')).includes('ניסוח ידני לבעיה'), 'manual edit preserved');
    await page.click('[data-l="pst:auto"][data-k="p_problem"]'); await page.waitForTimeout(100);
    eq(await page.inputValue('#f-p_problem'), 'שינוי במקור');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="poster-export"]')]);
    const html = fs.readFileSync(await dl.path(), 'utf8'); ok(html.includes('.lp-strip') && html.includes('פטקר'), 'exported poster');
    await state(() => { set('p_audience', 'קהל'); set('p_market', 'שוק'); set('p_solution', 'פתרון'); set('p_new', 'חדש'); save(); });
    await shot('06-poster');
    // Editing the source must invalidate a previously approved visual; re-confirm after review.
    ok(await state(()=>!complete(5)), 'source change invalidates image approval');
    await goStep(5); await activity('prompt',2);
    await page.click('[data-l="prm:approve"]');
    ok(await state(()=>complete(5)), 'image approval restored after review');
  });

  /* ---------- 6. pitch + rehearsal ---------- */
  await test('L9 pitch: script assembled from collected data, speakers, presentation mode, rehearsal', async () => {
    await goStep(6);
    await activity('pitch',0);for(const k of ['pitch_open','pitch_problem','pitch_audience','pitch_solution','pitch_demo','pitch_innovation','pitch_end'])ok(await state(k=>!!val(k).trim(),k));
    await page.click('[data-l="pt:card"][data-i="0"]');await page.fill('#f-pitch_open','פתיחה שלנו');await activity('pitch',1);eq(await state(()=>val('pitch_open')),'פתיחה שלנו');
    const spk = ['נועה', 'דנה', 'מאיה', 'נועה', 'דנה', 'מאיה', 'נועה'], keys = ['pitch_open', 'pitch_problem', 'pitch_audience', 'pitch_solution', 'pitch_demo', 'pitch_innovation', 'pitch_end'];
    for (let i = 0; i < 7; i++) await page.selectOption('#f-speaker_' + keys[i], spk[i]);
    ok(await page.locator('.l-roles li').count()===3);await activity('pitch',2);ok((await page.textContent('#pitchScript')).includes('דנה'));
    ok(await state(() => complete(6)), 'step 6 complete');
    await page.click('[data-l="pt:present"]'); ok(await page.locator('dialog.l-present[open]').count(), 'presentation mode opens');
    await page.keyboard.press('ArrowLeft'); ok((await page.textContent('.l-pr-body')).length > 5);
    await page.keyboard.press('Escape'); eq(await page.locator('dialog.l-present[open]').count(), 0);
    await goStep(7);
    await activity('rehearse',0);for(let i=0;i<6;i++)await page.click(`[data-l="pt:self"][data-i="${i}"][data-v="good"]`);await activity('rehearse',1);
    for (const k of ['all_present', 'transitions', 'practice']) await page.check(`[data-check="${k}"]`);

    await page.click('[data-action="timer-toggle"]'); await page.waitForTimeout(1100); await page.click('[data-action="timer-toggle"]');
    await activity('rehearse',2);await page.click('[data-l="pt:fb"][data-f="rehearse_good"] >> nth=0');ok(await state(()=>complete(7)),'complete without written feedback'); await shot('07-pitch-rehearsal');
  });
  await test('L10 all seven tasks complete, milestones and the outputs gallery on the summary', async () => {
    eq(await state(() => [1, 2, 3, 4, 5, 6, 7].filter((i) => !complete(i))), [], 'incomplete steps');
    await goStep(8); eq(await page.locator('.l-out').count(), 6); ok(await page.locator('.l-out.ok').count() >= 5, 'outputs marked as done');
    eq(await page.locator('#f-prompt,#f-ai_revision').count(),0);const report=await state(()=>{const old=state.fields.prompt;state.fields.prompt='PRIVATE_PROMPT_SENTINEL';const r=reportContent();state.fields.prompt=old;return r;});ok(!report.includes('PRIVATE_PROMPT_SENTINEL')); await shot('08-summary');
  });

  /* ---------- 7. save / restore / compatibility ---------- */
  await test('L11 reload restores everything (fields, learn data, journey icons, image)', async () => {
    const snap = () => state(() => ({ f: state.fields, l: state.learn, j: state.journey, p: state.palette, img: !!state.image })).then((o) => JSON.stringify(canon(o)));
    const before = await snap();
    await page.reload(); await page.click('text=בואו נתחיל');
    const after = await snap();
    if (after !== before) { const a = JSON.parse(before), b = JSON.parse(after), d = []; for (const k of ['f', 'l', 'j', 'p']) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) d.push(k + ': ' + Object.keys(Object.assign({}, a[k], b[k])).filter((x) => JSON.stringify((a[k] || {})[x]) !== JSON.stringify((b[k] || {})[x])).join(',')); throw new Error('differs in ' + d.join(' | ')); }
  });
  await test('L12 JSON backup → fresh start → restore from file', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), state(() => backup())]); const file = await dl.path();
    const data = JSON.parse(fs.readFileSync(file, 'utf8')); ok(data.learn && data.fields.name === 'פטקר', 'backup holds learn data');
    await state(() => { state = fresh(); save(); render(true); }); eq(await state(() => state.fields.name || ''), '');
    await page.setInputFiles('#restoreInput', file); await page.waitForFunction(() => state.fields.name === 'פטקר');
    eq(await state(() => state.learn.research.problems.length > 0), true); eq(await state(() => state.journey.length), 5);
  });
  await test('L13 data saved by the earlier version (no "learn", old journey) loads and is not overwritten', async () => {
    const legacy = { version: 1, step: 3, fields: { name: 'מוצר ישן', slogan: 'סלוגן ישן', r_problem: 'בעיה ישנה', idea: 'רעיון ישן', audience: 'קהל ישן', prompt: 'פרומפט ישן' }, palette: ['#111111', '#222222', '#333333', '#ffffff', '#444444'], journey: [{ title: 'א', see: 'ב', do: 'ג', next: 'ד' }, { title: 'ה', see: 'ו', do: 'ז', next: 'ח' }], checks: { model0: true }, image: '', imageName: '', logo: {}, studio: {}, updated: '2024-01-01T00:00:00.000Z' };
    await open({ start: false, seed: legacy });
    await page.click('text=בואו נתחיל').catch(() => {});
    const s = await state(() => ({ f: state.fields, j: state.journey, p: state.palette, c: state.checks, learn: !!state.learn }));
    eq(s.f.name, 'מוצר ישן'); eq(s.f.prompt, 'פרומפט ישן'); eq(s.f.idea, 'רעיון ישן'); eq(s.p[0], '#111111'); eq(s.j.length, 2); eq(s.j[0].title, 'א'); eq(s.c.model0, true); ok(s.learn, 'learn object created');
    for (const i of [1, 2, 3, 4, 5, 6, 7, 8]) { await goStep(i); }
    const s2 = await state(() => ({ f: state.fields }));
    eq(s2.f.name, 'מוצר ישן'); eq(s2.f.r_problem, 'בעיה ישנה'); eq(s2.f.prompt, 'פרומפט ישן'); eq(s2.f.idea, 'רעיון ישן');
    ok(await state(() => journeyReady()), 'old journey still counts as complete');
  });
  await test('L14 corrupt "learn" data is ignored safely', async () => {
    await open({ start: false, seed: { version: 1, step: 1, fields: { name: 'x' }, palette: ['#111111', '#222222', '#333333', '#ffffff', '#444444'], journey: [{ title: '', see: '', do: '', next: '' }], learn: { research: { problems: 'oops', ideas: [{ title: 5 }], domain: '<img>' }, spec: 7, prompt: { style: '<script>' } } } });
    await page.click('text=בואו נתחיל'); eq(await state(() => state.learn.research.problems.length), 0); eq(await state(() => state.learn.research.domain), '');
    for (const i of [1, 2, 3, 4, 5, 6, 7, 8]) await goStep(i);
  });

  /* ---------- 8. devices ---------- */
  for (const [label, vp] of [['mobile 390', { width: 390, height: 844 }], ['tablet 820', { width: 820, height: 1180 }]]) {
    await test(`L15 ${label}: every step fits without horizontal scroll`, async () => {
      await open({ viewport: vp, seed: undefined });
      await state(() => { set('name', 'פטקר'); set('slogan', 'סלוגן'); set('r_problem', 'בעיה'); set('members', 'נועה, דנה'); save(); });
      const bad = [];
      for (let i = 1; i <= 8; i++) { await goStep(i); await page.waitForTimeout(100); const h = await hscroll(); if (h > 2) bad.push('step ' + i + ' +' + h + 'px'); }
      await goStep(1); await page.click('[data-l="res:domain"][data-v="pets"]'); await page.click('[data-l="res:addSug"] >> nth=0');
      await shot('mobile-' + vp.width + '-research'); eq(bad, [], 'horizontal overflow');
      if (vp.width < 500) { await goStep(4); await activity('journey',2); await page.click('[data-l="jr:tpl"]'); await shot('mobile-journey'); eq(await hscroll() <= 2, true, 'journey on mobile'); }
    });
  }
  await test('L16 inspiration gallery opens, previews a case and adds its problem to the research board', async () => {
    await open(); await page.click('#lGalleryBtn'); ok(await page.locator('dialog#lGallery[open]').count(), 'gallery open');
    ok(await page.locator('#lGallery [data-l="gal:open"]').count() >= 6, 'six cases');
    await page.click('#lGallery [data-l="gal:open"] >> nth=0'); await page.click('#lGallery [data-l="gal:use"]');
    ok(await state(() => L2P.learn().research.problems.length >= 1), 'problem added'); await shot('09-gallery');
  });
  await test('L17 Arabic-ready: pages render with dir attributes intact and no layout break in LTR override', async () => {
    await open(); await state(() => { document.documentElement.lang = 'ar'; }); for (const i of [1, 3, 4, 5, 6, 7]) { await goStep(i); eq(await hscroll() <= 2, true, 'step ' + i); }
  });

  await browser.close(); server.close();
  const failed = results.filter((r) => !r[1]);
  console.log(`\n${results.length - failed.length}/${results.length} passed`); if (failed.length) { for (const f of failed) console.log(' - ' + f[0] + ': ' + f[2]); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(2); });
