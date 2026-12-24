const CACHE = 'mood-cycle-v204';
const BUILD = 204;

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
      .then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
      .then((clients) => {
        clients.forEach((client) => client.postMessage({ type: 'TRACKLE_RELOAD', build: BUILD }));
      })
  );
});

// Network-only for navigations / HTML so phones never stick on a cached shell.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== 'GET') return;
  if (url.pathname === '/sync' || url.pathname === '/private-url' || url.pathname === '/share-url') return;

  const accept = event.request.headers.get('accept') || '';
  const isNav = event.request.mode === 'navigate'
    || accept.includes('text/html')
    || /\/(index\.html)?$/.test(url.pathname)
    || url.pathname.endsWith('/version.txt')
    || url.pathname.endsWith('/sw.js');

  if (isNav) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && event.request.url.startsWith(self.location.origin)) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
