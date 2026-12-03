/* Shared interface parts: header, footer, habitat scene, organism card. */

import { esc, $ } from './dom.js';
import { otherLang, setLang, t, pick } from './i18n.js';
import { icon } from './icons.js';
import { mainImage, resolveBackground } from './media.js';
import { explored, zoneKeys } from './store.js';

/* ---------- theme ---------- */
export function themeVars(h) {
  if (!h) return '';
  const th = h.theme || {};
  return `--accent:${th.accent};--accent2:${th.accent2};--deep:${th.deep};`;
}
export function applyTheme(h) {
  document.body.style.cssText = themeVars(h);
  document.body.dataset.habitat = h ? h.id : '';
}

/* ---------- header ---------- */
export function renderHeader(data, { current = '', back = null } = {}) {
  const host = $('#site-header');
  const pills = data.habitats.map(h => `
    <a class="nav-pill${current === h.id ? ' is-current' : ''}" href="habitat.html?h=${h.id}" style="${themeVars(h)}"
       ${current === h.id ? 'aria-current="page"' : ''}><i class="dot"></i>${esc(pick(h.name))}</a>`).join('');

  host.innerHTML = `
    <div class="hdr">
      ${back ? `<a class="btn hdr-back${back.text ? '' : ' btn-icon'}" href="${esc(back.href)}" data-back title="${esc(back.label)}" aria-label="${esc(back.label)}">${icon('back')}${back.text ? `<span>${esc(back.text)}</span>` : ''}</a>` : ''}
      ${current !== 'home' ? `<a class="btn btn-icon hdr-home" href="index.html" title="${esc(t('navHome'))}" aria-label="${esc(t('navHome'))}">${icon('home')}</a>` : ''}
      <a class="brand" href="index.html" aria-label="${esc(t('navHome'))}">
        <span class="brand-badge"><img src="assets/images/brand/taasiyeda-logo.webp" alt="${esc(t('orgName'))}" width="150" height="160"></span>
        <span class="brand-text"><strong>${esc(t('siteTitle'))}</strong><small>${esc(t('siteSub'))}</small></span>
      </a>
      <nav class="hdr-nav" id="hdr-nav" aria-label="${esc(t('navMenu'))}">
        ${pills}
        <a class="nav-pill nav-all${current === 'all' ? ' is-current' : ''}" href="habitat.html">${icon('search')}${esc(t('navAll'))}</a>
      </nav>
      <button class="btn btn-lang" type="button" lang="${otherLang()}" aria-label="${esc(t('switchLang'))}">${icon('globe')}<span>${esc((data.ui[otherLang()] || {}).langName || '')}</span></button>
      <button class="btn btn-icon hdr-menu" type="button" aria-expanded="false" aria-controls="hdr-nav" aria-label="${esc(t('navMenu'))}">${icon('menu')}</button>
    </div>`;

  const skip = $('.skip-link');
  if (skip) skip.textContent = t('skip');

  host.querySelector('.btn-lang').addEventListener('click', () => setLang(otherLang()));
  const menuBtn = host.querySelector('.hdr-menu');
  menuBtn.addEventListener('click', () => {
    const open = host.classList.toggle('menu-open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.innerHTML = icon(open ? 'close' : 'menu');
  });

  /* Back: return through history when we came from inside the site (keeps search,
     filters and scroll), otherwise go to the logical parent page. */
  const backLink = host.querySelector('[data-back]');
  if (backLink) {
    backLink.addEventListener('click', e => {
      let sameSite = false;
      try { sameSite = document.referrer && new URL(document.referrer).origin === location.origin; } catch { /* ignore */ }
      if (sameSite && history.length > 1) { e.preventDefault(); history.back(); }
    });
  }
}

export function renderFooter() {
  const f = $('#site-footer');
  const text = t('footer');
  f.innerHTML = text ? `<div class="ftr"><img src="assets/images/brand/taasiyeda-logo.webp" alt="" width="150" height="160"><span>${esc(text)}</span></div>` : '';
}

/* ---------- habitat scene (background + light + particles) ---------- */
const AMBIENT_COUNT = { bubbles: 18, spores: 22, dust: 26, sand: 30, pollen: 20 };

export async function renderScene(h, { dim = false } = {}) {
  const scene = $('#scene');
  if (!scene) return;
  if (!h) { scene.className = 'scene scene--neutral'; scene.innerHTML = ''; return; }
  const th = h.theme || {};
  scene.className = `scene scene--${h.id}${dim ? ' scene--dim' : ''}`;
  const n = AMBIENT_COUNT[th.ambient] || 0;
  let particles = '';
  for (let i = 0; i < n; i++) {
    const r = (a, b) => (a + Math.random() * (b - a)).toFixed(2);
    particles += `<i style="--x:${r(0, 100)}%;--y:${r(0, 100)}%;--s:${r(0.5, 1.6)};--d:${r(9, 22)}s;--l:-${r(0, 22)}s;--o:${r(0.35, 0.9)}"></i>`;
  }
  scene.innerHTML = `
    <div class="scene-img" style="background-position:${esc(th.focus || 'center')}"></div>
    ${th.rays ? '<div class="scene-rays"></div>' : ''}
    <div class="scene-ambient amb-${esc(th.ambient || 'none')}">${particles}</div>
    <div class="scene-shade"></div>`;
  const url = await resolveBackground(h);
  const img = scene.querySelector('.scene-img');
  img.style.backgroundImage = `url("${url}")`;
  img.classList.add('is-ready');
}

/* ---------- organism card ---------- */
export function organismCard(o, data, { showHabitat = false, lang } = {}) {
  const h = data.habitatById.get(o.habitat);
  const teaser = pick(o.teaser);
  const tags = o.tags.slice(0, 2).map(id => `<span class="chip chip--xs">${esc(pick(data.tagById.get(id).name))}</span>`).join('');
  const keys = zoneKeys(o, data.structure, lang);
  const done = keys.filter(k => explored(o.id).has(k)).length;
  const progress = done
    ? `<span class="org-card-progress${done === keys.length ? ' is-done' : ''}" title="${esc(t('progress', { n: done, total: keys.length }))}">
        ${done === keys.length ? icon('check') : ''}<b>${done}/${keys.length}</b></span>`
    : '';
  return `
    <a class="org-card" href="organism.html?id=${encodeURIComponent(o.id)}" style="${themeVars(h)}">
      <div class="org-card-media">
        ${mainImage(o)}
        ${showHabitat ? `<span class="org-card-hab"><i class="dot"></i>${esc(pick(h.name))}</span>` : ''}
        ${progress}
      </div>
      <div class="org-card-body">
        <div class="org-card-names">
          <h3 class="org-card-name">${esc(pick(o.names))}</h3>
          ${o.names.scientific ? `<p class="sci">${esc(o.names.scientific)}</p>` : ''}
        </div>
        ${teaser ? `<p class="org-card-teaser">${esc(teaser)}</p>` : ''}
        <div class="org-card-foot">
          <div class="chips">${tags}</div>
          <span class="org-card-go" aria-hidden="true">${icon('next')}</span>
        </div>
      </div>
    </a>`;
}

/* ---------- page bootstrap ---------- */
export function showError(err) {
  console.error(err);
  const app = $('#app');
  app.innerHTML = `<div class="panel panel--msg"><p>${esc(t('loadError') || 'Error loading data.')}</p></div>`;
}

