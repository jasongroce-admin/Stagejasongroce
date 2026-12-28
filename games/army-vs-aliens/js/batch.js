// Drawing whole armies cheaply. Every kind of unit and building becomes a few shapes that the graphics card repeats,
// so fifty tanks cost the same number of draws as one.
import * as THREE from 'three';
import { softlit } from '../tbg/light.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { strip } from '../tbg/vehicles.js';
import { kindOf, bake, weld, SHADE } from '../tbg/slim.js';
import { SKIN } from './aliens.js';

const M4 = THREE.Matrix4, V3 = THREE.Vector3, V4 = THREE.Vector4, IBA = THREE.InstancedBufferAttribute;
const fill = (n, v) => { const k = v.length, a = new Float32Array(n * k); for (let i = 0; i < n; i++) a.set(v, i * k); return new THREE.BufferAttribute(a, k); };

// ---------- shader pieces ----------
const HEAD = 'attribute vec4 aI;varying float vTint;\n';
// wheels turn on their own axle and track links step to the next link's place
const ROLL_HEAD = 'attribute vec4 aW;attribute vec3 aP1;\n', ROLL_N = `#include <beginnormal_vertex>
 if(aW.w>.5&&aW.w<1.5){float q=-aI.y/aW.z,c=cos(q),s=sin(q);objectNormal.xy=mat2(c,s,-s,c)*objectNormal.xy;}`,
  ROLL_P = `vec3 transformed=position;vTint=aI.x;
 if(aW.w>1.5)transformed=mix(position,aP1,fract(aI.y/aW.z));else if(aW.w>.5){float q=-aI.y/aW.z,c=cos(q),s=sin(q);transformed.xy=mat2(c,s,-s,c)*(position.xy-aW.xy)+aW.xy;}`;
// poses stored in a picture: one pixel per corner per frame
const VAT_HEAD = 'attribute vec4 aF;uniform highp sampler2D tV,tVn;uniform float uVN;vec4 vat(sampler2D t,float f){int i=gl_VertexID+int(f+.5)*int(uVN);return texelFetch(t,ivec2(i%2048,i/2048),0);}\n',
  VAT_N = 'vec3 objectNormal=normalize(mix(vat(tVn,aF.x).xyz,vat(tVn,aF.y).xyz,aF.z));', VAT_P = 'vec3 transformed=mix(vat(tV,aF.x).xyz,vat(tV,aF.y).xyz,aF.z);';

const twins = new WeakMap();
// A copy of a material for repeated shapes, with a brightness per copy (wrecks go dark) and the moving parts above.
function tuned(m, mode, vat) {
  let set = twins.get(m); if (!set) twins.set(m, set = {}); if (!vat && set[mode]) return set[mode];
  const q = m.clone(); q.userData = { ...m.userData }; q.defines = { ...m.defines }; const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  q.onBeforeCompile = (s, r) => { base.call(m, s, r); let v = s.vertexShader;
    if (mode === 'roll') v = ROLL_HEAD + v.replace('#include <beginnormal_vertex>', ROLL_N).replace('#include <begin_vertex>', ROLL_P);
    else if (mode === 'vat') { Object.assign(s.uniforms, vat); v = VAT_HEAD + v.replace('#include <beginnormal_vertex>', VAT_N).replace('#include <begin_vertex>', VAT_P + 'vTint=aI.x;'); }
    else v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint=aI.x;');
    s.vertexShader = HEAD + v;
    s.fragmentShader = 'varying float vTint;\n' + s.fragmentShader.replace('#include <lights_physical_fragment>', 'diffuseColor.rgb*=vTint;totalEmissiveRadiance*=vTint*vTint;\n#include <lights_physical_fragment>').replace('#include <opaque_fragment>', m.isMeshBasicMaterial ? 'outgoingLight*=vTint*vTint;\n#include <opaque_fragment>' : '#include <opaque_fragment>'); };
  q.customProgramCacheKey = () => key + mode + m.type; if (!vat) set[mode] = q; return q;
}
function depthMat(vat) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { Object.assign(s.uniforms, vat); s.vertexShader = VAT_HEAD + s.vertexShader.replace('#include <begin_vertex>', VAT_P); }; m.customProgramCacheKey = () => 'vatdepth'; return m; }

// All the skins of one creature in a single material: which skin a corner wears is stored with the corner.
const skinSets = new WeakMap();
function fusedSkin(mats) { const k0 = mats[0]; let m = skinSets.get(k0); if (m && m.userData.n >= mats.length) return m;
  const base = SKIN(), u = { sA: { value: [] }, sB: { value: [] }, sV: { value: [] }, sP: { value: [] }, sE: { value: [] } };
  for (let i = 0; i < 6; i++) { const q = mats[i] || mats[0], s = q.userData.skin; const C = (h, k = 1) => { const c = new THREE.Color(h).multiplyScalar(k); return new V3(c.r, c.g, c.b); };
    if (s) { u.sA.value.push(C(s.c1)); u.sB.value.push(C(s.c2)); u.sV.value.push(C(s.vein)); u.sP.value.push(new V4(s.rough, s.vk, s.em, s.k)); u.sE.value.push(new V3()); }
    else { u.sA.value.push(new V3()); u.sB.value.push(new V3()); u.sV.value.push(new V3()); u.sP.value.push(new V4(0.4, 0, 0, 1)); u.sE.value.push(new V3(q.color.r, q.color.g, q.color.b)); } }
  m = softlit(new THREE.MeshStandardMaterial({ metalness: 0.05 }), [0.9, 0.42, 0.26]); m.userData = { soft: 1, n: mats.length }; const f = base.onBeforeCompile;
  m.onBeforeCompile = s => { f(s); Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute float aM;uniform vec3 sA[6],sB[6],sV[6],sE[6];uniform vec4 sP[6];varying vec3 cA,cB,cV,cE;varying vec4 cP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{int k=int(aM+.5);cA=sA[k];cB=sB[k];cV=sV[k];cE=sE[k];cP=sP[k];}');
    s.fragmentShader = 'varying vec3 cA,cB,cV,cE;varying vec4 cP;\n#define uC2 cB\n#define uV cV\n#define uVk cP.y\n#define uEm cP.z\n#define uK cP.w\n' + s.fragmentShader.replace('uniform vec3 uC2,uV;uniform float uVk,uK,uEm;', '').replace('#include <map_fragment>', '').replace('vec3 q=vO*uK', 'diffuseColor.rgb=cA;vec3 q=vO*uK').replace('clamp(roughness+', 'clamp(cP.x+').replace('totalEmissiveRadiance+=uV*vK*uVk*2.2', 'totalEmissiveRadiance+=cE+uV*vK*uVk*2.2'); };
  m.customProgramCacheKey = () => 'fused'; skinSets.set(k0, m); return m; }

// ---------- shapes ----------
// Leave out loose bits smaller than `min` metres: bolts and handles that no one can see from further off.
export function thin(g, min) { const p = g.attributes.position.array, n = p.length / 3, id = new Map(), at = new Int32Array(n), par = []; const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  for (let i = 0; i < n; i++) { const k = Math.round(p[i * 3] * 500) + ',' + Math.round(p[i * 3 + 1] * 500) + ',' + Math.round(p[i * 3 + 2] * 500); let q = id.get(k); if (q === undefined) { q = par.length; par.push(q); id.set(k, q); } at[i] = q; }
  for (let i = 0; i < n; i += 3) { const a = find(at[i]); par[find(at[i + 1])] = a; par[find(at[i + 2])] = a; }
  const bx = new Map(); for (let i = 0; i < n; i++) { const r = find(at[i]); let b = bx.get(r); if (!b) bx.set(r, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let k = 0; k < 3; k++) { const v = p[i * 3 + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; } }
  const keep = []; for (let i = 0; i < n; i += 3) { const b = bx.get(find(at[i])); if (Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) >= min) keep.push(i); } if (keep.length * 3 === n) return g;
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) { const A = g.attributes[k], s = A.itemSize, a = new Float32Array(keep.length * 3 * s); keep.forEach((i, j) => a.set(A.array.subarray(i * s, (i + 3) * s), j * 3 * s)); o.setAttribute(k, new THREE.BufferAttribute(a, s)); } return o; }
const only = g => { const q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position); return q; };
const IDW = [0, 0, 1, 0];

// A machine or building: rigid sections (hull, turret, barrel) fused by material.
export function rigid(v, scale = 1) { const root = v.g || v, nodes = [root], rest = [new M4()]; root.updateMatrixWorld(true); const inv = new M4().copy(root.matrixWorld).invert();
  if (v.turret) { nodes.push(v.turret, v.barrel); rest.push(new M4().multiplyMatrices(inv, v.turret.matrixWorld), new M4().copy(v.turret.matrixWorld).invert().multiply(v.barrel.matrixWorld)); }
  const wheels = new Map(); for (const w of v.wh || []) wheels.set(w.im, w); const sets = new Map(), m = new M4(), q = new M4();
  root.traverse(o => { if (!o.isMesh) return; let k = 0; for (let p = o; p && p !== root; p = p.parent) { const i = nodes.indexOf(p); if (i > 0) { k = i; break; } } const to = new M4().copy(nodes[k].matrixWorld).invert().multiply(o.matrixWorld), km = kindOf(o.material), id = k + km.uuid;
    const S = sets.get(id) || sets.set(id, { k, m: km, L: [] }).get(id);
    const put = (mat, W, next) => { const g = bake(new THREE.Mesh(o.geometry, o.material), km).applyMatrix4(mat), n = g.attributes.position.count; g.setAttribute('aW', fill(n, W)); if (next) { const h = new THREE.BufferGeometry(); h.setAttribute('position', strip(o.geometry).attributes.position.clone()); h.applyMatrix4(next); g.setAttribute('aP1', h.attributes.position); } else g.setAttribute('aP1', fill(n, [0, 0, 0])); S.L.push(g); };
    if (o === v.trk) { const n = v.links; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); const z = Math.floor(i / n), j = z * n + (i + 1) % n; o.getMatrixAt(j, q); put(new M4().multiplyMatrices(to, m), [0, 0, v.len / n, 2], new M4().multiplyMatrices(to, q)); } }
    else if (wheels.has(o)) { const w = wheels.get(o), P = new V3(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); const t = new M4().multiplyMatrices(to, m); P.setFromMatrixPosition(t); put(t, [P.x, P.y, w.r, 1]); } }
    else put(to, IDW); });
  const parts = [...sets.values()].map(({ k, m, L }) => ({ node: k, mat: m, g: weld(L) })); return { kind: 'rigid', scale: scale * (v.g ? v.g.scale.x : 1), rest, parts, mode: 'roll', muzzle: v.muzzle !== undefined ? v.muzzle : null }; }

// A living building: one fused skin, nothing moves.
export function grown(b, S, scale = 1) { const mats = wear(S), { g } = skinOf(b, mats); g.setAttribute('aW', fill(g.attributes.position.count, IDW)); g.setAttribute('aP1', fill(g.attributes.position.count, [0, 0, 0])); return { kind: 'rigid', scale: scale * b.scale.x, rest: [new M4()], mode: 'roll', parts: [{ node: 0, mat: fusedSkin(mats), g }] }; }
const wear = S => [S.shell, S.flesh, S.bone, S.sac, S.eye];
function skinOf(b, mats) { const G = []; for (const o of b.children) { const i = Math.max(0, mats.indexOf(o.material)); const g = strip(o.geometry).clone(); for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.setAttribute('aM', fill(g.attributes.position.count, [i])); G.push(g); } return { g: mergeGeometries(G) }; }

// A creature or soldier: `frames` are the same shape in different poses.
export function posed(frames, mat, scale = 1) { const g0 = frames[0], P = g0.attributes.position.array, N0 = g0.attributes.normal.array, extra = Object.keys(g0.attributes).filter(k => k !== 'position' && k !== 'normal'), n = P.length / 3, id = new Map(), ix = new Uint32Array(n), rep = [];
  for (let i = 0; i < n; i++) { let k = ''; for (let j = 0; j < 3; j++) k += Math.round(P[i * 3 + j] * 2000) + ',' + Math.round(N0[i * 3 + j] * 12) + ','; for (const e of extra) { const A = g0.attributes[e]; for (let j = 0; j < A.itemSize; j++) k += Math.round(A.array[i * A.itemSize + j] * 200) + ','; } let q = id.get(k); if (q === undefined) { q = rep.length; rep.push(i); id.set(k, q); } ix[i] = q; }
  const N = rep.length, g = new THREE.BufferGeometry(), F = frames.length; for (const e of ['position', 'normal', ...extra]) { const A = g0.attributes[e], s = A.itemSize, a = new Float32Array(N * s); rep.forEach((i, j) => { for (let c = 0; c < s; c++) a[j * s + c] = A.array[i * s + c]; }); g.setAttribute(e, new THREE.BufferAttribute(a, s)); } g.setIndex(new THREE.BufferAttribute(N < 65536 ? new Uint16Array(ix) : ix, 1));
  const H = Math.ceil(N * F / 2048), hp = new Uint16Array(2048 * H * 4), hn = new Int8Array(2048 * H * 4), half = THREE.DataUtils.toHalfFloat;
  frames.forEach((f, fi) => { const p = f.attributes.position.array, q = f.attributes.normal.array; for (let j = 0; j < N; j++) { const i = rep[j] * 3, o = (fi * N + j) * 4; hp[o] = half(p[i]); hp[o + 1] = half(p[i + 1]); hp[o + 2] = half(p[i + 2]); hn[o] = q[i] * 127; hn[o + 1] = q[i + 1] * 127; hn[o + 2] = q[i + 2] * 127; } });
  const T = (d, type, fmt) => { const t = new THREE.DataTexture(d, 2048, H, THREE.RGBAFormat, type); if (fmt) t.internalFormat = fmt; t.needsUpdate = true; return t; };
  const vat = { tV: { value: T(hp, THREE.HalfFloatType) }, tVn: { value: T(hn, THREE.ByteType, 'RGBA8_SNORM') }, uVN: { value: N } };
  return { kind: 'posed', scale, rest: [new M4()], mode: 'vat', vat, parts: [{ node: 0, mat, g }], verts: N, frames: F }; }
export function creature(fn, S, scale = 1, walk = 12, hit = 5) { const mats = wear(S), fr = [], F = (ph, at) => fr.push(skinOf(fn(S, ph, at), mats).g); for (let i = 0; i < walk; i++) F(i / walk * Math.PI * 2, 0); for (let i = 1; i <= hit; i++) F(0, i / hit);
  const p = posed(fr, fusedSkin(mats), scale); p.walk = walk; p.hit = hit; return p; }

// ---------- the pool: every copy of one model on the field ----------
const A = new M4(), B = new M4(), R = new M4();
export class Pool {
  constructor(scene, model, cap = 16) { this.model = model; this.scene = scene; this.n = 0; this.cap = cap; this.meshes = []; const K = model.rest.length; this.mat = Array.from({ length: K }, () => new IBA(new Float32Array(cap * 16), 16)); this.aI = new IBA(new Float32Array(cap * 4), 4); this.aF = model.vat ? new IBA(new Float32Array(cap * 4), 4) : null;
    const add = (g, m, node, layer) => { const o = new THREE.InstancedMesh(g, m, 1); o.instanceMatrix = this.mat[node]; o.frustumCulled = false; o.node = node; o.matrixAutoUpdate = false; if (layer) { o.castShadow = true; o.layers.set(SHADE); } else o.receiveShadow = true; this.scene.add(o); this.meshes.push(o); return o; };
    const attr = g => { g.setAttribute('aI', this.aI); if (this.aF) g.setAttribute('aF', this.aF); return g; };
    if (model.vat) { const p = model.parts[0], o = add(attr(p.g.clone()), tuned(p.mat, 'vat', model.vat), 0); o.castShadow = true; o.customDepthMaterial = depthMat(model.vat); }
    else { const dark = Array.from({ length: K }, () => []); for (const p of model.parts) { p.far ||= thin(p.g, model.fine ?? 0.16); const o = add(attr(p.g.clone()), tuned(p.mat, 'roll'), p.node); o.lod = [o.geometry, attr(p.far.clone())]; if (!p.mat.isMeshBasicMaterial) dark[p.node].push(only(p.far)); }
      model.dark ||= dark.map(l => l.length ? thin(mergeGeometries(l), 0.45) : null); model.dark.forEach((g, k) => { if (g && g.attributes.position.count) add(g.clone(), SHADOW, k, 1); }); } }
  grow() { this.cap *= 2; const up = a => { const b = new IBA(new Float32Array(this.cap * a.itemSize), a.itemSize); b.array.set(a.array); return b; }; this.mat = this.mat.map(up); this.aI = up(this.aI); if (this.aF) this.aF = up(this.aF);
    for (const o of this.meshes) { o.instanceMatrix = this.mat[o.node]; for (const g of o.lod || [o.geometry]) if (g.attributes.aI) { g.setAttribute('aI', this.aI); if (this.aF) g.setAttribute('aF', this.aF); } } }
  begin() { this.n = 0; }
  // root: where it stands. turn: turret angle. kick: how far the gun has jumped back. f0, f1, k: the two poses to blend.
  add(root, tint = 1, roll = 0, turn = 0, kick = 0, f0 = 0, f1 = 0, k = 0, lift = 0) { if (this.n >= this.cap) this.grow(); const i = this.n++, rest = this.model.rest; root.toArray(this.mat[0].array, i * 16); this.aI.array[i * 4] = tint; this.aI.array[i * 4 + 1] = roll;
    if (rest.length > 1) { A.multiplyMatrices(root, rest[1]).multiply(R.makeRotationY(turn)); A.toArray(this.mat[1].array, i * 16); B.multiplyMatrices(A, rest[2]); if (lift) B.multiply(R.makeRotationZ(lift)); if (kick) B.multiply(R.makeTranslation(-kick, 0, 0)); B.toArray(this.mat[2].array, i * 16); }
    if (this.aF) { const a = this.aF.array; a[i * 4] = f0; a[i * 4 + 1] = f1; a[i * 4 + 2] = k; } return i; }
  end(near) { const n = this.n, f = a => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }; for (const o of this.meshes) { o.visible = n > 0; o.count = n; if (o.lod) o.geometry = o.lod[near ? 0 : 1]; } if (n) { this.mat.forEach(f); f(this.aI); if (this.aF) f(this.aF); } }
  free() { for (const o of this.meshes) { this.scene.remove(o); for (const g of o.lod || [o.geometry]) g.dispose(); o.dispose(); } this.meshes = []; }
}
const SHADOW = new THREE.MeshBasicMaterial();
