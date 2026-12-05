#!/usr/bin/env node
/* Checks the Biomimicry data files and writes assets/images/IMAGE-MAP.md.
   Run from the Biomimicry folder:  node tools/validate.mjs
   No dependencies. Exit code 1 when an error is found. */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['he', 'ar'];
const READY = process.argv.includes('--ready');
const MAX_SERIES = 12;
const ORG_IMG = 'images';

/* Staff-only content must never reach the public data files. */
const FORBIDDEN_KEYS = /^(application|applications|human_?application|inspiration|product|products|idea|ideas|invention|inventions|challenge_?for_?students|student_?challenge|domains|application_?domains|technology|notes|internal|staff|instructor|review_?notes)$/i;
/* Words that may reveal technological solutions to students (pedagogical check). */
const SOLUTION_WORDS = {
  he: ['המצא', 'ממציא', 'מוצר', 'יישום', 'יישומ', 'טכנולוג', 'רובוט', 'בהשראת', 'מהנדס', 'הנדסה', 'הנדסי', 'פטנט', 'תכננו', 'לתכנן', 'תכנון', 'פיתוח מוצר', 'ביומימיקרי'],
  ar: ['اختراع', 'مخترع', 'منتج', 'تطبيق', 'تقنية', 'تكنولوج', 'روبوت', 'مستوحى', 'مهندس', 'هندسة', 'براءة', 'صمّموا', 'صمموا', 'تصميم منتج', 'المحاكاة الحيوية']
};

const errors = [], warnings = [], pedagogy = [], words = [], info = [];
const err = m => errors.push(m), warn = m => warnings.push(m);

function load(name) {
  try { return JSON.parse(readFileSync(join(ROOT, 'data', `${name}.json`), 'utf8')); }
  catch (e) { err(`data/${name}.json: ${e.message}`); return null; }
}
const wordCount = s => String(s || '').replace(/[:：|]/g, ' ').split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
const text = (v, l) => (v && typeof v === 'object' ? (Array.isArray(v[l]) ? v[l].join(' ') : String(v[l] || '')).trim() : '');

const habitatsFile = load('habitats'), tagsFile = load('tags'), structure = load('structure'), uiFile = load('ui'), orgFile = load('organisms');
if (errors.length) finish();

const habitats = habitatsFile.habitats;
const habitatIds = new Set(habitats.map(h => h.id));
const tagIds = new Set();
for (const tg of tagsFile.tags) {
  if (tagIds.has(tg.id)) err(`tags.json: duplicate tag id "${tg.id}"`);
  tagIds.add(tg.id);
  for (const l of LANGS) if (!tg.name?.[l]) warn(`tags.json: tag "${tg.id}" has no ${l} name`);
}
for (const h of habitats) {
  for (const l of LANGS) if (!h.name?.[l]) err(`habitats.json: "${h.id}" has no ${l} name`);
  if (!existsSync(join(ROOT, 'images', `${h.id}.webp`))) err(`habitat card image missing: images/${h.id}.webp`);
}
const heKeys = Object.keys(uiFile.he), arKeys = Object.keys(uiFile.ar);
heKeys.filter(k => !(k in uiFile.ar)).forEach(k => err(`ui.json: key "${k}" missing in ar`));
arKeys.filter(k => !(k in uiFile.he)).forEach(k => err(`ui.json: key "${k}" missing in he`));

const zoneDefs = structure.zones, zoneKeys = new Set(zoneDefs.map(z => z.key));
const idKeys = new Set(structure.idCard.map(f => f.key));
const { min: WMIN, max: WMAX } = structure.wordRange;

function scanForbidden(obj, path) {
  if (!obj || typeof obj !== 'object') return;
  for (const [k, v] of Object.entries(obj)) {
    if (FORBIDDEN_KEYS.test(k)) err(`${path}.${k}: staff-only field – not allowed in public data`);
    scanForbidden(v, `${path}.${k}`);
  }
}
/* every student-facing string of a record, per language */
function studentTexts(o, l) {
  const out = [];
  const add = (where, v) => { const s = text(v, l); if (s) out.push([where, s]); };
  add('teaser', o.teaser);
  for (const [k, v] of Object.entries(o.zones || {})) add(`zones.${k}`, v);
  for (const [k, v] of Object.entries(o.idCard || {})) add(`idCard.${k}`, v);
  (o.steps || []).forEach((s, i) => { add(`steps[${i}].title`, s.title); add(`steps[${i}].text`, s.text); });
  (o.glossary || []).forEach((g, i) => { add(`glossary[${i}].term`, g.term); add(`glossary[${i}].def`, g.def); });
  (o.quiz || []).forEach((q, i) => { add(`quiz[${i}].q`, q.q); add(`quiz[${i}].explain`, q.explain); (q.options || []).forEach((op, j) => add(`quiz[${i}].options[${j}]`, op)); });
  return out;
}

function checkHebrewPunctuation(obj, path, he = false) {
  if (typeof obj === 'string') { if (he && obj.includes(';')) err(path + ': semicolon in Hebrew content'); return; }
  if (!obj || typeof obj !== 'object') return;
  for (const [k, v] of Object.entries(obj)) checkHebrewPunctuation(v, path + '.' + k, he || k === 'he');
}
for (const [name, obj] of Object.entries({ habitatsFile, tagsFile, structure, uiFile, orgFile })) checkHebrewPunctuation(obj, name);
const ids = new Map(), names = new Map(), images = new Map();
const isUrl = u => { try { return /^https?:$/.test(new URL(u).protocol); } catch { return false; } };
const orgs = orgFile.organisms || [];

orgs.forEach((o, i) => {
  const where = `organisms[${i}]${o.id ? ` (${o.id})` : ''}`;
  scanForbidden(o, where);
  for (const k of ['didYouKnow', 'think']) {
    const v = o.zones?.[k];
    if (!v && o.status !== 'verified' && !READY) continue;
    for (const l of LANGS) {
      const a = v?.[l];
      if (!Array.isArray(a) || a.length < 2 || a.some(x => typeof x !== 'string' || !x.trim() || /[\r\n]/.test(x)) || (k === 'think' && (a.length !== 3 || a.some(x => /^\s*[0-9٠-٩]+[.)]/u.test(x))))) err(`${where}: zones.${k} [${l}] must contain separate nonempty items${k === 'think' ? ' (exactly three, unnumbered)' : ''}`);
    }
    if (v?.he?.length !== v?.ar?.length) err(`${where}: zones.${k} bilingual item count mismatch`);
  }
  if (!o.id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(o.id)) err(`${where}: id must be lowercase English letters, digits and hyphens`);
  if (ids.has(o.id)) err(`${where}: duplicate id "${o.id}"`); else ids.set(o.id, i);
  if (!o.image || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(o.image)) err(`${where}: image must be the English name in lowercase with hyphens (e.g. "requiem-shark")`);
  else {
    const k = `${o.habitat}/${o.image}`;
    if (images.has(k)) err(`${where}: image "${o.image}" already used by ${images.get(k)}`); else images.set(k, o.id);
    const slug = String(o.names?.en || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-');
    if (slug && slug !== o.image) warn(`${where}: image "${o.image}" differs from English name slug "${slug}"`);
  }
  if (!habitatIds.has(o.habitat)) err(`${where}: unknown habitat "${o.habitat}"`);
  if (o.image && !existsSync(join(ROOT, ORG_IMG, o.habitat || '', `${o.image}.webp`)))
    err(`${where}: missing main image images/${o.habitat}/${o.image}.webp`);
  const strict = READY || o.status === 'verified';
  if (strict) {
    if (o.status !== 'verified') err(`${where}: not scientifically approved (status review)`);
    for (const k of ['he', 'ar', 'en', 'scientific']) if (!String(o.names?.[k] || '').trim()) err(`${where}: missing names.${k}`);
    for (const l of LANGS) {
      if (!text(o.teaser, l)) err(`${where}: missing teaser [${l}]`);
      for (const k of idKeys) if (!text(o.idCard?.[k], l)) err(`${where}: missing idCard.${k} [${l}]`);
      for (const k of zoneKeys) if (!text(o.zones?.[k], l)) err(`${where}: missing zones.${k} [${l}]`);
      for (const [i, step] of (o.steps || []).entries()) if (!text(step.title,l) || !text(step.text,l)) err(`${where}: incomplete step ${i+1} [${l}]`);
      for (const [i, g] of (o.glossary || []).entries()) if (!text(g.term,l) || !text(g.def,l)) err(`${where}: incomplete glossary ${i+1} [${l}]`);
      for (const [i, q] of (o.quiz || []).entries()) if (!text(q.q,l) || !text(q.explain,l) || !(q.options || []).every(op => text(op,l))) err(`${where}: incomplete quiz ${i+1} [${l}]`);
    }
    if ((o.steps || []).length < 3) err(`${where}: at least 3 mechanism steps required`);
    if ((o.glossary || []).length < 5) err(`${where}: at least 5 glossary entries required`);
    if ((o.quiz || []).length < 3) err(`${where}: at least 3 quiz questions required`);
    if (!(o.sources || []).length || !(o.sources || []).every(s => s.title && isUrl(s.url))) err(`${where}: at least one valid titled scientific source required`);
  }
  if (!['review', 'verified'].includes(o.status)) err(`${where}: status must be "review" or "verified"`);
  if (!o.names?.he) err(`${where}: names.he is required`);
  for (const key of ['he', 'ar', 'en', 'scientific']) {
    const n = String(o.names?.[key] || '').trim().toLowerCase();
    if (!n) { if (key !== 'ar') warn(`${where}: names.${key} is empty`); continue; }
    const k = `${key}:${n}`;
    if (names.has(k)) err(`${where}: name "${o.names[key]}" (${key}) duplicates ${names.get(k)}`); else names.set(k, o.id);
  }
  (o.tags || []).forEach(tg => { if (!tagIds.has(tg)) err(`${where}: unknown tag "${tg}" (add it to tags.json)`); });
  Object.keys(o.zones || {}).forEach(k => { if (!zoneKeys.has(k)) err(`${where}: zones.${k} is not a discovery zone in structure.json`); });
  Object.keys(o.idCard || {}).forEach(k => { if (!idKeys.has(k)) warn(`${where}: idCard.${k} is not defined in structure.json and will not show`); });
  (o.quiz || []).forEach((q, j) => {
    if (!Array.isArray(q.options) || q.options.length < 2) err(`${where}: quiz[${j}] needs at least 2 options`);
    else if (!Number.isInteger(q.answer) || !q.options[q.answer]) err(`${where}: quiz[${j}].answer must point to an option (0 = first)`);
  });
  (o.sources || []).forEach((s, j) => { if (s.url && !isUrl(s.url)) err(`${where}: sources[${j}].url is not a valid http(s) URL`); });
  (o.media?.videos || []).forEach((v, j) => {
    if (v.type === 'youtube' && !/^[\w-]{6,20}$/.test(v.id || '')) err(`${where}: videos[${j}] needs a YouTube video id`);
    else if (v.type === 'file' && !existsSync(join(ROOT, v.src || '-'))) err(`${where}: videos[${j}] file not found: ${v.src}`);
    else if (!['youtube', 'file'].includes(v.type)) err(`${where}: videos[${j}].type must be "youtube" or "file"`);
  });

  for (const l of LANGS) {
    /* word counts: 450–550 per language, zone targets as guidance */
    const counts = zoneDefs.map(z => [z, wordCount(text(o.zones?.[z.key], l))]);
    const total = counts.reduce((a, [, n]) => a + n, 0);
    const missing = counts.filter(([, n]) => !n).map(([z]) => z.label.he);
    if (strict && (total < WMIN || total > WMAX || missing.length)) err(`${where}: [${l}] ${total} words, expected ${WMIN}–${WMAX} and all zones`);
    if (total) {
      const off = counts.filter(([z, n]) => n && Math.abs(n - z.words) > Math.max(8, z.words * 0.3)).map(([z, n]) => `${z.label.he} ${n}/${z.words}`);
      const line = `${o.id} [${l}]: ${total} words${total < WMIN || total > WMAX ? ` – outside ${WMIN}–${WMAX}` : ''}${missing.length ? ` · empty: ${missing.join(', ')}` : ''}${off.length ? ` · far from target: ${off.join(', ')}` : ''}`;
      (total < WMIN || total > WMAX || missing.length ? warnings : words).push(line);
    } else if (l === 'he') warn(`${where}: no discovery-zone content yet`);
    else if (o.names?.ar) info.push(`${o.id}: Arabic name exists but no Arabic zone text – Arabic page will show the header only`);
    /* pedagogy: no technological solutions in student-facing text */
    for (const [path, s] of studentTexts(o, l)) {
      const hits = SOLUTION_WORDS[l].filter(w => s.includes(w));
      if (hits.length) pedagogy.push(`${o.id} ${path} [${l}]: "${hits.join('", "')}" – check that no solution or product is revealed`);
    }
  }
  if (!o.names?.ar) info.push(`${o.id}: no Arabic name – hidden in the Arabic interface`);
});



/* ---------- image map ---------- */
const has = p => existsSync(join(ROOT, p));
const series = prefix => { let n = 0; while (n < MAX_SERIES && has(`${prefix}-${n + 1}.webp`)) n++; return n; };
const mark = ok => (ok ? '✅' : '⬜');
let md = `# מפת תמונות – אתר ביומימיקרי

> הקובץ נוצר אוטומטית על ידי \`node tools/validate.mjs\`. אין לערוך אותו ידנית.
> הנחיות לשמות, מידות ופורמטים: [README.md](README.md)

✅ קיים · ⬜ חסר (האתר מציג רכיב זמני מעוצב או מסתיר את הרכיב)

## תמונות בתי הגידול

| בית גידול | כרטיס בעמוד הבית | רקע פנורמי לעמוד בית הגידול |
|---|---|---|
`;
for (const h of habitats) md += `| ${h.name.he} | ${mark(has(`images/${h.id}.webp`))} \`images/${h.id}.webp\` | ${mark(has(`assets/images/habitats/${h.id}-bg.webp`))} \`assets/images/habitats/${h.id}-bg.webp\` |\n`;
md += `\nכל עוד אין רקע פנורמי, עמוד בית הגידול משתמש בתמונת הכרטיס.\n`;
for (const h of habitats) {
  const list = orgs.filter(o => o.habitat === h.id);
  md += `\n## ${h.name.he} – \`${ORG_IMG}/${h.id}/\`\n\n`;
  if (!list.length) { md += `טרם הוזנו אורגניזמים.\n`; continue; }
  md += `| אורגניזם | תמונה ראשית | תקריבים לזום \`-zoom-N\` | איורי שלבים \`-step-N\` |\n|---|---|---|---|\n`;
  for (const o of list) {
    const base = `${ORG_IMG}/${o.habitat}/${o.image}`;
    const steps = (o.steps || []).length;
    const stepFiles = Array.from({ length: steps }, (_, k) => has(`${base}-step-${k + 1}.webp`)).filter(Boolean).length;
    md += `| ${o.names.he} (\`${o.id}\`) | ${mark(has(`${base}.webp`))} \`${o.image}.webp\` | ${series(`${base}-zoom`)} | ${steps ? `${stepFiles}/${steps}` : '–'} |\n`;
  }
}
if (!errors.length && !READY) writeFileSync(join(ROOT, 'assets', 'images', 'IMAGE-MAP.md'), md);

finish();

function finish() {
  const print = (title, list) => { if (list.length) { console.log(`\n${title} (${list.length})`); list.forEach(m => console.log('  - ' + m)); } };
  print('ERRORS', errors);
  print('WARNINGS', warnings);
  print('PEDAGOGY – possible solution reveal', pedagogy);
  print('WORD COUNT', words);
  print('TRANSLATION', info);
  console.log(`\n${errors.length ? '✗' : '✓'} ${orgs?.length ?? 0} organisms checked · ${errors.length} errors · ${warnings.length} warnings · ${pedagogy.length} pedagogy flags`);
  if (!errors.length && !READY) console.log('  assets/images/IMAGE-MAP.md updated');
  process.exit(errors.length ? 1 : 0);
}
