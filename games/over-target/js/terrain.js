// Large valley heightfield with Megascans splat layers, river, roads, fields, craters and scorch.
import * as THREE from 'three';
import { MAP, TOWNS, ROADS, clamp, mix } from './core.js';

const hash = (x, z) => {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const noise = (x, z) => {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return mix(mix(hash(ix, iz), hash(ix + 1, iz), u), mix(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v);
};
const fbm = (x, z) => {
  let a = 0, w = 0.5, f = 1;
  for (let i = 0; i < 5; i++) { a += noise(x * f, z * f) * w; w *= 0.5; f *= 2.03; }
  return a;
};

function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz || 1;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1);
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

export class Terrain {
  constructor() {
    this.craters = [];
    this.scorch = [];
    this.group = new THREE.Group();
  }
  roadDist(x, z) {
    let d = 1e9;
    for (const r of ROADS) d = Math.min(d, distSeg(x, z, r[0], r[1], r[2], r[3]));
    return d;
  }
  height(x, z) {
    const nx = x / 520, nz = z / 520;
    let h = fbm(nx, nz) * 146 + fbm(nx * 2.3, nz * 2.3) * 36;
    const ridge = Math.abs(x) / MAP.half;
    h += ridge * ridge * 90;
    const river = Math.exp(-(x * x) / (110 * 110));
    h = mix(h, -8.2, river * 0.94);
    const valley = Math.exp(-(x * x) / (860 * 860));
    h = mix(h, h * 0.32 + 7, valley * 0.5);
    h += fbm(nx * 7.0, nz * 7.0) * 5.5;
    const rd = this.roadDist(x, z);
    if (rd < 18) h = mix(h, h * 0.15 + 8.5, (1 - rd / 18) * 0.65);
    for (const town of TOWNS) {
      const d = Math.hypot(x - town.x, z - town.z);
      const pad = 1 - Math.min(1, d / (town.r + 90));
      if (pad > 0) h = mix(h, 9.2 + fbm(town.x * 0.01, town.z * 0.01) * 1.2, pad * pad);
    }
    for (const c of this.craters) {
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < c.r) {
        const k = 1 - d / c.r;
        h -= c.d * k * k;
      }
    }
    return h;
  }
  normal(x, z, e = 4) {
    const hL = this.height(x - e, z), hR = this.height(x + e, z), hD = this.height(x, z - e), hU = this.height(x, z + e);
    return new THREE.Vector3(hL - hR, 2 * e, hD - hU).normalize();
  }
  grid(n) {
    const h = new Float32Array(n * n), half = MAP.half;
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      const wx = -half + (x / (n - 1)) * half * 2, wz = -half + (z / (n - 1)) * half * 2;
      h[z * n + x] = this.height(wx, wz);
    }
    return h;
  }
  addCrater(x, z, r, d) {
    this.craters.push({ x, z, r, d });
    this.scorch.push({ x, z, r: r * 1.35 });
    if (this.mesh) this.rebuildHeights();
  }
  rebuildHeights() {
    const pos = this.mesh.geometry.attributes.position;
    const nrm = this.mesh.geometry.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, this.height(x, z));
      const n = this.normal(x, z, 6);
      nrm.setXYZ(i, n.x, n.y, n.z);
    }
    pos.needsUpdate = true; nrm.needsUpdate = true;
    this.mesh.geometry.computeBoundingSphere();
  }
  async load(renderer, quality) {
    const loader = new THREE.TextureLoader();
    const tex = async (name, srgb) => {
      const t = await loader.loadAsync(`tex/${name}.webp`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return t;
    };
    const names = ['grass', 'mud', 'rubble', 'burnt', 'rock'];
    this.alb = {}; this.nrm = {}; this.orm = {};
    for (const n of names) {
      this.alb[n] = await tex(n, true);
      this.nrm[n] = await tex(`${n}-n`, false);
      this.orm[n] = await tex(`${n}-orm`, false);
    }
    this.build(quality);
    this.buildWater();
    return this;
  }
  build(quality) {
    const N = quality.terrain, S = MAP.size, half = MAP.half;
    const geo = new THREE.PlaneGeometry(S, S, N - 1, N - 1);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, this.height(pos.getX(i), pos.getZ(i)));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.02 });
    const alb = this.alb;
    mat.onBeforeCompile = (s) => {
      s.uniforms.tGrass = { value: alb.grass };
      s.uniforms.tMud = { value: alb.mud };
      s.uniforms.tRubble = { value: alb.rubble };
      s.uniforms.tBurnt = { value: alb.burnt };
      s.uniforms.tRock = { value: alb.rock };
      s.uniforms.uCraters = { value: this.craterUniform() };
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D tGrass,tMud,tRubble,tBurnt,tRock;
          uniform vec4 uCraters[12];
          varying vec3 vW;
          varying vec3 vWN;
          float roadMask(vec2 p, vec2 a, vec2 b) {
            vec2 d = b - a; float l2 = max(dot(d,d), 1.0);
            float t = clamp(dot(p-a, d) / l2, 0.0, 1.0);
            float dist = length(p - (a + d * t));
            return 1.0 - smoothstep(4.5, 9.0, dist);
          }`)
        .replace('#include <map_fragment>', `
          vec2 uv = vW.xz * 0.055;
          float slope = 1.0 - clamp(vWN.y, 0.0, 1.0);
          float river = exp(-(vW.x*vW.x)/(120.0*120.0));
          float road = roadMask(vW.xz, vec2(-180.0,420.0), vec2(1680.0,-260.0));
          road = max(road, roadMask(vW.xz, vec2(-180.0,420.0), vec2(260.0,-1880.0)));
          road = max(road, roadMask(vW.xz, vec2(-180.0,420.0), vec2(-1760.0,980.0)));
          road = max(road, roadMask(vW.xz, vec2(-180.0,420.0), vec2(420.0,1760.0)));
          road = max(road, roadMask(vW.xz, vec2(1680.0,-260.0), vec2(260.0,-1880.0)));
          road = max(road, roadMask(vW.xz, vec2(260.0,-1880.0), vec2(420.0,1760.0)));
          vec2 cell = floor(vW.xz / 92.0);
          float id = fract(sin(dot(cell, vec2(12.9898,78.233))) * 43758.5453);
          float field = step(0.28, id) * (1.0 - river) * (1.0 - road);
          float rows = 0.5 + 0.5 * sin((id > 0.6 ? vW.x : vW.z) * 0.22);
          vec3 g = texture2D(tGrass, uv).rgb * 0.62 + texture2D(tGrass, uv * 0.31).rgb * 0.38;
          vec3 m = texture2D(tMud, uv * 1.15).rgb;
          vec3 r = texture2D(tRubble, uv * 1.05).rgb;
          vec3 b = texture2D(tBurnt, uv).rgb;
          vec3 k = texture2D(tRock, vW.xz * 0.04).rgb;
          vec3 cropA = g * vec3(0.78, 0.86, 0.42);
          vec3 cropB = mix(m, vec3(0.55, 0.46, 0.22), 0.45);
          vec3 cropC = g * vec3(0.62, 0.74, 0.38) + vec3(0.05, 0.04, 0.01);
          vec3 crop = id < 0.5 ? cropA : id < 0.75 ? cropB : cropC;
          crop *= 0.88 + 0.12 * rows;
          vec3 col = g;
          col = mix(col, crop, field * 0.72);
          float town = 1.0 - smoothstep(180.0, 340.0, distance(vW.xz, vec2(-180.0, 420.0)));
          town = max(town, 1.0 - smoothstep(150.0, 280.0, distance(vW.xz, vec2(1680.0, -260.0))));
          town = max(town, 1.0 - smoothstep(140.0, 260.0, distance(vW.xz, vec2(260.0, -1880.0))));
          town = max(town, 1.0 - smoothstep(110.0, 210.0, distance(vW.xz, vec2(-1760.0, 980.0))));
          town = max(town, 1.0 - smoothstep(100.0, 200.0, distance(vW.xz, vec2(420.0, 1760.0))));
          col = mix(col, m * 0.72 + g * 0.28, town * 0.62);
          col = mix(col, m * 0.55, clamp(river * 0.88 + road * 0.92, 0.0, 1.0));
          col = mix(col, r * 0.45 + m * 0.25, road * 0.55);
          col = mix(col, k, smoothstep(0.22, 0.55, slope));
          float sc = 0.0;
          for (int i=0;i<12;i++) {
            float d = distance(vW.xz, uCraters[i].xy);
            sc = max(sc, uCraters[i].z * (1.0 - smoothstep(uCraters[i].w*0.35, uCraters[i].w, d)));
          }
          col = mix(col, b*0.55, sc);
          diffuseColor.rgb *= col;
        `);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vW;\nvarying vec3 vWN;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed,1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * normal);');
      this.shader = s;
    };
    mat.customProgramCacheKey = () => 'ot-terrain-v2';
    const mesh = this.mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    this.group.add(mesh);
  }
  craterUniform() {
    const a = [];
    for (let i = 0; i < 12; i++) {
      const c = this.scorch[i];
      a.push(c ? new THREE.Vector4(c.x, c.z, 1, c.r) : new THREE.Vector4(0, 0, 0, 1));
    }
    this._craters = a;
    return a;
  }
  syncCraters() {
    if (!this.shader) return;
    const u = this.shader.uniforms.uCraters.value;
    for (let i = 0; i < 12; i++) {
      const c = this.scorch[this.scorch.length - 12 + i] || this.scorch[i];
      if (c) u[i].set(c.x, c.z, 1, c.r); else u[i].set(0, 0, 0, 1);
    }
  }
  buildWater() {
    const g = new THREE.PlaneGeometry(260, MAP.size, 1, 1);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshStandardMaterial({ color: 0x2a4a58, roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.86 });
    const w = new THREE.Mesh(g, m);
    w.position.y = -6.4;
    w.receiveShadow = true;
    this.group.add(w);
    this.water = w;
  }
}
