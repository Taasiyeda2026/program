/* storage.js — persistence. IndexedDB holds the full projects (images included); LocalStorage holds a small index,
   the id of the current project, and a fallback copy when IndexedDB is unavailable.
   Own keys only (prefix "taasiyeda.app-design-studio."): the existing "מרעיון למוצר" data (taasiyeda.idea-to-product.v1) is never read or written. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util;
  const PREFIX = 'taasiyeda.app-design-studio.';
  const K_INDEX = PREFIX + 'index.v1', K_CUR = PREFIX + 'current.v1', K_FALL = PREFIX + 'project.v1.', K_EMER = PREFIX + 'emergency.v1.';
  const SNAP = 'snap:', HIST = 'hist:';          // record-id prefixes inside the projects store (never listed as projects)
  const SNAP_KEEP = 5, SNAP_EVERY = 15 * 60 * 1000, SNAP_MAX = 3 * 1024 * 1024, EMER_MAX = 2.5 * 1024 * 1024, HIST_BUDGET = 3 * 1024 * 1024, TRASH_DAYS = 30;
  const isSide = (id) => typeof id === 'string' && (id.indexOf(SNAP) === 0 || id.indexOf(HIST) === 0);
  const DB_NAME = 'taasiyeda.app-design-studio', DB_VER = 1, STORE = 'projects';
  let dbp = null, idbOK = true;

  function openDB() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('no-idb')); return; }
      let rq;
      try { rq = indexedDB.open(DB_NAME, DB_VER); } catch (e) { rej(e); return; }
      rq.onupgradeneeded = () => { const db = rq.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' }); };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error || new Error('idb'));
      rq.onblocked = () => rej(new Error('blocked'));
    });
    dbp.catch(() => { idbOK = false; });
    return dbp;
  }
  function tx(mode, fn) {
    return openDB().then((db) => new Promise((res, rej) => {
      const t = db.transaction(STORE, mode), st = t.objectStore(STORE);
      let out; const rq = fn(st); if (rq) rq.onsuccess = () => { out = rq.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abort'));
    }));
  }
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { localStorage.setItem(k, v); };
  const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } };
  const isQuota = (e) => e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014);

  function readIndex() { try { const a = JSON.parse(lsGet(K_INDEX) || '[]'); return Array.isArray(a) ? a.filter((x) => x && typeof x.id === 'string') : []; } catch (e) { return []; } }
  function writeIndex(a) { try { lsSet(K_INDEX, JSON.stringify(a)); } catch (e) { /* index is a convenience; IDB is the truth */ } }
  function touchIndex(p) {
    const a = readIndex().filter((x) => x.id !== p.id);
    a.unshift({ id: p.id, name: p.name, updatedAt: p.updatedAt, screens: p.screens.length, sourceKey: (p.meta && p.meta.sourceKey) || '' });
    writeIndex(a.slice(0, 200));
  }

  const brief = (p) => ({ id: p.id, name: p.name, updatedAt: p.updatedAt, screens: (p.screens || []).length, sourceKey: (p.meta && p.meta.sourceKey) || '' });
  const snapAt = {};
  /* write a raw project record (keeps extra fields such as deletedAt); falls back to LocalStorage like put() */
  async function putRec(rec) {
    try { await tx('readwrite', (st) => st.put(rec)); lsDel(K_FALL + rec.id); }
    catch (e) { try { lsSet(K_FALL + rec.id, JSON.stringify(rec)); } catch (e2) { const er = new Error('storage'); er.code = 'storage'; throw er; } }
  }

  let inflight = false, savedHistKey = '';
  async function doSave() {
    const st = ADS.store; if (!st.project) return;
    if (!st.dirty && Z.status !== 'error') return;
    const pr = st.project;
    Z.setStatus('saving'); inflight = true;
    try {
      st.dirty = false;                                   // anything committed from now on sets it again
      await firstOfSession(pr);
      await Z.put(pr);
      Z.setStatus(st.dirty ? 'dirty' : 'saved');          // edited while writing: the next autosave is already pending
      maybeSnapshot(pr);
    } catch (e) { st.dirty = true; Z.setStatus('error', e.code || 'storage'); }
    finally { inflight = false; }
  }
  /* before the first write of a project in this session: keep how it was stored as a restore point */
  const seen = {};
  async function firstOfSession(pr) {
    if (seen[pr.id]) return; seen[pr.id] = true;
    try {
      const rec = await tx('readonly', (st) => st.get(pr.id));
      if (rec && !rec.deletedAt) { const l = await Z.snapshots(pr.id); if (!l.length || Date.now() - Date.parse(l[0].at) > SNAP_EVERY) await Z.snapshot(rec, 'session'); }
    } catch (e) { /* optional */ }
  }
  function maybeSnapshot(pr) {
    if (Date.now() - (snapAt[pr.id] || Date.now()) > SNAP_EVERY) Z.snapshot(pr, 'auto');
    else if (!snapAt[pr.id]) snapAt[pr.id] = Date.now();
  }
  function saveHist() {
    const st = ADS.store; if (!st.project || !st.history || !st.history.export) return;
    const h = st.history.export(); const key = st.project.id + ':' + h.past.length + ':' + h.last.length + ':' + h.lastLabel;
    if (key === savedHistKey) return; savedHistKey = key;
    Z.saveHistory(st.project.id, h);
  }

  const Z = (ADS.storage = {
    status: 'idle', lastError: null, usesFallback: false,

    /* ---- low-level ---- */
    async put(project) {
      const rec = JSON.parse(JSON.stringify(project));
      try {
        await tx('readwrite', (st) => st.put(rec));
        lsDel(K_FALL + project.id); lsDel(K_EMER + project.id); Z.usesFallback = false;
      } catch (e) {
        if (isQuota(e) || (e && e.name === 'QuotaExceededError')) { const er = new Error('quota'); er.code = 'quota'; throw er; }
        // IndexedDB unavailable (private mode, blocked…): fall back to LocalStorage
        try { lsSet(K_FALL + project.id, JSON.stringify(rec)); Z.usesFallback = true; }
        catch (e2) { const er = new Error(isQuota(e2) ? 'quota' : 'storage'); er.code = isQuota(e2) ? 'quota' : 'storage'; throw er; }
      }
      touchIndex(project);
      if (Z.recovered === project.id) Z.recovered = null;
      try { lsSet(K_CUR, project.id); } catch (e) { /* ignore */ }
    },
    /* the stored record; an emergency copy written while the page was closing wins when it is newer than the database copy */
    async get(id) {
      let rec = null;
      try { rec = await tx('readonly', (st) => st.get(id)); } catch (e) { /* fall through */ }
      if (!rec) { const s = lsGet(K_FALL + id); if (s) { try { rec = JSON.parse(s); } catch (e) { rec = null; } } }
      const em = lsGet(K_EMER + id);
      if (em) {
        try { const e = JSON.parse(em); if (e && e.project && e.project.id === id && (!rec || String(e.project.updatedAt) > String(rec.updatedAt))) { rec = e.project; Z.recovered = id; } } catch (er) { /* ignore */ }
      }
      return rec || null;
    },
    /* live (not deleted) projects, newest first */
    async list() {
      let all = [];
      try { all = await tx('readonly', (st) => st.getAll()); } catch (e) { all = []; }
      all = all.filter((p) => p && !isSide(p.id));
      const seen = new Set(all.map((p) => p.id));
      readIndex().forEach((x) => { if (!seen.has(x.id)) { const s = lsGet(K_FALL + x.id); if (s) { try { all.push(JSON.parse(s)); } catch (e) { /* skip */ } } } });
      return all.filter((p) => !p.deletedAt).map(brief).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    },
    /* hard delete of a project and everything that belongs to it */
    async remove(id) {
      try { await tx('readwrite', (st) => st.delete(id)); } catch (e) { /* ignore */ }
      lsDel(K_FALL + id); lsDel(K_EMER + id); writeIndex(readIndex().filter((x) => x.id !== id));
      if (lsGet(K_CUR) === id) lsDel(K_CUR);
      await Z.dropSide(id);
    },

    /* ---- project management: trash (30 days), rename, duplicate ---- */
    async trash(id) {
      const rec = await Z.get(id); if (!rec) return false;
      rec.deletedAt = new Date().toISOString();
      await putRec(rec);
      writeIndex(readIndex().filter((x) => x.id !== id)); if (lsGet(K_CUR) === id) lsDel(K_CUR);
      return true;
    },
    async listTrash() {
      let all = [];
      try { all = await tx('readonly', (st) => st.getAll()); } catch (e) { all = []; }
      readIndex(); // (fallback copies are never trashed separately: they carry deletedAt too)
      const cutoff = Date.now() - TRASH_DAYS * 864e5, out = [];
      for (const p of all) {
        if (!p || isSide(p.id) || !p.deletedAt) continue;
        if (Date.parse(p.deletedAt) < cutoff) { Z.remove(p.id); continue; }   // expired
        out.push(Object.assign(brief(p), { deletedAt: p.deletedAt }));
      }
      return out.sort((a, b) => String(b.deletedAt).localeCompare(String(a.deletedAt)));
    },
    async untrash(id) {
      const rec = await Z.get(id); if (!rec) return false;
      delete rec.deletedAt; await putRec(rec);
      touchIndex(rec); return true;
    },
    async rename(id, name) {
      const rec = await Z.get(id); if (!rec) return false;
      rec.name = String(name || '').slice(0, 80) || rec.name; rec.updatedAt = new Date().toISOString();
      await putRec(rec); touchIndex(rec); return true;
    },
    /* copy a stored project under a new id (never touches the original) */
    async duplicate(id, name) {
      const rec = await Z.get(id); if (!rec) return null;
      const p = ADS.store.sanitizeProject(rec).project;
      p.id = U.uid('prj_'); p.name = String(name || p.name).slice(0, 80); p.createdAt = p.updatedAt = new Date().toISOString();
      if (p.meta) p.meta.sourceKey = '';
      await Z.put(p); return p;
    },
    /* the project that was imported/created for a host's key (see integration.js) */
    async findBySource(key) { if (!key) return null; const l = await Z.list(); return l.find((x) => x.sourceKey === key) || null; },

    /* ---- restore points (snapshots) and persisted undo history: side records in the same store ---- */
    async snapshot(project, reason) {
      const json = JSON.stringify(project);
      if (json.length > SNAP_MAX) return null;
      const at = new Date().toISOString();
      const rec = { id: SNAP + project.id + ':' + at, snapOf: project.id, at, reason: reason || 'auto', name: project.name, screens: project.screens.length, project: JSON.parse(json) };
      try { await tx('readwrite', (st) => st.put(rec)); } catch (e) { return null; }
      snapAt[project.id] = Date.now();
      await Z.prune(project.id);
      return rec.id;
    },
    async snapshots(pid) {
      try {
        const all = await tx('readonly', (st) => st.getAll(IDBKeyRange.bound(SNAP + pid + ':', SNAP + pid + ':\uffff')));
        return all.map((r) => ({ id: r.id, at: r.at, reason: r.reason, name: r.name, screens: r.screens })).sort((a, b) => String(b.at).localeCompare(String(a.at)));
      } catch (e) { return []; }
    },
    async prune(pid) {
      const l = await Z.snapshots(pid);
      for (const x of l.slice(SNAP_KEEP)) { try { await tx('readwrite', (st) => st.delete(x.id)); } catch (e) { /* ignore */ } }
    },
    async loadSnapshot(sid) {
      let rec = null; try { rec = await tx('readonly', (st) => st.get(sid)); } catch (e) { rec = null; }
      if (!rec || !rec.project) return null;
      try { return ADS.store.sanitizeProject(rec.project).project; } catch (e) { return null; }
    },
    async dropSide(pid) {
      try { await tx('readwrite', (st) => { st.delete(HIST + pid); return st.delete(IDBKeyRange.bound(SNAP + pid + ':', SNAP + pid + ':\uffff')); }); } catch (e) { /* ignore */ }
    },
    /* undo history: newest entries within a size budget; only restored when it still matches the stored project exactly */
    async saveHistory(pid, h) {
      if (!h || !h.past) return;
      let budget = HIST_BUDGET, keep = [];
      for (let i = h.past.length - 1; i >= 0; i--) { const sz = h.past[i].s.length; if (sz > budget) break; budget -= sz; keep.unshift(h.past[i]); }
      try { await tx('readwrite', (st) => st.put({ id: HIST + pid, histOf: pid, at: new Date().toISOString(), last: h.last, lastLabel: h.lastLabel, past: keep })); } catch (e) { /* optional */ }
    },
    async loadHistory(pid) {
      try { const r = await tx('readonly', (st) => st.get(HIST + pid)); return r && r.histOf === pid ? r : null; } catch (e) { return null; }
    },
    /* put the stored undo history back into the open project when it is consistent with it */
    async restoreHistory() {
      const st = ADS.store, pr = st.project; if (!pr) return false;
      const r = await Z.loadHistory(pr.id);
      if (!r || st.project !== pr || !Array.isArray(r.past) || !r.past.length || typeof r.last !== 'string') return false;
      // the stored "current" state must equal the project that was just loaded. The loaded one went through the sanitiser (canonical key
      // order, defaults), so compare like with like: run the stored state through it as well.
      let same = false;
      try {
        const o = JSON.parse(r.last);
        const tmp = st.sanitizeProject(Object.assign({}, o, { id: pr.id, assets: pr.assets, createdAt: pr.createdAt, updatedAt: pr.updatedAt })).project;
        same = st.snapshot(tmp) === st.snapshot();
      } catch (e) { same = false; }
      if (!same) return false;
      if (!r.past.every((e) => e && typeof e.s === 'string' && e.s.length < 6e6)) return false;
      st.history.import({ past: r.past.map((e) => ({ s: e.s, label: String(e.label || '').slice(0, 60) })), last: st.snapshot(), lastLabel: String(r.lastLabel || '') });
      st.emit('history'); return true;
    },

    /* ---- the project that was open last, validated through the same sanitiser as imports ---- */
    async loadCurrent() {
      const id = lsGet(K_CUR);
      let rec = id ? await Z.get(id) : null;
      if (!rec) { const l = await Z.list(); if (l.length) rec = await Z.get(l[0].id); }
      if (!rec) return null;
      try { return ADS.store.sanitizeProject(rec).project; } catch (e) { Z.lastError = e; return null; }
    },
    async loadProject(id) { const rec = await Z.get(id); if (!rec) return null; return ADS.store.sanitizeProject(rec).project; },

    /* ---- autosave ----
       saveNow() calls are queued: each one runs after the previous write finished, so a caller that awaits it
       (switching project, import, export…) really has everything on disk, and edits made while a write is in flight
       are picked up by the next one (the project is cloned at the start of every write). */
    setStatus(s, err) { Z.status = s; Z.lastError = err || null; ADS.store.emit('save', { status: s, error: err || null }); },
    saveNow() {
      Z._q = (Z._q || Promise.resolve()).then(doSave, doSave);
      return Z._q;
    },
    startAutosave() {
      const st = ADS.store;
      const run = U.debounce(() => { Z.saveNow(); }, 600);
      const runHist = U.debounce(() => { saveHist(); }, 2500);
      Z.flush = () => { run.flush ? run.flush() : Z.saveNow(); return Z.saveNow(); };
      st.on('change', (info) => { if (info && info.loaded) return; Z.setStatus('dirty'); run(); runHist(); });
      // closing the tab: IndexedDB writes may not finish, so keep a synchronous emergency copy that boot recovers from
      const emergency = () => {
        if (!st.project || !(st.dirty || inflight)) return;
        try { const j = JSON.stringify({ project: st.project }); if (j.length <= EMER_MAX) lsSet(K_EMER + st.project.id, j); } catch (e) { /* quota: nothing more to do */ }
      };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { emergency(); Z.saveNow(); saveHist(); } });
      window.addEventListener('pagehide', () => { emergency(); Z.saveNow(); saveHist(); });
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* optional */ }
    },

    /* ---- JSON backup / restore ---- */
    toJSON(project) {
      return JSON.stringify({ format: ADS.store.FORMAT, schema: ADS.store.SCHEMA, exportedAt: new Date().toISOString(), project }, null, 1);
    },
    /* parse + validate; throws Error with .code in {'parse','invalid','newer','empty'} */
    parseImport(text) {
      let raw;
      try { raw = JSON.parse(text); } catch (e) { const er = new Error('parse'); er.code = 'parse'; throw er; }
      const body = raw && raw.format ? raw : raw;
      if (raw && raw.format && raw.format !== ADS.store.FORMAT) { const er = new Error('invalid'); er.code = 'invalid'; throw er; }
      const proj = body && body.project ? body.project : body;
      if (!proj || typeof proj !== 'object' || !Array.isArray(proj.screens)) { const er = new Error('invalid'); er.code = 'invalid'; throw er; }
      if (!proj.screens.length) { const er = new Error('empty'); er.code = 'empty'; throw er; }
      try { return ADS.store.sanitizeProject(body).project; }
      catch (e) { const er = new Error(e.message); er.code = e.message === 'newer' ? 'newer' : 'invalid'; throw er; }
    },
    exportCurrent() {
      const p = ADS.store.project;
      U.download(U.safeName(p.name) + '.ads.json', Z.toJSON(p), 'application/json');
    },
    keys: { index: K_INDEX, current: K_CUR, fallbackPrefix: K_FALL, db: DB_NAME, store: STORE },
  });
})();
