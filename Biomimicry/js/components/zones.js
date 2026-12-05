/* The ten discovery zones: navigation cards + one reading panel, with explore progress. */

import { esc } from '../core/dom.js';
import { pick, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { explored, markExplored } from '../core/store.js';
import { linkTerms } from './glossary.js';

/* "Label: value" lines (e.g. the mechanism ID card) become a definition list. */
export function zoneBody(text, o, lang, key) {
  if (key === 'didYouKnow' || key === 'think') {
    const stored = o.zones[key]?.[lang];
    const items = Array.isArray(stored) ? stored : String(text).split(/\n+/).filter(Boolean);
    const tag = key === 'think' ? 'ol' : 'ul';
    const used = new Set();
    return `<${tag} class="zone-items zone-items--${key}">${items.map(item => `<li>${linkTerms(item, o.glossary, lang, used)}</li>`).join('')}</${tag}>`;
  }
  const lines = (key === 'mechanismId' ? text.replace(/([.!؟。])\s+(?=[^.!?؟:\n：]{1,32}[:：]\s*)/gu, '$1\n') : text).split('\n').map(s => s.trim()).filter(Boolean);
  const used = new Set();
  const isList = lines.length > 1 && lines.every(l => /^[^:：]{1,32}[:：]\s*\S/.test(l));
  if (isList) {
    return `<dl class="zone-id">${lines.map(l => {
      const i = l.search(/[:：]/);
      return `<div><dt>${esc(l.slice(0, i).trim())}</dt><dd>${linkTerms(l.slice(i + 1).trim(), o.glossary, lang, used)}</dd></div>`;
    }).join('')}</dl>`;
  }
  return text.split(/\n{2,}/).map(p => `<p>${linkTerms(p.replace(/\n/g, ' '), o.glossary, lang, used)}</p>`).join('');
}

const ring = (done, total) => {
  const c = 2 * Math.PI * 16, f = total ? done / total : 0;
  return `<svg class="ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" class="ring-bg"/>
    <circle cx="20" cy="20" r="16" class="ring-fg" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}"/></svg>`;
};

export function renderZones(host, o, structure, lang, initial) {
  const zones = structure.zones.filter(z => pick(o.zones[z.key], lang));
  if (!zones.length) { host.remove(); return; }
  let current = Math.max(0, zones.findIndex(z => z.key === initial));

  host.innerHTML = `
    <header class="discover-head">
      <h2 class="block-title">${icon('compass')}${esc(t('zonesTitle'))}</h2>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${zones.length}"></div>
    </header>
    <div class="zone-nav" role="tablist" aria-label="${esc(t('zonesTitle'))}">
      ${zones.map((z, i) => `<button type="button" class="zone-tab" role="tab" id="zt-${z.key}" aria-controls="zone-reader"
          data-i="${i}" style="--zc:${z.color}">
        <span class="zone-ico">${icon(z.icon)}</span><span class="zone-name">${esc(pick(z.label))}</span>
        <span class="zone-check" aria-hidden="true">${icon('check')}</span></button>`).join('')}
    </div>
    <article class="zone-reader" id="zone-reader" role="tabpanel" aria-live="polite"></article>`;

  const reader = host.querySelector('.zone-reader');
  const tabs = [...host.querySelectorAll('.zone-tab')];

  const paintProgress = () => {
    const done = explored(o.id);
    const n = zones.filter(z => done.has(z.key)).length;
    tabs.forEach((b, i) => b.classList.toggle('is-explored', done.has(zones[i].key)));
    const p = host.querySelector('.progress');
    p.setAttribute('aria-valuenow', String(n));
    p.classList.toggle('is-done', n === zones.length);
    p.innerHTML = `${ring(n, zones.length)}<span>${esc(n === zones.length ? t('progressDone') : t('progress', { n, total: zones.length }))}</span>`;
  };

  const show = (i, focus = false) => {
    current = (i + zones.length) % zones.length;
    const z = zones[current];
    tabs.forEach((b, j) => { b.setAttribute('aria-selected', String(j === current)); b.tabIndex = j === current ? 0 : -1; });
    reader.style.setProperty('--zc', z.color);
    reader.setAttribute('aria-labelledby', `zt-${z.key}`);
    reader.innerHTML = `
      <header class="zone-reader-head">
        <span class="zone-ico zone-ico--lg">${icon(z.icon)}</span>
        <h3>${esc(pick(z.label))}</h3>
        <span class="zone-count">${current + 1}/${zones.length}</span>
      </header>
      <div class="zone-text${z.key === 'think' ? ' zone-text--think' : ''}">${zoneBody(pick(o.zones[z.key], lang), o, lang, z.key)}</div>
      <footer class="zone-reader-foot">
        <button type="button" class="btn btn-sm btn-icon" data-step="-1" aria-label="${esc(t('prevZone'))}" title="${esc(t('prevZone'))}">${icon('back')}</button>
        <button type="button" class="btn btn-sm btn-icon btn-zone" data-step="1" aria-label="${esc(t('nextZone'))}" title="${esc(t('nextZone'))}">${icon('next')}</button>
      </footer>`;
    markExplored(o.id, z.key);
    paintProgress();
    history.replaceState(null, '', `${location.pathname}${location.search}#${z.key}`);
    if (focus) {
      tabs[current].focus({ preventScroll: true });
      const r = reader.getBoundingClientRect();
      if (r.top < 70 || r.top > innerHeight * 0.6) reader.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  host.addEventListener('click', e => {
    const tab = e.target.closest('.zone-tab');
    if (tab) { show(Number(tab.dataset.i)); return; }
    const step = e.target.closest('[data-step]');
    if (step && reader.contains(step)) show(current + Number(step.dataset.step), true);
  });
  host.querySelector('.zone-nav').addEventListener('keydown', e => {
    const d = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    show(current + d, false);
    tabs[current].focus();
  });

  show(current);
}
