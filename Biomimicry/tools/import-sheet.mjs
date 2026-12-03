#!/usr/bin/env node
/* Google Sheets → data/organisms.json
   Usage (from the Biomimicry folder):
     node tools/import-sheet.mjs                     read the tabs listed in sheet-mapping.json (sheet shared "anyone with the link")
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
  if (fileArgs.length) return fileArgs.map(f => ({ name: f, csv: readFileSync(f, 'utf8') }));
  const out = [];
  for (const gid of map.gids) {
    const url = `https://docs.google.com/spreadsheets/d/${map.sheetId}/export?format=csv&gid=${gid}`;
    const res = await fetch(url, { redirect: 'follow' });
    const body = await res.text();
    if (!res.ok || /<html/i.test(body.slice(0, 200))) {
      console.error(`✗ Could not read tab gid=${gid} (HTTP ${res.status}). Share the sheet as "Anyone with the link – Viewer", or use --file.`);
      process.exit(1);
    }
    out.push({ name: `gid ${gid}`, csv: body });
  }
  return out;
}

/* ---------- cell formats ---------- */
const clean = s => String(s ?? '').replace(/\r/g, '').trim();
const lines = s => clean(s).split('\n').map(x => x.trim()).filter(Boolean);
const slug = s => clean(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-');

/* "כותרת | הסבר" per line */
const pairs = s => lines(s).map(l => l.split('|').map(x => x.trim())).filter(p => p[0] && p[1]);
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
  if (arList.length && arList.length !== heList.length) problems.push(`${id}: ${label} – ${heList.length} items in Hebrew but ${arList.length} in Arabic (Arabic ignored)`);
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
  if (!he) return null;
  let id = slug(get('id'));
  if (!id) { id = slug(get('names.en')); problems.push(`${he}: no id column/value – using "${id}" from the English name. Set a fixed id in the sheet.`); }
  if (!id) { problems.push(`${he}: skipped – no id and no English name`); return null; }
  const habitat = map.values.habitat[get('habitat')];
  if (!habitat) problems.push(`${id}: unknown habitat "${get('habitat')}"`);
  const stage = map.values.stage[get('stage')] ?? null;
  if (!stage) problems.push(`${id}: unknown stage "${get('stage')}"`);
  const status = map.values.approved.some(a => get('status').includes(a)) ? 'verified' : 'review';

  const tags = [];
  for (const t of get('tags').split(/[,،;\n]/).map(x => x.trim()).filter(Boolean)) {
    const tid = tagByName.get(t);
    if (tid) { if (!tags.includes(tid)) tags.push(tid); } else problems.push(`${id}: tag "${t}" is not in data/tags.json – add it with its Arabic name`);
  }

  const zones = {};
  for (const f of Object.keys(map.columns).filter(f => f.startsWith('zones.') && f.endsWith('.he'))) {
    const key = f.split('.')[1];
    const v = both(get(f), get(`zones.${key}.ar`));
    if (Object.keys(v).length) zones[key] = v;
  }
  const idCard = {};
  for (const f of Object.keys(map.columns).filter(f => f.startsWith('idCard.') && f.endsWith('.he'))) {
    const key = f.split('.')[1];
    const v = both(get(f), get(`idCard.${key}.ar`));
    if (Object.keys(v).length) idCard[key] = v;
  }
  const steps = zip(pairs(get('steps.he')), pairs(get('steps.ar')),
    (h, a) => ({ title: both(h[0], a?.[0]), text: both(h[1], a?.[1]) }), 'steps', id);
  const glossary = zip(pairs(get('glossary.he')), pairs(get('glossary.ar')), (h, a) => {
    const [term, ...forms] = h[0].split('/').map(x => x.trim());
    const [arTerm, ...arForms] = (a?.[0] || '').split('/').map(x => x.trim());
    const g = { term: both(term, arTerm), def: both(h[1], a?.[1]) };
    if (forms.length || arForms.length) g.forms = { ...(forms.length ? { he: [term, ...forms] } : {}), ...(arForms.length ? { ar: [arTerm, ...arForms] } : {}) };
    return g;
  }, 'glossary', id);
  const quiz = zip(quizBlocks(get('quiz.he')), quizBlocks(get('quiz.ar')), (h, a) => {
    if (h.answer < 0) problems.push(`${id}: quiz question "${h.q}" has no option marked with *`);
    return {
      q: both(h.q, a?.q),
      options: h.options.map((op, i) => both(op, a?.options?.[i])),
      answer: h.answer,
      explain: both(h.explain, a?.explain)
    };
  }, 'quiz', id).filter(q => q.answer >= 0);
  const videos = lines(get('videos')).map(u => (youtubeId(u) ? { type: 'youtube', id: youtubeId(u) } : null)).filter(Boolean);
  const sources = lines(get('sources')).map(l => {
    const [title, url, publisher, year] = l.split('|').map(x => x.trim());
    return Object.fromEntries(Object.entries({ title, url, publisher, year: year ? Number(year) || year : undefined }).filter(([, v]) => v));
  });

  return {
    id, image: slug(get('image').replace(/\.webp$/i, '')) || slug(get('names.en')) || id,
    habitat, stage, status,
    names: { he, ar: get('names.ar'), en: get('names.en'), scientific: get('names.scientific') },
    tags, teaser: both(get('teaser.he'), get('teaser.ar')), idCard, zones, steps, glossary, quiz,
    media: { captions: {}, videos }, sources,
    _has: Object.keys(idx)
  };
}

/* sheet values replace mapped fields; fields the sheet doesn't have (captions, focus…) are kept */
function merge(old, rec) {
  const has = f => rec._has.some(h => h === f || h.startsWith(`${f}.`));
  const out = { ...(old || {}) };
  for (const k of ['id', 'image', 'habitat', 'stage', 'status', 'names', 'tags', 'teaser', 'idCard', 'zones', 'steps', 'glossary', 'quiz', 'sources']) {
    if (k === 'id' || has(k) || (k === 'image' && (has('image') || has('names'))) || (k === 'status' && has('status')) || !old) out[k] = rec[k];
  }
  out.media = { captions: {}, videos: [], ...(old?.media || {}) };
  if (has('videos')) out.media.videos = rec.media.videos;
  return out;
}

const sources = await readSources();
const byId = new Map((current.organisms || []).map(o => [o.id, o]));
const seen = new Set();
let added = 0, updated = 0;
for (const { name, csv } of sources) {
  const rows = parseCSV(csv);
  const { idx, ignored } = headerIndex(rows[0] || []);
  if (!('names.he' in idx)) { console.error(`✗ ${name}: no "${map.columns['names.he'][0]}" column found – check tools/sheet-mapping.json`); process.exit(1); }
  notes.push(`${name}: ${rows.length - 1} rows · ${Object.keys(idx).length} mapped columns · ${ignored.length} columns not exported`);
  if (ignored.length) notes.push(`  not exported: ${ignored.join(' · ')}`);
  for (const row of rows.slice(1)) {
    const rec = toRecord(row, idx);
    if (!rec) continue;
    if (seen.has(rec.id)) { problems.push(`${rec.id}: appears twice in the sheet – second row skipped`); continue; }
    seen.add(rec.id);
    byId.has(rec.id) ? updated++ : added++;
    byId.set(rec.id, merge(byId.get(rec.id), rec));
  }
}

const out = { organisms: [...byId.values()].map(({ _has, ...o }) => o) };
console.log(notes.join('\n'));
if (problems.length) console.log(`\nTO CHECK IN THE SHEET (${problems.length})\n${problems.map(p => '  - ' + p).join('\n')}`);
console.log(`\n${added} new · ${updated} updated · ${out.organisms.length} organisms in total`);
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
