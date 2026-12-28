/* Faradeck service worker — caches the app shell for offline open.
   Live data is always cross-origin (map tiles, MQTT, Nominatim, Radio
   Browser, weather radar) and is NEVER cached or served by the SW;
   the app itself labels stale data honestly in its UI. */
const CACHE = 'faradeck-shell-v1';
const SHELL = ['./', './index.html', './style.css', './app.js',
  './vendor/leaflet.css', './vendor/leaflet.js', './vendor/mqtt.min.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-512-maskable.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // live data: network only, never SW-served
  e.respondWith(
    caches.match(e.request).then((hit) => {
      const net = fetch(e.request)
        .then((r) => {
          if (r && r.ok) {
            const cl = r.clone();
            caches.open(CACHE).then((c) => c.put(e.request, cl));
          }
          return r;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});
