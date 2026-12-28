// Portrait icons for units, buildings and upgrades, rendered once per battle from the real 3D models.
import * as THREE from 'three';
import { NATIONS, UNITS, BUILDINGS, TECH } from './data.js';
import * as M from './models.js';
import { surf } from './world.js';

export class Icons {
  constructor(g) { this.g = g; this.cache = {}; this.atlas = M.emblemAtlas();
    try { this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 128; this.r = new THREE.WebGLRenderer({ canvas: this.cv, alpha: true, antialias: true, preserveDrawingBuffer: true }); this.r.setPixelRatio(1); this.r.setSize(128, 128, false); this.r.outputColorSpace = THREE.SRGBColorSpace; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.25; } catch (e) { this.r = null; }
    this.scene = new THREE.Scene(); this.scene.add(new THREE.HemisphereLight(0xeef2f8, 0x6a6050, 2.2)); const d = new THREE.DirectionalLight(0xfff2dc, 3.2); d.position.set(4, 6, 5); this.scene.add(d);
    this.cam = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
    this.vmat = surf({ vertexColors: true, roughness: 0.7, metalness: 0.25 }); this.dmat = surf({ map: this.atlas, transparent: true, alphaTest: 0.4 });
  }
  shoot(obj, kind) { if (!this.r) return null; this.scene.add(obj); const box = obj.userData.box || new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()).length();
    const dir = kind === 'inf' ? new THREE.Vector3(0.9, 0.35, 1.2) : kind === 'bldg' ? new THREE.Vector3(1, 0.9, 1.3) : kind === 'air' ? new THREE.Vector3(1.1, 0.9, 1.0) : new THREE.Vector3(1.2, 0.75, 1.2);
    this.cam.position.copy(c).add(dir.normalize().multiplyScalar(s * (kind === 'inf' ? 1.75 : 1.85))); this.cam.lookAt(c); this.r.setClearColor(0x000000, 0); this.r.render(this.scene, this.cam);
    const url = this.cv.toDataURL(); this.scene.remove(obj); return url; }
  unit(type, side) { const key = type + side; if (key in this.cache) return this.cache[key]; const n = NATIONS[this.g.nat[side]], v = this.g.view; let obj;
    if (v?.iconObj) { obj = v.iconObj(type, side); this.cache[key] = this.shoot(obj, UNITS[type].kind); obj.userData.free?.(); return this.cache[key]; }
    if (UNITS[type].kind === 'inf') { const p = M.soldierParts(), uni = surf({ color: v ? v.uniCol[side] : n.uni, roughness: 0.9 }), skin = surf({ color: 0xd8a880 }), helm = surf({ color: new THREE.Color(n.uni).multiplyScalar(0.8) });
      obj = new THREE.Group(); const add = (g, m, x = 0, y = 0, z = 0, rx = 0) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.rotation.x = rx; obj.add(me); };
      add(p.leg, uni, 0.11, 0.88, 0, 0.25); add(p.leg, uni, -0.11, 0.88, 0, -0.25); add(p.torso, surf({ vertexColors: true, color: v ? v.uniCol[side] : n.uni })); add(p.head, skin);
      add(p.arm, uni, 0.28, 1.47, 0, -1.2); add(p.arm, uni, -0.28, 1.47, 0, -1.2);
      const head = { worker: 'fieldcap', officer: 'cap', sniper: 'hood' }[type] || n.helmet; add(M.helmetGeo(head), helm);
      const wep = { mg: 'mg', at: 'at', worker: 'axe', officer: 'smg', sniper: 'sniper', flamer: 'flamer' }[type] || 'rifle'; const w = new THREE.Mesh(M.weaponGeo(wep), this.vmat); w.position.set(0.12, wep === 'at' ? 1.55 : 1.42, 0.35); obj.add(w);
      const back = { mg: 'ammo', flamer: 'tanks', officer: 'map', at: 'pack', rifle: 'pack' }[type]; if (back) obj.add(new THREE.Mesh(M.backGeo(back), this.vmat)); obj.rotation.y = 0.3; }
    else { const m = v ? v.model(type, side) : null; if (!m) return (this.cache[key] = null); obj = new THREE.Group(); obj.add(new THREE.Mesh(m.hull, this.vmat)); if (m.hullDecal) obj.add(new THREE.Mesh(m.hullDecal, this.dmat)); if (m.turret) { const t = new THREE.Group(); t.position.set(...m.turretPos); t.add(new THREE.Mesh(m.turret, this.vmat)); if (m.turretDecal) t.add(new THREE.Mesh(m.turretDecal, this.dmat)); obj.add(t); } }
    return (this.cache[key] = this.shoot(obj, UNITS[type].kind)); }
  bldg(type, side = 'p') { const key = 'b' + type + side; if (key in this.cache) return this.cache[key]; const v = this.g.view, obj = v?.ghostGeo ? new THREE.Mesh(v.ghostGeo(type), v.bmat) : new THREE.Mesh(M.buildingModel(type, side === 'p' ? this.g.side : 'x').geo, this.vmat); obj.rotation.y = Math.PI * 0.9; return (this.cache[key] = this.shoot(obj, 'bldg')); }
  tech(key) { const k = 't' + key; if (k in this.cache) return this.cache[k]; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#4b5320'); g.addColorStop(1, '#262a14'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#c3b091'; x.lineWidth = 4; x.strokeRect(6, 6, 116, 116);
    x.fillStyle = '#efe6cf'; x.strokeStyle = '#efe6cf'; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round'; const L = TECH[key].level;
    if (L) { for (let i = 0; i < L; i++) { const y = 92 - i * 20; x.beginPath(); x.moveTo(30, y); x.lineTo(64, y - 18); x.lineTo(98, y); x.stroke(); } }
    else { x.font = 'bold 40px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const ab = { rations: 'RAT', saws: 'SAW', trucks: 'TRK', rifles: 'RIF', medics: '✚', radio: 'RAD', concrete: 'CON', plating: 'ARM', apRounds: 'AP', auto: 'SMG', airstrike: 'AIR' }[key] || key.slice(0, 3).toUpperCase(); if (key === 'medics') x.fillStyle = '#e04030'; x.fillText(ab, 64, 68); }
    return (this.cache[k] = cv.toDataURL()); }
  dispose() { this.r?.dispose(); this.r?.forceContextLoss?.(); }
}
