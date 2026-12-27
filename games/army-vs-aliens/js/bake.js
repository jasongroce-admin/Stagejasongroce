// Sprite baking. Every unit, building and resource is modelled in 3D here, then rendered once at load
// into pixel-exact sprite sheets: 8 facings, each animation frame, hard edges, three-tone toon shading
// and a 1-pixel ink outline. The game then draws these sheets at whole-pixel scale, so nothing is blurry.
// The projection is oblique like the classic 2D strategy games: the ground stays square and height is drawn upward.
import * as THREE from 'three';
import { TEAM } from './data.js';

export const PPU = 64;      // pixels per tile (one world unit is one tile)
export const RISE = 0.8;    // how far up the screen one unit of height is drawn
const INK = [20, 16, 14];
const SS = 3;        // render at 3x and average down: smooth shading inside, hard clean edges outside
const ELEV = 40 * Math.PI / 180; // units are seen from a three-quarter angle so faces show

let R = null, scene = null, cam = null, grad = null;
function setup() {
  if (R) return;
  R = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setClearColor(0x000000, 0); R.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  const key = new THREE.DirectionalLight(0xfff0dc, 3.0); key.position.set(-0.7, 1.3, 1.0); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc8d8ff, 1.1); rim.position.set(0.8, 0.6, -1.0); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xdde6f0, 0x5a4a34, 1.15));
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50);
  cam.matrixAutoUpdate = false; cam.matrixWorldAutoUpdate = false;
}
// buildings: look straight down, then shear so height rises up the screen (the ground stays square)
function setView(cx, cy, w, h) {
  const V = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1);
  const S2 = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, -RISE, 1, 0, 0, 0, 0, 1);
  cam.matrixWorldInverse.copy(V).multiply(S2); cam.matrixWorld.copy(cam.matrixWorldInverse).invert();
  cam.left = cx - w / 2; cam.right = cx + w / 2; cam.top = -cy + h / 2; cam.bottom = -cy - h / 2; cam.near = -60; cam.far = 60; cam.updateProjectionMatrix();
}
// units: a real camera tilted down 40 degrees, so we see the front of a soldier, not just the top of his helmet
function unitView(ax, ay, cw, ch) {
  const m = new THREE.Matrix4().makeRotationX(-ELEV); cam.matrixWorld.copy(m); cam.matrixWorldInverse.copy(m).invert();
  cam.left = -ax / PPU; cam.right = (cw - ax) / PPU; cam.top = ay / PPU; cam.bottom = -(ch - ay) / PPU; cam.near = -60; cam.far = 60; cam.updateProjectionMatrix();
}
// ---------- modelling kit ----------
const mats = new Map();
function mat(col) { const k = col >>> 0; if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: k, roughness: 0.82, metalness: 0.05 })); return mats.get(k); }
const glows = new Map();
function glow(col) { if (!glows.has(col)) glows.set(col, new THREE.MeshBasicMaterial({ color: col })); return glows.get(col); }
function add(p, geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, emissive = false) { const m = new THREE.Mesh(geo, emissive ? glow(col) : mat(col)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); p.add(m); return m; }
const box = (p, w, h, d, c, x, y, z, rx, ry, rz, e) => add(p, new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz, e);
const cyl = (p, rt, rb, h, c, x, y, z, rx, ry, rz, seg = 10, e) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y, z, rx, ry, rz, e);
const sph = (p, r, c, x, y, z, sx = 1, sy = 1, sz = 1, e) => { const m = add(p, new THREE.SphereGeometry(r, 12, 9), c, x, y, z, 0, 0, 0, e); m.scale.set(sx, sy, sz); return m; };
const cone = (p, r, h, c, x, y, z, rx, ry, rz, seg = 8, e) => add(p, new THREE.ConeGeometry(r, h, seg), c, x, y, z, rx, ry, rz, e);
const piv = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

// ---------- humans ----------
// Modelled in metres with real proportions (head about 1/7.5 of the body), then scaled to the map.
// Faces have eyes, brows, nose, mouth and ears, and helmets sit above the brow so the face shows.
const SKIN = [0xe6b896, 0xc89270, 0x9c6a4a, 0x6a4430];
const HAIR = [0x3a2a1a, 0x1a1410, 0x6a4a2a, 0x2a2420];
const MS = 0.74; // world units per metre: a 1.8 m soldier stands about 1.26 tiles tall
const cap = (p, r, len, c, x, y, z, rx = 0, ry = 0, rz = 0) => add(p, new THREE.CapsuleGeometry(r, len, 5, 12), c, x, y, z, rx, ry, rz);
function limb(p, r1, r2, len, c) { const g = new THREE.CylinderGeometry(r1, r2, len, 12, 1); g.translate(0, -len / 2, 0); add(p, g, c); sph(p, r1, c, 0, 0, 0); sph(p, r2, c, 0, -len, 0); }
function torsoGeo(sw, ww, d, h) { // a chest that tapers from the shoulders to the waist
  const g = new THREE.CylinderGeometry(0.5, 0.42, h, 16, 4); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = Math.max(0, Math.min(1, p.getY(i) / h + 0.5)); const w = ww + (sw - ww) * Math.pow(y, 0.7); p.setX(i, p.getX(i) * w * 2); p.setZ(i, p.getZ(i) * d * 2 * (0.9 + 0.1 * y)); }
  g.computeVertexNormals(); g.translate(0, h / 2, 0); return g; }
function human(o) {
  const root = new THREE.Group(), body = piv(root), sc = (o.scale || 1);
  const m = piv(body); m.scale.setScalar(MS * sc);
  const uni = o.uni, dark = o.dark ?? 0x2a2a22, skin = o.skin ?? SKIN[0], boots = 0x2a221a, glove = o.glove ?? skin;
  const legs = [], arms = [];
  const pelvis = piv(m, 0, 0.96, 0); cap(pelvis, 0.15, 0.06, o.pants ?? uni, 0, -0.02, 0, 0, 0, Math.PI / 2);
  for (const sd of [-1, 1]) { const hip = piv(pelvis, 0.1 * sd, -0.02, 0); limb(hip, 0.085, 0.065, 0.44, o.pants ?? uni);
    const knee = piv(hip, 0, -0.44, 0); limb(knee, 0.062, 0.05, 0.4, o.pants ?? uni); add(knee, new THREE.CylinderGeometry(0.064, 0.07, 0.14, 10), boots, 0, -0.38, 0.0); box(knee, 0.11, 0.08, 0.27, boots, 0, -0.45, 0.05); legs.push({ hip, knee }); }
  const torso = piv(m, 0, 0.98, 0); add(torso, torsoGeo(0.2, 0.15, 0.115, 0.5), uni, 0, 0, 0);
  if (o.vest) { add(torso, torsoGeo(0.205, 0.165, 0.13, 0.36), o.vest, 0, 0.08, 0); for (const sd of [-1, 0, 1]) box(torso, 0.08, 0.1, 0.05, o.pouch ?? dark, sd * 0.1, 0.13, 0.13); }
  if (o.stripes) { box(torso, 0.42, 0.03, 0.27, 0xe8e8d8, 0, 0.22, 0); box(torso, 0.42, 0.03, 0.27, 0xe8e8d8, 0, 0.32, 0); }
  box(torso, 0.34, 0.05, 0.25, 0x3a3020, 0, 0.01, 0); box(torso, 0.05, 0.04, 0.02, 0x9a8a5a, 0, 0.01, 0.13);
  if (o.team) { box(torso, 0.025, 0.07, 0.06, o.team, -0.21, 0.4, 0.02); }
  const neck = piv(torso, 0, 0.5, 0); cyl(neck, 0.045, 0.05, 0.08, skin, 0, 0.03, 0);
  const head = piv(neck, 0, 0.17, 0); head.scale.setScalar(1.1);
  sph(head, 0.095, skin, 0, 0, 0, 0.92, 1.12, 1.0); sph(head, 0.07, skin, 0, -0.06, 0.02, 0.95, 0.75, 1.0); // skull and jaw
  sph(head, 0.022, skin, 0, -0.005, 0.095, 0.8, 1.1, 1.2); // nose
  for (const sd of [-1, 1]) { sph(head, 0.016, 0xf2eee6, 0.035 * sd, 0.025, 0.083, 1, 0.75, 0.6); sph(head, 0.009, 0x1a120c, 0.035 * sd, 0.025, 0.093, 1, 1, 0.6); box(head, 0.035, 0.008, 0.02, o.hair ?? HAIR[0], 0.035 * sd, 0.05, 0.088, 0, 0, -0.15 * sd); sph(head, 0.022, skin, 0.09 * sd, 0.0, 0, 0.5, 1, 0.8); }
  box(head, 0.04, 0.008, 0.01, 0x8a4a3a, 0, -0.06, 0.09); // mouth
  if (o.beard) sph(head, 0.075, o.hair ?? HAIR[0], 0, -0.075, 0.03, 0.95, 0.6, 0.9);
  if (!o.hat || o.hat === 'beret') sph(head, 0.1, o.hair ?? HAIR[0], 0, 0.035, -0.012, 0.95, 0.85, 1.0);
  hat(head, o.hat, o);
  for (const sd of [-1, 1]) { const sh = piv(torso, 0.215 * sd, 0.44, 0); sph(sh, 0.065, o.sleeve ?? uni, 0, 0, 0); limb(sh, 0.055, 0.045, 0.29, o.sleeve ?? uni);
    const el = piv(sh, 0, -0.29, 0); limb(el, 0.045, 0.036, 0.25, o.sleeve ?? uni); sph(el, 0.045, glove, 0, -0.29, 0.01, 0.8, 1.1, 1);
    if (o.band && sd > 0) cyl(sh, 0.058, 0.058, 0.05, o.band, 0, -0.12, 0); arms.push({ sh, el }); }
  if (o.back) o.back(torso);
  const gun = piv(torso, 0.08, 0.3, 0.2); if (o.gun) o.gun(gun);
  return { root, body, torso, head, neck, legs, arms, gun, s: MS * sc, kind: 'human', o, kneel: 0.34 * MS * sc };
}
function hat(h, k, o) {
  const dome = (r, col, sy = 0.78, y = 0.045) => { const g = new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55); g.scale(1, sy, 1.06); add(h, g, col, 0, y, -0.005); };
  if (k === 'helmet') { dome(0.125, o.helm ?? 0x4e5638); add(h, new THREE.TorusGeometry(0.118, 0.012, 6, 20), o.helm ?? 0x4e5638, 0, 0.04, -0.005, Math.PI / 2); box(h, 0.05, 0.04, 0.03, 0x1a1a1a, 0, 0.13, 0.1); for (const sd of [-1, 1]) box(h, 0.012, 0.09, 0.02, 0x2a2a20, 0.095 * sd, -0.02, 0.0); }
  else if (k === 'medic') { dome(0.125, 0xe8e6de); add(h, new THREE.TorusGeometry(0.118, 0.012, 6, 20), 0xd8d6ce, 0, 0.04, -0.005, Math.PI / 2); box(h, 0.08, 0.025, 0.01, 0xd01818, 0, 0.12, 0.11, -0.5); box(h, 0.025, 0.08, 0.01, 0xd01818, 0, 0.12, 0.11, -0.5); }
  else if (k === 'hardhat') { dome(0.12, 0xf07a10, 0.7, 0.05); add(h, new THREE.CylinderGeometry(0.15, 0.155, 0.015, 20), 0xf07a10, 0, 0.05, 0.015); box(h, 0.02, 0.05, 0.2, 0xffa030, 0, 0.12, 0); }
  else if (k === 'beret') { sph(h, 0.105, 0x9a1818, 0.02, 0.07, -0.01, 1.05, 0.38, 1.05); box(h, 0.025, 0.03, 0.01, 0xe8c040, -0.06, 0.07, 0.09); }
  else if (k === 'boonie') { dome(0.11, 0x5a6a30, 0.7, 0.05); add(h, new THREE.CylinderGeometry(0.17, 0.17, 0.012, 20), 0x5a6a30, 0, 0.05, 0); for (let i = 0; i < 9; i++) { const a = i * 0.7; box(h, 0.06, 0.012, 0.03, i % 2 ? 0x6a7038 : 0x46502a, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15, 0, a, 0.3); } }
}
// weapons, held forward along +z from the chest
const rifle = g => { box(g, 0.035, 0.06, 0.62, 0x26262a, 0, 0, 0.18); box(g, 0.03, 0.1, 0.045, 0x26262a, 0, -0.07, 0.08); box(g, 0.04, 0.07, 0.18, 0x3a3a3e, 0, -0.01, -0.12); box(g, 0.03, 0.03, 0.1, 0x111111, 0, 0.05, 0.12); cyl(g, 0.012, 0.012, 0.2, 0x111111, 0, 0.01, 0.55, Math.PI / 2); };
const lmg = g => { box(g, 0.05, 0.08, 0.7, 0x222224, 0, 0, 0.2); box(g, 0.1, 0.09, 0.1, 0x4a4a28, 0.06, -0.06, 0.08); box(g, 0.05, 0.08, 0.2, 0x2a2a2a, 0, -0.01, -0.15); cyl(g, 0.02, 0.02, 0.3, 0x111111, 0, 0.01, 0.6, Math.PI / 2); for (const sd of [-1, 1]) box(g, 0.012, 0.16, 0.012, 0x222222, 0.03 * sd, -0.08, 0.45, 0.5); box(g, 0.16, 0.02, 0.04, 0xc8a040, 0.08, -0.04, 0.05); };
const tube = g => { cyl(g, 0.07, 0.07, 1.0, 0x56643a, 0.02, 0.12, 0.05, Math.PI / 2, 0, 0, 14); cyl(g, 0.085, 0.07, 0.12, 0x3a4428, 0.02, 0.12, 0.6, Math.PI / 2, 0, 0, 14); box(g, 0.1, 0.12, 0.16, 0x2a2a2a, 0.02, 0.02, 0.1); box(g, 0.05, 0.06, 0.06, 0x101010, 0.1, 0.17, 0.05); };
const longRifle = g => { box(g, 0.035, 0.06, 0.95, 0x4a3a22, 0, 0, 0.28); cyl(g, 0.03, 0.03, 0.26, 0x101010, 0, 0.07, 0.15, Math.PI / 2, 0, 0, 10); cyl(g, 0.014, 0.014, 0.3, 0x111111, 0, 0.0, 0.85, Math.PI / 2); };
const pistol = g => { box(g, 0.035, 0.05, 0.2, 0x26262a, 0, 0, 0.05); box(g, 0.03, 0.08, 0.04, 0x26262a, 0, -0.05, -0.01); };
const wrench = g => { box(g, 0.03, 0.03, 0.42, 0x8a8a92, 0, 0, 0.1); add(g, new THREE.TorusGeometry(0.04, 0.015, 6, 12, 4.5), 0x8a8a92, 0, 0, 0.33, 0, Math.PI / 2, 0); };
const pack = col => t => { add(t, new THREE.BoxGeometry(0.3, 0.36, 0.14), col, 0, 0.3, -0.18); box(t, 0.26, 0.08, 0.06, 0x3a3a2a, 0, 0.18, -0.26); cyl(t, 0.05, 0.05, 0.28, 0x5a5a3a, 0, 0.5, -0.17, 0, 0, Math.PI / 2); };
const toolbag = t => { box(t, 0.28, 0.3, 0.14, 0x6a5030, 0, 0.3, -0.17); box(t, 0.03, 0.4, 0.03, 0x8a8a92, 0.09, 0.45, -0.2, 0.3); box(t, 0.12, 0.03, 0.06, 0x8a8a92, 0.12, 0.65, -0.26, 0.3); box(t, 0.4, 0.06, 0.28, 0x5a4020, 0, 0.02, 0); for (const sd of [-1, 1]) box(t, 0.06, 0.1, 0.06, 0x7a6040, 0.17 * sd, -0.04, 0.1); };
const ammo = t => { box(t, 0.34, 0.34, 0.18, 0x4a4a28, 0, 0.3, -0.2); for (const sd of [-1, 1]) box(t, 0.035, 0.6, 0.02, 0xc8a040, 0, 0.27, 0.135, 0, 0, 0.75 * sd); };
const medpack = t => { box(t, 0.3, 0.32, 0.14, 0xe8e6de, 0, 0.3, -0.18); box(t, 0.14, 0.04, 0.01, 0xd01818, 0, 0.32, -0.255); box(t, 0.04, 0.14, 0.01, 0xd01818, 0, 0.32, -0.255); };
const ghillie = t => { for (let i = 0; i < 22; i++) { const a = i * 2.39, r = 0.1 + (i % 4) * 0.05; box(t, 0.12, 0.03, 0.08, [0x4a5a28, 0x6a6a30, 0x3a4a20, 0x58602e][i % 4], Math.cos(a) * r, 0.2 + (i % 6) * 0.06, -0.12 - Math.abs(Math.sin(a)) * 0.06, 0.6, a, 0.3); } };
const coat = t => { const g = torsoGeo(0.22, 0.2, 0.135, 0.62); g.translate(0, -0.18, 0); add(t, g, 0x2e2c34, 0, 0, 0); for (const sd of [-1, 1]) box(t, 0.09, 0.03, 0.06, 0xe8c040, 0.19 * sd, 0.5, 0); for (let i = 0; i < 3; i++) sph(t, 0.012, 0xe8c040, 0.04, 0.32 - i * 0.1, 0.14); cyl(t, 0.03, 0.03, 0.07, 0x111111, -0.06, 0.38, 0.15, Math.PI / 2); cyl(t, 0.03, 0.03, 0.07, 0x111111, -0.12, 0.38, 0.15, Math.PI / 2); };

export function armyHuman(type, team) {
  const T = TEAM[team].main, uni = 0x5c6640, multicam = 0x7a7a58;
  const o = {
    engineer: { uni: 0x5a5a48, pants: 0x4a4a3c, vest: 0xf07010, stripes: true, hat: 'hardhat', gun: wrench, back: toolbag, team: T, glove: 0x8a6a3a, pouch: 0xb05010 },
    rifleman: { uni: multicam, vest: 0x5a6038, hat: 'helmet', gun: rifle, back: pack(0x5a6038), team: T, glove: 0x3a3428 },
    gunner: { uni: 0x5e6440, vest: 0x464c2c, hat: 'helmet', gun: lmg, back: ammo, scale: 1.08, team: T, band: 0xc02818, beard: true, glove: 0x2a2a22 },
    rocket: { uni: 0x9a8a64, vest: 0x7a6a48, hat: 'helmet', helm: 0x8a7a58, gun: tube, back: pack(0x6a5a3c), team: T, band: 0xe8b818, glove: 0x4a3a28 },
    sniper: { uni: 0x4e5a2a, hat: 'boonie', gun: longRifle, back: ghillie, team: T, glove: 0x3a4020 },
    medic: { uni, vest: 0xe0ded4, hat: 'medic', gun: pistol, back: medpack, team: T, band: 0xffffff },
    officer: { uni: 0x34343c, pants: 0x2a2a30, hat: 'beret', gun: pistol, back: coat, scale: 1.06, team: T, glove: 0x1a1a1a },
  }[type];
  const i = { engineer: 1, rifleman: 0, gunner: 2, rocket: 3, sniper: 0, medic: 1, officer: 2 }[type]; o.skin = SKIN[i]; o.hair = HAIR[i];
  return human(o);
}

// ---------- vehicles ----------
export function vehicle(type, team) {
  const root = new THREE.Group(), T = TEAM[team].main, D = TEAM[team].dark, body = piv(root), parts = { root, body, kind: 'vehicle', wheels: [], turret: null };
  const tan = 0x8a8460, ol = 0x5a6440, gr = 0x2a2a2a;
  if (type === 'jeep') {
    box(body, 0.8, 0.32, 1.35, ol, 0, 0.42, 0); box(body, 0.74, 0.3, 0.7, ol, 0, 0.72, -0.05); box(body, 0.66, 0.2, 0.04, 0x8ab0c0, 0, 0.75, 0.31); box(body, 0.82, 0.08, 0.3, 0x3a4028, 0, 0.6, 0.55);
    box(body, 0.84, 0.06, 1.38, D, 0, 0.3, 0); box(body, 0.2, 0.08, 0.02, T, 0, 0.47, 0.68);
    for (const [x, z] of [[-0.42, 0.45], [0.42, 0.45], [-0.42, -0.45], [0.42, -0.45]]) parts.wheels.push(cyl(body, 0.2, 0.2, 0.14, gr, x, 0.22, z, 0, 0, Math.PI / 2, 10));
    const tur = piv(body, 0, 0.88, -0.1); cyl(tur, 0.16, 0.18, 0.12, 0x3a4028, 0, 0.05, 0); box(tur, 0.05, 0.06, 0.5, gr, 0, 0.14, 0.25); box(tur, 0.22, 0.14, 0.04, 0x3a4028, 0, 0.16, 0.12); parts.turret = tur;
  } else if (type === 'tank') {
    box(body, 1.25, 0.34, 1.9, tan, 0, 0.45, 0); box(body, 1.32, 0.12, 1.98, 0x6a6448, 0, 0.62, 0); box(body, 0.32, 0.36, 2.02, gr, -0.55, 0.26, 0); box(body, 0.32, 0.36, 2.02, gr, 0.55, 0.26, 0);
    for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) parts.wheels.push(cyl(body, 0.13, 0.13, 0.05, 0x3a3a3a, sd * 0.72, 0.22, -0.75 + i * 0.37, 0, 0, Math.PI / 2, 8));
    box(body, 0.3, 0.06, 0.06, T, 0, 0.67, 0.95);
    const tur = piv(body, 0, 0.7, -0.12); box(tur, 0.9, 0.3, 1.0, tan, 0, 0.15, 0); box(tur, 0.7, 0.22, 0.3, tan, 0, 0.12, 0.6, -0.3); box(tur, 0.95, 0.06, 1.05, 0x6a6448, 0, 0.31, 0);
    cyl(tur, 0.06, 0.07, 1.3, 0x4a4630, 0, 0.17, 1.15, Math.PI / 2); cyl(tur, 0.09, 0.09, 0.18, 0x4a4630, 0, 0.17, 1.75, Math.PI / 2); cyl(tur, 0.09, 0.1, 0.1, 0x3a3a3a, 0.24, 0.36, -0.15); box(tur, 0.24, 0.1, 0.16, T, -0.3, 0.33, -0.3);
    parts.turret = tur;
  } else if (type === 'howitzer') { // modern rocket launcher truck
    box(body, 0.85, 0.3, 1.9, ol, 0, 0.42, 0); box(body, 0.82, 0.42, 0.55, ol, 0, 0.72, 0.68); box(body, 0.7, 0.18, 0.04, 0x8ab0c0, 0, 0.78, 0.96); box(body, 0.88, 0.06, 1.92, D, 0, 0.29, 0); box(body, 0.2, 0.08, 0.02, T, 0, 0.5, 0.96);
    for (const z of [0.65, -0.15, -0.65]) for (const sd of [-1, 1]) parts.wheels.push(cyl(body, 0.2, 0.2, 0.14, gr, sd * 0.45, 0.22, z, 0, 0, Math.PI / 2, 10));
    const tur = piv(body, 0, 0.62, -0.35); box(tur, 0.75, 0.42, 1.05, 0x6a7448, 0, 0.32, 0.1, -0.35); for (let i = 0; i < 6; i++) cyl(tur, 0.07, 0.07, 0.04, 0x1a1a1a, -0.22 + (i % 3) * 0.22, 0.42 - Math.floor(i / 3) * 0.18 + 0.12, 0.64, Math.PI / 2 - 0.35); parts.turret = tur;
  } else if (type === 'stealth') {
    const sh = new THREE.Shape([new THREE.Vector2(0, 1.25), new THREE.Vector2(1.05, -0.55), new THREE.Vector2(0.35, -0.35), new THREE.Vector2(0, -0.7), new THREE.Vector2(-0.35, -0.35), new THREE.Vector2(-1.05, -0.55)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1 }); g.rotateX(Math.PI / 2); add(body, g, 0x3a3e48, 0, 1.4, 0);
    box(body, 0.22, 0.12, 0.6, 0x2a2e38, 0, 1.42, 0.25); box(body, 0.16, 0.06, 0.3, 0x6a90b0, 0, 1.48, 0.45); box(body, 0.04, 0.3, 0.24, 0x2a2e38, -0.25, 1.55, -0.45, 0, 0, -0.4); box(body, 0.04, 0.3, 0.24, 0x2a2e38, 0.25, 1.55, -0.45, 0, 0, 0.4);
    box(body, 0.3, 0.02, 0.1, T, -0.55, 1.45, -0.3); box(body, 0.3, 0.02, 0.1, T, 0.55, 1.45, -0.3); parts.air = true;
  } else if (type === 'recon') { // small propeller scout plane, high wings, bright stripes so it is easy to spot
    box(body, 0.2, 0.2, 1.2, 0xc8c8b8, 0, 1.6, 0); box(body, 1.8, 0.04, 0.3, 0xc8c8b8, 0, 1.74, 0.1); box(body, 0.6, 0.03, 0.2, 0xc8c8b8, 0, 1.64, -0.55); box(body, 0.03, 0.22, 0.2, 0xc8c8b8, 0, 1.76, -0.55);
    box(body, 0.16, 0.1, 0.25, 0x6a90b0, 0, 1.73, 0.25); box(body, 0.3, 0.05, 0.31, T, -0.7, 1.77, 0.1); box(body, 0.3, 0.05, 0.31, T, 0.7, 1.77, 0.1); cyl(body, 0.04, 0.04, 0.6, 0x2a2a2a, 0, 1.6, 0.63, 0, 0, 0, 6); parts.wheels.push(body.children[body.children.length - 1]); parts.air = true;
  }
  return parts;
}

// ---------- aliens ----------
const AP = 0x7a3a9a, AL = 0xb070d0, AG = 0x8ae040, BONE = 0xd8d0b8;
export function alien(type, team) {
  const root = new THREE.Group(), T = TEAM[team].main, body = piv(root), p = { root, body, kind: 'alien', legs: [], arms: [], type };
  const eye = (g, x, y, z, r = 0.04, c = 0xff3030) => sph(g, r, c, x, y, z, 1, 1, 1, true);
  if (type === 'drone') { // small floating beetle
    const b = piv(body, 0, 0.5, 0); p.float = b; sph(b, 0.24, 0xc8b858, 0, 0, 0, 1.1, 0.8, 1.3); sph(b, 0.15, AG, 0, 0.1, -0.15, 1, 1, 1, true); eye(b, -0.08, 0.05, 0.26); eye(b, 0.08, 0.05, 0.26);
    for (const sd of [-1, 1]) { const m = piv(b, sd * 0.1, -0.05, 0.28); cone(m, 0.04, 0.18, 0x5a4a28, 0, 0, 0.08, Math.PI / 2, 0, -sd * 0.5); p.arms.push(m); }
    for (const sd of [-1, 1]) box(b, 0.3, 0.02, 0.18, 0xd0e8ff, sd * 0.25, 0.18, -0.02, 0, 0, sd * 0.3); box(b, 0.12, 0.04, 0.1, T, 0, 0.22, 0.05);
  } else if (type === 'skitter') { // low six-legged runner
    sph(body, 0.22, AP, 0, 0.32, -0.05, 1, 0.7, 1.4); sph(body, 0.15, AL, 0, 0.36, 0.3, 1, 0.9, 1.1); eye(body, -0.06, 0.42, 0.43); eye(body, 0.06, 0.42, 0.43); box(body, 0.1, 0.04, 0.2, T, 0, 0.47, -0.05);
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { const l = piv(body, sd * 0.15, 0.32, 0.18 - i * 0.2); box(l, 0.3, 0.04, 0.04, 0x4a2060, sd * 0.15, 0.06, 0, 0, 0, sd * 0.5); box(l, 0.04, 0.28, 0.04, 0x4a2060, sd * 0.3, -0.06, 0); p.legs.push(l); }
    for (const sd of [-1, 1]) { const m = piv(body, sd * 0.08, 0.34, 0.42); cone(m, 0.04, 0.22, BONE, 0, 0, 0.1, Math.PI / 2); p.arms.push(m); }
  } else if (type === 'spitter') { // upright with an acid sac
    sph(body, 0.2, 0x4a7a3a, 0, 0.55, 0, 1, 1.3, 1); sph(body, 0.22, AG, 0, 0.72, -0.2, 1, 1.1, 1, true); sph(body, 0.12, 0x5a8a44, 0, 0.98, 0.12, 1, 1, 1.4); eye(body, -0.05, 1.02, 0.28, 0.035, 0xffe040); eye(body, 0.05, 1.02, 0.28, 0.035, 0xffe040);
    box(body, 0.08, 0.08, 0.1, T, 0.18, 0.62, 0);
    for (const sd of [-1, 1]) { const l = piv(body, sd * 0.1, 0.38, 0); box(l, 0.07, 0.38, 0.08, 0x3a5a2a, 0, -0.18, 0.04); p.legs.push(l); }
    const neck = piv(body, 0, 0.9, 0.12); cone(neck, 0.05, 0.16, 0x5a8a44, 0, 0, 0.12, Math.PI / 2); p.arms.push(neck);
  } else if (type === 'brute') { // huge armoured smasher
    sph(body, 0.42, 0x6a4a5a, 0, 0.85, 0, 1.2, 1, 1); for (let i = 0; i < 4; i++) box(body, 0.8 - i * 0.1, 0.1, 0.4, BONE, 0, 1.05 + i * 0.06, -0.1 - i * 0.08, -0.3); sph(body, 0.2, 0x7a5a6a, 0, 0.95, 0.4); eye(body, -0.08, 1.0, 0.57, 0.05); eye(body, 0.08, 1.0, 0.57, 0.05);
    box(body, 0.22, 0.08, 0.1, T, 0, 1.3, -0.2);
    for (const sd of [-1, 1]) { const a = piv(body, sd * 0.5, 1.0, 0.1); box(a, 0.22, 0.7, 0.22, 0x5a3a4a, 0, -0.32, 0.05); box(a, 0.3, 0.2, 0.3, BONE, 0, -0.7, 0.1); p.arms.push(a); const l = piv(body, sd * 0.25, 0.5, -0.1); box(l, 0.22, 0.5, 0.24, 0x5a3a4a, 0, -0.25, 0); p.legs.push(l); }
  } else if (type === 'psion') { // floating with a glowing head
    const b = piv(body, 0, 0.15, 0); p.float = b; cone(b, 0.18, 0.8, 0x3a5a8a, 0, 0.55, 0, Math.PI); sph(b, 0.26, 0x8ae8ff, 0, 1.15, 0, 1, 1.15, 1, true); sph(b, 0.14, 0x3a5a8a, 0, 0.98, 0.15); eye(b, -0.08, 1.05, 0.22, 0.04, 0xffffff); eye(b, 0.08, 1.05, 0.22, 0.04, 0xffffff);
    box(b, 0.14, 0.05, 0.14, T, 0, 0.74, 0.12);
    for (const sd of [-1, 1]) { const a = piv(b, sd * 0.18, 0.78, 0); cyl(a, 0.03, 0.02, 0.5, 0x3a5a8a, 0, -0.22, 0.05, 0.3); p.arms.push(a); }
  } else if (type === 'stalker') { // lean mantis with a beam spine
    sph(body, 0.16, 0x2a2a3a, 0, 0.75, 0, 1, 1.6, 1); cone(body, 0.13, 0.32, 0x2a2a3a, 0, 1.12, 0.12, 1.3); eye(body, -0.05, 1.12, 0.24, 0.04); eye(body, 0.05, 1.12, 0.24, 0.04);
    cyl(body, 0.04, 0.04, 0.9, 0xff4060, 0, 1.0, -0.12, 0.25, 0, 0, 6, true); box(body, 0.1, 0.06, 0.06, T, 0, 0.9, 0.14);
    for (const sd of [-1, 1]) { const a = piv(body, sd * 0.14, 0.95, 0.1); box(a, 0.04, 0.04, 0.42, 0x3a3a4a, 0, 0, 0.2, -0.3); box(a, 0.03, 0.03, 0.36, BONE, 0, 0.08, 0.42, 0.5); p.arms.push(a); const l = piv(body, sd * 0.09, 0.55, 0); box(l, 0.05, 0.55, 0.05, 0x2a2a3a, 0, -0.27, 0); p.legs.push(l); }
  } else if (type === 'skimmer') { // manta-shaped hover raider
    const b = piv(body, 0, 0.6, 0); p.float = b; sph(b, 0.6, 0x5a3a7a, 0, 0, 0, 1.2, 0.25, 1); sph(b, 0.22, AG, 0, 0.1, -0.2, 1, 0.6, 1, true); sph(b, 0.18, 0x7a4a9a, 0, 0.05, 0.45, 1, 0.6, 1.3); eye(b, -0.08, 0.1, 0.62); eye(b, 0.08, 0.1, 0.62);
    box(b, 0.3, 0.04, 0.1, T, 0, 0.14, 0.2); for (const sd of [-1, 1]) cone(b, 0.05, 0.4, BONE, sd * 0.25, -0.02, 0.55, Math.PI / 2);
  } else if (type === 'behemoth') { // six-legged walking acid cannon
    sph(body, 0.62, 0x5a4a3a, 0, 1.0, 0, 1.2, 0.8, 1.5); for (let i = 0; i < 5; i++) box(body, 1.2 - i * 0.12, 0.12, 0.3, BONE, 0, 1.38 + Math.sin(i) * 0.04, -0.6 + i * 0.3); sph(body, 0.3, AG, 0, 1.3, -0.65, 1, 0.8, 1, true);
    const can = piv(body, 0, 1.15, 0.7); cyl(can, 0.14, 0.2, 0.7, 0x4a3a2a, 0, 0, 0.3, Math.PI / 2); sph(can, 0.12, AG, 0, 0, 0.66, 1, 1, 1, true); p.turret = can;
    eye(body, -0.2, 1.1, 0.88, 0.06); eye(body, 0.2, 1.1, 0.88, 0.06); box(body, 0.4, 0.08, 0.16, T, 0, 1.52, 0.1);
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { const l = piv(body, sd * 0.6, 0.9, 0.55 - i * 0.55); box(l, 0.5, 0.12, 0.12, 0x4a3a2a, sd * 0.22, 0.05, 0, 0, 0, sd * 0.5); box(l, 0.12, 0.85, 0.12, 0x4a3a2a, sd * 0.45, -0.4, 0); p.legs.push(l); }
  } else if (type === 'mortar') { // crab with a spore tube
    sph(body, 0.48, 0x6a5a3a, 0, 0.6, 0, 1.3, 0.6, 1.1); const can = piv(body, 0, 0.9, -0.1); cyl(can, 0.2, 0.26, 0.6, 0x5a4a30, 0, 0.25, 0.1, -0.6); sph(can, 0.18, 0xe0c040, 0, 0.5, 0.26, 1, 0.6, 1, true); p.turret = can;
    eye(body, -0.12, 0.72, 0.5); eye(body, 0.12, 0.72, 0.5); box(body, 0.3, 0.08, 0.14, T, 0, 0.95, -0.4);
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { const l = piv(body, sd * 0.45, 0.55, 0.35 - i * 0.35); box(l, 0.5, 0.08, 0.08, 0x4a3a28, sd * 0.2, 0, 0, 0, 0, sd * 0.4); box(l, 0.08, 0.5, 0.08, 0x4a3a28, sd * 0.42, -0.25, 0); p.legs.push(l); }
  } else if (type === 'wasp') { // big flying wasp
    const b = piv(body, 0, 1.5, 0); p.float = b; sph(b, 0.22, 0x2a2a2a, 0, 0, 0.2, 1, 0.9, 1.2); sph(b, 0.3, 0xe0b020, 0, -0.05, -0.35, 0.9, 0.8, 1.4); for (let i = 0; i < 3; i++) box(b, 0.5, 0.06, 0.08, 0x1a1a1a, 0, 0.12, -0.2 - i * 0.18); sph(b, 0.15, 0x2a2a2a, 0, 0.03, 0.5); eye(b, -0.08, 0.06, 0.6, 0.06); eye(b, 0.08, 0.06, 0.6, 0.06);
    cone(b, 0.06, 0.3, 0x1a1a1a, 0, -0.08, -0.85, -Math.PI / 2); for (const sd of [-1, 1]) { const w = piv(b, sd * 0.15, 0.15, 0.15); box(w, 0.9, 0.02, 0.36, 0xc8e0ff, sd * 0.45, 0, 0); p.arms.push(w); } box(b, 0.14, 0.04, 0.16, T, 0, 0.2, 0.2);
  } else if (type === 'eye') { // floating eyeball scout with trailing tendrils
    const b = piv(body, 0, 1.6, 0); p.float = b; sph(b, 0.32, 0xe8d8e0, 0, 0, 0); sph(b, 0.16, 0x40d0ff, 0, 0.02, 0.22, 1, 1, 0.6, true); sph(b, 0.08, 0x101010, 0, 0.02, 0.3, 1, 1, 0.5);
    box(b, 0.12, 0.05, 0.12, T, 0, 0.3, 0); for (let i = 0; i < 4; i++) { const a = piv(b, Math.cos(i * 1.57) * 0.15, -0.2, Math.sin(i * 1.57) * 0.15 - 0.1); cyl(a, 0.03, 0.01, 0.5, 0xb05a90, 0, -0.22, -0.1, 0.4); p.legs.push(a); }
  } else if (type === 'overseer') { // floating brain with tentacles and a crown
    const b = piv(body, 0, 0.4, 0); p.float = b; sph(b, 0.42, 0xd07ab0, 0, 0.9, 0, 1, 0.9, 1.1); for (let i = 0; i < 5; i++) box(b, 0.04, 0.2, 0.7, 0xa04a80, -0.24 + i * 0.12, 1.18, 0, 0, 0, 0);
    for (let i = 0; i < 5; i++) cone(b, 0.06, 0.28, 0xf0c040, Math.cos(i * 1.256) * 0.3, 1.28, Math.sin(i * 1.256) * 0.3, 0, 0, 0, 6, true); eye(b, -0.12, 0.85, 0.42, 0.07, 0xffe060); eye(b, 0.12, 0.85, 0.42, 0.07, 0xffe060);
    box(b, 0.18, 0.06, 0.18, T, 0, 0.5, 0.3); for (let i = 0; i < 6; i++) { const a = piv(b, Math.cos(i) * 0.22, 0.55, Math.sin(i) * 0.22); cyl(a, 0.05, 0.02, 0.6, 0xb05a90, 0, -0.28, 0); p.legs.push(a); }
  }
  return p;
}

// ---------- posing ----------
// anim: 'idle' | 'walk' | 'shoot' | 'work' | 'die'. f: frame index within the anim.
export function pose(m, type, anim, f, n) {
  const t = n > 1 ? f / n : 0, ph = t * Math.PI * 2;
  if (m.kind === 'human') {
    const [L, Rr] = m.legs, [aL, aR] = m.arms; m.body.rotation.set(0, 0, 0); m.body.position.set(0, 0, 0); m.torso.rotation.set(0, 0, 0); m.neck.rotation.set(0, 0, 0);
    for (const l of m.legs) { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); } for (const a of m.arms) { a.sh.rotation.set(0, 0, 0); a.el.rotation.set(0, 0, 0); } m.gun.rotation.set(0, 0, 0); m.gun.position.set(0.08, 0.3, 0.2);
    const heavy = type === 'rocket', light = type === 'medic' || type === 'officer' || type === 'engineer';
    const aim = () => { aR.sh.rotation.set(-1.25, 0, 0.15); aR.el.rotation.x = -0.35; aL.sh.rotation.set(-1.35, 0, -0.55); aL.el.rotation.x = -0.25; m.gun.position.set(0.06, 0.4, 0.22); m.neck.rotation.x = 0.1; };
    const port = () => { aR.sh.rotation.set(-0.45, 0, 0.1); aR.el.rotation.x = -1.0; aL.sh.rotation.set(-0.55, 0, -0.45); aL.el.rotation.x = -1.1; m.gun.rotation.set(-0.55, 0.25, 0); m.gun.position.set(0.04, 0.25, 0.2); };
    const shoulder = () => { aR.sh.rotation.set(-0.9, 0, 0.1); aR.el.rotation.x = -0.7; aL.sh.rotation.set(-1.35, 0, -0.35); aL.el.rotation.x = -0.25; m.gun.position.set(0.12, 0.52, 0.0); };
    const relaxed = () => { aR.sh.rotation.set(-0.25, 0, 0.12); aR.el.rotation.x = -0.4; aL.sh.rotation.set(0.05, 0, -0.1); aL.el.rotation.x = -0.15; m.gun.position.set(0.18, 0.05, 0.12); m.gun.rotation.set(1.2, 0, 0); };
    const hold = heavy ? shoulder : light ? relaxed : port;
    if (anim === 'idle') { hold(); L.hip.rotation.set(0, 0, 0.04); Rr.hip.rotation.set(0, 0, -0.04); }
    else if (anim === 'walk') { const sw = Math.sin(ph); L.hip.rotation.x = sw * 0.55; Rr.hip.rotation.x = -sw * 0.55; L.knee.rotation.x = Math.max(0, -sw) * 0.9 + 0.05; Rr.knee.rotation.x = Math.max(0, sw) * 0.9 + 0.05; m.body.position.y = Math.abs(Math.cos(ph)) * 0.02; hold(); m.torso.rotation.x = 0.07; if (light) { aL.sh.rotation.x = -sw * 0.45; if (!heavy && type !== 'engineer') aR.sh.rotation.x = sw * 0.3 - 0.2; } }
    else if (anim === 'shoot') { const kneel = type === 'rifleman' || type === 'rocket' || type === 'sniper';
      if (kneel) { m.body.position.y = -m.kneel; L.hip.rotation.x = -1.45; L.knee.rotation.x = 1.5; Rr.hip.rotation.x = 0.15; Rr.knee.rotation.x = 1.55; m.torso.rotation.x = 0.1; }
      else { L.hip.rotation.x = -0.3; Rr.hip.rotation.x = 0.25; Rr.knee.rotation.x = 0.15; m.torso.rotation.x = 0.05; }
      if (heavy) shoulder(); else aim(); if (light) { aL.sh.rotation.set(0.1, 0, -0.15); aL.el.rotation.x = -0.3; aR.sh.rotation.set(-1.45, 0, 0.05); aR.el.rotation.x = 0; m.gun.position.set(0.2, 0.42, 0.45); } if (f === 1) { m.gun.position.z -= 0.05; m.torso.rotation.x -= 0.08; aR.sh.rotation.x += 0.08; } }
    else if (anim === 'work') { const sw = Math.sin(ph); aR.sh.rotation.x = -1.7 + sw * 0.9; aR.el.rotation.x = -0.4; aL.sh.rotation.x = -1.3 + sw * 0.7; aL.el.rotation.x = -0.4; m.torso.rotation.x = 0.3 + sw * 0.12; L.hip.rotation.x = -0.35; Rr.hip.rotation.x = 0.3; L.knee.rotation.x = 0.3; m.gun.rotation.x = -0.6 + sw * 0.6; m.gun.position.set(0.1, 0.35, 0.25); }
    else if (anim === 'die') { const k = Math.min(1, (f + 1) / n); m.body.rotation.x = -k * 1.45; m.body.position.set(0, 0.08 * k, -0.15 * k); aR.sh.rotation.x = -k * 2.6; aL.sh.rotation.x = -k * 2.3; L.hip.rotation.x = k * 0.3; Rr.knee.rotation.x = k * 0.4; }
  } else if (m.kind === 'vehicle') {
    m.body.position.set(0, 0, 0); m.body.rotation.set(0, 0, 0); if (m.turret) m.turret.rotation.set(0, 0, 0);
    if (anim === 'walk') { m.body.position.y = (f % 2) * 0.02; for (const w of m.wheels) w.rotation.x = ph; if (m.air) m.body.rotation.z = Math.sin(ph) * 0.05; }
    if (anim === 'shoot' && f === 1 && m.turret) m.turret.position.z -= 0.06;
    if (anim === 'shoot' && f === 0 && m.turret) m.turret.position.z = m.turret.userData.z0 ?? m.turret.position.z;
    if (anim === 'die') { m.body.rotation.z = (f + 1) / n * 0.25; m.body.position.y = -(f + 1) / n * 0.12; }
  } else if (m.kind === 'alien') {
    m.body.position.set(0, 0, 0); m.body.rotation.set(0, 0, 0); if (m.float) m.float.position.y = m.float.userData.y0 ?? (m.float.userData.y0 = m.float.position.y);
    const sw = Math.sin(ph), cw = Math.cos(ph);
    if (m.float) m.float.position.y = m.float.userData.y0 + (anim === 'die' ? -m.float.userData.y0 * (f + 1) / n * 0.8 : sw * 0.05);
    m.legs.forEach((l, i) => { l.rotation.set(anim === 'walk' ? Math.sin(ph + i * 2.1) * 0.45 : 0, 0, 0); });
    m.arms.forEach((a, i) => { a.rotation.set(0, 0, 0); if (anim === 'shoot' || anim === 'work') a.rotation.x = (f % 2 ? -0.9 : 0.3) * (i % 2 ? 1 : 0.8); if (m.type === 'wasp') a.rotation.z = (i ? 1 : -1) * (f % 2 ? 0.5 : -0.3); });
    if (m.type === 'drone' || m.type === 'skitter' || m.type === 'spitter' || m.type === 'stalker') m.body.position.y += anim === 'walk' ? Math.abs(cw) * 0.03 : 0;
    if (anim === 'shoot' && f === 1) m.body.position.z -= 0.04;
    if (anim === 'die') { const k = (f + 1) / n; m.body.rotation.z = k * 1.2; m.body.position.y -= k * 0.15; m.body.scale.set(1, 1 - k * 0.3, 1); } else m.body.scale.set(1, 1, 1);
  }
}
// fix the human carry/tube helpers (carry is const above)
export const ANIMS = { idle: 1, walk: 4, shoot: 2, work: 2, die: 3 };
const ANIM_LIST = Object.entries(ANIMS);

// ---------- pixel post-processing ----------
function inkify(img, w, h, inner = true) {
  const d = img.data, A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : d[(y * w + x) * 4 + 3];
  for (let i = 0; i < d.length; i += 4) { d[i + 3] = d[i + 3] > 100 ? 255 : 0; }
  const out = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4;
    if (!d[i + 3]) { if (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)) { out[i] = INK[0]; out[i + 1] = INK[1]; out[i + 2] = INK[2]; out[i + 3] = 255; } continue; }
    if (inner) { // darken where two colours meet steeply, giving a hand-inked feel
      const j = (y * w + x + 1) * 4, k = ((y + 1) * w + x) * 4; let e = 0;
      if (x + 1 < w && d[j + 3]) e = Math.max(e, Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2]));
      if (y + 1 < h && d[k + 3]) e = Math.max(e, Math.abs(d[i] - d[k]) + Math.abs(d[i + 1] - d[k + 1]) + Math.abs(d[i + 2] - d[k + 2]));
      if (e > 170) { out[i] = out[i] * 0.55; out[i + 1] = out[i + 1] * 0.55; out[i + 2] = out[i + 2] * 0.6; }
    } }
  img.data.set(out); return img;
}
// average SSxSS blocks into one pixel. Colour is weighted by coverage; a pixel is solid when at least half covered.
function downsample(src, W, H) { const w = W / SS, h = H / SS, out = new ImageData(w, h), s = src.data, d = out.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 0, g = 0, b = 0, a = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const k = ((y * SS + j) * W + x * SS + i) * 4, al = s[k + 3]; r += s[k] * al; g += s[k + 1] * al; b += s[k + 2] * al; a += al; }
    const o = (y * w + x) * 4; if (a >= 255 * SS * SS * 0.45) { d[o] = r / a; d[o + 1] = g / a; d[o + 2] = b / a; d[o + 3] = 255; } }
  return out; }
function bake2d(canvasW, canvasH, ink = true) { const cv = document.createElement('canvas'); cv.width = canvasW; cv.height = canvasH; const big = document.createElement('canvas'); big.width = canvasW * SS; big.height = canvasH * SS; const bx = big.getContext('2d'); bx.drawImage(R.domElement, 0, 0);
  const img = downsample(bx.getImageData(0, 0, big.width, big.height), big.width, big.height); if (ink) inkify(img, canvasW, canvasH, false); cv.getContext('2d').putImageData(img, 0, 0); return cv; }
// render one model into a cell grid: rows = 8 facings, cols = frames of all anims
function sheet(model, typeKey, cw, ch, ax, ay, opts = {}) {
  setup(); const dirs = opts.dirs ?? 8, anims = opts.anims ?? ANIM_LIST, cols = anims.reduce((s, a) => s + a[1], 0);
  const W = cw * cols, H = ch * dirs; R.setSize(W * SS, H * SS, false);
  scene.add(model.root); R.setScissorTest(true); R.setClearColor(0, 0); R.clear(); unitView(ax, ay, cw, ch);
  for (let d = 0; d < dirs; d++) { let c = 0;
    for (const [anim, n] of anims) for (let f = 0; f < n; f++, c++) {
      model.root.rotation.y = d * Math.PI / 4; pose(model, typeKey, anim, f, n);
      R.setViewport(c * cw * SS, (H - (d + 1) * ch) * SS, cw * SS, ch * SS); R.setScissor(c * cw * SS, (H - (d + 1) * ch) * SS, cw * SS, ch * SS); R.render(scene, cam);
    } }
  R.setScissorTest(false); scene.remove(model.root);
  const cv = bake2d(W, H);
  const frames = {}; let c = 0; for (const [anim, n] of anims) { frames[anim] = { c0: c, n }; c += n; }
  // how tall the idle frame stands above its feet, for health bars and muzzle flashes
  const px = cv.getContext('2d').getImageData(0, 0, cw, ch).data; let top = ay; for (let y = 0; y < ch; y++) { let hit = false; for (let x = 0; x < cw; x++) if (px[(y * cw + x) * 4 + 3]) { hit = true; break; } if (hit) { top = ay - y; break; } }
  return { img: cv, cw, ch, ax, ay, frames, dirs, top };
}

// ---------- buildings ----------
// built at the origin with the footprint spanning [0,size] on x and z
export function building(type, team, size) {
  const root = new THREE.Group(), T = TEAM[team].main, c = size / 2, g = piv(root, c, 0, c);
  const conc = 0xa8a294, conc2 = 0x8a8476, ol = 0x5a6440, tan = 0x9a8a64, steel = 0x7a8088, roof = 0x5a5e50, glass = 0x7ab0d0;
  const flag = (x, y, z) => { cyl(g, 0.025, 0.025, 1.4, 0x5a5a5a, x, y + 0.7, z); box(g, 0.45, 0.28, 0.02, T, x + 0.24, y + 1.25, z); };
  const crate = (x, z, col = 0x8a6a3a, s = 0.38) => { box(g, s, s, s, col, x, s / 2, z); box(g, s + 0.02, 0.05, s + 0.02, 0x5a4022, x, s * 0.5, z); };
  const drum = (x, z, col = 0x3a6a3a) => { cyl(g, 0.13, 0.13, 0.36, col, x, 0.18, z, 0, 0, 0, 10); cyl(g, 0.135, 0.135, 0.03, 0x2a2a2a, x, 0.3, z, 0, 0, 0, 10); };
  // alien helpers
  const blob = (x, y, z, r, col, sx = 1, sy = 1, sz = 1, e) => sph(g, r, col, x, y, z, sx, sy, sz, e);
  const AFL = 0x6a3a7a, AFL2 = 0x8a4a9a;
  switch (type) {
    case 'hq': { box(g, 3.2, 1.3, 2.6, conc, 0, 0.65, -0.2); box(g, 3.3, 0.12, 2.7, conc2, 0, 1.34, -0.2); box(g, 1.4, 0.7, 1.2, conc, -0.6, 1.75, -0.5); box(g, 1.5, 0.1, 1.3, conc2, -0.6, 2.12, -0.5);
      for (let i = 0; i < 4; i++) box(g, 0.45, 0.32, 0.04, glass, -1.2 + i * 0.8, 0.85, 1.11); box(g, 0.7, 0.9, 0.06, 0x4a4a50, 0.6, 0.45, 1.12); box(g, 3.4, 0.1, 0.6, T, 0, 1.18, 1.15);
      const dish = piv(g, 0.9, 1.9, -0.9); cyl(dish, 0.05, 0.08, 0.5, steel, 0, 0, 0); sph(dish, 0.38, 0xd0d0d0, 0, 0.35, 0.05, 1, 0.35, 1); cyl(g, 0.02, 0.02, 1.6, 0x3a3a3a, -1.2, 2.2, -0.9); flag(1.4, 1.4, 0.4);
      for (let i = 0; i < 6; i++) box(g, 0.45, 0.22, 0.3, 0x9a8a5a, -1.6 + i * 0.6, 0.11, 1.65); break; }
    case 'tent': { const sh = new THREE.Shape([new THREE.Vector2(-0.85, 0), new THREE.Vector2(0, 1.0), new THREE.Vector2(0.85, 0)]); const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: false }); geo.translate(0, 0, -0.75); add(g, geo, ol, 0, 0, 0);
      box(g, 0.4, 0.55, 0.02, 0x2a2e20, 0, 0.27, 0.76); box(g, 1.75, 0.05, 0.08, T, 0, 0.05, 0.78); flag(0.75, 0, 0.7); break; }
    case 'farm': { for (let i = 0; i < 5; i++) { box(g, 2.6, 0.08, 0.32, 0x6a4a2a, -0.2, 0.04, -1.1 + i * 0.5); for (let j = 0; j < 7; j++) cone(g, 0.12, 0.28, 0x7ab040, -1.35 + j * 0.38, 0.22, -1.1 + i * 0.5, 0, 0, 0, 5); }
      cyl(g, 0.38, 0.38, 1.4, 0xb0a890, 1.2, 0.7, 0.9, 0, 0, 0, 12); cone(g, 0.42, 0.35, 0x8a3a2a, 1.2, 1.57, 0.9, 0, 0, 0, 12); box(g, 0.2, 0.05, 0.02, T, 1.2, 1.1, 1.29);
      for (let i = 0; i < 3; i++) box(g, 0.3, 0.22, 0.22, 0xc8b070, -1.2 + i * 0.35, 0.11, 1.3); break; }
    case 'depot': { // a fenced supply yard: crates, fuel drums and a shelter. Built to be recognised at once.
      for (const [x, z, w, d] of [[0, -1.45, 2.95, 0.04], [0, 1.45, 2.95, 0.04], [-1.45, 0, 0.04, 2.95], [1.45, 0.6, 0.04, 1.7]]) { box(g, w, 0.45, d, 0x9aa0a0, x, 0.23, z); }
      for (let i = 0; i < 8; i++) { cyl(g, 0.025, 0.025, 0.55, 0x6a6a6a, -1.45 + i * 0.41, 0.27, -1.45); }
      box(g, 1.5, 0.9, 1.1, steel, -0.6, 0.45, -0.75); box(g, 1.6, 0.08, 1.2, 0x5a6066, -0.6, 0.92, -0.75); box(g, 0.9, 0.6, 0.04, 0x3a3e44, -0.6, 0.3, -0.19);
      crate(-0.9, 0.3); crate(-0.5, 0.35); crate(-0.7, 0.75); crate(-0.7, 0.4, 0x8a6a3a, 0.3); box(g, 0.3, 0.3, 0.3, 0x8a6a3a, -0.68, 0.53, 0.36);
      for (const [x, z] of [[0.5, 0.4], [0.8, 0.4], [0.5, 0.75], [0.8, 0.75], [1.1, 0.4]]) drum(x, z); for (let i = 0; i < 4; i++) cyl(g, 0.1, 0.1, 1.0, 0x8a6a3a, 0.7, 0.1 + (i % 2) * 0.18, -0.55 + Math.floor(i / 2) * 0.22, Math.PI / 2, 0, Math.PI / 2, 8);
      box(g, 0.7, 0.4, 0.04, 0xf0c020, 0.6, 1.0, 1.45); box(g, 0.5, 0.06, 0.05, 0x2a2a2a, 0.6, 1.02, 1.48); cyl(g, 0.03, 0.03, 1.0, 0x5a5a5a, 0.6, 0.5, 1.45); flag(-1.3, 0, 1.3); break; }
    case 'barracks': { const q = new THREE.CylinderGeometry(1.1, 1.1, 2.6, 14, 1, false, 0, Math.PI); q.rotateZ(Math.PI / 2); q.rotateY(Math.PI / 2); add(g, q, 0x6a7254, 0, 0, -0.1);
      box(g, 1.8, 1.0, 0.06, 0x5a6248, 0, 0.5, 1.22); box(g, 0.6, 0.8, 0.04, 0x3a3e30, 0, 0.4, 1.26); box(g, 0.32, 0.25, 0.04, glass, -0.6, 0.6, 1.26); box(g, 0.32, 0.25, 0.04, glass, 0.6, 0.6, 1.26); box(g, 1.9, 0.1, 0.1, T, 0, 1.04, 1.24);
      for (let i = 0; i < 4; i++) box(g, 0.08, 0.25, 0.08, 0x5a5a5a, -1.2 + i * 0.8, 0.12, 1.45); flag(1.3, 0, 1.3); break; }
    case 'motor': { box(g, 3.5, 1.5, 2.6, 0x8a8a7a, 0, 0.75, -0.4); box(g, 3.6, 0.16, 2.8, roof, 0, 1.56, -0.4); for (let i = 0; i < 3; i++) { box(g, 0.95, 1.05, 0.04, 0x6a6a5a, -1.15 + i * 1.15, 0.52, 0.91); for (let j = 0; j < 5; j++) box(g, 0.95, 0.02, 0.05, 0x5a5a4a, -1.15 + i * 1.15, 0.15 + j * 0.2, 0.93); }
      box(g, 3.6, 0.12, 0.12, T, 0, 1.3, 0.92); for (let i = 0; i < 4; i++) box(g, 0.08, 0.02, 0.5, 0xe8e8e0, -1.55 + i * 1.05, 0.01, 1.4); cyl(g, 0.3, 0.3, 0.5, 0x8a3a2a, 1.5, 1.9, -1.2); flag(-1.6, 0, 1.6); break; }
    case 'workshop': { box(g, 2.4, 1.1, 2.0, 0x8a6a4a, -0.1, 0.55, -0.2); const sh = new THREE.Shape([new THREE.Vector2(-1.3, 0), new THREE.Vector2(0, 0.6), new THREE.Vector2(1.3, 0)]); const geo = new THREE.ExtrudeGeometry(sh, { depth: 2.1, bevelEnabled: false }); geo.translate(0, 0, -1.05); add(g, geo, 0x6a3a2a, -0.1, 1.1, -0.2);
      box(g, 0.8, 0.8, 0.04, 0x4a3a2a, -0.5, 0.4, 0.82); const gear = piv(g, 0.55, 0.75, 0.84); cyl(gear, 0.25, 0.25, 0.05, 0xd0a030, 0, 0, 0, Math.PI / 2, 0, 0, 8); cyl(gear, 0.1, 0.1, 0.07, 0x4a3a2a, 0, 0, 0, Math.PI / 2);
      box(g, 1.0, 0.5, 0.5, steel, 0.8, 0.25, 1.25); box(g, 0.2, 0.05, 0.02, T, -0.1, 1.05, 0.81); cyl(g, 0.12, 0.12, 0.7, 0x5a5a5a, -0.9, 1.6, -0.6); break; }
    case 'tower': { for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) box(g, 0.12, 2.3, 0.12, 0x7a5a3a, x, 1.15, z); for (let i = 0; i < 3; i++) box(g, 1.3, 0.06, 0.06, 0x6a4a2a, 0, 0.6 + i * 0.6, 0.6, 0, 0, 0.5 * (i % 2 ? 1 : -1));
      box(g, 1.6, 0.12, 1.6, 0x7a5a3a, 0, 2.3, 0); box(g, 1.6, 0.4, 0.08, 0x8a6a42, 0, 2.55, 0.78); box(g, 1.6, 0.4, 0.08, 0x8a6a42, 0, 2.55, -0.78); box(g, 0.08, 0.4, 1.6, 0x8a6a42, 0.78, 2.55, 0); box(g, 0.08, 0.4, 1.6, 0x8a6a42, -0.78, 2.55, 0);
      const sh = new THREE.ConeGeometry(1.2, 0.5, 4); sh.rotateY(Math.PI / 4); add(g, sh, roof, 0, 3.2, 0); for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) box(g, 0.06, 0.6, 0.06, 0x6a4a2a, x, 2.95, z); box(g, 1.62, 0.12, 0.1, T, 0, 2.78, 0.8); break; }
    case 'bunker': { box(g, 1.8, 0.8, 1.8, 0x9a968a, 0, 0.4, 0); box(g, 1.6, 0.25, 1.6, 0x8a867a, 0, 0.92, 0); box(g, 1.3, 0.14, 0.06, 0x1a1a1a, 0, 0.6, 0.9); box(g, 0.06, 0.14, 1.0, 0x1a1a1a, 0.9, 0.6, 0); box(g, 0.06, 0.14, 1.0, 0x1a1a1a, -0.9, 0.6, 0);
      for (let i = 0; i < 6; i++) box(g, 0.36, 0.2, 0.26, 0x9a8a5a, -0.9 + i * 0.36, 0.1, 1.05); box(g, 0.5, 0.08, 0.06, T, 0, 1.06, 0.8); break; }
    case 'sandbags': { for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) { const b = sph(g, 0.22, 0x9a8a5a - r * 0x040404, -0.3 + i * 0.3 + (r % 2) * 0.12, 0.12 + r * 0.17, 0, 1, 0.5, 0.7); } box(g, 0.1, 0.06, 0.06, T, 0.3, 0.55, 0.1); break; }
    case 'airstrip': { box(g, 3.8, 0.04, 1.1, 0x4a4a4a, 0, 0.02, 1.0); for (let i = 0; i < 6; i++) box(g, 0.35, 0.02, 0.06, 0xe8e8e0, -1.6 + i * 0.65, 0.05, 1.0);
      const q = new THREE.CylinderGeometry(1.0, 1.0, 1.9, 14, 1, false, 0, Math.PI); q.rotateZ(Math.PI / 2); q.rotateY(Math.PI / 2); add(g, q, 0x7a7e78, -0.6, 0, -0.75); box(g, 1.8, 0.9, 0.04, 0x3a3e40, -0.6, 0.45, 0.2); box(g, 1.9, 0.1, 0.1, T, -0.6, 0.98, 0.22);
      cyl(g, 0.05, 0.05, 1.6, 0x5a5a5a, 1.4, 0.8, -1.2); box(g, 0.5, 0.4, 0.4, 0xc8c8c0, 1.4, 1.7, -1.2); box(g, 0.52, 0.12, 0.42, glass, 1.4, 1.78, -1.2); break; }
    case 'launch': { box(g, 2.6, 0.2, 2.6, conc, 0, 0.1, 0); cyl(g, 0.6, 0.6, 0.1, 0x3a3a3a, 0, 0.25, 0, 0, 0, 0, 16);
      cyl(g, 0.3, 0.3, 2.6, 0xe8e8e8, 0, 1.6, 0, 0, 0, 0, 14); cone(g, 0.3, 0.6, 0xe8e8e8, 0, 3.2, 0, 0, 0, 0, 14); cyl(g, 0.31, 0.31, 0.12, 0x2a2a2a, 0, 2.2, 0, 0, 0, 0, 14); cyl(g, 0.31, 0.31, 0.2, T, 0, 1.0, 0, 0, 0, 0, 14);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; box(g, 0.05, 0.4, 0.3, 0x2a2a2a, Math.cos(a) * 0.32, 0.5, Math.sin(a) * 0.32, 0, -a, 0); }
      box(g, 0.25, 3.2, 0.25, 0xc04020, 0.9, 1.6, -0.6); for (let i = 0; i < 4; i++) box(g, 0.6, 0.06, 0.06, 0xc04020, 0.6, 0.8 + i * 0.7, -0.6); break; }
    // ---------- aliens ----------
    case 'core': { blob(0, 0.6, 0, 1.7, AFL, 1, 0.55, 1); blob(0, 1.35, -0.1, 1.1, AFL2, 1, 0.7, 1); blob(0, 2.0, -0.2, 0.55, 0xff70e0, 1, 1, 1, true);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; cone(g, 0.12, 1.1, BONE, Math.cos(a) * 1.55, 0.6, Math.sin(a) * 1.55, Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7, 6); }
      for (let i = 0; i < 4; i++) blob(Math.cos(i * 1.6) * 0.9, 1.0, Math.sin(i * 1.6) * 0.9 + 0.3, 0.14, 0xff70e0, 1, 1, 1, true); blob(0, 0.95, 1.2, 0.09, T, 1, 0.6, 1, true); break; }
    case 'nest': { for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.45 : 0; blob(Math.cos(a) * r, 0.3, Math.sin(a) * r, 0.3, 0xd8c8a0, 0.85, 1.2, 0.85); blob(Math.cos(a) * r, 0.45, Math.sin(a) * r + 0.1, 0.08, AG, 1, 1, 1, true); }
      blob(0, 0.05, 0, 0.9, AFL, 1, 0.12, 1); blob(0, 0.1, 0.75, 0.09, T, 1, 0.6, 1, true); break; }
    case 'pool': { blob(0, 0.05, 0, 1.4, 0x4a2a5a, 1, 0.1, 1); blob(0, 0.08, 0, 1.15, 0x9aff50, 1, 0.08, 0.95, true); for (let i = 0; i < 6; i++) { const a = i * 1.05; cone(g, 0.12, 0.6, AFL2, Math.cos(a) * 1.3, 0.3, Math.sin(a) * 1.3, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5, 6); }
      for (let i = 0; i < 4; i++) blob(-0.4 + i * 0.3, 0.12, -0.2 + (i % 2) * 0.4, 0.1, 0xd0ff90, 1, 0.6, 1, true); blob(0, 0.15, 1.35, 0.09, T, 1, 0.6, 1, true); break; }
    case 'harvester': { // the swarm's drop point: a gaping maw ringed by crystal and bone
      blob(0, 0.4, 0, 1.2, AFL, 1, 0.4, 1); blob(0, 0.7, 0.1, 0.55, 0x2a0a2a, 1, 0.5, 1); for (let i = 0; i < 6; i++) { const a = i * 1.05; cone(g, 0.1, 0.9, BONE, Math.cos(a) * 0.8, 0.9, Math.sin(a) * 0.8, Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3, 5); }
      for (const [x, z] of [[-1.1, 0.9], [1.1, 0.9], [1.1, -0.9]]) { cone(g, 0.18, 0.7, 0x60e8ff, x, 0.35, z, 0, 0, 0.2, 5, true); cone(g, 0.12, 0.5, 0x60e8ff, x + 0.2, 0.25, z - 0.1, 0, 0, -0.3, 5, true); }
      for (let i = 0; i < 3; i++) blob(-0.9 + i * 0.3, 0.15, -1.0, 0.18, 0x9aff50, 1, 0.7, 1, true); blob(0, 0.3, 1.25, 0.09, T, 1, 0.6, 1, true); break; }
    case 'pit': { blob(0, 0.15, 0, 1.4, 0x4a2a3a, 1, 0.2, 1); blob(0, 0.18, 0, 0.9, 0x1a0a14, 1, 0.1, 1); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const r = piv(g, Math.cos(a) * 1.05, 0.1, Math.sin(a) * 1.05); r.rotation.y = -a; box(r, 0.12, 1.2, 0.12, BONE, 0, 0.55, 0, 0, 0, -0.5); }
      blob(0, 0.3, 0, 0.25, AG, 1, 0.5, 1, true); blob(0, 0.2, 1.4, 0.09, T, 1, 0.6, 1, true); break; }
    case 'forge': { blob(0, 0.8, -0.3, 1.6, 0x5a3a4a, 1, 0.6, 0.9); blob(0, 0.6, 0.9, 0.7, 0x2a0a1a, 1, 0.7, 0.4); for (let i = 0; i < 5; i++) { box(g, 0.14, 1.8, 0.14, BONE, -1.2 + i * 0.6, 0.9, 0.9, 0, 0, 0.1 * (i - 2)); }
      blob(0, 1.7, -0.6, 0.35, 0xff8040, 1, 1, 1, true); blob(-1.0, 1.2, -0.8, 0.2, 0xff8040, 1, 1, 1, true); blob(1.0, 1.2, -0.8, 0.2, 0xff8040, 1, 1, 1, true); blob(0, 0.4, 1.6, 0.09, T, 1, 0.6, 1, true); break; }
    case 'chamber': { for (let i = 0; i < 6; i++) blob(Math.cos(i * 1.1) * (0.9 - i * 0.12), 0.5 + i * 0.22, Math.sin(i * 1.1) * (0.9 - i * 0.12), 0.6 - i * 0.07, i % 2 ? AFL : 0x9a5aa0, 1, 0.8, 1); blob(0, 1.9, 0, 0.22, 0x8ae8ff, 1, 1, 1, true); blob(0, 0.2, 1.2, 0.09, T, 1, 0.6, 1, true); break; }
    case 'spine': { blob(0, 0.3, 0, 0.7, AFL, 1, 0.5, 1); cone(g, 0.38, 2.6, 0x7a4a5a, 0, 1.5, 0, 0, 0, 0, 7); for (let i = 0; i < 7; i++) cone(g, 0.07, 0.5, BONE, Math.cos(i) * 0.25, 0.8 + i * 0.25, Math.sin(i) * 0.25, Math.sin(i) * 1.1, 0, -Math.cos(i) * 1.1, 5);
      blob(0, 2.6, 0, 0.16, 0xff4060, 1, 1, 1, true); blob(0, 0.4, 0.7, 0.09, T, 1, 0.6, 1, true); break; }
    case 'carapace': { blob(0, 0.4, 0, 0.95, 0x6a5a4a, 1, 0.55, 1); for (let i = 0; i < 4; i++) box(g, 1.7 - i * 0.2, 0.08, 0.3, BONE, 0, 0.55 + i * 0.12, -0.6 + i * 0.4, -0.2); box(g, 1.2, 0.12, 0.05, 0x1a0a10, 0, 0.45, 0.9); blob(0, 0.3, 0.95, 0.09, T, 1, 0.6, 1, true); break; }
    case 'wall': { blob(0, 0.35, 0, 0.5, 0x8a6a8a, 1, 0.75, 0.6); cone(g, 0.07, 0.4, BONE, -0.2, 0.75, 0, 0, 0, 0.3, 5); cone(g, 0.07, 0.4, BONE, 0.2, 0.75, 0, 0, 0, -0.3, 5); blob(0.3, 0.5, 0.2, 0.07, T, 1, 1, 1); break; }
    case 'roost': { blob(0, 1.0, -0.2, 1.5, 0xc8a050, 1, 0.75, 0.9); for (let i = 0; i < 7; i++) blob(Math.cos(i * 0.9) * 0.9, 0.8 + (i % 3) * 0.4, Math.sin(i * 0.9) * 0.6 + 0.5, 0.17, 0x2a1a0a, 1, 1, 0.5); for (let i = 0; i < 4; i++) box(g, 3.0, 0.08, 0.08, 0x8a6a30, 0, 0.6 + i * 0.4, 0.3 + (i % 2) * 0.2); blob(0, 0.4, 1.5, 0.09, T, 1, 0.6, 1, true); break; }
    case 'beacon': { blob(0, 0.3, 0, 1.0, AFL, 1, 0.4, 1); cone(g, 0.4, 3.2, 0x60e8ff, 0, 1.8, 0, 0, 0, 0, 6, true); cone(g, 0.2, 1.4, 0x60e8ff, 0.6, 0.8, 0.3, 0, 0, -0.4, 5, true); cone(g, 0.2, 1.2, 0x60e8ff, -0.55, 0.7, -0.3, 0, 0, 0.4, 5, true); for (let i = 0; i < 5; i++) cone(g, 0.08, 0.7, BONE, Math.cos(i * 1.25) * 0.9, 0.5, Math.sin(i * 1.25) * 0.9, 0, 0, 0, 5); blob(0, 0.3, 1.0, 0.09, T, 1, 0.6, 1, true); break; }
  }
  return { root, scaffold: null };
}

// construction look: a frame of scaffolding (army) or a growing cocoon (aliens)
export function site(side, size) {
  const root = new THREE.Group(), g = piv(root, size / 2, 0, size / 2), h = 0.9;
  if (side === 'army') { box(g, size * 0.9, 0.06, size * 0.9, 0x8a7a5a, 0, 0.03, 0); for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) if (i !== 1 || j !== 1) cyl(g, 0.04, 0.04, h, 0x8a8a90, (i - 1) * size * 0.4, h / 2, (j - 1) * size * 0.4, 0, 0, 0, 6);
    for (const z of [-0.4, 0.4]) box(g, size * 0.82, 0.05, 0.05, 0x8a8a90, 0, h * 0.7, z * size); for (let i = 0; i < 3; i++) box(g, 0.5, 0.3, 0.3, 0x8a6a3a, -size * 0.3 + i * 0.55, 0.15, size * 0.35); box(g, 0.6, 0.06, 0.35, 0xf0c020, size * 0.2, 0.06, -size * 0.2); }
  else { sph(g, size * 0.38, 0x7a4a8a, 0, 0.2, 0, 1, 0.35, 1); for (let i = 0; i < 5; i++) sph(g, 0.15, 0x9aff50, Math.cos(i * 1.25) * size * 0.25, 0.25, Math.sin(i * 1.25) * size * 0.25, 1, 1, 1, true); }
  return { root };
}

// ---------- resources and scenery ----------
export function tree(kind, v) {
  const root = new THREE.Group(), g = piv(root, 0.5, 0, 0.5), sc = 0.85 + (v % 3) * 0.1;
  cyl(g, 0.07 * sc, 0.1 * sc, 0.6 * sc, 0x5a3a22, 0, 0.3 * sc, 0);
  if (kind === 'pine') { const c = [0x2e5a2e, 0x3a6a34, 0x2a4e2a][v % 3]; for (let i = 0; i < 3; i++) cone(g, (0.48 - i * 0.12) * sc, 0.6 * sc, c, 0, (0.55 + i * 0.35) * sc, 0, 0, 0, 0, 7); }
  else if (kind === 'oak') { const c = [0x4a7a2e, 0x5a8a34, 0x3e6a28][v % 3]; sph(g, 0.42 * sc, c, 0, 0.95 * sc, 0, 1, 0.85, 1); sph(g, 0.28 * sc, c, 0.22 * sc, 0.8 * sc, 0.12 * sc); sph(g, 0.26 * sc, c, -0.2 * sc, 0.85 * sc, -0.1 * sc); }
  else if (kind === 'dead') { cyl(g, 0.04, 0.06, 0.8 * sc, 0x4a3a2a, 0, 0.7 * sc, 0); cyl(g, 0.03, 0.04, 0.4, 0x4a3a2a, 0.15, 0.9 * sc, 0, 0, 0, -0.8); cyl(g, 0.03, 0.04, 0.35, 0x4a3a2a, -0.12, 1.0 * sc, 0, 0, 0, 0.9); }
  else if (kind === 'stump') { /* trunk only */ g.children[0].scale.set(1.4, 0.35, 1.4); g.children[0].position.y = 0.1; }
  return { root };
}
export function oil(v) { const root = new THREE.Group(), g = piv(root, 1, 0, 1);
  sph(g, 0.85, 0x1a1a1a, 0, 0.02, 0, 1, 0.05, 0.8); box(g, 0.9, 0.12, 0.5, 0x5a5a5a, 0, 0.06, -0.1); for (const sd of [-1, 1]) box(g, 0.08, 0.9, 0.08, 0x7a7a7a, sd * 0.25, 0.5, -0.1, 0, 0, sd * 0.15);
  const beam = piv(g, 0, 0.95, -0.1); beam.rotation.x = -0.25 + v * 0.5; box(beam, 0.1, 0.12, 1.4, 0x3a5a8a, 0, 0, 0); box(beam, 0.16, 0.4, 0.12, 0x3a5a8a, 0, -0.15, 0.7); box(beam, 0.3, 0.2, 0.3, 0x6a6a6a, 0, -0.05, -0.65);
  cyl(g, 0.04, 0.04, 0.7 - v * 0.2, 0x8a8a8a, 0, 0.4, 0.6); return { root }; }
export function crystal(v) { const root = new THREE.Group(), g = piv(root, 1, 0, 1);
  sph(g, 0.8, 0x5a5a6a, 0, 0.05, 0, 1, 0.12, 0.9); const C = [0x40d8ff, 0x70f0ff, 0x30b0e0];
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + v, r = i ? 0.4 + (i % 3) * 0.12 : 0, h = (i ? 0.5 + (i % 2) * 0.3 : 1.2) * (1 - v * 0.15); cone(g, 0.13 + (i ? 0 : 0.06), h, C[i % 3], Math.cos(a) * r, h / 2, Math.sin(a) * r, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35, 5, true); }
  return { root }; }
export function rock(v) { const root = new THREE.Group(), g = piv(root, 0.5, 0, 0.5); const m = sph(g, 0.35 + (v % 2) * 0.1, 0x8a8478, 0, 0.12, 0, 1.2, 0.6, 1); m.rotation.y = v; sph(g, 0.18, 0x9a9488, 0.2, 0.1, 0.15, 1, 0.6, 1); return { root }; }

// one static image (no facings) for a building, resource or prop
function still(model, wTiles, hRise, pad = 6) {
  setup(); const cw = Math.ceil(wTiles * PPU + pad * 2), ch = Math.ceil(wTiles * PPU + hRise * RISE * PPU + pad * 2);
  R.setSize(cw * SS, ch * SS, false); scene.add(model.root); R.setScissorTest(false); R.setViewport(0, 0, cw * SS, ch * SS); R.setClearColor(0, 0); R.clear();
  const ax = pad, ay = ch - pad - wTiles * PPU;
  setView((cw / 2 - ax) / PPU, (ch / 2 - ay) / PPU, cw / PPU, ch / PPU); R.render(scene, cam); scene.remove(model.root);
  return { img: bake2d(cw, ch), ax, ay, w: cw, h: ch };
}

// ---------- public: bake everything a battle needs ----------
const SIZES = { human: [72, 96, 36, 80], big: [176, 160, 88, 104], air: [172, 196, 86, 154] };
export async function bakeAll(UNITS, BUILDINGS, sides, onProgress, lite) {
  setup(); const out = { units: {}, bldg: {}, site: {}, props: {} }; const jobs = [];
  for (const team of lite ? ['p'] : ['p', 'e']) { const fac = sides[team];
    for (const [k, u] of Object.entries(UNITS)) if (u.side === fac) jobs.push(() => {
      let m, sz;
      if (u.side === 'army' && !u.vehicle && !u.air) { m = armyHuman(k, team); sz = SIZES.human; }
      else if (u.side === 'army') { m = vehicle(k, team); sz = u.air ? SIZES.air : SIZES.big; }
      else { m = alien(k, team); sz = u.air ? SIZES.air : u.big ? SIZES.big : SIZES.human; }
      if (m.turret) m.turret.userData.z0 = m.turret.position.z;
      const big = sz !== SIZES.human, anims = [['idle', 1], ['walk', big && m.kind !== 'alien' ? 2 : 4], ['shoot', 2]]; if (u.worker) anims.push(['work', 2]); anims.push(['die', big ? 2 : 3]);
      out.units[team + ':' + k] = sheet(m, k, sz[0], sz[1], sz[2], sz[3], lite ? { anims: [['idle', 1]], dirs: 1 } : { anims }); dispose(m.root); });
    for (const [k, b] of Object.entries(BUILDINGS)) if (b.side === fac) jobs.push(() => { const m = building(k, team, b.size); out.bldg[team + ':' + k] = still(m, b.size, 3.6); dispose(m.root); });
    if (!lite) for (const s of [1, 2, 3, 4]) jobs.push(() => { const m = site(fac, s); out.site[team + ':' + s] = still(m, s, 3.6); dispose(m.root); });
  }
  const P = out.props; if (lite) jobs.length = jobs.length; else {
  jobs.push(() => { P.tree = []; for (const k of ['pine', 'oak']) for (let v = 0; v < 3; v++) { const m = tree(k, v); P.tree.push(still(m, 1, 2)); dispose(m.root); } P.dead = []; for (let v = 0; v < 2; v++) { const m = tree('dead', v); P.dead.push(still(m, 1, 2)); dispose(m.root); } const s = tree('stump', 0); P.stump = still(s, 1, 1); dispose(s.root); });
  jobs.push(() => { P.oil = []; for (let v = 0; v < 4; v++) { const m = oil(v / 3); P.oil.push(still(m, 2, 2)); dispose(m.root); } });
  jobs.push(() => { P.crystal = []; for (let v = 0; v < 3; v++) { const m = crystal(v / 2); P.crystal.push(still(m, 2, 2)); dispose(m.root); } });
  jobs.push(() => { P.rock = []; for (let v = 0; v < 3; v++) { const m = rock(v); P.rock.push(still(m, 1, 1)); dispose(m.root); } });
  }
  for (let i = 0; i < jobs.length; i++) { jobs[i](); onProgress?.((i + 1) / jobs.length); if (i % 3 === 2) await new Promise(r => setTimeout(r, 0)); }
  return out;
}
function dispose(o) { o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }
// portraits for cards and buttons: the idle south-facing frame, cropped
export function portrait(sheetOrStill, size = 40) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  if (sheetOrStill.frames) { const s = sheetOrStill, f = s.frames.idle.c0, side = Math.min(s.cw, s.top + 8), sx = f * s.cw + Math.max(0, s.ax - side / 2), sy = Math.max(0, s.ay - s.top - 4); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(s.img, sx, sy, side, side, 0, 0, size, size); }
  else { const s = sheetOrStill, k = Math.min(size / s.w, size / s.h); x.drawImage(s.img, 0, 0, s.w, s.h, (size - s.w * k) / 2, (size - s.h * k) / 2, s.w * k, s.h * k); }
  return cv;
}
