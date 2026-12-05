import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const src = join(dirname(fileURLToPath(import.meta.url)), '..');
const temp = mkdtempSync(join(tmpdir(), 'biomimicry-import-'));
const root = join(temp, 'Biomimicry');
const file = join(root, 'data', 'organisms.json');
const csv = join(temp, 'import.csv');
const run = (script, args = []) => spawnSync(process.execPath, [join(root,'tools',script), ...args], { encoding:'utf8' });
const quote = x => '"' + String(x ?? '').replaceAll('"','""') + '"';
function fixture(rows) { writeFileSync(csv, rows.map(r => r.map(quote).join(',')).join('\n'), 'utf8'); }
function expectStatus(r, status) { assert.equal(r.status,status,(r.stdout || '') + '\n' + (r.stderr || '')); }
try {
  cpSync(src, root, {recursive:true});
  const before = readFileSync(file,'utf8');
  const initial = JSON.parse(before);
  const o = initial.organisms.find(x=>x.id==='shark');
  assert.ok(o);
  const header = ['מזהה','שם בעברית','נעים להכיר','נעים להכיר (ערבית)','שם קובץ תמונה','יישום אנושי – פנימי למדריכים'];
  fixture([header,[o.id,o.names.he,'בדיקת עדכון נקודתית','','','DO_NOT_EXPORT']]);
  expectStatus(run('import-sheet.mjs',['--file',csv]),0);
  assert.equal(readFileSync(file,'utf8'),before);
  expectStatus(run('import-sheet.mjs',['--file',csv,'--write']),0);
  const after = JSON.parse(readFileSync(file,'utf8'));
  const actual = after.organisms.find(x=>x.id===o.id);
  assert.equal(after.organisms.length,initial.organisms.length);
  assert.equal(actual.zones.meet.he,'בדיקת עדכון נקודתית');
  assert.equal(actual.zones.meet.ar,o.zones.meet.ar);
  assert.deepEqual(actual.zones.science,o.zones.science);
  assert.deepEqual(actual.glossary,o.glossary);
  assert.equal(actual.image,o.image);
  assert.ok(!JSON.stringify(after).includes('DO_NOT_EXPORT'));
  const stable = readFileSync(file,'utf8');
  for (const rows of [
    [header,['unknown-id',o.names.he,'change','','','']],
    [header,[o.id,o.names.he,'change','','',''],[o.id,o.names.he,'again','','','']],
    [['שם בעברית'],[o.names.he]],
    [['מזהה','שם בעברית','סטטוס בקרה'],[o.id,o.names.he,'לא מאושר']],
    [['מזהה','שם בעברית','מילון החוקר'],[o.id,o.names.he,'מונח | הסבר']],
    [['מזהה','שם בעברית','שם קובץ תמונה'],[o.id,o.names.he,'missing-file.webp']]
  ]) {
    fixture(rows);
    expectStatus(run('import-sheet.mjs',['--file',csv,'--write']),1);
    assert.equal(readFileSync(file,'utf8'),stable);
  }
  // Legacy stage metadata is optional and must not constrain the independent database.
  const noStages = JSON.parse(readFileSync(file,'utf8'));
  noStages.organisms.forEach(record => delete record.stage);
  writeFileSync(file, JSON.stringify(noStages, null, 2));
  expectStatus(run('validate.mjs'),0);
  fixture([header,[o.id,o.names.he,'בדיקה ללא שלב','','','']]);
  expectStatus(run('import-sheet.mjs',['--file',csv,'--write']),0);
  assert.ok(!('stage' in JSON.parse(readFileSync(file,'utf8')).organisms.find(x=>x.id===o.id)));
  const ready = run('validate.mjs',['--ready']);
  expectStatus(ready,1);
  assert.match(ready.stdout,/not scientifically approved/);
  console.log('PASS: dry run, bilingual preservation, staff isolation, permanent IDs, malformed imports, rollback, readiness gate');
} finally { rmSync(temp,{recursive:true,force:true}); }
