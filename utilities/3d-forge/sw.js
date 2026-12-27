// 3D Forge service worker: keeps the app itself available offline. Calls to Claude and Meshy are never cached.
const CACHE = 'forge3d-v1';
const SHELL = ['./', './index.html', './style.css', './app.js', './builder.js', './forge.js', './meshy.js', './viewer.js', './manifest.webmanifest', './help.html', './icon.svg', './icon-192.png', './icon-512.png', './samples/jeep.forge.json', '../../assets/css/site.css',
  './vendor/three.module.min.js', './vendor/three.core.min.js', './vendor/OrbitControls.js', './vendor/RoomEnvironment.js', './vendor/GLTFLoader.js', './vendor/utils/BufferGeometryUtils.js', './vendor/GLTFExporter.js', './vendor/OBJExporter.js', './vendor/STLExporter.js', './vendor/anthropic-sdk.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // network first so updates show up, cache when offline
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
