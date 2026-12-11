/* screens.js — bottom strip: real thumbnails of every screen, create / duplicate / delete / rename / reorder / start screen. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry;
  const S = () => ADS.store, t = (k, v) => ADS.i18n.t(k, v), esc = U.esc;
  const M = (ADS.screens = {});
  let bar, railSignature = '', dragSid = null, dropSid = null;
  const sigs = new Map();
  const THUMB_WIDE = 44, THUMB_COMPACT = 26;
  const narrow = matchMedia('(max-width: 760px)');

  M.init = function (el) {
    bar = el;
    const st = S();
    const upd = U.debounce(M.render, 60);
    st.on('project', () => { sigs.clear(); railSignature = ''; M.render(); });
    st.on('change', upd); st.on('active', M.render); st.on('live', U.debounce(M.render, 200));
    st.on('ui', () => {
      const scale = bar.querySelector('#scrZoom');
      if (scale) scale.value = Math.round(ADS.ui.zoom * 100);
      const all = bar.querySelector('#scrAll');
      if (all) all.setAttribute('aria-pressed', ADS.ui.multi);
    });
    narrow.addEventListener('change', M.render);
  };

  function updateThumbnails(project, width) {
    const screens = new Map(project.screens.map((screen) => [screen.id, screen]));
    const styles = JSON.stringify([project.brand, project.device.statusBar, project.lang, width]);
    const scale = width / 390;
    bar.querySelectorAll('[data-thumb]').forEach((box) => {
      const screen = screens.get(box.dataset.thumb);
      const signature = JSON.stringify(screen) + styles;
      if (sigs.get(screen.id) === signature && box.firstElementChild) return;
      sigs.set(screen.id, signature);
      box.innerHTML = '<span class="ads-screen" style="' + esc(R.screenStyle(screen, project)) + ';transform:scale(' + scale +
        ');transform-origin:0 0;direction:rtl">' + R.screenHTML(screen, project, { mode: 'static' }) + '</span>';
    });
    sigs.forEach((_, id) => { if (!screens.has(id)) sigs.delete(id); });
  }

  /* highlight the thumbnail a dragged selection is hovering over (see drag-resize.js) */
  M.setDrop = function (sid) {
    dropSid = sid || null;
    if (bar) bar.querySelectorAll('.ui-scr').forEach((n) => n.classList.toggle('drop', n.dataset.sid === dropSid));
  };

  M.render = function () {
    if (!bar || !S().project) return;
    const st = S(), p = st.project;
    const condensed = narrow.matches || document.body.classList.contains('screens-condensed');
    const TW = condensed ? THUMB_COMPACT : THUMB_WIDE, TH = Math.round(TW * 844 / 390);
    const brokenLinks = new Map();
    ADS.proto.analyze(p).broken.forEach(link => { brokenLinks.set(link.from, (brokenLinks.get(link.from) || 0) + 1); });
    const signature = JSON.stringify([p.id, ADS.i18n.lang, condensed, st.activeId, p.startScreenId,
      p.screens.map(s => [s.id, s.name, brokenLinks.get(s.id)])]);
    if (signature === railSignature) {
      updateThumbnails(p, TW);
      return;
    }
    railSignature = signature;
    let h = '<strong class="ui-scr-heading">' + ADS.icon('layers', 24) + esc(t('screen.strip', { n: p.screens.length })) + '</strong>' +
      '<div class="ui-scr-list" id="scrList" role="list">';
    p.screens.forEach((s, i) => {
      const active = s.id === st.activeId, start = s.id === p.startScreenId;
      const broken = brokenLinks.get(s.id) || 0;
      h += '<div class="ui-scr' + (active ? ' on' : '') + '" role="listitem" draggable="true" data-sid="' + s.id + '">' +
        '<button type="button" class="ui-scr-thumb" data-open="' + s.id + '" aria-label="' + esc(t('screen.open', { name: s.name })) + '" aria-current="' + active + '"><span class="ui-scr-box" style="width:' + TW + 'px;height:' + TH + 'px" data-thumb="' + s.id + '"></span>' + (start ? '<span class="ui-scr-flag" title="' + esc(t('screen.start')) + '">' + ADS.icon('star', 11) + '</span>' : '') + (broken ? '<span class="ui-scr-warn" title="' + esc(t('links.brokencount', { n: broken })) + '">!</span>' : '') + '</button>' +
        '<div class="ui-scr-meta"><span class="ui-scr-num">' + (i + 1) + '</span><span class="ui-scr-name">' + esc(s.name) + '</span><button type="button" class="ui-scr-more" data-more="' + s.id + '" aria-haspopup="true" aria-label="' + esc(t('screen.menu', { name: s.name })) + '">' + ADS.icon('dots', 16) + '</button></div></div>';
    });
    h += '<button type="button" class="ui-scr-add" id="scrAdd" aria-label="' + esc(t('screen.add')) + '">' + ADS.icon('plus', 22) + '<span>' + t('screen.add') + '</span></button></div>';
    const zoom = Math.round(ADS.ui.zoom * 100);
    const tools = '<div class="ui-scr-tools"><label class="ui-scr-zoom"><span class="sr-only">' + esc(t('screen.zoom')) + '</span>' +
      '<input id="scrZoom" type="range" min="20" max="250" value="' + zoom + '"></label>' +
      '<button type="button" id="scrAll" aria-label="' + esc(t('tb.multi')) + '" aria-pressed="' + ADS.ui.multi + '">' + ADS.icon('grid', 20) + '</button>' +
      '<button type="button" id="scrCompact" aria-label="' + esc(t('screen.condense')) + '" aria-pressed="' + document.body.classList.contains('screens-condensed') + '">' +
      ADS.icon(condensed ? 'chevron-up' : 'chevron-down', 16) + '</button></div>';
    const previousScroll = bar.querySelector('#scrList')?.scrollLeft;
    bar.innerHTML = h + tools;
    if (previousScroll) bar.querySelector('#scrList').scrollLeft = previousScroll;
    updateThumbnails(p, TW);
    bind();
    if (dropSid) M.setDrop(dropSid);
  };

  function bind() {
    const st = S();
    bar.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => st.setActive(b.dataset.open)));
    bar.querySelector('#scrAdd').addEventListener('click', () => M.add());
    bar.querySelector('#scrZoom').addEventListener('input', event => ADS.canvas.setZoom(Number(event.target.value) / 100));
    bar.querySelector('#scrAll').addEventListener('click', () => ADS.canvas.setMulti(!ADS.ui.multi));
    bar.querySelector('#scrCompact').addEventListener('click', () => {
      document.body.classList.toggle('screens-condensed');
      M.render();
      ADS.canvas.fit();
      bar.querySelector('#scrCompact').focus();
    });
    bar.querySelectorAll('[data-more]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openMenu(b, b.dataset.more); }));
    bar.querySelectorAll('.ui-scr').forEach((c) => {
      const id = c.dataset.sid;
      c.addEventListener('contextmenu', (e) => { e.preventDefault(); openMenu(c.querySelector('[data-more]'), id); });
      c.addEventListener('dragstart', (e) => { dragSid = id; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', id); } catch (x) { /* ignore */ } c.classList.add('dragging'); });
      c.addEventListener('dragend', () => { dragSid = null; bar.querySelectorAll('.dragging,.drop-t,.drop-b').forEach((n) => n.classList.remove('dragging', 'drop-t', 'drop-b')); });
      c.addEventListener('dragover', (e) => { if (!dragSid || dragSid === id) return; e.preventDefault(); const r = c.getBoundingClientRect(); const before = e.clientX > r.left + r.width / 2; c.classList.toggle('drop-t', before); c.classList.toggle('drop-b', !before); });
      c.addEventListener('dragleave', () => c.classList.remove('drop-t', 'drop-b'));
      c.addEventListener('drop', (e) => {
        e.preventDefault(); if (!dragSid || dragSid === id) return;
        const r = c.getBoundingClientRect(), before = e.clientX > r.left + r.width / 2; // RTL: right half = earlier
        M.moveTo(dragSid, id, before);
      });
    });
  }

  function openMenu(anchor, sid) {
    const st = S(), p = st.project, i = p.screens.findIndex((s) => s.id === sid);
    ADS.menu.open(anchor, [
      { label: t('screen.rename'), icon: 'pencil', run: () => M.rename(sid) },
      { label: t('screen.duplicate'), icon: 'copy', run: () => M.duplicate(sid) },
      { label: t('screen.setstart'), icon: 'flag', run: () => M.setStart(sid), disabled: p.startScreenId === sid },
      { label: t('screen.earlier'), icon: 'arrow-right', run: () => M.move(sid, -1), disabled: i === 0 },
      { label: t('screen.later'), icon: 'arrow-left', run: () => M.move(sid, 1), disabled: i === p.screens.length - 1 },
      { label: t('screen.delete'), icon: 'trash', danger: true, run: () => M.remove(sid), disabled: p.screens.length < 2 },
    ]);
  }

  /* ---------- operations ---------- */
  function nextName() {
    const p = S().project; let n = p.screens.length + 1;
    while (p.screens.some((s) => s.name === t('screen.n', { n }))) n++;
    return t('screen.n', { n });
  }
  M.add = function (opts) {
    const st = S(), p = st.project;
    if (p.screens.length >= st.LIMITS.screens) { ADS.toast(t('toast.screenlimit')); return null; }
    const scr = st.newScreen(opts && opts.name || nextName());
    if (opts && opts.elements) scr.elements = opts.elements;
    if (opts && opts.bg) scr.bg = opts.bg;
    if (opts && opts.finish) scr.finish = opts.finish;
    const at = p.screens.findIndex((s) => s.id === st.activeId);
    st.change('add screen', () => { p.screens.splice(at + 1, 0, scr); }, { scope: 'screens' });
    st.setActive(scr.id);
    return scr;
  };
  M.duplicate = function (sid) {
    const st = S(), p = st.project;
    if (p.screens.length >= st.LIMITS.screens) { ADS.toast(t('toast.screenlimit')); return; }
    const src = p.screens.find((s) => s.id === sid); if (!src) return;
    const copy = U.clone(src); copy.id = U.uid('scr_'); copy.name = (src.name + ' ' + t('screen.copy')).slice(0, 80);
    const gm = {}, mg = (g) => (g == null ? null : (gm[g] = gm[g] || U.uid('grp_')));
    copy.elements.forEach((e) => { e.id = U.uid('el_'); e.group = mg(e.group); });
    const og = copy.groups || {}; copy.groups = {};
    Object.keys(og).forEach((g) => { copy.groups[mg(g)] = mg(og[g]); });
    const at = p.screens.findIndex((s) => s.id === sid);
    st.change('duplicate screen', () => { p.screens.splice(at + 1, 0, copy); }, { scope: 'screens' });
    st.setActive(copy.id);
  };
  M.remove = function (sid) {
    const st = S(), p = st.project;
    if (p.screens.length < 2) return;
    const src = p.screens.find((s) => s.id === sid); if (!src) return;
    const doIt = () => {
      let cleared = 0;
      const idx = p.screens.findIndex((s) => s.id === sid);
      st.change('delete screen', () => {
        p.screens.splice(idx, 1);
        p.screens.forEach((s) => s.elements.forEach((e) => {
          if (e.link && e.link.type === 'screen' && e.link.target === sid) { e.link = null; cleared++; }
          if (e.itemTargets) e.itemTargets = e.itemTargets.map((x) => (x === sid ? (cleared++, '') : x));
        }));
        if (p.startScreenId === sid) p.startScreenId = p.screens[0].id;
      }, { scope: 'screens' });
      if (st.activeId === sid || !p.screens.some((s) => s.id === st.activeId)) st.setActive(p.screens[Math.min(idx, p.screens.length - 1)].id);
      if (cleared) ADS.toast(t('toast.linkscleared', { n: cleared }));
    };
    if (src.elements.length) ADS.modal.confirm({ title: t('screen.delete'), text: t('screen.deleteconfirm', { name: src.name }), ok: t('screen.delete'), danger: true }).then((y) => y && doIt());
    else doIt();
  };
  M.rename = function (sid) {
    const st = S(), s = st.project.screens.find((x) => x.id === sid); if (!s) return;
    ADS.modal.prompt({ title: t('screen.rename'), label: t('prop.screenname'), value: s.name, max: 80 }).then((v) => {
      if (v == null) return; v = v.trim(); if (!v) return;
      st.change('rename screen', () => { s.name = v; }, { scope: 'screens' });
    });
  };
  M.setStart = function (sid) { S().change('start screen', () => { S().project.startScreenId = sid; }, { scope: 'screens' }); };
  M.move = function (sid, dir) {
    const st = S(), a = st.project.screens, i = a.findIndex((s) => s.id === sid), j = i + dir;
    if (i < 0 || j < 0 || j >= a.length) return;
    st.change('reorder screen', () => { const [s] = a.splice(i, 1); a.splice(j, 0, s); }, { scope: 'screens' });
  };
  M.moveTo = function (sid, targetId, before) {
    const st = S(), a = st.project.screens;
    const i = a.findIndex((s) => s.id === sid); let j = a.findIndex((s) => s.id === targetId);
    if (i < 0 || j < 0) return;
    st.change('reorder screen', () => { const [s] = a.splice(i, 1); j = a.findIndex((x) => x.id === targetId); a.splice(before ? j : j + 1, 0, s); }, { scope: 'screens' });
  };

  /* ---------- templates ---------- */
  M.addTemplate = function (tid) {
    const tp = ADS.templates.build(tid, S().project);
    const scr = M.add(tp);
    if (scr) ADS.toast(t('toast.tpladded'));
  };
  M.replaceWithTemplate = function (tid) {
    const st = S(), scr = st.screen();
    const apply = () => { const tp = ADS.templates.build(tid, st.project); st.change('template', () => { scr.elements = tp.elements; scr.groups = {}; scr.bg = tp.bg; scr.finish = tp.finish; }, { scope: 'elements' }); st.select([]); };
    if (scr.elements.length) ADS.modal.confirm({ title: t('tpl.replace'), text: t('tpl.replaceconfirm'), ok: t('tpl.replace') }).then((y) => y && apply());
    else apply();
  };
})();
