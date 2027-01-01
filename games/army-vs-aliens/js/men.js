// Lifelike soldiers: one body with bones, posed on the graphics card from recorded movement.
// men/squad.vhc holds the bodies at four levels of detail and their moves; the .webp files are the faces. men/README.md says where they come from.
import * as THREE from 'three';
import { look } from './look.js';
import { box, unzig } from './crate.js';
import { guess, untri } from './guess.js';

export const KIND = { rifleman: 'rifle', engineer: 'engineer', officer: 'officer', gunner: 'gunner', rocket: 'rocket', sniper: 'sniper', medic: 'medic', hunter: 'hunter', flamer: 'flamer' };
export const GOT = {}; let FOLD = null, NZ = null, asked = null;

const HARD = k => k === 0 || k === 2, CREASE = Math.cos(52 / 57.3), CLOTH = Math.cos(100 / 57.3);
// Which way every corner faces. Corners at one place share it, however their colour or cloth differs, unless there is a sharp edge between them.
function facing(P, tri, K, edge) { const n = P.length / 3, T = tri.length / 3, F = new Float32Array(T * 4), id = new Map(), at = new Int32Array(n), first = new Int32Array(n + 1), list = new Int32Array(tri.length); for (let i = 0; i < n; i++) { const k = (P[i * 3] + 4096) * 67108864 + (P[i * 3 + 1] + 4096) * 8192 + P[i * 3 + 2] + 4096, q = id.get(k); if (q === undefined) { id.set(k, i); at[i] = i; } else at[i] = q; }
  for (let t = 0; t < T; t++) { const [a, b, c] = [tri[t * 3] * 3, tri[t * 3 + 1] * 3, tri[t * 3 + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; F.set([x / l, y / l, z / l, l], t * 4); }
  for (const v of tri) first[at[v] + 1]++; for (let i = 0; i < n; i++) first[i + 1] += first[i]; const fill = first.slice(); tri.forEach((v, i) => { list[fill[at[v]]++] = i / 3 | 0; });
  const seen = new Map(), from = [], nor = [], worn = [], ix = new Uint16Array(tri.length); for (let i = 0; i < tri.length; i++) { const t = i / 3 | 0, v = tri[i], f = t * 4, e = edge[t >> 3] >> (t & 7) & 1, cut = HARD(K[v]) ? e ? .1 : CREASE : CLOTH; let x = 0, y = 0, z = 0; for (let j = first[at[v]]; j < first[at[v] + 1]; j++) { const g = list[j] * 4; if (F[f] * F[g] + F[f + 1] * F[g + 1] + F[f + 2] * F[g + 2] < cut) continue; x += F[g] * F[g + 3]; y += F[g + 1] * F[g + 3]; z += F[g + 2] * F[g + 3]; } const l = Math.hypot(x, y, z) || 1, N = [Math.round(x / l * 127), Math.round(y / l * 127), Math.round(z / l * 127)], k = v + ',' + N + e; let q = seen.get(k); if (q === undefined) { q = from.length; seen.set(k, q); from.push(v); nor.push(...N, 0); worn.push(e); } ix[i] = q; } return { from, nor, worn, ix }; }
let FILE = null;
async function read(k) {
  const pic = f => new THREE.TextureLoader().loadAsync(new URL('../men/' + f, import.meta.url).href), [file, face, fold] = await Promise.all([FILE ||= box('../men/squad.vhc'), pic(k + '.webp'), FOLD || pic('fold.webp')]), h = file.head[k], B = h.bones, F = h.frames, n = h.n, raw = r => new Uint8Array(file.buf, file.at + r[0], r[1]);
  face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 8; FOLD = fold; fold.wrapS = fold.wrapT = THREE.RepeatWrapping; fold.anisotropy = 4;
  // the body: corners that lean on their neighbours, then what each is made of
  const tri = untri(h.i[1], raw(h.i), raw(h.x)), P = new Int32Array(n * 3), [pa] = guess(tri, n, P, unzig(file, h.p)), order = [...new Set(tri)], sum = (r, m) => { const a = r instanceof Int32Array ? r : raw(r).slice(); for (let e = 0; e < m; e++) for (const i of order) if (pa[i] >= 0) a[e * n + i] += a[e * n + pa[i]]; return a; }, uv = sum(unzig(file, h.t), 2), J = sum(h.b, 4), Wt = sum(h.w, 4), C = sum(h.c, 4), ao = sum(h.a, 1), E = facing(P, tri, C.subarray(n * 3), raw(h.e)), N = E.from.length, mk = (T, m, f) => T.from({ length: N * m }, (_, i) => f(E.from[i / m | 0], i % m, i / m | 0));
  const by = new Map(); E.from.forEach((v, i) => (by.get(v) || by.set(v, []).get(v)).push(i)); const lists = h.lod.map(([c, x]) => { const t = untri(c[1], raw(c), raw(x)), o = new Uint16Array(t.length); for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let e = 0; e < 3; e++) { let best = 0, d = -1e18; for (const v of by.get(t[i + e])) { const q = E.nor[v * 4] * x + E.nor[v * 4 + 1] * y + E.nor[v * 4 + 2] * z - E.worn[v] * 1e12; if (q > d) { d = q; best = v; } } o[i + e] = best; } } return o; });
  // the moves: a few key poses, and the ones between them. Every bone in every frame: its turn, where its joint is, and its size (0 hides the log and the wrench)
  const kf = h.kf, Z = kf.length, d = unzig(file, h.fr), sc = raw(h.sc).slice(), tx = new Float32Array(B * 2 * F * 4), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), v = new THREE.Vector3(), at3 = (c, b, k) => d[(c * B + b) * Z + k]; for (let i = 0; i < d.length; i++) if (i % Z) d[i] += d[i - 1]; for (let i = B; i < sc.length; i++) sc[i] += sc[i - B];
  for (let f = 0, k = 0; f < F; f++) { while (k < Z - 2 && kf[k + 1] <= f) k++; const w = (f - kf[k]) / (kf[k + 1] - kf[k]); for (let b = 0; b < B; b++) { q0.set(at3(0, b, k), at3(1, b, k), at3(2, b, k), at3(3, b, k)).normalize(); q1.set(at3(0, b, k + 1), at3(1, b, k + 1), at3(2, b, k + 1), at3(3, b, k + 1)).normalize(); if (q0.dot(q1) < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); q0.set(q0.x + (q1.x - q0.x) * w, q0.y + (q1.y - q0.y) * w, q0.z + (q1.z - q0.z) * w, q0.w + (q1.w - q0.w) * w).normalize(); v.fromArray(h.rest[b]).applyQuaternion(q0); const T = [4, 5, 6].map(c => (at3(c, b, k) * (1 - w) + at3(c, b, k + 1) * w) / 1000); tx.set([q0.x, q0.y, q0.z, q0.w, T[0] + v.x, T[1] + v.y, T[2] + v.z, sc[f * B + b]], (f * B + b) * 8); } }
  const tB = new THREE.DataTexture(tx, B * 2, F, THREE.RGBAFormat, THREE.FloatType); tB.needsUpdate = true; const attr = (a, m, norm) => new THREE.BufferAttribute(a, m, norm);
  // aK: what it is made of, open air (dark in the folds), worn edge, in the hands (those lie around the middle of their own bone, not on the body)
  const held = h.rest.map(j => !j[0] && !j[1] && !j[2]);
  // The shares of a corner's bones must add up to exactly 255, or the skin is pulled out of shape
  const at4 = { position: attr(mk(Float32Array, 3, (v, c) => P[v * 3 + c] / 1500), 3), normal: attr(new Int8Array(E.nor), 4, true), aT: attr(mk(Uint16Array, 2, (v, c) => uv[c * n + v] * 16 + 8), 2, true), aB: attr(mk(Uint8Array, 4, (v, c) => J[c * n + v]), 4), aS: attr(mk(Uint8Array, 4, (v, c) => c ? Math.round(Wt[c * n + v] * 12.75) : 255 - Math.round(Wt[n + v] * 12.75) - Math.round(Wt[n * 2 + v] * 12.75) - Math.round(Wt[n * 3 + v] * 12.75)), 4, true), aK: attr(mk(Uint8Array, 4, (v, c, i) => [C[n * 3 + v] > 200 ? 0 : C[n * 3 + v], ao[v] * 17, E.worn[i] * 255, held[J[v]] ? 255 : 0][c]), 4) };
  GOT[k] = { key: k, h, n: N, at: at4, col: mk(Uint8Array, 4, (v, c) => c < 3 ? Math.min(255, C[c * n + v] * 2 + 1) : C[n * 3 + v]), ix: [E.ix, ...lists].map(a => attr(a, 1)), face, vat: { tB: { value: tB }, uJ: { value: h.rest.map(j => new THREE.Vector3(...j)) } } };
}
/** Fetches the soldiers. Without them (an old browser, a lost connection) the drawn soldiers simply stay. */
export const recruit = () => look() === 'new' ? asked ||= Promise.all(Object.values(KIND).filter(k => k !== 'flamer').map(read)).catch(e => { console.warn('soldiers:', e); asked = FILE = null; for (const k in GOT) delete GOT[k]; }) : Promise.resolve();
export const hired = key => look() === 'new' && !!GOT[KIND[key]];

// ---------- shader pieces ----------
const HEAD = n => `attribute vec4 aF,aB,aS;uniform highp sampler2D tB;uniform vec3 uJ[${n}];
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void skinIt(inout vec3 p,inout vec3 n){vec3 P=vec3(0.),N=vec3(0.);for(int j=0;j<4;j++){float w=aS[j];if(w<.002)continue;int b=int(aB[j]+.5);ivec2 a=ivec2(b*2,int(aF.x+.5)),c=ivec2(b*2,int(aF.y+.5));vec4 q0=texelFetch(tB,a,0),q1=texelFetch(tB,c,0),t=mix(texelFetch(tB,a+ivec2(1,0),0),texelFetch(tB,c+ivec2(1,0),0),aF.z);if(dot(q0,q1)<0.)q1=-q1;q0=normalize(mix(q0,q1,aF.z));P+=w*(qr(q0,(p-uJ[b])*t.w)+t.xyz);N+=w*qr(q0,n);}
p=vec3(P.z,P.y,-P.x);n=normalize(vec3(N.z,N.y,-N.x));}\n`;
const CODE = n => ({ id: 'men' + n, head: HEAD(n), n: 'vec3 objectNormal=normal,pS=position;skinIt(pS,objectNormal);', p: 'vec3 transformed=pS;', dark: 'vec3 transformed=position,nS=vec3(0.,1.,0.);skinIt(transformed,nS);' });
// cloudy noise for the camouflage, the weave and the wear
function noise() { const n = 256, d = new Uint8Array(n * n * 4); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, f = Array.from({ length: 4 }, () => [8, 16, 32, 64].map(k => Float32Array.from({ length: k * k }, r)));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) { let v = 0, a = 0.5; for (const g of f[c]) { const k = Math.sqrt(g.length), X = x / n * k, Y = y / n * k, i = X | 0, j = Y | 0, u = X - i, w = Y - j, su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w), G = (p, q) => g[(q % k) * k + p % k]; v += a * ((G(i, j) * (1 - su) + G(i + 1, j) * su) * (1 - sw) + (G(i, j + 1) * (1 - su) + G(i + 1, j + 1) * su) * sw); a *= 0.5; } d[(y * n + x) * 4 + c] = v / 0.9375 * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
// aK says what a corner is made of: 1 camouflage cloth, 2 webbing, 3 skin and eyes, 4 camouflage cover, 0 plain
const CAMO = [0x6b6a48, 0x3f4a2d, 0x2d2920, 0x8d8460].map(c => new THREE.Color(c)), SAND = [0x9a8662, 0x7a6546, 0x5a4a36, 0xb3a07c].map(c => new THREE.Color(c)); // the rocket trooper wears desert cloth
function cloth(M) { NZ ||= noise(); const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uNz: { value: NZ }, uC: { value: M.camo || (M.key === 'rocket' ? SAND : CAMO) }, uFace: { value: M.face }, uFold: { value: FOLD } });
    s.vertexShader = 'attribute vec4 aK;attribute vec2 aT;varying float vK;varying vec3 vA;varying vec3 vO,vOn;varying vec2 vT;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvO=position;vOn=normal;vK=aK.x;vA=aK.yzw/255.;vT=aT;');
    s.fragmentShader = `varying vec3 vO,vOn;varying float vK;varying vec2 vT;varying vec3 vA;uniform sampler2D uNz,uFace,uFold;uniform vec3 uC[4];float cB;
vec4 tri(float k,vec2 o){vec3 w=pow(abs(normalize(vOn)),vec3(4.));w/=w.x+w.y+w.z;return texture2D(uNz,vO.zy*k+o)*w.x+texture2D(uNz,vO.xz*k+o)*w.y+texture2D(uNz,vO.xy*k+o)*w.z;}
vec3 bumpN(vec3 p,vec3 n,float h){vec3 px=dFdx(p),py=dFdy(p),r1=cross(py,n),r2=cross(n,px);float d=dot(px,r1);return normalize(abs(d)*n-sign(d)*(dFdx(h)*r1+dFdy(h)*r2));}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{vec4 f=tri(1.5,vec2(0.)),b=tri(1.1,vec2(.37)),e=tri(7.,vec2(.1));
if(vK>.5&&vK<1.5||vK>3.5){float j=(e.r-.5)*.20;vec3 c=uC[0];c=mix(c,uC[3],smoothstep(.55,.58,f.g+j));c=mix(c,uC[1],smoothstep(.525,.55,b.r+j));c=mix(c,uC[2],smoothstep(.60,.63,f.b*.55+b.a*.45+j));diffuseColor.rgb=c*(.78+.34*e.g)*(.85+.25*f.r);cB=e.a*.0012+f.b*.003;}
else if(vK>2.5){vec4 fc=texture2D(uFace,vT);if(fc.a<.42)discard;diffuseColor.rgb*=fc.rgb;cB=0.;}
else if(vK<.5){diffuseColor.rgb*=.8+.35*e.g;cB=e.a*.0004;}else{diffuseColor.rgb*=.68+.32*f.r+.34*e.g;cB=e.a*.0016+f.b*.003;}
// weeks in the field: mud on the boots, knees and elbows, dust in the folds, faded and scuffed high spots, sweat, soot
vec3 mud=vec3(.115,.082,.052)*(.65+.7*e.r);float hi=vO.y,cr=smoothstep(.85,.35,vA.x),knee=smoothstep(.13,.0,abs(hi-.50))*smoothstep(-.1,.5,vOn.z),up=smoothstep(.62,.0,hi+(f.r-.5)*.5);
float m=clamp(up*.72+knee*.55*smoothstep(.35,.6,b.g)+cr*.42+smoothstep(.60,.74,f.a*.6+e.b*.4)*.5,0.,.85);if(vK>2.5&&vK<3.5)m*=.45;else if(vK<.5)m*=mix(.8,.03,smoothstep(.18,.32,hi));m*=1.-.96*vA.z;
diffuseColor.rgb=mix(diffuseColor.rgb,mud,m);if(vK>.5&&vK<2.5||vK>3.5){float w=smoothstep(.80,1.,vA.x)*smoothstep(.45,.65,e.g*.5+b.b*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*1.25+.035,w*.32);float sw=smoothstep(.16,.03,length(vec2(abs(vO.x)-.17,hi-1.28)))+smoothstep(.17,.05,length(vec2(vO.x,hi-1.30)))*.7*step(vOn.z,0.);diffuseColor.rgb*=1.-.38*clamp(sw,0.,1.)*smoothstep(.3,.6,f.g);}
if(vK<.5&&vA.y>.5){float t=smoothstep(.3,.62,e.g*.6+b.r*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.32,.30),t*.55*step(dot(diffuseColor.rgb,vec3(1.)),.6));}
diffuseColor.rgb*=.62+.38*vA.x;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vK>3.5?.9:vK>2.5?(vT.y<.25&&vT.x<.25?.10:.46):vK<.5?.55:.92;')
      .replace('#include <normal_fragment_maps>', `if(vK>.5&&vK<1.5){vec3 g=texture2D(uFold,vT).xyz*2.-1.,Q1=dFdx(-vViewPosition),Q2=dFdy(-vViewPosition);vec2 s1=dFdx(vT),s2=dFdy(vT);vec3 a1=cross(Q2,normal),a2=cross(normal,Q1),T=a1*s1.x+a2*s2.x,B=a1*s1.y+a2*s2.y;float d=max(dot(T,T),dot(B,B));if(d>0.&&length(fwidth(vT))<.2)normal=normalize(normal*g.z+(T*g.x+B*g.y)*inversesqrt(d)*1.5);}
normal=bumpN(-vViewPosition,normal,cB);`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vA.x;reflectedLight.indirectSpecular*=vA.x;reflectedLight.directSpecular*=vA.x;'); };
  m.customProgramCacheKey = () => 'men' + M.h.bones; return m; }

const BAND = new THREE.Color(0x2a5cb0);
/** One kind of soldier in one side's arm band, shaped like the models batch.js makes. */
export function man(key, band, scale, kit = '') { const M = GOT[KIND[key]], h = M.h, n = M.n, c = new Float32Array(n * 3), to = new THREE.Color(band), was = [BAND.r, BAND.g, BAND.b].map(x => Math.sqrt(x) * 255);
  for (let i = 0; i < n; i++) { const o = i * 4, team = was.every((x, a) => Math.abs(M.col[o + a] - x) < 4); for (let a = 0; a < 3; a++) c[i * 3 + a] = team ? [to.r, to.g, to.b][a] : (M.col[o + a] / 255) ** 2; }
  const color = new THREE.BufferAttribute(c, 3), [g, mid, low, shade] = M.ix.map(ix => { const q = new THREE.BufferGeometry(); for (const k in M.at) q.setAttribute(k, M.at[k]); q.setAttribute('color', color); q.setIndex(ix); return q; });
  M.mat ||= cloth(M); return { kind: 'posed', scale, rest: [new THREE.Matrix4()], mode: 'vat', vat: M.vat, code: M.code ||= CODE(h.bones), parts: [{ node: 0, mat: M.mat, g, mid, low, shade, shared: true }], verts: n, frames: h.frames, men: kit === 'belts' ? { ...h.clips, run: h.clips.grun, idle: h.clips.gidle, fire: h.clips.gfire, slash: h.clips.gslash, die: h.clips.gdie } : h.clips }; }

/** Which two poses to show, and how far between them. v is what the view remembers about this soldier. */
export function step(u, v, m, dt, moved, time, fight, kneels, close) { const C = m.men, loop = (k, t) => { const c = C[k], n = c.n, x = ((t % n) + n) % n, i = Math.floor(x) % n; return [k, [c.at + i, c.at + (i + 1) % n, x - Math.floor(x)]]; };
  const once = (k, t, end) => { const c = C[k], x = Math.min(t, end), i = Math.floor(x), j = Math.min(i + 1, end); return [k, [c.at + i, c.at + j, x - i]]; };
  if (u.dead) return once('die', u.deadT * 30, C.die.n - 1);
  if (u.moving) { const k = u.carry ? 'carry' : 'run', c = C[k]; v.ph += moved / (c.v * c.n / 30 * m.scale) * c.n; return loop(k, v.ph); } // one stride covers the ground it should, so boots do not slide
  if (C.heal && v.heal > 0) { if (v.clip !== 'heal') v.hl = 0; v.hl += dt * 30; return v.hl < 24 ? once('heal', v.hl, 24) : ['heal', [C.heal.at + 24 + Math.floor(v.hl - 24) % 48, C.heal.at + 24 + (Math.floor(v.hl - 24) + 1) % 48, v.hl % 1]]; } // down on a knee, bandage going round
  if (u.working || (u.order?.t === 'build' && u.d.worker)) return loop('work', time * 30 + u.id * 7);
  if (C.slash && (!C.gfire || C.run !== C.grun || close) && v.shotT < 0.62) return once('slash', 3 + v.shotT * 30, C.slash.n - 1); // the knife: wind up, step in, cut, back on guard
  if (C.slash && C.run !== C.grun && fight) return ['slash', [C.slash.at, C.slash.at, 0]];
  if (C.reload && fight && v.shotT > 0.35 && v.shotT < 2.75) return once('reload', (v.shotT - 0.35) * 30, C.reload.n - 1); // a fresh round between shots
  if ((fight || u.shooting > 0) && C[kneels ? 'kneel' : 'fire']) { if (!kneels) { const a = C.fire.at; return ['fire', [a + 10, a + 15, v.kick]]; }
    v.kn = v.clip === 'kneel' ? v.kn + dt * 45 : 0; const a = C.kneel.at; return v.kn < 38 ? once('kneel', v.kn, 38) : ['kneel', [a + 38, a + 41, v.kick]]; }
  return loop('idle', time * 30 + u.id * 37); }
