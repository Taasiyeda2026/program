/*
 * Regression tests for STEM track 2 (workshops), which mounts the original /workshops/ catalog UI.
 *
 * Run:  npm i --no-save playwright-core && node --test stem/tests/
 * Env:  STEM_BASE   test an already deployed origin (e.g. https://taasiyeda.work) instead of a local static server
 *       CHROME_PATH path to a Chrome/Chromium binary (defaults to the system Google Chrome)
 *
 * The tests use live catalog data, so they never hard-code workshop counts or titles.
 */
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const AGES = { 'a-c': 'א׳–ג׳', 'd-f': 'ד׳–ו׳' };
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, tablet: { width: 820, height: 1100 }, phone: { width: 390, height: 844 } };

let server, base, browser;

function startServer() {
  return new Promise(resolve => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let file = path.join(root, p);
      if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!fs.existsSync(file)) { res.writeHead(404).end('not found'); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve(s));
  });
}

before(async () => {
  if (process.env.STEM_BASE) base = process.env.STEM_BASE.replace(/\/$/, '');
  else { server = await startServer(); base = `http://127.0.0.1:${server.address().port}`; }
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
});
after(async () => { await browser?.close(); server?.close(); });

async function openPage(hash, viewport = VIEWPORTS.desktop) {
  const page = await browser.newPage({ viewport });
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.goto(`${base}/stem/${hash}`, { waitUntil: 'domcontentloaded' });
  return page;
}

async function waitCards(page) {
  await page.waitForFunction(() => document.querySelector('.sci-ws-host')?.shadowRoot?.querySelector('.workshop-card'), null, { timeout: 30000 });
}

const inShadow = (page, fn, arg) => page.evaluate(([src, a]) => {
  const sr = document.querySelector('.sci-ws-host').shadowRoot;
  return (new Function('sr', 'arg', `return (${src})(sr,arg)`))(sr, a);
}, [fn.toString(), arg]);

async function catalogData(page) {
  return page.evaluate(async () => {
    const d = await window.STEM_API.publicData();
    return { workshops: d.workshops.filter(w => w.catalogs.includes('stem') && (w.variants || []).length), categories: d.categories };
  });
}

describe('contract with the original catalog (/workshops/)', () => {
  test('original page still exposes the assets and APIs STEM depends on', async () => {
    const html = await (await fetch(`${base}/workshops/`)).text();
    assert.match(html, /<link[^>]+rel="stylesheet"[^>]+catalog\.css/, 'workshops/index.html must link catalog.css');
    assert.match(html, /<script[^>]+src="[^"]*api\.js/, 'workshops/index.html must load api.js');
    assert.match(html, /<script[^>]+src="[^"]*catalog\.js/, 'workshops/index.html must load catalog.js');
    const css = await (await fetch(`${base}/workshops/assets/catalog.css`)).text();
    for (const sel of ['.workshop-card', '.cards-grid', '.card-media', '.card-title', '.card-summary', '.workshop-detail', '.dialog-actions', '.choose-btn', '.gallery-main', '.model-option', '.detail-pricing'])
      assert.ok(css.includes(sel), `catalog.css lost selector ${sel}, which stem/assets/science-workshops.css relies on`);
  });

  test('STEM_UI / STEM_API runtime contract and data shape', async () => {
    const page = await openPage('#/track/workshops/age/a-c');
    await waitCards(page);
    const c = await page.evaluate(async () => {
      const d = await window.STEM_API.publicData();
      const w = d.workshops.find(x => x.catalogs.includes('stem'));
      const v = w.variants[0];
      return {
        mount: typeof window.STEM_UI?.mount, imageUrl: typeof window.STEM_API.imageUrl,
        wKeys: ['id', 'title', 'catalogs', 'variants', 'category_id'].every(k => k in w),
        vKeys: ['age_group', 'models'].every(k => k in v),
        mKeys: ['id', 'name', 'price', 'images'].every(k => k in v.models[0]),
        cats: Array.isArray(d.categories) && d.categories.every(x => 'id' in x && 'name' in x),
        ages: [...new Set(d.workshops.filter(x => x.catalogs.includes('stem')).flatMap(x => x.variants.map(y => y.age_group)))]
      };
    });
    assert.equal(c.mount, 'function'); assert.equal(c.imageUrl, 'function');
    assert.ok(c.wKeys && c.vKeys && c.mKeys && c.cats, 'public data shape changed: ' + JSON.stringify(c));
    for (const label of Object.values(AGES)) assert.ok(c.ages.includes(label), `age label ${label} no longer exists in catalog data`);
    const ui = await inShadow(page, sr => ({
      grid: !!sr.querySelector('.cards-grid'), dialog: !!sr.querySelector('dialog.workshop-detail'),
      cardId: !!sr.querySelector('.workshop-card')?.dataset.id, detailBtn: !!sr.querySelector('.workshop-card .detail-btn')
    }));
    assert.deepEqual(ui, { grid: true, dialog: true, cardId: true, detailBtn: true });
    assert.deepEqual(page.errors, []);
    await page.close();
  });
});

describe('STEM track 2 embed', () => {
  for (const [ageKey, label] of Object.entries(AGES)) {
    test(`age ${ageKey}: card list equals the original catalog data for ${label}`, async () => {
      const page = await openPage(`#/track/workshops/age/${ageKey}`);
      await waitCards(page);
      const { workshops } = await catalogData(page);
      const expected = workshops.filter(w => w.variants.some(v => v.age_group === label));
      const titles = await inShadow(page, sr => [...sr.querySelectorAll('.workshop-card .card-title')].map(e => e.textContent.trim()));
      assert.equal(titles.length, expected.length);
      assert.deepEqual([...titles].sort(), expected.map(w => w.title.trim()).sort());
      assert.deepEqual(page.errors, []);
      await page.close();
    });
  }

  test('default age and A4 print use the original data without an age-picker page', async () => {
    const page = await openPage('#/track/workshops');
    await waitCards(page);
    const { workshops } = await catalogData(page);
    assert.equal(await page.locator('.sci-age-card').count(), 0);
    assert.deepEqual(await page.$$eval('.sci-tabs .sci-tab', es => es.map(e => e.textContent)), ['כיתות א׳–ג׳', 'כיתות ד׳–ו׳']);
    assert.equal(await page.textContent('.sci-tabs [aria-selected="true"]'), 'כיתות א׳–ג׳');
    const count = workshops.filter(w => w.variants.some(v => v.age_group === AGES['a-c'])).length;
    assert.equal(await page.textContent('.sci-workshops-meta'), `${count} סדנאות · משך כל סדנה 45 דקות`);
    await page.evaluate(async () => { window.print = () => {}; await window.SCIENCE_UI.printA4(); });
    const print = await page.textContent('#printRoot');
    const printedVariants=workshops.filter(w=>w.variants.some(v=>Object.values(AGES).includes(v.age_group))).length;
    assert.equal(await page.locator('#printRoot .sp-workshop-card').count(),printedVariants);
    assert.ok(print.includes('כיתות א׳–ג׳')&&print.includes('כיתות ד׳–ו׳'));
    assert.ok(await page.locator('.sci-tabs').isVisible(), 'printing must not replace the workshop list');
    await page.close();
  });

  for (const [name, viewport] of Object.entries(VIEWPORTS)) {
    test(`shared course shell, direct age switching and return navigation (${name})`, async () => {
      const page = await openPage('#/track/courses', viewport);
      try {
        await page.waitForSelector('.sci-tabs');
        const reference = await page.evaluate(() => {
          const rect = e => { const r = e.getBoundingClientRect(); return { top: r.top, width: r.width, height: r.height }; };
          const style = getComputedStyle(document.querySelector('.sci-tab'));
          return { head: rect(document.querySelector('.sci-courses-head')), tabs: rect(document.querySelector('.sci-tabs')), card: rect(document.querySelector('.sci-course-card')), tabFont: style.font, tabRadius: style.borderRadius };
        });
        await page.evaluate(() => { location.hash = '#/track/workshops'; });
        await waitCards(page);
        const actual = await page.evaluate(() => {
          const rect = e => { const r = e.getBoundingClientRect(); return { top: r.top, width: r.width, height: r.height }; };
          const style = getComputedStyle(document.querySelector('.sci-tab'));
          const sr = document.querySelector('.sci-ws-host').shadowRoot;
          return { head: rect(document.querySelector('.sci-courses-head')), tabs: rect(document.querySelector('.sci-tabs')), card: rect(sr.querySelector('.workshop-card')), tabFont: style.font, tabRadius: style.borderRadius };
        });
        assert.deepEqual(actual.head, reference.head, 'same heading position and content width');
        assert.equal(actual.tabs.top, reference.tabs.top, 'same selector position');
        assert.equal(actual.tabs.height, reference.tabs.height, 'same selector height');
        assert.equal(actual.tabFont, reference.tabFont);
        assert.equal(actual.tabRadius, reference.tabRadius);
        assert.ok(Math.abs(actual.card.width - reference.card.width) < 1, 'same card width as courses');
        const { workshops } = await catalogData(page);
        for (const ageKey of ['d-f', 'a-c']) {
          await page.locator(`.sci-tabs a[href$="/age/${ageKey}"]`).click();
          await waitCards(page);
          const expected = workshops.filter(w => w.variants.some(v => v.age_group === AGES[ageKey]));
          const ids = await inShadow(page, sr => [...sr.querySelectorAll('.workshop-card')].map(c => c.dataset.id));
          assert.deepEqual(ids.sort(), expected.map(w => w.id).sort());
          assert.equal(await page.textContent('.sci-workshops-meta'), `${expected.length} סדנאות · משך כל סדנה 45 דקות`);
          assert.equal(await page.textContent('.sci-tabs [aria-selected="true"]'), 'כיתות ' + AGES[ageKey]);
          assert.equal(await page.locator('.sci-age-card').count(), 0);
        }
        await inShadow(page, sr => sr.querySelector('.workshop-card .detail-btn').click());
        await page.waitForFunction(() => document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.workshop-detail').open);
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !/\/item\//.test(location.hash));
        await page.locator('.sci-header-actions .sci-btn-back').click();
        await page.waitForSelector('.sci-track-grid');
        assert.equal(await page.locator('.sci-ws-host').count(), 0);
        assert.deepEqual(page.errors, []);
      } finally {
        await page.close();
      }
    });
  }

  for (const [name, vp] of Object.entries(VIEWPORTS)) {
    test(`layout and readability (${name})`, async () => {
      const page = await openPage('#/track/workshops/age/d-f', vp);
      await waitCards(page);
      await page.waitForTimeout(500);
      await page.evaluate(() => document.fonts.ready);
      const m = await inShadow(page, sr => {
        const cards = [...sr.querySelectorAll('.workshop-card')];
        const r = e => e.getBoundingClientRect();
        const rows = new Map();
        for (const c of cards) { const t = Math.round(r(c).top + scrollY); rows.set(t, (rows.get(t) || 0) + 1); }
        const px = (e, p) => parseFloat(getComputedStyle(e)[p]);
        const sample = cards[0];
        const gaps = cards.map(c => {
          const body = c.querySelector('.card-body'), actions = c.querySelector('.card-actions');
          const last = [...body.children].filter(x => x !== actions && x.offsetHeight).pop();
          return r(actions).top - r(last).bottom;
        });
        const clipped = cards.filter(c => {
          const t = c.querySelector('.card-title'); return t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1;
        }).length;
        const imgs = cards.map(c => c.querySelector('.card-media img')).filter(Boolean);
        return {
          perRow: [...rows.values()], width: r(sample).width, title: px(sample.querySelector('.card-title'), 'fontSize'),
          subtitle: px(sample.querySelector('.card-subtitle'), 'fontSize'), summary: px(sample.querySelector('.card-summary'), 'fontSize'),
          button: px(sample.querySelector('.detail-btn'), 'fontSize'), category: px(sample.querySelector('.category-line'), 'fontSize'),
          summaryLineHeight: px(sample.querySelector('.card-summary'), 'lineHeight'),
          maxGap: Math.max(...gaps), medianGap: [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)], overflowX: document.documentElement.scrollWidth > innerWidth, clipped,
          hiddenChoose: cards.every(c => !c.querySelector('.choose-btn')?.checkVisibility()),
          imgFit: [...new Set(imgs.map(i => getComputedStyle(i).objectFit))],
          lastRowCentered: (() => { const last = cards.slice(-(([...rows.values()].pop()))); const l = Math.min(...last.map(c => r(c).left)), rr = Math.max(...last.map(c => r(c).right)); return Math.abs((l + rr) / 2 - innerWidth / 2) < 24; })()
        };
      });
      assert.ok(m.title >= 13, `card title font ${m.title}px is too small`);
      assert.ok(m.subtitle >= 11 && m.summary >= 11 && m.button >= 11 && m.category >= 10, 'card text below readable size: ' + JSON.stringify(m));
      // Font metrics and percentage card widths can introduce fractional pixels.
      assert.ok(Math.round(m.maxGap) <= 42, `excess vertical space inside a card: ${m.maxGap}px`);
      // Four narrower tablet columns keep complete summaries: equal-height rows
      // can need one extra line of space compared with the old three-column grid.
      const medianLimit = 12 + (name === 'tablet' ? m.summaryLineHeight : 0);
      assert.ok(m.medianGap <= medianLimit, `typical card has excess vertical space: ${m.medianGap}px`);
      assert.equal(m.clipped, 0, 'card titles are clipped');
      assert.equal(m.overflowX, false, 'horizontal overflow');
      assert.ok(m.hiddenChoose, 'card selection buttons must be hidden in STEM');
      assert.deepEqual(m.imgFit, ['contain'], 'card images must not be cropped');
      assert.ok(m.lastRowCentered, 'last row is not centred');
      const first = m.perRow[0];
      if (name === 'desktop') assert.equal(first, 4, 'wide desktop must show 4 cards per row: ' + m.perRow);
      if (name === 'tablet') assert.equal(first, 4, `tablet must match course columns: ${m.perRow}`);
      if (name === 'phone') assert.equal(first, 2, `phone rows: ${m.perRow}`);
      assert.deepEqual(page.errors, []);
      await page.close();
    });
  }

  test('modal: hidden selection UI, prices, models, gallery, uncropped images, navigation', async () => {
    const page = await openPage('#/track/workshops/age/a-c');
    await waitCards(page);
    const { workshops } = await catalogData(page);
    const label = AGES['a-c'];
    const variantOf = w => w.variants.find(v => v.age_group === label);
    const multi = workshops.find(w => variantOf(w) && variantOf(w).models.length > 1);
    const rich = workshops.find(w => variantOf(w) && variantOf(w).models.some(m => (m.images || []).length > 1));
    assert.ok(multi && rich, 'expected data with a multi-model and a multi-image workshop');

    await page.evaluate(() => window.scrollTo(0, 400));
    const y0 = await page.evaluate(() => scrollY);
    await inShadow(page, (sr, id) => sr.querySelector(`.workshop-card[data-id="${id}"] .detail-btn`).click(), multi.id);
    await page.waitForFunction(() => document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.workshop-detail').open);
    assert.match(await page.evaluate(() => location.hash), new RegExp(`/age/a-c/item/${multi.id}$`));

    const d = await inShadow(page, (sr, wanted) => {
      const dlg = sr.querySelector('dialog.workshop-detail');
      const visible = e => !!e && e.checkVisibility();
      return {
        choose: [...dlg.querySelectorAll('.dialog-actions, .dialog-actions *')].some(visible),
        selectionText: /הוספה לרשימת הבחירה|רשימת בחירה/.test([...dlg.querySelectorAll('button')].filter(visible).map(b => b.textContent).join(' ')),
        header: visible(sr.querySelector('.header-selection')) || visible(sr.querySelector('.selection-bar')),
        text: dlg.innerText, models: dlg.querySelectorAll('.model-option').length,
        modelsVisible: [...dlg.querySelectorAll('.model-option')].every(visible),
        pricing: dlg.querySelector('.detail-pricing')?.innerText || ''
      };
    });
    assert.equal(d.choose, false, '"add to selection" area must be hidden in the STEM modal');
    assert.equal(d.selectionText, false);
    assert.equal(d.header, false);
    assert.equal(d.models, variantOf(multi).models.length, 'model options must match data');
    assert.ok(d.modelsVisible);
    assert.match(d.pricing, /\d+\s*₪/, 'price missing in modal');
    const price = variantOf(multi).models[0].price ?? multi.default_price;
    if (price) assert.ok(d.pricing.replace(/,/g, '').includes(String(Math.round(Number(price)))), `price ${price} not shown: ${d.pricing}`);

    await inShadow(page, sr => sr.querySelectorAll('dialog.workshop-detail .model-option')[1].click());
    await page.waitForTimeout(300);
    assert.equal(await inShadow(page, sr => sr.querySelectorAll('dialog.workshop-detail .model-option')[1].getAttribute('aria-pressed')), 'true', 'model selection must work');

    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.workshop-detail').open);
    await page.waitForFunction(() => !/\/item\//.test(location.hash));
    assert.ok(Math.abs((await page.evaluate(() => scrollY)) - y0) < 4, 'scroll position must be restored after closing');

    await page.goto(`${base}/stem/#/track/workshops/age/a-c/item/${rich.id}`);
    await page.waitForFunction(() => document.querySelector('.sci-ws-host')?.shadowRoot?.querySelector('dialog.workshop-detail')?.open, null, { timeout: 30000 });
    await page.waitForFunction(() => document.querySelector('.sci-ws-host').shadowRoot.querySelectorAll('dialog.workshop-detail .gallery-main img').length === 1 && document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.workshop-detail .gallery-main img').complete && document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.workshop-detail .gallery-main img').naturalWidth > 0, null, { timeout: 30000 });
    const g = await inShadow(page, sr => {
      const dlg = sr.querySelector('dialog.workshop-detail');
      const fit = e => getComputedStyle(e).objectFit;
      const inside = (img, box) => { const a = img.getBoundingClientRect(), b = box.getBoundingClientRect(); return a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1; };
      const main = dlg.querySelector('.gallery-main img');
      return {
        thumbs: dlg.querySelectorAll('.thumb').length, mainFit: fit(main), mainInside: inside(main, dlg.querySelector('.gallery-main')),
        thumbFit: [...dlg.querySelectorAll('.thumb img')].map(fit), optionFit: [...dlg.querySelectorAll('.model-option img')].map(fit),
        src: main.src
      };
    });
    const model = variantOf(rich).models.find(m => (m.images || []).length > 1);
    assert.equal(g.thumbs, model.images.length, 'gallery thumbnails must match data');
    assert.equal(g.mainFit, 'contain'); assert.ok(g.mainInside, 'gallery image exceeds its frame (cropped)');
    assert.ok(g.thumbFit.every(f => f === 'contain') && g.optionFit.every(f => f === 'contain'), 'thumbnails must not be cropped');
    await inShadow(page, sr => [...sr.querySelectorAll('dialog.workshop-detail .thumb')].find(b => b.getAttribute('aria-pressed') !== 'true').click());
    await page.waitForFunction(src => document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.workshop-detail .gallery-main img')?.src !== src, g.src, { timeout: 15000 });
    await inShadow(page, sr => sr.querySelector('dialog.workshop-detail .gallery-main img').click());
    await page.waitForFunction(() => document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.lightbox')?.open, null, { timeout: 10000 });
    const lb = await inShadow(page, sr => { const i = sr.querySelector('dialog.lightbox img'); const b = i.getBoundingClientRect(); return { fit: getComputedStyle(i).objectFit, w: i.naturalWidth, inView: b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1 && b.left >= -1 && b.top >= -1 }; });
    assert.equal(lb.fit, 'contain'); assert.ok(lb.inView, 'lightbox image exceeds viewport');
    await page.keyboard.press('Escape');

    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !/\/item\//.test(location.hash));
    await page.evaluate(() => document.querySelector('.sci-ws-host').shadowRoot.querySelector('.workshop-card .detail-btn').click());
    await page.waitForFunction(() => /\/item\//.test(location.hash));
    await page.goBack();
    await page.waitForFunction(() => !/\/item\//.test(location.hash) && !document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.workshop-detail').open);
    await page.goForward();
    await page.waitForFunction(() => document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.workshop-detail').open);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  test('leaving the workshops route cleans up', async () => {
    const page = await openPage('#/track/workshops/age/a-c');
    await waitCards(page);
    await page.evaluate(() => { location.hash = '#/track/courses'; });
    await page.waitForFunction(() => !document.querySelector('.sci-ws-host'));
    assert.equal(await page.evaluate(() => document.body.classList.contains('no-scroll')), false);
    await page.close();
  });

  test('graceful message when the original catalog assets are unavailable', async () => {
    const page = await browser.newPage({ viewport: VIEWPORTS.desktop });
    await page.route('**/workshops/assets/catalog.js*', r => r.abort());
    await page.goto(`${base}/stem/#/track/workshops/age/a-c`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.sci-error', { timeout: 30000 });
    assert.ok(await page.$('.sci-crumbs'), 'navigation must remain available');
    await page.close();
  });
});

describe('original catalog stays unchanged and fully functional', () => {
  test('/workshops/ keeps the selection button active', async () => {
    const page = await browser.newPage({ viewport: VIEWPORTS.desktop });
    await page.goto(`${base}/workshops/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.workshop-card .detail-btn', { timeout: 30000 });
    assert.ok(await page.$eval('.workshop-card .choose-btn', e => e.checkVisibility()), 'card choose button must be visible in the original');
    await page.click('.workshop-card .detail-btn');
    await page.waitForSelector('dialog.workshop-detail[open]');
    const btn = page.locator('dialog.workshop-detail .dialog-actions .btn-primary');
    assert.ok(await btn.isVisible(), 'modal selection button must be visible in the original');
    assert.ok(await btn.isEnabled());
    assert.match(await btn.innerText(), /בחירה/);
    await btn.click();
    await page.waitForFunction(() => /1/.test(document.querySelector('.header-selection')?.innerText || document.querySelector('.selection-bar')?.innerText || ''), null, { timeout: 5000 });
    await page.close();
  });
});

describe('public workshop selection cart', () => {
  for (const [name, viewport] of Object.entries({ desktop: VIEWPORTS.desktop, phone: VIEWPORTS.phone })) {
    test(`detail cart updates immediately and opens the inquiry (${name})`, async () => {
      const page = await browser.newPage({ viewport });
      try {
        await page.goto(`${base}/space/`, { waitUntil: 'domcontentloaded' });
        await page.locator('.workshop-card .detail-btn').first().waitFor({ timeout: 30000 });
        const detail = page.locator('dialog.workshop-detail');
        const cart = detail.locator('.detail-cart');
        const count = cart.locator('.detail-cart-count');
        const add = detail.locator('.detail-add');
        const first = page.locator('.workshop-card .detail-btn').first();
        await first.click();
        await cart.waitFor();
        assert.equal(await count.textContent(), '0');
        assert.ok(await cart.isDisabled());
        await add.click();
        assert.equal(await count.textContent(), '1');
        assert.equal(await add.getAttribute('aria-pressed'), 'true');
        assert.ok(await detail.evaluate(d => d.open));
        await add.click();
        assert.equal(await count.textContent(), '0');
        assert.equal(await add.getAttribute('aria-pressed'), 'false');
        await add.click();
        await detail.locator('.dialog-close').click();
        await page.locator('.workshop-card .detail-btn').nth(1).click();
        assert.equal(await count.textContent(), '1');
        await add.click();
        assert.equal(await count.textContent(), '2');
        await cart.click();
        assert.equal(await detail.evaluate(d => d.open), false);
        const inquiry = page.locator('dialog.inquiry-dialog');
        await inquiry.waitFor();
        assert.equal(await inquiry.locator('.inquiry-list li').count(), 2);
        await inquiry.locator('.inquiry-list .text-button').first().click();
        assert.equal(await inquiry.locator('.inquiry-list li').count(), 1);
        await inquiry.locator('.dialog-close').click();
        await first.click();
        assert.equal(await count.textContent(), '1');
      } finally { await page.close(); }
    });
  }
});
