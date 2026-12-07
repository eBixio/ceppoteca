// Ceppoteca −80 °C: funziona anche senza rete davanti al freezer.
// I dati degli elenchi non passano mai da qui: arrivano nella parte dopo "#" del link, che il browser non invia al sito.
const C = 'ceppoteca80-20261207a';
const FILES = ['./', './index.html', './jsqr.js', './manifest.webmanifest', './favicon.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
// librerie della vista 3D ("Trova") e del lettore di barcode: le salvo subito, così funzionano anche senza rete
const CDN = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js',
  'https://cdn.jsdelivr.net/npm/barcode-detector@3.2.5/dist/iife/ponyfill.js', 'https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.8/dist/reader/zxing_reader.wasm'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(async c => { await c.addAll(FILES); try { await c.addAll(CDN); } catch (_) { } }).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (CDN.includes(u.href)) { e.respondWith(caches.match(u.href).then(m => m || fetch(r).then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(u.href, cp)); } return res; }))); return; }
  if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    // pagina: prima la rete (per gli aggiornamenti), ma se non risponde in 2,5 s uso la copia salvata
    e.respondWith((async () => {
      const cached = await caches.match('./index.html');
      const net = fetch(r).then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put('./index.html', cp)); } return res; });
      if (!cached) return net;
      return Promise.race([net.catch(() => cached), new Promise(ok => setTimeout(() => ok(cached), 2500))]);
    })());
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => m || fetch(r)));
});
