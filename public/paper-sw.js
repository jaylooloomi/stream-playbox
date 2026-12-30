// Limit interception to reader dependencies and the two kinds of navigation
// used by the bookshelf. Other games and third-party traffic pass through.
const base = self.registration.scope;
const files = 'paper-files:' + base;
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(base) ||
      request.cache === 'reload' || request.headers.has('range')) return;
  const path = request.url.slice(base.length).split('?')[0];
  if (request.mode === 'navigate') {
    if (path && path !== 'index.html' && !/^games\/paper-[\w-]+\/(index\.html)?$/.test(path)) return;
    const key = base + path.replace(/index\.html$/, '');
    event.respondWith((async () => {
      const saved = await caches.match(key, { cacheName: files });
      if (saved && !self.navigator.onLine) return saved;
      try {
        const response = await fetch(request);
        return saved && !response.ok ? saved : response;
      } catch (err) {
        if (saved) return saved;
        throw err;
      }
    })());
  } else if (/^(paper\/|assets\/[^/]+\.(js|css)$)/.test(path)) {
    event.respondWith(caches.match(request, { cacheName: files })
      .then(hit => hit || fetch(request)));
  }
});
