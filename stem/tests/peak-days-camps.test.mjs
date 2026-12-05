/*
 * Tests for the Science & Technology catalog v2: shared page design, compact age tabs,
 * peak days (direct view, 3 age groups, 4 stations per day) and camps (2 cards).
 *
 * Run:  npm i --no-save playwright-core && node --test stem/tests/
 * Env:  STEM_BASE   test an already deployed origin instead of a local static server
 *       CHROME_PATH path to a Chrome/Chromium binary (defaults to the system Google Chrome)
 *
 * The staged peak-day rows (workshops/backend/peak-days-camps-v2.sql) are overlaid on the live
 * science_tech_public() response from fixtures/peak-days-v2.json, so the tests work both before
 * and after the rows are published. Workshop data (titles, covers, variants) is always live.
 */
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const raw = JSON.parse(fs.readFileSync(path.join(here, 'fixtures/peak-days-v2.json'), 'utf8'));
const fixture = { items: [...raw.items, ...raw.camps.items], links: [...raw.links, ...raw.camps.links] };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, tablet: { width: 820, height: 1100 }, phone: { width: 390, height: 844 } };

const GROUPS = {
  'peak-grp-a-b': { tab: 'כיתות א׳–ב׳', days: ['מסע בין כוכבים', 'מדע בתנועה', 'הקסם שבמדע'] },
  'peak-grp-c-d': { tab: 'כיתות ג׳–ד׳', days: ['מעבדת האור והאשליות', 'מהנדסים צעירים', 'חוקרים ומגלים'] },
  'peak-grp-e-f': { tab: 'כיתות ה׳–ו׳', days: ['SpaceTech – טכנולוגיות החלל', 'מהנדסי המחר', 'מעבדת המדע'] }
};
const STATIONS = {
  'pk-ab-stars': ['מערכת השמש', 'אסטרונאוט מרחף', 'טיל סופרנובה', 'אסטרונאוט וחללית'],
  'pk-ab-motion': ['פרוגי המקפצת', 'פרפרטוס', 'מכונית מגנטית', 'ציפור האיזון'],
  'pk-ab-magic': ['צמידי שמש', 'קופת קסמים', 'גיטרה', 'שעון רובוט'],
  'pk-cd-light': ['טלסקופ', 'משקפת', 'פריסקופ', 'קופת קסמים'],
  'pk-cd-young-engineers': ['מטוס טריינר', 'שעון רובוט', 'מכונית מגנטית', 'נשכן מפרקים'],
  'pk-cd-explorers': ['חדר בריחה – עולם הביומימיקרי הקסום', 'ציפור האיזון', 'פרפרטוס', 'גיטרה'],
  'pk-ef-spacetech': ['חללית בראשית', 'רובר', 'מופעי הירח', 'מערכת השמש'],
  'pk-ef-engineers': ['גשר לאונרדו', 'קטפולטה', 'מאזניים', 'מכונית בלון'],
  'pk-ef-science-lab': ['ג׳וני השלד', 'באקי בול', 'כדורי ברנולי', 'ספינר']
};

let server, base, browser;

function startServer() {
  return new Promise(resolve => {
    const s = http.createServer((req, res) => {
      const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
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
// Drain intercepted requests before disposing their Playwright request context.
async function closePage(page) {
  if (page.isClosed()) return;
  await page.unrouteAll({ behavior: 'wait' });
  await page.close();
}

after(async () => {
  try {
    for (const context of browser?.contexts() || []) {
      for (const page of context.pages()) await closePage(page);
    }
  } finally {
    await browser?.close();
    server?.close();
  }
});

async function openPage(hash, viewport = VIEWPORTS.desktop) {
  const page = await browser.newPage({ viewport });
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.route('**/rest/v1/rpc/science_tech_public', async route => {
    const res = await route.fetch();
    const data = await res.json();
    const ids = new Set(fixture.items.map(i => i.id));
    data.items = [...(data.items || []).filter(i => !ids.has(i.id)), ...fixture.items];
    data.links = [...(data.links || []).filter(l => !(l.link_role === 'station' && ids.has(l.item_id))), ...fixture.links];
    await route.fulfill({ response: res, json: data });
  });
  await page.goto(`${base}/stem/${hash}`, { waitUntil: 'domcontentloaded' });
  return page;
}

const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

// Measure the live interface, not its hidden, independently sized print clones.
const rect = (page, sel) => page.$$eval(sel, els => els.filter(e=>!e.closest('#printRoot,.sp-print-stage')).map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2 }; }));

describe('shared design and compact age selectors', () => {
  test('courses: centered head, compact tabs (28-34px, fit-content), switching without reload', async () => {
    const page = await openPage('#/track/courses');
    await page.waitForSelector('.sci-tab');
    await page.evaluate(() => { window.__noReload = true; });
    const tabs = await rect(page, '.sci-tab');
    const bar = (await rect(page, '.sci-tabs'))[0];
    assert.equal(tabs.length, 2);
    assert.ok(bar.h >= 28 && bar.h <= 34, `tab bar height ${bar.h}`);
    assert.ok(bar.w < 520, `tab bar must fit its text, got ${bar.w}px`);
    assert.ok(Math.abs(bar.cx - 720) < 2, 'tabs must be centered');
    const h2 = (await rect(page, '.sci-courses-head h2'))[0];
    assert.ok(Math.abs(h2.cx - 720) < 2, 'heading must be centered');
    await page.click('.sci-tab:not(.is-active)');
    await page.waitForFunction(() => /age-courses-middle/.test(location.hash));
    assert.equal(await page.evaluate(() => window.__noReload), true, 'switching must not reload the page');
    assert.equal(await page.$$eval('.sci-tab.is-active', e => e.length), 1);
    assert.deepEqual(page.errors, []);
    await closePage(page);
  });

  test('workshops track uses the same centered head', async () => {
    const page = await openPage('#/track/workshops');
    await page.waitForSelector('.sci-courses-head h2');
    assert.equal(await page.$$eval('.sci-section-kicker', e => e.length), 0);
    assert.equal(await page.textContent('.sci-courses-head p'), 'התנסות מעשית ויצירת תוצרים אישיים.');
    const h2 = (await rect(page, '.sci-courses-head h2'))[0];
    assert.ok(Math.abs(h2.cx - 720) < 2);
    await closePage(page);
  });
});

describe('peak days', () => {
  test('direct view: heading, compact tabs, 3 cards per group, default א׳–ב׳', async () => {
    const page = await openPage('#/track/peak_days');
    await page.waitForSelector('.sci-peak-card');
    assert.equal(await page.textContent('.sci-courses-head h2'), 'ימי שיא במדע וטכנולוגיה');
    assert.equal(await page.textContent('.sci-courses-head p'), 'חוויות מדעיות המשלבות חקר, גילוי והתנסות.');
    assert.deepEqual(await page.$$eval('.sci-tab', e => e.map(x => x.textContent.trim())), Object.values(GROUPS).map(g => g.tab));
    assert.equal(await page.$eval('.sci-tab.is-active', e => e.textContent.trim()), 'כיתות א׳–ב׳');
    const bar = (await rect(page, '.sci-tabs'))[0];
    assert.ok(bar.h >= 28 && bar.h <= 34 && bar.w < 360, `tab bar ${bar.w}x${bar.h}`);
    assert.equal(await page.$$eval('.sci-age-card', e => e.length), 0, 'no age navigation cards');

    await page.evaluate(() => { window.__noReload = true; });
    for (const [gid, g] of Object.entries(GROUPS)) {
      await page.click(`.sci-tab[href$="${gid}"]`);
      await page.waitForFunction(id => document.querySelector('.sci-tab.is-active')?.getAttribute('href').endsWith(id), gid);
      assert.deepEqual(await page.$$eval('.sci-peak-card h3', e => e.map(x => x.textContent.trim())), g.days);
      const cards = await rect(page, '.sci-peak-card');
      assert.equal(cards.length, 3);
      assert.ok(cards.every(c => Math.abs(c.y - cards[0].y) < 2), 'three cards in one row on desktop');
      assert.ok(cards.every(c => Math.abs(c.w - cards[0].w) < 1 && c.w <= 210), `uniform, not stretched: ${cards.map(c => c.w)}`);
      const mid = (cards[0].x + cards.at(-1).x + cards.at(-1).w) / 2;
      assert.ok(Math.abs(mid - 720) < 2, 'cards centered');
      const facts = await page.$$eval('.sci-peak-card .sci-course-facts', e => e.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
      assert.deepEqual(facts, Array(3).fill('4 סדנאות4 שעות פעילות'));
      const text = await page.$eval('.sci-tab-panel', e => e.innerText);
      assert.ok(!/לוויין/.test(text) && !/חדר בריחה/.test(text), 'no satellite and no standalone escape room card');
      await page.waitForFunction(() => [...document.querySelectorAll('.sci-peak-card img')].every(i => i.complete), null, { timeout: 15000 }).catch(() => {});
      const imgs = await page.$$eval('.sci-peak-card img', e => e.map(i => i.complete && i.naturalWidth > 0));
      assert.deepEqual(imgs, [true, true, true]);
    }
    assert.equal(await page.evaluate(() => window.__noReload), true);
    assert.ok(await noOverflow(page));
    assert.deepEqual(page.errors, []);
    await closePage(page);
  });

  test('each peak day uses its assigned existing icon, small, uniform and uncropped', async () => {
    const ICONS = { 'pk-ab-stars': 'stars', 'pk-ab-motion': 'motion', 'pk-ab-magic': 'magic', 'pk-cd-light': 'light', 'pk-cd-young-engineers': 'innovation', 'pk-cd-explorers': 'nature', 'pk-ef-spacetech': 'space', 'pk-ef-engineers': 'engineers', 'pk-ef-science-lab': 'life' };
    for (const [gid, g] of Object.entries(GROUPS)) {
      const page = await openPage(`#/track/peak_days/age/${gid}`, { width: 1280, height: 720 });
      await page.waitForSelector('.sci-peak-card');
      const cards = await page.$$eval('.sci-peak-card', e => e.map(c => ({ id: c.getAttribute('href').split('/').pop(), src: new URL(c.querySelector('img').src).pathname, fit: getComputedStyle(c.querySelector('img')).objectFit, h: c.querySelector('img').getBoundingClientRect().height })));
      assert.equal(cards.length, 3);
      for (const c of cards) {
        assert.equal(c.src, `/stem/assets/images/${ICONS[c.id]}.webp`, c.id);
        assert.equal(c.fit, 'contain');
        assert.ok(c.h <= 110 && Math.abs(c.h - cards[0].h) < 1, `icon height ${c.h}`);
      }
      await closePage(page);
    }
  });

  for (const [gid, g] of Object.entries(GROUPS)) {
    test(`days of ${g.tab}: 4 stations each, escape room only inside a day`, async () => {
      const page = await openPage(`#/track/peak_days/age/${gid}`);
      await page.waitForSelector('.sci-peak-card');
      for (let i = 0; i < 3; i++) {
        await page.click(`.sci-peak-card >> nth=${i}`);
        await page.waitForSelector('.sci-station-card');
        const dayId = await page.evaluate(() => location.hash.split('/item/')[1]);
        assert.ok(STATIONS[dayId], `unexpected day id ${dayId}`);
        assert.equal(await page.textContent('.sci-peak-head h2'), g.days[i]);
        assert.equal(await page.textContent('.sci-catalog-price'),'מחיר ליום שיא (4 שעות), לכיתה / קבוצה עד 30 תלמידים: 3,000 ש"ח');
        assert.equal(await page.locator('.sci-peak-stations + .sci-catalog-price').count(),1);
        const titles = await page.$$eval('.sci-station-card h3', e => e.map(x => x.textContent.trim()));
        assert.equal(titles.length, 4, `${g.days[i]} must show 4 stations`);
        STATIONS[dayId].forEach((expected, k) => assert.ok(titles[k].startsWith(expected), `${dayId} station ${k + 1}: "${titles[k]}" vs "${expected}"`));
        assert.ok(titles.every(t => !/צלחת לוויין|^לוויין/.test(t)), 'no satellite / satellite dish');
        const chips = await page.$$eval('.sci-peak-head .sci-chip', e => e.map(x => x.textContent.trim()));
        assert.ok(chips.includes('4 סדנאות') && chips.includes('4 שעות פעילות'), chips.join('|'));
        const cards = await rect(page, '.sci-station-card');
        assert.ok(cards.every(c => Math.abs(c.w - cards[0].w) < 1 && c.w <= 210));
        assert.equal(new Set(cards.map(card => Math.round(card.y))).size, 1);
        assert.ok(await page.locator('.sci-peak-stations').evaluate(grid => grid.getBoundingClientRect().bottom <= innerHeight));
        assert.ok(await noOverflow(page));
        const subs = await page.$$eval('.sci-station-card .sci-course-sub', e => e.map(x => x.textContent.trim()));
        assert.ok(subs.every(Boolean), 'each station shows a short description');
        await page.goBack();
        await page.waitForSelector('.sci-peak-card');
      }
      assert.deepEqual(page.errors, []);
      await closePage(page);
    });
  }

  test('workshop station opens the original catalog detail; back and Escape work', async () => {
    const page = await openPage('#/track/peak_days/age/peak-grp-a-b/item/pk-ab-motion');
    await page.waitForSelector('.sci-station-card');
    const first = (await page.$eval('.sci-station-card h3', e => e.textContent.trim()));
    await page.click('.sci-station-card >> nth=0');
    await page.waitForFunction(() => document.querySelector('.sci-ws-host')?.shadowRoot?.querySelector('dialog.workshop-detail')?.open, null, { timeout: 30000 });
    const d = await page.evaluate(() => {
      const dlg = document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.workshop-detail');
      const visible = e => !!e && e.checkVisibility();
      return {
        text: dlg.innerText,
        priceCount: dlg.querySelectorAll('.detail-pricing,.dialog-price').length,
        choose: [...dlg.querySelectorAll('.dialog-actions, .dialog-actions *')].some(visible),
        grid: visible(document.querySelector('.sci-ws-host').shadowRoot.querySelector('.cards-grid')),
        age: [...dlg.querySelectorAll('.detail-age-switch button, .age-switch button')].length
      };
    });
    assert.ok(d.text.includes(first.split(' – ')[0]), 'dialog shows the same workshop');
    assert.equal(d.priceCount, 0, 'peak-day stations must not show individual prices');
    assert.doesNotMatch(d.text, /\b(?:null|undefined)\b/i, 'omitted price and optional sections must not render placeholder text');
    const literalNodes = await page.$eval('.sci-ws-host', h => [...h.shadowRoot.querySelector('dialog[open] .dialog-grid').querySelectorAll('*')].flatMap(e => [...e.childNodes]).filter(n => n.nodeType === Node.TEXT_NODE && /^(null|undefined)$/i.test(n.textContent.trim())).length);
    assert.equal(literalNodes, 0, 'no literal null text nodes in workshop detail');
    assert.equal(d.choose, false);
    assert.equal(d.grid, false, 'the embedded card grid must stay hidden');
    assert.ok(await noOverflow(page));
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.workshop-detail').open);
    await page.click('.sci-btn-back');
    await page.waitForSelector('.sci-peak-card');
    assert.equal(await page.$('.sci-ws-host'), null, 'embed cleaned up after leaving the day');
    assert.equal(await page.evaluate(() => document.body.classList.contains('no-scroll')), false);
    assert.deepEqual(page.errors, []);
    await closePage(page);
  });

  test('escape-room station opens its details with the preparation note', async () => {
    const page = await openPage('#/track/peak_days/age/peak-grp-c-d/item/pk-cd-explorers');
    await page.waitForSelector('.sci-station-card');
    await page.click('.sci-station-card >> nth=0');
    await page.waitForSelector('#sciDialog[open]');
    const text = await page.$eval('#sciDialog', e => e.innerText);
    assert.match(text, /עולם הביומימיקרי הקסום/);
    assert.match(text, /פעילות הכנה/);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#sciDialog').open);
    await closePage(page);
  });

  test('legacy routes and unpublished compositions are not shown', async () => {
    for (const hash of ['#/track/peak_days/item/peak-stars', '#/track/peak_days/item/escape-biomimicry', '#/track/peak_days/age/age-peak-a-c', '#/track/peak_days/item/peak-ai-day']) {
      const page = await openPage(hash);
      await page.waitForSelector('.sci-peak-card');
      assert.equal(await page.evaluate(() => location.hash), '#/track/peak_days', hash);
      const text = await page.$eval('.sci-main', e => e.innerText);
      assert.ok(!/AI Day|Innovation Day|מדע באוויר/.test(text));
      await closePage(page);
    }
  });

  for (const [name, vp] of Object.entries(VIEWPORTS)) {
    test(`layout (${name})`, async () => {
      for (const hash of ['#/track/peak_days', '#/track/peak_days/age/peak-grp-c-d/item/pk-cd-light', '#/track/camps', '#/track/courses']) {
        const page = await openPage(hash, vp);
        await page.waitForSelector('.sci-course-card');
        await page.waitForTimeout(400);
        assert.ok(await noOverflow(page), `horizontal overflow on ${hash} at ${name}`);
        const cards = await rect(page, '.sci-course-card');
        assert.ok(cards.every(c => c.w <= 210), `${hash}: card wider than 210px at ${name}: ${cards.map(c => c.w)}`);
        if (/^#\/track\/peak_days$/.test(hash) && name === 'phone') assert.ok(cards.length === 3 && cards[0].y === cards[1].y);
        const tab = (await rect(page, '.sci-tabs'))[0];
        if (tab) assert.ok(tab.h <= 44 && tab.w <= vp.width, `tabs ${tab.w}x${tab.h} at ${name}`);
        assert.deepEqual(page.errors, [], hash);
        await closePage(page);
      }
    });
  }
});

describe('camps', () => {
  test('two equal cards shown immediately, no intermediate step, detail view', async () => {
    const page = await openPage('#/track/camps');
    await page.waitForSelector('.sci-course-card');
    assert.equal(await page.textContent('.sci-courses-head h2'), 'קייטנות מדע וטכנולוגיה');
    assert.equal(await page.textContent('.sci-courses-head p'), 'חוויות חקר ויצירה בחופשות הלימודים ובקיץ.');
    assert.equal(await page.$('.sci-tabs'), null, 'no age selector');
    assert.equal(await page.$('.sci-age-card'), null);
    const titles = await page.$$eval('.sci-course-card h3', e => e.map(x => x.textContent.trim()));
    const subs = await page.$$eval('.sci-course-card .sci-course-sub', e => e.map(x => x.textContent.trim()));
    assert.deepEqual(titles, ['טכנו-כיף', 'על חלל']);
    assert.deepEqual(subs, ['קייטנת מייקרים STEM', 'קייטנת חלל ואסטרונומיה']);
    const cards = await rect(page, '.sci-course-card');
    assert.equal(cards.length, 2);
    assert.ok(Math.abs(cards[0].y - cards[1].y) < 2 && Math.abs(cards[0].w - cards[1].w) < 1 && Math.abs(cards[0].h - cards[1].h) < 1 && cards[0].w <= 210);
    assert.ok(Math.abs((cards[0].x + cards[1].x + cards[1].w) / 2 - 720) < 2, 'cards centered');
    await page.waitForFunction(() => [...document.querySelectorAll('.sci-course-card img')].every(i => i.complete && i.naturalWidth > 0));
    const imgs = await page.$$eval('.sci-course-card img', e => e.map(i => ({ src: new URL(i.src).pathname, fit: getComputedStyle(i).objectFit, ok: i.complete && i.naturalWidth > 0 })));
    assert.deepEqual(imgs, [
      { src: '/stem/assets/images/camp-techno-kef.png', fit: 'contain', ok: true },
      { src: '/stem/assets/images/camp-space.png', fit: 'contain', ok: true }
    ]);
    await page.click('.sci-course-card >> nth=1');
    await page.waitForSelector('.sci-detail');
    assert.match(await page.textContent('.sci-detail h1, .sci-detail h2'), /על חלל/);
    assert.match(await page.textContent('.sci-detail'), /מסע מרתק בעולמות החלל/);
    assert.ok(await noOverflow(page));
    await page.click('.sci-btn-back');
    await page.waitForSelector('.sci-course-card');
    assert.equal(await page.evaluate(() => location.hash), '#/track/camps');
    await page.goto(`${base}/stem/#/track/camps/item/camp-techno-kef`);
    await page.waitForSelector('.sci-detail');
    assert.match(await page.textContent('.sci-detail h1'), /טכנו-כיף/);
    assert.deepEqual(page.errors, []);
    await closePage(page);
  });

  test('two cards side by side on phone', async () => {
    const page = await openPage('#/track/camps', VIEWPORTS.phone);
    await page.waitForSelector('.sci-course-card');
    const cards = await rect(page, '.sci-course-card');
    assert.ok(Math.abs(cards[0].y - cards[1].y) < 2);
    assert.ok(await noOverflow(page));
    await closePage(page);
  });
});

describe('camp detail pages', () => {
  const CAMPS = {
    'camp-techno-kef': {
      title: 'טכנו-כיף', sub: 'קייטנת מייקרים STEM', img: 'camp-techno-kef.png',
      topics: ['אופטיקה', 'פיזיקה', 'כימיה', 'ביולוגיה', 'אסטרונומיה', 'תעופה', 'הנדסה'],
      days: [['אור וצבע', 'צמידי שמש, קליידוסקופ, אופטיקה ואשליות'], ['תנועה והשראה', 'קטפולטה, מכונית תנע, כדורי ברנולי'], ['גוף האדם וכימיה', 'נשכן מפרקים, ג׳וני השלד, כדור מולקולה, חקר טביעות אצבע'], ['מגנטים וכיוונים', 'פרוגי המקפצת, ספינר, מצפן, מכונית מגנטית'], ['מבט לעתיד', 'משקפת, טלסקופ, המצאות ישראליות ומשחק סיכום']],
      workshops: ['צמידי שמש', 'קליידוסקופ', 'קטפולטה', 'כדורי ברנולי', 'נשכן מפרקים', 'ג׳וני השלד', 'באקי בול', 'פרוגי המקפצת', 'ספינר', 'מצפן', 'מכונית מגנטית', 'משקפת', 'טלסקופ'],
      desc: /ללמוד דרך עשייה, חקר והתנסות/
    },
    'camp-space': {
      title: 'על חלל', sub: 'קייטנת חלל ואסטרונומיה', img: 'camp-space.png',
      topics: ['מערכת השמש', 'אסטרונומיה', 'טכנולוגיות החלל', 'אסטרונאוטים', 'חקר הירח', 'שיגור והנעה'],
      days: [['יוצאים למסע במערכת השמש', 'היכרות עם כוכבי הלכת, בניית מערכת השמש ובינגו חלל'], ['התנאים בחלל', 'החלל בישראל, חליפת האסטרונאוט, טריוויה ומשימת צוות'], ['SpaceIL וחללית בראשית', 'המסע לירח, בניית חללית בראשית ושיגור טילים'], ['אסטרונאוטים בחלל', 'אסטרונאוט מרחף, החיים בתחנת החלל ומופעי הירח'], ['סיום המסע ונחיתה בכדור הארץ', 'מעבורת חלל, פעילות Spin-Off, טיל בלון קבוצתי וסיכום המסע']],
      workshops: ['מערכת השמש', 'חללית בראשית', 'טיל סופרנובה', 'אסטרונאוט מרחף', 'מופעי הירח', 'מעבורת חלל'],
      desc: /מסע מרתק בעולמות החלל/
    }
  };

  for (const [id, c] of Object.entries(CAMPS)) {
    test(`${c.title}: content, order, five interactive activity topics, repository workshops`, async () => {
      const page = await openPage(`#/track/camps/item/${id}`);
      await page.waitForSelector('.sci-camp-detail .sci-station-card');
      const detail = '#sciMainWrap .sci-camp-detail';
      const space = id === 'camp-space';
      assert.equal(await page.textContent(`${detail} h1`), c.title);
      assert.equal(await page.textContent(`${detail} .lead`), c.sub);
      assert.match(await page.textContent(`${detail} .sci-space-description`), c.desc);
      const order = await page.$$eval(`${detail} > header, ${detail} > section, ${detail} > footer`, es => es.map(e => e.tagName.toLowerCase()));
      assert.deepEqual(order, ['header', 'section', 'section', 'section', 'footer']);
      assert.equal(await page.$eval(`${detail} .sci-detail-media img`, i => new URL(i.src).pathname), `/stem/assets/images/${c.img}`);
      assert.deepEqual(await page.$$eval('.sci-space-fact', es => es.map(e => e.innerText.replace(/\s+/g, ' ').trim())), ['שכבות גיל כיתות א׳–ו׳', 'ימי פעילות 5', 'שעות ביום 5']);
      assert.match(await page.textContent('.sci-space-caveat'), /בהתאמה לשכבות הגיל.*מתכונת מוצעת/);
      const headings = await page.$$eval('.sci-space-section-head h2', es => es.map(e => e.textContent));
      assert.ok(headings.includes(space ? 'חמישה ימים של מסע בחלל' : 'חמישה ימים של חוויות וגילויים'));
      assert.ok(headings.includes('טעימה מסדנאות המייקרים'));
      assert.deepEqual(await page.$$eval('.sci-camp-topics .sci-chip', e => e.map(x => x.textContent.trim())), c.topics);
      const program = page.locator('#sciMainWrap .sci-camp-activity-program');
      const buttons = program.locator('button');
      const drawer = program.locator('.sci-camp-activity-drawer');
      assert.deepEqual(await buttons.allTextContents(), c.days.map(([title]) => title));
      assert.equal(await program.locator('.sci-day-num, svg').count(), 0);
      assert.equal(await drawer.evaluate(node => node.inert && node.offsetHeight === 0), true);
      assert.equal(await drawer.locator('li').count(), 0);
      for (const [index, [, text]] of c.days.entries()) {
        const button = buttons.nth(index);
        await button.locator(index % 2 ? 'span' : 'img').click();
        assert.deepEqual(await drawer.locator('li').allTextContents(), text.split(', '));
        assert.equal(await program.locator('[aria-expanded="true"]').count(), 1);
        assert.equal(await button.getAttribute('aria-expanded'), 'true');
      }
      await buttons.last().press('Enter');
      await page.waitForFunction(() => document.querySelector('.sci-camp-activity-drawer').offsetHeight === 0);
      assert.equal(await drawer.evaluate(node => node.inert), true);
      assert.equal(await program.locator('.sci-camp-note').count(), 0);
      assert.ok(!/לוח זמנים|שעה \d|\d\d:\d\d/.test(await page.$eval(detail, e => e.innerText)), 'no detailed timetable');
      assert.ok(!/(?<!חופשות שנת הלימודים ו)קיץ בלבד/.test(await page.$eval(detail, e => e.innerText)));
      const titles = await page.$$eval(`${detail} .sci-station-card h3`, e => e.map(x => x.textContent.trim()));
      assert.equal(titles.length, c.workshops.length);
      c.workshops.forEach((w, i) => assert.ok(titles[i].startsWith(w), `${titles[i]} vs ${w}`));
      assert.ok(titles.every(t => !/לוויין/.test(t)), 'no satellite or dish');
      const facts2 = await page.$$eval(`${detail} .sci-station-card .sci-course-facts`, e => e.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
      if (space) {
        assert.deepEqual(facts2, ['כיתות א׳–ו׳', 'כיתות ד׳–ו׳', 'כיתות א׳–ג׳', 'כיתות א׳–ג׳', 'כיתות ד׳–ו׳', 'כיתות א׳–ג׳']);
      } else assert.deepEqual(facts2, ['א׳–ג׳', 'א׳–ג׳', 'ד׳–ו׳', 'ד׳–ו׳', 'א׳–ו׳', 'ד׳–ו׳', 'ד׳–ו׳', 'א׳–ו׳', 'ד׳–ו׳', 'ד׳–ו׳', 'א׳–ו׳', 'א׳–ו׳', 'א׳–ו׳'].map(age => 'כיתות ' + age));
      assert.equal(await page.locator(`${detail} .sci-space-teaser p`).count(), 0);
      assert.ok(!/המאגר המרכזי|לפרטי הסדנה|יום [1-5]/.test(await page.textContent(`${detail} .sci-space-stations`)));
      assert.ok(await noOverflow(page));
      assert.deepEqual(page.errors, []);
      await closePage(page);
    });
  }

  test('camp workshop opens the original catalog dialog; Escape closes it', async () => {
    const page = await openPage('#/track/camps/item/camp-space');
    await page.waitForSelector('.sci-station-card');
    await page.click('.sci-station-card >> nth=1');
    await page.waitForFunction(() => document.querySelector('.sci-ws-host')?.shadowRoot?.querySelector('dialog[open]'));
    assert.match(await page.$eval('.sci-ws-host', h => h.shadowRoot.querySelector('dialog[open]').innerText), /חללית בראשית/);
    assert.ok(await page.$eval('.sci-ws-host', h => !!h.shadowRoot.querySelector('dialog[open] .detail-pricing')), 'camp station retains its existing price');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog[open]'));
    await closePage(page);
  });

  for (const [name, vp] of Object.entries(VIEWPORTS)) {
    test(`space newsletter: scoped theme, original images and compact responsive layout (${name})`, async () => {
      const page = await openPage('#/track/camps/item/camp-space', vp);
      try {
        await page.waitForSelector('.sci-space-teaser');
        await page.waitForFunction(() => document.querySelectorAll('.sci-space-detail .sci-space-teaser img').length === 6);
        await page.$$eval('.sci-space-detail img', async images => {
          images.forEach(image => { image.loading = 'eager'; });
          await Promise.all(images.map(image => image.decode()));
        });
        await page.evaluate(() => document.fonts.ready);
        assert.ok(await page.$('#scienceRoot.sci-space-page'));
        const cards = await rect(page, '.sci-space-teaser');
        assert.equal(cards.length, 6);
        assert.ok(cards.every(r => Math.abs(r.w - cards[0].w) < 1 && Math.abs(r.h - cards[0].h) < 1), 'all teaser dimensions must match');
        const rows = new Set(cards.map(r => Math.round(r.y))).size;
        assert.equal(rows, name === 'phone' ? 2 : 1);
        assert.ok(cards.every(r => r.w <= 150 && r.h <= 150), 'teasers must remain compact');
        assert.ok((await rect(page, '.sci-space-teaser .sci-item-media')).every(r => r.w <= 90 && r.h <= 90));
        assert.equal(await page.$eval('.sci-space-detail', e => getComputedStyle(e).borderTopWidth), '0px', 'no outer panel');
        assert.deepEqual(await page.$$eval('#sciMainWrap .sci-space-teaser img', es => es.map(e => new URL(e.src).pathname)), [
          '/space-workshops/images/1020.webp', '/space-workshops/images/1009.webp',
          '/space-workshops/images/1010.webp', '/space-workshops/images/1018.webp',
          '/space-workshops/images/1037.webp', '/space-workshops/images/1015.webp'
        ]);
        assert.ok(await page.$$eval('#sciMainWrap .sci-space-teaser img', es => es.every(e => getComputedStyle(e).objectFit === 'contain')));
        if (name === 'desktop') {
          const ratio = await page.$eval('.sci-space-hero-art', e => e.getBoundingClientRect().width / e.closest('.sci-space-hero').getBoundingClientRect().width);
          assert.ok(ratio >= .3 && ratio <= .36, 'hero illustration must occupy approximately one third');
        }
        assert.equal(await page.textContent('.sci-space-closing p'), 'חוקרים את החלל, בונים במו ידינו ולוקחים הביתה את חוויית הגילוי!');
        assert.ok(await noOverflow(page));
        await page.evaluate(() => window.SCIENCE_UI.navigate({ track: 'camps', item: 'camp-techno-kef' }));
        await page.waitForSelector('.sci-camp-detail:not(.sci-space-detail)');
        assert.equal(await page.locator('.sci-space-page, .sci-space-detail').count(), 0, 'theme must not leak to the other camp');
        assert.deepEqual(page.errors, []);
      } finally { await closePage(page); }
    });
  }

  test('all six space teasers open their original workshop and retain the camp route', async () => {
    const page = await openPage('#/track/camps/item/camp-space');
    try {
      await page.waitForSelector('.sci-space-teaser');
      const names = ['מערכת השמש', 'חללית בראשית', 'טיל סופרנובה', 'אסטרונאוט מרחף', 'מופעי הירח', 'מעבורת חלל'];
      for (let i = 0; i < names.length; i++) {
        await page.locator('.sci-space-teaser').nth(i).click();
        await page.waitForFunction(() => document.querySelector('.sci-ws-host')?.shadowRoot?.querySelector('dialog.workshop-detail[open]'));
        const title = await page.$eval('.sci-ws-host', h => h.shadowRoot.querySelector('dialog.workshop-detail[open]').innerText);
        assert.ok(title.includes(names[i]), names[i] + ': wrong workshop');
        assert.equal(await page.evaluate(() => location.hash), '#/track/camps/item/camp-space');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog[open]'));
      }
      await page.locator('.sci-btn-back').click();
      await page.waitForSelector('.sci-course-card');
      assert.equal(await page.evaluate(() => location.hash), '#/track/camps');
      assert.equal(await page.locator('.sci-space-page').count(), 0);
      assert.deepEqual(page.errors, []);
    } finally { await closePage(page); }
  });

  test('space A4 uses a bright complete newsletter; Ctrl+P and other-track catalog printing remain available', async () => {
    const page = await openPage('#/track/camps/item/camp-space');
    try {
      await page.waitForFunction(() => document.querySelectorAll('.sci-space-detail .sci-space-teaser img').length === 6);
      await page.evaluate(async () => {
        window.__spacePrinted = 0;
        window.print = () => { window.__spacePrinted++; };
        await window.SCIENCE_UI.printA4();
      });
      assert.equal(await page.evaluate(() => window.__spacePrinted), 1);
      assert.equal(await page.locator('#printRoot .sci-camp-activity-day').count(), 5);
      assert.deepEqual(await page.locator('#printRoot .sci-camp-activity-day li').allTextContents(),
        CAMPS['camp-space'].days.flatMap(([, text]) => text.split(', ')));
      assert.equal(await page.locator('#printRoot .sci-space-teaser').count(), 6);
      assert.equal(await page.textContent('#printRoot h1'), 'על חלל');
      assert.ok(await page.$$eval('#printRoot img', images => images.every(image => image.loading === 'eager' && image.complete && image.naturalWidth > 0)), 'cold print must load offscreen images before printing');
      await page.evaluate(() => {
        document.getElementById('printRoot').replaceChildren();
        window.dispatchEvent(new Event('beforeprint'));
      });
      assert.ok(await page.locator('#printRoot .sp-camp-page.space').count() >= 1, 'Ctrl+P must restore the current camp');
      await page.emulateMedia({ media: 'print' });
      assert.equal(await page.$eval('#printRoot .sp-camp-page.space', e => getComputedStyle(e).backgroundColor), 'rgb(255, 255, 255)');
      assert.equal(await page.$eval('#printRoot .sp-camp-page.space', e => getComputedStyle(e).opacity), '1', 'entry animations must not create blank print pages');
      assert.equal(await page.$eval('#printRoot .sp-camp-page.space', e => getComputedStyle(e).animationName), 'none');
      assert.notEqual(await page.$eval('#printRoot .sci-space-hero-prompt', e => getComputedStyle(e).color), 'rgb(255, 255, 255)', 'bright print layout retains visible dark text');
      assert.ok(await page.$$eval('#printRoot .sci-space-teaser', es => es.every(e => getComputedStyle(e).breakInside === 'avoid')));
      assert.equal(await page.$eval('.sci-main', e => getComputedStyle(e).display), 'none');
      await page.emulateMedia({ media: 'screen' });
      await page.evaluate(() => window.SCIENCE_UI.navigate({ track: 'courses' }));
      assert.equal(await page.locator('#printRoot .sp-camp-page.space').count(), 0, 'a previous camp print must not leak to other routes');
      await page.evaluate(() => window.SCIENCE_UI.printA4());
      assert.ok(await page.locator('#printRoot .sp-page').count() > 9, 'courses export includes full programs and syllabuses');
      assert.equal(await page.locator('#printRoot .sp-camp-page').count(), 0);
      assert.deepEqual(page.errors, []);
    } finally { await closePage(page); }
  });

  test('space automatic print retains all six workshops without images', async () => {
    const page = await openPage('#/track/camps');
    try {
      await page.addInitScript(() => { window.__autoPrint = 0; window.print = () => window.__autoPrint++; });
      await page.goto(`${base}/stem/?print=1#/track/camps/item/camp-space`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__autoPrint === 1, null, { timeout: 30000 });
      assert.equal(await page.locator('#printRoot .sci-space-teaser').count(), 6);
      assert.equal(await page.locator('#printRoot .sp-page-body img').count(), 0);
      assert.ok(await page.$$eval('#printRoot img', images => images.every(image => image.complete && image.naturalWidth > 0)));
      assert.deepEqual(page.errors, []);
    } finally { await closePage(page); }
  });

  const technoImages = ['1001', '1000', '1029', '1030', '1004', '1011', '1012', '1016', '1008', '1024', '1005', '1022', '1019'];
  for (const [name, vp, allowedColumns] of [
    ['wide', VIEWPORTS.desktop, [6, 7]],
    ['medium', { width: 1100, height: 1000 }, [6, 7]],
    ['tablet', VIEWPORTS.tablet, [7]],
    ['phone', VIEWPORTS.phone, [3]]
  ]) {
    test(`techno summer newsletter: original 13 images, uniform cards and centered last row (${name})`, async () => {
      const page = await openPage('#/track/camps/item/camp-techno-kef', vp);
      try {
        await page.waitForFunction(() => document.querySelectorAll('.sci-techno-detail .sci-space-teaser img').length === 13);
        await page.$$eval('.sci-techno-detail img', async images => {
          images.forEach(image => { image.loading = 'eager'; });
          await Promise.all(images.map(image => image.decode()));
        });
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await page.locator('#scienceRoot.sci-techno-page').count(), 1);
        assert.equal(await page.locator('.sci-space-page,.sci-space-detail').count(), 0);
        assert.equal(await page.$eval('.sci-techno-detail', e => getComputedStyle(e).borderTopWidth), '0px');
        assert.equal(await page.$eval('.sci-space-hero-prompt', e => e.textContent), 'קיץ של מדע, יצירה והנאה!');
        assert.ok((await page.textContent('.sci-techno-detail')).includes('בונים, יוצרים, מגלים ולוקחים הביתה תוצרים אישיים!'));
        assert.equal(await page.textContent('.sci-space-closing p'), 'בכל יום מגלים עולם חדש, בונים במו ידינו ולוקחים הביתה את הכיף שבמדע!');
        assert.deepEqual(await page.$$eval('#sciMainWrap .sci-space-teaser img', es => es.map(e => new URL(e.src).pathname)), technoImages.map(n => `/space-workshops/images/${n}.webp`));
        assert.ok(await page.$$eval('#sciMainWrap .sci-space-teaser img', es => es.every(e => getComputedStyle(e).objectFit === 'contain')));
        assert.equal(await page.locator('.sci-space-topic svg').count(), 7);
        const cards = await rect(page, '.sci-space-teaser');
        assert.equal(cards.length, 13);
        assert.ok(cards.every(c => Math.abs(c.w - cards[0].w) < 1 && Math.abs(c.h - cards[0].h) < 1 && c.w <= 150 && c.h <= 150), 'uniform small cards without stretching');
        assert.ok((await rect(page, '.sci-techno-teaser .sci-item-media')).every(r => r.w <= 90 && r.h <= 90));
        const firstRow = cards.filter(c => Math.abs(c.y - cards[0].y) < 1);
        assert.ok(allowedColumns.includes(firstRow.length), `${name}: ${firstRow.length} columns`);
        const lastRow = cards.filter(c => Math.abs(c.y - cards.at(-1).y) < 1);
        const grid = (await rect(page, '.sci-space-stations'))[0];
        const center = (Math.min(...lastRow.map(c => c.x)) + Math.max(...lastRow.map(c => c.x + c.w))) / 2;
        assert.ok(Math.abs(center - grid.cx) < 1.5, 'last row centered within original container');
        assert.ok(await page.$$eval('#sciMainWrap .sci-space-teaser h3', es => es.every(e => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1)), 'full titles, no clipping');
        if (vp.width >= 1000) {
          const ratio = await page.$eval('.sci-space-hero-art', e => e.getBoundingClientRect().width / e.closest('.sci-space-hero').getBoundingClientRect().width);
          assert.ok(ratio >= .33 && ratio <= .38, 'original hero illustration occupies about one third');
        }
        assert.ok(await noOverflow(page));
        await page.evaluate(() => window.SCIENCE_UI.navigate({ track: 'courses' }));
        assert.equal(await page.locator('.sci-techno-page,.sci-techno-detail').count(), 0, 'summer theme must not leak');
        assert.deepEqual(page.errors, []);
      } finally { await closePage(page); }
    });
  }

  test('all 13 techno teasers open their original workshop without leaving the camp', async () => {
    const page = await openPage('#/track/camps/item/camp-techno-kef');
    try {
      await page.waitForSelector('.sci-techno-detail .sci-space-teaser');
      const names = CAMPS['camp-techno-kef'].workshops;
      for (let i = 0; i < names.length; i++) {
        await page.locator('.sci-space-teaser').nth(i).click();
        await page.waitForFunction(() => document.querySelector('.sci-ws-host')?.shadowRoot?.querySelector('dialog.workshop-detail[open]'));
        const text = await page.$eval('.sci-ws-host', host => host.shadowRoot.querySelector('dialog.workshop-detail[open]').innerText);
        assert.ok(text.includes(names[i]), names[i] + ': incorrect workshop');
        assert.equal(await page.evaluate(() => location.hash), '#/track/camps/item/camp-techno-kef');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.querySelector('.sci-ws-host')?.shadowRoot?.querySelector('dialog.workshop-detail[open]'));
      }
      assert.deepEqual(page.errors, []);
    } finally { await closePage(page); }
  });

  test('techno A4 and cold automatic printing retain all 13 products and do not leak between themes', async () => {
    const page = await openPage('#/track/camps/item/camp-techno-kef');
    try {
      await page.waitForSelector('.sci-techno-detail');
      await page.evaluate(async () => { window.print = () => {}; await SCIENCE_UI.printA4(); });
      assert.ok(await page.locator('#printRoot .sp-camp-page.summer').count() >= 1);
      assert.equal(await page.locator('#printRoot .sp-camp-page.space').count(), 0);
      assert.equal(await page.locator('#printRoot .sci-camp-activity-day').count(), 5);
      assert.deepEqual(await page.locator('#printRoot .sci-camp-activity-day li').allTextContents(),
        CAMPS['camp-techno-kef'].days.flatMap(([, text]) => text.split(', ')));
      assert.equal(await page.locator('#printRoot .sci-space-teaser').count(), 13);
      assert.equal(await page.locator('#printRoot .sp-page-body img').count(), 0);
      assert.ok(await page.$$eval('#printRoot img', images => images.every(i => i.loading === 'eager' && i.complete && i.naturalWidth > 0)));
      await page.evaluate(() => { document.getElementById('printRoot').replaceChildren(); window.dispatchEvent(new Event('beforeprint')); });
      assert.ok(await page.locator('#printRoot .sp-camp-page.summer').count() >= 1);
      await page.emulateMedia({ media: 'print' });
      assert.equal(await page.$eval('#printRoot .sp-camp-page.summer', e => getComputedStyle(e).backgroundColor), 'rgb(255, 255, 255)');
      assert.equal(await page.$eval('#printRoot .sp-camp-page.summer', e => getComputedStyle(e).opacity), '1');
      assert.equal(await page.$eval('#printRoot .sp-camp-page.summer', e => getComputedStyle(e).animationName), 'none');
      assert.ok(await page.$$eval('#printRoot .sci-space-teaser', es => es.every(e => getComputedStyle(e).breakInside === 'avoid')));
      await page.emulateMedia({ media: 'screen' });
      await page.evaluate(() => SCIENCE_UI.navigate({ track: 'camps', item: 'camp-space' }));
      assert.equal(await page.locator('#printRoot .sp-camp-page').count(), 0);
      await page.evaluate(() => SCIENCE_UI.printA4());
      assert.ok(await page.locator('#printRoot .sp-camp-page.space').count() >= 1);
      assert.equal(await page.locator('#printRoot .sp-camp-page.summer').count(), 0);
      assert.equal(await page.locator('#printRoot .sci-space-teaser').count(), 6);
      await page.addInitScript(() => { window.__summerPrinted = 0; window.print = () => window.__summerPrinted++; });
      await page.goto(`${base}/stem/?print=1#/track/camps/item/camp-techno-kef`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__summerPrinted === 1, null, { timeout: 30000 });
      assert.equal(await page.locator('#printRoot .sci-space-teaser').count(), 13);
      assert.equal(await page.locator('#printRoot .sp-page-body img').count(), 0);
      assert.ok(await page.$$eval('#printRoot img', images => images.every(i => i.complete && i.naturalWidth > 0)));
      assert.deepEqual(page.errors, []);
    } finally { await closePage(page); }
  });

  const activityImages = {
    'camp-space': ['solar-system', 'space-conditions', 'spaceil-beresheet', 'astronauts-in-space', 'return-to-earth'],
    'camp-techno-kef': ['light-and-color', 'motion-and-inspiration', 'human-body-and-chemistry', 'magnets-and-directions', 'look-to-the-future']
  };
  for (const [id, files] of Object.entries(activityImages)) {
    for (const [name, viewport] of Object.entries(VIEWPORTS)) {
      test(`${id} activity images load in one RTL row (${name})`, async () => {
        const page = await openPage(`#/track/camps/item/${id}`, viewport);
        try {
          const images = page.locator('.sci-camp-activity-topic img');
          await images.last().waitFor();
          const paths = await images.evaluateAll(async nodes => {
            await Promise.all(nodes.map(image => image.decode()));
            return nodes.map(image => new URL(image.src).pathname);
          });
          assert.deepEqual(paths, files.map((file, index) => `/stem/assets/images/${id}/day-0${index + 1}-${file}.webp`));
          assert.ok(await noOverflow(page));
          const boxes = await rect(page, '.sci-camp-activity-topic img');
          assert.ok(boxes.every(box => Math.abs(box.w - box.h) < 1 &&
            Math.abs(box.w - boxes[0].w) < 1 && Math.abs(box.y - boxes[0].y) < 1));
          assert.ok(boxes.every((box, index) => index === 0 || box.x < boxes[index - 1].x));
          if (name === 'desktop') assert.equal(boxes[0].w, 90);
        } finally { await closePage(page); }
      });
    }
    test(`${id} supports Arabic activity topics and keyboard activation`, async () => {
      const page = await openPage(`#/track/camps/item/${id}`, VIEWPORTS.phone);
      try {
        await page.goto(`${base}/stem/?lang=ar#/track/camps/item/${id}`);
        const program = page.locator('.sci-camp-activity-program');
        await program.waitFor();
        assert.equal(await program.getAttribute('lang'), 'ar');
        assert.equal(await program.evaluate(node => getComputedStyle(node).direction), 'rtl');
        const topics = program.getByRole('button');
        assert.ok((await topics.allTextContents()).every(title => /\p{Script=Arabic}/u.test(title)));
        await topics.first().press('Space');
        assert.equal(await topics.first().getAttribute('aria-expanded'), 'true');
        const workshops = await program.locator('.sci-camp-activity-drawer li').allTextContents();
        assert.ok(workshops.length > 0 && workshops.every(title => /\p{Script=Arabic}/u.test(title)));
        assert.ok(await noOverflow(page));
      } finally { await closePage(page); }
    });
  }

  test('legacy and unknown camp links fall back to the camps screen', async () => {
    const page = await openPage('#/track/camps/item/does-not-exist');
    await page.waitForSelector('.sci-course-card');
    assert.equal(await page.evaluate(() => location.hash), '#/track/camps');
    await closePage(page);
  });
});

describe('home, print and other tracks', () => {
  const TRACKS = [
    ['courses', 'מסלול 1', 'קורסים ותוכניות העשרה', 'למידה מתמשכת בתחומי המדע והטכנולוגיה.', 'track-courses.webp'],
    ['workshops', 'מסלול 2', 'סדנאות מייקרים STEM', 'התנסות מעשית ויצירת תוצרים אישיים.', 'track-makers.webp'],
    ['peak_days', 'מסלול 3', 'ימי שיא במדע וטכנולוגיה', 'חוויות מדעיות המשלבות חקר, גילוי והתנסות.', 'track-peak-days.webp'],
    ['camps', 'מסלול 4', 'קייטנות מדע וטכנולוגיה', 'חוויות חקר ויצירה בחופשות הלימודים ובקיץ.', 'track-camps.webp']
  ];

  test('home lists exactly four tracks with the approved names, order, texts and images', async () => {
    const page = await openPage('#/');
    await page.waitForSelector('.sci-track-card');
    const cards = await page.$$eval('.sci-track-card', e => e.map(c => ({
      id: c.dataset.track, num: c.querySelector('.sci-track-num').textContent.trim(), h: c.querySelector('h2').textContent.trim(),
      p: c.querySelector('.sci-track-body > p').textContent.trim(), img: new URL(c.querySelector('img').src).pathname.split('/').pop(), ok: c.querySelector('img').naturalWidth > 0
    })));
    assert.deepEqual(cards.map(c => [c.id, c.num, c.h, c.p, c.img]), TRACKS);
    assert.ok(cards.every(c => c.ok));
    assert.ok(!/תעשייה|תעשיין/.test(await page.$eval('.sci-track-grid', e => e.innerText)));
    await closePage(page);
  });

  for (const [name, vp] of Object.entries(VIEWPORTS)) {
    test(`home track cards layout (${name})`, async () => {
      const page = await openPage('#/', vp);
      await page.waitForSelector('.sci-track-card');
      await page.waitForTimeout(1200);
      const r = await rect(page, '.sci-track-card');
      assert.equal(r.length, 4);
      assert.ok(r.every(c => Math.abs(c.w - r[0].w) < 1 && Math.abs(c.h - r[0].h) < 2), `uniform sizes: ${r.map(c => c.w + 'x' + c.h)}`);
      const rows = new Set(r.map(c => Math.round(c.y)));
      if (name === 'desktop') assert.equal(rows.size, 1, 'four cards in one row on desktop');
      if (name === 'tablet') assert.equal(rows.size, 2, 'two by two on tablet');
      if (name === 'phone') assert.equal(rows.size, 4, 'single column on phone');
      assert.ok(await noOverflow(page));
      await closePage(page);
    });
  }

  test('legacy industry links return to the home page; camps keep their link', async () => {
    for (const hash of ['#/track/industry', '#/track/industry/item/anything']) {
      const page = await openPage(hash);
      await page.waitForSelector('.sci-track-card');
      assert.equal(await page.$$eval('.sci-track-card', e => e.length), 4);
      assert.equal(await page.evaluate(() => location.hash), '#/');
      await closePage(page);
    }
    const page = await openPage('#/track/camps');
    await page.waitForSelector('.sci-course-card');
    assert.match(await page.textContent('.sci-crumbs'), /מסלול 4 · קייטנות מדע וטכנולוגיה/);
    await closePage(page);
  });

  test('A4 print lists the nine peak days without a standalone escape room', async () => {
    const page = await openPage('#/track/peak_days');
    await page.waitForSelector('.sci-peak-card');
    await page.evaluate(() => { window.print = () => { window.__printed = true; }; });
    await page.evaluate(() => window.SCIENCE_UI.printA4());
    const text = await page.$eval('#printRoot', e => e.innerText);
    for (const g of Object.values(GROUPS)) for (const d of g.days) assert.ok(text.includes(d), `print misses ${d}`);
    assert.ok(!/חדר בריחה:/.test(text));
    assert.ok(!/חשיפה לעולם התעשייה|מסלול 5/.test(text), 'no industry track or track 5 in print');
    assert.equal(await page.$eval('#printRoot .sp-print-document', e => e.dataset.trackId), 'peak_days');
    assert.equal(await page.locator('#printRoot .sp-detail-hero .sp-entry-title').count(), 9);
    assert.equal(await page.locator('#printRoot .sp-detail-hero img').count(), 0);
    assert.equal(await page.locator('#printRoot .sp-camp-page').count(), 0, 'selected track does not export camps');
    assert.equal(await page.evaluate(() => window.__printed), true);
    await closePage(page);
  });
});
