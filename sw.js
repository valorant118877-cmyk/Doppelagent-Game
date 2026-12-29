/* Offline-Schicht für Doppelagenten: legt die Spieldatei und die Icons beim ersten Besuch in den Cache.
   Danach startet das Spiel auch ohne Netz. Gibt es Netz, wird im Hintergrund die neue Version geholt
   und beim nächsten Start benutzt. Die Versionsnummer setzt pack_web.rb beim Bauen. */
const VERSION = '3e9d9b26ee';
/* Der Cache gehört zu genau diesem Ordner: Liegt unter derselben Adresse eine zweite Web-App, bleiben ihre Caches unberührt. */
const SCOPE = new URL(self.registration.scope).pathname;
const PREFIX = 'doppelagenten-' + SCOPE + '-';
const CACHE = PREFIX + VERSION;
/* Namen bis 26.12.2026 (ohne Ordner): einmalig aufräumen. */
const ALT = /^doppelagenten-[0-9a-f]{10}$/;
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith(PREFIX) && k !== CACHE) || ALT.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(SCOPE)) return;
  /* Ohne Anhang suchen und speichern (?fbclid=… und Ähnliches): ein Eintrag je Datei, und genau der wird aufgefrischt. */
  const key = url.origin + url.pathname;
  e.respondWith(caches.open(CACHE).then(c => c.match(key).then(hit => {
    const net = fetch(e.request).then(res => res && res.ok && res.type === 'basic' ? c.put(key, res.clone()).then(() => res, () => res) : res);
    if (!hit) return net;
    /* Auffrischen im Hintergrund zu Ende führen lassen, auch wenn die Seite schon geschlossen ist. */
    try { e.waitUntil(net.catch(() => {})); } catch (x) { net.catch(() => {}); }
    return hit;
  })));
});
