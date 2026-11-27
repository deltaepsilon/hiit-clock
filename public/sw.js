const CACHE_NAME = 'hiit-clock-v2';
const PRECACHE_URLS = [
  '/sounds/double-chime.mp3',
  '/sounds/heartbeat.mp3',
  '/sounds/reverb-chime.mp3',
  '/images/icons/skin-classic-192.png',
  '/images/icons/skin-instrument-192.png',
  '/images/icons/skin-sketchbook-192.png',
  '/images/icons/skin-riso-192.png',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for audio chimes and static icons/skin previews
  if (
    url.pathname.startsWith('/sounds/') ||
    url.pathname.startsWith('/images/icons/') ||
    url.pathname.startsWith('/images/skins/')
  ) {
    event.respondWith(
      caches.match(request).then(
        cached =>
          cached ||
          fetch(request).then(res => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then(c => c.put(request, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  // Network-first with cache fallback for pages
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
  }
});
