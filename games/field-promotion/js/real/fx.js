// Smoke, fire, dust and shell bursts of the realistic look, behind the same calls the comic look uses.
import * as THREE from 'three';
import { FX } from '../../tbg/fx.js';

const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)), col = new THREE.Color();
export class RealFX {
  constructor(scene, world, look, sky, low, ground) { this.w = world; this.ground = ground; this.f = new FX(scene, { at: (x, z) => world.h(x, z) }, low); this.f.setup({ sky: look.sky, ground: { uD1: look.land.d1, uD2: look.land.d2 } }, sky); this.f.wind = look.wind; this.emitters = []; this.snow = look.land.snow > 0.3; }
  setScale() {}
  seen(x, z) { return this.w.visible(x, z); }
  flash(x, y, z, big = 1) { this.f.add({ x, y, z, vx: 0, vy: 0, vz: 0, life: 0.06 + 0.02 * big, s0: 0.42 * big, s1: 0.2 * big, c: [1, 0.7, 0.3], a: 1, heat: 1.7, drag: 0 }); if (big > 0.5) this.f.light(x, y, z, 90 * big); }
  // The blast of a big gun, thrown the way it points.
  muzzle(x, y, z, dir, s) { this.f.muzzle(x, y, Math.sin(dir), 0, s, z, Math.cos(dir), 0.8); }
  dust(x, y, z, n = 3, c) { if (c && this.snow) { for (let i = 0; i < n; i++) this.f.add({ x, y, z, vx: rnd(-1, 1), vy: rnd(0.3, 1.3), vz: rnd(-1, 1), life: rnd(0.8, 1.6), s0: 0.5, s1: 1.5, c: [0.75, 0.8, 0.86], a: 0.3, drag: 1.4, w: 0.5 }); return; } for (let i = 0; i < n; i++) this.f.dust(x + rnd(-1, 1), y, z + rnd(-1, 1), 1.5); }
  puff(x, y, z, s) { this.f.dust(x, y, z, s); }
  hit(x, y, z, kind = 'ground') { if (kind === 'metal') { this.f.spark(x, y, z, 12, 13, 1.2); return; } const s = this.f.soil; for (let i = 0; i < 3; i++) this.f.add({ x, y, z, vx: rnd(-1.6, 1.6), vy: rnd(2, 5), vz: rnd(-1.6, 1.6), life: rnd(0.3, 0.7), s0: 0.05, s1: 0.04, c: s, a: 1, g: 14, drag: 0.4, clod: 1 }); this.f.add({ x, y, z, vx: 0, vy: 1.6, vz: 0, life: 0.6, s0: 0.22, s1: 0.8, c: this.f.dustC, a: 0.45, drag: 1.5, w: 0.4 }); }
  explode(x, y, z, size = 1) { this.f.explosion(x, y, z, 2.1 + 1.7 * size, { dirt: y - this.w.h(x, z) < 2 }); if (y - this.w.h(x, z) < 3.5 && this.w.h(x, z) > -0.3) this.scorchAt(x, z, 1.2 + 1.1 * size); }
  scorchAt(x, z, r) { this.ground.crater(x, z, Math.min(3.4, r)); }
  light(x, y, z, k) { this.f.light(x, y, z, 60 * k); }
  tracer(ax, ay, az, bx, by, bz, c = 0xffd070) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 1, v = 190; col.set(c); this.f.add({ x: ax + dx / d, y: ay + dy / d, z: az + dz / d, vx: dx / d * v, vy: dy / d * v, vz: dz / d * v, life: Math.max(0.04, (d - 1) / v), s0: 0.035, s1: 0.035, c: [col.r, col.g, col.b], a: 1, heat: 1.25, str: 0.16, drag: 0 }); }
  flame(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dz) || 1; for (let i = 0; i < 5; i++) { const k = rnd(0.85, 1.15), v = d * 2.1 * k; this.f.add({ x: ax + dx / d * i * 0.4, y: ay, z: az + dz / d * i * 0.4, vx: dx / d * v + rnd(-0.8, 0.8), vy: dy / d * v * 0.6 + 1.2 + rnd(0.8), vz: dz / d * v + rnd(-0.8, 0.8), life: rnd(0.45, 0.7), s0: 0.16, s1: rnd(0.8, 1.35), c: [0.07, 0.05, 0.03], a: 0.9, heat: rnd(1, 1.35), g: 1.5, drag: 1.1 }); } this.f.light(bx, by + 1, bz, 60); if (Math.random() < 0.3) this.f.smoke(bx, by + 1.2, bz, 1.2, 2.4, 0.05, 0.4, 2.6); }
  // continuous emitters: burning wrecks, chimneys, signal smoke
  emit(o) { const e = { t: 0, acc: 0, ...o }; this.emitters.push(e); return e; }
  update(dt) {
    for (const e of this.emitters) { e.t += dt; if (e.paused || (e.kind !== 'flare' && !this.w.explored(e.x, e.z))) continue; e.acc += dt; const rate = (e.rate || 0.12) * (e.kind === 'fire' ? 1.1 : 1); let n = 0;
      while (e.acc > rate) { e.acc -= rate; if (++n > 4) { e.acc = 0; break; } const s = e.spread || 1, x = e.x + rnd(-s, s) * 0.5, z = e.z + rnd(-s, s) * 0.5, fade = e.dur ? Math.min(1, (e.dur - e.t) / 6) : 1;
        if (e.kind === 'fire') { this.f.flame(x, e.y, z, 0.95 * (0.4 + 0.6 * fade)); if (Math.random() < 0.3) this.f.smoke(x, e.y + 1.5, z, 1.5, 4.2, 0.04, 0.5 * fade, 3.4); if (Math.random() < 0.08) this.f.light(x, e.y + 1, z, 55); }
        else if (e.kind === 'flare') { col.set(e.col || 0xd04040); this.f.add({ x, y: e.y, z, vx: rnd(-0.2, 0.2), vy: rnd(1.8, 2.6), vz: rnd(-0.2, 0.2), life: rnd(3, 4.4), s0: 0.22, s1: 1.7, c: [col.r * 0.85, col.g * 0.85, col.b * 0.85], a: 0.75, drag: 0.35, w: 0.7 }); }
        else this.f.smoke(x, e.y, z, 0.8, 4.5, 0.3, 0.42, 1.5); } }
    this.emitters = this.emitters.filter((e) => !e.dur || e.t < e.dur); this.f.update(dt); }
  dispose() { for (const s of [this.f.layer, this.f.mesh]) s?.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
}
