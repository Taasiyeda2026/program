/** Brand integrity checks; no API calls, submissions, or mutations. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const css=fs.readFileSync(path.join(root,'stem/assets/science-brand.css'),'utf8');
const tokens=new Map([...css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(m=>[m[1],m[2].trim()]));
function value(name){
  const v=tokens.get(name);
  assert.ok(v,`Missing brand token ${name}`);
  return /^var\(/.test(v)?value(v.match(/var\((--[\w-]+)/)[1]):v;
}
function luminance(hex){
  return hex.slice(1).match(/../g).slice(0,3).map(n=>{
    const v=parseInt(n,16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
  }).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
}
function contrast(a,b){
  const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}

test('brand samples match the original logo and the logo artwork is unchanged',()=>{
  const logo=fs.readFileSync(path.join(root,'pictures/logo.png'));
  assert.equal(createHash('sha256').update(logo).digest('hex'),'56c4acf6b79f55fac8614726c021808f48f9c404a4284decb012233759bf2249');
  for(const [name,color] of Object.entries({navy:'#08172a',magenta:'#fc1781',orange:'#fcae3e',cyan:'#afecfb',mint:'#4cddc1',yellow:'#fdf58d'}))
    assert.equal(value('--sci-logo-'+name).toLowerCase(),color);
});

test('all public catalog entrypoints load the same central palette before their styles',()=>{
  for(const entry of ['stem/index.html','stem/yael/index.html','stem/esraa/index.html']){
    const html=fs.readFileSync(path.join(root,entry),'utf8');
    assert.equal((html.match(/science-brand\.css/g)||[]).length,1,entry);
    assert.ok(html.indexOf('science-brand.css')<html.indexOf('science.css'),entry);
    assert.match(html,/science-brand\.css\?v=\d+/);
    assert.match(html,/science-print\.css\?v=\d+/);
  }
});

test('normal text, accessible accents and focus have sufficient neutral-surface contrast',()=>{
  for(const name of ['navy','magenta','orange','cyan','mint','yellow-ink','ink','body-ink','muted','subtle','error'])
    for(const surface of ['paper','surface'])
      assert.ok(contrast(value('--sci-'+name),value('--sci-'+surface))>=4.5,`${name} on ${surface}`);
  assert.ok(contrast(value('--sci-focus'),value('--sci-surface'))>=3);
});

test('screen, embedded workshops and PDF use shared brand colors without legacy teal tokens',()=>{
  for(const file of ['science.css','track-cards.css','science-workshops.css','science-print.css']){
    const text=fs.readFileSync(path.join(root,'stem/assets',file),'utf8');
    assert.match(text,/var\(--sci-/,file);
    assert.doesNotMatch(text,/#(?:0f9d8a|0f8f9c|1494a8|e6f7f8)\b/i,file);
  }
});
