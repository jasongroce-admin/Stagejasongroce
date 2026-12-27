// Particles, tracers, scorch marks and synthesized sound.
import * as THREE from 'three';

const VS = `attribute vec4 pcol; attribute float psize; varying vec4 vC; uniform float uScale;
void main(){ vC = pcol; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = psize * uScale / max(1.0, -mv.z); gl_Position = projectionMatrix * mv; }`;
const FS = `varying vec4 vC; uniform float uSoft; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;
  float a = smoothstep(0.5, 0.5 - uSoft, r); gl_FragColor = vec4(vC.rgb, vC.a * a); }`;

class Pool {
  constructor(max, additive) {
    this.max = max; this.n = 0; this.p = []; const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.size = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('pcol', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('psize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uScale: { value: 400 }, uSoft: { value: additive ? 0.45 : 0.35 } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.geo = g;
  }
  spawn(o) { if (this.p.length >= this.max) this.p.shift(); this.p.push(o); }
  update(dt) {
    const P = this.p; let w = 0;
    for (let i = 0; i < P.length; i++) { const q = P[i]; q.t += dt; if (q.t >= q.life) continue;
      q.vy -= q.g * dt; const dr = Math.max(0, 1 - q.drag * dt); q.vx *= dr; q.vy *= dr; q.vz *= dr; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.floor != null && q.y < q.floor) { q.y = q.floor; q.vy *= -0.3; }
      const k = q.t / q.life; P[w++] = q;
      const j = w - 1; this.pos[j * 3] = q.x; this.pos[j * 3 + 1] = q.y; this.pos[j * 3 + 2] = q.z;
      const c0 = q.c0, c1 = q.c1; this.col[j * 4] = c0[0] + (c1[0] - c0[0]) * k; this.col[j * 4 + 1] = c0[1] + (c1[1] - c0[1]) * k; this.col[j * 4 + 2] = c0[2] + (c1[2] - c0[2]) * k;
      this.col[j * 4 + 3] = q.a * (k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9) ; this.size[j] = q.s0 + (q.s1 - q.s0) * Math.sqrt(k); }
    P.length = w; this.geo.setDrawRange(0, w);
    for (const n of ['position', 'pcol', 'psize']) this.geo.attributes[n].needsUpdate = true;
  }
}
const col3 = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

export class FX {
  constructor(scene, world, quality = 1) {
    this.scene = scene; this.world = world; this.q = quality;
    this.smoke = new Pool(quality < 1 ? 900 : 1800, false); this.fire = new Pool(quality < 1 ? 700 : 1400, true);
    scene.add(this.smoke.points, this.fire.points);
    const tg = new THREE.BufferGeometry(); this.tmax = 300; this.tpos = new Float32Array(this.tmax * 6); this.tcol = new Float32Array(this.tmax * 6);
    tg.setAttribute('position', new THREE.BufferAttribute(this.tpos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(this.tcol, 3));
    this.tracers = []; this.tline = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); this.tline.frustumCulled = false; scene.add(this.tline);
    // scorch marks
    const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; let tex = null;
    if (cv) { cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(20,16,12,0.85)'); g.addColorStop(0.6, 'rgba(30,24,18,0.5)'); g.addColorStop(1, 'rgba(30,24,18,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); tex = new THREE.CanvasTexture(cv); }
    this.scMax = 160; this.scN = 0;
    this.scorch = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), this.scMax);
    this.scorch.count = 0; this.scorch.frustumCulled = false; scene.add(this.scorch);
    this.lights = []; for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffa040, 0, 30, 2); scene.add(l); this.lights.push({ l, t: 0 }); }
    this.emitters = []; this.time = 0;
  }
  setScale(px) { this.smoke.mat.uniforms.uScale.value = px; this.fire.mat.uniforms.uScale.value = px; }
  p(pool, x, y, z, o) { pool.spawn({ x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g || 0, drag: o.drag ?? 0.6, t: 0, life: o.life || 1, s0: o.s0 || 1, s1: o.s1 ?? o.s0 ?? 1, c0: o.c0, c1: o.c1 || o.c0, a: o.a ?? 1, floor: o.floor }); }
  flash(x, y, z, big = 1) { this.p(this.fire, x, y, z, { life: 0.07 + big * 0.03, s0: 2.5 * big, s1: 1.2 * big, c0: col3(0xffd890), c1: col3(0xff7020), drag: 0 }); this.light(x, y, z, 1.2 * big, 0.08); }
  dust(x, y, z, n = 3, c = 0x9a8a6a) { for (let i = 0; i < n; i++) this.p(this.smoke, x, y, z, { vx: (Math.random() - 0.5) * 2, vy: 0.6 + Math.random(), vz: (Math.random() - 0.5) * 2, life: 1.2 + Math.random(), s0: 1, s1: 3.5, c0: col3(c), a: 0.35, drag: 1.5 }); }
  hit(x, y, z, kind = 'ground') { if (kind === 'metal') for (let i = 0; i < 4; i++) this.p(this.fire, x, y, z, { vx: (Math.random() - 0.5) * 10, vy: Math.random() * 6, vz: (Math.random() - 0.5) * 10, g: 14, life: 0.3, s0: 0.35, s1: 0.1, c0: col3(0xffe0a0), c1: col3(0xff6010), drag: 0.5 });
    else this.p(this.smoke, x, y, z, { vy: 1.2, life: 0.6, s0: 0.5, s1: 1.6, c0: col3(0x7a6a50), a: 0.5 }); }
  explode(x, y, z, size = 1) {
    const s = size, f = this.fire, sm = this.smoke;
    for (let i = 0; i < 10 * s + 4; i++) { const a = Math.random() * 6.283, v = (2 + Math.random() * 7) * s; this.p(f, x, y + 0.5, z, { vx: Math.cos(a) * v, vy: 2 + Math.random() * 8 * s, vz: Math.sin(a) * v, g: 3, drag: 2.4, life: 0.35 + Math.random() * 0.35, s0: 3 * s, s1: 5.5 * s, c0: col3(0xfff0b0), c1: col3(0xc04010) }); }
    for (let i = 0; i < 12 * s + 4; i++) { const a = Math.random() * 6.283, v = (1 + Math.random() * 4) * s; this.p(sm, x, y + 0.6, z, { vx: Math.cos(a) * v, vy: 1.5 + Math.random() * 4 * s, vz: Math.sin(a) * v, g: -0.3, drag: 1.2, life: 2 + Math.random() * 2.5 * s, s0: 2.5 * s, s1: 9 * s, c0: col3(0x3a3530), c1: col3(0x8a8478), a: 0.55 }); }
    for (let i = 0; i < 8 * s; i++) this.p(sm, x, y + 0.5, z, { vx: (Math.random() - 0.5) * 18 * s, vy: 6 + Math.random() * 10 * s, vz: (Math.random() - 0.5) * 18 * s, g: 22, drag: 0.2, life: 1 + Math.random() * 0.6, s0: 0.5, s1: 0.4, c0: col3(0x4a3a2a), a: 0.9, floor: this.world.h(x, z) });
    this.light(x, y + 2, z, 6 * s, 0.25); this.scorchAt(x, z, 3 + 2.5 * s);
  }
  light(x, y, z, k, t) { const L = this.lights.reduce((a, b) => (a.t < b.t ? a : b)); L.l.position.set(x, y, z); L.l.intensity = k * 60; L.t = t; L.t0 = t; L.k = k * 60; }
  scorchAt(x, z, s) { const d = new THREE.Object3D(); d.position.set(x, this.world.h(x, z) + 0.06, z); d.rotation.y = Math.random() * 6; d.scale.setScalar(s); d.updateMatrix(); this.scorch.setMatrixAt(this.scN % this.scMax, d.matrix); this.scN++; this.scorch.count = Math.min(this.scMax, this.scN); this.scorch.instanceMatrix.needsUpdate = true; }
  tracer(ax, ay, az, bx, by, bz, col = 0xffd070, life = 0.09) { this.tracers.push({ a: [ax, ay, az], b: [bx, by, bz], c: col3(col), t: 0, life }); if (this.tracers.length > this.tmax) this.tracers.shift(); }
  // continuous emitters: burning wrecks, chimney smoke, flares
  emit(o) { this.emitters.push({ t: 0, acc: 0, ...o }); return this.emitters[this.emitters.length - 1]; }
  update(dt) {
    this.time += dt;
    for (const e of this.emitters) { e.t += dt; if (e.paused) continue; e.acc += dt; const rate = e.rate || 0.12;
      while (e.acc > rate) { e.acc -= rate; const x = e.x + (Math.random() - 0.5) * (e.spread || 1), z = e.z + (Math.random() - 0.5) * (e.spread || 1);
        if (e.kind === 'fire') { this.p(this.fire, x, e.y, z, { vy: 2 + Math.random() * 2, life: 0.5 + Math.random() * 0.4, s0: 1.6, s1: 0.5, c0: col3(0xffc060), c1: col3(0xc03008), drag: 0.5 }); this.p(this.smoke, x, e.y + 1, z, { vy: 2.5, vx: 0.6, life: 3.5, s0: 1.5, s1: 6, c0: col3(0x26221e), c1: col3(0x6a645a), a: 0.6, drag: 0.2 }); }
        else if (e.kind === 'flare') this.p(this.smoke, x, e.y, z, { vy: 2.6, vx: 0.4, life: 3, s0: 0.8, s1: 4, c0: col3(e.col || 0xd04040), c1: col3(0xb0a090), a: 0.6, drag: 0.3 });
        else this.p(this.smoke, x, e.y, z, { vy: 1.6, vx: 0.5, life: 4, s0: 1, s1: 5, c0: col3(0x8a8478), c1: col3(0xb8b4aa), a: 0.35, drag: 0.2 }); }
    }
    this.emitters = this.emitters.filter(e => !e.dur || e.t < e.dur);
    this.smoke.update(dt); this.fire.update(dt);
    let w = 0; for (const t of this.tracers) { t.t += dt; if (t.t > t.life) continue; const k = t.t / t.life, k2 = Math.min(1, k + 0.45);
      for (let i = 0; i < 3; i++) { this.tpos[w * 6 + i] = t.a[i] + (t.b[i] - t.a[i]) * k; this.tpos[w * 6 + 3 + i] = t.a[i] + (t.b[i] - t.a[i]) * k2; this.tcol[w * 6 + i] = t.c[i]; this.tcol[w * 6 + 3 + i] = t.c[i] * 0.4; } w++; if (w >= this.tmax) break; }
    this.tracers = this.tracers.filter(t => t.t <= t.life); this.tline.geometry.setDrawRange(0, w * 2); this.tline.geometry.attributes.position.needsUpdate = true; this.tline.geometry.attributes.color.needsUpdate = true;
    for (const L of this.lights) { if (L.t > 0) { L.t -= dt; L.l.intensity = Math.max(0, L.k * (L.t / L.t0)); } else L.l.intensity = 0; }
  }
}

// ---------- sound ----------
export class Sound {
  constructor() { this.on = true; this.voice = true; this.ctx = null; this.last = {}; this.lastVoice = 0; }
  init() { if (this.ctx || typeof window === 'undefined') return; try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.master = this.ctx.createGain(); this.master.gain.value = 0.55; this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 1.5; this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.amb = this.ctx.createGain(); this.amb.gain.value = 0; this.amb.connect(this.master); const src = this.ctx.createBufferSource(); src.buffer = this.noise; src.loop = true; const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180; src.connect(f).connect(this.amb); src.start();
    } catch (e) { this.ctx = null; } }
  resume() { this.init(); if (this.ctx?.state === 'suspended') this.ctx.resume(); }
  burst(vol, freq, q, dur, type = 'bandpass', pitch = 0) { const c = this.ctx; if (!c || !this.on || vol < 0.01) return; const t = c.currentTime, s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
    if (pitch) { const o = c.createOscillator(), og = c.createGain(); o.frequency.setValueAtTime(pitch, t); o.frequency.exponentialRampToValueAtTime(pitch * 0.4, t + dur); og.gain.setValueAtTime(vol * 0.9, t); og.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(og).connect(this.master); o.start(t); o.stop(t + dur); } }
  play(kind, dist = 0) { if (!this.ctx || !this.on) return; const now = this.ctx.currentTime, gap = { flame: 0.12, rifle: 0.04, mg: 0.05, cannon: 0.06, boom: 0.08, click: 0.03 }[kind] || 0.05; if (now - (this.last[kind] || 0) < gap) return; this.last[kind] = now;
    const v = Math.max(0, 1 - dist / 170) ** 1.6;
    switch (kind) {
      case 'rifle': this.burst(0.35 * v, 1600, 0.8, 0.14); break;
      case 'mg': this.burst(0.25 * v, 1300, 0.9, 0.08); break;
      case 'cannon': this.burst(0.7 * v, 500, 0.6, 0.55, 'lowpass', 90); break;
      case 'boom': this.burst(0.9 * v, 320, 0.5, 1.3, 'lowpass', 55); break;
      case 'rocket': this.burst(0.3 * v, 2400, 2, 0.5, 'bandpass'); break;
      case 'flak': this.burst(0.45 * v, 700, 0.7, 0.35, 'lowpass', 140); break;
      case 'click': this.tone(880, 0.05, 0.08); break;
      case 'build': this.tone(220, 0.04, 0.1, 'square'); break;
      case 'radio': this.tone(1200, 0.08, 0.06); setTimeout(() => this.tone(900, 0.08, 0.06), 90); break;
      case 'done': this.tone(660, 0.12, 0.1); setTimeout(() => this.tone(990, 0.16, 0.1), 120); break;
      case 'alarm': for (let i = 0; i < 3; i++) setTimeout(() => this.tone(520, 0.18, 0.12, 'sawtooth'), i * 260); break;
      case 'flame': this.burst(0.25 * v, 600, 0.4, 0.3, 'lowpass'); break;
      case 'sniper': this.burst(0.5 * v, 1900, 0.7, 0.25); break;
      case 'plane': this.burst(0.35 * v, 200, 1, 1.6, 'lowpass', 110); break;
    } }
  tone(f, dur, vol, type = 'sine') { const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02); }
  ambience(k) { if (this.amb) this.amb.gain.value = this.on ? Math.min(0.25, k) : 0; }
  say(text) { if (!this.voice || !this.on || typeof speechSynthesis === 'undefined') return; const now = Date.now(); if (now - this.lastVoice < 1800) return; this.lastVoice = now;
    try { const u = new SpeechSynthesisUtterance(text); u.rate = 1.15; u.pitch = 0.8; u.volume = 0.6; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
}
