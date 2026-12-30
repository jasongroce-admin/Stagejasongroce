// One switch for each graphics technique, so any of them can be turned off or taken back alone.
// 1 is on, 0 is off. To compare without editing, open the game with ?off=clouds,mist in the address.
// What each one does, where it lives and why some were left out is written in GRAPHICS-LOG.md.
import * as THREE from 'three';
export const GFX={fire:1,fringe:1,clouds:1,cloudShade:1,soft:1,ao:1,mist:1,mirror:1,glow:1,ambient:1,ground:1,crowns:1,blur:1,grade:1,walls:1,rocks:1,trees:1,veil:1,cones:1,thrift:1,plain:1, // plain: broken walls, rubble and soldiers cast shadows from simple copies
   // thrift: skip light and sky that cannot be seen
   // cones: pines cast their shadow from a plain shape
   // leaves and needles: outlines first, so only the front ones are lit
  herd:1,far:1,fields:1,lean:1,men:1,steel:1,gables:1,copse:1,sheets:1,tufts:1,still:1,shutters:1,
  sway:1}; // sway: leaves, grass, flags and antennas swing on springs, and blasts shove them
for(const k of(new URLSearchParams(location.search).get('off')||'').split(','))if(k==='all')for(const q in GFX)GFX[q]=0;else if(k in GFX)GFX[k]=0;
const COARSE=matchMedia('(pointer:coarse)').matches;
// Where the sun is as the camera sees it, and how strong its light and the sky's light are. Shared by everything that glows.
export const LIGHT={uSv:{value:new THREE.Vector3(0,1,0)},uSk:{value:new THREE.Color()},uAm:{value:new THREE.Color()}};
export function setLight(s){LIGHT.uSk.value.set(s.sun).multiplyScalar(s.power*.12);LIGHT.uAm.value.set(s.zen).lerp(new THREE.Color(s.hor),.5).multiplyScalar(s.amb*.8);}
// Skip sums that always come to nothing: the shadow of a side that faces away from the sun, and flashes that are out or far off.
if(GFX.thrift){const c=THREE.ShaderChunk,k='lights_fragment_begin',s=c[k],P=s.indexOf('getPointLightInfo('),S=s.indexOf('getSpotLightInfo(');
  const cut=s.slice(0,P)+s.slice(P,S).replace('RE_Direct( directLight','if(directLight.visible)RE_Direct( directLight')+s.slice(S).replace('( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap','( directLight.visible && receiveShadow && dot(geometryNormal,directLight.direction)>0. ) ? getShadow( directionalShadowMap');
  if(P>0&&S>P)c[k]=cut;}
// Shadows that are crisp where a thing touches the ground and softer the further they fall. First a few looks to see how
// far away the thing casting the shadow is, then a disc of samples as wide as that distance asks for.
if(GFX.soft&&!COARSE){
  const c=THREE.ShaderChunk,k='shadowmap_pars_fragment',s=c[k],a=s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),b=s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',a);
  if(a>0&&b>a)c[k]=s.slice(0,a)+`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
    vec2 tx=vec2(1.)/shadowMapSize;float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;
    float hit=0.,sum=0.;for(int i=0;i<5;i++){float r=sqrt((float(i)+.5)/5.)*7.,t=float(i)*2.39996+ig;float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*tx));if(d<shadowCoord.z-.0004){hit+=1.;sum+=d;}}
    if(hit>4.5)shadow=0.;else if(hit>.5){float gap=(shadowCoord.z-sum/hit)*320.,w=clamp(.9+gap*.42,.9,7.);shadow=0.;
      for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.)*w,t=float(i)*2.39996+ig;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*tx,shadowCoord.z);}shadow/=12.;}
    `+s.slice(b);
}
