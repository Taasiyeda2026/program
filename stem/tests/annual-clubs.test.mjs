/*
 * Tests for track 1 annual enrichment clubs (club-makers, club-young-hitech, club-science-fest).
 *
 * Run:  node --test stem/tests/annual-clubs.test.mjs   (STEM_BASE=<origin> to test a deployed site)
 * The club content (workshops/backend/annual-clubs.sql) is overlaid on the live
 * science_tech_public() response from fixtures/annual-clubs.json, so the tests pass before and
 * after the migration is applied.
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
const clubsFx = JSON.parse(fs.readFileSync(path.join(here, 'fixtures/annual-clubs.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, tablet: { width: 820, height: 1100 }, phone: { width: 390, height: 844 } };

const CLUBS = [
  { id: 'club-makers', title: 'מייקרים', sub: 'יוצרים. חוקרים. מגלים.', img: 'makers.webp', first: 'טלסקופ קפלר', last: 'לוכד החלומות' },
  { id: 'club-young-hitech', title: 'צעירים להייטק', sub: 'טעימות מתחומי המדע והטכנולוגיה', img: 'hitech.webp', first: 'השראה מהטבע', last: 'אירוע סיום', escape: true },
  { id: 'club-science-fest', title: 'חגיגה מדעית', sub: 'חדשנות וקיימות', img: 'science.webp', first: 'הטבע כמקור לחדשנות', last: 'הממציאים של המחר' }
];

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
    data.items = (data.items || []).map(i => clubsFx[i.id] ? { ...i, ...clubsFx[i.id], meta: { ...(i.meta || {}), ...clubsFx[i.id].meta } } : i);
    await route.fulfill({ response: res, json: data });
  });
  await page.goto(`${base}/stem/${hash}`, { waitUntil: 'domcontentloaded' });
  return page;
}

const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const rect = (page, sel) => page.$$eval(sel, els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2 }; }));

describe('courses page: annual clubs section', () => {
  for (const [name, vp] of Object.entries(VIEWPORTS)) {
    test(`four courses, then the clubs heading and three uniform cards (${name})`, async () => {
      const page = await openPage('#/track/courses', vp);
      await page.waitForSelector('.sci-clubs-head');
      await page.waitForFunction(() => [...document.querySelectorAll('.sci-course-card img')].every(i => i.complete));
      await page.waitForTimeout(900);
      const cards = await page.$$eval('.sci-tab-panel .sci-course-card', e => e.length);
      assert.equal(cards, 7, '4 primary courses + 3 clubs');
      const order = await page.$$eval('.sci-tab-panel > *', els => els.map(e => e.className));
      assert.match(order[0], /sci-grid-compact/);
      assert.match(order[1], /sci-clubs-head/);
      assert.match(await page.textContent('.sci-clubs-head h2'), /^חוגי העשרה שנתיים$/);
      assert.match(await page.textContent('.sci-clubs-head p'), /כיתות ד׳–ו׳ \| 30 מפגשים בני 60 דקות/);
      const clubCards = '.sci-clubs-head + .sci-item-grid .sci-course-card';
      assert.deepEqual(await page.$$eval(`${clubCards} h3`, e => e.map(x => x.textContent.trim())), CLUBS.map(c => c.title));
      assert.deepEqual(await page.$$eval(`${clubCards} .sci-course-sub`, e => e.map(x => x.textContent.trim())), CLUBS.map(c => c.sub));
      assert.deepEqual(await page.$$eval(`${clubCards} img`, e => e.map(i => new URL(i.src).pathname.split('/').pop())), CLUBS.map(c => c.img));
      assert.ok(await page.$$eval(`${clubCards} img`, e => e.every(i => i.naturalWidth > 0)));
      for (const t of await page.$$eval(`${clubCards} .sci-course-facts`, e => e.map(x => x.innerText.replace(/\s+/g, ' ').trim()))) {
        assert.equal(t, 'כיתות ד׳–ו׳ 30 מפגשים 30 שעות');
      }
      const r = await rect(page, clubCards);
      assert.ok(r.every(c => Math.abs(c.w - r[0].w) < 1 && Math.abs(c.h - r[0].h) < 2), 'uniform club cards');
      const rows = new Set(r.map(c => Math.round(c.y))).size;
      if (name === 'desktop') assert.equal(rows, 1, 'three clubs in one row on desktop');
      const course = (await rect(page, '.sci-tab-panel > .sci-item-grid .sci-course-card'))[0];
      assert.ok(Math.abs(course.w - r[0].w) < 1, 'club cards match course card width');
      assert.ok(await noOverflow(page));
      assert.deepEqual(page.errors, []);
      await page.close();
    });
  }

  test('a club card opens its full program page; back returns to the courses list', async () => {
    const page = await openPage('#/track/courses');
    await page.waitForSelector('.sci-clubs-head');
    await page.click('.sci-clubs-head + .sci-item-grid .sci-course-card >> nth=1');
    await page.waitForSelector('.sci-detail');
    assert.match(await page.evaluate(() => location.hash), /item\/club-young-hitech/);
    assert.equal(await page.textContent('.sci-detail h2'), 'צעירים להייטק');
    await page.goBack();
    await page.waitForSelector('.sci-clubs-head');
    await page.close();
  });
});

describe('club program pages', () => {
  for (const c of CLUBS) {
    const fx = clubsFx[c.id];
    test(`${c.title}: all content sections and a continuous 30-meeting syllabus`, async () => {
      const page = await openPage(`#/track/courses/age/age-courses-primary/item/${c.id}`);
      await page.waitForSelector('.sci-detail .sci-syllabus-details');
      const d = '.sci-detail';
      assert.equal(await page.textContent(`${d} h2`), c.title);
      assert.equal(await page.textContent(`${d} .lead`), c.sub);
      assert.equal(await page.$eval(`${d} .sci-detail-media img`, i => new URL(i.src).pathname), `/stem/assets/images/courses/${c.img}`);
      assert.deepEqual(await page.$$eval(`${d} .sci-meta .sci-chip`, e => e.map(x => x.textContent.trim())), ['כיתות ד׳–ו׳', '30 מפגשים', '30 שעות', '60 דק׳ למפגש']);
      assert.deepEqual(await page.$$eval(`${d} .sci-block > h3`, e => e.map(x => x.textContent.trim())),
        ['תקציר', 'תיאור התוכנית', 'מטרת־על', 'תהליך הלמידה', 'כלים ומיומנויות', 'תוצרי סיום', ...(c.escape ? ['חדר בריחה'] : []), 'סילבוס התוכנית']);
      const text = await page.$eval(d, e => e.innerText);
      assert.ok(text.includes(fx.meta.marketing_short.slice(0, 60)));
      for (const para of fx.meta.description_full.split('\n\n')) assert.ok(text.includes(para.slice(0, 50)), para.slice(0, 30));
      assert.ok(text.includes(fx.meta.goal.slice(0, 50)));
      for (const step of fx.meta.learning_process) assert.ok(text.includes(step), step);
      for (const s of fx.meta.skills) assert.ok(text.includes(s), s);
      for (const o of fx.meta.outcomes) assert.ok(text.includes(o), o);

      const summary = await page.textContent(`${d} .sci-syllabus-details summary`);
      assert.match(summary, /\(30 מפגשים\)/);
      await page.click(`${d} .sci-syllabus-details summary`);
      const entries = await page.$$eval(`${d} .sci-syllabus article`, e => e.map(a => ({ h: a.querySelector('h4').textContent.trim(), p: a.querySelector('p')?.textContent.trim() })));
      assert.equal(entries.length, 30, 'one continuous 30-meeting syllabus');
      fx.meta.expanded_syllabus.forEach((s, i) => {
        assert.equal(entries[i].h, `מפגש ${i + 1}: ${s.title}`);
        assert.equal(entries[i].p, s.description);
      });
      assert.ok(entries[0].h.includes(c.first) && entries[29].h.includes(c.last));
      const syl = await page.$eval(`${d} .sci-syllabus`, e => e.innerText);
      assert.ok(!/מפגשי חובה|מפגשי השלמה|מפגשי העשרה|חובה|השלמה/.test(syl), 'no mandatory/supplement/enrichment grouping');
      assert.ok(!/מפגשים 1–30|1–30/.test(syl), 'no placeholder range entry');
      assert.ok(await noOverflow(page));
      assert.deepEqual(page.errors, []);
      await page.close();
    });
  }

  test('club page is readable on phone without horizontal scrolling', async () => {
    const page = await openPage('#/track/courses/age/age-courses-primary/item/club-makers', VIEWPORTS.phone);
    await page.waitForSelector('.sci-syllabus-details');
    await page.click('.sci-syllabus-details summary');
    assert.ok(await noOverflow(page));
    await page.close();
  });

  test('A4 print lists the three annual clubs with subtitles and the club format', async () => {
    const page = await openPage('#/');
    await page.waitForSelector('.sci-track-card');
    await page.evaluate(() => { window.print = () => {}; });
    await page.evaluate(() => window.SCIENCE_UI.printA4());
    const text = await page.$eval('#printRoot', e => e.innerText);
    for (const c of CLUBS) assert.ok(text.includes(`${c.title} – ${c.sub}`), `print misses ${c.title}`);
    assert.match(text, /חוגי העשרה שנתיים · כיתות ד׳–ו׳ \| 30 מפגשים בני 60 דקות/);
    await page.close();
  });
});
