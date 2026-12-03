/* One research-page template for every organism (organism.html?id=<id>).
   Sections are driven by data/sections.json; empty sections are hidden. */

import { boot, setTitle } from '../core/boot.js';
import { $, esc, params } from '../core/dom.js';
import { getLang, pick, hasText, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { organismsFor, isAvailable } from '../core/data.js';
import { renderHeader, renderScene, applyTheme } from '../core/ui.js';
import { mainImage, wirePlaceholders, organismDir, probeSeries, caption, videoEmbed, videoThumb } from '../core/media.js';

const para = text => text.split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');

function figure(o, url, kind) {
  const c = caption(o, url);
  const label = kind ? `<span class="fig-kind">${esc(t(kind))}</span>` : '';
  return `<figure class="fig fig--${kind || 'photo'}">
    <button type="button" class="fig-open" data-full="${esc(url)}" data-cap="${esc(c.text)}" aria-label="${esc(c.text || t(kind || 'gallery'))}">
      <img src="${esc(url)}" alt="${esc(c.text)}" loading="lazy" decoding="async">
    </button>
    ${label}
    ${c.text || c.credit ? `<figcaption>${esc(c.text)}${c.credit ? ` <small>${esc(c.credit)}</small>` : ''}</figcaption>` : ''}
  </figure>`;
}

function sectionCard(def, value) {
  return `<section class="info-card">
    <h2 class="info-title">${def.icon ? icon(def.icon) : ''}${esc(pick(def.label))}</h2>
    <div class="info-text">${para(pick(value))}</div>
  </section>`;
}

boot(async data => {
  const lang = getLang();
  const o = data.byId.get(params().get('id') || '');
  const h = o ? data.habitatById.get(o.habitat) : null;

  applyTheme(h);
  renderScene(h, { dim: true });
  renderHeader(data, {
    current: h ? h.id : '',
    back: h ? { href: `habitat.html?h=${h.id}`, label: t('backTo', { name: pick(h.name) }) } : { href: 'index.html', label: t('navHome') }
  });

  if (!o || !isAvailable(o, lang)) {
    setTitle(t('notFoundTitle'));
    $('#app').innerHTML = `<section class="panel panel--soon">
      <span class="soon-ico">${icon('lens')}</span>
      <h1>${esc(t('notFoundTitle'))}</h1><p>${esc(t('notFoundText'))}</p>
      <a class="btn" href="${h ? `habitat.html?h=${h.id}` : 'index.html'}">${icon('back')}${esc(h ? t('backTo', { name: pick(h.name) }) : t('backHome'))}</a>
    </section>`;
    return;
  }

  setTitle(pick(o.names), pick(h.name));
  const defs = data.sections.organism;
  const filled = defs.filter(d => hasText(o.sections[d.key]));
  const highlight = filled.filter(d => d.zone === 'highlight');
  const overview = filled.filter(d => d.zone !== 'highlight');

  /* names */
  const names = [
    o.names.scientific && `<div><dt>${esc(t('scientificName'))}</dt><dd class="sci" lang="la">${esc(o.names.scientific)}</dd></div>`,
    o.names.en && `<div><dt>${esc(t('englishName'))}</dt><dd lang="en" dir="ltr">${esc(o.names.en)}</dd></div>`,
    lang === 'he' && o.names.ar && t('otherLangName') && `<div><dt>${esc(t('otherLangName'))}</dt><dd lang="ar">${esc(o.names.ar)}</dd></div>`
  ].filter(Boolean).join('');

  /* mechanisms */
  const mDefs = data.sections.mechanism;
  const mechs = o.mechanisms.filter(m => mDefs.some(d => hasText(m[d.key])));
  const mechHTML = mechs.map((m, i) => {
    const titleDef = mDefs.find(d => d.role === 'title');
    const body = mDefs.filter(d => d.role !== 'title' && hasText(m[d.key]));
    return `<div class="mech" data-mech="${i + 1}">
      ${mechs.length > 1 ? `<span class="mech-num">${esc(t('mechanismN', { n: i + 1 }))}</span>` : ''}
      ${titleDef && hasText(m[titleDef.key]) ? `<div class="mech-principle">
        <span class="mech-principle-label">${esc(pick(titleDef.label))}</span>
        <p class="mech-principle-text">${esc(pick(m[titleDef.key]))}</p>
      </div>` : ''}
      <div class="mech-body">
        <div class="mech-steps">
          ${body.map(d => `<section class="mech-step">
            <h3>${d.icon ? icon(d.icon) : ''}${esc(pick(d.label))}</h3>
            <div class="info-text">${para(pick(m[d.key]))}</div>
          </section>`).join('')}
        </div>
        <div class="mech-media" hidden></div>
      </div>
    </div>`;
  }).join('');

  const questions = o.questions.map(q => pick(q)).filter(Boolean);
  const videos = (o.media.videos || []).filter(v => videoEmbed(v) || (v.type === 'file' && v.src));
  const sources = o.sources.filter(s => s && (s.title || s.url) && (!s.lang || s.lang === lang || s.lang === 'en'));

  const all = organismsFor(data, lang, h.id);
  const pos = all.findIndex(x => x.id === o.id);
  const prev = all[pos - 1], next = all[pos + 1];

  $('#app').innerHTML = `
  <article class="org">
    <section class="org-hero">
      <figure class="org-hero-media frame">${mainImage(o, { eager: true })}</figure>
      <div class="org-hero-info panel">
        <div class="meta-row">
          <a class="chip chip--hab" href="habitat.html?h=${h.id}"><i class="dot"></i>${esc(pick(h.name))}</a>
          ${o.status !== 'verified' ? `<span class="status" title="${esc(t('statusReviewHint'))}">${esc(t('statusReview'))}</span>` : ''}
        </div>
        <h1 class="org-name">${esc(pick(o.names))}</h1>
        ${names ? `<dl class="names">${names}</dl>` : ''}
        ${o.tags.length ? `<div class="chips">${o.tags.map(id => `<a class="chip" href="habitat.html?h=${h.id}&t=${id}">${esc(pick(data.tagById.get(id).name))}</a>`).join('')}</div>` : ''}
        ${highlight.map(d => `<div class="highlight">
          <span class="highlight-ico">${icon(d.icon || 'spark')}</span>
          <div><h2>${esc(pick(d.label))}</h2>${para(pick(o.sections[d.key]))}</div>
        </div>`).join('')}
      </div>
    </section>

    ${overview.length ? `<div class="org-overview">${overview.map(d => sectionCard(d, o.sections[d.key])).join('')}</div>` : ''}

    ${mechs.length ? `<section class="block block--mech">
      <h2 class="block-title">${icon('gear')}${esc(t(mechs.length > 1 ? 'mechanismsTitle' : 'mechanismTitle'))}</h2>
      ${mechHTML}
    </section>` : ''}

    ${questions.length ? `<section class="block">
      <h2 class="block-title">${icon('question')}${esc(t('questions'))}</h2>
      <ol class="questions">${questions.map(q => `<li>${esc(q)}</li>`).join('')}</ol>
    </section>` : ''}

    <section class="block block--gallery" hidden>
      <h2 class="block-title">${icon('image')}${esc(t('gallery'))}</h2>
      <div class="gallery"></div>
    </section>

    ${videos.length ? `<section class="block">
      <h2 class="block-title">${icon('film')}${esc(t('videos'))}</h2>
      <div class="videos">${videos.map((v, i) => {
        const title = pick(v.title);
        if (v.type === 'file') return `<figure class="video"><video controls preload="none" ${v.poster ? `poster="${esc(v.poster)}"` : ''} src="${esc(v.src)}"></video>${title ? `<figcaption>${esc(title)}</figcaption>` : ''}</figure>`;
        const thumb = videoThumb(v);
        return `<figure class="video"><button type="button" class="video-facade" data-v="${i}" aria-label="${esc(t('playVideo'))}${title ? `: ${esc(title)}` : ''}">
          ${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy">` : ''}<span class="video-play">${icon('play')}</span></button>
          ${title ? `<figcaption>${esc(title)}</figcaption>` : ''}</figure>`;
      }).join('')}</div>
    </section>` : ''}

    ${sources.length ? `<section class="block block--sources">
      <h2 class="block-title">${icon('book')}${esc(t('sources'))}</h2>
      <ol class="sources">${sources.map(s => `<li>
        ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener" dir="auto">${esc(s.title || s.url)}${icon('ext')}</a>` : `<span dir="auto">${esc(s.title)}</span>`}
        ${[s.publisher, s.year].filter(Boolean).length ? `<small dir="auto">${esc([s.publisher, s.year].filter(Boolean).join(', '))}</small>` : ''}
      </li>`).join('')}</ol>
    </section>` : ''}

    ${prev || next ? `<nav class="pager" aria-label="${esc(pick(h.name))}">
      ${prev ? `<a class="pager-link" href="organism.html?id=${prev.id}">${icon('back')}<span><small>${esc(t('prev'))}</small>${esc(pick(prev.names))}</span></a>` : '<span></span>'}
      ${next ? `<a class="pager-link pager-link--next" href="organism.html?id=${next.id}"><span><small>${esc(t('next'))}</small>${esc(pick(next.names))}</span>${icon('next')}</a>` : ''}
    </nav>` : ''}
  </article>
  <dialog class="lightbox"><button type="button" class="btn btn-icon lightbox-close" aria-label="${esc(t('close'))}">${icon('close')}</button><img alt=""><p class="lightbox-cap"></p></dialog>`;

  wirePlaceholders($('#app'), data.byId);
  scrollTo(0, 0);

  /* videos: load the player only when asked */
  $('#app').querySelectorAll('.video-facade').forEach(btn => btn.addEventListener('click', () => {
    const v = videos[Number(btn.dataset.v)];
    btn.outerHTML = `<iframe src="${esc(videoEmbed(v))}" title="${esc(pick(v.title))}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  }));

  /* images uploaded by file-name convention */
  const dir = organismDir(o);
  const [gallery, ...mechMedia] = await Promise.all([
    probeSeries(`${dir}gallery`),
    ...mechs.map((_, i) => Promise.all([probeSeries(`${dir}mechanism-${i + 1}-photo`), probeSeries(`${dir}mechanism-${i + 1}-diagram`)]))
  ]);
  if (gallery.length) {
    const block = $('.block--gallery');
    block.querySelector('.gallery').innerHTML = gallery.map(u => figure(o, u, '')).join('');
    block.hidden = false;
  }
  mechMedia.forEach(([photos, diagrams], i) => {
    if (!photos.length && !diagrams.length) return;
    const box = $(`.mech[data-mech="${i + 1}"] .mech-media`);
    box.innerHTML = [...diagrams.map(u => figure(o, u, 'diagram')), ...photos.map(u => figure(o, u, 'closeup'))].join('');
    box.hidden = false;
    box.closest('.mech-body').classList.add('has-media');
  });

  /* lightbox */
  const dlg = $('.lightbox');
  $('#app').onclick = e => {
    const b = e.target.closest('.fig-open');
    if (!b) return;
    dlg.querySelector('img').src = b.dataset.full;
    dlg.querySelector('img').alt = b.dataset.cap;
    dlg.querySelector('.lightbox-cap').textContent = b.dataset.cap;
    dlg.showModal();
  };
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.lightbox-close')) dlg.close(); });
});
