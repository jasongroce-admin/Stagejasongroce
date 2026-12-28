// The land in the realistic look: noise at several sizes breaks up every colour, height pictures give it bumps, and wet
// ruts, dry grass, packed snow and stone each shine differently. Shell marks and track prints are painted in as you play.
import * as THREE from 'three';
import { NOISE, BUMP, clamp, smooth, ridge, noise2 } from '../../tbg/core.js';
import { detailTexture } from '../../tbg/detail.js';
import { SIZE, HALF } from '../world.js';

const NG = 256, MARKS = 1024, C = (h) => new THREE.Color(h);
export class Ground {
  constructor(w, scene, look, low) {
    this.w = w; const L = look.land, th = w.theme; this.data = new Uint8Array(MARKS * MARKS * 4);
    const t = this.marks = new THREE.DataTexture(this.data, MARKS, MARKS); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.dirty = new Map(); this.fresh = true; for (let i = 2; i < this.data.length; i += 4) this.data[i] = 128;
    const col = (h) => ({ value: C(h) });
    this.u = { uN: { value: NOISE }, uK: { value: detailTexture(low) }, uMk: { value: t }, uG1: col(L.g1), uG2: col(L.g2), uD1: col(L.d1), uD2: col(L.d2), uR1: col(L.r1), uR2: col(L.r2), uSand: this.w.seaSouth ? col(L.sand || 0xc2ae84) : { value: new THREE.Color(L.d1).lerp(new THREE.Color(L.r2), 0.5) }, uPatch: { value: L.patch }, uWet: { value: L.wet }, uSnow: { value: L.snow }, uDune: { value: L.dune || 0 }, uCity: { value: th.city ? 1 : 0 }, uFields: { value: th.fields ? 1 : 0 } };
    this.mat = this.material(); this.mesh = new THREE.Mesh(this.field(), this.mat); this.mesh.name = 'ground'; this.mesh.receiveShadow = this.mesh.castShadow = true; this.far = new THREE.Mesh(this.outside(look), this.mat); this.far.receiveShadow = true; scene.add(this.mesh, this.far);
  }
  // aA: distance to the road, worn earth round the bases, beach sand, how far crops may grow
  marksAt(x, z, h, out, o) { const w = this.w, rd = w.roadDist(x, z); let worn = 0; for (const b of [w.pBase, w.eBase]) worn = Math.max(worn, smooth(34, 12, Math.hypot(x - b.x, z - b.z))); for (const p of [...w.spots.ammo, ...w.spots.fuel]) worn = Math.max(worn, smooth(9, 3, Math.hypot(x - p.x, z - p.z)) * 0.9);
    const edge = w.seaSouth * z, sand = w.seaSouth ? smooth(62, 72, edge + (noise2(x * 0.08, z * 0.08, 4) - 0.5) * 9) : w.river ? smooth(1.1, 0.1, h) : 0;
    out[o] = Math.min(40, rd); out[o + 1] = worn; out[o + 2] = sand; out[o + 3] = h > 0.7 && w.theme.fields && !w.nearSpots(x, z, 0) ? 1 : 0; }
  field() { const w = this.w, n = NG + 1, P = new Float32Array(n * n * 3), N = new Float32Array(n * n * 3), A = new Float32Array(n * n * 4), ix = new Uint32Array(NG * NG * 6), d = SIZE / NG; let k = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i, x = i * d - HALF, z = j * d - HALF, h = w.h(x, z), sx = (w.h(x + 2, z) - w.h(x - 2, z)) / 4, sz = (w.h(x, z + 2) - w.h(x, z - 2)) / 4, l = 1 / Math.hypot(sx, 1, sz); P.set([x, h, z], q * 3); N.set([-sx * l, l, -sz * l], q * 3); this.marksAt(x, z, h, A, q * 4); if (i < NG && j < NG) { ix.set([q, q + n, q + 1, q + 1, q + n, q + n + 1], k); k += 6; } }
    return this.geo(P, N, A, ix); }
  geo(P, N, A, ix) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aA', new THREE.BufferAttribute(A, 4)); g.setIndex(new THREE.BufferAttribute(ix, 1)); if (!N) g.computeVertexNormals(); return g; }
  // Land past the edge of the map, so the view never ends in a line. It rises into hills away from the sea.
  outside(look) { const w = this.w, R = 26, S = 160, P = [], A = [], ix = [], hills = w.theme.mountain ? 70 : w.theme.desert ? 16 : 34;
    for (let r = 0; r <= R; r++) for (let s = 0; s < S; s++) { const a = s / S * 4, f = a % 1 * 2 - 1, e = Math.floor(a), D = HALF + Math.pow(r / R, 2) * 620 - (r ? 0 : 0.6), u = D, v = f * D, [x, z] = e === 0 ? [u, v] : e === 1 ? [-v, u] : e === 2 ? [-u, -v] : [v, -u];
      const cx = clamp(x, -HALF, HALF), cz = clamp(z, -HALF, HALF), out = Math.max(Math.abs(x), Math.abs(z)) - HALF, sea = w.seaSouth ? smooth(20, 90, z * w.seaSouth) : 0; let h = w.h(cx, cz); if (r) h = h + smooth(6, 260, out) * ridge(x * 0.006 + 3, z * 0.006, 4, 7) * hills * (1 - sea) - sea * 6; else h -= 0.3; P.push(x, h, z); A.push(40, 0, sea, 0);
      if (r < R) { const q = r * S + s, q2 = r * S + (s + 1) % S; ix.push(q, q2, q + S, q2, q2 + S, q + S); } }
    return this.geo(new Float32Array(P), null, new Float32Array(A), new Uint32Array(ix)); }
  material() { const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.u);
      s.vertexShader = 'attribute vec4 aA;varying vec4 vA;varying vec3 vWp,vWn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=aA;vWp=position;vWn=normal;');
      s.fragmentShader = `varying vec4 vA;varying vec3 vWp,vWn;uniform sampler2D uN,uK,uMk;uniform vec3 uG1,uG2,uD1,uD2,uR1,uR2,uSand;uniform float uPatch,uWet,uSnow,uDune,uCity,uFields;vec3 gB3;float gR;${BUMP}\n` + s.fragmentShader
        .replace('#include <map_fragment>', `
        vec3 gn=normalize(vWn);vec2 p=vWp.xz;float steep=1.-gn.y;
        vec4 a=texture2D(uN,p*.011),b=texture2D(uN,p*.067+.3),c=texture2D(uN,p*.31);
        vec2 kp=p*.27;vec4 h4=texture2D(uK,kp),m4=texture2D(uK,mat2(.8,.6,-.6,.8)*p*.077+.37);
        vec3 g=mix(uG1,uG2,(.12+.76*smoothstep(.25,.78,a.r*.45+b.r*.35+c.r*.2)))*(.5+.62*h4.r+.36*m4.r)*(.86+.24*c.g)*(.9+.2*b.a);
        float cr=smoothstep(.45,.7,a.b*.6+b.g*.4);
        vec3 d=mix(uD1,uD2,b.g*.6+c.r*.4)*(.42+.75*mix(h4.g,h4.a,cr)+.5*m4.g);d=mix(d,uR2*.85*h4.g,smoothstep(.72,.95,h4.g)*(1.-cr)*.6);
        vec3 r=mix(uR1,uR2,b.r*.6+c.g*.4)*(.45+.55*c.b+.45*h4.b);
        float bare=smoothstep(uPatch,uPatch+.12,a.g*.5+b.r*.5+(c.b-.5)*.12+(h4.g-h4.r)*.12);
        // Trodden ground round the camps, in patches
        bare=max(bare,smoothstep(.42,.72,vA.y*.8+(b.b-.5)*.5+(h4.g-h4.r)*.2));
        vec3 col=mix(g,d,bare);vec4 kw=mix(vec4(1.,0.,0.,0.),vec4(0.,1.-cr,0.,cr),bare);float kh=mix(.034,.05,bare),rough=.97,ex=0.;vec2 exd=vec2(0.);
        // Wind ripples in the sand
        if(uDune>0.){float w=p.x*2.6+p.y*.9+b.r*7.+a.r*9.,rp=sin(w);col*=.93+.09*rp;exd=vec2(2.6,.9)*cos(w)*.02*(1.-smoothstep(.3,.6,length(fwidth(p))*2.));}
        // Farm fields: crops in rows and ploughed earth, each block with a ragged grass edge
        if(uFields>0.&&vA.w>.01){vec2 fc=(p+300.)/vec2(26.,18.),fi=floor(fc),ff=fract(fc);float id=mod(fi.x*7.+fi.y*13.,5.),e=min(min(ff.x,1.-ff.x)*26.,min(ff.y,1.-ff.y)*18.)+(b.r-.5)*2.6,k=step(id,1.5)*smoothstep(.5,1.5,e)*smoothstep(.35,.65,vA.w+(b.g-.5)*.5+(c.r-.5)*.3);
          if(k>.0){float dirx=step(.5,mod(fi.x+fi.y,2.)),w=(dirx>.5?p.x:p.y)*8.4+b.r*.7,fw=smoothstep(2.4,1.,fwidth(w)),row=.5+.5*sin(w)*fw;vec3 crop=id<.5?mix(vec3(.36,.27,.1),vec3(.62,.49,.2),row*.7+h4.r*.5-.1)*(.8+.4*b.g):mix(uD1*.5,uD2*.7,row*.8+h4.g*.3)*(.6+.7*h4.g);
            col=mix(col,crop,k);kh=mix(kh,.07,k);exd+=(dirx>.5?vec2(1.,0.):vec2(0.,1.))*cos(w)*.2*fw*k*(id<.5?.5:1.);bare=max(bare,k*step(.5,id));}}
        float sl=smoothstep(.2,.42,steep+(b.r-.5)*.22+(c.r-.5)*.08);col=mix(col,r,sl);kw=mix(kw,vec4(0.,0.,1.,0.),sl);kh=mix(kh,.12,sl);
        // Sand of the beach, darker and shiny where the sea has just been
        float sa=smoothstep(.3,.7,vA.z+(b.g-.5)*.4);if(sa>0.){float wetS=smoothstep(.5,-.35,vWp.y+(b.r-.5)*.5);vec3 sc=uSand*(.72+.22*h4.g+.22*b.r+.1*c.a);sc*=mix(1.,.5,wetS);col=mix(col,sc,sa);kh=mix(kh,.022*(1.-wetS*.6),sa);kw=mix(kw,vec4(0.,.8,0.,.2),sa);rough=mix(rough,mix(.95,.32,wetS),sa);bare=max(bare,sa);}
        // City ground: worn stone setts between the ruins, half buried in dust
        float pv=uCity*smoothstep(.62,.36,a.b*.5+b.r*.5+(h4.g-.5)*.2)*(1.-sl);
        // The road: two worn ruts, stones along the edges, a scrubby strip in the middle
        float rs=vA.x+(b.r-.5)*1.3+(c.g-.5)*.4,rw=smoothstep(3.5,2.1,rs);if(uCity>.5)pv=max(pv,rw);else if(rw>.005){float ru=abs(vA.x)-1.2,rut=exp(-ru*ru*6.)*(.55+.6*b.g),mid=exp(-vA.x*vA.x*3.)*smoothstep(.35,.6,b.r);vec3 rc=mix(uD1,uD2,.5+.35*c.r)*(.66+.36*h4.g+.32*m4.g);rc=mix(rc,uR2*.8*(.4+h4.b),smoothstep(.75,.35,rw)*.5);rc*=1.-.36*rut;rc=mix(rc,g*.85,mid*.5);col=mix(col,rc,rw);kw=mix(kw,vec4(0.,.6,.4,0.),rw);kh=mix(kh,.045,rw);rough=mix(rough,.97-.22*rut,rw);bare=max(bare,rw);}
        if(pv>.01){vec2 sp=p*1.5;sp.x+=.5*mod(floor(sp.y),2.);vec2 sf=abs(fract(sp)-.5),si=floor(sp);float sh=fract(sin(dot(si,vec2(12.98,78.2)))*437.5),fw=clamp(length(fwidth(sp)),0.,1.),jt=smoothstep(.36+fw*.4,.48+fw*.4,max(sf.x,sf.y))*(1.-fw);vec3 st=vec3(.19,.183,.172)*(.72+.5*sh*(1.-fw*.7)+.35*b.g)*(1.-.5*jt);st=mix(st,d*.8,smoothstep(.55,.8,a.b*.5+c.g*.5)*.6);col=mix(col,st,pv);rough=mix(rough,.72,pv);kh*=1.-pv*.6;}
        // What the battle has done. Red: burnt, green: tracks, blue: how deep a shell dug (128 is level).
        vec2 mu=(p+${HALF}.)/${SIZE}.;vec4 mk=vec4(0.,0.,.502,0.);if(mu.x>0.&&mu.y>0.&&mu.x<1.&&mu.y<1.)mk=texture2D(uMk,mu);float dug=(.502-mk.b)*2.,burn=mk.r*(.7+.6*b.g),trk=mk.g;
        float sn=uSnow*smoothstep(.62,.3,steep+(c.r-.5)*.2);
        if(uSnow>0.){float cov=smoothstep(1.2-uSnow,1.44-uSnow,a.r*.38+b.r*.36+c.g*.16+h4.r*.1+.08-bare*.08)*sn/max(uSnow,.01);cov*=1.-rw*(.45+.4*b.g);cov*=1.-trk*.75;cov*=1.-smoothstep(.1,.35,abs(dug));cov*=1.-pv*.25;
          vec3 sc=vec3(.6,.645,.715)*(.72+.2*c.g+.16*m4.g+.2*b.r);col=mix(col,sc,cov);kh=mix(kh,.035,cov);rough=mix(rough,.62+.25*c.a,cov);exd*=1.-cov;}
        col=mix(col,mix(uD1,uD2,.35)*(.45+.5*h4.a),trk*.6*(1.-pv));kh=mix(kh,.03,trk*.5);rough=mix(rough,.7,trk*.6);
        float ed=smoothstep(.05,.3,abs(dug)+(h4.b-.5)*.14);col=mix(col,mix(uD1,uD2,.25)*(.35+.65*h4.b+.25*m4.g),ed);kw=mix(kw,vec4(0.,.35,.65,0.),ed);kh=mix(kh,.09,ed);
        col=mix(col,vec3(.02,.017,.014)*(.6+c.b),clamp(burn,0.,1.)*.85);
        // Rain water in the hollows
        float pud=uWet*2.*smoothstep(.62,.7,a.b*.45+b.r*.4+bare*.1+c.g*.12-h4.g*.05)*smoothstep(.05,.015,steep);pud=clamp(pud,0.,1.);col*=1.-.55*pud;kh*=1.-pud;rough=mix(rough,.55,uWet*smoothstep(.3,.7,1.-b.r));rough=mix(rough,.07,pud);
        diffuseColor.rgb=col;gR=rough;
        {vec2 dx=dFdx(p),dy=dFdy(p);float h0=dot(h4,kw);vec2 px=vec2(1./${MARKS}.);float mb=mk.b*3.4;
          vec3 gh=vec3(h0,dot(texture2D(uK,kp+dx*.27),kw),dot(texture2D(uK,kp+dy*.27),kw))*kh;
          gh.y+=(texture2D(uMk,mu+dx/${SIZE}.).b*3.4-mb)+dot(exd,dx);gh.z+=(texture2D(uMk,mu+dy/${SIZE}.).b*3.4-mb)+dot(exd,dy);gB3=gh;}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
        .replace('#include <normal_fragment_maps>', 'normal=bump3(-vViewPosition,normal,gB3,1.);'); };
    return m; }
  // ----- marks -----
  touch(j0, j1, i0, i1) { for (let j = Math.max(0, j0); j <= Math.min(MARKS - 1, j1); j++) { const d = this.dirty.get(j), a = Math.max(0, i0), b = Math.min(MARKS - 1, i1); if (d) { d[0] = Math.min(d[0], a); d[1] = Math.max(d[1], b); } else this.dirty.set(j, [a, b]); } }
  crater(x, z, R) { const k = MARKS / SIZE, cx = (x + HALF) * k, cz = (z + HALF) * k, r = R * k * 2.2, D = this.data; const j0 = Math.max(0, Math.floor(cz - r)), j1 = Math.min(MARKS - 1, Math.ceil(cz + r)), i0 = Math.max(0, Math.floor(cx - r)), i1 = Math.min(MARKS - 1, Math.ceil(cx + r));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const wob = 1 + (noise2(i * 0.12 + x, j * 0.12, 7) - 0.5) * 0.5, d = Math.hypot(i - cx, j - cz) / (R * k * wob); if (d > 2.2) continue; const q = (j * MARKS + i) * 4; D[q] = Math.min(235, D[q] + 210 * smooth(2.2, 0.2, d) * (0.5 + 0.5 * Math.random())); const want = 128 - 74 * smooth(1, 0.1, d) + 26 * smooth(0.75, 1.05, d) * smooth(1.6, 1.1, d); D[q + 2] = Math.abs(want - 128) > Math.abs(D[q + 2] - 128) ? want : D[q + 2]; D[q + 1] *= smooth(0.9, 1.5, d); }
    this.touch(j0, j1, i0, i1); }
  // One track link's worth of print at a point.
  print(x, z, k = 46, r = 0.2) { const s = MARKS / SIZE, i0 = Math.round((x + HALF) * s), j0 = Math.round((z + HALF) * s), n = r > 0.24 ? 1 : 0; for (let j = j0 - n; j <= j0 + n; j++) for (let i = i0 - n; i <= i0 + n; i++) { if (i < 0 || j < 0 || i >= MARKS || j >= MARKS) continue; const q = (j * MARKS + i) * 4 + 1; this.data[q] = Math.min(215, this.data[q] + k); } this.touch(j0 - n, j0 + n, i0 - n, i0 + n); }
  // Only the changed stretch of each row goes to the graphics card, a limited number of rows per frame.
  flush() { if (!this.dirty.size) return; const t = this.marks; if (this.fresh) { this.fresh = false; this.dirty.clear(); t.needsUpdate = true; return; } t.clearUpdateRanges(); let n = 0; for (const [j, [a, b]] of this.dirty) { if (b >= a) t.addUpdateRange((j * MARKS + a) * 4, (b - a + 1) * 4); this.dirty.delete(j); if (++n > 180) break; } t.needsUpdate = true; }
  dispose() { this.mesh.geometry.dispose(); this.far.geometry.dispose(); this.marks.dispose(); this.mat.dispose(); }
}
