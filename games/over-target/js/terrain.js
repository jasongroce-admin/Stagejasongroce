// Large valley heightfield with Megascans splat layers, river, roads, craters and scorch.
import * as THREE from 'three';
import { MAP, clamp, mix } from './core.js';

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

export class Terrain {
  constructor() {
    this.craters = [];
    this.scorch = [];
    this.group = new THREE.Group();
  }
  height(x, z) {
    const nx = x / 420, nz = z / 420;
    let h = fbm(nx, nz) * 86 + fbm(nx * 2.4, nz * 2.4) * 22;
    const ridge = Math.abs(x) / MAP.half;
    h += ridge * ridge * 70;
    const river = Math.exp(-(x * x) / (95 * 95));
    h = mix(h, -7.5, river * 0.92);
    const valley = Math.exp(-(x * x) / (520 * 520));
    h = mix(h, h * 0.35 + 6, valley * 0.55);
    // flatten the target basin
    const basin = Math.exp(-(x * x + (z + 80) * (z + 80)) / (780 * 780));
    h = mix(h, 8 + fbm(nx * 3, nz * 3) * 3, basin * 0.72);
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
    const n = new THREE.Vector3(hL - hR, 2 * e, hD - hU).normalize();
    return n;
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
    const alb = this.alb, nrm = this.nrm;
    mat.onBeforeCompile = (s) => {
      s.uniforms.tGrass = { value: alb.grass };
      s.uniforms.tMud = { value: alb.mud };
      s.uniforms.tRubble = { value: alb.rubble };
      s.uniforms.tBurnt = { value: alb.burnt };
      s.uniforms.tRock = { value: alb.rock };
      s.uniforms.nGrass = { value: nrm.grass };
      s.uniforms.nRock = { value: nrm.rock };
      s.uniforms.uCraters = { value: this.craterUniform() };
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D tGrass,tMud,tRubble,tBurnt,tRock,nGrass,nRock;
          uniform vec4 uCraters[12];
          varying vec3 vW;`)
        .replace('#include <map_fragment>', `
          vec2 uv = vW.xz * 0.045;
          float slope = 1.0 - clamp(vNormal.y, 0.0, 1.0);
          float river = exp(-(vW.x*vW.x)/(110.0*110.0));
          float road = exp(-pow(abs(vW.x-38.0)/9.0, 2.0)) * step(abs(vW.z), 1600.0);
          float yard = exp(-(pow(vW.x-180.0,2.0)+pow(vW.z+40.0,2.0))/ (220.0*220.0));
          vec3 g = texture2D(tGrass, uv).rgb;
          vec3 m = texture2D(tMud, uv*1.3).rgb;
          vec3 r = texture2D(tRubble, uv*1.1).rgb;
          vec3 b = texture2D(tBurnt, uv).rgb;
          vec3 k = texture2D(tRock, vec2(vW.x, vW.y)*0.035 + vW.zy*0.02).rgb;
          vec3 col = g;
          col = mix(col, m, clamp(river*0.85 + road*0.7, 0.0, 1.0));
          col = mix(col, r, yard*0.8);
          col = mix(col, k, smoothstep(0.18, 0.48, slope));
          float sc = 0.0;
          for (int i=0;i<12;i++) {
            float d = distance(vW.xz, uCraters[i].xy);
            sc = max(sc, uCraters[i].z * (1.0 - smoothstep(uCraters[i].w*0.35, uCraters[i].w, d)));
          }
          col = mix(col, b*0.55, sc);
          diffuseColor.rgb *= col;
        `);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed,1.0)).xyz;');
      this.shader = s;
    };
    mat.customProgramCacheKey = () => 'ot-terrain';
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
    const g = new THREE.PlaneGeometry(MAP.size, 220, 1, 1);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshStandardMaterial({ color: 0x2a4a58, roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.86 });
    const w = new THREE.Mesh(g, m);
    w.position.y = -6.2;
    w.receiveShadow = true;
    this.group.add(w);
    this.water = w;
  }
}
