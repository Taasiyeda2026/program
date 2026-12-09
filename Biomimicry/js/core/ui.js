/* Shared interface parts: header, footer, habitat scene, organism card. */

import { esc, $ } from './dom.js';
import { otherLang, setLang, t, pick, getLang } from './i18n.js';
import { icon } from './icons.js';
import { mainImage, resolveBackground, habitatCard } from './media.js';
import { researchWorkspace } from './research-config.js';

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
  const active = data.habitatById.get(current) || null;
  const items = data.habitats.map(h => {
    const on = current === h.id;
    return `<li role="none"><a role="menuitem" class="hab-item${on ? ' is-current' : ''}" href="habitat.html?h=${h.id}" style="${themeVars(h)}"${on ? ' aria-current="page"' : ''}>
      <span class="hab-thumb"><img src="${habitatCard(h)}" alt="" width="64" height="40" loading="lazy" decoding="async" style="object-position:${esc(h.theme.focus || 'center')}"></span>
      <span class="hab-item-name">${esc(pick(h.name))}</span>
      ${on ? `<span class="hab-item-check">${icon('check')}</span>` : '<i class="dot"></i>'}
    </a></li>`;
  }).join('');

  const research = new URL('research.html', location.href);
  const organismId = new URLSearchParams(location.search).get('id');
  if (data.byId.has(organismId)) research.searchParams.set('id', organismId);

  host.innerHTML = `
    <div class="hdr">
      ${back ? `<a class="btn hdr-back${back.text ? '' : ' btn-icon'}" href="${esc(back.href)}" data-back title="${esc(back.label)}" aria-label="${esc(back.label)}">${icon('back')}${back.text ? `<span>${esc(back.text)}</span>` : ''}</a>` : ''}
      ${current !== 'home' ? `<a class="btn btn-icon hdr-home" href="index.html" title="${esc(t('navHome'))}" aria-label="${esc(t('navHome'))}">${icon('home')}</a>` : ''}
      <a class="brand" href="index.html" aria-label="${esc(t('navHome'))}">
        <span class="brand-badge"><img src="assets/images/brand/taasiyeda-logo.webp" alt="${esc(t('orgName'))}" width="150" height="160"></span>
        <span class="brand-text"><strong>${esc(t('siteTitle'))}</strong><small>${esc(t('siteSub'))}</small></span>
      </a>
      <nav class="hdr-nav" aria-label="${esc(t('navMenu'))}">
        <div class="hab-menu"${active ? ` style="${themeVars(active)}"` : ''}>
          <button class="btn hab-menu-btn${active ? ' has-active' : ''}" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="hab-menu-list">
            ${active ? '<i class="dot"></i>' : icon('globe')}<span>${esc(t('navHabitats'))}</span><span class="hab-menu-caret">${icon('next')}</span>
          </button>
          <ul class="hab-menu-list" id="hab-menu-list" role="menu" hidden>${items}</ul>
        </div>
        <a class="btn nav-all${current === 'all' ? ' is-current' : ''}" href="habitat.html" title="${esc(t('navAll'))}"${current === 'all' ? ' aria-current="page"' : ''}>${icon('search')}<span>${esc(t('navAll'))}</span></a>
        ${researchWorkspace.enabled ? `<a class="btn${current === 'research' ? ' is-current' : ''}" href="${esc(research.pathname + research.search)}"${current === 'research' ? ' aria-current="page"' : ''}>${getLang() === 'ar' ? 'أسئلة البحث' : 'שאלות חקר'}</a>` : ''}
      </nav>
      <button class="btn btn-lang" type="button" lang="${otherLang()}" aria-label="${esc(t('switchLang'))}">${icon('globe')}<span>${esc((data.ui[otherLang()] || {}).langName || '')}</span></button>
    </div>`;

  const skip = $('.skip-link');
  if (skip) skip.textContent = t('skip');
  host.querySelector('.btn-lang').addEventListener('click', () => setLang(otherLang()));

  /* habitats dropdown */
  const menu = host.querySelector('.hab-menu');
  const btn = menu.querySelector('.hab-menu-btn');
  const list = menu.querySelector('.hab-menu-list');
  const links = [...list.querySelectorAll('a')];
  const setOpen = (open, focusFirst = false) => {
    list.hidden = !open;
    menu.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    if (open && focusFirst) (links.find(a => a.classList.contains('is-current')) || links[0]).focus();
  };
  btn.addEventListener('click', () => setOpen(list.hidden));
  btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true, true); } });
  list.addEventListener('keydown', e => {
    const i = links.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
    }
  });
  if (!renderHeader.wired) {
    renderHeader.wired = true;
    document.addEventListener('click', e => {
      const m = document.querySelector('.hab-menu.is-open');
      if (m && !m.contains(e.target)) m.querySelector('.hab-menu-btn').click();
    });
    document.addEventListener('keydown', e => {
      const m = document.querySelector('.hab-menu.is-open');
      if (e.key === 'Escape' && m) { m.querySelector('.hab-menu-btn').click(); m.querySelector('.hab-menu-btn').focus(); }
    });
  }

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
    <div class="scene-glass"></div>
    <div class="scene-ambient amb-${esc(th.ambient || 'none')}">${particles}</div>
    <div class="scene-shade"></div>`;
  const url = await resolveBackground(h);
  const img = scene.querySelector('.scene-img');
  img.style.backgroundImage = `url("${url}")`;
  img.classList.add('is-ready');
}

/* ---------- organism card ---------- */
/* Cards in a grid share row lines (CSS subgrid), so name, scientific name,
   question and footer line up across a row; every card therefore always renders
   the same five parts, even when one is empty. */
export function organismCard(o, data, { showHabitat = false } = {}) {
  const h = data.habitatById.get(o.habitat);
  const teaser = pick(o.teaser);
  const name = pick(o.names);
  const tags = o.tags.slice(0, 2).map(id => `<span class="chip chip--xs">${esc(pick(data.tagById.get(id).name))}</span>`).join('');
  return `
    <a class="org-card" href="organism.html?id=${encodeURIComponent(o.id)}" style="${themeVars(h)}">
      <div class="org-card-media">
        ${mainImage(o)}
        ${showHabitat ? `<span class="org-card-hab"><i class="dot"></i>${esc(pick(h.name))}</span>` : ''}
      </div>
      <div class="org-card-body">
        <div class="org-card-names">
          <h3 class="org-card-name${name.length > 18 ? ' is-long' : ''}">${esc(name)}</h3>
        </div>
        <p class="org-card-teaser">${esc(teaser)}</p>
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

