// Fewer, bigger shapes. A vehicle is built from dozens of small parts, and every part costs the computer one order to draw
// and another for its shadow. Here the parts that never move against each other are welded together, and each moving
// section casts its shadow from one plain copy.
import * as THREE from 'three';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {NOISE,BUMP} from './core.js';
import {GFX,LIGHT} from './gfx.js';
// Light thrown back up by the ground on to cloth, rubber and bare metal.
const lift=s=>{if(!GFX.steel)return;Object.assign(s.uniforms,LIGHT);s.vertexShader='varying float vWy;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvWy=normalize(mat3(modelMatrix)*normal).y;');s.fragmentShader='varying float vWy;uniform vec3 uSk,uAm;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*(uAm*.26+uSk*vec3(.5,.42,.3)*(.5-.5*vWy)*.7);');};
// Layer that only the shadow pass looks at.
export const SHADE=1;
const std=()=>new THREE.MeshStandardMaterial({vertexColors:true});
// Bare metal, rubber, glass and skin differ only in colour, roughness and shine, so those ride along with each corner.
const flat=std();flat.onBeforeCompile=s=>{s.vertexShader='attribute vec2 aRM;varying vec2 vRM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRM=aRM;');s.fragmentShader='varying vec2 vRM;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=vRM.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vRM.y;');lift(s);};
// Uniform cloth in any colour: the same weave as the single-colour kind in people.js.
const cloth=std();cloth.roughness=.97;cloth.onBeforeCompile=s=>{s.uniforms.uN={value:NOISE};s.vertexShader='attribute vec3 aC2;varying vec3 vO,vC2;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vC2=aC2;');
  s.fragmentShader='varying vec3 vO,vC2;uniform sampler2D uN;float cB;'+BUMP+'\n'+s.fragmentShader.replace('#include <color_fragment>','vec2 u=vec2(vO.x+vO.z,vO.y);vec4 f=texture2D(uN,u*vec2(1.6,1.3)),w=texture2D(uN,u*6.);cB=f.r*.016+f.b*.01+w.a*.002;diffuseColor.rgb=mix(vColor.rgb,vC2,smoothstep(.35,.65,f.g))*(.74+.36*f.r+.16*w.g);').replace('#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,cB,1.);');lift(s);};
// The same material for parts drawn many times over. Sharing one between both kinds makes the renderer set it up again
// for every single part.
const twin=new WeakMap();
export function many(m){let q=twin.get(m);if(!q){q=m.clone();q.onBeforeCompile=m.onBeforeCompile;q.customProgramCacheKey=()=>m.customProgramCacheKey()+'*';q.userData.one=1;twin.set(m,q);twin.set(q,q);}return q;}
const shade=new THREE.MeshBasicMaterial(),PLAIN=THREE.Material.prototype.onBeforeCompile;
const kindOf=m=>m.userData.c2!==undefined?cloth:m.type==='MeshStandardMaterial'&&m.onBeforeCompile===PLAIN&&!m.map&&!m.transparent&&!m.vertexColors&&m.side===THREE.FrontSide&&!m.emissive.getHex()?flat:m;
export {flat,cloth};
const fill=(n,k,v)=>{const a=new Float32Array(n*k);for(let i=0;i<n;i++)for(let j=0;j<k;j++)a[i*k+j]=v[j];return new THREE.BufferAttribute(a,k);};
// One part's shape with its place and its material's looks baked in.
function bake(o,mat){const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()),n=g.attributes.position.count,m=o.material;o.updateMatrix();if(!o.isInstancedMesh)g.applyMatrix4(o.matrix);if(mat===m)return g;const c=m.color;g.setAttribute('color',fill(n,3,[c.r,c.g,c.b]));if(mat===flat)g.setAttribute('aRM',fill(n,2,[m.roughness,m.metalness]));else{const d=new THREE.Color(m.userData.c2);g.setAttribute('aC2',fill(n,3,[d.r,d.g,d.b]));}return g;}
function weld(gs){const all=new Map();for(const g of gs)for(const k in g.attributes)all.set(k,g.attributes[k].itemSize);for(const g of gs)for(const[k,s]of all)if(!g.attributes[k])g.setAttribute(k,fill(g.attributes.position.count,s,k==='aE'?[9,9,9]:[0,0,0]));return mergeGeometries(gs);}
const only=g=>{const q=g.index?g.toNonIndexed():g.clone();for(const k in q.attributes)if(k!=='position')q.deleteAttribute(k);return q;};
const M4=new THREE.Matrix4();
export function slim(v){if(!v.g||!v.meshes)return v;
  // Parts the vehicle still handles by name stay as they are.
  const pin=new Set();for(const k in v)if(k!=='meshes'&&k!=='g')for(const q of Array.isArray(v[k])?v[k]:[v[k]])if(q?.isMesh)pin.add(q);
  // Wheels: metal, hub and tyre of one set turn together.
  if(v.wh){const by=new Map();for(const w of v.wh){const k=kindOf(w.im.material),L=by.get(w.list)||by.set(w.list,new Map()).get(w.list);(L.get(k)||L.set(k,[]).get(k)).push(w);}
    for(const L of by.values())for(const[k,ws]of L)if(ws.length>1&&ws.every(w=>w.im.count===ws[0].im.count&&w.zs===ws[0].zs&&w.r===ws[0].r)){const a=ws[0].im,im=new THREE.InstancedMesh(weld(ws.map(w=>bake(w.im,k))),many(k),a.count);im.instanceMatrix.copy(a.instanceMatrix);im.position.copy(a.position);im.rotation.copy(a.rotation);im.scale.copy(a.scale);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;a.parent.add(im);for(const w of ws)w.im.parent.remove(w.im);v.wh=v.wh.filter(w=>!ws.includes(w));v.wh.push({...ws[0],im});}}
  v.g.traverse(o=>{if(o.isInstancedMesh)o.material=many(o.material);});
  const spots=[];v.g.traverse(o=>{if(!o.isMesh&&o.children.some(c=>c.isMesh))spots.push(o);});
  for(const G of spots){const sets=new Map(),dark={0:[],1:[]};
    for(const o of[...G.children]){if(!o.isMesh||!o.castShadow||!o.visible||o.userData.shade)continue;const man=o.userData.man?1:0;
      if(!pin.has(o)||o.isInstancedMesh){o.updateMatrix();const q=only(o.geometry);
        if(o.isInstancedMesh){// Belts and wheels: simple blocks are enough for a shadow
          q.computeBoundingBox();const b=q.boundingBox,s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),r=o!==v.trk&&Math.abs(s.x-s.y)<.05,P=only(r?new THREE.CylinderGeometry(s.x/2,s.x/2,s.z,14).rotateX(Math.PI/2):new THREE.BoxGeometry(s.x*1.15,s.y,s.z)).translate(c.x,c.y,c.z);for(let i=0;i<o.count;i++){o.getMatrixAt(i,M4);dark[man].push(P.clone().applyMatrix4(M4).applyMatrix4(o.matrix));}}
        else dark[man].push(q.applyMatrix4(o.matrix));o.castShadow=false;}
      if(o.isInstancedMesh||pin.has(o)||o.children.length||!v.meshes.includes(o))continue;
      const k=kindOf(o.material),id=man+k.uuid;(sets.get(id)||sets.set(id,{k,man,L:[]}).get(id)).L.push(o);}
    for(const{k,man,L}of sets.values()){if(L.length<2&&k!==flat&&k!==cloth)continue;const m=new THREE.Mesh(weld(L.map(o=>bake(o,k))),k);m.receiveShadow=true;if(man)m.userData.man=1;G.add(m);v.meshes=v.meshes.filter(o=>!L.includes(o));v.meshes.push(m);for(const o of L)G.remove(o);}
    for(const man of[0,1])if(dark[man].length){const m=new THREE.Mesh(mergeGeometries(dark[man]),shade);m.castShadow=true;m.layers.set(SHADE);m.userData.shade=1;if(man)m.userData.man=1;G.add(m);v.meshes.push(m);}}
  return v;}
// Let the shadow pass, and nothing else, see the shadow copies.
export function shadeOnly(r){const s=r.shadowMap,f=s.render;s.render=(l,sc,cam)=>{cam.layers.enable(SHADE);f.call(s,l,sc,cam);cam.layers.disable(SHADE);};}
