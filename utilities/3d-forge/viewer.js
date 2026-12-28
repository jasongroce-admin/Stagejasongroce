// 3D Forge viewer: one three.js stage for Claude-built models, Meshy downloads and local files.
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

const LIGHTS = {
  studio: { env: 1.0, sun: 1.6, sunColor: 0xffffff, hemi: 0.35, bg: 0x0b1821, sunPos: [4, 8, 6] },
  sun: { env: 0.8, sun: 2.6, sunColor: 0xfff1d6, hemi: 0.6, bg: 0x6e9fc4, sunPos: [6, 10, 3] },
  dusk: { env: 0.45, sun: 1.8, sunColor: 0xff9a5c, hemi: 0.25, bg: 0x2a1d2e, sunPos: [-8, 3, 4] },
  night: { env: 0.15, sun: 0.7, sunColor: 0x8fb3ff, hemi: 0.12, bg: 0x03060a, sunPos: [3, 9, -4] },
};

export class Viewer {
  constructor(host) {
    this.host = host;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.prepend(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.01, 2000);
    this.camera.position.set(3, 2.2, 4);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.autoRotateSpeed = 1.6;

    this.hemi = new THREE.HemisphereLight(0xcfe6ff, 0x30261c, 0.35);
    this.sun = new THREE.DirectionalLight(0xffffff, 1.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.scene.add(this.hemi, this.sun, this.sun.target);

    this.ground = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShadowMaterial({ opacity: 0.32 }));
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.grid = new THREE.GridHelper(1, 20, 0x2f5876, 0x1b3447);
    this.grid.material.transparent = true; this.grid.material.opacity = 0.5;
    this.scene.add(this.ground, this.grid);

    this.model = null;
    this.mixer = null;
    this.clips = [];
    this.clock = new THREE.Clock();
    this.wire = false; this.clay = false;
    this.clayMat = new THREE.MeshStandardMaterial({ color: 0xc9c3b8, roughness: 0.85 });
    this.highlighted = [];
    this.setLighting('studio');

    this.raycaster = new THREE.Raycaster();
    this.onPick = null;
    let down = null;
    this.renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    this.renderer.domElement.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4 || !this.model || !this.onPick) return;
      const r = this.renderer.domElement.getBoundingClientRect();
      this.raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
      const hit = this.raycaster.intersectObject(this.model, true)[0];
      this.onPick(hit ? hit.object : null);
    });

    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();
    this.renderer.setAnimationLoop(() => this.tick());
  }

  resize() {
    const w = this.host.clientWidth || 600, h = this.host.clientHeight || 420;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  tick() {
    const dt = this.clock.getDelta();
    if (this.mixer) this.mixer.update(dt);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  setLighting(name) {
    const L = LIGHTS[name] || LIGHTS.studio;
    this.lighting = name;
    this.scene.environmentIntensity = L.env;
    this.sun.intensity = L.sun; this.sun.color.setHex(L.sunColor);
    this.hemi.intensity = L.hemi;
    this.scene.background = new THREE.Color(L.bg);
    this.sunDir = L.sunPos;
    this.placeLights();
  }

  placeLights() {
    const r = this.radius || 2;
    const [x, y, z] = this.sunDir || [4, 8, 6];
    const n = Math.hypot(x, y, z);
    this.sun.position.set((x / n) * r * 3, (y / n) * r * 3, (z / n) * r * 3);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -r * 1.6; cam.right = cam.top = r * 1.6; cam.near = 0.01; cam.far = r * 8;
    cam.updateProjectionMatrix();
  }

  clear() {
    if (this.model) {
      this.scene.remove(this.model);
      this.model.traverse((o) => { if (o.isMesh) { o.geometry.dispose?.(); } });
    }
    this.model = null; this.mixer = null; this.clips = []; this.highlighted = [];
  }

  /** Show an Object3D. keepCamera keeps the current view (used after edits). */
  show(object, { keepCamera = false, clips = [] } = {}) {
    this.clear();
    this.model = object;
    this.scene.add(object);
    object.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.origMat = o.material; } });
    this.applyLook();
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    this.radius = Math.max(size.x, size.y, size.z, 0.01) * 0.75;
    const span = Math.max(size.x, size.z, 0.5) * 3;
    this.ground.scale.setScalar(span); this.ground.position.y = box.min.y;
    this.grid.scale.setScalar(span); this.grid.position.y = box.min.y + 0.0005;
    this.placeLights();
    if (!keepCamera) this.fit();
    if (clips.length) {
      this.mixer = new THREE.AnimationMixer(object);
      this.clips = clips;
      this.playClip(0);
    }
  }

  playClip(i) {
    if (!this.mixer) return;
    this.mixer.stopAllAction();
    const c = this.clips[i];
    if (c) this.mixer.clipAction(c).play();
  }

  fit() {
    if (!this.model) return;
    const box = new THREE.Box3().setFromObject(this.model);
    const c = box.getCenter(new THREE.Vector3());
    const r = box.getBoundingSphere(new THREE.Sphere()).radius || 1;
    const d = r / Math.sin((this.camera.fov * Math.PI) / 360) * 1.15;
    this.controls.target.copy(c);
    this.camera.position.copy(c).add(new THREE.Vector3(0.75, 0.45, 1).normalize().multiplyScalar(d));
    this.camera.near = d / 100; this.camera.far = d * 50; this.camera.updateProjectionMatrix();
  }

  applyLook() {
    if (!this.model) return;
    this.model.traverse((o) => {
      if (!o.isMesh) return;
      const base = this.clay ? this.clayMat : o.userData.origMat;
      if (Array.isArray(base)) base.forEach((m) => { m.wireframe = this.wire; });
      else if (base) base.wireframe = this.wire;
      o.material = base;
    });
    this.highlight(this.highlighted);
  }

  setWire(on) { this.wire = on; this.applyLook(); }
  setClay(on) { this.clay = on; this.applyLook(); }
  setSpin(on) { this.controls.autoRotate = on; }

  /** Tint the given meshes so the user can see which part is selected. */
  highlight(meshes) {
    for (const m of this.highlighted) if (m.userData.hlMat) { m.material = this.clay ? this.clayMat : m.userData.origMat; delete m.userData.hlMat; }
    this.highlighted = meshes || [];
    for (const m of this.highlighted) {
      const src = this.clay ? this.clayMat : m.userData.origMat;
      if (!src || Array.isArray(src)) continue;
      const h = src.clone();
      h.emissive = new THREE.Color(0x3aa0ff); h.emissiveIntensity = 0.55;
      m.userData.hlMat = h; m.material = h;
    }
  }

  snapshot(type = 'image/png', size = 0) {
    this.renderer.render(this.scene, this.camera);
    if (!size) return this.renderer.domElement.toDataURL(type, 0.9);
    const src = this.renderer.domElement;
    const cv = document.createElement('canvas');
    const s = Math.min(src.width, src.height);
    cv.width = cv.height = size;
    cv.getContext('2d').drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, size, size);
    return cv.toDataURL('image/jpeg', 0.8);
  }

  /** Load a GLB/GLTF from a URL or ArrayBuffer. headers are sent with URL requests (proxy passcode). */
  async loadGltf(source, headers = {}) {
    const loader = new GLTFLoader();
    if (Object.keys(headers).length) loader.setRequestHeader(headers);
    const gltf = typeof source === 'string'
      ? await loader.loadAsync(source)
      : await new Promise((res, rej) => loader.parse(source, '', res, rej));
    const obj = gltf.scene || gltf.scenes[0];
    this.show(obj, { clips: gltf.animations || [] });
    return obj;
  }
}
