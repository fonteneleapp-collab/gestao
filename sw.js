/* Guarda o app no aparelho para abrir rápido e sem internet.
   Com internet, usa sempre a versão mais nova publicada. Não precisa editar. */
const CAIXA = 'gestao-loja-v1';
const ARQUIVOS = ['./', 'index.html', 'config.js', 'firebase.js', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png', 'icone-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CAIXA).then(c => Promise.all(ARQUIVOS.map(a => c.add(new Request(a, { cache: 'reload' })).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gestao-loja') && k !== CAIXA).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !ARQUIVOS.some(a => url.href === new URL(a, self.registration.scope).href)) return;
  e.respondWith((async () => {
    const caixa = await caches.open(CAIXA), guardado = await caixa.match(e.request, { ignoreSearch: true });
    const daRede = fetch(e.request).then(r => { if (r.ok) caixa.put(e.request, r.clone()); return r; });
    if (!guardado) return daRede;
    // internet lenta: depois de 3 segundos abre com o que está guardado
    return Promise.race([daRede.then(r => r.ok ? r : guardado).catch(() => guardado), new Promise(ok => setTimeout(() => ok(guardado), 3000))]);
  })());
});
