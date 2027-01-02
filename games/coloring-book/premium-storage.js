/* Privacy-first local backups and opt-in offline downloads for the Coloring Book. */
(function(global){
'use strict';
const STUDIO='jg-coloring-studio-v1',FAVORITES='jg-coloring-favorites-v1',IMPORTS='jg-coloring-imports-v1',PAINT='jg-coloring-v1-';
const KIND='jg-coloring-backup',LIMIT=8*1024*1024,IMPORT_LIMIT=1800000;
const ID=/^[a-z0-9][a-z0-9-]{0,100}$/, HEX=/^#[0-9a-f]{6}$/i, ISO=/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
const FINISH=new Set(['art','marker','wash','dry','paper','pencil','oil']);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const unique=a=>[...new Set(a)];
const dict=()=>Object.create(null);
const err=m=>{throw new Error(m);};
function clean(input,max=800000){
 let count=0;
 function walk(value,d){
  if(++count>max||d>24)err('The backup is too complex.');
  if(value===null||typeof value==='boolean')return value;
  if(typeof value==='number'&&Number.isFinite(value))return value;
  if(typeof value==='string'&&value.length<=IMPORT_LIMIT)return value;
  if(Array.isArray(value)){if(value.length>25000)err('A backup list is too large.');return value.map(x=>walk(x,d+1));}
  if(object(value)){
   const o=dict();
   for(const [k,v] of Object.entries(value)){
    if(k==='__proto__'||k==='prototype'||k==='constructor'||k.length>150)err('Unsafe setting name in backup.');
    o[k]=walk(v,d+1);
   }
   return o;
  }
  err('The backup contains an invalid value.');
 }
 return walk(input,0);
}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16).padStart(8,'0');}
function pageSignature(p){return {count:p.shapes.length,signature:hash(JSON.stringify(p.shapes.map(({tag,a,n})=>[tag,Object.entries(a).sort(),n])))};}
function pagesMap(pages,imports){
 const map=new Map();
 for(const p of [...pages,...imports]){
  if(!p||typeof p.id!=='string'||!ID.test(p.id)||!Array.isArray(p.shapes)||!p.shapes.length||p.shapes.length>25000)err('Invalid picture in catalog.');
  if(map.has(p.id)&&pageSignature(map.get(p.id)).signature!==pageSignature(p).signature)err('Two pictures have the same ID but different artwork.');
  map.set(p.id,p);
 }
 return map;
}
function readJSON(storage,k,fallback){
 const raw=storage.getItem(k);if(raw===null)return fallback;
 try{return JSON.parse(raw);}catch{err('Saved data could not be read: '+k+'. No changes made.');}
}
function importRecords(value,validator){
 if(!Array.isArray(value)||value.length>12||JSON.stringify(value).length>IMPORT_LIMIT)err('Too many or too large imported pictures.');
 if(!value.length)return [];
 if(typeof validator!=='function')err('Photo import must be loaded to read this backup.');
 const seen=new Set();
 return value.map(raw=>{const rec=validator(raw);if(!rec||seen.has(rec.id))err('An imported picture is invalid or duplicated.');seen.add(rec.id);return rec;});
}
function numberList(value,page,label){
 if(!Array.isArray(value)||value.length>25000||value.some(n=>!Number.isInteger(n)||n<0||n>=page.shapes.length))err(label+' contains an invalid coloring region.');
 return unique(value);
}
function colorMap(value,max=25000){
 if(!object(value)||Object.keys(value).length>max)err('Invalid color map.');
 const out=dict();
 for(const [k,c] of Object.entries(value)){
  if(!/^(?:0|[1-9]\d*)$/.test(k)||!HEX.test(c))err('Invalid color value.');
  out[k]=c.toLowerCase();
 }
 return out;
}
function checkDate(x){return typeof x==='string'&&ISO.test(x)&&Number.isFinite(Date.parse(x));}
function normalStudio(value,map){
 const s=clean(value);if(!object(s))err('The studio settings are invalid.');
 for(const k of ['group','outline','autoNext','focusMode','leftHanded','pencilOnly','highContrast','brushSounds'])if(own(s,k)&&typeof s[k]!=='boolean')err('Invalid '+k+' setting.');
 for(const [k,lo,hi] of [['opacity',0,75],['numberSize',100,180],['brushVolume',0,100]])if(own(s,k)&&(!Number.isFinite(s[k])||s[k]<lo||s[k]>hi))err('Invalid '+k+' setting.');
 if(own(s,'tint')&&!HEX.test(s.tint))err('Invalid highlight color.');
 if(own(s,'resume')&&s.resume!==null&&(!map.has(s.resume)))err('Resume picture is not in this library.');
 if(own(s,'savedPalette'))s.savedPalette=colorMap(s.savedPalette,128);
 if(own(s,'pages')&&!object(s.pages))err('Invalid picture settings.');
 const configs=s.pages||dict();
 for(const [id,p] of Object.entries(configs)){
  const page=map.get(id);if(!page||!object(p))err('A saved picture setting does not match this library: '+id);
  if(own(p,'finish')&&!FINISH.has(p.finish))err('Unknown art finish: '+id);
  if(own(p,'selected')&&(!Number.isInteger(p.selected)||p.selected<1||!page.shapes.some(r=>r.n===p.selected)))err('Invalid active color: '+id);
  if(own(p,'colors')){p.colors=colorMap(p.colors,128);for(const k of Object.keys(p.colors))if(+k<1||+k>page.palette.length)err('Palette color out of range: '+id);}
  if(own(p,'freePaint')){p.freePaint=colorMap(p.freePaint,page.shapes.length);for(const k of Object.keys(p.freePaint))if(+k>=page.shapes.length)err('Free-color region out of range: '+id);}
  if(own(p,'freeOrder'))p.freeOrder=numberList(p.freeOrder,page,'Free-color order');
  if(own(p,'freeColor')&&!HEX.test(p.freeColor))err('Invalid selected free-color.');
  if(own(p,'lastMode')&&!['guided','free'].includes(p.lastMode))err('Invalid coloring mode.');
  if(own(p,'completionDate')&&p.completionDate!==null&&!checkDate(p.completionDate))err('Invalid completion date.');
 }
 s.pages=configs;return s;
}
function validateBackup(raw,pages,validator,localImports=[]){
 if(!object(raw)||raw.kind!==KIND||raw.version!==1||!checkDate(raw.createdAt))err('This is not a supported Coloring Book backup.');
 const incoming=clean(raw);
 if(!object(incoming.catalog)||!object(incoming.progress)||!Array.isArray(incoming.favorites))err('The backup is missing its picture catalog or progress.');
 const imports=importRecords(incoming.imports||[],validator);
 const map=pagesMap(pages,[...localImports,...imports]);
 const required=unique([...Object.keys(incoming.progress),...Object.keys(incoming.studio?.pages||{}),...incoming.favorites,...imports.map(p=>p.id),...(incoming.studio?.resume?[incoming.studio.resume]:[])]);
 for(const id of required){
  if(typeof id!=='string'||!ID.test(id)||!map.has(id))err('This backup includes an unknown picture: '+String(id).slice(0,100));
  const actual=pageSignature(map.get(id)),signature=incoming.catalog[id];
  if(!signature||signature.count!==actual.count||signature.signature!==actual.signature)err('This artwork changed; restore was stopped to protect your colors: '+id);
 }
 const progress=dict();
 for(const [id,value] of Object.entries(incoming.progress))progress[id]=numberList(value,map.get(id),'Saved picture '+id);
 return {kind:KIND,version:1,createdAt:incoming.createdAt,catalog:incoming.catalog,progress,studio:normalStudio(incoming.studio||{},map),favorites:unique(incoming.favorites),imports};
}
function snapshot(storage,pages,validator){
 const imports=importRecords(readJSON(storage,IMPORTS,[]),validator),map=pagesMap(pages,imports);
 const catalog=dict(),progress=dict();
 for(const [id,p] of map){
  catalog[id]=pageSignature(p);
  if(storage.getItem(PAINT+id)!==null)progress[id]=numberList(readJSON(storage,PAINT+id,[]),p,'Local saved picture '+id);
 }
 const studio=normalStudio(readJSON(storage,STUDIO,{}),map);
 const favorites=readJSON(storage,FAVORITES,[]);
 if(!Array.isArray(favorites)||favorites.some(id=>!map.has(id)))err('Local favorites contain a missing picture.');
 return {kind:KIND,version:1,createdAt:new Date().toISOString(),catalog,progress,studio,favorites:unique(favorites),imports};
}
function parseBackup(text,pages,validator,localImports=[]){
 if(typeof text!=='string'||text.length>LIMIT)err('Backup is too large (8 MB limit).');
 let obj;try{obj=JSON.parse(text);}catch{err('This file is not valid backup JSON.');}
 return validateBackup(obj,pages,validator,localImports);
}
function mergePlan(storage,local,backup,choice='merge'){
 if(!['merge','replace'].includes(choice))err('Choose how to restore the backup.');
 let conflicts=0;
 const preferLocal=choice==='merge';
 const imports=new Map(local.imports.map(p=>[p.id,p]));
 for(const p of backup.imports){
  const old=imports.get(p.id);
  if(old&&pageSignature(old).signature!==pageSignature(p).signature)err('Two imported pictures have matching IDs but different art.');
  if(!old||!preferLocal)imports.set(p.id,p);
 }
 const im=[...imports.values()];
 if(im.length>12||JSON.stringify(im).length>IMPORT_LIMIT)err('Imported pictures would exceed this device’s collection limit. Restore fewer pictures first.');
 const resultProgress={...local.progress};
 for(const [id,value] of Object.entries(backup.progress)){
  if(own(local.progress,id)&&JSON.stringify(local.progress[id])!==JSON.stringify(value))conflicts++;
  resultProgress[id]=preferLocal?unique([...(local.progress[id]||[]),...value]):value;
 }
 const studio=preferLocal?{...backup.studio,...local.studio}:{...local.studio,...backup.studio};
 studio.pages={...local.studio.pages};
 for(const [id,inc] of Object.entries(backup.studio.pages)){
  const old=local.studio.pages[id]||{};
  if(own(local.studio.pages,id)&&JSON.stringify(old)!==JSON.stringify(inc))conflicts++;
  const p=preferLocal?{...inc,...old}:{...old,...inc};
  if(preferLocal){
   if(inc.colors||old.colors)p.colors={...inc.colors,...old.colors};
   if(inc.freePaint||old.freePaint)p.freePaint={...inc.freePaint,...old.freePaint};
   if(inc.freeOrder||old.freeOrder)p.freeOrder=unique([...(old.freeOrder||[]),...(inc.freeOrder||[])]);
  }
  studio.pages[id]=p;
 }
 const target=new Map([[STUDIO,JSON.stringify(studio)],[FAVORITES,JSON.stringify(unique([...local.favorites,...backup.favorites]))]]);
 if(local.imports.length||im.length||storage.getItem(IMPORTS)!==null)target.set(IMPORTS,JSON.stringify(im));
 for(const [id,v] of Object.entries(resultProgress))target.set(PAINT+id,JSON.stringify(v));
 const writes=[];
 for(const [key,value] of target){const expected=storage.getItem(key);if(expected!==value)writes.push({key,value,expected});}
 return {writes,conflicts,pictures:unique([...Object.keys(backup.progress),...Object.keys(backup.studio.pages),...backup.imports.map(p=>p.id)]).length,imported:backup.imports.length,choice};
}
function commitPlan(storage,plan){
 for(const item of plan.writes)if(storage.getItem(item.key)!==item.expected)err('Your saved data changed while previewing. Close this dialog and preview the backup again.');
 const applied=[];
 try{
  for(const item of plan.writes){storage.setItem(item.key,item.value);applied.push(item);}
 }catch{
  let rollbackFailed=false;
  for(const item of applied.reverse())try{if(item.expected===null)storage.removeItem(item.key);else storage.setItem(item.key,item.expected);}catch{rollbackFailed=true;}
  err(rollbackFailed?'Storage is full and some records could not be reverted. Keep your backup file and do not clear site data.':'Storage is full or blocked. The previous saved data was restored.');
 }
 return plan.writes.length;
}
let options=null,registration=null,dialog=null,statusLabel=null,downloadButton=null,removeButton=null;
let availableBackup=null,availableLocal=null,previewLabel=null,restoreButton=null,modeMerge=null,modeReplace=null,working=false;
const getValidator=()=>global.ColoringImport&&global.ColoringImport.validateRecord;
const getPages=()=>options.getPages();
const appRoot=()=>new URL('./',global.location.href);
function backup(){return snapshot(global.localStorage,getPages(),getValidator());}
function blobDownload(data,name){
 const u=URL.createObjectURL(new Blob([data],{type:'application/json'}));
 const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(u),30000);
}
async function register(){
 if(!('serviceWorker' in navigator)||!global.isSecureContext)err('Offline storage is not supported in this browser.');
 if(registration)return registration;
 const existing=await navigator.serviceWorker.getRegistration(appRoot().href);
 if(existing&&existing.scope===appRoot().href&&existing.active&&new URL(existing.active.scriptURL).pathname===new URL('coloring-sw.js',appRoot()).pathname)registration=existing;
 else registration=await navigator.serviceWorker.register(new URL('coloring-sw.js?v=1',appRoot()),{scope:appRoot().pathname});
 return registration;
}
async function requestWorker(message,progress){
 const reg=await register();
 const worker=reg.active||await Promise.race([
  navigator.serviceWorker.ready.then(r=>{if(r.scope!==reg.scope)err('Offline worker is outside the game.');return r.active;}),
  new Promise((_,reject)=>setTimeout(()=>reject(new Error('Offline setup timed out. Try again after reload.')),15000))
 ]);
 if(!worker)err('The offline worker is not active yet.');
 const channel=new MessageChannel();
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{channel.port1.close();reject(new Error('Offline storage stopped responding. Check status later.'));},message.type==='PREPARE'?300000:15000);
  channel.port1.onmessage=e=>{
   const m=e.data||{};
   if(m.type==='progress'){if(progress)progress(m);return;}
   clearTimeout(timer);channel.port1.close();
   if(m.type==='done')resolve(m);else reject(new Error(m.message||'Offline operation failed.'));
  };
  worker.postMessage(message,[channel.port2]);
 });
}
function assets(){
 const root=appRoot(),base=new URL(document.documentElement.dataset.artBase||'./',root);
 const urls=new Set([new URL('index.html',root).href]);
 const add=(url,b)=>{const u=new URL(url,b);if(u.protocol==='https:'||u.origin===root.origin)urls.add(u.href);};
 for(const f of options.shellFiles)add(f,root);
 for(const f of ['manifest.webmanifest','coloring-icon.svg','coloring-icon-180.png','coloring-icon-192.png','coloring-icon-512.png','coloring-sw.js?v=1'])add(f,root);
 for(const f of ['detailed-art.js?v=20261115-3','more-art.js?v=20261116-2','new-art.js?v=20261117-2','shaded-art.js?v=20261118-1','cover.webp'])add(f,base);
 for(const p of getPages()){
  if(p.imported)continue;
  if(p.detail)add('previews/'+p.id+'.png',base);
  if(p.paintTextureUrl&&!p.paintTextureUrl.startsWith('data:')) add(p.paintTextureUrl,base);
 }
 return [...urls];
}
const storageStatus=()=>requestWorker({type:'STATUS'});
const downloadOffline=cb=>requestWorker({type:'PREPARE',urls:assets(),version:options.versionMarker},cb);
const removeOffline=()=>requestWorker({type:'DELETE'});
function make(tag,txt,cls){const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e;}
function button(txt,handler){const b=make('button',txt);b.type='button';b.addEventListener('click',handler);return b;}
function tell(t){statusLabel.textContent=t;}
async function refreshStatus(){
 try{
  const s=await storageStatus();
  if(s.ready){tell('Offline copy saved '+new Date(s.savedAt).toLocaleDateString()+ (s.version===options.versionMarker?' · Ready to use.':' · Earlier version; update when online.'));downloadButton.textContent='Update offline copy';removeButton.hidden=false;}
  else{tell('No complete offline copy saved yet.');downloadButton.textContent='Download for offline coloring';removeButton.hidden=true;}
 }catch(e){tell(e.message);downloadButton.disabled=true;removeButton.hidden=true;}
}
function busy(value){working=value;downloadButton.disabled=value;removeButton.disabled=value;restoreButton.disabled=value||!availableBackup;}
function refreshPreview(){
 if(!availableBackup)return;
 try{
  const plan=mergePlan(global.localStorage,availableLocal,availableBackup,modeReplace.checked?'replace':'merge');
  previewLabel.textContent='Backup from '+new Date(availableBackup.createdAt).toLocaleString()+': '+plan.pictures+' picture(s), '+plan.imported+' imported picture(s), '+plan.conflicts+' differing records. '+(modeReplace.checked?'Matching backup values replace local values. Other pictures remain.':'Guided progress is combined in recorded order; existing local colors and settings win conflicts.')+' Nothing changes until you choose Restore.';
  restoreButton.disabled=working;
 }catch(e){previewLabel.textContent=e.message;restoreButton.disabled=true;}
}
function createDialog(){
 dialog=make('dialog',null,'premium-storage-dialog');dialog.setAttribute('aria-labelledby','premium-storage-title');
 const h=make('div',null,'premium-storage-head'),title=make('h2','Your private collection');title.id='premium-storage-title';h.append(title,button('Done',()=>dialog.close()));dialog.append(h);
 dialog.append(make('p','Your pictures and progress stay in this browser. No account or uploads.'));const install=make('p','On iPad, open Safari’s Share menu, choose Add to Home Screen, and enable Open as Web App.');const help=make('a',' Apple’s instructions ↗');help.href='https://support.apple.com/en-us/guide/ipad/ipad8f1f7a29/ipados';help.target='_blank';help.rel='noopener noreferrer';install.append(help);dialog.append(install);
 dialog.append(make('h3','Offline coloring'));
 const desc=make('p','Save the current artwork and app files for offline use. Download while online, then open from this same browser. The browser may remove saved files if storage is low.');dialog.append(desc);
 statusLabel=make('p','Checking offline storage…','premium-storage-status');statusLabel.setAttribute('role','status');dialog.append(statusLabel);
 downloadButton=button('Download for offline coloring',async()=>{
  if(working)return;busy(true);tell('Preparing the offline copy…');
  try{const s=await downloadOffline(m=>tell('Downloading '+m.done+' of '+m.total+' files…'));tell('Offline copy saved · '+s.count+' files.');}
  catch(e){tell(e.message+' Your previous offline copy, if any, is unchanged.');}
  finally{busy(false);await refreshStatus();}
 });
 removeButton=button('Remove offline copy',async()=>{
  if(working)return;busy(true);try{await removeOffline();tell('Offline app files removed; your artwork and saves are unchanged.');}catch(e){tell(e.message);}finally{busy(false);await refreshStatus();}
 });removeButton.hidden=true;
 const offlineActions=make('div',null,'premium-storage-actions');offlineActions.append(downloadButton,removeButton);dialog.append(offlineActions);
 dialog.append(make('h3','Backup and restore'));
 dialog.append(make('p','A backup includes saved progress, favorite pictures, custom palettes, art finishes, free-color details and local imported picture definitions. It does not include original photos. Keep a copy in Files.'));
 const exportButton=button('Download backup',()=>{
  try{const json=JSON.stringify(backup(),null,2);if(json.length>LIMIT)err('The collection exceeds the backup size limit.');blobDownload(json,'coloring-book-backup-'+new Date().toISOString().slice(0,10)+'.json');previewLabel.textContent='Backup file prepared. Your browser will save it locally.';}
  catch(e){previewLabel.textContent=e.message;}
 });
 const file=make('input');file.type='file';file.accept='.json,application/json';file.id='premium-storage-file';
 const inputLabel=make('label','Choose backup file');inputLabel.htmlFor=file.id;
 dialog.append(exportButton,inputLabel,file);
 modeMerge=make('input');modeMerge.type='radio';modeMerge.name='premium-restore';modeMerge.checked=true;
 modeReplace=make('input');modeReplace.type='radio';modeReplace.name='premium-restore';
 const m=make('label');m.append(modeMerge,document.createTextNode(' Merge, keeping my existing values when they differ'));
 const r=make('label');r.append(modeReplace,document.createTextNode(' Use backup values on matching pictures'));
 const modes=make('fieldset');modes.append(make('legend','Restore method'),m,r);dialog.append(modes);
 previewLabel=make('p','Choose a backup to see what would change.');previewLabel.setAttribute('role','status');dialog.append(previewLabel);
 modeMerge.addEventListener('change',refreshPreview);modeReplace.addEventListener('change',refreshPreview);
 restoreButton=button('Restore backup',()=>{
  if(!availableBackup||working)return;
  try{
   const previous=availableLocal,now=backup();
   // Ignore createdAt in semantic comparison. A different snapshot means a cross-tab edit or newer progress.
   if(JSON.stringify({...previous,createdAt:''})!==JSON.stringify({...now,createdAt:''}))err('Your collection changed. Choose the backup file again to refresh the preview.');
   const plan=mergePlan(global.localStorage,previous,availableBackup,modeReplace.checked?'replace':'merge');
   const count=commitPlan(global.localStorage,plan);
   previewLabel.textContent='Restored '+count+' saved records. Your backup file remains unchanged.';
   availableBackup=availableLocal=null;restoreButton.disabled=true;file.value='';
   if(options.onRestore){dialog.close();options.onRestore();}
  }catch(e){previewLabel.textContent=e.message;restoreButton.disabled=true;}
 });restoreButton.disabled=true;dialog.append(restoreButton);
 file.addEventListener('change',async()=>{
  availableBackup=availableLocal=null;restoreButton.disabled=true;modeMerge.checked=true;
  const f=file.files&&file.files[0];if(!f)return;
  try{if(f.size>LIMIT)err('Backup exceeds the 8 MB limit.');const text=await f.text(),local=backup();availableBackup=parseBackup(text,getPages(),getValidator(),local.imports);availableLocal=local;refreshPreview();}
  catch(e){previewLabel.textContent=e.message;availableBackup=availableLocal=null;}
 });
 dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});
 document.body.append(dialog);
}
function init(opts){
 if(options)return api;
 if(!opts||typeof opts.getPages!=='function'||!Array.isArray(opts.shellFiles)||typeof opts.versionMarker!=='string'||!/^[a-z0-9._-]{4,70}$/i.test(opts.versionMarker))err('Storage module needs the app catalog and versioned shell files.');
 options=opts;
 createDialog();
 if(opts.mount)opts.mount.append(button('Offline & backup',open));
 // Register in the background, but never download user data or a full offline copy without a tap.
 register().catch(()=>{});
 return api;
}
function open(){if(!options)err('Offline & backup is not initialized.');if(!dialog.open)dialog.showModal();refreshStatus();}
const api={init,open,downloadOffline,storageStatus,removeOffline,buildBackup:backup,parseBackup,validateBackup,snapshot,mergePlan,commitPlan,pageSignature,assets};
global.ColoringPremiumStorage=Object.freeze(api);
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
