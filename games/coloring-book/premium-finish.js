/* Original deterministic art materials and nonmusical tactile sound effects.
 * Load as a classic script after studio.js and before app.js.
 * No network, no image/audio uploads, no external packages.
 */
(() => {
 'use strict';
 const S=192;
 const names={paper:'Fine paper', pencil:'Colored pencil', oil:'Oil pastel'};
 const descriptions={art:'Original artwork shading',marker:'Velvety felt-tip pigment',wash:'Translucent watercolor granulation',dry:'Dry bristle texture',paper:'Soft cotton paper tooth',pencil:'Fine colored-pencil grain',oil:'Warm, impasto-like pastel ridges'};
 const specs={marker:110,wash:100,dry:92,paper:88,pencil:80,oil:102};
 const textureKeys=Object.keys(specs);
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const finiteHex=value=>typeof value==='string'&&/^#[\da-f]{6}$/i.test(value);
 const frac=value=>value-Math.floor(value);
 const TAU=Math.PI*2;
 const scalar=(x,y,seed)=>{
  let v=Math.imul((x|0)^seed,1597334677)^Math.imul((y|0)+seed,3812015801);
  v=Math.imul(v^(v>>>16),0x45d9f3b);v=Math.imul(v^(v>>>16),0x45d9f3b);
  return ((v^(v>>>16))>>>0)/4294967295;
 };
 const smooth=t=>t*t*(3-2*t);
 // Periodic value-noise grids are generated once, not rehashed per pixel.
 function grid(gx,gy,seed){
  const values=new Float32Array(gx*gy);
  for(let y=0;y<gy;y++)for(let x=0;x<gx;x++)values[y*gx+x]=scalar(x,y,seed);
  return {gx,gy,values};
 }
 function noise(u,v,g){
  const x=frac(u)*g.gx,y=frac(v)*g.gy,ix=Math.floor(x),iy=Math.floor(y);
  const x1=(ix+1)%g.gx,y1=(iy+1)%g.gy,values=g.values;
  const a=values[iy*g.gx+ix],b=values[iy*g.gx+x1],c=values[y1*g.gx+ix],d=values[y1*g.gx+x1];
  const tx=smooth(frac(x)),ty=smooth(frac(y));
  return (a+(b-a)*tx)*(1-ty)+(c+(d-c)*tx)*ty;
 }
 function makeTextureRGBA(finish,size=S){
  if(!textureKeys.includes(finish))throw new TypeError('Unknown paint material');
  if(!Number.isInteger(size)||size<32||size>256)throw new RangeError('Texture size must be 32–256');
  const bytes=new Uint8ClampedArray(size*size*4);
  const seed=9231+textureKeys.indexOf(finish)*1853;
  const low=grid(5,5,seed),mid=grid(17,17,seed+37),diag=grid(11,11,seed+7);
  const granules=grid(31,31,seed+13),lead=grid(52,4,seed+71),cross=grid(37,6,seed+53);
  const bristles=grid(9,46,seed+83),breaks=grid(8,7,seed+29);
  const impasto=grid(7,21,seed+61);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const u=x/size,v=y/size;
   const fine=scalar(x,y,seed), coarse=noise(u,v,low), medium=noise(u,v,mid);
   const cloud=coarse*.62+medium*.38;
   // Light values reveal paper; dark values deepen pigment. Transparent RGBA
   // preserves even custom colors without color-specific per-region bitmaps.
   let tone=0;
   switch(finish){
    case 'marker':tone=(cloud-.5)*24+(fine-.5)*8;break;
    case 'paper':tone=(fine-.50)*44+(medium-.5)*14+(noise(u+v,v,diag)-.5)*15;break;
    case 'pencil':{
     const tooth=Math.pow(fine,3)*48;
     const strokes=(noise(u+v,v,lead)-.5)*35+(noise(u-v,u,cross)-.5)*13;
     tone=tooth+strokes-6;break;
    }
    case 'wash':{
     tone=(cloud-.5)*88+(fine-.5)*14+(noise(u,v,granules)-.5)*15;
     if(cloud>.64)tone+=(cloud-.64)*35;break;
    }
    case 'dry':{
     // Streaks vary in thickness, length and pigment pooling; no periodic sine lines.
     const ridge=noise(u,v,bristles), gaps=noise(u,v,breaks);
     tone=Math.pow(ridge,3)*86*(.5+gaps)+(fine-.5)*22+cloud*13-19;break;
    }
    case 'oil':{
     const stripe=noise(u,v+u+(.25*Math.sin(TAU*(u-v))),impasto);
     const adjacent=noise(u,v+u+(.25*Math.sin(TAU*(u-v)))+.025,impasto);
     const relief=(stripe-adjacent)*55;
     tone=(stripe-.5)*56+relief+(cloud-.5)*34+(fine-.5)*17;break;
    }
   }
   const i=(y*size+x)*4;
   if(tone>=0){bytes[i]=255;bytes[i+1]=250;bytes[i+2]=238;}
   else{bytes[i]=60;bytes[i+1]=43;bytes[i+2]=35;}
   bytes[i+3]=Math.round(clamp(Math.abs(tone),0,82));
  }
  return bytes;
 }
 const materialTiles=new Map();
 function tileFor(finish){
  if(!textureKeys.includes(finish))return null;
  if(materialTiles.has(finish))return materialTiles.get(finish);
  const c=document.createElement('canvas');c.width=S;c.height=S;
  const ctx=c.getContext('2d');if(!ctx)return null;
  const data=ctx.createImageData(S,S);data.data.set(makeTextureRGBA(finish));ctx.putImageData(data,0,0);
  const uri=c.toDataURL('image/png');materialTiles.set(finish,uri);return uri;
 }
 // Global compatibility adapters: no geometry, page IDs, saved region positions, or
 // original art textures are altered. Existing finish IDs remain legal.
 const legacyTile=textureTile;
 const legacyInstall=installFinish;
 const legacyChoose=chooseFinish;
 Object.assign(finishes,names);
 textureTile=function(finish){return tileFor(finish)||legacyTile(finish)};
 const materialStates=new WeakMap();
 function addPattern(state,key,hex){
  if(state.patterns.has(key))return state.patterns.get(key);
  if(!finiteHex(hex)||state.patterns.size>=1024)return null;
  const id=state.id+'-'+key;
  const pattern=svgNode('pattern',{id,patternUnits:'userSpaceOnUse',width:state.span,height:state.span});
  pattern.append(svgNode('rect',{width:state.span,height:state.span,fill:hex}),svgNode('use',{href:'#'+state.id}));
  state.defs.append(pattern);state.patterns.set(key,id);return id;
 }
 installFinish=function(svg,page){
  const finish=paintFinish(page), tile=tileFor(finish);
  if(!tile){legacyInstall(svg,page);return;}
  const id='brush-'+ ++paintTextureSerial, span=specs[finish];
  svg.dataset.brush=id;
  const defs=svgNode('defs',{});
  defs.append(svgNode('image',{id,href:tile,width:span,height:span}));
  const state={id,defs,span,patterns:new Map()};
  for(const number of new Set(page.shapes.map(shape=>shape.n)))addPattern(state,String(number),paintColor(page,number));
  svg.append(defs);materialStates.set(svg,state);
 };
 // Free-color artwork mode shows the actual user color rather than replacing it
 // with the original precolored reference image. Textured finishes still use SVG patterns.
 function freePaint(page,hex,svg){
  const normalized=finiteHex(hex)?hex.toLowerCase():'#ffffff';
  let state=materialStates.get(svg);
  if(!state&&textureKeys.includes(paintFinish(page))){
   installFinish(svg,page);state=materialStates.get(svg);
  }
  if(!state)return normalized;
  const id=addPattern(state,'custom-'+normalized.slice(1),normalized);
  return id?'url(#'+id+') '+normalized:normalized;
 }
 // Real previews use the current paint color and the same deterministic PNG as
 // the canvas/finished image, without downloading additional sample assets.
 chooseFinish=function(){
  const container=$('finish-options');
  if(!container||!current)return legacyChoose();
  container.replaceChildren();
  const order=['art','marker','paper','pencil','wash','dry','oil'];
  for(const finish of order){
   if(finish==='art'&&!current.paintTexture&&!current.paintTextureUrl)continue;
   const button=document.createElement('button');button.type='button';button.className='premium-material';
   button.setAttribute('aria-pressed',String(paintFinish(current)===finish));
   const sample=document.createElement('span');sample.className='finish-sample';
   sample.style.backgroundColor=paintColor(current,selected);
   const tile=tileFor(finish);
   if(tile)sample.style.backgroundImage='url('+tile+')';
   const name=document.createElement('span');name.className='premium-material-name';name.textContent=finishes[finish];
   const detail=document.createElement('small');detail.textContent=descriptions[finish];
   button.append(sample,name,detail);button.onclick=()=>changeFinish(finish);container.append(button);
  }
  openStudioTools('finish-pane','Paint material');
 };
 // Original, short, nonmusical filtered-noise brush sounds. No oscillators,
 // melodies, recorded samples, external models, or autoplay.
 let soundContext=null,soundBuffer=null,soundLast=0;
 const activeSources=new Set();
 function brushEnabled(){return studioSettings.brushSounds===true}
 function brushVolume(){const value=Number(studioSettings.brushVolume);return Number.isFinite(value)?clamp(value,0,100):38}
 function audioContext(){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return null;
  try{
   if(!soundContext||soundContext.state==='closed'){
    soundContext=new AC();
    const count=Math.ceil(soundContext.sampleRate*.23);
    soundBuffer=soundContext.createBuffer(1,count,soundContext.sampleRate);
    const channel=soundBuffer.getChannelData(0);let seed=372617;
    for(let i=0;i<count;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;channel[i]=(seed/4294967295)*2-1;}
   }
   return soundContext;
  }catch{return null}
 }
 function resumeSound(){
  if(!brushEnabled())return null;
  const context=audioContext();if(!context)return null;
  if(context.state!=='running')context.resume().catch(()=>{});
  return context;
 }
 function silence(){
  for(const source of activeSources){try{source.stop();}catch{}}
  activeSources.clear();
 }
 function paintSound(finish='marker'){
  if(!brushEnabled()||document.hidden||brushVolume()<=0||activeSources.size>=2)return false;
  const now=performance.now();if(now-soundLast<62)return false;
  const context=resumeSound();if(!context||context.state!=='running'||!soundBuffer)return false;
  soundLast=now;
  try{
   const t=context.currentTime;
   const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
   source.buffer=soundBuffer;
   const profiles={art:[620,.14],paper:[880,.13],pencil:[1800,.105],dry:[1150,.16],wash:[420,.18],oil:[480,.15],marker:[800,.125]};
   const [frequency,duration]=profiles[finish]||profiles.marker;
   filter.type='bandpass';filter.frequency.setValueAtTime(frequency,t);filter.Q.setValueAtTime(.42,t);
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.062*brushVolume()/100,t+.014);
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration-.009);gain.gain.linearRampToValueAtTime(0,t+duration);
   source.connect(filter);filter.connect(gain);gain.connect(context.destination);
   activeSources.add(source);
   source.onended=()=>{activeSources.delete(source);try{source.disconnect();filter.disconnect();gain.disconnect()}catch{}};
   source.start(t,0,duration);return true;
  }catch{return false}
 }
 const reduced=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const animationNodes=new WeakMap();
 function animateFill(region){
  if(!region||reduced()||!region.isConnected)return;
  // The fill is already authoritative before this brief opacity settle. No
  // masks, hit areas, geometry, or SVG export content is changed.
  try{animationNodes.get(region)?.cancel();if(typeof region.animate==='function'){
    const animation=region.animate([{opacity:.60},{opacity:1}],{duration:185,easing:'cubic-bezier(.16,1,.3,1)'});
    animationNodes.set(region,animation);animation.onfinish=()=>animationNodes.delete(region);
   }else{region.classList.remove('premium-just-painted');void region.getBoundingClientRect();
    region.classList.add('premium-just-painted');setTimeout(()=>region.classList.remove('premium-just-painted'),230);}
  }catch{}
 }
 let finishTimer=0;
 function celebrate(){
  if(reduced())return;
  const frame=document.querySelector('.canvas-frame');if(!frame)return;
  clearTimeout(finishTimer);frame.classList.remove('premium-complete-glow');void frame.getBoundingClientRect();frame.classList.add('premium-complete-glow');
  finishTimer=setTimeout(()=>frame.classList.remove('premium-complete-glow'),720);
 }
 function feedback({regions=[],finish='marker',complete=false}={}){
  for(const region of Array.from(regions).slice(0,8))animateFill(region);
  paintSound(finish);if(complete)celebrate();
 }
 function setup(){
  if(!document.getElementById('settings-pane')||document.getElementById('premium-brush-sound'))return;
  if(typeof requestIdleCallback==='function'){
   const pending=[...textureKeys];const warm=()=>requestIdleCallback(deadline=>{
    if(!document.hidden&&deadline.timeRemaining()>7)tileFor(pending.shift());
    if(pending.length&&!document.hidden)warm();
   });warm();
  }
  const field=document.createElement('fieldset');field.className='premium-sound-settings';
  const legend=document.createElement('legend');legend.textContent='Quiet studio';
  const label=document.createElement('label');label.className='tool-setting';label.textContent='Gentle brush sounds';
  const input=document.createElement('input');input.type='checkbox';input.id='premium-brush-sound';input.checked=brushEnabled();label.append(input);
  const vlabel=document.createElement('label');vlabel.className='tool-setting premium-volume';vlabel.textContent='Brush volume';
  const volume=document.createElement('input');volume.id='premium-brush-volume';volume.type='range';volume.min='0';volume.max='100';volume.value=String(brushVolume());volume.disabled=!input.checked;vlabel.append(volume);
  const note=document.createElement('p');note.className='premium-sound-note';note.textContent='Soft, optional paper and brush effects. No music or ads.';
  input.addEventListener('change',()=>{studioSettings.brushSounds=input.checked;rememberStudio();volume.disabled=!input.checked;if(!input.checked){silence();return;}
   const context=resumeSound();if(context)context.resume().catch(()=>{});});
  volume.addEventListener('input',()=>{studioSettings.brushVolume=Number(volume.value);rememberStudio();if(!brushVolume())silence();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){silence();if(soundContext?.state==='running')soundContext.suspend().catch(()=>{})}});
  field.append(legend,label,vlabel,note);
  const pane=document.getElementById('settings-pane'), danger=document.getElementById('reset');
  if(danger?.parentElement===pane)pane.insertBefore(field,danger);else pane.append(field);
 }
 window.ColoringPremium=Object.freeze({setup,feedback,animateFill,paintSound,celebrate,freePaint,makeTextureRGBA,materials:Object.freeze({...descriptions})});
})();
