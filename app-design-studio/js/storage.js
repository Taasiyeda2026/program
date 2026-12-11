/* storage.js — persistence. IndexedDB holds the full projects (images included); LocalStorage holds a small index,
   the id of the current project, and a fallback copy when IndexedDB is unavailable.
   Own keys only (prefix "taasiyeda.app-design-studio."): the existing "מרעיון למוצר" data (taasiyeda.idea-to-product.v1) is never read or written. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util;
  const PREFIX = 'taasiyeda.app-design-studio.';
  const K_INDEX = PREFIX + 'index.v1', K_CUR = PREFIX + 'current.v1', K_FALL = PREFIX + 'project.v1.';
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
    a.unshift({ id: p.id, name: p.name, updatedAt: p.updatedAt, screens: p.screens.length });
    writeIndex(a.slice(0, 200));
  }

  const Z = (ADS.storage = {
    status: 'idle', lastError: null, usesFallback: false,

    /* ---- low-level ---- */
    async put(project) {
      const rec = JSON.parse(JSON.stringify(project));
      try {
        await tx('readwrite', (st) => st.put(rec));
        lsDel(K_FALL + project.id); Z.usesFallback = false;
      } catch (e) {
        if (isQuota(e) || (e && e.name === 'QuotaExceededError')) { const er = new Error('quota'); er.code = 'quota'; throw er; }
        // IndexedDB unavailable (private mode, blocked…): fall back to LocalStorage
        try { lsSet(K_FALL + project.id, JSON.stringify(rec)); Z.usesFallback = true; }
        catch (e2) { const er = new Error(isQuota(e2) ? 'quota' : 'storage'); er.code = isQuota(e2) ? 'quota' : 'storage'; throw er; }
      }
      touchIndex(project);
      try { lsSet(K_CUR, project.id); } catch (e) { /* ignore */ }
    },
    async get(id) {
      let rec = null;
      try { rec = await tx('readonly', (st) => st.get(id)); } catch (e) { /* fall through */ }
      if (!rec) { const s = lsGet(K_FALL + id); if (s) { try { rec = JSON.parse(s); } catch (e) { rec = null; } } }
      return rec || null;
    },
    async list() {
      let all = [];
      try { all = await tx('readonly', (st) => st.getAll()); } catch (e) { all = []; }
      const seen = new Set(all.map((p) => p.id));
      readIndex().forEach((x) => { if (!seen.has(x.id)) { const s = lsGet(K_FALL + x.id); if (s) { try { all.push(JSON.parse(s)); } catch (e) { /* skip */ } } } });
      return all.map((p) => ({ id: p.id, name: p.name, updatedAt: p.updatedAt, screens: (p.screens || []).length })).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    },
    async remove(id) {
      try { await tx('readwrite', (st) => st.delete(id)); } catch (e) { /* ignore */ }
      lsDel(K_FALL + id); writeIndex(readIndex().filter((x) => x.id !== id));
      if (lsGet(K_CUR) === id) lsDel(K_CUR);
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

    /* ---- autosave ---- */
    setStatus(s, err) { Z.status = s; Z.lastError = err || null; ADS.store.emit('save', { status: s, error: err || null }); },
    async saveNow() {
      const st = ADS.store; if (!st.project) return;
      if (!st.dirty && Z.status !== 'error') return;
      Z.setStatus('saving');
      try { st.dirty = false; await Z.put(st.project); Z.setStatus('saved'); }
      catch (e) { st.dirty = true; Z.setStatus('error', e.code || 'storage'); }
    },
    startAutosave() {
      const st = ADS.store;
      const run = U.debounce(() => { Z.saveNow(); }, 600);
      Z.flush = () => { run.flush ? run.flush() : Z.saveNow(); Z.saveNow(); };
      st.on('change', (info) => { if (info && info.loaded) return; Z.setStatus('dirty'); run(); });
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') Z.saveNow(); });
      window.addEventListener('pagehide', () => { Z.saveNow(); });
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
