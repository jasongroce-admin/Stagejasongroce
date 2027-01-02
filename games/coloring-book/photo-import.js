/* Private local photo-to-coloring-page importer, v2 (conservative shared-boundary chamfers). No dependencies, network calls, or original-image storage. */
(function(root){
'use strict';
const KEY='jg-coloring-imports-v1',MAX_BYTES=20*1024*1024,MAX_PIXELS=24000000,MAX_DIM=8192,MAX_SAVED=12,MAX_JSON=1800000,MAX_REGIONS=240;
const MODES={simple:{side:60,colors:7,minArea:26,cap:85},medium:{side:84,colors:12,minArea:18,cap:180}};
const SVG='http://www.w3.org/2000/svg';
const safeTitle=v=>String(v||'').normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} .,_'’()!?-]/gu,'').trim().slice(0,60)||'My picture';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hex=c=>'#'+c.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
const dist=(a,b)=>.3*(a[0]-b[0])**2+.5*(a[1]-b[1])**2+.2*(a[2]-b[2])**2;
function neighbor(i,s){const x=i%s,y=(i/s)|0;return [x>0?i-1:-1,x+1<s?i+1:-1,y>0?i-s:-1,y+1<s?i+s:-1]}
function imageBounds(bytes){
 const a=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),d=new DataView(a.buffer,a.byteOffset,a.byteLength);
 const eq=(n,t)=>n+t.length<=a.length&&Array.from(t).every((v,k)=>a[n+k]===v.charCodeAt(0));
 const u24=n=>a[n]+(a[n+1]<<8)+(a[n+2]<<16);
 let w=0,h=0,kind='';
 if(a.length>=24&&a[0]===137&&eq(1,'PNG')&&a[4]===13&&a[5]===10&&a[6]===26&&a[7]===10&&eq(12,'IHDR')){
  kind='PNG';w=d.getUint32(16);h=d.getUint32(20)
 }else if(a.length>=4&&a[0]===255&&a[1]===216){
  kind='JPEG';let i=2;
  while(i+4<=a.length){
   if(a[i++]!==255)continue;while(i<a.length&&a[i]===255)i++;const m=a[i++];
   if(m===216||m===217||m===1||(m>=208&&m<=215))continue;
   if(m===218)break;if(i+2>a.length)break;const n=d.getUint16(i);if(n<2||i+n>a.length)break;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)&&n>=7){h=d.getUint16(i+3);w=d.getUint16(i+5);break}i+=n;
  }
 }else if(a.length>=25&&eq(0,'RIFF')&&eq(8,'WEBP')){
  kind='WebP';
  if(eq(12,'VP8X')&&a.length>=30){if(a[20]&2)throw Error('Please choose a still image, not an animated WebP.');w=u24(24)+1;h=u24(27)+1}
  else if(eq(12,'VP8 ')&&a.length>=30&&a[23]===157&&a[24]===1&&a[25]===42){w=d.getUint16(26,true)&16383;h=d.getUint16(28,true)&16383}
  else if(eq(12,'VP8L')&&a.length>=25&&a[20]===47){const bits=d.getUint32(21,true);w=(bits&16383)+1;h=((bits>>>14)&16383)+1}
 }
 if(!kind||!w||!h)throw Error('Choose a valid JPEG, PNG, or WebP image. Other formats, including SVG and unsupported HEIC, are not accepted.');
 if(w>MAX_DIM||h>MAX_DIM||w*h>MAX_PIXELS)throw Error('This image is too large. Please export a copy below 24 megapixels and 8,192 pixels on either side.');
 return {kind,width:w,height:h};
}
function rgbPixels(data,side){
 const n=side*side,src=new Float32Array(n*3),smooth=new Float32Array(n*3);
 for(let i=0;i<n;i++){const a=data[i*4+3]/255;for(let k=0;k<3;k++)src[i*3+k]=data[i*4+k]*a+[255,253,248][k]*(1-a)}
 for(let i=0;i<n;i++){
  const x=i%side,y=(i/side)|0;let sum=[0,0,0],weight=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const nx=clamp(x+dx,0,side-1),ny=clamp(y+dy,0,side-1),j=(ny*side+nx)*3,w=(dx===0?2:1)*(dy===0?2:1);
   weight+=w;for(let k=0;k<3;k++)sum[k]+=src[j+k]*w;
  }
  for(let k=0;k<3;k++)smooth[i*3+k]=sum[k]/weight;
 }
 return smooth;
}
function quantize(rgb,target){
 const n=rgb.length/3,bins=new Map(),p=new Array(n);
 for(let i=0;i<n;i++){const c=[rgb[i*3],rgb[i*3+1],rgb[i*3+2]],key=((c[0]|0)>>3)*1024+((c[1]|0)>>3)*32+((c[2]|0)>>3);p[i]=c;let b=bins.get(key);if(!b){b={key,n:0,s:[0,0,0]};bins.set(key,b)}b.n++;for(let k=0;k<3;k++)b.s[k]+=c[k]}
 const colors=[...bins.values()].sort((a,b)=>b.n-a.n||a.key-b.key).map(b=>({...b,c:b.s.map(v=>v/b.n)})),cent=[colors[0].c];
 while(cent.length<target){
  let best=null,score=0;
  for(const b of colors){const d=Math.min(...cent.map(c=>dist(c,b.c)))*Math.sqrt(b.n);if(d>score){best=b;score=d}}
  if(!best||score<14)break;cent.push(best.c)
 }
 const l=new Uint8Array(n);
 for(let iter=0;iter<7;iter++){
  const sums=cent.map(()=>[0,0,0,0]);for(let i=0;i<n;i++){let k=0,v=Infinity;for(let j=0;j<cent.length;j++){const d=dist(p[i],cent[j]);if(d<v){v=d;k=j}}l[i]=k;const s=sums[k];s[3]++;for(let q=0;q<3;q++)s[q]+=p[i][q]}
  for(let j=0;j<cent.length;j++)if(sums[j][3])cent[j]=sums[j].slice(0,3).map(v=>v/sums[j][3]);
 }
 return {labels:l,centers:cent}
}
function majority(labels,s,passes=2){
 let l=labels;for(let pass=0;pass<passes;pass++){const next=l.slice();for(let i=0;i<l.length;i++){const x=i%s,y=(i/s)|0,counts=new Uint8Array(16);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if(nx>=0&&nx<s&&ny>=0&&ny<s)counts[l[ny*s+nx]]++}let b=l[i];for(let j=0;j<counts.length;j++)if(counts[j]>counts[b]&&counts[j]>=4)b=j;next[i]=b}l=next}return l
}
function components(labels,s){
 const ids=new Int32Array(labels.length);ids.fill(-1);const comps=[];
 for(let i=0;i<labels.length;i++)if(ids[i]<0){const c={id:comps.length,color:labels[i],cells:[i],adj:new Map()};ids[i]=c.id;for(let k=0;k<c.cells.length;k++)for(const j of neighbor(c.cells[k],s))if(j>=0&&ids[j]<0&&labels[j]===c.color){ids[j]=c.id;c.cells.push(j)}comps.push(c)}
 for(const c of comps)for(const i of c.cells)for(const j of neighbor(i,s))if(j>=0&&ids[j]!==c.id)c.adj.set(ids[j],(c.adj.get(ids[j])||0)+1);
 return {ids,comps}
}
function clearance(c,ids,s){
 const d=new Int16Array(ids.length),queue=[];let sx=0,sy=0;
 for(const i of c.cells){sx+=i%s;sy+=(i/s)|0;if(neighbor(i,s).some(j=>j<0||ids[j]!==c.id)){d[i]=1;queue.push(i)}}
 for(let q=0;q<queue.length;q++){const i=queue[q];for(const j of neighbor(i,s))if(j>=0&&ids[j]===c.id&&d[j]===0){d[j]=d[i]+1;queue.push(j)}}
 let best=c.cells[0],value=-1;const cx=sx/c.cells.length,cy=sy/c.cells.length;
 for(const i of c.cells){const v=d[i]*s*s*2-(i%s-cx)**2-(((i/s)|0)-cy)**2;if(v>value){value=v;best=i}}
 return {cell:best,depth:d[best]}
}
function mergeRegions(labels,centers,s,minArea,cap){
 let l=labels.slice(),state;
 for(let pass=0;pass<40;pass++){
  state=components(l,s);if(state.comps.length===1)return {labels:l,...state};
  const ordered=[...state.comps].sort((a,b)=>a.cells.length-b.cells.length||a.id-b.id);
  const thin=ordered.filter(c=>c.cells.length<minArea||clearance(c,state.ids,s).depth<2);
  const countOver=Math.max(0,ordered.length-cap);
  let todo=new Set([...thin,...ordered.slice(0,countOver)].map(c=>c.id));if(!todo.size)return {labels:l,...state};
  let changed=0,updated=l.slice();
  for(const c of ordered){if(!todo.has(c.id))continue;
   let best=-1,score=Infinity;
   for(const [j,border] of c.adj){const n=state.comps[j];if(n.cells.length<c.cells.length||(n.cells.length===c.cells.length&&n.id>c.id))continue;const rank=dist(centers[c.color],centers[n.color])/(1+Math.sqrt(border))-.1*Math.log(1+n.cells.length);if(rank<score||(rank===score&&j<best)){score=rank;best=j}}
   if(best>=0){for(const i of c.cells)updated[i]=state.comps[best].color;changed++}
  }
  l=updated;if(!changed)break;
 }
 state=components(l,s);if(state.comps.length>cap)throw Error('This picture is too intricate. Please try Simple detail or a clearer photo with larger subjects.');return {labels:l,...state}
}
function trace(c,ids,s){
 const v=s+1,edges=[],outs=new Map();
 function add(a,b,dir){const index=edges.length;edges.push({a,b,dir,used:false});if(!outs.has(a))outs.set(a,[]);outs.get(a).push(index)}
 for(const i of c.cells){const x=i%s,y=(i/s)|0,a=y*v+x,b=a+1,d=a+v,e=d+1;
  if(y===0||ids[i-s]!==c.id)add(a,b,0);if(x+1===s||ids[i+1]!==c.id)add(b,e,1);if(y+1===s||ids[i+s]!==c.id)add(e,d,2);if(x===0||ids[i-1]!==c.id)add(d,a,3)
 }
 const coord=id=>[id%v,Math.floor(id/v)],nfmt=x=>String(Math.round(x*400/s*100)/100);
 const paths=[];
 for(let k=0;k<edges.length;k++){if(edges[k].used)continue;const first=edges[k].a;let index=k,seq=[],guard=0;
  while(true){if(guard++>edges.length)throw Error('Outline did not close. Try a simpler image.');const edge=edges[index];if(edge.used)throw Error('Outline was ambiguous. Try a simpler image.');edge.used=true;seq.push(edge.a);if(edge.b===first)break;let candidates=(outs.get(edge.b)||[]).filter(j=>!edges[j].used);if(!candidates.length)throw Error('Outline did not close. Try a simpler image.');const rank=j=>[1,0,3,2].indexOf((edges[j].dir-edge.dir+4)%4);index=candidates.sort((a,b)=>rank(a)-rank(b)||a-b)[0]}
  // Only chamfer interior 1:3 corners where exactly two connected components meet.
  // Both components encounter this corner in opposite traversal directions and therefore
  // emit the exact same bevel in reverse. Keep multi-way/diagonal junctions and the
  // outer sheet boundary fixed. The radius is < 1/2 cell, so local bevel wedges are disjoint.
  const pts=seq.map(coord),simple=[];
  for(let j=0;j<pts.length;j++){
   const q=pts[j],a=pts[(j+pts.length-1)%pts.length],b=pts[(j+1)%pts.length];
   if((q[0]-a[0])*(b[1]-q[1])===(q[1]-a[1])*(b[0]-q[0]))continue;
   const [x,y]=q,interior=x>0&&x<s&&y>0&&y<s;
   let bevel=false;
   if(interior){
    const cells=[ids[(y-1)*s+x-1],ids[(y-1)*s+x],ids[y*s+x-1],ids[y*s+x]];
    const n=cells.filter(id=>id===c.id).length;
    bevel=new Set(cells).size===2&&(n===1||n===3);
   }
   if(bevel){
    const r=.48;
    simple.push([x+(a[0]-x)*r,y+(a[1]-y)*r],[x+(b[0]-x)*r,y+(b[1]-y)*r]);
   }else simple.push(q);
  }
  if(simple.length<3)throw Error('Outline was too small. Try a simpler image.');
  paths.push(simple.map((p,j)=>(j?'L':'M')+nfmt(p[0])+' '+nfmt(p[1])).join(' ')+' Z')
 }
 return paths.join(' ')
}
function stableHash(text){let a=2166136261,b=2246822519;for(let i=0;i<text.length;i++){a=Math.imul(a^text.charCodeAt(i),16777619);b=Math.imul(b^text.charCodeAt(i),1597334677)}return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')}
function convertPixels(data,mode='simple',title='My picture'){
 const cfg=MODES[mode];if(!cfg||!data||data.length!==cfg.side*cfg.side*4)throw Error('Image conversion data is incomplete.');
 const s=cfg.side,rgb=rgbPixels(data,s),quant=quantize(rgb,cfg.colors),smooth=majority(quant.labels,s),joined=mergeRegions(smooth,quant.centers,s,cfg.minArea,cfg.cap);
 const used=[...new Set(joined.comps.map(c=>c.color))].sort((a,b)=>a-b),palette=used.map(k=>hex(quant.centers[k]));
 const shapes=joined.comps.map(c=>{const a=clearance(c,joined.ids,s),x=(a.cell%s+.5)*400/s,y=(Math.floor(a.cell/s)+.5)*400/s;return {tag:'path',a:{d:trace(c,joined.ids,s)},n:used.indexOf(c.color)+1,x:Math.round(x*100)/100,y:Math.round(y*100)/100,labelSize:Math.round(clamp(a.depth*400/s*.9,3.5,9)*10)/10}});
 const key=stableHash(JSON.stringify({mode,palette,shapes}));
 return {id:'import-v2-'+key,title:safeTitle(title),category:'My Pictures',level:mode==='medium'?'Medium':'Easy',detail:true,imported:true,palette,shapes};
}
function validPath(d){
 if(typeof d!=='string'||d.length>120000||!/^M[MLZ\d.\s]+Z$/.test(d))return false;
 const tokens=d.trim().split(/\s+/);let active=false,count=0;
 for(let i=0;i<tokens.length;i++){
  const t=tokens[i],cmd=t[0];
  if(t==='Z'){if(!active||count<3)return false;active=false;continue}
  if(cmd!=='M'&&cmd!=='L')return false;
  if(cmd==='M'){if(active)return false;active=true;count=0}else if(!active)return false;
  const x=t.slice(1),y=tokens[++i];
  if(!/^\d+(?:\.\d+)?$/.test(x)||!/^\d+(?:\.\d+)?$/.test(y||'')||+x>400||+y>400)return false;
  count++;
 }
 return !active;
}
function validateRecord(raw){
 if(!raw||!/^import-v[12]-[0-9a-f]{16}$/.test(raw.id)||!Array.isArray(raw.palette)||raw.palette.length<1||raw.palette.length>12||!raw.palette.every(c=>/^#[0-9a-f]{6}$/i.test(c))||!Array.isArray(raw.shapes)||raw.shapes.length<1||raw.shapes.length>MAX_REGIONS)return null;
 let size=0;const shapes=[];
 for(const rawShape of raw.shapes){const d=rawShape?.a?.d,x=rawShape?.x,y=rawShape?.y,n=rawShape?.n,labelSize=rawShape?.labelSize;
  if(rawShape?.tag!=='path'||!validPath(d)||!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>400||y>400||!Number.isInteger(n)||n<1||n>raw.palette.length||!Number.isFinite(labelSize)||labelSize<2||labelSize>14)return null;
  size+=d.length;if(size>350000)return null;shapes.push({tag:'path',a:{d},n,x,y,labelSize})
 }
 const level=raw.level==='Medium'?'Medium':'Easy',mode=level==='Medium'?'medium':'simple',palette=raw.palette.map(c=>c.toLowerCase());
 if(raw.id.slice(10)!==stableHash(JSON.stringify({mode,palette,shapes})))return null;
 return {id:raw.id,title:safeTitle(raw.title),category:'My Pictures',level,detail:true,imported:true,palette,shapes}
}
function loadRecords(){
 try{const raw=root.localStorage.getItem(KEY);if(!raw||raw.length>MAX_JSON)return [];const list=JSON.parse(raw);if(!Array.isArray(list))return [];const seen=new Set();return list.slice(0,MAX_SAVED).map(validateRecord).filter(p=>p&&!seen.has(p.id)&&seen.add(p.id))}catch{return []}
}
function saveRecords(list){if(list.length>MAX_SAVED)throw Error('You can save up to 12 personal pictures. Remove an unused one first.');const data=JSON.stringify(list);if(data.length>MAX_JSON)throw Error('The local library is full. Remove an unused imported page first.');try{root.localStorage.setItem(KEY,data)}catch{throw Error('This browser could not save your picture. Free local storage or turn off private browsing and try again.')}}
function drawPreview(page,colored){
 const svg=document.createElementNS(SVG,'svg');svg.setAttribute('viewBox','0 0 400 400');svg.setAttribute('role','img');svg.setAttribute('aria-label',colored?'Finished color preview':'Numbered page preview');
 for(const shape of page.shapes){const p=document.createElementNS(SVG,'path');p.setAttribute('d',shape.a.d);p.setAttribute('fill',colored?page.palette[shape.n-1]:'#fffdf8');p.setAttribute('stroke','#5c5750');p.setAttribute('stroke-width',colored?'.6':'1');p.setAttribute('stroke-linejoin','round');svg.append(p)}
 if(!colored)for(const shape of page.shapes){const t=document.createElementNS(SVG,'text');t.setAttribute('x',shape.x);t.setAttribute('y',shape.y);t.setAttribute('font-size',shape.labelSize);t.setAttribute('text-anchor','middle');t.setAttribute('dominant-baseline','central');t.setAttribute('fill','#242323');t.textContent=shape.n;svg.append(t)}
 return svg
}
async function decodeFile(file){
 if(!file||file.size<=0||file.size>MAX_BYTES)throw Error('Choose a photo or drawing no larger than 20 MB.');
 const bounds=imageBounds(new Uint8Array(await file.slice(0,1024*1024).arrayBuffer()));
 let image;
 if(typeof createImageBitmap==='function')try{image=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{}
 if(!image){const url=URL.createObjectURL(file);try{image=new Image();image.src=url;await image.decode()}catch{throw Error('Your browser could not decode this image. Save it as JPEG or PNG and try again.')}finally{URL.revokeObjectURL(url)}}
 if(!image.width||!image.height||image.width*image.height>MAX_PIXELS||image.width>MAX_DIM||image.height>MAX_DIM){image.close?.();throw Error('The decoded image exceeds the supported size.')}
 return {image,bounds}
}
function rasterize(image,mode){
 const side=MODES[mode].side,canvas=document.createElement('canvas');canvas.width=canvas.height=side;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Image conversion is unavailable in this browser.');
 ctx.fillStyle='#fffdf8';ctx.fillRect(0,0,side,side);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const scale=Math.min(side/image.width,side/image.height),w=image.width*scale,h=image.height*scale;
 ctx.drawImage(image,(side-w)/2,(side-h)/2,w,h);
 return ctx.getImageData(0,0,side,side).data
}
let installed=false;
function install({pages,openPage,gallery}){
 if(installed)return;installed=true;let records=loadRecords();
 for(const p of records)if(!pages.some(x=>x.id===p.id))pages.push(p);
 const library=document.querySelector('.gallery-mode')||document.querySelector('.library-head');if(!library)return;
 const trigger=document.createElement('button');trigger.type='button';trigger.className='import-launch';trigger.textContent='＋ Import a picture';library.append(trigger);
 const dialog=document.createElement('dialog');dialog.className='photo-import';dialog.setAttribute('aria-labelledby','import-title');
 dialog.innerHTML='<div class="import-head"><h2 id="import-title">Make your own page</h2><button type="button" class="import-close" aria-label="Close picture import">✕</button></div><p class="import-intro">Turn a photo or drawing into a numbered coloring page. Everything is processed on this device. Your original is never uploaded or stored.</p><label>Choose a JPEG, PNG or WebP <input type="file" accept="image/jpeg,image/png,image/webp,.jpeg,.jpg,.png,.webp" class="import-file"></label><label>Picture title <input type="text" maxlength="60" class="import-name" value="My picture"></label><label>Detail <select class="import-mode"><option value="simple">Simple · up to 7 colors</option><option value="medium">Medium · up to 12 colors</option></select></label><button type="button" class="import-preview" disabled>Create preview</button><p role="status" aria-live="polite" class="import-status">Choose a picture to start.</p><div class="import-examples" hidden><figure><div class="import-numbered"></div><figcaption>Your numbered page</figcaption></figure><figure><div class="import-colored"></div><figcaption>Finished color preview</figcaption></figure></div><div class="import-actions"><button type="button" class="import-cancel">Cancel</button><button type="button" class="import-accept" disabled>Keep picture &amp; color</button></div><details class="import-management"><summary>Manage personal pictures</summary><p>Removing a picture removes its page from this browser library. Existing coloring progress remains if you recreate the exact same conversion.</p><div class="import-saved"></div></details>';
 document.body.append(dialog);const get=s=>dialog.querySelector(s),fileInput=get('.import-file'),title=get('.import-name'),mode=get('.import-mode'),preview=get('.import-preview'),accept=get('.import-accept'),status=get('.import-status'),examples=get('.import-examples');
 let image=null,candidate=null,gen=0;
 function invalidate(){candidate=null;accept.disabled=true;examples.hidden=true;get('.import-numbered').replaceChildren();get('.import-colored').replaceChildren()}
 function dispose(){gen++;image?.close?.();image=null;candidate=null;fileInput.value='';preview.disabled=true;invalidate();status.textContent='Choose a picture to start.'}
 function showSaved(){
  const box=get('.import-saved');box.replaceChildren();if(!records.length){box.textContent='No personal pictures yet.';return}
  for(const record of records){const row=document.createElement('div'),name=document.createElement('span'),button=document.createElement('button');row.className='import-saved-row';name.textContent=record.title;button.type='button';button.textContent='Remove';button.setAttribute('aria-label','Remove '+record.title+' from your library');
   button.onclick=()=>{if(!root.confirm('Remove “'+record.title+'” from this browser library?'))return;try{const next=records.filter(p=>p.id!==record.id);saveRecords(next);records=next;const i=pages.findIndex(p=>p.id===record.id);if(i>=0)pages.splice(i,1);showSaved();gallery();status.textContent='Picture removed from the local library.'}catch(err){status.textContent=err.message}};row.append(name,button);box.append(row)}
 }
 trigger.onclick=()=>{dispose();showSaved();dialog.showModal();fileInput.focus()};
 get('.import-close').onclick=get('.import-cancel').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{dispose();if(!document.querySelector('#gallery')?.hidden)trigger.focus()});
 fileInput.onchange=async()=>{let token=++gen;image?.close?.();image=null;invalidate();preview.disabled=true;
  if(!fileInput.files?.length){status.textContent='Choose a picture to start.';return}
  status.textContent='Preparing your picture on this device…';
  try{const result=await decodeFile(fileInput.files[0]);if(token!==gen||!dialog.open){result.image.close?.();return}image=result.image;preview.disabled=false;status.textContent='Ready. Choose Simple or Medium, then create a preview.'}
  catch(err){if(token===gen)status.textContent=err.message}
 };
 mode.onchange=()=>{if(!image)return;gen++;invalidate();preview.disabled=false;status.textContent='Create a new preview for this detail setting.'};
 preview.onclick=async()=>{if(!image)return;const token=++gen,chosen=mode.value;invalidate();preview.disabled=true;status.textContent='Converting locally. Detailed photos may take a moment…';
  await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
  try{if(token!==gen||!image||!dialog.open)return;const converted=convertPixels(rasterize(image,chosen),chosen,title.value);if(token!==gen)return;candidate=converted;get('.import-numbered').replaceChildren(drawPreview(converted,false));get('.import-colored').replaceChildren(drawPreview(converted,true));examples.hidden=false;accept.disabled=false;status.textContent=converted.palette.length+' colors · '+converted.shapes.length+' regions. Review the preview before keeping it.'}
  catch(err){if(token===gen)status.textContent=err.message}finally{if(token===gen&&image)preview.disabled=false}
 };
 accept.onclick=()=>{if(!candidate)return;accept.disabled=true;const page={...candidate,title:safeTitle(title.value)},existing=records.find(p=>p.id===page.id||p.id.slice(10)===page.id.slice(10));
  try{
   if(existing){if(JSON.stringify(existing.shapes)!==JSON.stringify(page.shapes)||JSON.stringify(existing.palette)!==JSON.stringify(page.palette))throw Error('This conversion identifier conflicts with another picture. Try a different detail setting.');dialog.close();openPage(pages.find(x=>x.id===existing.id)||existing);return}
   const next=[...records,page];saveRecords(next);records=next;pages.push(page);dialog.close();openPage(page)
  }catch(err){status.textContent=err.message;accept.disabled=false}
 };
}
function validateImportedPages(input){if(!Array.isArray(input)||input.length>MAX_SAVED||JSON.stringify(input).length>MAX_JSON)return null;const list=input.map(validateRecord),ids=new Set();return list.every(p=>p&&!ids.has(p.id)&&ids.add(p.id))?list:null}
const api={install,convertPixels,validateRecord,validateImportedPages,exportImportedPages:loadRecords,imageBounds,MODES,KEY};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ColoringImport=api;
})(typeof window!=='undefined'?window:globalThis);
