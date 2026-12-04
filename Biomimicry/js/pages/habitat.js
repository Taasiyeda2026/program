/* One template for every habitat page (habitat.html?h=<id>)
   and for the all-habitats explorer (habitat.html). */

import { boot, setTitle } from '../core/boot.js';
import { $, $$, esc, norm, params, debounce, rememberScroll, restoreScroll } from '../core/dom.js';
import { getLang, pick, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { organismsFor } from '../core/data.js';
import { renderHeader, renderScene, applyTheme, organismCard, themeVars } from '../core/ui.js';
import { wirePlaceholders } from '../core/media.js';

rememberScroll();
let firstRender = true;

function searchText(o, data, lang) {
  const parts = [
    o.names.he, o.names.ar, o.names.en, o.names.scientific,
    pick(o.teaser, lang),
    ...o.tags.map(id => pick(data.tagById.get(id).name, lang)),
    ...Object.values(o.zones).map(v => pick(v, lang)),
    ...o.glossary.map(g => pick(g.term, lang))
  ];
  return norm(parts.filter(Boolean).join(' '));
}

function readState() {
  const p = params();
  const list = k => (p.get(k) || '').split(',').map(s => s.trim()).filter(Boolean);
  return { h: p.get('h') || '', q: p.get('q') || '', tags: list('t'), habs: list('hb') };
}

function writeState(s) {
  const p = new URLSearchParams();
  if (s.h) p.set('h', s.h);
  if (s.q.trim()) p.set('q', s.q.trim());
  if (s.tags.length) p.set('t', s.tags.join(','));
  if (s.habs.length) p.set('hb', s.habs.join(','));
  const qs = p.toString();
  history.replaceState(null, '', location.pathname + (qs ? `?${qs}` : ''));
}

boot(async data => {
  const lang = getLang();
  const state = readState();
  const habitat = data.habitatById.get(state.h) || null;
  if (!habitat) state.h = '';

  applyTheme(habitat);
  renderScene(habitat);
  renderHeader(data, { current: habitat ? habitat.id : 'all', back: { href: 'index.html', label: t('navHome') } });
  setTitle(habitat ? pick(habitat.name) : t('allTitle'));

  const pool = organismsFor(data, lang, habitat ? habitat.id : null);
  const index = new Map(pool.map(o => [o.id, searchText(o, data, lang)]));

  const head = `
    <header class="hab-head">
      <div class="hab-head-panel">
        <h1 class="hab-title">${esc(habitat ? pick(habitat.name) : t('allTitle'))}</h1>
        <p class="hab-tagline">${esc(habitat ? pick(habitat.tagline) : t('allTagline'))}</p>
      </div>
      ${pool.length ? `<span class="count-badge"><b>${pool.length}</b>${esc(t('organisms'))}</span>` : ''}
    </header>`;

  if (!pool.length) {
    $('#app').innerHTML = `${head}
      <section class="panel panel--soon">
        <span class="soon-ico">${icon('lens')}</span>
        <h2>${esc(t('comingSoonTitle'))}</h2>
        <p>${esc(t('comingSoonText'))}</p>
        <a class="btn" href="index.html">${icon('back')}${esc(t('backHome'))}</a>
      </section>`;
    return;
  }

  /* Only offer filters that actually match something here. */
  const usedTags = data.tags.filter(tg => pool.some(o => o.tags.includes(tg.id)));
  const usedHabs = habitat ? [] : data.habitats.filter(h => pool.some(o => o.habitat === h.id));
  state.tags = state.tags.filter(id => usedTags.some(tg => tg.id === id));
  state.habs = state.habs.filter(id => usedHabs.some(h => h.id === id));

  const chip = (group, id, label, on, style = '') =>
    `<button type="button" class="chip chip--btn${on ? ' is-on' : ''}" data-group="${group}" data-id="${esc(id)}" aria-pressed="${on}" ${style ? `style="${style}"` : ''}>${label}</button>`;

  /* Free-text search only on the all-organisms page; inside a habitat the
     ten organisms are filtered by natural principle only. */
  const withSearch = !habitat;
  if (!withSearch) state.q = '';

  $('#app').innerHTML = `${head}
    <section class="toolbar${withSearch ? '' : ' toolbar--compact'}" ${withSearch ? 'role="search"' : `aria-label="${esc(t('filterPrinciples'))}"`}>
      ${withSearch ? `<label class="search">
        ${icon('search')}
        <span class="sr-only">${esc(t('searchLabel'))}</span>
        <input type="search" id="q" value="${esc(state.q)}" placeholder="${esc(t('searchPlaceholder'))}" autocomplete="off">
      </label>` : ''}
      ${usedHabs.length > 1 ? `<div class="filter-row" aria-label="${esc(t('filterHabitats'))}">
        <span class="filter-label">${esc(t('filterHabitats'))}</span>
        ${usedHabs.map(h => chip('habs', h.id, `<i class="dot"></i>${esc(pick(h.name))}`, state.habs.includes(h.id), themeVars(h))).join('')}
      </div>` : ''}
      ${usedTags.length ? `<div class="filter-row" aria-label="${esc(t('filterPrinciples'))}">
        <span class="filter-label">${esc(t('filterPrinciples'))}</span>
        ${usedTags.map(tg => chip('tags', tg.id, esc(pick(tg.name)), state.tags.includes(tg.id))).join('')}
      </div>` : ''}
      <div class="toolbar-meta">
        <span class="results" aria-live="polite"></span>
        <button type="button" class="btn btn-sm btn-clear" hidden>${icon('close')}${esc(t('clear'))}</button>
      </div>
    </section>
    <section class="org-grid" id="grid"></section>`;

  const grid = $('#grid');
  const results = $('.results');
  const clearBtn = $('.btn-clear');

  const update = () => {
    const q = norm(state.q.trim());
    const terms = q.split(/\s+/).filter(Boolean);
    const list = pool.filter(o =>
      (!state.tags.length || state.tags.some(id => o.tags.includes(id))) &&
      (!state.habs.length || state.habs.includes(o.habitat)) &&
      terms.every(term => index.get(o.id).includes(term)));
    grid.innerHTML = list.length
      ? list.map(o => organismCard(o, data, { showHabitat: !habitat, lang })).join('')
      : `<div class="panel panel--msg">${icon('lens')}<p>${esc(t('noResults'))}</p></div>`;
    wirePlaceholders(grid, data.byId, true);
    results.innerHTML = `<b>${list.length}</b> ${esc(t('results'))}`;
    clearBtn.hidden = !(state.q.trim() || state.tags.length || state.habs.length);
    writeState(state);
  };

  if (withSearch) $('#q').addEventListener('input', debounce(e => { state.q = e.target.value; update(); }));
  $$('.chip--btn').forEach(b => b.addEventListener('click', () => {
    const arr = state[b.dataset.group];
    const i = arr.indexOf(b.dataset.id);
    i >= 0 ? arr.splice(i, 1) : arr.push(b.dataset.id);
    b.classList.toggle('is-on', i < 0);
    b.setAttribute('aria-pressed', String(i < 0));
    update();
  }));
  clearBtn.addEventListener('click', () => {
    state.q = ''; state.tags = []; state.habs = [];
    if (withSearch) $('#q').value = '';
    $$('.chip--btn').forEach(b => { b.classList.remove('is-on'); b.setAttribute('aria-pressed', 'false'); });
    update();
  });

  update();
  if (firstRender) { firstRender = false; restoreScroll(); }
});
