// BlockVerse service worker (template: the build fills in the version and
// the file list, see vite.config.js). Every file of the build is cached on
// install, so the game starts and plays with no connection; worlds live in
// IndexedDB and never pass through here.

const VERSION = '__VERSION__';
const FILES = JSON.parse('__FILES__');
const CACHE = `blockverse-${VERSION}`;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  // no skipWaiting here: a page already open keeps the files it started
  // with (a worker or texture loaded later must match); the title screen
  // offers "Update now", which sends 'skipWaiting'
});

self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('blockverse-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // the game's page, whatever its query (?continue from the app shortcut);
    // other pages (licenses.md) are left to the network below
    const scope = new URL(self.registration.scope);
    if (req.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === `${scope.pathname}index.html`)) {
      const page = await cache.match('./', { ignoreVary: true });
      if (page) return page;
    }
    // (ignoreVary: module scripts are fetched with an Origin header the
    // precache requests didn't carry, and servers often send Vary: Origin)
    const hit = await cache.match(req, { ignoreVary: true });
    if (hit) return hit;
    return fetch(req);
  })());
});
