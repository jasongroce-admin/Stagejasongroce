// VFD V3 - 3D Prototype with Ladder, Tools, Roof Fall + EMS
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
let emsActive = false;

const patterns = ["Straight", "Narrow Fog", "Wide Fog"];
const pressures = ["Low", "Medium", "High"];
const tools = ["nozzle", "pike", "tic"];
const breakableWalls = [];
let waterStream, hands, fireGroup, ladder, roofPlatform;
let dialogueBox;

const startDiv = document.getElementById("start");

function init() {
  if (typeof THREE === "undefined") {
    startDiv.innerHTML = "Three.js failed to load.";
    return;
  }

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x87ceeb, 50, 140);

  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 1.7, 14);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  document.body.insertBefore(renderer.domElement, document.body.firstChild);

  scene.add(new THREE.AmbientLight(0xffffff, 0.65));
  const sun = new THREE.DirectionalLight(0xffffff, 0.95);
  sun.position.set(12, 30, 18);
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshLambertMaterial({ color: 0x4a7c23 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  scene.add(new THREE.GridHelper(70, 35, 0x555555, 0x333333));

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
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
  const weakMat = new THREE.MeshLambertMaterial({ color: 0xcd853f });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x5a3a22 });
  const doorMat = new THREE.MeshLambertMaterial({ color: 0x3a2010 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 8), wallMat);
  body.position.set(0, 2.5, 0);
  scene.add(body);

  roofPlatform = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.2, 7.5), roofMat);
  roofPlatform.position.set(0, 5.1, 0);
  scene.add(roofPlatform);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 0.15), doorMat);
  door.position.set(0, 1.2, 4.08);
  scene.add(door);

  [-3, 3].forEach(x => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2, 0.15), weakMat);
    panel.position.set(x, 2.5, 4.1);
    panel.userData = { health: 100, broken: false };
    scene.add(panel);
    breakableWalls.push(panel);
  });
}

function buildLadder() {
  ladder = new THREE.Group();
  const railMat = new THREE.MeshLambertMaterial({ color: 0x888888 });
  const rungMat = new THREE.MeshLambertMaterial({ color: 0xaaaaaa });

  [-0.3, 0.3].forEach(x => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 6.2, 0.08), railMat);
    rail.position.set(x, 3.1, 0);
    ladder.add(rail);
  });
  for (let i = 0; i < 12; i++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.06), rungMat);
    rung.position.set(0, 0.5 + i * 0.5, 0);
    ladder.add(rung);
  }
  ladder.position.set(4.2, 0, 3.2);
  scene.add(ladder);
}

function buildHands() {
  hands = new THREE.Group();
  const glove = new THREE.MeshLambertMaterial({ color: 0x222222 });
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.55, 8), new THREE.MeshLambertMaterial({ color: 0x333333 }));
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0.22, -0.28, -0.55);
  hands.add(nozzle);
  const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.16), glove);
  h1.position.set(0.08, -0.24, -0.32);
  hands.add(h1);
  const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.16), glove);
  h2.position.set(0.38, -0.24, -0.32);
  hands.add(h2);
  camera.add(hands);
  scene.add(camera);
}

function buildWaterStream() {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(100 * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  waterStream = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xaaddff, size: 0.11, transparent: true, opacity: 0.85 }));
  waterStream.visible = false;
  scene.add(waterStream);
}

function buildFire() {
  fireGroup = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xff5500 });
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.2 + Math.random()*0.15, 0.7 + Math.random()*0.4, 5), mat);
    f.position.set((Math.random()-0.5)*2, 0.3, (Math.random()-0.5)*1.2);
    f.userData.base = f.position.y;
    fireGroup.add(f);
  }
  fireGroup.position.set(-1.5, 5.3, 0);
  scene.add(fireGroup);
}

function buildDialogue() {
  dialogueBox = document.createElement("div");
  dialogueBox.style.cssText = "position:absolute;bottom:80px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.85);color:#fff;padding:16px 24px;border-radius:8px;max-width:520px;text-align:center;z-index:30;display:none;font-size:15px;line-height:1.4;";
  document.body.appendChild(dialogueBox);
}

function showDialogue(text, duration = 6000) {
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
  if (e.code === "Digit1" || e.code === "KeyZ") switchTool(0);
  if (e.code === "Digit2" || e.code === "KeyX") switchTool(1);
  if (e.code === "Digit3" || e.code === "KeyC") switchTool(2);
  if (e.code === "ControlLeft" || e.code === "ControlRight") braced = true;
  if (e.code === "Space" || e.code === "KeyW") tryLadderInteract(1);
  if (e.code === "KeyS") tryLadderInteract(-1);
}
function onKeyUp(e) {
  keys[e.code] = false;
  if (e.code === "ControlLeft" || e.code === "ControlRight") braced = false;
}
function onMouseMove(e) {
  if (!isLocked || onLadder) return;
  mouseX -= e.movementX * 0.002;
  mouseY -= e.movementY * 0.002;
  mouseY = Math.max(-1.3, Math.min(1.3, mouseY));
}

function switchTool(idx) {
  currentTool = tools[idx];
  hands.visible = currentTool === "nozzle";
  document.getElementById("tool-display").textContent = currentTool.toUpperCase();
}

function cyclePattern(dir) {
  if (currentTool !== "nozzle") return;
  pattern = (pattern + dir + 3) % 3;
  document.getElementById("pattern").textContent = patterns[pattern];
}
function changePressure(dir) {
  if (currentTool !== "nozzle") return;
  pressure = Math.max(0, Math.min(2, pressure + dir));
  document.getElementById("pressure").textContent = pressures[pressure];
}

function tryLadderInteract(dir) {
  if (fallen || emsActive) return;
  const ladderBase = new THREE.Vector3(4.2, 0, 3.2);
  const distToBase = camera.position.distanceTo(ladderBase);
  const roofEdge = new THREE.Vector3(4.2, 5.2, 3.2);
  const distToTop = camera.position.distanceTo(roofEdge);

  if (!onLadder && !onRoof && distToBase < 2.2 && dir > 0) {
    onLadder = true;
    ladderProgress = 0.05;
    showDialogue("Ladder connected. Hold W to climb up, S to climb down.", 2500);
  } else if (!onLadder && onRoof && distToTop < 2.0 && dir < 0) {
    onLadder = true;
    ladderProgress = 0.95;
    onRoof = false;
    showDialogue("Magnetic connect to ladder. Hold S to climb down. Press W to remount roof.", 3000);
  } else if (onLadder) {
    ladderProgress = Math.max(0, Math.min(1, ladderProgress + dir * 0.08));
    if (ladderProgress <= 0.02) {
      onLadder = false;
      camera.position.set(4.2, 1.7, 5.5);
    }
    if (ladderProgress >= 0.98) {
      onLadder = false;
      onRoof = true;
      camera.position.set(3.5, 5.4, 2.5);
      showDialogue("On roof. Stay near ladder to remount. Watch the edges!", 3000);
    }
  }
}

function updateLadder() {
  if (!onLadder) return;
  const base = new THREE.Vector3(4.2, 0.2, 3.2);
  const top = new THREE.Vector3(4.2, 5.3, 3.2);
  camera.position.lerpVectors(base, top, ladderProgress);
  camera.lookAt(4.2, camera.position.y, 2.5);
}

function checkRoofFall() {
  if (!onRoof || onLadder || fallen) return;
  const pos = camera.position;
  if (Math.abs(pos.x) > 4.8 || Math.abs(pos.z) > 3.9 || pos.y < 4.5) {
    fallOffRoof();
  }
}

function fallOffRoof() {
  fallen = true;
  onRoof = false;
  camera.position.set(camera.position.x, 1.2, camera.position.z + 1);
  showDialogue("<b>You fell off the roof.</b><br>Leg injury. EMS is responding...", 4000);
  setTimeout(startEMS, 2000);
}

function startEMS() {
  emsActive = true;
  showDialogue("EMS arriving... loading you on a stretcher.", 3000);
  let t = 0;
  const interval = setInterval(() => {
    t += 0.02;
    camera.position.x += 0.08;
    camera.position.z += 0.05;
    if (t > 1) {
      clearInterval(interval);
      showDialogue("<b>Safety Lesson:</b><br>Always stay near the ladder when on the roof.<br>Falling from height can cause serious injury.<br>Check footing, keep three points of contact on ladders, and never overextend past the edge.", 12000);
      setTimeout(() => {
        fallen = false;
        emsActive = false;
        onRoof = false;
        camera.position.set(0, 1.7, 14);
        mouseX = 0; mouseY = 0;
      }, 12000);
    }
  }, 50);
}

function updateWater() {
  if (!waterStream) return;
  waterStream.visible = spraying && currentTool === "nozzle";
  if (!waterStream.visible) return;
  const pos = waterStream.geometry.attributes.position.array;
  const origin = new THREE.Vector3(0.22, -0.25, -0.5).applyMatrix4(camera.matrixWorld);
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const spread = pattern === 0 ? 0.015 : pattern === 1 ? 0.07 : 0.16;
  const len = 3.5 + pressure * 2.2;
  for (let i = 0; i < pos.length; i += 3) {
    const t = (i / 3) / (pos.length / 3);
    const off = (Math.random() - 0.5) * spread * t * 5;
    const p = origin.clone().add(dir.clone().multiplyScalar(t * len));
    p.x += off; p.y += off * 0.4 - t * 0.25;
    pos[i] = p.x; pos[i+1] = p.y; pos[i+2] = p.z;
  }
  waterStream.geometry.attributes.position.needsUpdate = true;
}

function update(dt) {
  if (!isLocked || fallen) return;

  if (onLadder) {
    updateLadder();
    return;
  }

  const speed = braced ? 2.8 : 5.5;
  const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0,1,0), mouseX);
  const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0,1,0), mouseX);
  let move = new THREE.Vector3();
  if (keys["KeyW"]) move.add(forward);
  if (keys["KeyS"]) move.sub(forward);
  if (keys["KeyA"]) move.sub(right);
  if (keys["KeyD"]) move.add(right);
  if (move.lengthSq() > 0) {
    move.normalize().multiplyScalar(speed * dt);
    camera.position.add(move);
  }

  if (onRoof) {
    camera.position.y = 5.4;
    checkRoofFall();
  } else {
    camera.position.y = 1.7;
  }

  camera.rotation.order = "YXZ";
  camera.rotation.y = mouseX;
  camera.rotation.x = mouseY;

  updateWater();

  if (fireGroup) {
    fireGroup.children.forEach(f => {
      f.position.y = f.userData.base + Math.sin(performance.now()*0.012 + f.id)*0.12;
    });
  }

  if (spraying && currentTool === "nozzle") {
    let force = (pressure + 1) * 20;
    if (pattern === 0) force *= 1.4;
    if (pattern === 2) force *= 0.5;
    if (braced) force *= 0.35;
    balance = Math.min(100, balance + force * dt);

    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(0,0), camera);
    const hits = ray.intersectObjects(breakableWalls);
    if (hits.length && hits[0].distance < 7) {
      const w = hits[0].object;
      if (!w.userData.broken) {
        let dmg = (pressure+1)*28*dt;
        if (pattern === 0) dmg *= 1.8;
        w.userData.health -= dmg;
        if (w.userData.health <= 0) {
          w.userData.broken = true;
          w.material = new THREE.MeshLambertMaterial({ color: 0x222, transparent: true, opacity: 0.3 });
        }
      }
    }
  } else {
    balance = Math.max(0, balance - 25 * dt);
  }

  if (balance >= 100) {
    const back = new THREE.Vector3(0,0,1).applyAxisAngle(new THREE.Vector3(0,1,0), mouseX);
    camera.position.add(back.multiplyScalar(1));
    balance = 30;
  }

  const fill = document.getElementById("balance-fill");
  const txt = document.getElementById("balance-text");
  fill.style.width = balance + "%";
  if (balance > 70) { fill.style.background = "#e53935"; txt.textContent = "UNSTABLE"; }
  else if (balance > 40) { fill.style.background = "#fb8c00"; txt.textContent = "Struggling"; }
  else { fill.style.background = "#4caf50"; txt.textContent = "Stable"; }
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
  const dt = Math.min(0.04, (now - last)/1000);
  last = now;
  update(dt);
  if (renderer) renderer.render(scene, camera);
}

init();
animate();
