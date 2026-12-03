/* "Zoom into nature" – close-up photos with a magnifying viewer. */

import { esc } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { caption } from '../core/media.js';

export function renderZoom(panel, o, urls) {
  panel.innerHTML = `<p class="tool-hint">${esc(t('zoomHint'))}</p>
    <div class="zoom-grid">${urls.map(u => {
      const c = caption(o, u);
      return `<figure class="zoom-fig"><button type="button" class="zoom-open" data-src="${esc(u)}" data-cap="${esc(c.text)}" aria-label="${esc(c.text || t('toolZoom'))}">
        <img src="${esc(u)}" alt="${esc(c.text)}" loading="lazy" decoding="async"><span class="zoom-badge">${icon('zoom')}</span></button>
        ${c.text || c.credit ? `<figcaption>${esc(c.text)}${c.credit ? ` <small>${esc(c.credit)}</small>` : ''}</figcaption>` : ''}</figure>`;
    }).join('')}</div>`;
}

/* Viewer: each click zooms in (1× → 2× → 3× → 1×) around the clicked point; moving pans. */
export function wireZoomViewer(root) {
  const dlg = document.querySelector('.lightbox');
  const img = dlg.querySelector('img');
  const cap = dlg.querySelector('.lightbox-cap');
  let scale = 1;
  const setOrigin = e => {
    const r = img.getBoundingClientRect();
    img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('.zoom-open');
    if (!b) return;
    scale = 1; img.style.transform = ''; img.src = b.dataset.src; img.alt = b.dataset.cap; cap.textContent = b.dataset.cap;
    dlg.showModal();
  });
  img.addEventListener('click', e => {
    scale = scale >= 3 ? 1 : scale + 1;
    setOrigin(e);
    img.style.transform = scale > 1 ? `scale(${scale})` : '';
    dlg.classList.toggle('is-zoomed', scale > 1);
  });
  img.addEventListener('pointermove', e => { if (scale > 1) setOrigin(e); });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.lightbox-close')) dlg.close(); });
}
