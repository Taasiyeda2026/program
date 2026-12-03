#!/usr/bin/env node
/* Checks the Biomimicry data files and writes images/IMAGE-MAP.md.
   Run from the Biomimicry folder:  node tools/validate.mjs
   No dependencies. Exit code 1 when an error is found. */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['he', 'ar'];
const STAGES = [1, 2];
const PER_HABITAT = 20;
const PER_STAGE = 10;
const MAX_SERIES = 12;
/* Content that must never reach the public data files. */
const FORBIDDEN_KEYS = /^(application|applications|human_?application|inspiration|product|products|idea|ideas|challenge|student_?challenge|domains|application_?domains|notes|internal|staff|review_?notes)$/i;

const errors = [], warnings = [], info = [];
const err = m => errors.push(m), warn = m => warnings.push(m);

function load(name) {
  try { return JSON.parse(readFileSync(join(ROOT, 'data', `${name}.json`), 'utf8')); }
  catch (e) { err(`data/${name}.json: ${e.message}`); return null; }
}

const habitatsFile = load('habitats'), tagsFile = load('tags'), sectionsFile = load('sections'), uiFile = load('ui'), orgFile = load('organisms');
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

/* UI strings: same keys in both languages */
const heKeys = Object.keys(uiFile.he), arKeys = Object.keys(uiFile.ar);
heKeys.filter(k => !(k in uiFile.ar)).forEach(k => err(`ui.json: key "${k}" missing in ar`));
arKeys.filter(k => !(k in uiFile.he)).forEach(k => err(`ui.json: key "${k}" missing in he`));

function scanForbidden(obj, path) {
  if (!obj || typeof obj !== 'object') return;
  for (const [k, v] of Object.entries(obj)) {
    if (FORBIDDEN_KEYS.test(k)) err(`${path}.${k}: this field is staff-only / not allowed in public data`);
    scanForbidden(v, `${path}.${k}`);
  }
}

const sectionKeys = new Set(sectionsFile.organism.map(s => s.key));
const mechKeys = new Set(sectionsFile.mechanism.map(s => s.key));
const ids = new Map(), names = new Map();
const isUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol); } catch { return false; } };

const orgs = orgFile.organisms || [];
orgs.forEach((o, i) => {
  const where = `organisms[${i}]${o.id ? ` (${o.id})` : ''}`;
  scanForbidden(o, where);
  if (!o.id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(o.id)) err(`${where}: id must be lowercase English letters, digits and hyphens`);
  if (ids.has(o.id)) err(`${where}: duplicate id "${o.id}" (also at index ${ids.get(o.id)})`); else ids.set(o.id, i);
  if (!habitatIds.has(o.habitat)) err(`${where}: unknown habitat "${o.habitat}"`);
  if (!STAGES.includes(o.stage)) err(`${where}: stage must be 1 or 2`);
  if (!['review', 'verified'].includes(o.status)) err(`${where}: status must be "review" or "verified"`);
  if (!o.names?.he) err(`${where}: names.he is required`);
  if (!o.names?.scientific) warn(`${where}: names.scientific is empty`);
  for (const key of ['he', 'ar', 'en', 'scientific']) {
    const n = (o.names?.[key] || '').trim().toLowerCase();
    if (!n) continue;
    const k = `${key}:${n}`;
    if (names.has(k)) err(`${where}: name "${o.names[key]}" (${key}) duplicates ${names.get(k)}`); else names.set(k, o.id);
  }
  (o.tags || []).forEach(tg => { if (!tagIds.has(tg)) err(`${where}: unknown tag "${tg}" (add it to tags.json)`); });
  if (new Set(o.tags).size !== (o.tags || []).length) warn(`${where}: repeated tag`);
  Object.keys(o.sections || {}).forEach(k => { if (!sectionKeys.has(k)) warn(`${where}: section "${k}" is not defined in sections.json and will not show`); });
  (o.mechanisms || []).forEach((m, j) => Object.keys(m).forEach(k => {
    if (!mechKeys.has(k)) warn(`${where}: mechanisms[${j}].${k} is not defined in sections.json and will not show`);
  }));
  (o.sources || []).forEach((s, j) => { if (s.url && !isUrl(s.url)) err(`${where}: sources[${j}].url is not a valid http(s) URL`); });
  (o.media?.videos || []).forEach((v, j) => {
    if (v.type === 'youtube' && !/^[\w-]{6,20}$/.test(v.id || '')) err(`${where}: videos[${j}] needs a YouTube video id`);
    else if (v.type === 'file' && !existsSync(join(ROOT, v.src || '-'))) err(`${where}: videos[${j}] file not found: ${v.src}`);
    else if (!['youtube', 'file'].includes(v.type)) err(`${where}: videos[${j}].type must be "youtube" or "file"`);
  });

  /* translation completeness (Arabic sections without text are hidden on the site) */
  const missing = [];
  if (!o.names?.ar) missing.push('names.ar (organism hidden in Arabic)');
  for (const [k, v] of Object.entries(o.sections || {})) if (v?.he && !v?.ar) missing.push(`sections.${k}`);
  (o.mechanisms || []).forEach((m, j) => { for (const [k, v] of Object.entries(m)) if (v?.he && !v?.ar) missing.push(`mechanisms[${j}].${k}`); });
  if (missing.length) info.push(`${o.id}: Arabic missing – ${missing.join(', ')}`);
});

/* capacity per habitat / stage */
for (const h of habitats) {
  const list = orgs.filter(o => o.habitat === h.id);
  if (list.length > PER_HABITAT) warn(`habitat "${h.id}" has ${list.length} organisms (planned: ${PER_HABITAT})`);
  for (const s of STAGES) {
    const n = list.filter(o => o.stage === s).length;
    if (n > PER_STAGE) warn(`habitat "${h.id}" stage ${s} has ${n} organisms (planned: ${PER_STAGE})`);
  }
}

/* ---------- image map ---------- */
const has = p => existsSync(join(ROOT, p));
const series = prefix => { let n = 0; while (n < MAX_SERIES && has(`${prefix}-${n + 1}.webp`)) n++; return n; };
const mark = ok => (ok ? '✅' : '⬜');
let md = `# מפת תמונות – אתר ביומימיקרי

> קובץ זה נוצר אוטומטית על ידי \`node tools/validate.mjs\`. אין לערוך אותו ידנית.
> הנחיות מלאות לשמות, מידות ופורמטים: [images/README.md](README.md)

✅ קיים · ⬜ חסר (האתר מציג רכיב זמני מעוצב)

## תמונות בתי הגידול

| בית גידול | כרטיס בעמוד הבית (קיים) | רקע פנורמי לעמוד בית הגידול |
|---|---|---|
`;
for (const h of habitats) {
  md += `| ${h.name.he} | ${mark(has(`images/${h.id}.webp`))} \`images/${h.id}.webp\` | ${mark(has(`images/habitats/${h.id}-bg.webp`))} \`images/habitats/${h.id}-bg.webp\` |\n`;
}
md += `\nכל עוד אין רקע פנורמי, עמוד בית הגידול משתמש בתמונת הכרטיס.\n`;

for (const h of habitats) {
  const list = orgs.filter(o => o.habitat === h.id);
  md += `\n## ${h.name.he} – \`images/organisms/${h.id}/\`\n\n`;
  if (!list.length) { md += `טרם הוזנו אורגניזמים.\n`; continue; }
  md += `| אורגניזם | תיקייה | תמונה ראשית \`main.webp\` | גלריה \`gallery-N.webp\` | תקריבי מנגנון \`mechanism-M-photo-N.webp\` | איורי המחשה \`mechanism-M-diagram-N.webp\` |\n|---|---|---|---|---|---|\n`;
  for (const o of list) {
    const dir = `images/organisms/${o.habitat}/${o.id}`;
    const m = (o.mechanisms || []).length || 1;
    const photos = [], diagrams = [];
    for (let k = 1; k <= m; k++) { photos.push(`M${k}: ${series(`${dir}/mechanism-${k}-photo`)}`); diagrams.push(`M${k}: ${series(`${dir}/mechanism-${k}-diagram`)}`); }
    md += `| ${o.names.he} (\`${o.id}\`) | \`${dir}/\` | ${mark(has(`${dir}/main.webp`))} | ${series(`${dir}/gallery`)} | ${photos.join(' · ')} | ${diagrams.join(' · ')} |\n`;
  }
}
writeFileSync(join(ROOT, 'images', 'IMAGE-MAP.md'), md);

finish();

function finish() {
  const print = (title, list) => { if (list.length) { console.log(`\n${title} (${list.length})`); list.forEach(m => console.log('  - ' + m)); } };
  print('ERRORS', errors);
  print('WARNINGS', warnings);
  print('TRANSLATION', info);
  console.log(`\n${errors.length ? '✗' : '✓'} ${orgs?.length ?? 0} organisms checked · ${errors.length} errors · ${warnings.length} warnings`);
  if (!errors.length) console.log('  images/IMAGE-MAP.md updated');
  process.exit(errors.length ? 1 : 0);
}
