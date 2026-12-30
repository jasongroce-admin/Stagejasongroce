// Whip antennas on springs. Each vehicle's antennas swing back when it speeds up, forward when it brakes, and shake when it
// fires, because the spring only sees how the foot of the antenna moves. All of them are drawn in one go.
import * as THREE from 'three';
import {Springs} from './softbody.js';
import {swaying} from './sway.js';
const MOST=48,P=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),seen=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
const bend=s=>{s.vertexShader='attribute vec2 iBend;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float u=clamp(position.y*.5,0.,1.);transformed.xz+=iBend*u*u;transformed.y-=dot(iBend,iBend)*.3*u*u*u;}');};
export class Whips{
  constructor(scene,mat){this.scene=scene;this.mat=mat.clone();this.mat.onBeforeCompile=bend;this.mat.customProgramCacheKey=()=>'whip';this.on=new Set();}
  build(g){const G=g.clone();this.at=new THREE.InstancedBufferAttribute(new Float32Array(MOST*2),2);G.setAttribute('iBend',this.at);const m=this.m=new THREE.InstancedMesh(G,this.mat,MOST);m.castShadow=true;m.frustumCulled=false;
    m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});m.customDepthMaterial.onBeforeCompile=bend;this.scene.add(m);}
  // Hand every antenna back to its vehicle, straight and still.
  rest(){for(const w of this.on)w.visible=true;this.on.clear();if(this.m)this.m.count=0;}
  update(dt,units){if(!swaying()){if(this.on.size)this.rest();return;}let n=0;const was=this.on,now=this.on=new Set();
    for(const u of units){const L=u.v?.whips;if(!L?.length||u.v.charred||!seen(u.v.g))continue;
      for(const w of L){if(n>=MOST||!seen(w.parent))continue;if(!this.m)this.build(w.geometry);w.updateWorldMatrix(true,false);const e=w.matrixWorld.elements,x=e[12]+e[4]*2,y=e[13]+e[5]*2,z=e[14]+e[6]*2;
        const q=w.userData.q??={s:new Springs({hz:1.55,zeta:.075,limit:.62,step:1/120}),x,z,vx:0,vz:0,hot:0};
        if(dt>0){const vx=(x-q.x)/dt,vz=(z-q.z)/dt,ax=vx-q.vx,az=vz-q.vz;if(q.hot++>1&&Math.hypot(ax,az)<9)q.s.poke([0,0,0],[-ax*.85,0,-az*.85]);q.x=x;q.z=z;q.vx=vx;q.vz=vz;q.s.advance(dt);}
        this.m.setMatrixAt(n,w.matrixWorld);w.matrixWorld.decompose(P,Q,S);P.set(q.s.out[0],0,q.s.out[2]).applyQuaternion(Q.invert());this.at.setXY(n++,P.x,P.z);now.add(w);w.visible=false;}}
    for(const w of was)if(!now.has(w))w.visible=true;if(this.m){this.m.count=n;this.m.instanceMatrix.needsUpdate=this.at.needsUpdate=true;}}
}
