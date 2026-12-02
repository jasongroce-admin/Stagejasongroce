const scope = self.registration.scope;
const release = '20261202.3';
const prefix = 'jg-toolbox:' + new URL(scope).pathname + ':';
const current = prefix + release;
const versioned = [
  'style.css','app.js','fields.js','text-tools.js','file-tools.js','other-tools.js','directory.json','regex-worker.js',
  'vendor/archive.js','vendor/data.js','vendor/diff.js','vendor/markdown.js','vendor/pdf.js','vendor/qr.js'
].map(path => new URL(path+'?v='+release,scope).href);
const files = new Set(versioned);
const shell = new URL('index.html',scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(current);
    await cache.addAll([shell,...versioned]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== current) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const documentRequest = request.mode === 'navigate' && (url.pathname === new URL(scope).pathname || url.pathname === new URL(shell).pathname) && url.origin === new URL(scope).origin;
  if (documentRequest) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(shell,{cacheName:current})) || Response.error()));
  } else if (files.has(url.href)) {
    event.respondWith(caches.match(request,{cacheName:current}).then(cached => cached || fetch(request)));
  }
});
