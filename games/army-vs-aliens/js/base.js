// The road bridge, made from the same part kit as the Tanks game.
import * as THREE from 'three';
import {box,cylY,tube,steel,weld,paint} from '../tbg/vehicles.js';
import {both} from '../tbg/fleet.js';
const conc=paint(0x8b8a82,0x77766e,.45,0x5a5142,.9),dark=paint(0x35383b,0x2b2d30,.4,0x453d31,.6),haz=paint(0xa87a1c,0x8c6414,.4,0x4a3b2c,.7);
class Bld{constructor(){this.g=new THREE.Group();this.m=new Map();}
  add(mat,...gs){const l=this.m.get(mat)||this.m.set(mat,[]).get(mat);l.push(...gs.flat(3));return this;}
  done(){for(const[mat,gs]of this.m){const g=weld(gs);const n=g.attributes.position.count;const hi=mat.userData.hi??0;g.setAttribute('aL',new THREE.BufferAttribute(new Float32Array(n).fill(hi),1));const o=new THREE.Mesh(g,mat);o.castShadow=!(mat.isMeshBasicMaterial);o.receiveShadow=true;this.g.add(o);}return this.g;}}

// Road bridge: a concrete deck on piers with steel rails. l: length, w: width.
export function deck(l, w, p) { const b = new Bld(); b.add(conc, box(l, 0.7, w, 0, -0.35), ...both(s => box(l, 0.55, 0.35, 0, 0.2, s * (w / 2 - 0.18)))); b.add(steel, ...both(s => [box(l - 1, 0.6, 0.3, 0, -0.95, s * w * 0.3), ...Array.from({ length: Math.round(l / 2.2) }, (_, i, n = Math.round(l / 2.2)) => cylY(0.05, 0.05, 0.75, -l / 2 + (i + 0.5) * l / n, 0.45, s * (w / 2 - 0.18), 6)), tube([[-l / 2 + 0.3, 1.15, s * (w / 2 - 0.18)], [0, 1.15, s * (w / 2 - 0.18)], [l / 2 - 0.3, 1.15, s * (w / 2 - 0.18)]], 0.055)])); const n = Math.max(1, Math.round(l / 8)); for (let i = 0; i < n; i++) { const x = -l / 2 + (i + 0.5) * l / n; b.add(conc, box(1.0, 6.5, w * 0.72, x, -4.4, 0), box(1.4, 0.5, w * 0.85, x, -1.2, 0)); } b.add(dark, ...Array.from({ length: 3 }, (_, i) => box(0.12, 0.02, w - 1, -l / 2 + (i + 0.5) * l / 3, 0.01))); b.add(haz, ...both(s => both(k => box(0.5, 0.75, 0.4, k * (l / 2 - 0.25), 0.4, s * (w / 2 - 0.18))))); return b.done(); }
