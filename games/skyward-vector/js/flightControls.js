// Skyward Vector flight response and speed selection.
// Presentation/control tuning only: independent of game objectives and action rules.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function shapeAxis(value,deadzone=.07){
  const v=clamp(Number.isFinite(value)?value:0,-1,1),a=Math.abs(v);
  if(a<=deadzone)return 0;
  const u=(a-deadzone)/(1-deadzone);
  return Math.sign(v)*(.55*u+.45*u*u*u);
}
export function flightMode({precision=false,slow=false,boost=false,wheel=0}={}){
  if(boost)return {name:'BOOST',throttle:1,precision:false};
  if(precision||slow)return {name:'PRECISION',throttle:-1,precision:true};
  const throttle=clamp(wheel,-1,1);
  return {name:throttle>0?'FAST CRUISE':throttle<0?'SLOW CRUISE':'CRUISE',throttle,precision:false};
}
export function steer({source='mouse',x=0,y=0,inverted=false,ax=0,ay=0,precision=false,dt=0}){
  const analog=source!=='keys';
  let tx=analog?shapeAxis(x,source==='pad'?.02:.07):clamp(x,-1,1);
  let ty=(analog?shapeAxis(y,source==='pad'?.02:.07):clamp(y,-1,1))*(inverted?-1:1);
  if(precision){tx*=.66;ty*=.66;}
  const held=Math.abs(tx)+Math.abs(ty)>.001;
  const rate=held?(precision?5.8:source==='mouse'?8.5:source==='touch'?8:source==='pad'?7:5):8;
  const e=1-Math.exp(-rate*clamp(dt,0,.1));
  const nx=ax+(tx-ax)*e,ny=ay+(ty-ay)*e;
  return {ax:Math.abs(nx)<.0001?0:nx,ay:Math.abs(ny)<.0001?0:ny,tx,ty};
}
