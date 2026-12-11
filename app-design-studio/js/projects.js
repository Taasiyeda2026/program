/* projects.js — project management dialog: open, rename, duplicate, export one project, restore points ("previous versions"),
   move to "recently deleted" (kept 30 days, restorable) and delete for good. All data comes from storage.js. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, esc = U.esc;
  const t = (k, v) => ADS.i18n.t(k, v);
  const S = () => ADS.store;
  const fmt = (iso) => { try { return new Date(iso).toLocaleString(ADS.i18n.lang === 'ar' ? 'ar' : 'he-IL', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return ''; } };
  const ib = (a, ico, label, cls) => '<button type="button" class="ui-btn sm ' + (cls || 'ghost') + '" data-a="' + a + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + ADS.icon(ico, 16) + '</button>';

  function projectBadge(icon) {
    return '<span class="pj-badge" aria-hidden="true">' + ADS.icon(icon, 27) + '</span>';
  }
  const P = (ADS.projects = {
    async open(startTab) {
      if (P._opening || P._modal?.el.isConnected) return P._modal;
      P._opening = true;
      try { await ADS.storage.saveNow(); } finally { P._opening = false; }
      let tab = startTab === 'trash' ? 'trash' : 'live', modal = null, renderVersion = 0;
      async function render() {
        if (!modal || !modal.el.isConnected) return;
        const version = ++renderVersion;
        const selected = modal.body.contains(document.activeElement) && document.activeElement.dataset.tab;
        const [live, trash] = await Promise.all([ADS.storage.list(), ADS.storage.listTrash()]);
        if (!modal.el.isConnected || version !== renderVersion) return;
        const cur = S().project && S().project.id;
        let h = '<div class="pj-tabs"><div class="ui-seg" role="tablist">' +
          '<button type="button" role="tab" data-tab="live" aria-selected="' + (tab === 'live') + '" class="' + (tab === 'live' ? 'on' : '') + '">' + ADS.icon('folder', 17) + esc(t('proj.tab.live')) + ' (' + live.length + ')</button>' +
          '<button type="button" role="tab" data-tab="trash" aria-selected="' + (tab === 'trash') + '" class="' + (tab === 'trash' ? 'on' : '') + '">' + ADS.icon('trash', 17) + esc(t('proj.tab.trash', { n: trash.length })) + '</button></div></div>';
        if (tab === 'live') {
          h += live.length ? '<ul class="ui-plist pj-list">' + live.map((x) =>
            '<li data-id="' + esc(x.id) + '">' + projectBadge(x.id === cur ? 'phone2' : 'folder') + '<div class="pj-main"><b>' + esc(x.name) + '</b>' + (x.id === cur ? ' <span class="pj-cur">' + esc(t('proj.current')) + '</span>' : '') +
            '<small>' + esc(fmt(x.updatedAt)) + ' · ' + esc(t('file.nscreens', { n: x.screens })) + '</small></div><div class="pj-act">' +
            '<button type="button" class="ui-btn sm primary" data-a="open">' + esc(t('proj.open')) + '</button>' +
            ib('rename', 'pencil', t('proj.rename')) + ib('dup', 'copy', t('proj.dup')) + ib('export', 'download', t('proj.export')) + ib('ver', 'clock', t('proj.versions')) + ib('del', 'trash', t('proj.delete'), 'ghost danger') + '</div></li>').join('') + '</ul>'
            : '<p class="ui-hint">' + esc(t('proj.empty')) + '</p>';
        } else {
          h += '<p class="ui-hint">' + esc(t('proj.trash.hint')) + '</p>' + (trash.length ? '<ul class="ui-plist pj-list">' + trash.map((x) =>
            '<li data-id="' + esc(x.id) + '">' + projectBadge('trash') + '<div class="pj-main"><b>' + esc(x.name) + '</b><small>' + esc(fmt(x.deletedAt)) + ' · ' + esc(t('file.nscreens', { n: x.screens })) + '</small></div><div class="pj-act">' +
            '<button type="button" class="ui-btn sm primary" data-a="untrash">' + esc(t('proj.restore')) + '</button>' +
            '<button type="button" class="ui-btn sm ghost danger" data-a="purge">' + ADS.icon('trash', 16) + ' ' + esc(t('proj.purge')) + '</button></div></li>').join('') + '</ul>'
            : '<p class="ui-hint">' + esc(t('proj.trash.empty')) + '</p>');
        }
        const keepScroll = modal.body.scrollTop;
        modal.body.innerHTML = h; modal.body.scrollTop = keepScroll;
        modal.body.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; render(); }));
        modal.body.querySelectorAll('li [data-a]').forEach((b) => b.addEventListener('click', () => run(b.dataset.a, b.closest('li').dataset.id, live.concat(trash).find((x) => x.id === b.closest('li').dataset.id))));
        ADS.decorate(modal.body);
        if (selected) modal.body.querySelector('[data-tab="' + tab + '"]')?.focus({ preventScroll: true });
      }
      async function run(a, id, info) {
        const App = ADS.app;
        if (a === 'open') { modal.close(); await App.openSaved(id); return; }
        if (a === 'rename') {
          const n = await ADS.modal.prompt({ title: t('proj.rename'), label: t('tb.projectname'), value: info.name, max: 80 });
          if (n === null || !n.trim()) return;
          if (S().project && S().project.id === id) { S().change('rename', (p) => { p.name = n.trim().slice(0, 80); }, { scope: 'meta' }); await ADS.storage.saveNow(); }
          else await ADS.storage.rename(id, n.trim());
          return render();
        }
        if (a === 'dup') { await ADS.storage.saveNow(); await ADS.storage.duplicate(id, t('proj.copyof', { name: info.name })); return render(); }
        if (a === 'export') {
          await ADS.storage.saveNow(); const p = await ADS.storage.loadProject(id); if (!p) return;
          U.download(U.safeName(p.name) + '.ads.json', ADS.storage.toJSON(p), 'application/json'); return;
        }
        if (a === 'ver') { P.versions(id, info.name, render); return; }
        if (a === 'del') {
          if (!(await ADS.modal.confirm({ title: t('proj.delete'), text: t('proj.trashed'), ok: t('proj.delete'), danger: true }))) return;
          await App.deleteSaved(id); ADS.toast(t('proj.trashed'), 5000); return render();
        }
        if (a === 'untrash') { await ADS.storage.untrash(id); ADS.toast(t('proj.restored')); tab = 'live'; return render(); }
        if (a === 'purge') {
          if (!(await ADS.modal.confirm({ title: t('proj.purge'), text: t('proj.purgeconfirm'), ok: t('proj.purge'), danger: true }))) return;
          await ADS.storage.remove(id); return render();
        }
      }
      modal = ADS.modal.open({ title: t('proj.title'), size: 'lg', body: '<p class="ui-hint">…</p>', buttons: [{ label: t('common.close'), ghost: true }] });
      P._modal = modal;
      await render();
      return modal;
    },

    /* restore points of one project */
    async versions(pid, name, after) {
      let m = null;
      const isCur = () => S().project && S().project.id === pid;
      async function render() {
        const list = await ADS.storage.snapshots(pid);
        if (!m?.el.isConnected) return;
        let h = '<p class="ui-hint">' + esc(t('ver.hint')) + '</p>' + (isCur() ? '<p><button type="button" class="ui-btn sm" data-a="make">' + ADS.icon('plus', 16) + ' ' + esc(t('ver.make')) + '</button></p>' : '');
        h += list.length ? '<ul class="ui-plist pj-list">' + list.map((x) => '<li data-id="' + esc(x.id) + '">' + projectBadge('clock') + '<div class="pj-main"><b>' + esc(fmt(x.at)) + '</b><small>' + esc(t('ver.reason.' + (['auto', 'session', 'manual'].includes(x.reason) ? x.reason : 'auto'))) + ' · ' + esc(t('file.nscreens', { n: x.screens })) + '</small></div><div class="pj-act">' +
          (isCur() ? '<button type="button" class="ui-btn sm primary" data-a="here">' + esc(t('ver.here')) + '</button>' : '') +
          '<button type="button" class="ui-btn sm' + (isCur() ? '' : ' primary') + '" data-a="copy">' + esc(t('ver.copy')) + '</button></div></li>').join('') + '</ul>' : '<p class="ui-hint">' + esc(t('ver.none')) + '</p>';
        m.body.innerHTML = h;
        const mk = m.body.querySelector('[data-a="make"]');
        if (mk) mk.addEventListener('click', async () => { await ADS.storage.saveNow(); await ADS.storage.snapshot(S().project, 'manual'); ADS.toast(t('ver.made')); render(); });
        m.body.querySelectorAll('li [data-a]').forEach((b) => b.addEventListener('click', async () => {
          const sid = b.closest('li').dataset.id, snap = await ADS.storage.loadSnapshot(sid); if (!snap) return;
          if (b.dataset.a === 'copy') {
            snap.id = U.uid('prj_'); snap.name = t('proj.restoredof', { name: snap.name }).slice(0, 80); snap.meta.sourceKey = '';
            m.close(); if (P._modal) P._modal.close(); await ADS.app.openProject(snap, { dirty: true }); ADS.toast(t('proj.restored'));
          } else {
            P.restoreInto(snap); m.close(); if (P._modal) P._modal.close(); ADS.toast(t('ver.done'), 5000);
          }
        }));
      }
      m = ADS.modal.open({ title: t('ver.title', { name }), size: 'md', body: '<p class="ui-hint">…</p>', buttons: [{ label: t('common.close'), ghost: true }], onClose: () => { after && after(); } });
      await render();
    },

    /* put a stored version into the open project as ONE undoable step (the name stays; images only grow, so undo keeps working) */
    restoreInto(snap) {
      const st = S();
      st.change('restore', (p) => {
        ['lang', 'brand', 'device', 'settings', 'startScreenId', 'screens', 'meta'].forEach((k) => { p[k] = snap[k]; });
        Object.assign(p.assets, snap.assets);
      }, { scope: 'all' });
      st.sel = []; st.focus = null;
      if (!st.project.screens.some((s) => s.id === st.activeId)) st.activeId = st.project.screens[0].id;
      st.emit('active', st.activeId); st.emit('selection', st.sel);
    },
  });
})();
