// Scanned surfaces from Quixel Megascans (free on Fab), shrunk to 512 pixels and packed for the browser.
// The ground and the paint start with their painted noise and switch to the scans once these pictures have loaded,
// so a slow connection never holds up a battle. Add ?scans=0 to the address to see the game without them.
import * as THREE from 'three';
// Layers of the ground: 0 grass and rubble, 1 mud with tank tracks, 2 construction rubble, 3 burnt ground, 4 rock cliff.
// Colour: the scanned albedo. Alpha: its height, evened out so 0.5 is the middle.
// MEAN is each layer's average colour in linear light, so the shader can take only the scan's detail and keep each battle's own palette.
export const MEAN = [[.1307, .1281, .0547], [.1842, .1026, .062], [.1649, .1082, .0787], [.0559, .047, .0409], [.0712, .0553, .0426]];
export const RUST_MEAN = [.0176, .0132, .0097];
const OFF = /[?&]scans=0/.test(location.search), N = 512, L = 5;
function blank(layers) { const t = new THREE.DataArrayTexture(new Uint8Array(4 * layers).fill(128), 1, 1, layers); t.needsUpdate = true; return t; }
function flat() { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1); t.needsUpdate = true; return t; }
// Shared by every material that uses the scans. k goes from 0 to 1 when the pictures arrive.
export const SCAN = { tex: { value: blank(L) }, k: { value: 0 }, metal: { value: flat() }, km: { value: 0 } };
// Every material that draws scans is marked SCANS. If a graphics card ever refuses one of those shaders, the mark comes off
// and the material is built again without the scans, so the battle still draws.
const MATS = new Set(); let broken = false, want = true;
export const scanned = m => { if (!OFF && !broken) { MATS.add(m); if (want) (m.defines ||= {}).SCANS = ''; } return m; };
// On the lightest graphics level the scans stay off: they add about a tenth to the work of drawing the ground.
export function useScans(on) { on = !!on; if (on === want) return; want = on; if (OFF || broken) return; for (const m of MATS) { if (on) (m.defines ||= {}).SCANS = ''; else if (m.defines) delete m.defines.SCANS; m.needsUpdate = true; } }
const drop = m => { if (m?.defines && 'SCANS' in m.defines) { delete m.defines.SCANS; m.needsUpdate = true; } };
export function guardScans(R, scene) { R.debug.onShaderError = (gl, prog, vs, fs) => { for (const sh of [vs, fs]) { const log = gl.getShaderInfoLog(sh); if (log && log.trim()) console.error('shader error', log); }
  if (!broken) console.warn('drawing without the scanned textures'); broken = true; MATS.forEach(drop); scene?.traverse(o => [].concat(o.material || []).forEach(drop)); }; }
const url = n => new URL(`../tex/${n}.webp`, import.meta.url).href;
const pixels = async n => { const b = await (await fetch(url(n))).blob(), im = await createImageBitmap(b, { colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, N, N); im.close?.(); return g.getImageData(0, 0, N, N).data; };
const grid = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
let started = null;
export function loadScans() {
  if (OFF || started) return started; const fade = () => { const t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / 900); SCAN.k.value = k; SCAN.km.value = k; if (k < 1) requestAnimationFrame(f); }; f(); };
  return started = Promise.all([0, 1, 2, 3, 4].map(i => pixels(`ground-${i}`)).concat([pixels('rust'), pixels('height-a'), pixels('height-b')])).then(p => {
    const [ha, hb] = [p[6], p[7]], hgt = [[ha, 0], [ha, 1], [ha, 2], [hb, 0], [hb, 1]], data = new Uint8Array(N * N * 4 * L);
    for (let l = 0; l < L; l++) { const c = p[l], [h, ch] = hgt[l], o = l * N * N * 4; for (let i = 0; i < N * N; i++) { data[o + i * 4] = c[i * 4]; data[o + i * 4 + 1] = c[i * 4 + 1]; data[o + i * 4 + 2] = c[i * 4 + 2]; data[o + i * 4 + 3] = h[i * 4 + ch]; } }
    const r = p[5], m = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { m[i * 4] = r[i * 4]; m[i * 4 + 1] = r[i * 4 + 1]; m[i * 4 + 2] = r[i * 4 + 2]; m[i * 4 + 3] = hb[i * 4 + 2]; }
    SCAN.tex.value = grid(new THREE.DataArrayTexture(data, N, N, L)); SCAN.metal.value = grid(new THREE.DataTexture(m, N, N)); fade();
  }).catch(e => { console.warn('scans not loaded, keeping the painted ground', e); });
}
