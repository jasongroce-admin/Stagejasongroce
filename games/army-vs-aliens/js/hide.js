// What the aliens are made of: fur, hide, scales, wet skin, metal, glass and light, all in one material, so a whole
// creature with its machinery costs one draw. The look rides along with each corner of the shape.
import * as THREE from 'three';
import { NOISE, BUMP, seeded } from '../tbg/core.js';
import { strip } from '../tbg/vehicles.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { DET } from './shapes.js';

// a look: two colours, roughness, metalness, own light, and its kind
export const HARD = 0, FUR = 1, HIDE = 2, WET = 3, SCALE = 4;
export const look = (c, c2 = c, r = 0.5, m = 0, g = 0, kind = HARD) => ({ a: new THREE.Color(c).toArray(), b: new THREE.Color(c2).toArray(), s: [r, m, g, kind] });
// for scales the first number is how fine they are
export const fur = (c, c2) => look(c, c2, 0.95, 0, 0, FUR), hide = (c, c2, r = 0.7) => look(c, c2, r, 0, 0, HIDE), wet = (c, c2, g = 0) => look(c, c2, 0.2, 0, g, WET), scales = (c, c2, fine = 0.6) => look(c, c2, fine, 0, 0, SCALE);

export const HIDEMAT = new THREE.MeshStandardMaterial({ color: 0xffffff });
HIDEMAT.onBeforeCompile = s => { s.uniforms.uN = { value: NOISE };
  s.vertexShader = 'attribute vec3 aA,aB;attribute vec4 aS;varying vec3 vA,vB,vO,vOn;varying vec4 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vOn=normal;vA=aA;vB=aB;vS=aS;');
  // how high the surface stands at a point, in metres: locks of hair, folds and pores, round scales, or scratched metal
  s.fragmentShader = `varying vec3 vA,vB,vO,vOn;varying vec4 vS;uniform sampler2D uN;float hF,hR;vec3 hW,hH;${BUMP}
   #define TRI(q,f) (texture2D(uN,(q).zy*(f))*hW.x+texture2D(uN,(q).xz*(f))*hW.y+texture2D(uN,(q).xy*(f))*hW.z)
   vec2 hair(vec3 q){return vec2(q.x*.5+q.y*.25,(q.y*.6+q.z)*2.2);}
   vec3 scl(vec3 q){vec2 u=(hW.y>.45?q.xz:hW.x>hW.z?q.zy:q.xy)*vS.x*13.;u.x+=step(1.,mod(u.y,2.))*.5;vec2 e=fract(u)-.5;return vec3(floor(u),length(e*vec2(1.,1.1)+vec2(0.,.12)));}
   float hgt(vec3 q){float k=vS.w;
    if(k<.5)return TRI(q,.9).a*.0012+TRI(q,.35).r*.002;
    if(k<1.5){vec2 h=hair(q);return texture2D(uN,h).r*.03+texture2D(uN,h*vec2(1.7,2.6)+.3).g*.018;}
    if(k<2.5){vec4 a=TRI(q,.32),b=TRI(q,1.1);return a.b*.05+b.b*.02+b.a*.003;}
    if(k<3.5){vec4 b=TRI(q,.7);return b.b*.016+b.a*.002;}
    return .024*smoothstep(.58,.12,scl(q).z)+TRI(q,1.4).r*.004;}
  ` + '\n' + s.fragmentShader.replace('#include <map_fragment>', `
   {vec3 q=vO,qx=dFdx(q),qy=dFdy(q);hW=pow(abs(vOn),vec3(3.));hW/=hW.x+hW.y+hW.z;hH=vec3(hgt(q),hgt(q+qx),hgt(q+qy));
   vec4 n1=TRI(q,.12),n2=TRI(q,.5),n3=TRI(q,1.7);vec3 c=vA;hF=0.;hR=vS.x;float k=vS.w,g=dot(vA,vec3(.33));
   if(k<.5){float w=smoothstep(.5,.72,n2.r*.55+n3.g*.45),d=smoothstep(.45,.75,n1.g*.6+n2.b*.4);c=mix(vA,vB,w*.85);c*=.72+.4*n1.r;if(vS.z<.05){c=mix(c,vec3(.13,.1,.07),d*.4);hR=clamp(hR+w*.18+d*.25,0.,1.);}}
   else if(k<1.5){vec2 h=hair(q);float a=texture2D(uN,h).r,b=texture2D(uN,h*vec2(1.7,2.6)+.3).g;c=mix(vA,vB,smoothstep(.38,.62,n1.g*.55+n2.r*.3+a*.15));c*=.34+.75*a+.42*b;c=mix(c,vec3(.11,.085,.06),.28*smoothstep(.5,.7,n1.r));hF=.3;}
   else if(k<2.5){c=mix(vA,vB,smoothstep(.36,.64,n1.r*.45+n2.g*.55));float f=hH.x*14.;c*=.45+.65*smoothstep(.1,.85,f)+.15*n3.r;c=mix(c,c*vec3(.72,.62,.6),smoothstep(.62,.8,n2.b)*.6);hF=.06;hR=clamp(vS.x+.2*n3.r-.1,0.,1.);}
   else if(k<3.5){c=mix(vA,vB,smoothstep(.36,.64,n1.g*.5+n2.r*.5));c*=.62+.35*n3.g+.3*n2.b;c=mix(vec3(dot(c,vec3(.33))),c,.86);hF=.22;hR=.24+.3*n2.g;}
   else{vec3 u=scl(q);float r=fract(sin(dot(u.xy,vec2(12.9,78.2)))*43758.5);c=mix(vA,vB,smoothstep(.42,.58,n1.r*.6+n2.g*.4));c*=(.42+.72*smoothstep(.6,.15,u.z))*(.8+.4*r)+.12*n3.r;hF=.08;hR=.42+.25*r;}
   diffuseColor.rgb=c;}`)
   .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=hR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vS.y;')
   .replace('#include <normal_fragment_maps>', 'normal=bump3(-vViewPosition,normal,hH,1.);')
   .replace('#include <emissivemap_fragment>', '{float rim=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),2.5);totalEmissiveRadiance+=vA*vS.z+mix(vA,vB,.5)*hF*rim*.35;}'); };
HIDEMAT.customProgramCacheKey = () => 'hide';

// Corners that sit close to other parts get darker: armpits, bellies, under straps. Only the first pose is measured.
export const SHADED = { on: true };
function crease(g) { const P = g.attributes.position.array, N = g.attributes.normal.array, A = g.attributes.aA.array, B = g.attributes.aB.array, S = g.attributes.aS.array, n = P.length / 3; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
  const c = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 44, D = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / c) + 3), at = (x, y, z) => { const i = Math.floor((x - lo[0]) / c) + 1, j = Math.floor((y - lo[1]) / c) + 1, k = Math.floor((z - lo[2]) / c) + 1; return i < 0 || j < 0 || k < 0 || i >= D[0] || j >= D[1] || k >= D[2] ? -1 : (k * D[1] + j) * D[0] + i; }, V = new Uint8Array(D[0] * D[1] * D[2]);
  for (let i = 0; i < n; i += 3) { const p = i * 3; for (let u = 0; u <= 3; u++) for (let v = 0; v <= 3 - u; v++) { const a = u / 3, b = v / 3, d = 1 - a - b, q = at(P[p] * a + P[p + 3] * b + P[p + 6] * d, P[p + 1] * a + P[p + 4] * b + P[p + 7] * d, P[p + 2] * a + P[p + 5] * b + P[p + 8] * d); if (q >= 0) V[q] = 1; } }
  const R = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]; for (let i = 0; i < n; i++) { if (S[i * 4 + 2] > 0.2) continue; const p = i * 3, x = N[p], y = N[p + 1], z = N[p + 2]; let a = [y, -x, 0]; if (Math.abs(z) > 0.8) a = [0, z, -y]; const l = Math.hypot(...a) || 1; a = a.map(v => v / l); const b = [y * a[2] - z * a[1], z * a[0] - x * a[2], x * a[1] - y * a[0]]; let o = 0;
    for (const [e, f] of R) { const dx = x + a[0] * e + b[0] * f, dy = y + a[1] * e + b[1] * f, dz = z + a[2] * e + b[2] * f; for (let s = 2.4; s < 8; s += 1.4) { const q = at(P[p] + dx * c * s, P[p + 1] + dy * c * s, P[p + 2] + dz * c * s); if (q >= 0 && V[q]) { o += 1 / (1 + s * 0.2); break; } } }
    const k = Math.round((1 - Math.min(0.62, o * 0.2)) * (y < -0.3 ? 0.85 : 1) * 10) / 10; for (let j = 0; j < 3; j++) { A[p + j] *= k; B[p + j] *= k; } } }

export class Beast { constructor() { this.L = []; }
  add(m, ...gs) { for (const g0 of gs.flat(4)) { const g = strip(g0).clone(), n = g.attributes.position.count; for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); for (const [k, v] of [['aA', m.a], ['aB', m.b], ['aS', m.s]]) { const a = new Float32Array(n * v.length); for (let i = 0; i < n; i++) a.set(v, i * v.length); g.setAttribute(k, new THREE.BufferAttribute(a, v.length)); } this.L.push(g); } return this; }
  geo() { const g = mergeGeometries(this.L); if (SHADED.on) crease(g); return g; }
  done() { const g = new THREE.Group(), o = new THREE.Mesh(this.geo(), HIDEMAT); o.castShadow = o.receiveShadow = true; g.add(o); return g; } }

// Locks of fur standing off a body that follows the same curve and thickness as its limb().
const V = p => new THREE.Vector3(...p);
export function tufts(pts, rad, n, len, o = {}) { n = Math.max(6, Math.round(n * 2.8 * Math.min(1, DET.k * 1.1))); len *= 0.72 + 0.35 * (1 - DET.k); const c = new THREE.CatmullRomCurve3(pts.map(V)), P = V([0, 0, 0]), T = V([0, 0, 0]), X = V([0, 0, 0]), Y = V([0, 0, 0]), D = V([0, 0, 0]), S = V([0, 0, 0]), out = [], r = seeded(o.seed || 3), [sy, sz] = o.sq || [1, 1], a0 = o.from ?? 0, a1 = o.to ?? Math.PI * 2, up = V([0, 1, 0]);
  for (let i = 0; i < n; i++) { const t = (o.t0 || 0) + ((o.t1 ?? 1) - (o.t0 || 0)) * (i + 0.5) / n; c.getPoint(t, P); c.getTangent(t, T); X.crossVectors(T, Math.abs(T.y) > 0.96 ? V([1, 0, 0]) : up).normalize(); Y.crossVectors(X, T).normalize(); const f = t * (rad.length - 1), k = Math.min(rad.length - 2, f | 0), R = rad[k] + (rad[k + 1] - rad[k]) * (f - k), a = a0 + (a1 - a0) * ((i * 0.618) % 1), L = len * (0.6 + 0.8 * r()), w = L * (o.w || 0.17 + 0.12 * (1 - DET.k));
    D.copy(X).multiplyScalar(Math.cos(a) * sz).addScaledVector(Y, Math.sin(a) * sy); P.addScaledVector(D, R * 0.86); D.normalize(); S.crossVectors(D, T).normalize(); const tip = P.clone().addScaledVector(D, L * (o.lift ?? 0.45)).addScaledVector(T, L * (o.lay ?? -0.9)); tip.y -= L * (o.droop ?? 0.12); const b = [P.clone().addScaledVector(S, w), P.clone().addScaledVector(S, -w), P.clone().addScaledVector(D, w * 0.9).addScaledVector(T, w)];
    for (const [q, s] of [[0, 1], [1, 2], [2, 0]]) out.push(...b[q].toArray(), ...b[s].toArray(), ...tip.toArray()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); g.computeVertexNormals(); const N = g.attributes.normal, p = g.attributes.position; // point every lock's shading outward from the body
  for (let i = 0; i < p.count; i += 3) { V([0, 0, 0]); const e = V([p.getX(i + 2) - (p.getX(i) + p.getX(i + 1)) / 2, p.getY(i + 2) - (p.getY(i) + p.getY(i + 1)) / 2, p.getZ(i + 2) - (p.getZ(i) + p.getZ(i + 1)) / 2]).normalize(); for (let j = 0; j < 3; j++) { const q = V([N.getX(i + j), N.getY(i + j), N.getZ(i + j)]).multiplyScalar(0.5).add(e.clone().multiplyScalar(0.25)); q.y += 0.45; q.normalize(); N.setXYZ(i + j, q.x, q.y, q.z); } } return g; }
