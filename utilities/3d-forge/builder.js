// 3D Forge model builder: turns a Forge spec (JSON written by Claude) into a three.js scene.
// Pure three.js, so it runs in the browser and in Node.
import * as THREE from 'three';

export const SHAPES = ['box', 'roundbox', 'wedge', 'sphere', 'cylinder', 'cone', 'capsule', 'torus', 'lathe', 'extrude', 'tube', 'group'];

const DEG = Math.PI / 180;
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clampInt = (v, d, lo, hi) => Math.max(lo, Math.min(hi, Math.round(num(v, d))));
const vec3 = (v, d) => (Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n)) ? v : d);
const LIMIT_PARTS = 1500;

function pts2(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]))
    .map((p) => new THREE.Vector2(p[0], p[1]));
}

function shapeFrom(outline, holes) {
  const o = pts2(outline);
  if (o.length < 3) return null;
  const s = new THREE.Shape(o);
  for (const h of Array.isArray(holes) ? holes : []) {
    const hp = pts2(h);
    if (hp.length >= 3) s.holes.push(new THREE.Path(hp));
  }
  return s;
}

function roundRect(w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function centerZ(geo, depth) { geo.translate(0, 0, -depth / 2); return geo; }

export function geometryFor(p, quality = 1) {
  const seg = (n) => Math.max(3, Math.round(n * quality));
  switch (p.shape) {
    case 'box': {
      const [w, h, d] = vec3(p.size, [1, 1, 1]);
      return new THREE.BoxGeometry(w, h, d);
    }
    case 'roundbox': {
      const [w, h, d] = vec3(p.size, [1, 1, 1]);
      const r = Math.max(0.0001, Math.min(num(p.radius, 0.1), w / 2, h / 2, d / 2));
      const g = new THREE.ExtrudeGeometry(roundRect(w - 2 * r * 0.999, h - 2 * r * 0.999, r * 0.6), {
        depth: Math.max(0.0001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.999, bevelSegments: seg(3), curveSegments: seg(6),
      });
      return centerZ(g, d - 2 * r);
    }
    case 'wedge': {
      // triangular prism: right angle at back-bottom, slope rising toward -Z
      const [w, h, d] = vec3(p.size, [1, 1, 1]);
      const s = new THREE.Shape([new THREE.Vector2(-d / 2, -h / 2), new THREE.Vector2(d / 2, -h / 2), new THREE.Vector2(-d / 2, h / 2)]);
      const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
      g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2);
      return g;
    }
    case 'sphere': {
      const r = num(p.r, 0.5);
      const half = p.half === true;
      return new THREE.SphereGeometry(r, seg(32), seg(half ? 12 : 20), 0, Math.PI * 2, 0, half ? Math.PI / 2 : Math.PI);
    }
    case 'cylinder': {
      const rt = num(p.rTop, num(p.r, 0.5)), rb = num(p.rBottom, num(p.r, 0.5));
      return new THREE.CylinderGeometry(rt, rb, num(p.h, 1), clampInt(p.sides, seg(32), 3, 128), 1, p.open === true);
    }
    case 'cone':
      return new THREE.ConeGeometry(num(p.r, 0.5), num(p.h, 1), clampInt(p.sides, seg(32), 3, 128));
    case 'capsule':
      return new THREE.CapsuleGeometry(num(p.r, 0.25), num(p.length, 0.5), seg(6), seg(16));
    case 'torus':
      return new THREE.TorusGeometry(num(p.r, 0.5), num(p.tube, 0.1), seg(12), seg(48), num(p.arc, 360) * DEG);
    case 'lathe': {
      const pts = pts2(p.points);
      if (pts.length < 2) return null;
      return new THREE.LatheGeometry(pts, clampInt(p.sides, seg(32), 3, 128));
    }
    case 'extrude': {
      const s = shapeFrom(p.shape2d || p.outline, p.holes);
      if (!s) return null;
      const depth = num(p.depth, 0.2), bevel = num(p.bevel, 0);
      const g = new THREE.ExtrudeGeometry(s, {
        depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: seg(2), curveSegments: seg(12),
      });
      return centerZ(g, depth);
    }
    case 'tube': {
      const path = (Array.isArray(p.path) ? p.path : []).filter((q) => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite)).map((q) => new THREE.Vector3(...q));
      if (path.length < 2) return null;
      const curve = new THREE.CatmullRomCurve3(path, p.closed === true, 'catmullrom', num(p.tension, 0.5));
      return new THREE.TubeGeometry(curve, seg(Math.max(16, path.length * 8)), num(p.r, 0.05), seg(10), p.closed === true);
    }
    default:
      return null;
  }
}

function materialFor(spec, id, cache, style) {
  const key = id || '__default';
  if (cache.has(key)) return cache.get(key);
  const m = (spec.materials && spec.materials[id]) || {};
  let color;
  try { color = new THREE.Color(typeof m.color === 'string' ? m.color : '#9aa4ad'); } catch { color = new THREE.Color('#9aa4ad'); }
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: num(m.roughness, 0.7),
    metalness: num(m.metalness, 0),
    flatShading: m.flat === true || style === 'lowpoly',
    transparent: num(m.opacity, 1) < 1,
    opacity: num(m.opacity, 1),
    side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
  });
  if (typeof m.emissive === 'string') { try { mat.emissive = new THREE.Color(m.emissive); mat.emissiveIntensity = num(m.emissiveIntensity, 1); } catch { /* bad colour */ } }
  mat.name = key;
  cache.set(key, mat);
  return mat;
}

function applyTransform(obj, p) {
  const [x, y, z] = vec3(p.pos, [0, 0, 0]);
  const [rx, ry, rz] = vec3(p.rot, [0, 0, 0]);
  obj.position.set(x, y, z);
  obj.rotation.set(rx * DEG, ry * DEG, rz * DEG);
  const s = p.scale;
  if (typeof s === 'number') obj.scale.setScalar(s);
  else if (Array.isArray(s)) obj.scale.set(...vec3(s, [1, 1, 1]));
}

/**
 * Build a THREE.Group from a spec. Returns { group, warnings, partCount }.
 * Every mesh gets userData.partPath so the UI can find it.
 */
export function buildModel(spec, opts = {}) {
  const quality = num(opts.quality, 1);
  const warnings = [];
  const cache = new Map();
  let count = 0;
  const root = new THREE.Group();
  root.name = (spec && spec.name) || 'Model';

  function build(p, path) {
    if (!p || typeof p !== 'object') return null;
    if (count >= LIMIT_PARTS) { if (count === LIMIT_PARTS) warnings.push('Part limit reached; extra parts skipped.'); count++; return null; }
    count++;
    let obj;
    if (p.shape === 'group' || Array.isArray(p.children) && !p.shape) {
      obj = new THREE.Group();
      (p.children || []).forEach((c, i) => { const o = build(c, `${path}.${i}`); if (o) obj.add(o); });
    } else {
      const geo = geometryFor(p, quality);
      if (!geo) { warnings.push(`Skipped "${p.name || p.shape}" (unknown or incomplete shape).`); return null; }
      geo.computeVertexNormals?.();
      obj = new THREE.Mesh(geo, materialFor(spec, p.mat, cache, spec.style));
      obj.castShadow = true; obj.receiveShadow = true;
      if (Array.isArray(p.children) && p.children.length) p.children.forEach((c, i) => { const o = build(c, `${path}.${i}`); if (o) obj.add(o); });
    }
    obj.name = String(p.name || p.shape || 'part');
    obj.userData.partPath = path;
    applyTransform(obj, p);

    const wrap = new THREE.Group();
    wrap.name = obj.name + ' set';
    let added = false;
    // array: repeat count times, each copy offset (and rotated) a step further
    if (p.array && typeof p.array === 'object') {
      const n = clampInt(p.array.count, 1, 1, 200);
      const off = vec3(p.array.offset, [0, 0, 0]);
      const rot = vec3(p.array.rot, [0, 0, 0]);
      for (let i = 0; i < n; i++) {
        const c = i === 0 ? obj : obj.clone();
        if (i > 0) {
          c.position.set(obj.position.x + off[0] * i, obj.position.y + off[1] * i, obj.position.z + off[2] * i);
          const pivot = new THREE.Group();
          pivot.rotation.set(rot[0] * DEG * i, rot[1] * DEG * i, rot[2] * DEG * i);
          pivot.add(c); wrap.add(pivot);
        } else wrap.add(c);
      }
      added = true;
    }
    // mirror: add a copy reflected across the given axis (x, y or z through the origin)
    const axes = typeof p.mirror === 'string' ? p.mirror.toLowerCase().split('').filter((a) => 'xyz'.includes(a)) : [];
    if (axes.length) {
      const base = added ? wrap.children.slice() : [obj];
      if (!added) { wrap.add(obj); added = true; }
      for (const a of axes) {
        for (const b of base.slice()) {
          const m = new THREE.Group();
          m.scale[a] = -1;
          const c = b.clone();
          m.add(c); wrap.add(m); base.push(m);
        }
      }
    }
    if (!added) return obj;
    return wrap;
  }

  const parts = Array.isArray(spec && spec.parts) ? spec.parts : [];
  if (!parts.length) warnings.push('The model has no parts.');
  parts.forEach((p, i) => { const o = build(p, String(i)); if (o) root.add(o); });

  // Mirrored copies have negative scale; flip their faces so lighting and exports stay right.
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (o.isMesh && o.matrixWorld.determinant() < 0 && !o.userData.flipped) {
      o.geometry = o.geometry.clone();
      flipWinding(o.geometry);
      o.userData.flipped = true;
    }
  });
  return { group: root, warnings, partCount: Math.min(count, LIMIT_PARTS) };
}

function flipWinding(g) {
  if (g.index) {
    const a = g.index.array;
    for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; }
    g.index.needsUpdate = true;
  } else {
    for (const name of Object.keys(g.attributes)) {
      const at = g.attributes[name], s = at.itemSize, arr = at.array;
      for (let i = 0; i < at.count; i += 3) for (let k = 0; k < s; k++) { const t = arr[i * s + k]; arr[i * s + k] = arr[(i + 2) * s + k]; arr[(i + 2) * s + k] = t; }
      at.needsUpdate = true;
    }
  }
}

/** Put the model on the ground (y = 0) and centre it in x/z. */
export function groundModel(group) {
  const box = new THREE.Box3().setFromObject(group);
  if (box.isEmpty()) return box;
  const c = box.getCenter(new THREE.Vector3());
  group.position.x -= c.x; group.position.z -= c.z; group.position.y -= box.min.y;
  group.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(group);
}

export function modelStats(group) {
  let tris = 0, verts = 0, meshes = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    const g = o.geometry;
    verts += g.attributes.position.count;
    tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
  });
  const size = new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());
  return { tris: Math.round(tris), verts, meshes, size: [size.x, size.y, size.z] };
}
