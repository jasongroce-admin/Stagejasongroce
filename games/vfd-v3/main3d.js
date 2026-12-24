// VFD V3 - PBR materials + better lighting
let scene, camera, renderer;
let keys = {};
let mouseX = 0, mouseY = 0;
let isLocked = false;
let spraying = false;
let braced = false;
let pattern = 0;
let pressure = 1;
let balance = 0;
let currentTool = "nozzle";
let onLadder = false;
let ladderProgress = 0;
let onRoof = false;
let fallen = false;

const patterns = ["Straight", "Narrow Fog", "Wide Fog"];
const pressures = ["Low", "Medium", "High"];
const tools = ["nozzle", "pike", "tic"];
const breakableWalls = [];
let waterStream, hands, fireGroup, ladderGroup;
let dialogueBox;

const startDiv = document.getElementById("start");

function init() {
  if (typeof THREE === "undefined") {
    startDiv.innerHTML = "Three.js failed to load.";
    return;
  }

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87c4ff);
  scene.fog = new THREE.FogExp2(0x87c4ff, 0.006);

  camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 300);
  camera.position.set(0, 1.6, 18);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  document.body.insertBefore(renderer.domElement, document.body.firstChild);

  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const sun = new THREE.DirectionalLight(0xfff8ee, 1.25);
  sun.position.set(25, 40, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 100;
  sun.shadow.camera.left = -40;
  sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -40;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(0xb0d8ff, 0x3a5a20, 0.4);
  scene.add(hemi);

  const groundMat = new THREE.MeshStandardMaterial({ color: 0x4a7c2a, roughness: 0.9, metalness: 0.0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const grassMat = new THREE.MeshStandardMaterial({ color: 0x3d6b18, roughness: 0.85 });
  for (let i = 0; i < 60; i++) {
    const h = 0.25 + Math.random() * 0.35;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12, h, 4), grassMat);
    tuft.position.set((Math.random() - 0.5) * 50, h * 0.5, (Math.random() - 0.5) * 50);
    tuft.castShadow = true;
    scene.add(tuft);
  }

  buildHouse();
  buildLadder();
  buildHands();
  buildWaterStream();
  buildFire();
  buildDialogue();

  startDiv.addEventListener("click", () => renderer.domElement.requestPointerLock());
  document.addEventListener("pointerlockchange", () => {
    isLocked = document.pointerLockElement === renderer.domElement;
    startDiv.style.display = isLocked ? "none" : "block";
  });
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("keyup", onKeyUp);
  document.addEventListener("mousedown", e => { if (e.button === 0 && isLocked && currentTool === "nozzle") spraying = true; });
  document.addEventListener("mouseup", e => { if (e.button === 0) spraying = false; });
  document.addEventListener("mousemove", onMouseMove);
  window.addEventListener("resize", onResize);
}

function buildHouse() {
  const siding = new THREE.MeshStandardMaterial({ color: 0xd4b896, roughness: 0.75, metalness: 0.05 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.8, metalness: 0.1 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.6 });
  const weakMat = new THREE.MeshStandardMaterial({ color: 0xe0c4a0, roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 10), siding);
  body.position.set(0, 3, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  scene.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.3, 9.5), roofMat);
  roof.position.set(0, 6.15, 0);
  roof.castShadow = true;
  roof.receiveShadow = true;
  scene.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.8, 0.1), doorMat);
  door.position.set(0, 1.4, 5.05);
  door.castShadow = true;
  scene.add(door);

  const winMat = new THREE.MeshStandardMaterial({ color: 0xa0d0ee, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.65 });
  [-4, 4].forEach(x => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 0.08), winMat);
    win.position.set(x, 3.8, 5.02);
    scene.add(win);
  });

  [-3.5, 3.5].forEach(x => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2, 0.1), weakMat);
    panel.position.set(x, 2.8, 5.08);
    panel.userData = { health: 100, broken: false };
    panel.castShadow = true;
    scene.add(panel);
    breakableWalls.push(panel);
  });
}

function buildLadder() {
  ladderGroup = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xb0b0b0, roughness: 0.4, metalness: 0.7 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x707070, roughness: 0.5, metalness: 0.6 });

  [-0.38, 0.38].forEach(x => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 7.2, 0.06), metal);
    rail.position.set(x, 3.6, 0);
    rail.castShadow = true;
    ladderGroup.add(rail);
  });

  for (let i = 0; i < 15; i++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.045, 0.045), dark);
    rung.position.set(0, 0.35 + i * 0.46, 0);
    rung.castShadow = true;
    ladderGroup.add(rung);
  }

  ladderGroup.position.set(5.8, 0, 4.2);
  scene.add(ladderGroup);
}

function buildHands() {
  hands = new THREE.Group();
  const glove = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.7 });
  const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.35, metalness: 0.4 });

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.48, 12), nozzleMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0.18, -0.24, -0.48);
  hands.add(nozzle);

  const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.13), glove);
  h1.position.set(0.05, -0.2, -0.26);
  hands.add(h1);
  const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.13), glove);
  h2.position.set(0.34, -0.2, -0.26);
  hands.add(h2);

  camera.add(hands);
  scene.add(camera);
}

function buildWaterStream() {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(150 * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  waterStream = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xc8e8ff,
    size: 0.08,
    transparent: true,
    opacity: 0.92,
    sizeAttenuation: true
  }));
  waterStream.visible = false;
  scene.add(waterStream);
}

function buildFire() {
  fireGroup = new THREE.Group();
  const flame = new THREE.MeshBasicMaterial({ color: 0xff5500 });
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.16 + Math.random() * 0.1, 0.55 + Math.random() * 0.45, 6), flame);
    f.position.set((Math.random() - 0.5) * 2.4, 0.2, (Math.random() - 0.5) * 1.6);
    f.userData.base = f.position.y;
    fireGroup.add(f);
  }
  fireGroup.position.set(-1, 6.3, 0.8);
  scene.add(fireGroup);
}

function buildDialogue() {
  dialogueBox = document.createElement("div");
  dialogueBox.style.cssText = "position:absolute;bottom:60px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.9);color:#fff;padding:12px 20px;border-radius:8px;max-width:480px;text-align:center;z-index:30;display:none;font-size:14px;";
  document.body.appendChild(dialogueBox);
}

function showDialogue(text, duration = 4500) {
  dialogueBox.innerHTML = text;
  dialogueBox.style.display = "block";
  setTimeout(() => { dialogueBox.style.display = "none"; }, duration);
}

function onKeyDown(e) {
  keys[e.code] = true;
  if (e.code === "KeyQ") cyclePattern(-1);
  if (e.code === "KeyE") cyclePattern(1);
  if (e.code === "KeyR") changePressure(1);
  if (e.code === "KeyF") changePressure(-1);
  if (e.code === "Digit1") switchTool(0);
  if (e.code === "Digit2") switchTool(1);
  if (e.code === "Digit3") switchTool(2);
  if (e.code === "ControlLeft" || e.code === "ControlRight") braced = true;
  if (e.code === "KeyW" || e.code === "Space") tryLadder(1);
  if (e.code === "KeyS") tryLadder(-1);
}
function onKeyUp(e) {
  keys[e.code] = false;
  if (e.code === "ControlLeft" || e.code === "ControlRight") braced = false;
}
function onMouseMove(e) {
  if (!isLocked || onLadder) return;
  mouseX -= e.movementX * 0.0016;
  mouseY -= e.movementY * 0.0016;
  mouseY = Math.max(-1.15, Math.min(1.15, mouseY));
}

function switchTool(i) {
  currentTool = tools[i];
  hands.visible = currentTool === "nozzle";
  const el = document.getElementById("tool-display");
  if (el) el.textContent = currentTool.toUpperCase();
}
function cyclePattern(d) {
  if (currentTool !== "nozzle") return;
  pattern = (pattern + d + 3) % 3;
  const el = document.getElementById("pattern");
  if (el) el.textContent = patterns[pattern];
}
function changePressure(d) {
  if (currentTool !== "nozzle") return;
  pressure = Math.max(0, Math.min(2, pressure + d));
  const el = document.getElementById("pressure");
  if (el) el.textContent = pressures[pressure];
}

function tryLadder(dir) {
  if (fallen) return;
  const base = new THREE.Vector3(5.8, 0.6, 4.2);
  const top = new THREE.Vector3(5.8, 6.1, 4.2);
  const dBase = camera.position.distanceTo(base);
  const dTop = camera.position.distanceTo(top);

  if (!onLadder && !onRoof && dBase < 2.6 && dir > 0) {
    onLadder = true;
    ladderProgress = 0.02;
    showDialogue("On ladder. Hold W to climb up, S to climb down.", 2000);
  } else if (!onLadder && onRoof && dTop < 2.3 && dir < 0) {
    onLadder = true;
    ladderProgress = 0.96;
    onRoof = false;
    showDialogue("Connected. S to descend, W to step back onto the roof.", 2200);
  } else if (onLadder) {
    ladderProgress = Math.max(0, Math.min(1, ladderProgress + dir * 0.055));
    if (ladderProgress < 0.025) {
      onLadder = false;
      camera.position.set(5.8, 1.6, 6.8);
    }
    if (ladderProgress > 0.975) {
      onLadder = false;
      onRoof = true;
      camera.position.set(4.5, 6.4, 3.0);
      showDialogue("On the roof. Stay near the ladder.", 2500);
    }
  }
}

function updateLadder() {
  if (!onLadder) return;
  const base = new THREE.Vector3(5.8, 0.9, 4.2);
  const top = new THREE.Vector3(5.8, 6.2, 4.2);
  camera.position.lerpVectors(base, top, ladderProgress);
  camera.lookAt(5.8, camera.position.y + 0.15, 2.8);
}

function checkFall() {
  if (!onRoof || onLadder || fallen) return;
  const p = camera.position;
  if (Math.abs(p.x) > 5.9 || Math.abs(p.z) > 4.9 || p.y < 5.8) {
    fallen = true;
    onRoof = false;
    camera.position.y = 0.9;
    showDialogue("<b>Fell from the roof.</b><br>Injury. EMS is on the way.", 3000);
    setTimeout(() => {
      showDialogue("<b>Safety lesson:</b> Stay near the ladder. Keep three points of contact. Do not walk past the edge.", 7000);
      setTimeout(() => {
        fallen = false;
        camera.position.set(0, 1.6, 18);
        mouseX = 0; mouseY = 0;
      }, 7000);
    }, 2000);
  }
}

function updateWater() {
  if (!waterStream) return;
  waterStream.visible = spraying && currentTool === "nozzle";
  if (!waterStream.visible) return;
  const arr = waterStream.geometry.attributes.position.array;
  const origin = new THREE.Vector3(0.18, -0.2, -0.42).applyMatrix4(camera.matrixWorld);
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const spread = [0.01, 0.055, 0.13][pattern];
  const length = 3 + pressure * 1.8;
  for (let i = 0; i < arr.length; i += 3) {
    const t = (i / 3) / (arr.length / 3);
    const o = (Math.random() - 0.5) * spread * t * 5.5;
    const p = origin.clone().add(dir.clone().multiplyScalar(t * length));
    p.x += o; p.y += o * 0.25 - t * 0.18;
    arr[i] = p.x; arr[i+1] = p.y; arr[i+2] = p.z;
  }
  waterStream.geometry.attributes.position.needsUpdate = true;
}

function update(dt) {
  if (!isLocked || fallen) return;

  if (onLadder) {
    updateLadder();
    return;
  }

  const spd = braced ? 2.4 : 4.8;
  const fwd = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), mouseX);
  const rgt = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), mouseX);
  let mv = new THREE.Vector3();
  if (keys["KeyW"]) mv.add(fwd);
  if (keys["KeyS"]) mv.sub(fwd);
  if (keys["KeyA"]) mv.sub(rgt);
  if (keys["KeyD"]) mv.add(rgt);
  if (mv.lengthSq() > 0) {
    mv.normalize().multiplyScalar(spd * dt);
    camera.position.add(mv);
  }

  if (onRoof) {
    camera.position.y = 6.4;
    checkFall();
  } else {
    camera.position.y = 1.6;
  }

  camera.rotation.order = "YXZ";
  camera.rotation.y = mouseX;
  camera.rotation.x = mouseY;

  updateWater();

  if (fireGroup) {
    fireGroup.children.forEach(f => {
      f.position.y = f.userData.base + Math.sin(performance.now() * 0.009 + f.id) * 0.09;
      f.scale.y = 0.8 + Math.sin(performance.now() * 0.006 + f.id) * 0.22;
    });
  }

  if (spraying && currentTool === "nozzle") {
    let force = (pressure + 1) * 16;
    if (pattern === 0) force *= 1.3;
    if (pattern === 2) force *= 0.4;
    if (braced) force *= 0.28;
    balance = Math.min(100, balance + force * dt);

    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(0, 0), camera);
    const hits = ray.intersectObjects(breakableWalls);
    if (hits.length && hits[0].distance < 6) {
      const w = hits[0].object;
      if (!w.userData.broken) {
        let dmg = (pressure + 1) * 22 * dt;
        if (pattern === 0) dmg *= 1.6;
        w.userData.health -= dmg;
        if (w.userData.health <= 0) {
          w.userData.broken = true;
          w.material = new THREE.MeshStandardMaterial({ color: 0x333, roughness: 0.9, transparent: true, opacity: 0.2 });
        }
      }
    }
  } else {
    balance = Math.max(0, balance - 20 * dt);
  }

  if (balance >= 100) {
    const back = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), mouseX);
    camera.position.add(back.multiplyScalar(0.7));
    balance = 20;
  }

  const fill = document.getElementById("balance-fill");
  const txt = document.getElementById("balance-text");
  if (fill && txt) {
    fill.style.width = balance + "%";
    if (balance > 60) { fill.style.background = "#e53935"; txt.textContent = "UNSTABLE"; }
    else if (balance > 30) { fill.style.background = "#fb8c00"; txt.textContent = "Struggling"; }
    else { fill.style.background = "#4caf50"; txt.textContent = "Stable"; }
  }
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

let last = performance.now();
function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min(0.03, (now - last) / 1000);
  last = now;
  update(dt);
  if (renderer) renderer.render(scene, camera);
}

init();
animate();
