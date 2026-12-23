// VFD V3 - 3D First-Person Prototype (with visible water, hands, fire)
let scene, camera, renderer;
let keys = {};
let mouseX = 0, mouseY = 0;
let isLocked = false;
let spraying = false;
let braced = false;
let pattern = 0;
let pressure = 1;
let balance = 0;
const patterns = ["Straight", "Narrow Fog", "Wide Fog"];
const pressures = ["Low", "Medium", "High"];
const breakableWalls = [];
let waterStream, hands, fireGroup;

const startDiv = document.getElementById("start");

function init() {
  if (typeof THREE === "undefined") {
    startDiv.innerHTML = "Three.js failed to load.<br>Refresh the page.";
    return;
  }

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x87ceeb, 40, 120);

  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 1.7, 12);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  document.body.insertBefore(renderer.domElement, document.body.firstChild);

  scene.add(new THREE.AmbientLight(0xffffff, 0.65));
  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(10, 25, 15);
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.MeshLambertMaterial({ color: 0x4a7c23 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  scene.add(new THREE.GridHelper(60, 30, 0x555555, 0x333333));

  buildHouse();
  buildHands();
  buildWaterStream();
  buildFire();

  startDiv.addEventListener("click", () => renderer.domElement.requestPointerLock());
  document.addEventListener("pointerlockchange", () => {
    isLocked = document.pointerLockElement === renderer.domElement;
    startDiv.style.display = isLocked ? "none" : "block";
  });
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("keyup", onKeyUp);
  document.addEventListener("mousedown", e => { if (e.button === 0 && isLocked) spraying = true; });
  document.addEventListener("mouseup", e => { if (e.button === 0) spraying = false; });
  document.addEventListener("mousemove", onMouseMove);
  window.addEventListener("resize", onResize);
}

function buildHouse() {
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
  const weakMat = new THREE.MeshLambertMaterial({ color: 0xcd853f });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x3d2b1f });
  const doorMat = new THREE.MeshLambertMaterial({ color: 0x4a2c0a });
  const windowMat = new THREE.MeshLambertMaterial({ color: 0x88ccee, transparent: true, opacity: 0.6 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 8), wallMat);
  body.position.set(0, 2.5, 0);
  scene.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.5, 2.5, 4), roofMat);
  roof.position.set(0, 6, 0);
  roof.rotation.y = Math.PI / 4;
  scene.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 0.15), doorMat);
  door.position.set(0, 1.2, 4.08);
  scene.add(door);

  [-3.2, 3.2].forEach(x => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 0.1), windowMat);
    win.position.set(x, 3.2, 4.05);
    scene.add(win);
  });

  [-3, 3].forEach(x => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 0.2), weakMat);
    panel.position.set(x, 2.4, 4.15);
    panel.userData = { health: 100, broken: false };
    scene.add(panel);
    breakableWalls.push(panel);
  });
}

function buildHands() {
  hands = new THREE.Group();
  const gloveMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
  const hoseMat = new THREE.MeshLambertMaterial({ color: 0x333333 });

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.6, 8), hoseMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0.25, -0.25, -0.6);
  hands.add(nozzle);

  const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.18), gloveMat);
  leftHand.position.set(0.1, -0.22, -0.35);
  hands.add(leftHand);
  const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.18), gloveMat);
  rightHand.position.set(0.4, -0.22, -0.35);
  hands.add(rightHand);

  camera.add(hands);
  scene.add(camera);
}

function buildWaterStream() {
  const geo = new THREE.BufferGeometry();
  const count = 80;
  const positions = new Float32Array(count * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({ color: 0xaaddff, size: 0.12, transparent: true, opacity: 0.8 });
  waterStream = new THREE.Points(geo, mat);
  waterStream.visible = false;
  scene.add(waterStream);
}

function buildFire() {
  fireGroup = new THREE.Group();
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xff4400 });
  for (let i = 0; i < 6; i++) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.25 + Math.random()*0.2, 0.8 + Math.random()*0.6, 6), fireMat);
    flame.position.set((Math.random()-0.5)*1.5, 0.4, (Math.random()-0.5)*1);
    flame.userData.baseY = flame.position.y;
    fireGroup.add(flame);
  }
  fireGroup.position.set(0, 5.2, 0);
  scene.add(fireGroup);
}

function onKeyDown(e) {
  keys[e.code] = true;
  if (e.code === "KeyQ") cyclePattern(-1);
  if (e.code === "KeyE") cyclePattern(1);
  if (e.code === "KeyR") changePressure(1);
  if (e.code === "KeyF") changePressure(-1);
  if (e.code === "ControlLeft" || e.code === "ControlRight") braced = true;
}
function onKeyUp(e) {
  keys[e.code] = false;
  if (e.code === "ControlLeft" || e.code === "ControlRight") braced = false;
}
function onMouseMove(e) {
  if (!isLocked) return;
  mouseX -= e.movementX * 0.002;
  mouseY -= e.movementY * 0.002;
  mouseY = Math.max(-1.4, Math.min(1.4, mouseY));
}
function cyclePattern(dir) {
  pattern = (pattern + dir + 3) % 3;
  document.getElementById("pattern").textContent = patterns[pattern];
  document.getElementById("chk-pattern").textContent = "\u2611 Try different patterns";
}
function changePressure(dir) {
  pressure = Math.max(0, Math.min(2, pressure + dir));
  document.getElementById("pressure").textContent = pressures[pressure];
}

function updateWater() {
  if (!waterStream) return;
  waterStream.visible = spraying;
  if (!spraying) return;

  const pos = waterStream.geometry.attributes.position.array;
  const origin = new THREE.Vector3(0.25, -0.25, -0.5).applyMatrix4(camera.matrixWorld);
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const spread = pattern === 0 ? 0.02 : pattern === 1 ? 0.08 : 0.18;
  const length = 4 + pressure * 2.5;

  for (let i = 0; i < pos.length; i += 3) {
    const t = (i / 3) / (pos.length / 3);
    const off = (Math.random() - 0.5) * spread * t * 4;
    const p = origin.clone().add(dir.clone().multiplyScalar(t * length));
    p.x += off;
    p.y += off * 0.5 - t * 0.3;
    pos[i] = p.x; pos[i+1] = p.y; pos[i+2] = p.z;
  }
  waterStream.geometry.attributes.position.needsUpdate = true;
}

function updateFire(dt) {
  if (!fireGroup) return;
  fireGroup.children.forEach(f => {
    f.position.y = f.userData.baseY + Math.sin(performance.now() * 0.01 + f.id) * 0.15;
    f.scale.y = 0.8 + Math.sin(performance.now() * 0.008 + f.id) * 0.3;
  });
}

function update(dt) {
  if (!isLocked) return;

  const moveSpeed = braced ? 3 : 6;
  const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0,1,0), mouseX);
  const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0,1,0), mouseX);
  let move = new THREE.Vector3();
  if (keys["KeyW"]) move.add(forward);
  if (keys["KeyS"]) move.sub(forward);
  if (keys["KeyA"]) move.sub(right);
  if (keys["KeyD"]) move.add(right);
  if (move.lengthSq() > 0) {
    move.normalize().multiplyScalar(moveSpeed * dt);
    camera.position.add(move);
  }
  camera.position.y = 1.7;
  camera.rotation.order = "YXZ";
  camera.rotation.y = mouseX;
  camera.rotation.x = mouseY;

  updateWater();
  updateFire(dt);

  if (spraying) {
    let force = (pressure + 1) * 22;
    if (pattern === 0) force *= 1.45;
    if (pattern === 2) force *= 0.55;
    if (braced) force *= 0.4;
    balance = Math.min(100, balance + force * dt);
    if (braced) document.getElementById("chk-brace").textContent = "\u2611 Brace while spraying";

    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(0, 0), camera);
    const hits = ray.intersectObjects(breakableWalls);
    if (hits.length && hits[0].distance < 8) {
      const wall = hits[0].object;
      if (!wall.userData.broken) {
        let dmg = (pressure + 1) * 30 * dt;
        if (pattern === 0) dmg *= 1.9;
        if (pattern === 2) dmg *= 0.3;
        wall.userData.health -= dmg;
        if (wall.userData.health <= 0) {
          wall.userData.broken = true;
          wall.material = new THREE.MeshLambertMaterial({ color: 0x222222, transparent: true, opacity: 0.35 });
          document.getElementById("chk-scan").textContent = "\u2611 Weak wall breached";
        }
      }
    }
  } else {
    balance = Math.max(0, balance - 28 * dt);
  }

  if (balance >= 100) {
    const back = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0,1,0), mouseX);
    camera.position.add(back.multiplyScalar(1.2));
    balance = 35;
  }

  const fill = document.getElementById("balance-fill");
  const text = document.getElementById("balance-text");
  fill.style.width = balance + "%";
  if (balance > 75) { fill.style.background = "#e53935"; text.textContent = "UNSTABLE"; }
  else if (balance > 45) { fill.style.background = "#fb8c00"; text.textContent = "Struggling"; }
  else { fill.style.background = "#4caf50"; text.textContent = "Stable"; }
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
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  if (renderer) renderer.render(scene, camera);
}

init();
animate();
