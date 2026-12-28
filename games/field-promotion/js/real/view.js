// The realistic look: everything the battle draws when the comic look is off. The rules in game.js know nothing about it.
import * as THREE from 'three';
import { View } from '../game.js';
import { HALF, SIZE } from '../world.js';
import { Sky, Post, Water, Weather } from '../../tbg/sky.js';
import { WEATHER } from '../../tbg/vehicles.js';
import { SHADE } from '../../tbg/slim.js';
import { lookOf } from './looks.js';
import { Ground } from './ground.js';
import { Scenery, sunU } from './scenery.js';
import { RealFX } from './fx.js';
import { building, extras, derrick, drop, loot, rubble, surface, Build, S, snowU } from './shapes.js';

const rnd = Math.random, V = new THREE.Vector3();
export class RealView extends View {
  setup(renderer) {
    const g = this.g, w = g.world, scene = this.scene, L = this.L = lookOf(g.b.theme), low = this.low = this.q < 1; this.renderer = renderer;
    const X = WEATHER; snowU.value = L.land.snow * 0.6; S.earth[1] = L.land.d1; X.snow.value = L.land.snow * 0.22; X.wet.value = L.land.wet;
    this.skyb = new Sky(renderer, scene); this.skyb.set(L); this.sun = this.skyb.sun; const s = this.sun.shadow; s.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); s.radius = 2.2; s.camera.far = 420;
    this.water = new Water(scene); this.water.set(w.seaSouth || w.river ? { y: -0.62, color: L.water || 0x25383a } : null); this.shore();
    this.air = new Weather(scene); this.air.set(low ? null : L.weather);
    this.land = new Ground(w, scene, L, low); this.scenery = new Scenery(w, scene, L, low); w.art = this.scenery; this.scenery.ground = this.land.mesh; this.ground = w.build(scene, this.q);
    this.fx = new RealFX(scene, w, L, this.skyb, low, this.land); this.bmat = this.scenery.bmat; this.common();
    // What each side can see, eased so the edge glides instead of jumping.
    const n = w.fogData.length / 4; this.fogA = new Float32Array(n * 2); this.fogB = new Uint8Array(n * 4); this.fogT = new THREE.DataTexture(this.fogB, Math.sqrt(n), Math.sqrt(n)); this.fogT.minFilter = this.fogT.magFilter = THREE.LinearFilter; this.fogT.needsUpdate = true; this.first = true;
    const P = this.post = new Post(renderer, low), m = P.mixM.uniforms, o = P.out.uniforms; o.ex.value = L.grade.ex; o.sat.value = L.grade.sat; o.tint.value.set(...L.grade.tint); m.tW.value = this.fogT; m.uMp.value.set(-HALF, -HALF, SIZE, SIZE); m.uWar.value = 1; m.uCs.value = L.clouds; m.uMi.value.set(L.mist * 0.55, 0, 4, 0); m.uMc.value.set(L.sky.hor).multiplyScalar(1.15);
    this.level = low ? 0 : 2; this.slow = 0; this.ms = 16; this.scars();
  }
  // The water knows how deep it is: clear over the shallows, with foam where it meets the land.
  shore() { const w = this.g.world, n = 256, d = new Float32Array(n * n), u = this.water.u; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = w.h((i + 0.5) / n * SIZE - HALF, (j + 0.5) / n * SIZE - HALF); const h = new Uint16Array(d.length); d.forEach((v, i) => { h[i] = THREE.DataUtils.toHalfFloat(v); }); const t = this.deep = new THREE.DataTexture(h, n, n, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; u.tH.value = t; u.uBox.value.set(-HALF, SIZE, -0.62); u.uSurf.value = w.seaSouth ? 1 : 0.15; }
  common() { this.cache = {}; this.rings = []; this.markers = []; this.floats = []; this.wrecks = []; this.strikes = []; this.time = 0; this.prints = []; this.sites = []; this.setupArmy(); super.markerMats(); }
  // Ground that has already been fought over.
  scars() { const w = this.g.world, n = Math.round(260 * this.L.war), r = Math.random; for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 240, z = (r() - 0.5) * 240; if (w.h(x, z) > 0.4 && w.roadDist(x, z) > 4 && Math.hypot(x - w.pBase.x, z - w.pBase.z) > 26) this.land.crater(x, z, 0.8 + r() * r() * 2); } }
  // ---------- buildings ----------
  bmodel(type) { return (this.cache['b' + type] ||= building(type)); }
  scaffold(e) { const b = new Build(e.id), m = this.bmodel(e.type).geo; m.computeBoundingBox(); const B = m.boundingBox, x0 = B.min.x - 0.35, x1 = B.max.x + 0.35, z0 = B.min.z - 0.35, z1 = B.max.z + 0.35, h = Math.min(6, B.max.y); const nx = Math.max(2, Math.round((x1 - x0) / 2.4)), nz = Math.max(2, Math.round((z1 - z0) / 2.4));
    for (let y = 1.6; y < h + 0.8; y += 1.7) { for (const z of [z0, z1]) b.bar([x0 - 0.3, y, z], [x1 + 0.3, y, z], 0.05, S.wood, 5); for (const x of [x0, x1]) b.bar([x, y, z0 - 0.3], [x, y, z1 + 0.3], 0.05, S.wood, 5); b.box(x1 - x0, 0.06, 0.5, S.plank, (x0 + x1) / 2, y + 0.06, z1 + 0.22); }
    for (let i = 0; i <= nx; i++) for (const z of [z0, z1]) b.bar([x0 + (x1 - x0) * i / nx, 0, z], [x0 + (x1 - x0) * i / nx, h + 0.7, z], 0.06, S.wood, 5); for (let i = 1; i < nz; i++) for (const x of [x0, x1]) b.bar([x, 0, z0 + (z1 - z0) * i / nz], [x, h + 0.7, z0 + (z1 - z0) * i / nz], 0.06, S.wood, 5);
    b.crates(x1 + 0.9, z0 + 1, 4, S.plank); return b.geo(); }
  makeB(e) { const m = this.bmodel(e.type), o = new THREE.Group(), mesh = new THREE.Mesh(m.geo, this.bmat); mesh.castShadow = mesh.receiveShadow = true; o.add(mesh); e.mesh = mesh;
    if (e.built < 1) { mesh.material = surface(); m.geo.computeBoundingBox(); e.tall = m.geo.boundingBox.max.y; if (e.tall > 1.6 || e.r > 3) { e.poles = new THREE.Mesh(this.scaffold(e), this.bmat); e.poles.castShadow = true; o.add(e.poles); } this.grow(e); }
    if (m.flag) { const f = this.flag(e.side); f.position.set(m.flag.x, m.flag.y, m.flag.z); f.castShadow = true; o.add(f); e.flag = f; }
    this.gunOf(e, m.gun);
    if (e.type === 'hq' || e.type === 'workshop') { const c = Math.cos(e.rot), s = Math.sin(e.rot), p = e.type === 'hq' ? [2.6, 8, -1] : [2.5, 7.8, -2.6]; this.fx.emit({ kind: 'smoke', x: e.x + p[0] * c + p[2] * s, y: e.y + p[1], z: e.z - p[0] * s + p[2] * c, rate: 0.55, spread: 0.2 }); }
    return o; }
  grow(e) { if (!e.mesh?.material.userData.cut || e.mesh.material === this.bmat) return; e.mesh.material.userData.cut.value = 0.25 + e.built * (e.tall + 0.6); e.mesh.castShadow = e.built > 0.5; }
  finish(b) { if (b.mesh) { if (b.mesh.material !== this.bmat) b.mesh.material.dispose(); b.mesh.material = this.bmat; b.mesh.castShadow = true; } if (b.poles) { b.obj.remove(b.poles); b.poles.geometry.dispose(); b.poles = null; } this.fx.dust(b.x, b.y + 1, b.z, 8); }
  collapse(b) { const y = this.g.world.h(b.x, b.z); this.fx.explode(b.x, b.y + 1.5, b.z, 1.6); for (let i = 0; i < 14; i++) this.fx.f.cloud(b.x + (rnd() - 0.5) * b.r * 2, y + 0.8, b.z + (rnd() - 0.5) * b.r * 2, b.r * 0.6); this.fx.emit({ kind: 'fire', x: b.x, y: y + 0.8, z: b.z, spread: b.r, rate: 0.09, dur: 20 }); this.g.hooks.sound?.('boom', b);
    const k = 1 + (b.id % 2), r = new THREE.Mesh(this.cache['rub' + k] ||= rubble(k + 4, 2.5), this.bmat); r.position.set(b.x, y - 0.05, b.z); r.rotation.y = b.id; r.scale.setScalar(b.r / 2.5); r.scale.y = Math.min(1.4, b.r / 2.5); r.castShadow = r.receiveShadow = true; this.scene.add(r); }
  hqLevel() { for (const s of ['p', 'e']) { const lv = this.g.tier(s); for (const b of this.g.ents) { if (b.type !== 'hq' || b.side !== s || b.gone || !b.obj || b.hqLv === lv) continue; b.hqLv = lv; if (b.extras) b.obj.remove(b.extras); const geo = extras(lv); if (geo) { b.extras = new THREE.Mesh(geo, this.bmat); b.extras.castShadow = b.extras.receiveShadow = true; b.obj.add(b.extras); } if (s === 'p' && lv > 1) this.fx.dust(b.x, b.y + 2, b.z, 14); } } }
  makeOther(e) { if (e.cls === 'res') { if (e.type === 'wood') return null; const der = e.type === 'fuel' && e.id % 2 === 0, k = der ? 'derrick' : 'r' + e.type, o = new THREE.Mesh(this.cache[k] ||= der ? derrick() : drop(e.type), this.bmat); o.castShadow = o.receiveShadow = true; e.flare = this.fx.emit({ kind: 'flare', x: e.x + 1, y: e.y + 0.4, z: e.z + 1.6, rate: 0.3, col: e.type === 'ammo' ? 0xd04040 : 0xd0a030 }); return o; }
    const o = new THREE.Group(), c = new THREE.Mesh(this.cache.loot ||= loot(), this.bmat); c.castShadow = true; o.add(c); const glow = new THREE.Mesh(this.cache.glow ||= new THREE.RingGeometry(1.25, 1.5, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.7, depthWrite: false })); glow.position.y = 0.08; o.add(glow); e.glow = glow; return o; }
  make(e) { let o = null; if (e.cls === 'unit') { this.makeUnit(e); return; } o = e.cls === 'bldg' ? this.makeB(e) : this.makeOther(e); if (!o) return; o.position.set(e.x, e.y, e.z); o.rotation.y = e.rot || 0; this.scene.add(o); e.obj = o; }
  ghostGeo(type) { return this.bmodel(type).geo; }
  // ---------- each frame ----------
  shows(e) { const w = this.g.world; return e.side === 'p' || e.side === 'n' ? (e.cls === 'loot' || e.cls === 'res' ? w.explored(e.x, e.z) : true) : e.cls === 'bldg' ? w.explored(e.x, e.z) : w.visible(e.x, e.z) || (e.dead && w.explored(e.x, e.z)); }
  update(dt) { this.time += dt; const g = this.g, w = g.world;
    for (const e of g.ents) { if (e.gone || !e.obj) continue; const vis = this.shows(e); e.obj.visible = vis; if (e.flare) e.flare.paused = !vis; if (!vis) continue;
      if (e.cls === 'bldg') { if (e.type === 'hq' && e.hqLv !== g.tier(e.side) && e.built >= 1) this.hqLevel(); if (e.built < 1) this.grow(e); if (e.flag) { const p = e.flag.geometry.attributes.position, b = e.flag.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, (Math.sin(x * 2.4 - this.time * 6) * 0.2 + Math.sin(x * 4.1 - this.time * 8.5 + b[i * 3 + 1]) * 0.07) * x / 2.4); p.setY(i, b[i * 3 + 1] - x * x * 0.03); } p.needsUpdate = true; } }
      else if (e.cls === 'loot') { e.glow.material.opacity = 0.4 + Math.sin(this.time * 4) * 0.3; }
      else if (e.cls === 'res') { const k = Math.max(0.45, Math.min(1, e.amount / 1600 + 0.2)); e.obj.scale.setScalar(k); } }
    this.army(dt); this.scenery.update(dt, this.time, this.L.wind, this.fx); this.rest(dt); this.fx.update(dt); this.rings_(); }
  follow(t, d) { this.camTarget = t; this.camD = d; const k = this.skyb; k.follow(t.x, t.y, Math.min(128, Math.max(48, d * 1.15)), this.time, t.z - d * 0.12); }
  fog(dt) { const D = this.g.world.fogData, A = this.fogA, B = this.fogB, k = this.first ? 1 : 1 - Math.exp(-dt * 5); this.first = false; for (let i = 0, n = A.length / 2; i < n; i++) { const r = D[i * 4], q = D[i * 4 + 1]; A[i * 2] += (r - A[i * 2]) * k; A[i * 2 + 1] += (q - A[i * 2 + 1]) * k; B[i * 4] = A[i * 2]; B[i * 4 + 1] = A[i * 2 + 1]; } this.fogT.needsUpdate = true; }
  resize(w, h) { const r = this.renderer, q = r.getPixelRatio(); this.post.size(Math.round(w * q), Math.round(h * q)); }
  render(cam, dt) { if (!this.post.w) this.resize(innerWidth, innerHeight); const c = cam.position, t = this.camTarget || c, m = this.post.mixM.uniforms; this.skyb.dome.position.copy(c); this.water.u.uT.value = this.time; if (this.L.weather && !this.low) this.air.update(this.time, V.set(t.x, t.y + 10, t.z), this.L.wind); m.uTm.value = this.time; this.fog(dt); this.land.flush();
    sunU.uSunV.value.copy(this.skyb.dir).transformDirection(cam.matrixWorldInverse); sunU.uSunC.value.copy(this.sun.color).multiplyScalar(this.sun.intensity); this.post.render(this.scene, cam, this.fx.f, this.skyb.dir, 1); }
  // Steps the picture down when the computer cannot keep up.
  pace(ms) { this.ms += (Math.min(200, ms) - this.ms) * 0.04; this.slow = this.ms > 30 ? this.slow + ms : 0; if (this.slow < 3500 || !this.level) return; this.level--; this.slow = 0; this.ms = 16; this.post.quality = this.level; const r = this.renderer; r.setPixelRatio(Math.min(r.getPixelRatio(), this.level ? 1.25 : 1)); r.setSize(innerWidth, innerHeight); this.resize(innerWidth, innerHeight); if (!this.level) { const s = this.sun.shadow; s.mapSize.set(1024, 1024); s.map?.dispose(); s.map = null; } }
  dispose() { this.post.dispose(); this.land.dispose(); this.scenery.dispose(); this.fogT.dispose(); this.deep.dispose(); this.skyb.rt?.dispose(); this.skyb.pm.dispose(); this.fx.dispose(); this.freeArmy(); this.g.world.art = null; WEATHER.snow.value = WEATHER.wet.value = 0; }
}
