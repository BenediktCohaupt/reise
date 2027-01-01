// Start ohne Netz. Bei JEDER Änderung an der App APP hochzählen, sonst kommt sie nie an.
// Alle Apps unter benediktcohaupt.github.io teilen sich den Speicher: nur eigene Caches (reise-app-) anfassen.
const APP = 'reise-app-v2', LIB = 'reise-app-lib1'; // LIB nur hochzählen, wenn sich etwas in lib/ ändert (1,6 MB)
const BILD = 'reise-app-bild', KACHEL = 'reise-app-karte', ORTE = 'reise-app-orte'; // gespeicherte Fotos, Karte und Ortslisten überleben Updates
const MAX = { [BILD]: 700, [KACHEL]: 1600 };
const FILES = ['./', 'plan.js', 'orte.js', 'karte.js', 'sync.js', 'ui.js', 'app.js', 'manifest.webmanifest', 'icon-180.png?v=1', 'icon-192.png?v=1'];
const GROSS = ['lib/maplibre-gl.mjs', 'lib/maplibre-gl-worker.mjs', 'lib/maplibre-gl.css'];
const lege = (n, l) => caches.open(n).then(c => c.addAll(l.map(f => new Request(f, { cache: 'reload' }))).catch(e => caches.delete(n).then(() => { throw e; })));
self.addEventListener('install', e => { e.waitUntil(Promise.all([lege(APP, FILES), caches.open(LIB).then(c => c.keys()).then(k => k.length >= GROSS.length || lege(LIB, GROSS))]).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('reise-app-') && ![APP, LIB, BILD, KACHEL, ORTE].includes(n)).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
let zaehl = 0;
async function kuerze(n) { const c = await caches.open(n), k = await c.keys(); for (const r of k.slice(0, Math.max(0, k.length - MAX[n]))) await c.delete(r); }
async function gemerkt(n, schluessel, r, e) { // zuerst der Speicher, sonst Netz und ablegen
  const c = await caches.open(n), t = await c.match(schluessel); if (t) return t;
  // Mit CORS ist der Status lesbar: Fehlerseiten (429, 503) landen so nie im Speicher
  const a = await fetch(new Request(r.url, { mode: 'cors', credentials: 'omit' })).catch(() => fetch(r));
  if (a.ok || a.type === 'opaque') { const k = a.clone(); e.waitUntil(c.put(schluessel, k).then(() => ++zaehl % 60 ? 0 : kuerze(n)).catch(() => {})); }
  return a;
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.hostname === 'upload.wikimedia.org' || u.hostname === 'thumb.wikimedia.org') { e.respondWith(gemerkt(BILD, r.url, r, e)); return; }
  if (u.hostname === 'tiles.openfreemap.org') {
    if (u.pathname === '/planet') { e.respondWith(fetch(r).then(a => { if (a.ok) { const k = a.clone(); e.waitUntil(caches.open(KACHEL).then(c => c.put(r.url, k))); } return a; }).catch(async x => (await caches.match(r.url, { cacheName: KACHEL })) || Promise.reject(x))); return; }
    // Der Kartenstand steckt in der Adresse und wechselt wöchentlich: ohne ihn ablegen, damit Gespeichertes gültig bleibt
    e.respondWith(gemerkt(KACHEL, r.url.replace(/\/planet\/[^/]+\//, '/planet/'), r, e)); return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith((async () => { for (const n of [APP, LIB]) { const t = await (await caches.open(n)).match(r.mode === 'navigate' ? './' : r, { ignoreSearch: r.mode === 'navigate' }); if (t) return t; } return fetch(r); })());
});
