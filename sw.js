// Service worker: deixa o site instalável como app e funcionando sem internet
// (contra o bot, local, problemas e aulas). Sempre tenta a versão nova primeiro;
// só usa a cópia guardada quando está sem internet.
const CACHE = 'xadrez-v4';
const ARQUIVOS = ['/', '/style.css', '/app.js', '/problemas.js', '/aulas.js', '/aberturas.js', '/variantes.js', '/i18n.js', '/manifest.json', '/icone-192.png', '/icone-512.png',
  'https://cdn.jsdelivr.net/npm/chess.js@1/+esm'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

// 🔔 Notificação chegou (mesmo com o site fechado)
self.addEventListener('push', (e) => {
  let msg = { titulo: 'Xadrez', texto: '', url: '/' };
  try { msg = { ...msg, ...e.data.json() }; } catch { /* sem dados */ }
  e.waitUntil(self.registration.showNotification(msg.titulo, {
    body: msg.texto,
    icon: '/icone-192.png',
    badge: '/icone-192.png',
    data: { url: msg.url || '/' },
    vibrate: [100, 50, 100],
  }));
});

// Clicou na notificação: abre (ou traz para frente) o site
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/', self.location.origin).href;
  e.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of abertas) {
      if (new URL(c.url).origin === self.location.origin) {
        await c.focus();
        if (url !== c.url && 'navigate' in c) return c.navigate(url);
        return;
      }
    }
    return self.clients.openWindow(url);
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // Não mexe no jogo online, na API, nem em nada que não seja GET
  if (req.method !== 'GET' || url.pathname.startsWith('/api') || url.pathname.startsWith('/socket.io')) return;
  const guardavel = url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'cdnjs.cloudflare.com';
  if (!guardavel) return;
  // Internet primeiro; se falhar, usa a cópia guardada
  e.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp.ok) {
          const copia = resp.clone();
          caches.open(CACHE).then((c) => c.put(req, copia));
        }
        return resp;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('/')))
  );
});
