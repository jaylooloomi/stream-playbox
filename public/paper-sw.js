// Limit interception to reader dependencies and shelf/book navigation.
const base = self.registration.scope;
const files = 'paper-files:' + base;
const library = 'paper-library-v1';
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

async function offlineFile(key, owner) {
  const cache = await caches.open(files);
  if (key.startsWith(base + 'assets/')) return cache.match(key);
  const index = await caches.open(library);
  // The shelf is shared. The most recently published book references the
  // current shelf shell. Each book keeps its own edition and voice mapping.
  if (key === base || owner === base || owner === base + 'paper-tales/') {
    const keys = (await index.keys()).filter(item => item.url.startsWith(base));
    owner = keys.at(-1)?.url;
  }
  if (owner?.startsWith(base)) {
    const record = await index.match(owner);
    if (record) {
      const list = await record.json();
      const saved = list.find(url => url === key || url.startsWith(key + '?paperRev='));
      if (saved) return cache.match(saved);
    }
  }
  // Never expose an uncommitted HTML file from a paused or failed download.
  // Referrer-less images may be shared with a different book.
  if (key.startsWith(base + 'paper/')) return cache.match(key, { ignoreSearch: true });
  return undefined;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(base) ||
      request.cache === 'reload' || request.headers.has('range')) return;
  const path = request.url.slice(base.length).split(/[?#]/)[0];
  if (request.mode === 'navigate') {
    if (path && path !== 'index.html' && path !== 'paper-tales/' && path !== 'paper-tales/index.html' && !/^games\/paper-[\w-]+\/(index\.html)?$/.test(path)) return;
    const key = base + path.replace(/index\.html$/, '');
    event.respondWith((async () => {
      if (!self.navigator.onLine) return (await offlineFile(key, key)) || fetch(request);
      try {
        const response = await fetch(request, { cache: 'no-cache' });
        return response.ok ? response : (await offlineFile(key, key)) || response;
      } catch (err) {
        const saved = await offlineFile(key, key);
        if (saved) return saved;
        throw err;
      }
    })());
  } else if (/^(paper\/|assets\/[^/]+\.(js|css)$)/.test(path)) {
    const owner = request.referrer.split(/[?#]/)[0].replace(/index\.html$/, '');
    event.respondWith(offlineFile(base + path, owner).then(hit => hit || fetch(request)));
  }
});
