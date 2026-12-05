#!/usr/bin/env node
/* Optional local CSV → data/organisms.json
   Usage (from the Biomimicry folder):
     node tools/import-sheet.mjs --file export.csv   preview a private CSV export of the source CSV
     node tools/import-sheet.mjs --file export.csv   read a CSV downloaded from the sheet (keep it OUTSIDE the repo)
     add --write to save; without it nothing is changed (dry run).
   Only the columns named in tools/sheet-mapping.json are read. Everything else stays in the sheet.
   The raw sheet is never written to disk. */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const WRITE = args.includes('--write');
const ALLOW_NEW = args.includes('--allow-new');
const ALLOW_REMOVE = args.includes('--allow-content-removal');
const fileArgs = args.flatMap((a, i) => (a === '--file' ? [args[i + 1]] : []));
const map = JSON.parse(readFileSync(join(ROOT, 'tools', 'sheet-mapping.json'), 'utf8'));
const tagsFile = JSON.parse(readFileSync(join(ROOT, 'data', 'tags.json'), 'utf8'));
const orgPath = join(ROOT, 'data', 'organisms.json');
const current = JSON.parse(readFileSync(orgPath, 'utf8'));

const problems = [], notes = [];

/* ---------- CSV (RFC 4180) ---------- */
function parseCSV(src) {
  const rows = []; let row = [], cell = '', q = false;
  src = src.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ''));
}

async function readSources() {
  if (!fileArgs.length || fileArgs.some(f => !f || f.startsWith('--'))) {
    console.error('Export the private source spreadsheet as CSV and pass --file <path>. Never make the workbook public.');
    process.exit(1);
  }
  return fileArgs.map(f => ({ name: f, csv: readFileSync(f, 'utf8') }));
}

/* ---------- cell formats ---------- */
const clean = s => String(s ?? '').replace(/\r/g, '').trim();
const lines = s => clean(s).split('\n').map(x => x.trim()).filter(Boolean);
const slug = s => clean(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-');

/* "כותרת | הסבר" per line */
function pairs(s, label, id) {
  return lines(s).map(l => {
    const at = l.indexOf('|');
    const p = at < 0 ? [] : [l.slice(0, at).trim(), l.slice(at + 1).trim()];
    if (!p[0] || !p[1]) problems.push(`${id}: malformed ${label} line – expected title | explanation`);
    return p;
  }).filter(p => p[0] && p[1]);
}
/* quiz: blocks separated by an empty line; first line = question, options on the next lines,
   the correct one starts with *, optional last line "הסבר: …" / "شرح: …" */
function quizBlocks(s) {
  return clean(s).split(/\n\s*\n/).map(b => b.split('\n').map(x => x.trim()).filter(Boolean)).filter(b => b.length >= 3).map(b => {
    const [q, ...rest] = b;
    const exp = rest.findIndex(x => /^(הסבר|شرح|explain)\s*[:：]/i.test(x));
    const explain = exp >= 0 ? rest.splice(exp, 1)[0].replace(/^[^:：]+[:：]\s*/, '') : '';
    const answer = rest.findIndex(x => x.startsWith('*'));
    return { q, options: rest.map(x => x.replace(/^\*\s*/, '').replace(/^[א-תء-ي]\s*[.)]\s*/, '')), answer, explain };
  });
}
function youtubeId(u) {
  const m = String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{6,20})/);
  return m ? m[1] : null;
}
const both = (he, ar) => { const o = {}; if (he) o.he = he; if (ar) o.ar = ar; return o; };

function zip(heList, arList, build, label, id) {
  if (arList.length !== heList.length) problems.push(`${id}: ${label} – ${heList.length} items in Hebrew but ${arList.length} in Arabic; update both languages together`);
  const ar = arList.length === heList.length ? arList : [];
  return heList.map((h, i) => build(h, ar[i]));
}

/* ---------- rows → records ---------- */
function headerIndex(header) {
  const idx = {};
  const norm = h => clean(h).replace(/\s+/g, ' ');
  const hs = header.map(norm);
  for (const [field, names] of Object.entries(map.columns)) {
    const at = names.map(norm).map(n => hs.indexOf(n)).find(i => i >= 0);
    if (at !== undefined) idx[field] = at;
  }
  const used = new Set(Object.values(idx));
  const ignored = hs.filter((h, i) => h && !used.has(i));
  return { idx, ignored };
}

const tagByName = new Map(tagsFile.tags.flatMap(t => [[t.id, t.id], [t.name.he, t.id], [t.name.ar, t.id]]));

function toRecord(row, idx) {
  const get = f => (idx[f] === undefined ? '' : clean(row[idx[f]]));
  const he = get('names.he');
  if (!he) { problems.push('Row without Hebrew name – skipped'); return null; }
  const id = get('id');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) { problems.push(`${he}: missing or invalid permanent id`); return null; }
  const habitat = map.values.habitat[get('habitat')];
  if (get('habitat') && !habitat) problems.push(`${id}: unknown habitat "${get('habitat')}"`);
  const rawStatus = get('status');
  const status = map.values.approved.includes(rawStatus) ? 'verified' : rawStatus === 'review' ? 'review' : undefined;
  if (rawStatus && !status) problems.push(`${id}: invalid status "${rawStatus}"; use review or verified`);

  const tags = [];
  for (const t of get('tags').split(/[,،;\n]/).map(x => x.trim()).filter(Boolean)) {
    const tid = tagByName.get(t);
    if (tid) { if (!tags.includes(tid)) tags.push(tid); } else problems.push(`${id}: tag "${t}" is not in data/tags.json – add it with its Arabic name`);
  }

  const zones = {};
  for (const f of Object.keys(map.columns).filter(f => f.startsWith('zones.') && f.endsWith('.he'))) {
    const key = f.split('.')[1];
    const v = both(get(f), get(`zones.${key}.ar`));
    if (['didYouKnow', 'think'].includes(key) && Object.keys(v).length) {
      const items = s => String(s || '').split(/\n+/).map(x => x.replace(/^\s*(?:[0-9٠-٩]+[.)]|[-•])\s*/u, '').trim()).filter(Boolean);
      const he = items(v.he), ar = items(v.ar);
      if (he.length !== ar.length || he.length < 2 || (key === 'think' && he.length !== 3)) problems.push(`${id}: ${key} requires aligned bilingual item lists (one per line)`);
      zones[key] = { he, ar };
    } else if (Object.keys(v).length) zones[key] = v;
  }
  const idCard = {};
  for (const f of Object.keys(map.columns).filter(f => f.startsWith('idCard.') && f.endsWith('.he'))) {
    const key = f.split('.')[1];
    const v = both(get(f), get(`idCard.${key}.ar`));
    if (Object.keys(v).length) idCard[key] = v;
  }
  const steps = zip(pairs(get('steps.he'), 'steps.he', id), pairs(get('steps.ar'), 'steps.ar', id),
    (h, a) => ({ title: both(h[0], a?.[0]), text: both(h[1], a?.[1]) }), 'steps', id);
  const glossary = zip(pairs(get('glossary.he'), 'glossary.he', id), pairs(get('glossary.ar'), 'glossary.ar', id), (h, a) => {
    const [term, ...forms] = h[0].split('/').map(x => x.trim());
    const [arTerm, ...arForms] = (a?.[0] || '').split('/').map(x => x.trim());
    const g = { term: both(term, arTerm), def: both(h[1], a?.[1]) };
    if (forms.length || arForms.length) g.forms = { ...(forms.length ? { he: [term, ...forms] } : {}), ...(arForms.length ? { ar: [arTerm, ...arForms] } : {}) };
    return g;
  }, 'glossary', id);
  const quiz = zip(quizBlocks(get('quiz.he')), quizBlocks(get('quiz.ar')), (h, a) => {
    if (h.answer < 0 || !a || a.answer !== h.answer || a.options.length !== h.options.length || h.options.length < 2 || !h.explain || !a.explain)
      problems.push(`${id}: inconsistent bilingual quiz question "${h.q}" (answer, options or explanation)`);
    return {
      q: both(h.q, a?.q),
      options: h.options.map((op, i) => both(op, a?.options?.[i])),
      answer: h.answer,
      explain: both(h.explain, a?.explain)
    };
  }, 'quiz', id).filter(q => q.answer >= 0);
  for (const l of ['he', 'ar']) {
    const raw = get(`quiz.${l}`);
    if (raw && quizBlocks(raw).length !== raw.split(/\n\s*\n/).filter(x => x.trim()).length)
      problems.push(`${id}: malformed quiz.${l} block`);
  }
  const videos = lines(get('videos')).map(u => {
    const videoId = youtubeId(u);
    if (!videoId) problems.push(`${id}: invalid YouTube link "${u}"`);
    return videoId ? { type: 'youtube', id: videoId } : null;
  }).filter(Boolean);
  const sources = lines(get('sources')).map(l => {
    const [title, url, publisher, year] = l.split('|').map(x => x.trim());
    if (!title || !/^https?:\/\/[^\s]+$/.test(url || '')) problems.push(`${id}: source must include title | URL | publisher | year`);
    return Object.fromEntries(Object.entries({ title, url, publisher, year: year ? Number(year) || year : undefined }).filter(([, v]) => v));
  });

  return {
    id, image: get('image').replace(/\.webp$/i, ''),
    habitat, status,
    names: { he, ar: get('names.ar'), en: get('names.en'), scientific: get('names.scientific') },
    tags, teaser: both(get('teaser.he'), get('teaser.ar')), idCard, zones, steps, glossary, quiz,
    media: { captions: {}, videos }, sources,
    _has: Object.keys(idx).filter(k => get(k) !== '')
  };
}

/* Blank cells never erase content. Localized fields merge at leaf level.
   Structured lists must be supplied in both languages and cannot shrink unless explicitly authorized. */
function mergeNonEmpty(old, patch) {
  const out = { ...(old || {}) };
  for (const [k, v] of Object.entries(patch || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = mergeNonEmpty(out[k], v);
    else if (v !== undefined && v !== null && v !== '') out[k] = v;
  }
  return out;
}
function merge(old, rec) {
  const has = f => rec._has.some(h => h === f || h.startsWith(`${f}.`));
  const out = { ...(old || {}), id: rec.id };
  for (const k of ['image', 'habitat', 'status'])
    if (has(k) && rec[k] !== undefined && rec[k] !== null && rec[k] !== '') out[k] = rec[k];
  for (const k of ['names', 'teaser', 'idCard', 'zones'])
    if (has(k) || !old) out[k] = mergeNonEmpty(old?.[k], rec[k]);
  for (const k of ['tags', 'steps', 'glossary', 'quiz', 'sources']) {
    if (!has(k) && old) continue;
    if (old && !ALLOW_REMOVE && rec[k].length < (old[k] || []).length)
      problems.push(`${rec.id}: ${k} would shrink; use --allow-content-removal only after review`);
    out[k] = rec[k];
  }
  out.media = { captions: {}, videos: [], ...(old?.media || {}) };
  if (has('videos')) {
    if (old && !ALLOW_REMOVE && rec.media.videos.length < (old.media?.videos || []).length)
      problems.push(`${rec.id}: videos would shrink`);
    out.media.videos = rec.media.videos;
  }
  if (!old && (!out.image || !out.habitat || !out.status || !out.names?.he || !out.names?.ar))
    problems.push(`${rec.id}: new records require explicit id, image, habitat, status and bilingual names`);
  return out;
}

const sources = await readSources();
const byId = new Map((current.organisms || []).map(o => [o.id, o]));
const seen = new Set();
let added = 0, updated = 0;
for (const { name, csv } of sources) {
  const rows = parseCSV(csv);
  const { idx, ignored } = headerIndex(rows[0] || []);
  if (!('names.he' in idx) || !('id' in idx)) { console.error(`✗ ${name}: required permanent ID or Hebrew name column missing – export the source CSV`); process.exit(1); }
  notes.push(`${name}: ${rows.length - 1} rows · ${Object.keys(idx).length} mapped columns · ${ignored.length} columns not exported`);
  if (ignored.length) notes.push(`  not exported: ${ignored.join(' · ')}`);
  for (const row of rows.slice(1)) {
    const rec = toRecord(row, idx);
    if (!rec) continue;
    if (seen.has(rec.id)) { problems.push(`${rec.id}: appears twice in the sheet – second row skipped`); continue; }
    seen.add(rec.id);
    if (!byId.has(rec.id) && !ALLOW_NEW) { problems.push(`${rec.id}: unknown permanent id – new records require --allow-new`); continue; }
    if ([...byId.values()].some(o => o.id !== rec.id && o.names?.he === rec.names.he)) {
      problems.push(`${rec.id}: Hebrew name already assigned to another permanent id`); continue;
    }
    byId.has(rec.id) ? updated++ : added++;
    byId.set(rec.id, merge(byId.get(rec.id), rec));
  }
}

const out = { organisms: [...byId.values()].map(({ _has, ...o }) => o) };
console.log(notes.join('\n'));
if (problems.length) console.log(`\nTO CHECK IN THE SHEET (${problems.length})\n${problems.map(p => '  - ' + p).join('\n')}`);
console.log(`\n${added} new · ${updated} updated · ${out.organisms.length} organisms in total`);
if (problems.length) { console.error('Import blocked – no files changed.'); process.exit(1); }
if (!WRITE) { console.log('Dry run – nothing written. Add --write to save data/organisms.json.'); process.exit(0); }

const before = readFileSync(orgPath, 'utf8');
writeFileSync(orgPath, JSON.stringify(out, null, 2) + '\n');
const check = spawnSync(process.execPath, [join(ROOT, 'tools', 'validate.mjs')], { stdio: 'inherit' });
if (check.status !== 0) {
  writeFileSync(orgPath, before);
  console.error('\n✗ Validation failed – data/organisms.json was restored. Fix the sheet and run again.');
  process.exit(1);
}
console.log('\n✓ data/organisms.json updated');
