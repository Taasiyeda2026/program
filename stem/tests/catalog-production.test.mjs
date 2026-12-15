import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../../', import.meta.url));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const site = 'https://taasiyeda.work';
const host = 'https://taasiyeda2026.github.io';
const ages = ['א׳–ג׳', 'ד׳–ו׳'];
const profile = (id, token, name, route, active = true) =>
  ({ id, token, name, route, active, email: route + '@example.org', phone: '050-123-4567' });
const originalProfiles = [
  profile('u1', 'fd61052d-d929-47f6-9916-edce79436c5e', 'יעל אביב', 'yael'),
  profile('u2', 'f767f237-5a4c-449c-920d-4b89ac4a7d9e', 'איסראא אבו-ראס', 'esraa'),
  profile('u3', 'd6343d52-f443-4bb3-9af2-6ef232cee1f5', 'איש קשר מושבת', null, false)
];
const workshops = ['מעבדת אור', 'משימת ירח', 'כוחות ותנועה'].map((title, index) => ({
  id: 'workshop-' + index, title, sort_order: index, category_id: 'physics',
  catalogs: index === 2 ? ['stem'] : ['stem', 'space'],
  variants: (index === 2 ? [ages[1]] : ages).map(age_group => ({
    age_group, duration_minutes: 45, summary: 'התנסות מעשית',
    models: [{ id: 'demo-model', is_default: true, images: [{ storage_path: '/space-workshops/images/1000.webp', is_primary: true }] }]
  }))
}));
const workshopData = { workshops, categories: [{ id: 'physics', name: 'פיזיקה' }] };
const makeItem = (id, display_title, options = {}) => ({
  id, display_title, track_id: 'courses', status: 'published', ...options
});
const science = {
  tracks: ['courses', 'workshops', 'peak_days', 'camps'].map((id, sort_order) => ({ id, sort_order, status: 'published', title: id })),
  items: [
    makeItem('age-courses-primary', 'יסודי', { item_type: 'age_section' }),
    makeItem('course-1', 'מדע יצירתי', { item_type: 'course', parent_id: 'age-courses-primary', age_label: 'ד׳–ו׳', description: 'תוכנית מדע' }),
    makeItem('course-2', 'מדע וסביבה', { item_type: 'course', parent_id: 'age-courses-primary', age_label: 'ד׳–ו׳' }),
    makeItem('course-draft', 'טיוטת בדיקה', { status: 'draft', item_type: 'course', parent_id: 'age-courses-primary' })
  ],
  links: [],
  workshops_snapshot: workshops.map(w => ({ id: w.id, ages: w.variants.map(v => v.age_group) }))
};

test('unified dashboard production, public selection, print and profile management', { timeout: 120000 }, async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 1440, height: 920 }, permissions: ['clipboard-read', 'clipboard-write'] });
  await context.addInitScript(() => {
    window.print = () => { window.printed = true; };
    window.qrcode = () => ({
      addData() {}, make() {},
      createDataURL: () => 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
    });
  });
  const profiles = structuredClone(originalProfiles);
  const records = new Map();
  let allowMarketing = true;
  let pauseShare;
  let releaseShare;
  await context.route(u => u.origin === host, route => route.fulfill({
    contentType: 'text/html',
    body: `<style>body{margin:0}iframe{width:100%;height:100vh;border:0}</style>
      <script>addEventListener('message', e => {
        if(e.origin === '${site}' && e.data?.type === 'workshops:dashboard-session-request')
          e.source.postMessage({type:'workshops:dashboard-session', nonce:e.data.nonce, access_token:'fixture-admin'},e.origin);
      });</script><iframe allow="clipboard-write" src="${site}/workshops/admin/?embed=dashboard&view=share"></iframe>`
  }));
  await context.route(url => ![host, site, 'https://szinlhjuwyiyszdpsdop.supabase.co'].includes(url.origin), route => route.abort());
  await context.route(url => url.origin === site, async route => {
    const pathname = new URL(route.request().url()).pathname;
    const file = resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    try {
      await route.fulfill({ contentType: mime[extname(file)], body: await readFile(file) });
    } catch { await route.fulfill({ status: 404 }); }
  });
  await context.route('**/rest/v1/stem_pdf_syllabus_versions?*', async route=>{
    assert.equal(route.request().headers().authorization,'Bearer fixture-admin');
    await route.fulfill({json:[]});
  });
  await context.route('**/rest/v1/rpc/*', async route => {
    const request = route.request();
    const body = request.postDataJSON();
    const rpc = new URL(request.url()).pathname.split('/').at(-1);
    if (['stem_catalog_admin_data', 'stem_catalog_marketing_admin', 'stem_catalog_create_short_share', 'stem_catalog_save_marketing_profile'].includes(rpc)) {
      assert.equal(request.headers().authorization, 'Bearer fixture-admin');
    }
    let json;
    switch (rpc) {
      case 'stem_catalog_admin_data': json = workshopData; break;
      case 'stem_catalog_public': json = workshopData; break;
      case 'science_tech_public': json = science; break;
      case 'science_tech_is_admin': assert.equal(request.headers().authorization,'Bearer fixture-admin'); json=true; break;
      case 'stem_catalog_marketing_admin':
        json = { can_manage: allowMarketing, profiles: allowMarketing ? profiles : [] };
        break;
      case 'stem_catalog_marketing_contact':
        json = profiles.find(p => p.active && p.token === body.p_token) || null;
        break;
      case 'stem_catalog_create_short_share': {
        const code = (records.size + 1).toString(16).padStart(16, '0');
        records.set(code, Object.fromEntries(Object.entries(body).map(([k, v]) => [k.slice(2), v])));
        if (pauseShare) {
          const hold = pauseShare;
          pauseShare = null;
          hold();
          await new Promise(resolve => { releaseShare = resolve; });
        }
        json = code;
        break;
      }
      case 'stem_catalog_resolve_short_share': json = records.get(body.p_code) || null; break;
      case 'stem_catalog_save_marketing_profile': {
        const existing = profiles.find(p => p.id === body.p_id);
        const values = { name: body.p_name, phone: body.p_phone, email: body.p_email, active: body.p_active };
        if (existing) Object.assign(existing, values);
        else profiles.push({ id: 'u4', token: '4b923d05-dadd-4c48-ae75-905c68236592', ...values });
        json = existing?.id || 'u4';
        break;
      }
      default: throw Error('Unexpected RPC ' + rpc);
    }
    await route.fulfill({ json });
  });

  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.goto(host + '/catalog-production-test/');
  const admin = page.frameLocator('iframe');
  const catalog = admin.getByLabel('קטלוג', { exact: true });
  const mode = admin.getByLabel('תכולת הקטלוג');
  const contact = admin.getByLabel('איש קשר שיווקי');
  const create = admin.getByRole('button', { name: 'יצירת קישור' });
  const url = admin.getByRole('textbox', { name: 'קישור ללקוח' });
  const pdf = admin.getByRole('button', { name: 'הפקת PDF' });
  await admin.getByRole('heading', { name: 'הפקה ושיווק' }).waitFor();
  await admin.locator('select').filter({ has: admin.locator('option[value="' + profiles[0].token + '"]') }).waitFor();
  assert.doesNotMatch(await contact.innerText(), /מושבת/);

  const client = await context.newPage();
  client.setDefaultTimeout(10000);
  client.setDefaultNavigationTimeout(10000);
  for (const [type, full, short] of [
    ['science', '/stem/', '/c/s/'], ['stem', '/workshops/go/stem/', '/c/'], ['space', '/space/', '/c/space/']
  ]) {
    await catalog.selectOption(type);
    await mode.selectOption('full');
    for (const p of [null, ...profiles.slice(0, 2)]) {
      await contact.selectOption(p?.token || '');
      await create.click();
      const link = await url.inputValue();
      assert.equal(link, site + full + (p ? p.route + '/' : ''));
      await client.goto(link, { waitUntil: 'domcontentloaded' });
      const footer = client.locator(type === 'science' ? '.sci-footer-marketing' : '.marketing-footer-line:visible');
      if (p) {
        await footer.getByRole('link', { name: p.email }).waitFor();
        assert.equal(await footer.getByRole('link', { name: p.phone }).getAttribute('href'), 'tel:0501234567');
      } else {
        await client.locator(type === 'science' ? '.sci-track-card' : '.workshop-card').first().waitFor();
        assert.equal(await footer.count(), 0);
      }
    }

    await contact.selectOption(profiles[0].token);
    await mode.selectOption('custom');
    if (type === 'science') {
      await admin.getByRole('checkbox', { name: 'קורסים ותוכניות העשרה' }).check();
      assert.equal(await admin.getByText('טיוטת בדיקה').count(), 0);
      await admin.getByRole('button', { name: 'ניקוי בחירה' }).click();
    } else {
      await admin.getByRole('checkbox', { name: ages[1], exact: true }).check();
      await admin.getByRole('button', { name: 'ניקוי בחירה' }).click();
    }
    const item = type === 'science' ? 'מדע יצירתי' : 'מעבדת אור';
    await admin.getByRole('checkbox', { name: new RegExp(item) }).check();
    await create.click();
    const link = await url.inputValue();
    assert.equal(new URL(link).pathname, short);
    const code = new URL(link).searchParams.get('s');
    assert.deepEqual(records.get(code).ids, [type === 'science' ? 'course-1' : 'workshop-0']);
    assert.equal(records.get(code).age, type === 'science' ? '' : ages[1]);
    assert.equal(await admin.getByRole('link', { name: 'תצוגה מקדימה' }).getAttribute('href'), link);
    assert.equal(new URL(await admin.getByRole('link', { name: 'שליחה בוואטסאפ' }).getAttribute('href')).searchParams.get('text'), link);
    await admin.getByRole('button', { name: 'העתקת קישור' }).click();
    await admin.getByText('הקישור הועתק', { exact: true }).waitFor();
    // Real dashboard users may have no clipboard permission or a stalled API.
    await url.evaluate(input=>{
      const doc=input.ownerDocument, win=doc.defaultView;
      doc.__originalCopy=doc.execCommand;
      doc.execCommand=()=>false;
      win.__clipboardDescriptor=Object.getOwnPropertyDescriptor(win.navigator,'clipboard');
      Object.defineProperty(win.navigator,'clipboard',{configurable:true,value:{writeText:()=>new Promise(()=>{})}});
    });
    await admin.getByRole('button', { name: 'העתקת קישור' }).click();
    await admin.getByText('הקישור מסומן להעתקה - לחצו Ctrl+C או העתקה בתפריט.', {exact:true}).waitFor({timeout:4000});
    assert.equal(await url.evaluate(input=>input.selectionEnd-input.selectionStart),link.length);
    await url.evaluate(input=>{
      const doc=input.ownerDocument,win=doc.defaultView;
      doc.execCommand=doc.__originalCopy;
      if(win.__clipboardDescriptor)Object.defineProperty(win.navigator,'clipboard',win.__clipboardDescriptor);
      else delete win.navigator.clipboard;
    });
    await client.goto(link + '&marketing=untrusted', { waitUntil: 'domcontentloaded' });
    assert.equal(new URL(client.url()).searchParams.get('s'), code);
    if (type === 'science') {
      await client.locator('.sci-track-card[data-track="courses"]').click();
      await client.getByRole('heading', { name: item }).waitFor();
      assert.equal(await client.locator('.sci-item-card').count(), 1);
      const popupPromise = context.waitForEvent('page', { timeout: 10000 });
      await pdf.click();
      const popup = await popupPromise;
      try {
        const chooser=popup.getByRole('dialog').last();
        await chooser.waitFor({state:'visible',timeout:20000});
        assert.equal(await popup.evaluate(()=>SCIENCE_API.hasAdminSession()),true);
        assert.equal(new URL(popup.url()).searchParams.has('printBridge'),false);
        await chooser.locator('input[value="full"]').check();
        await chooser.getByRole('button',{name:'הדפסה / שמירה כ-PDF'}).click();
        await popup.waitForFunction(() => window.printed, null, { timeout: 15000 });
      } catch (error) {
        throw new Error('Science PDF: '+error.message+' | '+popup.url()+' | ' + (await popup.locator('.sci-error, .sp-print-error-page').allTextContents()).join(' '), { cause: error });
      }
      const document = popup.locator('#printRoot');
      assert.match(await document.textContent(), /מדע יצירתי/);
      assert.match(await document.textContent(), /יעל אביב/);
      assert.doesNotMatch(await document.textContent(), /מדע וסביבה/);
      await popup.close();
    } else {
      await client.locator('.workshop-card').first().waitFor();
      assert.deepEqual(await client.locator('.workshop-card').evaluateAll(cards => cards.map(c => c.dataset.id)), ['workshop-0']);
      await pdf.click();
      await admin.locator('#printRoot article').waitFor({ state: 'attached' });
      assert.equal(await admin.locator('#printRoot article').count(), 1);
      assert.match(await admin.locator('#printRoot').textContent(), /יעל אביב/);
      assert.doesNotMatch(await admin.locator('#printRoot article').textContent(), /א׳–ג׳/);
    }
    await contact.selectOption('');
    assert.equal(await url.count(), 0);
    await mode.selectOption('full');
  }

  const olderWorkshop = '000000000000a001';
  records.set(olderWorkshop, { catalog: 'science', ids: ['workshop-2'] });
  await client.goto(site + '/c/s/?s=' + olderWorkshop, { waitUntil: 'domcontentloaded' });
  await client.locator('.sci-track-card[data-track="workshops"]').click();
  await client.locator('.sci-ws-host').getByRole('button', { name: 'פרטי כוחות ותנועה' }).waitFor();
  assert.equal(await client.locator('.sci-ws-host .workshop-card').count(), 1);
  assert.equal(await client.getByRole('tab', { name: 'כיתות ד׳–ו׳' }).getAttribute('aria-selected'), 'true');

  await catalog.selectOption('science');
  await mode.selectOption('custom');
  await admin.getByRole('checkbox', { name: 'קורסים ותוכניות העשרה' }).check();
  let resume;
  const started = new Promise(resolve => { resume = resolve; });
  pauseShare = resume;
  await create.click();
  await started;
  await mode.selectOption('full');
  releaseShare();
  await create.click();
  assert.equal(await url.inputValue(), site + '/stem/');
  await mode.selectOption('custom');
  await admin.getByRole('checkbox', { name: 'סדנאות מייקרים STEM' }).check();
  await contact.selectOption(profiles[0].token);
  await create.click();
  await url.waitFor();
  await admin.getByRole('link', { name: 'תצוגה מקדימה' }).waitFor();
  await url.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

  const screenshotDir = process.env.CATALOG_SCREENSHOTS;
  if (screenshotDir) {
    await mkdir(screenshotDir, { recursive: true });
    await page.screenshot({ path: resolve(screenshotDir, 'production-desktop.png') });
  }
  const profilePanel = admin.locator('details.production-profiles');
  await profilePanel.locator('summary').press('Enter');
  await admin.locator('details.production-profiles[open]').waitFor();
  await admin.getByRole('button', { name: 'הוספת איש קשר' }).click();
  const dialog = admin.getByRole('dialog');
  await dialog.getByLabel('שם', { exact: true }).fill('פרופיל בדיקה');
  await dialog.getByLabel('טלפון').fill('050-111-2222');
  await dialog.getByLabel('דוא״ל').fill('profile@example.org');
  await dialog.getByRole('button', { name: 'שמירה' }).click();
  await dialog.waitFor({ state: 'detached' });
  const added = admin.locator('.production-profile-list li').filter({ hasText: 'פרופיל בדיקה' });
  await added.getByRole('button', { name: 'העתקת קישור · סדנאות SPACE' }).click();
  await admin.getByText('הקישור הועתק', { exact: true }).waitFor();
  const newRecord = [...records.values()].at(-1);
  assert.equal(newRecord.catalog, 'space');
  assert.equal(newRecord.ids, null);
  assert.equal(newRecord.marketing, profiles[3].token);
  await added.getByRole('button', { name: 'עריכה' }).click();
  await dialog.getByLabel('שם', { exact: true }).fill('פרופיל מעודכן');
  await dialog.getByRole('checkbox', { name: 'פרופיל פעיל' }).uncheck();
  await dialog.getByRole('button', { name: 'שמירה' }).click();
  await dialog.waitFor({ state: 'detached' });
  assert.equal(profiles[3].name, 'פרופיל מעודכן');
  assert.equal(profiles[3].active, false);
  assert.doesNotMatch(await contact.innerText(), /פרופיל מעודכן/);
  if (screenshotDir) {
    await page.screenshot({ path: resolve(screenshotDir, 'marketing-profiles.png') });
    const mobile = await context.newPage();
    await mobile.setViewportSize({ width: 390, height: 1050 });
    await mobile.goto(host + '/catalog-production-test/');
    const screen = mobile.frameLocator('iframe');
    await screen.getByLabel('תכולת הקטלוג').selectOption('custom');
    await screen.getByRole('checkbox', { name: 'קורסים ותוכניות העשרה' }).check();
    await screen.getByLabel('איש קשר שיווקי').selectOption(profiles[0].token);
    await screen.getByRole('button', { name: 'יצירת קישור' }).click();
    await screen.getByRole('textbox', { name: 'קישור ללקוח' }).waitFor();
    await mobile.screenshot({ path: resolve(screenshotDir, 'production-mobile.png'), fullPage: true });
    await mobile.close();
  }
  allowMarketing = false;
  await page.reload();
  await contact.waitFor();
  assert.equal(await admin.locator('.production-profiles:visible').count(), 0);
});

test('short entry points expose distinct Open Graph metadata in static HTML', async () => {
  const files = ['c/s/index.html', 'c/index.html', 'c/space/index.html'];
  const images = await Promise.all(files.map(async file => {
    const html = await readFile(resolve(root, file), 'utf8');
    assert.match(html, /property="og:title"/);
    assert.match(html, /property="og:description"/);
    assert.match(html, /property="og:url"/);
    assert.match(html, /property="og:image:width" content="1200"/);
    assert.match(html, /property="og:image:height" content="630"/);
    const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
    assert.ok(image);
    const url = new URL(image);
    assert.equal(url.origin, site);
    assert.equal(url.search, '', 'share images must stay query-free for WhatsApp');
    await readFile(resolve(root, '.' + url.pathname));
    return url.pathname;
  }));
  assert.equal(new Set(images).size, 3);
});
