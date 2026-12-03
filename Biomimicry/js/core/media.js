/* Image and video conventions.
   Images are found by fixed file names, so uploading a file to the right folder
   is enough for it to appear: no code or data change is needed.
   Full guide: assets/images/README.md */

import { esc } from './dom.js';
import { pick, t } from './i18n.js';
import { icon } from './icons.js';

export const MAX_SERIES = 12;
const ORG = 'assets/images/organisms';

export const habitatCard = h => `images/${h.id}.webp`;
export const habitatBackground = h => `assets/images/habitats/${h.id}-bg.webp`;
export const organismBase = o => `${ORG}/${o.habitat}/${o.image}`;
export const organismMain = o => `${organismBase(o)}.webp`;
export const organismZoomPrefix = o => `${organismBase(o)}-zoom`;
export const organismStep = (o, n) => `${organismBase(o)}-step-${n}.webp`;

const probeCache = new Map();
export function probe(url) {
  if (!probeCache.has(url)) {
    probeCache.set(url, new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = url;
    }));
  }
  return probeCache.get(url);
}

/* Finds name-1.webp, name-2.webp … and stops at the first missing file. */
export async function probeSeries(prefix, max = MAX_SERIES) {
  const found = [];
  for (let i = 1; i <= max; i++) {
    const url = `${prefix}-${i}.webp`;
    if (!(await probe(url))) break;
    found.push(url);
  }
  return found;
}

/* Habitat background: dedicated panorama if uploaded, else the habitat card image. */
export async function resolveBackground(h) {
  const bg = habitatBackground(h);
  return (await probe(bg)) ? bg : habitatCard(h);
}

export function caption(o, url) {
  const file = url.split('/').pop();
  const c = (o.media.captions || {})[file];
  if (!c) return { text: '', credit: '' };
  return { text: pick(c.text ?? c), credit: typeof c.credit === 'string' ? c.credit : pick(c.credit) };
}

/* Designed stand-in shown until a photo is uploaded. */
export function placeholder(o, small = false) {
  return `<div class="ph${small ? ' ph--sm' : ''}" role="img" aria-label="${esc(t('photoSoon'))}">
    <span class="ph-rings"></span>
    <span class="ph-sci">${esc(o.names.scientific || '')}</span>
    <span class="ph-note">${icon('lens')}${esc(t('photoSoon'))}</span>
  </div>`;
}

/* <img> for an organism's main photo that swaps itself for the placeholder if missing. */
export function mainImage(o, { eager = false } = {}) {
  return `<div class="media-slot" data-ph-for="${esc(o.id)}">
    <img src="${esc(organismMain(o))}" alt="${esc(pick(o.names))}" width="1600" height="1200"
      ${o.focus ? `style="object-position:${esc(o.focus)}"` : ''}
      ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
  </div>`;
}

/* Attach fallback handling to every media slot in root. */
export function wirePlaceholders(root, organismById, small = false) {
  root.querySelectorAll('.media-slot[data-ph-for]').forEach(slot => {
    const img = slot.querySelector('img');
    const o = organismById.get(slot.dataset.phFor);
    const swap = () => { slot.innerHTML = placeholder(o, small); slot.classList.add('is-ph'); };
    if (!img) return;
    if (img.complete && img.naturalWidth === 0) swap();
    else img.addEventListener('error', swap, { once: true });
    if (img.complete && img.naturalWidth) slot.classList.add('is-loaded');
    else img.addEventListener('load', () => slot.classList.add('is-loaded'), { once: true });
  });
}

/* Videos: { "type": "youtube", "id": "…" } or { "type": "file", "src": "videos/…mp4", "poster": "…" } */
export function videoEmbed(v) {
  if (v.type === 'youtube' && /^[\w-]{6,20}$/.test(v.id || '')) {
    return `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0${v.start ? `&start=${Number(v.start)}` : ''}`;
  }
  return null;
}
export function videoThumb(v) {
  if (v.poster) return v.poster;
  if (v.type === 'youtube' && v.id) return `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
  return '';
}
