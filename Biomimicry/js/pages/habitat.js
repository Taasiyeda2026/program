/* One template for every habitat page (habitat.html?h=<id>)
   and for the all-habitats explorer (habitat.html). */

import { boot, setTitle } from '../core/boot.js';
import { $, $$, esc, norm, params, debounce, rememberScroll, restoreScroll } from '../core/dom.js';
import { getLang, pick, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { organismsFor } from '../core/data.js';
import { renderHeader, renderScene, applyTheme, organismCard, themeVars } from '../core/ui.js?v=compact-cards-1';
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

  /* One template for all six organism pages: a compact title row, a side panel
     with search and multi-select filters (a drawer on small screens) and the grid.
     Habitat pages differ only in theme colour, photo, title and which filters apply:
     the habitat filter exists only on the all-organisms page (habitats are switched
     from the header menu). */
  const title = habitat ? pick(habitat.name) : t('allTitle');
  const tagline = habitat ? pick(habitat.tagline) : '';
  const head = `
    <header class="list-head">
      <h1 class="hab-title">${esc(title)}</h1>
      ${tagline ? `<p class="hab-tagline">${esc(tagline)}</p>` : ''}
      ${pool.length ? `<span class="list-count results" aria-live="polite"></span>
      <button type="button" class="btn btn-sm fx-open" aria-controls="fx" aria-expanded="false">${icon('filter')}<span>${esc(t('filtersOpen'))}</span><b class="fx-open-n" hidden></b></button>` : ''}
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

  const count = n => esc(t(n === 1 ? 'countOne' : 'countMany', { n: '{n}' })).replace('{n}', `<b>${n}</b>`);
  const fxItem = (group, id, label, n, on, style = '') =>
    `<button type="button" class="fx-item" data-group="${group}" data-id="${esc(id)}" aria-pressed="${on}"${style ? ` style="${style}"` : ''}>
      <i class="fx-check" aria-hidden="true">${icon('check')}</i><span class="fx-label">${label}</span><span class="fx-n">${n}</span></button>`;
  const fxSection = (label, body) =>
    `<details class="fx-sec" open><summary>${esc(label)}<span class="fx-caret" aria-hidden="true">${icon('next')}</span></summary><div class="fx-list">${body}</div></details>`;

  $('#app').innerHTML = `${head}
    <div class="explorer">
      <aside class="fx" id="fx" aria-label="${esc(t('filtersTitle'))}">
        <div class="fx-head">
          <h2 class="fx-title">${esc(t('filtersTitle'))}</h2>
          <button type="button" class="btn btn-icon btn-sm fx-close" aria-label="${esc(t('close'))}">${icon('close')}</button>
        </div>
        <div class="fx-body">
          <div role="search">
            <label class="search">
              ${icon('search')}
              <span class="sr-only">${esc(t('searchLabel'))}</span>
              <input type="search" id="q" value="${esc(state.q)}" placeholder="${esc(t('searchPlaceholder'))}" autocomplete="off">
            </label>
          </div>
          ${usedHabs.length > 1 ? fxSection(t('filterHabitats'), usedHabs.map(h =>
            fxItem('habs', h.id, esc(pick(h.name)), pool.filter(o => o.habitat === h.id).length, state.habs.includes(h.id), themeVars(h))).join('')) : ''}
          ${usedTags.length ? fxSection(t('filterPrinciples'), usedTags.map(tg =>
            fxItem('tags', tg.id, esc(pick(tg.name)), pool.filter(o => o.tags.includes(tg.id)).length, state.tags.includes(tg.id))).join('')) : ''}
        </div>
        <div class="fx-foot">
          <span class="results" aria-live="polite"></span>
          <button type="button" class="btn btn-sm btn-clear" hidden>${icon('close')}${esc(t('clear'))}</button>
          <button type="button" class="btn btn-sm btn-accent fx-done">${esc(t('filtersShow'))}</button>
        </div>
      </aside>
      <section class="org-grid org-grid--list" id="grid"></section>
    </div>
    <div class="fx-backdrop" hidden></div>`;

  const grid = $('#grid');
  const resultsEls = $$('.results');
  const clearBtn = $('.btn-clear');
  const openN = $('.fx-open-n');

  const update = () => {
    const q = norm(state.q.trim());
    const terms = q.split(/\s+/).filter(Boolean);
    const list = pool.filter(o =>
      (!state.tags.length || state.tags.some(id => o.tags.includes(id))) &&
      (!state.habs.length || state.habs.includes(o.habitat)) &&
      terms.every(term => index.get(o.id).includes(term)));
    grid.innerHTML = list.length
      ? list.map(o => organismCard(o, data, { showHabitat: !habitat })).join('')
      : `<div class="panel panel--msg">${icon('lens')}<p>${esc(t('noResults'))}</p></div>`;
    wirePlaceholders(grid, data.byId, true);
    resultsEls.forEach(el => { el.innerHTML = count(list.length); });
    const active = state.tags.length + state.habs.length + (state.q.trim() ? 1 : 0);
    clearBtn.hidden = !active;
    openN.hidden = !active;
    openN.textContent = active;
    writeState(state);
  };

  $('#q').addEventListener('input', debounce(e => { state.q = e.target.value; update(); }));
  $$('.fx-item').forEach(b => b.addEventListener('click', () => {
    const arr = state[b.dataset.group];
    const i = arr.indexOf(b.dataset.id);
    i >= 0 ? arr.splice(i, 1) : arr.push(b.dataset.id);
    b.setAttribute('aria-pressed', String(i < 0));
    update();
  }));
  clearBtn.addEventListener('click', () => {
    state.q = ''; state.tags = []; state.habs = [];
    $('#q').value = '';
    $$('.fx-item').forEach(b => b.setAttribute('aria-pressed', 'false'));
    update();
  });

  /* small screens: the side panel becomes a drawer */
  const fx = $('#fx');
  const openBtn = $('.fx-open');
  const backdrop = $('.fx-backdrop');
  const setDrawer = open => {
    fx.classList.toggle('is-open', open);
    backdrop.hidden = !open;
    openBtn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('fx-locked', open);
    (open ? fx.querySelector('.fx-close') : openBtn).focus({ preventScroll: true });
  };
  openBtn.addEventListener('click', () => setDrawer(true));
  $('.fx-close').addEventListener('click', () => setDrawer(false));
  $('.fx-done').addEventListener('click', () => setDrawer(false));
  backdrop.addEventListener('click', () => setDrawer(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && fx.classList.contains('is-open')) setDrawer(false); });

  update();
  if (firstRender) { firstRender = false; restoreScroll(); }
});
