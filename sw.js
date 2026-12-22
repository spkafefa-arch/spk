const CACHE_NAME = 'spk-cache-v2'; // Bump this number (v3, v4...) whenever you update files
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-180.png'
  // Keep any other local icons/audio/CSS files you already list here
];

// 1. Install: Cache core files and activate immediately without waiting
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
});

// 2. Activate: Delete old caches and take control of all open tabs immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. Fetch: Network-first for HTML (always gets latest updates online), Cache-first for assets
self.addEventListener('fetch', (event) => {
  // Always bypass cache for your status.json revocation check
  if (event.request.url.includes('status.json')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // For page navigation (index.html), try network first, fall back to cache when offline
  if (event.request.mode === 'navigate' || event.request.url.endsWith('index.html')) {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
          return networkResponse;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // For images/icons/other static assets: serve from cache, fallback to network
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    })
  );
});
