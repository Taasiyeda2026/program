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
const fixture = JSON.parse(fs.readFileSync(path.join(here, 'fixtures/peak-days-v2.json'), 'utf8'));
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
after(async () => { await browser?.close(); server?.close(); });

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

const rect = (page, sel) => page.$$eval(sel, els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2 }; }));

describe('shared design and compact age selectors', () => {
  test('courses: centered head, compact tabs (36-40px, fit-content), switching without reload', async () => {
    const page = await openPage('#/track/courses');
    await page.waitForSelector('.sci-tab');
    await page.evaluate(() => { window.__noReload = true; });
    const tabs = await rect(page, '.sci-tab');
    const bar = (await rect(page, '.sci-tabs'))[0];
    assert.equal(tabs.length, 2);
    assert.ok(bar.h >= 36 && bar.h <= 42, `tab bar height ${bar.h}`);
    assert.ok(bar.w < 520, `tab bar must fit its text, got ${bar.w}px`);
    assert.ok(Math.abs(bar.cx - 720) < 2, 'tabs must be centered');
    const h2 = (await rect(page, '.sci-courses-head h2'))[0];
    assert.ok(Math.abs(h2.cx - 720) < 2, 'heading must be centered');
    await page.click('.sci-tab:not(.is-active)');
    await page.waitForFunction(() => /age-courses-middle/.test(location.hash));
    assert.equal(await page.evaluate(() => window.__noReload), true, 'switching must not reload the page');
    assert.equal(await page.$$eval('.sci-tab.is-active', e => e.length), 1);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  test('workshops track uses the same centered head', async () => {
    const page = await openPage('#/track/workshops');
    await page.waitForSelector('.sci-courses-head h2');
    assert.equal(await page.$$eval('.sci-section-kicker', e => e.length), 0);
    assert.equal(await page.textContent('.sci-courses-head p'), 'התנסות מעשית ויצירת תוצרים אישיים.');
    const h2 = (await rect(page, '.sci-courses-head h2'))[0];
    assert.ok(Math.abs(h2.cx - 720) < 2);
    await page.close();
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
    assert.ok(bar.h >= 36 && bar.h <= 42 && bar.w < 360, `tab bar ${bar.w}x${bar.h}`);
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
    await page.close();
  });

  test('each peak day uses its assigned existing icon, small, uniform and uncropped', async () => {
    const ICONS = { 'pk-ab-stars': 'stars', 'pk-ab-motion': 'motion', 'pk-ab-magic': 'magic', 'pk-cd-light': 'light', 'pk-cd-young-engineers': 'innovation', 'pk-cd-explorers': 'nature', 'pk-ef-spacetech': 'space', 'pk-ef-engineers': 'engineers', 'pk-ef-science-lab': 'life' };
    for (const [gid, g] of Object.entries(GROUPS)) {
      const page = await openPage(`#/track/peak_days/age/${gid}`);
      await page.waitForSelector('.sci-peak-card');
      const cards = await page.$$eval('.sci-peak-card', e => e.map(c => ({ id: c.getAttribute('href').split('/').pop(), src: new URL(c.querySelector('img').src).pathname, fit: getComputedStyle(c.querySelector('img')).objectFit, h: c.querySelector('img').getBoundingClientRect().height })));
      assert.equal(cards.length, 3);
      for (const c of cards) {
        assert.equal(c.src, `/stem/assets/images/${ICONS[c.id]}.webp`, c.id);
        assert.equal(c.fit, 'contain');
        assert.ok(c.h <= 110 && Math.abs(c.h - cards[0].h) < 1, `icon height ${c.h}`);
      }
      await page.close();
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
        const titles = await page.$$eval('.sci-station-card h3', e => e.map(x => x.textContent.trim()));
        assert.equal(titles.length, 4, `${g.days[i]} must show 4 stations`);
        STATIONS[dayId].forEach((expected, k) => assert.ok(titles[k].startsWith(expected), `${dayId} station ${k + 1}: "${titles[k]}" vs "${expected}"`));
        assert.ok(titles.every(t => !/צלחת לוויין|^לוויין/.test(t)), 'no satellite / satellite dish');
        const chips = await page.$$eval('.sci-peak-head .sci-chip', e => e.map(x => x.textContent.trim()));
        assert.ok(chips.includes('4 סדנאות') && chips.includes('4 שעות פעילות'), chips.join('|'));
        const cards = await rect(page, '.sci-station-card');
        assert.ok(cards.every(c => Math.abs(c.w - cards[0].w) < 1 && c.w <= 210));
        assert.ok(await noOverflow(page));
        const subs = await page.$$eval('.sci-station-card .sci-course-sub', e => e.map(x => x.textContent.trim()));
        assert.ok(subs.every(Boolean), 'each station shows a short description');
        await page.goBack();
        await page.waitForSelector('.sci-peak-card');
      }
      assert.deepEqual(page.errors, []);
      await page.close();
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
        choose: [...dlg.querySelectorAll('.dialog-actions, .dialog-actions *')].some(visible),
        grid: visible(document.querySelector('.sci-ws-host').shadowRoot.querySelector('.cards-grid')),
        age: [...dlg.querySelectorAll('.detail-age-switch button, .age-switch button')].length
      };
    });
    assert.ok(d.text.includes(first.split(' – ')[0]), 'dialog shows the same workshop');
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
    await page.close();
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
    await page.close();
  });

  test('legacy routes and unpublished compositions are not shown', async () => {
    for (const hash of ['#/track/peak_days/item/peak-stars', '#/track/peak_days/item/escape-biomimicry', '#/track/peak_days/age/age-peak-a-c', '#/track/peak_days/item/peak-ai-day']) {
      const page = await openPage(hash);
      await page.waitForSelector('.sci-peak-card');
      assert.equal(await page.evaluate(() => location.hash), '#/track/peak_days', hash);
      const text = await page.$eval('.sci-main', e => e.innerText);
      assert.ok(!/AI Day|Innovation Day|מדע באוויר/.test(text));
      await page.close();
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
        await page.close();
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
    assert.deepEqual(subs, ['קייטנת מדע וטכנולוגיה', 'קייטנת חלל']);
    const cards = await rect(page, '.sci-course-card');
    assert.equal(cards.length, 2);
    assert.ok(Math.abs(cards[0].y - cards[1].y) < 2 && Math.abs(cards[0].w - cards[1].w) < 1 && Math.abs(cards[0].h - cards[1].h) < 1 && cards[0].w <= 210);
    assert.ok(Math.abs((cards[0].x + cards[1].x + cards[1].w) / 2 - 720) < 2, 'cards centered');
    const img = await page.$eval('.sci-course-card img', i => ({ fit: getComputedStyle(i).objectFit, ok: i.complete && i.naturalWidth > 0 }));
    assert.deepEqual(img, { fit: 'contain', ok: true });
    await page.click('.sci-course-card >> nth=1');
    await page.waitForSelector('.sci-detail');
    assert.match(await page.textContent('.sci-detail h2'), /על חלל/);
    assert.match(await page.textContent('.sci-detail'), /חוויית חקר וגילוי בעולמות החלל/);
    assert.ok(await noOverflow(page));
    await page.click('.sci-btn-back');
    await page.waitForSelector('.sci-course-card');
    assert.equal(await page.evaluate(() => location.hash), '#/track/camps');
    await page.goto(`${base}/stem/#/track/camps/item/camp-techno-kef`);
    await page.waitForSelector('.sci-detail');
    assert.match(await page.textContent('.sci-detail h2'), /טכנו-כיף/);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  test('two cards side by side on phone', async () => {
    const page = await openPage('#/track/camps', VIEWPORTS.phone);
    await page.waitForSelector('.sci-course-card');
    const cards = await rect(page, '.sci-course-card');
    assert.ok(Math.abs(cards[0].y - cards[1].y) < 2);
    assert.ok(await noOverflow(page));
    await page.close();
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
    await page.close();
  });

  for (const [name, vp] of Object.entries(VIEWPORTS)) {
    test(`home track cards layout (${name})`, async () => {
      const page = await openPage('#/', vp);
      await page.waitForSelector('.sci-track-card');
      await page.waitForTimeout(500);
      const r = await rect(page, '.sci-track-card');
      assert.equal(r.length, 4);
      assert.ok(r.every(c => Math.abs(c.w - r[0].w) < 1 && Math.abs(c.h - r[0].h) < 2), `uniform sizes: ${r.map(c => c.w + 'x' + c.h)}`);
      const rows = new Set(r.map(c => Math.round(c.y)));
      if (name === 'desktop') assert.equal(rows.size, 1, 'four cards in one row on desktop');
      if (name === 'tablet') assert.equal(rows.size, 2, 'two by two on tablet');
      if (name === 'phone') assert.equal(rows.size, 4, 'single column on phone');
      assert.ok(await noOverflow(page));
      await page.close();
    });
  }

  test('legacy industry links return to the home page; camps keep their link', async () => {
    for (const hash of ['#/track/industry', '#/track/industry/item/anything']) {
      const page = await openPage(hash);
      await page.waitForSelector('.sci-track-card');
      assert.equal(await page.$$eval('.sci-track-card', e => e.length), 4);
      assert.equal(await page.evaluate(() => location.hash), '#/');
      await page.close();
    }
    const page = await openPage('#/track/camps');
    await page.waitForSelector('.sci-course-card');
    assert.match(await page.textContent('.sci-crumbs'), /מסלול 4 · קייטנות מדע וטכנולוגיה/);
    await page.close();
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
    assert.equal(await page.$$eval('#printRoot .print-track', e => e.length), 4);
    assert.match(text, /מסלול 4 – קייטנות מדע וטכנולוגיה/);
    assert.equal(await page.evaluate(() => window.__printed), true);
    await page.close();
  });
});
