/* One research-page template for every organism (organism.html?id=<id>).
   Everything shown comes from data/organisms.json; parts without content are not rendered. */

import { boot, setTitle } from '../core/boot.js';
import { $, esc, params } from '../core/dom.js';
import { getLang, pick, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { organismsFor, isAvailable } from '../core/data.js';
import { renderHeader, renderScene, applyTheme } from '../core/ui.js';
import { mainImage, wirePlaceholders, probeSeries, organismZoomPrefix, videoEmbed, videoThumb } from '../core/media.js';
import { renderZones } from '../components/zones.js';
import { renderSteps } from '../components/steps.js';
import { renderQuiz } from '../components/quiz.js';
import { renderNotebook } from '../components/notebook.js';
import { renderZoom, wireZoomViewer } from '../components/zoom.js';
import { glossaryPanel, wireTermPopover } from '../components/glossary.js';

let stopSteps = () => {};

/* the researcher's toolbox, drawn closed; the lid swings open with the box */
const TOOLBOX_ART = `<svg viewBox="0 0 120 92" class="toolbox-svg">
  <path class="tb-handle" d="M44 22V13a5 5 0 015-5h22a5 5 0 015 5v9" fill="none" stroke-width="6" stroke-linecap="round"/>
  <g class="tb-tools"><rect x="30" y="20" width="7" height="20" rx="2"/><rect x="52" y="16" width="5" height="24" rx="2"/><path d="M76 40V22l6-6 6 6v18z"/></g>
  <rect class="tb-body" x="10" y="40" width="100" height="46" rx="7"/>
  <rect class="tb-band" x="10" y="52" width="100" height="5"/>
  <g class="tb-lid"><rect x="6" y="24" width="108" height="20" rx="6"/><rect class="tb-lid-shine" x="12" y="28" width="96" height="3" rx="1.5"/></g>
  <rect class="tb-latch" x="27" y="40" width="12" height="12" rx="2.5"/><rect class="tb-latch" x="81" y="40" width="12" height="12" rx="2.5"/>
</svg>`;

boot(async data => {
  stopSteps();
  const lang = getLang();
  const o = data.byId.get(params().get('id') || '');
  const h = o ? data.habitatById.get(o.habitat) : null;

  applyTheme(h);
  renderScene(h, { dim: true });
  renderHeader(data, {
    current: h ? h.id : '',
    back: h
      ? { href: `habitat.html?h=${h.id}`, label: t('navBackHabitat', { name: pick(h.name) }), text: pick(h.name) }
      : { href: 'index.html', label: t('navHome') }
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

  const teaser = pick(o.teaser);
  const idFields = data.structure.idCard.filter(f => pick(o.idCard[f.key]));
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
        <div class="org-titles">
          <h1 class="org-name">${esc(pick(o.names))}</h1>
          <p class="org-sub">${o.names.en ? `<span lang="en" dir="ltr">${esc(o.names.en)}</span>` : ''}${o.names.en && o.names.scientific ? '<i aria-hidden="true">·</i>' : ''}${o.names.scientific ? `<span class="sci" lang="la">${esc(o.names.scientific)}</span>` : ''}</p>
        </div>
        ${teaser ? `<p class="org-teaser">${esc(teaser)}</p>` : ''}
        ${o.tags.length ? `<div class="chips">${o.tags.map(id => `<a class="chip" href="habitat.html?h=${h.id}&t=${id}">${esc(pick(data.tagById.get(id).name))}</a>`).join('')}</div>` : ''}
        ${idFields.length ? `<section class="idcard" aria-label="${esc(t('idCardTitle'))}">
          <h2 class="idcard-title">${icon('idcard')}${esc(t('idCardTitle'))}</h2>
          <dl class="idcard-grid">${idFields.map(f => `<div class="idcard-item">
            <span class="idcard-ico">${icon(f.icon)}</span><dt>${esc(pick(f.label))}</dt><dd>${esc(pick(o.idCard[f.key]))}</dd></div>`).join('')}</dl>
        </section>` : ''}
      </div>
    </section>

    <section class="block discover" id="discover"></section>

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

    <section class="block toolbox" id="tools">
      <h2 class="toolbox-head">
        <button type="button" class="toolbox-lid" aria-expanded="false" aria-controls="toolbox-inside">
          <span class="toolbox-art" aria-hidden="true">${TOOLBOX_ART}</span>
          <span class="toolbox-text">
            <span class="toolbox-title">${esc(t('toolsTitle'))}</span>
            <span class="toolbox-hint" data-open="${esc(t('toolsClose'))}" data-closed="${esc(t('toolsOpen'))}">${esc(t('toolsOpen'))}</span>
            <span class="toolbox-list"></span>
          </span>
          <span class="toolbox-caret" aria-hidden="true">${icon('next')}</span>
        </button>
      </h2>
      <div class="toolbox-inside" id="toolbox-inside" hidden>
        <div class="tool-tabs" role="tablist"></div>
        <div class="tool-panels"></div>
      </div>
    </section>

    ${prev || next ? `<nav class="pager" aria-label="${esc(pick(h.name))}">
      ${prev ? `<a class="pager-link" href="organism.html?id=${prev.id}" aria-label="${esc(t('prev'))}: ${esc(pick(prev.names))}" title="${esc(t('prev'))}: ${esc(pick(prev.names))}">${icon('back')}</a>` : '<span></span>'}
      ${next ? `<a class="pager-link pager-link--next" href="organism.html?id=${next.id}" aria-label="${esc(t('next'))}: ${esc(pick(next.names))}" title="${esc(t('next'))}: ${esc(pick(next.names))}">${icon('next')}</a>` : ''}
    </nav>` : ''}
  </article>
  <dialog class="lightbox"><button type="button" class="btn btn-icon lightbox-close" aria-label="${esc(t('close'))}">${icon('close')}</button><img alt=""><p class="lightbox-cap"></p></dialog>`;

  wirePlaceholders($('#app'), data.byId);

  /* discovery zones (selected zone is kept in the URL hash) */
  renderZones($('#discover'), o, data.structure, lang, location.hash.slice(1));
  wireTermPopover($('#app'), o.glossary, lang);

  /* researcher's toolkit: only tools that have content (the notebook always does) */
  const tools = [];
  const addTool = (key, ico, render) => tools.push({ key, ico, render });
  if (o.steps.some(s => pick(s.title, lang) && pick(s.text, lang))) addTool('toolSteps', 'steps', p => { stopSteps = renderSteps(p, o, lang); });
  if (o.glossary.some(g => pick(g.term, lang) && pick(g.def, lang))) addTool('toolGlossary', 'book', p => { p.innerHTML = glossaryPanel(o.glossary, lang); });
  if (o.quiz.some(q => pick(q.q, lang))) addTool('toolQuiz', 'quiz', p => renderQuiz(p, o, lang));
  addTool('toolNotebook', 'notebook', p => renderNotebook(p, o));

  const tabsEl = $('.tool-tabs'), panelsEl = $('.tool-panels');
  const drawTabs = () => {
    tabsEl.innerHTML = tools.map((tl, i) => `<button type="button" class="tool-tab" role="tab" id="tt-${tl.key}" aria-controls="tp-${tl.key}" data-i="${i}">${icon(tl.ico)}<span>${esc(t(tl.key))}</span></button>`).join('');
    panelsEl.innerHTML = tools.map(tl => `<div class="tool-panel" role="tabpanel" id="tp-${tl.key}" aria-labelledby="tt-${tl.key}" hidden></div>`).join('');
    tools.forEach(tl => tl.render(panelsEl.querySelector(`#tp-${tl.key}`)));
    $('.toolbox-list').innerHTML = tools.map(tl => `<span>${icon(tl.ico)}${esc(t(tl.key))}</span>`).join('');
  };
  const openTool = i => {
    [...tabsEl.children].forEach((b, j) => b.setAttribute('aria-selected', String(j === i)));
    [...panelsEl.children].forEach((p, j) => { p.hidden = j !== i; });
    if (tools[i].key !== 'toolSteps') stopSteps();
  };
  tabsEl.addEventListener('click', e => { const b = e.target.closest('.tool-tab'); if (b) openTool(Number(b.dataset.i)); });
  drawTabs();
  openTool(0);

  /* the box opens and closes; closing it stops a playing sequence */
  const box = $('.toolbox'), lid = $('.toolbox-lid'), inside = $('#toolbox-inside'), hint = $('.toolbox-hint');
  lid.addEventListener('click', () => {
    const open = lid.getAttribute('aria-expanded') !== 'true';
    lid.setAttribute('aria-expanded', String(open));
    box.classList.toggle('is-open', open);
    inside.hidden = !open;
    hint.textContent = open ? hint.dataset.open : hint.dataset.closed;
    if (!open) stopSteps();
  });

  /* videos load only when asked */
  $('#app').querySelectorAll('.video-facade').forEach(btn => btn.addEventListener('click', () => {
    const v = videos[Number(btn.dataset.v)];
    btn.outerHTML = `<iframe src="${esc(videoEmbed(v))}" title="${esc(pick(v.title))}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  }));

  /* close-ups appear as a tool once uploaded */
  wireZoomViewer($('#app'));
  const zooms = await probeSeries(organismZoomPrefix(o));
  if (zooms.length && $('.tool-tabs') === tabsEl) {
    const current = [...tabsEl.children].findIndex(b => b.getAttribute('aria-selected') === 'true');
    tools.splice(1, 0, { key: 'toolZoom', ico: 'zoom', render: p => renderZoom(p, o, zooms) });
    stopSteps();
    drawTabs();
    openTool(current >= 1 ? current + 1 : current);
  }
});
