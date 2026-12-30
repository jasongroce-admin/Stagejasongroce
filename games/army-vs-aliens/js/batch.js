// Drawing whole armies cheaply. Every kind of unit and building becomes a few shapes that the graphics card repeats,
// so fifty tanks cost the same number of draws as one.
import * as THREE from 'three';
import { softlit } from '../tbg/light.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { strip } from '../tbg/vehicles.js';
import { kindOf, bake, weld, SHADE } from '../tbg/slim.js';
import { HIDEMAT, SHADED } from './hide.js';
import { SWAY, softU } from '../tbg/sway.js';

const M4 = THREE.Matrix4, V3 = THREE.Vector3, V4 = THREE.Vector4, IBA = THREE.InstancedBufferAttribute;
const fill = (n, v) => { const k = v.length, a = new Float32Array(n * k); for (let i = 0; i < n; i++) a.set(v, i * k); return new THREE.BufferAttribute(a, k); };

// ---------- shader pieces ----------
const HEAD = 'attribute vec4 aI;varying float vTint;\n';
// wheels turn on their own axle and track links step to the next link's place
const ROLL_HEAD = 'attribute vec4 aW;attribute vec3 aP1;\n', ROLL_N = `#include <beginnormal_vertex>
 if(aW.w>.5&&aW.w<1.5){float q=-aI.y/aW.z,c=cos(q),s=sin(q);objectNormal.xy=mat2(c,s,-s,c)*objectNormal.xy;}
 if(aW.w<-.5&&aW.w>-1.5&&uSoft>.5){float k=clothSide()*aW.z*(flagAt(aW.x+.08).z-flagAt(aW.x-.08).z)/.24;objectNormal=normalize(objectNormal-cross(vec3(0.,1.,0.),aP1)*k*dot(objectNormal,aP1));}`,
  ROLL_P = `vec3 transformed=position;vTint=aI.x;
 if(aW.w>1.5)transformed=mix(position,aP1,fract(aI.y/aW.z));else if(aW.w>.5){float q=-aI.y/aW.z,c=cos(q),s=sin(q);transformed.xy=mat2(c,s,-s,c)*(position.xy-aW.xy)+aW.xy;}
 if(aW.w<-.5&&uSoft>.5){vec3 at=instanceMatrix[3].xyz;mat3 im=mat3(instanceMatrix);vec3 hit=puffAt(at.xz)*im/max(length(im[0]),.001);
  if(aW.w>-1.5){vec3 c=flagAt(aW.x);transformed+=aP1*(c.z*clothSide()*aW.z+dot(hit,aP1)*aW.x*.5);transformed.y+=c.y*aW.z*.6;}
  else transformed.y+=aW.x*aW.z*(gust(at.xz+position.xz*4.).x-.18+length(hit)*.35);}`;
// flags do not all wave to the same side at once
const SIDE='float clothSide(){float s=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.21);return s>.5?.7+.5*s:-.9-.4*s;}\n';
// poses stored in a picture: one pixel per corner per frame
const VAT_HEAD = 'attribute vec4 aF;uniform highp sampler2D tV,tVn;uniform float uVN;vec4 vat(sampler2D t,float f){int i=gl_VertexID+int(f+.5)*int(uVN);return texelFetch(t,ivec2(i%2048,i/2048),0);}\n',
  VAT_N = 'vec3 objectNormal=normalize(mix(vat(tVn,aF.x).xyz,vat(tVn,aF.y).xyz,aF.z));', VAT_P = 'vec3 transformed=mix(vat(tV,aF.x).xyz,vat(tV,aF.y).xyz,aF.z);', VAT = { id: 'vat', head: VAT_HEAD, n: VAT_N, p: VAT_P }; // soldiers with bones bring their own (js/men.js)

const twins = new WeakMap();
// A copy of a material for repeated shapes, with a brightness per copy (wrecks go dark) and the moving parts above.
function tuned(m, mode, vat, code = VAT) {
  let set = twins.get(m); if (!set) twins.set(m, set = {}); if (!vat && set[mode]) return set[mode];
  const q = m.clone(); q.userData = { ...m.userData }; q.defines = { ...m.defines }; const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  q.onBeforeCompile = (s, r) => { base.call(m, s, r); let v = s.vertexShader;
    if (mode === 'roll') v = SWAY + ROLL_HEAD + SIDE + v.replace('#include <beginnormal_vertex>', ROLL_N).replace('#include <begin_vertex>', ROLL_P);
    else if (mode === 'vat') { Object.assign(s.uniforms, vat); v = code.head + v.replace('#include <beginnormal_vertex>', code.n).replace('#include <begin_vertex>', code.p + 'vTint=aI.x;'); }
    else v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint=aI.x;');
    if (mode === 'roll') Object.assign(s.uniforms, softU); s.vertexShader = HEAD + v;
    s.fragmentShader = 'varying float vTint;\n' + s.fragmentShader.replace('#include <lights_physical_fragment>', 'diffuseColor.rgb*=vTint;totalEmissiveRadiance*=vTint*vTint;\n#include <lights_physical_fragment>').replace('#include <opaque_fragment>', m.isMeshBasicMaterial ? 'outgoingLight*=vTint*vTint;\n#include <opaque_fragment>' : '#include <opaque_fragment>'); };
  q.customProgramCacheKey = () => key + mode + m.type; if (!vat) set[mode] = q; return q;
}
function depthMat(vat, code = VAT) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { Object.assign(s.uniforms, vat); s.vertexShader = code.head + s.vertexShader.replace('#include <begin_vertex>', code.dark || code.p); }; m.customProgramCacheKey = () => code.id + 'depth'; return m; }

// ---------- shapes ----------
// Leave out loose bits smaller than `min` metres: bolts and handles that no one can see from further off.
export function thin(g, min) { const p = g.attributes.position.array, n = p.length / 3, id = new Map(), at = new Int32Array(n), par = []; const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  for (let i = 0; i < n; i++) { const k = Math.round(p[i * 3] * 500) + ',' + Math.round(p[i * 3 + 1] * 500) + ',' + Math.round(p[i * 3 + 2] * 500); let q = id.get(k); if (q === undefined) { q = par.length; par.push(q); id.set(k, q); } at[i] = q; }
  for (let i = 0; i < n; i += 3) { const a = find(at[i]); par[find(at[i + 1])] = a; par[find(at[i + 2])] = a; }
  const bx = new Map(); for (let i = 0; i < n; i++) { const r = find(at[i]); let b = bx.get(r); if (!b) bx.set(r, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let k = 0; k < 3; k++) { const v = p[i * 3 + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; } }
  const keep = []; for (let i = 0; i < n; i += 3) { const b = bx.get(find(at[i])); if (Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) >= min) keep.push(i); } if (keep.length * 3 === n) return g;
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) { const A = g.attributes[k], s = A.itemSize, a = new Float32Array(keep.length * 3 * s); keep.forEach((i, j) => a.set(A.array.subarray(i * s, (i + 3) * s), j * 3 * s)); o.setAttribute(k, new THREE.BufferAttribute(a, s)); } return o; }
// A plainer copy for troops seen from afar and for shadows. Corners that share a small box of space become one corner, and triangles that shrink to nothing are left out.
// A creature keeps all its stored poses: only its list of triangles gets shorter. `size` is the box in the model's own units.
export function coarse(g, size, plain) { const at = g.attributes, p = at.position.array, N = at.normal.array, W = at.aW?.array, Q = at.aP1?.array, C = at.color?.array, n = p.length / 3, id = new Map(), to = new Uint32Array(n), q = (v, s) => Math.round(v / s);
  for (let i = 0; i < n; i++) { const j = i * 3; let k = q(p[j], size) + ',' + q(p[j + 1], size) + ',' + q(p[j + 2], size); if (!plain) k += '|' + q(N[j], 0.9) + q(N[j + 1], 0.9) + q(N[j + 2], 0.9); if (!plain && C) { const c = at.color.itemSize; k += '|' + q(C[i * c], 0.2) + q(C[i * c + 1], 0.2) + q(C[i * c + 2], 0.2); }
    if (W) { const w = i * 4; k += '|' + W[w + 3] + ',' + q(W[w], 0.02) + ',' + q(W[w + 1], 0.02); if (W[w + 3] > 1.5) k += '|' + q(Q[j], size) + ',' + q(Q[j + 1], size) + ',' + q(Q[j + 2], size); } const o = id.get(k); if (o === undefined) { id.set(k, i); to[i] = i; } else to[i] = o; }
  const ix = g.index?.array, T = ix ? ix.length : n, keep = [], had = new Set(), same = (a, b) => p[a * 3] === p[b * 3] && p[a * 3 + 1] === p[b * 3 + 1] && p[a * 3 + 2] === p[b * 3 + 2];
  for (let t = 0; t < T; t += 3) { const [a, b, c] = ix ? [ix[t], ix[t + 1], ix[t + 2]] : [t, t + 1, t + 2], x = to[a], y = to[b], z = to[c]; if (x === y || y === z || z === x || same(x, y) || same(y, z) || same(z, x)) continue; const m = Math.min(x, y, z), k = m === x ? x + ',' + y + ',' + z : m === y ? y + ',' + z + ',' + x : z + ',' + x + ',' + y; if (had.has(k)) continue; had.add(k); keep.push(ix ? x : a, ix ? y : b, ix ? z : c); }
  if (ix) { const o = new THREE.BufferGeometry(); for (const k in at) o.setAttribute(k, at[k]); o.setIndex(new THREE.BufferAttribute(new ix.constructor(keep), 1)); return o; }
  const o = new THREE.BufferGeometry(); for (const k in at) { const A = at[k], c = A.itemSize, a = new A.array.constructor(keep.length * c), moved = k === 'position' || k === 'aP1'; keep.forEach((i, j) => { const from = moved ? to[i] : i; for (let e = 0; e < c; e++) a[j * c + e] = A.array[from * c + e]; }); o.setAttribute(k, new THREE.BufferAttribute(a, c, A.normalized)); } return o; }
// The plainer copies of a model, one at a time, so that a battle never waits for them.
export function* levels(model) { const s = model.scale; for (const p of model.parts) if (model.vat) { if (!p.mid) { p.mid = coarse(p.g, 0.045 / s); yield; } if (!p.low) { p.low = coarse(p.g, 0.085 / s); yield; } if (!p.shade) { p.shade = coarse(p.g, 0.11 / s, 1); yield; } }
  else if (!p.low) { p.far = thin(p.g, model.fine ?? 0.16); p.low = coarse(p.far, 0.1 / s); yield; } }
const only = g => { const q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position); return q; };
const IDW = [0, 0, 1, 0];

// Flags, nets and the wind sock: how free each corner is, and for a flag the way its cloth faces.
function cloth(g, f) { const n = g.attributes.position.count, p = g.attributes.position, W = g.attributes.aW, Q = g.attributes.aP1; if (f.U.length !== n) return; let a = 0, b = 0; for (let i = 0; i < n; i++) { if (f.U[i] < f.U[a]) a = i; if (f.U[i] > f.U[b]) b = i; }
  const t = new V3(p.getX(b) - p.getX(a), 0, p.getZ(b) - p.getZ(a)).normalize(), N = t.clone().cross(new V3(0, 1, 0)); for (let i = 0; i < n; i++) { W.setXYZW(i, f.U[i], 0, f.amp, f.kind === 'net' ? -2 : -1); Q.setXYZ(i, N.x, 0, N.z); } }
// A machine or building: rigid sections (hull, turret, barrel) fused by material.
export function rigid(v, scale = 1) { const root = v.g || v, nodes = [root], rest = [new M4()]; root.updateMatrixWorld(true); const inv = new M4().copy(root.matrixWorld).invert();
  if (v.turret) { nodes.push(v.turret, v.barrel); rest.push(new M4().multiplyMatrices(inv, v.turret.matrixWorld), new M4().copy(v.turret.matrixWorld).invert().multiply(v.barrel.matrixWorld)); }
  const wheels = new Map(); for (const w of v.wh || []) wheels.set(w.im, w); const sets = new Map(), m = new M4(), q = new M4();
  root.traverse(o => { if (!o.isMesh) return; let k = 0; for (let p = o; p && p !== root; p = p.parent) { const i = nodes.indexOf(p); if (i > 0) { k = i; break; } } const to = new M4().copy(nodes[k].matrixWorld).invert().multiply(o.matrixWorld), km = kindOf(o.material), id = k + km.uuid;
    const S = sets.get(id) || sets.set(id, { k, m: km, L: [] }).get(id);
    const put = (mat, W, next) => { const g = bake(new THREE.Mesh(o.geometry, o.material), km).applyMatrix4(mat), n = g.attributes.position.count; g.setAttribute('aW', fill(n, W)); if (next) { const h = new THREE.BufferGeometry(); h.setAttribute('position', strip(o.geometry).attributes.position.clone()); h.applyMatrix4(next); g.setAttribute('aP1', h.attributes.position); } else g.setAttribute('aP1', fill(n, [0, 0, 0])); S.L.push(g); };
    if (o === v.trk) { const n = v.links; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); const z = Math.floor(i / n), j = z * n + (i + 1) % n; o.getMatrixAt(j, q); put(new M4().multiplyMatrices(to, m), [0, 0, v.len / n, 2], new M4().multiplyMatrices(to, q)); } }
    else if (wheels.has(o)) { const w = wheels.get(o), P = new V3(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); const t = new M4().multiplyMatrices(to, m); P.setFromMatrixPosition(t); put(t, [P.x, P.y, w.r, 1]); } }
    else { put(to, IDW); const f = o.material.userData.soft; if (f) cloth(S.L.at(-1), f); } });
  const parts = [...sets.values()].map(({ k, m, L }) => ({ node: k, mat: m, g: weld(L) })); return { kind: 'rigid', scale: scale * (v.g ? v.g.scale.x : 1), rest, parts, mode: 'roll', muzzle: v.muzzle !== undefined ? v.muzzle : null }; }

// A creature or soldier: `frames` are the same shape in different poses.
export function posed(frames, mat, scale = 1) { const g0 = frames[0], P = g0.attributes.position.array, N0 = g0.attributes.normal.array, extra = Object.keys(g0.attributes).filter(k => k !== 'position' && k !== 'normal'), n = P.length / 3, id = new Map(), ix = new Uint32Array(n), rep = [];
  for (let i = 0; i < n; i++) { let k = ''; for (let j = 0; j < 3; j++) k += Math.round(P[i * 3 + j] * 2000) + ',' + Math.round(N0[i * 3 + j] * 12) + ','; for (const e of extra) { const A = g0.attributes[e]; for (let j = 0; j < A.itemSize; j++) k += Math.round(A.array[i * A.itemSize + j] * 200) + ','; } let q = id.get(k); if (q === undefined) { q = rep.length; rep.push(i); id.set(k, q); } ix[i] = q; }
  const N = rep.length, g = new THREE.BufferGeometry(), F = frames.length; for (const e of ['position', 'normal', ...extra]) { const A = g0.attributes[e], s = A.itemSize, a = new Float32Array(N * s); rep.forEach((i, j) => { for (let c = 0; c < s; c++) a[j * s + c] = A.array[i * s + c]; }); g.setAttribute(e, new THREE.BufferAttribute(a, s)); } g.setIndex(new THREE.BufferAttribute(N < 65536 ? new Uint16Array(ix) : ix, 1));
  const H = Math.ceil(N * F / 2048), hp = new Uint16Array(2048 * H * 4), hn = new Int8Array(2048 * H * 4), half = THREE.DataUtils.toHalfFloat;
  frames.forEach((f, fi) => { const p = f.attributes.position.array, q = f.attributes.normal.array; for (let j = 0; j < N; j++) { const i = rep[j] * 3, o = (fi * N + j) * 4; hp[o] = half(p[i]); hp[o + 1] = half(p[i + 1]); hp[o + 2] = half(p[i + 2]); hn[o] = q[i] * 127; hn[o + 1] = q[i + 1] * 127; hn[o + 2] = q[i + 2] * 127; } });
  const T = (d, type, fmt) => { const t = new THREE.DataTexture(d, 2048, H, THREE.RGBAFormat, type); if (fmt) t.internalFormat = fmt; t.needsUpdate = true; return t; };
  const vat = { tV: { value: T(hp, THREE.HalfFloatType) }, tVn: { value: T(hn, THREE.ByteType, 'RGBA8_SNORM') }, uVN: { value: N } };
  return { kind: 'posed', scale, rest: [new M4()], mode: 'vat', vat, parts: [{ node: 0, mat, g }], verts: N, frames: F }; }
// fn(S, phase, attack) makes the creature in one pose: `walk` poses of a stride, then `hit` poses of an attack.
// The same, one pose at a time, so that a new shape can be made during a battle without a pause.
export function* creatureSteps(fn, S, scale = 1, walk = 12, hit = 5) { const fr = []; for (let i = 0; i < walk + hit; i++) { SHADED.on = !i; fr.push(fn(S, i < walk ? i / walk * Math.PI * 2 : 0, i < walk ? 0 : (i - walk + 1) / hit).children[0].geometry); SHADED.on = true; yield; } const p = posed(fr, HIDEMAT, scale); p.walk = walk; p.hit = hit; yield; yield* levels(p); return p; }
export function creature(fn, S, scale = 1, walk = 12, hit = 5) { const fr = [], F = (ph, at) => { SHADED.on = !fr.length; fr.push(fn(S, ph, at).children[0].geometry); }; for (let i = 0; i < walk; i++) F(i / walk * Math.PI * 2, 0); for (let i = 1; i <= hit; i++) F(0, i / hit); SHADED.on = true;
  const p = posed(fr, HIDEMAT, scale); p.walk = walk; p.hit = hit; return p; }

// ---------- the pool: every copy of one model on the field ----------
const A = new M4(), B = new M4(), R = new M4();
export class Pool {
  constructor(scene, model, cap = 16) { for (const _ of levels(model)); this.model = model; this.scene = scene; this.n = 0; this.cap = cap; this.meshes = []; const K = model.rest.length; this.mat = Array.from({ length: K }, () => new IBA(new Float32Array(cap * 16), 16)); this.aI = new IBA(new Float32Array(cap * 4), 4); this.aF = model.vat ? new IBA(new Float32Array(cap * 4), 4) : null;
    const add = (g, m, node, layer) => { const o = new THREE.InstancedMesh(g, m, 1); o.instanceMatrix = this.mat[node]; o.frustumCulled = false; o.node = node; o.matrixAutoUpdate = false; if (layer) { o.castShadow = true; o.layers.set(SHADE); } else o.receiveShadow = true; this.scene.add(o); this.meshes.push(o); return o; };
    const attr = g => { g.setAttribute('aI', this.aI); if (this.aF) g.setAttribute('aF', this.aF); return g; };
    if (model.vat) { const p = model.parts[0], o = add(attr(p.g.clone()), tuned(p.mat, 'vat', model.vat, model.code), 0); o.lod = [o.geometry, attr(p.mid.clone()), attr(p.low.clone())];
      const d = add(attr(p.shade.clone()), SHADOW, 0, 1); d.customDepthMaterial = depthMat(model.vat, model.code); }
    else { const dark = Array.from({ length: K }, () => []); for (const p of model.parts) { const o = add(attr(p.g.clone()), tuned(p.mat, 'roll'), p.node); o.lod = [o.geometry, attr(p.far.clone()), attr(p.low.clone())]; if (!p.mat.isMeshBasicMaterial) dark[p.node].push(only(p.low)); }
      model.dark ||= dark.map(l => l.length ? thin(mergeGeometries(l), 0.45) : null); model.dark.forEach((g, k) => { if (g && g.attributes.position.count) add(g.clone(), SHADOW, k, 1); }); } }
  grow() { this.cap *= 2; const up = a => { const b = new IBA(new Float32Array(this.cap * a.itemSize), a.itemSize); b.array.set(a.array); return b; }; this.mat = this.mat.map(up); this.aI = up(this.aI); if (this.aF) this.aF = up(this.aF);
    for (const o of this.meshes) { o.instanceMatrix = this.mat[o.node]; for (const g of o.lod || [o.geometry]) if (g.attributes.aI) { g.setAttribute('aI', this.aI); if (this.aF) g.setAttribute('aF', this.aF); } } }
  /** How many triangles its copies on screen would take at the middle level of detail. */
  weight() { let t = 0; for (const o of this.meshes) if (o.lod) { const g = o.lod[1]; t += (g.index || g.attributes.position).count / 3; } return t * this.n; }
  begin() { this.n = 0; }
  // root: where it stands. turn: turret angle. kick: how far the gun has jumped back. f0, f1, k: the two poses to blend.
  add(root, tint = 1, roll = 0, turn = 0, kick = 0, f0 = 0, f1 = 0, k = 0, lift = 0) { if (this.n >= this.cap) this.grow(); const i = this.n++, rest = this.model.rest; root.toArray(this.mat[0].array, i * 16); this.aI.array[i * 4] = tint; this.aI.array[i * 4 + 1] = roll;
    if (rest.length > 1) { A.multiplyMatrices(root, rest[1]).multiply(R.makeRotationY(turn)); A.toArray(this.mat[1].array, i * 16); B.multiplyMatrices(A, rest[2]); if (lift) B.multiply(R.makeRotationZ(lift)); if (kick) B.multiply(R.makeTranslation(-kick, 0, 0)); B.toArray(this.mat[2].array, i * 16); }
    if (this.aF) { const a = this.aF.array; a[i * 4] = f0; a[i * 4 + 1] = f1; a[i * 4 + 2] = k; } return i; }
  end(detail) { const n = this.n, f = a => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }; for (const o of this.meshes) { o.visible = n > 0; o.count = n; if (o.lod) o.geometry = o.lod[detail]; } if (n) { this.mat.forEach(f); f(this.aI); if (this.aF) f(this.aF); } }
  free() { for (const o of this.meshes) { this.scene.remove(o); for (const g of o.lod || [o.geometry]) g.dispose(); o.dispose(); } this.meshes = []; }
}
const SHADOW = new THREE.MeshBasicMaterial();
