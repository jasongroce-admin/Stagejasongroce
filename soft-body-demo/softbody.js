// Lightweight soft-body animation. A few damped springs, linked to each other, bend a mesh inside the vertex shader.
// No dependencies. Plain WebGL or three.js can use it. It is a visual trick, not a cloth or collision simulator.
// Original code. The approach follows notes by Miraqle, December 24 and 30, 2026, https://miraqle.dev/body-toy/ .

/** True when the person's device asks for less motion. */
export const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Wind for one spring at time t: a slow swell, a quicker ripple, and a gust now and then. Same t, same answer. Roughly 0 to 1.6. */
export function breeze(t, lag = 0) {
  const s = t - lag, gust = Math.max(0, Math.sin(s * .37 + 1.1) * Math.sin(s * .23)) ** 2;
  return .5 + .26 * Math.sin(s * 1.3) + .15 * Math.sin(s * 2.9 + 1.7) + .8 * gust;
}

/**
 * Linked springs. Each anchor has a resting place and a displacement (x) with a velocity (v).
 *   at      resting places, [[x, y, z], ...]
 *   reach   how far an anchor's pull carries over the mesh
 *   hz      swings per second        zeta    damping ratio (1 stops without a swing)
 *   mass    per anchor               couple  strength of the links, as a share of the anchor's own spring
 *   links   [[i, j], ...]; left out, anchors closer than 1.6 x reach are linked
 *   limit   farthest an anchor may move
 *   wind    { push: [x, y, z], flutter: [x, y, z], rate, lag: [seconds per unit x, y, z] }, in units of displacement
 *   step    physics step in seconds
 */
export class Springs {
  constructor(o = {}) {
    Object.assign(this, { at: [[0, 0, 0]], reach: 1, hz: 1.6, zeta: .16, mass: 1, couple: .8, limit: .5, step: 1 / 480, wind: null, links: null, maxFrame: .1, stall: .5 }, o);
    const n = this.n = this.at.length; this.x = new Float64Array(n * 3); this.v = new Float64Array(n * 3); this.old = new Float64Array(n * 3); this.f = new Float64Array(n * 3);
    this.out = new Float32Array(n * 3); this.rest = new Float32Array(n * 4); this.at.forEach((p, i) => this.rest.set([p[0], p[1], p[2] || 0, 1 / this.reach], i * 4));
    if (!this.links) { this.links = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.hypot(...[0, 1, 2].map(a => (this.at[i][a] || 0) - (this.at[j][a] || 0))) < this.reach * 1.6) this.links.push([i, j]); }
    this.grabs = new Map(); this.time = 0; this.left = 0; this.steps = 0; this.still = false; this.tune();
  }
  /** Works out stiffness and damping from mass, swings per second and damping ratio. Call with new values at any time. */
  tune(o = {}) {
    Object.assign(this, o); const w = 2 * Math.PI * this.hz; this.k = this.mass * w * w; this.c = 2 * this.zeta * this.mass * w; this.kc = this.k * this.couple; this.cc = this.c * this.couple * .5; this.kg = this.k * 14; this.cg = this.c * 3 + 2 * Math.sqrt(this.kg * this.mass) * .5;
    // The step must stay small beside the fastest wobble the links can make, or the numbers blow up.
    const deg = new Array(this.n).fill(0); for (const [i, j] of this.links) { deg[i]++; deg[j]++; } const d = Math.max(0, ...deg), fast = Math.sqrt((this.k + 2 * d * this.kc + this.kg) / this.mass), drag = (this.c + 2 * d * this.cc + this.cg) / this.mass;
    this.h = this.step / Math.max(1, Math.ceil(this.step * fast), Math.ceil(this.step * drag)); return this;
  }
  /** One physics step: forces first, then velocity, then position. */
  tick() {
    const { x, v, f, k, c, kc, cc, kg, cg, h, mass, limit, wind: W, at, n, time } = this;
    for (let i = 0; i < n * 3; i++) f[i] = -k * x[i] - c * v[i];
    if (W && !this.still) for (let i = 0; i < n; i++) { const p = at[i], L = W.lag || [0, 0, 0], lag = p[0] * L[0] + p[1] * L[1] + (p[2] || 0) * L[2], b = breeze(time, lag), q = Math.sin((time - lag) * (W.rate || 5)) * (.35 + .65 * b); for (let a = 0; a < 3; a++) f[i * 3 + a] += k * ((W.push?.[a] || 0) * b + (W.flutter?.[a] || 0) * q); }
    for (const [i, j] of this.links) for (let a = 0; a < 3; a++) { const I = i * 3 + a, J = j * 3 + a, q = kc * (x[J] - x[I]) + cc * (v[J] - v[I]); f[I] += q; f[J] -= q; }
    for (const g of this.grabs.values()) for (let i = 0; i < n; i++) { const w = g.w[i]; if (w > .01) for (let a = 0; a < 3; a++) f[i * 3 + a] += w * (kg * (g.to[a] - x[i * 3 + a]) - cg * v[i * 3 + a]); }
    const top = limit * 2 * Math.PI * this.hz * 6;
    for (let i = 0; i < n; i++) { const I = i * 3; for (let a = 0; a < 3; a++) { v[I + a] += f[I + a] / mass * h; } const s = Math.hypot(v[I], v[I + 1], v[I + 2]); if (s > top) for (let a = 0; a < 3; a++) v[I + a] *= top / s; for (let a = 0; a < 3; a++) x[I + a] += v[I + a] * h;
      const d = Math.hypot(x[I], x[I + 1], x[I + 2]); if (d > limit) { let out = 0; for (let a = 0; a < 3; a++) { x[I + a] *= limit / d; out += v[I + a] * x[I + a] / limit; } if (out > 0) for (let a = 0; a < 3; a++) v[I + a] -= out * x[I + a] / limit; } }
    this.time += h; this.steps++;
  }
  /** Moves the clock on by dt seconds of real time. Long gaps are dropped, so a hidden tab never comes back with a jolt. */
  advance(dt) {
    if (!(dt > 0)) dt = 0; if (dt > this.stall) { dt = 0; this.left = 0; } else if (dt > this.maxFrame) dt = this.maxFrame;
    this.left += dt; let m = Math.floor(this.left / this.h + 1e-6); this.left = Math.max(0, this.left - m * this.h); const did = m; while (m-- > 0) { if (!m) this.old.set(this.x); this.tick(); }
    const a = Math.min(1, this.left / this.h); for (let i = 0; i < this.out.length; i++) this.out[i] = this.old[i] + (this.x[i] - this.old[i]) * a; return did;
  }
  /** Forget leftover time, after a pause. */
  resume() { this.left = 0; this.old.set(this.x); }
  reset() { this.x.fill(0); this.v.fill(0); this.grabs.clear(); this.resume(); this.out.fill(0); }
  near(p) { return this.at.map(q => Math.exp(-(((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + ((q[2] || 0) - (p[2] || 0)) ** 2) / this.reach ** 2))); }
  /** A tap: a sudden change of speed, strongest beside p. */
  poke(p, vel) { this.near(p).forEach((w, i) => { for (let a = 0; a < 3; a++) this.v[i * 3 + a] += w * (vel[a] || 0); }); }
  /** Push everything, for gusts, a vehicle passing, a phone being shaken. */
  shove(vel) { for (let i = 0; i < this.n; i++) for (let a = 0; a < 3; a++) this.v[i * 3 + a] += vel[a] || 0; }
  /** Hold the mesh at p under one pointer id; pull moves it by d; drop lets go. */
  grab(id, p) { const w = this.near(p), m = Math.max(...w); this.grabs.set(id, { w: w.map(q => m > 1e-9 ? q / m : 0), to: [0, 0, 0] }); }
  pull(id, d) { const g = this.grabs.get(id); if (!g) return false; const l = Math.hypot(d[0], d[1], d[2] || 0), s = l > this.limit ? this.limit / l : 1; g.to = [d[0] * s, d[1] * s, (d[2] || 0) * s]; return true; }
  drop(id) { return this.grabs.delete(id); }
  energy() { let e = 0; for (let i = 0; i < this.x.length; i++) e += .5 * this.mass * this.v[i] ** 2 + .5 * this.k * this.x[i] ** 2; for (const [i, j] of this.links) for (let a = 0; a < 3; a++) e += .5 * this.kc * (this.x[i * 3 + a] - this.x[j * 3 + a]) ** 2; return e; }
  /** The same answer the shader gives, on the processor: how far point p moves. pin is 0 where it is held and 1 where it is free. */
  move(p, pin = 1, from = this.out) { let W = 1e-4; const d = [0, 0, 0]; for (let i = 0; i < this.n; i++) { const r = this.rest, q = ((p[0] - r[i * 4]) ** 2 + (p[1] - r[i * 4 + 1]) ** 2 + ((p[2] || 0) - r[i * 4 + 2]) ** 2) * r[i * 4 + 3] ** 2, w = Math.exp(-q); W += w; for (let a = 0; a < 3; a++) d[a] += w * from[i * 3 + a]; } return d.map(q => q / W * pin); }
}

/** Shader code. soft() returns the moved point and turns the normal with it. pin.w is 0 at a held edge and 1 where the mesh is free; pin.xyz is its slope. */
export const softGLSL = n => `
uniform vec4 uSoftAt[${n}]; uniform vec3 uSoftBy[${n}];
vec3 soft(vec3 p, vec4 pin, inout vec3 nrm) {
  float W = 1e-4; vec3 D = vec3(0.), Sx = vec3(0.), Sy = vec3(0.), Sz = vec3(0.), S = vec3(0.);
  for (int i = 0; i < ${n}; i++) { vec3 r = p - uSoftAt[i].xyz; float k = uSoftAt[i].w * uSoftAt[i].w, w = exp(-dot(r, r) * k); vec3 u = uSoftBy[i], g = -2. * k * w * r; W += w; D += w * u; S += g; Sx += g.x * u; Sy += g.y * u; Sz += g.z * u; }
  D /= W; vec3 gx = (Sx - S.x * D) / W * pin.w + pin.x * D, gy = (Sy - S.y * D) / W * pin.w + pin.y * D, gz = (Sz - S.z * D) / W * pin.w + pin.z * D;
  nrm = nrm - vec3(dot(gx, nrm), dot(gy, nrm), dot(gz, nrm)); return p + D * pin.w;
}`;

/** The weight mask as a fixed vertex attribute: value and slope of free(x, y, z), 0 held to 1 free. */
export function pinMask(positions, free) {
  const n = positions.length / 3, A = new Float32Array(n * 4), e = 1e-4, F = (x, y, z) => Math.min(1, Math.max(0, free(x, y, z)));
  for (let i = 0; i < n; i++) { const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2]; A.set([(F(x + e, y, z) - F(x - e, y, z)) / (2 * e), (F(x, y + e, z) - F(x, y - e, z)) / (2 * e), (F(x, y, z + e) - F(x, y, z - e)) / (2 * e), F(x, y, z)], i * 4); } return A;
}

// ---------- three.js ----------
const chain = (m, key, f) => { const old = m.onBeforeCompile, was = m.customProgramCacheKey.call(m); m.onBeforeCompile = (s, r) => { old.call(m, s, r); f(s); }; m.customProgramCacheKey = () => key + was; m.needsUpdate = true; return m; };
/** Makes a three.js material follow the springs. The geometry needs an aPin attribute: new THREE.BufferAttribute(pinMask(...), 4). Give the shadow material the same treatment. */
export const soften = (m, springs) => chain(m, 'soft' + springs.n, s => {
  s.uniforms.uSoftAt = { value: springs.rest }; s.uniforms.uSoftBy = { value: springs.out };
  s.vertexShader = 'attribute vec4 aPin;\n' + softGLSL(springs.n) + '\n' + s.vertexShader;
  if (s.vertexShader.includes('#include <beginnormal_vertex>')) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 softP = soft(position, aPin, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = softP;');
  else s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 softN = vec3(0.); vec3 transformed = soft(position, aPin, softN);');
});

/**
 * One small set of linked springs shared by a whole field of plants, or a street of signs. The cost stays the same however many copies there are.
 * Neighbors in the set are linked, and each copy reads the two springs nearest its place, so a gust travels across the field.
 */
export class Bank extends Springs {
  constructor({ count = 8, span = 24, amp = .12, dir = [1, .35], ...o } = {}) {
    super({ at: Array.from({ length: count }, (_, i) => [i, 0, 0]), reach: 1, links: Array.from({ length: count }, (_, i) => [i, (i + 1) % count]), couple: .5, limit: amp * 3, step: 1 / 120, wind: { push: [amp * dir[0], 0, amp * dir[1]], flutter: [amp * .3 * dir[1], 0, amp * .3 * dir[0]], rate: 4.1, lag: [.55, 0, 0] }, ...o }); this.span = span;
  }
}
export const bankGLSL = n => `
uniform vec3 uBank[${n}]; uniform float uBankSpan;
vec3 bankAt(vec2 xz) { float j = fract(sin(dot(floor(xz * 4.), vec2(12.99, 78.23))) * 43758.55), f = (xz.x * .8 + xz.y * .6) / uBankSpan * ${n}. + j * .8, q = floor(f), t = smoothstep(0., 1., f - q); int a = int(mod(q, ${n}.)), b = int(mod(q + 1., ${n}.)); vec3 A = vec3(0.), B = vec3(0.); for (int i = 0; i < ${n}; i++) { if (i == a) A = uBank[i]; if (i == b) B = uBank[i]; } return mix(A, B, t); }`;
/** Instanced plants on a shared Bank. stem is the height of the model in its own units: the foot stays put, the top moves most. */
export const swayField = (m, bank, { stem = 1 } = {}) => chain(m, 'bank' + bank.n + '_' + stem, s => {
  s.uniforms.uBank = { value: bank.out }; s.uniforms.uBankSpan = { value: bank.span }; s.vertexShader = bankGLSL(bank.n) + '\n' + s.vertexShader.replace('#include <project_vertex>', `
#ifdef USE_INSTANCING
 vec4 bp = instanceMatrix * vec4(transformed, 1.); float bh = clamp(position.y / float(${stem}), 0., 1.2); vec3 bd = bankAt((modelMatrix * instanceMatrix[3]).xz) * bh * bh; bp.xyz += bd; bp.y -= dot(bd, bd) * .5; vec4 mvPosition = modelViewMatrix * bp; gl_Position = projectionMatrix * mvPosition;
#else
 #include <project_vertex>
#endif`);
});

// ---------- input and time ----------
/**
 * Mouse, touch and pen on a canvas. place(e) turns an event into scene coordinates, hit(p) returns the Springs under p or null.
 * Every pointer id is followed on its own, and a cancelled touch lets go just like a lifted one.
 */
export function pointers(el, { place, hit, changed = () => {} }) {
  const on = new Map(), away = new AbortController(), S = { signal: away.signal };
  const end = e => { const g = on.get(e.pointerId); if (!g) return; on.delete(e.pointerId); g.s.drop(e.pointerId); changed(on.size); };
  el.addEventListener('pointerdown', e => { if (e.button > 0 || on.has(e.pointerId)) return; const p = place(e), s = hit(p); if (!s) return; try { el.setPointerCapture(e.pointerId); } catch { } s.grab(e.pointerId, p); on.set(e.pointerId, { s, p }); changed(on.size); }, S);
  el.addEventListener('pointermove', e => { const g = on.get(e.pointerId); if (!g) return; const p = place(e); g.s.pull(e.pointerId, [p[0] - g.p[0], p[1] - g.p[1], (p[2] || 0) - (g.p[2] || 0)]); }, S);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end, S);
  // Keep the page from scrolling only while a finger is on something soft.
  el.addEventListener('touchstart', e => { if (on.size || [...e.changedTouches].some(t => hit(place(t)))) e.preventDefault(); }, { ...S, passive: false });
  const all = () => { for (const id of [...on.keys()]) end({ pointerId: id }); }; if (typeof window !== 'undefined') window.addEventListener('blur', all, S);
  return { get size() { return on.size; }, release: all, stop() { all(); away.abort(); } };
}
/** Phone motion. Call it from a button press: it asks for permission where the phone wants that. Resolves to a stop function, or null when refused or missing. */
export async function phoneMotion(give, scale = .02) {
  const D = globalThis.DeviceMotionEvent; if (!D) return null; try { if (D.requestPermission && await D.requestPermission() !== 'granted') return null; } catch { return null; }
  let last = null; const f = e => { const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; if (last) give([-(a.x - last[0]) * scale, -(a.y - last[1]) * scale, 0]); last = [a.x, a.y]; }; addEventListener('devicemotion', f); return () => removeEventListener('devicemotion', f);
}
/** Draws while the page is seen. After a hidden tab or a pause the clock starts fresh. frame(dt, now) gets seconds. */
export function loop(frame, wake = () => {}) {
  let id = 0, last = 0, on = false; const go = now => { if (!on) return; id = requestAnimationFrame(go); const dt = last ? (now - last) / 1000 : 0; last = now; frame(dt, now); };
  const api = { get running() { return on; }, start() { if (on || document.hidden) return; on = true; last = 0; wake(); id = requestAnimationFrame(go); }, stop() { on = false; cancelAnimationFrame(id); } }; let want = false;
  document.addEventListener('visibilitychange', () => { if (document.hidden) { want = on; api.stop(); } else if (want) api.start(); }); return api;
}
