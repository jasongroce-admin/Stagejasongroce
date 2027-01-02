/* Coloring Book offline snapshot. This service worker is scoped only to the game. */
'use strict';
const ROOT=new URL(self.registration.scope), ROOT_PATH=ROOT.pathname;
const PREFIX='jg-coloring-offline-v1-'+ROOT.origin+ROOT_PATH;
const META=PREFIX+'metadata', MARKER=new URL('__coloring_offline_snapshot__',ROOT).href;
const PUBLIC_ART='https://jasongroce.com/games/coloring-book/';
const FILES=new Set(['index.html','style.css','studio.js','app.js','premium-storage.js','photo-import.js','photo-import.css','premium-art.js','premium-import.js','premium-finish.js','premium-import.css','premium-finish.css','premium-storage.css','manifest.webmanifest','coloring-icon.svg','coloring-icon-180.png','coloring-icon-192.png','coloring-icon-512.png','coloring-sw.js','cover.webp','detailed-art.js','more-art.js','new-art.js','shaded-art.js']);
const PREVIEW=/^previews\/[a-z0-9][a-z0-9-]{0,100}(?:-shaded)?\.(?:png|jpg|webp)$/;
function allowed(url){
 try{
  const u=new URL(url);
  if(u.username||u.password||u.hash)return false;
  let suffix;
  if(u.origin===ROOT.origin&&u.pathname.startsWith(ROOT_PATH))suffix=u.pathname.slice(ROOT_PATH.length);
  else if(u.href.startsWith(PUBLIC_ART))suffix=u.pathname.slice(new URL(PUBLIC_ART).pathname.length);
  else return false;
  if(!suffix)return u.origin===ROOT.origin&&!u.search;
  if(PREVIEW.test(suffix))return !u.search;
  if(!FILES.has(suffix)&&!(u.origin===ROOT.origin&&/^premium-[a-z0-9-]{1,45}\.(?:js|css)$/.test(suffix)))return false;
  if(u.origin!==ROOT.origin&&!['cover.webp','detailed-art.js','more-art.js','new-art.js','shaded-art.js'].includes(suffix))return false;
  return !u.search||/^\?v=[a-z0-9.-]{1,70}$/i.test(u.search);
 }catch{return false;}
}
async function getMeta(){
 const c=await caches.open(META),r=await c.match(MARKER);
 if(!r)return null;
 try{const m=await r.json();return m&&typeof m.cache==='string'&&m.cache.startsWith(PREFIX+'snapshot-')?m:null}catch{return null}
}
async function status(){
 const m=await getMeta();if(!m)return {ready:false};
 const c=await caches.open(m.cache),keys=await c.keys();
 return keys.length===m.count?{ready:true,count:m.count,savedAt:m.savedAt,version:m.version}: {ready:false,partial:true};
}
let busy=false;
async function prepare(urls,version,port){
 if(busy)throw Error('An offline download is already running.');
 if(!Array.isArray(urls)||urls.length>250||urls.length<8||typeof version!=='string'||!/^[a-z0-9._-]{4,70}$/i.test(version))throw Error('Invalid asset list.');
 urls=[...new Set(urls.map(u=>new URL(u).href))];
 if(urls.some(u=>!allowed(u)))throw Error('An asset is outside the Coloring Book.');
 const shell=new URL('index.html',ROOT).href;
 if(!urls.includes(shell))throw Error('Offline copy requires the application shell.');
 busy=true;
 const old=await getMeta(),name=PREFIX+'snapshot-'+Date.now()+'-'+Math.random().toString(36).slice(2);
 let committed=false;
 try{
  const c=await caches.open(name);let done=0,cursor=0,firstError=null;
  const workers=Array.from({length:Math.min(3,urls.length)},async()=>{
   while(cursor<urls.length&&!firstError){
    const u=urls[cursor++];
    try{
     const req=new Request(u,{mode:'cors',credentials:new URL(u).origin===ROOT.origin?'same-origin':'omit',cache:'reload'});
     const r=await fetch(req);
     if(!r.ok||r.type==='opaque'||r.redirected)throw Error('Could not download '+new URL(u).pathname.split('/').pop());
     if(u===shell&&!((await r.clone().text()).includes(version)))throw Error('The app changed during download. Reload and try again.');
     await c.put(req,r);
     port.postMessage({type:'progress',done:++done,total:urls.length});
    }catch(e){firstError ||= e;}
   }
  });
  await Promise.all(workers);if(firstError)throw firstError;
  if(done!==urls.length)throw Error('Offline copy is incomplete.');
  const meta=await caches.open(META),savedAt=new Date().toISOString();
  await meta.put(MARKER,new Response(JSON.stringify({cache:name,count:done,savedAt,version}),{headers:{'Content-Type':'application/json'}}));
  committed=true;
  if(old&&old.cache!==name)await caches.delete(old.cache).catch(()=>{});
  port.postMessage({type:'done',ready:true,count:done,savedAt,version});
 }finally{busy=false;if(!committed)await caches.delete(name).catch(()=>{});}
}
self.addEventListener('activate',event=>{
 // No skipWaiting: let open tabs finish with their current worker.
 event.waitUntil(self.clients.claim());
});
self.addEventListener('message',event=>{
 const port=event.ports&&event.ports[0];
 if(!port||!event.source||!event.source.url||!event.source.url.startsWith(ROOT.href))return;
 const m=event.data||{};
 event.waitUntil((async()=>{
  try{
   if(m.type==='STATUS')port.postMessage({type:'done',...await status()});
   else if(m.type==='PREPARE')await prepare(m.urls,m.version,port);
   else if(m.type==='DELETE'){
    if(busy)throw Error('Wait for the offline download to finish.');
    const old=await getMeta();
    await caches.delete(META);
    if(old)await caches.delete(old.cache);
    port.postMessage({type:'done',ready:false});
   }
  }catch(e){port.postMessage({type:'error',message:e instanceof Error?e.message:'Offline storage could not be saved.'});}
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET')return;
 const isNav=req.mode==='navigate'&&u.origin===ROOT.origin&&(u.pathname===ROOT_PATH||u.pathname===ROOT_PATH+'index.html');
 if(!isNav&&(!event.clientId||!allowed(req.url)))return;
 event.respondWith((async()=>{
  // Current HTML is network-first; exact versioned cached static assets are immutable.
  if(!isNav&&u.search){const m=await getMeta();if(m){const c=await caches.open(m.cache),hit=await c.match(req);if(hit)return hit;}}
  try{const r=await fetch(req);if(r.ok)return r;const m=await getMeta();if(!m)return r;const c=await caches.open(m.cache);return (await c.match(isNav?new URL('index.html',ROOT).href:req))||r;}
  catch(e){const m=await getMeta();if(m){const c=await caches.open(m.cache),r=await c.match(isNav?new URL('index.html',ROOT).href:req);if(r)return r;}throw e;}
 })());
});
