// Battle sounds, built in code with ZzFX (vendor/zzfx.js, MIT). No sound files.
// Each sound is a few layers added together: a sharp crack, a body and a low thump, plus a quiet tail that rolls off across the valley.
// Layer = [volume, 0, pitch Hz, attack s, sustain s, release s, shape (0 sine, 2 saw, 4 noise), curve, slide (x500 Hz per second), ...]; the last value is the filter: above zero cuts lows, below zero cuts highs.
const sweep = (v, f, f2, d, shape = 0, a = 0, curve = 1) => [v, 0, f, a, 0, d, shape, curve, (f2 - f) / d / 500];
const noise = (v, d, filter, a = 0, s = 0) => [v, 0, 900, a, s, d, 4, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, filter];
export const RECIPES = {
  bullet: [noise(0.5, 0.03, 1800), noise(1.6, 0.09, -1500), sweep(0.7, 170, 55, 0.07), noise(0.5, 0.3, -450, 0.02)],
  flak: [noise(0.6, 0.04, 1300), noise(1.7, 0.14, -950), sweep(1, 130, 45, 0.14), noise(0.6, 0.45, -350, 0.05)],
  rocket: [noise(1.2, 0.5, -1100, 0.03, 0.08), noise(0.1, 0.4, 1500, 0.02), sweep(0.5, 120, 45, 0.3)],
  salvo: [noise(1.3, 0.55, -900, 0.02, 0.1), noise(0.14, 0.4, 1300, 0.02), sweep(0.7, 110, 40, 0.35)],
  shell: [noise(0.6, 0.04, 900), noise(2, 0.28, -700), sweep(1.3, 95, 32, 0.4), noise(1, 0.9, -260, 0.04)],
  impact: [noise(0.4, 0.04, 1200), noise(1.8, 0.3, -650), sweep(0.9, 85, 35, 0.3), noise(0.6, 0.6, -250, 0.03)],
  boomBig: [noise(0.6, 0.06, 800), noise(2.2, 0.6, -520), sweep(1.5, 75, 26, 0.7), noise(1.6, 1.5, -200, 0.06)],
  collapse: [noise(1.6, 0.8, -480, 0.03, 0.1), noise(0.12, 0.6, 900, 0.1), sweep(1.1, 65, 28, 0.7), noise(1.3, 1.4, -220, 0.2)],
  strike: [sweep(0.35, 900, 90, 0.9, 2, 0.05), noise(2.4, 0.9, -450, 0.5), sweep(1.6, 70, 24, 1.3, 0, 0.45), noise(1.6, 1.8, -190, 0.6)],
  acid: [noise(0.7, 0.16, 700, 0.01), [0.7, 0, 420, 0.01, 0.02, 0.16, 0, 1, -4, 0, 0, 0, 0, 0, 38], noise(0.6, 0.2, -900, 0.03)],
  flame: [noise(1.3, 0.34, -900, 0.05, 0.1), noise(0.35, 0.3, 700, 0.04, 0.08), sweep(0.6, 90, 55, 0.35, 0, 0.04)],
  rail: [noise(0.9, 0.05, 2000), [0.8, 0, 1500, 0.002, 0.02, 0.32, 2, 1.6, -8, 0, 0, 0, 0, 0, 0], noise(1.6, 0.25, -800), sweep(1.3, 110, 30, 0.5), noise(0.9, 1, -260, 0.05)],
  snap: [noise(1.5, 0.04, 1500), sweep(1.1, 520, 60, 0.12), noise(1.7, 0.2, -900, 0.01), sweep(1.1, 90, 34, 0.5, 0, 0.02), noise(0.8, 0.9, -300, 0.05)],
  laser: [[0.35, 0, 620, 0.04, 0.3, 0.12, 2, 1, 0.3, 0, 0, 0, 0, 0, 55, 0, 0, 1, 0, 0, -2200], [0.3, 0, 124, 0.03, 0.3, 0.14, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, -900]],
  pulse: [[0.6, 0, 980, 0.002, 0.01, 0.12, 2, 1.8, -7, 0, 0, 0, 0, 0, 0], noise(0.35, 0.06, 1600), sweep(0.5, 240, 70, 0.1)],
  zap: [noise(1.1, 0.05, 2200), [0.7, 0, 95, 0.002, 0.06, 0.22, 2, 0.6, 0, 0, 0, 0, 0, 6, 0, 0.3], noise(0.8, 0.3, 1400, 0.01), noise(0.8, 0.7, -320, 0.03)],
  sonic: [[0.7, 0, 1900, 0.02, 0.12, 0.25, 1, 0.8, -3, 0, 0, 0, 0, 0, 32], [0.4, 0, 1240, 0.02, 0.12, 0.3, 1, 0.8, -2, 0, 0, 0, 0, 0, 27], noise(0.5, 0.4, -500, 0.05)],
  beam: [[0.5, 0, 760, 0.005, 0.03, 0.2, 0, 1.6, -4.5, 0, 0, 0, 0, 0, 90], sweep(0.35, 190, 90, 0.22, 2), noise(0.2, 0.14, 2200)],
  melee: [noise(1.1, 0.07, -1300), sweep(0.8, 130, 60, 0.09), noise(0.35, 0.05, 1600, 0.01)],
  portal: [[0.7, 0, 60, 0.6, 2.2, 0.8, 2, 1, 0.12, 0, 0, 0, 0, 0, 7, 0, 0.1], [0.35, 0, 420, 1.2, 1.6, 0.5, 0, 1, 0.5, 0, 0, 0, 0, 0, 19], noise(0.5, 1.4, 1600, 1, 1)],
  warp: [noise(1, 0.12, 1400), sweep(0.8, 900, 120, 0.35, 1), sweep(0.8, 90, 45, 0.4), noise(0.5, 0.5, -500, 0.03)],
  enter: [noise(0.7, 0.05, -1400), noise(0.4, 0.09, -900, 0.07), sweep(0.4, 140, 80, 0.06)],
  die: [[0.8, 0, 210, 0.02, 0.06, 0.28, 2, 1.3, -0.8, 0, 0, 0, 0, 0.02, 24, 0, 0, 1, 0, 0, -800], noise(0.4, 0.25, -700, 0.05)],
};
const LOUD = { flame: 0.3, rail: 0.8, snap: 0.7, laser: 0.2, bullet: 0.42, melee: 0.4, acid: 0.4, pulse: 0.36, zap: 0.55, sonic: 0.4, beam: 0.34, die: 0.36, portal: 0.5, warp: 0.5, enter: 0.35, rocket: 0.6, flak: 0.5, salvo: 0.65, shell: 0.85, impact: 0.7, collapse: 0.85, boomBig: 0.95, strike: 1 };
/** Mix one sound's layers to samples. pitch shifts it slightly, so repeated shots are not identical. */
export function mix(build, rate, k, pitch = 1) { const L = RECIPES[k].map(p => { const q = [...p]; q[2] *= pitch; return build(...q); }), n = Math.max(...L.map(l => l.length)), out = new Float32Array(n); for (const l of L) for (let i = 0; i < l.length; i++) out[i] += l[i];
  let top = 0; for (let i = 0; i < n; i++) { out[i] = Math.tanh(out[i] * 1.2); top = Math.max(top, Math.abs(out[i])); } const g = LOUD[k] / (top || 1), end = Math.min(n, rate * 0.02); for (let i = 0; i < n; i++) out[i] *= g * Math.min(1, (n - i) / end); return out; }
