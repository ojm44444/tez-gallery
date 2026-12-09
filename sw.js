// Makes TEZ Photos installable as an app and lets the shell open without a
// connection. Added 9 Dec 2026: Owen asked for it to "be downloadable as an
// app". Chrome only offers the install button to a page with a worker.
//
// Only the app's own shell is kept. Photos are never cached here: they come
// through short-lived signed links, so a stale copy would just be a broken one.
const SHELL = 'tez-photos-shell-v1';
const KEEP = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(KEEP)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  // Always try the network first, so a change to the tool shows up straight
  // away. The cache is only there for when there is no connection at all.
  e.respondWith(
    fetch(e.request)
      .then(r => { const copy = r.clone(); caches.open(SHELL).then(c => c.put(e.request, copy)).catch(() => {}); return r; })
      .catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html')))
  );
});
