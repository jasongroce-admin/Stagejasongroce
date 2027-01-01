// The shield over a Shield Generator or a Nautilus Dome: a thin skin of light that shows at its rim, lights up where it is hit,
// flickers when it runs low and bursts when it is spent. One draw for each dome.
import * as THREE from 'three';
const COLOR = { p: 0x58b8ff, e: 0xff7a38 }; let geo = null;
const skin = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color() }, uT: { value: 0 }, uA: { value: 0 }, uF: { value: 0 }, uD: { value: new THREE.Vector3(0, 1, 0) } },
  vertexShader: 'varying vec3 vP,vN,vE;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*position);vE=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform vec3 uC,uD;uniform float uT,uA,uF;varying vec3 vP,vN,vE;
    float cell(vec2 p){p*=vec2(1.,1.1547);vec2 a=mod(p,vec2(1.,2.))-vec2(.5,1.),b=mod(p+vec2(.5,1.),vec2(1.,2.))-vec2(.5,1.);vec2 g=dot(a,a)<dot(b,b)?a:b;g=abs(g);return .5-max(g.x,g.x*.5+g.y*.75);}
    void main(){float rim=pow(1.-abs(dot(normalize(vN),normalize(vE))),3.2),foot=smoothstep(.16,.0,vP.y);vec2 q=vec2(atan(vP.z,vP.x)*4.77,acos(clamp(vP.y,0.,1.))*7.5);
      float line=smoothstep(.055,.0,cell(q))*smoothstep(.98,.8,vP.y),wave=.5+.5*sin(vP.y*9.-uT*1.6),near=smoothstep(.1,1.,dot(normalize(vP),uD));
      float a=rim*.5+foot*.55+line*(.05+.07*wave)+.02;a+=uF*near*(line*1.1+.22);gl_FragColor=vec4(uC*(1.+uF*near*1.5),a*uA);}` });
export class Domes {
  constructor(scene) { this.scene = scene; this.on = new Map(); geo ||= new THREE.SphereGeometry(1, 48, 18, 0, 6.2832, 0, Math.PI / 2); }
  /** list: [{ e, x, y, z, r }], the domes in view. */
  draw(list, time) { const keep = new Set(); for (const { e, x, y, z, r } of list) { let m = this.on.get(e); if (!m) { m = new THREE.Mesh(geo, skin()); m.renderOrder = 15; m.frustumCulled = false; m.material.uniforms.uC.value.set(COLOR[e.side] || COLOR.p); this.scene.add(m); this.on.set(e, m); m.grow = 0; } keep.add(e);
      const full = e.charge / e.d.field.hp, up = e.charge > 0 ? 1 : 0, u = m.material.uniforms; m.grow += (up - m.grow) * 0.12; m.visible = m.grow > 0.02; const k = r * (0.6 + 0.4 * m.grow); m.position.set(x, y, z); m.scale.set(k, k * 0.82, k);
      u.uT.value = time + e.id; u.uF.value = Math.max(0, e.flash || 0) / 0.35; u.uA.value = m.grow * (0.45 + 0.55 * full) * (full < 0.25 && Math.sin(time * 23) > 0.3 ? 0.45 : 1); if (e.from != null) u.uD.value.set(Math.cos(e.from) * 0.8, 0.5, Math.sin(e.from) * 0.8).normalize(); }
    for (const [e, m] of this.on) if (!keep.has(e)) { this.scene.remove(m); m.material.dispose(); this.on.delete(e); } }
  clear() { this.draw([], 0); } }
