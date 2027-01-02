// Over Target. Static files, no build step. JavaScript steps bombs and debris; Blood is the measured alternate.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CRAFT, QUALITY, MAP, clamp, damp, KEY } from './core.js';
import { Terrain } from './terrain.js';
import { FX } from './fx.js';
import { Targets } from './targets.js';
import { bombGeometry } from './buildings.js';
import { Post } from './post.js';
import { Sound } from './audio.js';
import { loadKernel, jsKernel } from './simload.js';
import { makeCraft, stepFlight as flyStep, holdRun } from './flight.js';
import { projector, drawEyepiece, drawDiveSight, drawHud, drawTgp } from './sight.js';

const $ = id => document.getElementById(id);
const Qs = new URLSearchParams(location.search);
const save = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } })();
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

let qualityKey = Qs.get('q') || save.q || 'balanced';
if (!QUALITY[qualityKey]) qualityKey = 'balanced';
let quality = QUALITY[qualityKey];
let pick = Qs.get('craft') || save.craft || 'stuka';
if (!CRAFT[pick]) pick = 'stuka';

const snd = new Sound();
let R, post, scene, camera, sun, hemi, terrain, fx, targets, kernel, craftMesh, craft;
let mode = 'title', paused = false, sight = false, follow = null, replay = null;
let pilotCam = 'chase', bombRun = null, aim = { x: 0, z: 0 }, chaseZoom = 1;
let assist = true, sirenOn = false, weapon = 'ccip', laser = false, designated = null;
let wingmen = [], sightTilt = 0.53, stickQueue = [], sirenAt = 0, lookDX = 0;
const CAMS = ['chase', 'cockpit', 'side', 'far'];
let heights, HN = 129;
const bombs = [];
const keys = new Set();
const mouse = { x: 0, y: 0, l: false, r: false };
const wind = { x: 4.5, z: 1.2 };
let hull = 100, score = 0, t0 = 0, fpsN = 0, fpsT = 0, fps = 0, frameMs = 0;
const clock = new THREE.Clock();

function craftCards() {
  const box = $('craftPick'); box.textContent = '';
  for (const c of Object.values(CRAFT)) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'card'; b.setAttribute('aria-pressed', c.id === pick);
    b.innerHTML = `<span>${c.era} · ${c.role}</span><b>${c.name}</b><span>${c.blurb}</span>`;
    b.onclick = () => { pick = c.id; save.craft = pick; store(); craftCards(); };
    box.append(b);
  }
}
function show(id) {
  for (const s of ['title', 'how', 'credits', 'pause', 'result']) $(s).hidden = s !== id;
  $('hud').hidden = id !== null && mode !== 'play' && mode !== 'follow' && mode !== 'replay';
  if (mode === 'play' || mode === 'follow' || mode === 'replay') { for (const s of ['title', 'how', 'credits', 'pause', 'result']) if (s !== id) $(s).hidden = true; $('hud').hidden = false; }
}

async function boot() {
  craftCards();
  $('qsel').value = qualityKey;
  $('credBody').innerHTML = await (await fetch('CREDITS.md')).text().then(t => t.replace(/^# .*\n/, '').replace(/\n/g, '<br>')).catch(() => 'Credits are in CREDITS.md.');
  // Blood built, but JavaScript on the main thread stepped collapse-sized debris faster than Blood or a worker.
  kernel = Qs.get('kernel') === 'blood' ? await loadKernel() : jsKernel;
  R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: qualityKey !== 'light', powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.NoToneMapping;
  R.shadowMap.enabled = !!quality.shadows;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  post = new Post(R);
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xb7c4ce, quality.haze);
  camera = new THREE.PerspectiveCamera(62, 1, 0.6, 18000);
  hemi = new THREE.HemisphereLight(0xd5e4f2, 0x6a5a40, 1.15);
  sun = new THREE.DirectionalLight(0xfff1d2, 3.6);
  sun.position.set(-400, 720, 280);
  sun.castShadow = !!quality.shadows;
  sun.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);
  sun.shadow.camera.near = 20; sun.shadow.camera.far = 2200;
  sun.shadow.camera.left = sun.shadow.camera.bottom = -500;
  sun.shadow.camera.right = sun.shadow.camera.top = 500;
  sun.shadow.bias = -0.00025;
  scene.add(hemi, sun, sun.target);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(7000, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uSun: { value: sun.position.clone().normalize() } },
    vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uSun; varying vec3 v; void main(){ vec3 d=normalize(v); float h=clamp(d.y,0.,1.); vec3 c=mix(vec3(.78,.84,.88), vec3(.38,.58,.86), pow(h,.55)); float g=pow(max(dot(d,normalize(uSun)),0.), 220.); c+=vec3(1.4,1.0,.55)*g; gl_FragColor=vec4(c,1.); }',
  }));
  scene.add(sky);
  terrain = await new Terrain().load(R, quality);
  scene.add(terrain.group);
  HN = quality.terrain;
  heights = terrain.grid(HN);
  kernel.setHeights?.(heights);
  fx = new FX(scene, quality);
  targets = new Targets(scene, terrain, quality);
  targets.buildMap();
  size();
  $('load').classList.add('off');
  if (Qs.has('fly')) start();
  requestAnimationFrame(tick);
}

function size() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, quality.dpr);
  R.setPixelRatio(d); R.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  post.size(Math.max(2, Math.round(w * d)), Math.max(2, Math.round(h * d)));
  const glass = $('sight');
  if (glass) { glass.width = w; glass.height = h; }
}

async function loadCraft(id) {
  if (craftMesh) scene.remove(craftMesh);
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(CRAFT[id].model);
  craftMesh = gltf.scene;
  craftMesh.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // Blender export: nose is +X. Turn it to -Z.
  craftMesh.rotation.y = Math.PI / 2;
  const hold = new THREE.Group(); hold.add(craftMesh); craftMesh = hold;
  scene.add(craftMesh);
}

async function start() {
  snd.wake(); snd.load();
  qualityKey = $('qsel').value; quality = QUALITY[qualityKey] || QUALITY.balanced; save.q = qualityKey; store();
  if (targets.q !== quality) {
    scene.remove(targets.group); scene.remove(fx.group);
    fx = new FX(scene, quality); targets = new Targets(scene, terrain, quality); targets.buildMap();
    HN = quality.terrain; heights = terrain.grid(HN); kernel.setHeights?.(heights);
    R.shadowMap.enabled = !!quality.shadows; sun.castShadow = !!quality.shadows;
    sun.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);
    size();
  }
  await loadCraft(pick);
  const c = CRAFT[pick];
  hull = c.hull; score = 0; bombs.length = 0; sight = false; follow = null; replay = null; bombRun = null; aim = { x: 0, z: 0 };
  assist = $('assist') ? $('assist').checked : true; sirenOn = !!$('siren')?.checked;
  weapon = c.sight === 'tgp' ? 'tgp' : 'ccip'; laser = false; designated = null; stickQueue = []; sightTilt = 0.53;
  document.body.dataset.bs = '0'; document.body.dataset.tgp = '0'; $('sight').hidden = true; $('bombsight').hidden = true; $('nordenSet').hidden = true; $('replayBar').hidden = true;
  craft = makeCraft(c, -180, c.startY, 1500, 0);
  makeWingmen();
  pilotCam = 'chase'; bombRun = null; aim = { x: 0, z: 0 };
  mode = 'play'; paused = false; document.body.dataset.s = 'play';
  $('title').hidden = true; $('hud').hidden = false; $('pause').hidden = true; $('result').hidden = true;
  $('craftName').textContent = c.name;
  snd.fly(true, c.engine);
  t0 = performance.now();
  toast('Targets are hidden until you fly close enough to spot them.');
}

let toastUntil = 0;
function toast(t) { $('toast').textContent = t; toastUntil = performance.now() + 2600; }
function fadeToast() {
  if (toastUntil && performance.now() > toastUntil) { $('toast').textContent = ''; toastUntil = 0; }
}

function spot() {
  for (const t of targets.list) {
    const d = Math.hypot(t.x - craft.x, t.z - craft.z);
    const hidden = fx.columns.some(c => Math.hypot(c.x - craft.x, c.z - craft.z) < 80 && craft.y < c.y + 40);
    if (!t.spotted && d < (sight ? 2800 : 1400) && craft.y < 3200 && !hidden) {
      t.spotted = true;
      if (t.primary || t.kind === 'church' || t.kind === 'aa') toast('Spotted: ' + t.name);
    }
  }
}

function headingOf(yaw = craft.yaw) {
  return (Math.atan2(Math.sin(yaw), Math.cos(yaw)) * 57.3 + 360) % 360;
}

function axes() {
  const dx = Math.sin(craft.yaw), dz = -Math.cos(craft.yaw);
  return { dx, dz, px: -dz, pz: dx };
}

function predictDrop(delay = 0) {
  const c = CRAFT[pick];
  const { dx, dz } = axes();
  const cp = Math.cos(craft.pitch);
  const x = craft.x + dx * craft.spd * cp * delay;
  const z = craft.z + dz * craft.spd * cp * delay;
  const y = craft.y + Math.sin(craft.pitch) * craft.spd * delay - 3;
  const vy = Math.sin(craft.pitch) * craft.spd - 2;
  return kernel.predict(heights, HN, MAP.half, x, y, z, dx * craft.spd * cp, vy, dz * craft.spd * cp, wind.x, wind.z);
}

function stickPlan() {
  const c = CRAFT[pick];
  const n = Math.min(c.stick || 1, Math.max(1, craft.bombs));
  const gapT = c.stick > 1 ? 0.18 : 0;
  const row = [];
  for (let i = 0; i < n; i++) {
    const p = predictDrop(i * gapT);
    row.push({ x: p.x, z: p.z, t: p.t });
  }
  return row;
}

function makeWingmen() {
  for (const w of wingmen) scene.remove(w);
  wingmen = [];
  if (pick !== 'b17' || !craftMesh) return;
  for (let i = 0; i < 2; i++) {
    const w = craftMesh.clone(true);
    w.visible = true;
    scene.add(w);
    wingmen.push(w);
  }
}

function nordenFov() {
  const alt = Math.max(350, craft.y - terrain.height(craft.x, craft.z));
  return clamp(2 * Math.atan(150 / alt) * 57.3, 9, 36);
}

function followFov() {
  const alt = Math.max(350, camera.position.y - terrain.height(camera.position.x, camera.position.z));
  return clamp(2 * Math.atan(240 / alt) * 57.3, 12, 42);
}

function tgpFov(tx, tz) {
  const d = Math.hypot(tx - craft.x, craft.y - terrain.height(tx, tz), tz - craft.z) || 1;
  return clamp(2 * Math.atan(110 / d) * 57.3, 5, 24);
}

function lineUpRun() {
  const t = designated;
  if (!t) return;
  bombRun.yaw = Math.atan2(t.x - craft.x, -(t.z - craft.z));
  craft.yaw = bombRun.yaw;
}

function enterBombRun() {
  if (mode !== 'play' || bombRun) return;
  const c = CRAFT[pick];
  bombRun = {
    yaw: craft.yaw, pitch: c.sight === 'dive' ? -c.diveAngle : 0, spd: c.sight === 'dive' ? Math.min(c.diveMax || c.max, craft.spd + 20) : c.cruise,
    y: c.sight === 'norden' ? c.runY : craft.y,
    drift: 0,
    cam: pilotCam, zoom: chaseZoom,
    pos: camera.position.clone(),
    quat: camera.quaternion.clone(),
    fov: camera.fov, t: 0, armed: c.sight === 'norden',
  };
  sight = true; aim.x = 0; aim.z = 0; sightTilt = 0.53; lookDX = 0;
  designated = nearestPrimary() || nearestTarget() || null;
  if (c.sight === 'norden') {
    lineUpRun();
    bombRun.y = c.runY;
    bombRun.spd = c.cruise;
  }
  if (c.sight === 'dive') {
    craft.dive = true; craft.brakes = true; bombRun.y = craft.y;
    if (designated) {
      bombRun.yaw = Math.atan2(designated.x - craft.x, -(designated.z - craft.z));
      craft.yaw = bombRun.yaw;
    }
  }
  if (c.sight === 'tgp' || weapon === 'tgp') { pilotCam = 'cockpit'; document.body.dataset.tgp = '1'; }
  else document.body.dataset.tgp = '0';
  document.body.dataset.bs = '1';
  $('sight').hidden = false;
  $('bombsight').hidden = false;
  $('dropBtn').hidden = false; $('sightBack').hidden = false;
  $('nordenSet').hidden = c.sight !== 'norden';
  camera.fov = c.sight === 'norden' ? nordenFov() : c.sight === 'tgp' || weapon === 'tgp' ? 12 : 58;
  camera.updateProjectionMatrix();
  toast(c.sight === 'norden' ? 'Norden sight. Set the run, steer with the PDI, and the sight drops the stick.' : c.sight === 'dive' ? 'Dive. Brakes out. Release near 450 m.' : 'Sight on.');
}

function leaveBombRun() {
  const saved = bombRun;
  sight = false; bombRun = null; craft.dive = false; craft.brakes = false;
  document.body.dataset.bs = '0'; document.body.dataset.tgp = '0';
  $('sight').hidden = true; $('bombsight').hidden = true; $('nordenSet').hidden = true;
  camera.fov = 62; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0);
  if (saved) {
    pilotCam = saved.cam || pilotCam;
    chaseZoom = saved.zoom || chaseZoom;
    camera.position.copy(saved.pos);
    camera.quaternion.copy(saved.quat);
  }
}

function releaseOne(guided, delayNote) {
  const c = CRAFT[pick];
  if (craft.bombs <= 0) return null;
  craft.bombs--;
  const { dx, dz } = axes();
  const cp = Math.cos(craft.pitch);
  const bomb = {
    x: craft.x, y: craft.y - 3, z: craft.z,
    vx: dx * craft.spd * cp, vy: Math.sin(craft.pitch) * craft.spd - 2, vz: dz * craft.spd * cp,
    guided: guided || (c.bombKind === 'guided' && (laser || weapon === 'tgp' || weapon === 'ccrp')) ? 1 : 0,
    glide: c.glide && weapon !== 'gun' ? 1 : 0,
    target: designated || nearestTarget(),
  };
  bombs.push(bomb);
  snd.drop();
  return bomb;
}

function dropBomb(guided) {
  const c = CRAFT[pick];
  if (craft.bombs <= 0) return toast('No bombs left.');
  if (!bombRun) enterBombRun();
  if (mode !== 'play') return;
  const n = c.stick > 1 ? Math.min(c.stick, craft.bombs) : 1;
  const first = releaseOne(guided);
  stickQueue = [];
  for (let i = 1; i < n; i++) stickQueue.push({ at: performance.now() + i * 180, guided });
  follow = { t: 0, bomb: first, snap: snapshot(), cam: bombRun, hitAt: 0, dropped: true, row: bombRun?.row || stickPlan() };
  mode = 'follow';
  sight = true;
  document.body.dataset.bs = '1';
  document.body.dataset.tgp = '0';
  $('sight').hidden = false;
  $('bombsight').hidden = false;
  $('dropBtn').hidden = true; $('sightBack').hidden = true;
  $('nordenSet').hidden = true;
  $('sightMsg').textContent = 'Bombs away';
  if (c.sight === 'dive') { craft.dive = false; craft.pullout = 3.2; craft.brakes = false; }
}

function nearestTarget() {
  let best = null, bd = 1e9;
  for (const t of targets.list) if (t.alive && t.kind !== 'tree' && t.kind !== 'fence' && (t.spotted || t.primary)) {
    const d = Math.hypot(t.x - craft.x, t.z - craft.z); if (d < bd) { bd = d; best = t; }
  }
  return best;
}

function nearestPrimary() {
  let best = null, bd = 1e9;
  for (const t of targets.list) if (t.alive && t.primary) {
    const d = Math.hypot(t.x - craft.x, t.z - craft.z); if (d < bd) { bd = d; best = t; }
  }
  return best;
}

function snapshot() {
  return { craft: { ...craft }, targets: targets.snapshot(), bombs: bombs.map(b => ({ ...b })), hull, score };
}

function bombArray() {
  const a = new Float32Array(Math.max(1, bombs.length) * 10);
  bombs.forEach((b, i) => {
    const o = i * 10;
    a[o] = b.x; a[o + 1] = b.y; a[o + 2] = b.z; a[o + 3] = b.vx; a[o + 4] = b.vy; a[o + 5] = b.vz;
    a[o + 6] = b.life || 0; a[o + 7] = 0; a[o + 8] = b.guided; a[o + 9] = b.dead ? 0 : 1;
    if (b.glide && b.target) {
      const dx = b.target.x - b.x, dz = b.target.z - b.z, d = Math.hypot(dx, dz) || 1;
      const want = 180;
      b.vx += (dx / d * want - b.vx) * 0.04;
      b.vz += (dz / d * want - b.vz) * 0.04;
      if (d > 400) b.vy += ( -2 - b.vy) * 0.08;
    }
    if (b.guided && b.target && (b.target.alive || b.target.x !== undefined)) {
      b.vx += (b.target.x - b.x) * 0.8 * 0.016;
      b.vz += (b.target.z - b.z) * 0.8 * 0.016;
    }
  });
  return a;
}

function impact(b) {
  const c = CRAFT[pick];
  const radius = 34 + c.bombMass / 14;
  const power = 42 + c.bombMass / 8;
  fx.boom(b.x, b.y, b.z, radius);
  snd.boom(Math.hypot(b.x - craft.x, b.z - craft.z), true);
  terrain.addCrater(b.x, b.z, radius * 0.7, 2.4);
  heights = terrain.grid(HN);
  kernel.setHeights?.(heights);
  terrain.syncCraters();
  const ev = targets.blast(b.x, b.y, b.z, radius, power, fx, terrain);
  for (const e of ev) { score += 250; toast(e.name + ' destroyed'); }
  // secondary fuel blast
  for (const t of targets.list) if (!t.alive && t.kind === 'fuel' && !t.secondary) {
    t.secondary = true;
    setTimeout(() => { fx.boom(t.x, t.y + 2, t.z, 20); snd.boom(200, true); targets.blast(t.x, t.y, t.z, 18, 22, fx, terrain); }, 420);
  }
  if (follow) {
    follow.hit = { x: b.x, y: b.y, z: b.z, ev };
    if (!follow.replayAt) { follow.replayAt = follow.t; follow.hitAt = performance.now(); }
  }
}

function stepFlight(dt) {
  const c = CRAFT[pick];
  if (bombRun) bombRun.t += dt;
  if (stickQueue.length && performance.now() >= stickQueue[0].at) {
    const q = stickQueue.shift();
    releaseOne(q.guided);
  }
  if (bombRun && (mode === 'play' || mode === 'follow')) {
    if (mode === 'play' && c.sight !== 'dive') {
      const steer = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      // PDI: the bombardier's correction yaws the aeroplane. Mouse movement does the same.
      bombRun.yaw += steer * 0.22 * dt + lookDX * 0.0024;
      lookDX = 0;
      bombRun.yaw += (bombRun.drift || 0) * 0.15 * dt;
    }
    if (mode === 'play' && c.sight === 'norden') {
      if (keys.has('BracketLeft')) bombRun.y = clamp(bombRun.y - 40 * dt, 700, 2200);
      if (keys.has('BracketRight')) bombRun.y = clamp(bombRun.y + 40 * dt, 700, 2200);
      if (keys.has('Minus')) bombRun.spd = clamp(bombRun.spd - 8 * dt, c.min, c.max);
      if (keys.has('Equal')) bombRun.spd = clamp(bombRun.spd + 8 * dt, c.min, c.max);
      if (keys.has('Comma')) bombRun.drift = clamp((bombRun.drift || 0) - 8 * dt, -12, 12);
      if (keys.has('Period')) bombRun.drift = clamp((bombRun.drift || 0) + 8 * dt, -12, 12);
    }
    if (c.sight === 'dive' && mode === 'play') {
      craft.dive = true; craft.brakes = true;
      flyStep(craft, c, { turn: mouse.x * 0.4, pitch: 0, throttle: 0 }, dt, terrain.height(craft.x, craft.z), assist);
      const agl = craft.y - terrain.height(craft.x, craft.z);
      if (sirenOn && agl < 1100 && performance.now() - sirenAt > 900) { snd.siren(); sirenAt = performance.now(); }
      if (agl < c.warnAlt && !bombRun.warned) { bombRun.warned = true; toast('Release altitude'); }
    } else {
      holdRun(craft, bombRun, dt);
    }
    if (mode === 'play' && c.sight === 'norden' && bombRun.armed && bombRun.t > 4 && designated) {
      const p = predictDrop(0);
      const along = (designated.x - craft.x) * Math.sin(craft.yaw) + (designated.z - craft.z) * -Math.cos(craft.yaw);
      if (along > 40 && Math.hypot(p.x - designated.x, p.z - designated.z) < 90) dropBomb(false);
    }
    return;
  }
  const pad = [...(navigator.getGamepads?.() || [])].find(Boolean);
  let turn = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  let pitch = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
  if (pad) { turn += Math.abs(pad.axes[0]) > 0.15 ? pad.axes[0] : 0; pitch += Math.abs(pad.axes[1]) > 0.15 ? pad.axes[1] : 0; }
  if (!craft.trim) { turn += mouse.x * 0.85; pitch += -mouse.y * 0.7; }
  const thr = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0) - (keys.has('KeyC') ? 1 : 0);
  craft.brakes = keys.has('KeyX') || craft.dive;
  const hit = flyStep(craft, c, { turn, pitch, throttle: thr }, dt, terrain.height(craft.x, craft.z), assist);
  if (hit === 'ground') { hull -= 10 * dt; toast('Pull up'); }
  if (hit === 'stall') toast('Stall');
  if (Math.abs(craft.x) > MAP.half - 80 || Math.abs(craft.z) > MAP.half - 80) toast('Map edge. Turn onto a new heading.');
  craft.x = clamp(craft.x, -MAP.half + 20, MAP.half - 20);
  craft.z = clamp(craft.z, -MAP.half + 20, MAP.half - 20);
  craft.y = clamp(craft.y, terrain.height(craft.x, craft.z) + 10, 3600);
}

function aa(dt) {
  for (const t of targets.list) {
    if (!t.alive || t.kind !== 'aa') continue;
    const d = Math.hypot(t.x - craft.x, t.z - craft.z, t.y - craft.y);
    if (t.gun) t.gun.lookAt(craft.x, craft.y, craft.z);
    t.cd = (t.cd || 0) - dt;
    const stealth = CRAFT[pick].stealth;
    const reach = pick === 'b17' ? 2800 : 780;
    if (d < reach && t.cd <= 0) {
      t.cd = 0.55 + Math.random() * 0.5;
      const miss = 18 + stealth * 40 + craft.spd * 0.04;
      const hx = craft.x + (Math.random() - 0.5) * miss, hy = craft.y + (Math.random() - 0.5) * miss * 0.5, hz = craft.z + (Math.random() - 0.5) * miss;
      fx.flak(hx, hy, hz); snd.flak(d);
      if (Math.hypot(hx - craft.x, hy - craft.y, hz - craft.z) < 10) { hull -= 8 + Math.random() * 8; toast('Flak hit'); }
    }
  }
}

function guns(dt) {
  const c = CRAFT[pick];
  craft.gunCd -= dt;
  const firing = mouse.l || keys.has('KeyG') || keys.has('Space') && !sight;
  if (!c.guns || !firing || craft.gunCd > 0 || mode !== 'play' || (sight && weapon !== 'gun')) return;
  craft.gunCd = c.gunRate; snd.gun();
  const fxv = Math.sin(craft.yaw), fzv = -Math.cos(craft.yaw);
  for (const t of targets.list) if (t.alive) {
    const dx = t.x - craft.x, dz = t.z - craft.z, dy = t.y - craft.y;
    const along = dx * fxv + dz * fzv;
    if (along > 20 && along < 700 && Math.hypot(dx - fxv * along, dz - fzv * along, dy) < 16) {
      targets.blast(t.x, t.y + 1, t.z, 6, c.gunDmg, fx, terrain);
    }
  }
}

function placeCraft() {
  if (!craftMesh || !craft) return;
  craftMesh.position.set(craft.x, craft.y, craft.z);
  craftMesh.rotation.set(craft.pitch, craft.yaw, craft.roll, 'YXZ');
  craftMesh.visible = mode !== 'follow' && mode !== 'replay' && pilotCam !== 'cockpit' && !sight;
  const { dx, dz, px, pz } = axes();
  wingmen.forEach((w, i) => {
    const side = i ? 1 : -1;
    w.position.set(craft.x + px * 48 * side - dx * 36, craft.y - 10, craft.z + pz * 48 * side - dz * 36);
    w.rotation.set(craft.pitch, craft.yaw, craft.roll, 'YXZ');
    w.visible = pick === 'b17' && mode === 'play' && !sight;
  });
}

let bombMesh;
function drawBombs() {
  if (!bombMesh) {
    bombMesh = new THREE.InstancedMesh(bombGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.28, emissive: 0x6a4a12, emissiveIntensity: 0.55 }), 16);
    bombMesh.castShadow = true; scene.add(bombMesh);
  }
  const dummy = new THREE.Object3D();
  let n = 0;
  for (const b of bombs) if (!b.dead && n < 16) {
    dummy.position.set(b.x, b.y, b.z);
    dummy.rotation.set(Math.atan2(-b.vy, Math.hypot(b.vx, b.vz) || 1), Math.atan2(b.vx, b.vz), 0);
    const dist = camera ? camera.position.distanceTo(dummy.position) : 80;
    const s = mode === 'follow' || sight ? Math.max(10, dist * 0.018) : 4.6;
    dummy.scale.set(s, s, s); dummy.updateMatrix();
    bombMesh.setMatrixAt(n++, dummy.matrix);
  }
  bombMesh.count = n; bombMesh.instanceMatrix.needsUpdate = true;
  if (n && fx) {
    const b = bombs.find(q => !q.dead);
    if (b) fx.dust(b.x, b.y + 0.6, b.z, 2.8);
  }
}

function chaseCam(dt) {
  const fxv = Math.sin(craft.yaw), fzv = -Math.cos(craft.yaw);
  const rx = Math.cos(craft.yaw), rz = Math.sin(craft.yaw);
  let tx, ty, tz, lx, ly, lz;
  if (pilotCam === 'cockpit') {
    tx = craft.x + fxv * 2.2; ty = craft.y + 1.1; tz = craft.z + fzv * 2.2;
    lx = craft.x + fxv * 80; ly = craft.y + craft.pitch * 30; lz = craft.z + fzv * 80;
  } else if (pilotCam === 'side') {
    tx = craft.x + rx * 26; ty = craft.y + 4; tz = craft.z + rz * 26;
    lx = craft.x; ly = craft.y; lz = craft.z;
  } else if (pilotCam === 'far') {
    tx = craft.x - fxv * 70 * chaseZoom; ty = craft.y + 28 * chaseZoom; tz = craft.z - fzv * 70 * chaseZoom;
    lx = craft.x + fxv * 30; ly = craft.y - 8; lz = craft.z + fzv * 30;
  } else {
    tx = craft.x - fxv * 28 * chaseZoom; ty = craft.y + 8 * chaseZoom; tz = craft.z - fzv * 28 * chaseZoom;
    lx = craft.x + fxv * 40; ly = craft.y + craft.pitch * 20; lz = craft.z + fzv * 40;
  }
  camera.position.x = damp(camera.position.x, tx, 4, dt);
  camera.position.y = damp(camera.position.y, ty, 4, dt);
  camera.position.z = damp(camera.position.z, tz, 4, dt);
  camera.up.set(0, 1, 0);
  camera.lookAt(lx, ly, lz);
}

function tanksCam(tilt, dropY, look) {
  // Same seat as Tanks: Broken Ground. Up is the flight line. The glass looks down the bomb line.
  const { dx, dz, px, pz } = axes();
  const y = craft.y - (dropY || 0);
  camera.up.set(dx, 0, dz);
  camera.position.set(craft.x, y, craft.z);
  if (look) camera.lookAt(look.x, look.y, look.z);
  else {
    const d = Math.tan(tilt);
    camera.lookAt(craft.x + dx * d + px * craft.roll * 0.4, y - 1, craft.z + dz * d + pz * craft.roll * 0.4);
  }
  if (craftMesh) craftMesh.visible = false;
}

function stripLook() {
  const row = (mode === 'follow' && follow?.row?.length) ? follow.row : stickPlan();
  const p = row[Math.floor(row.length / 2)] || predictDrop(0);
  return { x: p.x, y: terrain.height(p.x, p.z) + 2, z: p.z };
}

function sightCam() {
  const c = CRAFT[pick];
  const { dx, dz } = axes();
  if (c.sight === 'dive') {
    camera.up.set(0, 1, 0);
    camera.fov = 62; camera.updateProjectionMatrix();
    camera.position.set(craft.x - dx * 2, craft.y + 1.4, craft.z - dz * 2);
    const lookY = craft.y + Math.sin(craft.pitch) * 220;
    camera.lookAt(craft.x + dx * 220, lookY, craft.z + dz * 220);
    if (craftMesh) craftMesh.visible = false;
  } else if (c.sight === 'hud' && weapon !== 'tgp') {
    camera.up.set(0, 1, 0);
    camera.fov = 58; camera.updateProjectionMatrix();
    camera.position.set(craft.x + dx * 3, craft.y + 1.2, craft.z + dz * 3);
    const aim = designated || predictDrop(0);
    const gy = terrain.height(aim.x, aim.z);
    camera.lookAt(aim.x, gy + 4, aim.z);
    if (craftMesh) craftMesh.visible = false;
  } else if (weapon === 'tgp' || c.sight === 'tgp') {
    const t = designated || nearestTarget();
    const tx = t ? t.x : craft.x + dx * 800, tz = t ? t.z : craft.z + dz * 800;
    camera.up.set(0, 1, 0);
    camera.fov = tgpFov(tx, tz); camera.updateProjectionMatrix();
    camera.position.set(craft.x, craft.y - 2, craft.z);
    camera.lookAt(tx, terrain.height(tx, tz) + 2, tz);
    if (craftMesh) craftMesh.visible = false;
  } else {
    // Same seat as Tanks: the glass looks down the bomb line. The sight is magnified so the town fills the eyepiece.
    sightTilt = damp(sightTilt, 0.53, 4, 1 / 30);
    camera.fov = nordenFov(); camera.updateProjectionMatrix();
    tanksCam(sightTilt, 0, stripLook());
  }
  $('sightMsg').textContent = sightStatus();
  if ($('nordenSet') && !$('nordenSet').hidden && bombRun) {
    $('nordenRead').textContent = `Alt ${Math.round(bombRun.y)} m · ${Math.round(bombRun.spd * 1.94384)} kn · drift ${(bombRun.drift || 0).toFixed(1)}°`;
  }
}

function followCam(dt) {
  if (!follow) return;
  follow.t += dt;
  // After the drop the Tanks sight swings down and watches the bombs all the way in, from the bomber seat.
  sightTilt = damp(sightTilt, 0.1, 1.1, dt);
  camera.fov = followFov(); camera.updateProjectionMatrix();
  const live = bombs.find(b => !b.dead);
  const impact = follow.hit ? { x: follow.hit.x, y: follow.hit.y + 2, z: follow.hit.z } : stripLook();
  // The bomber flies on. The sight stays with the stick and watches the bombs fall into the town.
  const { dx, dz } = axes();
  if (live) {
    camera.up.set(dx, 0, dz);
    camera.position.set(live.x - dx * 30, Math.max(live.y + 280, impact.y + 460), live.z - dz * 30);
    camera.lookAt(impact.x, impact.y, impact.z);
  } else {
    tanksCam(sightTilt, 0, impact);
  }
  if (craftMesh) craftMesh.visible = false;
  if (follow.hit) follow.reveal = Math.min(1, (follow.reveal || 0) + dt);
  // Hold the impact in the sight, then start the film. Wall time keeps a slow frame from stalling the cut.
  if (follow.hitAt && performance.now() - follow.hitAt > 1400 && bombs.every(b => b.dead)) startReplay();
}

function sightStatus() {
  const c = CRAFT[pick];
  if (mode === 'follow') return follow?.hit ? 'Watch them in' : 'Bombs away';
  if (c.sight === 'norden') return bombRun?.armed ? 'Sight armed. The stick drops at the release point.' : 'Line up the row';
  if (c.sight === 'dive') return 'Dive sight';
  return weapon.toUpperCase();
}

function startReplay() {
  const hit = follow?.hit || { x: craft.x, y: terrain.height(craft.x, craft.z), z: craft.z };
  replay = { t: 0, wall: 0, born: performance.now(), hit, snap: follow?.snap };
  mode = 'replay'; document.body.classList.add('replay');
  $('replayBar').hidden = false;
  $('bombsight').hidden = true;
  $('sight').hidden = true;
  document.body.dataset.bs = '0';
  camera.fov = 62; camera.updateProjectionMatrix();
  // deterministic: restore the drop snapshot, then the live world already has the result.
  // The film uses the recorded hit and camera cuts rather than re-rolling damage.
}

function replayCam(dt) {
  if (!replay) return;
  replay.t += dt;
  replay.wall = (performance.now() - replay.born) / 1000;
  const h = replay.hit, t = replay.t;
  const gy = terrain.height(h.x, h.z);
  camera.up.set(0, 1, 0);
  if (replay.wall < 2.4) {
    camera.position.set(h.x + 52, gy + 28, h.z + 44);
    camera.lookAt(h.x, gy + 6, h.z);
  } else if (replay.wall < 5.0) {
    camera.position.set(h.x - 40, gy + 18, h.z + 32);
    camera.lookAt(h.x, gy + 5, h.z);
  } else {
    camera.position.set(h.x + 26, gy + 40, h.z - 36);
    camera.lookAt(h.x, gy + 4, h.z);
  }
  if (replay.wall > 8.2) endReplay();
}

function endReplay() {
  const saved = follow?.cam || bombRun;
  replay = null; follow = null; mode = 'play';
  sight = false; bombRun = null; stickQueue = [];
  document.body.classList.remove('replay');
  document.body.dataset.bs = '0';
  document.body.dataset.tgp = '0';
  $('replayBar').hidden = true;
  $('bombsight').hidden = true;
  $('sight').hidden = true;
  $('nordenSet').hidden = true;
  camera.fov = 62; camera.updateProjectionMatrix();
  if (saved) {
    pilotCam = saved.cam || pilotCam;
    chaseZoom = saved.zoom || chaseZoom;
    camera.position.copy(saved.pos);
    camera.quaternion.copy(saved.quat);
    camera.up.set(0, 1, 0);
  }
  checkEnd();
}

function checkEnd() {
  if (hull <= 0) return finish(false);
  if (targets.primariesDown()) return finish(true);
  if (craft.bombs <= 0 && bombs.every(b => b.dead) && !targets.primariesDown()) toast('Bombs gone. Guns and rockets can still finish a damaged target.');
}

function finish(won) {
  mode = 'result'; snd.fly(false); document.body.dataset.s = 'result';
  $('result').hidden = false; $('hud').hidden = true;
  $('rt').textContent = won ? 'Valley struck' : 'Aircraft lost';
  $('rw').textContent = won ? 'The bridge, depot and rail yard are down. Damage stayed on the map between passes.' : 'Flak or the ground ended the run.';
  const down = targets.list.filter(t => !t.alive).length;
  $('rs').innerHTML = `<dt>Score</dt><dd>${score}</dd><dt>Targets destroyed</dt><dd>${down} of ${targets.list.length}</dd><dt>Hull</dt><dd>${Math.max(0, hull | 0)}</dd><dt>Debris pieces</dt><dd>${targets.debris.length}</dd><dt>Kernel</dt><dd>${kernel.kind}</dd><dt>Frame</dt><dd>${fps.toFixed(0)} fps · ${frameMs.toFixed(1)} ms</dd>`;
}

function hud() {
  const left = targets.list.filter(t => t.primary && t.alive).length;
  $('obj').textContent = `${left} primary targets left · ${craft.bombs} bombs · hull ${Math.max(0, hull | 0)} · ${kernel.kind}`;
  const kts = craft.spd * 1.94384, ft = craft.y * 3.28084;
  const hdg = headingOf();
  $('spd').textContent = `${kts.toFixed(0)} kn · ${(craft.spd * 3.6).toFixed(0)} km/h   ${ft.toFixed(0)} ft · ${craft.y.toFixed(0)} m   HDG ${hdg.toFixed(0).padStart(3, '0')}   VSI ${(craft.vs * 196.85).toFixed(0)} ft/min   ${craft.g.toFixed(1)} G${assist ? ' · assist' : ''}${craft.stall ? ' · STALL' : ''}`;
}

function drawOverlay() {
  const glass = $('sight');
  if (!glass || glass.hidden || !craft || !camera) return;
  const h2 = glass.getContext('2d');
  const W = glass.width, H = glass.height;
  const c = CRAFT[pick];
  const pt = projector(camera, W, H);
  const readout = `Altitude ${Math.round(craft.y)} m · ${Math.round(craft.y * 3.28084)} ft     Heading ${String(Math.round(headingOf())).padStart(3, '0')}°     ${Math.round(craft.spd * 1.94384)} kn`;
  if (mode === 'follow' || c.sight === 'norden') {
    const row = mode === 'follow' ? (follow?.row || []) : stickPlan();
    if (mode !== 'follow' && follow) follow.row = row;
    if (mode === 'play' && bombRun) bombRun.row = row;
    const hot = designated && row.some(p => Math.hypot(p.x - designated.x, p.z - designated.z) < 28);
    const marks = targets.list.filter(t => t.alive && t.spotted && (t.primary || t.kind === 'church' || t.kind === 'aa' || t === designated)).slice(0, 8);
    drawEyepiece(h2, W, H, {
      pt, ground: (x, z) => terrain.height(x, z),
      x: craft.x, z: craft.z, dx: Math.sin(craft.yaw), dz: -Math.cos(craft.yaw), lat: 0,
      row, hot, marks, bombs: bombs.filter(b => !b.dead),
      impact: follow?.hit ? { x: follow.hit.x, z: follow.hit.z, k: follow.reveal || 0 } : null,
      readout, msg: sightStatus(), dropped: mode === 'follow',
      bar: bombRun ? Math.max(0, 1 - bombRun.t / 18) : 1,
      half: Math.max(16, craft.y * 0.012), ring: Math.max(10, craft.y * 0.008),
      help: mode === 'follow' ? 'Watch them in' : 'Move the mouse or press A and D to line up. Click or Space drops the row. B goes back.',
    });
  } else if (c.sight === 'dive') {
    const agl = craft.y - terrain.height(craft.x, craft.z);
    drawDiveSight(h2, W, H, {
      pitch: craft.pitch, readout,
      msg: agl < c.warnAlt ? 'RELEASE' : 'Dive 60 to 80 degrees',
      warn: agl < c.warnAlt,
      help: 'X brakes · Space release · automatic pull-out after the drop',
    });
  } else if (weapon === 'tgp' || c.sight === 'tgp') {
    const t = designated || nearestTarget();
    const range = t ? Math.hypot(t.x - craft.x, craft.y - t.y, t.z - craft.z) : 0;
    drawTgp(h2, W, H, {
      title: c.sight === 'tgp' ? 'Sensor pod' : 'TGP',
      laser, target: t ? t.name : '',
      range: range ? `${Math.round(range)} m · ${Math.round(range * 3.28084)} ft` : '',
      help: 'L laser · Space release · M changes mode',
    });
  } else {
    const p = predictDrop(0);
    const q = pt(p.x, terrain.height(p.x, p.z) + 1, p.z);
    const along = designated ? (designated.x - craft.x) * Math.sin(craft.yaw) + (designated.z - craft.z) * -Math.cos(craft.yaw) : 9999;
    drawHud(h2, W, H, {
      mode: weapon, kts: Math.round(craft.spd * 1.94384), ft: Math.round(craft.y * 3.28084),
      m: Math.round(craft.y),
      hdg: Math.round(headingOf()), vsi: Math.round(craft.vs * 196.85), g: craft.g.toFixed(1),
      pipX: q[2] ? 0 : q[0] - W / 2, pipY: q[2] ? 40 : q[1] - H / 2,
      steer: designated ? clamp(((designated.x - craft.x) * Math.cos(craft.yaw) + (designated.z - craft.z) * Math.sin(craft.yaw)) / 200, -1, 1) : 0,
      cue: weapon === 'ccrp' && along > 0 && along < craft.spd * (p.t || 4),
      help: 'M cycles CCIP, CCRP, TGP, gun · Space releases',
    });
  }
}

let craterSeen = 0;
function syncHeights() {
  if (!terrain || terrain.craters.length === craterSeen) return;
  craterSeen = terrain.craters.length;
  heights = terrain.grid(HN);
  kernel.setHeights?.(heights);
}

function stepWorld(dt) {
  if (mode === 'play' || mode === 'follow') { stepFlight(dt); if (mode === 'play') { aa(dt); guns(dt); spot(); } }
  else if (mode === 'photo') { stepFlight(dt); }
  if (bombs.some(b => !b.dead)) {
    const arr = bombArray();
    kernel.stepBombs(arr, heights, HN, MAP.half, dt, wind.x, wind.z);
    bombs.forEach((b, i) => {
      const o = i * 10; b.x = arr[o]; b.y = arr[o + 1]; b.z = arr[o + 2]; b.vx = arr[o + 3]; b.vy = arr[o + 4]; b.vz = arr[o + 5]; b.life = arr[o + 6];
      const ground = terrain.height(b.x, b.z);
      if (b.glide && !b.dead && b.target && Math.hypot(b.target.x - b.x, b.target.z - b.z) > 350) b.vy = Math.max(b.vy, -3);
      if (!b.dead && (arr[o + 9] < 0.5 || b.y <= ground + 1.2 || (b.life || 0) > 46)) { b.y = ground + 0.5; b.dead = true; impact(b); }
    });
  }
  targets.update(dt, fx, kernel, heights, HN, MAP.half);
  fx.update(dt, wind);
  syncHeights();
}

function tick() {
  requestAnimationFrame(tick);
  const raw = clock.getDelta();
  const tA = performance.now();
  try {
  if ((mode === 'play' || mode === 'follow' || mode === 'replay' || mode === 'photo') && craft) {
    // Catch up in short steps so a slow frame does not freeze the bombs in the air.
    if (!paused) {
      let left = Math.min(1.0, raw);
      const slow = mode === 'replay' && replay && replay.t < 2.4 ? 0.32 : 1;
      while (left > 1e-4) {
        const dt = Math.min(1 / 30, left) * slow;
        stepWorld(dt);
        left -= Math.min(1 / 30, left);
      }
    }
    if (mode === 'play') { if (sight) sightCam(); else if (!paused) chaseCam(Math.min(0.05, raw)); }
    placeCraft();
    drawBombs();
    if (mode === 'follow') followCam(paused ? 0 : Math.min(0.25, raw));
    if (mode === 'replay' && !paused) replayCam(Math.min(0.25, raw));
    if (!(mode === 'play' || mode === 'follow') && $('sight')) $('sight').hidden = true;
    if (mode === 'play' || mode === 'follow' || mode === 'replay') { hud(); fadeToast(); if (!paused && mode === 'play' && hull <= 0) finish(false); }
    const focus = mode === 'photo' ? camera.position : craft;
    sun.target.position.set(focus.x, mode === 'photo' ? 8 : craft.y, focus.z);
    sun.position.set(focus.x - 400, (mode === 'photo' ? 8 : craft.y) + 520, focus.z + 280);
    if (targets.lod) {
      const look = (sight || mode === 'follow') ? (follow?.hit || designated || stripLook()) : null;
      targets.lod(camera, look);
    }
  } else if (mode === 'title') {
    const t = performance.now() * 0.00008;
    camera.position.set(Math.sin(t) * 220, 95, Math.cos(t) * 220 + 40);
    camera.lookAt(80, 12, -40);
  }
  const letter = mode === 'replay';
  const dof = mode === 'replay' && quality.dof;
    if (quality.bloom) post.draw(scene, camera, true, dof, letter);
  else { R.setRenderTarget(null); R.render(scene, camera); }
  if ((mode === 'play' || mode === 'follow') && sight && craft) drawOverlay();
  frameMs = raw * 1000;
  fpsN++; fpsT += raw; if (fpsT > 0.5) { fps = fpsN / fpsT; fpsN = 0; fpsT = 0; }
  } catch (err) { window.__otErr = String(err && err.stack || err); console.error(err); }
  window.__ot = { fps, frameMs, debris: targets?.debris.length || 0, fragments: targets?.list.reduce((n, t) => n + (t.chunks?.length || 0), 0) || 0, thrown: targets?.list.reduce((n, t) => n + (t.thrown || 0), 0) || 0, kernel: kernel?.kind, mode, quality: qualityKey, err: window.__otErr || null };
  window.__otApi = {
    flyTo(x, y, z, yaw = 0) { if (!craft) return; craft.x = x; craft.y = y; craft.z = z; craft.yaw = yaw; craft.pitch = 0; hull = Math.max(hull, 800); if (mode === 'result' || mode === 'photo') { mode = 'play'; $('result').hidden = true; $('hud').hidden = false; } },
    hold(on) { paused = !!on; },
    photo(x, y, z, tx, ty, tz) { mode = 'photo'; camera.up.set(0, 1, 0); const gy = terrain.height(x, z); camera.position.set(x, Math.max(y, gy + 2.2), z); camera.lookAt(tx, ty, tz); $('hud').hidden = true; $('result').hidden = true; },
    camState() { return { mode, sight, pilotCam, zoom: chaseZoom, y: camera.position.y, bomb: bombs.find(b => !b.dead) || null, hit: follow?.hit || replay?.hit || null, replayT: replay?.t || 0, aim: { ...aim } }; },
    aimAt(x, z) { aim.x = x; aim.z = z; },
    pipper() {
      if (!craft) return null;
      const p = kernel.predict(heights, HN, MAP.half, craft.x, craft.y, craft.z, Math.sin(craft.yaw) * craft.spd, -1, -Math.cos(craft.yaw) * craft.spd, wind.x, wind.z);
      return { x: p.x + aim.x, z: p.z + aim.z, t: p.t };
    },
    leaveFollow() { if (mode === 'follow' || mode === 'replay' || mode === 'photo') { endReplay(); mode = 'play'; } sight = false; bombRun = null; $('bombsight').hidden = true; $('sight').hidden = true; $('nordenSet').hidden = true; $('hud').hidden = false; document.body.dataset.bs = '0'; },
    sight() { enterBombRun(); },
    mode(name) { weapon = name; if (name === 'tgp') { laser = false; } },
    laser(on) { laser = !!on; if (laser) designated = designated || nearestTarget(); },
    dive() { craft.dive = true; craft.brakes = true; enterBombRun(); },
    cam(name) { if (CAMS.includes(name)) pilotCam = name; },
    stats() { return { buildings: targets.counts.buildings, trees: targets.counts.trees, cars: targets.counts.cars, map: MAP.size, pilotCam, mode, sight, zoom: chaseZoom, debris: targets.debris.length }; },
    house() {
      const t = targets.list.find(q => q.alive && q.style === 'cottage' && Math.hypot(q.x + 180, q.z - 420) < 80)
        || targets.list.find(q => q.alive && (q.style === 'cottage' || q.style === 'townhouse' || q.style === 'lod'));
      return t ? { x: t.x, y: t.y, z: t.z, yaw: t.yaw, name: t.name } : null;
    },
    drop() { dropBomb(false); },
    blast(x, z) { const y = terrain.height(x, z); impact({ x, y: y + 1, z }); },
    wreck(name) {
      const t = targets.list.find(q => q.name === name) || targets.list.find(q => q.blocks);
      if (!t) return null;
      for (let i = 0; i < 6 && t.alive; i++) targets.blast(t.x, t.y + 2, t.z, 28, 80, fx, terrain);
      heights = terrain.grid(HN); kernel.setHeights?.(heights);
      return { name: t.name, alive: t.alive, thrown: t.thrown || 0, debris: targets.debris.length, chunks: t.chunks?.length || 0 };
    },
    end() { finish(targets.primariesDown()); },
    craft: () => craft,
  };
}

function wire() {
  $('go').onclick = () => start();
  $('howBtn').onclick = () => { $('how').hidden = false; $('title').hidden = true; };
  $('credBtn').onclick = () => { $('credits').hidden = false; $('title').hidden = true; };
  document.querySelectorAll('.back').forEach(b => b.onclick = () => { $('how').hidden = $('credits').hidden = true; $('title').hidden = false; });
  $('pz').onclick = () => pause(true);
  $('resume').onclick = () => pause(false);
  $('retry').onclick = () => start();
  $('quit').onclick = () => location.reload();
  $('again').onclick = () => start();
  $('toTitle').onclick = () => location.reload();
  $('dropBtn').onclick = () => dropBomb(CRAFT[pick].bombKind === 'guided');
  $('sightBack').onclick = () => leaveBombRun();
  $('skipReplay').onclick = () => endReplay();
  addEventListener('keydown', e => {
    keys.add(e.code);
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (mode === 'replay') endReplay();
      else if (mode === 'play' || mode === 'follow') pause(!paused);
    }
    if (mode !== 'play' || paused) return;
    if (e.code === 'KeyB') { if (sight) leaveBombRun(); else enterBombRun(); snd.click(); }
    if (e.code === 'KeyV') { pilotCam = CAMS[(CAMS.indexOf(pilotCam) + 1) % CAMS.length]; toast(pilotCam + ' view'); }
    if (e.code === 'Space') { e.preventDefault(); if (sight) dropBomb(weapon === 'tgp' || CRAFT[pick].bombKind === 'guided'); }
    if (e.code === 'KeyR') dropBomb(true);
    if (e.code === 'KeyT') { craft.trim = !craft.trim; toast(craft.trim ? 'Trim on' : 'Trim off'); }
    if (e.code === 'KeyH') { assist = !assist; if ($('assist')) $('assist').checked = assist; toast(assist ? 'Assist on' : 'Assist off'); }
    if (e.code === 'KeyX') { craft.brakes = !craft.brakes; if (CRAFT[pick].sight === 'dive') { craft.dive = craft.brakes; if (craft.dive && !sight) enterBombRun(); } toast(craft.brakes ? 'Dive brakes' : 'Brakes in'); }
    if (e.code === 'KeyN') { sirenOn = !sirenOn; toast(sirenOn ? 'Siren on' : 'Siren off'); }
    if (e.code === 'KeyL') { laser = !laser; designated = designated || nearestTarget(); toast(laser ? 'Laser on' : 'Laser off'); }
    if (e.code === 'KeyM') {
      const modes = CRAFT[pick].sight === 'tgp' ? ['tgp', 'glide'] : ['ccip', 'ccrp', 'tgp', 'gun'];
      weapon = modes[(modes.indexOf(weapon) + 1) % modes.length];
      toast(weapon.toUpperCase());
      document.body.dataset.tgp = sight && weapon === 'tgp' ? '1' : '0';
      document.body.dataset.bs = sight && weapon !== 'tgp' && CRAFT[pick].sight === 'norden' ? '1' : document.body.dataset.bs;
      if (sight) { camera.fov = weapon === 'tgp' ? 12 : 58; camera.updateProjectionMatrix(); }
    }
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('pointermove', e => {
    mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1;
    if (sight && mode === 'play') lookDX += e.movementX || 0;
  });
  addEventListener('pointerdown', e => { if (e.button === 0) { mouse.l = true; if (mode === 'play' && sight && e.target === $('view')) dropBomb(false); } if (e.button === 2) { mouse.r = true; if (mode === 'play') dropBomb(true); } });
  addEventListener('pointerup', e => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('resize', size);
  addEventListener('wheel', e => {
    if (mode !== 'play' || sight) return;
    chaseZoom = clamp(chaseZoom + Math.sign(e.deltaY) * 0.08, 0.55, 2.4);
  }, { passive: true });
}
function pause(on) {
  if (mode !== 'play' && mode !== 'follow') return;
  paused = on; $('pause').hidden = !on; snd.hold(on);
}

wire();
boot().catch(err => { console.error(err); $('load').textContent = 'The game could not start. ' + (err.message || err); });
