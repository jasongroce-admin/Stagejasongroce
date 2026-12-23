// VFD V3 - 3D First-Person Prototype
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

  // Lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(10, 25, 15);
  scene.add(sun);

  // Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.MeshLambertMaterial({ color: 0x4a7c23 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  scene.add(new THREE.GridHelper(60, 30, 0x555555, 0x333333));

  buildHouse();

  // Events
  startDiv.addEventListener("click", () => {
    renderer.domElement.requestPointerLock();
  });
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

  const body = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 8), wallMat);
  body.position.set(0, 2.5, 0);
  scene.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.5, 2.5, 4), roofMat);
  roof.position.set(0, 6, 0);
  roof.rotation.y = Math.PI / 4;
  scene.add(roof);

  // Weak front panels
  [-3, 3].forEach(x => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 0.2), weakMat);
    panel.position.set(x, 2.4, 4.1);
    panel.userData = { health: 100, broken: false };
    scene.add(panel);
    breakableWalls.push(panel);
  });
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
  document.getElementById("chk-pattern").textContent = "☑ Try different patterns";
}
function changePressure(dir) {
  pressure = Math.max(0, Math.min(2, pressure + dir));
  document.getElementById("pressure").textContent = pressures[pressure];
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

  // Spray logic
  if (spraying) {
    let force = (pressure + 1) * 22;
    if (pattern === 0) force *= 1.45;
    if (pattern === 2) force *= 0.55;
    if (braced) force *= 0.4;
    balance = Math.min(100, balance + force * dt);
    if (braced) document.getElementById("chk-brace").textContent = "☑ Brace while spraying";

    // Raycast for wall damage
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
          document.getElementById("chk-scan").textContent = "☑ Weak wall breached";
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
