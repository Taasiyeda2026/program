/* layers.js — layers list for the active screen: select, rename, reorder (drag or buttons), lock, hide, groups. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry, A = ADS.actions;
  const S = () => ADS.store, t = (k, v) => ADS.i18n.t(k, v), esc = U.esc;
  const Y = (ADS.layers = {});
  let body, dragId = null;

  Y.init = function (el) {
    body = el;
    const st = S();
    const r = U.debounce(Y.render, 30);
    st.on('change', r); st.on('selection', Y.render); st.on('active', Y.render); st.on('project', Y.render);
  };

  Y.render = function () {
    if (!body || !S().project) return;
    const st = S(), scr = st.screen();
    const list = scr.elements.slice().reverse();
    let h = '<div class="ui-layers-head"><b>' + esc(scr.name) + '</b><small>' + t('layers.count', { n: list.length }) + '</small></div>';
    if (!list.length) h += '<p class="ui-empty">' + t('layers.empty') + '</p>';
    h += '<ul class="ui-layers" role="listbox" aria-multiselectable="true" aria-label="' + esc(t('layers.tab')) + '">';
    const gcount = {};
    list.forEach((e) => { if (e.group) gcount[e.group] = (gcount[e.group] || 0) + 1; });
    list.forEach((e, i) => {
      const def = R.get(e.type), on = st.sel.includes(e.id);
      const cat = R.cats.find((c) => c.id === def.cat);
      h += '<li class="ui-layer' + (on ? ' on' : '') + (e.hidden ? ' off' : '') + (e.group ? ' grouped' : '') + '" role="option" aria-selected="' + on + '" draggable="true" data-id="' + e.id + '" tabindex="0">' +
        '<span class="ui-layer-ico">' + ADS.icon(cat ? cat.icon : 'star', 16) + '</span>' +
        '<span class="ui-layer-name">' + esc(e.name || def.name[ADS.i18n.lang]) + (e.group ? ' <small class="ui-gtag">' + ADS.icon('group', 11) + gcount[e.group] + '</small>' : '') + '</span>' +
        '<span class="ui-layer-act"><button type="button" data-up="' + e.id + '" aria-label="' + esc(t('act.forward')) + '"' + (i === 0 ? ' disabled' : '') + '>' + ADS.icon('chevron-up', 14) + '</button><button type="button" data-down="' + e.id + '" aria-label="' + esc(t('act.backward')) + '"' + (i === list.length - 1 ? ' disabled' : '') + '>' + ADS.icon('chevron-down', 14) + '</button>' +
        '<button type="button" data-lock="' + e.id + '" class="' + (e.locked ? 'on' : '') + '" aria-pressed="' + e.locked + '" aria-label="' + esc(t('act.lock')) + '">' + ADS.icon(e.locked ? 'lock' : 'unlock', 14) + '</button>' +
        '<button type="button" data-hide="' + e.id + '" class="' + (e.hidden ? 'on' : '') + '" aria-pressed="' + e.hidden + '" aria-label="' + esc(t('act.hide')) + '">' + ADS.icon(e.hidden ? 'eye-off' : 'eye', 14) + '</button></span></li>';
    });
    h += '</ul>';
    body.innerHTML = h;
    bind();
  };

  function bind() {
    const st = S();
    body.querySelectorAll('.ui-layer').forEach((li) => {
      const id = li.dataset.id;
      li.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        if (ADS.ui.mode !== 'edit') return;
        st.select([id], e.shiftKey || e.ctrlKey || e.metaKey ? 'toggle' : undefined);
      });
      li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); st.select([id]); } });
      li.addEventListener('dblclick', () => {
        const hit = st.findEl(id); if (!hit) return;
        const nm = li.querySelector('.ui-layer-name');
        const inp = document.createElement('input'); inp.className = 'ui-input'; inp.value = hit.el.name || R.get(hit.el.type).name[ADS.i18n.lang];
        nm.replaceChildren(inp); inp.focus(); inp.select();
        const done = (ok) => { if (ok) A.rename(id, inp.value); Y.render(); };
        inp.addEventListener('blur', () => done(true));
        inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); else if (e.key === 'Escape') { inp.value = hit.el.name; done(false); } });
      });
      li.addEventListener('dragstart', (e) => { dragId = id; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', id); } catch (x) { /* ignore */ } li.classList.add('dragging'); });
      li.addEventListener('dragend', () => { dragId = null; li.classList.remove('dragging'); body.querySelectorAll('.drop-t,.drop-b').forEach((n) => n.classList.remove('drop-t', 'drop-b')); });
      li.addEventListener('dragover', (e) => { if (!dragId || dragId === id) return; e.preventDefault(); const r = li.getBoundingClientRect(), top = e.clientY < r.top + r.height / 2; li.classList.toggle('drop-t', top); li.classList.toggle('drop-b', !top); });
      li.addEventListener('dragleave', () => li.classList.remove('drop-t', 'drop-b'));
      li.addEventListener('drop', (e) => {
        e.preventDefault();
        if (!dragId || dragId === id) return;
        const scr = st.screen(), tgtIdx = scr.elements.findIndex((x) => x.id === id), srcIdx = scr.elements.findIndex((x) => x.id === dragId);
        const r = li.getBoundingClientRect(), above = e.clientY < r.top + r.height / 2; // the list is reversed: "above" = higher z-index
        let idx = above ? tgtIdx + 1 : tgtIdx;
        if (srcIdx < idx) idx -= 1;
        A.moveTo(dragId, idx);
      });
    });
    const oneStep = (id, dir) => { const scr = st.screen(), i = scr.elements.findIndex((x) => x.id === id); A.moveTo(id, i + dir); st.select([id]); };
    body.querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => oneStep(b.dataset.up, 1)));
    body.querySelectorAll('[data-down]').forEach((b) => b.addEventListener('click', () => oneStep(b.dataset.down, -1)));
    body.querySelectorAll('[data-lock]').forEach((b) => b.addEventListener('click', () => A.toggle('locked', [b.dataset.lock])));
    body.querySelectorAll('[data-hide]').forEach((b) => b.addEventListener('click', () => A.toggle('hidden', [b.dataset.hide])));
  }
})();
