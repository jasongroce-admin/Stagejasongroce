// Live 3D battlefield in the style of Tanks: Broken Ground: a lit sky that lights the world, soft shadows,
// ambient occlusion, bloom, smoke and fire, jointed soldiers with real proportions, all seen from a high strategy camera.
import * as THREE from 'three';
import { Sky, Post, Water } from '../tbg/sky.js';
import { Rigs, POSES } from '../tbg/rig.js';
import { FX } from '../tbg/fx.js';
import { NOISE } from '../tbg/core.js';
import { shadeOnly } from '../tbg/slim.js';
import { T as TT } from './map.js';
import { TEAM, SIDES, UNITS } from './data.js';
import { cx, cy } from './game.js';
import * as B from './bake.js';
import { wearify } from './wear.js';

export const TS = 2; // metres per tile
const SKY = { zen: 0x3f74ae, hor: 0xdadfdd, gnd: 0x7d7a56, sun: 0xfff1d4, c1: 0x97a3ae, c2: 0xffffff, cloud: 0.42, elev: 48, az: 130, power: 3.9, amb: 0.85, haze: 0.0016 };
const GROUND = { uG1: 0x4d6a2c, uG2: 0x8d9a48, uD1: 0x54402c, uD2: 0x8a6d4c, uR1: 0x5d574c, uR2: 0x958c7c };
const RIG = { engineer: 'eng', rifleman: 'mod', gunner: 'gun', rocket: 'rkt', sniper: 'snp', medic: 'm-mod', officer: 'off' };
const TOOL = { engineer: 'wrench', rifleman: 'carbine', gunner: 'lmg', rocket: 'tube', sniper: 'longrifle', medic: 'pistol', officer: 'pistol' };
const KNEELS = new Set(['rifleman', 'rocket', 'sniper', 'gunner', 'medic', 'officer']);

export class Renderer {
  constructor(canvas, game, art, overlay) {
    this.cv = canvas; this.g = game; this.art = art; this.ov = overlay; this.ox = overlay.getContext('2d'); this.t = 0; this.marks = []; this.floats = []; this.shake = 0;
    const low = matchMedia('(pointer:coarse)').matches; this.low = low;
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.autoUpdate = true;
    const S = this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(34, 1, 1, 900); this.post = new Post(R, low); shadeOnly(R);
    this.sky = new Sky(R, S); this.water = new Water(S); const m = { sky: SKY, ground: GROUND }; this.sky.set(m);
    this.cam = { x: game.map.pBase.x, y: game.map.pBase.y, dist: 38, yaw: 0, pitch: 0.95 }; this.zoom = 1;
    this.terrain(); this.fx = new FX(S, { at: (x, z) => this.hAt(x / TS, z / TS) }, low); this.fx.setup(m, this.sky);
    this.rigs = new Rigs(S); this.views = new Map(); this.trees(); this.bridges(); this.pools();
  }
  // ---------- terrain ----------
  baseH(x, y) { const M = this.g.map, n = M.n; let h = 0; // gentle rolling ground, flat near the bases
    h += Math.sin(x * 0.21 + 1.3) * Math.cos(y * 0.17) * 0.6 + Math.sin(x * 0.07 - y * 0.05) * 1.1; const db = M.distBase(x, y); h *= Math.min(1, Math.max(0, (db - 6) / 8)); return h; }
  terrain() { const M = this.g.map, n = M.n, N1 = n + 1, H = this.HF = new Float32Array(N1 * N1), tile = (x, y) => M.in(x, y) ? M.t[y * n + x] : TT.GRASS;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { let h = this.baseH(i, j), water = 0, rock = 0, land = 0; for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) { const t = tile(a, b); if (t === TT.WATER) water++; else if (t === TT.ROCK) rock++; else land++; if (t === TT.BRIDGE) water++; }
      if (water) h = Math.min(h, water >= 3 ? -1.6 : -0.6); if (rock) h += rock * 0.9 + Math.sin(i * 1.7 + j * 2.3) * 0.5; H[j * N1 + i] = h; }
    const g = new THREE.PlaneGeometry(n * TS, n * TS, n, n); g.rotateX(-Math.PI / 2); g.translate(n * TS / 2, 0, n * TS / 2); const p = g.attributes.position;
    const W = new Float32Array(p.count * 4);
    for (let k = 0; k < p.count; k++) { const i = Math.round(p.getX(k) / TS), j = Math.round(p.getZ(k) / TS); p.setY(k, H[j * N1 + i]); let w = [0, 0, 0, 0], c = 0;
      for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) { if (!M.in(a, b)) continue; const t = tile(a, b); c++; if (t === TT.GRASS) w[0]++; else if (t === TT.DIRT) w[1]++; else if (t === TT.SAND || t === TT.WATER || t === TT.BRIDGE) w[2]++; else if (t === TT.ROAD) { w[1] += 0.6; w[3]++; } else if (t === TT.ROCK) { w[3] += 0.5; w[1] += 0.5; } }
      for (let q = 0; q < 4; q++) W[k * 4 + q] = w[q] / Math.max(1, c); }
    g.setAttribute('aW', new THREE.BufferAttribute(W, 4)); g.computeVertexNormals();
    this.fogTex = new THREE.DataTexture(new Uint8Array(n * n * 4), n, n, THREE.RGBAFormat); this.fogTex.magFilter = this.fogTex.minFilter = THREE.LinearFilter; this.fogTex.needsUpdate = true;
    const C = c => ({ value: new THREE.Color(c) }); const u = this.tu = { uN: { value: NOISE }, uG1: C(GROUND.uG1), uG2: C(GROUND.uG2), uD1: C(GROUND.uD1), uD2: C(GROUND.uD2), uR1: C(GROUND.uR1), uR2: C(GROUND.uR2), uS: C(0xc2ac7a), tFog: { value: this.fogTex }, uMap: { value: n * TS }, uCreep: { value: null } };
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 });
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, u);
      s.vertexShader = 'attribute vec4 aW;varying vec4 vW;varying vec3 vWp;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW=aW;vWp=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = 'varying vec4 vW;varying vec3 vWp;uniform sampler2D uN,tFog;uniform vec3 uG1,uG2,uD1,uD2,uR1,uR2,uS;uniform float uMap;\n' + s.fragmentShader
        .replace('#include <map_fragment>', `vec2 p=vWp.xz;vec4 a=texture2D(uN,p*.013),b=texture2D(uN,p*.07+.3),c=texture2D(uN,p*.31),d=texture2D(uN,p*1.3);
          vec3 gr=mix(uG1,uG2,smoothstep(.3,.75,a.r*.55+b.r*.45))*(.6+.5*c.g+.25*d.r);gr=mix(gr,uD2*.9,smoothstep(.62,.8,b.b)*.35);
          vec3 di=mix(uD1,uD2,b.g*.6+c.r*.4)*(.6+.55*c.b+.25*d.g);vec3 sa=uS*(.8+.3*c.r+.15*d.b);vec3 ro=mix(uR1,uR2,c.g)*(.65+.5*d.r);
          vec4 w=vW;w.x*=1.+(a.g-.5)*.8;w.y*=1.+(b.r-.5)*.6;w/=max(.001,w.x+w.y+w.z+w.w);
          vec3 col=gr*w.x+di*w.y+sa*w.z+ro*w.w;
          float f=texture2D(tFog,p/uMap).r;col*=mix(.0,1.,smoothstep(.0,.5,f))*mix(.42,1.,smoothstep(.5,1.,f));
          float cp=texture2D(tFog,p/uMap).g;col=mix(col,vec3(.32,.14,.38)*(.6+.6*c.r),cp*.75);
          diffuseColor.rgb=col;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=.88+.12*d.r;'); };
    const mesh = this.ground = new THREE.Mesh(g, mat); mesh.receiveShadow = true; this.scene.add(mesh);
    this.water.mesh.geometry.dispose(); this.water.mesh.geometry = new THREE.PlaneGeometry(n * TS + 400, n * TS + 400).rotateX(-Math.PI / 2); this.water.set({ y: -0.35 }); this.water.mesh.position.set(n * TS / 2, -0.35, n * TS / 2); }
  hAt(x, y) { const n = this.g.map.n, N1 = n + 1; x = Math.max(0, Math.min(n - 0.001, x)); y = Math.max(0, Math.min(n - 0.001, y)); const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, H = this.HF;
    const a = H[j * N1 + i], b = H[j * N1 + i + 1], c = H[(j + 1) * N1 + i], d = H[(j + 1) * N1 + i + 1]; let h = a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    const M = this.g.map; if (M.t[j * n + i] === TT.BRIDGE) h = Math.max(h, 0.45); return h; }
  bridges() { const M = this.g.map, n = M.n; const wood = new THREE.MeshStandardMaterial({ color: 0x7a5a36, roughness: 0.8 }), beam = new THREE.MeshStandardMaterial({ color: 0x4a3622, roughness: 0.85 });
    for (const b of M.bridges) for (const i of b.tiles) { const x = i % n, y = (i / n) | 0; const g = new THREE.Group();
      for (let k = 0; k < 6; k++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(b.vert ? TS : TS / 6 - 0.04, 0.14, b.vert ? TS / 6 - 0.04 : TS), wood); pl.position.set(b.vert ? TS / 2 : (k + 0.5) * TS / 6, 0.38, b.vert ? (k + 0.5) * TS / 6 : TS / 2); pl.castShadow = pl.receiveShadow = true; g.add(pl); }
      const sideA = b.vert ? [[TS / 2, 0.05], [TS / 2, TS - 0.05]] : [[0.05, TS / 2], [TS - 0.05, TS / 2]];
      const edge = (a, bb) => M.in(a, bb) && M.t[bb * n + a] === TT.BRIDGE; const open = b.vert ? [!edge(x, y - 1) || true, true] : [true, true];
      for (const [px, pz] of sideA) { const r = new THREE.Mesh(new THREE.BoxGeometry(b.vert ? TS : 0.1, 0.1, b.vert ? 0.1 : TS), beam); r.position.set(px, 0.95, pz); r.castShadow = true; g.add(r); const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.12), beam); post.position.set(px, 0.65, pz); g.add(post); }
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.2, 0.3), beam); pil.position.set(TS / 2, -0.7, TS / 2); g.add(pil);
      g.position.set(x * TS, 0, y * TS); this.scene.add(g); } }
  // trees: instanced, two kinds, each with its own slight size and colour
  trees() { const g = this.g, list = g.ents.filter(e => e.cls === 'node' && e.kind === 'tree'); this.treeList = list; const n = list.length;
    const leafM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), barkM = new THREE.MeshStandardMaterial({ color: 0x5a3e28, roughness: 0.95 });
    const pine = (() => { const parts = []; for (let i = 0; i < 4; i++) { const c = new THREE.ConeGeometry(1.5 - i * 0.3, 1.7, 9, 2); c.translate(0, 2.0 + i * 0.95, 0); parts.push(c.toNonIndexed()); } return jitter(merge(parts), 0.12, [0x2c5a2c, 0x3a6a34, 0x24502a]); })();
    const oak = (() => { const parts = []; for (const [x, y, z, r] of [[0, 3.4, 0, 1.5], [0.9, 2.9, 0.3, 1.0], [-0.8, 3.0, -0.3, 1.1], [0.2, 4.1, -0.4, 1.0], [-0.3, 2.6, 0.8, 0.9]]) { const s = new THREE.IcosahedronGeometry(r, 1); s.translate(x, y, z); parts.push(s.toNonIndexed()); } return jitter(merge(parts), 0.22, [0x4a7a2e, 0x5a8a34, 0x3e6a28]); })();
    const trunk = new THREE.CylinderGeometry(0.16, 0.26, 2.6, 7); trunk.translate(0, 1.3, 0);
    const mk = (geo, m, c) => { const im = new THREE.InstancedMesh(geo, m, c); im.castShadow = true; im.receiveShadow = true; this.scene.add(im); return im; };
    this.tPine = mk(pine, leafM, n); this.tOak = mk(oak, leafM, n); this.tTrunk = mk(trunk, barkM, n); const stumpG = new THREE.CylinderGeometry(0.3, 0.36, 0.35, 8); stumpG.translate(0, 0.17, 0); this.tStump = mk(stumpG, barkM, n);
    this.treeState = new Int8Array(n).fill(-1); this.updTrees(true); }
  updTrees(force) { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), hide = new THREE.Matrix4().makeScale(0, 0, 0), up = new THREE.Vector3(0, 1, 0); let ch = false;
    this.treeList.forEach((e, i) => { const st = !this.g.map.explored('p', e.x + 0.5, e.y + 0.5) ? 0 : e.stump ? 2 : 1; if (!force && this.treeState[i] === st) return; this.treeState[i] = st; ch = true;
      const k = 0.5 + (e.v % 5) * 0.05; q.setFromAxisAngle(up, e.id * 1.7); v.set((e.x + 0.5) * TS, this.hAt(e.x + 0.5, e.y + 0.5) - 0.1, (e.y + 0.5) * TS); s.set(k, k * (0.9 + (e.id % 3) * 0.08), k); m4.compose(v, q, s);
      const pine = !e.look; this.tPine.setMatrixAt(i, st === 1 && pine ? m4 : hide); this.tOak.setMatrixAt(i, st === 1 && !pine ? m4 : hide); this.tTrunk.setMatrixAt(i, st === 1 ? m4 : hide); this.tStump.setMatrixAt(i, st === 2 ? m4 : hide); });
    if (ch) for (const im of [this.tPine, this.tOak, this.tTrunk, this.tStump]) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); } }
  pools() { // selection rings, move markers, tracers and projectiles
    const ring = new THREE.RingGeometry(0.85, 1, 40); ring.rotateX(-Math.PI / 2);
    this.ringM = { p: new THREE.MeshBasicMaterial({ color: 0x40ff40, transparent: true, opacity: 0.9, depthWrite: false }), e: new THREE.MeshBasicMaterial({ color: 0xff4040, transparent: true, opacity: 0.9, depthWrite: false }), n: new THREE.MeshBasicMaterial({ color: 0xffe040, transparent: true, opacity: 0.9, depthWrite: false }) };
    this.rings = []; this.ringGeo = ring; for (let i = 0; i < 120; i++) { const m = new THREE.Mesh(ring, this.ringM.p); m.visible = false; m.renderOrder = 2; this.scene.add(m); this.rings.push(m); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(600 * 6), 3)); lg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(600 * 6), 3));
    this.lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.lines.frustumCulled = false; this.scene.add(this.lines);
    const pg = new THREE.SphereGeometry(0.12, 8, 6); this.projMat = { rocket: new THREE.MeshBasicMaterial({ color: 0xffc070 }), salvo: new THREE.MeshBasicMaterial({ color: 0xffc070 }), shell: new THREE.MeshBasicMaterial({ color: 0xffe0a0 }), acid: new THREE.MeshBasicMaterial({ color: 0x9aff40 }), spore: new THREE.MeshBasicMaterial({ color: 0xe0c040 }) };
    this.projs = []; for (let i = 0; i < 80; i++) { const m = new THREE.Mesh(pg, this.projMat.shell); m.visible = false; this.scene.add(m); this.projs.push(m); }
    this.ghost = null; }
  // ---------- camera and picking ----------
  resize(w, h) { this.W = w; this.H = h; this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; const k = Math.min(1.5, devicePixelRatio || 1) * (this.low ? 0.8 : 1), lim = Math.sqrt(2.2e6 / (w * h)), s = Math.min(k, lim);
    this.R.setPixelRatio(1); this.R.setSize(Math.max(2, w * s | 0), Math.max(2, h * s | 0), false); this.post.size(Math.max(2, w * s | 0), Math.max(2, h * s | 0)); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    const d = Math.min(devicePixelRatio || 1, 2); this.ov.width = w * d; this.ov.height = h * d; this.ov.style.width = w + 'px'; this.ov.style.height = h + 'px'; this.ox.setTransform(d, 0, 0, d, 0, 0); this.clampCam(); }
  clampCam() { const n = this.g.map.n; this.cam.x = Math.max(4, Math.min(n - 4, this.cam.x)); this.cam.y = Math.max(4, Math.min(n + 4, this.cam.y)); this.cam.dist = Math.max(18, Math.min(110, this.cam.dist)); }
  center(x, y) { this.cam.x = x; this.cam.y = y + this.cam.dist * 0.02; this.clampCam(); }
  place() { const c = this.cam, cam = this.camera, tx = c.x * TS, tz = c.y * TS, ty = this.hAt(c.x, c.y), sh = this.shake > 0 ? (Math.random() - 0.5) * 0.5 : 0;
    cam.position.set(tx + Math.sin(c.yaw) * c.dist * Math.cos(c.pitch) + sh, ty + c.dist * Math.sin(c.pitch), tz + Math.cos(c.yaw) * c.dist * Math.cos(c.pitch) + sh); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(); }
  toWorld(px, py) { const r = new THREE.Raycaster(), v = new THREE.Vector2(px / this.W * 2 - 1, -(py / this.H) * 2 + 1); r.setFromCamera(v, this.camera); const o = r.ray.origin, d = r.ray.direction;
    let t = -o.y / d.y; for (let k = 0; k < 4; k++) { const x = o.x + d.x * t, z = o.z + d.z * t; const h = this.hAt(x / TS, z / TS); t = (h - o.y) / d.y; } return { x: (o.x + d.x * t) / TS, y: (o.z + d.z * t) / TS }; }
  toScreen(x, y, h = 0) { const v = new THREE.Vector3(x * TS, this.hAt(x, y) + h, y * TS).project(this.camera); return { x: (v.x + 1) / 2 * this.W, y: (1 - v.y) / 2 * this.H, z: v.z }; }
  // ---------- views of entities ----------
  view(e) { let v = this.views.get(e.id); if (v) return v; v = { e }; const fac = this.g.fac[e.side];
    if (e.cls === 'bldg') { v.obj = wearify(B.building(e.type, e.side, e.d.size).root, TS, fac === 'army' ? { rough: 0.8 } : { org: 1, dirt: 0x3e3226, rough: 0.6 }); v.site = wearify(B.site(fac, e.d.size).root, TS, { rough: 0.85 }); for (const o of [v.obj, v.site]) { o.scale.setScalar(TS); o.position.set(e.x * TS, this.groundUnder(e), e.y * TS); shadows(o); this.scene.add(o); } }
    else if (e.cls === 'node') { v.obj = (e.kind === 'oil' ? B.oil(0.5) : B.crystal(0)).root; if (e.kind === 'oil') wearify(v.obj, TS, { dirt: 0x2a2420 }); v.obj.scale.setScalar(TS); v.obj.position.set(e.x * TS, this.groundUnder(e), e.y * TS); shadows(v.obj); this.scene.add(v.obj); if (e.kind === 'oil') v.beam = v.obj.children[0].children.find(c => c.isGroup); }
    else if (e.cls === 'unit') { if (fac === 'army' && RIG[e.type]) { v.rig = RIG[e.type]; }
      else { v.m = fac === 'army' ? B.vehicle(e.type, e.side) : B.alien(e.type, e.side); if (v.m.turret) v.m.turret.userData.z0 = v.m.turret.position.z; v.obj = v.m.root; const k = fac === 'army' ? TS * 0.78 : TS * (e.big ? 0.75 : 0.62); wearify(v.obj, k, fac === 'army' ? { rough: 0.6, dirt: 0x4a4232 } : { org: 1, dirt: 0x3a2e24, rough: 0.5 }); v.obj.scale.setScalar(k); shadows(v.obj); this.scene.add(v.obj); } }
    this.views.set(e.id, v); return v; }
  groundUnder(e) { const s = e.cls === 'bldg' ? e.d.size : e.size; let h = 1e9; for (let j = 0; j <= s; j++) for (let i = 0; i <= s; i++) h = Math.min(h, this.hAt(e.x + i, e.y + j)); return h; }
  drop(id) { const v = this.views.get(id); if (!v) return; for (const o of [v.obj, v.site]) if (o) { this.scene.remove(o); o.traverse(c => c.geometry?.dispose()); } this.views.delete(id); }
  // ---------- frame ----------
  draw(dt, ui) { const g = this.g, M = g.map; this.t += dt; if (this.shake > 0) this.shake -= dt; this.place();
    this.fogT = (this.fogT || 0) - Math.max(dt, 1 / 60); if (this.fogT <= 0) { this.fogT = 0.2; this.updFog(); this.updTrees(); }
    this.rigs.begin(); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), sel = new Set(g.sel); let ri = 0;
    const seen = new Set();
    for (const e of g.ents) { if (e.cls === 'node' && e.kind === 'tree') continue; seen.add(e.id); const v = this.view(e);
      if (e.gone && !(e.cls === 'unit')) { this.drop(e.id); continue; }
      if (e.cls === 'bldg') { const vis = e.side === 'p' || this.explored(e); v.obj.visible = vis && e.built > 0.3; v.site.visible = vis && e.built < 1; if (e.built < 1) v.obj.scale.set(TS, TS * Math.max(0.05, (e.built - 0.3) / 0.7), TS); else if (v.obj.scale.y !== TS) v.obj.scale.setScalar(TS);
        if (vis && (sel.has(e) || this.hover === e)) this.ring(ri++, cx(e), cy(e), e.d.size * 0.75, e.side); continue; }
      if (e.cls === 'node') { v.obj.visible = M.explored('p', e.x + 1, e.y + 1); if (v.beam) v.beam.rotation.x = Math.sin(this.t * 2 + e.id) * 0.3; if (sel.has(e)) this.ring(ri++, cx(e), cy(e), 1.6, 'n'); continue; }
      // units
      const vis = !e.gone && !e.inside0 && (e.side === 'p' || (M.seen('p', e.x, e.y) && !(e.type === 'stealth' && !(e.shooting > 0))));
      if (e.gone) { if (v.obj) v.obj.visible = false; continue; }
      if (!vis) { if (v.obj) v.obj.visible = false; continue; }
      const h = this.hAt(e.x, e.y), alt = e.air ? (e.type === 'recon' || e.type === 'eye' ? 7 : 9) + Math.sin(this.t * 1.5 + e.id) * 0.3 : 0, wx = e.x * TS, wz = e.y * TS;
      if (!e.dead && sel.has(e)) this.ring(ri++, e.x, e.y, e.big || e.air ? 1.3 : 0.5, e.side, alt ? h : null);
      if (v.rig) { const tl = TOOL[e.type]; let p;
        if (e.dead) { const k = Math.min(1, (e.deadT || 0) * 2); p = POSES.lie(); m4.compose(V.set(wx, h + 0.05, wz), q.setFromAxisAngle(up, -e.rot), one); m4.multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2 * k)).multiply(new THREE.Matrix4().makeTranslation(0, -0.87 * k + 0.12 * k, 0)); this.rigs.draw(v.rig, m4, p); continue; }
        if (e.shooting > 0 && KNEELS.has(e.type)) p = POSES.kneel(this.t, e.shooting > 0.25 ? 1 : 0); else if (e.moving) p = e.carry ? POSES.carry(e.anim * 4.2) : POSES.run(e.anim * 4.2, 0); else if (e.working) p = POSES.fix(this.t * 1.5 + e.id); else p = POSES.stand(this.t + e.id);
        if (p.tool !== undefined || p.tool === 'rifle') p.tool = p.tool === 'torch' ? 'torch' : p.tool ? tl : p.tool; if (e.carry && e.moving) p.tool = null;
        m4.compose(V.set(wx, h, wz), q.setFromAxisAngle(up, -e.rot), one); this.rigs.draw(v.rig, m4, p); continue; }
      const o = v.obj; o.visible = true; o.position.set(wx, h + alt, wz); o.rotation.set(0, Math.PI / 2 - e.rot, 0);
      if (v.m.kind === 'alien') { const anim = e.dead ? 'die' : e.shooting > 0 ? 'shoot' : e.working ? 'work' : e.moving || e.air ? 'walk' : 'idle'; const n = anim === 'walk' ? 4 : anim === 'die' ? 3 : 2; const f = anim === 'die' ? Math.min(n - 1, (e.deadT || 0) * 4) : anim === 'walk' ? (e.anim * 2 + this.t * (e.air ? 3 : 0)) % n : anim === 'idle' ? 0 : (this.t * 6) % n; B.pose(v.m, e.type, anim, f, n); if (e.dead && e.deadT > 10) o.position.y -= (e.deadT - 10) * 0.2; }
      else { if (e.dead) { o.rotation.z = 0.25; o.position.y -= 0.2; } if (v.m.turret && this.alive(e) && e.shotAt) { const a = Math.atan2(e.shotAt.y - e.y, e.shotAt.x - e.x); v.m.turret.rotation.y = (Math.PI / 2 - a) - o.rotation.y; } if (v.m.wheels && e.moving) for (const w of v.m.wheels) w.rotation.x += dt * 6; if (v.m.air) o.rotation.z = Math.sin(this.t + e.id) * 0.08; } }
    for (const id of [...this.views.keys()]) if (!seen.has(id)) this.drop(id);
    for (let i = ri; i < this.rings.length; i++) this.rings[i].visible = false;
    this.rigs.end(); this.shots(dt); this.fxStep(dt);
    // move markers
    for (const m of this.marks) { m.t += dt; } this.marks = this.marks.filter(m => m.t < 0.6);
    const c = this.cam; this.sky.follow(c.x * TS, this.hAt(c.x, c.y), c.dist * 1.6 + 30, this.t, c.y * TS);
    this.fx.update(dt, this.camera); this.post.render(this.scene, this.camera, this.fx, this.sky.dir, 1);
    this.overlay(dt, ui); }
  alive(e) { return !e.dead && !e.gone; }
  explored(e) { const M = this.g.map, s = e.d?.size || e.size || 1; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (M.explored('p', e.x + i + 0.5, e.y + j + 0.5)) return true; return false; }
  ring(i, x, y, r, side, h) { const m = this.rings[i]; if (!m) return; m.visible = true; m.material = this.ringM[side === 'p' ? 'p' : side === 'n' ? 'n' : 'e']; m.position.set(x * TS, (h ?? this.hAt(x, y)) + 0.08, y * TS); m.scale.setScalar(r * TS * 0.7); }
  updFog() { const M = this.g.map, n = M.n, d = this.fogTex.image.data; const creep = new Uint8Array(n * n);
    for (const b of this.g.ents) if (b.cls === 'bldg' && !b.gone && this.g.fac[b.side] === 'aliens' && b.built > 0.3) { const R = b.d.size / 2 + 1.8, ccx = b.x + b.d.size / 2, ccy = b.y + b.d.size / 2; for (let j = Math.floor(ccy - R); j <= ccy + R; j++) for (let i = Math.floor(ccx - R); i <= ccx + R; i++) if (M.in(i, j)) { const dd = Math.hypot(i + 0.5 - ccx, j + 0.5 - ccy); if (dd < R) creep[j * n + i] = Math.max(creep[j * n + i], Math.min(255, (R - dd) / 1.2 * 255)); } }
    for (let i = 0; i < n * n; i++) { d[i * 4] = !M.fog.p[i] ? 0 : M.vis.p[i] ? 255 : 128; d[i * 4 + 1] = creep[i]; } this.fogTex.needsUpdate = true; }
  shots(dt) { const g = this.g, pos = this.lines.geometry.attributes.position, col = this.lines.geometry.attributes.color; let n = 0;
    const seg = (x0, y0, z0, x1, y1, z1, c) => { if (n >= 600) return; pos.setXYZ(n * 2, x0, y0, z0); pos.setXYZ(n * 2 + 1, x1, y1, z1); col.setXYZ(n * 2, c[0], c[1], c[2]); col.setXYZ(n * 2 + 1, c[0] * 0.6, c[1] * 0.6, c[2] * 0.6); n++; };
    for (const f of g.fx) { if (f.k !== 'bullet' && f.k !== 'beam') continue; if (!g.map.seen('p', f.x, f.y) && !g.map.seen('p', f.tx, f.ty)) continue; const k = f.t / f.T, a = 1 - k; const h0 = this.hAt(f.x, f.y) + (f.big ? 2 : 1.2), h1 = this.hAt(f.tx, f.ty) + 0.9;
      const c = f.k === 'beam' ? (f.side === 'p' ? [0.6 * a * 3, 0.9 * a * 3, 1 * a * 3] : [1 * a * 3, 0.3 * a * 3, 0.8 * a * 3]) : [2.5 * a, 1.9 * a, 0.9 * a];
      if (f.k === 'beam') seg(f.x * TS, h0, f.y * TS, f.tx * TS, h1, f.ty * TS, c); else { const s = Math.min(1, k * 2.2), e = Math.min(1, s + 0.35); seg(lerp(f.x, f.tx, s) * TS, lerp(h0, h1, s), lerp(f.y, f.ty, s) * TS, lerp(f.x, f.tx, e) * TS, lerp(h0, h1, e), lerp(f.y, f.ty, e) * TS, c); }
      if (!f.flashed) { f.flashed = 1; const dx = f.tx - f.x, dy = f.ty - f.y, L = Math.hypot(dx, dy) || 1; if (f.k === 'bullet') { this.fx.muzzle?.(f.x * TS + dx / L * 0.8, h0, dx / L, 0, f.big ? 0.5 : 0.18, f.y * TS + dy / L * 0.8, dy / L, 0.6); } } }
    for (let i = n * 2; i < pos.count; i++) pos.setXYZ(i, 0, -50, 0); pos.needsUpdate = true; col.needsUpdate = true; this.lines.geometry.setDrawRange(0, n * 2);
    let pi = 0; for (const p of g.proj) { if (p.t < 0 || pi >= this.projs.length) continue; const m = this.projs[pi++]; m.visible = g.map.seen('p', p.x, p.y); m.material = this.projMat[p.kind] || this.projMat.shell; m.position.set(p.x * TS, this.hAt(p.x, p.y) + 1 + (p.h || 0) * TS, p.y * TS); m.scale.setScalar(p.kind === 'spore' ? 2.2 : p.kind === 'acid' ? 1.6 : 1.1);
      if (p.kind === 'rocket' || p.kind === 'salvo') this.fx.smoke?.(m.position.x, m.position.y, m.position.z, 0.35, 0.9, 0.5, 0.35, 0.2); }
    for (let i = pi; i < this.projs.length; i++) this.projs[i].visible = false; }
  fxStep(dt) { const g = this.g; for (const f of g.fx) { if (f.done3) continue; if (!(f.k === 'hit' || f.k === 'boom' || f.k === 'strike' || f.k === 'heal')) continue; if (!g.map.seen('p', f.x, f.y) && f.k !== 'strike') { f.done3 = 1; continue; }
      const x = f.x * TS, z = f.y * TS, y = this.hAt(f.x, f.y);
      if (f.k === 'hit') { f.done3 = 1; if (f.kind === 'acid' || f.kind === 'spore') { this.fx.splash?.(x, y + 0.3, z, 0.4); this.fx.smoke(x, y + 0.3, z, 1.2, 1.2, 0.2, 0.4, 1); } else this.fx.explosion(x, y + 0.2, z, f.big ? 1.4 + f.big * 0.8 : 1.1); }
      else if (f.k === 'boom') { f.done3 = 1; this.fx.explosion(x, y + 0.5, z, 2 + (f.big || 1) * 1.2); this.shake = 0.3; }
      else if (f.k === 'strike' && f.t > f.T * 0.6) { f.done3 = 1; this.fx.explosion(x, y + 0.5, z, 6); this.shake = 0.6; } } }
  // HP bars, carried loads, drop-point flags and the drag box, drawn crisp on a 2D layer above the 3D view
  overlay(dt, ui) { const x = this.ox, g = this.g, W = this.W, H = this.H; x.clearRect(0, 0, W, H); const sel = new Set(g.sel);
    const bar = (px, py, w, k, col) => { px = Math.round(px); py = Math.round(py); x.fillStyle = 'rgba(0,0,0,.75)'; x.fillRect(px - 1, py - 1, w + 2, 5); x.fillStyle = col; x.fillRect(px, py, Math.round(w * Math.max(0, Math.min(1, k))), 3); };
    const hc = k => k > 0.5 ? '#46e046' : k > 0.25 ? '#e8c640' : '#e84040';
    for (const e of g.ents) { if (e.gone || e.dead || e.inside0) continue;
      if (e.cls === 'unit') { if (e.side !== 'p' && !g.map.seen('p', e.x, e.y)) continue; const top = (e.air ? 10.5 : e.big ? 3.4 : 2.2); const s = this.toScreen(e.x, e.y, top); if (s.z > 1 || s.x < -20 || s.x > W + 20 || s.y < -20 || s.y > H + 20) continue;
        if (sel.has(e) || e.hp < e.max) bar(s.x - 14, s.y, 28, e.hp / e.max, hc(e.hp / e.max));
        if (e.carry) { const ic = this.art.icons?.[SIDES[g.fac[e.side]].resIcon[e.carry.k]]; if (ic) x.drawImage(ic, Math.round(s.x - 8), Math.round(s.y - 18), 16, 14); }
        if (e.rally > 0) { x.fillStyle = '#ffd040'; x.fillRect(Math.round(s.x - 2), Math.round(s.y - 8), 4, 4); } }
      else if (e.cls === 'bldg') { if (e.side !== 'p' && !this.explored(e)) continue; const s = this.toScreen(cx(e), cy(e), e.d.size * 1.2 + 2); if (s.z > 1 || s.x < -60 || s.x > W + 60 || s.y < -60 || s.y > H + 60) continue; const w = e.d.size * 18;
        if (e.built < 1) bar(s.x - w / 2, s.y, w, e.built, '#f0c040'); else { if (sel.has(e) || e.hp < e.max) bar(s.x - w / 2, s.y, w, e.hp / e.max, hc(e.hp / e.max)); if (e.queue.length && e.side === 'p') bar(s.x - w / 2, s.y + 6, w, e.queue[0].t / e.queue[0].T, '#40c0ff'); if (e.d.farm) bar(s.x - w / 2, s.y + (e.queue.length ? 12 : 6), w, e.store / 200, '#9ae040');
          if (e.d.drop) { const ic = this.art.icons?.drop; if (ic) x.drawImage(ic, Math.round(s.x - 12), Math.round(s.y - 26 + Math.sin(this.t * 3) * 2), 24, 20); }
          if (e.inside?.length) for (let i = 0; i < e.inside.length; i++) { x.fillStyle = TEAM[e.side].css; x.fillRect(Math.round(s.x - w / 2 + i * 7), Math.round(s.y - 8), 5, 5); } } } }
    for (const m of this.marks) { const s = this.toScreen(m.x, m.y, 0.1), k = 1 - m.t / 0.6, r = 6 + k * 14; x.strokeStyle = m.k === 'attack' ? '#ff4040' : '#40ff40'; x.lineWidth = 2; x.beginPath(); x.ellipse(s.x, s.y, r, r * 0.55, 0, 0, Math.PI * 2); x.stroke(); }
    x.font = 'bold 13px monospace'; x.textAlign = 'center'; for (const f of this.floats) { f.t += dt; const s = this.toScreen(f.x, f.y, 2.8 + f.t * 2); x.fillStyle = '#000'; x.fillText(f.s, s.x + 1, s.y + 1); x.fillStyle = f.c; x.fillText(f.s, s.x, s.y); } this.floats = this.floats.filter(f => f.t < 1.2); x.textAlign = 'left';
    ui?.overlay3d?.(x); }
  // ghost of a building being placed, with green or red squares under it
  setGhost(type, side, size, tx, ty) { if (!type) { if (this.ghost) this.ghost.visible = false; return; } if (!this.ghost || this.ghost.userData.type !== type) { if (this.ghost) this.scene.remove(this.ghost); const d = { size: 1 }; const o = B.building(type, side, size).root; this.ghost = new THREE.Group(); this.ghost.add(o); this.ghost.userData.type = type; o.traverse(c => { if (c.material) { c.material = c.material.clone(); c.material.transparent = true; c.material.opacity = 0.55; c.material.depthWrite = false; } }); this.scene.add(this.ghost); this.ghostTiles = []; }
    this.ghost.visible = true; this.ghost.children[0].scale.setScalar(TS); this.ghost.position.set(tx * TS, this.hAt(tx + 0.5, ty + 0.5) + 0.02, ty * TS); return this.ghost; }
  // ---------- minimap ----------
  minimap(cv) { const g = this.g, M = g.map, N = M.n, x = cv.getContext('2d'), k = cv.width / N, TCOL = ['#4f7d36', '#8a6a44', '#2e5e8e', '#7a5a36', '#9a8466', '#6e6862', '#c8b27a'];
    if (!this.mmBase || this.mmBase.width !== cv.width) { this.mmBase = document.createElement('canvas'); this.mmBase.width = this.mmBase.height = cv.width; const b = this.mmBase.getContext('2d'); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { b.fillStyle = TCOL[M.t[j * N + i]]; b.fillRect(Math.floor(i * k), Math.floor(j * k), Math.ceil(k), Math.ceil(k)); } }
    x.drawImage(this.mmBase, 0, 0);
    for (const e of g.ents) { if (e.gone && !e.stump || e.dead || e.inside0) continue; if (e.cls === 'node') { if (!M.explored('p', e.x, e.y)) continue; x.fillStyle = e.kind === 'tree' ? (e.stump ? '#6a5a3a' : '#2a4a20') : e.kind === 'oil' ? '#111' : '#60e0ff'; x.fillRect(Math.floor(e.x * k), Math.floor(e.y * k), Math.ceil(k * e.size), Math.ceil(k * e.size)); continue; }
      if (e.side !== 'p' && (e.cls === 'unit' ? !M.seen('p', e.x, e.y) : !this.explored(e))) continue; if (e.type === 'stealth' && e.side !== 'p' && !(e.shooting > 0)) continue;
      x.fillStyle = e.side === 'p' ? '#50ff50' : '#ff4040'; if (e.cls === 'bldg') x.fillRect(Math.floor(e.x * k), Math.floor(e.y * k), Math.ceil(e.d.size * k), Math.ceil(e.d.size * k)); else x.fillRect(Math.floor(e.x * k) - 1, Math.floor(e.y * k) - 1, 3, 3); }
    const img = x.getImageData(0, 0, cv.width, cv.height), d = img.data; for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const t = Math.floor(j / k) * N + Math.floor(i / k), p = (j * cv.width + i) * 4; if (!M.fog.p[t]) d[p] = d[p + 1] = d[p + 2] = 0; else if (!M.vis.p[t]) { d[p] *= 0.55; d[p + 1] *= 0.55; d[p + 2] *= 0.55; } } x.putImageData(img, 0, 0);
    // the camera's view on the ground
    const cs = [[0, 0], [this.W, 0], [this.W, this.H], [0, this.H]].map(([a, b]) => this.toWorld(a, b)); x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); cs.forEach((p, i) => i ? x.lineTo(p.x * k, p.y * k) : x.moveTo(p.x * k, p.y * k)); x.closePath(); x.stroke(); }
}
const lerp = (a, b, t) => a + (b - a) * t;
function shadows(o) { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); }
function merge(list) { const pos = [], nor = []; for (const g of list) { g.computeVertexNormals(); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; }
function jitter(g, amt, cols) { const p = g.attributes.position, c = new Float32Array(p.count * 3), C = cols.map(h => new THREE.Color(h)); for (let i = 0; i < p.count; i += 3) { const k = C[(i / 3 * 7) % C.length | 0], s = 0.8 + Math.random() * 0.35; for (let j = 0; j < 3; j++) { const q = i + j; p.setXYZ(q, p.getX(q) + (Math.sin(p.getY(q) * 5 + p.getX(q) * 3) * amt), p.getY(q), p.getZ(q) + Math.cos(p.getX(q) * 4 + p.getY(q) * 2) * amt); c[q * 3] = k.r * s; c[q * 3 + 1] = k.g * s; c[q * 3 + 2] = k.b * s; } } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }
