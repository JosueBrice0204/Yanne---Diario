/* ==========================================================================
   Yanne Diario — Service Worker (PWA Offline & Notificaciones HP)
   ========================================================================== */

const CACHE_NAME = 'yanne-diario-cache-v4';
const CORE_ASSETS = [
  './',
  './index.html',
  './descargar.html',
  './manifest.json',
  './version.json',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/ravenclaw-crest.png',
  './css/styles.css',
  './js/db.js',
  './js/pin.js',
  './js/audio.js',
  './js/backup.js',
  './js/notifications.js',
  './js/characters.js',
  './js/data/hp-books.js',
  './js/modules/dashboard.js',
  './js/modules/diary.js',
  './js/modules/notes.js',
  './js/modules/reminders.js',
  './js/modules/memories.js',
  './js/modules/hp-library.js',
  './js/modules/books.js',
  './js/modules/marvel.js',
  './js/modules/tutorial.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener('notificationclick', (event) => {
  const action = event.action || 'open';
  const extra = (event.notification && event.notification.data) || {};
  event.notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      if (clients.length > 0) {
        clients[0].focus();
        clients[0].postMessage({
          type: 'NOTIFICATION_ACTION',
          action,
          extra
        });
      } else {
        return self.clients.openWindow('./index.html');
      }
    })
  );
});
