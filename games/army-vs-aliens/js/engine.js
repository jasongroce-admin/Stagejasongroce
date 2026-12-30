// One graphics engine for the whole visit. Each battle clears it and builds its own field, so memory does not pile up.
import * as THREE from 'three';
import { Sky, Water, Weather, Post } from '../tbg/sky.js';
import { Terrain, Flora } from '../tbg/terrain.js';
import { World } from '../tbg/structures.js';
import { FX } from '../tbg/fx.js';
import { shadeOnly } from '../tbg/slim.js';
import { guardScans } from '../tbg/scans.js';
let E = null;
export function engine(canvas) { if (E) return E;
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.AVASHOT }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.setPixelRatio(1); shadeOnly(R); R.info.autoReset = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1.6, 1, 900), post = new Post(R, false), sky = new Sky(R, scene), water = new Water(scene), weather = new Weather(scene), ter = new Terrain(scene), fx = new FX(scene, ter, false), flora = new Flora(scene, ter), world = new World(scene, ter, fx, false);
  guardScans(R, scene); sky.sun.shadow.bias = -0.0009; sky.sun.shadow.camera.far = 330;
  return E = { R, scene, cam, post, sky, water, weather, ter, fx, flora, world }; }

// ---------- unit pictures ----------
// The panel shows real renders of each unit and building, taken once in a small studio.
let st = null; const shots = new Map();
function studio(R) { if (st) return st; const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(R), e = new THREE.Scene(); e.background = new THREE.Color(0x9fb4c8); e.add(new THREE.Mesh(new THREE.SphereGeometry(9, 16, 8, 0, 7, 1.6, 2), new THREE.MeshBasicMaterial({ color: 0x4a4a3c, side: 2 }))); s.environment = pm.fromScene(e).texture; s.environmentIntensity = 0.75; s.background = new THREE.Color(0x151b21);
  const L = new THREE.DirectionalLight(0xfff0d8, 4.2); L.position.set(5, 9, 7); const b = new THREE.DirectionalLight(0x8fc0ff, 2.4); b.position.set(-7, 4, -6); s.add(L, b); pm.dispose(); return st = { s, cam: new THREE.PerspectiveCamera(24, 1, 0.05, 400), rt: null }; }
const tone = x => { x *= 0.8; x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); return Math.max(0, Math.min(255, Math.pow(Math.max(0, x), 1 / 2.2) * 255)); };
export function photo(R, id, obj, view, size = 128) { if (shots.has(id)) return shots.get(id); const S = studio(R), old = R.getRenderTarget(), rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.FloatType, samples: 4 }); S.s.add(obj); obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), r = view.r || box.getSize(new THREE.Vector3()).length() * 0.5; if (view.at) c.set(...view.at); const d = r / Math.sin(12 * Math.PI / 180) * (view.zoom || 0.92), a = view.a ?? -0.75, p = view.p ?? 0.42; S.cam.position.set(c.x + Math.cos(a) * Math.cos(p) * d, c.y + Math.sin(p) * d, c.z - Math.sin(a) * Math.cos(p) * d); S.cam.lookAt(c); S.cam.updateMatrixWorld();
  const sh = R.shadowMap.enabled; R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); R.render(S.s, S.cam); const px = new Float32Array(size * size * 4); R.readRenderTargetPixels(rt, 0, 0, size, size, px); R.setRenderTarget(old); R.shadowMap.autoUpdate = sh; S.s.remove(obj); rt.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'), im = x.createImageData(size, size); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const q = ((size - 1 - j) * size + i) * 4, o = (j * size + i) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = tone(px[q + k]); im.data[o + 3] = 255; } x.putImageData(im, 0, 0); const url = cv.toDataURL('image/png'); shots.set(id, url); return url; }
export const forget = id => shots.delete(id);
export const picture = id => shots.get(id) || '';
