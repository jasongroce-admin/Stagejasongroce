// Wear with a reason, borrowed from Tanks: Broken Ground's paint: paint rubs to bare metal on the edges hands and boots
// hit, mud splashes up from the ground, dust sits on top faces, rust and rain run down the sides, grime gathers in seams.
// Creatures and hives get the dirt and dust but no chipped paint.
import * as THREE from 'three';
import { paint, edges } from '../tbg/vehicles.js';
const PLAIN = THREE.Material.prototype.onBeforeCompile, V = new THREE.Vector3(), M = new THREE.Matrix4();
export function wearify(root, k, o = {}) { root.updateMatrixWorld(true); const inv = M.copy(root.matrixWorld).invert();
  root.traverse(m => { if (!m.isMesh || m.isInstancedMesh) return; const mt = m.material; if (!mt || Array.isArray(mt) || mt.type !== 'MeshStandardMaterial' || mt.onBeforeCompile !== PLAIN || mt.map || mt.transparent || mt.vertexColors || mt.emissive.getHex()) return;
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); edges(g); const p = g.attributes.position, L = new Float32Array(p.count), rel = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(rel); L[i] = V.y - p.getY(i) + (o.base || 0); } g.setAttribute('aL', new THREE.BufferAttribute(L, 1)); m.geometry = g;
    const c = mt.color.getHex(), c2 = new THREE.Color(c).multiplyScalar(0.82).getHex(); m.material = paint(c, c2, 0, o.dirt ?? 0x6a5a44, o.rough ?? Math.min(mt.roughness, 0.72), k, o.org ? 1 : 0); });
  return root; }
