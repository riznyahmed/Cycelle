/* Cycelle service worker. Build 55f1bc9b53
   - the app page: network first (so updates arrive), the saved copy when there is no internet
   - fonts: saved after first use
   - everything else (the online database, sign-in) is never touched or stored here */
const VER = 'cycelle-55f1bc9b53';
const FONTS = 'cycelle-fonts';
const SHELL = ["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","favicon-64.png","logo.svg","logo-white.svg"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.indexOf('cycelle-') === 0 && k !== VER && k !== FONTS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r }).catch(() => hit);
      return hit || net;
    })));
    return;
  }

  if (url.origin !== self.location.origin) return;   // database, sign-in, anything else: straight to the network

  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(r => { if (r && r.ok) { const copy = r.clone(); caches.open(VER).then(c => c.put(req.mode === 'navigate' ? 'index.html' : req, copy)) } return r })
      .catch(() => caches.match(req.mode === 'navigate' ? 'index.html' : req).then(r => r || caches.match('./')))
  );
});
