// What the player has won so far. It is kept in this browser, so every page of the game can read it.
import { LEVELS } from '../levels/index.js';
import { PERKS, medals } from './perks.js';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

/** How many battles of a side are won. Battles are won in order, so this is also the number of the next one, counted from 0. */
export const won = side => Math.min(LEVELS[side].length, read('ava.progress', {})[side] || 0);
export const open = (side, i) => i >= 0 && i < LEVELS[side].length && i <= won(side);
/** Best time, losses and tries of one battle, or null when it was never played. */
export const record = (side, i) => read('ava.records', {})[`${side}-${i + 1}`] || null;
export const last = () => { const l = read('ava.last', null); return l && LEVELS[l.side] && open(l.side, l.i) ? l : null; };
export function started(side, i) { write('ava.last', { side, i }); const R = read('ava.records', {}), k = `${side}-${i + 1}`; R[k] = { ...R[k], tries: (R[k]?.tries || 0) + 1 }; write('ava.records', R); }
export function finished(side, i, win, time, lost) { if (!win) return; const P = read('ava.progress', {}), R = read('ava.records', {}), k = `${side}-${i + 1}`, o = R[k] || {};
  if ((P[side] || 0) <= i) { P[side] = i + 1; write('ava.progress', P); } R[k] = { ...o, time: Math.min(o.time ?? 1e9, Math.round(time)), lost: Math.min(o.lost ?? 1e9, lost) }; write('ava.records', R); }
export function forget(side) { const P = read('ava.progress', {}), R = read('ava.records', {}); P[side] = 0; for (const k in R) if (k.startsWith(side)) delete R[k]; write('ava.progress', P); write('ava.records', R); if (read('ava.last', {})?.side === side) localStorage.removeItem('ava.last'); }

// ---------- survival ----------
const run = () => ({ medals: 0, tries: 0, perks: {}, best: {}, ...read('ava.survival', {}) });
/** Medals in hand, upgrades bought, and the most waves beaten by each side. */
export const survival = run;
export function survived(side, beaten) { const s = run(), got = medals(beaten), record = beaten > (s.best[side] || 0); s.medals += got; s.tries++; if (record) s.best[side] = beaten; write('ava.survival', s); return { got, record }; }
export function buy(k) { const s = run(), n = s.perks[k] || 0, c = PERKS[k].cost[n]; if (c === undefined || s.medals < c) return false; s.medals -= c; s.perks[k] = n + 1; write('ava.survival', s); return true; }

export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// the settings buttons that both pages share
export function choices(name, start, change) { const all = document.querySelectorAll(`[data-${name}]`), mark = v => all.forEach(b => b.classList.toggle('on', b.dataset[name] === v)); mark(start); all.forEach(b => b.onclick = () => { mark(b.dataset[name]); localStorage.setItem('ava.' + name, b.dataset[name]); change?.(b.dataset[name]); }); }
