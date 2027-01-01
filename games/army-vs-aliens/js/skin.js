// The aliens' creatures: sculpted in Blender, moved by bones, and packed into aliens/creatures.vhc (its README says how).
// The file holds corners, triangles, bones and poses. This works out the rest: colours, shading directions, fur and wear.
import * as THREE from 'three';
import { NOISE, BUMP } from '../tbg/core.js';
import { match } from './shell.js';
import { box as unbox, unzig } from './crate.js';
import { guess, untri } from './guess.js';

const SOFT = s => s[3] >= 1 && s[3] < 5, byte = v => Math.max(0, Math.min(255, Math.round(v)));
/** Splits corners where the material changes and finds the direction each one faces. Living skin is smooth all over; machinery keeps its edges. */
export function flesh(pos, tri, kw, looks) {
  const T = tri.length / 3, F = new Float32Array(T * 4), first = new Int32Array(pos.length / 3 + 1), at = new Int32Array(tri.length), group = k => SOFT(looks[k & 127].s) ? 200 + looks[k & 127].s[3] : k & 127;
  for (let t = 0; t < T; t++) { const a = tri[t * 3] * 3, b = tri[t * 3 + 1] * 3, c = tri[t * 3 + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; F[t * 4] = x / l; F[t * 4 + 1] = y / l; F[t * 4 + 2] = z / l; F[t * 4 + 3] = l; }
  for (const p of tri) first[p + 1]++; for (let i = 1; i < first.length; i++) first[i] += first[i - 1]; const fill = first.slice(); tri.forEach((p, i) => { at[fill[p]++] = i / 3 | 0; });
  const id = new Map(), from = [], nor = [], mat = [], near = [], ix = new Uint16Array(tri.length);
  for (let i = 0; i < tri.length; i++) { const t = i / 3 | 0, p = tri[i], g = group(kw[t]), f = t * 4, soft = g >= 200, edge = kw[t] & 128, L = []; let x = 0, y = 0, z = 0;
    for (let j = first[p]; j < first[p + 1]; j++) { const q = at[j], o = q * 4, h = group(kw[q]); if (soft ? h < 200 : h !== g) continue; if (!soft && F[f] * F[o] + F[f + 1] * F[o + 1] + F[f + 2] * F[o + 2] < (edge ? .17 : .69)) continue; x += F[o] * F[o + 3]; y += F[o + 1] * F[o + 3]; z += F[o + 2] * F[o + 3]; if (h === g) L.push(kw[q] & 127); }
    const l = Math.hypot(x, y, z) || 1, n = [Math.round(x / l * 127), Math.round(y / l * 127), Math.round(z / l * 127)], key = p + ',' + n + ',' + (soft ? g : kw[t]); let v = id.get(key); if (v === undefined) { v = from.length; id.set(key, v); from.push(p); nor.push(...n); mat.push(kw[t]); near.push(L); } ix[i] = v; }
  return { from, nor, mat, near, ix }; }

// ---------- the material ----------
export const mat = new THREE.MeshStandardMaterial({ color: 0xffffff });
mat.onBeforeCompile = s => { s.uniforms.uN = { value: NOISE };
  s.vertexShader = 'attribute vec4 aA,aB,aS;varying vec4 vA,vB,vS;varying vec3 vO,vOn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vOn=normal;vA=vec4(aA.rgb*aA.rgb,aA.a);vB=vec4(aB.rgb*aB.rgb,aB.a);vS=vec4(aS.x,aS.y*2.,floor(aS.z*8.+.5),aS.w);');
  // how high the surface stands at a point, in metres: locks of hair, creased hide and pores, wet folds, scales, or dented metal
  s.fragmentShader = `varying vec4 vA,vB,vS;varying vec3 vO,vOn;uniform sampler2D uN;float hF,hR,hM;vec3 hW,hH;${BUMP}
   #define TRI(q,f) (texture2D(uN,(q).zy*(f))*hW.x+texture2D(uN,(q).xz*(f))*hW.y+texture2D(uN,(q).xy*(f))*hW.z)
   vec2 hair(vec3 q){return vec2(q.x*.5+q.y*.25,(q.y*.6+q.z)*2.2);}
   float fold(vec4 a){float r=1.-abs(a.r*2.-1.);return r*r*r;}
   vec3 scl(vec3 q){vec2 u=(hW.y>.45?q.xz:hW.x>hW.z?q.zy:q.xy)*vB.a*39.;u.x+=step(1.,mod(u.y,2.))*.5;vec2 e=fract(u)-.5;return vec3(floor(u),length(e*vec2(1.,1.1)+vec2(0.,.12)));}
   float hgt(vec3 q){float k=vS.z;
    if(k<.5)return TRI(q,.9).a*.0014+TRI(q,.35).r*.0026;
    if(k<1.5){vec2 h=hair(q);return texture2D(uN,h).r*.03+texture2D(uN,h*vec2(1.7,2.6)+.3).g*.018;}
    if(k<2.5){vec4 a=TRI(q,.42),b=TRI(q,1.3);return -fold(a)*.030-fold(b)*.012+TRI(q,3.1).a*.004+a.b*.02;}
    if(k<3.5){vec4 b=TRI(q,.8);return -fold(b)*.012+b.b*.012+b.a*.002;}
    return .024*smoothstep(.58,.12,scl(q).z)+TRI(q,1.4).r*.005;}
  \n` + s.fragmentShader.replace('#include <map_fragment>', `
   {vec3 q=vO,qx=dFdx(q),qy=dFdy(q);hW=pow(abs(vOn),vec3(3.));hW/=hW.x+hW.y+hW.z+1e-5;hH=vec3(hgt(q),hgt(q+qx),hgt(q+qy));
   vec4 n1=TRI(q,.12),n2=TRI(q,.5),n3=TRI(q,1.7);vec3 A=vA.rgb,B=vB.rgb,c=A;hF=0.;hR=vB.a;hM=vS.x;float k=vS.z,ao=vA.a,crev=smoothstep(.72,.3,ao);vec3 mud=vec3(.075,.055,.036);
   float low=smoothstep(.75,.0,q.y+(n2.r-.5)*.7);
   if(k<.5&&vB.a<.16&&vS.x<.12&&vS.y<.25){float v=smoothstep(.86,.97,1.-abs(TRI(q,1.1).g*2.-1.))*smoothstep(.35,.7,n2.r);float g=dot(A,vec3(.33));c=mix(A,vec3(g)*vec3(1.1,.95,.7),.25)*(.7+.35*n2.b);c=mix(c,vec3(.30,.05,.03)*(.35+g*1.6),v*.55*step(.02,g));c=c*(.55+.45*ao)+vec3(.006,.005,.005);hF=.5;hR=.08+.10*n3.r;}
   else if(k<.5){float w=smoothstep(.5,.72,n2.r*.55+n3.g*.45),d=smoothstep(.45,.75,n1.g*.6+n2.b*.4);c=mix(A,B,w*.7);c*=.7+.42*n1.r;if(vS.y<.05){
     float bare=max(vS.w*smoothstep(.38,.62,n3.r*.6+n2.g*.4),smoothstep(.70,.76,n3.b*.6+n2.r*.4)*.8);bare*=smoothstep(.04,.2,vS.x);c=mix(c,mix(vec3(.30,.29,.27),B,.3),bare*.8);hM=mix(hM,.75,bare);hR=mix(hR,.42,bare);
     float rs=smoothstep(.04,.2,vS.x)*smoothstep(.56,.74,n2.b*.55+n3.g*.35+crev*.22);c=mix(c,vec3(.17,.075,.032)*(.6+.8*n3.r),rs*.62);hM*=1.-rs*.8;c=mix(c,mud*1.3,clamp(d*.38+crev*.5+low*.45,0.,.8));hR=clamp(hR+w*.18+d*.25+rs*.3,0.,1.);}}
   else if(k<1.5){vec2 h=hair(q);float a=texture2D(uN,h).r,b=texture2D(uN,h*vec2(1.7,2.6)+.3).g;c=mix(A,B,smoothstep(.36,.64,n1.g*.55+n2.r*.3+a*.15));c*=.36+.72*a+.40*b;c=mix(c,vec3(dot(c,vec3(.33)))*1.15,.16+.2*n1.b);
     c=mix(c,mud*(.7+.6*a),clamp(.34*smoothstep(.5,.7,n1.r)+low*.5+crev*.25,0.,.7));hF=.22;hR=.9-.25*smoothstep(.62,.8,n1.b);}
   else if(k<2.5){c=mix(A,B,smoothstep(.36,.64,n1.r*.45+n2.g*.55));vec4 f1=TRI(q,.42),f2=TRI(q,1.3);float f=max(fold(f1),fold(f2)*.7);c*=.86+.3*n3.r;c=mix(c,c*vec3(.42,.34,.33),f*.75);
     c=mix(c,c*vec3(1.25,.72,.66)+vec3(.02,.0,.0),smoothstep(.62,.8,n2.b)*.3*(1.-vS.w));c=mix(c,c*.62+vec3(.05,.052,.05),smoothstep(.62,.75,n1.g*.6+n3.b*.4)*.55);
     float sc=smoothstep(.95,.99,1.-abs(TRI(q+3.7,.19).g*2.-1.))*smoothstep(.60,.66,n1.b);c=mix(c,c*.6+vec3(.10,.055,.05),sc*.75*(1.-vS.w));c=mix(c,mud,clamp(low*.45+crev*.3,0.,.6));hF=.05;hR=clamp(vB.a+.2*n3.r-.1,0.,1.);}
   else if(k<3.5){c=mix(A,B,smoothstep(.36,.64,n1.g*.5+n2.r*.5));c*=.60+.35*n3.g+.3*n2.b;c=mix(vec3(dot(c,vec3(.33))),c,.80);c=mix(c,c*vec3(.5,.36,.4),fold(TRI(q,.8))*.6);float v=smoothstep(.9,.98,1.-abs(TRI(q+1.3,.6).r*2.-1.));c=mix(c,c*vec3(.55,.4,.62),v*.5);c=mix(c,mud,low*.4+crev*.25);hF=.18;hR=.26+.34*n2.g;}
   else{vec3 u=scl(q);float r=fract(sin(dot(u.xy,vec2(12.9,78.2)))*43758.5);c=mix(A,B,smoothstep(.42,.58,n1.r*.6+n2.g*.4));c*=(.42+.72*smoothstep(.6,.15,u.z))*(.72+.5*r)+.12*n3.r;c=mix(vec3(dot(c,vec3(.33))),c,.84);float gone=step(.93,r)*smoothstep(.45,.6,n1.b);c=mix(c,vec3(.24,.15,.12),gone*.7);c=mix(c,mud,clamp(low*.4+crev*.25,0.,.55));hF=.06;hR=.46+.3*r;}
   diffuseColor.rgb=c*(k>.5&&k<1.5?.42+.58*ao:.55+.45*ao);}`)
   .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=hR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=hM;')
   .replace('#include <normal_fragment_maps>', 'normal=bump3(-vViewPosition,normal,hH,1.);')
   .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vA.a;reflectedLight.indirectSpecular*=vA.a;reflectedLight.directSpecular*=vA.a;')
   .replace('#include <emissivemap_fragment>', '{float rim=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),2.5);totalEmissiveRadiance+=vA.rgb*vS.y+mix(vA.rgb,vB.rgb,.5)*hF*rim*.35*vA.a;}'); };
mat.customProgramCacheKey = () => 'being';
// Bones: a turn and a place for every bone in every pose. The last row holds where each bone sits at rest.
const SKIN = `attribute vec4 aJ,aV,aF;uniform highp sampler2D tB;uniform float uMu;uniform int uRow;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void moveIt(inout vec3 p,inout vec3 n,float m){p+=n*m*uMu;vec3 P=vec3(0.),N=vec3(0.);float W=0.;for(int j=0;j<4;j++){float w=aV[j];if(w<.003)continue;int b=int(aJ[j]+.5)*2;ivec2 a=ivec2(b,int(aF.x+.5)),c=ivec2(b,int(aF.y+.5));vec4 q0=texelFetch(tB,a,0),q1=texelFetch(tB,c,0);if(dot(q0,q1)<0.)q1=-q1;q0=normalize(mix(q0,q1,aF.z));P+=w*(qr(q0,p-texelFetch(tB,ivec2(b,uRow),0).xyz)+mix(texelFetch(tB,a+ivec2(1,0),0).xyz,texelFetch(tB,c+ivec2(1,0),0).xyz,aF.z));N+=w*qr(q0,n);W+=w;}p=P/max(W,.01);n=normalize(N+vec3(0.,1e-5,0.));}\n`;
const CODE = { id: 'being', head: 'attribute float aU;\n' + SKIN, n: 'vec3 objectNormal=normal,pS=position;moveIt(pS,objectNormal,aU);', p: 'vec3 transformed=pS;', dark: 'vec3 transformed=position,nS=vec3(0.,1.,0.);moveIt(transformed,nS,0.);' };

// ---------- building one ----------
const HOTEDGE = { a: [.904, .527, .117], b: [.745, .117, .014], s: [.25, .4, .9, 0] }, warm = m => ({ a: m.a.map(v => Math.min(1, v * 1.25 + .08)), b: m.b.map(v => Math.min(1, v * 1.25 + .08)), s: [m.s[0], m.s[1], Math.max(1.5, m.s[2] * 3), m.s[3]] });
// The two sides' colours: painted panels, glowing lights and the tanks. Two tones, then how rough, metal and bright, and what kind of skin.
const tone = (c, c2 = c, r = 0.5, m = 0, g = 0, kind = 0) => ({ a: new THREE.Color(c).toArray(), b: new THREE.Color(c2).toArray(), s: [r, m, g, kind] });
export const SUIT = { p: { paint: tone(0x1f4a94, 0x5a5a56, 0.55, 0.3), glow: tone(0x1c8cff, 0x1c8cff, 0.3, 0, 1.5), tank: tone(0x1f7fae, 0x2fa8c8, 0.08, 0, 0.35) }, e: { paint: tone(0x96281c, 0x55504a, 0.55, 0.3), glow: tone(0xff3c10, 0xff3c10, 0.3, 0, 1.5), tank: tone(0x3f9a3a, 0x86b83a, 0.08, 0, 0.35) } };
let FILE = null; export const herd = async () => { FILE ||= await unbox('../aliens/creatures.vhc'); };
/** Adds a creature that came from another file. */
export const enroll = (key, o) => opened.set(key, o);
const opened = new Map(), seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function open(key) { if (opened.has(key)) return opened.get(key); const V = FILE.head.v[key], U = V.q / 1000, parts = V.parts.map(p => { const n = p.p[1] / 6, pos = new Int32Array(n * 3), raw = c => new Uint8Array(FILE.buf, FILE.at + p[c][0], p[c][1]), list = c => untri(p[c][1], raw(c), raw(c === 'i' ? 'x' : c + 'x')), tri = list('i');
    const [pa] = guess(tri, n, pos, unzig(FILE, p.p)), sum = (c, m) => { const a = raw(c).slice(); for (let e = 0; e < m; e++) for (const i of order) if (pa[i] >= 0) a[e * n + i] += a[e * n + pa[i]]; return a; }, order = [...new Set(tri)];
    const kw = raw('k');
    const E = flesh(pos, tri, kw, V.looks); return { tag: p.tag, n, pos, tri, kw, E, ix: [E.ix, match(pos, list('d'), E), match(pos, list('l'), E)], ao: sum('a', 1), J: sum('b', 4), W: sum('w', 4), mus: p.m && sum('m', 1), fur: p.f && sum('f', 1) }; });
  const B = V.bones, F = V.frames, d = unzig(FILE, V.fr), tx = new Float32Array(B * 2 * (F + 1) * 4), S = V.span / 6000; for (let i = B * 7; i < d.length; i++) d[i] += d[i - B * 7];
  for (let f = 0; f < F; f++) for (let b = 0; b < B; b++) { const o = (f * B + b) * 7, l = Math.hypot(d[o], d[o + 1], d[o + 2], d[o + 3]) || 1; tx.set([d[o] / l, d[o + 1] / l, d[o + 2] / l, d[o + 3] / l, d[o + 4] * S, d[o + 5] * S, d[o + 6] * S, 1], (f * B + b) * 8); } V.rest.forEach((c, b) => tx.set(c.map(v => v / 1000), (F * B + b) * 8));
  const tB = new THREE.DataTexture(tx, B * 2, F + 1, THREE.RGBAFormat, THREE.FloatType); tB.needsUpdate = true; const o = { V, U, parts, tB }; opened.set(key, o); return o; }

// Locks of fur grown on the skin: dark at the root, pale and frayed at the tip, thin where the coat is worn.
function coat(o, p, V, L) { const { n: count, w: wide = .16, lay = .9, lift = .42, droop = .25 } = V.fur, U = o.U, E = p.E, r = seeded(91), P = p.pos, T = p.tri, area = []; let sum = 0; for (let t = 0; t < T.length; t += 3) { const [a, b, c] = [T[t], T[t + 1], T[t + 2]], f = (p.fur[a] + p.fur[b] + p.fur[c]) / 3; if (!f || V.fur.as === undefined && V.looks[p.kw[t / 3] & 127].s[3] !== 1) { area.push(sum); continue; } const u = [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k]), v = [0, 1, 2].map(k => P[c * 3 + k] - P[a * 3 + k]); sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / Math.max(4, f); area.push(sum); }
  const out = [], find = x => { let a = 0, b = area.length - 1; while (a < b) { const m = a + b >> 1; if (area[m] < x) a = m + 1; else b = m; } return a; }; if (!sum) return out;
  const Q = new THREE.Vector3(), N = new THREE.Vector3(), D = new THREE.Vector3(), S = new THREE.Vector3(), M = new THREE.Vector3(), tip = new THREE.Vector3();
  for (let i = 0; i < count; i++) { const t = find(r() * sum), v = [0, 1, 2].map(k => E.ix[t * 3 + k]); let a = r(), b = r(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const w = [1 - a - b, a, b]; Q.set(0, 0, 0); N.set(0, 0, 0); let len = 0; v.forEach((e, k) => { const q = E.from[e]; for (let c = 0; c < 3; c++) { Q.setComponent(c, Q.getComponent(c) + P[q * 3 + c] * U * w[k]); N.setComponent(c, N.getComponent(c) + E.nor[e * 3 + c] * w[k]); } len += p.fur[q] * V.furstep * w[k]; }); N.normalize(); len *= .75 + .95 * r();
    D.set(-lay, -droop, 0).addScaledVector(N, N.x * lay + N.y * droop); D.x += (r() - .5) * .5; D.y += (r() - .5) * .3; D.z += (r() - .5) * .5; D.addScaledVector(N, lift * (.5 + r())).normalize(); S.crossVectors(D, N).normalize(); const h = len * wide * (.7 + .6 * r()), m = v[w.indexOf(Math.max(...w))]; Q.addScaledVector(N, -len * .06); M.copy(Q).addScaledVector(D, len * .5); tip.copy(Q).addScaledVector(D, len); tip.addScaledVector(N, -len * .16); tip.y -= len * droop * .4;
    out.push({ v: m, tone: .8 + .4 * r(), N: [N.x + D.x * .15, N.y + .25, N.z], pts: [[Q, 1, .30], [Q, -1, .30], [M, .8, .72], [M, -.8, .72], [tip, 0, 1]].map(([c, s, k]) => [c.x + S.x * h * s, c.y + S.y * h * s, c.z + S.z * h * s, k]) }); }
  return out; }

const built = new Map();
/** One creature in one side's colours with what the lab has done to it, shaped like the models batch.js makes. */
export function being(key, scale, S, v = '') { const o = open(key), { V, parts, U, tB } = o, on = Object.fromEntries(v.split('+').filter(Boolean).map(t => [t, 1])), want = parts.filter(p => !p.tag || p.tag === 1 && (on.hides || on.plates) || p.tag === 2 && on.collar), id = key + S.id + v; if (built.has(id)) return built.get(id);
  const looks = V.looks.map(l => { let q = l.as ? S[l.as === 'team' ? 'paint' : l.as] : l, s = q.s; if (l.sharp && on.claws) return HOTEDGE; if ((l.venom || l.as === 'tank') && on.venom || s[2] > 1 && on.claws) q = warm(q); return q; });
  const locks = want.map(p => p.fur && V.fur ? coat(o, p, V, looks) : []), n = want.reduce((s, p, i) => s + p.E.from.length + locks[i].length * 5, 0), pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), aA = new Uint8Array(n * 4), aB = new Uint8Array(n * 4), aS = new Uint8Array(n * 4), aJ = new Uint8Array(n * 4), aV = new Uint8Array(n * 4), aU = new Uint8Array(n * 4), ix = [[], [], []]; let at = 0; const sq = x => byte(Math.sqrt(Math.max(0, x)) * 255);
  want.forEach((p, w) => { const E = p.E, o0 = at; E.from.forEach((q, i) => { const j = at++, L = E.near[i], k = E.mat[i], l = looks[k & 127], c = [0, 0, 0, 0, 0, 0]; if (SOFT(l.s)) { for (const m of L) for (let e = 0; e < 3; e++) { c[e] += looks[m].a[e] / L.length; c[e + 3] += looks[m].b[e] / L.length; } } else for (let e = 0; e < 3; e++) { c[e] = l.a[e]; c[e + 3] = l.b[e]; }
      for (let e = 0; e < 3; e++) { pos[j * 3 + e] = p.pos[q * 3 + e] * U; nor[j * 4 + e] = E.nor[i * 3 + e]; aA[j * 4 + e] = sq(c[e]); aB[j * 4 + e] = sq(c[e + 3]); } aA[j * 4 + 3] = l.s[2] > .2 ? 255 : p.ao[q]; aB[j * 4 + 3] = byte(l.s[0] * (l.s[3] === 4 ? 85 : 255)); aS.set([byte(l.s[1] * 255), byte(l.s[2] * 127), byte(l.s[3] * 255 / 8), k & 128 || l.cloth ? 255 : 0], j * 4); for (let e = 0; e < 4; e++) { aJ[j * 4 + e] = p.J[e * p.n + q]; aV[j * 4 + e] = p.W[e * p.n + q]; } aU[j * 4] = p.mus ? p.mus[q] : 0; });
    p.ix.forEach((l, d) => { for (const i of l) ix[d].push(o0 + i); });
    locks[w].forEach((k, i) => { const a = o0 + k.v, b = at, l = looks[V.fur.as], paint = l && [...l.a, ...l.b].map(sq); for (const [x, y, z, ao] of k.pts) { const j = at++; pos.set([x, y, z], j * 3); const l = 127 / Math.hypot(...k.N); nor.set(k.N.map(e => e * l), j * 4); for (let e = 0; e < 4; e++) { aA[j * 4 + e] = byte((paint ? paint[e] : aA[a * 4 + e]) * k.tone); aB[j * 4 + e] = byte((paint && e < 3 ? paint[e + 3] : aB[a * 4 + e]) * k.tone); aS[j * 4 + e] = paint ? 0 : aS[a * 4 + e]; aJ[j * 4 + e] = aJ[a * 4 + e]; aV[j * 4 + e] = aV[a * 4 + e]; } aA[j * 4 + 3] = byte(ao * 255); }
      const t = [b, b + 2, b + 1, b + 1, b + 2, b + 3, b + 2, b + 4, b + 3]; ix[0].push(...t); if (i % 5 < 2) ix[1].push(b, b + 4, b + 1); if (i % 5 === 0) ix[2].push(b, b + 4, b + 1); }); });
  const A = (a, k, norm = true) => new THREE.BufferAttribute(a, k, norm), at4 = { position: A(pos, 3, false), normal: A(nor, 4), aA: A(aA, 4), aB: A(aB, 4), aS: A(aS, 4), aJ: A(aJ, 4, false), aV: A(aV, 4), aU: A(aU, 4) }, I = n < 65536 ? Uint16Array : Uint32Array;
  const [g, mid, low] = ix.map(l => { const q = new THREE.BufferGeometry(); for (const k in at4) q.setAttribute(k, at4[k]); q.setIndex(new THREE.BufferAttribute(new I(l), 1)); return q; });
  const m = { kind: 'posed', scale, rest: [new THREE.Matrix4()], mode: 'vat', vat: { tB: { value: tB }, uMu: { value: on.muscle ? V.muscle || 0 : 0 }, uRow: { value: V.frames } }, code: CODE, parts: [{ node: 0, mat, g, mid, low, shade: low, shared: true }], walk: V.walk, hit: V.hit }; if (!v) built.set(id, m); return m; }
