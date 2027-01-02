// Over Target. Static files, no build step. JavaScript steps bombs and debris; Blood is the measured alternate.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CRAFT, QUALITY, MAP, clamp, damp, KEY } from './core.js';
import { Terrain } from './terrain.js';
import { FX } from './fx.js';
import { Targets } from './targets.js';
import { Post } from './post.js';
import { Sound } from './audio.js';
import { loadKernel, jsKernel } from './simload.js';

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
  camera = new THREE.PerspectiveCamera(62, 1, 0.6, 9000);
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
  hull = c.hull; score = 0; bombs.length = 0; sight = false; follow = null; replay = null;
  craft = { x: 40, y: 220, z: 1650, yaw: Math.PI, pitch: 0, roll: 0, spd: c.cruise, bombs: c.bombs, rockets: c.rockets, gunCd: 0, alive: true };
  mode = 'play'; paused = false; document.body.dataset.s = 'play';
  $('title').hidden = true; $('hud').hidden = false; $('pause').hidden = true; $('result').hidden = true;
  $('craftName').textContent = c.name;
  snd.fly(true, c.engine);
  t0 = performance.now();
  toast('Targets are hidden until you fly close enough to spot them.');
}

function toast(t) { $('toast').textContent = t; }

function spot() {
  for (const t of targets.list) {
    const d = Math.hypot(t.x - craft.x, t.z - craft.z);
    const hidden = fx.columns.some(c => Math.hypot(c.x - craft.x, c.z - craft.z) < 80 && craft.y < c.y + 40);
    if (!t.spotted && d < (sight ? 900 : 620) && craft.y < 520 && !hidden) {
      t.spotted = true; toast('Spotted: ' + t.name);
    }
  }
}

function dropBomb(guided) {
  const c = CRAFT[pick];
  if (craft.bombs <= 0) return toast('No bombs left.');
  craft.bombs--;
  const fxv = Math.sin(craft.yaw), fzv = -Math.cos(craft.yaw);
  bombs.push({
    x: craft.x, y: craft.y - 3, z: craft.z,
    vx: fxv * craft.spd, vy: -2, vz: fzv * craft.spd,
    guided: guided || c.bombKind === 'guided' ? 1 : 0,
    target: nearestTarget(),
  });
  snd.drop();
  follow = { t: 0, bomb: bombs[bombs.length - 1], snap: snapshot() };
  mode = 'follow';
  sight = false; $('bombsight').hidden = true;
}

function nearestTarget() {
  let best = null, bd = 1e9;
  for (const t of targets.list) if (t.alive && t.spotted) {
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
    if (b.guided && b.target && b.target.alive) {
      b.vx += (b.target.x - b.x) * 0.8 * 0.016;
      b.vz += (b.target.z - b.z) * 0.8 * 0.016;
    }
  });
  return a;
}

function impact(b) {
  const c = CRAFT[pick];
  const radius = 16 + c.bombMass / 22;
  const power = 28 + c.bombMass / 10;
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
  if (follow) follow.hit = { x: b.x, y: b.y, z: b.z, ev };
}

function stepFlight(dt) {
  const c = CRAFT[pick];
  const pad = [...(navigator.getGamepads?.() || [])].find(Boolean);
  let turn = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  let pitch = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
  if (pad) { turn += Math.abs(pad.axes[0]) > 0.15 ? pad.axes[0] : 0; pitch += Math.abs(pad.axes[1]) > 0.15 ? pad.axes[1] : 0; }
  if (!sight) { turn += mouse.x * 0.85; pitch += -mouse.y * 0.7; }
  else { craft.yaw += mouse.x * 0.4 * dt; }
  craft.yaw += turn * c.turn * dt;
  craft.pitch = damp(craft.pitch, clamp(pitch, -1, 1) * 0.7, 4, dt);
  craft.roll = damp(craft.roll, -turn * 0.7, 5, dt);
  const thr = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0) - (keys.has('KeyC') ? 1 : 0);
  const want = clamp(c.cruise + thr * (c.max - c.cruise) * 0.7 - craft.pitch * 18, c.min, c.max);
  craft.spd = damp(craft.spd, want, 1.6, dt);
  const cp = Math.cos(craft.pitch);
  craft.x += Math.sin(craft.yaw) * craft.spd * cp * dt;
  craft.z += -Math.cos(craft.yaw) * craft.spd * cp * dt;
  craft.y += Math.sin(craft.pitch) * craft.spd * dt;
  const ground = terrain.height(craft.x, craft.z);
  if (craft.y < ground + 14) { craft.y = ground + 14; craft.pitch = Math.max(craft.pitch, 0.12); hull -= 10 * dt; toast('Pull up'); }
  if (Math.abs(craft.x) > MAP.half - 40 || Math.abs(craft.z) > MAP.half - 40) { craft.yaw += Math.PI * dt; toast('Turn back. The valley is behind you.'); }
  craft.x = clamp(craft.x, -MAP.half + 20, MAP.half - 20);
  craft.z = clamp(craft.z, -MAP.half + 20, MAP.half - 20);
  craft.y = clamp(craft.y, ground + 10, 900);
}

function aa(dt) {
  for (const t of targets.list) {
    if (!t.alive || t.kind !== 'aa') continue;
    const d = Math.hypot(t.x - craft.x, t.z - craft.z, t.y - craft.y);
    if (t.gun) t.gun.lookAt(craft.x, craft.y, craft.z);
    t.cd = (t.cd || 0) - dt;
    const stealth = CRAFT[pick].stealth;
    if (d < 780 && t.cd <= 0) {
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
  if (!c.guns || !firing || craft.gunCd > 0 || mode !== 'play' || sight) return;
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
  craftMesh.visible = !sight && mode !== 'follow';
}

let bombMesh;
function drawBombs() {
  if (!bombMesh) {
    bombMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshStandardMaterial({ color: 0x2c2a24, roughness: 0.45, metalness: 0.35 }), 12);
    bombMesh.castShadow = true; scene.add(bombMesh);
  }
  const dummy = new THREE.Object3D();
  let n = 0;
  for (const b of bombs) if (!b.dead && n < 12) {
    dummy.position.set(b.x, b.y, b.z); dummy.scale.set(1, 1.6, 1); dummy.updateMatrix();
    bombMesh.setMatrixAt(n++, dummy.matrix);
  }
  bombMesh.count = n; bombMesh.instanceMatrix.needsUpdate = true;
}

function chaseCam(dt) {
  const back = 28, up = 8;
  const fxv = Math.sin(craft.yaw), fzv = -Math.cos(craft.yaw);
  const tx = craft.x - fxv * back, tz = craft.z - fzv * back, ty = craft.y + up;
  camera.position.x = damp(camera.position.x, tx, 4, dt);
  camera.position.y = damp(camera.position.y, ty, 4, dt);
  camera.position.z = damp(camera.position.z, tz, 4, dt);
  camera.up.set(0, 1, 0);
  camera.lookAt(craft.x + fxv * 40, craft.y + craft.pitch * 20, craft.z + fzv * 40);
}

function sightCam() {
  const fxv = Math.sin(craft.yaw), fzv = -Math.cos(craft.yaw);
  const p = kernel.predict(heights, HN, MAP.half, craft.x, craft.y, craft.z, Math.sin(craft.yaw) * craft.spd, -1, -Math.cos(craft.yaw) * craft.spd, wind.x, wind.z);
  camera.up.set(0, 1, 0);
  camera.position.set(craft.x - fxv * 8, craft.y + 6, craft.z - fzv * 8);
  camera.lookAt(p.x, terrain.height(p.x, p.z) + 2, p.z);
  if (craftMesh) craftMesh.visible = false;
  const c = CRAFT[pick];
  $('sightMsg').textContent = `${c.bombKind === 'guided' ? 'Pod' : 'Bombsight'} · pipper ${p.x.toFixed(0)}, ${p.z.toFixed(0)} · ${craft.bombs} left`;
}

function followCam(dt) {
  follow.t += dt;
  const live = bombs.find(b => !b.dead) || follow.bomb;
  if (live) {
    camera.up.set(0, 1, 0);
    const sp = Math.hypot(live.vx, live.vz) || 1;
    camera.position.set(live.x - live.vx / sp * 28, live.y + 16, live.z - live.vz / sp * 28);
    camera.lookAt(live.x + live.vx * 0.15, live.y - 4, live.z + live.vz * 0.15);
  }
  if (follow.t > 0.4 && bombs.every(b => b.dead) && !follow.replayAt) follow.replayAt = follow.t + 1.1;
  if (follow.replayAt && follow.t > follow.replayAt) startReplay();
}

function startReplay() {
  const hit = follow?.hit || { x: craft.x, y: terrain.height(craft.x, craft.z), z: craft.z };
  replay = { t: 0, hit, snap: follow.snap };
  mode = 'replay'; document.body.classList.add('replay');
  $('replayBar').hidden = false;
  // deterministic: restore the drop snapshot, then the live world already has the result.
  // The film uses the recorded hit and camera cuts rather than re-rolling damage.
}

function replayCam(dt) {
  replay.t += dt;
  const h = replay.hit, t = replay.t;
  const slow = t > 1.1 && t < 2.4 ? 0.35 : 1;
  replay.t += dt * (slow - 1);
  if (t < 1.4) {
    camera.position.set(h.x + 36, h.y + 18, h.z + 28);
  } else if (t < 3.2) {
    camera.position.set(h.x - 22, h.y + 7, h.z + 16);
  } else {
    camera.position.set(h.x + 10, h.y + 42, h.z - 30);
  }
  camera.up.set(0, 1, 0);
  camera.lookAt(h.x, h.y + 3, h.z);
  if (t > 5.2) endReplay();
}

function endReplay() {
  replay = null; follow = null; mode = 'play';
  document.body.classList.remove('replay');
  $('replayBar').hidden = true;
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
  $('spd').textContent = `${craft.spd.toFixed(0)} m/s  ${craft.y.toFixed(0)} m`;
}

let craterSeen = 0;
function syncHeights() {
  if (!terrain || terrain.craters.length === craterSeen) return;
  craterSeen = terrain.craters.length;
  heights = terrain.grid(HN);
  kernel.setHeights?.(heights);
}

function stepWorld(dt) {
  if (mode === 'play') { stepFlight(dt); aa(dt); guns(dt); spot(); }
  else if (mode === 'photo') { stepFlight(dt); }
  if (bombs.some(b => !b.dead)) {
    const arr = bombArray();
    kernel.stepBombs(arr, heights, HN, MAP.half, dt, wind.x, wind.z);
    bombs.forEach((b, i) => {
      const o = i * 10; b.x = arr[o]; b.y = arr[o + 1]; b.z = arr[o + 2]; b.vx = arr[o + 3]; b.vy = arr[o + 4]; b.vz = arr[o + 5]; b.life = arr[o + 6];
      const ground = terrain.height(b.x, b.z);
      if (!b.dead && (arr[o + 9] < 0.5 || b.y <= ground + 1.2 || (b.life || 0) > 16)) { b.y = ground + 0.5; b.dead = true; impact(b); }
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
  if ((mode === 'play' || mode === 'follow' || mode === 'replay' || mode === 'photo') && !paused && craft) {
    // Catch up in short steps so a slow frame does not freeze the bombs in the air.
    let left = Math.min(0.25, raw);
    while (left > 1e-4) {
      const dt = Math.min(1 / 30, left);
      stepWorld(dt);
      left -= dt;
    }
    if (mode === 'play') { chaseCam(Math.min(0.05, raw)); if (sight) sightCam(); }
    placeCraft();
    drawBombs();
    if (mode === 'follow') followCam(Math.min(0.05, raw));
    if (mode === 'replay') replayCam(Math.min(0.05, raw));
    if (mode === 'play') { hud(); if (hull <= 0) finish(false); }
    sun.target.position.set(craft.x, craft.y, craft.z);
    sun.position.set(craft.x - 400, craft.y + 520, craft.z + 280);
  } else if (mode === 'title') {
    const t = performance.now() * 0.00008;
    camera.position.set(Math.sin(t) * 220, 95, Math.cos(t) * 220 + 40);
    camera.lookAt(80, 12, -40);
  }
  const letter = mode === 'replay';
  const dof = mode === 'replay' && quality.dof;
  if (quality.bloom) post.draw(scene, camera, true, dof, letter);
  else { R.setRenderTarget(null); R.render(scene, camera); }
  frameMs = raw * 1000;
  fpsN++; fpsT += raw; if (fpsT > 0.5) { fps = fpsN / fpsT; fpsN = 0; fpsT = 0; }
  } catch (err) { window.__otErr = String(err && err.stack || err); console.error(err); }
  window.__ot = { fps, frameMs, debris: targets?.debris.length || 0, fragments: targets?.list.reduce((n, t) => n + (t.chunks?.length || 0), 0) || 0, thrown: targets?.list.reduce((n, t) => n + (t.thrown || 0), 0) || 0, kernel: kernel?.kind, mode, quality: qualityKey, err: window.__otErr || null };
  window.__otApi = {
    flyTo(x, y, z) { if (!craft) return; craft.x = x; craft.y = y; craft.z = z; craft.yaw = Math.PI; craft.pitch = -0.08; hull = Math.max(hull, 200); if (mode === 'result') { mode = 'play'; $('result').hidden = true; $('hud').hidden = false; } },
    photo(x, y, z, tx, ty, tz) { mode = 'photo'; camera.up.set(0, 1, 0); camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); $('hud').hidden = true; $('result').hidden = true; },
    leaveFollow() { if (mode === 'follow' || mode === 'replay') endReplay(); sight = false; $('bombsight').hidden = true; },
    sight() { sight = true; $('bombsight').hidden = false; },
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
  $('sightBack').onclick = () => { sight = false; $('bombsight').hidden = true; };
  $('skipReplay').onclick = () => endReplay();
  addEventListener('keydown', e => {
    keys.add(e.code);
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (mode === 'replay') endReplay();
      else if (mode === 'play' || mode === 'follow') pause(!paused);
    }
    if (mode !== 'play' || paused) return;
    if (e.code === 'KeyB') { sight = !sight; $('bombsight').hidden = !sight; snd.click(); }
    if (e.code === 'Space') { e.preventDefault(); if (sight || mode === 'play') dropBomb(false); }
    if (e.code === 'KeyR') dropBomb(true);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('pointermove', e => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; });
  addEventListener('pointerdown', e => { if (e.button === 0) mouse.l = true; if (e.button === 2) { mouse.r = true; if (mode === 'play') dropBomb(true); } });
  addEventListener('pointerup', e => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('resize', size);
}
function pause(on) {
  if (mode !== 'play' && mode !== 'follow') return;
  paused = on; $('pause').hidden = !on; snd.hold(on);
}

wire();
boot().catch(err => { console.error(err); $('load').textContent = 'The game could not start. ' + (err.message || err); });
