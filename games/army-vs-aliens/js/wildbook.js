// Random maps this browser remembers: the switches as they were left, and the last maps that were played.
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private windows may refuse */ } };
export const kept = () => { const c = read('ava.wild', null); return c && typeof c.seed === 'number' && c.side ? c : null; };
export const keep = c => write('ava.wild', c);
export const played = () => read('ava.maps', []);
export function begun(m) { const L = played(), o = L.find(p => p.code === m.code); write('ava.maps', [{ code: m.code, name: m.L.name, place: m.L.place, won: o?.won || 0 }, ...L.filter(p => p !== o)].slice(0, 8)); }
/** Writes down a win. Gives the best time before it, if there was one. */
export function won(code, time) { const L = played(), o = L.find(p => p.code === code), old = o?.won || 0; if (o) { const t = Math.max(1, Math.round(time)); o.won = old ? Math.min(old, t) : t; write('ava.maps', L); } return old; }
