// Procedural models. Every part is coloured by vertex colour and merged, so a tank is two or three draw calls.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { TANKS } from './data.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const C = (hex) => new THREE.Color(hex);
export const shade = (hex, k) => { const c = C(hex); c.multiplyScalar(k); return c.getHex(); };
export const mix = (a, b, t) => C(a).lerp(C(b), t).getHex();

export class Kit {
  constructor() { this.parts = []; this.decals = []; }
  add(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    _e.set(rx, ry, rz); _q.setFromEuler(_e); _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
    g.applyMatrix4(_m);
    const n = g.attributes.position.count, c = C(col), arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.parts.push(g); geo.dispose?.();
    return this;
  }
  box(w, h, d, col, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz); }
  cyl(rt, rb, h, seg, col, x, y, z, rx, ry, rz, sx, sy, sz) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), col, x, y, z, rx, ry, rz, sx, sy, sz); }
  sph(r, col, x, y, z, sx = 1, sy = 1, sz = 1, ws = 12, hs = 8, ts = 0, tl = Math.PI) { return this.add(new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, ts, tl), col, x, y, z, 0, 0, 0, sx, sy, sz); }
  // A side profile (z,y points) extruded across the width (x).
  prof(pts, width, col, x = 0, y = 0, z = 0, holes) {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    if (holes) for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))));
    const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false, curveSegments: 6 });
    g.translate(0, 0, -width / 2); g.rotateY(Math.PI / 2);
    return this.add(g, col, x, y, z);
  }
  decal(slot, w, h, x, y, z, ry, rx = 0) { const g = new THREE.PlaneGeometry(w, h); const u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, (slot % 4 + u.getX(i)) / 4, 1 - (Math.floor(slot / 4) + 1 - u.getY(i)) / 4);
    _e.set(rx, ry, 0); _q.setFromEuler(_e); _m.compose(_v.set(x, y, z), _q, _s.set(1, 1, 1)); g.applyMatrix4(_m); this.decals.push(g); return this; }
  geo() { const g = mergeGeometries(this.parts, false); g.computeBoundingSphere(); this.parts.forEach(p => p.dispose()); this.parts = []; return g; }
  decalGeo() { if (!this.decals.length) return null; const g = mergeGeometries(this.decals.map(d => d.index ? d.toNonIndexed() : d)); this.decals = []; return g; }
}

const stad = (z0, z1, y0, y1, seg = 6) => { // stadium (rounded ends) loop in z,y
  const r = (y1 - y0) / 2, cy = (y0 + y1) / 2, pts = [];
  for (let i = 0; i <= seg; i++) { const a = -Math.PI / 2 + Math.PI * i / seg; pts.push([z1 - r + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  for (let i = 0; i <= seg; i++) { const a = Math.PI / 2 + Math.PI * i / seg; pts.push([z0 + r + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return pts;
};

// ---------- emblem atlas (4x4 slots of 128px) ----------
export const EMBLEM_SLOT = { star: 0, starbar: 1, redstar: 2, cross: 3, roundel: 4, tricolor: 5, hinomaru: 6, checker: 7, kmt: 8, hcross: 9, flash: 10, jpstar: 11, whiteband: 12, number: 13, none: 15 };
export function emblemAtlas() {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d');
  const at = (slot, fn) => { x.save(); x.translate((slot % 4) * 128 + 64, Math.floor(slot / 4) * 128 + 64); fn(); x.restore(); };
  const star = (r, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.38 : r; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.fill(); };
  const disc = (r, col) => { x.fillStyle = col; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
  at(0, () => { disc(54, '#f2efe4'); star(46, '#4b5320'); star(40, '#f2efe4'); });
  at(1, () => { x.fillStyle = '#f2efe4'; x.fillRect(-62, -12, 124, 24); disc(40, '#1c2a5a'); star(36, '#f2efe4'); });
  at(2, () => { star(56, '#f2efe4'); star(48, '#c41e1e'); });
  at(3, () => { x.fillStyle = '#f2efe4'; x.fillRect(-14, -52, 28, 104); x.fillRect(-52, -14, 104, 28); x.fillStyle = '#111'; x.fillRect(-8, -46, 16, 92); x.fillRect(-46, -8, 92, 16); });
  at(4, () => { disc(56, '#f0d040'); disc(48, '#1c3070'); disc(32, '#f2efe4'); disc(18, '#c0262e'); });
  at(5, () => { disc(56, '#0055a4'); disc(38, '#f2efe4'); disc(20, '#ef4135'); });
  at(6, () => { disc(56, '#f2efe4'); disc(44, '#bc002d'); });
  at(7, () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#f2efe4' : '#dc143c'; x.fillRect(-48 + i * 24, -48 + j * 24, 24, 24); } });
  at(8, () => { disc(56, '#1c2a6a'); star(50, '#f2efe4'); disc(24, '#1c2a6a'); disc(20, '#f2efe4'); });
  at(9, () => { x.fillStyle = '#111'; x.fillRect(-46, -46, 92, 92); x.fillStyle = '#f2efe4'; x.fillRect(-10, -40, 20, 80); x.fillRect(-40, -10, 80, 20); });
  at(10, () => { x.fillStyle = '#f2efe4'; x.fillRect(-60, -30, 40, 60); x.fillStyle = '#c0262e'; x.fillRect(-20, -30, 40, 60); x.fillStyle = '#f2efe4'; x.fillRect(20, -30, 40, 60); });
  at(11, () => { star(44, '#e0c040'); });
  at(12, () => { x.fillStyle = '#f2efe4'; x.fillRect(-62, -30, 124, 60); });
  at(13, () => { x.fillStyle = '#f2efe4'; x.font = 'bold 70px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(100 + Math.floor(Math.random() * 800)).slice(0, 3), 0, 4); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const DARK = 0x262420, STEEL = 0x3a3b38, RUBBER = 0x1d1c1b, WOOD = 0x6b4a2c, CANVAS = 0x857a58, GLASS = 0x5f7480;

// grime: darker and dustier towards the ground, with a little noise, so vehicles look used
export function weather(geo, top, dust = 0x6a5a40) { const p = geo.attributes.position, c = geo.attributes.color, d = C(dust), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.max(0, 1 - y / top), n = (Math.sin(p.getX(i) * 7.1 + p.getZ(i) * 3.3) * 0.5 + 0.5) * 0.08;
    t.setRGB(c.getX(i), c.getY(i), c.getZ(i)); t.lerp(d, k * 0.45 + n); t.multiplyScalar(1 - k * 0.15 - n * 0.6); c.setXYZ(i, t.r, t.g, t.b); } c.needsUpdate = true; return geo; }
// ---------- tanks ----------
export function tankModel(key, col, emblem) {
  const s = TANKS[key] || TANKS.sherman;
  const L = s.L, W = s.W, H = s.H, tw = W * 0.21, trackTop = Math.max(0.85, s.wr * 2 + 0.3), hull = new Kit(), tur = new Kit();
  const dk = shade(col, 0.72), lt = shade(col, 1.08), trk = 0x2b2924;
  // tracks: loop with a hole so the road wheels show through
  const tz0 = -L / 2 + 0.05, tz1 = L / 2 - (s.fullTrack ? 0 : 0.25);
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - tw / 2);
    if (s.fullTrack) hull.prof([[tz0, 0.05], [tz1 - 0.6, 0.05], [tz1, trackTop * 0.75], [tz1 - 0.2, trackTop], [tz0 + 0.3, trackTop], [tz0, trackTop * 0.6]], tw, trk, x, 0, 0);
    else hull.prof(stad(tz0, tz1, 0.03, trackTop), tw, trk, x, 0, 0, [stad(tz0 + 0.14, tz1 - 0.14, 0.15, trackTop - 0.12)]);
    // road wheels
    const n = s.n, span = (tz1 - tz0) - s.wr * 2 - 0.5, wy = s.wr + 0.1;
    for (let i = 0; i < n; i++) {
      const z = tz0 + 0.25 + s.wr + span * (n === 1 ? 0.5 : i / (n - 1));
      const off = s.wheels === 'interleaved' ? (i % 2 ? 0.1 : -0.1) : 0;
      hull.cyl(s.wr, s.wr, tw * 0.7, 14, shade(col, 0.6), x + off * sx, wy, z, 0, 0, Math.PI / 2);
      hull.cyl(s.wr * 0.45, s.wr * 0.45, tw * 0.74, 8, shade(col, 0.5), x + off * sx, wy, z, 0, 0, Math.PI / 2);
      if (s.wheels === 'vvss' && i % 2 === 0) hull.box(tw * 0.5, s.wr * 1.4, s.wr * 2.6, shade(col, 0.55), x - sx * tw * 0.1, wy + s.wr * 0.4, z + span / (n - 1) / 2);
    }
    // sprocket and idler
    hull.cyl(0.32, 0.32, tw * 0.8, 10, STEEL, x, trackTop - 0.42, tz1 - 0.4, 0, 0, Math.PI / 2);
    hull.cyl(0.28, 0.28, tw * 0.8, 10, STEEL, x, trackTop - 0.45, tz0 + 0.38, 0, 0, Math.PI / 2);
    if (s.wheels === 'small' || s.wheels === 'bogie') for (let i = 0; i < 3; i++) hull.cyl(0.08, 0.08, tw * 0.6, 6, STEEL, x, trackTop - 0.12, tz0 + 0.8 + i * (L - 1.6) / 2, 0, 0, Math.PI / 2);
    if (s.skirts) hull.box(0.05, trackTop * 0.55, L * 0.78, dk, sx * (W / 2 + 0.05), trackTop * 0.72, -0.1);
  }
  // lower hull between tracks
  hull.box(W - tw * 2 + 0.02, trackTop - 0.4, L * 0.92, dk, 0, (trackTop + 0.4) / 2, 0);
  // upper hull with a sloped glacis
  const gl = s.glacis, top = H, fz = L / 2;
  const upper = s.casemate
    ? [[-fz, trackTop], [-fz + 0.15, top], [fz - gl - 0.9, top], [fz - gl - 0.4, top + 0.55], [fz - gl * 0.2, top + 0.45], [fz, trackTop + 0.15], [fz - 0.3, trackTop]]
    : [[-fz, trackTop], [-fz, top - 0.1], [-fz + 0.25, top], [fz - gl - 0.1, top], [fz, trackTop + Math.max(0.12, (top - trackTop) * 0.25)], [fz - 0.15, trackTop]];
  hull.prof(upper, s.slopedSides ? W * 0.92 : W, col, 0, 0, 0);
  if (s.slopedSides) for (const sx of [-1, 1]) hull.box(0.08, (top - trackTop) * 1.05, L * 0.86, shade(col, 0.9), sx * (W * 0.46 - 0.05), (top + trackTop) / 2, -0.05, 0, 0, sx * 0.4);
  if (s.sponson) for (const sx of [-1, 1]) hull.box(0.25, 0.5, L * 0.7, shade(col, 0.92), sx * (W / 2 - 0.05), top - 0.32, -0.2, 0, 0, sx * 0.25);
  // engine deck, grilles, exhausts, stowage
  hull.box(W * 0.7, 0.06, L * 0.3, dk, 0, top + 0.02, -L * 0.3);
  for (let i = 0; i < 4; i++) hull.box(W * 0.6, 0.03, 0.06, DARK, 0, top + 0.06, -L * 0.2 - i * 0.18);
  hull.cyl(0.08, 0.08, 0.6, 8, 0x3d3329, W * 0.25, top - 0.2, -fz - 0.05, Math.PI / 2, 0, 0);
  hull.cyl(0.08, 0.08, 0.6, 8, 0x3d3329, -W * 0.25, top - 0.2, -fz - 0.05, Math.PI / 2, 0, 0);
  hull.box(0.5, 0.3, 0.8, mix(col, CANVAS, 0.5), W * 0.38, top + 0.15, -L * 0.36);
  hull.box(W * 0.8, 0.08, 0.08, STEEL, 0, top - 0.1, -fz + 0.1); // tow bar
  for (const sx of [-1, 1]) hull.cyl(0.08, 0.1, 0.12, 8, 0xd8d0a0, sx * W * 0.35, trackTop + 0.35, fz - 0.05, Math.PI / 2, 0, 0);
  if (gl > 0.3) for (let i = 0; i < 4; i++) hull.box(0.32, 0.05, 0.14, STEEL, -0.6 + i * 0.4, trackTop + (top - trackTop) * 0.55, fz - gl * 0.45, -0.9, 0, 0);
  hull.cyl(0.07, 0.07, 0.25, 8, DARK, W * 0.22, top - 0.05, fz - gl - 0.3); // driver periscope
  if (s.hullGun) hull.cyl(0.12, 0.12, 1.2, 10, DARK, -W * 0.25, trackTop + 0.4, fz + 0.2, Math.PI / 2, 0, 0);
  if (s.rail) for (const sx of [-1, 1]) hull.box(0.04, 0.04, L * 0.6, STEEL, sx * W * 0.45, top + 0.15, 0.1);
  // turret
  const tr = s.tr || 1, th = s.th || 0.7, gunY = th * 0.45, gunZ = tr * 1.05;
  if (s.turret === 'cast') { tur.sph(tr, col, 0, 0, 0, 1, th / tr * 1.1, 1.15, 16, 10, 0, Math.PI / 2); tur.cyl(tr * 1.02, tr * 1.08, 0.15, 16, dk, 0, 0.02, 0, 0, 0, 0, 1, 1, 1.12); }
  else if (s.turret === 'box') { tur.cyl(tr * 0.82, tr, th, 4, col, 0, th / 2, 0, 0, Math.PI / 4, 0, 1, 1, 1.35); }
  else if (s.turret === 'hex') { tur.cyl(tr * 0.85, tr, th, 6, col, 0, th / 2, 0.1, 0, 0, 0, 1, 1, 1.35); }
  else if (s.turret === 'tiger') { tur.cyl(tr, tr, th, 14, col, 0, th / 2, -0.1, 0, 0, 0, 1, 1, 1.25); tur.box(tr * 1.7, th, 0.4, col, 0, th / 2, tr * 1.05); }
  else if (s.turret === 'chiha') { tur.cyl(tr * 0.9, tr, th, 10, col, 0, th / 2, 0, 0, 0, 0, 1, 1, 1.2); tur.box(0.8, 0.3, 0.8, col, 0, th + 0.12, -0.1); }
  if (s.turret !== 'none') {
    tur.box(tr * 0.9, th * 0.7, 0.32, dk, 0, gunY, gunZ - 0.1); // mantlet
    tur.cyl(s.gr, s.gr * 1.15, s.gun, 10, STEEL, 0, gunY, gunZ + s.gun / 2, Math.PI / 2, 0, 0);
    if (s.muzzle) tur.box(s.gr * 3.6, s.gr * 2.6, s.gr * 4, STEEL, 0, gunY, gunZ + s.gun + s.gr);
    if (s.cupola) tur.cyl(0.3, 0.32, 0.28, 12, dk, -tr * 0.35, th + 0.12, -tr * 0.4);
    for (let i = 0; i < (s.hatch || 1); i++) tur.cyl(0.26, 0.26, 0.06, 12, lt, i ? tr * 0.38 : -tr * 0.35, th + (s.cupola && !i ? 0.28 : 0.05), -tr * 0.35);
    tur.box(0.6, 0.35, 0.5, mix(col, CANVAS, 0.4), 0, th * 0.4, -tr * 1.25); // turret bustle box
    tur.cyl(0.015, 0.015, 2.2, 3, DARK, tr * 0.6, th + 1.1, -tr * 0.6); // antenna
    if (s.mg50) { tur.cyl(0.035, 0.035, 1.1, 6, DARK, tr * 0.35, th + 0.35, -0.1, Math.PI / 2, 0, 0); tur.box(0.12, 0.2, 0.35, DARK, tr * 0.35, th + 0.25, -0.4); }
    tur.decal(EMBLEM_SLOT[emblem] ?? 15, 0.55, 0.55, tr * 1.0 + 0.01, th * 0.5, -0.1, Math.PI / 2);
    tur.decal(EMBLEM_SLOT[emblem] ?? 15, 0.55, 0.55, -tr * 1.0 - 0.01, th * 0.5, -0.1, -Math.PI / 2);
  } else {
    hull.cyl(s.gr, s.gr * 1.1, s.gun, 10, STEEL, 0, top + 0.25, fz + s.gun / 2 - gl * 0.5, Math.PI / 2, 0, 0);
    hull.box(0.6, 0.5, 0.3, dk, 0, top + 0.25, fz - gl * 0.4);
  }
  const ex = W / 2 + 0.03; if (emblem !== 'none') { hull.decal(EMBLEM_SLOT[emblem] ?? 15, 0.6, 0.6, ex, (top + trackTop) / 2, -L * 0.2, Math.PI / 2); hull.decal(EMBLEM_SLOT[emblem] ?? 15, 0.6, 0.6, -ex, (top + trackTop) / 2, -L * 0.2, -Math.PI / 2); }
  const turretY = s.turret === 'none' ? top : top - 0.02, turretZ = s.tz || 0;
  return { hull: weather(hull.geo(), top), hullDecal: hull.decalGeo(), turret: s.turret === 'none' ? null : weather(tur.geo(), th * 3), turretDecal: tur.decalGeo(), turretPos: [0, turretY, turretZ], gunLen: s.gun, gunY: turretY + gunY, gunZ: turretZ + gunZ + s.gun, radius: Math.max(L, W) * 0.55, height: top + th };
}

// ---------- wheeled and light vehicles ----------
function wheel(k, x, y, z, r, w) { k.cyl(r, r, w, 14, RUBBER, x, y, z, 0, 0, Math.PI / 2); k.cyl(r * 0.55, r * 0.55, w + 0.02, 10, 0x4a4a40, x, y, z, 0, 0, Math.PI / 2); }
export function lightModel(kind, col, emblem) {
  const k = new Kit(), t = new Kit(), dk = shade(col, 0.75); let turret = null, tp = [0, 0, 0], gunZ = 1, gunY = 1.4, radius = 2.2, height = 1.8;
  if (kind === 'jeep' || kind === 'kubel') {
    const L = kind === 'jeep' ? 3.35 : 3.75, W = kind === 'jeep' ? 1.57 : 1.6;
    for (const sx of [-1, 1]) for (const z of [L * 0.33, -L * 0.3]) wheel(k, sx * (W / 2 - 0.05), 0.38, z, 0.38, 0.22);
    if (kind === 'jeep') {
      k.box(W - 0.3, 0.5, L * 0.95, col, 0, 0.72, 0); k.box(W - 0.35, 0.28, 1.1, col, 0, 1.06, L * 0.3); // tub and hood
      for (const sx of [-1, 1]) k.box(0.35, 0.08, 0.9, dk, sx * (W / 2 - 0.12), 0.88, L * 0.33, 0.15 * sx, 0, 0); // fenders
      k.box(W - 0.35, 0.3, 0.06, dk, 0, 1.05, L * 0.47); for (let i = -3; i <= 3; i++) k.box(0.05, 0.25, 0.04, DARK, i * 0.12, 1.06, L * 0.48);
      k.box(W - 0.3, 0.45, 0.05, GLASS, 0, 1.45, L * 0.1, -0.15, 0, 0); k.box(W - 0.25, 0.06, 0.06, dk, 0, 1.68, L * 0.08);
      for (const sx of [-1, 1]) k.box(0.45, 0.4, 0.45, CANVAS, sx * 0.35, 1.05, -0.1);
      k.box(W - 0.4, 0.4, 0.5, CANVAS, 0, 1.05, -L * 0.33);
      wheel(k, 0, 0.95, -L / 2 - 0.12, 0.33, 0.2); k.cyl(0.04, 0.04, 0.9, 6, STEEL, 0, 1.4, -0.3); // spare + MG post
      k.cyl(0.03, 0.03, 1.0, 6, DARK, 0, 1.85, 0.1, Math.PI / 2, 0, 0); k.box(0.1, 0.18, 0.4, DARK, 0, 1.85, -0.3);
    } else {
      k.prof([[-L / 2, 0.55], [-L / 2, 1.0], [-L * 0.25, 1.15], [L * 0.25, 1.15], [L / 2, 0.85], [L / 2, 0.55]], W - 0.1, col, 0, 0, 0);
      k.box(W - 0.2, 0.4, 0.05, GLASS, 0, 1.4, L * 0.18, -0.25, 0, 0); for (const sx of [-1, 1]) k.box(0.45, 0.35, 0.5, DARK, sx * 0.35, 1.2, -0.2);
      k.box(W - 0.4, 0.22, 1.1, CANVAS, 0, 1.25, -L * 0.3); k.box(0.1, 0.1, 0.1, 0xd0c890, 0.5, 0.95, L / 2);
      k.cyl(0.03, 0.03, 0.9, 6, DARK, 0, 1.6, 0.2, Math.PI / 2, 0, 0);
    }
    if (emblem !== 'none') k.decal(EMBLEM_SLOT[emblem] ?? 15, 0.5, 0.5, 0, 1.22, L * 0.3 + 0.02, 0, -Math.PI / 2);
    gunZ = 0.8; gunY = 1.75; radius = 2.0; height = 1.8;
  } else if (kind === 'armoredcar' || kind === 'scoutcar') {
    const L = kind === 'scoutcar' ? 3.2 : 4.6, W = kind === 'scoutcar' ? 1.7 : 2.1;
    for (const sx of [-1, 1]) for (const z of [L * 0.32, -L * 0.3]) wheel(k, sx * (W / 2 - 0.05), 0.45, z, 0.45, 0.3);
    k.prof([[-L / 2, 0.5], [-L / 2, 1.3], [-L * 0.3, 1.55], [L * 0.2, 1.55], [L / 2, 1.0], [L / 2, 0.55]], W - 0.35, col, 0, 0, 0);
    for (const sx of [-1, 1]) k.box(0.12, 0.65, L * 0.85, shade(col, 0.9), sx * (W / 2 - 0.22), 1.15, 0, 0, 0, sx * 0.3);
    k.box(0.5, 0.06, 0.12, DARK, 0.3, 1.38, L * 0.32);
    if (kind === 'armoredcar') { t.cyl(0.55, 0.65, 0.5, 8, col, 0, 0.25, 0); t.cyl(0.05, 0.06, 1.3, 8, STEEL, 0, 0.3, 1.1, Math.PI / 2, 0, 0); turret = true; tp = [0, 1.55, -0.2]; gunZ = 1.7; gunY = 1.85; t.decal(EMBLEM_SLOT[emblem] ?? 15, 0.4, 0.4, 0.62, 0.25, 0, Math.PI / 2); }
    else { k.cyl(0.03, 0.03, 0.9, 6, DARK, 0, 1.75, 0.3, Math.PI / 2, 0, 0); gunZ = 0.9; gunY = 1.75; }
    if (emblem !== 'none') { k.decal(EMBLEM_SLOT[emblem] ?? 15, 0.5, 0.5, W / 2 - 0.12, 1.1, -0.3, Math.PI / 2); k.decal(EMBLEM_SLOT[emblem] ?? 15, 0.5, 0.5, -W / 2 + 0.12, 1.1, -0.3, -Math.PI / 2); }
    radius = L * 0.55; height = 2.1;
  } else if (kind === 'halftrack' || kind === 'carrier') {
    const L = kind === 'carrier' ? 3.7 : 6.2, W = kind === 'carrier' ? 2.1 : 2.2, trk = 0x2b2924;
    const tz0 = -L / 2, tz1 = kind === 'carrier' ? L / 2 : L * 0.1;
    for (const sx of [-1, 1]) {
      const x = sx * (W / 2 - 0.2);
      k.prof(stad(tz0, tz1, 0.02, 0.85), 0.32, trk, x, 0, 0, [stad(tz0 + 0.12, tz1 - 0.12, 0.13, 0.73)]);
      for (let i = 0; i < 4; i++) k.cyl(0.3, 0.3, 0.24, 12, shade(col, 0.6), x, 0.34, tz0 + 0.5 + i * (tz1 - tz0 - 1) / 3, 0, 0, Math.PI / 2);
      if (kind === 'halftrack') wheel(k, sx * (W / 2 - 0.15), 0.45, L * 0.36, 0.45, 0.28);
    }
    if (kind === 'halftrack') {
      k.prof([[-L / 2, 0.75], [-L / 2, 1.9], [L * 0.05, 1.9], [L * 0.15, 1.6], [L * 0.45, 1.25], [L / 2, 0.9], [L / 2 - 0.2, 0.6], [L * 0.2, 0.6]], W - 0.1, col, 0, 0, 0);
      k.box(W - 0.4, 0.05, L * 0.5, DARK, 0, 1.88, -L * 0.2); for (const sx of [-1, 1]) k.box(0.4, 0.06, 0.9, dk, sx * (W / 2 - 0.15), 1.0, L * 0.36, 0.2 * sx, 0, 0);
      k.box(W * 0.8, 0.35, 0.06, dk, 0, 1.0, L / 2 - 0.05); k.cyl(0.04, 0.04, 1.2, 6, DARK, 0, 2.3, L * 0.02, Math.PI / 2, 0, 0); k.box(0.12, 0.2, 0.4, DARK, 0, 2.3, -L * 0.07);
      gunZ = L * 0.1; gunY = 2.3;
    } else { k.prof([[-L / 2, 0.6], [-L / 2, 1.25], [L * 0.3, 1.25], [L / 2, 0.95], [L / 2, 0.6]], W - 0.3, col, 0, 0, 0); k.box(W - 0.6, 0.06, L * 0.6, DARK, 0, 1.24, -0.2); k.cyl(0.04, 0.04, 0.9, 6, DARK, 0.3, 1.45, L * 0.38, Math.PI / 2, 0, 0); gunZ = L * 0.5; gunY = 1.45; }
    if (emblem !== 'none') { k.decal(EMBLEM_SLOT[emblem] ?? 15, 0.55, 0.55, W / 2 - 0.03, 1.3, -L * 0.2, Math.PI / 2); k.decal(EMBLEM_SLOT[emblem] ?? 15, 0.55, 0.55, -W / 2 + 0.03, 1.3, -L * 0.2, -Math.PI / 2); }
    radius = L * 0.55; height = 2.1;
  } else if (kind === 'dozer') { const trk = 0x2b2924, L = 4.2, W = 2.6;
    for (const sx of [-1, 1]) { const x = sx * (W / 2 - 0.3); k.prof(stad(-L / 2, L / 2, 0.02, 1.0), 0.5, trk, x, 0, 0, [stad(-L / 2 + 0.13, L / 2 - 0.13, 0.15, 0.87)]); for (let i = 0; i < 4; i++) k.cyl(0.28, 0.28, 0.4, 10, shade(col, 0.6), x, 0.4, -L / 2 + 0.6 + i * 0.95, 0, 0, Math.PI / 2); }
    k.box(1.5, 1.1, L * 0.62, col, 0, 1.4, 0.5); for (let i = 0; i < 5; i++) k.box(1.3, 0.04, 0.1, DARK, 0, 1.97, 1.5 - i * 0.25); k.cyl(0.07, 0.08, 1.0, 8, 0x3d3329, 0.45, 2.4, 1.2);
    k.box(1.6, 0.25, 1.4, shade(col, 0.85), 0, 0.95, -1.3); for (const [a, b] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, -1.9], [0.7, -1.9]]) k.box(0.08, 1.5, 0.08, DARK, a, 1.8, b); k.box(1.6, 0.08, 1.4, shade(col, 0.8), 0, 2.55, -1.3); k.box(0.5, 0.6, 0.5, 0x5a5a48, 0, 1.4, -1.3);
    const blade = new THREE.CylinderGeometry(1.1, 1.1, W + 0.6, 12, 1, true, -0.9, 1.8); k.add(blade, shade(col, 0.8), 0, 0.85, L / 2 + 0.35, 0, Math.PI / 2, Math.PI / 2, 1, 1, 0.45); for (const sx of [-1, 1]) k.box(0.12, 0.15, 1.6, DARK, sx * 1.15, 0.65, L / 2 - 0.4, 0.2, 0, 0); k.box(W + 0.5, 0.08, 0.08, 0x9a9a90, 0, 0.12, L / 2 + 0.7);
    gunZ = 1; gunY = 2; radius = 2.6; height = 2.6;
  } else if (kind === 'arty') {
    for (const sx of [-1, 1]) { wheel(k, sx * 0.9, 0.55, 0, 0.55, 0.2); k.box(0.12, 0.12, 3.0, dk, sx * 0.4, 0.4, -1.6, 0.12, sx * 0.25, 0); }
    k.box(1.7, 0.9, 0.06, col, 0, 1.05, 0.25, -0.15, 0, 0); k.box(0.5, 0.4, 1.0, dk, 0, 0.95, 0);
    k.cyl(0.09, 0.11, 3.2, 10, STEEL, 0, 1.25, 1.2, Math.PI / 2 - 0.25, 0, 0); k.cyl(0.16, 0.16, 1.0, 10, dk, 0, 1.1, 0.3, Math.PI / 2 - 0.25, 0, 0);
    radius = 2.2; height = 1.8; gunZ = 2.8; gunY = 1.7;
  }
  return { hull: weather(k.geo(), 1.6), hullDecal: k.decalGeo(), turret: turret ? t.geo() : null, turretDecal: turret ? t.decalGeo() : null, turretPos: tp, gunZ, gunY, radius, height };
}

// ---------- planes ----------
const PLANES = {
  mustang:   { len: 9.8, span: 11.3, r: 0.62, radial: false, wing: 'low', scoop: true, tip: 'square' },
  spitfire:  { len: 9.1, span: 11.2, r: 0.58, radial: false, wing: 'low', ellipse: true },
  yak:       { len: 8.5, span: 9.2, r: 0.58, radial: false, wing: 'low' },
  dewoitine: { len: 8.8, span: 10.2, r: 0.6, radial: false, wing: 'low' },
  gull:      { len: 7.5, span: 10.7, r: 0.6, radial: true, wing: 'gull' },
  i16:       { len: 6.1, span: 9.0, r: 0.78, radial: true, wing: 'low' },
  bf109:     { len: 9.0, span: 9.9, r: 0.56, radial: false, wing: 'low', tip: 'square' },
  macchi:    { len: 8.9, span: 10.6, r: 0.6, radial: false, wing: 'low' },
  zero:      { len: 9.1, span: 12.0, r: 0.68, radial: true, wing: 'low', ellipse: true },
};
export function planeModel(spec, col, emblem) {
  const p = PLANES[spec] || PLANES.mustang, k = new Kit(), prop = new Kit(), L = p.len, R = p.r, dk = shade(col, 0.7);
  const pts = []; const prof = [[0, 0.02], [0.03, 0.5], [0.08, 0.85], [0.2, 1], [0.4, 0.95], [0.65, 0.62], [0.88, 0.3], [1, 0.12]];
  for (const [t, r] of prof) pts.push(new THREE.Vector2(R * r * (p.radial && t < 0.15 ? 1.1 : 1), (0.5 - t) * L));
  const lathe = new THREE.LatheGeometry(pts, 16); k.add(lathe, col, 0, 0, 0, Math.PI / 2, 0, 0);
  if (p.radial) { k.cyl(R * 1.05, R * 1.08, 0.7, 16, dk, 0, 0, L / 2 - 0.4, Math.PI / 2, 0, 0); k.cyl(R * 0.5, R * 0.5, 0.1, 12, DARK, 0, 0, L / 2 - 0.02, Math.PI / 2, 0, 0); }
  k.add(new THREE.ConeGeometry(0.22, 0.6, 12), dk, 0, 0, L / 2 + 0.25, Math.PI / 2, 0, 0);
  const wy = p.wing === 'gull' ? R * 0.95 : -R * 0.45, span = p.span / 2;
  const wing = new THREE.Shape(); const root = L * 0.24, tipc = p.ellipse ? L * 0.06 : L * 0.12;
  wing.moveTo(0, root * 0.6); wing.lineTo(span * 0.95, tipc * 0.6); if (p.ellipse) wing.quadraticCurveTo(span * 1.02, 0, span * 0.95, -tipc * 0.4); else wing.lineTo(span, tipc * 0.2), wing.lineTo(span, -tipc * 0.4);
  wing.lineTo(0, -root * 0.4); wing.lineTo(0, root * 0.6);
  for (const sx of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(wing, { depth: 0.14, bevelEnabled: false, curveSegments: 6 }); g.rotateX(Math.PI / 2); g.scale(sx, 1, 1);
    k.add(g, col, 0, wy + 0.07, L * 0.12, 0, 0, sx * (p.wing === 'gull' ? -0.08 : 0.07));
    k.decal(EMBLEM_SLOT[emblem] ?? 15, 1.1, 1.1, sx * span * 0.7, wy + 0.08 + span * 0.7 * 0.07, L * 0.1, 0, -Math.PI / 2);
    k.cyl(0.035, 0.035, 0.8, 5, DARK, sx * span * 0.42, wy, L * 0.12 + 0.6, Math.PI / 2, 0, 0); // guns
    const tail = new THREE.Shape(); tail.moveTo(0, 0.8); tail.lineTo(1.7, 0.3); tail.lineTo(1.7, -0.25); tail.lineTo(0, -0.5); tail.lineTo(0, 0.8);
    const tg = new THREE.ExtrudeGeometry(tail, { depth: 0.08, bevelEnabled: false }); tg.rotateX(Math.PI / 2); tg.scale(sx, 1, 1); k.add(tg, col, 0, 0.12, -L * 0.43);
  }
  if (p.wing === 'gull') for (const sx of [-1, 1]) k.box(0.06, R * 1.6, 0.08, DARK, sx * span * 0.4, 0, L * 0.12, 0, 0, sx * 0.4);
  const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(0.3, 1.6); fin.lineTo(1.1, 1.5); fin.lineTo(1.5, 0); fin.lineTo(0, 0);
  const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.08, bevelEnabled: false }); fg.rotateY(Math.PI / 2); k.add(fg, col, -0.04, R * 0.2, -L * 0.5 + 0.1);
  k.sph(R * 0.75, GLASS, 0, R * 0.68, L * 0.02, 0.85, 0.75, 2.0, 12, 8, 0, Math.PI / 2);
  k.box(0.05, R * 0.6, 0.05, DARK, 0, R * 0.95, L * 0.11);
  if (p.scoop) k.box(R * 0.8, R * 0.5, L * 0.22, col, 0, -R * 0.9, -L * 0.08);
  for (const sx of [-1, 1]) { k.cyl(0.04, 0.04, 0.8, 5, DARK, sx * 1.1, wy - 0.4, L * 0.16); k.cyl(0.26, 0.26, 0.12, 12, RUBBER, sx * 1.1, wy - 0.85, L * 0.16, 0, 0, Math.PI / 2); }
  k.decal(EMBLEM_SLOT[emblem] ?? 15, 0.8, 0.8, R * 0.62, 0, -L * 0.22, Math.PI / 2); k.decal(EMBLEM_SLOT[emblem] ?? 15, 0.8, 0.8, -R * 0.62, 0, -L * 0.22, -Math.PI / 2);
  for (let i = 0; i < 3; i++) prop.box(0.16, 1.55, 0.05, DARK, Math.cos(i * 2.094) * 0.75, Math.sin(i * 2.094) * 0.75, 0, 0, 0, i * 2.094 - Math.PI / 2);
  return { hull: k.geo(), hullDecal: k.decalGeo(), prop: prop.geo(), propZ: L / 2 + 0.3, radius: span, height: 1.5 };
}

// ---------- soldiers (instanced parts) ----------
// Cartoon soldier: big head, chunky hands and boots, so each role reads at RTS zoom.
// Parts are white or grey in their vertex colours and take the uniform or skin colour per instance.
export function soldierParts() {
  // thigh from the hip, shin (with boot) from the knee, so soldiers can kneel and stride
  const legK = new Kit(); legK.box(0.21, 0.46, 0.23, 0xffffff, 0, -0.22, 0); const shinK = new Kit(); shinK.box(0.2, 0.3, 0.21, 0xd8d8d8, 0, -0.15, 0); shinK.box(0.21, 0.14, 0.22, 0xc4c4c4, 0, -0.3, 0); shinK.box(0.24, 0.15, 0.36, 0x3a3a3a, 0, -0.37, 0.06);
  const torso = new Kit();
  torso.box(0.5, 0.56, 0.28, 0xffffff, 0, 1.22, 0); torso.sph(0.13, 0xffffff, 0.27, 1.45, 0, 1, 0.85, 1.05, 10, 6); torso.sph(0.13, 0xffffff, -0.27, 1.45, 0, 1, 0.85, 1.05, 10, 6);
  torso.box(0.46, 0.2, 0.27, 0xe2e2e2, 0, 0.9, 0); torso.box(0.52, 0.08, 0.3, 0x4a4030, 0, 0.98, 0); torso.box(0.08, 0.08, 0.04, 0xc8b070, 0, 0.98, 0.155);
  torso.box(0.12, 0.11, 0.06, 0xbdbdbd, -0.15, 1.06, 0.15); torso.box(0.12, 0.11, 0.06, 0xbdbdbd, 0.15, 1.06, 0.15); torso.box(0.26, 0.07, 0.3, 0xd8d8d8, 0, 1.5, 0);
  const arm = new Kit(); arm.box(0.14, 0.52, 0.16, 0xffffff, 0, -0.25, 0); arm.box(0.15, 0.08, 0.17, 0xcfcfcf, 0, -0.5, 0);
  const hand = new THREE.SphereGeometry(0.085, 8, 6); hand.translate(0, -0.6, 0.02);
  const band = new THREE.BoxGeometry(0.16, 0.08, 0.18); band.translate(0, -0.13, 0);
  const head = new Kit(); head.sph(0.18, 0xffffff, 0, 1.68, 0, 1, 1.02, 0.98, 14, 10); head.sph(0.045, 0xe6c8c8, 0, 1.65, 0.18, 1, 0.9, 0.8, 6, 4);
  head.box(0.045, 0.06, 0.02, 0x1a1414, -0.07, 1.71, 0.165); head.box(0.045, 0.06, 0.02, 0x1a1414, 0.07, 1.71, 0.165); head.box(0.1, 0.02, 0.02, 0x7a4a40, 0, 1.58, 0.165);
  head.sph(0.04, 0xf0f0f0, 0.175, 1.68, 0, 0.6, 1, 1, 6, 4); head.sph(0.04, 0xf0f0f0, -0.175, 1.68, 0, 0.6, 1, 1, 6, 4);
  return { leg: legK.geo(), shin: shinK.geo(), torso: torso.geo(), arm: arm.geo(), hand, band, head: head.geo() };
}
export function helmetGeo(style) {
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 14);
  let g;
  if (style === 'brodie') g = mergeGeometries([new THREE.CylinderGeometry(0.23, 0.23, 0.02, 16).toNonIndexed(), (() => { const d = new THREE.SphereGeometry(0.135, 12, 6, 0, 7, 0, Math.PI / 2); d.translate(0, 0.0, 0); return d.toNonIndexed(); })()]);
  else if (style === 'stahl') g = lathe([[0.0, 0.15], [0.09, 0.14], [0.135, 0.09], [0.145, 0.02], [0.16, -0.04], [0.175, -0.07]]);
  else if (style === 'ssh') g = lathe([[0, 0.14], [0.1, 0.125], [0.14, 0.07], [0.15, 0.0], [0.155, -0.04]]);
  else if (style === 'adrian') g = mergeGeometries([lathe([[0, 0.14], [0.1, 0.12], [0.14, 0.04], [0.17, -0.0], [0.19, -0.02]]).toNonIndexed(), new THREE.BoxGeometry(0.03, 0.05, 0.22).translate(0, 0.15, 0).toNonIndexed()]);
  else if (style === 'jp') g = lathe([[0, 0.135], [0.1, 0.12], [0.135, 0.05], [0.15, -0.02], [0.16, -0.03]]);
  else if (style === 'cap') g = mergeGeometries([new THREE.CylinderGeometry(0.15, 0.125, 0.09, 14).translate(0, 0.06, 0).toNonIndexed(), new THREE.BoxGeometry(0.2, 0.015, 0.1).translate(0, 0.02, 0.13).toNonIndexed()]);
  else if (style === 'fieldcap') g = mergeGeometries([new THREE.CylinderGeometry(0.135, 0.13, 0.08, 12).translate(0, 0.03, 0).toNonIndexed(), new THREE.BoxGeometry(0.18, 0.02, 0.09).translate(0, 0.0, 0.12).toNonIndexed()]);
  else if (style === 'mask') g = lathe([[0, 0.14], [0.1, 0.125], [0.14, 0.06], [0.155, -0.01], [0.16, -0.03]]);
  else if (style === 'hood') g = lathe([[0, 0.16], [0.11, 0.14], [0.15, 0.06], [0.16, -0.05], [0.15, -0.16]]);
  else g = lathe([[0, 0.14], [0.1, 0.125], [0.14, 0.06], [0.155, -0.01], [0.16, -0.03]]); // m1
  if (style === 'mask') { const k = new Kit(); k.add(g, 0xffffff); k.box(0.24, 0.07, 0.05, 0x1a1a1a, 0, -0.08, 0.125); k.cyl(0.035, 0.035, 0.03, 8, 0x8a9aa0, -0.055, -0.08, 0.15, Math.PI / 2, 0, 0); k.cyl(0.035, 0.035, 0.03, 8, 0x8a9aa0, 0.055, -0.08, 0.15, Math.PI / 2, 0, 0); k.cyl(0.05, 0.05, 0.1, 8, 0x3a3a3a, 0, -0.19, 0.13, Math.PI / 2, 0, 0); g = k.geo(); }
  g.scale(1.25, 1.25, 1.25); g.translate(0, 1.73, 0); return g;
}
// things soldiers carry on their back: 'pack', 'ammo' box, flamethrower 'tanks', 'radio', and supply loads
export function backGeo(kind) {
  const k = new Kit();
  if (kind === 'ammo') { k.box(0.3, 0.32, 0.18, 0x4a4a30, 0, 1.22, -0.24); k.box(0.31, 0.04, 0.19, 0x2a2a20, 0, 1.39, -0.24); }
  else if (kind === 'tanks') { k.cyl(0.09, 0.09, 0.55, 10, 0x3a3a32, -0.1, 1.2, -0.24); k.cyl(0.09, 0.09, 0.55, 10, 0x3a3a32, 0.1, 1.2, -0.24); k.cyl(0.05, 0.05, 0.3, 8, 0x555548, 0, 1.25, -0.3); }
  else if (kind === 'radio') { k.box(0.34, 0.42, 0.2, 0x4a5032, 0, 1.24, -0.25); k.cyl(0.008, 0.008, 1.4, 3, 0x222, 0.12, 1.95, -0.28); }
  else if (kind === 'log') { k.cyl(0.11, 0.11, 0.9, 7, 0x7a5a38, 0, 1.5, -0.18, 0, 0, Math.PI / 2); k.cyl(0.09, 0.09, 0.85, 7, 0x6a4a2c, 0, 1.68, -0.2, 0, 0, Math.PI / 2); }
  else if (kind === 'can') { k.box(0.17, 0.3, 0.1, 0x3d5030, 0.13, 1.15, -0.24); k.box(0.17, 0.3, 0.1, 0x3d5030, -0.13, 1.15, -0.24); k.box(0.05, 0.05, 0.05, 0x222, 0.13, 1.33, -0.24); }
  else if (kind === 'crate') { k.box(0.42, 0.3, 0.3, WOOD, 0, 1.25, -0.28); k.box(0.44, 0.04, 0.32, 0x4a3a20, 0, 1.3, -0.28); }
  else if (kind === 'sack') { k.sph(0.2, 0xb8a878, 0, 1.25, -0.27, 1.1, 1.3, 0.8, 8, 6); }
  else if (kind === 'tools') { k.box(0.3, 0.26, 0.16, 0x6a5a40, 0, 1.24, -0.22); k.box(0.04, 0.04, 0.95, WOOD, -0.06, 1.3, -0.33, 1.2, 0, 0.35); k.box(0.17, 0.02, 0.22, STEEL, -0.2, 1.72, -0.47, 1.2, 0, 0.35); k.box(0.04, 0.04, 0.8, WOOD, 0.08, 1.3, -0.33, 1.2, 0, -0.4); k.box(0.36, 0.05, 0.05, STEEL, 0.22, 1.66, -0.48, 0, 0, -0.4); k.box(0.53, 0.06, 0.31, 0x3a3020, 0, 0.92, 0); k.box(0.07, 0.14, 0.05, 0x7a6a50, 0.22, 0.86, 0.15); k.box(0.07, 0.12, 0.05, 0x5a5a50, -0.22, 0.86, 0.15); }
  else if (kind === 'ghillie') { for (let i = 0; i < 26; i++) { const a = i * 2.39, r = 0.08 + (i % 5) * 0.05, c = [0x4a5a2a, 0x5e6a34, 0x3a4422, 0x6a6036, 0x55602e][i % 5]; k.box(0.16, 0.05, 0.12, c, Math.cos(a) * r * 1.5, 1.05 + (i % 7) * 0.09, -0.2 - Math.abs(Math.sin(a)) * 0.06, 0.4 + (i % 3) * 0.3, a, 0.3); } for (let i = 0; i < 8; i++) { const sx = i % 2 ? 1 : -1; k.box(0.14, 0.05, 0.14, i % 3 ? 0x4a5a2a : 0x6a6036, sx * 0.27, 1.55, -0.05 + (i >> 1) * 0.05, 0.3, i, 0.4 * sx); } }
  else if (kind === 'mgpack') { k.box(0.3, 0.3, 0.2, 0x4a4a30, 0, 1.2, -0.25); k.box(0.31, 0.04, 0.21, 0x2a2a20, 0, 1.36, -0.25); k.box(0.07, 0.75, 0.04, 0xb09040, 0, 1.22, 0.155, 0, 0, 0.62); k.box(0.07, 0.75, 0.04, 0xb09040, 0, 1.22, 0.16, 0, 0, -0.62); for (let i = 0; i < 9; i++) k.box(0.02, 0.06, 0.03, 0xd8b850, -0.2 + i * 0.05, 1.0 + Math.abs(i - 4) * 0.06, 0.18); }
  else if (kind === 'officer') { k.box(0.06, 0.24, 0.2, 0x5a4028, 0.27, 0.95, 0.05); k.cyl(0.035, 0.035, 0.1, 8, 0x1a1a1a, -0.05, 1.32, 0.17, Math.PI / 2, 0, 0); k.cyl(0.035, 0.035, 0.1, 8, 0x1a1a1a, 0.05, 1.32, 0.17, Math.PI / 2, 0, 0); k.box(0.07, 0.62, 0.03, 0x5a4028, 0, 1.22, 0.155, 0, 0, 0.6); k.box(0.12, 0.14, 0.08, 0x3a2a1a, -0.2, 0.92, 0.14); }
  else if (kind === 'map') { k.box(0.06, 0.24, 0.2, 0x5a4028, 0.24, 0.98, 0.05); }
  else { k.box(0.34, 0.38, 0.17, 0x6a6448, 0, 1.24, -0.22); k.cyl(0.07, 0.07, 0.36, 8, 0x5a5a3c, 0, 1.45, -0.22, 0, 0, Math.PI / 2); }
  return k.geo();
}
export function weaponGeo(kind) {
  const k = new Kit();
  if (kind === 'mg') { k.box(0.06, 0.1, 1.15, 0x2a2622, 0, 0, 0.25); k.box(0.05, 0.12, 0.3, WOOD, 0, -0.02, -0.4); k.box(0.12, 0.05, 0.05, 0x222, 0, 0.08, 0.1); }
  else if (kind === 'at') { k.cyl(0.07, 0.07, 1.4, 10, 0x3b4030, 0, 0.12, 0.1, Math.PI / 2, 0, 0); k.box(0.06, 0.14, 0.12, 0x222, 0, 0.0, 0.1); }
  else if (kind === 'shovel') { k.box(0.04, 0.04, 0.9, WOOD, 0, 0, 0.1); k.box(0.16, 0.02, 0.22, STEEL, 0, 0, 0.6); }
  else if (kind === 'smg') { k.box(0.05, 0.1, 0.65, 0x2a2622, 0, 0, 0.15); k.box(0.04, 0.16, 0.05, 0x2a2622, 0, -0.1, 0.18); }
  else if (kind === 'axe') { k.box(0.04, 0.04, 0.85, WOOD, 0, 0, 0.1); k.box(0.03, 0.18, 0.14, STEEL, 0, 0.06, 0.52); }
  else if (kind === 'sniper') { k.box(0.05, 0.07, 1.2, 0x5a4a30, 0, 0, 0.1); k.box(0.03, 0.03, 0.45, 0x2a2622, 0, 0.03, 0.8); k.cyl(0.035, 0.035, 0.32, 8, 0x1a1a1a, 0, 0.1, 0.25, Math.PI / 2, 0, 0); }
  else if (kind === 'flamer') { k.box(0.05, 0.08, 0.8, 0x3a3a32, 0, 0, 0.25); k.cyl(0.04, 0.05, 0.3, 8, STEEL, 0, 0.02, 0.7, Math.PI / 2, 0, 0); }
  else { k.box(0.05, 0.07, 1.1, WOOD, 0, 0, 0.1); k.box(0.03, 0.03, 0.4, 0x2a2622, 0, 0.03, 0.75); }
  return k.geo();
}

// ---------- buildings ----------
function gable(k, w, d, h, col, x, y, z, ry = 0) { // roof prism, ridge along z (or x when rotated)
  const s = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.3, 0), new THREE.Vector2(0, h), new THREE.Vector2(w / 2 + 0.3, 0)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: d + 0.6, bevelEnabled: false }); g.translate(0, 0, -(d + 0.6) / 2); k.add(g, col, x, y, z, 0, ry, 0);
}
function bags(k, x, z, len, ry, rows = 2, col = 0x8f8058) { const n = Math.max(1, Math.round(len / 0.62));
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.62 + (r % 2) * 0.3; const c = mix(col, 0x6b6044, ((i * 7 + r * 3) % 5) / 8);
    k.add(new THREE.SphereGeometry(0.33, 8, 5), c, x + Math.cos(ry) * o, 0.17 + r * 0.3, z - Math.sin(ry) * o, 0, ry, 0, 1, 0.48, 0.62); } }
function crates(k, x, z, n, seed = 1) { for (let i = 0; i < n; i++) { const a = (i * 2.4 + seed), r = 0.4 + (i % 3) * 0.55; k.box(0.9, 0.7, 0.7, i % 3 ? WOOD : 0x5a5a3c, x + Math.cos(a) * r, 0.35 + (i > 5 ? 0.7 : 0), z + Math.sin(a) * r, 0, a, 0); } }
function barrels(k, x, z, n) { for (let i = 0; i < n; i++) { const a = i * 1.3, r = (i % 4) * 0.5; k.cyl(0.3, 0.3, 0.9, 10, i % 2 ? 0x5a4a2a : 0x3e4a2c, x + Math.cos(a) * r, 0.45, z + Math.sin(a) * r); } }
export function buildingModel(type, side, theme) {
  const k = new Kit(), wall = side === 'allies' ? 0x8c7a5c : 0x7d7660, roof = 0x5e3d2c, tin = 0x6b6e66, conc = 0x9a978c, wood = 0x7a5a3a;
  let flag = null, h = 4;
  if (type === 'hq') {
    k.box(8, 4.2, 6, 0xb3a68c, 0, 2.1, 0); gable(k, 8, 6, 2.2, 0x8a4a34, 0, 4.2, 0, Math.PI / 2); k.box(8.4, 0.25, 0.2, 0x6a5a48, 0, 4.25, 3.1); k.box(8.4, 0.25, 0.2, 0x6a5a48, 0, 4.25, -3.1); for (let i = 0; i < 2; i++) for (const sx of [-1, 1]) k.box(0.08, 1.1, 1, GLASS, sx * 4.02, 2.4, -1.5 + i * 3);
    for (let i = 0; i < 3; i++) { k.box(1.1, 1.2, 0.08, GLASS, -2.5 + i * 2.5, 2.4, 3.02); k.box(1.3, 0.12, 0.2, 0x6a5a44, -2.5 + i * 2.5, 1.75, 3.08); }
    k.box(1.2, 2.2, 0.1, 0x4a3828, 0, 1.1, 3.04); k.box(1, 1.6, 1, 0x8a7a64, 2.6, 5.5, -1); // chimney
    bags(k, -6.2, 0, 7, Math.PI / 2, 3); bags(k, 6.2, 1, 5, Math.PI / 2, 3); bags(k, -3.5, 5.2, 4, 0, 2); bags(k, 3.6, 5.2, 4, 0, 2);
    k.cyl(0.07, 0.12, 14, 6, STEEL, -4.5, 7, -3.5); for (let i = 0; i < 3; i++) k.box(1.6 - i * 0.4, 0.05, 0.05, STEEL, -4.5, 9 + i * 2, -3.5);
    k.box(3, 0.1, 2.4, CANVAS, 4.5, 2.5, -4.5); for (const [a, b] of [[3.2, -3.5], [5.8, -3.5], [3.2, -5.5], [5.8, -5.5]]) k.cyl(0.06, 0.06, 2.5, 5, wood, a, 1.25, b);
    crates(k, 4.5, -4.5, 5); k.cyl(0.06, 0.06, 9, 6, 0xcfcab8, 5.5, 4.5, 4.5); flag = { x: 5.5, y: 8.4, z: 4.5 }; h = 7;
  } else if (type === 'farm') {
    k.box(5, 3, 4, 0x8a4a30, -3, 1.5, -2.5); gable(k, 5, 4, 1.8, 0x4a3a30, -3, 3, -2.5, Math.PI / 2); k.box(1.6, 2.2, 0.08, 0x3a2a20, -3, 1.1, -0.48);
    for (let i = 0; i < 6; i++) k.box(5, 0.35, 0.6, i % 2 ? 0x8aa040 : 0xb4a050, 2.5, 0.18, 0.5 + i * 0.95 - 2.5);
    for (let i = 0; i < 6; i++) k.box(0.1, 0.8, 0.1, wood, 0 + i, 0.4, 3.5); k.box(6, 0.06, 0.06, wood, 2.5, 0.65, 3.5);
    crates(k, -3, 2.2, 6, 2); k.cyl(0.6, 0.6, 1.2, 12, 0xc8b060, -5, 0.6, 3.5, 0, 0, Math.PI / 2); h = 4.8;
  } else if (type === 'supply') {
    k.box(5, 2.6, 3.5, wood, 0, 1.3, -1); gable(k, 5, 3.5, 1.4, tin, 0, 2.6, -1, Math.PI / 2); k.box(1.4, 2, 0.08, 0x3a2a20, 0, 1, 0.78);
    crates(k, -2, 2, 8, 3); barrels(k, 2, 2, 5); k.box(2.4, 0.06, 2, CANVAS, -2, 1.6, 2, 0.15, 0, 0); h = 4;
  } else if (type === 'barracks') {
    const q = new THREE.CylinderGeometry(3, 3, 10, 16, 1, false, 0, Math.PI); k.add(q, tin, 0, 0, 0, 0, 0, Math.PI / 2, 1, 1, 1);
    k.box(0.1, 2.6, 5.9, 0x6a6a5a, 5, 1.3, 0, 0, 0, 0); k.box(0.1, 2.6, 5.9, 0x6a6a5a, -5, 1.3, 0); k.box(0.12, 2, 1.2, 0x3a2a20, 5.05, 1, 0);
    for (let i = 0; i < 3; i++) k.box(0.9, 0.6, 0.1, GLASS, -3 + i * 3, 1.8, 2.6, -0.55, 0, 0);
    bags(k, 6.2, -2.5, 3, Math.PI / 2, 2); bags(k, 6.2, 2.5, 3, Math.PI / 2, 2); k.cyl(0.05, 0.05, 6, 6, 0xcfcab8, 4, 3, 5); flag = { x: 4, y: 5.4, z: 5 }; h = 3.2;
  } else if (type === 'motor') {
    k.box(12, 4.2, 0.3, wall, 0, 2.1, -6); k.box(0.3, 4.2, 12, wall, -6, 2.1, 0); k.box(0.3, 4.2, 12, wall, 6, 2.1, 0);
    k.box(12.6, 0.25, 12.6, tin, 0, 4.4, 0, 0.06, 0, 0); for (let i = 0; i < 4; i++) k.box(0.3, 4.2, 0.3, wood, -6 + i * 4, 2.1, 6);
    k.box(11.5, 0.05, 11.5, 0x4a4a42, 0, 0.03, 0); barrels(k, -4, 3, 6); k.box(1.4, 1, 0.7, 0x5a5a4a, 4, 0.5, -4.5); k.cyl(0.45, 0.45, 0.25, 12, RUBBER, 3, 0.45, -3.5, 0, 0, Math.PI / 2); h = 4.5;
  } else if (type === 'workshop') {
    k.box(7, 3.6, 5, 0x8a5a44, 0, 1.8, -1); gable(k, 7, 5, 1.8, 0x4c3a2e, 0, 3.6, -1, Math.PI / 2); k.box(0.9, 4, 0.9, 0x7a4a38, 2.5, 4.6, -2.5);
    k.box(2.6, 2.6, 0.08, 0x2e2a24, 0, 1.3, 1.52); k.box(3, 0.9, 1, wood, -2, 0.45, 3); k.box(0.5, 1.6, 0.5, STEEL, 2.5, 0.8, 3); crates(k, -3, 3.5, 3, 5); h = 6;
  } else if (type === 'airfield') {
    k.box(6, 0.06, 18, 0x5a5a52, 2, 0.04, 0); for (let i = 0; i < 6; i++) k.box(0.3, 0.07, 1.6, 0xd8d4c4, 2, 0.05, -7 + i * 2.8);
    const q = new THREE.CylinderGeometry(3.4, 3.4, 7, 16, 1, false, 0, Math.PI); k.add(q, tin, -5, 0, -4, Math.PI / 2, 0, 0, 1, 1, 1);
    k.box(6.8, 3.3, 0.1, 0x2a2a26, -5, 1.6, -0.5); k.box(2.2, 4, 2.2, 0x9a907a, -6, 2, 5); k.box(2.8, 0.2, 2.8, roof, -6, 4.1, 5); k.box(2.3, 0.7, 2.3, GLASS, -6, 4.6, 5); k.box(2.8, 0.15, 2.8, roof, -6, 5, 5);
    k.cyl(0.05, 0.05, 5, 5, 0xcfcab8, -8, 2.5, 8); k.cyl(0.25, 0.08, 1.2, 8, 0xe07020, -8, 4.8, 8.6, Math.PI / 2, 0, 0); h = 5;
  } else if (type === 'sandbags') { bags(k, 0, 0, 3.6, 0, 3); h = 1;
  } else if (type === 'bunker') {
    k.cyl(1.9, 2.3, 1.5, 10, 0x8a877c, 0, 0.75, 0); k.cyl(2.1, 2.0, 0.35, 10, 0x77756c, 0, 1.6, 0); k.box(2.0, 0.28, 0.4, 0x15140f, 0, 1.05, 2.0);
    k.cyl(0.06, 0.06, 1.2, 6, DARK, 0, 1.05, 2.5, Math.PI / 2, 0, 0); bags(k, 0, 2.9, 2.6, 0, 1); for (let i = 0; i < 5; i++) k.add(new THREE.IcosahedronGeometry(0.7, 0), 0x4a5a32, Math.cos(i * 1.3) * 1.5, 1.9, Math.sin(i * 1.3) * 1.2 - 0.3, 0, 0, 0, 1.2, 0.4, 1); h = 2;
  } else if (type === 'atgun') {
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; if (i === 2) continue; bags(k, Math.sin(a) * 2.3, Math.cos(a) * 2.3, 1.6, a + Math.PI / 2, 2); }
    k.box(1.5, 0.9, 0.06, 0x4a503a, 0, 0.85, 0.5, -0.12, 0, 0); k.cyl(0.06, 0.08, 2.6, 8, STEEL, 0, 0.85, 1.6, Math.PI / 2, 0, 0); k.box(0.12, 0.12, 0.3, STEEL, 0, 0.85, 2.9);
    for (const sx of [-1, 1]) { k.cyl(0.4, 0.4, 0.15, 10, RUBBER, sx * 0.75, 0.4, 0.2, 0, 0, Math.PI / 2); k.box(0.1, 0.1, 2, 0x4a503a, sx * 0.4, 0.25, -0.9, 0, sx * 0.3, 0); } h = 1.4;
  } else if (type === 'flak') {
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; bags(k, Math.sin(a) * 2.4, Math.cos(a) * 2.4, 1.4, a + Math.PI / 2, 2); }
    k.box(3.6, 0.15, 0.4, 0x4a503a, 0, 0.2, 0); k.box(0.4, 0.15, 3.6, 0x4a503a, 0, 0.2, 0); k.cyl(0.4, 0.5, 0.8, 10, 0x4a503a, 0, 0.7, 0);
    k.box(1.2, 0.8, 1, 0x4a503a, 0, 1.3, 0); h = 2;
  }
  else if (type === 'depot') { k.box(4, 0.15, 4, 0x6a5a44, 0, 0.08, 0); for (const [a, b] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) k.cyl(0.08, 0.08, 2.6, 5, wood, a, 1.3, b); k.box(4.4, 0.08, 4.4, CANVAS, 0, 2.65, 0, 0.12, 0, 0); crates(k, -0.8, 0, 6, 2); barrels(k, 1.2, 0.8, 4); for (let i = 0; i < 4; i++) k.cyl(0.14, 0.14, 2.2, 7, 0x7a5a38, -2.6, 0.2 + i * 0.27, -1 + (i % 2) * 0.2, 0, 0, Math.PI / 2); h = 3;
  } else if (type === 'hospital') { k.box(8, 0.1, 6, 0x6a5a44, 0, 0.05, 0); k.add(new THREE.CylinderGeometry(3, 3, 8, 3, 1, false), 0xd8d4c4, 0, 2.2, 0, 0, 0, Math.PI / 2, 1, 1, 1); k.box(1.6, 0.5, 0.05, 0xc0262e, 0, 2.3, 3.02); k.box(0.5, 1.6, 0.05, 0xc0262e, 0, 2.3, 3.03); k.box(1.6, 0.05, 0.5, 0xc0262e, 0, 4.25, 0.5); k.box(0.5, 0.05, 1.6, 0xc0262e, 0, 4.26, 0.5); for (let i = 0; i < 3; i++) k.box(0.6, 0.4, 1.9, 0xb8b0a0, -3 + i * 3, 0.3, 4); crates(k, 3.5, -3.5, 3, 4); h = 4.4;
  } else if (type === 'signals') { k.box(4, 2.6, 3.4, 0x7a7262, 0, 1.3, 0); k.box(4.4, 0.25, 3.8, 0x5a5444, 0, 2.7, 0); bags(k, 0, 2.4, 4, 0, 2); k.cyl(0.08, 0.16, 16, 6, STEEL, 1.6, 8, -1.2); for (let i = 0; i < 4; i++) k.box(2.4 - i * 0.5, 0.05, 0.05, STEEL, 1.6, 10 + i * 1.8, -1.2); k.cyl(0.9, 0.9, 0.1, 12, 0x8a8a80, -1.5, 3.2, 0, 0.6, 0, 0); h = 3;
  } else if (type === 'berm') { for (let i = 0; i < 4; i++) k.add(new THREE.IcosahedronGeometry(1.5, 1), mix(0x7a6244, 0x6a5438, i / 4), -2.2 + i * 1.5, 0.15, (i % 2) * 0.2, 0, i, 0, 1.2, 0.75, 1.5); k.box(6, 0.6, 2.4, 0x6e5a3e, 0, 0.3, 0); h = 1.4;
  } else if (type === 'wire') { for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) k.box(0.08, 1.2, 0.08, wood, -1.6 + i * 1.6, 0.6, sx * 0.4, sx * 0.3, 0, 0); for (let i = 0; i < 9; i++) k.add(new THREE.TorusGeometry(0.45, 0.02, 3, 10), 0x5a5550, -1.8 + i * 0.45, 0.45, 0, 0, Math.PI / 2 + 0.3, 0); h = 1;
  } else if (type === 'tanktrap') { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -1.4 + i * 0.95, z = -0.8 + (j * 0.8) + (i % 2) * 0.3; k.box(0.12, 1.3, 0.12, 0x3a3532, x, 0.45, z, 0.95, 0, 0); k.box(0.12, 1.3, 0.12, 0x3a3532, x, 0.45, z, 0, 0, 0.95); k.box(0.12, 1.3, 0.12, 0x3a3532, x, 0.45, z, 0.6, 0.8, 0.6); } h = 1;
  } else if (type === 'tower') { for (const [a, b] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) k.cyl(0.1, 0.13, 6, 6, wood, a, 3, b, a * 0.03, 0, -b * 0.03); for (let i = 0; i < 3; i++) { k.box(2.8, 0.08, 0.08, wood, 0, 1 + i * 1.8, 1.3, 0, 0, 0.5); k.box(2.8, 0.08, 0.08, wood, 0, 1 + i * 1.8, -1.3, 0, 0, -0.5); }
    k.box(3.4, 0.15, 3.4, 0x7a5a3a, 0, 6, 0); for (const r of [0, 1, 2, 3]) { const a = r * Math.PI / 2; k.box(3.4, 0.9, 0.08, 0x8a6a48, Math.sin(a) * 1.68, 6.5, Math.cos(a) * 1.68, 0, a, 0); } k.add(new THREE.ConeGeometry(2.6, 1.2, 4), 0x5a4a32, 0, 8.1, 0, 0, Math.PI / 4, 0); for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) k.cyl(0.06, 0.06, 1.6, 4, wood, a, 7.3, b); k.cyl(0.03, 0.03, 0.9, 5, DARK, 0, 7.0, 1.9, Math.PI / 2, 0, 0); h = 8.6;
  } else if (type === 'mortar') { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; bags(k, Math.sin(a) * 2.1, Math.cos(a) * 2.1, 1.4, a + Math.PI / 2, 2); } k.cyl(0.08, 0.09, 1.3, 8, STEEL, 0, 0.75, 0.2, 0.75, 0, 0); k.cyl(0.25, 0.3, 0.06, 10, STEEL, 0, 0.25, -0.2); k.box(0.04, 0.8, 0.04, STEEL, 0.25, 0.4, 0.4, -0.3, 0, 0.2); k.box(0.04, 0.8, 0.04, STEEL, -0.25, 0.4, 0.4, -0.3, 0, -0.2); crates(k, 1, -1, 2, 6); h = 1.3;
  } else if (type === 'pillbox') { k.cyl(2.6, 3.1, 1.9, 6, 0x8f8c82, 0, 0.95, 0); k.cyl(2.85, 2.75, 0.5, 6, 0x7a786f, 0, 2.1, 0); for (const a of [0, 1.05, -1.05]) { k.box(1.5, 0.28, 0.4, 0x15140f, Math.sin(a) * 2.7, 1.25, Math.cos(a) * 2.7, 0, a, 0); k.cyl(0.06, 0.06, 1.1, 6, DARK, Math.sin(a) * 3.1, 1.25, Math.cos(a) * 3.1, Math.PI / 2, a, 0); } k.cyl(0.6, 0.7, 0.6, 8, 0x7a786f, 0, 2.6, -0.5); for (let i = 0; i < 6; i++) k.add(new THREE.IcosahedronGeometry(0.8, 0), 0x4a5a32, Math.cos(i) * 2, 2.3, Math.sin(i) * 2, 0, 0, 0, 1.3, 0.35, 1); h = 2.9;
  } else if (type === 'howitzer') { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; if (i === 0) continue; bags(k, Math.sin(a) * 3.6, Math.cos(a) * 3.6, 2.2, a + Math.PI / 2, 3); } for (const sx of [-1, 1]) { k.cyl(0.6, 0.6, 0.25, 12, RUBBER, sx * 1.1, 0.6, 0, 0, 0, Math.PI / 2); k.box(0.15, 0.15, 3.4, 0x4a503a, sx * 0.5, 0.35, -1.7, 0.1, sx * 0.3, 0); }
    k.box(2, 1.1, 0.08, 0x4a503a, 0, 1.2, 0.4, -0.15, 0, 0); k.cyl(0.14, 0.17, 4.6, 10, STEEL, 0, 1.6, 2.0, Math.PI / 2 - 0.45, 0, 0); k.cyl(0.22, 0.22, 1.4, 10, 0x4a503a, 0, 1.2, 0.4, Math.PI / 2 - 0.45, 0, 0); crates(k, -2.2, -2.2, 4, 7); h = 3;
  }
  return { geo: k.geo(), flag, height: h };
}
export function flakGunGeo() { const k = new Kit(); k.cyl(0.09, 0.1, 4.2, 8, STEEL, 0, 0, 2.0, Math.PI / 2, 0, 0); k.box(0.3, 0.3, 0.3, STEEL, 0, 0, 4.1); k.box(1.0, 0.7, 0.06, 0x4a503a, 0, 0.2, 0.6); return k.geo(); }

// ---------- resources, loot and scenery ----------
export function hqExtras(level, side) {
  const k = new Kit(), tin = 0x6b6e66, wood = 0x7a5a3a;
  if (level >= 2) { for (const [x, z] of [[-9, -5], [-9, 3]]) { k.add(new THREE.CylinderGeometry(1.6, 1.6, 3.4, 3, 1, false), 0x7d7454, x, 1.1, z, 0, 0, Math.PI / 2); } k.cyl(0.07, 0.07, 3, 5, wood, 8.5, 1.5, -6); k.box(1.8, 0.1, 1.8, CANVAS, 8.5, 3, -6); }
  if (level >= 3) { for (let i = -3; i <= 3; i++) { k.box(2.2, 1.6, 0.6, 0x8f8c82, i * 2.3, 0.8, 9); } k.cyl(0.1, 0.2, 18, 6, STEEL, 5, 9, -6); for (let i = 0; i < 4; i++) k.box(2 - i * 0.4, 0.05, 0.05, STEEL, 5, 12 + i * 2, -6); }
  if (level >= 4) { k.box(5, 2.5, 4, 0x8f8c82, -2, 1.25, -9); k.box(5.4, 0.4, 4.4, 0x77756c, -2, 2.6, -9); for (let i = 0; i < 5; i++) k.add(new THREE.IcosahedronGeometry(0.9, 0), 0x4a5a32, -4 + i * 1.1, 2.9, -9, 0, 0, 0, 1.2, 0.4, 1); k.cyl(0.08, 0.08, 12, 6, 0xcfcab8, 9, 6, 8); }
  return k.parts.length ? k.geo() : null;
}
export function derrickModel() { const k = new Kit(); for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) k.box(0.16, 9, 0.16, 0x4a3a2a, a * 0.55, 4.5, b * 0.55, b * 0.15, 0, -a * 0.15); for (let i = 0; i < 5; i++) k.box(2.6 - i * 0.45, 0.08, 0.08, 0x4a3a2a, 0, 1 + i * 1.8, 1.2 - i * 0.2); k.box(1.4, 0.8, 1, 0x3a3a34, 2, 0.4, 0); barrels(k, -2.2, 1.5, 8); k.cyl(0.1, 0.1, 3, 6, 0x2a2a26, 1.2, 0.3, 0, 0, 0, Math.PI / 2); return k.geo(); }
export function dropModel(kind) {
  const k = new Kit();
  if (kind === 'ammo') { crates(k, 0, 0, 9, 1); crates(k, 2.5, 1.5, 4, 3); k.sph(2.2, 0xd8d0b0, -2.2, 0.2, -1.6, 1.2, 0.35, 1, 12, 6, 0, Math.PI / 2); for (let i = 0; i < 5; i++) k.cyl(0.01, 0.01, 2.6, 3, 0xbab4a0, -1.2 + i * 0.3, 0.6, -0.8, 0.9, i * 0.3, 0); }
  else { barrels(k, 0, 0, 12); barrels(k, 2, -1.5, 6); k.box(2.4, 0.08, 2, CANVAS, -1.8, 1.1, 1.2, 0.2, 0, 0.1); }
  return k.geo();
}
export function lootModel() { const k = new Kit(); k.box(1.2, 0.8, 0.8, 0x6b5a34, 0, 0.4, 0); k.box(1.22, 0.1, 0.82, 0xc8b040, 0, 0.55, 0); k.box(0.1, 0.82, 0.82, 0x4a3a20, 0.4, 0.4, 0); k.box(0.1, 0.82, 0.82, 0x4a3a20, -0.4, 0.4, 0); return k.geo(); }
export function treeGeo(kind) {
  const k = new Kit();
  if (kind === 'pine') { k.cyl(0.18, 0.25, 2.2, 6, 0x4a3524, 0, 1.1, 0); for (let i = 0; i < 4; i++) k.add(new THREE.ConeGeometry(2.0 - i * 0.42, 2.6, 8), mix(0x2e4a2a, 0x3d5a32, i / 4), 0, 2.4 + i * 1.35, 0); }
  else if (kind === 'palm') { for (let i = 0; i < 6; i++) k.cyl(0.18, 0.22, 1.2, 6, 0x6a5a40, i * 0.12, 0.6 + i * 1.15, 0, 0, 0, -0.08); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; k.box(0.5, 0.06, 3.2, 0x4a6a2a, Math.sin(a) * 1.4 + 0.7, 7.1, Math.cos(a) * 1.4, -0.45 * Math.cos(a), a, 0.45 * Math.sin(a)); } }
  else if (kind === 'olive') { k.cyl(0.2, 0.32, 1.6, 6, 0x5a4a38, 0, 0.8, 0); k.add(new THREE.IcosahedronGeometry(1.8, 1), 0x6a7a4a, 0, 2.6, 0, 0, 0, 0, 1.3, 0.75, 1.3); }
  else if (kind === 'scrub') { k.add(new THREE.IcosahedronGeometry(0.9, 0), 0x5a5a3a, 0, 0.5, 0, 0, 0, 0, 1.4, 0.7, 1.2); }
  else { k.cyl(0.25, 0.35, 3, 6, 0x4a3828, 0, 1.5, 0); k.add(new THREE.IcosahedronGeometry(2.2, 1), 0x3d5a2a, 0, 4.4, 0, 0, 0, 0, 1, 0.9, 1); k.add(new THREE.IcosahedronGeometry(1.5, 1), 0x4a6630, 1.2, 3.6, 0.5); k.add(new THREE.IcosahedronGeometry(1.4, 1), 0x35502a, -1, 3.8, -0.6); }
  return k.geo();
}
export function houseGeo(kind, i) {
  const k = new Kit(), w = 6 + (i % 3) * 1.5, d = 5 + (i % 2) * 1.5;
  if (kind === 'city') {
    const h = 6 + (i % 4) * 3, c = [0x8a7a6a, 0x7a7266, 0x9a8a72, 0x6e6a62][i % 4];
    k.box(w, h, d, c, 0, h / 2, 0); for (let f = 0; f < h / 3 - 1; f++) for (let j = 0; j < 3; j++) { k.box(0.8, 1.2, 0.1, 0x1e1c1a, -w / 3 + j * w / 3, 2 + f * 3, d / 2 + 0.02); k.box(0.1, 1.2, 0.8, 0x1e1c1a, w / 2 + 0.02, 2 + f * 3, -d / 3 + j * d / 3); }
    for (let j = 0; j < 5; j++) k.box(1 + (j % 2), 0.8 + (j * 37 % 3), 1.2, c, -w / 2 + 0.6 + j * w / 5, h + 0.3, -d / 3 + (j % 3) * 0.6); // broken top
    for (let j = 0; j < 6; j++) k.box(0.8, 0.5, 0.7, shade(c, 0.8), -w / 2 + j * 1.4, 0.25, d / 2 + 1 + (j % 2), 0.3 * j, j, 0);
  } else if (kind === 'desert') { const h = 3.2; k.box(w, h, d, 0xd4c29a, 0, h / 2, 0); k.box(w + 0.3, 0.3, d + 0.3, 0xc8b48a, 0, h, 0); k.box(1, 2, 0.1, 0x3a2a20, 0, 1, d / 2 + 0.02); k.box(0.7, 0.7, 0.1, 0x2a2420, w / 3, 2.1, d / 2 + 0.02); }
  else if (kind === 'hut') { k.box(4, 2.2, 4, 0x8a6a44, 0, 1.6, 0); for (const [a, b] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) k.cyl(0.1, 0.1, 1.6, 5, 0x5a4028, a, 0.8, b); k.add(new THREE.ConeGeometry(3.6, 2.4, 4), 0xa08850, 0, 3.9, 0, 0, Math.PI / 4, 0); return k.geo(); }
  else { const h = 3.4, c = [0xd8cfb8, 0xb8a888, 0xc4b496][i % 3]; k.box(w, h, d, c, 0, h / 2, 0); gable(k, w, d, 2.2, [0x6a3a2a, 0x4a4040, 0x5a4a3a][i % 3], 0, h, 0, Math.PI / 2); for (let j = 0; j < 2; j++) k.box(0.9, 1, 0.1, 0x2a3036, -w / 4 + j * w / 2, 2, d / 2 + 0.02); k.box(1, 2, 0.1, 0x4a3020, 0, 1, -d / 2 - 0.02); k.box(0.8, 1.8, 0.8, shade(c, 0.85), w / 3, h + 1.4, 0); }
  return k.geo();
}
export function grassGeo(kind) { const k = new Kit();
  if (kind === 'rock') { k.add(new THREE.IcosahedronGeometry(0.5, 0), 0x7a7468, 0, 0.15, 0, 0, 0, 0, 1.3, 0.6, 1); k.add(new THREE.IcosahedronGeometry(0.3, 0), 0x6a645a, 0.5, 0.1, 0.2); }
  else for (let i = 0; i < 5; i++) { const a = i * 1.26; k.add(new THREE.ConeGeometry(0.07, 0.6 + (i % 3) * 0.15, 3), kind === 'dry' ? 0xa89a5a : 0x5a7a30, Math.cos(a) * 0.15, 0.3, Math.sin(a) * 0.15, Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3); }
  return k.geo(); }
export function hedgeGeo() { const k = new Kit(); k.add(new THREE.BoxGeometry(4.2, 2.4, 1.6, 3, 2, 1), 0x3a5428, 0, 1.2, 0); k.add(new THREE.IcosahedronGeometry(1.1, 0), 0x46602e, -1.2, 2.2, 0); k.add(new THREE.IcosahedronGeometry(1.0, 0), 0x34502a, 1.1, 2.3, 0.2); return k.geo(); }
export function hedgehogGeo() { const k = new Kit(); for (let i = 0; i < 3; i++) k.box(0.18, 2.2, 0.18, 0x3a3532, 0, 0.75, 0, i === 0 ? 0.95 : 0, i * 2.094, i === 0 ? 0 : 0.95); return k.geo(); }
export function rubbleGeo() { const k = new Kit(); for (let i = 0; i < 7; i++) k.box(0.6 + (i % 3) * 0.5, 0.3 + (i % 2) * 0.4, 0.8, mix(0x7a7268, 0x5a544c, i / 7), Math.cos(i * 2.3) * 1.2, 0.2, Math.sin(i * 2.3) * 1.2, i * 0.4, i, 0.2 * i); return k.geo(); }
export function ringGeo() { return new THREE.RingGeometry(0.92, 1.0, 40).rotateX(-Math.PI / 2); }
