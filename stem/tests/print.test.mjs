/** Browser-level A4 document checks. Public data reads only; no inquiry submissions. */
import {test,before,after,describe} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const fixture=JSON.parse(fs.readFileSync(path.join(root,'stem/tests/fixtures/peak-days-v2.json'),'utf8'));
let browser,server,base,page;
before(async()=>{
  base=process.env.STEM_BASE?.replace(/\/$/,'');
  if(!base){
    server=http.createServer((req,res)=>{
      let file=path.join(root,decodeURIComponent(new URL(req.url,'http://x').pathname));
      if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
      if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
      if(!fs.existsSync(file)){res.writeHead(404).end();return}
      const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
      res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});
      fs.createReadStream(file).pipe(res);
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    base=`http://127.0.0.1:${server.address().port}`;
  }
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
  page=await openPage();
});
after(async()=>{await browser?.close();server?.close()});
async function openPage(){
  const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));
  await p.route('**/rest/v1/rpc/science_tech_public',async route=>{
    const response=await route.fetch(),data=await response.json();
    const items=[...fixture.items,...fixture.camps.items],ids=new Set(items.map(i=>i.id));
    data.items=[...data.items.filter(i=>!ids.has(i.id)),...items];
    data.links=[...data.links.filter(l=>!(l.link_role==='station'&&ids.has(l.item_id))),...fixture.links,...fixture.camps.links];
    await route.fulfill({response,json:data});
  });
  await p.addInitScript(()=>{window.__printed=0;window.print=()=>window.__printed++});
  await p.goto(base+'/stem/');
  await p.waitForSelector('.sci-track-card');
  return p;
}
async function prepare(options){
  await page.emulateMedia({media:'screen'});
  await page.evaluate(options=>SCIENCE_PRINT.prepare(options),options);
  await page.emulateMedia({media:'print'});
}

describe('dedicated A4 catalog',()=>{
  test('camp print accents remain legible on their distinct dark and summer backgrounds',async()=>{
    await prepare({scope:'full'});
    const values=await page.evaluate(()=>{
      const rgb=value=>value.match(/[\d.]+/g).slice(0,3).map(Number);
      const luminance=value=>rgb(value).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
      const ratio=(fg,bg)=>{const a=luminance(fg),b=luminance(bg);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
      const day=document.querySelector('#printRoot .sp-camp-page.summer .sp-camp-day');
      const hero=document.querySelector('#printRoot .sp-camp-page.space .sp-camp-hero');
      return{
        summer:ratio(getComputedStyle(day.querySelector('h4')).color,getComputedStyle(day).backgroundColor),
        space:ratio(getComputedStyle(hero.querySelector('h1')).color,getComputedStyle(hero).backgroundColor),
        spaceDark:luminance(getComputedStyle(hero).backgroundColor)<.1
      };
    });
    assert.ok(values.summer>=4.5,'summer day labels must retain AA text contrast');
    assert.ok(values.space>=4.5&&values.spaceDark,'Space retains a dark, readable hero');
  });

  test('full export includes all tracks, age groups, programs and camp products',async()=>{
    await prepare({scope:'full'});
    const text=await page.textContent('#printRoot');
    for(const name of ['קורסים ותוכניות העשרה','סדנאות מייקרים','ימי שיא','קייטנות','כיתות א׳–ג׳','כיתות ד׳–ו׳','חוג מייקרים','צעירים להייטק','חגיגה מדעית','על חלל','טכנו-כיף'])assert.ok(text.includes(name),name);
    assert.ok(await page.locator('#printRoot .sp-page').count()>10,'full content, not the old one-page overview');
    assert.equal(await page.locator('#printRoot .sp-track-card').count(),4);
    assert.equal(await page.locator('#printRoot .sp-camp-workshop-card').count(),19);
    assert.equal(await page.locator('#printRoot .sp-camp-day').count(),10);
  });

  test('every page has a logo, live text, organization, website and reliable numbering',async()=>{
    const pages=await page.$$eval('#printRoot .sp-page',es=>es.map(e=>({
      logo:e.querySelector('.sp-running-header img')?.complete,
      body:e.querySelector('.sp-page-body')?.textContent.trim(),
      footer:e.querySelector('.sp-page-footer')?.textContent
    })));
    assert.ok(pages.length>0);
    pages.forEach((p,i)=>{
      assert.ok(p.logo&&p.body,'nonempty page with logo');
      assert.ok(p.footer.includes('תעשיידע')&&p.footer.includes('taasiyeda.work'));
      assert.ok(p.footer.includes(String(i+1))&&p.footer.includes(String(pages.length)),'explicit page numbering');
    });
  });

  test('skills and learning steps retain compact grids instead of one full-width row per label',async()=>{
    const grids=await page.$$eval('#printRoot .sci-skills-grid',es=>es.map(e=>({display:getComputedStyle(e).display,columns:getComputedStyle(e).gridTemplateColumns.split(' ').length,skills:e.querySelectorAll('.sci-skill').length})));
    assert.ok(grids.length>=12,'each program retains its skills container');
    assert.ok(grids.every(g=>g.display==='grid'&&[2,3].includes(g.columns)&&g.skills>0));
    assert.ok(await page.locator('#printRoot .sp-program-columns').count()>=12,'skills and outcomes share a compact row');
    assert.ok(await page.$$eval('#printRoot .sci-process',es=>es.length>0&&es.every(e=>getComputedStyle(e).display==='flex')));
  });

  test('all pages fit the A4 content box, without hidden or overflowing body text',async()=>{
    assert.ok(await page.$$eval('#printRoot .sp-page-body',es=>es.every(e=>e.scrollHeight<=e.clientHeight+1)));
    const frames=await page.$$eval('#printRoot .sp-page',es=>es.map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,overflow:getComputedStyle(e).overflow})));
    assert.ok(frames.every(r=>Math.abs(r.w-186*96/25.4)<1&&r.h<=273*96/25.4+1));
    assert.ok(frames.every(r=>r.overflow!=='hidden'),'no clipped fixed-height page frames');
    assert.ok(await page.$$eval('#printRoot img',es=>es.every(i=>i.loading==='eager'&&i.complete&&i.naturalWidth>0)));
  });

  test('syllabus tables use available space without leaving a heading or one meeting behind',async()=>{
    const tables=await page.$$eval('#printRoot .sp-syllabus-table',nodes=>nodes.map(table=>({
      followsContent:!!table.previousElementSibling?.previousElementSibling,
      meetings:table.querySelectorAll('tbody .sci-syllabus-entry').length
    })));
    const shared=tables.filter(table=>table.followsContent);
    assert.ok(shared.length>0,'some syllabuses should begin on a used page');
    assert.ok(shared.every(table=>table.meetings>=2),'keep the title with at least two meetings');
  });

  test('real PDF pages match the numbered frames, with no footer-only extra page',async()=>{
    const expected=await page.locator('#printRoot .sp-page').count();
    const pdf=await page.pdf({format:'A4',preferCSSPageSize:true,printBackground:true});
    assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,expected);
    assert.ok(pdf.toString('latin1').includes('/ToUnicode'),'searchable, selectable text');
    assert.ok(await page.$$eval('#printRoot .sp-page',es=>es.every(page=>{
      const p=page.getBoundingClientRect();
      return[...page.querySelectorAll('.sp-running-header *,.sp-page-footer *')].every(e=>{
        const r=e.getBoundingClientRect();return r.bottom<=p.bottom+.5&&r.top>=p.top-.5;
      });
    })),'headers and footers fit inside each physical page');
  });

  test('syllabus columns and repeated headers remain readable on continuation pages',async()=>{
    const tables=await page.$$eval('#printRoot table',es=>es.map(e=>({font:parseFloat(getComputedStyle(e).fontSize),headers:[...e.querySelectorAll('thead th')].map(t=>t.textContent),ratios:[...e.querySelectorAll('thead th')].map(t=>t.getBoundingClientRect().width/e.getBoundingClientRect().width)})));
    assert.ok(tables.length>=12,'all program syllabuses');
    for(const t of tables){
      assert.deepEqual(t.headers,['מפגש','נושא','תוכן הפעילות']);
      assert.ok(t.font>=12,'table at least9pt');
      [.09,.23,.68].forEach((v,i)=>assert.ok(Math.abs(t.ratios[i]-v)<.025,'print column '+i));
    }
  });

  test('track scope exports both workshop age variants, not the visible tab only',async()=>{
    await prepare({scope:'track',trackId:'workshops'});
    const expected=await page.evaluate(async()=>{const d=await STEM_API.publicData();return d.workshops.filter(w=>w.catalogs.includes('stem')).reduce((n,w)=>n+w.variants.filter(v=>['א׳–ג׳','ד׳–ו׳'].includes(v.age_group)).length,0)});
    assert.equal(await page.locator('#printRoot .sp-workshop-card').count(),expected);
    const text=await page.textContent('#printRoot');
    assert.ok(text.includes('כיתות א׳–ג׳')&&text.includes('כיתות ד׳–ו׳'));
    assert.equal(await page.locator('#printRoot .sp-camp-workshop-card').count(),0);
  });

  test('single-program export preserves every syllabus row from the website',async()=>{
    await page.emulateMedia({media:'screen'});
    await page.evaluate(()=>SCIENCE_UI.navigate({track:'courses',item:'club-makers'}));
    const expected=await page.$$eval('#sciMainWrap table tbody tr',es=>es.map(e=>e.textContent.replace(/\s+/g,'')));
    await prepare({scope:'item',itemId:'club-makers'});
    const text=(await page.textContent('#printRoot')).replace(/\s+/g,'');
    assert.ok(expected.length>=20);
    expected.forEach(row=>assert.ok(text.includes(row),'unabridged syllabus row'));
    assert.equal(await page.locator('#printRoot .sp-camp-workshop-card').count(),0);
    assert.deepEqual(page.errors,[]);
  });

  test('printing and beforeprint restore do not mutate on-screen program content',async()=>{
    await page.emulateMedia({media:'screen'});
    const before=await page.$eval('#sciMainWrap',e=>e.innerHTML);
    await page.evaluate(()=>SCIENCE_UI.printA4({scope:'item',itemId:'camp-space'}));
    await page.evaluate(()=>{document.getElementById('printRoot').replaceChildren();window.dispatchEvent(new Event('beforeprint'))});
    assert.ok(await page.locator('#printRoot .sp-page').count()>0);
    assert.equal(await page.locator('#printRoot .sp-camp-workshop-card').count(),6);
    assert.equal(await page.$eval('#sciMainWrap',e=>e.innerHTML),before);
    assert.ok(await page.evaluate(()=>window.__printed>=1));
  });

  test('existing print button exposes full, track and item choices',async()=>{
    await page.emulateMedia({media:'screen'});
    await page.getByRole('button',{name:'הדפסת קטלוג A4',exact:true}).click();
    const dialog=page.getByRole('dialog').last();
    await dialog.waitFor({state:'visible'});
    assert.deepEqual(await dialog.locator('input[type="radio"]').evaluateAll(es=>es.map(e=>e.value).sort()),['full','item','track']);
    assert.ok(await dialog.locator('select option[value="club-makers"]').count()>0);
    await page.keyboard.press('Escape');
    assert.deepEqual(page.errors,[]);
  });
});
