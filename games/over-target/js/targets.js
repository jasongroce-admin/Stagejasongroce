// Towns, farms, rail and vehicles. Intact buildings are instanced. A hit swaps a building to fracture chunks, then rubble.
import * as THREE from 'three';
import { TOWNS, MAP, rng } from './core.js';
import { makeStyles, STYLE_SIZE } from './buildings.js';

const dummy = new THREE.Object3D();
const BUILDING_KINDS = new Set(['building', 'church', 'depot', 'railyard', 'bridge', 'tower']);

export class Targets {
  constructor(scene, terrain, quality) {
    this.scene = scene; this.ter = terrain; this.q = quality;
    this.list = []; this.debris = []; this.chunks = [];
    this.group = new THREE.Group(); scene.add(this.group);
    this.rand = rng(1944);
    this.styles = makeStyles();
    this.meshes = {};
    this.lodMeshes = {};
    this.rubbleMat = new THREE.MeshStandardMaterial({ color: 0x8d7b64, roughness: 0.9 });
    this.counts = { buildings: 0, trees: 0, cars: 0 };
  }
  material() {
    return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04 });
  }
  meshFor(style, cap) {
    if (this.meshes[style]) return this.meshes[style];
    const mesh = new THREE.InstancedMesh(this.styles[style], this.material(), Math.max(1, cap));
    mesh.castShadow = style !== 'tree' && style !== 'fence' && !!this.q.shadows;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, cap) * 3), 3);
    this.group.add(mesh);
    this.meshes[style] = mesh;
    return mesh;
  }
  place(style, x, z, yaw, scale, color, extra = {}) {
    const y = this.ter.height(x, z);
    const t = {
      id: this.list.length, name: extra.name || style, kind: extra.kind || 'building', primary: !!extra.primary,
      style, x, y, z, yaw, scale, hp: extra.hp || 36, max: extra.hp || 36, alive: true, spotted: !!extra.spotted,
      burning: 0, stage: 0, size: (STYLE_SIZE[style] || 8) * scale, inst: -1, lodInst: -1, farLod: false, color,
    };
    this.list.push(t);
    return t;
  }
  addStreet(x, z, w, d, yaw) {
    if (!this.roadMesh) {
      this.roadMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.07, 1), new THREE.MeshStandardMaterial({ color: 0x3a3630, roughness: 0.96 }), 2400);
      this.roadMesh.receiveShadow = true; this.roadMesh.frustumCulled = false; this.roadMesh.count = 0; this.group.add(this.roadMesh);
    }
    if (this.roadMesh.count >= 2400) return;
    const i = this.roadMesh.count++;
    dummy.position.set(x, this.ter.height(x, z) + 0.05, z);
    dummy.rotation.set(0, yaw, 0); dummy.scale.set(w, 1, d); dummy.updateMatrix();
    this.roadMesh.setMatrixAt(i, dummy.matrix);
  }
  nearTown(x, z, pad = 40) {
    return TOWNS.some(t => Math.hypot(x - t.x, z - t.z) < t.r + pad);
  }
  layoutTown(town, budget) {
    const rand = this.rand;
    const industry = town.kind === 'industry' || town.kind === 'rail';
    const streetW = industry ? 8 : 6.2;
    const span = town.r * 0.9;
    const slots = industry ? 1 : 2;
    const spacing = industry ? (this.q.buildings < 1000 ? 18 : 15.2) : this.q.buildings < 1000 ? 20 : 14.5;
    const maxStreets = Math.max(6, Math.round((span * 2) / spacing));
    const streets = Math.min(maxStreets, Math.max(6, Math.ceil(Math.sqrt(budget / slots))));
    const lot = spacing;
    const used = streets * lot * 0.5;
    for (let i = 0; i <= streets; i++) {
      const o = -used + i * lot;
      this.addStreet(town.x + o, town.z, streetW, used * 2 + 8, 0);
      this.addStreet(town.x, town.z + o, used * 2 + 8, streetW, 0);
    }
    const styles = industry
      ? ['warehouse', 'factory', 'warehouse', 'shop', 'warehouse']
      : ['cottage', 'townhouse', 'terrace', 'farmhouse', 'cottage', 'shop', 'townhouse', 'cottage'];
    const lots = [];
    const square = town.kind === 'industry' ? 22 : 38;
    for (let iz = 0; iz < streets; iz++) for (let ix = 0; ix < streets; ix++) {
      const cx = town.x - used + (ix + 0.5) * lot;
      const cz = town.z - used + (iz + 0.5) * lot;
      if (Math.hypot(cx - town.x, cz - town.z) < square) continue;
      const alongX = (ix + iz) % 2 === 0;
      for (let k = 0; k < slots; k++) {
        const ox = alongX ? (k === 0 ? -lot * 0.22 : lot * 0.22) : (rand() - 0.5) * 1.4;
        const oz = alongX ? (rand() - 0.5) * 1.4 : (k === 0 ? -lot * 0.22 : lot * 0.22);
        const x = cx + ox, z = cz + oz;
        if (Math.abs(x - town.x) > used + 2 || Math.abs(z - town.z) > used + 2) continue;
        const yaw = alongX ? (cz > town.z ? Math.PI : 0) : (cx > town.x ? -Math.PI / 2 : Math.PI / 2);
        lots.push({ x, z, yaw });
      }
    }
    lots.sort((a, b) => Math.hypot(a.x - town.x, a.z - town.z) - Math.hypot(b.x - town.x, b.z - town.z));
    // Keep a little irregularity without opening holes in the middle of town.
    for (let i = 0; i < lots.length - 1; i += 5) {
      if (rand() < 0.45) { const tmp = lots[i]; lots[i] = lots[i + 1]; lots[i + 1] = tmp; }
    }
    let made = 0;
    for (const lotp of lots) {
      if (made >= budget) break;
      const style = this.q.buildings < 1000 && !industry ? 'lod' : styles[(rand() * styles.length) | 0];
      const tint = new THREE.Color().setHSL(0.06 + rand() * 0.1, 0.12 + rand() * 0.2, 0.62 + rand() * 0.16);
      const hp = style === 'factory' || style === 'warehouse' ? 74 : style === 'terrace' ? 48 : 34;
      this.place(style, lotp.x, lotp.z, lotp.yaw, 0.92 + rand() * 0.16, tint, { name: town.name + ' house', hp });
      made++;
    }
    if (town.kind === 'town' || town.kind === 'village') {
      this.place('church', town.x + 16, town.z - 18, 0, town.kind === 'town' ? 1.05 : 0.9, new THREE.Color(0xffffff), { name: town.name + ' church', kind: 'church', primary: town.kind === 'town', hp: 96 });
      this.place('shop', town.x - 20, town.z + 12, Math.PI / 2, 1, new THREE.Color(0xffffff), { name: town.name + ' shop', hp: 42 });
      this.place('shop', town.x + 8, town.z + 22, Math.PI, 1, new THREE.Color(0xffffff), { name: town.name + ' market', hp: 42 });
      this.place('tower', town.x - 8, town.z - 28, 0, 1, new THREE.Color(0xffffff), { name: town.name + ' water tower', kind: 'tower', hp: 50 });
      // square paving
      this.addStreet(town.x, town.z, 28, 28, 0);
    }
    if (industry) {
      this.place('factory', town.x - 34, town.z + 18, 0.15, 1.05, new THREE.Color(0xffffff), { name: town.name + ' works', kind: 'depot', primary: true, hp: 120 });
      this.place('warehouse', town.x + 38, town.z - 12, 0, 1.05, new THREE.Color(0xffffff), { name: town.name + ' warehouse', kind: 'depot', primary: town.kind === 'rail', hp: 86 });
      this.place('tower', town.x + 6, town.z + 42, 0, 1, new THREE.Color(0xffffff), { name: town.name + ' water tower', kind: 'tower', hp: 50 });
      this.place('factory', town.x + 20, town.z + 36, -0.2, 0.9, new THREE.Color(0xffffff), { name: town.name + ' mill', kind: 'depot', hp: 100 });
      this.place('warehouse', town.x - 48, town.z - 22, 0.4, 1, new THREE.Color(0xffffff), { name: town.name + ' store', kind: 'depot', hp: 80 });
      this.place('shop', town.x + 14, town.z - 36, Math.PI, 1, new THREE.Color(0xffffff), { name: town.name + ' canteen', hp: 42 });
      // Worker housing rings the yards so the industrial towns read as lived-in, not empty pads.
      const homes = Math.round(budget * 0.28);
      for (let i = 0; i < homes; i++) {
        const a = (i / homes) * 6.28 + rand() * 0.2;
        const r = town.r * (0.62 + (i % 3) * 0.08);
        const style = i % 3 === 0 ? 'terrace' : i % 2 ? 'townhouse' : 'cottage';
        this.place(style, town.x + Math.cos(a) * r, town.z + Math.sin(a) * r, a + Math.PI, 0.94 + rand() * 0.12, new THREE.Color().setHSL(0.07, 0.16, 0.66), { name: town.name + ' house', hp: 34 });
      }
    }
    if (town.kind === 'rail') {
      this.place('warehouse', town.x - 52, town.z - 28, 0, 1.15, new THREE.Color(0xffffff), { name: 'Rail shed', kind: 'railyard', primary: true, hp: 96 });
      this.place('shop', town.x + 10, town.z + 8, 0, 1.1, new THREE.Color(0xffffff), { name: 'Station hall', hp: 50 });
      for (let i = -5; i <= 5; i++) {
        this.addStreet(town.x + i * 4.2, town.z - 70, 1.1, 150, 0);
        if (i % 2 === 0) this.place('railcar', town.x + i * 4.2, town.z - 70 + (i * 7), 0, 1, new THREE.Color().setHSL(0.05, 0.25, 0.4), { name: 'Rail wagon', kind: 'truck', hp: 20 });
      }
    }
    const trees = Math.round(this.q.trees / TOWNS.length);
    for (let i = 0; i < trees; i++) {
      const a = rand() * 6.28, r = town.r * (0.15 + rand() * 0.95);
      const x = town.x + Math.cos(a) * r, z = town.z + Math.sin(a) * r;
      if (Math.hypot(x - town.x, z - town.z) < square * 0.6) continue;
      this.place('tree', x, z, rand() * 6.28, 0.85 + rand() * 0.7, new THREE.Color().setHSL(0.28, 0.32, 0.42 + rand() * 0.1), { name: 'Tree', kind: 'tree', hp: 10 });
    }
    const cars = town.kind === 'village' ? 10 : 22;
    for (let i = 0; i < cars; i++) {
      const x = town.x + (rand() - 0.5) * used * 1.6, z = town.z + (rand() - 0.5) * used * 1.6;
      if (Math.hypot(x - town.x, z - town.z) < square * 0.7) continue;
      this.place('car', x, z, rand() * 6.28, 1, new THREE.Color().setHSL(rand(), 0.35, 0.45), { name: 'Parked car', kind: 'truck', hp: 16 });
    }
    const fences = Math.round(Math.min(80, budget * 0.12));
    for (let i = 0; i < fences; i++) {
      const a = rand() * 6.28, r = town.r * (0.4 + rand() * 0.55);
      this.place('fence', town.x + Math.cos(a) * r, town.z + Math.sin(a) * r, rand() * 6.28, 1, new THREE.Color(0xffffff), { name: 'Fence', kind: 'fence', hp: 8 });
    }
    this.lastLayout = { name: town.name, budget, streets, lot, used, lots: lots.length, made };
    return made;
  }
  scatterFarms(count) {
    const rand = this.rand;
    let n = 0, guard = 0;
    while (n < count && guard++ < count * 12) {
      const x = (rand() - 0.5) * MAP.size * 0.72;
      const z = (rand() - 0.5) * MAP.size * 0.72;
      if (this.nearTown(x, z, 80) || Math.abs(x) < 140) continue;
      this.place('farmhouse', x, z, rand() * 6.28, 1, new THREE.Color().setHSL(0.08, 0.18, 0.7), { name: 'Farmhouse', hp: 36 });
      this.place('barn', x + 16, z + 8, rand() * 0.4, 1, new THREE.Color(0xffffff), { name: 'Barn', hp: 40 });
      this.place('fence', x - 8, z + 10, 0, 1.2, new THREE.Color(0xffffff), { name: 'Fence', kind: 'fence', hp: 8 });
      this.place('tree', x - 12, z - 6, rand() * 6, 1.1, new THREE.Color(0xffffff), { name: 'Tree', kind: 'tree', hp: 10 });
      n++;
    }
  }
  buildMap() {
    const weights = { town: 0.36, industry: 0.2, rail: 0.16, village: 0.14 };
    for (const town of TOWNS) {
      const budget = Math.max(48, Math.round(this.q.buildings * (weights[town.kind] || 0.14)));
      this.layoutTown(town, budget);
    }
    this.scatterFarms(Math.round(this.q.buildings * 0.08));
    this.place('bridge', -6, 40, Math.PI / 2, 1, new THREE.Color(0xffffff), { name: 'River bridge', kind: 'bridge', primary: true, hp: 90 });
    for (const [x, z, name] of [[-40, 200, 'AA Harwick'], [1500, -80, 'AA Redmill'], [180, -1700, 'AA Station'], [40, 80, 'AA bridge']]) {
      this.place('car', x, z, 0, 1.35, new THREE.Color(0x3a4034), { name, kind: 'aa', hp: 40 });
    }
    this.bake();
    this.counts.buildings = this.list.filter(t => BUILDING_KINDS.has(t.kind)).length;
    this.counts.trees = this.list.filter(t => t.kind === 'tree').length;
    this.counts.cars = this.list.filter(t => t.kind === 'truck' || t.kind === 'aa' || t.style === 'railcar').length;
    if (this.roadMesh) this.roadMesh.instanceMatrix.needsUpdate = true;
  }
  bake() {
    const caps = {};
    for (const t of this.list) caps[t.style] = (caps[t.style] || 0) + 1;
    for (const style of Object.keys(caps)) this.meshFor(style, caps[style]);
    const used = {};
    for (const t of this.list) {
      const mesh = this.meshes[t.style];
      const i = used[t.style] = (used[t.style] || 0);
      used[t.style]++;
      t.inst = i;
      this.writeInstance(t);
      mesh.count = used[t.style];
    }
    for (const mesh of Object.values(this.meshes)) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    const lodCap = this.list.filter(t => t.style !== 'lod' && t.style !== 'tree' && t.style !== 'car' && t.style !== 'fence' && t.style !== 'railcar').length;
    this.lodMesh = new THREE.InstancedMesh(this.styles.lod, this.material(), Math.max(1, lodCap));
    this.lodMesh.castShadow = false; this.lodMesh.receiveShadow = true; this.lodMesh.frustumCulled = false; this.lodMesh.count = lodCap;
    this.lodMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, lodCap) * 3), 3);
    this.group.add(this.lodMesh);
    let li = 0;
    for (const t of this.list) {
      if (t.style === 'lod' || t.style === 'tree' || t.style === 'car' || t.style === 'fence' || t.style === 'railcar') continue;
      t.lodInst = li++;
      this.writeLod(t, false);
    }
    this.lodMesh.instanceMatrix.needsUpdate = true;
    this.lodMesh.instanceColor.needsUpdate = true;
    const dgeo = new THREE.BoxGeometry(1, 1, 1);
    this.debrisMesh = new THREE.InstancedMesh(dgeo, this.rubbleMat, this.q.debris);
    this.debrisMesh.castShadow = !!this.q.shadows; this.debrisMesh.frustumCulled = false; this.debrisMesh.count = 0; this.group.add(this.debrisMesh);
    this.chunkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.rubbleMat, Math.max(64, this.q.chunks * 64));
    this.chunkMesh.castShadow = !!this.q.shadows; this.chunkMesh.frustumCulled = false; this.chunkMesh.count = 0; this.group.add(this.chunkMesh);
  }
  writeInstance(t) {
    const mesh = this.meshes[t.style]; if (!mesh || t.inst < 0) return;
    const live = t.alive && !t.fractured && !t.farLod;
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(0, t.yaw, 0);
    dummy.scale.setScalar(live ? t.scale : 0.001);
    dummy.updateMatrix();
    mesh.setMatrixAt(t.inst, dummy.matrix);
    const c = t.color.clone();
    if (t.burning) c.multiplyScalar(0.55);
    else if (t.hp < t.max * 0.6) c.multiplyScalar(0.75);
    mesh.setColorAt(t.inst, c);
    if (t.lodInst >= 0) this.writeLod(t, live && t.farLod);
  }
  writeLod(t, show) {
    if (!this.lodMesh || t.lodInst == null || t.lodInst < 0) return;
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(0, t.yaw, 0);
    dummy.scale.setScalar(show ? t.scale : 0.001);
    dummy.updateMatrix();
    this.lodMesh.setMatrixAt(t.lodInst, dummy.matrix);
    this.lodMesh.setColorAt(t.lodInst, t.color);
  }
  refreshChunks() {
    const mesh = this.chunkMesh; if (!mesh) return;
    let i = 0;
    for (const c of this.chunks) {
      if (!c.live || i >= mesh.instanceMatrix.count) continue;
      dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(c.rx, c.ry, c.rz); dummy.scale.set(c.sx, c.sy, c.sz); dummy.updateMatrix();
      mesh.setMatrixAt(i++, dummy.matrix);
    }
    mesh.count = i; mesh.instanceMatrix.needsUpdate = true;
  }
  fracture(t) {
    if (t.fractured || t.kind === 'tree' || t.kind === 'fence' || t.kind === 'truck' || t.kind === 'aa') return;
    t.fractured = true;
    const n = this.q.chunks;
    for (let i = 0; i < n; i++) {
      this.chunks.push({
        owner: t.id, live: 1,
        x: t.x + (this.rand() - 0.5) * t.size * 0.7,
        y: t.y + 0.6 + this.rand() * t.size * 0.45,
        z: t.z + (this.rand() - 0.5) * t.size * 0.7,
        sx: 0.45 + this.rand() * 1.1, sy: 0.35 + this.rand() * 0.8, sz: 0.45 + this.rand() * 1.0,
        rx: this.rand(), ry: this.rand() * 6.28, rz: this.rand() * 0.4,
      });
    }
    this.writeInstance(t);
    this.meshes[t.style].instanceMatrix.needsUpdate = true;
    this.refreshChunks();
  }
  spawnDebris(x, y, z, n, power, ox = x, oz = z) {
    this.makeRoom(n);
    for (let i = 0; i < n && this.debris.length < this.q.debris; i++) {
      const a = this.rand() * 6.28, s = 0.28 + this.rand() * 0.9;
      const dx = x - ox, dz = z - oz, len = Math.hypot(dx, dz) || 1;
      this.debris.push({
        x: x + (this.rand() - 0.5) * 1.6, y: y + this.rand() * 1.8, z: z + (this.rand() - 0.5) * 1.6,
        vx: (dx / len) * power * (0.3 + this.rand()) + Math.cos(a) * power * 0.4,
        vy: 4 + this.rand() * power * 0.7,
        vz: (dz / len) * power * (0.3 + this.rand()) + Math.sin(a) * power * 0.4,
        rx: this.rand() * 6, ry: this.rand() * 6, rz: this.rand(), sx: s, sleep: 0, live: 1,
      });
    }
  }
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
    const dirty = new Set();
    for (const t of this.list) {
      if (!t.alive) continue;
      const d = Math.hypot(t.x - x, t.z - z);
      if (d > radius + t.size * 0.45) continue;
      t.hp -= power * (1 - d / (radius + t.size * 0.45));
      t.stage = t.hp / t.max > 0.55 ? 1 : 2;
      if (t.hp < t.max * 0.72) this.fracture(t);
      if (t.hp <= 0) this.collapse(t, fx, terrain, events, x, z);
      else { this.writeInstance(t); dirty.add(t.style); }
    }
    for (const style of dirty) if (this.meshes[style]) { this.meshes[style].instanceMatrix.needsUpdate = true; this.meshes[style].instanceColor.needsUpdate = true; }
    return events;
  }
  collapse(t, fx, terrain, events, ox, oz) {
    if (!t.alive) return;
    t.alive = false; t.stage = 3; t.burning = t.kind === 'tree' ? 10 : 42;
    t.fractured = true;
    for (const c of this.chunks) if (c.owner === t.id) c.live = 0;
    const before = this.debris.length;
    const big = t.kind === 'depot' || t.kind === 'railyard' || t.kind === 'church' || t.kind === 'bridge' || t.style === 'factory';
    const want = t.kind === 'tree' || t.kind === 'fence' ? 8 : t.kind === 'truck' || t.kind === 'aa' ? 18 : big ? Math.round(this.q.collapse * 1.6) : this.q.collapse;
    this.spawnDebris(t.x, t.y + 2, t.z, want, big ? 16 : 11, ox, oz);
    t.thrown = this.debris.length - before;
    if (t.kind !== 'tree' && t.kind !== 'fence') {
      const pile = new THREE.Mesh(new THREE.SphereGeometry(Math.max(2.2, t.size * 0.38), 7, 5), this.rubbleMat);
      pile.scale.y = 0.32; pile.position.set(t.x, t.y + 0.45, t.z); pile.receiveShadow = true; this.group.add(pile);
      terrain.addCrater(t.x, t.z, 6 + t.size * 0.25, 1.6);
      fx.boom(t.x, t.y + 3, t.z, 10 + t.size * 0.35);
      fx.dustBurst(t.x, t.y + 1, t.z, 8 + t.size * 0.3, 16);
    }
    events.push({ type: 'collapse', id: t.id, name: t.name, x: t.x, y: t.y, z: t.z, fragments: t.thrown });
    this.writeInstance(t);
    const mesh = this.meshes[t.style];
    if (mesh) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
    this.refreshChunks();
  }
  update(dt, fx, kernel, heights, n, half) {
    const cap = this.q.debris;
    const buf = this._db || (this._db = new Float32Array(cap * 12));
    const count = Math.min(this.debris.length, cap);
    for (let i = 0; i < count; i++) {
      const d = this.debris[i], o = i * 12;
      buf[o] = d.x; buf[o + 1] = d.y; buf[o + 2] = d.z; buf[o + 3] = d.vx; buf[o + 4] = d.vy; buf[o + 5] = d.vz;
      buf[o + 6] = d.rx; buf[o + 7] = d.ry; buf[o + 8] = d.rz; buf[o + 9] = d.sx; buf[o + 10] = d.sleep; buf[o + 11] = d.live;
    }
    if (count) kernel.stepDebris(buf.subarray(0, count * 12), heights, n, half, dt);
    for (let i = 0; i < count; i++) {
      const d = this.debris[i], o = i * 12;
      d.x = buf[o]; d.y = buf[o + 1]; d.z = buf[o + 2]; d.vx = buf[o + 3]; d.vy = buf[o + 4]; d.vz = buf[o + 5];
      d.rx = buf[o + 6]; d.ry = buf[o + 7]; d.rz = buf[o + 8]; d.sleep = buf[o + 10];
      dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(d.rx, d.ry, d.rz); dummy.scale.setScalar(d.sx); dummy.updateMatrix();
      this.debrisMesh.setMatrixAt(i, dummy.matrix);
    }
    this.debrisMesh.count = count; this.debrisMesh.instanceMatrix.needsUpdate = true;
    for (const t of this.list) if (t.burning > 0) {
      t.burning -= dt;
      if (Math.random() < dt * 7) fx.fire(t.x + (Math.random() - 0.5) * 3, t.y + 1.6, t.z + (Math.random() - 0.5) * 3, 2.2);
      if (Math.random() < dt * 2.2) fx.light(t.x, t.y + 3, t.z, 8, 0.25);
    }
  }
  // Far houses drop to a cheaper silhouette. Near streets keep the full model.
  lod(camera, focus) {
    const far = camera.position.y > 220 ? 520 : this.q.buildings > 1800 ? 640 : 860;
    const ox = focus ? focus.x : camera.position.x;
    const oz = focus ? focus.z : camera.position.z;
    const reach = focus ? Math.max(far, 780) : far;
    const dirty = new Set();
    let lodDirty = false;
    for (const t of this.list) {
      if (t.lodInst == null || t.lodInst < 0) continue;
      const want = t.alive && !t.fractured && Math.hypot(t.x - ox, t.z - oz) > reach;
      if (!!t.farLod === want) continue;
      t.farLod = want;
      this.writeInstance(t);
      dirty.add(t.style);
      lodDirty = true;
    }
    for (const style of dirty) if (this.meshes[style]) {
      this.meshes[style].instanceMatrix.needsUpdate = true;
      this.meshes[style].instanceColor.needsUpdate = true;
    }
    if (lodDirty && this.lodMesh) {
      this.lodMesh.instanceMatrix.needsUpdate = true;
      this.lodMesh.instanceColor.needsUpdate = true;
    }
    for (const style of ['cottage', 'townhouse', 'farmhouse', 'terrace', 'shop']) {
      const mesh = this.meshes[style];
      if (!mesh) continue;
      mesh.castShadow = !!this.q.shadows && camera.position.y < 780;
    }
  }
  primariesDown() {
    const need = ['bridge', 'depot', 'railyard'];
    return need.every(k => this.list.filter(t => t.kind === k && t.primary).every(t => !t.alive));
  }
  snapshot() {
    return this.list.map(t => ({ id: t.id, hp: t.hp, alive: t.alive, stage: t.stage, burning: t.burning, spotted: t.spotted, fractured: t.fractured }));
  }
  restore(s) {
    for (const q of s) {
      const t = this.list[q.id]; if (!t) continue;
      t.hp = q.hp; t.alive = q.alive; t.stage = q.stage; t.burning = q.burning; t.spotted = q.spotted; t.fractured = q.fractured;
      this.writeInstance(t);
    }
  }
}
