// Destructible targets: block buildings, bridge, depot, vehicles, AA. Staged damage, collapse, rubble, fire.
import * as THREE from 'three';
import { rng } from './core.js';

const dummy = new THREE.Object3D();

function mat(color, extras = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.08, ...extras });
}

export class Targets {
  constructor(scene, terrain, quality) {
    this.scene = scene; this.ter = terrain; this.q = quality;
    this.list = []; this.blocks = []; this.debris = [];
    this.group = new THREE.Group(); scene.add(this.group);
    this.rand = rng(1944);
    this.blockMesh = null; this.debrisMesh = null;
    this.rubbleMat = mat(0x8d7b64);
    this.fire = [];
  }
  addBuilding(name, x, z, nx, ny, nz, color, kind = 'building', primary = false) {
    const y = this.ter.height(x, z);
    const t = { id: this.list.length, name, kind, primary, x, y, z, nx, ny, nz, hp: nx * ny * nz, max: nx * ny * nz, alive: true, spotted: false, burning: 0, stage: 0, color };
    const blocks = [];
    for (let iy = 0; iy < ny; iy++) for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      if (iy > 0 && ix > 0 && ix < nx - 1 && iz > 0 && iz < nz - 1) continue; // hollow
      blocks.push({ ix, iy, iz, hp: 18, live: 1 });
    }
    t.blocks = blocks; t.max = t.hp = blocks.length;
    t.chunks = this.fracture(t);
    t.fractured = false;
    this.list.push(t); return t;
  }
  // Pre-fracture a building into Voronoi cells. Chunks stay hidden until a hard hit, then replace the intact blocks.
  fracture(t) {
    const budget = Math.max(12, this.q.chunks);
    const w = t.nx * 3.2, h = Math.max(3, t.ny * 3.0), d = t.nz * 3.2;
    const seeds = [];
    const gx = Math.max(2, Math.round(Math.cbrt(budget) * (w / Math.max(w, d, h))));
    const gy = Math.max(2, Math.round(Math.cbrt(budget) * (h / Math.max(w, d, h))));
    const gz = Math.max(2, Math.round(budget / (gx * gy)));
    for (let iy = 0; iy < gy && seeds.length < budget; iy++) for (let iz = 0; iz < gz && seeds.length < budget; iz++) for (let ix = 0; ix < gx && seeds.length < budget; ix++) {
      seeds.push({
        x: t.x - w / 2 + (ix + 0.2 + this.rand() * 0.6) * (w / gx),
        y: t.y + 0.4 + (iy + 0.15 + this.rand() * 0.7) * (h / gy),
        z: t.z - d / 2 + (iz + 0.2 + this.rand() * 0.6) * (d / gz),
      });
    }
    return seeds.map((s, i) => {
      let near = 1e9;
      for (let j = 0; j < seeds.length; j++) if (j !== i) {
        const dd = Math.hypot(s.x - seeds[j].x, s.y - seeds[j].y, s.z - seeds[j].z);
        if (dd < near) near = dd;
      }
      const cell = Math.max(0.35, Math.min(2.4, near * 0.62));
      return {
        x: s.x, y: s.y, z: s.z,
        sx: cell * (0.75 + this.rand() * 0.5),
        sy: cell * (0.55 + this.rand() * 0.45),
        sz: cell * (0.75 + this.rand() * 0.5),
        rx: (this.rand() - 0.5) * 0.5, ry: this.rand() * 6.28, rz: (this.rand() - 0.5) * 0.4,
        live: 1,
      };
    });
  }
  addUnit(name, kind, x, z, primary = false) {
    const y = this.ter.height(x, z);
    const hp = kind === 'aa' ? 40 : kind === 'tank' ? 55 : kind === 'fuel' ? 36 : 48;
    const t = { id: this.list.length, name, kind, primary, x, y, z, hp, max: hp, alive: true, spotted: false, burning: 0, stage: 0, mesh: null };
    this.list.push(t); return t;
  }
  buildMap() {
    // Rail yard
    this.addBuilding('Rail shed A', -40, -220, 8, 4, 5, 0x6d6254, 'railyard', true);
    this.addBuilding('Rail shed B', 10, -250, 7, 3, 6, 0x5c564c, 'railyard', true);
    this.addBuilding('Signal box', 48, -210, 3, 5, 3, 0x7a6a52, 'railyard', false);
    // Depot
    this.addBuilding('Block house', 118, 78, 5, 3, 4, 0x8a7d6c, 'building', false);
    this.addBuilding('Depot hall', 160, 40, 10, 5, 7, 0x6a5e4e, 'depot', true);
    this.addBuilding('Warehouse', 210, 10, 8, 4, 6, 0x5a5348, 'depot', true);
    this.addUnit('Fuel tanks', 'fuel', 190, 80, true);
    // Bridge
    this.addBuilding('River bridge', -8, 20, 3, 2, 14, 0x8a8680, 'bridge', true);
    // Town / extra buildings
    this.addBuilding('Barracks', -160, 90, 7, 3, 5, 0x6b5a48, 'building', false);
    this.addBuilding('Workshop', -120, 140, 6, 3, 4, 0x5e564c, 'building', false);
    this.addBuilding('Station', 70, -160, 6, 4, 4, 0x746858, 'building', false);
    this.addBuilding('Ammo hut', 240, -30, 4, 2, 4, 0x4e4a40, 'building', false);
    // Vehicles and AA
    for (let i = 0; i < 8; i++) this.addUnit('Tank ' + (i + 1), 'tank', -90 + (i % 4) * 18, 40 + Math.floor(i / 4) * 22, false);
    this.addUnit('AA north', 'aa', 30, -80, false);
    this.addUnit('AA east', 'aa', 250, 60, false);
    this.addUnit('AA west', 'aa', -200, -40, false);
    this.addUnit('AA bridge', 'aa', 20, 70, false);
    this.addUnit('Truck column', 'truck', 120, -90, false);
    this.addUnit('Truck 2', 'truck', 138, -78, false);
    this.rebuildMeshes();
    this.spawnUnits();
  }
  rebuildMeshes() {
    if (this.blockMesh) { this.group.remove(this.blockMesh); this.blockMesh.geometry.dispose(); }
    let n = 0; for (const t of this.list) if (t.blocks) n += t.blocks.length;
    const geo = new THREE.BoxGeometry(3.05, 2.9, 3.05);
    const mesh = this.blockMesh = new THREE.InstancedMesh(geo, mat(0xffffff), Math.max(1, n));
    mesh.castShadow = mesh.receiveShadow = true; mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3);
    let i = 0;
    for (const t of this.list) if (t.blocks) for (const b of t.blocks) {
      dummy.position.set(t.x + (b.ix - t.nx / 2) * 3.2, t.y + b.iy * 3.0 + 1.6, t.z + (b.iz - t.nz / 2) * 3.2);
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(b.live ? 1 : 0.001); dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      const c = new THREE.Color(t.color); if (b.hp < 10) c.multiplyScalar(0.55);
      mesh.setColorAt(i, c); b.inst = i; i++;
    }
    mesh.count = i; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.group.add(mesh);
    const dgeo = new THREE.BoxGeometry(1, 1, 1);
    this.debrisMesh = new THREE.InstancedMesh(dgeo, this.rubbleMat, this.q.debris);
    this.debrisMesh.castShadow = true; this.debrisMesh.count = 0; this.group.add(this.debrisMesh);
  }
  spawnUnits() {
    const rust = mat(0x4a4638, { metalness: 0.35, roughness: 0.55 });
    const dark = mat(0x2a2c28, { metalness: 0.4 });
    for (const t of this.list) {
      if (t.blocks) continue;
      const g = new THREE.Group();
      if (t.kind === 'tank') {
        const hull = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.5, 3.2), rust); hull.position.y = 1.1; hull.castShadow = true;
        const tur = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 2.2), rust); tur.position.set(0.2, 2.2, 0); tur.castShadow = true;
        const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.4, 8), dark); gun.rotation.z = Math.PI / 2; gun.position.set(2.2, 2.25, 0);
        g.add(hull, tur, gun);
      } else if (t.kind === 'aa') {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.7, 10), rust); base.position.y = 0.4;
        const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 3.6, 8), dark); gun.position.set(0, 2.1, 0); gun.rotation.z = -0.7;
        g.add(base, gun); t.gun = gun;
      } else if (t.kind === 'fuel') {
        for (const ox of [-3, 0, 3]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 4.2, 12), mat(0x8a8474, { metalness: 0.45, roughness: 0.4 })); c.position.set(ox, 2.2, 0); c.castShadow = true; g.add(c); }
      } else {
        const body = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.6, 2.2), rust); body.position.y = 1.2; body.castShadow = true;
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 2.1), dark); cab.position.set(1.8, 2.2, 0); g.add(body, cab);
      }
      g.position.set(t.x, t.y, t.z); this.group.add(g); t.mesh = g;
    }
  }
  showFracture(t) {
    if (!t.chunks || t.fractured) return;
    t.fractured = true;
    if (t.blocks) for (const b of t.blocks) b.live = b.live && this.rand() > 0.35 ? 1 : 0;
    this.ensureChunkMesh();
    this.refreshBlocks();
    this.refreshChunks();
  }
  ensureChunkMesh() {
    if (this.chunkMesh) return;
    let n = 0; for (const t of this.list) if (t.chunks) n += t.chunks.length;
    const mesh = this.chunkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(0x8a7a64), Math.max(1, n));
    mesh.castShadow = mesh.receiveShadow = true; mesh.count = 0; mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3);
    this.group.add(mesh);
  }
  refreshChunks() {
    const mesh = this.chunkMesh; if (!mesh) return;
    let i = 0;
    for (const t of this.list) if (t.fractured && t.chunks) for (const c of t.chunks) {
      if (!c.live) continue;
      dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(c.rx, c.ry, c.rz); dummy.scale.set(c.sx, c.sy, c.sz); dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, new THREE.Color(t.color).multiplyScalar(0.85)); i++;
    }
    mesh.count = i; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  refreshBlocks() {
    const mesh = this.blockMesh; if (!mesh) return;
    for (const t of this.list) if (t.blocks) for (const b of t.blocks) {
      dummy.position.set(t.x + (b.ix - t.nx / 2) * 3.2, t.y + b.iy * 3.0 + 1.6, t.z + (b.iz - t.nz / 2) * 3.2);
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(b.live && !t.fractured ? 1 : 0.001); dummy.updateMatrix();
      mesh.setMatrixAt(b.inst, dummy.matrix);
      const c = new THREE.Color(t.color); if (b.hp < 10) c.multiplyScalar(0.55); if (t.burning) c.offsetHSL(0.02, 0.1, -0.08);
      mesh.setColorAt(b.inst, c);
    }
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  spawnDebris(x, y, z, n, power, ox = x, oz = z) {
    this.makeRoom(n);
    for (let i = 0; i < n && this.debris.length < this.q.debris; i++) {
      const a = this.rand() * 6.28, s = 0.38 + this.rand() * 1.05;
      const dx = x - ox, dz = z - oz, len = Math.hypot(dx, dz) || 1;
      this.debris.push({
        x: x + (this.rand() - 0.5) * 1.4, y: y + this.rand() * 1.6, z: z + (this.rand() - 0.5) * 1.4,
        vx: (dx / len) * power * (0.35 + this.rand()) + Math.cos(a) * power * 0.35,
        vy: 5 + this.rand() * power * 0.85,
        vz: (dz / len) * power * (0.35 + this.rand()) + Math.sin(a) * power * 0.35,
        rx: this.rand() * 6, ry: this.rand() * 6, rz: this.rand() * 2, sx: s, sleep: 0, live: 1,
      });
    }
  }
  // Keep settled rubble. Only drop the oldest sleeping pieces when the tier cap is full.
  makeRoom(need) {
    let over = this.debris.length + need - this.q.debris;
    if (over <= 0) return;
    for (let i = 0; i < this.debris.length && over > 0; ) {
      if (this.debris[i].sleep >= 5.5) { this.debris.splice(i, 1); over--; }
      else i++;
    }
  }
  blast(x, y, z, radius, power, fx, terrain) {
    const events = [];
    for (const t of this.list) {
      if (!t.alive) continue;
      const d = Math.hypot(t.x - x, t.z - z);
      if (t.blocks) {
        let lost = 0;
        for (const b of t.blocks) if (b.live) {
          const bx = t.x + (b.ix - t.nx / 2) * 3.2, by = t.y + b.iy * 3.0 + 1.6, bz = t.z + (b.iz - t.nz / 2) * 3.2;
          const dd = Math.hypot(bx - x, by - y, bz - z); if (dd > radius) continue;
          b.hp -= power * (1 - dd / radius);
          if (b.hp <= 0) { b.live = 0; lost++; this.spawnDebris(bx, by, bz, 1, 8); }
        }
        // unsupported upper blocks fall
        for (const b of t.blocks) if (b.live && b.iy > 0) {
          const below = t.blocks.find(q => q.ix === b.ix && q.iz === b.iz && q.iy === b.iy - 1);
          if (below && !below.live && this.rand() < 0.65) { b.live = 0; lost++; this.spawnDebris(t.x, t.y + b.iy * 2, t.z, 1, 5); }
        }
        t.hp = t.blocks.filter(b => b.live).length;
        if (lost) {
          t.stage = t.hp / t.max > 0.55 ? 1 : t.hp / t.max > 0.2 ? 2 : 3;
          t.burning = Math.max(t.burning, 18);
          if (!t.fractured && t.hp < t.max * 0.82) this.showFracture(t);
        }
        if (t.hp <= t.max * 0.42) this.collapse(t, fx, terrain, events, x, z);
      } else if (d < radius + 6) {
        t.hp -= power * (1 - Math.min(1, d / (radius + 6)));
        t.stage = t.hp / t.max > 0.5 ? 1 : 2;
        if (t.hp <= 0) this.killUnit(t, fx, terrain, events);
      }
    }
    this.refreshBlocks();
    return events;
  }
  collapse(t, fx, terrain, events, ox = t.x, oz = t.z) {
    if (!t.alive) return;
    t.alive = false; t.stage = 3; t.burning = 40;
    if (t.blocks) for (const b of t.blocks) b.live = 0;
    this.showFracture(t);
    const before = this.debris.length;
    const want = this.q.collapse;
    // Each pre-fractured chunk becomes a flying piece, then smaller shards fill the tier budget.
    if (t.chunks) for (const c of t.chunks) {
      if (!c.live) continue;
      this.spawnDebris(c.x, c.y, c.z, 1, 10 + this.rand() * 10, ox, oz);
      const bit = this.debris[this.debris.length - 1];
      if (bit) bit.sx = Math.max(0.28, (c.sx + c.sy + c.sz) * 0.28);
      c.live = 0;
    }
    const extra = Math.max(0, want - (this.debris.length - before));
    this.spawnDebris(t.x, t.y + t.ny * 1.2, t.z, extra, 16, ox, oz);
    const thrown = this.debris.length - before;
    t.thrown = thrown;
    const pile = new THREE.Mesh(new THREE.SphereGeometry(Math.max(t.nx, t.nz) * 0.9, 8, 6), this.rubbleMat);
    pile.scale.y = 0.35; pile.position.set(t.x, t.y + 0.6, t.z); pile.receiveShadow = true; this.group.add(pile); t.pile = pile;
    terrain.addCrater(t.x, t.z, 10 + t.nx, 2.2);
    fx.boom(t.x, t.y + 3, t.z, 16 + t.nx);
    fx.dustBurst(t.x, t.y + 1, t.z, 10 + t.nx, Math.min(48, 12 + (this.q.collapse / 80) | 0));
    events.push({ type: 'collapse', id: t.id, name: t.name, x: t.x, y: t.y, z: t.z, fragments: thrown });
    this.refreshBlocks(); this.refreshChunks();
  }
  killUnit(t, fx, terrain, events) {
    t.alive = false; t.stage = 3; t.burning = 36;
    if (t.mesh) { t.mesh.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.25); o.rotation.z += 0.4; } }); t.mesh.position.y = t.y - 0.2; }
    this.spawnDebris(t.x, t.y + 1, t.z, 8, 9);
    terrain.addCrater(t.x, t.z, t.kind === 'fuel' ? 14 : 8, 1.6);
    fx.boom(t.x, t.y + 2, t.z, t.kind === 'fuel' ? 22 : 12);
    events.push({ type: 'kill', id: t.id, name: t.name, x: t.x, y: t.y, z: t.z, kind: t.kind });
    if (t.kind === 'fuel' || t.kind === 'building') {
      // secondary handled by caller via burning timer
    }
  }
  update(dt, fx, kernel, heights, n, half) {
    // pack debris for kernel
    const cap = this.q.debris;
    const buf = this._db || (this._db = new Float32Array(cap * 12));
    buf.fill(0);
    for (let i = 0; i < this.debris.length; i++) {
      const d = this.debris[i], o = i * 12;
      buf[o] = d.x; buf[o + 1] = d.y; buf[o + 2] = d.z; buf[o + 3] = d.vx; buf[o + 4] = d.vy; buf[o + 5] = d.vz;
      buf[o + 6] = d.rx; buf[o + 7] = d.ry; buf[o + 8] = d.rz; buf[o + 9] = d.sx; buf[o + 10] = d.sleep; buf[o + 11] = d.live;
    }
    kernel.stepDebris(buf.subarray(0, this.debris.length * 12), heights, n, half, dt);
    for (let i = 0; i < this.debris.length; i++) {
      const d = this.debris[i], o = i * 12;
      d.x = buf[o]; d.y = buf[o + 1]; d.z = buf[o + 2]; d.vx = buf[o + 3]; d.vy = buf[o + 4]; d.vz = buf[o + 5];
      d.rx = buf[o + 6]; d.ry = buf[o + 7]; d.rz = buf[o + 8]; d.sleep = buf[o + 10];
      dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(d.rx, d.ry, d.rz); dummy.scale.setScalar(d.sx); dummy.updateMatrix();
      this.debrisMesh.setMatrixAt(i, dummy.matrix);
    }
    this.debrisMesh.count = this.debris.length; this.debrisMesh.instanceMatrix.needsUpdate = true;
    for (const t of this.list) if (t.burning > 0) {
      t.burning -= dt;
      if (Math.random() < dt * 5) fx.dust(t.x + (Math.random() - 0.5) * 4, t.y + 2, t.z + (Math.random() - 0.5) * 4, 2.2);
    }
  }
  primariesDown() {
    const need = ['bridge', 'depot', 'railyard'];
    return need.every(k => this.list.filter(t => t.kind === k && t.primary).every(t => !t.alive));
  }
  snapshot() {
    return this.list.map(t => ({ id: t.id, hp: t.hp, alive: t.alive, stage: t.stage, burning: t.burning, spotted: t.spotted, blocks: t.blocks ? t.blocks.map(b => [b.hp, b.live]) : null }));
  }
  restore(s) {
    for (const q of s) {
      const t = this.list[q.id]; if (!t) continue;
      t.hp = q.hp; t.alive = q.alive; t.stage = q.stage; t.burning = q.burning; t.spotted = q.spotted;
      if (t.blocks && q.blocks) q.blocks.forEach((b, i) => { t.blocks[i].hp = b[0]; t.blocks[i].live = b[1]; });
      if (t.mesh) t.mesh.visible = true;
    }
    this.refreshBlocks();
  }
}
