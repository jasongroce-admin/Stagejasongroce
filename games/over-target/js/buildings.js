// Procedural town architecture. Each style is one merged, vertex-colored mesh for instancing.
import * as THREE from 'three';

const WALL = new THREE.Color(0xd2c2a4);
const WALL2 = new THREE.Color(0xc4b08c);
const PLASTER = new THREE.Color(0xe4d3b4);
const ROOF = new THREE.Color(0x8a3b2a);
const ROOF2 = new THREE.Color(0x6e3428);
const SLATE = new THREE.Color(0x4a403c);
const TRIM = new THREE.Color(0xf0e6d2);
const DARK = new THREE.Color(0x1a2228);
const GLASS = new THREE.Color(0x24343c);
const WOOD = new THREE.Color(0x6a4630);
const STONE = new THREE.Color(0x8a847c);
const BRICK = new THREE.Color(0x8d4a38);
const BRICK2 = new THREE.Color(0x7a4034);
const METAL = new THREE.Color(0x6a7174);
const IRON = new THREE.Color(0x3a3e40);
const LEAF = new THREE.Color(0x2f5c34);
const LEAF2 = new THREE.Color(0x3d7040);

function paint(geo, color) {
  const n = geo.attributes.position.count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = color.r; c[i * 3 + 1] = color.g; c[i * 3 + 2] = color.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

function box(w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return paint(g, color);
}

function cyl(rt, rb, h, x, y, z, color, seg = 8, rx = 0, rz = 0) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return paint(g, color);
}

function gable(w, d, rise, y, roof, wall) {
  const parts = [];
  const len = Math.hypot(w / 2, rise);
  const ang = Math.atan2(rise, w / 2);
  parts.push(box(len + 0.22, 0.14, d + 0.55, -w / 4, y + rise / 2, 0, roof, 0, 0, ang));
  parts.push(box(len + 0.22, 0.14, d + 0.55, w / 4, y + rise / 2, 0, roof, 0, 0, -ang));
  parts.push(box(0.2, 0.12, d + 0.62, 0, y + rise + 0.05, 0, TRIM));
  parts.push(box(0.1, 0.16, d + 0.58, -w / 2 - 0.02, y + 0.02, 0, TRIM));
  parts.push(box(0.1, 0.16, d + 0.58, w / 2 + 0.02, y + 0.02, 0, TRIM));
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, rise); shape.closePath();
  const end = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false });
  end.translate(0, y, d / 2 - 0.02);
  parts.push(paint(end, wall));
  const end2 = end.clone();
  end2.translate(0, 0, -d + 0.04);
  parts.push(end2);
  return parts;
}

function hip(w, d, rise, y, roof) {
  const parts = [];
  const lenX = Math.hypot(w / 2, rise);
  const lenZ = Math.hypot(d / 2, rise);
  const angX = Math.atan2(rise, w / 2);
  const angZ = Math.atan2(rise, d / 2);
  parts.push(box(lenX + 0.1, 0.13, d * 0.72, -w / 4, y + rise / 2, 0, roof, 0, 0, angX));
  parts.push(box(lenX + 0.1, 0.13, d * 0.72, w / 4, y + rise / 2, 0, roof, 0, 0, -angX));
  parts.push(box(w * 0.72, 0.13, lenZ + 0.1, 0, y + rise / 2, d / 4, roof, -angZ, 0, 0));
  parts.push(box(w * 0.72, 0.13, lenZ + 0.1, 0, y + rise / 2, -d / 4, roof, angZ, 0, 0));
  parts.push(box(0.18, 0.1, Math.max(0.4, d - w) + 0.2, 0, y + rise + 0.04, 0, TRIM));
  return parts;
}

function windowAt(parts, x, y, z, yaw, w = 0.7, h = 0.95) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const put = (bw, bh, bd, ox, oy, oz, col) => {
    parts.push(box(bw, bh, bd, x + ox * c + oz * s, y + oy, z - ox * s + oz * c, col, 0, yaw, 0));
  };
  put(w + 0.12, h + 0.12, 0.08, 0, 0, 0.01, TRIM);
  put(w, h, 0.06, 0, 0, 0.05, GLASS);
  put(0.05, h, 0.07, 0, 0, 0.08, TRIM);
  put(w, 0.05, 0.07, 0, 0, 0.08, TRIM);
  put(w + 0.16, 0.07, 0.12, 0, -h / 2 - 0.04, 0.06, STONE);
}

function doorAt(parts, x, y, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const put = (bw, bh, bd, ox, oy, oz, col) => {
    parts.push(box(bw, bh, bd, x + ox * c + oz * s, y + oy, z - ox * s + oz * c, col, 0, yaw, 0));
  };
  put(1.05, 2.15, 0.1, 0, 0, 0.02, TRIM);
  put(0.86, 1.95, 0.08, 0, -0.04, 0.07, WOOD);
  put(0.08, 0.08, 0.06, 0.28, 0, 0.12, IRON);
  put(1.2, 0.1, 0.28, 0, -1.05, 0.12, STONE);
}

function chimney(parts, x, y, z) {
  parts.push(box(0.42, 1.35, 0.42, x, y, z, BRICK));
  parts.push(box(0.5, 0.1, 0.5, x, y + 0.7, z, STONE));
  parts.push(cyl(0.08, 0.08, 0.22, x, y + 0.84, z, IRON, 6));
}

function merge(parts) {
  let vcount = 0;
  const geos = parts.map(g => g.index ? g.toNonIndexed() : g);
  for (const g of geos) vcount += g.attributes.position.count;
  const pos = new Float32Array(vcount * 3), nrm = new Float32Array(vcount * 3), col = new Float32Array(vcount * 3), uv = new Float32Array(vcount * 2);
  let vo = 0;
  for (const g of geos) {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, vo * 3);
    nrm.set(g.attributes.normal.array, vo * 3);
    col.set(g.attributes.color.array, vo * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
    vo += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  return out;
}

function house(w, d, floors, roofRise, porch, wall, roof, hipRoof) {
  const parts = [];
  const h = floors * 2.65;
  parts.push(box(w, h, d, 0, h / 2, 0, wall));
  parts.push(box(w + 0.18, 0.28, d + 0.18, 0, 0.12, 0, STONE));
  parts.push(box(w + 0.08, 0.12, d + 0.08, 0, h - 0.04, 0, TRIM));
  if (hipRoof) parts.push(...hip(w + 0.45, d + 0.45, roofRise, h, roof));
  else parts.push(...gable(w + 0.4, d + 0.1, roofRise, h, roof, wall));
  const cols = Math.max(2, Math.round(w / 2.3));
  for (let r = 0; r < floors; r++) {
    const yy = 1.45 + r * 2.55;
    for (let c = 0; c < cols; c++) {
      const x = -w / 2 + (c + 0.5) * (w / cols);
      if (r === 0 && Math.abs(x) < 0.7) continue;
      windowAt(parts, x, yy, d / 2, 0);
      windowAt(parts, x, yy, -d / 2, Math.PI);
    }
    windowAt(parts, w / 2, yy, 0, Math.PI / 2, 0.62, 0.9);
    windowAt(parts, -w / 2, yy, 0, -Math.PI / 2, 0.62, 0.9);
  }
  doorAt(parts, 0, 1.05, d / 2, 0);
  chimney(parts, w * 0.28, h + roofRise * 0.45, -d * 0.12);
  if (floors > 1) chimney(parts, -w * 0.3, h + roofRise * 0.4, d * 0.1);
  if (porch) {
    parts.push(box(w * 0.72, 0.12, 1.7, 0, 0.22, d / 2 + 0.85, WOOD));
    parts.push(box(0.12, 2.15, 0.12, -w * 0.3, 1.2, d / 2 + 1.5, TRIM));
    parts.push(box(0.12, 2.15, 0.12, w * 0.3, 1.2, d / 2 + 1.5, TRIM));
    parts.push(box(w * 0.78, 0.1, 1.85, 0, 2.32, d / 2 + 0.9, roof));
    parts.push(box(w * 0.7, 0.08, 0.08, 0, 1.05, d / 2 + 1.5, TRIM));
  }
  return merge(parts);
}

function terrace() {
  const parts = [];
  const w = 14.5, d = 7.2, h = 5.5;
  parts.push(box(w, h, d, 0, h / 2, 0, BRICK));
  parts.push(box(w + 0.16, 0.22, d + 0.16, 0, 0.1, 0, STONE));
  parts.push(...gable(w + 0.3, d, 1.7, h, SLATE, BRICK));
  for (const x of [-4.6, 0, 4.6]) {
    doorAt(parts, x, 1.05, d / 2, 0);
    windowAt(parts, x, 4.05, d / 2, 0);
    windowAt(parts, x, 1.55, -d / 2, Math.PI);
    windowAt(parts, x, 4.05, -d / 2, Math.PI);
    chimney(parts, x, h + 1.15, 0);
  }
  return merge(parts);
}

function shop() {
  const parts = [];
  const w = 9.2, d = 8.2, h = 6.4;
  parts.push(box(w, h, d, 0, h / 2, 0, BRICK2));
  parts.push(box(w + 0.2, 0.22, d + 0.2, 0, 0.1, 0, STONE));
  parts.push(...gable(w + 0.35, d, 1.6, h, ROOF2, BRICK2));
  parts.push(box(2.5, 1.8, 0.08, -2.3, 1.7, d / 2 + 0.05, GLASS));
  parts.push(box(2.5, 1.8, 0.08, 2.3, 1.7, d / 2 + 0.05, GLASS));
  parts.push(box(2.7, 0.1, 0.12, -2.3, 2.65, d / 2 + 0.08, TRIM));
  parts.push(box(2.7, 0.1, 0.12, 2.3, 2.65, d / 2 + 0.08, TRIM));
  doorAt(parts, 0, 1.05, d / 2, 0);
  parts.push(box(w * 0.92, 0.08, 1.45, 0, 2.85, d / 2 + 0.7, ROOF));
  parts.push(box(w * 0.55, 0.55, 0.08, 0, 3.7, d / 2 + 0.06, TRIM));
  windowAt(parts, -2.2, 4.7, d / 2, 0);
  windowAt(parts, 2.2, 4.7, d / 2, 0);
  windowAt(parts, 0, 4.7, -d / 2, Math.PI);
  chimney(parts, w * 0.32, h + 1.1, -1);
  return merge(parts);
}

function church() {
  const parts = [];
  parts.push(box(9.2, 7.2, 18, 0, 3.6, -1, STONE));
  parts.push(box(9.5, 0.3, 18.3, 0, 0.12, -1, STONE));
  parts.push(...gable(9.6, 18, 3.1, 7.2, SLATE, STONE));
  parts.push(box(4.6, 13.5, 4.6, 0, 6.75, 8.1, STONE));
  parts.push(box(5.0, 0.28, 5.0, 0, 13.5, 8.1, TRIM));
  parts.push(cyl(0.12, 2.5, 4.2, 0, 15.7, 8.1, SLATE, 4));
  parts.push(box(0.12, 1.8, 0.12, 0, 18.4, 8.1, TRIM));
  parts.push(box(1.05, 0.12, 0.12, 0, 18.9, 8.1, TRIM));
  doorAt(parts, 0, 1.15, 10.45, 0);
  parts.push(cyl(0.7, 0.7, 0.12, 0, 4.6, 10.4, GLASS, 12, Math.PI / 2));
  for (const z of [-6, -2, 2, 5]) {
    parts.push(box(0.1, 2.6, 0.7, 4.65, 3.6, z, GLASS));
    parts.push(box(0.1, 2.6, 0.7, -4.65, 3.6, z, GLASS));
    parts.push(box(0.55, 3.4, 0.7, 5.0, 1.7, z, STONE));
    parts.push(box(0.55, 3.4, 0.7, -5.0, 1.7, z, STONE));
  }
  return merge(parts);
}

function warehouse() {
  const parts = [];
  const w = 16, d = 11, h = 6.2;
  parts.push(box(w, h, d, 0, h / 2, 0, METAL));
  parts.push(box(w + 0.2, 0.25, d + 0.2, 0, 0.1, 0, STONE));
  parts.push(...gable(w + 0.4, d, 1.8, h, ROOF2, METAL));
  parts.push(box(3.4, 3.6, 0.12, -4.2, 1.8, d / 2 + 0.04, IRON));
  parts.push(box(3.4, 3.6, 0.12, 4.2, 1.8, d / 2 + 0.04, IRON));
  parts.push(box(1.3, 1.1, 0.08, 0, 4.6, d / 2 + 0.05, GLASS));
  for (let i = 0; i < 4; i++) parts.push(box(0.08, h, 0.08, -6 + i * 4, h / 2, d / 2 + 0.02, IRON));
  return merge(parts);
}

function factory() {
  const parts = [];
  parts.push(box(24, 7.4, 13, 0, 3.7, 0, BRICK));
  parts.push(box(24.3, 0.28, 13.3, 0, 0.12, 0, STONE));
  for (let i = 0; i < 5; i++) {
    const x = -9.6 + i * 4.8;
    parts.push(box(4.5, 0.14, 13.3, x, 7.7, 0, SLATE, 0.42, 0, 0));
    parts.push(box(4.2, 1.3, 0.08, x, 8.15, 2.2, GLASS));
  }
  parts.push(cyl(0.85, 1.15, 13, 9.2, 9.2, -3.4, BRICK2, 10));
  parts.push(cyl(1.25, 1.25, 0.4, 9.2, 15.6, -3.4, IRON, 10));
  parts.push(box(2.4, 2.8, 0.1, 0, 1.5, 6.55, IRON));
  for (let i = 0; i < 6; i++) windowAt(parts, -9 + i * 3.5, 4.8, 6.55, 0, 1.1, 1.2);
  return merge(parts);
}

function barn() {
  const parts = [];
  parts.push(box(10, 4.6, 14, 0, 2.3, 0, new THREE.Color(0x8a4030)));
  parts.push(...gable(10.5, 14, 2.8, 4.6, ROOF2, new THREE.Color(0x8a4030)));
  parts.push(box(3.2, 3.2, 0.1, 0, 1.6, 7.05, WOOD));
  parts.push(box(1.1, 1.0, 0.08, 0, 4.3, 7.05, DARK));
  return merge(parts);
}

function waterTower() {
  const parts = [];
  for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) {
    parts.push(box(0.22, 10, 0.22, x, 5, z, METAL));
    parts.push(box(0.12, 0.12, 3.4, x, 4.2, 0, IRON));
  }
  parts.push(cyl(2.5, 2.5, 3.4, 0, 11.5, 0, METAL, 14));
  parts.push(cyl(0.15, 2.7, 1.3, 0, 13.7, 0, ROOF2, 14));
  parts.push(box(0.8, 0.8, 0.08, 0, 11.5, 2.52, DARK));
  return merge(parts);
}

function bridge() {
  const parts = [];
  parts.push(box(8.5, 0.45, 28, 0, 3.3, 0, STONE));
  parts.push(box(0.28, 1.1, 28, -4.1, 4.0, 0, STONE));
  parts.push(box(0.28, 1.1, 28, 4.1, 4.0, 0, STONE));
  for (const z of [-10, 0, 10]) {
    parts.push(box(1.3, 3.4, 1.6, -2.6, 1.5, z, STONE));
    parts.push(box(1.3, 3.4, 1.6, 2.6, 1.5, z, STONE));
  }
  parts.push(box(8.8, 0.18, 0.18, 0, 4.6, 13.8, IRON));
  parts.push(box(8.8, 0.18, 0.18, 0, 4.6, -13.8, IRON));
  return merge(parts);
}

function railcar() {
  const parts = [];
  parts.push(box(2.6, 2.2, 8.4, 0, 1.7, 0, new THREE.Color(0x5a4034)));
  parts.push(box(2.7, 0.16, 8.5, 0, 2.85, 0, IRON));
  parts.push(box(2.8, 0.35, 8.6, 0, 0.55, 0, IRON));
  for (const z of [-2.6, 2.6]) {
    parts.push(cyl(0.38, 0.38, 0.18, -1.15, 0.38, z, IRON, 8, 0, Math.PI / 2));
    parts.push(cyl(0.38, 0.38, 0.18, 1.15, 0.38, z, IRON, 8, 0, Math.PI / 2));
  }
  return merge(parts);
}

function tree() {
  const parts = [];
  parts.push(cyl(0.16, 0.28, 2.6, 0, 1.3, 0, WOOD, 6));
  parts.push(cyl(0.2, 1.85, 2.8, 0, 3.3, 0, LEAF, 7));
  parts.push(cyl(0.12, 1.35, 2.2, 0, 4.8, 0, LEAF2, 7));
  parts.push(cyl(0.05, 0.7, 1.3, 0, 5.9, 0, LEAF, 6));
  return merge(parts);
}

function car() {
  const parts = [];
  parts.push(box(1.7, 0.5, 4.0, 0, 0.55, 0, new THREE.Color(0x3a4654)));
  parts.push(box(1.55, 0.48, 1.9, 0, 1.02, -0.15, new THREE.Color(0x2a333c)));
  parts.push(box(1.4, 0.32, 1.5, 0, 1.05, -0.1, GLASS));
  for (const [x, z] of [[-0.75, 1.2], [0.75, 1.2], [-0.75, -1.2], [0.75, -1.2]]) {
    parts.push(cyl(0.28, 0.28, 0.16, x, 0.28, z, IRON, 8, 0, Math.PI / 2));
  }
  return merge(parts);
}

function fence() {
  const parts = [];
  parts.push(box(0.1, 1.15, 0.1, -1.15, 0.58, 0, WOOD));
  parts.push(box(0.1, 1.15, 0.1, 1.15, 0.58, 0, WOOD));
  parts.push(box(2.4, 0.08, 0.06, 0, 0.9, 0, WOOD));
  parts.push(box(2.4, 0.08, 0.06, 0, 0.42, 0, WOOD));
  return merge(parts);
}

function lodHouse() {
  const parts = [];
  parts.push(box(7, 5.2, 6.2, 0, 2.6, 0, WALL));
  parts.push(...gable(7.4, 6.2, 1.8, 5.2, ROOF, WALL));
  return merge(parts);
}

export function bombGeometry() {
  const parts = [];
  const body = new THREE.Color(0x3a3428);
  const nose = new THREE.Color(0xc4a15a);
  const band = new THREE.Color(0xf0d27a);
  parts.push(cyl(0.32, 0.42, 1.9, 0, 0, 0, body, 10, Math.PI / 2));
  parts.push(cyl(0.04, 0.32, 0.62, 0, 0, 1.22, nose, 10, Math.PI / 2));
  parts.push(box(0.1, 0.85, 0.55, 0, 0, -0.92, IRON));
  parts.push(box(0.85, 0.1, 0.55, 0, 0, -0.92, IRON));
  parts.push(box(0.5, 0.1, 0.78, 0, 0, 0.15, band));
  parts.push(box(0.1, 0.5, 0.78, 0, 0, 0.15, band));
  return merge(parts);
}

export function makeStyles() {
  return {
    cottage: house(6.6, 5.8, 1, 1.85, true, WALL, ROOF, false),
    townhouse: house(6.4, 7.4, 2, 2.05, false, PLASTER, ROOF2, false),
    farmhouse: house(8.4, 6.6, 2, 2.25, true, WALL2, SLATE, true),
    terrace: terrace(),
    shop: shop(),
    church: church(),
    warehouse: warehouse(),
    factory: factory(),
    barn: barn(),
    tower: waterTower(),
    bridge: bridge(),
    railcar: railcar(),
    tree: tree(),
    car: car(),
    fence: fence(),
    lod: lodHouse(),
  };
}

export const STYLE_SIZE = {
  cottage: 7, townhouse: 8, farmhouse: 9, terrace: 15, shop: 10, church: 18, warehouse: 16,
  factory: 24, barn: 14, tower: 6, bridge: 28, railcar: 8, tree: 3, car: 4, fence: 2, lod: 8,
};
