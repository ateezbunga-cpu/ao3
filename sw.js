// Service worker Arsip Fanfic: file aplikasi disimpan supaya bisa dibuka offline.
// Data fanfic TIDAK disimpan di sini (ada di IndexedDB browser), jadi aman dari pembaruan ini.
const V = 'arsip-v2';
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V && k !== V + '-ext').map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // File milik aplikasi: tampilkan dari cache dulu (cepat & offline), perbarui di belakang layar.
  if (url.origin === location.origin) {
    e.respondWith(
      caches.open(V).then(cache =>
        cache.match(req, { ignoreSearch: true }).then(hit => {
          const net = fetch(req).then(res => {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          }).catch(() => hit || (req.mode === 'navigate' ? cache.match('./index.html') : undefined));
          return hit || net;
        })
      )
    );
    return;
  }

  // Font Google: simpan supaya tampilan skin tetap benar saat offline.
  if (/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(
      caches.open(V + '-ext').then(cache =>
        cache.match(req).then(hit => {
          const net = fetch(req).then(res => {
            if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
            return res;
          }).catch(() => hit);
          return hit || net;
        })
      )
    );
  }
});
