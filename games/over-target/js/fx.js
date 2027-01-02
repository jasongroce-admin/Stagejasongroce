// Pooled fire, smoke, dust, shockwaves, embers and lingering smoke columns.
import * as THREE from 'three';
import { clamp } from './core.js';

const R = Math.random;

export class FX {
  constructor(scene, quality) {
    this.scene = scene;
    this.cap = quality.particles;
    this.smokeCap = quality.smoke;
    this.P = [];
    this.columns = [];
    this.lights = [];
    this.group = new THREE.Group();
    scene.add(this.group);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3));
    g.setIndex([0,1,2, 0,2,3]);
    const attr = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.a = attr('aP', 4); this.b = attr('aC', 4); this.c = attr('aK', 4);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uSun: { value: new THREE.Vector3(0.4, 0.8, 0.3) } },
      vertexShader: `attribute vec4 aP,aC,aK; varying vec4 vC; varying vec2 vQ; varying float vK;
        void main(){ vec4 mv = viewMatrix * vec4(aP.xyz,1.0); mv.xy += position.xy * aP.w; vC=aC; vQ=position.xy; vK=aK.x;
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec4 vC; varying vec2 vQ; varying float vK;
        void main(){
          float r = length(vQ); if (r>1.0) discard;
          float a = vC.a * smoothstep(1.0, 0.15, r);
          vec3 c = vC.rgb;
          if (vK > 0.5 && vK < 1.5) { // fire
            float h = (1.0-r) * vC.a;
            c = mix(vec3(1.4,0.18,0.02), vec3(4.2,1.6,0.25), h);
            a *= 0.85;
          } else if (vK > 1.5 && vK < 2.5) { // shock
            float ring = smoothstep(0.72,0.86,r) * smoothstep(1.0,0.9,r);
            a = ring * vC.a; c = vec3(2.2,1.6,0.9);
          } else if (vK > 2.5) { // ember
            a = smoothstep(1.0,0.0,r) * vC.a; c = vec3(4.0,1.4,0.2);
          }
          gl_FragColor = vec4(c*a, a);
        }`,
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    this.group.add(this.mesh);
    this.g = g;
    for (let i = 0; i < 6; i++) {
      const l = new THREE.PointLight(0xff8a32, 0, 90, 1.6);
      scene.add(l); this.lights.push(l);
    }
    this.li = 0;
  }
  add(o) {
    if (this.P.length >= this.cap) this.P.splice(0, 12);
    o.t = 0; this.P.push(o);
  }
  light(x, y, z, power, life = 0.45) {
    const l = this.lights[this.li = (this.li + 1) % this.lights.length];
    l.position.set(x, y, z); l.intensity = power; l.userData.life = life; l.userData.max = life; l.userData.base = power;
  }
  boom(x, y, z, s = 14, o = {}) {
    const n = Math.min(28, 8 + s);
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, e = R() * 1.4;
      this.add({ k: 1, x, y, z, vx: Math.cos(a) * Math.cos(e) * s * 0.7, vy: Math.sin(e) * s * 0.8 + 4, vz: Math.sin(a) * Math.cos(e) * s * 0.7, life: 0.45 + R() * 0.4, s0: s * 0.35, s1: s * 0.9, c: [1, 0.5, 0.1], a: 1, drag: 1.6 });
    }
    for (let i = 0; i < n * 0.7; i++) {
      this.add({ k: 0, x: x + (R() - 0.5) * s, y: y + R() * s * 0.4, z: z + (R() - 0.5) * s, vx: (R() - 0.5) * s * 0.4, vy: 3 + R() * 6, vz: (R() - 0.5) * s * 0.4, life: 2.2 + R() * 1.8, s0: s * 0.28, s1: s * 0.9, c: [0.18, 0.16, 0.14], a: 0.55, drag: 0.5 });
    }
    for (let i = 0; i < 16; i++) {
      const a = R() * 6.28;
      this.add({ k: 3, x, y, z, vx: Math.cos(a) * s * 1.4, vy: 6 + R() * 10, vz: Math.sin(a) * s * 1.4, life: 0.6 + R() * 0.5, s0: 0.35, s1: 0.08, c: [1, 0.6, 0.2], a: 1, drag: 0.4, g: 18 });
    }
    this.add({ k: 2, x, y: y + 1.2, z, vx: 0, vy: 0, vz: 0, life: 0.45, s0: 2, s1: s * 2.4, c: [1, 0.8, 0.4], a: 0.8, drag: 0 });
    for (let i = 0; i < 10; i++) {
      const a = R() * 6.28;
      this.add({ k: 0, x, y: y + 0.6, z, vx: Math.cos(a) * s * 1.1, vy: 1.2, vz: Math.sin(a) * s * 1.1, life: 1.3, s0: s * 0.3, s1: s * 0.9, c: [0.42, 0.36, 0.28], a: 0.55, drag: 1.4 });
    }
    this.light(x, y + 4, z, 18 + s * 1.4, 0.55);
    if (o.column !== false) this.column(x, y, z, s);
  }
  column(x, y, z, s) {
    if (this.columns.length >= this.smokeCap) this.columns.shift();
    this.columns.push({ x, y, z, s: s * 0.7, t: 0, life: 55 + R() * 25 });
  }
  flak(x, y, z) {
    this.add({ k: 1, x, y, z, vx: 0, vy: 0, vz: 0, life: 0.18, s0: 1.4, s1: 3.2, c: [1, 0.6, 0.2], a: 1, drag: 0 });
    for (let i = 0; i < 5; i++) this.add({ k: 0, x, y, z, vx: (R() - 0.5) * 4, vy: 1, vz: (R() - 0.5) * 4, life: 1.4, s0: 1.2, s1: 3.4, c: [0.12, 0.11, 0.1], a: 0.65, drag: 0.8 });
    this.light(x, y, z, 6, 0.18);
  }
  fire(x, y, z, s = 2) {
    this.add({ k: 1, x, y, z, vx: (R() - 0.5) * 0.6, vy: 1.6 + R() * 1.4, vz: (R() - 0.5) * 0.6, life: 0.45 + R() * 0.35, s0: s * 0.7, s1: s * 1.5, c: [1, 0.45, 0.1], a: 1, drag: 0.6 });
    if (R() < 0.45) this.add({ k: 0, x, y: y + 1.2, z, vx: (R() - 0.5), vy: 2.2, vz: (R() - 0.5), life: 1.6, s0: s, s1: s * 2.4, c: [0.12, 0.11, 0.1], a: 0.5, drag: 0.4 });
  }
  dust(x, y, z, s = 2) {
    this.add({ k: 0, x, y, z, vx: (R() - 0.5) * 2, vy: 1.4, vz: (R() - 0.5) * 2, life: 1.1, s0: s, s1: s * 2.2, c: [0.4, 0.34, 0.26], a: 0.5, drag: 1.1 });
  }
  dustBurst(x, y, z, s, n) {
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, r = R() * s;
      this.add({ k: 0, x: x + Math.cos(a) * r, y: y + R() * 2, z: z + Math.sin(a) * r, vx: Math.cos(a) * (2 + R() * 6), vy: 1.5 + R() * 4, vz: Math.sin(a) * (2 + R() * 6), life: 2.4 + R() * 2.2, s0: s * 0.16, s1: s * (0.4 + R() * 0.25), c: [0.46, 0.38, 0.28], a: 0.48, drag: 0.7 });
    }
  }
  update(dt, wind) {
    const A = this.a.array, B = this.b.array, C = this.c.array;
    for (let i = this.P.length - 1; i >= 0; i--) {
      const p = this.P[i]; p.t += dt;
      if (p.t >= p.life) { this.P[i] = this.P[this.P.length - 1]; this.P.pop(); continue; }
      const f = Math.exp(-(p.drag || 1) * dt);
      p.vx = p.vx * f + wind.x * dt * 0.4; p.vy = p.vy * f - (p.g || 0) * dt; p.vz = p.vz * f + wind.z * dt * 0.4;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    // lingering columns: emit a few puffs each frame
    for (let i = this.columns.length - 1; i >= 0; i--) {
      const c = this.columns[i]; c.t += dt;
      if (c.t > c.life) { this.columns.splice(i, 1); continue; }
      if (R() < dt * 8) {
        const age = c.t / c.life;
        this.add({ k: 0, x: c.x + (R() - 0.5) * 3, y: c.y + 2 + c.t * 1.6, z: c.z + (R() - 0.5) * 3, vx: wind.x * 0.8, vy: 2.4, vz: wind.z * 0.8, life: 4.5, s0: c.s * (0.6 + age), s1: c.s * (1.8 + age * 1.4), c: [0.14, 0.13, 0.12], a: 0.45 * (1 - age * 0.5), drag: 0.25 });
      }
      if (c.t < 8 && R() < dt * 6) this.add({ k: 1, x: c.x + (R() - 0.5) * 2, y: c.y + 1, z: c.z + (R() - 0.5) * 2, vx: 0, vy: 2, vz: 0, life: 0.5, s0: 1.4, s1: 2.6, c: [1, 0.4, 0.1], a: 0.8, drag: 0.4 });
    }
    let n = 0;
    for (const p of this.P) {
      const u = p.t / p.life, s = p.s0 + (p.s1 - p.s0) * u, fade = p.k === 1 ? (1 - u) : (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85);
      const o = n * 4;
      A[o] = p.x; A[o + 1] = p.y; A[o + 2] = p.z; A[o + 3] = s;
      B[o] = p.c[0]; B[o + 1] = p.c[1]; B[o + 2] = p.c[2]; B[o + 3] = p.a * clamp(fade, 0, 1);
      C[o] = p.k; n++;
    }
    this.g.instanceCount = n;
    this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true;
    for (const l of this.lights) {
      if (l.intensity <= 0) continue;
      l.userData.life -= dt;
      const k = Math.max(0, l.userData.life / l.userData.max);
      const flick = 0.75 + 0.25 * Math.sin(performance.now() * 0.02 + l.position.x);
      l.intensity = l.userData.base * k * k * flick;
    }
  }
  clear() { this.P.length = 0; this.columns.length = 0; this.lights.forEach(l => l.intensity = 0); }
}
