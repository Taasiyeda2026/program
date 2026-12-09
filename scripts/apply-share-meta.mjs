#!/usr/bin/env node
/**
 * Apply canonical Open Graph / Twitter share tags to all public marketing entry HTML files.
 * Usage: node scripts/apply-share-meta.mjs [--check]
 *
 * WhatsApp notes:
 * - Tags must be in the initial HTML (no JS).
 * - Prefer one meta tag per line; single-line minified heads (~2KB) failed in WhatsApp
 *   while multi-line /stem/ pages with the same tags worked.
 * - Use stable query-free *-share-preview.jpg image URLs.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENTRY_POINTS, buildShareTags, REQUIRED_TAGS, absoluteImage, PROFILES } from '../workshops/assets/share-meta.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');
const MAX_LINE = 1600;

const SOCIAL_META = /<meta\s+(?:name|property)="(?:description|og:[^"]+|twitter:[^"]+)"\s+content="[^"]*"\s*>/gi;
const CANONICAL = /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/gi;

function apply(html, entry) {
  const { meta, canonical } = buildShareTags(entry);
  let next = html.replace(SOCIAL_META, '').replace(CANONICAL, '');
  next = next.replace(/[ \t]*\n(?:[ \t]*\n){2,}/g, '\n\n');

  const block = `${meta}\n${canonical}\n`;
  if (/<meta\s+charset=["']?utf-8["']?\s*\/?>/i.test(next)) {
    next = next.replace(/<meta\s+charset=["']?utf-8["']?\s*\/?>/i, match => `${match}\n${block}`);
  } else if (/<head[^>]*>/i.test(next)) {
    next = next.replace(/<head[^>]*>/i, match => `${match}\n${block}`);
  } else {
    throw new Error('No <head> or charset in ' + entry.file);
  }
  // Expand remaining glued head tags onto separate lines for crawler-safe parsing.
  next = next.replace(/(<(?:meta|link|title|script)\b[^>]*>)\s*(?=<(?:meta|link|title|script|\/head)\b)/gi, '$1\n');
  return next;
}

function assertComplete(html, entry) {
  const missing = REQUIRED_TAGS.filter(tag => {
    const re = new RegExp(`(?:property|name)="${tag.replace(':', '\\:')}"\\s+content="`, 'i');
    return !re.test(html);
  });
  if (missing.length) throw new Error(`${entry.file} missing ${missing.join(', ')}`);
  const expected = absoluteImage(PROFILES[entry.profile]);
  if (!html.includes(`content="${expected}"`)) {
    throw new Error(`${entry.file} expected image ${expected}`);
  }
  if (/og:image" content="[^"]*\?/.test(html)) {
    throw new Error(`${entry.file} og:image must be query-free`);
  }
  const url = `https://taasiyeda.work${entry.urlPath}`;
  if (!html.includes(`property="og:url" content="${url}"`)) {
    throw new Error(`${entry.file} expected og:url ${url}`);
  }
  const headEnd = html.toLowerCase().indexOf('</head>');
  const imagePos = html.indexOf('property="og:image"');
  if (headEnd === -1 || imagePos === -1 || imagePos > headEnd) {
    throw new Error(`${entry.file} og tags must appear in <head>`);
  }
  // Guard against the failure mode we observed: whole document (or whole head)
  // glued into one ~2KB line. Long <style> lines on the hub page are fine.
  const risky = html.split(/\n/).filter(l =>
    /property="og:|name="twitter:|name="description"|rel="canonical"/.test(l) ||
    (l.includes('<head') && l.includes('</head>'))
  );
  const maxRisky = risky.length ? Math.max(...risky.map(l => l.length)) : 0;
  if (maxRisky > MAX_LINE) {
    throw new Error(`${entry.file} share-meta line ${maxRisky} exceeds ${MAX_LINE}`);
  }
  if (html.split(/\n/).length < 5) {
    throw new Error(`${entry.file} appears minified into too few lines for WhatsApp scrapers`);
  }
}

const changed = [];
for (const entry of ENTRY_POINTS) {
  const path = resolve(root, entry.file);
  const before = await readFile(path, 'utf8');
  const after = apply(before, entry);
  assertComplete(after, entry);
  if (before !== after) {
    changed.push(entry.file);
    if (!checkOnly) await writeFile(path, after);
  }
}

if (checkOnly && changed.length) {
  console.error('Share meta drift in:\n' + changed.map(f => ' - ' + f).join('\n'));
  process.exit(1);
}

console.log(checkOnly
  ? `Share meta OK for ${ENTRY_POINTS.length} entry points`
  : `Updated ${changed.length}/${ENTRY_POINTS.length} entry points`);
if (changed.length) console.log(changed.map(f => ' - ' + f).join('\n'));
