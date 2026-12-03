/* Service worker: pagina e dati prima dalla rete (così una versione nuova arriva subito), il resto del guscio dalla cache. */
const VERSIONE = 'scia-__VERSIONE__', DATI = 'scia-dati', GUSCIO = __GUSCIO__;
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(GUSCIO)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSIONE && x !== DATI).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/dati/')) {
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(DATI).then(x => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true })));
    return;
  }
  if (e.request.mode === 'navigate' || u.pathname.endsWith('/index.html')) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSIONE).then(x => x.put('index.html', c)); } return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => caches.match('index.html'))));
});
self.addEventListener('periodicsync', e => {
  if (e.tag !== 'scia-aggiorna') return;
  e.waitUntil((async () => {
    const c = await caches.open(DATI);
    const r = await fetch('dati/indice.json', { cache: 'no-cache' });
    if (!r.ok) return;
    await c.put('dati/indice.json', r.clone());
    const i = await r.json();
    for (const o of i.ore.slice(-6)) {
      const p = `dati/ore/${o.id}.json`;
      if (!(await c.match(p))) { const x = await fetch(p); if (x.ok) await c.put(p, x); }
    }
  })());
});
