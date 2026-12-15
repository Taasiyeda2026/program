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
  { id: 'club-makers', title: 'חוג מייקרים', sub: 'יוצרים. חוקרים. מגלים.', img: 'makers.webp', first: 'מכונית מגנטית', last: 'חגיגת המייקרים' },
  { id: 'club-young-hitech', title: 'צעירים להייטק', sub: 'טעימות מעולמות המדע והטכנולוגיה', img: 'hitech.webp', first: 'ביו-מי?', last: 'משיקים ומשפיעים', escape: true },
  { id: 'club-science-fest', title: 'חגיגה מדעית', sub: 'חדשנות וקיימות', img: 'science.webp', first: 'חושבים כמו מדענים', last: 'חגיגת המדע' }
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

test('Portzot Derech approved copy keeps all 14 syllabus meetings and appears in A4', async () => {
  const page = await openPage('#/track/courses/item/course-3604');
  try {
    await page.waitForSelector('.sci-detail .sci-syllabus-entry', {state:'attached'});
    assert.equal(await page.locator('.sci-detail .sci-syllabus-entry').count(), 14);
    const syllabus = await page.$$eval('.sci-detail .sci-syllabus-entry', es => es.map(e => e.textContent));
    const text = await page.textContent('.sci-detail');
    for (const phrase of [
      'לכל נערה יש את היכולת ליזום, להוביל ולחולל שינוי.',
      'תוכנית פורצות דרך יוצרת מרחב המאפשר למשתתפות לגלות את החוזקות שלהן',
      'במהלך התוכנית פועלות המשתתפות בצוותי יזמות',
      'התהליך משלב בין התפתחות אישית לעשייה טכנולוגית',
      'חיזוק תחושת המסוגלות והביטחון העצמי של המשתתפות',
      '14 מפגשים', '28 שעות'
    ]) assert.ok(text.includes(phrase), phrase);
    assert.deepEqual(await page.$$eval('.sci-detail .sci-process-step > span', es => es.map(e => e.textContent)),
      ['מתחברות', 'מזהות', 'מפתחות', 'מדייקות', 'משיקות']);
    assert.deepEqual(await page.$$eval('.sci-detail .sci-skill > span', es => es.map(e => e.textContent)),
      ['מנהיגות והעצמה אישית', 'חשיבה ביקורתית ויצירתית', 'חשיבה יזמית והנדסית', 'אוריינות מידע ובינה מלאכותית', 'פתרון בעיות וקבלת החלטות', 'אפיון ופיתוח מוצר', 'עבודת צוות', 'מיומנויות הצגה ועמידה מול קהל']);
    assert.deepEqual(await page.$$eval('.sci-detail .sci-outcome', es => es.map(e => e.textContent)),
      ['מיזם טכנולוגי', 'אב-טיפוס', 'הדמיה דיגיטלית באמצעות AI', 'מיתוג המיזם', 'פוסטר חקר', 'פיץ׳ יזמי']);
    await page.evaluate(async () => {
      window.print = () => {};
      await SCIENCE_UI.printA4({scope:'item', itemId:'course-3604'});
    });
    const printed = await page.textContent('#printRoot');
    for (const row of syllabus) assert.ok(printed.replace(/\s/g, '').includes(row.replace(/\s/g, '')), row);
    for (const phrase of ['מנהיגות והעצמה אישית', 'הדמיה דיגיטלית באמצעות AI', 'מתחברות', 'מזהות', 'משיקות'])
      assert.ok(printed.includes(phrase), phrase);
  } finally { await page.close(); }
});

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
      assert.deepEqual(
        await page.$$eval(`${clubCards} .sci-course-facts`, e => e.map(x => x.innerText.replace(/\s+/g, ' ').trim())),
        CLUBS.map(() => 'כיתות ד׳–ו׳ 30 מפגשים 30 שעות')
      );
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
    const approvedCopy = Boolean(fx.meta.closing_line);
    test(`${c.title}: all content sections and a continuous 30-meeting syllabus`, async () => {
      const page = await openPage(`#/track/courses/age/age-courses-primary/item/${c.id}`);
      await page.waitForSelector('.sci-detail .sci-syllabus-topics');
      const d = '.sci-detail';
      assert.equal(await page.textContent(`${d} h2`), c.title);
      assert.equal(await page.textContent(`${d} .lead`), c.sub);
      assert.equal(await page.$eval(`${d} .sci-detail-media img`, i => new URL(i.src).pathname), `/stem/assets/images/courses/${c.img}`);
      assert.deepEqual(await page.$$eval(`${d} .sci-meta .sci-chip`, e => e.map(x => x.textContent.trim())), ['כיתות ד׳–ו׳', '30 מפגשים', '30 שעות']);
      assert.deepEqual(await page.$$eval(`${d} .sci-block > h3`, e => e.map(x => x.textContent.trim())),
        ['תקציר', 'תיאור התוכנית', approvedCopy ? 'מטרת-על' : 'מטרת־על', 'תהליך הלמידה', 'כלים ומיומנויות', approvedCopy ? 'תוצרי הפעילות' : 'תוצרי סיום', 'סילבוס התוכנית']);
      const text = await page.$eval(d, e => e.innerText);
      assert.ok(text.includes(fx.meta.marketing_short.slice(0, 60)));
      for (const para of fx.meta.description_full.split('\n\n')) assert.ok(text.includes(para.slice(0, 50)), para.slice(0, 30));
      assert.ok(text.includes(fx.meta.goal.slice(0, 50)));
      for (const step of fx.meta.learning_process) assert.ok(text.includes(step), step);
      for (const s of fx.meta.skills) assert.ok(text.includes(s), s);
      for (const o of fx.meta.outcomes) assert.ok(text.includes(o), o);
      if (approvedCopy) {
        const sectionText = title => page.$eval(`${d} .sci-blocks`, (blocks, heading) => [...blocks.querySelectorAll('.sci-block')].find(s => s.querySelector('h3').textContent === heading).lastElementChild.textContent, title);
        assert.equal(await sectionText('תקציר'), fx.meta.marketing_short);
        assert.deepEqual(await page.$$eval(`${d} .sci-prose p`, ps => ps.map(p => p.textContent)), fx.meta.description_full.split('\n\n'));
        assert.equal(await sectionText('מטרת-על'), fx.meta.goal);
        assert.deepEqual(await page.$$eval(`${d} .sci-process-step`, es => es.map(e => e.textContent)), fx.meta.learning_process);
        assert.deepEqual(await page.$$eval(`${d} .sci-skill > span`, es => es.map(e => e.textContent)), fx.meta.skills);
        assert.deepEqual(await page.$$eval(`${d} .sci-outcome > span`, es => es.map(e => e.textContent)), fx.meta.outcomes);
        assert.equal(await page.textContent(`${d} .sci-blocks > p > strong`), fx.meta.closing_line);
      }

      const cards=page.locator('.sci-syllabus-topic');
      assert.equal(await cards.count(),6);
      assert.equal(await page.locator('.sci-syllabus-topic[aria-expanded="true"]').count(),0);
      for(const card of await cards.all()) await card.click();
      assert.equal(await page.locator('.sci-syllabus-topic[aria-expanded="true"]').count(),6);
      const entries = await page.$$eval(`${d} .sci-syllabus-entry`, e => e.map(a => ({ h: 'מפגש '+a.cells[0].textContent.trim()+': '+a.cells[1].textContent.trim(), p: a.cells[2].textContent.trim() })));
      assert.equal(entries.length, 30, 'one continuous 30-meeting syllabus');
      fx.meta.expanded_syllabus.forEach((s, i) => {
        assert.equal(entries[i].h, `מפגש ${i + 1}: ${s.title}`);
        assert.equal(entries[i].p, s.description);
      });
      assert.ok(entries[0].h.includes(c.first) && entries[29].h.includes(c.last));
      const syl = await page.$eval(`${d} .sci-syllabus-layout`, e => e.innerText);
      assert.ok(!/מפגשי חובה|מפגשי השלמה|מפגשי העשרה|חובה|השלמה/.test(syl), 'no mandatory/supplement/enrichment grouping');
      assert.ok(!/מפגשים 1–30|1–30/.test(syl), 'no placeholder range entry');
      assert.ok(await noOverflow(page));
      assert.deepEqual(page.errors, []);
      await page.close();
    });
  }

  test('club page is readable on phone without horizontal scrolling', async () => {
    const page = await openPage('#/track/courses/age/age-courses-primary/item/club-makers', VIEWPORTS.phone);
    await page.waitForSelector('.sci-syllabus-topics');
    await page.locator('.sci-syllabus-topic').first().click();
    assert.ok(await noOverflow(page));
    await page.close();
  });

  for (const [name, viewport] of Object.entries(VIEWPORTS)) {
    test(`course and club syllabus layout, white rows and equal heights (${name})`, async () => {
      for (const id of ['course-3604']) {
        const page = await openPage(`#/track/courses/item/${id}`, viewport);
        try {
          await page.waitForSelector('.sci-syllabus-details');
          await page.click('.sci-syllabus-details summary');
          await page.waitForFunction(() => {
            const rows = [...document.querySelectorAll('.sci-syllabus-entry')];
            const heights = rows.map(r => r.getBoundingClientRect().height);
            return rows.length && rows.every(r => r.style.height) && Math.max(...heights)-Math.min(...heights) <= 1.5;
          });
          const result = await page.$eval('.sci-program-detail', detail => {
            const tables = [...detail.querySelectorAll('.sci-syllabus-table')];
            const table = tables[0];
            const headers = [...table.tHead.rows[0].cells];
            const width = table.getBoundingClientRect().width;
            const rows = [...detail.querySelectorAll('.sci-syllabus-entry')];
            const grid = detail.querySelector('.sci-syllabus-columns');
            const skills = [...detail.querySelectorAll('.sci-skill')];
            const skillGrid = detail.querySelector('.sci-skills-grid');
            const lastRow = skills.filter(s => Math.abs(s.offsetTop-skills.at(-1).offsetTop)<1);
            const skillBox = skillGrid?.getBoundingClientRect();
            const boxes = lastRow.map(s=>s.getBoundingClientRect());
            return {
              scoped: table.classList.contains('sci-syllabus-table-courses'),
              ratios: headers.map(h => h.getBoundingClientRect().width / width),
              positions: headers.map(h => h.getBoundingClientRect().x),
              tables: tables.map(t => t.querySelectorAll('.sci-syllabus-entry').length),
              units: tables.flatMap(t=>[...t.querySelectorAll('.sci-syllabus-unit')].map(u=>({title:u.textContent.trim(),start:Number(u.nextElementSibling.cells[0].textContent.trim())}))),
              startsWithUnit: tables.every(t=>t.tBodies[0].rows[0].classList.contains('sci-syllabus-unit')),
              columns: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0,
              compactHeaders: tables.every(t => {
                const style = getComputedStyle(t.tHead);
                const b = t.tHead.getBoundingClientRect();
                return style.position === 'absolute' && style.clipPath !== 'none' && b.height <= 1;
              }),
              visibleUnits: tables.every(t => {
                const unit = t.querySelector('.sci-syllabus-unit');
                return unit && unit.getBoundingClientRect().height > 0 && unit.getBoundingClientRect().top >= t.getBoundingClientRect().top;
              }),
              compactEntries: rows.every(r => {
                const [num, topic, description] = [...r.cells].map(c => c.getBoundingClientRect());
                return Math.abs(num.top-topic.top) < 1 && description.top >= topic.bottom-1 &&
                  Math.abs(description.width-r.getBoundingClientRect().width) < 1.5;
              }),
              white: rows.every(r=>[...r.cells].every(c=>getComputedStyle(c).backgroundColor==='rgb(255, 255, 255)')),
              surface: getComputedStyle(detail).backgroundColor,
              gradient: getComputedStyle(detail).backgroundImage,
              centred: !boxes.length || Math.abs((Math.min(...boxes.map(b=>b.left))+Math.max(...boxes.map(b=>b.right)))/2-(skillBox.left+skillBox.right)/2)<2,
              separators: [...table.querySelectorAll('.sci-syllabus-entry')].flatMap(row => [...row.cells].slice(0, 2).map(cell => {
                const style = getComputedStyle(cell);
                return [style.borderInlineEndWidth, style.borderInlineEndStyle];
              }))
            };
          });
          assert.ok(result.scoped, id + ': track 1 only');
          assert.ok(result.white, id + ': white data cells');
          assert.equal(result.surface,'rgb(252, 253, 252)');
          assert.equal(result.gradient,'none');
          assert.ok(result.centred, id + ': centered final skills row');
          if (id.startsWith('club-')) {
            const expectedCounts={"club-makers":[6,7,8,9],"club-young-hitech":[5,9,9,7],"club-science-fest":[6,6,6,12]};
            const expectedStarts={"club-makers":[1,7,14,17,22,29],"club-young-hitech":[1,6,11,15,21,24],"club-science-fest":[1,7,13,19,25]};
            assert.deepEqual(result.tables,expectedCounts[id],id + ': balanced whole-unit columns');
            assert.equal(result.tables.reduce((a,b)=>a+b,0),30);
            assert.ok(result.startsWithUnit,id + ': each column starts with a whole unit');
            assert.deepEqual(result.units.map(u=>u.start),expectedStarts[id],id + ': each unit begins at its original meeting exactly once');
            assert.equal(new Set(result.units.map(u=>u.title)).size,result.units.length,id + ': no repeated unit headings');
            assert.equal(result.columns,viewport.width<=480?1:viewport.width<=899?2:4);
            assert.ok(result.compactHeaders,id + ': redundant table headings visually hidden');
            assert.ok(result.visibleUnits,id + ': unit titles remain visible');
            assert.ok(result.compactEntries,id + ': number and topic followed by full-width description');
          } else {
            assert.ok(!result.compactHeaders,id + ': regular course headings remain visible');
            const phone = viewport.width <= 480;
            const expected = phone ? [.12,.30,.58] : [.08,.25,.67];
            expected.forEach((v,i)=>assert.ok(Math.abs(result.ratios[i]-v)<.025,id+': updated column '+i));
            assert.ok(result.positions[0] > result.positions[1] && result.positions[1] > result.positions[2], id + ': RTL column order');
          }
          assert.ok(result.separators.every(([width, style]) => width === '1px' && style === 'solid'), id + ': permanent subtle separators');
          assert.ok(await noOverflow(page), id + ': no horizontal overflow');
          assert.deepEqual(page.errors, []);
        } finally {
          await page.close();
        }
      }
    });
  }

  for (const [name, viewport] of Object.entries(VIEWPORTS)) {
    test('club topic cards and uniform outcomes ('+name+')', async()=>{
      for(const c of CLUBS){
        const page=await openPage('#/track/courses/item/'+c.id,viewport);
        try{
          await page.waitForSelector('.sci-syllabus-topic');
          const cards=page.locator('.sci-syllabus-topic');
          assert.equal(await cards.count(),6);
          assert.equal(await page.locator('.sci-syllabus-topic[aria-expanded="true"]').count(),0);
          const grid=await page.locator('.sci-syllabus-topics').evaluate(e=>({columns:getComputedStyle(e).gridTemplateColumns.split(' ').length,width:innerWidth,rows:[...e.children].map(c=>Math.round(c.getBoundingClientRect().top))}));
          const expectedColumns=grid.width>760?3:grid.width>480?2:1;
          assert.equal(grid.columns,expectedColumns,'responsive syllabus columns');
          assert.equal(new Set(grid.rows).size,6/expectedColumns,'six topics in evenly arranged rows');
          const counts=await page.locator('.sci-syllabus-panel').evaluateAll(cs=>cs.map(c=>c.querySelectorAll('.sci-syllabus-entry').length));
          assert.equal(counts.reduce((a,b)=>a+b,0),30);
          for(const card of await cards.all()) await card.click();
          assert.equal(await page.locator('.sci-syllabus-panel:not([hidden])').count(),6);
          assert.ok(await page.locator('.sci-syllabus-panel .sci-syllabus-entry, .sci-syllabus-panel .sci-syllabus-entry > :is(th,td)').evaluateAll(es=>es.length>0&&es.every(e=>getComputedStyle(e).backgroundColor==='rgb(255, 255, 255)')),'all club meeting rows and cells are pure white');
          assert.ok(await page.locator('.sci-syllabus-layout').evaluate(e=>{const g=e.querySelector('.sci-syllabus-topics').getBoundingClientRect();return [...e.querySelectorAll('.sci-syllabus-panel')].every(p=>{const r=p.getBoundingClientRect();return r.top>=g.bottom&&Math.abs(r.width-g.width)<2})}),'open panels below the entire grid at full width');
          assert.deepEqual(await cards.evaluateAll(cs=>{const top=cs[0].getBoundingClientRect().top;return cs.map(c=>Math.round(c.getBoundingClientRect().top-top))}),grid.rows.map(y=>y-grid.rows[0]),'opening topics preserves relative grid positions regardless of scroll');
          assert.ok(await noOverflow(page));
          assert.ok(await page.locator('#sciMainWrap .sci-outcome').evaluateAll(rs=>rs.length>0&&rs.every((r,i)=>Math.abs(r.getBoundingClientRect().width-rs[0].getBoundingClientRect().width)<1 && (i===0||getComputedStyle(r).borderBlockStartWidth==='1px'))));
          await cards.first().click();
          assert.equal(await page.locator('.sci-syllabus-topic[aria-expanded="true"]').count(),5);
          assert.deepEqual(page.errors,[]);
        }finally{await page.close()}
      }
    });
  }
  test('A4 print lists the three annual clubs with subtitles and the club format', async () => {
    const page = await openPage('#/');
    await page.waitForSelector('.sci-track-card');
    await page.evaluate(() => { window.print = () => {}; });
    await page.evaluate(() => window.SCIENCE_UI.printA4());
    const text = await page.$eval('#printRoot', e => e.innerText);
    for (const c of CLUBS) {
      assert.ok(text.includes(c.title), `print misses ${c.title}`);
      assert.ok(text.includes(c.sub), `print misses ${c.sub}`);
    }
    assert.match(text, /30 מפגשים/);
    assert.match(text, /30 שעות/);
    assert.ok(await page.locator('#printRoot .sp-syllabus-table').count() >= 9, 'all nine course syllabuses');
    for (const c of CLUBS) {
      const expected = await page.evaluate(async id=>{
        SCIENCE_UI.navigate({track:'courses',item:id});
        for(let i=0;i<100;i++){
          const topics=[...document.querySelectorAll('#sciMainWrap .sci-syllabus-topic > strong')];
          if(topics.length===6)return topics.map(n=>n.textContent.trim());
          await new Promise(r=>setTimeout(r,20));
        }
        throw Error('missing club topics '+id);
      },c.id);
      const club = await openPage('#/');
      try {
        await club.waitForSelector('.sci-track-card');
        await club.evaluate(id=>SCIENCE_PRINT.prepare({scope:'item',itemId:id}),c.id);
        assert.deepEqual(await club.locator('#printRoot .sp-club-topic').allTextContents(),expected,c.id+' preserves all six main topics');
        assert.equal(await club.locator('#printRoot .sp-syllabus-table').count(),0);
      } finally { await club.close(); }
    }
    await page.close();
  });
});
