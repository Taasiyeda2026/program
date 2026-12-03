import { boot, setTitle } from '../core/boot.js';
import { $, esc } from '../core/dom.js';
import { getLang, pick, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { organismsFor } from '../core/data.js';
import { renderHeader, applyTheme, themeVars } from '../core/ui.js';
import { habitatCard } from '../core/media.js';

boot(data => {
  const lang = getLang();
  applyTheme(null);
  renderHeader(data, { current: 'home' });
  setTitle(t('siteSub'));

  const cards = data.habitats.map((h, i) => {
    const n = organismsFor(data, lang, h.id).length;
    return `
      <a class="portal" href="habitat.html?h=${h.id}" style="${themeVars(h)};--i:${i}">
        <img class="portal-img" src="${habitatCard(h)}" alt="" width="1920" height="1080"
             style="object-position:${esc(h.theme.focus || 'center')}" ${i < 3 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
        <span class="portal-glow"></span>
        <span class="portal-body">
          <span class="portal-count">${n ? `<b>${n}</b> ${esc(t('organisms'))}` : esc(t('soon'))}</span>
          <span class="portal-name">${esc(pick(h.name))}</span>
          <span class="portal-tag">${esc(pick(h.tagline))}</span>
          <span class="btn btn-accent portal-cta">${esc(t('enter'))}${icon('next')}</span>
        </span>
      </a>`;
  }).join('');

  $('#app').innerHTML = `
    <section class="home-hero">
      <p class="eyebrow">${esc(t('heroEyebrow'))}</p>
      <h1 class="home-title">${esc(t('heroTitle'))}</h1>
      <p class="home-lead">${esc(t('heroText'))}</p>
    </section>
    <section class="portals" aria-label="${esc(t('filterHabitats'))}">${cards}</section>`;
});
