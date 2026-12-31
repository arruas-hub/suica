const NOME = 'suica-a308845091', LISTA = ["./","abertura.svg","app.css","app.js","fonts/geist-latin-ext-wght-normal.woff2","fonts/geist-latin-wght-normal.woff2","fonts/geist-mono-latin-wght-normal.woff2","icone.svg","icons/apple-180.png","icons/icone-192.png","icons/icone-512.png","instala.js","manifest.webmanifest"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NOME).then((c) => c.addAll(LISTA.map((u) => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('suica-') && k !== NOME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'troca') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NOME).then((c) => (e.request.mode === 'navigate' ? c.match('./') : c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request))));
});
