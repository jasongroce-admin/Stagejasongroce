const studioKey = 'jg-coloring-studio-v1';
const finishes = {art: 'Artwork', marker: 'Marker', wash: 'Watercolor', dry: 'Dry Brush'};
const handGroups = {
 flower: [[5,6,7,8], [9,10,11,12]],
 'sun-pattern': [[1,3,5,7], [2,4,6,8]],
 mandala: [Array.from({length:12},(_,i)=>i+1),Array.from({length:8},(_,i)=>i+13)],
};
let studioSettings = {};
try { studioSettings = JSON.parse(localStorage.getItem(studioKey)) || {}; } catch {}
studioSettings.pages ||= {};
let moves = [], expanded = false, findCursor = -1, pickingColor = false;
const anchors = new Map();
const textureTiles = new Map();

function rememberStudio() {
 try { localStorage.setItem(studioKey, JSON.stringify(studioSettings)); return true; } catch { return false; }
}
function pageSettings(page) {
 return studioSettings.pages[page.id] ||= {};
}
function paintFinish(page) {
 return pageSettings(page).finish || (page.paintTexture || page.paintTextureUrl ? 'art' : 'marker');
}
function paintColor(page, number) {
 const saved = paintFinish(page)==='art'?null:pageSettings(page).colors?.[number];
 return /^#[0-9a-f]{6}$/i.test(saved) ? saved : page.palette[number - 1];
}
function svgNode(tag, attributes) {
 const el = document.createElementNS(NS, tag);
 for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
 return el;
}

// Transparent repeating grain is anchored in art coordinates and follows exports.
function textureTile(finish) {
 if (textureTiles.has(finish)) return textureTiles.get(finish);
 const tile = document.createElement('canvas');
 tile.width = tile.height = 192;
 const context = tile.getContext('2d');
 const pixels = context.createImageData(192, 192);
 let seed = 29311;
 for (let y=0; y<192; y++) for (let x=0; x<192; x++) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  const noise = seed / 4294967296;
  const wave = Math.sin(Math.PI * 2 * (x / 192 + y / 96));
  const grain = finish === 'dry'
   ? Math.max(0, Math.sin(Math.PI * 2 * (y / 6 + x / 192)) + noise - .8) * (90 + 45 * wave)
   : 38 + 25 * wave + 13 * Math.cos(Math.PI * 2 * (x / 96 - y / 192)) + 26 * noise;
  const offset = (y * 192 + x) * 4;
  pixels.data.set([255, 250, 237, Math.max(0, grain)], offset);
 }
 context.putImageData(pixels, 0, 0);
 const uri = tile.toDataURL();
 textureTiles.set(finish, uri);
 return uri;
}
function installFinish(svg, page) {
 const finish = paintFinish(page);
 if (finish !== 'dry' && finish !== 'wash') return;
 const id = 'brush-' + ++paintTextureSerial;
 svg.dataset.brush = id;
 const defs = svgNode('defs', {});
 defs.append(svgNode('image', {id, href:textureTile(finish), width:110, height:110}));
 for (const number of new Set(page.shapes.map(shape=>shape.n))) {
  const pattern = svgNode('pattern', {id:id+'-'+number, patternUnits:'userSpaceOnUse', width:110, height:110});
  pattern.append(svgNode('rect', {width:110,height:110,fill:paintColor(page,number)}),svgNode('use',{href:'#'+id}));
  defs.append(pattern);
 }
 svg.append(defs);
}
function regionPaint(page, number, svg) {
 if (svg.dataset.brush) return 'url(#'+svg.dataset.brush+'-'+number+') '+paintColor(page,number);
 return paintFill(page, number, svg.dataset.paintTexture);
}
function groupMove(index) {
 const groups = handGroups[current.id] || [];
 const group = $('paint-group').checked && groups.find(items=>items.includes(index));
 return (group || [index]).filter(i=>current.shapes[i].n===selected && !painted.includes(i));
}
function undoPaint() {
 if(studioMode==='free'){undoFree();return}
 const move = moves.pop();
 if (!move) return;
 painted = painted.filter(i=>!move.includes(i));
 selected=current.shapes[move[0]].n;pageSettings(current).selected=selected;rememberStudio();save();
 render();
 $('message').textContent = 'Last paint action undone.';
}
function resetPainting() {
 if(studioMode==='free'){pageSettings(current).freePaint={};pageSettings(current).freeOrder=[];freeMoves=[];rememberStudio();$('reset-dialog').close();render();return}
 viewGeneration++;
 let saved=true;
 try { localStorage.removeItem(storageKey(current.id)); } catch { saved=false; }
 painted=[];
 moves=[];
 hintIndex=findCursor=-1;
 expanded=pickingColor=false;
 zoom=1;
 $('reset-dialog').close();
 render();
 sizeCanvas();
 viewport.scrollTo(0,0);
 $('message').textContent=saved
  ? 'Painting cleared. Choose a color to begin.'
  : 'Painting cleared on this screen. The browser blocked clearing saved progress.';
}

// Analyze the visible faces in z-order, using unique, validated RGB IDs.
async function analyzeRegions(page, side=480) {
 const step = 400 / side;
 const map = svgNode('svg',{xmlns:NS,viewBox:'0 0 400 400',width:side,height:side});
 page.shapes.forEach((shape,i)=>{
  const n=i+1, low=n&255, high=n>>8;
  map.append(svgNode(shape.tag,{...shape.a,fill:'rgb('+low+' '+high+' '+((low*61+high*97)%251)+')'}));
 });
 const image = new Image();
 const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(map)],{type:'image/svg+xml'}));
 try { image.src=url; await image.decode(); } finally { URL.revokeObjectURL(url); }
 const canvas = document.createElement('canvas');
 canvas.width=canvas.height=side;
 const ctx=canvas.getContext('2d');
 ctx.drawImage(image,0,0);
 const rgba=ctx.getImageData(0,0,side,side).data;
 const ids=new Uint16Array(side*side);
 const distances=new Uint16Array(ids.length);
 distances.fill(side);
 for(let p=0;p<ids.length;p++){
  const j=p*4, lo=rgba[j], hi=rgba[j+1], id=lo+256*hi;
  if(rgba[j+3]===255 && id<=page.shapes.length && rgba[j+2]===(lo*61+hi*97)%251)ids[p]=id;
 }
 const targets=Array(page.shapes.length).fill(null);
 for(let p=0;p<ids.length;p++){
  if(!ids[p])continue;
  const x=p%side;
  distances[p]=Math.min(x>0&&ids[p-1]===ids[p]?distances[p-1]+1:1,
   p>=side&&ids[p-side]===ids[p]?distances[p-side]+1:1);
 }
 for(let p=ids.length-1;p>=0;p--){
  if(!ids[p])continue;
  const x=p%side, i=ids[p]-1;
  const distance=distances[p]=Math.min(distances[p],
   x<side-1&&ids[p+1]===ids[p]?distances[p+1]+1:1,
   p+side<ids.length&&ids[p+side]===ids[p]?distances[p+side]+1:1);
  if(!targets[i]||distance*step>targets[i].clearance)
   targets[i]={x:(x+.5)*step,y:(Math.floor(p/side)+.5)*step,clearance:distance*step};
 }
 if(side===480&&targets.some(target=>!target)){
  const larger=await analyzeRegions(page,960);
  return targets.map((target,i)=>target||larger[i]);
 }
 return targets;
}
function analyzePage(page) {
 if(!anchors.has(page.id)){
  const task=analyzeRegions(page).then(targets=>{
   anchors.set(page.id,targets);
   return targets;
  }).catch(error=>{anchors.delete(page.id);throw error});
  anchors.set(page.id,task);
 }
 return Promise.resolve(anchors.get(page.id));
}
function regionAnchor(page,index) {
 const best=anchors.get(page.id)?.[index];
 if(best)return best;
 const shape=page.shapes[index];
 const pair=labelPositions[page.id]?.[index];
 return {x:pair?.[0]??shape.x,y:pair?.[1]??shape.y,clearance:0};
}
function paintLabel(page,index) {
 const {x,y,clearance}=regionAnchor(page,index);
 const shape=page.shapes[index];
 const label=svgNode('text',{x,y,class:page.detail?'label detail-label':'label','data-region-label':index});
 if(shape.labelSize)label.style.fontSize='calc(var(--label-size,1) * '+shape.labelSize+'px)';
 if(page.detail&&clearance>0)label.style.fontSize='calc(var(--label-size,1) * '+Math.max(2,Math.min(7,clearance*1.12))+'px)';
 label.textContent=shape.n;
 return label;
}
function centerRegion(index) {
 const point=regionAnchor(current,index);
 const frame=viewport.getBoundingClientRect();
 const before=$('canvas').getBoundingClientRect();
 const base=before.width/zoom;
 const clearance=Math.max(point.clearance,1);
 zoom=Math.max(zoom,Math.min(12,Math.round(22*400/(clearance*base)*10)/10));
 sizeCanvas(false);
 const canvas=$('canvas').getBoundingClientRect();
 viewport.scrollLeft+=canvas.left+point.x/400*canvas.width-(frame.left+viewport.clientWidth/2);
 viewport.scrollTop+=canvas.top+point.y/400*canvas.height-(frame.top+viewport.clientHeight/2);
 lastCenter=viewportPoint();
 return point.clearance*canvas.width/400<22;
}
async function findNext() {
 if(studioMode==='free')return;
 const page=current;
 const color=selected, generation=++viewGeneration;
 try { await analyzePage(page); } catch {}
 if(generation!==viewGeneration || current!==page || selected!==color || $('studio').hidden)return;
 const order=page.shapes.map((s,i)=>s.n===selected&&!painted.includes(i)?i:-1).filter(i=>i>=0);
 if(!order.length){$('message').textContent='This color is complete. Choose another.';return}
 hintIndex=order.find(i=>i>findCursor)??order[0];
 findCursor=hintIndex;
 render();
 const tiny = centerRegion(hintIndex);
 expanded = expanded || tiny;
 drawCallouts();
 $('message').textContent='Color '+selected+' · '+order.length+' left';
}

function drawCallouts() {
 const layer=$('callout-layer');
 if(!layer)return;
 layer.replaceChildren();
 $('expand-view').setAttribute('aria-pressed',expanded);
 if(!expanded||!current||$('studio').hidden||studioMode==='free')return;
 const frame=viewport.getBoundingClientRect(), art=$('canvas').getBoundingClientRect();
 const width=viewport.clientWidth,height=viewport.clientHeight;
 const points=current.shapes.flatMap((shape,index)=>{
  if(shape.n!==selected||painted.includes(index))return [];
  const p=regionAnchor(current,index);
  return [{index,x:art.left-frame.left+p.x*art.width/400,y:art.top-frame.top+p.y*art.height/400}];
 });
 const visible=points.filter(p=>p.x>=0&&p.x<=width&&p.y>=0&&p.y<=height);
 if(!visible.length&&hintIndex>=0&&points.some(p=>p.index===hintIndex))
  visible.push(points.find(p=>p.index===hintIndex));
 if(!visible.length)return;
 visible.sort((a,b)=> (a.index===hintIndex?-1:b.index===hintIndex?1:0) ||
  Math.hypot(a.x-width/2,a.y-height/2)-Math.hypot(b.x-width/2,b.y-height/2));
 const count=Math.min(5,visible.length,Math.max(1,Math.floor(height/47)));
 const displayed=visible.slice(0,count).sort((a,b)=>a.y-b.y);
 const lines=svgNode('svg',{width,height,class:'callout-lines','aria-hidden':'true'});
 layer.append(lines);
 displayed.forEach((p,i)=>{
  const x=p.x<width/2?24:width-24;
  const y=Math.min(height-23,Math.max(23,height/2+(i-(count-1)/2)*47));
  lines.append(svgNode('line',{x1:x,y1:y,x2:Math.max(2,Math.min(width-2,p.x)),y2:Math.max(2,Math.min(height-2,p.y))}));
  const button=document.createElement('button');
  button.type='button';
  button.textContent=selected;
  button.className='region-callout';
  button.style.left=x+'px';button.style.top=y+'px';
  button.setAttribute('aria-label','Paint region '+(p.index+1)+', color '+selected);
  button.onclick=e=>{if(!(studioSettings.pencilOnly&&(e.pointerType||lastPointerType)==='touch'))fill(p.index)};
  layer.append(button);
 });
}

function refreshStudioControls() {
 $('finish-tool').textContent = finishes[paintFinish(current)];
 $('undo-paint').disabled = studioMode==='free'?!freeMoves.length:!moves.length;
 $('paint-group').disabled = studioMode==='free'||!handGroups[current.id];
 $('paint-group').parentElement.title=handGroups[current.id]?'Paint matching areas of this object together':'Groups have not been defined for this page';
 $('pick-color').setAttribute('aria-pressed',pickingColor);
}
function preparePage(page) {
 moves=[];
 expanded=false;
 findCursor=-1;
 pickingColor=false;
 studioSettings.resume=page.id;
 rememberStudio();
 refreshStudioControls();
 const generation=viewGeneration;
 analyzePage(page).then(()=>{
  if(current===page&&!$('studio').hidden&&generation===viewGeneration)render();
 }).catch(()=>{});
}
function refreshBookResume() {
 const page=pages.find(p=>p.id===studioSettings.resume);
 $('resume-page').hidden=!page;
 if(page)$('resume-page').textContent=(pageProgress(page)===page.shapes.length?'View artwork · ':'Continue Coloring · ')+page.title;
}
function changeFinish(finish) {
 pageSettings(current).finish=finish;
 rememberStudio();
 $('studio-tools').close();
 render();
 $('settings-tool').focus();
}
function chooseFinish() {
 const container=$('finish-options');
 container.replaceChildren();
 for(const [finish,label] of Object.entries(finishes)){
  if(finish==='art'&&!current.paintTexture&&!current.paintTextureUrl)continue;
  const button=document.createElement('button');
  button.type='button';
  button.textContent=label;
  button.setAttribute('aria-pressed',paintFinish(current)===finish);
  const sample=document.createElement('span');
  sample.className='finish-sample';
  sample.style.backgroundColor=paintColor(current,selected);
  if(finish==='wash'||finish==='dry')sample.style.backgroundImage='url('+textureTile(finish)+')';
  button.prepend(sample);
  button.onclick=()=>changeFinish(finish);
  container.append(button);
 }
 openStudioTools('finish-pane','Paint finish');
}
function editPalette() {
 const entries=$('palette-entries');
 entries.replaceChildren();
 for(const number of [...new Set(current.shapes.map(s=>s.n))].sort((a,b)=>a-b)){
  const label=document.createElement('label');
  label.append('Color '+number);
  const color=document.createElement('input');
  color.type='color';
  color.value=pageSettings(current).colors?.[number]||paintColor(current,number);
  color.dataset.number=number;
  label.append(color);
  entries.append(label);
 }
 $('saved-palette').hidden=!studioSettings.savedPalette;
 openStudioTools('palette-pane','My Palette');
}
function openStudioTools(pane,title) {
 for(const body of document.querySelectorAll('.studio-tool-pane'))body.hidden=body.id!==pane;
 $('studio-tools-title').textContent=title;
 $('studio-tools').showModal();
}
function savePalette(colors, saveForReuse=false) {
 const settings=pageSettings(current);
 if(colors){
  settings.colors={...colors};
  if(paintFinish(current)==='art')settings.finish='marker';
 }else{
  delete settings.colors;
 }
 if(saveForReuse)studioSettings.savedPalette={...colors};
 rememberStudio();
 $('studio-tools').close();
 render();
 $('settings-tool').focus();
}
function setupStudio() {
 $('open-book').onclick=()=>{
  $('book-cover').hidden=true;
  $('gallery').hidden=false;
  gallery();refreshBookResume();
  $('gallery').classList.add('turn-page');
  $('contents-title').focus({preventScroll:true});
  window.scrollTo(0,0);
 };
 $('close-book').onclick=()=>{
  $('gallery').hidden=true;
  $('book-cover').hidden=false;
  $('open-book').focus({preventScroll:true});
  window.scrollTo(0,0);
 };
 $('resume-page').onclick=()=>{
  const page=pages.find(p=>p.id===studioSettings.resume);
  if(page){openPage(page);if((studioMode==='guided'?painted.length:Object.keys(pageSettings(current).freePaint||{}).length)===page.shapes.length)showCompletion()}
 };
 $('undo-paint').onclick=undoPaint;
 $('reset').onclick=()=>{$('studio-tools').close();$('reset-dialog').showModal()};
 $('confirm-reset').onclick=resetPainting;
 $('finish-tool').onclick=chooseFinish;
 $('edit-palette').onclick=editPalette;
 $('settings-tool').onclick=()=>openStudioTools('settings-pane','Coloring settings');
 $('pick-color').onclick=()=>{
  pickingColor=!pickingColor;
  $('studio-tools').close();
  refreshStudioControls();
  $('message').textContent=pickingColor?'Tap a section to pick its color number.':'Color picker off.';
 };
 $('close-studio-tools').onclick=()=>$('studio-tools').close();
 $('save-palette').onclick=()=>savePalette(Object.fromEntries(
  [...$('palette-entries').querySelectorAll('input')].map(input=>[input.dataset.number,input.value])
 ),true);
 $('original-palette').onclick=()=>savePalette(null);
 $('saved-palette').onclick=()=>savePalette(studioSettings.savedPalette);
 $('expand-view').onclick=()=>{
  expanded=!expanded;
  drawCallouts();
 };
 $('paint-group').checked=!!studioSettings.group;
 $('paint-group').onchange=()=>{
  studioSettings.group=$('paint-group').checked;
  rememberStudio();
 };
 const tint=$('match-tint'), opacity=$('match-opacity'), outline=$('outline-hints');
 tint.value=studioSettings.tint||'#8962c4';
 opacity.value=studioSettings.opacity??24;
 outline.checked=studioSettings.outline!==false;
 showOutlineHints=outline.checked;
 const updateTint=()=>{
  studioSettings.tint=tint.value;
  studioSettings.opacity=Number(opacity.value);
  studioSettings.outline=outline.checked;
  $('studio').style.setProperty('--match-color',tint.value);
  $('studio').style.setProperty('--match-opacity',opacity.value+'%');
  rememberStudio();
 };
 updateTint();
 tint.oninput=opacity.oninput=updateTint;
 outline.addEventListener('change',updateTint);
 viewport.addEventListener('scroll',drawCallouts,{passive:true});
 let drag=null,spaceHeld=false;
 const stopDrag=()=>{drag=null;viewport.classList.remove('is-panning')};
 const releaseSpace=()=>{spaceHeld=false;viewport.classList.remove('space-pan')};
 document.addEventListener('keydown',e=>{
  if($('studio').hidden||e.code!=='Space'||e.repeat||e.target.matches?.('input,select,textarea,button,[contenteditable=true]'))return;
  if(e.target.closest?.('.region'))return;
  spaceHeld=true;viewport.classList.add('space-pan');e.preventDefault();
 });
 document.addEventListener('keyup',e=>{if(e.code==='Space')releaseSpace()});
 window.addEventListener('blur',()=>{stopDrag();releaseSpace()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopDrag();releaseSpace()}});
 viewport.addEventListener('pointerdown',event=>{
  if(event.pointerType==='touch'||(![0,1].includes(event.button))||zoom===1)return;
  if(drag&&drag.id!==event.pointerId)stopDrag();
  const immediate=spaceHeld||event.button===1;
  drag={x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop,id:event.pointerId,moved:immediate,button:event.button};
  const capture=immediate?viewport:event.target;
  try{capture.setPointerCapture(event.pointerId)}catch{}
  if(immediate){event.preventDefault();viewport.classList.add('is-panning');suppressTapUntil=Date.now()+350}
 });
 viewport.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId||!event.buttons)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<5)return;
  if(!drag.moved){drag.moved=true;try{viewport.setPointerCapture(drag.id)}catch{}viewport.classList.add('is-panning')}
  event.preventDefault();
  viewport.scrollLeft=drag.left-dx;viewport.scrollTop=drag.top-dy;suppressTapUntil=Date.now()+350;
 });
 viewport.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId){if(drag.moved)suppressTapUntil=Date.now()+350;stopDrag()}});
 viewport.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId){suppressTapUntil=Date.now()+350;stopDrag()}});
 viewport.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId&&e.target===viewport)stopDrag()});
 viewport.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.003),e.clientX,e.clientY)},{passive:false});
 viewport.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault()});
}
