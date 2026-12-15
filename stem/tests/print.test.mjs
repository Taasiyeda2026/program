/** Browser-level A4 document checks. Public data reads only; no inquiry submissions. */
import {test,before,after,describe} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {inflateSync} from 'node:zlib';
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
  test('camp print has white or transparent backgrounds, legible text and no activity images',async()=>{
    await prepare({scope:'full'});
    const values=await page.$$eval('#printRoot .sp-camp-hero, #printRoot .sp-camp-day, #printRoot .sp-camp-workshop-card',es=>es.map(e=>({bg:getComputedStyle(e).backgroundColor,images:e.querySelectorAll('img').length,color:getComputedStyle(e.querySelector('h1,h3,h4')||e).color})));
    assert.ok(values.length>=31);
    assert.ok(values.every(v=>['rgba(0, 0, 0, 0)','rgb(255, 255, 255)'].includes(v.bg)&&v.images===0&&v.color==='rgb(34, 34, 34)'));
  });

  test('full export includes all tracks, age groups, programs and camp products',async()=>{
    await prepare({scope:'full'});
    const text=await page.textContent('#printRoot');
    for(const name of ['תוכניות חינוכיות','סדנאות מייקרים','ימי שיא','קייטנות','כיתות א׳–ג׳','כיתות ד׳–ו׳','חוג מייקרים','צעירים להייטק','חגיגה מדעית','על חלל','טכנו-כיף'])assert.ok(text.includes(name),name);
    assert.ok(await page.locator('#printRoot .sp-page').count()>10,'full content, not the old one-page overview');
    assert.equal(await page.locator('#printRoot .sp-track-card').count(),4);
    assert.equal(await page.locator('#printRoot .sp-camp-workshop-card').count(),19);
    assert.equal(await page.locator('#printRoot .sp-camp-day').count(),10);
    const prices=await page.locator('#printRoot .sci-catalog-price').evaluateAll(nodes=>nodes.map(n=>({text:n.textContent,id:n.closest('.sp-page').dataset.entryId,size:getComputedStyle(n).fontSize})));
    assert.equal(prices.filter(p=>p.text.includes('12,000')).length,4);
    assert.equal(prices.filter(p=>p.text.includes('12,700')).length,5);
    assert.equal(prices.filter(p=>p.text.includes('3,000')).length,9);
    assert.ok(prices.every(p=>p.text.startsWith('מחיר')&&parseFloat(p.size)<=15));
    assert.equal(new Set(prices.map(p=>p.id)).size,prices.length);
  });

  test('each program, peak day and camp starts on its own A4 page',async()=>{
    const pages=await page.$$eval('#printRoot .sp-page',es=>es.map(e=>{
      const body=e.querySelector('.sp-page-body');
      return {id:e.dataset.entryId||'',starts:[...body.children].filter(n=>n.matches('.sp-detail-hero,.sp-camp-hero')).map(n=>({first:n===body.firstElementChild,title:n.querySelector('h1,h2')?.textContent||''})),
        workshopStarts:body.querySelectorAll('.sp-workshop-intro-group').length};
    }));
    const starts=pages.filter(p=>p.starts.length);
    assert.ok(starts.length>=23,'all programs, peak days and camps retain distinct starts');
    assert.ok(starts.every(p=>p.id&&p.starts.length===1&&p.starts[0].first&&p.starts[0].title),'one program title at top of its own page');
    assert.equal(new Set(starts.map(p=>p.id)).size,starts.length);
    assert.ok(pages.filter(p=>p.workshopStarts).every(p=>!p.starts.length),'workshops never share a program page');
  });

  test('every page has a logo, live text, clean footer without page numbers',async()=>{
    const pages=await page.$$eval('#printRoot .sp-page',es=>es.map(e=>({
      logo:e.querySelector('.sp-running-header img')?.complete,
      body:e.querySelector('.sp-page-body')?.textContent.trim(),
      footer:e.querySelector('.sp-page-footer')?.textContent
    })));
    assert.ok(pages.length>0);
    pages.forEach((p,i)=>{
      assert.ok(p.logo&&p.body,'nonempty page with logo');
      assert.ok(!p.footer.includes('תעשייה למען חינוך מתקדם')&&!p.footer.includes('taasiyeda.work'));
      assert.ok(!/עמוד\s+\d+\s+מתוך/.test(p.footer),'no printed page numbering');
    });
  });

  test('skills and learning steps retain compact grids instead of one full-width row per label',async()=>{
    const grids=await page.$$eval('#printRoot .sci-skills-grid',es=>es.map(e=>({display:getComputedStyle(e).display,course:!!e.closest('.sp-page--course'),columns:getComputedStyle(e).gridTemplateColumns.split(' ').length,skills:e.querySelectorAll('.sci-skill').length})));
    assert.ok(grids.length>=12,'each program retains its skills container');
    assert.ok(grids.every(g=>g.display==='grid'&&(g.course?g.columns===4:[2,3].includes(g.columns))&&g.skills>0));
    assert.ok(await page.locator('#printRoot .sp-program-columns').count()>=3,'club layout remains intact');
    assert.ok(await page.$$eval('#printRoot .sp-page--course .sci-outcomes',es=>es.length===9&&es.every(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length===(e.children.length===3?3:4))));
    assert.ok(await page.$$eval('#printRoot .sp-page--course .sci-process-arrow',es=>es.length>0&&es.every(e=>getComputedStyle(e).display!=='none')));
    assert.equal(await page.locator('#printRoot .sp-footer-qr').count(),0);
    assert.ok(await page.$$eval('#printRoot .sci-process',es=>es.length>0&&es.every(e=>getComputedStyle(e).display==='flex')));
  });

  test('course print spacing and card boundaries follow approved measurements',async()=>{
    const mm=96/25.4;
    const values=await page.$$eval('#printRoot .sp-page--course .sp-page-body',bodies=>bodies.map(body=>{
      const bounds=body.getBoundingClientRect();
      return {
        margins:[...body.querySelectorAll(':scope > .sp-section-start,:scope > .sci-catalog-price')].map(e=>parseFloat(getComputedStyle(e).marginTop)),
        lines:[...body.querySelectorAll('.sp-section-start p,.sp-section-unit p')].map(e=>parseFloat(getComputedStyle(e).lineHeight)/parseFloat(getComputedStyle(e).fontSize)),
        grids:[...body.querySelectorAll('.sci-skills-grid,.sci-outcomes')].map(e=>{
          const r=e.getBoundingClientRect(),s=getComputedStyle(e);
          return {gap:parseFloat(s.columnGap),center:Math.abs((r.left+r.right-bounds.left-bounds.right)/2),inside:[...e.children].every(c=>{const b=c.getBoundingClientRect();return b.left>=r.left-.5&&b.right<=r.right+.5&&getComputedStyle(c).boxSizing==='border-box'})};
        })
      };
    }));
    assert.ok(values.length>=9);
    for(const v of values){
      assert.ok(v.margins.every(x=>Math.abs(x-6*mm)<.1),'six mm section spacing');
      assert.ok(v.lines.every(x=>Math.abs(x-1.35)<.02),'paragraph line spacing');
      assert.ok(v.grids.every(g=>Math.abs(g.gap-3*mm)<.1&&g.center<1&&g.inside),'centered intact grids');
    }
  });

  test('course syllabus rows use a compact common height where the full table fits',async()=>{
    const tables=await page.$$eval('#printRoot .sp-page--course-syllabus .sp-syllabus-table',es=>es.map(e=>({
      heights:[...e.querySelectorAll('tbody .sci-syllabus-entry')].map(r=>r.getBoundingClientRect().height),
      target:e.style.getPropertyValue('--sp-meeting-height')
    })));
    assert.equal(tables.length,9);
    for(const t of tables){
      assert.ok(t.heights.length>0);
      if(t.target)assert.ok(Math.max(...t.heights)-Math.min(...t.heights)<1,'uniform measured rows');
    }
  });

  test('all pages fit the A4 content box, without hidden or overflowing body text',async()=>{
    assert.ok(await page.$$eval('#printRoot .sp-page-body',es=>es.every(e=>e.scrollHeight<=e.clientHeight+1)));
    const frames=await page.$$eval('#printRoot .sp-page',es=>es.map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,overflow:getComputedStyle(e).overflow})));
    assert.ok(frames.every(r=>Math.abs(r.w-180*96/25.4)<1&&r.h<=273*96/25.4+1));
    assert.ok(frames.every(r=>r.overflow!=='hidden'),'no clipped fixed-height page frames');
    assert.ok(await page.$$eval('#printRoot img',es=>es.every(i=>i.loading==='eager'&&i.complete&&i.naturalWidth>0)));
  });

  test('every course has two pages, its original image and a complete separate syllabus',async()=>{
    const entries=await page.$$eval('#printRoot .sp-page',pages=>{
      const courses=pages.filter(p=>p.querySelector('.sp-course-hero'));
      return courses.map(p=>{
        const id=p.dataset.entryId, same=pages.filter(x=>x.dataset.entryId===id);
        const image=p.querySelector('.sp-course-hero .sp-detail-hero-media img');
        return {id,pages:same.length,image:!!image&&image.complete&&image.naturalWidth>0&&getComputedStyle(image.closest('.sp-detail-hero-media')).display!=='none',
          firstTable:!!p.querySelector('table'),rows:same.flatMap(x=>[...x.querySelectorAll('.sp-syllabus-table tbody .sci-syllabus-entry')].map(r=>[...r.cells].map(c=>c.textContent.trim()))),
          summary:p.querySelector('.sp-course-hero .sp-section-start')?.textContent||''};
      });
    });
    assert.equal(entries.length,9);
    for(const entry of entries){
      assert.equal(entry.pages,2,entry.id);
      assert.ok(entry.image,entry.id+' original artwork');
      assert.ok(entry.summary.includes('תקציר'),entry.id+' summary');
      assert.equal(entry.firstTable,false,entry.id);
      const source=await openPage();
      const expected=await source.evaluate(async id=>{
        SCIENCE_UI.navigate({track:'courses',item:id});
        for(let i=0;i<100;i++){
          const detail=document.querySelector('#sciMainWrap .sci-program-detail');
          const rows=detail?.querySelectorAll('.sci-syllabus-entry');
          if(rows?.length)return [...rows].map(r=>[...r.cells].map(c=>c.textContent.trim()));
          await new Promise(r=>setTimeout(r,20));
        }
        throw Error('missing source syllabus '+id);
      },entry.id);
      await source.close();
      assert.deepEqual(entry.rows,expected,entry.id+' complete source syllabus');
    }
  });

  test('course photos use a single four-edge alpha mask at their intrinsic aspect ratio',async()=>{
    const photos=await page.$$eval('#printRoot .sp-course-hero .sci-detail-media img',es=>es.map(e=>{
      const r=e.getBoundingClientRect(),s=getComputedStyle(e);
      return {mask:s.maskImage,ratio:r.width/r.height,natural:e.naturalWidth/e.naturalHeight};
    }));
    assert.equal(photos.length,9);
    for(const p of photos){
      assert.ok(p.mask.startsWith('url(')&&p.mask.includes('image/svg+xml'),'single alpha mask');
      assert.ok(Math.abs(p.ratio/p.natural-1)<.02,'mask follows photo rectangle');
    }
  });

  test('course editorial hero uses 60 percent left image column, right aligned copy and academic hours',async()=>{
    const heroes=await page.$$eval('#printRoot .sp-course-hero:not(.sp-detail-text-only)',es=>es.map(e=>{
      const copy=e.querySelector('.sp-detail-hero-copy'),media=e.querySelector('.sp-detail-hero-media');
      const c=copy.getBoundingClientRect(),m=media.getBoundingClientRect();
      return {ratio:m.width/(m.width+c.width),left:m.right<=c.left+1,align:getComputedStyle(copy).textAlign,
        hours:[...copy.querySelectorAll('[data-fact="hours"]')].map(n=>n.textContent),
        header:e.closest('.sp-page').querySelector('.sp-running-header').textContent.trim()};
    }));
    assert.equal(heroes.length,9);
    for(const h of heroes){
      assert.ok(Math.abs(h.ratio-.6)<.02&&h.left,'image occupies 60 percent on left');
      assert.equal(h.align,'right');
      assert.equal(h.header,'','logo only');
      assert.ok(h.hours.length&&h.hours.every(t=>t.endsWith('שעות אקדמאיות')),'academic hours');
    }
  });

  test('printed course titles stay on one line within their column with compact subtitle spacing',async()=>{
    const titles=await page.$$eval('#printRoot .sp-course-hero .sp-entry-title',es=>es.map(e=>{
      const range=document.createRange();range.selectNodeContents(e);
      const text=range.getBoundingClientRect(),box=e.getBoundingClientRect();
      const sub=e.parentElement.querySelector('.lead');
      return {name:e.textContent,nowrap:getComputedStyle(e).whiteSpace,inside:text.left>=box.left-1&&text.right<=box.right+1,
        gap:sub?sub.getBoundingClientRect().top-box.bottom:0};
    }));
    assert.equal(titles.length,9);
    for(const t of titles){assert.equal(t.nowrap,'nowrap',t.name);assert.ok(t.inside,t.name+' fits');assert.ok(t.gap<=2,t.name+' compact subtitle');}
  });

  test('all printed text stays inside the horizontal safety margins',async()=>{
    const violations=await page.locator('#printRoot .sp-page').evaluateAll(pages=>pages.flatMap(p=>{
      const bounds=p.getBoundingClientRect(),walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
      const failures=[];
      while(walker.nextNode()){
        const node=walker.currentNode;if(!node.textContent.trim())continue;
        if(!node.parentElement.getClientRects().length)continue;
        const range=document.createRange();range.selectNodeContents(node);
        for(const r of range.getClientRects()){
          if(r.width>0&&(r.right>bounds.right-1||r.left<bounds.left+1))failures.push(node.textContent.trim().slice(0,80));
        }
      }
      return failures;
    }));
    assert.deepEqual(violations,[],'all text respects both page edges');
  });

  test('real PDF pages match the numbered frames, with no footer-only extra page',async()=>{
    const expected=await page.locator('#printRoot .sp-page').count();
    const pdf=await page.pdf({format:'A4',preferCSSPageSize:true,printBackground:true});
    assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,expected);
    const source=pdf.toString('latin1');
    assert.ok(source.includes('/ToUnicode'),'searchable, selectable text');
    const objects=new Map([...source.matchAll(/(?:^|\n)(\d+) 0 obj\s*([\s\S]*?)\nendobj/g)].map(m=>[m[1],m[2]]));
    const physicalPages=[...objects.values()].filter(obj=>/\/Type\s*\/Page\b/.test(obj));
    assert.equal(physicalPages.length,expected);
    for(const [index,obj] of physicalPages.entries()){
      const ref=obj.match(/\/Contents\s+(\d+) 0 R/);
      assert.ok(ref,'page '+(index+1)+' has a content stream');
      const content=objects.get(ref[1]);
      const stream=content?.match(/stream\r?\n([\s\S]*?)\r?\nendstream/);
      assert.ok(stream,'page '+(index+1)+' contains PDF drawing commands');
      const commands=/\/FlateDecode/.test(content)?inflateSync(Buffer.from(stream[1],'latin1')).toString('latin1'):stream[1];
      assert.ok(/\bBT\b[\s\S]*?\bT[Jj]\b[\s\S]*?\bET\b/.test(commands),'page '+(index+1)+' contains live PDF text, not a flattened screenshot');
    }
    assert.ok(await page.$$eval('#printRoot .sp-page',es=>es.every(page=>{
      const p=page.getBoundingClientRect();
      return[...page.querySelectorAll('.sp-running-header *,.sp-page-footer *')].every(e=>{
        const r=e.getBoundingClientRect();return r.bottom<=p.bottom+.5&&r.top>=p.top-.5;
      });
    })),'headers and footers fit inside each physical page');
  });

  test('marketing contact is horizontally centered on every printed page',async()=>{
    const values=await page.locator('#printRoot .sp-page').evaluateAll(pages=>pages.map(p=>{
      const footer=p.querySelector('.sp-page-footer'),contact=footer.querySelector('.sp-footer-contact');
      const sample=contact.querySelector('.sp-marketing-details')||document.createElement('span');
      if(!sample.isConnected){sample.textContent='לפרטים נוספים: משווקת';sample.className='sp-marketing-details';contact.append(sample);}
      const pageBox=p.getBoundingClientRect(),box=sample.getBoundingClientRect();
      const centered=Math.abs((pageBox.left+pageBox.right-box.left-box.right)/2)<1;
      if(sample.tagName==='SPAN'&&sample.textContent==='לפרטים נוספים: משווקת')sample.remove();
      return centered;
    }));
    assert.ok(values.length&&values.every(Boolean),'centered relative to full page');
  });

  test('syllabus columns and repeated headers remain readable on continuation pages',async()=>{
    const tables=await page.$$eval('#printRoot table',es=>es.map(e=>({font:parseFloat(getComputedStyle(e).fontSize),headers:[...e.querySelectorAll('thead th')].map(t=>t.textContent),ratios:[...e.querySelectorAll('thead th')].map(t=>t.getBoundingClientRect().width/e.getBoundingClientRect().width)})));
    assert.ok(tables.length>=9,'all nine course syllabuses');
    for(const t of tables){
      assert.deepEqual(t.headers,['מפגש','נושא','תוכן הפעילות']);
      assert.ok(t.font>=12,'table at least9pt');
      [.09,.23,.68].forEach((v,i)=>assert.ok(Math.abs(t.ratios[i]-v)<.025,'print column '+i));
    }
  });

  test('track scope exports both workshop age variants, not the visible tab only',async()=>{
    await prepare({scope:'track',trackId:'workshops'});
    const expected=await page.evaluate(async()=>{const d=await STEM_API.publicData();return d.workshops.filter(w=>w.catalogs.includes('stem')&&w.variants.some(v=>['א׳–ג׳','ד׳–ו׳'].includes(v.age_group))).map(w=>({id:String(w.id),ages:[...new Set(w.variants.filter(v=>['א׳–ג׳','ד׳–ו׳'].includes(v.age_group)).map(v=>v.age_group))]}))});
    const cards=await page.$$eval('#printRoot .sp-workshop-card',es=>es.map(e=>({id:e.dataset.workshopId,facts:e.querySelector('.facts').textContent,bg:getComputedStyle(e).backgroundColor})));
    assert.equal(cards.length,expected.length);
    assert.equal(new Set(cards.map(c=>c.id)).size,expected.length);
    for(const w of expected){const card=cards.find(c=>c.id===w.id);assert.ok(card&&w.ages.every(age=>card.facts.includes(age)));assert.ok(['rgba(0, 0, 0, 0)','rgb(255, 255, 255)'].includes(card.bg));}
    const text=await page.textContent('#printRoot');
    assert.ok(text.includes('כיתות א׳–ג׳')&&text.includes('כיתות ד׳–ו׳'));
    assert.equal(await page.locator('#printRoot .sp-camp-workshop-card').count(),0);
  });

  test('single-club export retains all main topics but not the detailed meeting rows',async()=>{
    await page.emulateMedia({media:'screen'});
    await page.evaluate(()=>SCIENCE_UI.navigate({track:'courses',item:'club-makers'}));
    const expected=await page.$$eval('#sciMainWrap .sci-syllabus-topic > strong',es=>es.map(e=>e.textContent.trim()));
    await prepare({scope:'item',itemId:'club-makers'});
    const text=(await page.textContent('#printRoot')).replace(/\s+/g,'');
    assert.ok(expected.length>=5);
    assert.deepEqual(await page.locator('#printRoot .sp-club-topic').allTextContents(),expected);
    assert.equal(await page.locator('#printRoot .sp-syllabus-table, #printRoot .sp-detail-hero img').count(),0);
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

  test('temporary PDF syllabus supports insertion, removal, totals, reset and preserves original',async()=>{
    await page.emulateMedia({media:'screen'});
    await page.evaluate(()=>SCIENCE_UI.navigate({track:'courses',item:'course-6089'}));
    const original=await page.locator('#sciMainWrap .sci-syllabus-entry').allTextContents();
    const originalFacts=await page.locator('#sciMainWrap .sci-meta').textContent();
    await page.evaluate(()=>SCIENCE_PRINT.choose());
    const editor=page.locator('.sp-syllabus-editor');
    await editor.getByRole('button',{name:'התאמת סילבוס להדפסה'}).click();
    const count=await editor.locator('.sp-edit-row').count();
    assert.ok(count>1);
    await editor.getByRole('button',{name:'+ הוספה בתחילת הסילבוס',exact:true}).click();
    assert.equal(await editor.locator('.sp-edit-row').count(),count+1);
    await editor.locator('.sp-edit-row input').first().fill('מפגש מותאם לבדיקה');
    await editor.locator('.sp-edit-row textarea').first().fill('פעילות מותאמת לבדיקה בלבד');
    page.once('dialog',d=>d.accept());
    await editor.getByRole('button',{name:'הסרה',exact:true}).last().click();
    assert.equal(await editor.locator('.sp-edit-row').count(),count);
    await page.locator('.sp-choice-submit').click();
    await page.waitForFunction(()=>!document.querySelector('.sp-choice-dialog').open&&SCIENCE_PRINT.getStatus().ready);
    assert.ok((await page.locator('#printRoot').textContent()).includes('מפגש מותאם לבדיקה'));
    assert.deepEqual(await page.locator('#sciMainWrap .sci-syllabus-entry').allTextContents(),original);
    assert.equal(await page.locator('#sciMainWrap .sci-meta').textContent(),originalFacts);
    await page.evaluate(()=>SCIENCE_PRINT.choose());
    await editor.getByRole('button',{name:'התאמת סילבוס להדפסה'}).click();
    await editor.getByRole('button',{name:'+ הוספה בתחילת הסילבוס',exact:true}).click();
    await editor.getByRole('button',{name:'שחזור סילבוס מקורי'}).click();
    assert.equal(await editor.locator('.sp-edit-row').count(),0);
    await page.keyboard.press('Escape');
    await prepare({scope:'item',itemId:'course-6089'});
    assert.ok(!(await page.locator('#printRoot').textContent()).includes('מפגש מותאם לבדיקה'));
  });

  test('multiple courses print in requested order with individual syllabus and no page numbers',async()=>{
    const ids=['course-57651','course-6089'];
    await prepare({scope:'multiple',itemIds:ids,customSyllabuses:{'course-57651':{rows:[{span:1,title:'מפגש מותאם',description:'תוכן בדיקה'}]}}});
    const pages=await page.$$eval('#printRoot .sp-page',es=>es.map(e=>({id:e.dataset.entryId,text:e.textContent})));
    assert.deepEqual([...new Set(pages.map(p=>p.id))],ids);
    assert.ok(pages.some(p=>p.id===ids[0]&&p.text.includes('מפגש מותאם')));
    assert.ok(!pages.some(p=>p.id===ids[1]&&p.text.includes('מפגש מותאם')));
    assert.equal(await page.locator('#printRoot .sp-page-number').count(),0);
    const pdf=await page.pdf({format:'A4',preferCSSPageSize:true,printBackground:true});
    assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,pages.length);
  });

  test('print dialog exposes authorized version selection in both modes',async()=>{
    await page.emulateMedia({media:'screen'});
    await page.evaluate(()=>{
      window.SCIENCE_API.hasAdminSession=()=>false;
      window.SCIENCE_API.signInForPrint=async()=>{window.SCIENCE_API.hasAdminSession=()=>true;};
      window.SCIENCE_API.syllabusVersions=async id=>['course-57651','course-6089'].includes(id)?[{id:'test-version',name:'14 מפגשים – גרסה 1',rows:Array.from({length:14},(_,i)=>({span:1,title:'מפגש '+(i+1),description:'תוכן בדיקה'}))}]:[];
    });
    await page.evaluate(()=>SCIENCE_PRINT.choose());
    const dlg=page.getByRole('dialog').last();
    await dlg.locator('input[value="multiple"]').check();
    await dlg.locator('.sp-version-login input[type=email]').fill('test@example.com');
    await dlg.locator('.sp-version-login input[type=password]').fill('test-password');
    await dlg.getByRole('button',{name:'התחברות לטעינת גרסאות'}).click();
    const row=dlg.locator('.sp-multi-row[data-id="course-57651"]');
    await row.locator('select option[value="test-version"]').waitFor({state:'attached'});
    await row.locator('select').selectOption('test-version');
    await dlg.locator('input[value="item"]').check();
    await dlg.locator('[name="sp-item"]').selectOption('course-6089');
    await dlg.locator('.sp-syllabus-editor select option[value="test-version"]').waitFor({state:'attached'});
    await dlg.locator('.sp-syllabus-editor select').first().selectOption('test-version');
    await dlg.getByText('14 מפגשים ·',{exact:false}).waitFor({state:'visible'});
    await page.keyboard.press('Escape');
  });

  test('public catalog has no print button; internal print chooser retains all scopes',async()=>{
    await page.emulateMedia({media:'screen'});
    for(const route of [{},{track:'courses'},{track:'courses',item:'club-makers'}]){
      await page.evaluate(route=>SCIENCE_UI.navigate(route),route);
      assert.equal(await page.getByRole('button',{name:'הדפסת קטלוג A4',exact:true}).count(),0);
    }
    await page.evaluate(()=>SCIENCE_PRINT.choose());
    const dialog=page.getByRole('dialog').last();
    await dialog.waitFor({state:'visible'});
    assert.deepEqual(await dialog.locator('input[type="radio"]').evaluateAll(es=>es.map(e=>e.value).sort()),['full','item','multiple','track']);
    assert.ok(await dialog.locator('select option[value="club-makers"]').count()>0);
    await page.keyboard.press('Escape');
    assert.deepEqual(page.errors,[]);
  });
});
