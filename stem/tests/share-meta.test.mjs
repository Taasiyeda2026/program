import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import {
  ENTRY_POINTS,
  PROFILES,
  PRODUCTION_LINK_ROOTS,
  REQUIRED_TAGS,
  SITE,
  absoluteImage,
  buildShareTags
} from '../../workshops/assets/share-meta.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));

function metaMap(html) {
  const map = {};
  for (const [, attr, key, value] of html.matchAll(/<meta\s+(name|property)="([^"]+)"\s+content="([^"]*)"\s*>/gi)) {
    if (key === 'description' || key.startsWith('og:') || key.startsWith('twitter:')) map[key] = value;
  }
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"\s*\/?>/i)?.[1];
  if (canonical) map.canonical = canonical;
  return map;
}

test('share profiles use existing 1200×630 JPEG assets without query strings', async () => {
  for (const [id, profile] of Object.entries(PROFILES)) {
    assert.equal(profile.imageType, 'image/jpeg', id);
    assert.equal(profile.imageWidth, 1200, id);
    assert.equal(profile.imageHeight, 630, id);
    assert.ok(!profile.image.includes('?'), id + ' image must be query-free');
    assert.ok(profile.image.startsWith('/'), id);
    const path = resolve(root, '.' + profile.image);
    await access(path);
    const bytes = await readFile(path);
    assert.equal(bytes[0], 0xff, id + ' must be JPEG');
    assert.equal(bytes[1], 0xd8, id + ' must be JPEG');
  }
});

test('every public marketing entry point embeds complete static Open Graph tags', async () => {
  assert.ok(ENTRY_POINTS.length >= 18);
  for (const entry of ENTRY_POINTS) {
    const html = await readFile(resolve(root, entry.file), 'utf8');
    const tags = metaMap(html);
    const expected = buildShareTags(entry);
    for (const key of REQUIRED_TAGS) {
      assert.ok(tags[key], `${entry.file} missing ${key}`);
    }
    assert.equal(tags['og:type'], 'website', entry.file);
    assert.equal(tags['og:site_name'], 'תעשיידע', entry.file);
    assert.equal(tags['og:locale'], 'he_IL', entry.file);
    assert.equal(tags['og:title'], expected.profile.title, entry.file);
    assert.equal(tags['og:description'], expected.profile.description, entry.file);
    assert.equal(tags['og:url'], expected.url, entry.file);
    assert.equal(tags['og:image'], expected.image, entry.file);
    assert.equal(tags['og:image:secure_url'], expected.image, entry.file);
    assert.equal(tags['og:image:type'], expected.profile.imageType, entry.file);
    assert.equal(tags['og:image:width'], String(expected.profile.imageWidth), entry.file);
    assert.equal(tags['og:image:height'], String(expected.profile.imageHeight), entry.file);
    assert.equal(tags['og:image:alt'], expected.profile.imageAlt, entry.file);
    assert.equal(tags['twitter:card'], 'summary_large_image', entry.file);
    assert.equal(tags['twitter:title'], expected.profile.title, entry.file);
    assert.equal(tags['twitter:description'], expected.profile.description, entry.file);
    assert.equal(tags['twitter:image'], expected.image, entry.file);
    assert.equal(tags.canonical, expected.url, entry.file);
    assert.ok(!tags['og:image'].includes('?'), entry.file + ' query-free image');
    assert.ok(tags['og:image'].startsWith(SITE + '/'), entry.file);
    const head = html.slice(0, html.toLowerCase().indexOf('</head>'));
    assert.ok(head.includes('property="og:image"'), entry.file + ' og in head');
  }
});

test('catalog families keep distinct share images', () => {
  assert.notEqual(absoluteImage('stem'), absoluteImage('space'));
  assert.notEqual(absoluteImage('stem'), absoluteImage('science'));
  assert.notEqual(absoluteImage('space'), absoluteImage('science'));
});

test('share images use dedicated preview filenames, not long-lived cover URLs', () => {
  assert.match(PROFILES.stem.image, /share-preview\.jpg$/);
  assert.match(PROFILES.space.image, /share-preview\.jpg$/);
  assert.match(PROFILES.science.image, /share-preview\.jpg$/);
  assert.doesNotMatch(PROFILES.stem.image, /catalog-stem-cover\.jpg/);
  assert.doesNotMatch(PROFILES.space.image, /catalog-space-cover\.jpg/);
});

test('personal marketing pages stay multi-line for WhatsApp scrapers', async () => {
  const files = [
    'stem/yael/index.html', 'stem/esraa/index.html',
    'workshops/go/stem/yael/index.html', 'workshops/go/stem/esraa/index.html',
    'space/yael/index.html', 'space/esraa/index.html'
  ];
  for (const file of files) {
    const html = await readFile(resolve(root, file), 'utf8');
    const lines = html.split(/\n/);
    assert.ok(lines.length >= 20, file + ' should not be minified');
    const ogLines = lines.filter(l => l.includes('property="og:'));
    assert.ok(ogLines.length >= 8, file + ' should keep og tags on separate lines');
    assert.ok(Math.max(...ogLines.map(l => l.length)) < 500, file + ' og lines too long');
    assert.match(html, /data-marketing=/);
  }
});

test('production short/full link roots are covered by share entry points', async () => {
  const html = await readFile(resolve(root, 'workshops/assets/production.js'), 'utf8');
  for (const [catalog, paths] of Object.entries(PRODUCTION_LINK_ROOTS)) {
    assert.ok(html.includes(`full: '${paths.full}'`), catalog + ' full path');
    assert.ok(html.includes(`short: '${paths.short}'`), catalog + ' short path');
    for (const urlPath of Object.values(paths)) {
      const entry = ENTRY_POINTS.find(e => e.urlPath === urlPath);
      assert.ok(entry, `missing entry point for ${catalog} ${urlPath}`);
      const page = await readFile(resolve(root, entry.file), 'utf8');
      assert.match(page, /property="og:image"/);
    }
  }
});

test('apply-share-meta --check reports a clean tree', async () => {
  const { spawnSync } = await import('node:child_process');
  const result = spawnSync(process.execPath, ['scripts/apply-share-meta.mjs', '--check'], {
    cwd: root,
    encoding: 'utf8'
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /Share meta OK/);
});
