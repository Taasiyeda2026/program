/* screens.js — bottom strip: real thumbnails of every screen, create / duplicate / delete / rename / reorder / start screen. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry;
  const S = () => ADS.store, t = (k, v) => ADS.i18n.t(k, v), esc = U.esc;
  const M = (ADS.screens = {});
  let bar, dragSid = null, dropSid = null;
  const sigs = new Map();
  const TW = 28, TH = Math.round(28 * 844 / 390);   // thumbnail box

  M.init = function (el) {
    bar = el;
    const st = S();
    const upd = U.debounce(M.render, 60);
    st.on('project', () => { sigs.clear(); M.render(); });
    st.on('change', upd); st.on('active', M.render); st.on('live', U.debounce(M.render, 200));
  };

  function sig(s, p) { return JSON.stringify([s, p.brand.palette, p.device.statusBar, p.lang]); }

  /* highlight the thumbnail a dragged selection is hovering over (see drag-resize.js) */
  M.setDrop = function (sid) {
    dropSid = sid || null;
    if (bar) bar.querySelectorAll('.ui-scr').forEach((n) => n.classList.toggle('drop', n.dataset.sid === dropSid));
  };

  M.render = function () {
    if (!bar || !S().project) return;
    const st = S(), p = st.project;
    let h = '<div class="ui-scr-list" id="scrList" role="list">';
    p.screens.forEach((s, i) => {
      const active = s.id === st.activeId, start = s.id === p.startScreenId;
      const broken = ADS.proto ? ADS.proto.brokenCount(s) : 0;
      h += '<div class="ui-scr' + (active ? ' on' : '') + '" role="listitem" draggable="true" data-sid="' + s.id + '">' +
        '<button type="button" class="ui-scr-thumb" data-open="' + s.id + '" aria-label="' + esc(t('screen.open', { name: s.name })) + '" aria-current="' + active + '"><span class="ui-scr-box" style="width:' + TW + 'px;height:' + TH + 'px" data-thumb="' + s.id + '"></span>' + (start ? '<span class="ui-scr-flag" title="' + esc(t('screen.start')) + '">★</span>' : '') + (broken ? '<span class="ui-scr-warn" title="' + esc(t('links.brokencount', { n: broken })) + '">!</span>' : '') + '</button>' +
        '<div class="ui-scr-meta"><span class="ui-scr-num">' + (i + 1) + '</span><span class="ui-scr-name">' + esc(s.name) + '</span><button type="button" class="ui-scr-more" data-more="' + s.id + '" aria-haspopup="true" aria-label="' + esc(t('screen.menu', { name: s.name })) + '">' + ADS.icon('dots', 16) + '</button></div></div>';
    });
    h += '<button type="button" class="ui-scr-add" id="scrAdd" aria-label="' + esc(t('screen.add')) + '">' + ADS.icon('plus', 22) + '<span>' + t('screen.add') + '</span></button></div>';
    bar.innerHTML = h;
    // thumbnails (real renders of the screens)
    bar.querySelectorAll('[data-thumb]').forEach((box) => {
      const s = p.screens.find((x) => x.id === box.dataset.thumb); if (!s) return;
      const k = TW / 390;
      box.innerHTML = '<span class="ads-screen" style="' + R.screenStyle(s, p) + ';transform:scale(' + k + ');transform-origin:0 0;direction:rtl">' + R.screenHTML(s, p, { mode: 'static' }) + '</span>';
    });
    bind();
    if (dropSid) M.setDrop(dropSid);
  };

  function bind() {
    const st = S();
    bar.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => st.setActive(b.dataset.open)));
    bar.querySelector('#scrAdd').addEventListener('click', () => M.add());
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
    const scr = M.add({ name: tp.name, elements: tp.elements, bg: tp.bg });
    if (scr) ADS.toast(t('toast.tpladded'));
  };
  M.replaceWithTemplate = function (tid) {
    const st = S(), scr = st.screen();
    const apply = () => { const tp = ADS.templates.build(tid, st.project); st.change('template', () => { scr.elements = tp.elements; scr.groups = {}; scr.bg = tp.bg; }, { scope: 'elements' }); st.select([]); };
    if (scr.elements.length) ADS.modal.confirm({ title: t('tpl.replace'), text: t('tpl.replaceconfirm'), ok: t('tpl.replace') }).then((y) => y && apply());
    else apply();
  };
})();
