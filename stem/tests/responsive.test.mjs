/** Read-only responsive checks for the entire public STEM catalog. */
import {test,before,after,describe} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const fixture=JSON.parse(fs.readFileSync(path.join(root,'stem/tests/fixtures/peak-days-v2.json'),'utf8'));
const peakIds=['pk-ab-stars','pk-ab-motion','pk-ab-magic','pk-cd-light','pk-cd-young-engineers','pk-cd-explorers','pk-ef-spacetech','pk-ef-engineers','pk-ef-science-lab'];
const screens=[
  ['small phone',320,740,true],['phone',390,844,true],['landscape',844,390,true],
  ['wide landscape',932,430,true],['tablet',820,1100,true],['small desktop',1024,768,false],
  ['desktop',1440,900,false],['short desktop',1280,400,false],['wide desktop',1920,1080,false]
];
let browser,server,base;
before(async()=>{
  if(process.env.STEM_BASE)base=process.env.STEM_BASE.replace(/\/$/,'');
  else{
    server=http.createServer((req,res)=>{
      let file=path.join(root,decodeURIComponent(new URL(req.url,'http://x').pathname));
      if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
      if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
      if(!fs.existsSync(file)){res.writeHead(404).end();return}
      const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.ico':'image/x-icon'};
      res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});
      fs.createReadStream(file).pipe(res);
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    base=`http://127.0.0.1:${server.address().port}`;
  }
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
});
after(async()=>{await browser?.close();server?.close()});

async function openPage(width,height,touch=true){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'});
  page.errors=[];page.on('pageerror',e=>page.errors.push(e.message));
  await page.route('**/rest/v1/rpc/science_tech_public',async route=>{
    const response=await route.fetch(),data=await response.json();
    const items=[...fixture.items,...fixture.camps.items],ids=new Set(items.map(i=>i.id));
    data.items=[...data.items.filter(i=>!ids.has(i.id)),...items];
    data.links=[...data.links.filter(l=>!(l.link_role==='station'&&ids.has(l.item_id))),...fixture.links,...fixture.camps.links];
    await route.fulfill({response,json:data});
  });
  await page.goto(base+'/stem/');
  await page.waitForSelector('.sci-track-card');
  return page;
}

describe('catalog responsive coverage',()=>{
  for(const[name,width,height,touch]of screens){
    test(`${name}: all32 public views fit and remain usable`,async()=>{
      const page=await openPage(width,height,touch);
      try{
        assert.equal(await page.locator('.sci-home-copy > p').count(),3);
        assert.equal(await page.locator('.sci-hero').evaluate(e=>getComputedStyle(e).textAlign),width<=900?'center':'right');
        assert.equal(await page.locator('.sci-home-copy').evaluate(e=>getComputedStyle(e).textAlign),'right');
        if(width>=901){
        const introLayout=await page.locator('.sci-home-intro').evaluate(e=>{const r=e.getBoundingClientRect(),copy=e.querySelector('.sci-home-copy').getBoundingClientRect(),core=e.querySelector('.sci-home-core').getBoundingClientRect(),tracks=document.querySelector('.sci-home-tracks').getBoundingClientRect();return {width:r.width,center:(r.left+r.right)/2,viewport:innerWidth,line:getComputedStyle(e,'::before').display,coreGap:core.top-copy.bottom,trackGap:tracks.top-core.bottom}});
        assert.ok(introLayout.width<=901&&Math.abs(introLayout.center-introLayout.viewport/2)<12,'centered readable introduction');
        assert.equal(introLayout.line,'none','no decorative slogan underline');
        assert.ok(introLayout.coreGap>=13&&introLayout.trackGap>=15,'clear separation between introduction, icons and tracks');
        }else{
          assert.equal(await page.locator('.sci-home-mobile-more').count(),1);
          assert.equal(await page.locator('.sci-home-mobile-more').getAttribute('open'),null);
          assert.ok(await page.locator('.sci-home-mobile-label').isVisible());
          const mobileGrid=await page.locator('.sci-track-card').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width}}));
          assert.equal(new Set(mobileGrid.map(e=>Math.round(e.top))).size,2,'two rows on mobile');
          assert.ok(Math.abs(mobileGrid[0].top-mobileGrid[1].top)<1,'two cards in first row');
          assert.ok(mobileGrid[0].top<height,'track selection begins in first viewport');
          if(height>=700)assert.ok(mobileGrid[1].bottom<=height,'first two cards fully visible on portrait phone');
          await page.locator('.sci-home-mobile-more > summary').click();
          assert.ok(await page.locator('.sci-home-copy').isVisible());
          await page.locator('.sci-home-mobile-more > summary').click();
        }
        assert.ok(await page.locator('.sci-track-cta').evaluateAll(es=>es.every(e=>getComputedStyle(e).backgroundImage==='none'&&getComputedStyle(e).boxShadow==='none')),'flat track buttons');
        assert.deepEqual(await page.locator('.sci-home-copy strong').allTextContents(),['ידע מדעי, תיכון הנדסי והתפתחויות טכנולוגיות','למידה בין-תחומית בגישת STEM, חקר מדעי, פתרון בעיות, התנסות מעשית ופיתוח תוצרים.','אוריינות מדעית וטכנולוגית']);
        const cards=await page.locator('.sci-track-card').evaluateAll(cards=>cards.map(c=>{const b=c.getBoundingClientRect(),cta=c.querySelector('.sci-track-cta').getBoundingClientRect();return {h:b.height,w:b.width,cta:cta.width,top:cta.top}}));
        assert.ok(cards.every(c=>c.cta>=Math.min(105,c.w-32)-2 && c.cta<c.w-10),'compact action buttons');
        if(width>=901){assert.ok(cards.every(c=>Math.abs(c.h-cards[0].h)<1),'equal card heights');assert.ok(cards.every(c=>Math.abs(c.top-cards[0].top)<1),'aligned action buttons');}
        assert.equal(await page.locator('.sci-home-core > li').count(),5);
        assert.deepEqual(await page.locator('.sci-home-core > li').allTextContents(),['חקר מדעי','תיכון הנדסי','אוריינות טכנולוגית','פתרון בעיות','למידה התנסותית']);
        assert.equal(await page.locator('.sci-track-card').count(),4);
        if(width>=901){
          const layout=await page.locator('.sci-home-tracks .sci-track-grid').evaluate(grid=>{const r=grid.getBoundingClientRect(),cards=[...grid.children].map(c=>c.getBoundingClientRect());return {width:r.width,center:(r.left+r.right)/2,viewport:innerWidth,cardWidths:cards.map(c=>c.width),rows:cards.map(c=>c.top)}});
          assert.ok(layout.width<=901,'desktop track row aligns with the 900px introduction');
          assert.ok(Math.abs(layout.cardWidths.reduce((a,b)=>a+b,0)+42-layout.width)<2,'14px gaps between four cards');
          assert.ok(Math.abs(layout.center-layout.viewport/2)<10,'desktop tracks are centered');
          assert.ok(layout.cardWidths.every(w=>Math.abs(w-layout.cardWidths[0])<1),'equal card widths');
          assert.ok(layout.rows.every(y=>Math.abs(y-layout.rows[0])<1),'four tracks stay on one row');
        }
        if(width>=901)assert.ok(await page.evaluate(()=>document.querySelector('.sci-home-intro').getBoundingClientRect().bottom<=document.querySelector('.sci-home-tracks').getBoundingClientRect().top));
        const courses=await page.evaluate(async()=>{const d=await SCIENCE_API.publicData();return d.items.filter(i=>['course','club'].includes(i.item_type)).map(i=>({track:'courses',age:i.parent_id,item:i.id}))});
        const routes=[{}, {track:'courses'},{track:'courses',age:'age-courses-middle'},...courses,
          ...['a-c','d-f'].map(age=>({track:'workshops',age})),
          ...['a-b','c-d','e-f'].map(age=>({track:'peak_days',age:'peak-grp-'+age})),
          ...peakIds.map(item=>({track:'peak_days',item})),{track:'camps'},
          ...['camp-space','camp-techno-kef'].map(item=>({track:'camps',item}))];
        for(const route of routes){
          await page.evaluate(r=>SCIENCE_UI.navigate(r),route);
          if(route.track==='workshops')await page.waitForFunction(()=>document.querySelector('.sci-ws-host')?.shadowRoot?.querySelector('.workshop-card'));
          else await page.waitForFunction(()=>!document.querySelector('#sciMainWrap .sci-loading'));
          const metrics=await page.evaluate(()=>{
            const bad=[...document.querySelectorAll('#sciMainWrap h1,#sciMainWrap h2,#sciMainWrap h3,.sci-header')].filter(e=>{
              const r=e.getBoundingClientRect();return e.getClientRects().length&&(r.left< -1||r.right>innerWidth+1);
            }).map(e=>e.className||e.tagName);
            return{width:document.documentElement.scrollWidth,bad,buttons:[...document.querySelectorAll('.sci-header-actions .sci-btn')].map(e=>e.getBoundingClientRect().height)};
          });
          assert.ok(metrics.width<=width+1,JSON.stringify(route)+': document overflow');
          const course=route.item&&route.track==='courses'?await page.evaluate(()=>{const detail=document.querySelector('.sci-program-detail');const label=detail?.querySelector('.sci-catalog-price');return {type:detail?.dataset.programType,price:label?.textContent||'',before:label?.nextElementSibling?.classList.contains('sci-program-syllabus'),size:label?parseFloat(getComputedStyle(label).fontSize):0}}):null;
          if(course?.type==='course'){
            assert.equal(course.price,route.age==='age-courses-primary'?'מחיר לכיתה / קבוצה: 12,000 ש"ח':'מחיר לכיתה / קבוצה: 12,700 ש"ח');
            assert.equal(course.before,true);
            assert.equal(course.size,12);
          }else if(course?.type==='club')assert.equal(course.price,'');
          assert.deepEqual(metrics.bad,[],JSON.stringify(route)+': clipped heading/navigation');
          if(touch)assert.ok(metrics.buttons.every(h=>h>=44),JSON.stringify(route)+': comfortable touch navigation');
        }
        await page.evaluate(()=>SCIENCE_UI.navigate({}));
        await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
        assert.ok(await page.$eval('.sci-track-card:last-child',e=>e.getBoundingClientRect().bottom<=innerHeight+1),'last home track must remain reachable, even on short screens');
        assert.ok(!/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:[, ]|$)/i.test(await page.locator('meta[name="viewport"]').getAttribute('content')),'browser zoom remains available');
        assert.deepEqual(page.errors,[]);
      }finally{await page.close()}
    });
  }

  for(const[name,width,height]of [['small phone',320,740],['landscape',844,390],['tablet',820,1100]]){
    test(`${name}: touch age tabs, gallery and a reachable close button after scrolling`,async()=>{
      const page=await openPage(width,height,true);
      try{
        await page.evaluate(()=>SCIENCE_UI.navigate({track:'courses'}));
        const target=await page.locator('.sci-tab:not(.is-active)').evaluate(e=>{
          const r=e.getBoundingClientRect(),s=getComputedStyle(e,'::after');
          return{x:r.x+r.width/2,y:r.y+r.height/2,h:r.height-Math.min(0,parseFloat(s.top)||0)-Math.min(0,parseFloat(s.bottom)||0)};
        });
        assert.ok(target.h>=44,'effective age-tab target is at least44px');
        await page.touchscreen.tap(target.x,target.y);
        await page.waitForFunction(()=>location.hash.includes('age-courses-middle')&&document.querySelector('.sci-tab.is-active')?.getAttribute('href')?.includes('age-courses-middle'));
        await page.evaluate(()=>SCIENCE_UI.navigate({track:'workshops',age:'a-c'}));
        // Workshop data and the shadow DOM mount asynchronously. Wait for either
        // the real ready state or an explicit load error before measuring controls.
        await page.waitForFunction(()=>document.querySelector('.sci-ws-host')?.shadowRoot?.querySelector('.detail-btn')||document.querySelector('#sciMainWrap .sci-error'));
        const loadError=await page.locator('#sciMainWrap .sci-error').allTextContents();
        assert.deepEqual(loadError,[],'workshop catalog must load successfully');
        assert.ok(await page.locator('.sci-ws-host .detail-btn').first().evaluate(e=>e.getBoundingClientRect().height>=44),'workshop touch target');
        await page.locator('.sci-ws-host .detail-btn').first().click();
        await page.waitForFunction(()=>document.querySelector('.sci-ws-host')?.shadowRoot?.querySelector('dialog.workshop-detail[open]'));
        const bounds=await page.$eval('.sci-ws-host',h=>{
          const d=h.shadowRoot.querySelector('dialog.workshop-detail[open]'),r=d.getBoundingClientRect(),c=d.querySelector('.dialog-close').getBoundingClientRect();
          return{l:r.left,r:r.right,t:r.top,b:r.bottom,closeW:c.width,closeH:c.height};
        });
        assert.ok(bounds.l>=8&&bounds.r<=width-8&&bounds.t>=8&&bounds.b<=height-8,'dialog has safe margins on every edge');
        assert.ok(bounds.closeW>=44&&bounds.closeH>=44,'touch close target');
        await page.$eval('.sci-ws-host',h=>h.shadowRoot.querySelector('dialog.workshop-detail .gallery-main img').click());
        await page.waitForFunction(()=>document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.lightbox[open]'));
        assert.ok(await page.$eval('.sci-ws-host',h=>{
          const img=h.shadowRoot.querySelector('dialog.lightbox[open] img'),r=img.getBoundingClientRect();
          return getComputedStyle(img).objectFit==='contain'&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1;
        }),'uncropped lightbox image fits');
        await page.keyboard.press('Escape');
        await page.$eval('.sci-ws-host',h=>{const s=h.shadowRoot.querySelector('dialog.workshop-detail .dialog-scroll');s.scrollTop=s.scrollHeight});
        await page.waitForFunction(()=>{
          const d=document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.workshop-detail[open]'),r=d.getBoundingClientRect(),c=d.querySelector('.dialog-close').getBoundingClientRect();
          return c.top>=r.top&&c.bottom<=r.bottom;
        });
        await page.locator('.sci-ws-host dialog.workshop-detail .dialog-close').click();
        await page.waitForFunction(()=>!document.querySelector('.sci-ws-host').shadowRoot.querySelector('dialog.workshop-detail').open);
        assert.deepEqual(page.errors,[]);
      }finally{await page.close()}
    });
  }

  test('desktop, tablet, mobile and landscape reflow on the same open route and dialog',async()=>{
    const page=await openPage(1440,900,true);
    try{
      await page.evaluate(()=>SCIENCE_UI.navigate({track:'peak_days',age:'peak-grp-c-d',item:'pk-cd-explorers'}));
      await page.locator('.sci-station-card').first().click();
      await page.locator('#sciDialog[open]').waitFor();
      for(const [width,height] of [[1440,900],[820,1100],[390,844],[320,568],[844,390],[1440,900]]){
        await page.setViewportSize({width,height});
        const result=await page.evaluate(()=>{
          const d=document.getElementById('sciDialog'),body=d.querySelector('.sci-dialog-body');
          body.scrollTop=body.scrollHeight;
          const r=d.getBoundingClientRect(),c=d.querySelector('.sci-dialog-close').getBoundingClientRect();
          return {dialog:r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1,
            close:c.width>=44&&c.height>=44&&c.top>=r.top-1&&c.bottom<=r.bottom+1,
            width:document.documentElement.scrollWidth,bodyWidth:body.scrollWidth,bodyClient:body.clientWidth};
        });
        assert.ok(result.dialog&&result.close, width+'x'+height+' dialog and close fit');
        assert.ok(result.width<=width+1&&result.bodyWidth<=result.bodyClient+1,'no horizontal overflow after resize');
      }
      await page.locator('#sciDialog .sci-dialog-close').click();
      assert.equal(await page.locator('#sciDialog[open]').count(),0);
      assert.ok((await page.locator('.sci-station-card').count())>0);
      assert.deepEqual(page.errors,[]);
    }finally{await page.close()}
  });

  test('mobile course syllabus keeps three readable columns with revised proportions',async()=>{
    const page=await openPage(320,740,true);
    try{
      await page.evaluate(()=>SCIENCE_UI.navigate({track:'courses',item:'course-3604'}));
      await page.locator('.sci-syllabus-details summary').click();
      const table=await page.$eval('.sci-syllabus-table',e=>{
        const width=e.getBoundingClientRect().width;
        return{width,ratios:[...e.querySelectorAll('thead th')].map(h=>h.getBoundingClientRect().width/width),font:parseFloat(getComputedStyle(e).fontSize)};
      });
      assert.ok(table.width>0&&table.width<=296);
      [.12,.30,.58].forEach((v,i)=>assert.ok(Math.abs(table.ratios[i]-v)<.025,'updated syllabus column'+i));
      assert.ok(table.font>=12);
      assert.deepEqual(page.errors,[]);
    }finally{await page.close()}
  });
});
