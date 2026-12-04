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

  /* Magazine cover: the shared landscape photo behind the article (HTML text, not baked into the image). */
  const scene = $('#scene');
  scene.className = 'scene scene--home';
  scene.innerHTML = `<img class="home-bg" src="images/background.webp" alt="" width="1920" height="1080" fetchpriority="high" decoding="async"><div class="home-shade"></div>`;

  $('#app').innerHTML = `
    <article class="mag">
      <h1 class="mag-title">${esc(t('homeTitle'))}</h1>
      <p class="mag-deck">${esc(t('homeDeck'))}</p>
      <p class="mag-q">${esc(t('homeQuestions'))}</p>
      <p class="mag-body">${esc(t('homeBody'))}</p>
    </article>
    <section class="home-habitats" aria-labelledby="home-explore">
      <h2 class="home-explore" id="home-explore">${esc(t('homeExplore'))}</h2>
      <div class="portals">${cards}</div>
    </section>`;
});
