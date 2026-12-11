/* history.js — undo / redo over serialised snapshots of the project content.
   Binary assets are kept outside the snapshots (append-only), so snapshots stay small. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const LIMIT = 100;

  ADS.History = function History(serialize, restore) {
    let past = [], future = [], last = null, lastLabel = '', lastKey = null, lastTime = 0;
    const h = {
      reset(snapshot) { past = []; future = []; last = snapshot; lastKey = null; },
      /* record a new committed state. `key` coalesces rapid edits of the same thing (typing, nudging). */
      push(label, key) {
        const snap = serialize();
        if (snap === last) return false;
        const now = Date.now();
        if (key && key === lastKey && now - lastTime < 900 && past.length) {
          // merge into the previous entry: keep the older "before" state
          lastTime = now; last = snap; future = [];
          return true;
        }
        past.push({ s: last, label: lastLabel });
        if (past.length > LIMIT) past.shift();
        last = snap; lastLabel = label || ''; lastKey = key || null; lastTime = now; future = [];
        return true;
      },
      undo() {
        if (!past.length) return false;
        const e = past.pop();
        future.push({ s: last, label: lastLabel });
        last = e.s; lastLabel = e.label; lastKey = null;
        restore(last); return true;
      },
      redo() {
        if (!future.length) return false;
        const e = future.pop();
        past.push({ s: last, label: lastLabel });
        last = e.s; lastLabel = e.label; lastKey = null;
        restore(last); return true;
      },
      /* persistence: the entries behind the current state (redo entries are not kept) */
      export: () => ({ past: past.map((e) => ({ s: e.s, label: e.label })), last, lastLabel }),
      import(d) { past = d.past.slice(-LIMIT); future = []; last = d.last; lastLabel = d.lastLabel || ''; lastKey = null; },
      canUndo: () => past.length > 0,
      canRedo: () => future.length > 0,
      size: () => past.length,
      current: () => last,
    };
    return h;
  };
})();
