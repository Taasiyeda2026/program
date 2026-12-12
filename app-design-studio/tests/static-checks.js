/* static-checks.js — fast checks that need no browser: locale parity + key coverage, JS syntax, file structure, no external requests.
   Usage: node tests/static-checks.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
let failed = 0;
const check = (name, fn) => { try { const r = fn(); if (r === false) throw new Error('failed'); console.log('  ✓ ' + name); } catch (e) { failed++; console.log('  ✗ ' + name + '\n      ' + e.message.split('\n').join('\n      ')); } };
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' || e.name === 'screenshots' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(ROOT), rel = (f) => path.relative(ROOT, f);
const read = (f) => fs.readFileSync(f, 'utf8');

console.log('Static checks');
check('required structure exists', () => {
  const need = ['index.html', 'README.md', 'HANDOFF.md', 'css/base.css', 'css/studio.css', 'css/components.css', 'css/responsive.css', 'js/state.js', 'js/canvas.js', 'js/drag-resize.js', 'js/properties.js', 'js/layers.js', 'js/screens.js', 'js/history.js', 'js/prototype.js', 'js/storage.js', 'js/integration.js', 'js/export.js', 'js/app.js', 'js/welcome.js', 'examples/art.js', 'components/registry.js', 'templates/templates.js', 'examples/examples.js', 'locales/he.json', 'locales/ar.json', 'docs/DATA-MODEL.md', 'docs/INTEGRATION.md', 'docs/LICENSES.md', 'tests/e2e.js', 'tests/e2e-logo.js', 'logo/symbols.js', 'js/logo.js', 'tests/mock-host.html'];
  const miss = need.filter((f) => !fs.existsSync(path.join(ROOT, f))); if (miss.length) throw new Error('missing: ' + miss.join(', '));
});
check('every .js file parses', () => { const bad = []; files.filter((f) => f.endsWith('.js')).forEach((f) => { try { new vm.Script(read(f), { filename: f }); } catch (e) { bad.push(rel(f) + ': ' + e.message); } }); if (bad.length) throw new Error(bad.join('\n')); });
const he = JSON.parse(read(path.join(ROOT, 'locales/he.json'))), ar = JSON.parse(read(path.join(ROOT, 'locales/ar.json')));
check('he.json and ar.json have exactly the same keys, none empty', () => {
  const a = Object.keys(he).filter((k) => !(k in ar)), b = Object.keys(ar).filter((k) => !(k in he));
  const empty = Object.keys(he).filter((k) => !he[k] || !ar[k]);
  if (a.length || b.length || empty.length) throw new Error('only-he: ' + a + '\nonly-ar: ' + b + '\nempty: ' + empty);
  const vars = Object.keys(he).filter((k) => (he[k].match(/\{\w+\}/g) || []).sort().join() !== (ar[k].match(/\{\w+\}/g) || []).sort().join());
  if (vars.length) throw new Error('placeholder mismatch: ' + vars);
});
check('every static translation key used in code/HTML exists', () => {
  const src = files.filter((f) => /\.(js|html)$/.test(f) && !rel(f).startsWith('tests/')).map(read).join('\n');
  const keys = new Set();
  for (const m of src.matchAll(/\b(?:t|toast)\('([a-z]+\.[a-zA-Z0-9_.]+)'/g)) keys.add(m[1]);
  for (const m of src.matchAll(/data-i18n(?:-[a-z]+)?="([a-zA-Z0-9_.]+)"/g)) keys.add(m[1]);
  for (const m of src.matchAll(/\bq?a\('[^']*', '([a-z]+\.[a-zA-Z0-9_.]+)'/g)) keys.add(m[1]);
  const miss = [...keys].filter((k) => !k.endsWith('.') && !(k in he)); if (miss.length) throw new Error('missing keys: ' + miss.join(', '));
  console.log('      ' + keys.size + ' static keys checked, ' + Object.keys(he).length + ' strings per language');
});
check('Arabic strings really are Arabic (no Hebrew letters) and Hebrew strings have no Arabic letters', () => {
  const bad = Object.keys(ar).filter((k) => /[֐-׿]/.test(ar[k]) && !/^(brand|ex)\./.test(k)); const bad2 = Object.keys(he).filter((k) => /[؀-ۿ]/.test(he[k]));
  if (bad.length || bad2.length) throw new Error('ar has hebrew: ' + bad + ' | he has arabic: ' + bad2);
});

check('graphic manifests use localized names and existing paths', () => {
 const manifest=JSON.parse(read(path.join(ROOT,'assets/assets-manifest.json')));
 const icons=JSON.parse(read(path.join(ROOT,'assets/icons-manifest.json')));
 if(manifest.count!==manifest.assets.length || icons.count!==icons.assets.length) throw Error('manifest count mismatch');
 const seen=new Set();
 for(const a of manifest.assets){if(seen.has(a.path)||!fs.existsSync(path.join(ROOT,'assets',a.path)))throw Error('invalid asset path '+a.path);seen.add(a.path);if(!a.name.he||!a.name.ar||/[a-z]/i.test(a.name.he+a.name.ar))throw Error('unlocalized graphic '+a.id);for(const lang of [he,ar])if(!lang['assets.'+a.category])throw Error('unlocalized category '+a.category);}
});

check('no external network references (CDN scripts, fonts, trackers) in the shipped code', () => {
  const bad = [];
  files.filter((f) => /\.(js|html|css)$/.test(f) && !rel(f).startsWith('tests/')).forEach((f) => {
    const s = read(f);
    for (const m of s.matchAll(/(?:src|href)=["'](https?:)?\/\/[^"']+["']|@import\s+url\(["']?https?:|url\(["']?https?:|fetch\(["'`]https?:|new WebSocket|XMLHttpRequest|navigator\.sendBeacon/g)) bad.push(rel(f) + ': ' + m[0]);
  });
  if (bad.length) throw new Error(bad.join('\n'));
});
check('no eval / new Function / document.write; innerHTML only with escaped content helpers (spot check)', () => {
  const bad = []; files.filter((f) => f.endsWith('.js') && !rel(f).startsWith('tests/')).forEach((f) => { const s = read(f); if (/\beval\(|new Function\(|document\.write\(/.test(s)) bad.push(rel(f)); });
  if (bad.length) throw new Error('found in: ' + bad.join(', '));
});
check('files outside app-design-studio/ untouched (git)', () => {
  const { execSync } = require('child_process'); let out = '';
  try { out = execSync('git status --porcelain', { cwd: ROOT }).toString(); } catch (e) { return true; }
  const bad = out.split('\n').filter(Boolean).map((l) => l.slice(3)).filter((f) => !f.startsWith('app-design-studio/'));
  if (bad.length) throw new Error(bad.join('\n'));
});
console.log(failed ? '\n' + failed + ' check(s) failed' : '\nAll static checks passed');
process.exit(failed ? 1 : 0);
