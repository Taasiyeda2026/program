/* Student data kept only on this device (localStorage): explored zones and notebook.
   Nothing is sent anywhere. */

const get = (k, fallback) => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };

export const explored = id => new Set(get(`bio-explored:${id}`, []));
export function markExplored(id, zone) {
  const s = explored(id);
  if (s.has(zone)) return s;
  s.add(zone);
  set(`bio-explored:${id}`, [...s]);
  return s;
}

export const notes = id => get(`bio-notes:${id}`, {});
export const saveNotes = (id, value) => set(`bio-notes:${id}`, value);
export const clearNotes = id => { try { localStorage.removeItem(`bio-notes:${id}`); } catch { /* ignore */ } };

/* zones an organism actually has content for, in the current language */
export function zoneKeys(o, structure, lang) {
  return structure.zones.filter(z => String((o.zones[z.key] || {})[lang] || '').trim()).map(z => z.key);
}
