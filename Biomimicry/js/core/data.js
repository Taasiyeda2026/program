/* Data loading and normalization.
   All content lives in /data/*.json — this module only reads, checks and indexes it. */

const FILES = ['habitats', 'tags', 'structure', 'ui', 'organisms'];
const LANGS = ['he', 'ar'];
let cache = null;

async function fetchJSON(name) {
  const res = await fetch(`data/${name}.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`data/${name}.json: HTTP ${res.status}`);
  return res.json();
}

const warn = (...a) => console.warn('[biomimicry data]', ...a);

function normalizeOrganism(raw, habitatById, tagById) {
  const arr = v => (Array.isArray(v) ? v : []);
  const o = {
    id: String(raw.id || '').trim(),
    image: String(raw.image || raw.id || '').trim(),
    focus: raw.focus || '',
    habitat: raw.habitat,
    stage: raw.stage ?? null,
    status: raw.status || 'review',
    names: raw.names || {},
    tags: arr(raw.tags),
    teaser: raw.teaser || {},
    idCard: raw.idCard || {},
    zones: raw.zones || {},
    steps: arr(raw.steps),
    glossary: arr(raw.glossary),
    quiz: arr(raw.quiz).filter(q => q && Array.isArray(q.options) && Number.isInteger(q.answer) && q.options[q.answer]),
    media: { captions: {}, videos: [], ...(raw.media || {}) },
    sources: arr(raw.sources)
  };
  if (!o.id) { warn('organism without id skipped', raw); return null; }
  if (!habitatById.has(o.habitat)) { warn(`"${o.id}": unknown habitat "${o.habitat}" – skipped`); return null; }
  const unknown = o.tags.filter(t => !tagById.has(t));
  if (unknown.length) warn(`"${o.id}": unknown tags ${unknown.join(', ')} – ignored`);
  o.tags = o.tags.filter(t => tagById.has(t));
  return o;
}

export async function loadData() {
  if (cache) return cache;
  const [h, t, st, ui, org] = await Promise.all(FILES.map(fetchJSON));

  const habitats = [...h.habitats].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const habitatById = new Map(habitats.map(x => [x.id, x]));
  const tags = t.tags;
  const tagById = new Map(tags.map(x => [x.id, x]));

  const seen = new Set();
  const organisms = [];
  for (const raw of org.organisms || []) {
    const o = normalizeOrganism(raw, habitatById, tagById);
    if (!o) continue;
    if (seen.has(o.id)) { warn(`duplicate id "${o.id}" – later record skipped`); continue; }
    seen.add(o.id);
    organisms.push(o);
  }

  cache = {
    langs: LANGS,
    habitats, habitatById, tags, tagById,
    structure: st, ui, organisms,
    byId: new Map(organisms.map(o => [o.id, o]))
  };
  return cache;
}

/* An organism is shown in a language only when its name exists in that language,
   so no text from the other language ever appears. */
export function isAvailable(o, lang) {
  return Boolean(o.names && String(o.names[lang] || '').trim());
}

export function organismsFor(data, lang, habitatId = null) {
  return data.organisms
    .filter(o => isAvailable(o, lang))
    .filter(o => !habitatId || o.habitat === habitatId)
    .sort((a, b) => (a.stage ?? 9) - (b.stage ?? 9));
}
