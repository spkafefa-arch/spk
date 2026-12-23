// SpK Numbers Academy service worker. Version: 2026.12.24-1
// Network-first for the app page and status.json (buyers get updates as soon as they are online),
// with the cached copy as the fallback when offline. Icons and the manifest: cache first, refreshed in the background.
const CACHE = 'spk-2026.12.24-1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('spk-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const fresh = (req, key, ms) => new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('slow')), ms);
  fetch(req, { cache: 'no-store' }).then((r) => { clearTimeout(t); if (r && r.ok) caches.open(CACHE).then((c) => c.put(key, r.clone())); resolve(r); }, (err) => { clearTimeout(t); reject(err); });
});
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  const page = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  const status = /\/status\.json$/.test(url.pathname);
  if (page || status) {
    const key = page ? './index.html' : './status.json';
    e.respondWith(fresh(req, key, page ? 6000 : 8000).catch(() => caches.match(key, { ignoreSearch: true }).then((hit) => hit || (status ? new Response('{"blocked":[]}', { headers: { 'Content-Type': 'application/json' } }) : Response.error()))));
    return;
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((hit) => {
    const net = fetch(req).then((r) => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  })));
});
