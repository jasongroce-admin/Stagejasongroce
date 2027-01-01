// What units say and what buildings sound like when you click them. One small mp3 for each unit, loaded the first time it is needed.
// Where every sound came from: sounds/SOURCES.md
import { CLIPS } from '../sounds/clips.js';
const RATE = 32000; // the files are made at this rate, so the browser does not blow them up in memory
/** Many jobs are done by both men and women (the packs ending in -w). A unit keeps the same voice for life. */
// the newer troops borrow a voice until they have their own
const LIKE = { flamer: 'rocket', newt: 'toad', railgun: 'howitzer', shrimp: 'tortoise', titan: 'tank', mammoth: 'giant', mortar: 'bunker', laser: 'tower', shield: 'bunker', barnacle: 'burrow', prism: 'mast', nautilus: 'burrow' };
export const pack = u => LIKE[u.type] ? pack({ id: u.id, type: LIKE[u.type] }) : u.id % 2 && CLIPS[u.type + '-w'] ? u.type + '-w' : u.type;
export class Voices {
  constructor(snd) { this.snd = snd; this.packs = {}; this.last = {}; this.now = null; const v = parseFloat(localStorage.getItem('ava.voices')); this.level = v >= 0 && v <= 1 ? v : 1; }
  /** The player's own volume for unit voices, 0 to 1. Building tones and battle sounds don't pass through here. */
  setLevel(v) { this.level = v; localStorage.setItem('ava.voices', v); if (this.bus) this.bus.gain.setTargetAtTime(v * v, this.snd.ctx.currentTime, 0.015); } // squared, so that halfway sounds about half as loud
  out() { const S = this.snd; if (!this.bus) { this.bus = S.ctx.createGain(); this.bus.gain.value = this.level ** 2; this.bus.connect(S.master); } return this.bus; }
  /** Fetch a pack ahead of time, so the first click already speaks. */
  warm(name) { if (!CLIPS[name] || !this.snd.ctx) return null; return this.packs[name] ||= { name, ready: this.fetch(name).catch(() => null) }; }
  async fetch(name) { const r = await fetch(new URL(`../sounds/${name}.mp3`, import.meta.url)); if (!r.ok) throw new Error(name); const b = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await r.arrayBuffer()); this.packs[name].buf = b; return b; }
  busy(kind) { const n = this.now; return n && this.snd.ctx.currentTime < n.end && (!kind || n.kind === kind); }
  /** Play one clip and cut off the one before it. False when it can't play yet, so the caller can use a simple beep. */
  clip(name, key, kind, vol) { const S = this.snd, L = CLIPS[name]?.[key], P = L && this.warm(name); if (!P) return false; if (!P.buf) { const asked = S.ctx.currentTime; P.ready.then(b => { if (b && S.on && S.ctx.currentTime - asked < 0.5 && !this.busy()) this.clip(name, key, kind, vol); }); return false; }
    const id = name + key; let i = Math.random() * L.length | 0; if (L.length > 1 && i === this.last[id]) i = (i + 1) % L.length; this.last[id] = i; // never the same line twice running
    const c = S.ctx, t = c.currentTime, [at, d] = L[i], s = c.createBufferSource(), g = c.createGain(); this.hush(); s.buffer = P.buf; g.gain.value = vol; s.connect(g).connect(kind === 'bldg' ? S.master : this.out()); s.start(t, Math.max(0, at - 0.02), d + 0.08); this.now = { s, g, kind, end: t + d, t }; return true; }
  hush() { const n = this.now; if (!n) return; this.now = null; const t = this.snd.ctx.currentTime; try { n.g.gain.setTargetAtTime(0, t, 0.012); n.s.stop(t + 0.06); } catch { } }
  /** type: a pack name from pack(unit). kind: select, move, attack, work or ready. An order cuts off a greeting, but orders given in a hurry don't talk over each other. */
  say(type, kind) { const S = this.snd; if (!S.on || !S.ctx) return true; if (!this.level) return kind !== 'ready'; // voices off: a new unit still gets the plain chime
    const n = this.now, t = S.ctx.currentTime;
    if (kind === 'select' ? n?.kind === 'select' && t - n.t < 0.35 : kind === 'ready' ? this.busy() : this.busy('order')) return kind !== 'ready';
    return this.clip(type, CLIPS[type]?.[kind] ? kind : 'move', kind === 'select' || kind === 'ready' ? kind : 'order', 1.7); }
  building(b, side) { const S = this.snd; if (!S.on || !S.ctx || this.busy('bldg') && S.ctx.currentTime - this.now.t < 0.35) return true; return this.clip(((b.d.side === 'n' ? side : b.d.side) === 'army' ? 'army' : 'alien') + '-base', b.built < 1 ? 'build' : LIKE[b.type] || b.type, 'bldg', 1.4); }
  /** The building's own short sound when it is finished, upgraded, taken, or turns out a unit. It plays under whoever is talking. */
  work(type, side) { type = LIKE[type] || type; const S = this.snd, two = side === 'army' ? ['army-base', 'alien-base'] : ['alien-base', 'army-base'], name = two.find(n => CLIPS[n][type]), P = name && this.warm(name); if (!S.on || !P) return; const c = S.ctx, asked = c.currentTime; if (asked - (this.worked ?? -1) < 0.15) return; this.worked = asked;
    P.ready.then(b => { if (!b || !S.on || c.currentTime - asked > 0.5) return; const [at, d] = CLIPS[name][type][0], s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 1.4; s.connect(g).connect(S.master); s.start(0, Math.max(0, at - 0.02), d + 0.08); }); }
}
